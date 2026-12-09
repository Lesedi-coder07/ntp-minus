# Notepad Minus

A local-first note-taking app for the web and macOS with autosave, rich-text formatting, and keyboard search. The web app stores notes in your browser. The macOS app works offline and stores notes in SQLite.

## Run locally

```bash
git clone https://github.com/Lesedi-coder07/ntp-minus.git
cd ntp-minus
npm ci
npm run dev
```

Open [the editor](http://localhost:3000/app).

## macOS development

Install Rust and the Xcode Command Line Tools (`xcode-select --install`). After running `npm ci`, use `npm run desktop:dev` to launch the app or `npm run desktop:build` to build it. The build places `Notepad Minus.app` in `src-tauri/target/release/bundle/macos/`.

To move browser notes to the desktop app, choose **Export notes** in the web editor’s **Keyboard shortcuts** panel, then choose **Import notes** in the same panel on desktop.

## Keyboard shortcuts

Use `Cmd` on macOS or `Ctrl` on Windows and Linux.

- `Cmd/Ctrl + J` creates a note.
- `Cmd/Ctrl + K` searches notes.
- `Cmd/Ctrl + .` toggles focus mode.

## License

MIT.
