// 漢字クエスト PWA Service Worker（オンライン時は最新優先・オフライン時はキャッシュ配信）
const CACHE_NAME = "kanji-quest-pwa-v2.12.3";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./css/base.css",
  "./css/home.css",
  "./css/play.css",
  "./css/modals.css",
  "./css/print.css",
  "./css/tracing.css",
  "./questions_g1.js",
  "./questions_g2.js",
  "./questions_g3.js",
  "./questions_g4.js",
  "./questions_g5.js",
  "./questions_g6.js",
  "./handwriting.js",
  "./js/config.js",
  "./js/analytics.js",
  "./js/fonts.js",
  "./js/sound.js",
  "./js/storage.js",
  "./js/parent.js",
  "./js/play.js",
  "./js/reading_quiz.js",
  "./js/print.js",
  "./js/pokedex.js",
  "./js/stroke_order_g1.js",
  "./js/stroke_order_g2.js",
  "./js/stroke_order_g3.js",
  "./js/stroke_order_g4.js",
  "./js/stroke_order_g5.js",
  "./js/stroke_order_g6.js",
  "./js/tracing.js",
  "./js/app.js",
  "./js/cloud_sync.js",
  "./manifest.webmanifest",
  "./icons/icon.svg",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Firebase Auth リダイレクトや SDK 設定ファイル・Google Analytics / Tag Manager は Service Worker でキャッシュせず常にネットワーク直結
  if (
    url.pathname.startsWith("/__/auth/") ||
    url.pathname.startsWith("/__/firebase/") ||
    url.pathname === "/firebase-applet-config.json" ||
    url.hostname.endsWith(".firebaseapp.com") ||
    url.hostname.endsWith(".googleapis.com") && url.hostname !== "fonts.googleapis.com" ||
    url.hostname === "accounts.google.com" ||
    url.hostname === "apis.google.com" ||
    url.hostname === "www.gstatic.com" ||
    url.hostname === "www.googletagmanager.com" ||
    url.hostname === "www.google-analytics.com" ||
    url.hostname === "analytics.google.com" ||
    url.hostname.endsWith(".google-analytics.com") ||
    url.hostname.endsWith(".analytics.google.com")
  ) {
    return;
  }

  // 同一オリジン（アプリ本体）：オンラインなら最新版を優先取得し、オフライン時はキャッシュを返す
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match("./index.html")))
    );
    return;
  }

  // Google Fonts（Klee One等）はオフライン表示にも使えるようキャッシュ併用
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.match(req).then((cached) => {
        const netFetch = fetch(req)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || netFetch;
      })
    );
  }
});
