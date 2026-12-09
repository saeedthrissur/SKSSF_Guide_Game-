# SKSSF Guide Game (3D Mahallu Interactive Learning & Service Game)

An interactive Malayalam 3D driving, learning, and community-service game built with React, Three.js, Vite, and TypeScript—featuring Story Mode, Quick Game Mode, Quiz Mode, an automatic 10x Game Clock with 5 daily Adhan schedules, and strictly aniconic 3D visuals.

---

## Desktop Users (Offline & Local Play Guide)

You can download, extract, and play this game locally on Windows, macOS, or Linux from **`Downloads`**, **`Desktop`**, **`Documents`**, or **any custom folder**—all asset, script, audio, and image paths use relative `./` references so moving the folder never breaks the game.

### 1. Download the ZIP from GitHub
1. Open the repository page on GitHub.
2. Click the green **`<> Code`** button and select **`Download ZIP`**.
3. Save the ZIP file to your `Downloads` folder (or any folder you prefer).

### 2. Extract the ZIP Properly (Important)
Do **not** launch the game from inside the compressed `.zip` preview window.
- **Windows:** Right-click the downloaded `.zip` file → choose **`Extract All...`** → extract into a normal folder (for example, `Downloads\skssf-guide-game` or `Desktop\SKSSF-Game`).
- **macOS:** Double-click the `.zip` file so Finder extracts it into a regular folder.
- **Linux:** Right-click → **`Extract Here`** (or run `unzip <filename>.zip`).

### 3. Install & Launch Locally (Works Offline After First Setup)
Requires **Node.js 18+** (one-time install from [nodejs.org](https://nodejs.org)).

Open a terminal/command prompt inside the extracted folder (wherever you placed it—`Downloads`, `Desktop`, or a custom drive):

```bash
npm install
npm run build
npm run preview
```

Then open the local URL shown in the terminal (for example `http://localhost:4173`) in Chrome, Edge, Firefox, or Safari.

> **Offline Play Tip:** Once `npm install` and `npm run build` have run once, you can launch `npm run preview` (or `npm run dev` on port `3000`) **completely offline** with zero internet connection—all 3D models, textures, Adhan audio, and Malayalam voice clips load locally. You can also install it as a desktop PWA directly from your browser's address bar (`Install App`) for 1-click offline launch.

### 4. Create a 1-Click Desktop Shortcut (Path-Resilient)

#### Windows (`.bat` launcher)
1. Inside your extracted game folder, create a file named **`Play-SKSSF-Game.bat`** with:
   ```bat
   @echo off
   cd /d "%~dp0"
   start "" http://localhost:4173
   npm run preview -- --port 4173
   ```
   *(Because `%~dp0` resolves the folder dynamically, you can keep the game inside `Downloads` or move the folder anywhere later!)*
2. Right-click **`Play-SKSSF-Game.bat`** → **`Send to`** → **`Desktop (create shortcut)`**.
3. Double-click the Desktop shortcut anytime to play!

#### macOS (`.command` launcher)
1. Inside your extracted game folder, create a file named **`Play-SKSSF-Game.command`** with:
   ```bash
   #!/bin/bash
   cd "$(dirname "$0")"
   (sleep 2 && open "http://localhost:4173") &
   npm run preview -- --port 4173
   ```
2. Make it executable once in Terminal:
   ```bash
   chmod +x Play-SKSSF-Game.command
   ```
3. Right-click **`Play-SKSSF-Game.command`** → **`Make Alias`** and drag the alias onto your Desktop.

#### Linux (`.desktop` launcher)
Create `~/Desktop/SKSSF-Guide-Game.desktop` (replace `/path/to/skssf-guide-game` with your extracted folder path):
```ini
[Desktop Entry]
Type=Application
Name=SKSSF Guide Game
Exec=bash -lc 'cd "/path/to/skssf-guide-game" && (sleep 2 && xdg-open http://localhost:4173) & npm run preview -- --port 4173'
Terminal=true
Categories=Game;Education;
```
Then run `chmod +x ~/Desktop/SKSSF-Guide-Game.desktop`.

---

## Development Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run full-stack dev server (`server.ts` + Vite middleware) on port `3000` |
| `npm run build` | Type-check and create production bundle in `dist/` (relative `./` paths) |
| `npm run preview` | Serve the production `dist/` build locally for offline/desktop play |
| `npm run lint` | Run TypeScript type checks (`tsc --noEmit`) |

---

## Developer Documentation & Audit Log
All consolidated project history, architecture, codebase audit findings, and upcoming roadmap items are maintained in a single file:
- `dev-logs/UNIFIED_DEVELOPER_LOG_AND_AUDIT.txt`
