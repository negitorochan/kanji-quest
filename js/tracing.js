// 漢字クエスト なぞり練習＆自由練習モード（一致率％採点・小1書き順ガイド＆アニメ・自由描画・背景6種・作品ギャラリー）
(function (KQ) {
  "use strict";

  const tracingStore = {
    scores: {}, // { [kanjiChar]: bestPct }
    gallery: [], // [{ id, title, bgTheme, stamp, dataUrl, createdAt, createdAtMs }]
    seq: 0
  };

  let tracingPad = null;
  let animRafId = null;
  let animRunning = false;
  let animStartMs = 0;
  let lastResultScore = null;
  let tracingChecked = false;
  let tracingStrokeWarnArmed = false;
  let tracingModelTempHidden = false; // 「できた！」押下後にお手本を一時的にOFFにするフラグ
  let tracingHintBeforeModelOff = true; // 手動でお手本をOFFにする直前の書き順ヒント状態を記憶
  let freeDirty = false;
  let pendingFreeConfirmAction = null; // "home" | "picker" | "clear" | "resume" | null
  let pendingResumeArtId = null;
  let freeResizeBound = false;
  let freeResizeTimer = null;
  let currentZoomArtId = null;
  let currentFreeEditingArtId = null;
  let currentFreeEditingArtTitle = "";
  let freeNameCallback = null;
  let freeNameBuffer = "";
  let tracingBound = false;

  // 50音パネル（作品名入力・変更モーダル共通）
  const FNAME_KANA_ROWS = (KQ.KANA_PANEL_ROWS && Array.isArray(KQ.KANA_PANEL_ROWS)) ? KQ.KANA_PANEL_ROWS : [
    ["あ", "い", "う", "え", "お", "は", "ひ", "ふ", "へ", "ほ"],
    ["か", "き", "く", "け", "こ", "ま", "み", "む", "め", "も"],
    ["さ", "し", "す", "せ", "そ", "ら", "り", "る", "れ", "ろ"],
    ["た", "ち", "つ", "て", "と", "や", "ゆ", "よ", "わ", "ん"],
    ["な", "に", "ぬ", "ね", "の", "ゃ", "ゅ", "ょ", "っ", "を"]
  ];
  const FNAME_DAKUTEN_MAP = {
    か: "が", が: "か", き: "ぎ", ぎ: "き", く: "ぐ", ぐ: "く", け: "げ", げ: "け", こ: "ご", ご: "こ",
    さ: "ざ", ざ: "さ", し: "じ", じ: "し", す: "ず", ず: "す", せ: "ぜ", ぜ: "せ", そ: "ぞ", ぞ: "そ",
    た: "だ", だ: "た", ち: "ぢ", ぢ: "ち", つ: "づ", づ: "つ", て: "で", で: "て", と: "ど", ど: "と",
    は: "ば", ば: "は", ぱ: "ば", ひ: "び", び: "ひ", ぴ: "び", ふ: "ぶ", ぶ: "ふ", ぷ: "ぶ", へ: "べ", べ: "へ", ぺ: "べ", ほ: "ぼ", ぼ: "ほ", ぽ: "ぼ",
    う: "ゔ", ゔ: "う"
  };
  const FNAME_HANDAKUTEN_MAP = {
    は: "ぱ", ば: "ぱ", ぱ: "は",
    ひ: "ぴ", び: "ぴ", ぴ: "ひ",
    ふ: "ぷ", ぶ: "ぷ", ぷ: "ふ",
    へ: "ぺ", べ: "ぺ", ぺ: "へ",
    ほ: "ぽ", ぼ: "ぽ", ぽ: "ほ"
  };
  const FNAME_SMALL_MAP = {
    や: "ゃ", ゃ: "や", ゆ: "ゅ", ゅ: "ゆ", よ: "ょ", ょ: "よ",
    つ: "っ", っ: "つ", づ: "っ",
    あ: "ぁ", ぁ: "あ", い: "ぃ", ぃ: "い", う: "ぅ", ぅ: "う", え: "ぇ", ぇ: "え", お: "ぉ", ぉ: "お",
    わ: "ゎ", ゎ: "わ"
  };

  // ---------- 永続化（ベスト一致率スコア＆作品ギャラリー） ----------
  function loadTracingScores() {
    tracingStore.scores = {};
    try {
      const raw = window.localStorage.getItem(KQ.TRACING_SCORES_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      Object.entries(parsed).forEach(([ch, val]) => {
        const n = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
        if (ch && n > 0) tracingStore.scores[ch] = n;
      });
    } catch (_) {}
  }

  function saveTracingScores() {
    try {
      window.localStorage.setItem(KQ.TRACING_SCORES_STORAGE_KEY, JSON.stringify(tracingStore.scores));
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
  }

  function restoreTracingScores(rawScores) {
    tracingStore.scores = {};
    if (rawScores && typeof rawScores === "object") {
      Object.entries(rawScores).forEach(([ch, val]) => {
        const n = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
        if (ch && n > 0) tracingStore.scores[ch] = n;
      });
    }
    saveTracingScores();
  }

  function loadTracingGallery() {
    tracingStore.gallery = [];
    try {
      const raw = window.localStorage.getItem(KQ.TRACING_GALLERY_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return;
      tracingStore.gallery = parsed
        .filter((it) => it && typeof it.id === "string" && typeof it.dataUrl === "string")
        .slice(0, KQ.TRACING_GALLERY_MAX || 30);
    } catch (_) {}
  }

  function saveTracingGallery() {
    const maxN = KQ.TRACING_GALLERY_MAX || 30;
    if (tracingStore.gallery.length > maxN) {
      tracingStore.gallery = tracingStore.gallery.slice(0, maxN);
    }
    try {
      window.localStorage.setItem(KQ.TRACING_GALLERY_STORAGE_KEY, JSON.stringify(tracingStore.gallery));
      return;
    } catch (_) {}
    // 容量不足時はまず古い作品の strokesData を間引き、次に古い作品から安全に整理して最新作品を守る
    for (let i = tracingStore.gallery.length - 1; i >= 1; i--) {
      if (tracingStore.gallery[i] && tracingStore.gallery[i].strokesData) {
        delete tracingStore.gallery[i].strokesData;
        try {
          window.localStorage.setItem(KQ.TRACING_GALLERY_STORAGE_KEY, JSON.stringify(tracingStore.gallery));
          return;
        } catch (__) {}
      }
    }
    while (tracingStore.gallery.length > 5) {
      tracingStore.gallery.pop();
      try {
        window.localStorage.setItem(KQ.TRACING_GALLERY_STORAGE_KEY, JSON.stringify(tracingStore.gallery));
        return;
      } catch (__) {}
    }
  }

  // ---------- 漢字情報・書き順データヘルパー ----------
  function getStrokeOrderForChar(ch) {
    if (!ch || !window.KANJI_STROKE_ORDER) return null;
    const strokes = window.KANJI_STROKE_ORDER[ch];
    return Array.isArray(strokes) && strokes.length > 0 ? strokes : null;
  }

  function getWeakKanjiListForActiveGrade() {
    const pack = KQ.getActiveGradePack();
    const out = [];
    for (const ch of pack.kanjiList) {
      if (typeof KQ.getKanjiWeaknessScore === "function" && KQ.getKanjiWeaknessScore(ch) > 0) {
        out.push(ch);
      }
    }
    return out;
  }

  function findKanjiInfoForChar(ch) {
    const pack = KQ.getActiveGradePack();
    const sampleQ = pack.questions.find((q) => q.kanji && q.kanji.includes(ch)) || null;
    const strokes = KQ.HW && typeof KQ.HW.getStandardStrokeCount === "function"
      ? KQ.HW.getStandardStrokeCount(ch)
      : null;
    return {
      char: ch,
      expectedStrokes: strokes,
      sampleWord: sampleQ ? sampleQ.kanji : "",
      sampleReading: sampleQ ? sampleQ.reading : ""
    };
  }

  // ---------- お手本との一致率（％）採点エンジン ----------
  function buildMaskFromAlpha(rgbaData, size, threshold) {
    const mask = new Uint8Array(size * size);
    let count = 0;
    for (let i = 0; i < size * size; i++) {
      if (rgbaData[i * 4 + 3] > threshold) {
        mask[i] = 1;
        count++;
      }
    }
    return { mask, count };
  }

  function dilateMask(src, size, radius) {
    const dst = new Uint8Array(size * size);
    const rSq = radius * radius;
    for (let y = 0; y < size; y++) {
      const yMin = Math.max(0, y - radius);
      const yMax = Math.min(size - 1, y + radius);
      for (let x = 0; x < size; x++) {
        if (!src[y * size + x]) continue;
        const xMin = Math.max(0, x - radius);
        const xMax = Math.min(size - 1, x + radius);
        for (let yy = yMin; yy <= yMax; yy++) {
          const dy = yy - y;
          const row = yy * size;
          for (let xx = xMin; xx <= xMax; xx++) {
            const dx = xx - x;
            if (dx * dx + dy * dy <= rSq) dst[row + xx] = 1;
          }
        }
      }
    }
    return dst;
  }

  // キャンバス getImageData が使えないテスト環境用：正規化ストロークと書き順データの近接度で近似採点
  function computeStrokeProximityFallback(ch, strokes, logicalSize) {
    const order = getStrokeOrderForChar(ch);
    const scale = logicalSize > 0 ? 100 / logicalSize : 1;
    const samplePts = (rawPts, isNorm) => {
      const out = [];
      for (let i = 0; i < rawPts.length; i++) {
        const p = rawPts[i];
        const px = isNorm ? p[0] : p.x * scale;
        const py = isNorm ? p[1] : p.y * scale;
        out.push([px, py]);
        if (i + 1 < rawPts.length) {
          const np = rawPts[i + 1];
          const nx = isNorm ? np[0] : np.x * scale;
          const ny = isNorm ? np[1] : np.y * scale;
          const segs = Math.max(1, Math.min(8, Math.ceil(Math.hypot(nx - px, ny - py) / 8)));
          for (let s = 1; s < segs; s++) {
            const t = s / segs;
            out.push([px + (nx - px) * t, py + (ny - py) * t]);
          }
        }
      }
      return out;
    };

    const userPts = [];
    for (let i = 0; i < strokes.length; i++) {
      if (Array.isArray(strokes[i]) && strokes[i].length > 0) {
        userPts.push(...samplePts(strokes[i], false));
      }
    }
    if (!order) {
      return { coverage: userPts.length > 0 ? 0.65 : 0, precision: userPts.length > 0 ? 0.65 : 0 };
    }
    const modelPts = [];
    for (let i = 0; i < order.length; i++) {
      modelPts.push(...samplePts(order[i], true));
    }
    if (modelPts.length === 0 || userPts.length === 0) return { coverage: 0, precision: 0 };
    const tol = 12;
    let hitModel = 0;
    for (const [mx, my] of modelPts) {
      if (userPts.some(([ux, uy]) => Math.hypot(mx - ux, my - uy) <= tol)) hitModel++;
    }
    let hitUser = 0;
    for (const [ux, uy] of userPts) {
      if (modelPts.some(([mx, my]) => Math.hypot(mx - ux, my - uy) <= tol)) hitUser++;
    }
    return {
      coverage: hitModel / modelPts.length,
      precision: hitUser / userPts.length
    };
  }

  function evaluateTracingMatch(ch, strokes, logicalSize, opts) {
    const expectedStrokes = KQ.HW && typeof KQ.HW.getStandardStrokeCount === "function"
      ? KQ.HW.getStandardStrokeCount(ch)
      : null;
    const validStrokes = Array.isArray(strokes) ? strokes.filter((s) => Array.isArray(s) && s.length > 0) : [];
    const drawnStrokes = validStrokes.length;

    if (!ch || drawnStrokes === 0) {
      return {
        char: ch || "",
        score: 0,
        rank: "C",
        stars: 0,
        coverage: 0,
        precision: 0,
        drawnStrokes: 0,
        expectedStrokes,
        strokeMatch: false,
        isNewRecord: false,
        bestScore: ch ? (tracingStore.scores[ch] || 0) : 0,
        message: KQ.formatForGrade("お{手本|てほん}を なぞってから おしてね！")
      };
    }

    let coverage = 0;
    let precision = 0;
    let usedPixelEngine = false;

    try {
      const SIZE = 96;
      const mc = document.createElement("canvas");
      const uc = document.createElement("canvas");
      if (mc && uc && typeof mc.getContext === "function" && typeof uc.getContext === "function") {
        mc.width = SIZE; mc.height = SIZE;
        uc.width = SIZE; uc.height = SIZE;
        const mCtx = mc.getContext("2d", { willReadFrequently: true });
        const uCtx = uc.getContext("2d", { willReadFrequently: true });
        if (mCtx && uCtx && typeof mCtx.getImageData === "function" && typeof uCtx.getImageData === "function" && typeof mCtx.fillText === "function") {
          // お手本を固定教科書フォント（Klee One）で中央描画
          mCtx.clearRect(0, 0, SIZE, SIZE);
          mCtx.fillStyle = "#000000";
          mCtx.textAlign = "center";
          mCtx.textBaseline = "middle";
          mCtx.font = '600 72px "Klee One", "UD Digi Kyokasho N", serif';
          mCtx.fillText(ch, SIZE * 0.5, SIZE * 0.50);

          // ユーザー筆跡を同座標系へ再描画
          const scale = logicalSize > 0 ? SIZE / logicalSize : 1;
          uCtx.clearRect(0, 0, SIZE, SIZE);
          uCtx.strokeStyle = "#000000";
          uCtx.fillStyle = "#000000";
          uCtx.lineWidth = 4.6;
          uCtx.lineCap = "round";
          uCtx.lineJoin = "round";
          for (let i = 0; i < validStrokes.length; i++) {
            const s = validStrokes[i];
            if (s.length === 1) {
              uCtx.beginPath();
              uCtx.arc(s[0].x * scale, s[0].y * scale, 2.5, 0, Math.PI * 2);
              uCtx.fill();
            } else {
              uCtx.beginPath();
              uCtx.moveTo(s[0].x * scale, s[0].y * scale);
              for (let j = 1; j < s.length; j++) {
                uCtx.lineTo(s[j].x * scale, s[j].y * scale);
              }
              uCtx.stroke();
            }
          }

          const mData = mCtx.getImageData(0, 0, SIZE, SIZE).data;
          const uData = uCtx.getImageData(0, 0, SIZE, SIZE).data;
          const mInfo = buildMaskFromAlpha(mData, SIZE, 40);
          const uInfo = buildMaskFromAlpha(uData, SIZE, 40);
          if (mInfo.count > 10 && uInfo.count > 5) {
            usedPixelEngine = true;
            const tolRadius = 5;
            const mDil = dilateMask(mInfo.mask, SIZE, tolRadius);
            const uDil = dilateMask(uInfo.mask, SIZE, tolRadius);
            let hitM = 0;
            let hitU = 0;
            for (let i = 0; i < SIZE * SIZE; i++) {
              if (mInfo.mask[i] && uDil[i]) hitM++;
              if (uInfo.mask[i] && mDil[i]) hitU++;
            }
            coverage = hitM / mInfo.count;
            precision = hitU / uInfo.count;
          }
        }
      }
    } catch (_) {}

    if (!usedPixelEngine) {
      const fb = computeStrokeProximityFallback(ch, validStrokes, logicalSize);
      coverage = fb.coverage;
      precision = fb.precision;
    }

    const f1 = coverage + precision > 0 ? (2 * coverage * precision) / (coverage + precision) : 0;
    const rawPct = Math.round(Math.min(100, Math.pow(f1, 0.78) * 104));
    const strokeDiff = expectedStrokes !== null ? Math.abs(drawnStrokes - expectedStrokes) : 0;
    const strokePenalty = expectedStrokes === null ? 0 : strokeDiff === 0 ? 0 : strokeDiff === 1 ? 5 : Math.min(18, 5 + (strokeDiff - 1) * 5);
    const score = Math.max(0, Math.min(100, rawPct - strokePenalty));
    const strokeMatch = expectedStrokes !== null && drawnStrokes === expectedStrokes;

    let rank = "C";
    let stars = 0;
    let messageTpl = "お{手本|てほん}を よく{見|み}て もういちど！";
    if (score >= 90) {
      rank = "S"; stars = 3; messageTpl = "🎉 かんぺき！ すごいぞ！";
    } else if (score >= 75) {
      rank = "A"; stars = 2; messageTpl = "✨ とても じょうず！";
    } else if (score >= 55) {
      rank = "B"; stars = 1; messageTpl = "👍 いいかんじ！ あとすこし！";
    }

    const prevBest = tracingStore.scores[ch] || 0;
    const shouldSave = !(opts && opts.dryRun);
    const isNewRecord = score > prevBest;
    if (shouldSave && isNewRecord) {
      tracingStore.scores[ch] = score;
      saveTracingScores();
    }

    return {
      char: ch,
      score,
      rank,
      stars,
      coverage: Math.round(coverage * 100),
      precision: Math.round(precision * 100),
      drawnStrokes,
      expectedStrokes,
      strokeMatch,
      isNewRecord,
      bestScore: shouldSave && isNewRecord ? score : prevBest,
      message: KQ.formatForGrade(messageTpl)
    };
  }

  // ---------- 書き順ガイド＆アニメーション描画 ----------
  function stopStrokeOrderAnimation() {
    if (animRafId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(animRafId);
    }
    animRafId = null;
    animRunning = false;
    if (KQ.el.tracingAnimBtn) {
      KQ.el.tracingAnimBtn.textContent = KQ.formatForGrade("▶️ かきじゅんを{見|み}る");
    }
  }

  function resizeGuideCanvas() {
    const cv = KQ.el.tracingGuideCanvas;
    if (!cv) return 240;
    const rect = typeof cv.getBoundingClientRect === "function" ? cv.getBoundingClientRect() : null;
    const size = Math.max(120, Math.round((rect && rect.width) || cv.clientWidth || 280));
    const dpr = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, 3);
    cv.width = Math.round(size * dpr);
    cv.height = Math.round(size * dpr);
    return size;
  }

  function drawArrowHead(ctx, x0, y0, x1, y1, size, color) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - Math.cos(ang - 0.5) * size, y1 - Math.sin(ang - 0.5) * size);
    ctx.lineTo(x1 - Math.cos(ang + 0.5) * size, y1 - Math.sin(ang + 0.5) * size);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function isEffectiveModelVisible() {
    return Boolean(KQ.state.tracingModelVisible) && !tracingModelTempHidden;
  }

  function isEffectiveHintVisible() {
    return isEffectiveModelVisible() && Boolean(KQ.state.tracingHintVisible);
  }

  function renderTracingGuideOverlay(drawnCount) {
    const cv = KQ.el.tracingGuideCanvas;
    if (!cv || typeof cv.getContext !== "function") return;
    const size = resizeGuideCanvas();
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, 3);
    ctx.save();
    if (typeof ctx.setTransform === "function") ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    if (KQ.state.tracingSubMode === "free" || !isEffectiveHintVisible()) {
      ctx.restore();
      return;
    }
    const order = getStrokeOrderForChar(KQ.state.tracingChar);
    if (!order) {
      ctx.restore();
      return;
    }

    const scale = size / 100;
    const activeIdx = Math.max(0, Math.min(order.length, Number(drawnCount) || 0));

    // 現在書くべき画を淡い赤い破線でハイライト
    if (activeIdx < order.length) {
      const s = order[activeIdx];
      if (s && s.length >= 2) {
        ctx.save();
        ctx.strokeStyle = "rgba(239, 68, 68, 0.34)";
        ctx.lineWidth = Math.max(4, size * 0.028);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        if (typeof ctx.setLineDash === "function") ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(s[0][0] * scale, s[0][1] * scale);
        for (let j = 1; j < s.length; j++) ctx.lineTo(s[j][0] * scale, s[j][1] * scale);
        ctx.stroke();
        ctx.restore();
        const prev = s[s.length - 2];
        const last = s[s.length - 1];
        drawArrowHead(ctx, prev[0] * scale, prev[1] * scale, last[0] * scale, last[1] * scale, Math.max(9, size * 0.045), "rgba(239, 68, 68, 0.52)");
      }
    }

    // 番号バッジ（①②③…）：書き終わった画は非表示にし、未完了の画を逆順描画して activeIdx を最前面に描く
    // 高画数漢字（10〜20画）ではバッジをやや小ぶりにし、2桁番号のフォント倍率を調整して重なりと枠はみ出しを抑える
    const densityFactor = order.length >= 14 ? 0.86 : order.length >= 10 ? 0.93 : 1;
    const baseR = Math.max(8, size * 0.036 * densityFactor);
    const drawBadge = (i) => {
      const s = order[i];
      if (!s || s.length === 0) return;
      const sx = s[0][0] * scale;
      const sy = s[0][1] * scale;
      const isActive = i === activeIdx;
      const r = isActive ? baseR * 1.18 : baseR * 0.92;
      const numStr = String(i + 1);
      const fontRatio = numStr.length >= 2 ? 0.96 : 1.15;
      ctx.save();
      ctx.fillStyle = isActive ? "rgba(248, 113, 113, 0.90)" : "rgba(37, 99, 235, 0.85)";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${Math.round(r * fontRatio)}px "Noto Sans JP", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(numStr, sx, sy + 0.5);
      ctx.restore();
    };
    for (let i = order.length - 1; i > activeIdx; i--) {
      drawBadge(i);
    }
    if (activeIdx < order.length) {
      drawBadge(activeIdx);
    }

    ctx.restore();
  }

  function playStrokeOrderAnimation() {
    if (animRunning) {
      stopStrokeOrderAnimation();
      renderTracingGuideOverlay(tracingPad ? tracingPad.getStrokeCount() : 0);
      return;
    }
    const order = getStrokeOrderForChar(KQ.state.tracingChar);
    const cv = KQ.el.tracingGuideCanvas;
    if (!order || !cv || typeof cv.getContext !== "function") return;
    const size = resizeGuideCanvas();
    const ctx = cv.getContext("2d");
    if (!ctx) return;

    const strokeDur = order.length >= 14 ? 520 : 680;
    const gapDur = order.length >= 14 ? 150 : 220;
    const perStroke = strokeDur + gapDur;
    const totalDur = order.length * perStroke + 350;
    animRunning = true;
    animStartMs = performance.now();
    if (KQ.el.tracingAnimBtn) {
      KQ.el.tracingAnimBtn.textContent = "⏹️ とめる";
    }

    const scale = size / 100;
    const step = () => {
      if (!animRunning) return;
      const elapsed = performance.now() - animStartMs;
      if (elapsed >= totalDur) {
        stopStrokeOrderAnimation();
        renderTracingGuideOverlay(tracingPad ? tracingPad.getStrokeCount() : 0);
        return;
      }
      const dpr = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, 3);
      ctx.save();
      if (typeof ctx.setTransform === "function") ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      const curIdx = Math.min(order.length - 1, Math.floor(elapsed / perStroke));
      const localMs = elapsed - curIdx * perStroke;
      const prog = Math.max(0, Math.min(1, localMs / strokeDur));

      // 既に完了した画
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 0; i < curIdx; i++) {
        const s = order[i];
        ctx.strokeStyle = "rgba(37, 99, 235, 0.72)";
        ctx.lineWidth = Math.max(6, size * 0.042);
        ctx.beginPath();
        ctx.moveTo(s[0][0] * scale, s[0][1] * scale);
        for (let j = 1; j < s.length; j++) ctx.lineTo(s[j][0] * scale, s[j][1] * scale);
        ctx.stroke();
      }

      // 描画中の画
      const s = order[curIdx];
      let totalLen = 0;
      const segLens = [];
      for (let j = 1; j < s.length; j++) {
        const d = Math.hypot(s[j][0] - s[j - 1][0], s[j][1] - s[j - 1][1]);
        segLens.push(d);
        totalLen += d;
      }
      let remain = totalLen * prog;
      let tipX = s[0][0] * scale;
      let tipY = s[0][1] * scale;
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = Math.max(7, size * 0.048);
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      for (let j = 0; j < segLens.length; j++) {
        const l = segLens[j];
        if (remain >= l) {
          tipX = s[j + 1][0] * scale;
          tipY = s[j + 1][1] * scale;
          ctx.lineTo(tipX, tipY);
          remain -= l;
        } else {
          const frac = l > 0 ? remain / l : 1;
          tipX = (s[j][0] + (s[j + 1][0] - s[j][0]) * frac) * scale;
          tipY = (s[j][1] + (s[j + 1][1] - s[j][1]) * frac) * scale;
          ctx.lineTo(tipX, tipY);
          break;
        }
      }
      ctx.stroke();

      // 赤い筆先マーカー＋画番号
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tipX, tipY, Math.max(8, size * 0.036), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ef4444";
      ctx.font = `900 ${Math.round(Math.max(10, size * 0.038))}px "Noto Sans JP", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(curIdx + 1), tipX, tipY + 0.5);

      ctx.restore();
      animRafId = requestAnimationFrame(step);
    };
    animRafId = requestAnimationFrame(step);
  }

  // ---------- 自由練習モード：テーマメタ・比率計算・背景描画＆作品保存 ----------
  function getThemeMeta(themeId) {
    const list = KQ.TRACING_BG_THEMES || [];
    return list.find((t) => t.id === themeId) || list[0] || {
      id: "default", icon: "📝", labelTpl: "シンプル", subTpl: "", aspectW: 4, aspectH: 3, defaultPenStyle: "pen", defaultColor: "ink"
    };
  }

  function isValidThemeId(id) {
    return Boolean(id && (KQ.TRACING_BG_THEMES || []).some((t) => t.id === id));
  }

  // ---------- 自由練習モード：背景リアル描画・ストローク軽量保存/復元・作品保存 ----------
  function getExportBoardRect(w, h, themeId) {
    if (themeId === "scroll") {
      const px = Math.max(18, Math.round(w * 0.085));
      const top = Math.max(38, Math.round(h * 0.12));
      const bottom = Math.max(38, Math.round(h * 0.11));
      return { x: px, y: top, w: Math.max(80, w - px * 2), h: Math.max(80, h - top - bottom) };
    }
    if (themeId === "chalkboard") {
      const px = Math.max(16, Math.round(w * 0.045));
      const top = Math.max(16, Math.round(h * 0.055));
      const bottom = Math.max(34, Math.round(h * 0.115));
      return { x: px, y: top, w: Math.max(80, w - px * 2), h: Math.max(80, h - top - bottom) };
    }
    if (themeId === "default") {
      const pad = Math.max(10, Math.round(Math.min(w, h) * 0.025));
      return { x: pad, y: pad, w: Math.max(80, w - pad * 2), h: Math.max(80, h - pad * 2) };
    }
    if (themeId === "desk") {
      const px = Math.max(22, Math.round(w * 0.075));
      const py = Math.max(18, Math.round(h * 0.065));
      return { x: px, y: py, w: Math.max(80, w - px * 2), h: Math.max(80, h - py * 2) };
    }
    const px = Math.max(16, Math.round(w * 0.055));
    const py = Math.max(16, Math.round(h * 0.055));
    return { x: px, y: py, w: Math.max(80, w - px * 2), h: Math.max(80, h - py * 2) };
  }

  function makeSafeLinearGrad(ctx, x0, y0, x1, y1, stops, fallback) {
    if (typeof ctx.createLinearGradient === "function") {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      if (g && typeof g.addColorStop === "function") {
        stops.forEach(([pos, col]) => g.addColorStop(pos, col));
        return g;
      }
    }
    return fallback;
  }

  function makeSafeRadialGrad(ctx, x0, y0, r0, x1, y1, r1, stops, fallback) {
    if (typeof ctx.createRadialGradient === "function") {
      const g = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
      if (g && typeof g.addColorStop === "function") {
        stops.forEach(([pos, col]) => g.addColorStop(pos, col));
        return g;
      }
    }
    return fallback;
  }

  function drawBackgroundOnExportCanvas(ctx, w, h, themeId) {
    const r = getExportBoardRect(w, h, themeId);
    const hasStrokeRect = typeof ctx.strokeRect === "function";
    const hasEllipse = typeof ctx.ellipse === "function";

    if (themeId === "shodo") {
      ctx.fillStyle = makeSafeRadialGrad(ctx, w * 0.5, h * 0.45, w * 0.1, w * 0.5, h * 0.5, Math.max(w, h) * 0.72, [
        [0, "#25344b"], [0.68, "#162030"], [1, "#0c1320"]
      ], "#182232");
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "rgba(0,0,0,0.34)";
      ctx.fillRect(r.x + 5, r.y + 7, r.w, r.h);
      ctx.fillStyle = makeSafeLinearGrad(ctx, r.x, r.y, r.x, r.y + r.h, [
        [0, "#fdfaf0"], [1, "#f4ecd4"]
      ], "#faf5e6");
      ctx.fillRect(r.x, r.y, r.w, r.h);
      if (hasStrokeRect) {
        ctx.strokeStyle = "#d9cbb0";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
      }
      const bw = Math.round(r.w * 0.66);
      const bh = Math.max(12, Math.round(r.h * 0.032));
      const bx = Math.round(r.x + (r.w - bw) / 2);
      const by = Math.round(r.y + Math.max(8, r.h * 0.022));
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.fillRect(bx + 2, by + 4, bw, bh);
      ctx.fillStyle = makeSafeLinearGrad(ctx, bx, by, bx, by + bh, [
        [0, "#526072"], [0.45, "#242c37"], [1, "#0e131b"]
      ], "#18202c");
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.fillRect(bx + 4, by + 2, bw - 8, Math.max(2, Math.round(bh * 0.2)));
      const kw = Math.round(bh * 1.15);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(Math.round(bx + bw * 0.5 - kw * 0.5), by - 3, kw, Math.round(bh * 0.55));
    } else if (themeId === "scroll") {
      ctx.fillStyle = makeSafeLinearGrad(ctx, 0, 0, 0, h, [
        [0, "#e2d6c0"], [0.6, "#c8b698"], [1, "#b19d7d"]
      ], "#cdbca0");
      ctx.fillRect(0, 0, w, h);
      const nailX = w * 0.5;
      const nailY = Math.max(8, Math.round(h * 0.022));
      const rodY = Math.round(r.y - Math.max(26, h * 0.055));
      ctx.save();
      ctx.strokeStyle = "#8f6b29";
      ctx.lineWidth = Math.max(2, Math.round(w * 0.008));
      ctx.beginPath();
      ctx.moveTo(w * 0.26, rodY);
      ctx.lineTo(nailX, nailY);
      ctx.lineTo(w * 0.74, rodY);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#1f2937";
      ctx.beginPath();
      ctx.arc(nailX, nailY, Math.max(3, Math.round(w * 0.012)), 0, Math.PI * 2);
      ctx.fill();
      const mx = Math.max(10, Math.round(w * 0.04));
      const mt = rodY + 4;
      const mb = Math.round(r.y + r.h + Math.max(22, h * 0.045));
      ctx.fillStyle = "rgba(42,28,10,0.34)";
      ctx.fillRect(mx + 5, mt + 7, w - mx * 2, mb - mt);
      ctx.fillStyle = makeSafeLinearGrad(ctx, mx, mt, mx, mb, [
        [0, "#a6854c"], [1, "#7a5e30"]
      ], "#8c6d3f");
      ctx.fillRect(mx, mt, w - mx * 2, mb - mt);
      if (hasStrokeRect) {
        ctx.strokeStyle = "#c8a45c";
        ctx.lineWidth = 3;
        ctx.strokeRect(mx + 2, mt + 2, w - mx * 2 - 4, mb - mt - 4);
      }
      ctx.fillStyle = makeSafeLinearGrad(ctx, mx, rodY - 4, mx, rodY + 8, [
        [0, "#7a582e"], [1, "#3d2812"]
      ], "#4b3319");
      ctx.fillRect(mx - 4, rodY - 4, w - mx * 2 + 8, 11);
      const fw = Math.max(8, Math.round(w * 0.042));
      const fh = Math.max(20, Math.round(h * 0.068));
      ctx.fillStyle = "#b89143";
      ctx.fillRect(Math.round(mx + (w - mx * 2) * 0.16), rodY + 5, fw, fh);
      ctx.fillRect(Math.round(mx + (w - mx * 2) * 0.84 - fw), rodY + 5, fw, fh);
      ctx.fillStyle = makeSafeLinearGrad(ctx, r.x, r.y, r.x, r.y + r.h, [
        [0, "#fdf8ec"], [1, "#f4ead0"]
      ], "#fdf8ea");
      ctx.fillRect(r.x, r.y, r.w, r.h);
      if (hasStrokeRect) {
        ctx.strokeStyle = "#d4af37";
        ctx.lineWidth = 3;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
      }
      const jikuH = Math.max(11, Math.round(h * 0.025));
      ctx.fillStyle = makeSafeLinearGrad(ctx, 0, mb - 4, 0, mb - 4 + jikuH, [
        [0, "#6e4e27"], [1, "#2a1b0c"]
      ], "#4b3319");
      ctx.fillRect(mx - 2, mb - 4, w - mx * 2 + 4, jikuH);
      ctx.fillStyle = "#f4ebd4";
      const capW = Math.max(9, Math.round(w * 0.036));
      ctx.fillRect(mx - capW, mb - 6, capW, jikuH + 4);
      ctx.fillRect(w - mx, mb - 6, capW, jikuH + 4);
    } else if (themeId === "desk") {
      ctx.fillStyle = makeSafeLinearGrad(ctx, 0, 0, 0, h, [
        [0, "#bd9160"], [1, "#9b6f41"]
      ], "#ad8050");
      ctx.fillRect(0, 0, w, h);
      const plankStep = Math.max(28, Math.round(w / 10));
      for (let px = plankStep; px < w; px += plankStep) {
        ctx.fillStyle = "rgba(82,52,24,0.22)";
        ctx.fillRect(px, 0, 2, h);
      }
      ctx.fillStyle = "rgba(44,24,8,0.32)";
      ctx.fillRect(r.x + 6, r.y + 7, r.w, r.h);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(r.x, r.y, r.w, r.h);
      if (hasStrokeRect) {
        ctx.strokeStyle = "#e6e0d2";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
      }
      const cx = w - Math.max(20, Math.round(r.x * 0.56));
      const cy = Math.max(26, Math.round(h * 0.14));
      const cr = Math.max(12, Math.round(Math.min(w, h) * 0.055));
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.beginPath();
      ctx.arc(cx + 3, cy + 4, cr * 1.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#3e2723";
      ctx.beginPath();
      ctx.arc(cx, cy, cr * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(Math.max(8, Math.round(r.x * 0.35)), Math.round(h * 0.28), Math.max(5, Math.round(w * 0.012)), Math.round(h * 0.44));
      ctx.fillStyle = "#e5b887";
      ctx.fillRect(Math.max(8, Math.round(r.x * 0.35)), Math.round(h * 0.25), Math.max(5, Math.round(w * 0.012)), Math.round(h * 0.03));
    } else if (themeId === "chalkboard") {
      ctx.fillStyle = "#dfd6c5";
      ctx.fillRect(0, 0, w, h);
      const fx = Math.max(8, r.x - 10);
      const fy = Math.max(8, r.y - 10);
      const fw = w - fx * 2;
      const fh = r.h + 26;
      ctx.fillStyle = "rgba(0,0,0,0.26)";
      ctx.fillRect(fx + 4, fy + 6, fw, fh);
      ctx.fillStyle = makeSafeLinearGrad(ctx, fx, fy, fx, fy + fh, [
        [0, "#9a6737"], [1, "#6c421e"]
      ], "#7c4d25");
      ctx.fillRect(fx, fy, fw, fh);
      ctx.fillStyle = makeSafeRadialGrad(ctx, w * 0.35, h * 0.35, w * 0.06, w * 0.5, h * 0.48, w * 0.65, [
        [0, "#245440"], [0.65, "#1a4231"], [1, "#143426"]
      ], "#1b4332");
      ctx.fillRect(r.x, r.y, r.w, r.h);
      if (hasEllipse) {
        ctx.save();
        ctx.fillStyle = "rgba(255,255,255,0.05)";
        ctx.beginPath();
        ctx.ellipse(r.x + r.w * 0.3, r.y + r.h * 0.35, r.w * 0.22, r.h * 0.16, -0.18, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(r.x + r.w * 0.72, r.y + r.h * 0.68, r.w * 0.24, r.h * 0.14, 0.12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const ty = r.y + r.h + 4;
      const th = Math.max(14, Math.round(h * 0.048));
      ctx.fillStyle = "#5c3616";
      ctx.fillRect(fx - 4, ty, fw + 8, th);
      ctx.fillStyle = "#d97706";
      ctx.fillRect(Math.round(w * 0.26), ty - 5, Math.max(28, Math.round(w * 0.09)), Math.max(9, Math.round(th * 0.62)));
      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(Math.round(w * 0.56), ty + 2, Math.max(18, Math.round(w * 0.06)), 4);
      ctx.fillStyle = "#fef08a";
      ctx.fillRect(Math.round(w * 0.64), ty + 2, Math.max(18, Math.round(w * 0.055)), 4);
      ctx.fillStyle = "#fbcfe8";
      ctx.fillRect(Math.round(w * 0.71), ty + 2, Math.max(16, Math.round(w * 0.05)), 4);
    } else if (themeId === "paper") {
      ctx.fillStyle = "#f4e5cb";
      ctx.fillRect(0, 0, w, h);
      const lineStep = Math.max(26, Math.round(h / 10));
      for (let ly = lineStep; ly < h; ly += lineStep) {
        ctx.fillStyle = "rgba(180,145,100,0.22)";
        ctx.fillRect(0, ly, w, 2);
      }
      ctx.fillStyle = "rgba(92,72,42,0.18)";
      ctx.fillRect(r.x + 4, r.y + 5, r.w, r.h);
      ctx.fillStyle = makeSafeRadialGrad(ctx, w * 0.5, h * 0.45, w * 0.1, w * 0.5, h * 0.5, w * 0.7, [
        [0, "#fffef9"], [1, "#f6f0e1"]
      ], "#fffef9");
      ctx.fillRect(r.x, r.y, r.w, r.h);
      const drawTape = (tx, ty, angle, col) => {
        ctx.save();
        if (typeof ctx.translate === "function") ctx.translate(tx, ty);
        if (typeof ctx.rotate === "function") ctx.rotate(angle);
        ctx.fillStyle = col;
        ctx.fillRect(-20, -6, 40, 12);
        ctx.restore();
      };
      drawTape(r.x + 6, r.y + 4, -0.6, "rgba(252,165,165,0.82)");
      drawTape(r.x + r.w - 6, r.y + 4, 0.6, "rgba(253,230,138,0.85)");
      drawTape(r.x + 6, r.y + r.h - 4, 0.6, "rgba(147,197,253,0.82)");
      drawTape(r.x + r.w - 6, r.y + r.h - 4, -0.6, "rgba(134,239,172,0.82)");
    } else {
      ctx.fillStyle = "#e8edf3";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(r.x, r.y, r.w, r.h);
      if (hasStrokeRect) {
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 2;
        ctx.strokeRect(r.x, r.y, r.w, r.h);
      }
    }
  }

  // 「続きを書く」用：自由描画ストローク列を 0..1000 正規化整数＆間引き圧縮して保存
  function serializeFreeStrokes(strokes, logicalW, logicalH) {
    const w = Math.max(1, Math.round(Number(logicalW) || 320));
    const h = Math.max(1, Math.round(Number(logicalH) || 240));
    const src = Array.isArray(strokes) ? strokes : [];
    const maxStrokes = 240;
    const maxPtsPerStroke = 64;
    const packed = [];
    for (let i = 0; i < Math.min(src.length, maxStrokes); i++) {
      const s = src[i];
      if (!Array.isArray(s) || s.length === 0) continue;
      const picked = [];
      if (s.length <= maxPtsPerStroke) {
        for (let j = 0; j < s.length; j++) picked.push(s[j]);
      } else {
        for (let k = 0; k < maxPtsPerStroke; k++) {
          const idx = Math.round((k * (s.length - 1)) / (maxPtsPerStroke - 1));
          picked.push(s[idx]);
        }
      }
      const t0 = picked[0].t || 0;
      const pts = picked.map((p) => [
        Math.max(0, Math.min(1000, Math.round((p.x / w) * 1000))),
        Math.max(0, Math.min(1000, Math.round((p.y / h) * 1000))),
        Math.max(0, Math.round((p.t || 0) - t0))
      ]);
      const obj = {
        ps: s._penStyle || "pen",
        pc: s._penColor || "ink",
        ws: typeof s._widthScale === "number" ? Math.round(s._widthScale * 100) / 100 : 1,
        pts
      };
      if (typeof s._dwellMs === "number" && s._dwellMs > 0) {
        obj.dw = Math.round(s._dwellMs);
      }
      packed.push(obj);
    }
    return { w, h, s: packed };
  }

  // 保存済み strokesData を現在のボードサイズへ比例復元
  function deserializeFreeStrokes(strokesData, targetW, targetH) {
    if (!strokesData || !Array.isArray(strokesData.s)) return [];
    const tw = Math.max(1, Number(targetW) || strokesData.w || 320);
    const th = Math.max(1, Number(targetH) || strokesData.h || 240);
    return strokesData.s.map((item) => {
      const pts = Array.isArray(item.pts) ? item.pts : [];
      const arr = pts.map(([nx, ny, dt]) => ({
        x: (nx / 1000) * tw,
        y: (ny / 1000) * th,
        t: Number(dt) || 0,
        p: 0.5,
        hasPressure: false
      }));
      if (item.ps) arr._penStyle = item.ps;
      if (item.pc) arr._penColor = item.pc;
      if (typeof item.ws === "number") arr._widthScale = item.ws;
      if (typeof item.dw === "number") arr._dwellMs = item.dw;
      return arr;
    }).filter((s) => s.length > 0);
  }

  function saveFreeArtwork(customTitle, opts) {
    if (!tracingPad || !tracingPad.hasInk()) return { ok: false, reason: "empty" };
    const defaultTitle = KQ.formatForGrade(`さくひん ${tracingStore.gallery.length + 1}`);
    const title = String(customTitle || "").trim() || defaultTitle;
    const meta = getThemeMeta(KQ.state.tracingBgTheme);
    const themeId = meta.id;
    const aspect = (meta.aspectW || 4) / Math.max(1, meta.aspectH || 3);
    const LONG_SIDE = 640;
    const outW = aspect >= 1 ? LONG_SIDE : Math.max(240, Math.round(LONG_SIDE * aspect));
    const outH = aspect >= 1 ? Math.max(240, Math.round(LONG_SIDE / aspect)) : LONG_SIDE;

    let dataUrl = "";
    try {
      const out = document.createElement("canvas");
      if (out && typeof out.getContext === "function") {
        out.width = outW;
        out.height = outH;
        const oCtx = out.getContext("2d");
        drawBackgroundOnExportCanvas(oCtx, outW, outH, themeId);
        const r = getExportBoardRect(outW, outH, themeId);
        if (typeof tracingPad.renderToContext === "function") {
          oCtx.save();
          if (typeof oCtx.translate === "function") oCtx.translate(r.x, r.y);
          tracingPad.renderToContext(oCtx, r.w, r.h);
          oCtx.restore();
        }
        dataUrl = typeof out.toDataURL === "function" ? out.toDataURL("image/png") : "";
      }
    } catch (_) {}
    if (!dataUrl && typeof tracingPad.toDataURL === "function") {
      dataUrl = tracingPad.toDataURL();
    }

    const padW = typeof tracingPad.getLogicalWidth === "function" ? tracingPad.getLogicalWidth() : tracingPad.getLogicalSize();
    const padH = typeof tracingPad.getLogicalHeight === "function" ? tracingPad.getLogicalHeight() : tracingPad.getLogicalSize();
    const strokesData = serializeFreeStrokes(tracingPad.getStrokes(), padW, padH);

    const nowMs = Date.now();
    const overwriteId = opts && opts.overwriteArtId ? opts.overwriteArtId : null;
    const existingIdx = overwriteId ? tracingStore.gallery.findIndex((x) => x.id === overwriteId) : -1;
    let item;
    if (existingIdx >= 0) {
      item = {
        ...tracingStore.gallery[existingIdx],
        title,
        bgTheme: themeId,
        dataUrl,
        strokesData,
        createdAt: KQ.formatDateTime(new Date(nowMs)),
        createdAtMs: nowMs
      };
      tracingStore.gallery.splice(existingIdx, 1);
      tracingStore.gallery.unshift(item);
    } else {
      item = {
        id: `art_${nowMs}_${++tracingStore.seq}`,
        title,
        bgTheme: themeId,
        dataUrl,
        strokesData,
        createdAt: KQ.formatDateTime(new Date(nowMs)),
        createdAtMs: nowMs
      };
      tracingStore.gallery.unshift(item);
    }
    currentFreeEditingArtId = item.id;
    currentFreeEditingArtTitle = item.title;
    saveTracingGallery();
    freeDirty = false;
    updateTracingStartUI();
    if (typeof KQ.trackEvent === "function") {
      KQ.trackEvent("free_artwork_save", {
        theme_id: themeId,
        is_overwrite: existingIdx >= 0
      });
    }
    return { ok: true, item };
  }

  // ---------- 画面UI同期＆パッド生成 ----------
  function syncToggleSwitch(btn, isOn) {
    if (!btn) return;
    const on = Boolean(isOn);
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-checked", String(on));
    const lbl = typeof btn.querySelector === "function" ? btn.querySelector(".toggle-switch-label") : null;
    if (lbl) lbl.textContent = on ? "ON" : "OFF";
  }

  function renderFreeColorPalette() {
    const row = KQ.el.freeColorRow;
    if (!row) return;
    const meta = getThemeMeta(KQ.state.tracingBgTheme);
    const palette = meta.chalkOnly ? (KQ.FREE_CHALK_COLOR_OPTIONS || []) : (KQ.FREE_PEN_COLOR_OPTIONS || []);
    // スマホ軽量化のため自由練習では虹色を無効化し、既定単色へフォールバック
    if (KQ.state.tracingFreeColor === "rainbow") {
      KQ.state.tracingFreeColor = meta.defaultColor && meta.defaultColor !== "rainbow"
        ? meta.defaultColor
        : (meta.chalkOnly ? "white" : "ink");
    }
    const activeColor = KQ.state.tracingFreeColor;
    row.innerHTML = palette.map((opt) => {
      const sel = opt.id === activeColor;
      const bgStyle = opt.isRainbow ? "" : `style="background:${KQ.escapeHtml(opt.swatch)};"`;
      const cls = `free-color-dot${opt.isRainbow ? " is-rainbow" : ""}${sel ? " is-selected" : ""}`;
      return `<button type="button" class="${cls}" data-free-color="${KQ.escapeHtml(opt.id)}" aria-label="${KQ.escapeHtml(KQ.formatForGrade(opt.labelTpl))}" aria-checked="${String(sel)}" ${bgStyle}></button>`;
    }).join("");
    if (typeof row.querySelectorAll === "function") {
      row.querySelectorAll("[data-free-color]").forEach((btn) => {
        btn.addEventListener("click", () => {
          KQ.state.tracingFreeColor = btn.dataset.freeColor || (meta.chalkOnly ? "white" : "ink");
          if (tracingPad && typeof tracingPad.setPenColor === "function") {
            tracingPad.setPenColor(KQ.state.tracingFreeColor);
          }
          if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
          syncFreeToolbarUI();
        });
      });
    }
  }

  function setFreePenStyle(nextStyle) {
    const meta = getThemeMeta(KQ.state.tracingBgTheme);
    if (meta.chalkOnly) {
      KQ.state.tracingFreePenStyle = "chalk";
      if (tracingPad && typeof tracingPad.setPenStyle === "function") {
        tracingPad.setPenStyle("chalk");
      }
      syncFreeToolbarUI();
      return "chalk";
    }
    let normalized = "pen";
    if (nextStyle === "brush") normalized = "brush";
    else if (nextStyle === "crayon" && meta.allowCrayon) normalized = "crayon";
    KQ.state.tracingFreePenStyle = normalized;
    if (tracingPad && typeof tracingPad.setPenStyle === "function") {
      tracingPad.setPenStyle(normalized);
    }
    if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
    syncFreeToolbarUI();
    return normalized;
  }

  function syncFreeToolbarUI() {
    const meta = getThemeMeta(KQ.state.tracingBgTheme);
    const isChalk = Boolean(meta.chalkOnly);
    if (isChalk) {
      KQ.state.tracingFreePenStyle = "chalk";
    } else if (KQ.state.tracingFreePenStyle === "chalk") {
      KQ.state.tracingFreePenStyle = meta.defaultPenStyle || "pen";
    } else if (KQ.state.tracingFreePenStyle === "crayon" && !meta.allowCrayon) {
      KQ.state.tracingFreePenStyle = meta.defaultPenStyle || "pen";
    }
    // 自由練習の虹色ペン廃止ガード
    if (KQ.state.tracingFreeColor === "rainbow") {
      KQ.state.tracingFreeColor = meta.defaultColor && meta.defaultColor !== "rainbow"
        ? meta.defaultColor
        : (isChalk ? "white" : "ink");
    }

    if (KQ.el.freeSceneStage) KQ.el.freeSceneStage.dataset.bgTheme = meta.id;
    if (KQ.el.freeSceneTitle) {
      const ratioLabel = meta.id === "desk" ? "A4よこ" : `${meta.aspectW}:${meta.aspectH}`;
      KQ.el.freeSceneTitle.textContent = `${meta.icon} ${KQ.formatForGrade(meta.labelTpl)}（${ratioLabel}）`;
    }
    if (KQ.el.freePenStyleGroup) KQ.el.freePenStyleGroup.classList.toggle("hidden", isChalk);
    if (KQ.el.freeChalkLockBadge) KQ.el.freeChalkLockBadge.classList.toggle("hidden", !isChalk);

    if (KQ.el.freePenStyleButtons) {
      KQ.el.freePenStyleButtons.forEach((b) => {
        if (b.dataset.freePenStyle === "crayon") {
          b.classList.toggle("hidden", !meta.allowCrayon);
        }
        const active = b.dataset.freePenStyle === KQ.state.tracingFreePenStyle;
        b.classList.toggle("is-selected", active);
        b.setAttribute("aria-checked", String(active));
      });
    }
    if (KQ.el.freeWidthButtons) {
      KQ.el.freeWidthButtons.forEach((b) => {
        const active = Math.abs(Number(b.dataset.freeWidth) - KQ.state.tracingFreeWidthScale) < 0.05;
        b.classList.toggle("is-selected", active);
        b.setAttribute("aria-checked", String(active));
      });
    }
    renderFreeColorPalette();
    if (KQ.el.freeEffectSelect) {
      KQ.el.freeEffectSelect.value = KQ.state.tracingFreeEffect || "none";
    }
    const cnt = tracingPad ? tracingPad.getStrokeCount() : 0;
    const canUndo = tracingPad && typeof tracingPad.canUndo === "function" ? tracingPad.canUndo() : cnt > 0;
    const canRedo = tracingPad && typeof tracingPad.canRedo === "function" ? tracingPad.canRedo() : false;
    if (KQ.el.freeUndoBtn) KQ.el.freeUndoBtn.disabled = !canUndo;
    if (KQ.el.freeRedoBtn) KQ.el.freeRedoBtn.disabled = !canRedo;
    if (KQ.el.freeClearBtn) KQ.el.freeClearBtn.disabled = cnt === 0;
    if (KQ.el.freeSaveArtBtn) KQ.el.freeSaveArtBtn.disabled = cnt === 0;
  }

  // ---------- 自由練習：離脱時（保存確認）／全部けす確認モーダル ----------
  function openFreeConfirmModal(actionType) {
    const modal = KQ.el.freeConfirmModal;
    if (!modal) return;
    pendingFreeConfirmAction = actionType;
    const isClear = actionType === "clear";
    const isResume = actionType === "resume";
    if (KQ.el.freeConfirmTitle) {
      KQ.el.freeConfirmTitle.textContent = isClear
        ? KQ.formatForGrade("🗑️ {全部|ぜんぶ} けしますか？")
        : isResume
          ? KQ.formatForGrade("💾 ほぞんして つづきを{書|か}きますか？")
          : KQ.formatForGrade("💾 ほぞんして もどりますか？");
    }
    if (KQ.el.freeConfirmMsg) {
      KQ.el.freeConfirmMsg.textContent = isClear
        ? KQ.formatForGrade("いま かいている ものを {全部|ぜんぶ} けします。よろしいですか？")
        : isResume
          ? KQ.formatForGrade("べつの さくひんをひらくと、いま かいている ものが きえてしまいます。ほぞんしてから すすみますか？")
          : actionType === "picker"
            ? KQ.formatForGrade("はいけいを かえると、いま かいている ものが きえてしまいます。ほぞんしてから もどりますか？")
            : KQ.formatForGrade("ホームに もどると、いま かいている ものが きえてしまいます。ほぞんしてから もどりますか？");
    }
    if (KQ.el.freeConfirmSaveBtn) {
      KQ.el.freeConfirmSaveBtn.classList.toggle("hidden", isClear);
      KQ.el.freeConfirmSaveBtn.textContent = isResume
        ? KQ.formatForGrade("💾 ほぞんして すすむ")
        : KQ.formatForGrade("💾 ほぞんして もどる");
    }
    if (KQ.el.freeConfirmPrimaryBtn) {
      KQ.el.freeConfirmPrimaryBtn.classList.toggle("is-danger-outline", isClear);
      KQ.el.freeConfirmPrimaryBtn.textContent = isClear
        ? KQ.formatForGrade("🗑️ {全部|ぜんぶ}けす")
        : isResume
          ? KQ.formatForGrade("ほぞんしないで すすむ")
          : KQ.formatForGrade("ほぞんしないで もどる");
    }
    modal.classList.remove("hidden");
    if (KQ.sfx && typeof KQ.sfx.modalOpen === "function") KQ.sfx.modalOpen();
  }

  function closeFreeConfirmModal(opts) {
    pendingFreeConfirmAction = null;
    pendingResumeArtId = null;
    if (KQ.el.freeConfirmModal) KQ.el.freeConfirmModal.classList.add("hidden");
    if (!(opts && opts.silent) && KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
  }

  // ---------- 自由練習：50音パネルで作品名入力・変更モーダル ----------
  function renderFreeNameKanaPanel() {
    const panel = KQ.el.freeNameKanaPanel;
    if (!panel || panel.dataset.built === "1") return;
    const html = [];
    for (let r = 0; r < FNAME_KANA_ROWS.length; r++) {
      const row = FNAME_KANA_ROWS[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        html.push(`<button type="button" class="fname-key-btn" data-fname-char="${KQ.escapeHtml(ch)}">${KQ.escapeHtml(ch)}</button>`);
        if (c === 4) html.push(`<span class="kana-col-gap" aria-hidden="true"></span>`);
      }
    }
    panel.innerHTML = html.join("");
    panel.dataset.built = "1";
    panel.querySelectorAll("[data-fname-char]").forEach((btn) => {
      btn.addEventListener("click", () => appendFreeNameChar(btn.dataset.fnameChar));
    });
  }

  function syncFreeNameDisplay() {
    if (KQ.el.freeNameInput) {
      const val = freeNameBuffer || "";
      KQ.el.freeNameInput.value = val;
      if (val.length === 0) {
        KQ.el.freeNameInput.classList.add("is-empty");
        KQ.el.freeNameInput.textContent = "なまえを いれてね";
      } else {
        KQ.el.freeNameInput.classList.remove("is-empty");
        KQ.el.freeNameInput.textContent = val;
      }
    }
    if (KQ.el.freeNameLen) {
      KQ.el.freeNameLen.textContent = `${(freeNameBuffer || "").length}/20`;
    }
  }

  function openFreeNameModal(opts) {
    const modal = KQ.el.freeNameModal;
    if (!modal) return;
    renderFreeNameKanaPanel();
    const title = (opts && opts.title) || KQ.formatForGrade("💾 さくひんの なまえを つけよう");
    const initial = opts && typeof opts.initial === "string" ? opts.initial : "";
    freeNameCallback = opts && typeof opts.onSubmit === "function" ? opts.onSubmit : null;
    freeNameBuffer = initial.slice(0, 20);
    if (KQ.el.freeNameModalTitle) KQ.el.freeNameModalTitle.textContent = title;
    syncFreeNameDisplay();
    modal.classList.remove("hidden");
    if (KQ.sfx && typeof KQ.sfx.modalOpen === "function") KQ.sfx.modalOpen();
  }

  function closeFreeNameModal(opts) {
    freeNameCallback = null;
    if (KQ.el.freeNameModal) KQ.el.freeNameModal.classList.add("hidden");
    if (!(opts && opts.silent) && KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
  }

  function appendFreeNameChar(ch) {
    if (!ch || freeNameBuffer.length >= 20) return;
    freeNameBuffer = (freeNameBuffer + ch).slice(0, 20);
    syncFreeNameDisplay();
    if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
  }

  function transformFreeNameChar(action) {
    if (!freeNameBuffer) return;
    const last = freeNameBuffer[freeNameBuffer.length - 1];
    let next = null;
    if (action === "dakuten") next = FNAME_DAKUTEN_MAP[last] || null;
    else if (action === "handakuten") next = FNAME_HANDAKUTEN_MAP[last] || null;
    else if (action === "small") next = FNAME_SMALL_MAP[last] || null;
    if (!next) return;
    freeNameBuffer = freeNameBuffer.slice(0, -1) + next;
    syncFreeNameDisplay();
    if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
  }

  function backspaceFreeNameChar() {
    if (!freeNameBuffer) return;
    freeNameBuffer = freeNameBuffer.slice(0, -1);
    syncFreeNameDisplay();
    if (KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
  }

  function clearFreeNameInput() {
    if (!freeNameBuffer) return;
    freeNameBuffer = "";
    syncFreeNameDisplay();
    if (KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
  }

  function submitFreeNameModal() {
    const cb = freeNameCallback;
    const val = String(freeNameBuffer || "").trim();
    closeFreeNameModal({ silent: true });
    if (cb) cb(val);
    return val;
  }

  function showFreeSaveToast(msg) {
    if (!KQ.el.freeSaveMsg) return;
    KQ.el.freeSaveMsg.textContent = msg;
    KQ.el.freeSaveMsg.classList.remove("hidden");
    setTimeout(() => {
      if (KQ.el.freeSaveMsg) KQ.el.freeSaveMsg.classList.add("hidden");
    }, 3000);
  }

  function executeFreeNavigation(target) {
    if (target === "picker") {
      showFreeBgPicker();
    } else if (target === "home") {
      if (KQ.sfx && typeof KQ.sfx.home === "function") KQ.sfx.home();
      if (typeof KQ.switchScreen === "function") KQ.switchScreen("start");
    }
  }

  function requestFreeLeave(target) {
    const hasUnsaved = Boolean(tracingPad && tracingPad.hasInk() && freeDirty);
    if (hasUnsaved) {
      openFreeConfirmModal(target === "picker" ? "picker" : "home");
      return true; // 確認モーダル表示中
    }
    executeFreeNavigation(target === "picker" ? "picker" : "home");
    return false;
  }

  function requestFreeClear() {
    if (!tracingPad || !tracingPad.hasInk()) return false;
    openFreeConfirmModal("clear");
    return true;
  }

  function executeFreeConfirmSaveAndLeave() {
    const target = pendingFreeConfirmAction;
    if (target !== "home" && target !== "picker" && target !== "resume") return;
    const targetArtId = pendingResumeArtId;
    closeFreeConfirmModal({ silent: true });
    if (!tracingPad || !tracingPad.hasInk()) {
      if (target === "resume") resumeGalleryArtwork(targetArtId);
      else executeFreeNavigation(target);
      return;
    }
    const initialName = currentFreeEditingArtTitle || `さくひん ${tracingStore.gallery.length + 1}`;
    openFreeNameModal({
      title: KQ.formatForGrade("💾 さくひんの なまえを つけよう"),
      initial: initialName,
      onSubmit(enteredName) {
        const finalName = enteredName || initialName;
        const overwriteArtId = (currentFreeEditingArtId && finalName === currentFreeEditingArtTitle) ? currentFreeEditingArtId : null;
        const res = saveFreeArtwork(finalName, { overwriteArtId });
        if (res.ok) {
          freeDirty = false;
          if (KQ.sfx && typeof KQ.sfx.correct === "function") KQ.sfx.correct(1);
          if (target === "resume") resumeGalleryArtwork(targetArtId);
          else executeFreeNavigation(target);
        }
      }
    });
  }

  function executeFreeConfirmPrimary() {
    const act = pendingFreeConfirmAction;
    const targetArtId = pendingResumeArtId;
    closeFreeConfirmModal({ silent: true });
    if (act === "clear") {
      if (KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
      if (tracingPad) tracingPad.clear();
      freeDirty = false;
      syncFreeToolbarUI();
    } else if (act === "resume") {
      freeDirty = false;
      if (targetArtId) resumeGalleryArtwork(targetArtId);
    } else if (act === "home" || act === "picker") {
      freeDirty = false;
      executeFreeNavigation(act);
    }
  }

  // ステージ空き領域からテーマ比率に厳密一致するキャンバスボード寸法を計算して適用
  function fitFreeCanvasBoard() {
    const board = KQ.el.freeCanvasBoard;
    const stage = KQ.el.freeSceneStage;
    if (!board || !stage) return;
    const meta = getThemeMeta(KQ.state.tracingBgTheme);
    const aspect = (meta.aspectW || 4) / Math.max(1, meta.aspectH || 3);
    const rect = typeof stage.getBoundingClientRect === "function" ? stage.getBoundingClientRect() : null;
    const rawW = (rect && rect.width) || (typeof window !== "undefined" ? window.innerWidth : 900) || 900;
    const rawH = (rect && rect.height) || (typeof window !== "undefined" ? window.innerHeight - 140 : 600) || 600;

    // テーマごとの周辺小物・額縁・トレー分の安全余白
    let marginX = 48;
    let marginY = 32;
    if (rawW >= 820) {
      if (meta.id === "shodo") { marginX = Math.min(320, rawW * 0.28); marginY = 36; }
      else if (meta.id === "scroll") { marginX = 96; marginY = 122; }
      else if (meta.id === "desk") { marginX = Math.min(300, rawW * 0.26); marginY = 48; }
      else if (meta.id === "chalkboard") { marginX = 64; marginY = 92; }
      else if (meta.id === "paper") { marginX = Math.min(280, rawW * 0.25); marginY = 44; }
    } else if (rawW >= 520) {
      if (meta.id === "scroll") { marginX = 72; marginY = 112; }
      else if (meta.id === "chalkboard") { marginX = 44; marginY = 82; }
      else { marginX = Math.min(180, rawW * 0.22); marginY = 40; }
    } else {
      marginX = meta.id === "scroll" ? 56 : 24;
      marginY = meta.id === "scroll" ? 108 : (meta.id === "chalkboard" ? 76 : 28);
    }

    const availW = Math.max(160, rawW - marginX);
    const availH = Math.max(160, rawH - marginY);
    let targetW = availW;
    let targetH = targetW / aspect;
    if (targetH > availH) {
      targetH = availH;
      targetW = targetH * aspect;
    }
    board.style.width = `${Math.round(targetW)}px`;
    board.style.height = `${Math.round(targetH)}px`;
    if (tracingPad && typeof tracingPad.resize === "function") {
      tracingPad.resize();
    }
  }

  function handleFreeWindowResize() {
    if (KQ.state.tracingSubMode !== "free" || KQ.state.tracingFreeStep !== "canvas") return;
    if (freeResizeTimer) clearTimeout(freeResizeTimer);
    freeResizeTimer = setTimeout(() => {
      fitFreeCanvasBoard();
    }, 60);
  }

  function bindFreeResizeListener() {
    if (freeResizeBound || typeof window === "undefined" || typeof window.addEventListener !== "function") return;
    freeResizeBound = true;
    window.addEventListener("resize", handleFreeWindowResize);
  }

  function unbindFreeResizeListener() {
    if (!freeResizeBound || typeof window === "undefined" || typeof window.removeEventListener !== "function") return;
    freeResizeBound = false;
    if (freeResizeTimer) {
      clearTimeout(freeResizeTimer);
      freeResizeTimer = null;
    }
    window.removeEventListener("resize", handleFreeWindowResize);
  }

  function setTracingSubView(activeView) {
    if (KQ.el.tracingPracticeView) KQ.el.tracingPracticeView.classList.toggle("hidden", activeView !== "practice");
    if (KQ.el.freeBgPickerView) KQ.el.freeBgPickerView.classList.toggle("hidden", activeView !== "picker");
    if (KQ.el.freeFullscreenView) KQ.el.freeFullscreenView.classList.toggle("hidden", activeView !== "fullscreen");
    if (typeof document !== "undefined" && document.body && document.body.classList) {
      document.body.classList.toggle("is-free-fullscreen", activeView === "fullscreen");
    }
    if (typeof KQ.trackScreen === "function") {
      if (activeView === "picker") {
        KQ.trackScreen("tracing_free_picker");
      } else if (activeView === "fullscreen") {
        KQ.trackScreen("tracing_free_canvas", { theme_id: KQ.state.tracingBgTheme || "default" });
      } else if (activeView === "practice") {
        KQ.trackScreen("tracing_practice", { sub_mode: KQ.state.tracingSubMode || "pick" });
      }
    }
  }

  function syncTracingStageUI() {
    if (KQ.state.tracingSubMode === "free") {
      if (KQ.state.tracingFreeStep === "canvas") syncFreeToolbarUI();
      return;
    }
    const ch = KQ.state.tracingChar || "";
    if (KQ.el.tracingStageFrame) {
      KQ.el.tracingStageFrame.dataset.bgTheme = "default";
      KQ.el.tracingStageFrame.classList.remove("is-free-mode");
      KQ.el.tracingStageFrame.classList.toggle("is-grid-hidden", !KQ.state.tracingGridVisible);
    }
    const modelOn = isEffectiveModelVisible();
    const hintOn = isEffectiveHintVisible();
    if (KQ.el.tracingModelChar) {
      KQ.el.tracingModelChar.textContent = ch;
      KQ.el.tracingModelChar.dataset.opacity = modelOn ? "strong" : "none";
    }
    if (KQ.el.tracingModeTitle) {
      KQ.el.tracingModeTitle.textContent = KQ.formatForGrade("✨ なぞり{練習|れんしゅう}");
    }

    if (ch) {
      const info = findKanjiInfoForChar(ch);
      const best = tracingStore.scores[ch] || 0;
      const order = getStrokeOrderForChar(ch);
      if (KQ.el.tracingCharHeading) KQ.el.tracingCharHeading.textContent = ch;
      if (KQ.el.tracingStrokeMeta) {
        KQ.el.tracingStrokeMeta.textContent = info.expectedStrokes !== null
          ? KQ.formatForGrade(`${info.expectedStrokes}{画|かく}`)
          : "";
      }
      if (KQ.el.tracingWordMeta) {
        KQ.el.tracingWordMeta.textContent = info.sampleWord
          ? `${info.sampleWord}（${info.sampleReading}）`
          : "";
      }
      if (KQ.el.tracingBestMeta) {
        KQ.el.tracingBestMeta.textContent = best > 0 ? `ベスト ${best}%` : KQ.formatForGrade("まだきろくなし");
      }
      if (KQ.el.tracingOrderSupportNote) {
        KQ.el.tracingOrderSupportNote.classList.toggle("hidden", Boolean(order));
      }
      if (KQ.el.tracingAnimBtn) {
        KQ.el.tracingAnimBtn.disabled = !order;
      }
      syncToggleSwitch(KQ.el.tracingModelToggle, modelOn);
      syncToggleSwitch(KQ.el.tracingHintToggle, hintOn);
      if (KQ.el.tracingHintToggle) KQ.el.tracingHintToggle.disabled = !modelOn;
      syncToggleSwitch(KQ.el.tracingGridToggle, KQ.state.tracingGridVisible);
    }

    const cnt = tracingPad ? tracingPad.getStrokeCount() : 0;
    const locked = tracingChecked;
    if (KQ.el.tracingStrokeCountBadge) {
      KQ.el.tracingStrokeCountBadge.textContent = KQ.formatForGrade(`${cnt}{画|かく}`);
    }
    if (KQ.el.tracingUndoBtn) KQ.el.tracingUndoBtn.disabled = locked || cnt === 0;
    if (KQ.el.tracingClearBtn) KQ.el.tracingClearBtn.disabled = locked || cnt === 0;
    if (KQ.el.tracingCheckBtn) {
      KQ.el.tracingCheckBtn.disabled = false;
      KQ.el.tracingCheckBtn.textContent = locked
        ? KQ.formatForGrade("➡️ {次|つぎ}の{漢字|かんじ}に{進|すす}む")
        : "✨ できた！";
    }
    if (KQ.el.tracingNextRandomBtn) {
      KQ.el.tracingNextRandomBtn.classList.remove("primary-btn-sm");
      KQ.el.tracingNextRandomBtn.classList.add("ghost-btn-inline");
    }
    if (KQ.el.tracingRetrySameBtn) {
      KQ.el.tracingRetrySameBtn.classList.toggle("hidden", !locked);
    }
  }

  // 設定画面やホーム筆設定バーから変更された筆設定（エフェクト／筆タイプ／色）をなぞり練習パッドへ即時反映
  function syncTracingPadBrushSettings() {
    if (!tracingPad) return;
    // 自由練習モードは背景ごとの独立設定を保持するため、本編の設定変更で上書きしない
    if (KQ.state.tracingSubMode === "free") {
      return;
    }
    if (typeof tracingPad.setPenEffect === "function") {
      tracingPad.setPenEffect(KQ.state.penEffect || "none");
    }
    if (typeof tracingPad.setPenStyle === "function") {
      tracingPad.setPenStyle(KQ.state.penStyle || "pen");
    }
    if (typeof tracingPad.setPenColor === "function") {
      tracingPad.setPenColor(KQ.state.penColor || "ink");
    }
  }

  function destroyTracingPad() {
    stopStrokeOrderAnimation();
    if (KQ.pencilSfx && typeof KQ.pencilSfx.stop === "function") KQ.pencilSfx.stop();
    if (tracingPad && typeof tracingPad.destroy === "function") {
      tracingPad.destroy();
    }
    tracingPad = null;
  }

  function setupTracingPad() {
    destroyTracingPad();
    const isFree = KQ.state.tracingSubMode === "free";
    const cv = isFree ? KQ.el.freeCanvas : KQ.el.tracingCanvas;
    const fxCv = isFree ? KQ.el.freeFxCanvas : KQ.el.tracingFxCanvas;
    if (!cv || !KQ.HW || typeof KQ.HW.createPad !== "function") return;
    tracingPad = KQ.HW.createPad(cv, {
      fxCanvas: fxCv || null,
      penStyle: isFree ? KQ.state.tracingFreePenStyle : KQ.state.penStyle,
      penColor: isFree ? KQ.state.tracingFreeColor : KQ.state.penColor,
      penEffect: isFree ? KQ.state.tracingFreeEffect : KQ.state.penEffect,
      strokeWidthScale: isFree ? KQ.state.tracingFreeWidthScale : 1.0,
      perStrokeStyle: isFree,
      onStrokeStart(info) {
        stopStrokeOrderAnimation();
        if (KQ.pencilSfx && typeof KQ.pencilSfx.start === "function") {
          KQ.pencilSfx.start(isFree ? { ...info, effectOverride: KQ.state.tracingFreeEffect, penStyle: KQ.state.tracingFreePenStyle } : info);
        }
      },
      onStrokeMove(info) {
        if (KQ.pencilSfx && typeof KQ.pencilSfx.move === "function") {
          KQ.pencilSfx.move(isFree ? { ...info, effectOverride: KQ.state.tracingFreeEffect, penStyle: KQ.state.tracingFreePenStyle } : info);
        }
      },
      onStrokeEnd(info) {
        if (KQ.pencilSfx && typeof KQ.pencilSfx.stop === "function") KQ.pencilSfx.stop(info);
      },
      onChange(count) {
        if (isFree) {
          freeDirty = count > 0;
          const canUndo = tracingPad && typeof tracingPad.canUndo === "function" ? tracingPad.canUndo() : count > 0;
          const canRedo = tracingPad && typeof tracingPad.canRedo === "function" ? tracingPad.canRedo() : false;
          if (KQ.el.freeUndoBtn) KQ.el.freeUndoBtn.disabled = !canUndo;
          if (KQ.el.freeRedoBtn) KQ.el.freeRedoBtn.disabled = !canRedo;
          if (KQ.el.freeClearBtn) KQ.el.freeClearBtn.disabled = count === 0;
          if (KQ.el.freeSaveArtBtn) KQ.el.freeSaveArtBtn.disabled = count === 0;
          return;
        }
        clearTracingStrokeWarn();
        const locked = tracingChecked;
        if (KQ.el.tracingStrokeCountBadge) {
          KQ.el.tracingStrokeCountBadge.textContent = KQ.formatForGrade(`${count}{画|かく}`);
        }
        if (KQ.el.tracingUndoBtn) KQ.el.tracingUndoBtn.disabled = locked || count === 0;
        if (KQ.el.tracingClearBtn) KQ.el.tracingClearBtn.disabled = locked || count === 0;
        renderTracingGuideOverlay(count);
      }
    });
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        if (isFree) fitFreeCanvasBoard();
        if (tracingPad) tracingPad.resize();
        if (!isFree) renderTracingGuideOverlay(tracingPad ? tracingPad.getStrokeCount() : 0);
      });
    } else if (!isFree) {
      renderTracingGuideOverlay(0);
    }
  }

  function clearTracingStrokeWarn() {
    tracingStrokeWarnArmed = false;
    if (KQ.el.tracingStrokeWarn) {
      KQ.el.tracingStrokeWarn.textContent = "";
      KQ.el.tracingStrokeWarn.classList.add("hidden");
    }
  }

  function showTracingStrokeWarn(msg) {
    if (KQ.el.tracingStrokeWarn) {
      KQ.el.tracingStrokeWarn.textContent = msg;
      KQ.el.tracingStrokeWarn.classList.remove("hidden");
    }
  }

  function clearTracingResultBox() {
    lastResultScore = null;
    tracingChecked = false;
    tracingModelTempHidden = false;
    clearTracingStrokeWarn();
    if (KQ.el.tracingResultCard) KQ.el.tracingResultCard.classList.add("hidden");
    if (KQ.el.tracingRetrySameBtn) KQ.el.tracingRetrySameBtn.classList.add("hidden");
  }

  function renderTracingResult(res) {
    lastResultScore = res;
    if (!KQ.el.tracingResultCard) return;
    KQ.el.tracingResultCard.classList.remove("hidden");
    KQ.el.tracingResultCard.dataset.rank = res.rank;
    if (KQ.el.tracingResultPct) KQ.el.tracingResultPct.textContent = `${res.score}%`;
    if (KQ.el.tracingResultRank) KQ.el.tracingResultRank.textContent = res.rank;
    if (KQ.el.tracingResultStars) {
      KQ.el.tracingResultStars.textContent = "★".repeat(res.stars) + "☆".repeat(3 - res.stars);
    }
    if (KQ.el.tracingResultMsg) KQ.el.tracingResultMsg.textContent = res.message;
    if (KQ.el.tracingResultDetail) {
      const stTxt = res.expectedStrokes !== null
        ? KQ.formatForGrade(res.strokeMatch ? `${res.drawnStrokes}{画|かく} ⭕` : `${res.drawnStrokes}{画|かく} → お{手本|てほん}${res.expectedStrokes}{画|かく}`)
        : KQ.formatForGrade(`${res.drawnStrokes}{画|かく}`);
      const recTxt = res.isNewRecord ? " 🏆 NEW!" : "";
      KQ.el.tracingResultDetail.textContent = `${stTxt}${recTxt}`;
    }
    if (KQ.el.tracingBestMeta) {
      KQ.el.tracingBestMeta.textContent = `ベスト ${res.bestScore}%`;
    }
  }

  function checkCurrentTracing() {
    if (KQ.state.tracingSubMode === "free" || !KQ.state.tracingChar || !tracingPad) return null;
    if (tracingChecked) return lastResultScore;
    const drawn = typeof tracingPad.getStrokeCount === "function" ? tracingPad.getStrokeCount() : 0;
    const expected = KQ.HW && typeof KQ.HW.getStandardStrokeCount === "function"
      ? KQ.HW.getStandardStrokeCount(KQ.state.tracingChar)
      : null;

    if (drawn === 0 || (typeof tracingPad.hasInk === "function" && !tracingPad.hasInk())) {
      tracingStrokeWarnArmed = false;
      showTracingStrokeWarn(KQ.formatForGrade("⚠️ まだ {書|か}いていないよ！ お{手本|てほん}を なぞってから おしてね"));
      if (KQ.sfx && typeof KQ.sfx.retry === "function") KQ.sfx.retry();
      return { warned: true, reason: "empty", drawnStrokes: 0, expectedStrokes: expected };
    }
    if (expected !== null && drawn < expected && !tracingStrokeWarnArmed) {
      tracingStrokeWarnArmed = true;
      const diff = expected - drawn;
      showTracingStrokeWarn(
        KQ.formatForGrade(`⚠️ あと ${diff}{画|かく} たりないよ！（いま ${drawn}{画|かく}／お{手本|てほん} ${expected}{画|かく}）\nこのままチェックするなら もういちど おしてね`)
      );
      if (KQ.sfx && typeof KQ.sfx.retry === "function") KQ.sfx.retry();
      return { warned: true, reason: "short", drawnStrokes: drawn, expectedStrokes: expected };
    }

    clearTracingStrokeWarn();
    const strokesSnap = tracingPad.getStrokes();
    const logicalSz = tracingPad.getLogicalSize();
    const res = evaluateTracingMatch(KQ.state.tracingChar, strokesSnap, logicalSz);
    tracingChecked = true;
    tracingModelTempHidden = true; // 採点後は自分の字を見比べやすいようお手本を一時OFFにする
    if (typeof tracingPad.setDisabled === "function") tracingPad.setDisabled(true);
    // 手書き記録と学習問題数を保存（なぞり練習）
    if (typeof KQ.recordTracingHandwritingEntry === "function") {
      KQ.recordTracingHandwritingEntry(KQ.state.tracingChar, strokesSnap, logicalSz, res, KQ.state.penStyle, KQ.state.penColor);
    }
    if (typeof KQ.recordStudySolved === "function") {
      KQ.recordStudySolved(1, "tracing", new Date(), true);
    }
    renderTracingResult(res);
    if (typeof KQ.trackEvent === "function") {
      KQ.trackEvent("tracing_check", {
        sub_mode: KQ.state.tracingSubMode || "pick",
        score: res.score,
        rank: res.rank,
        cleared: res.score >= TRACING_CLEAR_SCORE,
        pen_style: KQ.state.penStyle || "pen"
      });
    }
    syncTracingStageUI();
    renderTracingGuideOverlay(drawn);
    if (res.score >= 75) {
      if (KQ.sfx && typeof KQ.sfx.correct === "function") KQ.sfx.correct(res.stars);
      if (typeof KQ.celebrateCorrect === "function") KQ.celebrateCorrect(res.rank === "S" ? 44 : 26);
    } else if (res.score > 0) {
      if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
    } else {
      if (KQ.sfx && typeof KQ.sfx.retry === "function") KQ.sfx.retry();
    }
    return res;
  }

  // 「できた！」ボタン押下時の動作（未チェック時は採点/警告、チェック後は次の漢字へ進む）
  function handleTracingCheckAction() {
    if (KQ.state.tracingSubMode === "free") return null;
    if (tracingChecked) {
      const nextMode = KQ.state.tracingSubMode === "weak" ? "weak" : "random";
      startTracingMode(nextMode);
      return { advanced: true, char: KQ.state.tracingChar };
    }
    return checkCurrentTracing();
  }

  const TRACING_CLEAR_SCORE = 75; // なぞり練習のクリア基準（75%以上＝A・Sランク）

  function isTracingCharCleared(ch) {
    return (tracingStore.scores[ch] || 0) >= TRACING_CLEAR_SCORE;
  }

  function pickRandomCharForTracing() {
    const pack = KQ.getActiveGradePack();
    const list = pack.kanjiList;
    if (list.length === 0) return "";
    let baseList = list;
    if (KQ.state.tracingSubMode === "weak") {
      const weak = getWeakKanjiListForActiveGrade();
      if (weak.length > 0) baseList = weak;
    }
    // 「クリアずみの問題もだす」OFF時は未クリア字（未挑戦または75%未満）を優先
    if (!KQ.state.tracingIncludeSolved) {
      const uncleared = baseList.filter((c) => !isTracingCharCleared(c));
      if (uncleared.length > 0) {
        const others = uncleared.filter((c) => c !== KQ.state.tracingChar);
        const pool = others.length > 0 ? others : uncleared;
        return pool[Math.floor(Math.random() * pool.length)];
      }
    }
    // ON時または全字クリア済みの場合は現在の文字以外からランダム選出
    const pool = baseList.length > 1 ? baseList.filter((c) => c !== KQ.state.tracingChar) : baseList;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function ensureTracingStudySession() {
    if (typeof KQ.startStudySession !== "function") return;
    if (!KQ.studyTracker || !KQ.studyTracker.timerId || KQ.studyTracker.courseKey !== "tracing") {
      KQ.startStudySession("tracing");
    }
  }

  function showFreeBgPicker(opts) {
    KQ.state.tracingSubMode = "free";
    KQ.state.tracingFreeStep = "picker";
    KQ.state.tracingChar = "";
    currentFreeEditingArtId = null;
    currentFreeEditingArtTitle = "";
    freeDirty = false;
    closeFreeConfirmModal({ silent: true });
    closeFreeNameModal({ silent: true });
    unbindFreeResizeListener();
    destroyTracingPad();
    if (document && document.body) document.body.dataset.learningMode = "tracing";
    if (!(opts && opts.silent) && KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
    if (typeof KQ.switchScreen === "function") KQ.switchScreen("tracing");
    setTracingSubView("picker");
  }

  function openFreeCanvas(themeId, opts) {
    const meta = getThemeMeta(themeId);
    KQ.state.tracingSubMode = "free";
    KQ.state.tracingBgTheme = meta.id;
    KQ.state.tracingFreeStep = "canvas";
    KQ.state.tracingChar = "";
    const editingArt = opts && opts.editingArt ? opts.editingArt : null;
    currentFreeEditingArtId = editingArt ? editingArt.id : null;
    currentFreeEditingArtTitle = editingArt ? editingArt.title : "";
    freeDirty = false;
    closeFreeConfirmModal({ silent: true });
    closeFreeNameModal({ silent: true });
    // テーマに応じた初期筆タイプ・太さ・色・エフェクト（黒板はチョーク専用に強制固定）
    KQ.state.tracingFreePenStyle = meta.chalkOnly ? "chalk" : (meta.defaultPenStyle || "pen");
    const fallbackColor = meta.defaultColor && meta.defaultColor !== "rainbow"
      ? meta.defaultColor
      : (meta.chalkOnly ? "white" : "ink");
    KQ.state.tracingFreeColor = fallbackColor;
    KQ.state.tracingFreeWidthScale = typeof meta.defaultWidthScale === "number" ? meta.defaultWidthScale : 0.42;
    KQ.state.tracingFreeEffect = meta.defaultEffect || "none";

    if (document && document.body) document.body.dataset.learningMode = "tracing";
    if (!(opts && opts.silent) && KQ.sfx && typeof KQ.sfx.start === "function") KQ.sfx.start();
    if (typeof KQ.switchScreen === "function") KQ.switchScreen("tracing");
    setTracingSubView("fullscreen");
    syncFreeToolbarUI();
    fitFreeCanvasBoard();
    setupTracingPad();
    bindFreeResizeListener();
    ensureTracingStudySession();
    if (typeof KQ.trackEvent === "function") {
      KQ.trackEvent("study_start", {
        mode: "free_canvas",
        theme_id: meta.id,
        is_resume: Boolean(editingArt)
      });
    }
  }

  // 続きから書く前の未保存描画チェック（未保存あり時は確認モーダルを出して true を返す）
  function requestResumeGalleryArtwork(artId) {
    const art = tracingStore.gallery.find((x) => x.id === artId);
    if (!art || !art.strokesData || !Array.isArray(art.strokesData.s)) return false;
    const hasUnsaved = Boolean(
      KQ.state.tracingSubMode === "free" &&
      KQ.state.tracingFreeStep === "canvas" &&
      tracingPad &&
      tracingPad.hasInk() &&
      freeDirty
    );
    if (hasUnsaved) {
      pendingResumeArtId = artId;
      openFreeConfirmModal("resume");
      return true;
    }
    resumeGalleryArtwork(artId);
    return false;
  }

  // 保存済み作品をその背景とストロークのまま復元して続きから描く
  function resumeGalleryArtwork(artId) {
    const art = tracingStore.gallery.find((x) => x.id === artId);
    if (!art || !art.strokesData || !Array.isArray(art.strokesData.s)) return false;
    closeTracingGalleryModal({ silent: true });
    openFreeCanvas(art.bgTheme || "default", { silent: true, editingArt: art });
    const applyRestore = () => {
      if (!tracingPad || typeof tracingPad.setStrokes !== "function") return;
      const pw = typeof tracingPad.getLogicalWidth === "function" ? tracingPad.getLogicalWidth() : tracingPad.getLogicalSize();
      const ph = typeof tracingPad.getLogicalHeight === "function" ? tracingPad.getLogicalHeight() : tracingPad.getLogicalSize();
      const restored = deserializeFreeStrokes(art.strokesData, pw, ph);
      tracingPad.setStrokes(restored);
      freeDirty = false;
      syncFreeToolbarUI();
    };
    applyRestore();
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(() => {
        fitFreeCanvasBoard();
        applyRestore();
      });
    }
    if (KQ.sfx && typeof KQ.sfx.start === "function") KQ.sfx.start();
    showFreeSaveToast(KQ.formatForGrade(`🎨 「${art.title}」の つづきを {書|か}けるよ！`));
    return true;
  }

  function startTracingMode(subMode, specificCharOrTheme, opts) {
    const mode = ["pick", "random", "weak", "free"].includes(subMode) ? subMode : (KQ.state.tracingSubMode || "pick");
    KQ.state.tracingSubMode = mode;
    if (mode === "free") {
      if (isValidThemeId(specificCharOrTheme)) {
        openFreeCanvas(specificCharOrTheme, opts);
      } else {
        showFreeBgPicker(opts);
      }
      return;
    }
    if (mode === "pick" && !specificCharOrTheme) {
      openTracingKanjiPicker();
      return;
    }
    if (mode === "weak") {
      const weak = getWeakKanjiListForActiveGrade();
      if (weak.length === 0 && !specificCharOrTheme) {
        updateTracingStartUI();
        if (KQ.el.tracingEmptyNotice) {
          KQ.el.tracingEmptyNotice.textContent = KQ.formatForGrade("いま「にがて」な{漢字|かんじ}はありません！ほかのモードをえらんでね。");
          KQ.el.tracingEmptyNotice.classList.remove("hidden");
        }
        if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
        return;
      }
    }
    if (mode === "random" && !specificCharOrTheme && !KQ.state.tracingIncludeSolved) {
      const pack = KQ.getActiveGradePack();
      const unclearedCount = pack.kanjiList.filter((ch) => !isTracingCharCleared(ch)).length;
      if (unclearedCount === 0) {
        updateTracingStartUI();
        if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
        return;
      }
    }
    KQ.state.tracingChar = specificCharOrTheme || pickRandomCharForTracing();

    unbindFreeResizeListener();
    if (document && document.body) document.body.dataset.learningMode = "tracing";
    if (!(opts && opts.silent) && KQ.sfx && typeof KQ.sfx.start === "function") KQ.sfx.start();
    if (typeof KQ.switchScreen === "function") KQ.switchScreen("tracing");
    setTracingSubView("practice");
    clearTracingResultBox();
    setupTracingPad();
    syncTracingStageUI();
    renderTracingGuideOverlay(0);
    ensureTracingStudySession();
    if (typeof KQ.trackEvent === "function") {
      KQ.trackEvent("study_start", {
        mode: "tracing",
        sub_mode: mode,
        is_retry: Boolean(opts && opts.silent)
      });
    }
  }

  function cleanupTracingScreen() {
    if (typeof KQ.stopStudySession === "function") KQ.stopStudySession();
    closeGalleryFullscreen({ silent: true });
    closeFreeConfirmModal({ silent: true });
    closeFreeNameModal({ silent: true });
    unbindFreeResizeListener();
    if (typeof document !== "undefined" && document.body && document.body.classList) {
      document.body.classList.remove("is-free-fullscreen");
    }
    destroyTracingPad();
  }

  // ---------- ホーム画面UI更新 ----------
  function updateTracingStartUI() {
    const pack = KQ.getActiveGradePack();
    const weakCount = getWeakKanjiListForActiveGrade().length;
    const artCount = tracingStore.gallery.length;
    const includeSolved = Boolean(KQ.state.tracingIncludeSolved);
    const unclearedCount = pack.kanjiList.filter((ch) => !isTracingCharCleared(ch)).length;

    if (KQ.el.tracingIncludeSolvedSwitch) {
      KQ.el.tracingIncludeSolvedSwitch.classList.toggle("is-on", includeSolved);
      KQ.el.tracingIncludeSolvedSwitch.setAttribute("aria-checked", String(includeSolved));
    }
    if (KQ.el.tracingModeCards) {
      KQ.el.tracingModeCards.forEach((b) => {
        const active = b.dataset.tracingSubmode === KQ.state.tracingSubMode;
        b.classList.toggle("is-selected", active);
        b.setAttribute("aria-checked", String(active));
      });
    }
    if (KQ.el.tracingMetaPick) {
      KQ.el.tracingMetaPick.textContent = KQ.formatForGrade(`{小|しょう}${pack.grade}・{全|ぜん}${pack.kanjiList.length}{字|じ}`);
    }
    if (KQ.el.tracingMetaRandom) {
      KQ.el.tracingMetaRandom.textContent = includeSolved
        ? KQ.formatForGrade(`{全|ぜん}${pack.kanjiList.length}{字|じ}`)
        : KQ.formatForGrade(`のこり ${unclearedCount}{字|じ}`);
    }
    if (KQ.el.tracingMetaWeak) {
      KQ.el.tracingMetaWeak.textContent = KQ.formatForGrade(`${weakCount}{字|じ}`);
    }
    if (KQ.el.tracingMetaGallery) {
      KQ.el.tracingMetaGallery.textContent = `${artCount}こ`;
    }
    const allRandomClearedBlocked = KQ.state.tracingSubMode === "random" && !includeSolved && unclearedCount === 0;
    const weakEmptyBlocked = KQ.state.tracingSubMode === "weak" && weakCount === 0;
    if (KQ.el.tracingEmptyNotice) {
      if (allRandomClearedBlocked) {
        KQ.el.tracingEmptyNotice.textContent = KQ.formatForGrade("すべてクリアずみだよ！「クリア{済|ず}みの{問題|もんだい}もだす」をONにすると、もういちどちょうせんできるよ！");
        KQ.el.tracingEmptyNotice.classList.remove("hidden");
      } else if (weakEmptyBlocked) {
        KQ.el.tracingEmptyNotice.textContent = KQ.formatForGrade("いま「にがて」な{漢字|かんじ}はありません！ほかのモードをえらんでね。");
        KQ.el.tracingEmptyNotice.classList.remove("hidden");
      } else {
        KQ.el.tracingEmptyNotice.classList.add("hidden");
      }
    }
    if (KQ.el.tracingStartBtn) {
      KQ.el.tracingStartBtn.disabled = allRandomClearedBlocked || weakEmptyBlocked;
    }
    if (KQ.el.tracingStartBtnLabel) {
      const lbl = KQ.state.tracingSubMode === "pick"
        ? "✨ {漢字|かんじ}をえらんで はじめる！ ▶"
        : KQ.state.tracingSubMode === "free"
          ? "🎨 じゆう{練習|れんしゅう}を はじめる！ ▶"
          : "✨ なぞり{練習|れんしゅう}を はじめる！ ▶";
      KQ.el.tracingStartBtnLabel.textContent = KQ.formatForGrade(lbl);
    }
  }

  // ---------- 漢字ピッカーモーダル ----------
  function openTracingKanjiPicker() {
    const modal = KQ.el.tracingPickerModal;
    const grid = KQ.el.tracingPickerGrid;
    if (!modal || !grid) return;
    const pack = KQ.getActiveGradePack();
    const weakSet = new Set(getWeakKanjiListForActiveGrade());
    if (KQ.el.tracingPickerTitle) {
      KQ.el.tracingPickerTitle.textContent = KQ.formatForGrade(`🔤 {小|しょう}${pack.grade}の{漢字|かんじ}を 1{文字|もじ}えらぼう`);
    }
    grid.innerHTML = pack.kanjiList.map((ch) => {
      const best = tracingStore.scores[ch] || 0;
      const isWeak = weakSet.has(ch);
      const badge = best > 0 ? `<span class="tpick-score">${best}%</span>` : "";
      const weakDot = isWeak ? `<span class="tpick-weak" aria-hidden="true">🔥</span>` : "";
      return `<button type="button" class="tpick-cell ${best >= 90 ? "is-s" : best >= 75 ? "is-a" : ""}" data-pick-char="${KQ.escapeHtml(ch)}">${weakDot}<span class="tpick-char">${KQ.escapeHtml(ch)}</span>${badge}</button>`;
    }).join("");
    grid.querySelectorAll("[data-pick-char]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ch = btn.dataset.pickChar;
        closeTracingKanjiPicker({ silent: true });
        startTracingMode("pick", ch);
      });
    });
    modal.classList.remove("hidden");
    if (KQ.sfx && typeof KQ.sfx.modalOpen === "function") KQ.sfx.modalOpen();
  }

  function closeTracingKanjiPicker(opts) {
    if (KQ.el.tracingPickerModal) KQ.el.tracingPickerModal.classList.add("hidden");
    if (!(opts && opts.silent) && KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
  }

  // ---------- 作品ギャラリーモーダル ----------
  function renderGalleryGrid() {
    const grid = KQ.el.tracingGalleryGrid;
    if (!grid) return;
    if (tracingStore.gallery.length === 0) {
      grid.innerHTML = `<p class="tgal-empty">${KQ.escapeHtml(KQ.formatForGrade("まだ ほぞんした さくひんがありません。じゆう{練習|れんしゅう}で かいてほぞんしてね！"))}</p>`;
      return;
    }
    grid.innerHTML = tracingStore.gallery.map((it) => `
      <button type="button" class="tgal-card is-bg-${KQ.escapeHtml(it.bgTheme || "default")}" data-art-id="${KQ.escapeHtml(it.id)}">
        <span class="tgal-thumb-wrap"><img class="tgal-thumb" src="${KQ.escapeHtml(it.dataUrl)}" alt="${KQ.escapeHtml(it.title)}" /></span>
        <span class="tgal-title">${KQ.escapeHtml(it.title)}</span>
        <span class="tgal-date">${KQ.escapeHtml(it.createdAt || "")}</span>
      </button>
    `).join("");
    grid.querySelectorAll("[data-art-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const art = tracingStore.gallery.find((x) => x.id === btn.dataset.artId);
        if (art) openGalleryZoom(art);
      });
    });
  }

  function openGalleryZoom(art) {
    currentZoomArtId = art.id;
    if (KQ.el.tracingGalleryGridView) KQ.el.tracingGalleryGridView.classList.add("hidden");
    if (KQ.el.tracingGalleryZoomView) KQ.el.tracingGalleryZoomView.classList.remove("hidden");
    if (KQ.el.tracingArtDeleteBtn) KQ.el.tracingArtDeleteBtn.classList.remove("hidden");
    if (KQ.el.tracingArtBackBtn) KQ.el.tracingArtBackBtn.classList.remove("hidden");
    if (KQ.el.tracingArtZoomStage) KQ.el.tracingArtZoomStage.dataset.bgTheme = art.bgTheme || "default";
    if (KQ.el.tracingArtZoomImg) KQ.el.tracingArtZoomImg.src = art.dataUrl;
    if (KQ.el.tracingArtZoomTitle) KQ.el.tracingArtZoomTitle.textContent = art.title;
    if (KQ.el.tracingArtZoomDate) KQ.el.tracingArtZoomDate.textContent = art.createdAt || "";
    const hasStrokes = Boolean(art.strokesData && Array.isArray(art.strokesData.s));
    if (KQ.el.tracingArtResumeBtn) {
      KQ.el.tracingArtResumeBtn.disabled = !hasStrokes;
      if (typeof KQ.el.tracingArtResumeBtn.setAttribute === "function") {
        KQ.el.tracingArtResumeBtn.setAttribute("aria-disabled", String(!hasStrokes));
      }
    }
    if (KQ.el.tracingArtResumeNote) KQ.el.tracingArtResumeNote.classList.toggle("hidden", hasStrokes);
    if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
  }

  function backToGalleryGrid() {
    currentZoomArtId = null;
    if (KQ.el.tracingArtDeleteBtn) KQ.el.tracingArtDeleteBtn.classList.add("hidden");
    if (KQ.el.tracingArtBackBtn) KQ.el.tracingArtBackBtn.classList.add("hidden");
    if (KQ.el.tracingGalleryZoomView) KQ.el.tracingGalleryZoomView.classList.add("hidden");
    if (KQ.el.tracingGalleryGridView) KQ.el.tracingGalleryGridView.classList.remove("hidden");
    renderGalleryGrid();
  }

  function openTracingGalleryModal() {
    if (!KQ.el.tracingGalleryModal) return;
    backToGalleryGrid();
    KQ.el.tracingGalleryModal.classList.remove("hidden");
    if (KQ.sfx && typeof KQ.sfx.modalOpen === "function") KQ.sfx.modalOpen();
  }

  function openGalleryFullscreen(artOrId) {
    const modal = KQ.el.tracingArtFullscreenModal;
    if (!modal) return false;
    const art = typeof artOrId === "object" && artOrId
      ? artOrId
      : tracingStore.gallery.find((x) => x.id === (artOrId || currentZoomArtId));
    if (!art || !art.dataUrl) return false;
    modal.dataset.bgTheme = art.bgTheme || "default";
    if (KQ.el.tracingArtFsTitle) KQ.el.tracingArtFsTitle.textContent = art.title || "";
    if (KQ.el.tracingArtFsImg) KQ.el.tracingArtFsImg.src = art.dataUrl;
    modal.classList.remove("hidden");
    if (KQ.sfx && typeof KQ.sfx.modalOpen === "function") KQ.sfx.modalOpen();
    return true;
  }

  function closeGalleryFullscreen(opts) {
    const modal = KQ.el.tracingArtFullscreenModal;
    if (!modal) return;
    const wasOpen = !modal.classList.contains("hidden");
    modal.classList.add("hidden");
    if (wasOpen && !(opts && opts.silent) && KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
  }

  function closeTracingGalleryModal(opts) {
    closeGalleryFullscreen({ silent: true });
    if (KQ.el.tracingGalleryModal) KQ.el.tracingGalleryModal.classList.add("hidden");
    if (KQ.el.tracingArtDeleteBtn) KQ.el.tracingArtDeleteBtn.classList.add("hidden");
    if (KQ.el.tracingArtBackBtn) KQ.el.tracingArtBackBtn.classList.add("hidden");
    currentZoomArtId = null;
    if (!(opts && opts.silent) && KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
  }

  function deleteGalleryArtwork(artId) {
    const before = tracingStore.gallery.length;
    tracingStore.gallery = tracingStore.gallery.filter((x) => x.id !== artId);
    if (tracingStore.gallery.length !== before) {
      saveTracingGallery();
      updateTracingStartUI();
      return true;
    }
    return false;
  }

  // ---------- イベント結線＆初期化 ----------
  function bindTracingEvents() {
    if (tracingBound) return;
    tracingBound = true;

    if (KQ.el.tracingIncludeSolvedSwitch) {
      KQ.el.tracingIncludeSolvedSwitch.addEventListener("click", () => {
        KQ.state.tracingIncludeSolved = !KQ.state.tracingIncludeSolved;
        if (KQ.sfx) (KQ.state.tracingIncludeSolved ? KQ.sfx.modalOpen() : KQ.sfx.modalClose());
        updateTracingStartUI();
        KQ.el.tracingIncludeSolvedSwitch.blur();
      });
    }
    if (KQ.el.tracingModeCards) {
      KQ.el.tracingModeCards.forEach((btn) => {
        btn.addEventListener("click", () => {
          KQ.state.tracingSubMode = btn.dataset.tracingSubmode || "pick";
          if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
          updateTracingStartUI();
          btn.blur();
        });
      });
    }
    if (KQ.el.tracingStartBtn) {
      KQ.el.tracingStartBtn.addEventListener("click", () => startTracingMode(KQ.state.tracingSubMode));
    }
    if (KQ.el.tracingHomeGalleryBtn) {
      KQ.el.tracingHomeGalleryBtn.addEventListener("click", openTracingGalleryModal);
    }
    if (KQ.el.tracingBackHomeBtn) {
      KQ.el.tracingBackHomeBtn.addEventListener("click", () => {
        if (KQ.sfx && typeof KQ.sfx.home === "function") KQ.sfx.home();
        KQ.switchScreen("start");
      });
    }
    if (KQ.el.tracingPickOtherBtn) {
      KQ.el.tracingPickOtherBtn.addEventListener("click", openTracingKanjiPicker);
    }
    if (KQ.el.tracingNextRandomBtn) {
      KQ.el.tracingNextRandomBtn.addEventListener("click", () => {
        const nextMode = KQ.state.tracingSubMode === "weak" ? "weak" : "random";
        startTracingMode(nextMode);
      });
    }
    if (KQ.el.tracingCheckBtn) {
      KQ.el.tracingCheckBtn.addEventListener("click", handleTracingCheckAction);
    }
    if (KQ.el.tracingRetrySameBtn) {
      KQ.el.tracingRetrySameBtn.addEventListener("click", () => {
        if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
        startTracingMode(KQ.state.tracingSubMode, KQ.state.tracingChar, { silent: true });
      });
    }
    if (KQ.el.tracingAnimBtn) {
      KQ.el.tracingAnimBtn.addEventListener("click", playStrokeOrderAnimation);
    }
    if (KQ.el.tracingUndoBtn) {
      KQ.el.tracingUndoBtn.addEventListener("click", () => {
        if (KQ.state.tracingSubMode !== "free" && tracingChecked) return;
        if (KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
        if (tracingPad) tracingPad.undo();
      });
    }
    if (KQ.el.tracingClearBtn) {
      KQ.el.tracingClearBtn.addEventListener("click", () => {
        if (KQ.state.tracingSubMode !== "free" && tracingChecked) return;
        if (KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
        stopStrokeOrderAnimation();
        if (tracingPad) tracingPad.clear();
        clearTracingResultBox();
      });
    }
    if (KQ.el.tracingModelToggle) {
      KQ.el.tracingModelToggle.addEventListener("click", () => {
        const wasOn = isEffectiveModelVisible();
        if (wasOn) {
          tracingHintBeforeModelOff = Boolean(KQ.state.tracingHintVisible);
          KQ.state.tracingModelVisible = false;
          KQ.state.tracingHintVisible = false;
          tracingModelTempHidden = false;
        } else if (tracingModelTempHidden) {
          tracingModelTempHidden = false;
          KQ.state.tracingModelVisible = true;
        } else {
          KQ.state.tracingModelVisible = true;
          KQ.state.tracingHintVisible = tracingHintBeforeModelOff;
        }
        const nowOn = isEffectiveModelVisible();
        if (KQ.sfx) (nowOn ? KQ.sfx.modalOpen() : KQ.sfx.modalClose());
        syncTracingStageUI();
        renderTracingGuideOverlay(tracingPad ? tracingPad.getStrokeCount() : 0);
      });
    }
    if (KQ.el.tracingGridToggle) {
      KQ.el.tracingGridToggle.addEventListener("click", () => {
        KQ.state.tracingGridVisible = !KQ.state.tracingGridVisible;
        if (KQ.sfx) (KQ.state.tracingGridVisible ? KQ.sfx.modalOpen() : KQ.sfx.modalClose());
        syncTracingStageUI();
      });
    }
    if (KQ.el.tracingHintToggle) {
      KQ.el.tracingHintToggle.addEventListener("click", () => {
        if (!isEffectiveModelVisible()) return; // お手本OFF中は書き順ヒントを単独ONにできない
        KQ.state.tracingHintVisible = !KQ.state.tracingHintVisible;
        if (KQ.sfx) (KQ.state.tracingHintVisible ? KQ.sfx.modalOpen() : KQ.sfx.modalClose());
        syncTracingStageUI();
        renderTracingGuideOverlay(tracingPad ? tracingPad.getStrokeCount() : 0);
      });
    }

    // 自由練習 ステップ1（背景選択画面）
    if (KQ.el.freeBgPickCards) {
      KQ.el.freeBgPickCards.forEach((card) => {
        card.addEventListener("click", () => {
          openFreeCanvas(card.dataset.freePickBg || "default");
        });
      });
    }
    if (KQ.el.freePickerGalleryBtn) {
      KQ.el.freePickerGalleryBtn.addEventListener("click", openTracingGalleryModal);
    }
    if (KQ.el.freePickerHomeBtn) {
      KQ.el.freePickerHomeBtn.addEventListener("click", () => {
        if (KQ.sfx && typeof KQ.sfx.home === "function") KQ.sfx.home();
        KQ.switchScreen("start");
      });
    }

    // 自由練習 ステップ2（全画面リアルキャンバス）
    if (KQ.el.freeBackHomeBtn) {
      KQ.el.freeBackHomeBtn.addEventListener("click", () => requestFreeLeave("home"));
    }
    if (KQ.el.freeBackPickerBtn) {
      KQ.el.freeBackPickerBtn.addEventListener("click", () => requestFreeLeave("picker"));
    }
    if (KQ.el.freeUndoBtn) {
      KQ.el.freeUndoBtn.addEventListener("click", () => {
        if (KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
        if (tracingPad) tracingPad.undo();
      });
    }
    if (KQ.el.freeRedoBtn) {
      KQ.el.freeRedoBtn.addEventListener("click", () => {
        if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
        if (tracingPad && typeof tracingPad.redo === "function") tracingPad.redo();
      });
    }
    if (KQ.el.freeClearBtn) {
      KQ.el.freeClearBtn.addEventListener("click", () => requestFreeClear());
    }
    if (KQ.el.freeConfirmSaveBtn) {
      KQ.el.freeConfirmSaveBtn.addEventListener("click", executeFreeConfirmSaveAndLeave);
    }
    if (KQ.el.freeConfirmPrimaryBtn) {
      KQ.el.freeConfirmPrimaryBtn.addEventListener("click", executeFreeConfirmPrimary);
    }
    if (KQ.el.freeConfirmCloseBtn) {
      KQ.el.freeConfirmCloseBtn.addEventListener("click", () => closeFreeConfirmModal());
    }
    if (KQ.el.freeConfirmCancelBtn) {
      KQ.el.freeConfirmCancelBtn.addEventListener("click", () => closeFreeConfirmModal());
    }
    if (KQ.el.freeConfirmModal) {
      KQ.el.freeConfirmModal.addEventListener("click", (e) => {
        if (e.target === KQ.el.freeConfirmModal) closeFreeConfirmModal();
      });
    }
    // 50音パネル作品名入力モーダル
    if (KQ.el.freeNameCloseBtn) {
      KQ.el.freeNameCloseBtn.addEventListener("click", () => closeFreeNameModal());
    }
    if (KQ.el.freeNameCancelBtn) {
      KQ.el.freeNameCancelBtn.addEventListener("click", () => closeFreeNameModal());
    }
    if (KQ.el.freeNameModal) {
      KQ.el.freeNameModal.addEventListener("click", (e) => {
        if (e.target === KQ.el.freeNameModal) closeFreeNameModal();
      });
      KQ.el.freeNameModal.querySelectorAll("[data-fname-char]").forEach((btn) => {
        btn.addEventListener("click", () => appendFreeNameChar(btn.dataset.fnameChar));
      });
      KQ.el.freeNameModal.querySelectorAll("[data-fname-mod]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const mod = btn.dataset.fnameMod;
          if (mod === "backspace") backspaceFreeNameChar();
          else if (mod === "clear") clearFreeNameInput();
          else transformFreeNameChar(mod);
        });
      });
    }
    if (KQ.el.freeNameSubmitBtn) {
      KQ.el.freeNameSubmitBtn.addEventListener("click", () => submitFreeNameModal());
    }
    if (KQ.el.freePenStyleButtons) {
      KQ.el.freePenStyleButtons.forEach((b) => {
        b.addEventListener("click", () => setFreePenStyle(b.dataset.freePenStyle || "pen"));
      });
    }
    if (KQ.el.freeWidthButtons) {
      KQ.el.freeWidthButtons.forEach((b) => {
        b.addEventListener("click", () => {
          KQ.state.tracingFreeWidthScale = Number(b.dataset.freeWidth) || 1.0;
          if (tracingPad && typeof tracingPad.setWidthScale === "function") {
            tracingPad.setWidthScale(KQ.state.tracingFreeWidthScale);
          }
          if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
          syncFreeToolbarUI();
        });
      });
    }
    if (KQ.el.freeEffectSelect) {
      KQ.el.freeEffectSelect.addEventListener("change", () => {
        const nextEff = typeof KQ.normalizeFreePenEffect === "function"
          ? KQ.normalizeFreePenEffect(KQ.el.freeEffectSelect.value)
          : (KQ.el.freeEffectSelect.value || "none");
        KQ.state.tracingFreeEffect = nextEff;
        if (tracingPad && typeof tracingPad.setPenEffect === "function") {
          tracingPad.setPenEffect(nextEff);
        }
        if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
      });
    }
    if (KQ.el.freeSaveArtBtn) {
      KQ.el.freeSaveArtBtn.addEventListener("click", () => {
        if (!tracingPad || !tracingPad.hasInk()) return;
        const initialName = currentFreeEditingArtTitle || `さくひん ${tracingStore.gallery.length + 1}`;
        openFreeNameModal({
          title: KQ.formatForGrade("💾 さくひんの なまえを つけよう"),
          initial: initialName,
          onSubmit(enteredName) {
            const finalName = enteredName || initialName;
            const overwriteArtId = (currentFreeEditingArtId && finalName === currentFreeEditingArtTitle) ? currentFreeEditingArtId : null;
            const res = saveFreeArtwork(finalName, { overwriteArtId });
            if (res.ok) {
              if (KQ.sfx && typeof KQ.sfx.correct === "function") KQ.sfx.correct(1);
              showFreeSaveToast(`✅ 「${res.item.title}」を ほぞんしました！`);
            }
          }
        });
      });
    }
    if (KQ.el.freeOpenGalleryBtn) {
      KQ.el.freeOpenGalleryBtn.addEventListener("click", openTracingGalleryModal);
    }

    // ピッカー＆ギャラリーモーダル
    if (KQ.el.tracingPickerCloseBtn) KQ.el.tracingPickerCloseBtn.addEventListener("click", () => closeTracingKanjiPicker());
    if (KQ.el.tracingPickerModal) {
      KQ.el.tracingPickerModal.addEventListener("click", (e) => {
        if (e.target === KQ.el.tracingPickerModal) closeTracingKanjiPicker();
      });
    }
    if (KQ.el.tracingGalleryCloseBtn) KQ.el.tracingGalleryCloseBtn.addEventListener("click", () => closeTracingGalleryModal());
    if (KQ.el.tracingGalleryModal) {
      KQ.el.tracingGalleryModal.addEventListener("click", (e) => {
        if (e.target === KQ.el.tracingGalleryModal) closeTracingGalleryModal();
      });
    }
    if (KQ.el.tracingArtBackBtn) KQ.el.tracingArtBackBtn.addEventListener("click", backToGalleryGrid);
    if (KQ.el.tracingArtFullscreenBtn) {
      KQ.el.tracingArtFullscreenBtn.addEventListener("click", () => openGalleryFullscreen());
    }
    if (KQ.el.tracingArtFsCloseBtn) {
      KQ.el.tracingArtFsCloseBtn.addEventListener("click", () => closeGalleryFullscreen());
    }
    if (KQ.el.tracingArtFullscreenModal) {
      KQ.el.tracingArtFullscreenModal.addEventListener("click", (e) => {
        if (e.target === KQ.el.tracingArtFullscreenModal || e.target === KQ.el.tracingArtFsStage) {
          closeGalleryFullscreen();
        }
      });
    }
    if (KQ.el.tracingArtResumeBtn) {
      KQ.el.tracingArtResumeBtn.addEventListener("click", () => {
        if (!currentZoomArtId) return;
        requestResumeGalleryArtwork(currentZoomArtId);
      });
    }
    if (KQ.el.tracingArtRenameBtn) {
      KQ.el.tracingArtRenameBtn.addEventListener("click", () => {
        const art = tracingStore.gallery.find((x) => x.id === currentZoomArtId);
        if (!art) return;
        openFreeNameModal({
          title: KQ.formatForGrade("✏️ あたらしい なまえを つけよう"),
          initial: art.title,
          onSubmit(nextName) {
            if (!nextName || !nextName.trim()) return;
            art.title = nextName.trim();
            if (currentFreeEditingArtId === art.id) currentFreeEditingArtTitle = art.title;
            saveTracingGallery();
            if (KQ.el.tracingArtZoomTitle) KQ.el.tracingArtZoomTitle.textContent = art.title;
            if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
          }
        });
      });
    }
    if (KQ.el.tracingArtDownloadBtn) {
      KQ.el.tracingArtDownloadBtn.addEventListener("click", () => {
        const art = tracingStore.gallery.find((x) => x.id === currentZoomArtId);
        if (!art || !art.dataUrl) return;
        const a = document.createElement("a");
        a.href = art.dataUrl;
        a.download = `${art.title || "kanji-art"}.png`;
        if (typeof a.click === "function") a.click();
        if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
      });
    }
    if (KQ.el.tracingArtDeleteBtn) {
      KQ.el.tracingArtDeleteBtn.addEventListener("click", () => {
        if (!currentZoomArtId) return;
        if (!window.confirm("この さくひんを けしますか？")) return;
        deleteGalleryArtwork(currentZoomArtId);
        if (KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
        backToGalleryGrid();
      });
    }
  }

  function initTracing() {
    loadTracingScores();
    loadTracingGallery();
    bindTracingEvents();
    updateTracingStartUI();
  }

  Object.assign(KQ, {
    tracingStore,
    loadTracingScores,
    saveTracingScores,
    restoreTracingScores,
    loadTracingGallery,
    saveTracingGallery,
    getStrokeOrderForChar,
    evaluateTracingMatch,
    renderTracingGuideOverlay,
    playStrokeOrderAnimation,
    stopStrokeOrderAnimation,
    saveFreeArtwork,
    serializeFreeStrokes,
    deserializeFreeStrokes,
    requestResumeGalleryArtwork,
    resumeGalleryArtwork,
    openGalleryZoom,
    backToGalleryGrid,
    openGalleryFullscreen,
    closeGalleryFullscreen,
    deleteGalleryArtwork,
    startTracingMode,
    showFreeBgPicker,
    openFreeCanvas,
    setFreePenStyle,
    openFreeConfirmModal,
    closeFreeConfirmModal,
    openFreeNameModal,
    closeFreeNameModal,
    appendFreeNameChar,
    transformFreeNameChar,
    backspaceFreeNameChar,
    clearFreeNameInput,
    submitFreeNameModal,
    requestFreeLeave,
    requestFreeClear,
    checkCurrentTracing,
    handleTracingCheckAction,
    isTracingCharCleared,
    pickRandomCharForTracing,
    isEffectiveModelVisible,
    isEffectiveHintVisible,
    cleanupTracingScreen,
    updateTracingStartUI,
    openTracingKanjiPicker,
    closeTracingKanjiPicker,
    openTracingGalleryModal,
    closeTracingGalleryModal,
    syncTracingPadBrushSettings,
    initTracing
  });
})(window.KQ);
