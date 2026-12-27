// 漢字クエスト 進捗・連続コンボ・手書きSVG履歴・学習時間ログ・バックアップ＆GAS連携
(function (KQ) {
  "use strict";

  // ---------- 学習進捗・プリント履歴の保存・読み込み ----------
  function loadStorage() {
    try {
      const raw = window.localStorage.getItem(KQ.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const valid = (arr) => (Array.isArray(arr) ? arr.filter((id) => KQ.QUESTION_MAP.has(id)) : []);
        KQ.progress.solvedIds = new Set(valid(parsed.solvedIds));
        KQ.progress.reviewIds = new Set(valid(parsed.reviewIds));
        KQ.progress.unlearnedIds = new Set(valid(parsed.unlearnedIds));
        if (parsed.kanjiWeakness && typeof parsed.kanjiWeakness === "object") {
          const cleanWeak = {};
          Object.entries(parsed.kanjiWeakness).forEach(([ch, val]) => {
            if (KQ.ALL_GRADE_KANJI_SET.has(ch) && typeof val === "number" && val > 0) {
              cleanWeak[ch] = Math.floor(val);
            }
          });
          KQ.progress.kanjiWeakness = cleanWeak;
        }
        // 過去のにがて履歴を復元（旧データからの移行時は現在のにがて＋にがて度>0の漢字を含むクリア済み問題を補完）
        if (Array.isArray(parsed.pastReviewIds)) {
          KQ.progress.pastReviewIds = new Set(valid(parsed.pastReviewIds));
        } else {
          KQ.progress.pastReviewIds = new Set();
          KQ.progress.solvedIds.forEach((id) => {
            const q = KQ.QUESTION_MAP.get(id);
            if (q && Array.from(q.kanji).some((ch) => (KQ.progress.kanjiWeakness[ch] || 0) > 0)) {
              KQ.progress.pastReviewIds.add(id);
            }
          });
        }
        KQ.progress.reviewIds.forEach((id) => KQ.progress.pastReviewIds.add(id));
      }
    } catch (_) {
      // localStorage利用不可環境ではメモリ上で動作
    }

    try {
      const rawSheets = window.localStorage.getItem(KQ.SHEETS_STORAGE_KEY);
      if (rawSheets) {
        const parsed = JSON.parse(rawSheets);
        if (typeof parsed.nextSeq === "number" && parsed.nextSeq >= 1) {
          KQ.sheetStore.nextSeq = parsed.nextSeq;
        }
        if (Array.isArray(parsed.sheets)) {
          KQ.sheetStore.sheets = parsed.sheets.filter(
            (s) => s && typeof s.no === "string" && Array.isArray(s.questionIds)
          );
        }
      }
    } catch (_) {
      // 保存不可環境では無視
    }

    try {
      const savedMode = window.localStorage.getItem(KQ.MODE_STORAGE_KEY);
      if (savedMode === "handwriting" || savedMode === "paper") {
        KQ.state.inputMode = savedMode;
      }
      const savedFont = window.localStorage.getItem(KQ.FONT_STORAGE_KEY);
      if (savedFont) {
        const normalizedFont = KQ.normalizeKanjiFontId(savedFont);
        KQ.state.kanjiFontId = normalizedFont;
        if (normalizedFont !== savedFont) {
          try { window.localStorage.setItem(KQ.FONT_STORAGE_KEY, normalizedFont); } catch (_) {}
        }
      }
      const savedSound = window.localStorage.getItem(KQ.SOUND_STORAGE_KEY);
      if (savedSound === "on" || savedSound === "off") {
        KQ.state.soundEnabled = savedSound === "on";
      }
      const savedSfxVol = window.localStorage.getItem(KQ.SFX_VOLUME_STORAGE_KEY);
      if (savedSfxVol !== null) {
        KQ.state.sfxVolumeLevel = KQ.clampVolumeLevel(savedSfxVol);
      }
      const savedPencilSound = window.localStorage.getItem(KQ.PENCIL_SOUND_STORAGE_KEY);
      if (savedPencilSound === "on" || savedPencilSound === "off") {
        KQ.state.pencilSoundEnabled = savedPencilSound === "on";
      }
      const savedPencilVol = window.localStorage.getItem(KQ.PENCIL_VOLUME_STORAGE_KEY);
      if (savedPencilVol !== null) {
        KQ.state.pencilVolumeLevel = KQ.clampVolumeLevel(savedPencilVol);
      }
      const savedPenStyle = window.localStorage.getItem(KQ.PEN_STYLE_STORAGE_KEY);
      if (savedPenStyle === "brush" || savedPenStyle === "pen") {
        KQ.state.penStyle = savedPenStyle;
      }
      const savedPenColor = window.localStorage.getItem(KQ.PEN_COLOR_STORAGE_KEY);
      if (savedPenColor) {
        KQ.state.penColor = KQ.normalizePenColor(savedPenColor);
      }
      const savedPenEffect = window.localStorage.getItem(KQ.PEN_EFFECT_STORAGE_KEY);
      if (savedPenEffect) {
        KQ.state.penEffect = KQ.normalizePenEffect(savedPenEffect);
      }
      const savedReadingMode = window.localStorage.getItem(KQ.READING_MODE_STORAGE_KEY);
      if (savedReadingMode === "choice" || savedReadingMode === "kana") {
        KQ.state.readingInputMode = savedReadingMode;
      }
      const savedGrade = Number(window.localStorage.getItem(KQ.GRADE_STORAGE_KEY));
      if (Number.isInteger(savedGrade) && KQ.GRADE_PACKS[savedGrade]) {
        KQ.state.studyGrade = savedGrade;
      }
    } catch (_) {}

    loadReadingProgress();
    loadStudyLog();
    loadComboStore();
    loadSheetSync();
    KQ.loadParentAuth();
    loadHandwritingPrefs();
    loadHandwritingHistory();
  }

  // ---------- 永続連続コンボ記録＆過去30問以内の同一漢字重複抑止 ----------
  function saveComboStore() {
    try {
      window.localStorage.setItem(KQ.COMBO_STORAGE_KEY, JSON.stringify({
        currentCombo: KQ.comboStore.currentCombo,
        bestCombo: KQ.comboStore.bestCombo,
        recentKanji: KQ.comboStore.recentKanji.slice(-KQ.COMBO_RECENT_WINDOW)
      }));
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
  }

  function loadComboStore() {
    KQ.comboStore.currentCombo = 0;
    KQ.comboStore.bestCombo = 0;
    KQ.comboStore.recentKanji = [];
    try {
      const raw = window.localStorage.getItem(KQ.COMBO_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        const cur = Math.max(0, Math.floor(Number(parsed.currentCombo) || 0));
        const best = Math.max(cur, Math.floor(Number(parsed.bestCombo) || 0));
        KQ.comboStore.currentCombo = cur;
        KQ.comboStore.bestCombo = best;
        KQ.comboStore.recentKanji = Array.isArray(parsed.recentKanji)
          ? parsed.recentKanji.filter((k) => typeof k === "string" && k.length > 0).slice(-KQ.COMBO_RECENT_WINDOW)
          : [];
      }
    } catch (_) {}
  }

  function resetComboStore() {
    KQ.comboStore.currentCombo = 0;
    KQ.comboStore.bestCombo = 0;
    KQ.comboStore.recentKanji = [];
    KQ.state.combo = 0;
    KQ.state.maxCombo = 0;
    KQ.state.lastComboSuppressed = false;
    saveComboStore();
  }

  function isKanjiInRecentComboWindow(kanji) {
    if (!kanji) return false;
    return KQ.comboStore.recentKanji.slice(-KQ.COMBO_RECENT_WINDOW).includes(kanji);
  }

  function pushRecentComboKanji(kanji) {
    if (!kanji) return;
    KQ.comboStore.recentKanji.push(kanji);
    if (KQ.comboStore.recentKanji.length > KQ.COMBO_RECENT_WINDOW) {
      KQ.comboStore.recentKanji = KQ.comboStore.recentKanji.slice(-KQ.COMBO_RECENT_WINDOW);
    }
  }

  function snapshotComboState() {
    return {
      currentCombo: KQ.comboStore.currentCombo,
      bestCombo: KQ.comboStore.bestCombo,
      recentKanji: KQ.comboStore.recentKanji.slice(),
      sessionCombo: KQ.state.combo,
      sessionMaxCombo: KQ.state.maxCombo,
      lastComboSuppressed: KQ.state.lastComboSuppressed
    };
  }

  function restoreComboState(snap) {
    if (!snap) return;
    KQ.comboStore.currentCombo = Math.max(0, Math.floor(Number(snap.currentCombo) || 0));
    KQ.comboStore.bestCombo = Math.max(KQ.comboStore.currentCombo, Math.floor(Number(snap.bestCombo) || 0));
    KQ.comboStore.recentKanji = Array.isArray(snap.recentKanji)
      ? snap.recentKanji.filter((k) => typeof k === "string" && k.length > 0).slice(-KQ.COMBO_RECENT_WINDOW)
      : [];
    KQ.state.combo = Math.max(0, Math.floor(Number(snap.sessionCombo) || 0));
    KQ.state.maxCombo = Math.max(0, Math.floor(Number(snap.sessionMaxCombo) || 0));
    KQ.state.lastComboSuppressed = Boolean(snap.lastComboSuppressed);
    saveComboStore();
  }

  // 正解・不正解時の連続コンボ更新（過去30問以内に同じ漢字が出題された場合はコンボ加算せず維持）
  function applyComboOutcome(question, outcome) {
    const kanji = question ? String(question.kanji || "") : "";
    if (outcome === "correct") {
      const duplicated = isKanjiInRecentComboWindow(kanji);
      if (!duplicated) {
        KQ.comboStore.currentCombo += 1;
        if (KQ.comboStore.currentCombo > KQ.comboStore.bestCombo) {
          KQ.comboStore.bestCombo = KQ.comboStore.currentCombo;
        }
      }
      pushRecentComboKanji(kanji);
      KQ.state.combo = KQ.comboStore.currentCombo;
      KQ.state.maxCombo = Math.max(KQ.state.maxCombo, KQ.state.combo);
      KQ.state.lastComboSuppressed = duplicated;
      saveComboStore();
      return { combo: KQ.comboStore.currentCombo, bestCombo: KQ.comboStore.bestCombo, suppressed: duplicated };
    }
    if (outcome === "retry") {
      KQ.comboStore.currentCombo = 0;
      pushRecentComboKanji(kanji);
      KQ.state.combo = 0;
      KQ.state.lastComboSuppressed = false;
      saveComboStore();
      return { combo: 0, bestCombo: KQ.comboStore.bestCombo, suppressed: false };
    }
    // 未習（unlearned）はコンボ維持（増やさず・切らず・30問履歴も押し出さない）
    KQ.state.lastComboSuppressed = false;
    return { combo: KQ.comboStore.currentCombo, bestCombo: KQ.comboStore.bestCombo, suppressed: false };
  }

  // ---------- 全手書き文字データの軽量SVG保存・自動削除・ストレージ容量計測 ----------
  // ストローク列を 0..100 整数座標（1画最大20点）に圧縮して localStorage 容量を極小化
  // 筆モード（options.penStyle === "brush"）時は各点の相対太さ指標 ws（1..15）を第3要素に付与
  function compressStrokesForLog(strokes, logicalSize, options) {
    if (!Array.isArray(strokes) || strokes.length === 0) return [];
    const scale = logicalSize > 0 ? 100 / logicalSize : 1;
    const isBrush = Boolean(options && options.penStyle === "brush");
    const canBrushProfile = isBrush && KQ.HW && typeof KQ.HW.computeBrushProfile === "function";
    const out = [];
    for (let i = 0; i < strokes.length; i++) {
      const s = strokes[i];
      if (!Array.isArray(s) || s.length === 0) continue;
      let prof = null;
      if (canBrushProfile) {
        const dwell = typeof s._dwellMs === "number" ? s._dwellMs : 0;
        prof = KQ.HW.computeBrushProfile(s, logicalSize || 200, true, dwell);
      }
      const pts = [];
      for (let j = 0; j < s.length; j++) {
        const x = Math.max(0, Math.min(100, Math.round(s[j].x * scale)));
        const y = Math.max(0, Math.min(100, Math.round(s[j].y * scale)));
        let w = 0;
        if (prof) {
          const baseR = prof.baseR > 0 ? prof.baseR : 1;
          const rVal = prof.isDot ? prof.dotRadius : (prof.radii[j] !== undefined ? prof.radii[j] : baseR);
          w = Math.max(1, Math.min(15, Math.round((rVal / baseR) * 10)));
        }
        if (pts.length > 0 && pts[pts.length - 1][0] === x && pts[pts.length - 1][1] === y) {
          // 同一座標へ丸められた場合は太い方（墨だまり）を残す
          if (prof && w > pts[pts.length - 1][2]) pts[pts.length - 1][2] = w;
          continue;
        }
        pts.push(prof ? [x, y, w] : [x, y]);
      }
      let sampled = pts;
      if (pts.length > 20) {
        sampled = [pts[0]];
        const step = (pts.length - 1) / 19;
        for (let k = 1; k < 19; k++) sampled.push(pts[Math.round(k * step)]);
        sampled.push(pts[pts.length - 1]);
      }
      if (prof && !prof.isDot && prof.tailTip) {
        const tx = Math.max(0, Math.min(100, Math.round(prof.tailTip.x * scale)));
        const ty = Math.max(0, Math.min(100, Math.round(prof.tailTip.y * scale)));
        const lastP = sampled[sampled.length - 1];
        if (lastP && (tx !== lastP[0] || ty !== lastP[1])) {
          sampled.push([tx, ty, 1]);
        }
      }
      if (sampled.length > 0) {
        if (prof) {
          out.push([sampled.map((p) => p[0]), sampled.map((p) => p[1]), sampled.map((p) => p[2])]);
        } else {
          out.push([sampled.map((p) => p[0]), sampled.map((p) => p[1])]);
        }
      }
    }
    return out;
  }

  function normalizeHwMaxItems(val) {
    if (val === "" || val === null || val === undefined) return KQ.HW_LOG_DEFAULT_MAX;
    const n = Number(val);
    if (!Number.isFinite(n)) return KQ.HW_LOG_DEFAULT_MAX;
    if (KQ.HW_LOG_ALLOWED_MAX.includes(n)) return n;
    // 廃止された候補（旧300件・2000件など）が保存されていた場合は既存データが消えにくい近傍候補へ安全に移行
    if (n > 0) {
      const upper = KQ.HW_LOG_ALLOWED_MAX.find((cap) => cap >= n);
      return upper !== undefined ? upper : KQ.HW_LOG_ALLOWED_MAX[KQ.HW_LOG_ALLOWED_MAX.length - 1];
    }
    return KQ.HW_LOG_DEFAULT_MAX;
  }

  function normalizeHwRetentionDays(val) {
    const n = Number(val);
    return KQ.HW_LOG_ALLOWED_RETENTION.includes(n) ? n : 0;
  }

  function parseTimestampMs(rawMs, dateStr) {
    if (typeof rawMs === "number" && Number.isFinite(rawMs) && rawMs > 0) return Math.floor(rawMs);
    if (typeof dateStr === "string" && dateStr.trim()) {
      const parsed = Date.parse(dateStr.trim().replace(/\//g, "-").replace(" ", "T"));
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    return Date.now();
  }

  function loadHandwritingPrefs() {
    KQ.hwLogPrefs.maxItems = KQ.HW_LOG_DEFAULT_MAX;
    KQ.hwLogPrefs.retentionDays = 0;
    try {
      const raw = window.localStorage.getItem(KQ.HW_LOG_PREFS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        KQ.hwLogPrefs.maxItems = normalizeHwMaxItems(parsed.maxItems);
        KQ.hwLogPrefs.retentionDays = normalizeHwRetentionDays(parsed.retentionDays);
      }
    } catch (_) {}
  }

  function saveHandwritingPrefs() {
    try {
      window.localStorage.setItem(KQ.HW_LOG_PREFS_KEY, JSON.stringify({
        maxItems: KQ.hwLogPrefs.maxItems,
        retentionDays: KQ.hwLogPrefs.retentionDays
      }));
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
  }

  function sanitizeHandwritingEntry(raw, fallbackOutcome) {
    if (!raw || typeof raw !== "object") return null;
    // なぞり練習の1文字手書き記録（QUESTION_MAP に属さない独立エントリ）
    if (raw.source === "tracing") {
      const ch = String(raw.kanji || "");
      if (!ch) return null;
      const chars = Array.isArray(raw.chars)
        ? raw.chars.slice(0, 1).map((c) => {
            const expected = String(c.expected || ch);
            const fallbackSt = KQ.HW && KQ.HW.getStandardStrokeCount ? KQ.HW.getStandardStrokeCount(expected) : null;
            const penColor = typeof c.penColor === "string" && c.penColor ? KQ.normalizePenColor(c.penColor) : undefined;
            const item = {
              expected,
              recognized: String(c.recognized || ""),
              status: String(c.status || "exact"),
              drawnStrokes: Math.max(0, Math.floor(Number(c.drawnStrokes) || 0)),
              expectedStrokes: typeof c.expectedStrokes === "number" ? c.expectedStrokes : fallbackSt,
              ink: Array.isArray(c.ink) ? c.ink.slice(0, 40) : []
            };
            if (penColor && penColor !== "ink") item.penColor = penColor;
            return item;
          })
        : [];
      const tracingScore = Math.max(0, Math.min(100, Math.round(Number(raw.tracingScore) || 0)));
      const tracingRank = ["S", "A", "B", "C"].includes(raw.tracingRank) ? raw.tracingRank : "C";
      const outcome = raw.outcome === "correct" ? "correct" : raw.outcome === "retry" ? "retry" : (tracingScore >= 75 ? "correct" : "retry");
      const grade = Math.max(1, Math.min(6, Math.floor(Number(raw.grade) || KQ.state.studyGrade || 1)));
      const createdAt = typeof raw.createdAt === "string" ? raw.createdAt : "";
      return {
        id: typeof raw.id === "string" && raw.id ? raw.id : `hw_tr_${Date.now()}_${++KQ.hwLog.seq}`,
        questionId: typeof raw.questionId === "string" && raw.questionId ? raw.questionId : `tracing_g${grade}_${ch}`,
        source: "tracing",
        grade,
        tracingScore,
        tracingRank,
        kanji: ch,
        reading: typeof raw.reading === "string" ? raw.reading : "",
        createdAt,
        createdAtMs: parseTimestampMs(raw.createdAtMs, createdAt),
        outcome,
        strokeWarn: Boolean(raw.strokeWarn),
        protected: Boolean(raw.protected),
        mode: "handwriting",
        chars
      };
    }
    // 旧問題ID再採番等で切り離された手書き記録（他問題と混線させない）
    if (raw.source === "legacy") {
      const chars = Array.isArray(raw.chars)
        ? raw.chars.slice(0, 6).map((c) => {
            const expected = String(c.expected || "");
            const fallbackSt = KQ.HW && KQ.HW.getStandardStrokeCount ? KQ.HW.getStandardStrokeCount(expected) : null;
            const penColor = typeof c.penColor === "string" && c.penColor ? KQ.normalizePenColor(c.penColor) : undefined;
            const item = {
              expected,
              recognized: String(c.recognized || ""),
              status: String(c.status || "miss"),
              drawnStrokes: Math.max(0, Math.floor(Number(c.drawnStrokes) || 0)),
              expectedStrokes: typeof c.expectedStrokes === "number" ? c.expectedStrokes : fallbackSt,
              ink: Array.isArray(c.ink) ? c.ink.slice(0, 40) : []
            };
            if (penColor && penColor !== "ink") item.penColor = penColor;
            return item;
          })
        : [];
      const drawnKanji = chars.map((c) => c.expected).join("");
      const kanji = drawnKanji || String(raw.kanji || "");
      if (!kanji) return null;
      const grade = Math.max(1, Math.min(6, Math.floor(Number(raw.grade) || KQ.state.studyGrade || 1)));
      const outcome = raw.outcome === "correct" ? "correct" : raw.outcome === "retry" ? "retry" : (fallbackOutcome || "retry");
      const createdAt = typeof raw.createdAt === "string" ? raw.createdAt : "";
      return {
        id: typeof raw.id === "string" && raw.id ? raw.id : `hw_leg_${Date.now()}_${++KQ.hwLog.seq}`,
        questionId: typeof raw.questionId === "string" && raw.questionId ? raw.questionId : `legacy_${kanji}`,
        source: "legacy",
        grade,
        kanji,
        reading: typeof raw.reading === "string" ? raw.reading : "",
        createdAt,
        createdAtMs: parseTimestampMs(raw.createdAtMs, createdAt),
        outcome,
        strokeWarn: Boolean(raw.strokeWarn),
        protected: Boolean(raw.protected),
        mode: raw.mode === "handwriting" ? "handwriting" : "paper",
        chars
      };
    }
    const chars = Array.isArray(raw.chars)
      ? raw.chars.slice(0, 6).map((c) => {
          const expected = String(c.expected || "");
          const fallbackSt = KQ.HW && KQ.HW.getStandardStrokeCount ? KQ.HW.getStandardStrokeCount(expected) : null;
          const penColor = typeof c.penColor === "string" && c.penColor ? KQ.normalizePenColor(c.penColor) : undefined;
          const item = {
            expected,
            recognized: String(c.recognized || ""),
            status: String(c.status || "miss"),
            drawnStrokes: Math.max(0, Math.floor(Number(c.drawnStrokes) || 0)),
            expectedStrokes: typeof c.expectedStrokes === "number" ? c.expectedStrokes : fallbackSt,
            ink: Array.isArray(c.ink) ? c.ink.slice(0, 40) : []
          };
          if (penColor && penColor !== "ink") item.penColor = penColor;
          return item;
        })
      : [];
    const drawnKanji = chars.map((c) => c.expected).join("");
    const outcome = raw.outcome === "correct" ? "correct" : raw.outcome === "retry" ? "retry" : (fallbackOutcome || "retry");
    const strokeWarn = Boolean(raw.strokeWarn || (outcome === "correct" && chars.some((c) => c.status === "stroke_mismatch")));
    const createdAt = typeof raw.createdAt === "string" ? raw.createdAt : "";
    let q = KQ.QUESTION_MAP.get(raw.questionId) || null;
    // 問題差し替え等で ID と実際に書いた漢字が食い違っている場合は自動再マッピングまたは legacy 切り離し
    if (!q || (drawnKanji && drawnKanji !== q.kanji)) {
      const targetKanji = drawnKanji || String(raw.kanji || "");
      const guessGrade = Number(raw.grade) || (raw.questionId ? KQ.getQuestionGrade(raw.questionId) : KQ.state.studyGrade);
      const gradePack = KQ.GRADE_PACKS[guessGrade] || null;
      const pickMatch = (list) => {
        if (!targetKanji || !Array.isArray(list)) return null;
        const cands = list.filter((cand) => cand.kanji === targetKanji);
        if (cands.length === 0) return null;
        if (raw.reading) {
          const byRead = cands.find((cand) => cand.reading === raw.reading);
          if (byRead) return byRead;
        }
        return cands[0];
      };
      const remappedQ = (gradePack ? pickMatch(gradePack.questions) : null) || pickMatch(KQ.ALL_QUESTIONS);
      if (remappedQ) {
        q = remappedQ;
      } else {
        if (!targetKanji) return null;
        const safeGrade = Math.max(1, Math.min(6, Math.floor(guessGrade || KQ.state.studyGrade || 1)));
        const legacyId = String(raw.questionId || targetKanji).startsWith("legacy_")
          ? String(raw.questionId || targetKanji)
          : `legacy_${String(raw.questionId || targetKanji)}`;
        return {
          id: typeof raw.id === "string" && raw.id ? raw.id : `hw_leg_${Date.now()}_${++KQ.hwLog.seq}`,
          questionId: legacyId,
          source: "legacy",
          grade: safeGrade,
          kanji: targetKanji,
          reading: typeof raw.reading === "string" ? raw.reading : "",
          createdAt,
          createdAtMs: parseTimestampMs(raw.createdAtMs, createdAt),
          outcome,
          strokeWarn,
          protected: Boolean(raw.protected),
          mode: raw.mode === "handwriting" ? "handwriting" : "paper",
          chars
        };
      }
    }
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : `hw_${Date.now()}_${++KQ.hwLog.seq}`,
      questionId: q.id,
      kanji: q.kanji,
      reading: q.reading,
      createdAt,
      createdAtMs: parseTimestampMs(raw.createdAtMs, createdAt),
      outcome,
      strokeWarn,
      protected: Boolean(raw.protected),
      mode: raw.mode === "handwriting" ? "handwriting" : "paper",
      chars
    };
  }

  // 保護中の記録を守りつつ、通常記録のみに保存期間・最大件数上限を適用した結果（非破壊）を計算する
  function computeHandwritingPruneResult(sourceList, nextMaxItems, nextRetentionDays, nowMs) {
    const now = typeof nowMs === "number" ? nowMs : Date.now();
    const maxCap = normalizeHwMaxItems(nextMaxItems);
    const retDays = normalizeHwRetentionDays(nextRetentionDays);
    const cutoff = retDays > 0 ? now - retDays * 24 * 60 * 60 * 1000 : 0;

    let protectedCount = 0;
    let normalCount = 0;
    let removedExpired = 0;
    let removedOverflow = 0;
    let keptNormal = 0;
    const kept = [];

    for (let i = 0; i < sourceList.length; i++) {
      const item = sourceList[i];
      if (!item) continue;
      if (item.protected) {
        // 保護された記録は保存件数0・上限超過・保存期間超過のいずれでも自動削除しない
        protectedCount += 1;
        kept.push(item);
        continue;
      }
      normalCount += 1;
      if (retDays > 0 && (item.createdAtMs || 0) < cutoff) {
        removedExpired += 1;
        continue;
      }
      if (keptNormal >= maxCap) {
        removedOverflow += 1;
        continue;
      }
      keptNormal += 1;
      kept.push(item);
    }

    return {
      kept,
      currentCount: sourceList.length,
      protectedCount,
      normalCount,
      removedExpired,
      removedOverflow,
      totalRemoved: removedExpired + removedOverflow,
      remainingCount: kept.length
    };
  }

  // 指定した保存件数・保存期間へ変更した場合に削除される既存データ件数を事前試算する（配列は変更しない）
  function previewHandwritingPrune(nextMaxItems, nextRetentionDays, nowMs) {
    const res = computeHandwritingPruneResult(KQ.hwLog.history, nextMaxItems, nextRetentionDays, nowMs);
    return {
      currentCount: res.currentCount,
      protectedCount: res.protectedCount,
      normalCount: res.normalCount,
      removedExpired: res.removedExpired,
      removedOverflow: res.removedOverflow,
      totalRemoved: res.totalRemoved,
      remainingCount: res.remainingCount
    };
  }

  // 設定された保存期間・最大件数を超過した古い記録を自動削除する（保護中の記録は対象外）
  function pruneHandwritingHistory(nowMs, shouldSave) {
    const res = computeHandwritingPruneResult(KQ.hwLog.history, KQ.hwLogPrefs.maxItems, KQ.hwLogPrefs.retentionDays, nowMs);
    KQ.hwLog.history = res.kept;
    if (shouldSave && res.totalRemoved > 0) {
      saveHandwritingHistory();
    }
    return {
      removedExpired: res.removedExpired,
      removedOverflow: res.removedOverflow,
      totalRemoved: res.totalRemoved,
      protectedCount: res.protectedCount
    };
  }

  function loadHandwritingHistory() {
    KQ.hwLog.history = [];
    try {
      const rawNew = window.localStorage.getItem(KQ.HW_LOG_STORAGE_KEY);
      if (rawNew) {
        const parsed = JSON.parse(rawNew);
        if (Array.isArray(parsed)) {
          KQ.hwLog.history = parsed.map((e) => sanitizeHandwritingEntry(e, "retry")).filter(Boolean);
        }
      } else {
        // 旧 v1.4.0 のまちがい記録キーから自動マイグレーション
        const rawOld = window.localStorage.getItem(KQ.MISTAKE_STORAGE_KEY);
        if (rawOld) {
          const parsedOld = JSON.parse(rawOld);
          if (Array.isArray(parsedOld)) {
            KQ.hwLog.history = parsedOld.map((e) => sanitizeHandwritingEntry(e, "retry")).filter(Boolean);
            saveHandwritingHistory();
          }
        }
      }
    } catch (_) {}
    pruneHandwritingHistory(Date.now(), true);
  }

  function saveHandwritingHistory() {
    // 保護中データは常に保持し、通常データのみ保存上限件数内に収める
    const res = computeHandwritingPruneResult(KQ.hwLog.history, KQ.hwLogPrefs.maxItems, 0, Date.now());
    KQ.hwLog.history = res.kept;
    try {
      window.localStorage.setItem(KQ.HW_LOG_STORAGE_KEY, JSON.stringify(KQ.hwLog.history));
    } catch (_) {
      // 容量不足時は保護データを残しつつ通常記録を半減して再保存
      try {
        const normalLimit = Math.max(10, Math.floor(res.normalCount / 2));
        let keptNormal = 0;
        KQ.hwLog.history = KQ.hwLog.history.filter((item) => {
          if (item.protected) return true;
          if (keptNormal < normalLimit) {
            keptNormal += 1;
            return true;
          }
          return false;
        });
        window.localStorage.setItem(KQ.HW_LOG_STORAGE_KEY, JSON.stringify(KQ.hwLog.history));
      } catch (__) {}
    }
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("handwriting");
  }

  function recordHandwritingEntry(question, mode, hwItems, outcome, strokeWarn, customNowMs) {
    if (!question) return null;
    // 「保存しない（0件）」設定時は新規記録を作成・保存しない（既存の保護データのみ保持）
    if (normalizeHwMaxItems(KQ.hwLogPrefs.maxItems) === 0) return null;
    const nowMs = typeof customNowMs === "number" ? customNowMs : Date.now();
    const chars = Array.isArray(hwItems)
      ? hwItems.map((it) => {
          const usedColor = KQ.normalizePenColor(it.penColor || KQ.state.penColor);
          const item = {
            expected: it.expected,
            recognized: it.recognized || "",
            status: it.status || "miss",
            drawnStrokes: it.drawnStrokes || 0,
            expectedStrokes:
              typeof it.expectedStrokes === "number"
                ? it.expectedStrokes
                : (KQ.HW && KQ.HW.getStandardStrokeCount ? KQ.HW.getStandardStrokeCount(it.expected) : null),
            ink: Array.isArray(it.compactInk)
              ? it.compactInk
              : compressStrokesForLog(it.strokes || [], it.logicalSize || 200, { penStyle: it.penStyle || KQ.state.penStyle })
          };
          if (usedColor && usedColor !== "ink") item.penColor = usedColor;
          return item;
        })
      : [];
    const entry = {
      id: `hw_${nowMs}_${++KQ.hwLog.seq}`,
      questionId: question.id,
      kanji: question.kanji,
      reading: question.reading,
      createdAt: KQ.formatDateTime(new Date(nowMs)),
      createdAtMs: nowMs,
      outcome: outcome === "correct" ? "correct" : "retry",
      strokeWarn: Boolean(strokeWarn),
      protected: false,
      mode: mode === "handwriting" ? "handwriting" : "paper",
      chars
    };
    KQ.hwLog.history.unshift(entry);
    pruneHandwritingHistory(nowMs, false);
    saveHandwritingHistory();
    return entry;
  }

  // なぞり練習で書いた1文字を手書き記録へ軽量SVG圧縮して保存
  function recordTracingHandwritingEntry(ch, strokes, logicalSize, res, penStyle, penColor, customNowMs) {
    if (!ch || !res) return null;
    if (normalizeHwMaxItems(KQ.hwLogPrefs.maxItems) === 0) return null;
    const nowMs = typeof customNowMs === "number" ? customNowMs : Date.now();
    const pack = KQ.getActiveGradePack();
    const grade = pack ? pack.grade : (KQ.state.studyGrade || 1);
    const sampleQ = pack && Array.isArray(pack.questions)
      ? pack.questions.find((q) => q.kanji && q.kanji.includes(ch))
      : null;
    const score = Math.max(0, Math.min(100, Math.round(Number(res.score) || 0)));
    const rank = ["S", "A", "B", "C"].includes(res.rank) ? res.rank : "C";
    const outcome = score >= 75 ? "correct" : "retry";
    const strokeWarn = Boolean(res.expectedStrokes !== null && res.expectedStrokes !== undefined && !res.strokeMatch);
    const status = score >= 75 ? (strokeWarn ? "stroke_mismatch" : "exact") : "close";
    const usedColor = KQ.normalizePenColor(penColor || KQ.state.penColor);
    const charObj = {
      expected: ch,
      recognized: `${score}% (${rank})`,
      status,
      drawnStrokes: Math.max(0, Math.floor(Number(res.drawnStrokes) || 0)),
      expectedStrokes: typeof res.expectedStrokes === "number" ? res.expectedStrokes : null,
      ink: compressStrokesForLog(strokes || [], logicalSize || 240, { penStyle: penStyle || KQ.state.penStyle })
    };
    if (usedColor && usedColor !== "ink") charObj.penColor = usedColor;
    const entry = {
      id: `hw_tr_${nowMs}_${++KQ.hwLog.seq}`,
      questionId: `tracing_g${grade}_${ch}`,
      source: "tracing",
      grade,
      tracingScore: score,
      tracingRank: rank,
      kanji: ch,
      reading: sampleQ ? `${sampleQ.kanji}（${sampleQ.reading}）` : "",
      createdAt: KQ.formatDateTime(new Date(nowMs)),
      createdAtMs: nowMs,
      outcome,
      strokeWarn,
      protected: false,
      mode: "handwriting",
      chars: [charObj]
    };
    KQ.hwLog.history.unshift(entry);
    pruneHandwritingHistory(nowMs, false);
    saveHandwritingHistory();
    return entry;
  }

  function updateHandwritingEntryOutcome(entryId, nextOutcome, nextStrokeWarn) {
    if (!entryId) return null;
    const target = KQ.hwLog.history.find((m) => m.id === entryId);
    if (!target) return null;
    target.outcome = nextOutcome === "correct" ? "correct" : "retry";
    target.strokeWarn = Boolean(nextStrokeWarn);
    saveHandwritingHistory();
    return target;
  }

  function getProtectedHandwritingCount() {
    return KQ.hwLog.history.reduce((acc, m) => acc + (m && m.protected ? 1 : 0), 0);
  }

  function setHandwritingEntryProtected(entryId, nextProtected, opts) {
    if (!entryId) return { ok: false, protected: false, removedAfterUnprotect: false };
    const target = KQ.hwLog.history.find((m) => m.id === entryId);
    if (!target) return { ok: false, protected: false, removedAfterUnprotect: false };
    const nextVal = Boolean(nextProtected);
    if (target.protected === nextVal) {
      return { ok: true, protected: target.protected, removedAfterUnprotect: false };
    }
    // 保護解除時：現在の保存設定（0件・上限超過・保存期間切れ）により自動削除対象になる場合は事前確認する
    if (!nextVal && !(opts && opts.skipConfirm)) {
      const simulated = KQ.hwLog.history.map((m) => (m.id === entryId ? { ...m, protected: false } : m));
      const simRes = computeHandwritingPruneResult(simulated, KQ.hwLogPrefs.maxItems, KQ.hwLogPrefs.retentionDays, Date.now());
      const willBeDeleted = !simRes.kept.some((m) => m.id === entryId);
      if (willBeDeleted) {
        const msg = KQ.hwLogPrefs.maxItems === 0
          ? KQ.formatForGrade("いまは「{保存|ほぞん}しない」{設定|せってい}のため、{保護|ほご}を{解除|かいじょ}するとこの{記録|きろく}はけされます。{保護|ほご}を{解除|かいじょ}しますか？")
          : KQ.formatForGrade("{保存|ほぞん}じょうげんや{期間|きかん}をこえているため、{保護|ほご}を{解除|かいじょ}するとこの{記録|きろく}は{自動|じどう}でけされます。{保護|ほご}を{解除|かいじょ}しますか？");
        if (!window.confirm(msg)) {
          return { ok: false, protected: true, cancelled: true, removedAfterUnprotect: false };
        }
      }
    }

    target.protected = nextVal;
    let removedAfterUnprotect = false;
    if (!nextVal) {
      const pruneRes = pruneHandwritingHistory(Date.now(), false);
      if (pruneRes.totalRemoved > 0 && !KQ.hwLog.history.some((m) => m.id === entryId)) {
        removedAfterUnprotect = true;
      }
    }
    saveHandwritingHistory();
    syncHandwritingPrefsUI();
    if (KQ.state.zoomHwEntryId === entryId) {
      if (removedAfterUnprotect) {
        KQ.closeHwZoomModal({ silent: true });
      } else {
        KQ.updateHwZoomProtectAndDeleteUI(target);
      }
    }
    if (KQ.el.manageModal && !KQ.el.manageModal.classList.contains("hidden")) {
      KQ.renderModal();
    }
    if (!(opts && opts.silent)) {
      if (nextVal) KQ.sfx.modalOpen();
      else KQ.sfx.modalClose();
    }
    return { ok: true, protected: nextVal, removedAfterUnprotect };
  }

  function toggleHandwritingProtected(entryId, opts) {
    const target = KQ.hwLog.history.find((m) => m.id === entryId);
    if (!target) return { ok: false, protected: false, removedAfterUnprotect: false };
    return setHandwritingEntryProtected(entryId, !target.protected, opts);
  }

  function clearHandwritingHistory(options) {
    const keepProtected = Boolean(options && options.keepProtected);
    const beforeCount = KQ.hwLog.history.length;
    if (keepProtected) {
      KQ.hwLog.history = KQ.hwLog.history.filter((m) => Boolean(m && m.protected));
    } else {
      KQ.hwLog.history = [];
    }
    const removedCount = beforeCount - KQ.hwLog.history.length;
    const remainingProtected = getProtectedHandwritingCount();
    saveHandwritingHistory();
    syncHandwritingPrefsUI();
    if (KQ.state.zoomHwEntryId && !KQ.hwLog.history.some((m) => m.id === KQ.state.zoomHwEntryId)) {
      KQ.closeHwZoomModal({ silent: true });
    }
    if (KQ.el.manageModal && !KQ.el.manageModal.classList.contains("hidden")) {
      KQ.renderModal();
    }
    return { removedCount, remainingProtected };
  }

  function removeHandwritingEntry(entryId, opts) {
    if (!entryId) return false;
    const target = KQ.hwLog.history.find((m) => m.id === entryId);
    if (!target) return false;
    if (target.protected && !(opts && opts.force)) return false;
    const before = KQ.hwLog.history.length;
    KQ.hwLog.history = KQ.hwLog.history.filter((m) => m.id !== entryId);
    if (KQ.hwLog.history.length !== before) {
      saveHandwritingHistory();
      return true;
    }
    return false;
  }

  function findHandwritingEntryById(entryId) {
    if (!entryId) return null;
    const found = KQ.hwLog.history.find((m) => m.id === entryId);
    if (found) return found;
    // リザルト画面直後など上限整理済みのスナップショットからもフォールバック探索
    const fromResult = (KQ.state.results || []).find((r) => r && r.mistakeEntry && r.mistakeEntry.id === entryId);
    return fromResult ? fromResult.mistakeEntry : null;
  }

  function getRecentHandwritingForQuestion(questionId, limit, filterOutcome) {
    const maxN = typeof limit === "number" && limit > 0 ? limit : KQ.HW_INLINE_HISTORY_LIMIT;
    const q = KQ.QUESTION_MAP.get(questionId) || null;
    const out = [];
    for (let i = 0; i < KQ.hwLog.history.length; i++) {
      const m = KQ.hwLog.history[i];
      if (
        m.source !== "tracing" &&
        m.source !== "legacy" &&
        m.questionId === questionId &&
        m.mode === "handwriting" &&
        Array.isArray(m.chars) &&
        m.chars.length > 0 &&
        (!q || m.chars.map((c) => c.expected).join("") === q.kanji) &&
        (!filterOutcome || m.outcome === filterOutcome)
      ) {
        out.push(m);
        if (out.length >= maxN) break;
      }
    }
    return out;
  }

  function getLatestHandwritingForQuestion(questionId, filterOutcome) {
    const list = getRecentHandwritingForQuestion(questionId, 1, filterOutcome);
    return list.length > 0 ? list[0] : null;
  }

  function getOutcomeBadgeMeta(entry) {
    if (entry && entry.source === "tracing") {
      const score = Math.max(0, Math.min(100, Math.round(Number(entry.tracingScore) || 0)));
      const rank = entry.tracingRank || "C";
      const isOk = score >= 75;
      return {
        cls: isOk ? (entry.strokeWarn ? "is-warn" : "is-ok") : "is-miss",
        label: `✨ ${score}% (${rank})`
      };
    }
    const isOk = entry && entry.outcome === "correct";
    const isWarn = Boolean(isOk && entry.strokeWarn);
    return {
      cls: isOk ? (isWarn ? "is-warn" : "is-ok") : "is-miss",
      label: isOk
        ? (isWarn ? KQ.formatForGrade("⚠️ {画数|かくすう}ちがい") : KQ.formatForGrade("⭕ {正解|せいかい}"))
        : "🔁 まちがえた"
    };
  }

  // 誰でも手書き記録を1件ずつ安全に削除できるハンドラ（保護中の記録は削除不可）
  function confirmAndDeleteHandwritingEntry(entryId) {
    if (!entryId) return false;
    const target = KQ.hwLog.history.find((m) => m.id === entryId);
    if (!target) return false;
    if (target.protected) {
      KQ.sfx.retry();
      if (typeof window.alert === "function") {
        window.alert(KQ.formatForGrade("🔒 この{記録|きろく}は{保護中|ほごちゅう}のためけせません。さきに「{保護中|ほごちゅう}」をおして{保護|ほご}を{解除|かいじょ}してね。"));
      }
      return false;
    }
    if (!window.confirm(KQ.formatForGrade("この{手書|てが}き{記録|きろく}を1{件|けん}だけけしますか？"))) {
      return false;
    }
    const deleted = removeHandwritingEntry(entryId);
    if (!deleted) return false;
    syncHandwritingPrefsUI();
    if (KQ.state.zoomHwEntryId === entryId) {
      KQ.closeHwZoomModal({ silent: true });
    }
    if (KQ.el.manageModal && !KQ.el.manageModal.classList.contains("hidden")) {
      KQ.renderModal();
    }
    KQ.sfx.modalClose();
    return true;
  }

  function getHandwritingStorageStats() {
    let hwBytes = 0;
    let totalBytes = 0;
    try {
      hwBytes = KQ.measureUtf8Bytes(JSON.stringify(KQ.hwLog.history));
    } catch (_) {}
    const allKeys = [
      KQ.STORAGE_KEY,
      KQ.GRADE_STORAGE_KEY,
      KQ.SHEETS_STORAGE_KEY,
      KQ.MODE_STORAGE_KEY,
      KQ.FONT_STORAGE_KEY,
      KQ.SOUND_STORAGE_KEY,
      KQ.SFX_VOLUME_STORAGE_KEY,
      KQ.PENCIL_SOUND_STORAGE_KEY,
      KQ.PENCIL_VOLUME_STORAGE_KEY,
      KQ.PEN_STYLE_STORAGE_KEY,
      KQ.PEN_COLOR_STORAGE_KEY,
      KQ.PEN_EFFECT_STORAGE_KEY,
      KQ.TRACING_SCORES_STORAGE_KEY,
      KQ.TRACING_GALLERY_STORAGE_KEY,
      KQ.STUDY_TIME_STORAGE_KEY,
      KQ.COMBO_STORAGE_KEY,
      KQ.SHEET_SYNC_STORAGE_KEY,
      KQ.PARENT_AUTH_STORAGE_KEY,
      KQ.HW_LOG_STORAGE_KEY,
      KQ.HW_LOG_PREFS_KEY
    ];
    allKeys.forEach((k) => {
      try {
        const v = window.localStorage.getItem(k);
        if (v) totalBytes += KQ.measureUtf8Bytes(v);
      } catch (_) {}
    });
    if (totalBytes < hwBytes) totalBytes = hwBytes;
    const estimatedMaxBytes = KQ.hwLogPrefs.maxItems * KQ.HW_ESTIMATED_BYTES_PER_ITEM;
    const usedPct = Math.min(100, Math.round((totalBytes / KQ.STORAGE_QUOTA_BYTES) * 1000) / 10);
    const estPct = Math.min(100, Math.round((estimatedMaxBytes / KQ.STORAGE_QUOTA_BYTES) * 100));
    const protectedCount = getProtectedHandwritingCount();
    const normalCount = Math.max(0, KQ.hwLog.history.length - protectedCount);
    return {
      count: KQ.hwLog.history.length,
      protectedCount,
      normalCount,
      maxItems: KQ.hwLogPrefs.maxItems,
      retentionDays: KQ.hwLogPrefs.retentionDays,
      hwBytes,
      totalBytes,
      estimatedMaxBytes,
      quotaBytes: KQ.STORAGE_QUOTA_BYTES,
      usedPct,
      estPct
    };
  }

  function syncHandwritingPrefsUI() {
    const stats = getHandwritingStorageStats();
    const isDisabled = stats.maxItems === 0;
    const protTag = stats.protectedCount > 0 ? `・うち保護 ${stats.protectedCount}件` : "";
    if (KQ.el.hwLogStatusPill) {
      KQ.el.hwLogStatusPill.classList.toggle("is-ok", (!isDisabled && stats.count > 0) || stats.protectedCount > 0);
      KQ.el.hwLogStatusPill.textContent = isDisabled
        ? (stats.protectedCount > 0 ? `⏸️ 保存しない（保護 ${stats.protectedCount}件保持中）` : "⏸️ 保存しない（0件）")
        : `保存中 ${stats.count}件（${KQ.formatByteSize(stats.hwBytes)}）`;
    }
    if (KQ.el.hwStorageDetail) {
      KQ.el.hwStorageDetail.textContent = `手書き記録：${KQ.formatByteSize(stats.hwBytes)}（${stats.count}件${protTag}）／ アプリ全体：${KQ.formatByteSize(stats.totalBytes)}`;
    }
    if (KQ.el.hwStoragePct) {
      KQ.el.hwStoragePct.textContent = `${stats.usedPct}% / 5 MB`;
    }
    if (KQ.el.hwStorageBar) {
      const barWidth = stats.totalBytes > 0 ? Math.max(2, Math.min(100, stats.usedPct)) : 0;
      KQ.el.hwStorageBar.style.width = `${barWidth}%`;
      KQ.el.hwStorageBar.classList.toggle("is-warn", stats.usedPct >= 50 && stats.usedPct < 80);
      KQ.el.hwStorageBar.classList.toggle("is-danger", stats.usedPct >= 80);
    }
    if (KQ.el.hwStorageEstimate) {
      if (isDisabled) {
        KQ.el.hwStorageEstimate.textContent = stats.protectedCount > 0
          ? `新規の手書き記録は保存しません（保護中の ${stats.protectedCount}件は解除するまで保持されます）`
          : "手書き記録を保存しない設定です（問題をといても手書きデータは記録されません）";
      } else {
        const retLabel = stats.retentionDays > 0 ? `・${stats.retentionDays}日超を自動削除` : "・保存期間は無期限";
        KQ.el.hwStorageEstimate.textContent =
          `上限 ${stats.maxItems.toLocaleString()}件 の場合の目安容量：${KQ.formatByteSize(stats.estimatedMaxBytes)}（5 MB 上限の約 ${stats.estPct}%${retLabel}）`;
      }
    }
    if (KQ.el.hwMaxItemsSelect) {
      KQ.el.hwMaxItemsSelect.value = String(stats.maxItems);
    }
    if (KQ.el.hwRetentionDaysSelect) {
      KQ.el.hwRetentionDaysSelect.value = String(stats.retentionDays);
      KQ.el.hwRetentionDaysSelect.disabled = isDisabled;
    }
  }

  function setHandwritingLogPrefs(nextPrefs) {
    if (nextPrefs && typeof nextPrefs === "object") {
      if (nextPrefs.maxItems !== undefined) {
        KQ.hwLogPrefs.maxItems = normalizeHwMaxItems(nextPrefs.maxItems);
      }
      if (nextPrefs.retentionDays !== undefined) {
        KQ.hwLogPrefs.retentionDays = normalizeHwRetentionDays(nextPrefs.retentionDays);
      }
    }
    saveHandwritingPrefs();
    const res = pruneHandwritingHistory(Date.now(), true);
    syncHandwritingPrefsUI();
    if (KQ.el.manageModal && !KQ.el.manageModal.classList.contains("hidden")) KQ.renderModal();
    return res;
  }

  let svgRainbowSeq = 0;

  function renderCompactInkSvg(ink, penColor) {
    if (!Array.isArray(ink) || ink.length === 0) {
      return `<span class="mistake-ink-empty">${KQ.escapeHtml(KQ.formatForGrade("{未記入|みきにゅう}"))}</span>`;
    }
    const colorId = typeof penColor === "string" && penColor ? KQ.normalizePenColor(penColor) : "ink";
    const colorOpt = (KQ.PEN_COLOR_OPTIONS || []).find((o) => o.id === colorId) || null;
    const isRainbow = Boolean(colorOpt && colorOpt.isRainbow);
    let gradDef = "";
    let penStroke = "#182032";
    let brushFill = "#141821";
    if (isRainbow) {
      const gradId = `kq_rb_${++svgRainbowSeq}`;
      gradDef = `<defs><linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">` +
        `<stop offset="0%" stop-color="#ff3b6b"/>` +
        `<stop offset="17%" stop-color="#ff7a1a"/>` +
        `<stop offset="33%" stop-color="#f5b800"/>` +
        `<stop offset="50%" stop-color="#22c55e"/>` +
        `<stop offset="67%" stop-color="#0ea5e9"/>` +
        `<stop offset="83%" stop-color="#6366f1"/>` +
        `<stop offset="100%" stop-color="#a855f7"/>` +
        `</linearGradient></defs>`;
      penStroke = `url(#${gradId})`;
      brushFill = `url(#${gradId})`;
    } else if (colorOpt) {
      penStroke = colorOpt.penColor || penStroke;
      brushFill = colorOpt.brushColor || brushFill;
    }

    const parts = [];
    for (let i = 0; i < ink.length; i++) {
      const s = ink[i];
      if (!Array.isArray(s) || !Array.isArray(s[0]) || !Array.isArray(s[1]) || s[0].length === 0) continue;
      const xs = s[0], ys = s[1];
      const ws = Array.isArray(s[2]) && s[2].length === xs.length ? s[2] : null;
      if (ws) {
        // 筆モード（可変幅ポリゴンで止め・ハネ・払いを履歴SVGでも再現）
        if (xs.length === 1) {
          const r = Math.max(1.0, Math.min(4.2, ws[0] * 0.23));
          parts.push(`<ellipse cx="${xs[0]}" cy="${ys[0]}" rx="${(r * 1.15).toFixed(2)}" ry="${(r * 0.85).toFixed(2)}" transform="rotate(24 ${xs[0]} ${ys[0]})" fill="${brushFill}"/>`);
        } else {
          const radii = ws.map((w) => Math.max(0.30, Math.min(4.0, w * 0.22)));
          const left = [];
          const right = [];
          for (let j = 0; j < xs.length; j++) {
            const pPrev = j > 0 ? j - 1 : 0;
            const pNext = j < xs.length - 1 ? j + 1 : xs.length - 1;
            const dx = xs[pNext] - xs[pPrev];
            const dy = ys[pNext] - ys[pPrev];
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len;
            const ny = dx / len;
            const r = radii[j];
            left.push(`${(xs[j] + nx * r).toFixed(1)} ${(ys[j] + ny * r).toFixed(1)}`);
            right.push(`${(xs[j] - nx * r).toFixed(1)} ${(ys[j] - ny * r).toFixed(1)}`);
          }
          const d = `M${left[0]} L${left.slice(1).join(" L")} L${right.reverse().join(" L")} Z`;
          parts.push(`<path d="${d}" fill="${brushFill}"/>`);
          if (ws[0] >= 9) {
            parts.push(`<circle cx="${xs[0]}" cy="${ys[0]}" r="${radii[0].toFixed(2)}" fill="${brushFill}"/>`);
          }
          const lastIdx = xs.length - 1;
          if (ws[lastIdx] >= 10) {
            parts.push(`<circle cx="${xs[lastIdx]}" cy="${ys[lastIdx]}" r="${radii[lastIdx].toFixed(2)}" fill="${brushFill}"/>`);
          }
        }
      } else if (xs.length === 1) {
        parts.push(`<circle cx="${xs[0]}" cy="${ys[0]}" r="2.7" fill="${penStroke}"/>`);
      } else {
        let d = `M${xs[0]} ${ys[0]}`;
        for (let j = 1; j < xs.length; j++) d += ` L${xs[j]} ${ys[j]}`;
        parts.push(`<path d="${d}" fill="none" stroke="${penStroke}" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
    }
    return `
      <svg class="mistake-ink-svg" viewBox="0 0 100 100" aria-hidden="true">
        ${gradDef}
        <line x1="50" y1="6" x2="50" y2="94" stroke="rgba(31,138,112,0.22)" stroke-width="1" stroke-dasharray="3 3"/>
        <line x1="6" y1="50" x2="94" y2="50" stroke="rgba(31,138,112,0.22)" stroke-width="1" stroke-dasharray="3 3"/>
        ${parts.join("")}
      </svg>
    `;
  }

  // 問題回答画面と同じ「お手本（せいかい）」vs「あなたが書いた字」の2ペイン対比HTMLを生成（左右同高で段ズレゼロ・クリック拡大対応）
  function buildMistakeCompareHtml(entry, showRef, opts) {
    if (!entry || entry.mode !== "handwriting" || !Array.isArray(entry.chars) || entry.chars.length === 0) {
      return "";
    }
    const zoomable = !(opts && opts.zoomable === false) && Boolean(entry.id);
    const isLong = entry.chars.length >= 3;
    const refTitle = KQ.formatForGrade("お{手本|てほん}（{正解|せいかい}）");
    const drawnTitle = KQ.formatForGrade("あなたが{書|か}いた{字|じ}") + (zoomable ? " 🔍" : "");
    const zoomTitleAttr = KQ.escapeHtml(KQ.formatForGrade("クリックで{拡大|かくだい}して{見|み}る"));
    const strokeUnit = KQ.formatForGrade("{画|かく}");

    const refPaneHtml = showRef
      ? `
        <div class="mistake-pane is-ref">
          <span class="mistake-pane-title">${KQ.escapeHtml(refTitle)}</span>
          <div class="mistake-pane-cells">
            ${entry.chars.map((c) => {
              const stNum =
                typeof c.expectedStrokes === "number"
                  ? c.expectedStrokes
                  : (KQ.HW && KQ.HW.getStandardStrokeCount ? KQ.HW.getStandardStrokeCount(c.expected) : null);
              const badgeHtml =
                stNum !== null
                  ? `<span class="mistake-sub-badge ${c.status === "stroke_mismatch" ? "is-stroke-alert" : "is-stroke"}">${stNum}${strokeUnit}</span>`
                  : `<span class="mistake-sub-badge is-spacer" aria-hidden="true">-</span>`;
              return `
                <div class="mistake-char-col">
                  <div class="mistake-ref-box"><span class="mistake-ref-char">${KQ.escapeHtml(c.expected)}</span></div>
                  ${badgeHtml}
                </div>
              `;
            }).join("")}
          </div>
        </div>
      `
      : "";

    const drawnPaneHtml = `
      <div class="mistake-pane is-drawn">
        <span class="mistake-pane-title">${KQ.escapeHtml(drawnTitle)}</span>
        <div class="mistake-pane-cells">
          ${entry.chars.map((c) => {
            const stCls = c.status === "stroke_mismatch" ? "is-stroke-mismatch" : `is-${c.status || "miss"}`;
            const recText =
              c.status === "empty"
                ? "✏️ みきにゅう"
                : c.status === "exact"
                  ? `⭕ ${c.recognized}`
                  : c.status === "stroke_mismatch"
                    ? `△ ${c.recognized} (${c.drawnStrokes}→${c.expectedStrokes}${strokeUnit})`
                    : c.status === "close"
                      ? `△ ${c.recognized || "？"}`
                      : `❌ ${c.recognized || "？"}`;
            const boxHtml = zoomable
              ? `<button type="button" class="mistake-ink-box is-zoomable ${stCls}" data-zoom-hw-id="${KQ.escapeHtml(entry.id)}" title="${zoomTitleAttr}" aria-label="${zoomTitleAttr}">${renderCompactInkSvg(c.ink, c.penColor)}</button>`
              : `<div class="mistake-ink-box ${stCls}">${renderCompactInkSvg(c.ink, c.penColor)}</div>`;
            return `
              <div class="mistake-char-col">
                ${boxHtml}
                <span class="mistake-sub-badge ${stCls}">${KQ.escapeHtml(recText)}</span>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;

    return `
      <div class="mistake-compare-grid ${showRef ? "" : "is-single-pane"} ${isLong ? "is-long" : ""}">
        ${refPaneHtml}
        ${drawnPaneHtml}
      </div>
    `;
  }

  // ---------- PWA登録・データ書き出し/復元・Googleスプレッドシート連携 ----------
  function loadSheetSync() {
    try {
      const raw = window.localStorage.getItem(KQ.SHEET_SYNC_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      if (typeof parsed.url === "string") KQ.sheetSync.url = parsed.url.trim();
      if (typeof parsed.autoSend === "boolean") KQ.sheetSync.autoSend = parsed.autoSend;
      if (typeof parsed.lastSentAt === "string") KQ.sheetSync.lastSentAt = parsed.lastSentAt;
    } catch (_) {}
  }

  function saveSheetSync() {
    try {
      window.localStorage.setItem(KQ.SHEET_SYNC_STORAGE_KEY, JSON.stringify(KQ.sheetSync));
    } catch (_) {}
  }

  function isStandalonePwa() {
    try {
      if (window.navigator && window.navigator.standalone === true) return true;
      if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return true;
    } catch (_) {}
    return false;
  }

  function syncPwaStatusUI() {
    const standalone = isStandalonePwa();
    // iPadOS 26+ standalone PWA の上端ぼかし抑止CSSにも連動
    if (document.documentElement && document.documentElement.classList) {
      document.documentElement.classList.toggle("is-standalone-pwa", standalone);
    }
    if (KQ.el.pwaStatusPill) {
      KQ.el.pwaStatusPill.classList.toggle("is-ok", standalone);
      KQ.el.pwaStatusPill.textContent = standalone
        ? "✅ ホーム画面アプリで動作中"
        : "🌐 ブラウザで表示中";
    }
    if (KQ.el.pwaGuideText) {
      KQ.el.pwaGuideText.textContent = standalone
        ? "ホーム画面アプリとして動作しているため、全画面で使えてデータが消えにくい状態です。"
        : "iPad・iPhone では Safari の共有メニューから「ホーム画面に追加」して起動すると、全画面で使えてデータが消えにくくなります。";
    }
  }

  function syncVersionUI() {
    const shortText = `${KQ.APP_VERSION}（${KQ.APP_UPDATED_AT}）`;
    if (KQ.el.appVersionTop) KQ.el.appVersionTop.textContent = shortText;
    if (KQ.el.appVersionSettings) KQ.el.appVersionSettings.textContent = `バージョン：${shortText}`;
    if (KQ.el.changelogCurrentVersion) KQ.el.changelogCurrentVersion.textContent = `現在のバージョン：${shortText}`;
  }

  // PWAキャッシュを掃除して最新版を再読み込み（iPadホーム画面アプリでの確実な更新用）
  async function reloadLatestApp() {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      window.alert("いまオフラインです。ネットにつながってから「さいしんばんにこうしん」をおしてください。");
      return;
    }
    try {
      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => {})));
      }
      if (typeof caches !== "undefined" && caches && typeof caches.keys === "function") {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k).catch(() => {})));
      }
    } catch (_) {}
    try {
      if (window.location && typeof window.location.reload === "function") {
        window.location.reload();
      }
    } catch (_) {}
  }

  function initPwaSupport() {
    syncVersionUI();
    syncPwaStatusUI();
    try {
      if (typeof navigator !== "undefined" && navigator.storage && typeof navigator.storage.persist === "function") {
        navigator.storage.persist().catch(() => {});
      }
      if (
        !window.__KANJI_QUEST_SINGLE_HTML__ &&
        typeof navigator !== "undefined" &&
        "serviceWorker" in navigator &&
        typeof window.location === "object" &&
        (window.location.protocol === "https:" ||
          window.location.hostname === "localhost" ||
          window.location.hostname === "127.0.0.1")
      ) {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      }
    } catch (_) {}
  }

  function showSettingsFeedback(node, text, isError) {
    if (!node) return;
    node.textContent = text;
    node.classList.toggle("is-error", Boolean(isError));
    node.classList.remove("hidden");
  }

  // 全学習データ（進捗・時間・問題数・印刷履歴・設定）を1つのJSONオブジェクトにまとめる
  function buildBackupPayload() {
    flushStudyTime();
    return {
      app: "kanji-quest-g4",
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      progress: {
        solvedIds: Array.from(KQ.progress.solvedIds),
        reviewIds: Array.from(KQ.progress.reviewIds),
        pastReviewIds: Array.from(KQ.progress.pastReviewIds),
        unlearnedIds: Array.from(KQ.progress.unlearnedIds),
        kanjiWeakness: { ...KQ.progress.kanjiWeakness }
      },
      readingProgress: {
        solvedIds: Array.from(KQ.readingProgress.solvedIds),
        reviewIds: Array.from(KQ.readingProgress.reviewIds)
      },
      tracingScores: KQ.tracingStore && KQ.tracingStore.scores ? { ...KQ.tracingStore.scores } : {},
      handwritingHistory: KQ.hwLog.history.slice(),
      handwritingPrefs: { ...KQ.hwLogPrefs },
      parentAuth: {
        pinHash: KQ.parentAuth.pinHash,
        recoveryEmailHash: KQ.parentAuth.recoveryEmailHash,
        recoveryEmailMask: KQ.parentAuth.recoveryEmailMask
      },
      mistakeHistory: KQ.hwLog.history.filter((e) => e.outcome === "retry").slice(0, 60),
      studyLog: {
        version: 2,
        totalSec: KQ.studyLog.totalSec,
        daily: { ...KQ.studyLog.daily },
        byHour: KQ.studyLog.byHour.slice(0, 24),
        byCourse: { ...KQ.studyLog.byCourse },
        totalSolved: KQ.studyLog.totalSolved,
        dailySolved: { ...KQ.studyLog.dailySolved },
        byHourSolved: KQ.studyLog.byHourSolved.slice(0, 24),
        byCourseSolved: { ...KQ.studyLog.byCourseSolved },
        sessions: KQ.studyLog.sessions.slice(0, 300).map((s) => ({ ...s }))
      },
      comboStore: {
        currentCombo: KQ.comboStore.currentCombo,
        bestCombo: KQ.comboStore.bestCombo,
        recentKanji: KQ.comboStore.recentKanji.slice(-KQ.COMBO_RECENT_WINDOW)
      },
      sheetStore: {
        nextSeq: KQ.sheetStore.nextSeq,
        sheets: KQ.sheetStore.sheets.map((s) => ({ ...s, questionIds: (s.questionIds || []).slice() }))
      },
      prefs: {
        inputMode: KQ.state.inputMode,
        penStyle: KQ.state.penStyle,
        penColor: KQ.state.penColor,
        penEffect: KQ.state.penEffect,
        readingInputMode: KQ.state.readingInputMode,
        kanjiFontId: KQ.state.kanjiFontId,
        soundEnabled: KQ.state.soundEnabled,
        sfxVolumeLevel: KQ.state.sfxVolumeLevel,
        pencilSoundEnabled: KQ.state.pencilSoundEnabled,
        pencilVolumeLevel: KQ.state.pencilVolumeLevel,
        studyGrade: KQ.state.studyGrade
      }
    };
  }

  // バックアップJSONを検証し、端末データへ安全に復元する
  function applyBackupPayload(rawPayload) {
    const data = typeof rawPayload === "string" ? JSON.parse(rawPayload) : rawPayload;
    if (!data || typeof data !== "object" || data.app !== "kanji-quest-g4" || !data.progress) {
      throw new Error("漢字クエストのバックアップデータではありません。");
    }
    const validIds = (arr) => (Array.isArray(arr) ? arr.filter((id) => KQ.QUESTION_MAP.has(id)) : []);
    KQ.progress.solvedIds = new Set(validIds(data.progress.solvedIds));
    KQ.progress.reviewIds = new Set(validIds(data.progress.reviewIds));
    KQ.progress.unlearnedIds = new Set(validIds(data.progress.unlearnedIds));
    KQ.progress.pastReviewIds = new Set(validIds(data.progress.pastReviewIds));
    KQ.progress.reviewIds.forEach((id) => KQ.progress.pastReviewIds.add(id));
    const cleanWeak = {};
    if (data.progress.kanjiWeakness && typeof data.progress.kanjiWeakness === "object") {
      Object.entries(data.progress.kanjiWeakness).forEach(([ch, val]) => {
        if (KQ.ALL_GRADE_KANJI_SET.has(ch) && typeof val === "number" && val > 0) cleanWeak[ch] = Math.floor(val);
      });
    }
    KQ.progress.kanjiWeakness = cleanWeak;
    saveProgress();

    // 読みクイズ専用進捗を復元（旧バックアップ互換あり）
    KQ.readingProgress.solvedIds.clear();
    KQ.readingProgress.reviewIds.clear();
    if (data.readingProgress && typeof data.readingProgress === "object") {
      KQ.readingProgress.solvedIds = new Set(validIds(data.readingProgress.solvedIds));
      KQ.readingProgress.reviewIds = new Set(validIds(data.readingProgress.reviewIds));
    }
    saveReadingProgress();

    // なぞり練習ベストスコアを復元（旧バックアップ互換あり）
    if (data.tracingScores && typeof data.tracingScores === "object" && typeof KQ.restoreTracingScores === "function") {
      KQ.restoreTracingScores(data.tracingScores);
    }

    // 手書き文字記録＆保存設定を復元（新形式・旧形式どちらにも対応）
    if (data.parentAuth && typeof data.parentAuth === "object") {
      if (typeof data.parentAuth.pinHash === "string") KQ.parentAuth.pinHash = data.parentAuth.pinHash;
      if (typeof data.parentAuth.recoveryEmailHash === "string") KQ.parentAuth.recoveryEmailHash = data.parentAuth.recoveryEmailHash;
      if (typeof data.parentAuth.recoveryEmailMask === "string") KQ.parentAuth.recoveryEmailMask = data.parentAuth.recoveryEmailMask;
      KQ.saveParentAuth();
      KQ.syncParentAuthUI();
    }
    if (data.handwritingPrefs && typeof data.handwritingPrefs === "object") {
      KQ.hwLogPrefs.maxItems = normalizeHwMaxItems(data.handwritingPrefs.maxItems);
      KQ.hwLogPrefs.retentionDays = normalizeHwRetentionDays(data.handwritingPrefs.retentionDays);
      saveHandwritingPrefs();
    }
    const rawHwList = Array.isArray(data.handwritingHistory)
      ? data.handwritingHistory
      : Array.isArray(data.mistakeHistory)
        ? data.mistakeHistory
        : [];
    KQ.hwLog.history = rawHwList.map((e) => sanitizeHandwritingEntry(e, "retry")).filter(Boolean);
    pruneHandwritingHistory(Date.now(), false);
    saveHandwritingHistory();
    syncHandwritingPrefsUI();

    // 学習時間＆問題数ログ復元
    resetStudyLogData();
    if (data.studyLog && typeof data.studyLog === "object") {
      try {
        window.localStorage.setItem(KQ.STUDY_TIME_STORAGE_KEY, JSON.stringify(data.studyLog));
      } catch (_) {}
      loadReadingProgress();
    loadStudyLog();
      saveStudyLog();
    }

    // 連続コンボ記録復元
    resetComboStore();
    if (data.comboStore && typeof data.comboStore === "object") {
      const cur = Math.max(0, Math.floor(Number(data.comboStore.currentCombo) || 0));
      const best = Math.max(cur, Math.floor(Number(data.comboStore.bestCombo) || 0));
      KQ.comboStore.currentCombo = cur;
      KQ.comboStore.bestCombo = best;
      KQ.comboStore.recentKanji = Array.isArray(data.comboStore.recentKanji)
        ? data.comboStore.recentKanji.filter((k) => typeof k === "string" && k.length > 0).slice(-KQ.COMBO_RECENT_WINDOW)
        : [];
      saveComboStore();
    }

    // 印刷問題集履歴復元
    if (data.sheetStore && typeof data.sheetStore === "object") {
      KQ.sheetStore.nextSeq = typeof data.sheetStore.nextSeq === "number" && data.sheetStore.nextSeq >= 1
        ? Math.floor(data.sheetStore.nextSeq)
        : 1;
      KQ.sheetStore.sheets = Array.isArray(data.sheetStore.sheets)
        ? data.sheetStore.sheets.filter((s) => s && typeof s.no === "string" && Array.isArray(s.questionIds))
        : [];
      saveSheets();
    }

    // 設定復元
    if (data.prefs && typeof data.prefs === "object") {
      if (data.prefs.inputMode === "handwriting" || data.prefs.inputMode === "paper") {
        KQ.state.inputMode = data.prefs.inputMode;
        try { window.localStorage.setItem(KQ.MODE_STORAGE_KEY, KQ.state.inputMode); } catch (_) {}
      }
      if (data.prefs.penStyle === "brush" || data.prefs.penStyle === "pen") {
        KQ.state.penStyle = data.prefs.penStyle;
        try { window.localStorage.setItem(KQ.PEN_STYLE_STORAGE_KEY, KQ.state.penStyle); } catch (_) {}
      }
      if (data.prefs.penColor) {
        KQ.state.penColor = KQ.normalizePenColor(data.prefs.penColor);
        try { window.localStorage.setItem(KQ.PEN_COLOR_STORAGE_KEY, KQ.state.penColor); } catch (_) {}
      }
      if (data.prefs.penEffect) {
        KQ.state.penEffect = KQ.normalizePenEffect(data.prefs.penEffect);
        try { window.localStorage.setItem(KQ.PEN_EFFECT_STORAGE_KEY, KQ.state.penEffect); } catch (_) {}
      }
      if (data.prefs.readingInputMode === "choice" || data.prefs.readingInputMode === "kana") {
        KQ.state.readingInputMode = data.prefs.readingInputMode;
        try { window.localStorage.setItem(KQ.READING_MODE_STORAGE_KEY, KQ.state.readingInputMode); } catch (_) {}
      }
      if (data.prefs.kanjiFontId) {
        KQ.state.kanjiFontId = KQ.normalizeKanjiFontId(data.prefs.kanjiFontId);
        try { window.localStorage.setItem(KQ.FONT_STORAGE_KEY, KQ.state.kanjiFontId); } catch (_) {}
      }
      if (typeof data.prefs.soundEnabled === "boolean") {
        KQ.state.soundEnabled = data.prefs.soundEnabled;
        try { window.localStorage.setItem(KQ.SOUND_STORAGE_KEY, KQ.state.soundEnabled ? "on" : "off"); } catch (_) {}
      }
      if (typeof data.prefs.sfxVolumeLevel === "number") {
        KQ.state.sfxVolumeLevel = KQ.clampVolumeLevel(data.prefs.sfxVolumeLevel);
        try { window.localStorage.setItem(KQ.SFX_VOLUME_STORAGE_KEY, String(KQ.state.sfxVolumeLevel)); } catch (_) {}
      }
      if (typeof data.prefs.pencilSoundEnabled === "boolean") {
        KQ.state.pencilSoundEnabled = data.prefs.pencilSoundEnabled;
        try { window.localStorage.setItem(KQ.PENCIL_SOUND_STORAGE_KEY, KQ.state.pencilSoundEnabled ? "on" : "off"); } catch (_) {}
      }
      if (typeof data.prefs.pencilVolumeLevel === "number") {
        KQ.state.pencilVolumeLevel = KQ.clampVolumeLevel(data.prefs.pencilVolumeLevel);
        try { window.localStorage.setItem(KQ.PENCIL_VOLUME_STORAGE_KEY, String(KQ.state.pencilVolumeLevel)); } catch (_) {}
      }
      if (typeof data.prefs.studyGrade === "number") {
        KQ.state.studyGrade = Math.max(1, Math.min(6, Math.floor(data.prefs.studyGrade)));
        if (KQ.GRADE_PACKS[KQ.state.studyGrade]) {
          try { window.localStorage.setItem(KQ.GRADE_STORAGE_KEY, String(KQ.state.studyGrade)); } catch (_) {}
        }
      }
    }

    KQ.applyKanjiFont();
    KQ.applyGradeTexts();
    KQ.syncSoundUI();
    if (typeof KQ.syncPenStyleUI === "function") KQ.syncPenStyleUI();
    if (typeof KQ.syncPenColorUI === "function") KQ.syncPenColorUI();
    if (typeof KQ.syncPenEffectUI === "function") KQ.syncPenEffectUI();
    if (typeof KQ.syncHomePenDockUI === "function") KQ.syncHomePenDockUI();
    KQ.syncModeUI();
    KQ.updateStartDashboard();
    if (KQ.el.settingsModal && !KQ.el.settingsModal.classList.contains("hidden")) KQ.renderFontOptions();
    if (KQ.el.manageModal && !KQ.el.manageModal.classList.contains("hidden")) KQ.renderModal();
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("both");

    return {
      masteredCount: getMasteredKanjiSet().size,
      solvedCount: KQ.progress.solvedIds.size,
      totalSec: KQ.studyLog.totalSec,
      totalSolved: KQ.studyLog.totalSolved
    };
  }

  function encodeTransferCode(payload) {
    const base = payload || buildBackupPayload();
    // 引き継ぎコードはクリップボードで扱いやすいよう手書き記録を最新60件までに絞る
    const compact = {
      ...base,
      handwritingHistory: Array.isArray(base.handwritingHistory) ? base.handwritingHistory.slice(0, 60) : []
    };
    const json = JSON.stringify(compact);
    if (typeof TextEncoder !== "undefined" && typeof btoa === "function") {
      const bytes = new TextEncoder().encode(json);
      let bin = "";
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return `KQ1:${btoa(bin)}`;
    }
    if (typeof Buffer !== "undefined") {
      return `KQ1:${Buffer.from(json, "utf8").toString("base64")}`;
    }
    return json;
  }

  function decodeTransferCode(codeText) {
    const trimmed = String(codeText || "").trim();
    if (!trimmed) throw new Error("コードが空です。");
    if (trimmed.startsWith("{")) return JSON.parse(trimmed);
    if (!trimmed.startsWith("KQ1:")) throw new Error("引き継ぎコードの形式が正しくありません。");
    const b64 = trimmed.slice(4).replace(/\s+/g, "");
    let jsonStr = "";
    if (typeof atob === "function" && typeof TextDecoder !== "undefined") {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      jsonStr = new TextDecoder().decode(bytes);
    } else if (typeof Buffer !== "undefined") {
      jsonStr = Buffer.from(b64, "base64").toString("utf8");
    } else {
      throw new Error("このブラウザではデコードできません。");
    }
    return JSON.parse(jsonStr);
  }

  function exportBackupFile() {
    try {
      const payload = buildBackupPayload();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `kanji-quest-backup-${getLocalDateKey(new Date())}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showSettingsFeedback(
        KQ.el.backupStatusMsg,
        `✅ バックアップファイルを保存しました（クリア漢字 ${getMasteredKanjiSet().size}字・合計 ${KQ.studyLog.totalSolved}問）`,
        false
      );
    } catch (_) {
      showSettingsFeedback(KQ.el.backupStatusMsg, "ファイルの保存に失敗しました。引き継ぎコードをお試しください。", true);
    }
  }

  function restoreFromJsonText(text) {
    const parsed = decodeTransferCode(text);
    const previewCount = Array.isArray(parsed.progress && parsed.progress.solvedIds) ? parsed.progress.solvedIds.length : 0;
    const previewTotalSolved = parsed.studyLog && typeof parsed.studyLog.totalSolved === "number" ? parsed.studyLog.totalSolved : 0;
    const ok = window.confirm(
      `バックアップデータ（クリア済み ${previewCount}問・累計解いた問題数 ${previewTotalSolved}問）をこの端末へ復元しますか？\n※現在のこの端末の記録は上書きされます。`
    );
    if (!ok) return;
    const res = applyBackupPayload(parsed);
    KQ.sfx.click();
    showSettingsFeedback(
      KQ.el.backupStatusMsg,
      `✅ データを復元しました！（クリア漢字 ${res.masteredCount}字・学習 ${formatStudyDuration(res.totalSec, false)}・${res.totalSolved}問）`,
      false
    );
  }

  function importBackupFile() {
    if (typeof window.showOpenFilePicker === "function") {
      window.showOpenFilePicker({
        types: [{ description: "JSON Backup", accept: { "application/json": [".json"] } }],
        multiple: false
      })
        .then((handles) => handles[0].getFile())
        .then((file) => file.text())
        .then((text) => restoreFromJsonText(text))
        .catch((err) => {
          if (err && err.name === "AbortError") return;
          showSettingsFeedback(KQ.el.backupStatusMsg, "ファイルの読み込みに失敗しました。正しいバックアップファイルを選択してください。", true);
        });
      return;
    }
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = ".json,application/json";
    picker.addEventListener("change", () => {
      const file = picker.files && picker.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          restoreFromJsonText(String(reader.result || ""));
        } catch (_) {
          showSettingsFeedback(KQ.el.backupStatusMsg, "ファイルの読み込みに失敗しました。正しいバックアップファイルを選択してください。", true);
        }
      };
      reader.readAsText(file, "utf-8");
    });
    picker.click();
  }

  async function copyBackupCode() {
    try {
      const code = encodeTransferCode(buildBackupPayload());
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(code);
        showSettingsFeedback(
          KQ.el.backupStatusMsg,
          "📋 引き継ぎコードをコピーしました！メモや LINE 等に保存しておくと便利です。",
          false
        );
      } else {
        window.prompt("下の引き継ぎコードをすべてコピーして保存してください：", code);
      }
    } catch (_) {
      const code = encodeTransferCode(buildBackupPayload());
      window.prompt("下の引き継ぎコードをすべてコピーして保存してください：", code);
    }
  }

  function pasteBackupCode() {
    const input = window.prompt("コピーしておいた「引き継ぎコード（KQ1:...）」を貼り付けてください：");
    if (!input) return;
    try {
      restoreFromJsonText(input);
    } catch (_) {
      showSettingsFeedback(KQ.el.backupStatusMsg, "コードを読み込めませんでした。先頭から末尾まで正しくコピーできているかご確認ください。", true);
    }
  }

  // Googleスプレッドシート連携UI更新＆送信処理（保護者向け機能のため常用漢字表記）
  function syncSheetSyncUI() {
    const hasUrl = /^https:\/\//i.test(KQ.sheetSync.url);
    if (KQ.el.sheetSyncStatusPill) {
      KQ.el.sheetSyncStatusPill.classList.toggle("is-ok", hasUrl);
      KQ.el.sheetSyncStatusPill.textContent = hasUrl
        ? (KQ.sheetSync.lastSentAt ? `✅ 連携中（${KQ.sheetSync.lastSentAt}）` : "✅ 連携中")
        : "未設定";
    }
    if (KQ.el.sheetAutoToggle) {
      KQ.el.sheetAutoToggle.classList.toggle("is-on", Boolean(KQ.sheetSync.autoSend));
      KQ.el.sheetAutoToggle.setAttribute("aria-checked", String(Boolean(KQ.sheetSync.autoSend)));
    }
    if (KQ.el.sheetAutoLabel) {
      KQ.el.sheetAutoLabel.textContent = KQ.sheetSync.autoSend ? "ON" : "OFF";
    }
    if (KQ.el.sheetSendNowBtn) {
      KQ.el.sheetSendNowBtn.disabled = !hasUrl;
    }
  }

  function setSheetSyncUrl(url) {
    const trimmed = String(url || "").trim();
    if (trimmed && !/^https:\/\//i.test(trimmed)) {
      throw new Error("https:// で始まるURLを入力してください。");
    }
    KQ.sheetSync.url = trimmed;
    if (!trimmed) KQ.sheetSync.lastSentAt = "";
    saveSheetSync();
    syncSheetSyncUI();
    KQ.syncParentAuthUI();
  }

  function setSheetAutoSend(enabled) {
    KQ.sheetSync.autoSend = Boolean(enabled);
    saveSheetSync();
    syncSheetSyncUI();
    KQ.syncParentAuthUI();
  }

  function buildSheetPayload(eventType, meta) {
    const now = new Date();
    const sum = getStudySummary(now);
    const evLabels = {
      session: "コース完了",
      midway: "途中終了",
      practice: "漢字の練習",
      test: "手動・テスト送信"
    };
    const courseNames = {
      general: "基本の熟語",
      prefecture: "都道府県・地名",
      special: "歴史・社会・言葉",
      review: "にがて復習",
      all: "全問題ミックス",
      practice: "漢字の練習"
    };
    const pack = KQ.getActiveGradePack();
    const cKey = (meta && meta.courseKey) || KQ.studyTracker.courseKey || KQ.state.course;
    const sessionSec = Math.max(0, Math.floor((meta && meta.sessionSec) || 0));
    return {
      sentAt: KQ.formatDateTime(now),
      eventType: eventType || "session",
      eventLabel: evLabels[eventType] || "学習きろく",
      grade: `小${pack.grade}`,
      course: cKey,
      courseLabel: courseNames[cKey] || cKey,
      sessionSolved: Math.max(0, Math.floor((meta && meta.sessionSolved) || 0)),
      sessionCorrect: Math.max(0, Math.floor((meta && meta.sessionCorrect) || 0)),
      sessionSec,
      sessionMin: Math.round((sessionSec / 60) * 10) / 10,
      masteredKanjiCount: getMasteredKanjiSet().size,
      todaySec: sum.todaySec,
      todayMin: Math.round((sum.todaySec / 60) * 10) / 10,
      todaySolved: sum.todaySolved,
      totalSec: sum.totalSec,
      totalMin: Math.round((sum.totalSec / 60) * 10) / 10,
      totalSolved: sum.totalSolved
    };
  }

  async function sendStudyLogToSheet(eventType, meta, showNotice) {
    if (!/^https:\/\//i.test(KQ.sheetSync.url)) {
      if (showNotice) {
        showSettingsFeedback(KQ.el.sheetSyncMsg, "先に「連携URLを設定」から GoogleスプレッドシートのURLを登録してください。", true);
      }
      return false;
    }
    if (typeof fetch !== "function") return false;
    const payload = buildSheetPayload(eventType, meta);
    try {
      await fetch(KQ.sheetSync.url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
      KQ.sheetSync.lastSentAt = KQ.formatDateTime(new Date()).slice(5);
      saveSheetSync();
      syncSheetSyncUI();
      if (showNotice) {
        showSettingsFeedback(
          KQ.el.sheetSyncMsg,
          `✅ スプレッドシートへ送信しました！（${KQ.sheetSync.lastSentAt}）シートに1行追加されているかご確認ください。`,
          false
        );
      }
      return true;
    } catch (_) {
      if (showNotice) {
        showSettingsFeedback(KQ.el.sheetSyncMsg, "送信に失敗しました。インターネット接続と連携URLをご確認ください。", true);
      }
      return false;
    }
  }

  // ---------- 学習時間ログの保存・読み込み・常時カウント ----------
  function getLocalDateKey(date) {
    const d = date || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function getLocalMonthKey(date) {
    const d = date || new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }

  function loadStudyLog() {
    try {
      const raw = window.localStorage.getItem(KQ.STUDY_TIME_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;

      KQ.studyLog.daily = {};
      let sumDaily = 0;
      if (parsed.daily && typeof parsed.daily === "object") {
        Object.entries(parsed.daily).forEach(([k, v]) => {
          if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === "number" && v > 0) {
            const sec = Math.floor(v);
            KQ.studyLog.daily[k] = sec;
            sumDaily += sec;
          }
        });
      }
      KQ.studyLog.totalSec = typeof parsed.totalSec === "number" && parsed.totalSec >= sumDaily
        ? Math.floor(parsed.totalSec)
        : sumDaily;

      KQ.studyLog.byHour = Array(24).fill(0);
      if (Array.isArray(parsed.byHour) && parsed.byHour.length === 24) {
        for (let i = 0; i < 24; i++) {
          const val = parsed.byHour[i];
          KQ.studyLog.byHour[i] = typeof val === "number" && val > 0 ? Math.floor(val) : 0;
        }
      }

      KQ.studyLog.byCourse = { general: 0, prefecture: 0, special: 0, review: 0, all: 0, practice: 0, reading: 0, tracing: 0 };
      if (parsed.byCourse && typeof parsed.byCourse === "object") {
        Object.keys(KQ.studyLog.byCourse).forEach((key) => {
          const val = parsed.byCourse[key];
          if (typeof val === "number" && val > 0) KQ.studyLog.byCourse[key] = Math.floor(val);
        });
      }

      // 解いた問題数ログを復元（旧バージョンの保存データとも互換）
      KQ.studyLog.dailySolved = {};
      let sumDailySolved = 0;
      if (parsed.dailySolved && typeof parsed.dailySolved === "object") {
        Object.entries(parsed.dailySolved).forEach(([k, v]) => {
          if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === "number" && v > 0) {
            const cnt = Math.floor(v);
            KQ.studyLog.dailySolved[k] = cnt;
            sumDailySolved += cnt;
          }
        });
      }
      KQ.studyLog.totalSolved = typeof parsed.totalSolved === "number" && parsed.totalSolved >= sumDailySolved
        ? Math.floor(parsed.totalSolved)
        : sumDailySolved;

      KQ.studyLog.byHourSolved = Array(24).fill(0);
      if (Array.isArray(parsed.byHourSolved) && parsed.byHourSolved.length === 24) {
        for (let i = 0; i < 24; i++) {
          const val = parsed.byHourSolved[i];
          KQ.studyLog.byHourSolved[i] = typeof val === "number" && val > 0 ? Math.floor(val) : 0;
        }
      }

      KQ.studyLog.byCourseSolved = { general: 0, prefecture: 0, special: 0, review: 0, all: 0, practice: 0, reading: 0, tracing: 0 };
      if (parsed.byCourseSolved && typeof parsed.byCourseSolved === "object") {
        Object.keys(KQ.studyLog.byCourseSolved).forEach((key) => {
          const val = parsed.byCourseSolved[key];
          if (typeof val === "number" && val > 0) KQ.studyLog.byCourseSolved[key] = Math.floor(val);
        });
      }

      if (Array.isArray(parsed.sessions)) {
        KQ.studyLog.sessions = parsed.sessions
          .filter((s) => s && typeof s.date === "string" && ((typeof s.sec === "number" && s.sec > 0) || (typeof s.solved === "number" && s.solved > 0)))
          .map((s) => ({
            date: s.date,
            month: typeof s.month === "string" ? s.month : s.date.slice(0, 7),
            startAt: typeof s.startAt === "string" ? s.startAt : s.date,
            hour: typeof s.hour === "number" ? Math.max(0, Math.min(23, Math.floor(s.hour))) : 0,
            course: normalizeStudyCourseKey(s.course),
            sec: typeof s.sec === "number" && s.sec > 0 ? Math.floor(s.sec) : 0,
            solved: typeof s.solved === "number" && s.solved > 0 ? Math.floor(s.solved) : 0
          }))
          .slice(0, 300);
      }
    } catch (_) {}
  }

  function saveStudyLog(opts) {
    try {
      window.localStorage.setItem(KQ.STUDY_TIME_STORAGE_KEY, JSON.stringify(KQ.studyLog));
      KQ.studyTracker.unsavedSec = 0;
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress", opts);
  }

  function resetStudyLogData() {
    KQ.studyLog.totalSec = 0;
    KQ.studyLog.daily = {};
    KQ.studyLog.byHour = Array(24).fill(0);
    KQ.studyLog.byCourse = { general: 0, prefecture: 0, special: 0, review: 0, all: 0, practice: 0, reading: 0, tracing: 0 };
    KQ.studyLog.totalSolved = 0;
    KQ.studyLog.dailySolved = {};
    KQ.studyLog.byHourSolved = Array(24).fill(0);
    KQ.studyLog.byCourseSolved = { general: 0, prefecture: 0, special: 0, review: 0, all: 0, practice: 0, reading: 0, tracing: 0 };
    KQ.studyLog.sessions = [];
    KQ.studyTracker.activeSession = null;
    KQ.studyTracker.sessionElapsedSec = 0;
    KQ.studyTracker.unsavedSec = 0;
    saveStudyLog();
  }

  function normalizeStudyCourseKey(courseKey) {
    if (courseKey && Object.prototype.hasOwnProperty.call(KQ.studyLog.byCourse, courseKey)) {
      return courseKey;
    }
    return "general";
  }

  // 指定秒数を日別・時間帯別・コース別・セッションへ蓄積する
  function addStudySeconds(seconds, courseKey, atDate, mergeActiveSession) {
    const sec = Math.floor(Number(seconds) || 0);
    if (sec <= 0) return;
    const d = atDate instanceof Date ? atDate : new Date();
    const dateKey = getLocalDateKey(d);
    const monthKey = getLocalMonthKey(d);
    const hour = Math.max(0, Math.min(23, d.getHours()));
    const cKey = normalizeStudyCourseKey(courseKey);

    KQ.studyLog.totalSec += sec;
    KQ.studyLog.daily[dateKey] = (KQ.studyLog.daily[dateKey] || 0) + sec;
    KQ.studyLog.byHour[hour] = (KQ.studyLog.byHour[hour] || 0) + sec;
    KQ.studyLog.byCourse[cKey] = (KQ.studyLog.byCourse[cKey] || 0) + sec;

    if (mergeActiveSession && KQ.studyTracker.activeSession && KQ.studyTracker.activeSession.date === dateKey && KQ.studyTracker.activeSession.course === cKey) {
      KQ.studyTracker.activeSession.sec += sec;
    } else {
      const entry = {
        date: dateKey,
        month: monthKey,
        startAt: KQ.formatDateTime(d),
        hour,
        course: cKey,
        sec,
        solved: 0
      };
      KQ.studyLog.sessions.unshift(entry);
      if (KQ.studyLog.sessions.length > 300) KQ.studyLog.sessions.length = 300;
      if (mergeActiveSession) KQ.studyTracker.activeSession = entry;
    }
  }

  // 解いた問題数を日別・時間帯別・コース別・セッションへ蓄積する（巻き戻し用レコードを返す）
  function recordStudySolved(count, courseKey, atDate, mergeActiveSession) {
    const cnt = Math.floor(Number(count) || 0);
    if (cnt <= 0) return null;
    const d = atDate instanceof Date ? atDate : new Date();
    const dateKey = getLocalDateKey(d);
    const monthKey = getLocalMonthKey(d);
    const hour = Math.max(0, Math.min(23, d.getHours()));
    const cKey = normalizeStudyCourseKey(courseKey || KQ.studyTracker.courseKey);

    KQ.studyLog.totalSolved += cnt;
    KQ.studyLog.dailySolved[dateKey] = (KQ.studyLog.dailySolved[dateKey] || 0) + cnt;
    KQ.studyLog.byHourSolved[hour] = (KQ.studyLog.byHourSolved[hour] || 0) + cnt;
    KQ.studyLog.byCourseSolved[cKey] = (KQ.studyLog.byCourseSolved[cKey] || 0) + cnt;

    let sessionRef = null;
    if (mergeActiveSession && KQ.studyTracker.activeSession && KQ.studyTracker.activeSession.date === dateKey && KQ.studyTracker.activeSession.course === cKey) {
      KQ.studyTracker.activeSession.solved = (KQ.studyTracker.activeSession.solved || 0) + cnt;
      sessionRef = KQ.studyTracker.activeSession;
    } else {
      const entry = {
        date: dateKey,
        month: monthKey,
        startAt: KQ.formatDateTime(d),
        hour,
        course: cKey,
        sec: 0,
        solved: cnt
      };
      KQ.studyLog.sessions.unshift(entry);
      if (KQ.studyLog.sessions.length > 300) KQ.studyLog.sessions.length = 300;
      if (mergeActiveSession) KQ.studyTracker.activeSession = entry;
      sessionRef = entry;
    }
    saveStudyLog();
    return { dateKey, hour, courseKey: cKey, count: cnt, sessionRef };
  }

  // 書きなおし・未習訂正・前の問題へ戻る時に直前の解いた問題数加算を巻き戻す
  function rollbackStudySolved(rec) {
    if (!rec || rec.rolledBack || !rec.count) return;
    rec.rolledBack = true;
    const cnt = rec.count;
    KQ.studyLog.totalSolved = Math.max(0, KQ.studyLog.totalSolved - cnt);
    if (KQ.studyLog.dailySolved[rec.dateKey]) {
      const nextDaily = Math.max(0, KQ.studyLog.dailySolved[rec.dateKey] - cnt);
      if (nextDaily > 0) KQ.studyLog.dailySolved[rec.dateKey] = nextDaily;
      else delete KQ.studyLog.dailySolved[rec.dateKey];
    }
    if (typeof rec.hour === "number" && rec.hour >= 0 && rec.hour < 24) {
      KQ.studyLog.byHourSolved[rec.hour] = Math.max(0, (KQ.studyLog.byHourSolved[rec.hour] || 0) - cnt);
    }
    if (rec.courseKey && Object.prototype.hasOwnProperty.call(KQ.studyLog.byCourseSolved, rec.courseKey)) {
      KQ.studyLog.byCourseSolved[rec.courseKey] = Math.max(0, (KQ.studyLog.byCourseSolved[rec.courseKey] || 0) - cnt);
    }
    if (rec.sessionRef) {
      rec.sessionRef.solved = Math.max(0, (rec.sessionRef.solved || 0) - cnt);
    }
    saveStudyLog();
  }

  function getTodayStudySec(now) {
    return KQ.studyLog.daily[getLocalDateKey(now)] || 0;
  }

  function getMonthStudySec(now) {
    const prefix = `${getLocalMonthKey(now)}-`;
    let total = 0;
    Object.entries(KQ.studyLog.daily).forEach(([k, v]) => {
      if (k.startsWith(prefix)) total += v;
    });
    return total;
  }

  function getTodayStudySolved(now) {
    return KQ.studyLog.dailySolved[getLocalDateKey(now)] || 0;
  }

  function getMonthStudySolved(now) {
    const prefix = `${getLocalMonthKey(now)}-`;
    let total = 0;
    Object.entries(KQ.studyLog.dailySolved).forEach(([k, v]) => {
      if (k.startsWith(prefix)) total += v;
    });
    return total;
  }

  function getStudyDaysStats(now) {
    const dateSet = new Set();
    Object.keys(KQ.studyLog.daily).forEach((k) => { if (KQ.studyLog.daily[k] > 0) dateSet.add(k); });
    Object.keys(KQ.studyLog.dailySolved).forEach((k) => { if (KQ.studyLog.dailySolved[k] > 0) dateSet.add(k); });
    const totalDays = dateSet.size;
    if (totalDays === 0) return { totalDays: 0, streakDays: 0 };

    const cursor = now instanceof Date ? new Date(now.getTime()) : new Date();
    cursor.setHours(12, 0, 0, 0);
    if (!dateSet.has(getLocalDateKey(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    let streakDays = 0;
    while (dateSet.has(getLocalDateKey(cursor))) {
      streakDays += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return { totalDays, streakDays };
  }

  function getStudySummary(now) {
    const d = now instanceof Date ? now : new Date();
    const { totalDays, streakDays } = getStudyDaysStats(d);
    return {
      todaySec: getTodayStudySec(d),
      monthSec: getMonthStudySec(d),
      totalSec: KQ.studyLog.totalSec,
      todaySolved: getTodayStudySolved(d),
      monthSolved: getMonthStudySolved(d),
      totalSolved: KQ.studyLog.totalSolved,
      totalDays,
      streakDays
    };
  }

  // 学習時間を学年ルール準拠で表示（detailed=true は学習記録画面向けに0秒〜時間含め常に秒数まで正確に表示）
  function formatStudyDuration(sec, detailed) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const hours = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const remSec = s % 60;
    if (detailed) {
      if (s === 0) return KQ.formatForGrade("0{秒|びょう}");
      if (s < 60) return KQ.formatForGrade(`${s}{秒|びょう}`);
      if (hours > 0) {
        return KQ.formatForGrade(`${hours}{時間|じかん}${mins}{分|ふん}${remSec}{秒|びょう}`);
      }
      return KQ.formatForGrade(`${mins}{分|ふん}${remSec}{秒|びょう}`);
    }
    if (s === 0) return KQ.formatForGrade("0{分|ふん}");
    if (s < 60) return KQ.formatForGrade(`${s}{秒|びょう}`);
    if (hours > 0) {
      return mins > 0
        ? KQ.formatForGrade(`${hours}{時間|じかん}${mins}{分|ふん}`)
        : KQ.formatForGrade(`${hours}{時間|じかん}`);
    }
    return KQ.formatForGrade(`${mins}{分|ふん}`);
  }

  function formatTimerClock(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
    const ss = String(r).padStart(2, "0");
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  function updateHudTimerUI() {
    if (!KQ.el.hudTimer) return;
    KQ.el.hudTimer.textContent = `⏱️ ${formatTimerClock(KQ.studyTracker.sessionElapsedSec)}`;
  }

  function isAnyModalOpen() {
    return (
      (KQ.el.manageModal && !KQ.el.manageModal.classList.contains("hidden")) ||
      (KQ.el.settingsModal && !KQ.el.settingsModal.classList.contains("hidden")) ||
      (KQ.el.cloudSyncModal && !KQ.el.cloudSyncModal.classList.contains("hidden")) ||
      (KQ.el.gradeModal && !KQ.el.gradeModal.classList.contains("hidden")) ||
      (KQ.el.zoomModal && !KQ.el.zoomModal.classList.contains("hidden")) ||
      (KQ.el.hwZoomModal && !KQ.el.hwZoomModal.classList.contains("hidden")) ||
      (KQ.el.changelogModal && !KQ.el.changelogModal.classList.contains("hidden")) ||
      (KQ.el.tracingPickerModal && !KQ.el.tracingPickerModal.classList.contains("hidden")) ||
      (KQ.el.tracingGalleryModal && !KQ.el.tracingGalleryModal.classList.contains("hidden")) ||
      (KQ.el.freeConfirmModal && !KQ.el.freeConfirmModal.classList.contains("hidden"))
    );
  }

  function isTabActive() {
    if (typeof document.hidden === "boolean" && document.hidden) return false;
    if (typeof document.visibilityState === "string" && document.visibilityState !== "visible") return false;
    if (KQ.studyTracker.windowFocused === false) return false;
    if (typeof document.hasFocus === "function" && !document.hasFocus()) return false;
    return true;
  }

  function shouldCountStudyTime() {
    const playVisible = Boolean(KQ.el.screenPlay && !KQ.el.screenPlay.classList.contains("hidden"));
    const tracingVisible = Boolean(KQ.el.screenTracing && !KQ.el.screenTracing.classList.contains("hidden"));
    if (!playVisible && !tracingVisible) return false;
    if (!isTabActive()) return false;
    if (isAnyModalOpen()) return false;
    return true;
  }

  function tickStudyTime(nowMs) {
    const now = typeof nowMs === "number" ? nowMs : Date.now();
    if (!shouldCountStudyTime()) {
      // 非アクティブ・モーダル表示中は基準時刻をクリアし、復帰直後の誤加算を防ぐ
      KQ.studyTracker.lastTickMs = 0;
      return;
    }
    if (!KQ.studyTracker.lastTickMs) {
      KQ.studyTracker.lastTickMs = now;
      return;
    }
    const rawDelta = Math.floor((now - KQ.studyTracker.lastTickMs) / 1000);
    if (rawDelta <= 0) return;

    // 端末スリープ復帰時の異常な長時間ジャンプを防ぐため1ティック上限60秒にクランプ
    const deltaSec = Math.min(rawDelta, 60);
    KQ.studyTracker.lastTickMs = rawDelta > 60 ? now : KQ.studyTracker.lastTickMs + rawDelta * 1000;
    KQ.studyTracker.sessionElapsedSec += deltaSec;
    KQ.studyTracker.unsavedSec += deltaSec;
    addStudySeconds(deltaSec, KQ.studyTracker.courseKey, new Date(now), true);
    updateHudTimerUI();

    if (KQ.studyTracker.unsavedSec >= 5) {
      saveStudyLog({ lowPriority: true });
    }
  }

  function pauseStudyClock() {
    if (KQ.studyTracker.timerId) {
      if (shouldCountStudyTime()) {
        tickStudyTime(Date.now());
      }
      if (KQ.studyTracker.unsavedSec > 0) saveStudyLog();
      KQ.studyTracker.lastTickMs = 0;
    }
  }

  function flushStudyTime() {
    if (KQ.studyTracker.timerId) {
      tickStudyTime(Date.now());
      if (KQ.studyTracker.unsavedSec > 0) saveStudyLog();
    }
  }

  function startStudySession(courseKey) {
    stopStudySession();
    KQ.studyTracker.courseKey = normalizeStudyCourseKey(courseKey);
    KQ.studyTracker.sessionElapsedSec = 0;
    KQ.studyTracker.activeSession = null;
    KQ.studyTracker.unsavedSec = 0;
    KQ.studyTracker.windowFocused = typeof document.hasFocus === "function" ? document.hasFocus() : true;
    KQ.studyTracker.lastTickMs = shouldCountStudyTime() ? Date.now() : 0;
    updateHudTimerUI();
    if (typeof setInterval === "function") {
      KQ.studyTracker.timerId = setInterval(() => tickStudyTime(Date.now()), 1000);
    }
  }

  function stopStudySession() {
    if (KQ.studyTracker.timerId) {
      tickStudyTime(Date.now());
      if (typeof clearInterval === "function") clearInterval(KQ.studyTracker.timerId);
      KQ.studyTracker.timerId = null;
    }
    if (KQ.studyTracker.unsavedSec > 0) {
      saveStudyLog();
    }
    KQ.studyTracker.activeSession = null;
    KQ.studyTracker.lastTickMs = 0;
  }

  function resumeStudyClockAnchor() {
    if (KQ.studyTracker.timerId && shouldCountStudyTime()) {
      KQ.studyTracker.lastTickMs = Date.now();
    }
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(
        KQ.STORAGE_KEY,
        JSON.stringify({
          solvedIds: Array.from(KQ.progress.solvedIds),
          reviewIds: Array.from(KQ.progress.reviewIds),
          pastReviewIds: Array.from(KQ.progress.pastReviewIds),
          unlearnedIds: Array.from(KQ.progress.unlearnedIds),
          kanjiWeakness: KQ.progress.kanjiWeakness
        })
      );
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
  }

  function saveSheets() {
    try {
      window.localStorage.setItem(
        KQ.SHEETS_STORAGE_KEY,
        JSON.stringify({
          nextSeq: KQ.sheetStore.nextSeq,
          sheets: KQ.sheetStore.sheets
        })
      );
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
  }

  function getQuestionStatus(id) {
    if (KQ.progress.solvedIds.has(id)) return "solved";
    if (KQ.progress.reviewIds.has(id)) return "review";
    if (KQ.progress.unlearnedIds.has(id)) return "unlearned";
    return "unseen";
  }

  function snapshotKanjiWeakness(question) {
    const snap = {};
    if (!question) return snap;
    for (const ch of question.kanji) {
      if (KQ.ALL_GRADE_KANJI_SET.has(ch) && !(ch in snap)) {
        snap[ch] = KQ.progress.kanjiWeakness[ch] || 0;
      }
    }
    return snap;
  }

  function restoreKanjiWeakness(snap) {
    if (!snap) return;
    Object.entries(snap).forEach(([ch, val]) => {
      if (val > 0) KQ.progress.kanjiWeakness[ch] = val;
      else delete KQ.progress.kanjiWeakness[ch];
    });
    saveProgress();
  }

  // 問題の状態を排他的に更新（"solved" | "review" | "unlearned" | "unseen"）
  function setQuestionStatus(id, status) {
    KQ.progress.solvedIds.delete(id);
    KQ.progress.reviewIds.delete(id);
    KQ.progress.unlearnedIds.delete(id);

    if (status === "solved") KQ.progress.solvedIds.add(id);
    else if (status === "review") {
      KQ.progress.reviewIds.add(id);
      KQ.progress.pastReviewIds.add(id);
    } else if (status === "unlearned") KQ.progress.unlearnedIds.add(id);

    saveProgress();
  }

  function restorePastReviewFlag(id, wasInPastReview) {
    if (wasInPastReview) KQ.progress.pastReviewIds.add(id);
    else KQ.progress.pastReviewIds.delete(id);
    saveProgress();
  }

  // 問題に含まれる対象学年漢字のにがて度を増減する
  function bumpKanjiWeakness(question, delta) {
    if (!question) return;
    const seen = new Set();
    for (const ch of question.kanji) {
      if (!KQ.ALL_GRADE_KANJI_SET.has(ch) || seen.has(ch)) continue;
      seen.add(ch);
      const next = Math.max(0, (KQ.progress.kanjiWeakness[ch] || 0) + delta);
      if (next > 0) KQ.progress.kanjiWeakness[ch] = next;
      else delete KQ.progress.kanjiWeakness[ch];
    }
    saveProgress();
  }

  // 漢字1文字の実効にがて度（保存値と現在のにがて登録中を合算考慮）
  function getKanjiWeaknessScore(ch) {
    const stored = KQ.progress.kanjiWeakness[ch] || 0;
    if (stored > 0) return stored;
    for (const id of KQ.progress.reviewIds) {
      const q = KQ.QUESTION_MAP.get(id);
      if (q && q.kanji.includes(ch)) return 1;
    }
    return 0;
  }

  // 問題単位のにがて度（含まれる対象学年漢字の最大にがて度）
  function getQuestionWeaknessScore(question) {
    let maxScore = 0;
    for (const ch of question.kanji) {
      if (KQ.ALL_GRADE_KANJI_SET.has(ch)) {
        maxScore = Math.max(maxScore, getKanjiWeaknessScore(ch));
      }
    }
    return maxScore;
  }

  // こたえカード／拡大モーダルから「にがて」マークをトグル
  function toggleWeakMarkForQuestion(questionId) {
    const q = KQ.QUESTION_MAP.get(questionId);
    if (!q) return false;
    const isNowWeak = !KQ.progress.reviewIds.has(questionId);
    if (isNowWeak) {
      setQuestionStatus(questionId, "review");
      bumpKanjiWeakness(q, 1);
    } else {
      setQuestionStatus(questionId, "unseen");
      bumpKanjiWeakness(q, -1);
    }
    return isNowWeak;
  }

  function getMasteredKanjiSet(targetPack) {
    const pack = targetPack || KQ.getActiveGradePack();
    const set = new Set();
    KQ.progress.solvedIds.forEach((id) => {
      if (!pack.questionIdSet.has(id)) return;
      const q = KQ.QUESTION_MAP.get(id);
      if (!q) return;
      for (const ch of q.kanji) {
        if (pack.kanjiSet.has(ch)) set.add(ch);
      }
    });
    return set;
  }

  // よみクイズでクリアした漢字集合を返す
  function getReadingMasteredKanjiSet(targetPack) {
    const pack = targetPack || KQ.getActiveGradePack();
    const set = new Set();
    KQ.readingProgress.solvedIds.forEach((id) => {
      if (!pack.questionIdSet.has(id)) return;
      const q = KQ.QUESTION_MAP.get(id);
      if (!q) return;
      for (const ch of q.kanji) {
        if (pack.kanjiSet.has(ch)) set.add(ch);
      }
    });
    return set;
  }

  // なぞり練習でクリア（ベスト75%以上）した漢字集合を返す
  function getTracingMasteredKanjiSet(targetPack) {
    const pack = targetPack || KQ.getActiveGradePack();
    const set = new Set();
    const scores = (KQ.tracingStore && KQ.tracingStore.scores) || {};
    pack.kanjiList.forEach((ch) => {
      if ((Number(scores[ch]) || 0) >= 75) set.add(ch);
    });
    return set;
  }

  // 純粋に未出題（一度も解いていない）の問題を取得（現在選択中の学年スコープ）
  function getUnseenQuestions(course) {
    const pack = KQ.getActiveGradePack();
    return pack.questions.filter((q) => {
      if (KQ.progress.solvedIds.has(q.id)) return false;
      if (KQ.progress.reviewIds.has(q.id)) return false;
      if (KQ.progress.unlearnedIds.has(q.id)) return false;
      if (course === "general") return q.category === "general";
      if (course === "prefecture" || course === "special") return KQ.isSubCourseQuestion(q, pack);
      return true;
    });
  }

  // 過去ににがてだったクリア済み問題（現在にがて中・未習を除く）を取得
  function getPastSolvedReviewQuestions() {
    const pack = KQ.getActiveGradePack();
    return pack.questions.filter(
      (q) =>
        KQ.progress.pastReviewIds.has(q.id) &&
        KQ.progress.solvedIds.has(q.id) &&
        !KQ.progress.reviewIds.has(q.id) &&
        !KQ.progress.unlearnedIds.has(q.id)
    );
  }

  // 出題コース・トグルスイッチ設定に応じた出題可能問題を取得
  function getAvailableQuestions(course) {
    const pack = KQ.getActiveGradePack();
    if (course === "review") {
      if (!KQ.state.includeSolved) {
        return pack.questions.filter((q) => KQ.progress.reviewIds.has(q.id));
      }
      // 「クリアずみの問題もだす」ON時：現在のにがて＋過去ににがてだったクリア済み問題も復習対象にする
      return pack.questions.filter(
        (q) =>
          !KQ.progress.unlearnedIds.has(q.id) &&
          (KQ.progress.reviewIds.has(q.id) || (KQ.progress.pastReviewIds.has(q.id) && KQ.progress.solvedIds.has(q.id)))
      );
    }
    if (!KQ.state.includeSolved) {
      return getUnseenQuestions(course);
    }
    // 「一度解いた問題も出す」ON時：まだ習っていないかも以外は全問対象
    return pack.questions.filter((q) => {
      if (KQ.progress.unlearnedIds.has(q.id)) return false;
      if (course === "general") return q.category === "general";
      if (course === "prefecture" || course === "special") return KQ.isSubCourseQuestion(q, pack);
      return true;
    });
  }

  // ---------- 読みクイズ専用の進捗保存・出題プール ----------
  function saveReadingProgress() {
    try {
      window.localStorage.setItem(
        KQ.READING_STORAGE_KEY,
        JSON.stringify({
          solvedIds: Array.from(KQ.readingProgress.solvedIds),
          reviewIds: Array.from(KQ.readingProgress.reviewIds)
        })
      );
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
  }

  function loadReadingProgress() {
    KQ.readingProgress.solvedIds.clear();
    KQ.readingProgress.reviewIds.clear();
    try {
      const raw = window.localStorage.getItem(KQ.READING_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      if (Array.isArray(parsed.solvedIds)) {
        parsed.solvedIds.forEach((id) => {
          if (KQ.QUESTION_MAP.has(id)) KQ.readingProgress.solvedIds.add(id);
        });
      }
      if (Array.isArray(parsed.reviewIds)) {
        parsed.reviewIds.forEach((id) => {
          if (KQ.QUESTION_MAP.has(id)) KQ.readingProgress.reviewIds.add(id);
        });
      }
    } catch (_) {}
  }

  function setReadingQuestionStatus(id, status) {
    KQ.readingProgress.solvedIds.delete(id);
    KQ.readingProgress.reviewIds.delete(id);
    if (status === "solved") KQ.readingProgress.solvedIds.add(id);
    else if (status === "review") KQ.readingProgress.reviewIds.add(id);
    saveReadingProgress();
  }

  function getReadingActiveIdCount(idSet) {
    return KQ.getActiveIdCount(idSet);
  }

  function getAvailableReadingQuestions(course) {
    const pack = KQ.getActiveGradePack();
    return pack.questions.filter((q) => {
      if (KQ.progress.unlearnedIds.has(q.id)) return false;
      if (course === "review") return KQ.readingProgress.reviewIds.has(q.id);
      if (!KQ.state.readingIncludeSolved && KQ.readingProgress.solvedIds.has(q.id)) return false;
      if (course === "general") return q.category === "general";
      if (course === "prefecture" || course === "special") return KQ.isSubCourseQuestion(q, pack);
      return true;
    });
  }

  Object.assign(KQ, {
    loadStorage,
    saveComboStore,
    loadComboStore,
    resetComboStore,
    isKanjiInRecentComboWindow,
    pushRecentComboKanji,
    snapshotComboState,
    restoreComboState,
    applyComboOutcome,
    compressStrokesForLog,
    normalizeHwMaxItems,
    normalizeHwRetentionDays,
    parseTimestampMs,
    loadHandwritingPrefs,
    saveHandwritingPrefs,
    sanitizeHandwritingEntry,
    computeHandwritingPruneResult,
    previewHandwritingPrune,
    pruneHandwritingHistory,
    loadHandwritingHistory,
    saveHandwritingHistory,
    recordHandwritingEntry,
    recordTracingHandwritingEntry,
    updateHandwritingEntryOutcome,
    getProtectedHandwritingCount,
    setHandwritingEntryProtected,
    toggleHandwritingProtected,
    clearHandwritingHistory,
    removeHandwritingEntry,
    findHandwritingEntryById,
    getRecentHandwritingForQuestion,
    getLatestHandwritingForQuestion,
    getOutcomeBadgeMeta,
    confirmAndDeleteHandwritingEntry,
    getHandwritingStorageStats,
    syncHandwritingPrefsUI,
    setHandwritingLogPrefs,
    renderCompactInkSvg,
    buildMistakeCompareHtml,
    loadSheetSync,
    saveSheetSync,
    isStandalonePwa,
    syncPwaStatusUI,
    syncVersionUI,
    reloadLatestApp,
    initPwaSupport,
    showSettingsFeedback,
    buildBackupPayload,
    applyBackupPayload,
    encodeTransferCode,
    decodeTransferCode,
    exportBackupFile,
    restoreFromJsonText,
    importBackupFile,
    copyBackupCode,
    pasteBackupCode,
    syncSheetSyncUI,
    setSheetSyncUrl,
    setSheetAutoSend,
    buildSheetPayload,
    sendStudyLogToSheet,
    getLocalDateKey,
    getLocalMonthKey,
    loadStudyLog,
    saveStudyLog,
    resetStudyLogData,
    normalizeStudyCourseKey,
    addStudySeconds,
    recordStudySolved,
    rollbackStudySolved,
    getTodayStudySec,
    getMonthStudySec,
    getTodayStudySolved,
    getMonthStudySolved,
    getStudyDaysStats,
    getStudySummary,
    formatStudyDuration,
    formatTimerClock,
    updateHudTimerUI,
    isAnyModalOpen,
    isTabActive,
    shouldCountStudyTime,
    tickStudyTime,
    pauseStudyClock,
    flushStudyTime,
    startStudySession,
    stopStudySession,
    resumeStudyClockAnchor,
    saveProgress,
    saveSheets,
    getQuestionStatus,
    snapshotKanjiWeakness,
    restoreKanjiWeakness,
    setQuestionStatus,
    restorePastReviewFlag,
    bumpKanjiWeakness,
    getKanjiWeaknessScore,
    getQuestionWeaknessScore,
    toggleWeakMarkForQuestion,
    getMasteredKanjiSet,
    getReadingMasteredKanjiSet,
    getTracingMasteredKanjiSet,
    getUnseenQuestions,
    getPastSolvedReviewQuestions,
    getAvailableQuestions,
    saveReadingProgress,
    loadReadingProgress,
    setReadingQuestionStatus,
    getReadingActiveIdCount,
    getAvailableReadingQuestions
  });
})(window.KQ);
