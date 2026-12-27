// 漢字クエスト Cloud Run 配信用軽量静的サーバー（依存パッケージゼロ・検索非掲載ヘッダー維持）
import http from "node:http";
import https from "node:https";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = __dirname;
const PORT = Number(process.env.PORT) || 8080;
const HOST = "0.0.0.0";
const MAX_AUTH_PROXY_BODY_BYTES = 1024 * 1024;
const AUTH_PROXY_TIMEOUT_MS = 15000;

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade"
]);

const STRIPPED_REQUEST_HEADERS = new Set([
  ...HOP_BY_HOP_HEADERS,
  "host",
  "x-forwarded-for",
  "x-forwarded-host",
  "x-forwarded-proto",
  "forwarded"
]);

function loadFirebaseAuthUpstreamHost() {
  try {
    const raw = fs.readFileSync(path.join(ROOT_DIR, "firebase-applet-config.json"), "utf8");
    const cfg = JSON.parse(raw);
    if (cfg && typeof cfg.projectId === "string" && /^[a-z0-9-]+$/.test(cfg.projectId)) {
      return `${cfg.projectId}.firebaseapp.com`;
    }
  } catch {
    // firebase-applet-config.json が無い・読めない環境ではプロキシを無効化
  }
  return null;
}

const FIREBASE_AUTH_UPSTREAM_HOST = loadFirebaseAuthUpstreamHost();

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

function collectConnectionTokens(connectionHeader) {
  const tokens = new Set();
  if (!connectionHeader) return tokens;
  const values = Array.isArray(connectionHeader) ? connectionHeader : [connectionHeader];
  for (const val of values) {
    if (typeof val !== "string") continue;
    for (const part of val.split(",")) {
      const token = part.trim().toLowerCase();
      if (token) tokens.add(token);
    }
  }
  return tokens;
}

function resolveAuthProxyPath(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl, "http://localhost");
  } catch {
    return null;
  }

  const rawPathname = parsed.pathname;
  if (rawPathname.includes("\0") || rawPathname.includes("\\") || /%(?:00|2f|5c)/i.test(rawPathname)) {
    return null;
  }

  let decoded;
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch {
    return null;
  }

  if (decoded.includes("\0") || decoded.includes("\\")) {
    return null;
  }

  const normalized = path.posix.normalize(decoded);
  if (normalized !== decoded || normalized.includes("..")) {
    return null;
  }

  if (normalized.startsWith("/__/auth/") || normalized === "/__/firebase/init.json") {
    return rawPathname + parsed.search;
  }

  return null;
}

function sendProxyTextError(res, statusCode, message, extraHeaders = {}) {
  if (res.headersSent || res.writableEnded) return;
  res.writeHead(statusCode, {
    "Content-Type": "text/plain; charset=utf-8",
    "X-Robots-Tag": "noindex, nofollow",
    ...extraHeaders
  });
  res.end(message);
}

function proxyToFirebaseAuth(req, res, upstreamPath) {
  const method = req.method || "GET";
  if (method !== "GET" && method !== "HEAD" && method !== "POST") {
    sendProxyTextError(res, 405, "Method Not Allowed", { Allow: "GET, HEAD, POST" });
    return;
  }

  if (method === "POST" && req.headers["content-length"]) {
    const contentLength = Number(req.headers["content-length"]);
    if (Number.isFinite(contentLength) && contentLength > MAX_AUTH_PROXY_BODY_BYTES) {
      sendProxyTextError(res, 413, "Payload Too Large", { Connection: "close" });
      req.resume();
      return;
    }
  }

  const reqConnTokens = collectConnectionTokens(req.headers.connection);
  const forwardHeaders = {};
  for (const [key, value] of Object.entries(req.headers)) {
    const lower = key.toLowerCase();
    if (value === undefined || STRIPPED_REQUEST_HEADERS.has(lower) || reqConnTokens.has(lower)) {
      continue;
    }
    forwardHeaders[lower] = value;
  }
  forwardHeaders.host = FIREBASE_AUTH_UPSTREAM_HOST;

  let bodyTooLarge = false;
  const proxyReq = https.request(
    {
      hostname: FIREBASE_AUTH_UPSTREAM_HOST,
      port: 443,
      path: upstreamPath,
      method,
      headers: forwardHeaders,
      timeout: AUTH_PROXY_TIMEOUT_MS
    },
    (upstreamRes) => {
      if (bodyTooLarge || res.headersSent || res.writableEnded) {
        upstreamRes.resume();
        return;
      }

      const resConnTokens = collectConnectionTokens(upstreamRes.headers.connection);
      const outHeaders = {};
      for (const [key, value] of Object.entries(upstreamRes.headers)) {
        const lower = key.toLowerCase();
        if (value === undefined || HOP_BY_HOP_HEADERS.has(lower) || resConnTokens.has(lower)) {
          continue;
        }
        outHeaders[lower] = value;
      }
      outHeaders["x-robots-tag"] = "noindex, nofollow";

      res.writeHead(upstreamRes.statusCode || 502, outHeaders);
      if (method === "HEAD") {
        upstreamRes.resume();
        res.end();
        return;
      }

      upstreamRes.on("error", () => {
        res.destroy();
      });
      upstreamRes.pipe(res);
    }
  );

  proxyReq.on("timeout", () => {
    proxyReq.destroy(new Error("Upstream timeout"));
  });

  proxyReq.on("error", () => {
    if (bodyTooLarge) return;
    if (!res.headersSent) {
      sendProxyTextError(res, 502, "Bad Gateway");
    } else {
      res.destroy();
    }
  });

  req.on("aborted", () => {
    proxyReq.destroy();
  });

  req.on("error", () => {
    proxyReq.destroy();
  });

  if (method === "POST") {
    let receivedBytes = 0;
    req.on("data", (chunk) => {
      if (bodyTooLarge) return;
      receivedBytes += chunk.length;
      if (receivedBytes > MAX_AUTH_PROXY_BODY_BYTES) {
        bodyTooLarge = true;
        sendProxyTextError(res, 413, "Payload Too Large", { Connection: "close" });
        proxyReq.destroy();
        req.resume();
        return;
      }
      if (!proxyReq.write(chunk)) {
        req.pause();
      }
    });
    proxyReq.on("drain", () => {
      if (!bodyTooLarge) req.resume();
    });
    req.on("end", () => {
      if (!bodyTooLarge && !proxyReq.destroyed) {
        proxyReq.end();
      }
    });
  } else {
    proxyReq.end();
  }
}

const server = http.createServer((req, res) => {
  const authProxyPath = FIREBASE_AUTH_UPSTREAM_HOST ? resolveAuthProxyPath(req.url || "/") : null;
  if (authProxyPath) {
    proxyToFirebaseAuth(req, res, authProxyPath);
    return;
  }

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
