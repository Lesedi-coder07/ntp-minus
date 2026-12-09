import { Plus, Star, Trash } from "lucide-react"
import { useState } from "react"

interface BottomBarProps {
  onAddNote: () => void
  onFavoriteNote: () => void
  onDeleteNote: () => void
}

export default function BottomBar({ onAddNote, onFavoriteNote, onDeleteNote }: BottomBarProps) {
  const [activeButton, setActiveButton] = useState<string | null>(null)

  const handleClick = (action: () => void, buttonId: string) => {
    setActiveButton(buttonId)
    action()
    setTimeout(() => setActiveButton(null), 150)
  }

  return (
    <div
      className="pointer-events-auto flex items-center gap-0.5 glass rounded-2xl p-1 animate-slide-up"
      style={{ animationDelay: '0.1s' }}
    >
      {/* New Note Button */}
      <button
        className={`tooltip btn-micro grid size-11 place-items-center rounded-xl transition-all duration-200 group
          ${activeButton === 'add' ? 'scale-95' : ''}
          hover:bg-[var(--hover-bg)] hover:text-[var(--accent)]`}
        aria-label="New note"
        onClick={() => handleClick(onAddNote, 'add')}
        data-tooltip="New note (⌘J)"
      >
        <Plus className={`w-5 h-5 transition-colors duration-200
          ${activeButton === 'add' ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}
          group-hover:text-[var(--accent)]`}
        />
      </button>

      {/* Favorite Button */}
      <button
        className={`tooltip btn-micro grid size-11 place-items-center rounded-xl transition-all duration-200 group
          ${activeButton === 'favorite' ? 'scale-95' : ''}
          hover:bg-[var(--hover-bg)] hover:text-[var(--accent)]`}
        aria-label="Favorite"
        onClick={() => handleClick(onFavoriteNote, 'favorite')}
        data-tooltip="Favorite"
      >
        <Star className={`w-5 h-5 transition-colors duration-200
          ${activeButton === 'favorite' ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}
          group-hover:text-[var(--accent)]`}
        />
      </button>

      {/* Delete Button */}
      <button
        className={`tooltip btn-micro grid size-11 place-items-center rounded-xl transition-all duration-200 group
          ${activeButton === 'delete' ? 'scale-95' : ''}
          hover:bg-red-50 hover:text-red-500`}
        aria-label="Delete"
        onClick={() => handleClick(onDeleteNote, 'delete')}
        data-tooltip="Delete note"
      >
        <Trash className={`w-5 h-5 transition-colors duration-200
          ${activeButton === 'delete' ? 'text-red-500' : 'text-[var(--text-muted)]'}
          group-hover:text-red-500`}
        />
      </button>
    </div>
  )
}
