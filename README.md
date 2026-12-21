<div align="center">

# ⚡ Town JavaScript (`Town JS`)

### A Minimal, Zero-Dependency Local JavaScript (ES6+) Compiler & DSA Practice Workbench

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript ES6+](https://img.shields.io/badge/JavaScript_ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-007ACC?style=for-the-badge)
![License: MIT](https://img.shields.io/badge/License-MIT-4B5563?style=for-the-badge)

![Last Commit](https://img.shields.io/github/last-commit/khanriyaz617/town_js?style=flat-square&color=3fb950)
![Repo Size](https://img.shields.io/github/repo-size/khanriyaz617/town_js?style=flat-square&color=007acc)
![GitHub Stars](https://img.shields.io/github/stars/khanriyaz617/town_js?style=flat-square&color=f7df1e)
![Issues](https://img.shields.io/github/issues/khanriyaz617/town_js?style=flat-square&color=e5b567)

<p>
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-features">Features</a> •
  <a href="#-how-it-works">How It Works</a> •
  <a href="#-keyboard-shortcuts">Shortcuts</a> •
  <a href="#-project-structure">Structure</a> •
  <a href="#-troubleshooting--faq">FAQ</a> •
  <a href="#-github-workflow">GitHub</a>
</p>

</div>

---

> **Town JavaScript (Town JS)** gives you the speed of an online JavaScript compiler with the control of a local VS Code-inspired workspace — built with **only HTML, CSS, Vanilla JavaScript, and Node.js built-in modules**. No React, no build tools, no database, and zero `npm` packages to install.

**Discoverability Tags:** `javascript` `nodejs` `dsa` `data-structures` `algorithms` `es6` `vanilla-js` `html5` `css3` `code-editor` `javascript-compiler` `local-compiler` `coding-practice` `beginner-friendly` `zero-dependencies`

---

## ✨ Why Town JS?

| Benefit | Town JS | Typical Online Compilers |
| :--- | :---: | :---: |
| **Works 100% offline on your machine** | ✅ | ❌ |
| **Real Node.js runtime (no browser `eval()`)** | ✅ | ⚠️ Varies |
| **Saves every solution as a real `.js` / `.mjs` file** | ✅ | ❌ |
| **Organize by Topic → Easy / Medium / Hard** | ✅ | ❌ |
| **Auto-numbered files (`01_`, `11_`, …) & live counts** | ✅ | ❌ |
| **Folder Focus Lock (persists on refresh)** | ✅ | ❌ |
| **Zero external dependencies or accounts** | ✅ | ❌ |

---

## 📋 Prerequisites

You only need **Node.js** (**v16+**; **v18+** recommended). Check your version:

```bash
node -v
```

Don't have Node.js yet? Download the LTS installer from **[nodejs.org](https://nodejs.org/)**.

---

## 🚀 Quick Start

Get up and running in 4 simple steps:

### 1. Clone the repository
```bash
git clone https://github.com/khanriyaz617/town_js.git
cd town_js
```

### 2. Install (zero dependencies — instant)
```bash
npm install
```

### 3. Start the local Node.js server
```bash
npm start
```

You should see:
```text
Town JS running at http://localhost:3000 (Node.js v18.20.4)
Questions directory: <path-to>/town_js/questions
```

### 4. Open in your browser
Visit **[http://localhost:3000](http://localhost:3000)** and start coding!

> **Important:** Always open `http://localhost:3000` while `npm start` is running. Opening `index.html` directly (`file://`) or through Apache/PHP will **not** connect to the Node.js runner.

<details>
<summary><strong>⚙️ Need a custom port or want to stop the server?</strong></summary>

<br>

- **Run on another port** (useful if `3000` is busy):
  ```bash
  PORT=3001 npm start
  ```
  Then open **[http://localhost:3001](http://localhost:3001)**.
- **Stop the server:** Press **`Ctrl + C`** in the terminal where `npm start` is running.

</details>

---

## 🔥 Features

### 1. Clean Compiler-First Interface
- **Left Sidebar (`FILES`)** — Recursive folder tree organized by **topic → difficulty (`easy` / `medium` / `hard`)**.
- **Code Editor** — Empty canvas with synced line numbers, ES6+ syntax highlighting, and smart auto-indentation. No pre-filled snippets — you write every line yourself.
- **OUTPUT Console** — Live `stdout`, `stderr`, exit code, execution mode (`ESM` when auto-detected), and execution time in milliseconds.
- **Resizable Split View** — Drag the horizontal divider between the Editor and **OUTPUT** panel to resize; your layout is saved automatically.

### 2. Smart Folder & File Organization
- **Live Recursive Counts** — Every subfolder displays its file count (e.g., `easy: 10`), and every parent topic folder displays the **total** count across all subfolders (e.g., `nested-loop: 30`). Counts update instantly when you add files.
- **Fresh Numbering per Folder** — Each difficulty folder (`easy`, `medium`, `hard`) starts cleanly at `01`.
- **Create New Folders (`+ Folder`)** — Add a new topic folder (with an optional checkbox to auto-create `easy/`, `medium/`, and `hard/` subfolders) or a nested subfolder inside any existing folder. Spaces are converted to hyphens (`two pointers` → `two-pointers`).
- **Create New Files (`+ File`)** — Hover any folder row and click **`+`** (or click **`+ File`** in the header):
  - **Spaces automatically become underscores (`_`)**.
  - **The next sequence number is automatically prefixed** (`01_`, `02_`, …, `11_`).
  - **Live path preview** shows the exact filename before you create it.
  - Supports both **`.js`** and **`.mjs`** files.

  | Folder | Existing Files | You Type | Created File |
  | :--- | :---: | :--- | :--- |
  | `nested-loop/easy` | `10` | `two sum` | `questions/nested-loop/easy/11_two_sum.js` |
  | `array/easy` | `0` | `find max` | `questions/array/easy/01_find_max.js` |
  | `array/medium` | `1` | `02 rotate array` | `questions/array/medium/02_rotate_array.js` |

### 3. Focus Mode: Folder Lock & Smart Refresh
- **Lock Any Folder** — Hover a folder and click the **lock icon** to collapse and lock it.
  - Locked folders display a persistent amber padlock, dim out, block accidental expansion, and hide their **add** buttons.
  - Lock state persists across page refreshes (saved in both `localStorage` and `data/progress.json`).
  - Click the amber padlock again to unlock instantly.
- **Clean Refresh State** — Every refresh starts with **all folders collapsed**, automatically expands **only** the parent chain of your active open file, and highlights/scrolls that file into view.

### 4. Auto-Save & Search
- **Automatic Saving** — Edits save straight to disk as you type and flush automatically before switching files.
- **Instant Filtering** — Use **`Filter files...`** to search across all folder and file names (locked folders stay shut while filtering).
- **One-Click Clear** — Separate **Clear** buttons for the editor and the **OUTPUT** console.

### 5. Real Node.js Execution & Full ES6+ Support

<details>
<summary><strong>Click to view all supported Core JS & ES6+ features</strong></summary>

<br>

- **Variables & Functions:** `let`, `const`, `var`, arrow functions `() => {}`, default/rest parameters
- **Syntax & Operators:** Template literals, destructuring, spread `...`, optional chaining `?.`, nullish coalescing `??`, numeric separators (`1_000_000`)
- **OOP:** `class`, `extends`, `super`, `static`, getters/setters, private `#fields`
- **Collections & Types:** `Map`, `Set`, `WeakMap`, `WeakSet`, `Symbol`, `BigInt` (`123n`), `ArrayBuffer`, `TypedArray`
- **Async & Meta:** `Promise`, `async`/`await`, top-level `await`, generators (`function*`/`yield`), `Proxy`, `Reflect`, `structuredClone()`, `.at(-1)`
- **Modules:**
  - Regular `.js` files support CommonJS (`require()` / `module.exports`).
  - `.js` files using static `import` / `export` or top-level `await` are **auto-detected** and run via `node --input-type=module`.
  - `.mjs` files run natively as ES modules.
- **Execution Guards:** Automatic **5-second timeout** (stops infinite loops) and **256 KB output cap**.

</details>

---

## 🧠 How It Works

```mermaid
flowchart LR
    A["Browser UI<br/>(HTML / CSS / Vanilla JS)"] -->|"PUT /api/file<br/>(Auto-Save)"| B["Local Node.js Server<br/>server/server.js"]
    A -->|"POST /api/run<br/>(Run / Ctrl+Enter)"| B
    B -->|"Reads / Writes"| C[("questions/**/*.js<br/>data/progress.json")]
    B -->|"child_process.spawn()<br/>shell: false • 5s timeout"| D["Node.js Process"]
    D -->|"stdout / stderr / exit code"| A
```

---

## ⌨️ Keyboard Shortcuts

| Shortcut (Windows / Linux) | Shortcut (macOS) | Action |
| :--- | :--- | :--- |
| <kbd>Ctrl</kbd> + <kbd>Enter</kbd> | <kbd>Cmd</kbd> + <kbd>Enter</kbd> | Save and **Run** the active file |
| <kbd>Ctrl</kbd> + <kbd>S</kbd> | <kbd>Cmd</kbd> + <kbd>S</kbd> | **Save** the active file |
| <kbd>Tab</kbd> | <kbd>Tab</kbd> | Indent selection / line (4 spaces) |
| <kbd>Shift</kbd> + <kbd>Tab</kbd> | <kbd>Shift</kbd> + <kbd>Tab</kbd> | Outdent selection / line |
| <kbd>Enter</kbd> | <kbd>Enter</kbd> | Auto-indent after `{`, `[`, `(` |

---

## 📁 Project Structure

```text
town_js/
├── index.html          # Minimal workspace layout & modals
├── css/
│   └── style.css       # VS Code-inspired dark theme
├── js/
│   ├── app.js          # Recursive tree, locks, counts, auto-save, runner UI
│   └── editor.js       # Line numbers, ES6+ highlighter, shortcuts
├── server/
│   └── server.js       # Built-in HTTP server + safe Node.js runner
├── questions/          # Your personal JS practice files
│   ├── array/
│   │   └── easy/
│   └── nested-loop/
│       ├── easy/       # 01–10
│       ├── medium/     # 01–10
│       └── hard/       # 01–10
├── data/
│   └── progress.json   # Saves lastSelectedFile & lockedFolders
├── package.json        # Scripts (npm start) & metadata
├── .gitignore          # Ignored files
└── README.md           # Documentation
```

<details>
<summary><strong>📂 View included <code>nested-loop</code> practice files (30 files)</strong></summary>

<br>

| # | Easy (`nested-loop/easy/`) | Medium (`nested-loop/medium/`) | Hard (`nested-loop/hard/`) |
| :-: | :--- | :--- | :--- |
| `01` | `01-match-schedule.js` | `01-clean-the-list.js` | `01-exact-budget-streak.js` |
| `02` | `02-handshakes.js` | `02-vote-count.js` | `02-no-repeat-playlist.js` |
| `03` | `03-total-sales.js` | `03-common-courses.js` | `03-sorting-cards.js` |
| `04` | `04-sales-per-shop.js` | `04-leaders.js` | `04-rotate-a-photo.js` |
| `05` | `05-class-toppers.js` | `05-next-warmer-reading.js` | `05-spiral-walk.js` |
| `06` | `06-growing-history.js` | `06-bubble-sort.js` | `06-diagonal-groups.js` |
| `07` | `07-gift-card-pairs.js` | `07-selection-sort.js` | `07-power-failure.js` |
| `08` | `08-duplicate-roll-number.js` | `08-subject-totals.js` | `08-balanced-trio.js` |
| `09` | `09-merge-pages.js` | `09-flip-the-report.js` | `09-trapped-rainwater.js` |
| `10` | `10-cheaper-later.js` | `10-best-profit-streak.js` | `10-largest-square-plot.js` |

</details>

---

## 🛠️ Troubleshooting & FAQ

<details>
<summary><strong>OUTPUT says <code>Offline</code> or <code>Server offline</code> when I click Run</strong></summary>

<br>

Make sure `npm start` is running in your terminal and that you opened **`http://localhost:3000`** (not `file:///...` and not an Apache URL like `http://localhost/town_js/`).

</details>

<details>
<summary><strong>OUTPUT says <code>(No output. Use console.log() to print results.)</code></strong></summary>

<br>

Your code ran cleanly with exit code `0`, but nothing was printed. Add `console.log(...)` to display your result.

</details>

<details>
<summary><strong>OUTPUT says <code>Timed Out</code> after 5 seconds</strong></summary>

<br>

Town JS stops long-running scripts after 5 seconds to protect your machine. Check your loops for missing increments or exit conditions (e.g., forgetting `i++` inside a `while` loop).

</details>

<details>
<summary><strong>Error: <code>EADDRINUSE: address already in use 127.0.0.1:3000</code></strong></summary>

<br>

Another Town JS server is already using port `3000`. Either open the running instance at `http://localhost:3000`, stop the old terminal with `Ctrl + C`, or start on a different port:
```bash
PORT=3001 npm start
```

</details>

<details>
<summary><strong>New UI changes aren't showing up after pulling/updating code</strong></summary>

<br>

Restart the Node.js server (`Ctrl + C`, then `npm start`) and press **`Ctrl + Shift + R`** in your browser for a hard refresh.

</details>

---

## 🔄 GitHub Workflow

Whenever you solve new problems or add folders, back up your progress:

```bash
git status
git add .
git commit -m "Add new practice solutions"
git push
```

<details>
<summary><strong>Setting up the remote on a fresh local copy?</strong></summary>

<br>

```bash
git remote add origin https://github.com/khanriyaz617/town_js.git
git push -u origin main
```

</details>

---

## 🔒 Security Notes

- **Local-only:** Server binds strictly to `127.0.0.1`.
- **No `eval()` or shell injection:** Runs files via `child_process.spawn(process.execPath, ..., { shell: false })`.
- **Strict allowlist:** Only `.js` and `.mjs` files inside `questions/` can be read, edited, created, or executed; path traversal (`../`) and hidden dotfiles are rejected.
- **Resource guards:** 5-second execution timeout, 256 KB output cap, and 1 MB request body limit.

---

## 📄 License

This project is open source under the **MIT License**.

<div align="center">

Made for focused daily JavaScript practice · **Happy Coding!** 🚀

[⬆ Back to Top](#-town-javascript-town-js)

</div>
