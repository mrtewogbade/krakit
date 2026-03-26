# ◈ InterviewGhost

A desktop AI assistant that is **completely invisible to screen sharing and screen recorders**.

> Built with Tauri 2 + React + Claude API

---

## How the invisibility works

| OS | Mechanism |
|---|---|
| **Windows 10/11** | `SetWindowDisplayAffinity(WDA_EXCLUDEFROMCAPTURE)` — the window renders black/blank in all capture tools |
| **macOS** | `NSWindow.sharingType = .none` — excluded from all screen capture |

Tauri exposes this as a single config flag: `"contentProtected": true` in `tauri.conf.json`.  
The window appears normally on YOUR screen but is invisible to Zoom, Teams, Google Meet, OBS, etc.

---

## Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [Rust](https://rustup.rs/) (stable)
- Tauri prerequisites for your OS: https://tauri.app/start/prerequisites/
- An [Anthropic API key](https://console.anthropic.com/)

---

## Setup & Run

```bash
# 1. Install JS dependencies
npm install

# 2. Run in development
npm run tauri dev

# 3. Build production app
npm run tauri build
```

---

## Usage

1. App starts minimized to the **system tray** (taskbar icon)
2. Click the tray icon to **show/hide** the window
3. On first launch: click ⚙ and enter your **Anthropic API key** (stored locally, never sent anywhere except Anthropic's API)
4. Type your interview question → **Ctrl+Enter** to send
5. Use the **opacity slider** in the title bar to make the window more/less transparent on your screen
6. The window is **always on top** so it stays visible over your video call

---

## Project structure

```
interview-ghost/
├── src/                    # React frontend
│   ├── App.tsx             # Main chat UI + Claude API calls
│   ├── App.css             # Dark glass aesthetic
│   ├── main.tsx
│   └── index.css
├── src-tauri/
│   ├── src/
│   │   ├── main.rs         # Tauri entry point
│   │   └── lib.rs          # Tray icon + window management
│   ├── tauri.conf.json     # ← contentProtected: true is the key line
│   └── Cargo.toml
├── index.html
├── vite.config.ts
└── package.json
```

---

## Key config in `tauri.conf.json`

```json
{
  "app": {
    "windows": [{
      "contentProtected": true,   ← invisible to screen capture
      "alwaysOnTop": true,        ← floats over your video call
      "transparent": true,        ← glass effect
      "decorations": false,       ← custom title bar
      "skipTaskbar": true         ← hidden from taskbar/dock
    }]
  }
}
```

---

## Tips for interviews

- Position the window in a corner that doesn't overlap your face in the camera
- Lower opacity to ~50% so it blends into your screen visually
- Use concise questions — the AI is prompted to respond briefly
- For coding questions, just paste the problem statement

---

## ⚠️ Note on macOS

On macOS, `contentProtected` may require granting Screen Recording permission to the app in **System Settings → Privacy & Security → Screen Recording**. This is a system requirement for apps that interact with screen capture APIs.