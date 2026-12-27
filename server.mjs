// 漢字クエスト Cloud Run 配信用軽量静的サーバー（依存パッケージゼロ・検索非掲載ヘッダー維持）
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = __dirname;
const PORT = Number(process.env.PORT) || 8080;
const HOST = "0.0.0.0";

const ALLOWED_ROOT_FILES = new Set([
  "index.html",
  "handwriting.js",
  "questions_g1.js",
  "questions_g2.js",
  "questions_g3.js",
  "questions_g4.js",
  "questions_g5.js",
  "questions_g6.js",
  "manifest.webmanifest",
  "sw.js",
  "robots.txt",
  "firebase-applet-config.json"
]);

const ALLOWED_PREFIXES = ["css/", "js/", "icons/"];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8"
};

function applyCommonHeaders(res) {
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
}

function resolveRequestPath(rawUrl) {
  let pathname = "/";
  try {
    pathname = decodeURIComponent(new URL(rawUrl, "http://localhost").pathname);
  } catch {
    return null;
  }

  if (pathname === "/" || pathname === "") {
    return { rel: "index.html", abs: path.join(ROOT_DIR, "index.html") };
  }

  if (pathname.includes("\0") || pathname.includes("\\")) {
    return null;
  }

  const normalized = path.posix.normalize(pathname).replace(/^\/+/, "");
  if (!normalized || normalized.startsWith("..") || normalized.includes("/../")) {
    return null;
  }

  const segments = normalized.split("/");
  if (segments.some((seg) => !seg || seg.startsWith("."))) {
    return null;
  }

  const isAllowedRoot = ALLOWED_ROOT_FILES.has(normalized);
  const isAllowedSub = ALLOWED_PREFIXES.some((prefix) => normalized.startsWith(prefix));
  if (!isAllowedRoot && !isAllowedSub) {
    return null;
  }

  const abs = path.resolve(ROOT_DIR, normalized);
  if (!abs.startsWith(ROOT_DIR + path.sep)) {
    return null;
  }

  return { rel: normalized, abs };
}

function getCacheControl(rel) {
  if (rel === "sw.js") {
    return "no-cache, no-store, must-revalidate";
  }
  if (rel === "index.html" || rel === "manifest.webmanifest" || rel === "firebase-applet-config.json") {
    return "no-cache";
  }
  return "public, max-age=300";
}

const server = http.createServer((req, res) => {
  applyCommonHeaders(res);

  const method = req.method || "GET";
  if (method !== "GET" && method !== "HEAD") {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD" });
    res.end("Method Not Allowed");
    return;
  }

  const resolved = resolveRequestPath(req.url || "/");
  if (!resolved) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  fs.stat(resolved.abs, (statErr, stat) => {
    if (statErr || !stat.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }

    const ext = path.extname(resolved.rel).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", getCacheControl(resolved.rel));
    res.setHeader("Content-Length", String(stat.size));
    res.writeHead(200);

    if (method === "HEAD") {
      res.end();
      return;
    }

    const stream = fs.createReadStream(resolved.abs);
    stream.on("error", () => {
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
      }
      res.end("Internal Server Error");
    });
    stream.pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`kanji-quest listening on http://${HOST}:${PORT}`);
});
