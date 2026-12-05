// 漢字クエスト 小4：iPad・マウス対応 手書きCanvas ＆ ハイブリッド漢字認識モジュール
// ・オンライン時：日本語手書きストローク認識APIで高精度に読み取り
// ・オフライン／通信エラー時：ブラウザ内蔵フォントから方向線素特徴（HOG＋密度）を生成し自動フォールバック
(function () {
  "use strict";

  const ONLINE_ENDPOINT = "https://inputtools.google.com/request?itc=ja-t-i0-handwrit&app=demopage";
  const ONLINE_TIMEOUT_MS = 2800;
  const KANJI_CHAR_RE = /^[\u3400-\u4DBF\u4E00-\u9FFF\u3005]$/;

  // オフライン認識用の追加基本漢字（誤字を書いても別漢字として識別できるように補完）
  const EXTRA_COMMON_KANJI =
    "一二三四五六七八九十百千万上下左右大小中円人口目耳手足力気心体頭顔首声名男女父母兄弟姉妹友達先生学校年時分半今昔朝昼夕夜春夏秋冬東西南北前後内外高安長短広狭強弱明暗新古早遅多寡遠近軽重白黒赤青黄緑茶色山川田木林森花草竹石土火水金空雲雨雪風星日月天光音歌絵図本字文話言読聞見思考知行来出入立歩走止休起寝食飲買売作使持待送返開閉始終切合集動働運転飛落流泳洗着脱笑泣怒喜楽苦痛病薬医犬猫鳥魚虫馬牛羊米麦肉魚豆野菜海池湖谷原野島森道橋駅車電船飛行機店社家室門窓戸机椅子紙筆絵時計鏡玉糸布毛皮羽角貝王主公自他同別正誤真偽善悪美醜勝負受優待得特持待";

  // ==========================================================================
  // 1. iPad / Apple Pencil / タッチ / マウス対応 手書きパッド
  // ==========================================================================
  function createPad(canvas, options) {
    const opts = options || {};
    const onChange = typeof opts.onChange === "function" ? opts.onChange : () => {};
    const onStrokeStart = typeof opts.onStrokeStart === "function" ? opts.onStrokeStart : () => {};
    const strokeColor = opts.strokeColor || "#182032";

    const ctx = canvas.getContext("2d");
    const strokes = []; // 各画: [{ x, y, t }, ...]（論理座標系 0..logicalSize）
    let currentStroke = null;
    let activePointerId = null;
    let strokeStartOrigin = 0;
    let logicalSize = 200;
    let dpr = 1;
    let disabled = false;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const size = Math.max(120, Math.round(rect.width || canvas.clientWidth || 180));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 3);
      if (size === logicalSize && nextDpr === dpr && canvas.width === Math.round(size * nextDpr)) {
        return;
      }
      // iPadの縦横回転などでキャンバス幅が変わった時は既存ストロークも比例スケーリング
      if (logicalSize > 0 && size !== logicalSize && strokes.length > 0) {
        const ratio = size / logicalSize;
        for (let i = 0; i < strokes.length; i++) {
          for (let j = 0; j < strokes[i].length; j++) {
            strokes[i][j].x *= ratio;
            strokes[i][j].y *= ratio;
          }
        }
      }
      logicalSize = size;
      dpr = nextDpr;
      canvas.width = Math.round(logicalSize * dpr);
      canvas.height = Math.round(logicalSize * dpr);
      redraw();
    }

    function getPoint(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = rect.width > 0 ? logicalSize / rect.width : 1;
      const scaleY = rect.height > 0 ? logicalSize / rect.height : 1;
      const x = Math.max(0, Math.min(logicalSize, (e.clientX - rect.left) * scaleX));
      const y = Math.max(0, Math.min(logicalSize, (e.clientY - rect.top) * scaleY));
      const now = performance.now();
      if (strokes.length === 0 && !currentStroke) {
        strokeStartOrigin = now;
      }
      const t = Math.max(0, Math.round(now - strokeStartOrigin));
      return { x, y, t };
    }

    function drawSingleStroke(pts) {
      if (!pts || pts.length === 0) return;
      const baseWidth = Math.max(4.5, logicalSize * 0.042);
      ctx.strokeStyle = strokeColor;
      ctx.fillStyle = strokeColor;
      ctx.lineWidth = baseWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (pts.length === 1) {
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, baseWidth * 0.52, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      if (pts.length === 2) {
        ctx.lineTo(pts[1].x, pts[1].y);
      } else {
        // 2次ベジェ中点補間で滑らかな筆跡にする
        for (let i = 1; i < pts.length - 1; i++) {
          const midX = (pts[i].x + pts[i + 1].x) * 0.5;
          const midY = (pts[i].y + pts[i + 1].y) * 0.5;
          ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x, last.y);
      }
      ctx.stroke();
    }

    function redraw() {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, logicalSize, logicalSize);
      for (let i = 0; i < strokes.length; i++) {
        drawSingleStroke(strokes[i]);
      }
      if (currentStroke) {
        drawSingleStroke(currentStroke);
      }
      ctx.restore();
    }

    function handlePointerDown(e) {
      if (disabled) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      // 既に別のペン/指で描画中なら無視（iPadのパームリジェクション補助）
      if (activePointerId !== null) return;

      e.preventDefault();
      resize();
      activePointerId = e.pointerId;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {}

      const pt = getPoint(e);
      currentStroke = [pt];
      onStrokeStart();
      redraw();
    }

    function handlePointerMove(e) {
      if (disabled || activePointerId !== e.pointerId || !currentStroke) return;
      e.preventDefault();

      // 高リフレッシュレートペン（Apple Pencil等）の補間座標も拾って滑らかに描画
      const events = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [e];
      const list = events && events.length > 0 ? events : [e];
      let added = false;
      for (let i = 0; i < list.length; i++) {
        const pt = getPoint(list[i]);
        const prev = currentStroke[currentStroke.length - 1];
        const dx = pt.x - prev.x;
        const dy = pt.y - prev.y;
        if (dx * dx + dy * dy >= 2.2) {
          currentStroke.push(pt);
          added = true;
        }
      }
      if (added) redraw();
    }

    function finishStroke(e) {
      if (activePointerId !== e.pointerId || !currentStroke) return;
      e.preventDefault();
      try {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch (_) {}

      strokes.push(currentStroke);
      currentStroke = null;
      activePointerId = null;
      redraw();
      onChange(strokes.length);
    }

    // iPad Safari での画面スクロール・拡大・長押し選択を確実に防ぐ
    function blockTouch(e) {
      if (!disabled) e.preventDefault();
    }

    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", finishStroke);
    canvas.addEventListener("pointercancel", finishStroke);
    canvas.addEventListener("touchstart", blockTouch, { passive: false });
    canvas.addEventListener("touchmove", blockTouch, { passive: false });

    resize();

    return {
      resize,
      clear() {
        strokes.length = 0;
        currentStroke = null;
        activePointerId = null;
        redraw();
        onChange(0);
      },
      undo() {
        if (strokes.length === 0) return;
        strokes.pop();
        redraw();
        onChange(strokes.length);
      },
      hasInk() {
        return strokes.length > 0;
      },
      getStrokeCount() {
        return strokes.length;
      },
      getStrokes() {
        return strokes.map((s) => s.map((p) => ({ x: p.x, y: p.y, t: p.t })));
      },
      setStrokes(nextStrokes) {
        strokes.length = 0;
        if (Array.isArray(nextStrokes)) {
          for (let i = 0; i < nextStrokes.length; i++) {
            strokes.push(nextStrokes[i].map((p) => ({ x: p.x, y: p.y, t: p.t })));
          }
        }
        currentStroke = null;
        activePointerId = null;
        redraw();
        onChange(strokes.length);
      },
      getLogicalSize() {
        return logicalSize;
      },
      setDisabled(flag) {
        disabled = Boolean(flag);
      },
      toDataURL() {
        // 答え合わせ比較用の高解像度画像（背景透明・筆跡くっきり）
        return canvas.toDataURL("image/png");
      },
      destroy() {
        canvas.removeEventListener("pointerdown", handlePointerDown);
        canvas.removeEventListener("pointermove", handlePointerMove);
        canvas.removeEventListener("pointerup", finishStroke);
        canvas.removeEventListener("pointercancel", finishStroke);
        canvas.removeEventListener("touchstart", blockTouch);
        canvas.removeEventListener("touchmove", blockTouch);
      }
    };
  }

  // ==========================================================================
  // 2. オンライン手書き認識（Google Input Tools 日本語手書きエンドポイント）
  // ==========================================================================
  async function recognizeOnline(strokes, logicalSize) {
    const normSize = 240;
    const scale = logicalSize > 0 ? normSize / logicalSize : 1;

    // ストロークを [xs, ys, ts] 形式へ変換（座標は 0..240 に正規化）
    const ink = strokes.map((stroke) => {
      const xs = [];
      const ys = [];
      const ts = [];
      for (let i = 0; i < stroke.length; i++) {
        xs.push(Math.round(stroke[i].x * scale));
        ys.push(Math.round(stroke[i].y * scale));
        ts.push(stroke[i].t);
      }
      return [xs, ys, ts];
    });

    const payload = {
      app_version: 0.4,
      api_level: "537.36",
      device: navigator.userAgent || "Mozilla/5.0",
      input_type: 0,
      options: "enable_pre_space",
      requests: [
        {
          writing_guide: {
            writing_area_width: normSize,
            writing_area_height: normSize
          },
          pre_context: "",
          max_num_results: 12,
          max_completions: 0,
          language: "ja",
          ink
        }
      ]
    };

    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), ONLINE_TIMEOUT_MS) : null;

    try {
      const res = await fetch(ONLINE_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=UTF-8" },
        body: JSON.stringify(payload),
        signal: controller ? controller.signal : undefined
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      if (!Array.isArray(data) || data[0] !== "SUCCESS") {
        throw new Error("API status not SUCCESS");
      }
      const rawCandidates = data[1] && data[1][0] && Array.isArray(data[1][0][1]) ? data[1][0][1] : [];
      if (rawCandidates.length === 0) throw new Error("Empty candidates");

      // 漢字1文字候補を優先（例：「口」とカタカナ「ロ」、「一」と「ー」の誤判定を防ぐ）
      const kanjiSingle = [];
      const otherSingle = [];
      const seen = new Set();
      for (let i = 0; i < rawCandidates.length; i++) {
        const cand = String(rawCandidates[i]).trim();
        if (!cand || seen.has(cand)) continue;
        seen.add(cand);
        if (Array.from(cand).length === 1) {
          if (KANJI_CHAR_RE.test(cand)) kanjiSingle.push(cand);
          else otherSingle.push(cand);
        }
      }

      const ordered = kanjiSingle.length > 0 ? kanjiSingle.concat(otherSingle) : otherSingle.concat(rawCandidates);
      return {
        char: ordered[0] || "？",
        candidates: ordered.slice(0, 6),
        engine: "online",
        strokeCount: strokes.length
      };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  // ==========================================================================
  // 3. オフライン内蔵漢字認識エンジン（方向線素特徴 HOG 8x8x4 ＋ 画素密度 8x8）
  // ==========================================================================
  const IMG_SIZE = 48;
  const GRID = 8;
  const CELL = IMG_SIZE / GRID; // 6px
  const FEAT_DIM = GRID * GRID * 4 + GRID * GRID; // 256 + 64 = 320次元

  const localTemplates = new Map(); // char -> Float32Array[]（複数書体テンプレート）
  let workCanvas = null;
  let workCtx = null;

  function ensureWorkCanvas() {
    if (!workCanvas) {
      workCanvas = document.createElement("canvas");
      workCanvas.width = IMG_SIZE;
      workCanvas.height = IMG_SIZE;
      workCtx = workCanvas.getContext("2d", { willReadFrequently: true });
    }
    return workCtx;
  }

  // 画像データ（アルファチャンネル）からバウンディングボックス正規化＋320次元方向線素特徴を抽出
  function extractFeaturesFromCanvas(sourceCanvas) {
    const sCtx = sourceCanvas.getContext("2d", { willReadFrequently: true });
    const src = sCtx.getImageData(0, 0, IMG_SIZE, IMG_SIZE).data;

    let minX = IMG_SIZE;
    let minY = IMG_SIZE;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < IMG_SIZE; y++) {
      for (let x = 0; x < IMG_SIZE; x++) {
        const a = src[(y * IMG_SIZE + x) * 4 + 3];
        if (a > 24) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < minX || maxY < minY) return null;

    // 40×40領域の中央へアスペクト比を保ちつつスケーリング配置
    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const normCanvas = document.createElement("canvas");
    normCanvas.width = IMG_SIZE;
    normCanvas.height = IMG_SIZE;
    const nCtx = normCanvas.getContext("2d", { willReadFrequently: true });
    const targetSpan = 38;
    const scale = targetSpan / Math.max(bw, bh, 10);
    const dw = bw * scale;
    const dh = bh * scale;
    const dx = (IMG_SIZE - dw) * 0.5;
    const dy = (IMG_SIZE - dh) * 0.5;
    nCtx.drawImage(sourceCanvas, minX, minY, bw, bh, dx, dy, dw, dh);

    const norm = nCtx.getImageData(0, 0, IMG_SIZE, IMG_SIZE).data;
    const raw = new Float32Array(IMG_SIZE * IMG_SIZE);
    for (let i = 0; i < IMG_SIZE * IMG_SIZE; i++) {
      raw[i] = norm[i * 4 + 3] / 255;
    }

    // 軽めの3x3ガウス平滑化で位置ズレ耐性を向上
    const img = new Float32Array(IMG_SIZE * IMG_SIZE);
    for (let y = 1; y < IMG_SIZE - 1; y++) {
      const row = y * IMG_SIZE;
      for (let x = 1; x < IMG_SIZE - 1; x++) {
        img[row + x] =
          (raw[row - IMG_SIZE + x - 1] + 2 * raw[row - IMG_SIZE + x] + raw[row - IMG_SIZE + x + 1] +
            2 * raw[row + x - 1] + 4 * raw[row + x] + 2 * raw[row + x + 1] +
            raw[row + IMG_SIZE + x - 1] + 2 * raw[row + IMG_SIZE + x] + raw[row + IMG_SIZE + x + 1]) / 16;
      }
    }

    const hog = new Float32Array(GRID * GRID * 4);
    const density = new Float32Array(GRID * GRID);

    for (let y = 1; y < IMG_SIZE - 1; y++) {
      const cy = Math.min(GRID - 1, Math.floor(y / CELL));
      const row = y * IMG_SIZE;
      for (let x = 1; x < IMG_SIZE - 1; x++) {
        const cx = Math.min(GRID - 1, Math.floor(x / CELL));
        const val = img[row + x];
        density[cy * GRID + cx] += val;

        // Sobel勾配で線の向き（4方向：横・縦・右斜め・左斜め）を抽出
        const gx =
          -img[row - IMG_SIZE + x - 1] + img[row - IMG_SIZE + x + 1] -
          2 * img[row + x - 1] + 2 * img[row + x + 1] -
          img[row + IMG_SIZE + x - 1] + img[row + IMG_SIZE + x + 1];
        const gy =
          -img[row - IMG_SIZE + x - 1] - 2 * img[row - IMG_SIZE + x] - img[row - IMG_SIZE + x + 1] +
          img[row + IMG_SIZE + x - 1] + 2 * img[row + IMG_SIZE + x] + img[row + IMG_SIZE + x + 1];

        const mag = Math.hypot(gx, gy);
        if (mag > 0.04) {
          let angle = Math.atan2(gy, gx); // -PI..PI
          if (angle < 0) angle += Math.PI; // 0..PI
          const bin = Math.min(3, Math.floor((angle / Math.PI) * 4));
          hog[(cy * GRID + cx) * 4 + bin] += mag;
        }
      }
    }

    // HOGと密度それぞれをL2正規化して結合（方向特徴の重みをやや高める）
    let hogNorm = 0;
    for (let i = 0; i < hog.length; i++) hogNorm += hog[i] * hog[i];
    hogNorm = Math.sqrt(hogNorm) || 1;

    let denNorm = 0;
    for (let i = 0; i < density.length; i++) denNorm += density[i] * density[i];
    denNorm = Math.sqrt(denNorm) || 1;

    const feat = new Float32Array(FEAT_DIM);
    for (let i = 0; i < hog.length; i++) feat[i] = (hog[i] / hogNorm) * 0.78;
    for (let i = 0; i < density.length; i++) feat[hog.length + i] = (density[i] / denNorm) * 0.62;
    return feat;
  }

  function renderFontTemplate(ch, fontCss) {
    const ctx = ensureWorkCanvas();
    ctx.clearRect(0, 0, IMG_SIZE, IMG_SIZE);
    ctx.fillStyle = "#000000";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = fontCss;
    ctx.fillText(ch, IMG_SIZE * 0.5, IMG_SIZE * 0.52);
    return extractFeaturesFromCanvas(workCanvas);
  }

  function renderStrokesToFeatures(strokes) {
    // ユーザー手書きストロークを一定線幅で 48x48 Canvas に再描画し、フォント線幅と揃える
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < strokes.length; i++) {
      for (let j = 0; j < strokes[i].length; j++) {
        const p = strokes[i][j];
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      }
    }
    if (!isFinite(minX)) return null;

    const bw = Math.max(maxX - minX, 8);
    const bh = Math.max(maxY - minY, 8);
    const scale = 36 / Math.max(bw, bh);
    const ox = (IMG_SIZE - bw * scale) * 0.5;
    const oy = (IMG_SIZE - bh * scale) * 0.5;

    const ctx = ensureWorkCanvas();
    ctx.clearRect(0, 0, IMG_SIZE, IMG_SIZE);
    ctx.strokeStyle = "#000000";
    ctx.fillStyle = "#000000";
    ctx.lineWidth = 2.9;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (let i = 0; i < strokes.length; i++) {
      const s = strokes[i];
      if (s.length === 0) continue;
      if (s.length === 1) {
        ctx.beginPath();
        ctx.arc((s[0].x - minX) * scale + ox, (s[0].y - minY) * scale + oy, 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo((s[0].x - minX) * scale + ox, (s[0].y - minY) * scale + oy);
        for (let j = 1; j < s.length; j++) {
          ctx.lineTo((s[j].x - minX) * scale + ox, (s[j].y - minY) * scale + oy);
        }
        ctx.stroke();
      }
    }
    return extractFeaturesFromCanvas(workCanvas);
  }

  function preloadLocalTemplates(chars) {
    const fonts = [
      '400 38px "UD Digi Kyokasho N", "UD Digi Kyokasho NK", "Klee One", "Yu Gothic UI", sans-serif',
      '400 38px "BIZ UDPGothic", "Yu Gothic UI", "Meiryo", "Hiragino Sans", sans-serif'
    ];
    const allChars = new Set(chars || []);
    for (const ch of EXTRA_COMMON_KANJI) allChars.add(ch);

    allChars.forEach((ch) => {
      if (!ch || localTemplates.has(ch)) return;
      const vecs = [];
      for (let i = 0; i < fonts.length; i++) {
        const f = renderFontTemplate(ch, fonts[i]);
        if (f) vecs.push(f);
      }
      if (vecs.length > 0) localTemplates.set(ch, vecs);
    });
  }

  function dotProduct(a, b) {
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
    return sum;
  }

  function recognizeOffline(strokes, candidateChars) {
    if (candidateChars && candidateChars.length > 0) {
      preloadLocalTemplates(candidateChars);
    } else if (localTemplates.size === 0) {
      preloadLocalTemplates([]);
    }

    const inputFeat = renderStrokesToFeatures(strokes);
    if (!inputFeat) {
      return { char: "？", candidates: [], engine: "offline", strokeCount: strokes.length };
    }

    const scored = [];
    localTemplates.forEach((vecs, ch) => {
      let best = -1;
      for (let i = 0; i < vecs.length; i++) {
        const sim = dotProduct(inputFeat, vecs[i]);
        if (sim > best) best = sim;
      }
      scored.push({ ch, score: best });
    });

    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, 6);
    const bestScore = top[0] ? top[0].score : 0;

    // 類似度が極端に低い（文字になっていない落書き等）場合は不明扱い
    if (bestScore < 0.36) {
      return { char: "？", candidates: [], engine: "offline", strokeCount: strokes.length };
    }

    return {
      char: top[0].ch,
      candidates: top.map((t) => t.ch),
      engine: "offline",
      strokeCount: strokes.length
    };
  }

  // ==========================================================================
  // 4. 標準画数辞書（日本の常用漢字・小学校学習指導要領準拠・全解答漢字388字網羅）
  // ==========================================================================
  const STROKE_GROUPS = {
    1: "一",
    2: "人入力",
    3: "上下夕大小山川工子",
    4: "不中予井元公内円分化区友反天夫心戸手文方日月木欠止水犬氏",
    5: "付令以出功加包北半古右号司四外失左市必未末本札正民玉生用白目礼辺",
    6: "争仲休会伝兆光全共列印各合同名地好安年当成気灯老考自色虫血行衣",
    7: "位低佐体作児兵冷初別利努労図完対岐希形投折改材束来求決沖町臣良花芸言赤走足車近阪",
    8: "事京例具典刷卒協参受周和固国夜奈季学官定実岡底店府径念明松林果歩治法泣牧物画的直知芽苦英表金長門阜雨",
    9: "便係信前勇南単品城変客度建後思急昨栃栄浅海点発省祝神約美茨草要計軍追重面音風飛食香",
    10: "倉候借個値原夏家害宮孫島差席帯庫徒挙料書案梅残流浴時特笑訓記通連郡配馬高",
    11: "健側副唱商埼崎巣康敗教望梨械清理産票菜船貨週部都野陸雪鹿",
    12: "勝博場富媛散景暑最極温港満滋無然焼番登着童結給街覚賀量順道達開間隊飯",
    13: "働園塩愛感戦新業楽照福節続置群試辞遠鉄電",
    14: "察徳旗漁種算管練語説読関静熊",
    15: "億器標熱箱線縄課調輪選養潟",
    16: "機積録館",
    18: "観題顔類験",
    19: "鏡願",
    20: "競議"
  };

  const STANDARD_STROKE_COUNTS = new Map();
  Object.keys(STROKE_GROUPS).forEach((cntStr) => {
    const cnt = Number(cntStr);
    for (const ch of STROKE_GROUPS[cntStr]) {
      STANDARD_STROKE_COUNTS.set(ch, cnt);
    }
  });

  function getStandardStrokeCount(ch) {
    if (!ch) return null;
    return STANDARD_STROKE_COUNTS.has(ch) ? STANDARD_STROKE_COUNTS.get(ch) : null;
  }

  // 文字認識結果と書いた画数から1文字ごとの判定ステータスを決定
  function evaluateCharResult(expected, recognized, candidates, drawnStrokes) {
    const expectedStrokes = getStandardStrokeCount(expected);
    const drawn = Math.max(0, Math.floor(Number(drawnStrokes) || 0));
    if (drawn === 0) {
      return { status: "empty", expectedStrokes, drawnStrokes: 0, strokeMismatch: false };
    }
    if (recognized === expected) {
      const strokeMismatch = expectedStrokes !== null && drawn !== expectedStrokes;
      return {
        status: strokeMismatch ? "stroke_mismatch" : "exact",
        expectedStrokes,
        drawnStrokes: drawn,
        strokeMismatch
      };
    }
    const candList = Array.isArray(candidates) ? candidates : [];
    const isClose = candList.slice(1, 3).includes(expected);
    return {
      status: isClose ? "close" : "miss",
      expectedStrokes,
      drawnStrokes: drawn,
      strokeMismatch: false
    };
  }

  // ==========================================================================
  // 5. 公開ハイブリッド認識関数（オンライン優先 → 自動オフラインフォールバック）
  // ==========================================================================
  async function recognizeChar(strokes, logicalSize, candidateChars) {
    if (!strokes || strokes.length === 0) {
      return { char: "", candidates: [], engine: "empty", strokeCount: 0 };
    }

    if (typeof navigator === "undefined" || navigator.onLine !== false) {
      try {
        return await recognizeOnline(strokes, logicalSize);
      } catch (_) {
        // オフライン・CORS制限・タイムアウト時は内蔵エンジンへシームレスに切り替え
      }
    }

    return recognizeOffline(strokes, candidateChars);
  }

  window.KANJI_HANDWRITING = {
    createPad,
    recognizeChar,
    preloadLocalTemplates,
    getStandardStrokeCount,
    evaluateCharResult
  };
})();
