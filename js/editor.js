/* Lightweight Vanilla JS editor controller with synced line numbers,
 * full ES6+ syntax highlighting, indentation helpers, and keyboard shortcuts. */
(function (root) {
    "use strict";

    function escapeHtml(text) {
        return text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
    }

    const TOKEN_PATTERN =
        /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|`(?:\\[\s\S]|[^`])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[a-zA-Z_$][\w$]*|\b(?:const|let|var|function|class|extends|super|static|new|typeof|instanceof|void|delete|in|of|true|false|null|undefined|NaN|Infinity|this|async|get|set)\b|\b(?:return|if|else|for|while|do|switch|case|break|continue|default|try|catch|finally|throw|await|yield|export|import|from|as|with|debugger)\b|\b(?:console|Math|Array|Object|Map|Set|WeakMap|WeakSet|Symbol|BigInt|Proxy|Reflect|String|Number|Boolean|JSON|Date|RegExp|Error|TypeError|RangeError|SyntaxError|Promise|ArrayBuffer|Uint8Array|Int32Array|URL|URLSearchParams|Intl|structuredClone|fetch|process|globalThis|setTimeout|setInterval|clearTimeout|clearInterval|parseInt|parseFloat|isNaN|isFinite|queueMicrotask|require|module|exports)\b|\b(?:0[xX][\da-fA-F]+n?|0[bB][01]+n?|0[oO][0-7]+n?|\d+(?:_\d+)*(?:\.\d+(?:_\d+)*)?(?:[eE][+-]?\d+)?n?)\b|\b[a-zA-Z_$][\w$]*(?=\s*\())/g;

    const DECL_KEYWORDS = new Set([
        "const", "let", "var", "function", "class", "extends", "super", "static",
        "new", "typeof", "instanceof", "void", "delete", "in", "of", "true",
        "false", "null", "undefined", "NaN", "Infinity", "this", "async", "get", "set"
    ]);

    const FLOW_KEYWORDS = new Set([
        "return", "if", "else", "for", "while", "do", "switch", "case", "break",
        "continue", "default", "try", "catch", "finally", "throw", "await",
        "yield", "export", "import", "from", "as", "with", "debugger"
    ]);

    const BUILTINS = new Set([
        "console", "Math", "Array", "Object", "Map", "Set", "WeakMap", "WeakSet",
        "Symbol", "BigInt", "Proxy", "Reflect", "String", "Number", "Boolean",
        "JSON", "Date", "RegExp", "Error", "TypeError", "RangeError", "SyntaxError",
        "Promise", "ArrayBuffer", "Uint8Array", "Int32Array", "URL", "URLSearchParams",
        "Intl", "structuredClone", "fetch", "process", "globalThis", "setTimeout",
        "setInterval", "clearTimeout", "clearInterval", "parseInt", "parseFloat",
        "isNaN", "isFinite", "queueMicrotask", "require", "module", "exports"
    ]);

    function highlightJavaScript(code) {
        let out = "";
        let lastIndex = 0;

        TOKEN_PATTERN.lastIndex = 0;
        let match;
        while ((match = TOKEN_PATTERN.exec(code)) !== null) {
            if (match.index > lastIndex) {
                out += escapeHtml(code.slice(lastIndex, match.index));
            }
            const token = match[0];
            const escaped = escapeHtml(token);

            if (token.startsWith("//") || token.startsWith("/*")) {
                out += `<span class="tok-comment">${escaped}</span>`;
            } else if (token.startsWith('"') || token.startsWith("'") || token.startsWith("`")) {
                out += `<span class="tok-string">${escaped}</span>`;
            } else if (token.startsWith("#")) {
                out += `<span class="tok-builtin">${escaped}</span>`;
            } else if (DECL_KEYWORDS.has(token)) {
                out += `<span class="tok-decl">${escaped}</span>`;
            } else if (FLOW_KEYWORDS.has(token)) {
                out += `<span class="tok-keyword">${escaped}</span>`;
            } else if (BUILTINS.has(token)) {
                out += `<span class="tok-builtin">${escaped}</span>`;
            } else if (/^\d/.test(token)) {
                out += `<span class="tok-number">${escaped}</span>`;
            } else {
                out += `<span class="tok-func">${escaped}</span>`;
            }
            lastIndex = TOKEN_PATTERN.lastIndex;
        }

        if (lastIndex < code.length) {
            out += escapeHtml(code.slice(lastIndex));
        }

        if (code.endsWith("\n")) {
            out += " ";
        }
        return out;
    }

    function createEditor(options) {
        const textarea = options.textarea;
        const lineNumbersEl = options.lineNumbers;
        const highlightPre = options.highlightPre;
        const highlightCode = options.highlightCode;
        const cursorPosEl = options.cursorPosEl;
        const onInput = options.onInput || function () {};
        const onSaveShortcut = options.onSave || function () {};
        const onRunShortcut = options.onRun || function () {};

        const INDENT = "    ";

        function renderDecorations() {
            const value = textarea.value;
            const lines = value.split("\n").length;

            let nums = "";
            for (let i = 1; i <= lines; i++) {
                nums += i + (i === lines ? "" : "\n");
            }
            lineNumbersEl.textContent = nums;
            highlightCode.innerHTML = highlightJavaScript(value);
            syncScroll();
            updateCursorPosition();
        }

        function syncScroll() {
            lineNumbersEl.scrollTop = textarea.scrollTop;
            highlightPre.scrollTop = textarea.scrollTop;
            highlightPre.scrollLeft = textarea.scrollLeft;
        }

        function updateCursorPosition() {
            if (!cursorPosEl) return;
            const pos = textarea.selectionStart || 0;
            const before = textarea.value.slice(0, pos);
            const parts = before.split("\n");
            const line = parts.length;
            const col = parts[parts.length - 1].length + 1;
            cursorPosEl.textContent = `Ln ${line}, Col ${col}`;
        }

        function handleTab(e) {
            e.preventDefault();
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const value = textarea.value;

            if (start === end && !e.shiftKey) {
                textarea.value = value.slice(0, start) + INDENT + value.slice(end);
                textarea.selectionStart = textarea.selectionEnd = start + INDENT.length;
            } else {
                const lineStart = value.lastIndexOf("\n", start - 1) + 1;
                const lineEndIdx = value.indexOf("\n", end);
                const blockEnd = lineEndIdx === -1 ? value.length : lineEndIdx;
                const block = value.slice(lineStart, blockEnd);
                const lines = block.split("\n");

                let deltaStart = 0;
                let deltaTotal = 0;
                const updated = lines.map((line, index) => {
                    if (e.shiftKey) {
                        const match = line.match(/^( {1,4}|\t)/);
                        if (match) {
                            const removed = match[0].length;
                            if (index === 0) deltaStart = -removed;
                            deltaTotal -= removed;
                            return line.slice(removed);
                        }
                        return line;
                    }
                    if (index === 0) deltaStart = INDENT.length;
                    deltaTotal += INDENT.length;
                    return INDENT + line;
                });

                textarea.value = value.slice(0, lineStart) + updated.join("\n") + value.slice(blockEnd);
                textarea.selectionStart = Math.max(lineStart, start + deltaStart);
                textarea.selectionEnd = Math.max(textarea.selectionStart, end + deltaTotal);
            }

            renderDecorations();
            onInput(textarea.value);
        }

        function handleEnter(e) {
            const start = textarea.selectionStart;
            const end = textarea.selectionEnd;
            const value = textarea.value;
            const lineStart = value.lastIndexOf("\n", start - 1) + 1;
            const currentLine = value.slice(lineStart, start);
            const indentMatch = currentLine.match(/^[ \t]*/);
            const baseIndent = indentMatch ? indentMatch[0] : "";
            const prevChar = value.slice(start - 1, start);
            const nextChar = value.slice(end, end + 1);

            if (prevChar === "{" && nextChar === "}") {
                e.preventDefault();
                const insertion = "\n" + baseIndent + INDENT + "\n" + baseIndent;
                textarea.value = value.slice(0, start) + insertion + value.slice(end);
                const caret = start + 1 + baseIndent.length + INDENT.length;
                textarea.selectionStart = textarea.selectionEnd = caret;
                renderDecorations();
                onInput(textarea.value);
                return;
            }

            const trimmedEnd = currentLine.trimEnd();
            const needsExtra = /[{[(]$/.test(trimmedEnd);
            const insertIndent = baseIndent + (needsExtra ? INDENT : "");

            if (insertIndent.length > 0) {
                e.preventDefault();
                textarea.value = value.slice(0, start) + "\n" + insertIndent + value.slice(end);
                textarea.selectionStart = textarea.selectionEnd = start + 1 + insertIndent.length;
                renderDecorations();
                onInput(textarea.value);
            }
        }

        textarea.addEventListener("input", () => {
            renderDecorations();
            onInput(textarea.value);
        });

        textarea.addEventListener("scroll", syncScroll);
        textarea.addEventListener("click", updateCursorPosition);
        textarea.addEventListener("keyup", updateCursorPosition);

        textarea.addEventListener("keydown", (e) => {
            const isMod = e.ctrlKey || e.metaKey;
            const isEnter = e.key === "Enter" || e.code === "Enter" || e.code === "NumpadEnter";

            if (isMod && e.key.toLowerCase() === "s") {
                e.preventDefault();
                e.stopPropagation();
                onSaveShortcut();
                return;
            }
            if (isMod && isEnter) {
                e.preventDefault();
                e.stopPropagation();
                onRunShortcut();
                return;
            }
            if (e.key === "Tab") {
                handleTab(e);
                return;
            }
            if (isEnter && !isMod && !e.altKey) {
                handleEnter(e);
            }
        });

        renderDecorations();

        return {
            getValue() {
                return textarea.value;
            },
            setValue(nextValue) {
                textarea.value = typeof nextValue === "string" ? nextValue : "";
                textarea.scrollTop = 0;
                textarea.scrollLeft = 0;
                textarea.selectionStart = 0;
                textarea.selectionEnd = 0;
                renderDecorations();
            },
            focus() {
                textarea.focus();
            },
            refresh() {
                renderDecorations();
            }
        };
    }

    root.TownEditor = { createEditor };
}(window));
