'use client'
import { useState, useEffect, useCallback, useMemo } from "react"
import TextEditor from "@/components/notes/TextEditor"
import { Eye, EyeOff, Keyboard, Moon, Sun } from "lucide-react"
import BottomBar from "@/components/navigation/bottom-bar"
import SpotlightModal from "@/components/navigation/modal"
import { isTauri } from "@tauri-apps/api/core"
import { createNote, exportNotes, importNotes, type Note } from "../storage/notes"
import { useNotebook } from "../storage/use-notebook"

// Helper function to format relative time
function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - new Date(date).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHour < 24) return `${diffHour}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function Home() {
  const [updatingTitle, setUpdatingTitle] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [wordCount, setWordCount] = useState({ words: 0, characters: 0 });
  const [darkMode, setDarkMode] = useState<boolean | null>(null);
  const [desktop, setDesktop] = useState(false);
  const [importMessage, setImportMessage] = useState("");
  const { notebook, update, loadFailed, saveFailed, retryLoad, retrySave } = useNotebook();
  const notes = notebook?.notes ?? [];
  const currentNote = notes.find(note => note.id === notebook?.currentNoteId);

  useEffect(() => {
    setDesktop(isTauri());
    const stored = localStorage.getItem("darkMode");
    setDarkMode(stored === null ? window.matchMedia("(prefers-color-scheme: dark)").matches : stored === "true");
  }, []);

  useEffect(() => {
    if (darkMode === null) return;
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("darkMode", String(darkMode));
  }, [darkMode]);

  const updateNote = (id: string, fields: Pick<Note, "title"> | Pick<Note, "content">) => {
    const updatedAt = new Date();
    update(previous => ({
      ...previous,
      notes: previous.notes.map(note => note.id === id ? { ...note, ...fields, updatedAt } : note),
    }));
  };

  const handleNoteSelect = (note: Note) => {
    setUpdatingTitle(false);
    update(previous => previous.currentNoteId === note.id ? previous : { ...previous, currentNoteId: note.id });
    setShowSearchModal(false);
  };

  const handleNewNote = useCallback(() => {
    setUpdatingTitle(false);
    const note = createNote();
    update(previous => ({
      notes: [...previous.notes, note],
      currentNoteId: note.id,
    }));
  }, [update]);

  const handleDeleteNote = () => {
    if (!currentNote) return;
    setUpdatingTitle(false);
    update(previous => {
      const remaining = previous.notes.filter(note => note.id !== currentNote.id);
      const first = remaining[0] ?? createNote();
      return {
        notes: remaining.length ? remaining : [first],
        currentNoteId: first.id,
      };
    });
  };

  const handleImport = async (file: File) => {
    try {
      const imported = await importNotes(file);
      update(previous => {
        const ids = new Set(previous.notes.map(note => note.id));
        const added = imported.filter(note => {
          if (ids.has(note.id)) return false;
          ids.add(note.id);
          return true;
        });
        setImportMessage(added.length ? `Imported ${added.length} ${added.length === 1 ? "note" : "notes"}.` : "No new notes found.");
        return added.length ? { ...previous, notes: [...previous.notes, ...added] } : previous;
      });
    } catch {
      setImportMessage("Choose a valid Notepad Minus notes export.");
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl/Cmd + K: Open search
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowSearchModal(prev => !prev);
        return;
      }
      
      // Ctrl/Cmd + J: New note
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "j" && !e.shiftKey) {
        e.preventDefault();
        handleNewNote();
        return;
      }

      // Ctrl/Cmd + .: Toggle focus mode
      if ((e.ctrlKey || e.metaKey) && e.key === ".") {
        e.preventDefault();
        setFocusMode(prev => !prev);
        return;
      }

      // ?: Toggle shortcuts panel (only when not typing)
      if (e.key === "?" && !updatingTitle) {
        const target = e.target;
        if (target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea"))) {
          return;
        }

        e.preventDefault();
        setShowShortcuts(prev => !prev);
      }

      // Escape: Close shortcuts panel
      if (e.key === "Escape" && showShortcuts) {
        setShowShortcuts(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleNewNote, updatingTitle, showShortcuts])

  // Formatted timestamp
  const lastUpdated = useMemo(() => {
    if (!currentNote?.updatedAt) return null;
    return formatRelativeTime(currentNote.updatedAt);
  }, [currentNote?.updatedAt]);


  return (
    <div className={focusMode ? 'focus-mode' : ''}>
      {/* Search Button */}
      <div className="w-full flex justify-center items-center fixed top-5 left-0 z-40 pointer-events-none hide-in-focus">
        <button
          onClick={() => setShowSearchModal(true)}
          className="pointer-events-auto flex items-center gap-2 px-4 py-2.5 rounded-xl glass glass-hover text-[var(--text-secondary)] font-medium text-sm transition-all duration-200 animate-fade-in-up"
          aria-label="Open search"
        >
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" className="text-[var(--text-muted)]">
            <circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.5"/>
            <path d="M15 15l-2.5-2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          <span className="hidden sm:inline">Search...</span>
          <span className="kbd ml-1">⌘K</span>
        </button>
      </div>

      {/* Focus Mode Toggle */}
      <button
        onClick={() => setFocusMode(!focusMode)}
        className={`fixed top-5 right-5 z-40 p-2.5 rounded-xl glass transition-all duration-300 btn-micro
          ${focusMode ? 'opacity-30 hover:opacity-100' : 'opacity-100'}`}
        aria-label={focusMode ? "Exit focus mode" : "Enter focus mode"}
        title={focusMode ? "Exit focus mode (⌘.)" : "Focus mode (⌘.)"}
      >
        {focusMode ? (
          <EyeOff className="w-4 h-4 text-[var(--text-muted)]" />
        ) : (
          <Eye className="w-4 h-4 text-[var(--text-muted)]" />
        )}
      </button>

      {/* Dark Mode Toggle */}
      <button
        onClick={() => setDarkMode(!darkMode)}
        className={`fixed top-5 right-16 z-40 p-2.5 rounded-xl glass transition-all duration-300 btn-micro
          ${focusMode ? 'opacity-30 hover:opacity-100' : 'opacity-100'}`}
        aria-label={darkMode ? "Light mode" : "Dark mode"}
        title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
      >
        {darkMode ? (
          <Sun className="w-4 h-4 text-[var(--text-muted)]" />
        ) : (
          <Moon className="w-4 h-4 text-[var(--text-muted)]" />
        )}
      </button>

      {/* Keyboard Shortcuts Help */}
      <button
        onClick={() => setShowShortcuts(!showShortcuts)}
        className="fixed top-5 right-[108px] z-40 p-2.5 rounded-xl glass transition-all duration-200 btn-micro hide-in-focus"
        aria-label="Keyboard shortcuts"
        title="Keyboard shortcuts (?)"
      >
        <Keyboard className="w-4 h-4 text-[var(--text-muted)]" />
      </button>

      {/* Shortcuts Panel */}
      {showShortcuts && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={() => setShowShortcuts(false)}>
          <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" />
          <div 
            className="relative glass rounded-2xl p-6 w-full max-w-sm animate-scale-in"
            onClick={e => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4">Keyboard Shortcuts</h3>
            <div className="space-y-3">
              {[
                { keys: '⌘ K', action: 'Search notes' },
                { keys: '⌘ J', action: 'New note' },
                { keys: '⌘ .', action: 'Toggle focus mode' },
                { keys: '⌘ B', action: 'Bold text' },
                { keys: '⌘ I', action: 'Italic text' },
                { keys: '?', action: 'Show shortcuts' },
                { keys: 'ESC', action: 'Close dialogs' },
              ].map(({ keys, action }) => (
                <div key={keys} className="flex items-center justify-between">
                  <span className="text-sm text-[var(--text-secondary)]">{action}</span>
                  <span className="kbd">{keys}</span>
                </div>
              ))}
            </div>
            {notebook && (
              <div className="mt-5 border-t border-[var(--border-light)] pt-3">
                {desktop ? (
                  <>
                    <label className="cursor-pointer text-sm text-[var(--accent)] focus-within:underline">
                      Import notes
                      <input
                        className="sr-only"
                        type="file"
                        accept=".json,application/json"
                        onChange={event => {
                          const file = event.currentTarget.files?.[0];
                          event.currentTarget.value = "";
                          if (file) void handleImport(file);
                        }}
                      />
                    </label>
                    {importMessage && <p className="mt-2 text-sm text-[var(--text-secondary)]" role="status">{importMessage}</p>}
                  </>
                ) : (
                  <button className="text-sm text-[var(--accent)]" onClick={() => exportNotes(notes)}>
                    Export notes
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Search Modal */}
      {showSearchModal && (
        <SpotlightModal
          notes={notes}
          onClose={() => setShowSearchModal(false)}
          onNoteSelect={handleNoteSelect}
        />
      )}

      {/* Main Content */}
      <div className="flex flex-row justify-center mt-20 pb-24">
        <div className={`w-full max-w-3xl mt-8 px-8 mx-auto transition-all duration-300 ${focusMode ? 'max-w-2xl' : ''}`}>
          {(loadFailed || saveFailed) && (
            <div className="mb-4 text-sm text-[var(--text-primary)]" role="alert">
              {loadFailed ? "Could not load your notes." : "Could not save your changes."}{" "}
              <button className="underline" onClick={loadFailed ? retryLoad : retrySave}>Retry</button>
            </div>
          )}
          {currentNote ? (
            <>
              {/* Title Section */}
              {!updatingTitle ? (
                <div
                  className="cursor-pointer group mb-2 animate-fade-in"
                  onClick={() => setUpdatingTitle(true)}
                  title="Click to edit title"
                >
                  <h1 className="title-editable text-3xl font-bold text-[var(--text-primary)] tracking-tight leading-tight">
                    {currentNote.title}
                  </h1>
                </div>
              ) : (
                <div className="mb-2 animate-fade-in">
                  <input
                    type="text"
                    value={currentNote.title}
                    placeholder="Title"
                    onChange={event => updateNote(currentNote.id, { title: event.currentTarget.value })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        setUpdatingTitle(false);
                      }
                    }}
                    onBlur={() => setUpdatingTitle(false)}
                    className="outline-none border-b-2 border-[var(--accent)] h-12 w-full text-3xl font-bold px-0 text-[var(--text-primary)] tracking-tight leading-tight bg-transparent placeholder:text-[var(--text-muted)]"
                    autoFocus
                  />
                </div>
              )}

              {/* Last Updated Timestamp */}
              {lastUpdated && (
                <div className="text-xs text-[var(--text-muted)] mb-6 animate-fade-in hide-in-focus" style={{ animationDelay: '0.05s' }}>
                  Updated {lastUpdated}
                </div>
              )}
            
              <TextEditor
                key={currentNote.id}
                currentNote={currentNote}
                onContentChange={content => updateNote(currentNote.id, { content })}
                onStatsChange={setWordCount}
              />
            </>
          ) : null}
        </div>

        <BottomBar onAddNote={handleNewNote} onFavoriteNote={() => {}} onDeleteNote={handleDeleteNote} />
      </div>

      {/* Word Count Status Bar */}
      {currentNote && (
        <div className="fixed bottom-20 left-0 w-full flex justify-center pointer-events-none z-30 hide-in-focus">
          <div className="text-xs text-[var(--text-muted)] animate-fade-in bg-[var(--background)]/80 backdrop-blur-sm px-4 py-1.5 rounded-full">
            {wordCount.words} {wordCount.words === 1 ? 'word' : 'words'} · {wordCount.characters} {wordCount.characters === 1 ? 'character' : 'characters'}
          </div>
        </div>
      )}
    </div>
  )
}
