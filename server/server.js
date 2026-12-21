"use strict";

const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const ROOT_DIR = path.resolve(__dirname, "..");
const QUESTIONS_ROOT = path.resolve(ROOT_DIR, "questions");
const DATA_DIR = path.resolve(ROOT_DIR, "data");
const STATE_FILE = path.resolve(DATA_DIR, "progress.json");

const PORT = Number(process.env.PORT) || 3000;
const HOST = "127.0.0.1";
const EXEC_TIMEOUT_MS = 5000;
const MAX_OUTPUT_BYTES = 256 * 1024;
const MAX_BODY_BYTES = 1024 * 1024;
const DIFFICULTIES = ["easy", "medium", "hard"];
const DIFFICULTY_ORDER = new Map([["easy", 0], ["medium", 1], ["hard", 2]]);
const ALLOWED_EXTS = new Set([".js", ".mjs"]);
const DEFAULT_FILE_HEADER = `/*
Write your question here...
Input:
Output:
*/

`;

const STATIC_FILES = new Map([
    ["/", { file: path.resolve(ROOT_DIR, "index.html"), type: "text/html; charset=utf-8" }],
    ["/index.html", { file: path.resolve(ROOT_DIR, "index.html"), type: "text/html; charset=utf-8" }],
    ["/css/style.css", { file: path.resolve(ROOT_DIR, "css/style.css"), type: "text/css; charset=utf-8" }],
    ["/js/editor.js", { file: path.resolve(ROOT_DIR, "js/editor.js"), type: "application/javascript; charset=utf-8" }],
    ["/js/app.js", { file: path.resolve(ROOT_DIR, "js/app.js"), type: "application/javascript; charset=utf-8" }]
]);

function sendJson(res, statusCode, payload) {
    const body = JSON.stringify(payload);
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Length": Buffer.byteLength(body),
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff"
    });
    res.end(body);
}

function readJsonBody(req) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        req.on("data", (chunk) => {
            size += chunk.length;
            if (size > MAX_BODY_BYTES) {
                reject(Object.assign(new Error("Request body too large."), { statusCode: 413 }));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on("end", () => {
            if (chunks.length === 0) {
                resolve({});
                return;
            }
            try {
                const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8"));
                resolve(parsed && typeof parsed === "object" ? parsed : {});
            } catch {
                reject(Object.assign(new Error("Invalid JSON body."), { statusCode: 400 }));
            }
        });
        req.on("error", reject);
    });
}

function readState() {
    try {
        const raw = fs.readFileSync(STATE_FILE, "utf8");
        const data = JSON.parse(raw);
        const lockedFolders = Array.isArray(data.lockedFolders)
            ? [...new Set(data.lockedFolders.filter((p) => typeof p === "string" && p.trim()))]
            : [];
        return {
            lastSelectedFile: typeof data.lastSelectedFile === "string" ? data.lastSelectedFile : "",
            lockedFolders
        };
    } catch {
        return { lastSelectedFile: "", lockedFolders: [] };
    }
}

function writeState(nextState) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const lockedFolders = Array.isArray(nextState.lockedFolders)
        ? [...new Set(nextState.lockedFolders.filter((p) => typeof p === "string" && p.trim()))].sort()
        : [];
    const clean = {
        lastSelectedFile: typeof nextState.lastSelectedFile === "string" ? nextState.lastSelectedFile : "",
        lockedFolders
    };
    const tmpFile = STATE_FILE + ".tmp";
    fs.writeFileSync(tmpFile, JSON.stringify(clean, null, 2) + "\n", "utf8");
    fs.renameSync(tmpFile, STATE_FILE);
    return clean;
}

function sanitizeSegment(raw, label) {
    const cleaned = String(raw || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\-_ ]+/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^[-_]+|[-_]+$/g, "");
    if (!cleaned) {
        throw Object.assign(new Error(`Please provide a valid ${label}.`), { statusCode: 400 });
    }
    return cleaned;
}

function sanitizeFileBaseName(raw) {
    const cleaned = String(raw || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\-_ ]+/g, "")
        .replace(/\s+/g, "_")
        .replace(/_+/g, "_")
        .replace(/^[-_]+|[-_]+$/g, "");
    if (!cleaned) {
        throw Object.assign(new Error("Please provide a valid file name."), { statusCode: 400 });
    }
    return cleaned;
}

function computeNextFileNumber(absDir) {
    if (!fs.existsSync(absDir)) return 1;
    const files = fs.readdirSync(absDir, { withFileTypes: true })
        .filter((e) => e.isFile() && ALLOWED_EXTS.has(path.extname(e.name).toLowerCase()));
    let maxNum = 0;
    for (const f of files) {
        const m = f.name.match(/^(\d+)(?:[-_]|$)/);
        if (m) {
            const n = parseInt(m[1], 10);
            if (n > maxNum) maxNum = n;
        }
    }
    return Math.max(files.length, maxNum) + 1;
}

// Validate a relative folder path inside questions/ ("" allowed for root).
function resolveQuestionFolder(relPath, allowRoot) {
    if (relPath === undefined || relPath === null || String(relPath).trim() === "") {
        if (allowRoot) return { relPath: "", absolutePath: QUESTIONS_ROOT };
        throw Object.assign(new Error("Folder path is required."), { statusCode: 400 });
    }
    const normalized = String(relPath).replace(/\\/g, "/").trim().replace(/^\/+|\/+$/g, "");
    if (!normalized) {
        if (allowRoot) return { relPath: "", absolutePath: QUESTIONS_ROOT };
        throw Object.assign(new Error("Folder path is required."), { statusCode: 400 });
    }
    if (normalized.includes("\0")) {
        throw Object.assign(new Error("Invalid folder path."), { statusCode: 400 });
    }
    const parts = normalized.split("/");
    if (parts.some((p) => !p || p === "." || p === ".." || p.startsWith("."))) {
        throw Object.assign(new Error("Invalid folder path."), { statusCode: 400 });
    }
    const resolved = path.resolve(QUESTIONS_ROOT, normalized);
    if (!resolved.startsWith(QUESTIONS_ROOT + path.sep)) {
        throw Object.assign(new Error("Access outside questions/ is forbidden."), { statusCode: 403 });
    }
    return {
        relPath: path.relative(QUESTIONS_ROOT, resolved).split(path.sep).join("/"),
        absolutePath: resolved
    };
}

// Validate a relative JS file path strictly inside questions/.
function resolveQuestionFile(relPath) {
    if (typeof relPath !== "string" || !relPath.trim()) {
        throw Object.assign(new Error("File path is required."), { statusCode: 400 });
    }
    const normalized = relPath.replace(/\\/g, "/").trim();
    if (normalized.startsWith("/") || normalized.includes("\0")) {
        throw Object.assign(new Error("Invalid file path."), { statusCode: 400 });
    }
    const parts = normalized.split("/");
    if (parts.some((p) => !p || p === "." || p === ".." || p.startsWith("."))) {
        throw Object.assign(new Error("Invalid file path."), { statusCode: 400 });
    }
    const ext = path.extname(normalized).toLowerCase();
    if (!ALLOWED_EXTS.has(ext)) {
        throw Object.assign(new Error("Only .js and .mjs files are allowed."), { statusCode: 400 });
    }

    const resolved = path.resolve(QUESTIONS_ROOT, normalized);
    if (!resolved.startsWith(QUESTIONS_ROOT + path.sep)) {
        throw Object.assign(new Error("Access outside questions/ is forbidden."), { statusCode: 403 });
    }
    return {
        relPath: path.relative(QUESTIONS_ROOT, resolved).split(path.sep).join("/"),
        absolutePath: resolved,
        ext
    };
}

function compareFolderNames(a, b) {
    const la = a.toLowerCase();
    const lb = b.toLowerCase();
    const oa = DIFFICULTY_ORDER.has(la) ? DIFFICULTY_ORDER.get(la) : 99;
    const ob = DIFFICULTY_ORDER.has(lb) ? DIFFICULTY_ORDER.get(lb) : 99;
    if (oa !== ob) return oa - ob;
    return a.localeCompare(b, undefined, { numeric: true });
}

function scanDirectoryRecursive(absDir, relPrefix, foldersFlat, folderMeta) {
    const entries = fs.readdirSync(absDir, { withFileTypes: true })
        .filter((e) => !e.name.startsWith("."));

    const subDirs = entries
        .filter((e) => e.isDirectory())
        .sort((a, b) => compareFolderNames(a.name, b.name));

    const files = entries
        .filter((e) => e.isFile() && ALLOWED_EXTS.has(path.extname(e.name).toLowerCase()))
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

    const children = [];
    let totalCount = files.length;

    for (const dir of subDirs) {
        const nextRel = relPrefix ? `${relPrefix}/${dir.name}` : dir.name;
        foldersFlat.push(nextRel);
        const subResult = scanDirectoryRecursive(path.join(absDir, dir.name), nextRel, foldersFlat, folderMeta);
        totalCount += subResult.totalCount;
        folderMeta[nextRel] = {
            fileCount: subResult.totalCount,
            nextNumber: subResult.nextNumber
        };
        children.push({
            type: "folder",
            name: dir.name,
            relPath: nextRel,
            fileCount: subResult.totalCount,
            nextNumber: subResult.nextNumber,
            children: subResult.children
        });
    }

    for (const file of files) {
        const nextRel = relPrefix ? `${relPrefix}/${file.name}` : file.name;
        children.push({
            type: "file",
            name: file.name,
            relPath: nextRel
        });
    }

    let maxNum = 0;
    for (const f of files) {
        const m = f.name.match(/^(\d+)(?:[-_]|$)/);
        if (m) {
            const n = parseInt(m[1], 10);
            if (n > maxNum) maxNum = n;
        }
    }
    const nextNumber = Math.max(files.length, maxNum) + 1;

    return { children, totalCount, nextNumber };
}

function scanQuestionsTree() {
    fs.mkdirSync(QUESTIONS_ROOT, { recursive: true });
    const folders = [];
    const folderMeta = {};
    const { children: tree, totalCount, nextNumber } = scanDirectoryRecursive(QUESTIONS_ROOT, "", folders, folderMeta);
    folderMeta[""] = { fileCount: totalCount, nextNumber };
    return { tree, folders, folderMeta };
}

// Strip comments & strings before checking for top-level ES module syntax.
function stripCommentsAndStrings(source) {
    return source.replace(
        /\/\/[^\n]*|\/\*[\s\S]*?\*\/|`(?:\\[\s\S]|[^`])*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,
        " "
    );
}

function usesEsModuleSyntax(code, ext) {
    if (ext === ".mjs") return true;
    const stripped = stripCommentsAndStrings(code);
    // Static ES module import/export (ignore dynamic import() which works in CommonJS too)
    if (/(?:^|[;\n}])\s*export\s+(?:default|const|let|var|function|async\s+function|class|\{|\*)/m.test(stripped)) {
        return true;
    }
    if (/(?:^|[;\n}])\s*import\s+(?!\s*\()(?:\*|[\w${])/m.test(stripped)) {
        return true;
    }
    // Check for top-level await (outside any function body) only when no require/module.exports present
    const hasCjs = /\b(?:require\s*\(|module\.exports\b|exports\.\w+)/.test(stripped);
    if (!hasCjs && /(?:^|[;\n])\s*await\s+/.test(stripped)) {
        return true;
    }
    return false;
}

function runJsFile(absolutePath, ext) {
    return new Promise((resolve) => {
        const startedAt = Date.now();
        const code = fs.readFileSync(absolutePath, "utf8");
        const isEsm = ext !== ".mjs" && usesEsModuleSyntax(code, ext);

        let stdout = "";
        let stderr = "";
        let stdoutBytes = 0;
        let stderrBytes = 0;
        let stdoutTruncated = false;
        let stderrTruncated = false;
        let timedOut = false;
        let settled = false;

        // If a .js file uses ES6 import/export or top-level await, execute via Node's --input-type=module.
        // Otherwise run the file directly with Node.js (supporting full ES6-ES2023 + CommonJS require()).
        const args = isEsm ? ["--input-type=module"] : [absolutePath];
        const child = spawn(process.execPath, args, {
            cwd: path.dirname(absolutePath),
            shell: false,
            stdio: [isEsm ? "pipe" : "ignore", "pipe", "pipe"],
            env: {
                PATH: process.env.PATH || "",
                NODE_ENV: "development"
            }
        });

        const timer = setTimeout(() => {
            timedOut = true;
            child.kill("SIGTERM");
            setTimeout(() => {
                if (!settled) {
                    try {
                        child.kill("SIGKILL");
                    } catch {
                        // Already exited.
                    }
                }
            }, 300).unref();
        }, EXEC_TIMEOUT_MS);

        const finish = (exitCode, signal, spawnError) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            const durationMs = Date.now() - startedAt;

            if (spawnError) {
                resolve({
                    status: "error",
                    exitCode: null,
                    signal: null,
                    timedOut: false,
                    durationMs,
                    mode: isEsm ? "esm" : "cjs",
                    stdout,
                    stderr: `${stderr}${stderr ? "\n" : ""}Failed to start Node.js: ${spawnError.message}`
                });
                return;
            }

            if (timedOut) {
                resolve({
                    status: "timeout",
                    exitCode,
                    signal,
                    timedOut: true,
                    durationMs,
                    mode: isEsm ? "esm" : "cjs",
                    stdout,
                    stderr:
                        `${stderr}${stderr ? "\n" : ""}` +
                        `Execution timed out after ${EXEC_TIMEOUT_MS / 1000}s. Check for infinite loops.`
                });
                return;
            }

            resolve({
                status: exitCode === 0 ? "success" : "error",
                exitCode,
                signal,
                timedOut: false,
                durationMs,
                mode: isEsm ? "esm" : "cjs",
                stdout,
                stderr
            });
        };

        child.stdout.on("data", (chunk) => {
            if (stdoutTruncated) return;
            if (stdoutBytes + chunk.length > MAX_OUTPUT_BYTES) {
                stdout += chunk.subarray(0, MAX_OUTPUT_BYTES - stdoutBytes).toString("utf8");
                stdout += "\n[...output truncated at 256 KB]";
                stdoutTruncated = true;
                return;
            }
            stdoutBytes += chunk.length;
            stdout += chunk.toString("utf8");
        });

        child.stderr.on("data", (chunk) => {
            if (stderrTruncated) return;
            if (stderrBytes + chunk.length > MAX_OUTPUT_BYTES) {
                stderr += chunk.subarray(0, MAX_OUTPUT_BYTES - stderrBytes).toString("utf8");
                stderr += "\n[...error output truncated at 256 KB]";
                stderrTruncated = true;
                return;
            }
            stderrBytes += chunk.length;
            stderr += chunk.toString("utf8");
        });

        child.on("error", (err) => finish(null, null, err));
        child.on("close", (code, signal) => finish(code, signal, null));

        if (isEsm && child.stdin) {
            child.stdin.on("error", () => {});
            child.stdin.end(code, "utf8");
        }
    });
}

const server = http.createServer(async (req, res) => {
    const requestUrl = new URL(req.url || "/", `http://${req.headers.host || `${HOST}:${PORT}`}`);
    const pathname = decodeURIComponent(requestUrl.pathname);
    const method = (req.method || "GET").toUpperCase();

    try {
        // Static assets
        if (method === "GET" && STATIC_FILES.has(pathname)) {
            const entry = STATIC_FILES.get(pathname);
            const content = fs.readFileSync(entry.file);
            res.writeHead(200, {
                "Content-Type": entry.type,
                "Content-Length": content.length,
                "Cache-Control": "no-cache",
                "X-Content-Type-Options": "nosniff"
            });
            res.end(content);
            return;
        }

        if (method === "GET" && pathname === "/favicon.ico") {
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#007acc"/><text x="16" y="22" font-family="monospace" font-size="16" font-weight="700" text-anchor="middle" fill="#fff">JS</text></svg>`;
            res.writeHead(200, { "Content-Type": "image/svg+xml" });
            res.end(svg);
            return;
        }

        // GET /api/files -> recursive folder/file tree + counts + flat folder list + state
        if (method === "GET" && pathname === "/api/files") {
            const { tree, folders, folderMeta } = scanQuestionsTree();
            const state = readState();
            sendJson(res, 200, {
                tree,
                folders,
                folderMeta,
                nodeVersion: process.version,
                lastSelectedFile: state.lastSelectedFile,
                lockedFolders: state.lockedFolders
            });
            return;
        }

        // GET /api/file?path=... -> read a .js/.mjs file
        if (method === "GET" && pathname === "/api/file") {
            const target = resolveQuestionFile(requestUrl.searchParams.get("path") || "");
            if (!fs.existsSync(target.absolutePath)) {
                sendJson(res, 404, { error: "File not found." });
                return;
            }
            const code = fs.readFileSync(target.absolutePath, "utf8");
            sendJson(res, 200, {
                relPath: target.relPath,
                name: path.basename(target.relPath),
                code
            });
            return;
        }

        // PUT /api/file -> save code to a .js/.mjs file
        if (method === "PUT" && pathname === "/api/file") {
            const body = await readJsonBody(req);
            const target = resolveQuestionFile(body.path);
            if (!fs.existsSync(target.absolutePath)) {
                sendJson(res, 404, { error: "File not found." });
                return;
            }
            if (typeof body.code !== "string") {
                sendJson(res, 400, { error: "Code must be a string." });
                return;
            }
            fs.writeFileSync(target.absolutePath, body.code, "utf8");
            sendJson(res, 200, { saved: true, relPath: target.relPath });
            return;
        }

        // POST /api/folder -> create a new folder (optionally with easy/medium/hard subfolders)
        if (method === "POST" && pathname === "/api/folder") {
            const body = await readJsonBody(req);
            const parent = resolveQuestionFolder(body.parent || "", true);
            const folderName = sanitizeSegment(body.name, "folder name");
            const relFolder = parent.relPath ? `${parent.relPath}/${folderName}` : folderName;
            const target = resolveQuestionFolder(relFolder, false);

            if (fs.existsSync(target.absolutePath)) {
                sendJson(res, 409, { error: `Folder "questions/${target.relPath}" already exists.` });
                return;
            }

            fs.mkdirSync(target.absolutePath, { recursive: true });
            if (body.withDifficulties === true) {
                for (const diff of DIFFICULTIES) {
                    fs.mkdirSync(path.join(target.absolutePath, diff), { recursive: true });
                }
            }

            sendJson(res, 201, {
                created: true,
                relPath: target.relPath,
                name: folderName,
                withDifficulties: body.withDifficulties === true
            });
            return;
        }

        // POST /api/file -> create a new empty .js/.mjs file inside any folder under questions/
        if (method === "POST" && pathname === "/api/file") {
            const body = await readJsonBody(req);
            let folderRel = "";

            if (typeof body.folder === "string" && body.folder.trim() !== "") {
                const rawSegments = body.folder.replace(/\\/g, "/").split("/").filter(Boolean);
                const sanitizedSegments = rawSegments.map((seg) => sanitizeSegment(seg, "folder name"));
                folderRel = sanitizedSegments.join("/");
            } else if (typeof body.topic === "string" && body.topic.trim() !== "") {
                const topic = sanitizeSegment(body.topic, "topic name");
                const diff = body.difficulty ? sanitizeSegment(body.difficulty, "difficulty") : "";
                folderRel = diff ? `${topic}/${diff}` : topic;
            }

            const rawInput = String(body.name || "").trim();
            const isMjs = /\.mjs$/i.test(rawInput);
            const ext = isMjs ? ".mjs" : ".js";
            const baseRaw = rawInput.replace(/\.(mjs|js)$/i, "");
            const baseName = sanitizeFileBaseName(baseRaw);

            // Auto-prefix next sequence number inside the target folder (spaces already replaced with "_").
            const targetFolder = resolveQuestionFolder(folderRel, true);
            const nextNum = computeNextFileNumber(targetFolder.absolutePath);
            const prefix = String(nextNum).padStart(2, "0");
            const alreadyPrefixed = new RegExp(`^0*${nextNum}(?:[-_]|$)`).test(baseName);
            const finalBase = alreadyPrefixed ? baseName : `${prefix}_${baseName}`;
            const fileName = `${finalBase}${ext}`;
            const relFile = folderRel ? `${folderRel}/${fileName}` : fileName;

            const target = resolveQuestionFile(relFile);
            if (fs.existsSync(target.absolutePath)) {
                sendJson(res, 409, { error: `File "questions/${target.relPath}" already exists.` });
                return;
            }

            fs.mkdirSync(path.dirname(target.absolutePath), { recursive: true });
            fs.writeFileSync(target.absolutePath, DEFAULT_FILE_HEADER, "utf8");
            sendJson(res, 201, {
                created: true,
                relPath: target.relPath,
                name: fileName,
                folder: folderRel,
                number: nextNum,
                code: DEFAULT_FILE_HEADER
            });
            return;
        }

        // POST /api/run -> save (optional) and run the file with Node.js (CJS + ES6 modules)
        if (method === "POST" && pathname === "/api/run") {
            const body = await readJsonBody(req);
            const target = resolveQuestionFile(body.path);
            if (!fs.existsSync(target.absolutePath)) {
                sendJson(res, 404, { error: "File not found." });
                return;
            }
            if (typeof body.code === "string") {
                fs.writeFileSync(target.absolutePath, body.code, "utf8");
            }
            const result = await runJsFile(target.absolutePath, target.ext);
            sendJson(res, 200, { relPath: target.relPath, ...result });
            return;
        }

        // PATCH /api/state -> remember last opened file and locked folders
        if (method === "PATCH" && pathname === "/api/state") {
            const body = await readJsonBody(req);
            const current = readState();
            let lastSelectedFile = current.lastSelectedFile;
            let lockedFolders = current.lockedFolders;

            if (typeof body.lastSelectedFile === "string") {
                if (body.lastSelectedFile.trim()) {
                    const target = resolveQuestionFile(body.lastSelectedFile);
                    lastSelectedFile = target.relPath;
                } else {
                    lastSelectedFile = "";
                }
            }

            if (Array.isArray(body.lockedFolders)) {
                lockedFolders = body.lockedFolders
                    .filter((p) => typeof p === "string" && p.trim())
                    .map((p) => resolveQuestionFolder(p, false).relPath);
            }

            const updated = writeState({ lastSelectedFile, lockedFolders });
            sendJson(res, 200, updated);
            return;
        }

        sendJson(res, 404, { error: "Not found." });
    } catch (err) {
        const status = err && err.statusCode ? err.statusCode : 500;
        sendJson(res, status, { error: err && err.message ? err.message : "Internal server error." });
    }
});

server.listen(PORT, HOST, () => {
    console.log(`Town JS running at http://localhost:${PORT} (Node.js ${process.version})`);
    console.log(`Questions directory: ${QUESTIONS_ROOT}`);
});
