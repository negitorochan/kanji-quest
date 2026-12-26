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
  let pendingFreeConfirmAction = null; // "home" | "picker" | "clear" | null
  let freeResizeBound = false;
  let freeResizeTimer = null;
  let currentZoomArtId = null;
  let tracingBound = false;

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
    } catch (_) {
      // 容量不足時は古い作品から安全に整理して再保存
      while (tracingStore.gallery.length > 5) {
        tracingStore.gallery.pop();
        try {
          window.localStorage.setItem(KQ.TRACING_GALLERY_STORAGE_KEY, JSON.stringify(tracingStore.gallery));
          break;
        } catch (__) {}
      }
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
    const baseR = Math.max(9, size * 0.036);
    const drawBadge = (i) => {
      const s = order[i];
      if (!s || s.length === 0) return;
      const sx = s[0][0] * scale;
      const sy = s[0][1] * scale;
      const isActive = i === activeIdx;
      const r = isActive ? baseR * 1.18 : baseR * 0.92;
      ctx.save();
      ctx.fillStyle = isActive ? "rgba(248, 113, 113, 0.90)" : "rgba(37, 99, 235, 0.85)";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `800 ${Math.round(r * 1.15)}px "Noto Sans JP", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), sx, sy + 0.5);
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

    const strokeDur = 680;
    const gapDur = 220;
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

  function drawBackgroundOnExportCanvas(ctx, w, h, themeId) {
    const padX = Math.max(12, Math.round(w * 0.04));
    const padY = Math.max(12, Math.round(h * 0.04));
    if (themeId === "shodo") {
      ctx.fillStyle = "#182232";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#faf5e6";
      ctx.fillRect(padX, padY, w - padX * 2, h - padY * 2);
      // 重厚な鉄製文鎮
      ctx.fillStyle = "#111827";
      ctx.fillRect(w * 0.18, padY + 8, w * 0.64, Math.max(10, Math.round(h * 0.025)));
    } else if (themeId === "scroll") {
      ctx.fillStyle = "#8c6d3f";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#c9a66b";
      ctx.fillRect(0, 0, w, padY + 12);
      ctx.fillRect(0, h - padY - 14, w, padY + 14);
      ctx.fillStyle = "#fdf8ea";
      ctx.fillRect(padX, padY + 12, w - padX * 2, h - padY * 2 - 26);
      ctx.strokeStyle = "#d4af37";
      ctx.lineWidth = 3;
      ctx.strokeRect(padX, padY + 12, w - padX * 2, h - padY * 2 - 26);
    } else if (themeId === "desk") {
      ctx.fillStyle = "#ad8050";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(padX, padY, w - padX * 2, h - padY * 2);
    } else if (themeId === "chalkboard") {
      ctx.fillStyle = "#7c4d25";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#1b4332";
      ctx.fillRect(padX, padY, w - padX * 2, h - padY * 2);
    } else if (themeId === "paper") {
      ctx.fillStyle = "#f2e3c8";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#fffef9";
      ctx.fillRect(padX, padY, w - padX * 2, h - padY * 2);
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
    }
  }

  function saveFreeArtwork(customTitle) {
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
        const padX = Math.max(12, Math.round(outW * 0.04));
        const padY = Math.max(12, Math.round(outH * 0.04));
        const drawX = padX;
        const drawY = themeId === "scroll" ? padY + 12 : padY;
        const drawW = themeId === "default" ? outW : outW - padX * 2;
        const drawH = themeId === "scroll" ? outH - padY * 2 - 26 : (themeId === "default" ? outH : outH - padY * 2);
        if (typeof tracingPad.renderToContext === "function") {
          oCtx.save();
          if (typeof oCtx.translate === "function") oCtx.translate(themeId === "default" ? 0 : drawX, themeId === "default" ? 0 : drawY);
          tracingPad.renderToContext(oCtx, drawW, drawH);
          oCtx.restore();
        }
        dataUrl = typeof out.toDataURL === "function" ? out.toDataURL("image/png") : "";
      }
    } catch (_) {}
    if (!dataUrl && typeof tracingPad.toDataURL === "function") {
      dataUrl = tracingPad.toDataURL();
    }

    const nowMs = Date.now();
    const item = {
      id: `art_${nowMs}_${++tracingStore.seq}`,
      title,
      bgTheme: themeId,
      dataUrl,
      createdAt: KQ.formatDateTime(new Date(nowMs)),
      createdAtMs: nowMs
    };
    tracingStore.gallery.unshift(item);
    saveTracingGallery();
    freeDirty = false;
    updateTracingStartUI();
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
    const normalized = nextStyle === "brush" ? "brush" : "pen";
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
      KQ.el.freeEffectSelect.value = KQ.state.penEffect || "none";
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
    if (KQ.el.freeConfirmTitle) {
      KQ.el.freeConfirmTitle.textContent = isClear
        ? KQ.formatForGrade("🗑️ {全部|ぜんぶ} けしますか？")
        : KQ.formatForGrade("💾 ほぞんして もどりますか？");
    }
    if (KQ.el.freeConfirmMsg) {
      KQ.el.freeConfirmMsg.textContent = isClear
        ? KQ.formatForGrade("いま かいている ものを {全部|ぜんぶ} けします。よろしいですか？")
        : actionType === "picker"
          ? KQ.formatForGrade("はいけいを かえると、いま かいている ものが きえてしまいます。ほぞんしてから もどりますか？")
          : KQ.formatForGrade("ホームに もどると、いま かいている ものが きえてしまいます。ほぞんしてから もどりますか？");
    }
    if (KQ.el.freeConfirmSaveBtn) {
      KQ.el.freeConfirmSaveBtn.classList.toggle("hidden", isClear);
    }
    if (KQ.el.freeConfirmPrimaryBtn) {
      KQ.el.freeConfirmPrimaryBtn.classList.toggle("is-danger-outline", isClear);
      KQ.el.freeConfirmPrimaryBtn.textContent = isClear
        ? KQ.formatForGrade("🗑️ {全部|ぜんぶ}けす")
        : KQ.formatForGrade("そのまま もどる");
    }
    modal.classList.remove("hidden");
    if (KQ.sfx && typeof KQ.sfx.modalOpen === "function") KQ.sfx.modalOpen();
  }

  function closeFreeConfirmModal(opts) {
    pendingFreeConfirmAction = null;
    if (KQ.el.freeConfirmModal) KQ.el.freeConfirmModal.classList.add("hidden");
    if (!(opts && opts.silent) && KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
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
    if (target !== "home" && target !== "picker") return;
    if (!tracingPad || !tracingPad.hasInk()) {
      closeFreeConfirmModal({ silent: true });
      executeFreeNavigation(target);
      return;
    }
    const entered = window.prompt("さくひんの なまえを いれてね：", `さくひん ${tracingStore.gallery.length + 1}`);
    if (entered === null) {
      closeFreeConfirmModal({ silent: true });
      return;
    }
    const res = saveFreeArtwork(entered);
    if (res.ok) {
      freeDirty = false;
      closeFreeConfirmModal({ silent: true });
      if (KQ.sfx && typeof KQ.sfx.correct === "function") KQ.sfx.correct(1);
      executeFreeNavigation(target);
    }
  }

  function executeFreeConfirmPrimary() {
    const act = pendingFreeConfirmAction;
    closeFreeConfirmModal({ silent: true });
    if (act === "clear") {
      if (KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
      if (tracingPad) tracingPad.clear();
      freeDirty = false;
      syncFreeToolbarUI();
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

  // 設定画面やホーム筆設定バーから変更された筆設定（エフェクト／筆タイプ／色）をなぞり・自由練習パッドへ即時反映
  function syncTracingPadBrushSettings() {
    if (!tracingPad) return;
    if (typeof tracingPad.setPenEffect === "function") {
      tracingPad.setPenEffect(KQ.state.penEffect || "none");
    }
    if (KQ.state.tracingSubMode === "free") {
      if (KQ.el.freeEffectSelect) {
        KQ.el.freeEffectSelect.value = KQ.state.penEffect || "none";
      }
      return;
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
      penEffect: KQ.state.penEffect,
      strokeWidthScale: isFree ? KQ.state.tracingFreeWidthScale : 1.0,
      perStrokeStyle: isFree,
      onStrokeStart(info) {
        stopStrokeOrderAnimation();
        if (KQ.pencilSfx && typeof KQ.pencilSfx.start === "function") KQ.pencilSfx.start(info);
      },
      onStrokeMove(info) {
        if (KQ.pencilSfx && typeof KQ.pencilSfx.move === "function") KQ.pencilSfx.move(info);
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
    // 未クリア字（未挑戦または75%未満）を優先して選出
    const uncleared = baseList.filter((c) => !isTracingCharCleared(c));
    if (uncleared.length > 0) {
      const others = uncleared.filter((c) => c !== KQ.state.tracingChar);
      const pool = others.length > 0 ? others : uncleared;
      return pool[Math.floor(Math.random() * pool.length)];
    }
    // 全字クリア済みの場合は現在の文字以外からランダム選出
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
    freeDirty = false;
    closeFreeConfirmModal({ silent: true });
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
    freeDirty = false;
    closeFreeConfirmModal({ silent: true });
    // テーマに応じた初期筆タイプ＆色（黒板はチョーク専用に強制固定）
    KQ.state.tracingFreePenStyle = meta.chalkOnly ? "chalk" : (meta.defaultPenStyle || "pen");
    KQ.state.tracingFreeColor = meta.defaultColor || (meta.chalkOnly ? "white" : "ink");
    KQ.state.tracingFreeWidthScale = 1.0;

    if (document && document.body) document.body.dataset.learningMode = "tracing";
    if (!(opts && opts.silent) && KQ.sfx && typeof KQ.sfx.start === "function") KQ.sfx.start();
    if (typeof KQ.switchScreen === "function") KQ.switchScreen("tracing");
    setTracingSubView("fullscreen");
    syncFreeToolbarUI();
    fitFreeCanvasBoard();
    setupTracingPad();
    bindFreeResizeListener();
    ensureTracingStudySession();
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
  }

  function cleanupTracingScreen() {
    if (typeof KQ.stopStudySession === "function") KQ.stopStudySession();
    closeFreeConfirmModal({ silent: true });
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
    if (KQ.el.tracingMetaWeak) {
      KQ.el.tracingMetaWeak.textContent = KQ.formatForGrade(`${weakCount}{字|じ}`);
    }
    if (KQ.el.tracingMetaGallery) {
      KQ.el.tracingMetaGallery.textContent = `${artCount}こ`;
    }
    if (KQ.el.tracingEmptyNotice && KQ.state.tracingSubMode !== "weak") {
      KQ.el.tracingEmptyNotice.classList.add("hidden");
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
    if (KQ.el.tracingArtZoomImg) KQ.el.tracingArtZoomImg.src = art.dataUrl;
    if (KQ.el.tracingArtZoomTitle) KQ.el.tracingArtZoomTitle.textContent = art.title;
    if (KQ.el.tracingArtZoomDate) KQ.el.tracingArtZoomDate.textContent = art.createdAt || "";
    if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
  }

  function backToGalleryGrid() {
    currentZoomArtId = null;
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

  function closeTracingGalleryModal(opts) {
    if (KQ.el.tracingGalleryModal) KQ.el.tracingGalleryModal.classList.add("hidden");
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
    if (KQ.el.freeConfirmCancelBtn) {
      KQ.el.freeConfirmCancelBtn.addEventListener("click", () => closeFreeConfirmModal());
    }
    if (KQ.el.freeConfirmModal) {
      KQ.el.freeConfirmModal.addEventListener("click", (e) => {
        if (e.target === KQ.el.freeConfirmModal) closeFreeConfirmModal();
      });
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
        if (typeof KQ.setPenEffect === "function") {
          KQ.setPenEffect(KQ.el.freeEffectSelect.value || "none");
        } else {
          KQ.state.penEffect = KQ.el.freeEffectSelect.value || "none";
        }
        if (tracingPad && typeof tracingPad.setPenEffect === "function") {
          tracingPad.setPenEffect(KQ.state.penEffect);
        }
      });
    }
    if (KQ.el.freeSaveArtBtn) {
      KQ.el.freeSaveArtBtn.addEventListener("click", () => {
        if (!tracingPad || !tracingPad.hasInk()) return;
        const entered = window.prompt("さくひんの なまえを いれてね：", `さくひん ${tracingStore.gallery.length + 1}`);
        if (entered === null) return;
        const res = saveFreeArtwork(entered);
        if (res.ok) {
          if (KQ.sfx && typeof KQ.sfx.correct === "function") KQ.sfx.correct(1);
          if (KQ.el.freeSaveMsg) {
            KQ.el.freeSaveMsg.textContent = `✅ 「${res.item.title}」を ほぞんしました！`;
            KQ.el.freeSaveMsg.classList.remove("hidden");
            setTimeout(() => {
              if (KQ.el.freeSaveMsg) KQ.el.freeSaveMsg.classList.add("hidden");
            }, 3000);
          }
        }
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
    if (KQ.el.tracingArtRenameBtn) {
      KQ.el.tracingArtRenameBtn.addEventListener("click", () => {
        const art = tracingStore.gallery.find((x) => x.id === currentZoomArtId);
        if (!art) return;
        const nextName = window.prompt("あたらしい なまえを いれてね：", art.title);
        if (nextName === null || !nextName.trim()) return;
        art.title = nextName.trim();
        saveTracingGallery();
        if (KQ.el.tracingArtZoomTitle) KQ.el.tracingArtZoomTitle.textContent = art.title;
        if (KQ.sfx && typeof KQ.sfx.click === "function") KQ.sfx.click();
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
    deleteGalleryArtwork,
    startTracingMode,
    showFreeBgPicker,
    openFreeCanvas,
    setFreePenStyle,
    openFreeConfirmModal,
    closeFreeConfirmModal,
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
