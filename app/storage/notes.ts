import { invoke, isTauri } from "@tauri-apps/api/core";

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Notebook {
  currentNoteId: string | null;
  notes: Note[];
}

interface StoredNotebook extends Notebook {
  revision: number;
}

const STORAGE_KEY = "ntp-notes";
const CURRENT_NOTE_KEY = "ntp-current-note";

function decodeNote(value: unknown): Note {
  if (typeof value !== "object" || value === null) throw new Error("Invalid note");
  const note = value as Record<string, unknown>;
  const { id, title, content, createdAt, updatedAt } = note;

  if (typeof id !== "string" || !id || typeof title !== "string" || typeof content !== "string"
    || typeof createdAt !== "string" || typeof updatedAt !== "string") {
    throw new Error("Invalid note");
  }

  const created = new Date(createdAt);
  const updated = new Date(updatedAt);
  if (!Number.isFinite(created.getTime()) || !Number.isFinite(updated.getTime())) {
    throw new Error("Invalid note timestamp");
  }
  return { id, title, content, createdAt: created, updatedAt: updated };
}

export async function loadNotebook(): Promise<StoredNotebook> {
  if (isTauri()) {
    const notebook = await invoke<StoredNotebook>("load_notes");
    return { ...notebook, notes: notebook.notes.map(decodeNote) };
  }

  const notes: unknown[] = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
  return {
    revision: 0,
    currentNoteId: localStorage.getItem(CURRENT_NOTE_KEY),
    notes: notes.map(decodeNote),
  };
}

export async function saveNotebook(notebook: StoredNotebook): Promise<void> {
  if (isTauri()) {
    const notes = notebook.notes.map(note => ({
      ...note,
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt.toISOString(),
    }));
    await invoke("save_notes", { notebook: { ...notebook, notes } });
    return;
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(notebook.notes));
  if (notebook.currentNoteId) {
    localStorage.setItem(CURRENT_NOTE_KEY, notebook.currentNoteId);
  } else {
    localStorage.removeItem(CURRENT_NOTE_KEY);
  }
}

export function createNote(): Note {
  const now = new Date();
  return {
    id: globalThis.crypto?.randomUUID?.() ?? `note-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    title: "New Note",
    content: "",
    createdAt: now,
    updatedAt: now,
  };
}

export function exportNotes(notes: Note[]): void {
  const data = new Blob([JSON.stringify({ version: 1, notes }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = "notepad-minus-notes.json";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importNotes(file: File): Promise<Note[]> {
  const data = JSON.parse(await file.text());
  if (data?.version !== 1 || !Array.isArray(data.notes)) {
    throw new Error("Invalid Notepad Minus export");
  }
  return data.notes.map(decodeNote);
}
