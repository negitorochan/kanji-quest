// 漢字クエスト 小4：iPad・マウス対応 手書きCanvas ＆ ハイブリッド漢字認識モジュール
// ・オンライン時：日本語手書きストローク認識APIで高精度に読み取り
// ・オフライン／通信エラー時：ブラウザ内蔵フォントから方向線素特徴（HOG＋密度）を生成し自動フォールバック
(function () {
  "use strict";

  const ONLINE_ENDPOINT = "https://inputtools.google.com/request?itc=ja-t-i0-handwrit&app=demopage";
  const ONLINE_TIMEOUT_MS = 4500;
  const KANJI_CHAR_RE = /^[\u3400-\u4DBF\u4E00-\u9FFF\u3005]$/;
  // 全マス共通のApple Pencil最終検出時刻（1文字目→2文字目へ手を移動した直後の手のひら誤タッチも防ぐ）
  let lastGlobalPenActiveAt = 0;
  let lastOnlineError = "";

  // 文部科学省 小学校教育漢字 全1,026字（オンライン候補に簡体字・異体字が混ざった際、日本の教育漢字を優先するため）
  const ELEMENTARY_KANJI_SET = new Set(
    "一右雨円王音下火花貝学気九休玉金空月犬見五口校左三山子四糸字耳七車手十出女小上森人水正生青夕石赤千川先早草足村大男竹中虫町天田土二日入年白八百文木本名目立力林六" +
    "引羽雲園遠何科夏家歌画回会海絵外角楽活間丸岩顔汽記帰弓牛魚京強教近兄形計元言原戸古午後語工公広交光考行高黄合谷国黒今才細作算止市矢姉思紙寺自時室社弱首秋週春書少場色食心新親図数西声星晴切雪船線前組走多太体台地池知茶昼長鳥朝直通弟店点電刀冬当東答頭同道読内南肉馬売買麦半番父風分聞米歩母方北毎妹万明鳴毛門夜野友用曜来里理話" +
    "悪安暗医委意育員院飲運泳駅央横屋温化荷界開階寒感漢館岸起期客究急級宮球去橋業曲局銀区苦具君係軽血決研県庫湖向幸港号根祭皿仕死使始指歯詩次事持式実写者主守取酒受州拾終習集住重宿所暑助昭消商章勝乗植申身神真深進世整昔全相送想息速族他打対待代第題炭短談着注柱丁帳調追定庭笛鉄転都度投豆島湯登等動童農波配倍箱畑発反坂板皮悲美鼻筆氷表秒病品負部服福物平返勉放味命面問役薬由油有遊予羊洋葉陽様落流旅両緑礼列練路和" +
    "愛案以衣位茨印英栄媛塩岡億加果貨課芽賀改械害街各覚潟完官管関観願岐希季旗器機議求泣給挙漁共協鏡競極熊訓軍郡群径景芸欠結建健験固功好香候康佐差菜最埼材崎昨札刷察参産散残氏司試児治滋辞鹿失借種周祝順初松笑唱焼照城縄臣信井成省清静席積折節説浅戦選然争倉巣束側続卒孫帯隊達単置仲沖兆低底的典伝徒努灯働特徳栃奈梨熱念敗梅博阪飯飛必票標不夫付府阜富副兵別辺変便包法望牧末満未民無約勇要養浴利陸良料量輪類令冷例連老労録" +
    "圧囲移因永営衛易益液演応往桜可仮価河過快解格確額刊幹慣眼紀基寄規喜技義逆久旧救居許境均禁句型経潔件険検限現減故個護効厚耕航鉱構興講告混査再災妻採際在財罪殺雑酸賛士支史志枝師資飼示似識質舎謝授修述術準序招証象賞条状常情織職制性政勢精製税責績接設絶祖素総造像増則測属率損貸態団断築貯張停提程適統堂銅導得毒独任燃能破犯判版比肥非費備評貧布婦武復複仏粉編弁保墓報豊防貿暴脈務夢迷綿輸余容略留領歴" +
    "胃異遺域宇映延沿恩我灰拡革閣割株干巻看簡危机揮貴疑吸供胸郷勤筋系敬警劇激穴券絹権憲源厳己呼誤后孝皇紅降鋼刻穀骨困砂座済裁策冊蚕至私姿視詞誌磁射捨尺若樹収宗就衆従縦縮熟純処署諸除承将傷障蒸針仁垂推寸盛聖誠舌宣専泉洗染銭善奏窓創装層操蔵臓存尊退宅担探誕段暖値宙忠著庁頂腸潮賃痛敵展討党糖届難乳認納脳派拝背肺俳班晩否批秘俵腹奮並陛閉片補暮宝訪亡忘棒枚幕密盟模訳郵優預幼欲翌乱卵覧裏律臨朗論"
  );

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
    const onStrokeMove = typeof opts.onStrokeMove === "function" ? opts.onStrokeMove : () => {};
    const onStrokeEnd = typeof opts.onStrokeEnd === "function" ? opts.onStrokeEnd : () => {};
    const strokeColor = opts.strokeColor || "#182032";

    const ctx = canvas.getContext("2d");
    const strokes = []; // 各画: [{ x, y, t }, ...]（論理座標系 0..logicalSize）
    let currentStroke = null;
    let activePointerId = null;
    let activePointerType = "";
    let strokeStartOrigin = 0;
    let strokeDownPerfMs = 0;
    let lastPointerActivityPerfMs = 0;
    let lastMovePerfMs = 0;
    let lastPointTime = -1;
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
      // Apple Pencil の getCoalescedEvents() でも各点の正確な時刻差を保つため event.timeStamp を優先利用
      // （時計基準が異なるブラウザ環境での異常値を防ぐため performance.now() と近い基準のときのみ採用）
      const perfNow = performance.now();
      const rawNow =
        typeof e.timeStamp === "number" && e.timeStamp > 0 && Math.abs(e.timeStamp - perfNow) < 60000
          ? e.timeStamp
          : perfNow;
      if (strokes.length === 0 && !currentStroke) {
        strokeStartOrigin = rawNow;
        lastPointTime = -1;
      }
      let t = Math.max(0, Math.round(rawNow - strokeStartOrigin));
      // 同一タイムスタンプ連発による速度計算破綻を防ぐため厳密単調増加を保証
      if (t <= lastPointTime) {
        t = lastPointTime + 1;
      }
      lastPointTime = t;
      return { x, y, t };
    }

    function isLikelyPalmTouch(e) {
      if (e.pointerType !== "touch") return false;
      const nowPerf = performance.now();
      const sincePen = lastGlobalPenActiveAt > 0 ? nowPerf - lastGlobalPenActiveAt : Infinity;
      // Apple Pencil で筆記中・別マスへ移動した直後（1.5秒以内）の手のひら・誤タッチを全マス共通で除外
      if (sincePen < 1500) {
        return true;
      }
      // iPad/iPhone の通常の指タッチ（WebKitでは直径 35〜60px 前後になる）を誤除外しないよう、
      // 明らかな手のひらベタ置き（ペン使用直後は 72px超、通常指入力時は 96px超）のみ除外
      const palmThreshold = sincePen < 10000 ? 72 : 96;
      if (
        (typeof e.width === "number" && e.width > palmThreshold) ||
        (typeof e.height === "number" && e.height > palmThreshold)
      ) {
        return true;
      }
      return false;
    }

    function strokeSpanSq(pts) {
      if (!pts || pts.length < 2) return 0;
      let minX = pts[0].x, maxX = pts[0].x, minY = pts[0].y, maxY = pts[0].y;
      for (let i = 1; i < pts.length; i++) {
        if (pts[i].x < minX) minX = pts[i].x;
        if (pts[i].x > maxX) maxX = pts[i].x;
        if (pts[i].y < minY) minY = pts[i].y;
        if (pts[i].y > maxY) maxY = pts[i].y;
      }
      const dx = maxX - minX;
      const dy = maxY - minY;
      return dx * dx + dy * dy;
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

    function releaseCaptureSafe(pid) {
      if (pid === null || pid === undefined) return;
      try {
        if (typeof canvas.hasPointerCapture === "function" && canvas.hasPointerCapture(pid)) {
          canvas.releasePointerCapture(pid);
        }
      } catch (_) {}
    }

    // 進行中のストロークを安全に終了・確定（または破棄）してポインタロックを確実に解放
    function concludeActiveStroke(mode) {
      if (activePointerId === null && !currentStroke) return;
      const prevId = activePointerId;
      const prevType = activePointerType;
      const stroke = currentStroke;
      const nowPerf = performance.now();
      if (prevType === "pen") lastGlobalPenActiveAt = nowPerf;
      releaseCaptureSafe(prevId);

      currentStroke = null;
      activePointerId = null;
      activePointerType = "";
      lastPointerActivityPerfMs = 0;
      lastMovePerfMs = 0;
      onStrokeEnd();

      if (stroke && stroke.length > 0 && mode !== "discard") {
        const isCanceled = mode === "cancel";
        const spanSq = strokeSpanSq(stroke);
        const holdMs = Math.max(0, nowPerf - strokeDownPerfMs);
        // iPadOS の誤ジェスチャーキャンセル時の極小ノイズ画（移動4px未満）は破棄
        const isTinyCancelNoise = isCanceled && spanSq < 16;
        // ペン使用直後（5秒以内）に指が一瞬かすった極短タップ（1点・18ms未満）のみ破棄（指入力時の意図した点画は保持）
        const isAccidentalTouchTap =
          prevType === "touch" &&
          stroke.length === 1 &&
          holdMs < 18 &&
          lastGlobalPenActiveAt > 0 &&
          nowPerf - lastGlobalPenActiveAt < 5000;

        if (!isTinyCancelNoise && !isAccidentalTouchTap) {
          strokes.push(stroke);
        }
      }
      redraw();
      onChange(strokes.length);
    }

    function handlePointerDown(e) {
      if (disabled) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const nowPerf = performance.now();

      if (e.pointerType === "pen") {
        lastGlobalPenActiveAt = nowPerf;
        // 手のひらや指が先に画面へ着地していても、Apple Pencil が触れたら即座にペン描画を優先する
        if (activePointerId !== null && activePointerType === "touch") {
          concludeActiveStroke("discard");
        }
      } else if (isLikelyPalmTouch(e)) {
        if (e.cancelable !== false) e.preventDefault();
        return;
      }

      if (activePointerId !== null) {
        // iOS/iPadOS で pointerup が取りこぼされて詰まったゴーストポインタを自動回復
        const staleMs = lastPointerActivityPerfMs > 0 ? nowPerf - lastPointerActivityPerfMs : 0;
        if (activePointerId === e.pointerId || staleMs > 1200) {
          concludeActiveStroke("commit");
        } else {
          // 現実に別指で描画中なら2本目以降を無視
          return;
        }
      }

      if (e.cancelable !== false) e.preventDefault();
      resize();
      activePointerId = e.pointerId;
      activePointerType = e.pointerType || "";
      strokeDownPerfMs = nowPerf;
      lastPointerActivityPerfMs = nowPerf;
      lastMovePerfMs = nowPerf;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (_) {}

      const pt = getPoint(e);
      currentStroke = [pt];
      onStrokeStart({ pointerType: activePointerType, x: pt.x, y: pt.y, logicalSize });
      redraw();
    }

    function handlePointerMove(e) {
      if (disabled || activePointerId !== e.pointerId || !currentStroke) return;
      if (e.cancelable !== false) e.preventDefault();
      const nowPerf = performance.now();
      const dtMs = Math.max(4, lastMovePerfMs > 0 ? nowPerf - lastMovePerfMs : 16);
      lastPointerActivityPerfMs = nowPerf;
      if (e.pointerType === "pen") lastGlobalPenActiveAt = nowPerf;

      // マスサイズに比例した最小距離閾値で過剰な微細ノイズ点を抑えつつ滑らかに記録
      const minStep = Math.max(2.0, logicalSize * 0.011);
      const minStepSq = minStep * minStep;
      const events = typeof e.getCoalescedEvents === "function" ? e.getCoalescedEvents() : [e];
      const list = events && events.length > 0 ? events : [e];
      let added = false;
      let totalDist = 0;
      for (let i = 0; i < list.length; i++) {
        const pt = getPoint(list[i]);
        const prev = currentStroke[currentStroke.length - 1];
        const dx = pt.x - prev.x;
        const dy = pt.y - prev.y;
        const distSq = dx * dx + dy * dy;
        if (distSq >= minStepSq) {
          currentStroke.push(pt);
          totalDist += Math.sqrt(distSq);
          added = true;
        }
      }
      if (added) {
        lastMovePerfMs = nowPerf;
        onStrokeMove({
          dist: totalDist,
          dtMs,
          speed: totalDist / dtMs,
          normSpeed: (totalDist / Math.max(120, logicalSize)) / (dtMs / 1000),
          logicalSize,
          pointerType: activePointerType
        });
        redraw();
      }
    }

    function finishStroke(e) {
      if (activePointerId === null || activePointerId !== e.pointerId || !currentStroke) return;
      if (e.type !== "lostpointercapture" && e.cancelable !== false) {
        e.preventDefault();
      }
      concludeActiveStroke(e.type === "pointercancel" ? "cancel" : "commit");
    }

    function handleWindowPointerEnd(e) {
      if (activePointerId === null || activePointerId !== e.pointerId || !currentStroke) return;
      concludeActiveStroke(e.type === "pointercancel" ? "cancel" : "commit");
    }

    function handleWindowBlurOrHide() {
      if (activePointerId !== null || currentStroke) {
        concludeActiveStroke("commit");
      }
    }

    // iPad/iPhone Safari での画面スクロール・ピンチ拡大・長押し選択を確実に防ぐ
    function blockTouch(e) {
      if (!disabled && e.cancelable !== false) e.preventDefault();
    }

    canvas.addEventListener("pointerdown", handlePointerDown);
    canvas.addEventListener("pointermove", handlePointerMove);
    canvas.addEventListener("pointerup", finishStroke);
    canvas.addEventListener("pointercancel", finishStroke);
    canvas.addEventListener("lostpointercapture", finishStroke);
    canvas.addEventListener("touchstart", blockTouch, { passive: false });
    canvas.addEventListener("touchmove", blockTouch, { passive: false });
    canvas.addEventListener("gesturestart", blockTouch, { passive: false });
    canvas.addEventListener("gesturechange", blockTouch, { passive: false });
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("pointerup", handleWindowPointerEnd);
      window.addEventListener("pointercancel", handleWindowPointerEnd);
      window.addEventListener("blur", handleWindowBlurOrHide);
    }
    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      document.addEventListener("visibilitychange", handleWindowBlurOrHide);
    }

    resize();

    return {
      resize,
      clear() {
        const wasDrawing = activePointerId !== null || Boolean(currentStroke);
        releaseCaptureSafe(activePointerId);
        strokes.length = 0;
        currentStroke = null;
        activePointerId = null;
        activePointerType = "";
        lastPointerActivityPerfMs = 0;
        lastMovePerfMs = 0;
        if (wasDrawing) onStrokeEnd();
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
        const wasDrawing = activePointerId !== null || Boolean(currentStroke);
        releaseCaptureSafe(activePointerId);
        strokes.length = 0;
        if (Array.isArray(nextStrokes)) {
          for (let i = 0; i < nextStrokes.length; i++) {
            strokes.push(nextStrokes[i].map((p) => ({ x: p.x, y: p.y, t: p.t })));
          }
        }
        currentStroke = null;
        activePointerId = null;
        activePointerType = "";
        lastPointerActivityPerfMs = 0;
        lastMovePerfMs = 0;
        if (wasDrawing) onStrokeEnd();
        redraw();
        onChange(strokes.length);
      },
      getLogicalSize() {
        return logicalSize;
      },
      setDisabled(flag) {
        disabled = Boolean(flag);
        if (disabled && (activePointerId !== null || currentStroke)) {
          concludeActiveStroke("commit");
        }
      },
      toDataURL() {
        // 答え合わせ比較用の高解像度画像（背景透明・筆跡くっきり）
        return canvas.toDataURL("image/png");
      },
      destroy() {
        const wasDrawing = activePointerId !== null || Boolean(currentStroke);
        releaseCaptureSafe(activePointerId);
        currentStroke = null;
        activePointerId = null;
        activePointerType = "";
        lastPointerActivityPerfMs = 0;
        lastMovePerfMs = 0;
        if (wasDrawing) onStrokeEnd();
        canvas.removeEventListener("pointerdown", handlePointerDown);
        canvas.removeEventListener("pointermove", handlePointerMove);
        canvas.removeEventListener("pointerup", finishStroke);
        canvas.removeEventListener("pointercancel", finishStroke);
        canvas.removeEventListener("lostpointercapture", finishStroke);
        canvas.removeEventListener("touchstart", blockTouch);
        canvas.removeEventListener("touchmove", blockTouch);
        canvas.removeEventListener("gesturestart", blockTouch);
        canvas.removeEventListener("gesturechange", blockTouch);
        if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
          window.removeEventListener("pointerup", handleWindowPointerEnd);
          window.removeEventListener("pointercancel", handleWindowPointerEnd);
          window.removeEventListener("blur", handleWindowBlurOrHide);
        }
        if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
          document.removeEventListener("visibilitychange", handleWindowBlurOrHide);
        }
      }
    };
  }

  // ==========================================================================
  // 2. オンライン手書き認識（Google Input Tools 日本語手書きエンドポイント）
  // ==========================================================================
  // iPad高密度ストロークを認識最適な点列（重複除去・折れ角保持・単調増加時刻・極小文字の中央補正）へ整形
  function normalizeInkForOnline(strokes, logicalSize, normSize) {
    const baseScale = logicalSize > 0 ? normSize / logicalSize : 1;

    // 全体の外接矩形を計算（極端に小さく端に寄って書かれた場合のみ縦横比を保って中央へ適度拡大）
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < strokes.length; i++) {
      for (let j = 0; j < strokes[i].length; j++) {
        const px = strokes[i][j].x * baseScale;
        const py = strokes[i][j].y * baseScale;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
    }
    const bw = isFinite(minX) ? Math.max(1, maxX - minX) : normSize;
    const bh = isFinite(minY) ? Math.max(1, maxY - minY) : normSize;
    const maxSpan = Math.max(bw, bh);
    let fitScale = 1;
    let offX = 0;
    let offY = 0;
    if (isFinite(minX) && maxSpan < normSize * 0.45 && maxSpan >= 6) {
      fitScale = Math.min(2.2, (normSize * 0.68) / maxSpan);
      offX = (normSize - bw * fitScale) * 0.5 - minX * fitScale;
      offY = (normSize - bh * fitScale) * 0.5 - minY * fitScale;
    }

    let lastGlobalT = -1;
    const ink = [];

    for (let i = 0; i < strokes.length; i++) {
      const s = strokes[i];
      if (!s || s.length === 0) continue;

      // まず正規化座標列へ変換し、重複座標を除外
      const rawNorm = [];
      for (let j = 0; j < s.length; j++) {
        const x = Math.max(0, Math.min(normSize, Math.round(s[j].x * baseScale * fitScale + offX)));
        const y = Math.max(0, Math.min(normSize, Math.round(s[j].y * baseScale * fitScale + offY)));
        const rawT = typeof s[j].t === "number" && s[j].t >= 0 ? Math.round(s[j].t) : (j * 16);
        if (rawNorm.length > 0 && rawNorm[rawNorm.length - 1].x === x && rawNorm[rawNorm.length - 1].y === y) {
          continue;
        }
        rawNorm.push({ x, y, t: rawT });
      }

      // 端点・折れ角頂点（前後進行方向が大きく変わる点）を確実に残しつつ、微細ノイズ（約3.2px未満）を間引く
      const clean = [];
      for (let j = 0; j < rawNorm.length; j++) {
        const cur = rawNorm[j];
        const isFirst = j === 0;
        const isLast = j === rawNorm.length - 1;
        if (isFirst || isLast) {
          clean.push(cur);
          continue;
        }
        const prev = clean[clean.length - 1];
        const dx = cur.x - prev.x;
        const dy = cur.y - prev.y;
        const distSq = dx * dx + dy * dy;

        // 先読み折れ角判定（prev -> cur と cur -> next のなす角が大きい「角の頂点」は距離が短くても残す）
        let isCorner = false;
        const next = rawNorm[j + 1];
        const v1x = dx, v1y = dy;
        const v2x = next.x - cur.x, v2y = next.y - cur.y;
        const m1 = Math.hypot(v1x, v1y);
        const m2 = Math.hypot(v2x, v2y);
        if (m1 >= 1.5 && m2 >= 1.5) {
          const cos = (v1x * v2x + v1y * v2y) / (m1 * m2);
          if (cos < 0.72) isCorner = true; // 約44度以上の折れ角・ハネの頂点
        }
        if (isCorner || distSq >= 10) {
          clean.push(cur);
        }
      }

      // 1画あたりの点数が多すぎる場合は均等間引き（上限48点・始点と終点は厳守）
      let sampled = clean;
      if (clean.length > 48) {
        sampled = [clean[0]];
        const step = (clean.length - 1) / 47;
        for (let k = 1; k < 47; k++) {
          sampled.push(clean[Math.round(k * step)]);
        }
        sampled.push(clean[clean.length - 1]);
      }

      // 厳密に単調増加するタイムスタンプを生成
      const xs = [];
      const ys = [];
      const ts = [];
      for (let j = 0; j < sampled.length; j++) {
        let t = sampled[j].t;
        if (j === 0 && lastGlobalT >= 0 && t <= lastGlobalT) {
          t = lastGlobalT + 40;
        } else if (t <= lastGlobalT) {
          t = lastGlobalT + 8;
        }
        lastGlobalT = t;
        xs.push(sampled[j].x);
        ys.push(sampled[j].y);
        ts.push(t);
      }
      if (xs.length > 0) ink.push([xs, ys, ts]);
    }
    return ink;
  }

  async function requestOnlineOnce(payload) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), ONLINE_TIMEOUT_MS) : null;
    try {
      const res = await fetch(ONLINE_ENDPOINT, {
        method: "POST",
        mode: "cors",
        credentials: "omit",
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
      return rawCandidates;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function recognizeOnline(strokes, logicalSize, candidateChars) {
    const normSize = 240;
    const ink = normalizeInkForOnline(strokes, logicalSize, normSize);
    if (ink.length === 0) {
      throw new Error("Empty ink");
    }

    const payload = {
      app_version: 0.4,
      api_level: "537.36",
      device: (typeof navigator !== "undefined" && navigator.userAgent) || "Mozilla/5.0",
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

    let rawCandidates;
    try {
      rawCandidates = await requestOnlineOnce(payload);
    } catch (_) {
      // iPad Wi-Fi の一時的な揺らぎ対策で1回だけリトライ
      rawCandidates = await requestOnlineOnce(payload);
    }

    const knownSet = new Set(ELEMENTARY_KANJI_SET);
    if (Array.isArray(candidateChars)) {
      for (let i = 0; i < candidateChars.length; i++) knownSet.add(candidateChars[i]);
    }

    // 漢字1文字候補を優先（例：「口」とカタカナ「ロ」の誤判定防止）
    // さらに先頭に日本の教育漢字でない簡体字・JIS外異体字が来た場合、直下にある日本の教育漢字を優先する
    // （※教育漢字同士の順位は絶対に動かさず、別漢字の誤字を甘くしない）
    const elemKanji = [];
    const otherKanji = [];
    const otherSingle = [];
    const seen = new Set();
    for (let i = 0; i < rawCandidates.length; i++) {
      const cand = String(rawCandidates[i]).trim();
      if (!cand || seen.has(cand)) continue;
      seen.add(cand);
      if (Array.from(cand).length === 1) {
        if (KANJI_CHAR_RE.test(cand)) {
          if (knownSet.has(cand)) elemKanji.push(cand);
          else otherKanji.push(cand);
        } else {
          otherSingle.push(cand);
        }
      }
    }

    let ordered;
    if (elemKanji.length > 0) {
      // 1位が教育漢字でなく、かつ上位3候補以内に教育漢字がある場合は日本の教育漢字を優先
      const firstKanji = rawCandidates.find((c) => Array.from(String(c).trim()).length === 1 && KANJI_CHAR_RE.test(String(c).trim()));
      const firstIsElem = firstKanji && knownSet.has(String(firstKanji).trim());
      if (firstIsElem) {
        ordered = elemKanji.concat(otherKanji, otherSingle);
      } else {
        const topSlice = rawCandidates.slice(0, 4).map((c) => String(c).trim());
        const hasNearElem = topSlice.some((c) => Array.from(c).length === 1 && knownSet.has(c));
        ordered = hasNearElem
          ? elemKanji.concat(otherKanji, otherSingle)
          : otherKanji.concat(elemKanji, otherSingle);
      }
    } else if (otherKanji.length > 0) {
      ordered = otherKanji.concat(otherSingle);
    } else {
      ordered = otherSingle.concat(rawCandidates);
    }

    return {
      char: ordered[0] || "？",
      candidates: ordered.slice(0, 6),
      engine: "online",
      strokeCount: strokes.length
    };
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

  let templatesLoadedWithWebFont = false;
  let lastPreloadChars = [];

  function preloadLocalTemplates(chars, forceRebuild) {
    const fonts = [
      '600 38px "Klee One", "UD Digi Kyokasho N", "Hiragino Maru Gothic ProN", "Yu Gothic UI", sans-serif',
      '400 38px "UD Digi Kyokasho N", "UD Digi Kyokasho NK", "Klee One", "Hiragino Sans", "Yu Gothic UI", sans-serif',
      '600 38px "BIZ UDPGothic", "Hiragino Sans", "Yu Gothic UI", "Meiryo", sans-serif'
    ];
    if (Array.isArray(chars) && chars.length > 0) lastPreloadChars = chars.slice();
    if (forceRebuild) localTemplates.clear();

    const allChars = new Set(chars || lastPreloadChars || []);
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

    // iPad等で Webフォント（Klee One）読み込み完了後にテンプレートを自動再構築して精度を安定させる
    if (!templatesLoadedWithWebFont && typeof document !== "undefined" && document.fonts && document.fonts.ready) {
      templatesLoadedWithWebFont = true;
      document.fonts.ready.then(() => {
        if (localTemplates.size > 0) {
          preloadLocalTemplates(lastPreloadChars, true);
        }
      }).catch(() => {});
    }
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

    const drawnCount = strokes.length;
    const scored = [];
    localTemplates.forEach((vecs, ch) => {
      let best = -1;
      for (let i = 0; i < vecs.length; i++) {
        const sim = dotProduct(inputFeat, vecs[i]);
        if (sim > best) best = sim;
      }
      // 標準画数辞書がある漢字は画数近接スコアを緩やかに加味（1〜2画ズレは許容しつつ別画数誤認を大幅軽減）
      const stdStrokes = getStandardStrokeCount(ch);
      let adjusted = best;
      if (stdStrokes !== null) {
        const diff = Math.abs(drawnCount - stdStrokes);
        if (diff === 0) adjusted += 0.065;
        else if (diff === 1) adjusted += 0.025;
        else if (diff >= 3) adjusted -= Math.min(0.14, (diff - 2) * 0.032);
      }
      scored.push({ ch, score: adjusted, rawScore: best });
    });

    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, 6);
    const bestRawScore = top[0] ? top[0].rawScore : 0;

    // 類似度が極端に低い（文字になっていない落書き等）場合は不明扱い
    if (bestRawScore < 0.34) {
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
  // 4. 標準画数辞書（日本の常用漢字・小学校学習指導要領準拠・教育漢字全1,026字＋基本漢字網羅）
  // ==========================================================================
  const STROKE_GROUPS = {
    1: "一",
    2: "人入力二七八九十刀丁",
    3: "上下夕大小山川工子三千万口女土丸弓才久士干己寸亡",
    4: "不中予井元公内円分化区友反天夫心戸手文方日月木欠止水犬氏五六父今火牛毛王太切引午少支比仏尺収仁片",
    5: "付令以出功加包北半古右号司四外失左市必未末本札正民玉生用白目礼辺母兄広冬田石立布皮主他矢台央去皿仕写申世打代氷平由圧永可刊旧句史示犯弁穴冊処庁幼",
    6: "争仲休会伝兆光全共列印各合同名地好安年当成気灯老考自色虫血行衣百耳先西早多竹字羊米肉池机糸羽回交寺毎曲向死次式守州有両因仮件再在団任宇灰危吸后至舌存宅",
    7: "位低佐体作児兵冷初別利努労図完対岐希形投折改材束来求決沖町臣良花芸言赤走足車近阪声男弟売返医麦豆谷社角貝見村何汽里究局君住助身坂役囲応快技均告志似序条状判防余我系孝困私否批忘乱卵災",
    8: "事京例具典刷卒協参受周和固国夜奈季学官定実岡底店府径念明松林果歩治法泣牧物画的直知芽苦英表金長門阜雨姉妹昔東青空使始泳岩委育岸幸者取所波板服放味命油往価河効居枝舎招制性版肥非武毒延沿拡供券呼刻若宗承垂宙忠担届乳拝並宝枚注易妻述",
    9: "便係信前勇南単品城変客度建後思急昨栃栄浅海点発省祝神約美茨草要計軍追重面音風飛食香首昼春秋狭茶星持待送洗怒室負科活屋界級研県指昭相拾乗炭柱畑秒洋紀型故厚逆限査政祖則保迷独胃映革巻看皇紅砂姿宣専泉染奏退段派背肺律",
    10: "倉候借個値原夏家害宮孫島差席帯庫徒挙料書案梅残流浴時特笑訓記通連郡配馬高校弱起病紙真帰員院荷根酒消息速庭倍勉旅益桜格耕航財殺師修素造能破粉脈容留恩株胸降骨座蚕射従純将針展討党納俳班秘俵朗除陛",
    11: "健側副唱商埼崎巣康敗教望梨械清理産票菜船貨週部都野陸雪鹿強黒黄動閉終転脱猫鳥魚窓偽悪得細組球祭習宿章深進族第帳笛問移液眼基寄規救許経険現混採授術常情責接設断張停堂貧婦務略率異域郷済視捨推盛探著頂脳訪密訳郵欲翌",
    12: "勝博場富媛散景暑最極温港満滋無然焼番登着童結給街覚賀量順道達開間隊飯朝短遅軽森雲絵飲買集運落喜痛湖椅筆善晴答階寒期歯植湯等悲遊葉陽営過検減証象税絶測属貸貯提程統費備評復報貿割揮貴勤筋敬裁策就衆詞創装尊晩補棒",
    13: "働園塩愛感戦新業楽照福節続置群試辞遠鉄電暗話寝数漢詩農路解幹義禁鉱罪資飼準勢損墓豊夢絹源署傷蒸聖誠暖腸賃腹幕盟預裏意想",
    14: "察徳旗漁種算管練語説読関静熊寡緑歌聞駅誤鳴銀鼻様演慣境構雑酸精製総像増適銅複綿領歴閣疑誌磁穀層銭認暮模際態障",
    15: "億器標熱箱線縄課調輪選養潟横談確潔賛質編暴導遺劇権諸熟蔵潮誕敵論賞",
    16: "機積録館頭薬橋親整衛興築燃輸激憲鋼樹縦操糖奮",
    17: "醜優講謝績厳縮覧",
    18: "観題顔類験曜額織職簡難臨",
    19: "鏡願識警臓",
    20: "競議護"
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
        const res = await recognizeOnline(strokes, logicalSize, candidateChars);
        lastOnlineError = "";
        return res;
      } catch (err) {
        // オフライン・CORS制限・タイムアウト時は内蔵エンジンへシームレスに切り替え
        lastOnlineError = err && err.message ? String(err.message) : String(err || "unknown");
        if (typeof console !== "undefined" && console.warn) {
          console.warn("[KANJI_HANDWRITING] オンライン認識からオフラインへ切替:", lastOnlineError);
        }
      }
    }

    return recognizeOffline(strokes, candidateChars);
  }

  function getLastOnlineError() {
    return lastOnlineError;
  }

  function resetPenStateForTest() {
    lastGlobalPenActiveAt = 0;
  }

  window.KANJI_HANDWRITING = {
    createPad,
    recognizeChar,
    preloadLocalTemplates,
    getStandardStrokeCount,
    evaluateCharResult,
    normalizeInkForOnline,
    getLastOnlineError,
    resetPenStateForTest
  };
})();
