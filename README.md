# Notepad Minus

**Notepad Minus** is a minimal, local-first note-taking app designed to keep writers writing. Built for speed, clarity, and focus—no distractions, no cloud required, just you and your words.

## ✨ Features

- **Local-First Architecture**: Your notes are stored locally on your device. No cloud sync, no account required. Complete privacy and peace of mind.
- **Minimal Design**: Clean, distraction-free interface that gets out of your way and keeps you focused on writing.
- **Markdown Support**: Use familiar markdown formatting—bold, italic, headings—all at your fingertips with a simple toolbar.
- **Lightning Fast Search**: Instant search across all your notes with ⌘K (or Ctrl+K). Find anything in milliseconds.
- **Keyboard-Driven**: Masterful keyboard shortcuts for power users. Navigate, search, and format without touching the mouse.
- **Auto-Save**: Your notes save automatically as you type. No "save" buttons, no worrying about losing your work.
- **Open Source**: Built in the open. Contribute, fork, or customize to your heart's content.

## 🚀 Getting Started

### Installation

1. Clone the repository:
```bash
git clone https://github.com/yourusername/ntp-minus.git
cd ntp-minus
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

### macOS desktop app

Install [Rust with rustup](https://rustup.rs/), Node.js, and the Xcode Command Line Tools (`xcode-select --install`). From the repository, run:

```bash
npm ci
npm run desktop:dev
npm run desktop:build
```

The build puts `Notepad Minus.app` under `src-tauri/target/release/bundle/macos/`. The app runs offline and stores notes in `~/Library/Application Support/com.lesedicoder.notepadminus/notes.sqlite3`.

To move browser notes over, open **Keyboard shortcuts** in the web editor and choose **Export notes**. Open the same panel in the desktop editor and choose **Import notes**. Importing the same file again skips notes with IDs already stored on the desktop.

### Usage

- **Create a new note**: Press ⌘J (Mac) or Ctrl+J (Windows/Linux), or click the "+" button in the bottom bar
- **Search notes**: Press ⌘K (Mac) or Ctrl+K (Windows/Linux)
- **Edit title**: Click on the note title to edit
- **Format text**: Use the toolbar buttons for bold, italic, or headings
- **Switch between notes**: Use the search modal (⌘K) to navigate

### Keyboard Shortcuts

- **⌘J / Ctrl+J**: Create a new note
- **⌘K / Ctrl+K**: Open search modal to find and navigate notes
- **Enter** (while editing title): Exit title editing

## 🎨 Design Philosophy

Notepad Minus follows a minimalist design language:

- **Clean typography**: Inter font family for optimal readability
- **Soft colors**: Light grays, subtle blues, and plenty of white space
- **Minimal UI**: Only essential controls, hidden until needed
- **Smooth transitions**: 200ms transitions for a polished feel

## 🛠️ Tech Stack

- **Framework**: Next.js 15 with React
- **Styling**: Tailwind CSS with custom design tokens
- **Rich Text Editor**: Tiptap with StarterKit
- **Storage**: LocalStorage for persistence
- **Language**: TypeScript

## 🔐 Privacy

The web app stores notes in your browser's localStorage. The desktop app stores notes in a local SQLite database. Notes stay on your device.

## 🤝 Contributing

Contributions are welcome! This is an open-source project built for the community.

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## 📝 License

MIT License - feel free to use this project for anything you want.

## 🙏 Acknowledgments

- Inspired by notepads, typewriters, and the joy of writing
- Built with modern web technologies
- Designed for writers who value simplicity and speed

---

Made with ❤️ by David Rammutla

Open source • Local-first • Built for writers
