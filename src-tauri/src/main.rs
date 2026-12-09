mod notes;

use notes::{NoteStore, Notebook};
use std::sync::Mutex;
use tauri::{Manager, State};

#[tauri::command]
fn load_notes(store: State<'_, Mutex<NoteStore>>) -> Result<Notebook, String> {
    store
        .lock()
        .map_err(|error| error.to_string())?
        .load()
        .map_err(|error| error.to_string())
}

#[tauri::command]
fn save_notes(store: State<'_, Mutex<NoteStore>>, notebook: Notebook) -> Result<(), String> {
    store
        .lock()
        .map_err(|error| error.to_string())?
        .save(notebook)
        .map_err(|error| error.to_string())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .setup(|app| {
            let directory = app.path().app_data_dir()?;
            std::fs::create_dir_all(&directory)?;
            app.manage(Mutex::new(NoteStore::open(
                directory.join("notes.sqlite3"),
            )?));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![load_notes, save_notes])
        .run(tauri::generate_context!())
        .expect("failed to run Notepad Minus");
}
