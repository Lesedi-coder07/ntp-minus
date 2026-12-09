import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { useEffect, useMemo } from 'react'
import type { Note } from '@/app/storage/notes'

interface TextEditorProps {
  currentNote: Note;
  onContentChange: (content: string) => void;
  onStatsChange?: (stats: { words: number; characters: number }) => void;
}

const ToolbarButton = ({
  onClick,
  isActive,
  tooltip,
  shortcut,
  children
}: {
  onClick: () => void;
  isActive: boolean;
  tooltip: string;
  shortcut: string;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    onMouseDown={event => event.preventDefault()}
    onClick={onClick}
    className={`tooltip btn-micro px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 ${
      isActive
        ? 'bg-[var(--accent-light)] text-[var(--accent)] border border-[var(--hover-border)]'
        : 'bg-transparent text-[var(--text-muted)] border border-transparent hover:bg-[var(--hover-bg)] hover:text-[var(--text-secondary)]'
    }`}
    data-tooltip={`${tooltip} (${shortcut})`}
  >
    {children}
  </button>
);

const TextEditor = ({ currentNote, onContentChange, onStatsChange }: TextEditorProps) => {
  const editor = useEditor({
    extensions: [StarterKit],
    immediatelyRender: false,
    content: currentNote.content.trim() ? currentNote.content : '<p>Start writing...</p>',
    onUpdate: ({ editor }) => onContentChange(editor.getHTML()),
  })

  // Calculate word and character count
  const stats = useMemo(() => {
    if (!editor) return { words: 0, characters: 0 };
    const text = editor.getText();
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const characters = text.length;
    return { words, characters };
  }, [editor?.getText()]);

  // Report stats to parent
  useEffect(() => {
    onStatsChange?.(stats);
  }, [stats, onStatsChange]);

  return (
    <div className='min-h-[400px] animate-fade-in-up' style={{ animationDelay: '0.1s' }}>
      {editor && (
        <div className="mb-6 flex items-center gap-1 transition-opacity duration-300 hide-in-focus">
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleBold().run()}
            isActive={editor.isActive('bold')}
            tooltip="Bold"
            shortcut="⌘B"
          >
            <strong className="font-bold">B</strong>
          </ToolbarButton>
          
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleItalic().run()}
            isActive={editor.isActive('italic')}
            tooltip="Italic"
            shortcut="⌘I"
          >
            <em>I</em>
          </ToolbarButton>

          <div className="w-px h-5 bg-[var(--border-light)] mx-1"></div>
          
          <ToolbarButton
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            isActive={editor.isActive('heading', { level: 1 })}
            tooltip="Heading"
            shortcut="⌘⇧1"
          >
            <strong className="font-semibold">H1</strong>
          </ToolbarButton>

          <ToolbarButton
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            isActive={editor.isActive('bulletList')}
            tooltip="Bullet List"
            shortcut="⌘⇧8"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="9" y1="6" x2="20" y2="6"/>
              <line x1="9" y1="12" x2="20" y2="12"/>
              <line x1="9" y1="18" x2="20" y2="18"/>
              <circle cx="4" cy="6" r="1.5" fill="currentColor"/>
              <circle cx="4" cy="12" r="1.5" fill="currentColor"/>
              <circle cx="4" cy="18" r="1.5" fill="currentColor"/>
            </svg>
          </ToolbarButton>
        </div>
      )}
      
      <EditorContent 
        editor={editor} 
        className="w-full min-h-[400px] border-none outline-none text-[var(--text-secondary)] text-base leading-relaxed my-tiptap-editor"
      />

    </div>
  )
}

export default TextEditor