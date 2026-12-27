// 漢字クエスト 見本漢字フォント（Google Fonts 5書体・自動ピクセル中央揃え＆サイズ統一）
(function (KQ) {
  "use strict";

  // 設定画面で選べる見本漢字フォント一覧（ローカル・オンライン完全統一のGoogle Fonts 5書体）
  const KANJI_FONTS = [
    {
      id: "klee",
      name: "✒️ {手書|てが}き{教科書|きょうかしょ}{風|ふう}（Klee One）",
      badge: "おすすめ",
      desc: "えんぴつ・{硬筆|こうひつ}で{丁寧|ていねい}に{書|か}いたような{楷書|かいしょ}{風|ふう}（どの{端末|たんまつ}でも{同|おな}じ{見本|みほん}）",
      webFont: "Klee One",
      family: '"Klee One", serif',
      weight: "600",
      offsetY: "-0.105em",
      scale: 1.07,
      tracking: "0em",
      sampleTracking: "-0.02em"
    },
    {
      id: "yuji-syuku",
      name: "🖌️ {毛筆|もうひつ}{風|ふう}（Yuji Syuku）",
      badge: "",
      desc: "{筆|ふで}の{強弱|きょうじゃく}やハライが{美|うつく}しい{本格的|ほんかくてき}な{毛筆|もうひつ}{書体|しょたい}",
      webFont: "Yuji Syuku",
      family: '"Yuji Syuku", serif',
      weight: "400",
      offsetY: "-0.05em",
      scale: 1.08,
      tracking: "0em",
      sampleTracking: "-0.02em"
    },
    {
      id: "yomogi",
      name: "🖍️ かわいい{手書|てが}き{風|ふう}（Yomogi）",
      badge: "",
      desc: "ノートにペンで{書|か}いたような、やさしくてかわいい{手書|てが}き{文字|もじ}",
      webFont: "Yomogi",
      family: '"Yomogi", sans-serif',
      weight: "400",
      offsetY: "-0.06em",
      scale: 1.06,
      tracking: "0em",
      sampleTracking: "0em"
    },
    {
      id: "yusei-magic",
      name: "🖊️ スーパーPOP{油性|ゆせい}マジック{風|ふう}（Yusei Magic）",
      badge: "",
      desc: "{太|ふと}いマジックで{元気|げんき}よく{書|か}いたような、はっきり{見|み}やすいPOP{書体|しょたい}",
      webFont: "Yusei Magic",
      family: '"Yusei Magic", sans-serif',
      weight: "400",
      offsetY: "-0.05em",
      scale: 1.02,
      tracking: "0em",
      sampleTracking: "0.03em"
    },
    {
      id: "ud-gothic",
      name: "🔤 UDゴシック（BIZ UDPGothic）",
      badge: "",
      desc: "{線|せん}の{太|ふと}さが{均一|きんいつ}で{飾|かざ}りが{少|すく}なく、1{画|かく}1{画|かく}の{形|かたち}がはっきりわかりやすい",
      webFont: "BIZ UDPGothic",
      family: '"BIZ UDPGothic", sans-serif',
      weight: "400",
      offsetY: "-0.02em",
      scale: 1,
      tracking: "0em",
      sampleTracking: "0.05em"
    }
  ];

  // 旧バージョンで保存されていたフォントIDを新5書体へ安全に移行するマッピング
  const LEGACY_FONT_ID_MAP = {
    "ud-kyokasho": "klee",
    "hg-kyokasho": "yuji-syuku",
    mincho: "klee"
  };

  function normalizeKanjiFontId(id) {
    if (!id || typeof id !== "string") return KANJI_FONTS[0].id;
    const mapped = LEGACY_FONT_ID_MAP[id] || id;
    return KANJI_FONTS.some((f) => f.id === mapped) ? mapped : KANJI_FONTS[0].id;
  }

  // 全5書体を「マスの中央・同じ見た目サイズ・同じ文字間隔」に揃えるランタイム自動ピクセル計測
  const FONT_CALIBRATION_CHARS = ["愛", "令", "道", "飛", "国", "森"];

  const FONT_CALIBRATION_TEXT = FONT_CALIBRATION_CHARS.join("");

  const FONT_TARGET_VISUAL_RATIO = 0.84; // 1emに対する理想の見た目字面比率（全書体で統一）

  const FONT_TARGET_SAMPLE_PITCH = 1.05; // 設定リスト小さい4文字枠での統一1文字ピッチ

  const fontMetricsCache = new Map();

  function measureKanjiFontMetrics(font, opts) {
    if (!font || !font.id) return null;
    const force = Boolean(opts && opts.force);
    if (!force && fontMetricsCache.has(font.id)) {
      return fontMetricsCache.get(font.id);
    }
    try {
      const fontsApi = document.fonts;
      const skipFontCheck = Boolean(opts && opts.skipFontCheck);
      // Webフォントがまだ未読込なら代替システムフォントを誤計測しないようスキップ
      if (!skipFontCheck && font.webFont && fontsApi && typeof fontsApi.check === "function") {
        if (!fontsApi.check(`${font.weight || "400"} 48px "${font.webFont}"`, FONT_CALIBRATION_TEXT)) {
          return null;
        }
      }
      const c = document.createElement("canvas");
      const W = 200;
      const H = 200;
      const FS = 100;
      const CX = 100;
      const BY = 148;
      c.width = W;
      c.height = H;
      const ctx = c.getContext && c.getContext("2d", { willReadFrequently: true });
      if (!ctx || typeof ctx.getImageData !== "function" || typeof ctx.measureText !== "function") {
        return null;
      }
      ctx.font = `${font.weight || "400"} ${FS}px ${font.family}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#000000";

      const mRef = ctx.measureText("愛");
      const fontAsc = mRef && typeof mRef.fontBoundingBoxAscent === "number" ? mRef.fontBoundingBoxAscent : NaN;
      const fontDesc = mRef && typeof mRef.fontBoundingBoxDescent === "number" ? mRef.fontBoundingBoxDescent : NaN;
      if (!Number.isFinite(fontAsc) || !Number.isFinite(fontDesc) || fontAsc + fontDesc < FS * 0.5 || fontAsc + fontDesc > FS * 2.5) {
        return null;
      }
      // CSS line-height: 1 のインラインボックス中心Y（content area 上端 BY - fontAsc と下端 BY + fontDesc の中点）
      const boxCenterY = BY - (fontAsc - fontDesc) / 2;

      let validCount = 0;
      let sumH = 0;
      let sumW = 0;
      let sumCenterY = 0;
      let sumAdvance = 0;
      let advCount = 0;

      for (const ch of FONT_CALIBRATION_CHARS) {
        ctx.clearRect(0, 0, W, H);
        ctx.fillText(ch, CX, BY);
        const img = ctx.getImageData(0, 0, W, H);
        const data = img && img.data;
        if (!data || data.length < W * H * 4) continue;
        let minX = W;
        let maxX = -1;
        let minY = H;
        let maxY = -1;
        for (let y = 0; y < H; y++) {
          const rowOff = y * W * 4;
          for (let x = 0; x < W; x++) {
            if (data[rowOff + x * 4 + 3] > 20) {
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX <= minX || maxY <= minY) continue;
        const h = maxY - minY + 1;
        const w = maxX - minX + 1;
        if (h < FS * 0.35 || h > FS * 1.45 || w < FS * 0.35 || w > FS * 1.45) continue;
        validCount++;
        sumH += h;
        sumW += w;
        sumCenterY += (minY + maxY + 1) / 2;
        const mCh = ctx.measureText(ch);
        if (mCh && typeof mCh.width === "number" && Number.isFinite(mCh.width) && mCh.width >= FS * 0.4) {
          sumAdvance += mCh.width;
          advCount++;
        }
      }

      if (validCount < 4) return null;

      const avgH = sumH / validCount;
      const avgW = sumW / validCount;
      const avgCenterY = sumCenterY / validCount;
      const avgAdvance = advCount > 0 ? sumAdvance / advCount : FS;
      // 正方形マスにおさめるため高さ・幅の大きい方を見かけサイズ基準に統一
      const visualSpan = Math.max(avgH, avgW * 0.98);
      const rawScale = FONT_TARGET_VISUAL_RATIO / (visualSpan / FS);
      const scale = Math.round(Math.max(0.82, Math.min(1.32, rawScale)) * 100) / 100;
      // scale(S) translateY(offsetY) の順序により、1em基準の中央オフセットがそのまま全サイズへ厳密一致
      const rawOffsetEm = -(avgCenterY - boxCenterY) / FS;
      const offsetEm = Math.round(Math.max(-0.22, Math.min(0.18, rawOffsetEm)) * 1000) / 1000;

      // 小さい4文字サンプル枠の1文字ピッチを全5書体で統一（文字同士が重ならない下限も保証）
      const advRatio = avgAdvance / FS;
      const inkWidthRatio = avgW / FS;
      const idealSampleTracking = FONT_TARGET_SAMPLE_PITCH / scale - advRatio;
      const minSafeSampleTracking = Math.max(-0.14, inkWidthRatio + 0.07 - advRatio);
      const sampleTrackingEm =
        Math.round(Math.max(minSafeSampleTracking, Math.min(0.14, idealSampleTracking)) * 1000) / 1000;

      // 熟語チップ・印刷等の字間（大きく拡大した書体のみ過剰な余白を抑止）
      let trackingEm = 0;
      if (scale > 1.08) {
        const idealTracking = 1.02 / scale - advRatio;
        const minSafeTracking = Math.max(-0.10, inkWidthRatio + 0.05 - advRatio);
        trackingEm = Math.round(Math.max(minSafeTracking, Math.min(0.04, idealTracking)) * 1000) / 1000;
      }

      const result = {
        offsetY: `${offsetEm}em`,
        scale,
        tracking: `${trackingEm}em`,
        sampleTracking: `${sampleTrackingEm}em`,
        avgH: Math.round(avgH * 10) / 10,
        avgW: Math.round(avgW * 10) / 10,
        avgCenterY: Math.round(avgCenterY * 10) / 10,
        boxCenterY: Math.round(boxCenterY * 10) / 10,
        avgAdvance: Math.round(avgAdvance * 10) / 10
      };
      fontMetricsCache.set(font.id, result);
      return result;
    } catch (_) {
      return null;
    }
  }

  function calibrateAllKanjiFonts(opts) {
    let changed = false;
    KANJI_FONTS.forEach((f) => {
      const prev = fontMetricsCache.get(f.id);
      const next = measureKanjiFontMetrics(f, opts);
      if (next && (!prev || prev.offsetY !== next.offsetY || prev.scale !== next.scale || prev.sampleTracking !== next.sampleTracking)) {
        changed = true;
      }
    });
    return changed;
  }

  const UI_FONT_FAMILY = "Noto Sans JP";

  // 全5書体＋通常UIフォント（Noto Sans JP）を並列ロードし、読み込み完了後に実ピクセル自動キャリブレーションを反映
  function ensureKanjiFontsLoaded() {
    const fontsApi = document.fonts;
    if (!fontsApi) return Promise.resolve(false);
    const loaders = KANJI_FONTS.map((f) => {
      if (f.webFont && typeof fontsApi.load === "function") {
        try {
          return Promise.resolve(fontsApi.load(`${f.weight || "400"} 48px "${f.webFont}"`, FONT_CALIBRATION_TEXT)).catch(() => null);
        } catch (_) {
          return Promise.resolve(null);
        }
      }
      return Promise.resolve(null);
    });
    if (typeof fontsApi.load === "function") {
      ["400", "700", "800"].forEach((w) => {
        try {
          loaders.push(Promise.resolve(fontsApi.load(`${w} 16px "${UI_FONT_FAMILY}"`, "漢字クエスト問題")).catch(() => null));
        } catch (_) {}
      });
    }
    const readyPromise = fontsApi.ready && typeof fontsApi.ready.then === "function" ? fontsApi.ready.catch(() => null) : Promise.resolve(null);
    return Promise.all([...loaders, readyPromise])
      .then(() => {
        const changed = calibrateAllKanjiFonts({ force: true });
        applyKanjiFont();
        if (KQ.el.settingsModal && !KQ.el.settingsModal.classList.contains("hidden")) {
          renderFontOptions();
        }
        return changed;
      })
      .catch(() => false);
  }

  function resolveFontOffsetY(font) {
    const cal = fontMetricsCache.get(font.id) || measureKanjiFontMetrics(font);
    if (cal && cal.offsetY) return cal.offsetY;
    return font.offsetY || "0em";
  }

  // 全5書体がマスの中で同じ見やすい大きさになるよう補正スケールを返す
  function resolveFontScale(font) {
    const cal = fontMetricsCache.get(font.id) || measureKanjiFontMetrics(font);
    if (cal && typeof cal.scale === "number" && cal.scale > 0) return cal.scale;
    return typeof font.scale === "number" && font.scale > 0 ? font.scale : 1;
  }

  // 熟語チップ・設定サンプル用の字間（全5書体の小さい4文字プレビュー幅と間隔を揃える）
  function resolveFontTracking(font, forSample) {
    const cal = fontMetricsCache.get(font.id) || measureKanjiFontMetrics(font);
    if (forSample) {
      if (cal && cal.sampleTracking) return cal.sampleTracking;
      return font.sampleTracking || "0.05em";
    }
    if (cal && cal.tracking) return cal.tracking;
    return font.tracking || "0em";
  }

  // 見本漢字フォントをCSSカスタムプロパティに即時適用（フォントごとの縦位置・サイズ拡大・字間補正も同時適用）
  function applyKanjiFont() {
    const font = KANJI_FONTS.find((f) => f.id === KQ.state.kanjiFontId) || KANJI_FONTS[0];
    document.documentElement.style.setProperty("--font-kanji", font.family);
    document.documentElement.style.setProperty("--font-kanji-weight", font.weight);
    document.documentElement.style.setProperty("--font-kanji-offset-y", resolveFontOffsetY(font));
    document.documentElement.style.setProperty("--font-kanji-scale", String(resolveFontScale(font)));
    document.documentElement.style.setProperty("--font-kanji-tracking", resolveFontTracking(font, false));
    // まだ未計測のGoogle Webフォントであれば非同期ロード完了後に自動キャリブレーションを再反映
    if (font.webFont && !fontMetricsCache.has(font.id) && document.fonts && typeof document.fonts.load === "function") {
      try {
        document.fonts
          .load(`${font.weight || "400"} 48px "${font.webFont}"`, FONT_CALIBRATION_TEXT)
          .then(() => {
            if (measureKanjiFontMetrics(font, { force: true }) && KQ.state.kanjiFontId === font.id) {
              document.documentElement.style.setProperty("--font-kanji-offset-y", resolveFontOffsetY(font));
              document.documentElement.style.setProperty("--font-kanji-scale", String(resolveFontScale(font)));
              document.documentElement.style.setProperty("--font-kanji-tracking", resolveFontTracking(font, false));
              if (KQ.el.settingsModal && !KQ.el.settingsModal.classList.contains("hidden")) {
                renderFontOptions();
              }
            }
          })
          .catch(() => {});
      } catch (_) {}
    }
  }

  function renderFontOptions() {
    if (!KQ.el.fontOptionList) return;
    KQ.el.fontOptionList.innerHTML = KANJI_FONTS.map((f) => {
      const selected = f.id === KQ.state.kanjiFontId;
      const badgeHtml = f.badge ? `<span class="font-rec-tag">${KQ.escapeHtml(KQ.formatForGrade(f.badge))}</span>` : "";
      const offsetY = resolveFontOffsetY(f);
      const scale = resolveFontScale(f);
      const sampleTracking = resolveFontTracking(f, true);
      const sampleFontSize = Math.round(26 * scale);
      const nameText = KQ.formatForGrade(f.name);
      const descText = KQ.formatForGrade(f.desc);
      return `
        <button type="button" class="font-option-btn ${selected ? "is-selected" : ""}" data-font-id="${KQ.escapeHtml(f.id)}" role="radio" aria-checked="${selected}">
          <div class="font-option-info">
            <div class="font-option-name">${KQ.escapeHtml(nameText)}${badgeHtml}</div>
            <div class="font-option-desc">${KQ.escapeHtml(descText)}</div>
          </div>
          <span class="font-option-sample" style='font-family:${f.family};font-weight:${f.weight};font-size:${sampleFontSize}px;'><span class="font-option-sample-inner" style="letter-spacing:${sampleTracking};margin-right:calc(${sampleTracking} * -1);transform:translateY(${offsetY});">愛令道飛</span></span>
        </button>
      `;
    }).join("");

    KQ.el.fontOptionList.querySelectorAll("[data-font-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        KQ.state.kanjiFontId = btn.dataset.fontId;
        try {
          window.localStorage.setItem(KQ.FONT_STORAGE_KEY, KQ.state.kanjiFontId);
        } catch (_) {}
        if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
        applyKanjiFont();
        if (typeof KQ.syncHomePenDockUI === "function") KQ.syncHomePenDockUI();
        KQ.sfx.click();
        renderFontOptions();
      });
    });
  }

  Object.assign(KQ, {
    KANJI_FONTS,
    LEGACY_FONT_ID_MAP,
    normalizeKanjiFontId,
    FONT_CALIBRATION_CHARS,
    FONT_CALIBRATION_TEXT,
    FONT_TARGET_VISUAL_RATIO,
    FONT_TARGET_SAMPLE_PITCH,
    fontMetricsCache,
    measureKanjiFontMetrics,
    calibrateAllKanjiFonts,
    UI_FONT_FAMILY,
    ensureKanjiFontsLoaded,
    resolveFontOffsetY,
    resolveFontScale,
    resolveFontTracking,
    applyKanjiFont,
    renderFontOptions
  });
})(window.KQ);
