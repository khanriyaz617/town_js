/* Town JS — Local JavaScript compiler with recursive folder/file explorer. */
(function () {
    "use strict";

    const STORAGE_KEYS = {
        consoleHeight: "townjs:consoleHeightPct",
        lockedFolders: "townjs:lockedFolders"
    };

    function readLocalLockedFolders() {
        try {
            const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.lockedFolders) || "[]");
            return Array.isArray(raw) ? raw.filter((p) => typeof p === "string" && p.trim()) : [];
        } catch {
            return [];
        }
    }

    function writeLocalLockedFolders(list) {
        try {
            localStorage.setItem(STORAGE_KEYS.lockedFolders, JSON.stringify([...new Set(list)].sort()));
        } catch {}
    }
    const AUTO_SAVE_DELAY_MS = 500;
    const DIFF_NAMES = new Set(["easy", "medium", "hard"]);

    const state = {
        tree: [],
        folders: [],
        folderMeta: {},
        activePath: "",
        lastSavedCode: "",
        search: "",
        collapsedFolders: new Set(),
        lockedFolders: new Set(),
        dirty: false,
        running: false,
        serverConnected: false,
        autoSaveTimer: null
    };

    const el = {
        nodeVersionLabel: document.getElementById("node-version-label"),
        sidebar: document.getElementById("sidebar"),
        sidebarToggle: document.getElementById("sidebar-toggle"),
        sidebarBackdrop: document.getElementById("sidebar-backdrop"),
        newFolderBtn: document.getElementById("new-folder-btn"),
        newFileBtn: document.getElementById("new-file-btn"),
        fileSearch: document.getElementById("file-search"),
        fileTree: document.getElementById("file-tree"),

        editorFilename: document.getElementById("editor-filename"),
        saveIndicator: document.getElementById("save-indicator"),
        runBtn: document.getElementById("run-btn"),
        saveBtn: document.getElementById("save-btn"),
        commentBtn: document.getElementById("comment-btn"),
        clearEditorBtn: document.getElementById("clear-editor-btn"),
        statusFile: document.getElementById("status-file"),
        cursorPos: document.getElementById("cursor-pos"),

        workspacePane: document.getElementById("workspace-pane"),
        consoleSection: document.getElementById("console-section"),
        execStatus: document.getElementById("exec-status"),
        execMeta: document.getElementById("exec-meta"),
        clearConsoleBtn: document.getElementById("clear-console-btn"),
        consoleBody: document.getElementById("console-body"),
        hSplitter: document.getElementById("h-splitter"),

        newFolderDialog: document.getElementById("new-folder-dialog"),
        newFolderForm: document.getElementById("new-folder-form"),
        newFolderParent: document.getElementById("new-folder-parent"),
        newFolderName: document.getElementById("new-folder-name"),
        withDiffWrap: document.getElementById("with-diff-wrap"),
        withDiffCheckbox: document.getElementById("with-difficulties-checkbox"),
        newFolderPreview: document.getElementById("new-folder-preview"),
        newFolderError: document.getElementById("new-folder-error"),
        newFolderCancel: document.getElementById("new-folder-cancel"),

        newFileDialog: document.getElementById("new-file-dialog"),
        newFileForm: document.getElementById("new-file-form"),
        newFileFolder: document.getElementById("new-file-folder"),
        folderSuggestions: document.getElementById("folder-suggestions"),
        newFilenameInput: document.getElementById("new-filename-input"),
        newFilePreview: document.getElementById("new-file-preview"),
        newFileError: document.getElementById("new-file-error"),
        newFileCancel: document.getElementById("new-file-cancel"),

        toast: document.getElementById("toast")
    };

    let toastTimer = null;

    function showToast(message, type) {
        el.toast.textContent = message;
        el.toast.className = "toast" + (type ? ` is-${type}` : "");
        el.toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            el.toast.hidden = true;
        }, 2600);
    }

    function setSaveStatus(kind, text) {
        el.saveIndicator.className = `save-indicator is-${kind}`;
        el.saveIndicator.textContent = text;
    }

    function showConsoleMessage(statusKind, statusText, message, isError) {
        el.execStatus.className = `exec-status status-${statusKind}`;
        el.execStatus.textContent = statusText;
        el.execMeta.textContent = "";
        el.consoleBody.innerHTML = "";
        const block = document.createElement("pre");
        block.className = isError ? "console-stderr-block" : "console-output-block";
        block.textContent = message;
        el.consoleBody.appendChild(block);
    }

    async function apiFetch(url, options) {
        const res = await fetch(url, {
            headers: { "Content-Type": "application/json" },
            ...options
        });
        const contentType = res.headers.get("content-type") || "";
        let data = {};
        if (contentType.includes("application/json")) {
            data = await res.json().catch(() => ({}));
        } else if (!res.ok) {
            throw new Error(
                "Node.js API not reachable. Start the server with \"npm start\" and open http://localhost:3000"
            );
        }
        if (!res.ok) {
            throw new Error(data.error || `Request failed (${res.status})`);
        }
        return data;
    }

    const editor = window.TownEditor.createEditor({
        textarea: document.getElementById("code-editor"),
        lineNumbers: document.getElementById("line-numbers"),
        highlightPre: document.getElementById("code-highlight"),
        highlightCode: document.getElementById("code-highlight-inner"),
        cursorPosEl: el.cursorPos,
        onInput: handleEditorInput,
        onSave: () => saveCurrentFile(true),
        onRun: () => runCurrentFile()
    });

    function handleEditorInput(code) {
        if (!state.activePath) return;
        const isChanged = code !== state.lastSavedCode;
        state.dirty = isChanged;
        if (isChanged) {
            setSaveStatus("dirty", "Unsaved");
            clearTimeout(state.autoSaveTimer);
            state.autoSaveTimer = setTimeout(() => saveCurrentFile(false), AUTO_SAVE_DELAY_MS);
        } else {
            clearTimeout(state.autoSaveTimer);
            setSaveStatus("saved", "Saved");
        }
    }

    function sanitizeSegment(raw) {
        return String(raw || "")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9\-_ ]+/g, "")
            .replace(/\s+/g, "-")
            .replace(/-+/g, "-")
            .replace(/^[-_]+|[-_]+$/g, "");
    }

    function sanitizePathPreview(raw) {
        return String(raw || "")
            .replace(/\\/g, "/")
            .split("/")
            .map(sanitizeSegment)
            .filter(Boolean)
            .join("/");
    }

    // ── Modals: New Folder & New File ────────────────────────────────────────
    function updateNewFolderPreview() {
        const parent = el.newFolderParent.value;
        const name = sanitizeSegment(el.newFolderName.value) || "<folder>";
        const base = parent ? `questions/${parent}/${name}/` : `questions/${name}/`;
        const isRoot = parent === "";
        el.withDiffWrap.hidden = !isRoot;
        el.newFolderPreview.textContent = isRoot && el.withDiffCheckbox.checked
            ? `${base}  (+ easy/, medium/, hard/)`
            : base;
    }

    function openNewFolderModal(defaultParent) {
        el.newFolderParent.innerHTML = "";
        const rootOpt = document.createElement("option");
        rootOpt.value = "";
        rootOpt.textContent = "questions/ (new topic)";
        el.newFolderParent.appendChild(rootOpt);

        for (const folder of state.folders) {
            const opt = document.createElement("option");
            opt.value = folder;
            opt.textContent = `questions/${folder}/`;
            el.newFolderParent.appendChild(opt);
        }

        el.newFolderParent.value = defaultParent && state.folders.includes(defaultParent) ? defaultParent : "";
        el.newFolderName.value = "";
        el.withDiffCheckbox.checked = el.newFolderParent.value === "";
        el.newFolderError.hidden = true;
        updateNewFolderPreview();

        if (typeof el.newFolderDialog.showModal === "function") {
            el.newFolderDialog.showModal();
        }
        el.newFolderName.focus();
    }

    function sanitizeFileBasePreview(raw) {
        return String(raw || "")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9\-_ ]+/g, "")
            .replace(/\s+/g, "_")
            .replace(/_+/g, "_")
            .replace(/^[-_]+|[-_]+$/g, "");
    }

    function updateNewFilePreview() {
        const folder = sanitizePathPreview(el.newFileFolder.value);
        const rawName = el.newFilenameInput.value.trim();
        const ext = /\.mjs$/i.test(rawName) ? ".mjs" : ".js";
        const base = sanitizeFileBasePreview(rawName.replace(/\.(mjs|js)$/i, "")) || "file";
        const meta = state.folderMeta[folder];
        const nextNum = meta && typeof meta.nextNumber === "number" ? meta.nextNumber : 1;
        const prefix = String(nextNum).padStart(2, "0");
        const alreadyPrefixed = new RegExp(`^0*${nextNum}(?:[-_]|$)`).test(base);
        const finalBase = alreadyPrefixed ? base : `${prefix}_${base}`;
        el.newFilePreview.textContent = folder
            ? `questions/${folder}/${finalBase}${ext}`
            : `questions/${finalBase}${ext}`;
    }

    function openNewFileModal(defaultFolder) {
        el.folderSuggestions.innerHTML = "";
        for (const folder of state.folders) {
            const opt = document.createElement("option");
            opt.value = folder;
            el.folderSuggestions.appendChild(opt);
        }

        let fallback = "";
        if (defaultFolder) {
            fallback = defaultFolder;
        } else if (state.activePath && state.activePath.includes("/")) {
            fallback = state.activePath.slice(0, state.activePath.lastIndexOf("/"));
        } else if (state.folders.length > 0) {
            fallback = state.folders[0];
        }

        el.newFileFolder.value = fallback;
        el.newFilenameInput.value = "";
        el.newFileError.hidden = true;
        updateNewFilePreview();

        if (typeof el.newFileDialog.showModal === "function") {
            el.newFileDialog.showModal();
        }
        el.newFilenameInput.focus();
    }

    // ── Recursive Sidebar Tree ───────────────────────────────────────────────
    function filterTreeNodes(nodes, query) {
        if (!query) return nodes;
        const result = [];
        for (const node of nodes) {
            if (node.type === "file") {
                if (node.relPath.toLowerCase().includes(query) || node.name.toLowerCase().includes(query)) {
                    result.push(node);
                }
            } else {
                const matchedChildren = filterTreeNodes(node.children || [], query);
                if (matchedChildren.length > 0 || node.name.toLowerCase().includes(query)) {
                    result.push({ ...node, children: matchedChildren });
                }
            }
        }
        return result;
    }

    function createFolderSvg() {
        return `<svg class="folder-icon" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/>
        </svg>`;
    }

    function createLockSvg(locked) {
        if (locked) {
            return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <rect x="4" y="11" width="16" height="10" rx="2"/>
                <path d="M8 11V7a4 4 0 0 1 8 0v4"/>
            </svg>`;
        }
        return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="4" y="11" width="16" height="10" rx="2"/>
            <path d="M8 11V7a4 4 0 0 1 7.5-2"/>
        </svg>`;
    }

    async function toggleFolderLock(relPath, folderName) {
        const willLock = !state.lockedFolders.has(relPath);
        if (willLock) {
            state.lockedFolders.add(relPath);
            state.collapsedFolders.add(relPath);
        } else {
            state.lockedFolders.delete(relPath);
        }
        const nextList = [...state.lockedFolders];
        writeLocalLockedFolders(nextList);
        renderTree();
        showToast(willLock ? `Locked "${folderName}"` : `Unlocked "${folderName}"`, willLock ? "" : "success");

        try {
            await apiFetch("/api/state", {
                method: "PATCH",
                body: JSON.stringify({ lockedFolders: nextList })
            });
        } catch (err) {
            showToast(`Saved locally; server sync failed: ${err.message}`, "error");
        }
    }

    function renderNodes(nodes, depth, container, isFiltering) {
        for (const node of nodes) {
            if (node.type === "folder") {
                const isLocked = state.lockedFolders.has(node.relPath);
                const isCollapsed = isLocked || (!isFiltering && state.collapsedFolders.has(node.relPath));

                const wrap = document.createElement("div");
                const classes = [];
                if (isCollapsed) classes.push("is-collapsed");
                if (isLocked) classes.push("is-locked");
                wrap.className = classes.join(" ");

                const row = document.createElement("div");
                row.className = "tree-row";
                row.style.paddingLeft = `${10 + depth * 14}px`;

                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "tree-folder-btn" + (depth === 0 ? " is-root-folder" : "");
                btn.setAttribute("aria-expanded", String(!isCollapsed));
                btn.setAttribute("aria-disabled", String(isLocked));
                if (isLocked) {
                    btn.title = `"${node.name}" is locked. Click the lock icon to unlock.`;
                }

                const lowerName = node.name.toLowerCase();
                const iconHtml = depth > 0 && DIFF_NAMES.has(lowerName)
                    ? `<span class="diff-dot ${lowerName}" aria-hidden="true"></span>`
                    : createFolderSvg();

                btn.innerHTML = `<span class="chevron" aria-hidden="true">▾</span>${iconHtml}<span class="tree-folder-name"></span>`;
                btn.querySelector(".tree-folder-name").textContent = node.name;
                btn.addEventListener("click", () => {
                    if (state.lockedFolders.has(node.relPath)) {
                        row.classList.remove("is-locked-shake");
                        void row.offsetWidth;
                        row.classList.add("is-locked-shake");
                        showToast(`"${node.name}" is locked — click the lock icon to unlock.`);
                        return;
                    }
                    if (state.collapsedFolders.has(node.relPath)) {
                        state.collapsedFolders.delete(node.relPath);
                    } else {
                        state.collapsedFolders.add(node.relPath);
                    }
                    wrap.classList.toggle("is-collapsed");
                    btn.setAttribute("aria-expanded", String(!wrap.classList.contains("is-collapsed")));
                });

                const countBadge = document.createElement("span");
                countBadge.className = "folder-count";
                const fileCount = typeof node.fileCount === "number" ? node.fileCount : 0;
                countBadge.textContent = String(fileCount);
                countBadge.title = `${fileCount} JS file${fileCount === 1 ? "" : "s"}`;

                const actions = document.createElement("div");
                actions.className = "row-actions";

                if (!isLocked) {
                    const addFileBtn = document.createElement("button");
                    addFileBtn.type = "button";
                    addFileBtn.className = "row-icon-btn";
                    addFileBtn.title = `New file in ${node.relPath}`;
                    addFileBtn.setAttribute("aria-label", `New file in ${node.relPath}`);
                    addFileBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`;
                    addFileBtn.addEventListener("click", (e) => {
                        e.stopPropagation();
                        openNewFileModal(node.relPath);
                    });

                    const addFolderBtn = document.createElement("button");
                    addFolderBtn.type = "button";
                    addFolderBtn.className = "row-icon-btn";
                    addFolderBtn.title = `New subfolder in ${node.relPath}`;
                    addFolderBtn.setAttribute("aria-label", `New subfolder in ${node.relPath}`);
                    addFolderBtn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v4M10 13h4"/></svg>`;
                    addFolderBtn.addEventListener("click", (e) => {
                        e.stopPropagation();
                        openNewFolderModal(node.relPath);
                    });

                    actions.append(addFileBtn, addFolderBtn);
                }

                const lockBtn = document.createElement("button");
                lockBtn.type = "button";
                lockBtn.className = "row-icon-btn lock-btn" + (isLocked ? " is-locked" : "");
                lockBtn.title = isLocked ? `Unlock "${node.name}"` : `Lock "${node.name}"`;
                lockBtn.setAttribute("aria-label", isLocked ? `Unlock folder ${node.name}` : `Lock folder ${node.name}`);
                lockBtn.setAttribute("aria-pressed", String(isLocked));
                lockBtn.innerHTML = createLockSvg(isLocked);
                lockBtn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    toggleFolderLock(node.relPath, node.name);
                });

                row.append(btn, actions, lockBtn, countBadge);

                const childrenWrap = document.createElement("div");
                childrenWrap.className = "tree-children";
                if (!node.children || node.children.length === 0) {
                    const empty = document.createElement("div");
                    empty.className = "empty-folder";
                    empty.style.paddingLeft = `${28 + depth * 14}px`;
                    empty.textContent = "empty";
                    childrenWrap.appendChild(empty);
                } else {
                    renderNodes(node.children, depth + 1, childrenWrap, isFiltering);
                }

                wrap.append(row, childrenWrap);
                container.appendChild(wrap);
            } else {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "file-item" + (node.relPath === state.activePath ? " is-selected" : "");
                btn.dataset.path = node.relPath;
                btn.title = `questions/${node.relPath}`;
                btn.style.paddingLeft = `${20 + depth * 14}px`;

                const isMjs = node.name.toLowerCase().endsWith(".mjs");
                const badge = document.createElement("span");
                badge.className = "file-js-badge" + (isMjs ? " file-mjs-badge" : "");
                badge.textContent = isMjs ? "MJS" : "JS";

                const label = document.createElement("span");
                label.className = "file-item-name";
                label.textContent = node.name;

                btn.append(badge, label);
                btn.addEventListener("click", () => {
                    openFile(node.relPath);
                    closeMobileSidebar();
                });
                container.appendChild(btn);
            }
        }
    }

    function renderTree() {
        const query = state.search.trim().toLowerCase();
        const filtered = filterTreeNodes(state.tree, query);
        el.fileTree.innerHTML = "";

        if (filtered.length === 0) {
            const empty = document.createElement("div");
            empty.className = "empty-list";
            empty.textContent = query
                ? "No matching files or folders."
                : "No files yet. Click + Folder or + File to begin.";
            el.fileTree.appendChild(empty);
            return;
        }
        renderNodes(filtered, 0, el.fileTree, Boolean(query));
    }

    function isInsideLockedFolder(relPath) {
        const parts = String(relPath || "").split("/");
        let prefix = "";
        for (let i = 0; i < parts.length - 1; i++) {
            prefix = prefix ? `${prefix}/${parts[i]}` : parts[i];
            if (state.lockedFolders.has(prefix)) return true;
        }
        return false;
    }

    function findFirstFile(nodes) {
        for (const node of nodes) {
            if (node.type === "file") return node.relPath;
            if (node.type === "folder" && state.lockedFolders.has(node.relPath)) continue;
            const nested = findFirstFile(node.children || []);
            if (nested) return nested;
        }
        return "";
    }

    function fileExistsInTree(nodes, targetPath) {
        for (const node of nodes) {
            if (node.type === "file" && node.relPath === targetPath) return true;
            if (node.type === "folder" && fileExistsInTree(node.children || [], targetPath)) return true;
        }
        return false;
    }

    function expandAncestors(relPath) {
        const parts = relPath.split("/");
        let prefix = "";
        for (let i = 0; i < parts.length - 1; i++) {
            prefix = prefix ? `${prefix}/${parts[i]}` : parts[i];
            if (!state.lockedFolders.has(prefix)) {
                state.collapsedFolders.delete(prefix);
            }
        }
    }

    // ── File Operations ──────────────────────────────────────────────────────
    function resetConsole() {
        el.execStatus.className = "exec-status status-idle";
        el.execStatus.textContent = "Idle";
        el.execMeta.textContent = "";
        el.consoleBody.innerHTML =
            '<div class="console-placeholder">Click <strong>Run</strong> (or press <kbd>Ctrl</kbd>+<kbd>Enter</kbd>) to execute the current file with Node.js.</div>';
    }

    async function saveCurrentFile(showFeedback) {
        if (!state.activePath) {
            if (showFeedback) showToast("Select or create a file first.", "error");
            return false;
        }
        clearTimeout(state.autoSaveTimer);

        const targetPath = state.activePath;
        const code = editor.getValue();
        if (!showFeedback && code === state.lastSavedCode) {
            state.dirty = false;
            setSaveStatus("saved", "Saved");
            return true;
        }

        setSaveStatus("saving", "Saving...");
        try {
            await apiFetch("/api/file", {
                method: "PUT",
                body: JSON.stringify({ path: targetPath, code })
            });
            if (state.activePath === targetPath) {
                state.lastSavedCode = code;
                state.dirty = false;
                setSaveStatus("saved", "Saved");
            }
            if (showFeedback) {
                showToast(`Saved ${targetPath}`, "success");
            }
            return true;
        } catch (err) {
            setSaveStatus("error", "Save failed");
            showToast(`Could not save: ${err.message}`, "error");
            return false;
        }
    }

    async function openFile(relPath) {
        if (!relPath) return;
        if (state.activePath === relPath) return;

        if (state.activePath && state.dirty) {
            await saveCurrentFile(false);
        } else {
            clearTimeout(state.autoSaveTimer);
        }

        try {
            const data = await apiFetch(`/api/file?path=${encodeURIComponent(relPath)}`);
            state.activePath = data.relPath;
            state.lastSavedCode = data.code;
            state.dirty = false;

            expandAncestors(data.relPath);
            el.editorFilename.textContent = data.name;
            el.statusFile.textContent = `questions/${data.relPath}`;
            editor.setValue(data.code);
            setSaveStatus("saved", "Saved");
            resetConsole();
            renderTree();

            apiFetch("/api/state", {
                method: "PATCH",
                body: JSON.stringify({ lastSelectedFile: data.relPath })
            }).catch(() => {});

            const activeBtn = el.fileTree.querySelector(`.file-item[data-path="${CSS.escape(data.relPath)}"]`);
            if (activeBtn) activeBtn.scrollIntoView({ block: "nearest" });
        } catch (err) {
            showToast(`Failed to open file: ${err.message}`, "error");
        }
    }

    async function runCurrentFile() {
        if (state.running) return;

        if (!state.serverConnected) {
            showConsoleMessage(
                "error",
                "Offline",
                "Node.js server is not connected.\n\nStart it in your terminal:\n  cd /var/www/html/town_js\n  npm start\n\nThen open http://localhost:3000",
                true
            );
            return;
        }

        if (!state.activePath) {
            showConsoleMessage(
                "error",
                "No File",
                "Select a file from the left sidebar (or click + File) before running.",
                true
            );
            return;
        }

        clearTimeout(state.autoSaveTimer);

        const targetPath = state.activePath;
        const code = editor.getValue();

        state.running = true;
        el.runBtn.disabled = true;
        el.execStatus.className = "exec-status status-running";
        el.execStatus.textContent = "Running...";
        el.execMeta.textContent = "";
        el.consoleBody.innerHTML = '<div class="console-placeholder">Running with Node.js...</div>';
        setSaveStatus("saving", "Saving...");

        try {
            const result = await apiFetch("/api/run", {
                method: "POST",
                body: JSON.stringify({ path: targetPath, code })
            });

            if (state.activePath === targetPath) {
                state.lastSavedCode = code;
                state.dirty = false;
                setSaveStatus("saved", "Saved");
            }

            if (result.status === "success") {
                el.execStatus.className = "exec-status status-success";
                el.execStatus.textContent = "Success";
            } else if (result.status === "timeout") {
                el.execStatus.className = "exec-status status-timeout";
                el.execStatus.textContent = "Timed Out";
            } else {
                el.execStatus.className = "exec-status status-error";
                el.execStatus.textContent = "Error";
            }

            const exitLabel = result.exitCode !== null ? `exit ${result.exitCode}` : (result.signal || "terminated");
            const modeLabel = result.mode === "esm" ? "ESM • " : "";
            el.execMeta.textContent = `${modeLabel}${exitLabel} • ${result.durationMs}ms`;

            el.consoleBody.innerHTML = "";
            if (result.stdout && result.stdout.length > 0) {
                const pre = document.createElement("pre");
                pre.className = "console-output-block";
                pre.textContent = result.stdout;
                el.consoleBody.appendChild(pre);
            } else if (!result.stderr) {
                const empty = document.createElement("div");
                empty.className = "console-empty-stdout";
                empty.textContent = "(No output. Use console.log() to print results.)";
                el.consoleBody.appendChild(empty);
            }

            if (result.stderr && result.stderr.length > 0) {
                const errPre = document.createElement("pre");
                errPre.className = "console-stderr-block";
                errPre.textContent = result.stderr;
                el.consoleBody.appendChild(errPre);
            }
        } catch (err) {
            setSaveStatus("error", "Error");
            showConsoleMessage("error", "Error", err.message, true);
        } finally {
            state.running = false;
            el.runBtn.disabled = false;
        }
    }

    async function loadTree() {
        const data = await apiFetch("/api/files");
        state.tree = data.tree || [];
        state.folders = data.folders || [];
        state.folderMeta = data.folderMeta || {};

        const localLocks = readLocalLockedFolders();
        const serverLocks = Array.isArray(data.lockedFolders) ? data.lockedFolders : null;
        if (serverLocks && serverLocks.length > 0) {
            state.lockedFolders = new Set(serverLocks);
            writeLocalLockedFolders(serverLocks);
        } else {
            // Preserve local locks if the running server hasn't been restarted or synced yet.
            // Filter out folders that no longer exist in the tree.
            const validLocal = localLocks.filter((p) => state.folders.includes(p));
            state.lockedFolders = new Set(validLocal);
            writeLocalLockedFolders(validLocal);
        }

        state.serverConnected = true;
        if (data.nodeVersion) {
            el.nodeVersionLabel.textContent = `Node.js ${data.nodeVersion} • ES6+`;
        }
        return data;
    }

    // ── Splitter ─────────────────────────────────────────────────────────────
    function setupSplitter() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.consoleHeight) || "null");
            if (typeof saved === "number" && saved >= 15 && saved <= 70) {
                el.consoleSection.style.height = `${saved}%`;
            }
        } catch {}

        el.hSplitter.addEventListener("pointerdown", (e) => {
            e.preventDefault();
            el.hSplitter.classList.add("is-dragging");
            el.hSplitter.setPointerCapture(e.pointerId);
            const wsRect = el.workspacePane.getBoundingClientRect();

            const onMove = (ev) => {
                const pct = ((wsRect.bottom - ev.clientY) / wsRect.height) * 100;
                el.consoleSection.style.height = `${Math.min(70, Math.max(15, pct))}%`;
            };
            const onUp = () => {
                el.hSplitter.classList.remove("is-dragging");
                el.hSplitter.removeEventListener("pointermove", onMove);
                el.hSplitter.removeEventListener("pointerup", onUp);
                const pct = parseFloat(el.consoleSection.style.height);
                if (!Number.isNaN(pct)) {
                    try {
                        localStorage.setItem(STORAGE_KEYS.consoleHeight, JSON.stringify(pct));
                    } catch {}
                }
            };
            el.hSplitter.addEventListener("pointermove", onMove);
            el.hSplitter.addEventListener("pointerup", onUp);
        });
    }

    // ── Mobile Sidebar ───────────────────────────────────────────────────────
    function openMobileSidebar() {
        el.sidebar.classList.add("is-open");
        el.sidebarBackdrop.hidden = false;
        el.sidebarToggle.setAttribute("aria-expanded", "true");
    }

    function closeMobileSidebar() {
        el.sidebar.classList.remove("is-open");
        el.sidebarBackdrop.hidden = true;
        el.sidebarToggle.setAttribute("aria-expanded", "false");
    }

    // ── Events ───────────────────────────────────────────────────────────────
    el.runBtn.addEventListener("click", runCurrentFile);
    el.saveBtn.addEventListener("click", () => saveCurrentFile(true));
    el.commentBtn.addEventListener("click", () => editor.toggleBlockComment());
    el.clearConsoleBtn.addEventListener("click", resetConsole);
    el.clearEditorBtn.addEventListener("click", () => {
        if (!state.activePath) return;
        editor.setValue("");
        handleEditorInput("");
        editor.focus();
    });

    el.newFolderBtn.addEventListener("click", () => openNewFolderModal(""));
    el.newFolderCancel.addEventListener("click", () => el.newFolderDialog.close());
    el.newFolderParent.addEventListener("change", updateNewFolderPreview);
    el.newFolderName.addEventListener("input", updateNewFolderPreview);
    el.withDiffCheckbox.addEventListener("change", updateNewFolderPreview);

    el.newFolderForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        el.newFolderError.hidden = true;
        try {
            const parent = el.newFolderParent.value;
            const created = await apiFetch("/api/folder", {
                method: "POST",
                body: JSON.stringify({
                    parent,
                    name: el.newFolderName.value,
                    withDifficulties: parent === "" && el.withDiffCheckbox.checked
                })
            });
            el.newFolderDialog.close();
            if (parent) state.collapsedFolders.delete(parent);
            state.collapsedFolders.delete(created.relPath);
            await loadTree();
            renderTree();
            showToast(`Created folder questions/${created.relPath}/`, "success");
        } catch (err) {
            el.newFolderError.textContent = err.message;
            el.newFolderError.hidden = false;
        }
    });

    el.newFileBtn.addEventListener("click", () => openNewFileModal(""));
    el.newFileCancel.addEventListener("click", () => el.newFileDialog.close());
    el.newFileFolder.addEventListener("input", updateNewFilePreview);
    el.newFilenameInput.addEventListener("input", updateNewFilePreview);

    el.newFileForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        el.newFileError.hidden = true;
        try {
            const created = await apiFetch("/api/file", {
                method: "POST",
                body: JSON.stringify({
                    folder: el.newFileFolder.value,
                    name: el.newFilenameInput.value
                })
            });
            el.newFileDialog.close();
            await loadTree();
            await openFile(created.relPath);
            editor.focus();
            showToast(`Created questions/${created.relPath}`, "success");
        } catch (err) {
            el.newFileError.textContent = err.message;
            el.newFileError.hidden = false;
        }
    });

    el.fileSearch.addEventListener("input", (e) => {
        state.search = e.target.value;
        renderTree();
    });

    el.sidebarToggle.addEventListener("click", () => {
        if (el.sidebar.classList.contains("is-open")) closeMobileSidebar();
        else openMobileSidebar();
    });
    el.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    window.addEventListener("beforeunload", (e) => {
        if (state.dirty && state.activePath) {
            e.preventDefault();
            e.returnValue = "";
        }
    });

    // Global keyboard shortcuts so Run/Save work even outside the textarea.
    window.addEventListener("keydown", (e) => {
        const isMod = e.ctrlKey || e.metaKey;
        const isEnter = e.key === "Enter" || e.code === "Enter" || e.code === "NumpadEnter";
        if (isMod && e.key.toLowerCase() === "s") {
            e.preventDefault();
            saveCurrentFile(true);
        } else if (isMod && isEnter && !el.newFileDialog.open && !el.newFolderDialog.open) {
            e.preventDefault();
            runCurrentFile();
        }
    });

    // ── Boot ─────────────────────────────────────────────────────────────────
    async function init() {
        setupSplitter();
        try {
            const data = await loadTree();

            // Start with EVERY folder collapsed; only open the active file's parent chain.
            state.collapsedFolders = new Set(state.folders);

            const preferred = data.lastSelectedFile &&
                fileExistsInTree(state.tree, data.lastSelectedFile) &&
                !isInsideLockedFolder(data.lastSelectedFile)
                ? data.lastSelectedFile
                : findFirstFile(state.tree);

            if (preferred) {
                await openFile(preferred);
            } else {
                renderTree();
            }
        } catch (err) {
            state.serverConnected = false;
            el.editorFilename.textContent = "Server offline";
            showConsoleMessage(
                "error",
                "Offline",
                `Could not connect to the Node.js server (${err.message}).\n\nStart it in your terminal:\n  cd /var/www/html/town_js\n  npm start\n\nThen open http://localhost:3000`,
                true
            );
        }
    }

    init();
}());
