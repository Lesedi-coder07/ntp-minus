use rusqlite::{params, Connection, Result};
use serde::{Deserialize, Serialize};
use std::path::Path;

#[derive(Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Note {
    id: String,
    title: String,
    content: String,
    created_at: String,
    updated_at: String,
}

#[derive(Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Notebook {
    revision: i64,
    current_note_id: Option<String>,
    notes: Vec<Note>,
}

pub struct NoteStore(Connection);

impl NoteStore {
    pub fn open(path: impl AsRef<Path>) -> Result<Self> {
        let connection = Connection::open(path)?;
        connection.execute_batch(
            "CREATE TABLE IF NOT EXISTS notes (
                id TEXT PRIMARY KEY NOT NULL,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                position INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS notebook (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                revision INTEGER NOT NULL,
                current_note_id TEXT
            );
            INSERT OR IGNORE INTO notebook (id, revision) VALUES (1, 0);",
        )?;
        Ok(Self(connection))
    }

    pub fn load(&self) -> Result<Notebook> {
        let (revision, current_note_id) = self.0.query_row(
            "SELECT revision, current_note_id FROM notebook WHERE id = 1",
            [],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )?;
        let mut statement = self.0.prepare(
            "SELECT id, title, content, created_at, updated_at FROM notes ORDER BY position",
        )?;
        let notes = statement
            .query_map([], |row| {
                Ok(Note {
                    id: row.get(0)?,
                    title: row.get(1)?,
                    content: row.get(2)?,
                    created_at: row.get(3)?,
                    updated_at: row.get(4)?,
                })
            })?
            .collect::<Result<_>>()?;
        Ok(Notebook {
            revision,
            current_note_id,
            notes,
        })
    }

    pub fn save(&mut self, notebook: Notebook) -> Result<()> {
        let transaction = self
            .0
            .transaction_with_behavior(rusqlite::TransactionBehavior::Immediate)?;
        // IPC requests can arrive out of order. The newest snapshot contains every edit.
        let changed = transaction.execute(
            "UPDATE notebook SET revision = ?1, current_note_id = ?2
             WHERE id = 1 AND revision < ?1",
            params![notebook.revision, notebook.current_note_id],
        )?;
        if changed == 0 {
            return Ok(());
        }

        let ids = notebook
            .notes
            .iter()
            .map(|note| &note.id)
            .collect::<Vec<_>>();
        let ids = serde_json::to_string(&ids)
            .map_err(|error| rusqlite::Error::ToSqlConversionFailure(Box::new(error)))?;
        transaction.execute(
            "DELETE FROM notes WHERE id NOT IN (SELECT value FROM json_each(?1))",
            [ids],
        )?;
        {
            let mut upsert = transaction.prepare(
                "INSERT INTO notes (id, title, content, created_at, updated_at, position)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6)
                 ON CONFLICT(id) DO UPDATE SET title = excluded.title, content = excluded.content,
                    created_at = excluded.created_at, updated_at = excluded.updated_at,
                    position = excluded.position
                 WHERE (notes.title, notes.content, notes.created_at, notes.updated_at, notes.position)
                    <> (excluded.title, excluded.content, excluded.created_at, excluded.updated_at, excluded.position)",
            )?;
            for (position, note) in (0_i64..).zip(notebook.notes) {
                upsert.execute(params![
                    note.id,
                    note.title,
                    note.content,
                    note.created_at,
                    note.updated_at,
                    position,
                ])?;
            }
        }
        transaction.commit()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn notebook(revision: i64, notes: &[(&str, &str)]) -> Notebook {
        Notebook {
            revision,
            current_note_id: notes.first().map(|(id, _)| id.to_string()),
            notes: notes
                .iter()
                .map(|(id, content)| Note {
                    id: id.to_string(),
                    title: format!("Note {id}"),
                    content: content.to_string(),
                    created_at: "2026-01-01T00:00:00.000Z".into(),
                    updated_at: "2026-01-02T00:00:00.000Z".into(),
                })
                .collect(),
        }
    }

    #[test]
    fn stale_saves_cannot_restore_deleted_notes_or_revert_formatted_content() {
        let mut store = NoteStore::open(":memory:").unwrap();
        store
            .save(notebook(1, &[("a", "<p>draft</p>"), ("b", "")]))
            .unwrap();
        let latest = notebook(3, &[("a", "<p><strong>latest</strong></p>")]);
        store
            .save(notebook(3, &[("a", "<p><strong>latest</strong></p>")]))
            .unwrap();
        store
            .save(notebook(2, &[("b", ""), ("a", "<p>old</p>")]))
            .unwrap();
        let saved = store.load().unwrap();
        assert_eq!(saved.revision, latest.revision);
        assert_eq!(saved.current_note_id, latest.current_note_id);
        assert_eq!(saved.notes, latest.notes);
    }
}
