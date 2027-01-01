// 漢字クエスト Google Analytics（Google タグ / GA4）計測モジュール
// 個人情報・メールアドレス・UID・自由練習の作品名・手書き画像データ等は一切送信しない
(function (KQ) {
  "use strict";

  if (!KQ) return;

  const SCREEN_TITLES = {
    home: "ホーム",
    play_write: "漢字を書く",
    play_reading: "読みクイズ",
    tracing_practice: "なぞり練習",
    tracing_free_picker: "自由練習（背景選択）",
    tracing_free_canvas: "自由練習",
    result: "結果画面",
    print: "A4プリント",
    pokedex: "漢字図鑑",
    study_log: "学習記録"
  };

  // 初回ロード時の Google タグ自動 page_view との二重カウントを防止
  let lastTrackedScreen = "home";

  function isEnabled() {
    return Boolean(
      !window.__KANJI_QUEST_SINGLE_HTML__ &&
      window.__KANJI_QUEST_GA_ENABLED__ === true &&
      typeof window.gtag === "function"
    );
  }

  function getTagId() {
    return typeof window.__KANJI_QUEST_GA_TAG_ID__ === "string"
      ? window.__KANJI_QUEST_GA_TAG_ID__
      : "";
  }

  function resolveCurrentGrade() {
    try {
      if (typeof KQ.getActiveGradePack === "function") {
        const pack = KQ.getActiveGradePack();
        if (pack && Number.isFinite(Number(pack.grade))) {
          return Math.max(1, Math.min(6, Math.floor(Number(pack.grade))));
        }
      }
      if (KQ.state && Number.isFinite(Number(KQ.state.studyGrade))) {
        return Math.max(1, Math.min(6, Math.floor(Number(KQ.state.studyGrade))));
      }
    } catch (_) {}
    return null;
  }

  function sanitizeParams(raw) {
    const out = {};
    if (raw && typeof raw === "object") {
      Object.keys(raw).forEach((key) => {
        const val = raw[key];
        if (val === undefined || val === null) return;
        const safeKey = String(key).slice(0, 40);
        if (typeof val === "string") {
          out[safeKey] = val.slice(0, 100);
        } else if (typeof val === "number") {
          if (Number.isFinite(val)) out[safeKey] = val;
        } else if (typeof val === "boolean") {
          out[safeKey] = val;
        }
      });
    }
    if (out.grade === undefined) {
      const g = resolveCurrentGrade();
      if (g !== null) out.grade = g;
    }
    if (out.app_version === undefined && typeof KQ.APP_VERSION === "string" && KQ.APP_VERSION) {
      out.app_version = KQ.APP_VERSION.slice(0, 40);
    }
    return out;
  }

  function trackEvent(eventName, params) {
    if (!isEnabled() || !eventName) return false;
    try {
      window.gtag("event", String(eventName).slice(0, 40), sanitizeParams(params));
      return true;
    } catch (_) {
      return false;
    }
  }

  function trackScreen(screenName, extra) {
    const name = typeof screenName === "string" ? screenName.trim() : "";
    if (!name) return false;
    if (name === lastTrackedScreen) return false;
    lastTrackedScreen = name;
    const titleSuffix = SCREEN_TITLES[name] || name;
    const payload = Object.assign(
      {
        page_path: "/" + name,
        page_title: "漢字クエスト - " + titleSuffix,
        screen_name: name
      },
      extra && typeof extra === "object" ? extra : {}
    );
    return trackEvent("page_view", payload);
  }

  const analyticsApi = {
    isEnabled,
    getTagId,
    trackEvent,
    trackScreen
  };

  Object.assign(KQ, {
    trackEvent,
    trackScreen,
    analytics: analyticsApi
  });

  window.KANJI_QUEST_ANALYTICS_API = analyticsApi;
})(window.KQ);
