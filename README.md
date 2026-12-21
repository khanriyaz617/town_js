# Town JavaScript (Town JS)

> A minimal, zero-dependency local JavaScript (ES6+) compiler and DSA practice workbench built with HTML, CSS, Vanilla JS, and Node.js — featuring topic/difficulty folders, auto-numbered files, folder locking, auto-save, and live output.

**Tags:** `javascript` `nodejs` `dsa` `es6` `vanilla-js` `code-editor` `practice` `compiler`

**Town JavaScript** (**Town JS** in short) is a simple, personal **local JavaScript compiler and DSA practice workbench** that runs right on your computer.

It is built using **only**:
- **HTML**
- **CSS**
- **Vanilla JavaScript**
- **Node.js** (built-in modules only — no React, no frameworks, no extra packages needed)

Think of it like a clean, fast, offline **online JavaScript compiler** combined with a simple file organizer for your coding practice.

---

## Table of Contents

1. [What You Need First](#1-what-you-need-first)
2. [How to Install & Run](#2-how-to-install--run)
3. [All Features Explained Simply](#3-all-features-explained-simply)
4. [Keyboard Shortcuts](#4-keyboard-shortcuts)
5. [Folder Structure](#5-folder-structure)
6. [Common Problems & Easy Fixes](#6-common-problems--easy-fixes)
7. [How to Push Your Code to GitHub](#7-how-to-push-your-code-to-github)
8. [Safety Notes](#8-safety-notes)

---

## 1. What You Need First

You only need **Node.js** installed on your computer (version **16 or newer**; version **18+** is recommended).

To check if Node.js is installed, open your terminal and type:

```bash
node -v
```

If you see something like `v18.20.4` or `v20.x.x`, you are ready!
If not, download and install the LTS version from [https://nodejs.org/](https://nodejs.org/).

---

## 2. How to Install & Run

Follow these 4 simple steps:

### Step 1: Open the project folder in your terminal
```bash
cd /var/www/html/town_js
```
*(If you downloaded or cloned it somewhere else, replace that path with your folder location.)*

### Step 2: Run `npm install`
```bash
npm install
```
*(This project has zero external dependencies, so this finishes almost instantly.)*

### Step 3: Start the local server
```bash
npm start
```
You should see:
```text
Town JS running at http://localhost:3000 (Node.js v18.20.4)
Questions directory: /var/www/html/town_js/questions
```

### Step 4: Open it in your browser
Go to:
```text
http://localhost:3000
```

> **Important:** Always open **`http://localhost:3000`** while `npm start` is running.
> Do **not** double-click `index.html` or open it through Apache/PHP — the **Run** button needs the Node.js server to execute your JavaScript files.

### Optional: Use a different port
If port `3000` is busy, run:
```bash
PORT=3001 npm start
```
Then open `http://localhost:3001`.

### How to stop the server
Go back to the terminal where `npm start` is running and press **`Ctrl + C`**.

---

## 3. All Features Explained Simply

### Clean, Simple Workspace
- **Left Sidebar (`FILES`)**: Shows all your topic folders, difficulty folders (`easy`, `medium`, `hard`), and `.js` / `.mjs` files.
- **Code Editor**: A clean, empty JavaScript editor with line numbers and syntax highlighting. No pre-filled code snippets — you write everything yourself.
- **OUTPUT Window**: Shows the real result printed by Node.js (`console.log(...)`) and any errors.
- **Resizable Layout**: Drag the thin horizontal line between the Code Editor and the **OUTPUT** window up or down to make either panel bigger. Your size preference is remembered automatically.

### Folders Organized by Topic → Difficulty
Every practice topic has its own folder inside `questions/`:
```text
questions/nested-loop/easy/
questions/nested-loop/medium/
questions/nested-loop/hard/
```
Each difficulty folder starts counting fresh from **`01`** (`01-...`, `02-...`, ..., `10-...`).

### Live File Counts on Every Folder
Every folder in the left sidebar shows a small count badge:
- A subfolder like `easy`, `medium`, or `hard` shows how many `.js` / `.mjs` files are inside it (for example: `10`).
- A parent folder like `nested-loop` shows the **total** of all files inside all of its subfolders (for example: `30`).
- Whenever you create a new file, both the subfolder count and parent folder count increase automatically.

### Create a New Folder (`+ Folder`)
1. Click **`+ Folder`** at the top of the left sidebar (or hover over any existing folder and click the **new subfolder** icon).
2. Choose where to put it:
   - `questions/ (new topic)` for a brand-new topic (like `array` or `strings`).
   - Or choose any existing folder to make a subfolder inside it.
3. Type the folder name (spaces are automatically turned into hyphens, e.g. `two pointers` → `two-pointers`).
4. For a new topic folder, you can leave the checkbox ticked to **automatically create `easy/`, `medium/`, and `hard/` subfolders**.
5. Click **Create Folder**.

### Create a New JS File (`+ File`)
1. Click **`+ File`** at the top of the left sidebar (or hover over any folder and click the **`+`** icon on that row).
2. Pick or type the folder path (for example `nested-loop/easy`).
3. Type a file name (you don't need to type the number or `.js` — Town JS adds them for you!).
   - **Spaces automatically become underscores (`_`)**.
   - **The next file number is automatically added in front**.
   - **Example:** If `nested-loop/easy` already has 10 files and you type `two sum`, Town JS creates:
     ```text
     questions/nested-loop/easy/11_two_sum.js
     ```
   - **Example:** If a folder is empty and you type `find max`, Town JS creates:
     ```text
     01_find_max.js
     ```
   - A live preview inside the popup always shows the exact file path before you click **Create File**.
4. You can also end the name with `.mjs` if you want an explicit ES module file.

### Lock / Unlock Any Folder (Focus Mode)
Working only on `nested-loop` and don't want to accidentally open `array`?
1. Hover over any folder in the left sidebar.
2. Click the small **lock icon** next to the count badge.
3. The folder immediately **collapses**, dims, and shows an **amber closed padlock** that stays visible.
   - Clicking a locked folder won't open it.
   - Adding new files/subfolders inside it is disabled while locked.
   - It stays locked even when you **refresh the page** (saved in both `localStorage` and `data/progress.json`).
4. Click the **amber padlock icon** again whenever you want to unlock it.

### Smart Refresh Behavior
When you refresh the page:
- **All folders start collapsed** so the sidebar stays clean.
- **Only the parent folder(s) of your currently open file expand automatically**, and that open file is highlighted and scrolled into view.
- If your last open file was inside a folder you locked, Town JS leaves that folder locked and opens the first unlocked file instead.

### Filter / Search Files
Use the **`Filter files...`** search box at the top of the sidebar to quickly find files or folders by name.

### Auto-Save
- You **don't** have to keep clicking Save! As you type, your code automatically saves directly into its `.js` file on disk after a brief pause.
- Switching to another file automatically saves your current file first so you never lose work.
- You can still press **Save** (or `Ctrl + S`) anytime if you want instant confirmation.
- The **Clear** button in the editor toolbar wipes the current editor text quickly.
- The **Clear** button in the **OUTPUT** bar clears old console output.

### Real Node.js Execution & Full ES6+ Support
Your code is executed by **real Node.js** (never browser `eval()`), supporting:
- **All Core JavaScript**: variables, loops, arrays, objects, recursion, regex, timers, JSON, etc.
- **Full ES6+ (ES2015–ES2023+)**:
  - `let` / `const`, arrow functions `() => {}`, template literals `` `hello ${name}` ``
  - Destructuring, spread/rest (`...`), default parameters
  - `class`, inheritance (`extends` / `super`), getters/setters, private `#fields`
  - `Map`, `Set`, `WeakMap`, `WeakSet`, `Symbol`, `BigInt` (`123n`)
  - `Promise`, `async` / `await`, generators (`function*` / `yield`)
  - Optional chaining (`?.`), nullish coalescing (`??`), `structuredClone()`, `.at(-1)`
  - `Proxy` and `Reflect`
- **Both module styles**:
  - Regular `.js` files support CommonJS (`require()` / `module.exports`).
  - `.js` files that use static ES module `import` / `export` or top-level `await` are **automatically detected and run in ES module mode (`ESM`)**.
  - `.mjs` files always run as ES modules.
- **Safety limits**:
  - Code automatically stops after **5 seconds** if you accidentally write an infinite loop.
  - Console output is capped at **256 KB** so a huge `console.log` loop won't freeze your browser.

---

## 4. Keyboard Shortcuts

| Shortcut | What it does |
| --- | --- |
| `Ctrl + Enter` *(Mac: `Cmd + Enter`)* | Save and **Run** the current file with Node.js |
| `Ctrl + S` *(Mac: `Cmd + S`)* | **Save** the current file |
| `Tab` | Indent code (4 spaces) |
| `Shift + Tab` | Remove one level of indentation |
| `Enter` | Smart auto-indent (adds extra indent after `{`, `[`, `(`) |

---

## 5. Folder Structure

```text
town_js/
├── index.html          # Main web page layout
├── css/
│   └── style.css       # VS Code-inspired dark theme styling
├── js/
│   ├── app.js          # Sidebar, folders, locks, auto-save, Run & Output logic
│   └── editor.js       # Code editor, line numbers, ES6+ syntax highlighting
├── server/
│   └── server.js       # Local Node.js server (serves UI + runs your JS files safely)
├── questions/          # Your personal practice files live here
│   └── nested-loop/
│       ├── easy/       # 01–10
│       ├── medium/     # 01–10
│       └── hard/       # 01–10
├── data/
│   └── progress.json   # Remembers your last opened file and locked folders
├── package.json        # Project info and "npm start" command
├── .gitignore          # Files Git should ignore
└── README.md           # This guide
```

> Every solution you write is saved as a normal `.js` file inside `questions/`, so you can also open or edit them in VS Code whenever you want.

---

## 6. Common Problems & Easy Fixes

- **OUTPUT says `Offline` / `Server offline` when clicking Run**
  - Make sure `npm start` is running in your terminal.
  - Make sure the browser address is **`http://localhost:3000`** (not `file:///...` and not `http://localhost/town_js/`).

- **OUTPUT says `(No output. Use console.log() to print results.)`**
  - Your code ran with zero errors, it just didn't print anything! Add `console.log(...)` to see your answer.

- **OUTPUT says `Timed Out`**
  - Your code ran longer than **5 seconds**. Usually this means an infinite loop (for example, forgetting `i++` inside a `while` loop).

- **Error: `EADDRINUSE: address already in use 127.0.0.1:3000`**
  - Another Town JS server is already running on port `3000`. Either open the existing `http://localhost:3000`, stop the old terminal with `Ctrl + C`, or start on a new port:
    ```bash
    PORT=3001 npm start
    ```

- **A new change doesn't show up after updating code**
  - Restart the server (`Ctrl + C`, then `npm start`) and do a hard refresh in your browser (`Ctrl + Shift + R`).

---

## 7. How to Push Your Code to GitHub

Git is already initialized in this project on the **`main`** branch with an initial commit. To put it on GitHub:

1. Go to [GitHub](https://github.com) and create a new **empty** repository (for example: `town-javascript` or `town-js`).
   *(Do **not** tick "Add a README file" or ".gitignore" on GitHub since this folder already has them.)*
2. Connect your local folder to GitHub and push:
   ```bash
   git remote add origin https://github.com/khanriyaz617/town_js.git
   git push -u origin main
   ```

> **Tip:** Whenever you solve more questions or make changes, back them up with:
> ```bash
> git add .
> git commit -m "Update practice solutions"
> git push
> ```

### Installing later on another computer
```bash
git clone https://github.com/khanriyaz617/town_js.git
cd town_js
npm install
npm start
```

---

## 8. Safety Notes

- Designed strictly for **personal local use** — the server only listens on `127.0.0.1` (your own machine).
- Does **not** use browser `eval()` or shell commands (`shell: false`).
- Only `.js` and `.mjs` files inside the `questions/` folder can be opened, saved, or executed — path traversal (`../`) is blocked.

---

## License

MIT
