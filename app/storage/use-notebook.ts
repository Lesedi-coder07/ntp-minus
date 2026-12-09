import { useCallback, useEffect, useRef, useState } from "react";
import { createNote, loadNotebook, saveNotebook, type Notebook } from "./notes";

export function useNotebook() {
  const [notebook, setNotebook] = useState<Notebook | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const current = useRef<Awaited<ReturnType<typeof loadNotebook>>>(null);
  const loadRequest = useRef(0);

  const persist = useCallback((snapshot: NonNullable<typeof current.current>) => {
    void saveNotebook(snapshot).then(
      () => {
        if (current.current === snapshot) setSaveFailed(false);
      },
      (error: unknown) => {
        console.error("Could not save notes", error);
        if (current.current === snapshot) setSaveFailed(true);
      },
    );
  }, []);

  const update = useCallback((change: (previous: Notebook) => Notebook) => {
    const previous = current.current;
    if (!previous) return;
    const next = change(previous);
    if (next === previous) return;
    const snapshot = { ...next, revision: previous.revision + 1 };
    current.current = snapshot;
    setNotebook(snapshot);
    persist(snapshot);
  }, [persist]);

  const load = useCallback(async () => {
    const request = ++loadRequest.current;
    setLoadFailed(false);
    try {
      const snapshot = await loadNotebook();
      if (request !== loadRequest.current) return;
      current.current = snapshot;
      setNotebook(snapshot);
      if (!snapshot.notes.some(note => note.id === snapshot.currentNoteId)) {
        const first = snapshot.notes[0] ?? createNote();
        update(() => ({
          notes: snapshot.notes.length ? snapshot.notes : [first],
          currentNoteId: first.id,
        }));
      }
    } catch (error) {
      console.error("Could not load notes", error);
      if (request === loadRequest.current) setLoadFailed(true);
    }
  }, [update]);

  useEffect(() => {
    void load();
    return () => { loadRequest.current += 1; };
  }, [load]);

  return {
    notebook,
    update,
    loadFailed,
    saveFailed,
    retryLoad: load,
    retrySave: () => { if (current.current) persist(current.current); },
  };
}
