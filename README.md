<div align="center">

# ⚡ Town JavaScript (`Town JS`)

### Minimal, Zero-Dependency Local JavaScript (ES6+) Compiler & DSA Practice Workbench

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript ES6+](https://img.shields.io/badge/JavaScript_ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-007ACC?style=for-the-badge)
![License: MIT](https://img.shields.io/badge/License-MIT-4B5563?style=for-the-badge)

![Last Commit](https://img.shields.io/github/last-commit/khanriyaz617/town_js?style=flat-square&color=3fb950)
![Repo Size](https://img.shields.io/github/repo-size/khanriyaz617/town_js?style=flat-square&color=007acc)
![GitHub Stars](https://img.shields.io/github/stars/khanriyaz617/town_js?style=flat-square&color=f7df1e)

<p>
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-features">Features</a> •
  <a href="#-how-it-works">How It Works</a> •
  <a href="#-keyboard-shortcuts">Shortcuts</a> •
  <a href="#-project-structure">Structure</a> •
  <a href="#-faq">FAQ</a>
</p>

</div>

**Tags:** `javascript` `nodejs` `dsa` `data-structures` `algorithms` `es6` `vanilla-js` `html5` `css3` `code-editor` `javascript-compiler` `local-compiler` `coding-practice` `zero-dependencies`

> Built with **only HTML, CSS, Vanilla JavaScript, and Node.js built-in modules** — no frameworks, no database, no `eval()`, and zero external dependencies.

---

## 🚀 Quick Start

Requires **Node.js v16+** (`v18+` recommended). Check with `node -v`, or install from [nodejs.org](https://nodejs.org/).

```bash
git clone https://github.com/khanriyaz617/town_js.git
cd town_js
npm install
npm start
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser. *(Press `Ctrl + C` in the terminal to stop, or use `PORT=3001 npm start` for another port.)*

> **Note:** Always open `http://localhost:3000` — opening `index.html` directly won't connect to the Node.js runner.

---

## ✨ Features

- **Topic → Difficulty Organization** — Files live under `questions/<topic>/<easy|medium|hard>/`, with each subfolder numbered fresh from `01`.
- **Live Folder Counts** — Every subfolder shows its file count, and parent folders show the recursive total (auto-updates on create).
- **Create Folders & Files (`+ Folder` / `+ File`)** — Add topics (with optional `easy/`, `medium/`, `hard/` subfolders) or nested folders. New `.js` / `.mjs` files replace spaces with `_`, auto-prefix the next number (`01_`, `11_`), show a live preview, and start with a default `/* ... */` comment header.
- **Smart Commenting** — Toggle multi-line block comments (`/* ... */`) with **`Ctrl + ?`** / **`Ctrl + Shift + /`** (or the **`/* */`** button), and smart line/block toggling with **`Ctrl + /`**. Undo-friendly (`Ctrl + Z`), escapes inner `*/`, and highlights unclosed `/*` blocks as you type.
- **Folder Focus Lock** — Lock any folder with one click to collapse and disable it while focusing elsewhere. Persists across refreshes via `localStorage` and `data/progress.json`.
- **Clean Refresh & Auto-Save** — On refresh, all folders start collapsed except the open file's parent chain, and edits auto-save directly to disk as you type.
- **Real Node.js Execution (Full ES6+)** — Runs files via `child_process.spawn()` (`shell: false`) with full ES6–ES2023+ support (classes, `#private`, `Map`/`Set`, `BigInt`, `async`/`await`, generators, `?.`, `??`, `structuredClone`). Auto-detects `import`/`export`/top-level `await` as ESM while keeping CommonJS `require()` working.
- **Editor & Output Console** — Syntax highlighting, line numbers, auto-indent, file filter search, resizable split pane, 5-second timeout, and 256 KB output cap.

---

## 🧠 How It Works

```mermaid
flowchart LR
    A["Browser UI<br/>(HTML / CSS / Vanilla JS)"] -->|"PUT /api/file<br/>(Auto-Save)"| B["Local Node.js Server<br/>server/server.js"]
    A -->|"POST /api/run<br/>(Run / Ctrl+Enter)"| B
    B -->|"Read / Write"| C[("questions/**/*.js<br/>data/progress.json")]
    B -->|"spawn() • shell: false<br/>5s timeout"| D["Node.js Runtime"]
    D -->|"stdout / stderr / exit"| A
```

---

## ⌨️ Keyboard Shortcuts

| Windows / Linux | macOS | Action |
| :--- | :--- | :--- |
| <kbd>Ctrl</kbd> + <kbd>Enter</kbd> | <kbd>Cmd</kbd> + <kbd>Enter</kbd> | Save and **Run** active file |
| <kbd>Ctrl</kbd> + <kbd>S</kbd> | <kbd>Cmd</kbd> + <kbd>S</kbd> | **Save** active file |
| <kbd>Ctrl</kbd> + <kbd>?</kbd> *(or `Ctrl+Shift+/`)* | <kbd>Cmd</kbd> + <kbd>Shift</kbd> + <kbd>/</kbd> | Toggle **multi-line block comment** (`/* ... */`) |
| <kbd>Ctrl</kbd> + <kbd>/</kbd> | <kbd>Cmd</kbd> + <kbd>/</kbd> | Smart toggle **line (`//`)** or **block (`/* ... */`)** comment |
| <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd> | <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd> | Indent / outdent (4 spaces) |
| <kbd>Enter</kbd> | <kbd>Enter</kbd> | Smart auto-indent (including `/*\|*/`) |

---

## 📁 Project Structure

```text
town_js/
├── index.html          # Minimal workspace layout & modals
├── css/style.css       # VS Code-inspired dark theme
├── js/
│   ├── app.js          # Folder tree, counts, locks, auto-save, runner UI
│   └── editor.js       # Line numbers, ES6+ highlighter, smart comments
├── server/server.js    # Built-in HTTP server + safe Node.js runner
├── questions/          # Practice files (nested-loop: 10/10/10, custom topics)
├── data/progress.json  # Remembers lastSelectedFile & lockedFolders
├── package.json
└── README.md
```

---

## 🛠️ FAQ

<details>
<summary><strong>Why does OUTPUT say <code>Offline</code>?</strong></summary>
Make sure <code>npm start</code> is running and you opened <code>http://localhost:3000</code> (not <code>file://</code> or Apache).
</details>

<details>
<summary><strong>Why does OUTPUT say <code>(No output)</code>?</strong></summary>
Your code ran with no errors — add <code>console.log(...)</code> to print results.
</details>

<details>
<summary><strong>Why did it say <code>Timed Out</code> after 5s?</strong></summary>
Long-running scripts stop automatically at 5 seconds. Check for an infinite loop.
</details>

<details>
<summary><strong>Port <code>3000</code> is already in use / UI changes aren't showing</strong></summary>
Stop the old terminal with <code>Ctrl + C</code>, restart with <code>npm start</code> (or <code>PORT=3001 npm start</code>), and press <code>Ctrl + Shift + R</code> in the browser.
</details>

---

## 🔒 Security & License

Local-only (`127.0.0.1`), no `eval()` or shell execution, strict `questions/` allowlist for `.js`/`.mjs` files, 5s timeout, and 256 KB output cap.

Licensed under the **MIT License** · Happy Coding! 🚀
