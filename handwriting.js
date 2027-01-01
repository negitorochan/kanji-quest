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
  // 1. iPad / Apple Pencil / タッチ / マウス対応 手書きパッド（ペン・毛筆対応）
  // ==========================================================================

  /**
   * 1画の点列から毛筆（筆）の太さプロファイル・折れ・止め/ハネ/払い・余韻先端を計算する純粋関数
   */
  function clampStrokeWidthScale(scale) {
    const n = Number(scale);
    if (!Number.isFinite(n) || n <= 0) return 1.0;
    return Math.max(0.30, Math.min(1.8, n));
  }

  function computeBrushProfile(pts, logicalSize, isFinished, endDwellMs, widthScale) {
    const size = Math.max(120, Number(logicalSize) || 200);
    const wScale = clampStrokeWidthScale(widthScale);
    const dwell = Math.max(0, Math.min(1800, Number(endDwellMs) || 0));
    const effDwell = Math.max(0, dwell - 140); // 140msまでは通常止めとし、急な墨だまり膨張を防ぐ
    const baseWidth = Math.max(4.5, size * 0.042) * wScale;
    const baseR = baseWidth * 0.50;

    if (!pts || pts.length <= 1) {
      const dotR = baseR * (1.02 + Math.min(0.22, effDwell / 3600));
      return {
        isDot: true,
        baseR,
        dotRadius: dotR,
        angle: Math.PI * 0.24,
        radii: [dotR],
        endType: "dot",
        hookIdx: -1,
        corners: [],
        endSpeed: 0,
        tailTip: null,
        hasDryBrush: false
      };
    }

    const n = pts.length;
    const dists = new Array(n).fill(0);
    const cumLen = new Array(n).fill(0);
    const rawSpeeds = new Array(n).fill(0);

    for (let i = 1; i < n; i++) {
      const dx = pts[i].x - pts[i - 1].x;
      const dy = pts[i].y - pts[i - 1].y;
      const d = Math.hypot(dx, dy);
      const dt = Math.max(4, (Number(pts[i].t) || 0) - (Number(pts[i - 1].t) || 0));
      dists[i] = d;
      cumLen[i] = cumLen[i - 1] + d;
      rawSpeeds[i] = (d / size) / (dt / 1000);
    }
    rawSpeeds[0] = rawSpeeds[1] * 0.65;
    const totalLen = cumLen[n - 1];

    // 時間・距離窓つきの速度算出（3フレーム相当の窓でフレーム内 dt 偏り・周期ノイズを除去）
    const speedWindowDist = Math.max(10, size * 0.05);
    const speedWindowMs = 48;
    const winSpeeds = new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      let a = i;
      let b = i;
      while (a > 0 && (cumLen[i] - cumLen[a] < speedWindowDist * 0.5 || (Number(pts[i].t) || 0) - (Number(pts[a].t) || 0) < speedWindowMs * 0.5)) {
        a--;
      }
      while (b < n - 1 && (cumLen[b] - cumLen[i] < speedWindowDist * 0.5 || (Number(pts[b].t) || 0) - (Number(pts[i].t) || 0) < speedWindowMs * 0.5)) {
        b++;
      }
      const wDist = cumLen[b] - cumLen[a];
      const wDt = Math.max(8, (Number(pts[b].t) || 0) - (Number(pts[a].t) || 0));
      winSpeeds[i] = (wDist / size) / (wDt / 1000);
    }

    // 速度・筆圧の時間＋弧長デュアル三角窓加重移動平均（大キャンバス高速直線でも3〜6フレーム跨いで平滑化）
    const smoothByArcAndTime = (arr, halfSpanDist, halfSpanMs) => {
      const out = new Array(n).fill(0);
      for (let i = 0; i < n; i++) {
        const ti = Number(pts[i].t) || 0;
        let sumW = 0;
        let sumV = 0;
        for (let j = i; j >= 0; j--) {
          const dd = cumLen[i] - cumLen[j];
          const dt = Math.abs(ti - (Number(pts[j].t) || 0));
          if (dd > halfSpanDist && dt > halfSpanMs && j !== i) break;
          const nd = halfSpanDist > 0 ? dd / (halfSpanDist + 0.001) : 1;
          const nt = halfSpanMs > 0 ? dt / (halfSpanMs + 0.001) : 1;
          const w = Math.max(0.05, 1 - Math.min(nd, nt));
          sumW += w;
          sumV += arr[j] * w;
        }
        for (let j = i + 1; j < n; j++) {
          const dd = cumLen[j] - cumLen[i];
          const dt = Math.abs((Number(pts[j].t) || 0) - ti);
          if (dd > halfSpanDist && dt > halfSpanMs) break;
          const nd = halfSpanDist > 0 ? dd / (halfSpanDist + 0.001) : 1;
          const nt = halfSpanMs > 0 ? dt / (halfSpanMs + 0.001) : 1;
          const w = Math.max(0.05, 1 - Math.min(nd, nt));
          sumW += w;
          sumV += arr[j] * w;
        }
        out[i] = sumW > 0 ? sumV / sumW : arr[i];
      }
      return out;
    };
    const vSmooth = smoothByArcAndTime(winSpeeds, Math.max(12, size * 0.055), 36);

    // スタイラス筆圧の欠落フレーム（pressure === 0）を線形補間し、時間＋弧長デュアル窓で平滑化
    const hasAnyPressure = pts.some((pt) => pt.hasPressure && typeof pt.p === "number");
    let pSmooth = null;
    if (hasAnyPressure) {
      const pInterp = new Array(n).fill(0.5);
      const validIdxs = [];
      for (let i = 0; i < n; i++) {
        if (pts[i].hasPressure && typeof pts[i].p === "number") {
          const cp = Math.max(0.05, Math.min(1, pts[i].p));
          pInterp[i] = cp;
          validIdxs.push(i);
        }
      }
      if (validIdxs.length > 0) {
        for (let i = 0; i < validIdxs[0]; i++) pInterp[i] = pInterp[validIdxs[0]];
        for (let k = 0; k < validIdxs.length - 1; k++) {
          const i0 = validIdxs[k];
          const i1 = validIdxs[k + 1];
          const spanLen = cumLen[i1] - cumLen[i0];
          for (let i = i0 + 1; i < i1; i++) {
            const u = spanLen > 0 ? (cumLen[i] - cumLen[i0]) / spanLen : (i - i0) / (i1 - i0);
            pInterp[i] = pInterp[i0] + (pInterp[i1] - pInterp[i0]) * u;
          }
        }
        const lastV = validIdxs[validIdxs.length - 1];
        for (let i = lastV + 1; i < n; i++) pInterp[i] = pInterp[lastV];
      }
      pSmooth = smoothByArcAndTime(pInterp, Math.max(16, size * 0.07), 48);
    }

    // 速度・平滑化済み筆圧から基本半径を算出（ガラス面チャタリングを抑えつつ強弱表現を維持）
    const radii = new Array(n).fill(baseR);
    for (let i = 0; i < n; i++) {
      const speedFactor = 1 / (1 + Math.pow(Math.max(0, vSmooth[i]) / 1.45, 1.22));
      let combined = speedFactor;
      if (pSmooth) {
        const pFactor = 0.62 + 0.60 * Math.pow(Math.max(0.05, Math.min(1, pSmooth[i])), 0.85);
        combined = speedFactor * 0.70 + Math.min(1.22, pFactor) * 0.30;
      }
      radii[i] = baseR * (0.30 + 1.05 * combined);
    }

    // 始筆（入筆の墨だまり）
    radii[0] = Math.max(radii[0], baseR * 1.10);
    const entryDist = baseR * 2.2;
    for (let i = 1; i < n && cumLen[i] <= entryDist; i++) {
      const t = cumLen[i] / entryDist;
      const entryBoost = baseR * (1.10 - 0.12 * t);
      if (radii[i] < entryBoost) {
        radii[i] = radii[i] * t + entryBoost * (1 - t);
      }
    }

    // 折れ（転折）・ハネの角度計算ヘルパー（弧長 cumLen 基準で前後 armLen 以上離れた点を参照）
    const getCosAt = (idx, armLen) => {
      let pIdx = idx - 1;
      while (pIdx > 0 && cumLen[idx] - cumLen[pIdx] < armLen) {
        pIdx--;
      }
      let nIdx = idx + 1;
      while (nIdx < n - 1 && cumLen[nIdx] - cumLen[idx] < armLen) {
        nIdx++;
      }
      const v1x = pts[idx].x - pts[pIdx].x;
      const v1y = pts[idx].y - pts[pIdx].y;
      const v2x = pts[nIdx].x - pts[idx].x;
      const v2y = pts[nIdx].y - pts[idx].y;
      const m1 = Math.hypot(v1x, v1y);
      const m2 = Math.hypot(v2x, v2y);
      if (m1 < 1.2 || m2 < 1.2) return 1;
      return (v1x * v2x + v1y * v2y) / (m1 * m2);
    };

    // 折れ検出：ペン揺れ・微細逆戻りを誤検出しないよう長めアーム＋マクロ確認＋クラスタ代表1点採用
    const cornerArm = Math.max(10, baseR * 2.2, size * 0.045);
    const macroArm = cornerArm * 1.6;
    const cornerEdgeGuard = cornerArm * 0.7;
    const minCornerGap = Math.max(baseR * 3.0, size * 0.08);
    const cornerCandidates = [];
    for (let i = 1; i < n - 1; i++) {
      if (cumLen[i] < cornerEdgeGuard || totalLen - cumLen[i] < cornerEdgeGuard) continue;
      const cosMid = getCosAt(i, cornerArm);
      if (cosMid >= 0.35) continue;
      const cosMacro = getCosAt(i, macroArm);
      if (cosMacro < 0.45) {
        cornerCandidates.push({ i, cosMid });
      }
    }
    const corners = [];
    if (cornerCandidates.length > 0) {
      let best = cornerCandidates[0];
      for (let k = 1; k < cornerCandidates.length; k++) {
        const cand = cornerCandidates[k];
        if (cumLen[cand.i] - cumLen[best.i] < minCornerGap) {
          if (cand.cosMid < best.cosMid) best = cand;
        } else {
          corners.push(best.i);
          best = cand;
        }
      }
      corners.push(best.i);
    }
    for (let k = 0; k < corners.length; k++) {
      const ci = corners[k];
      const cr = Math.min(baseR * 1.42, Math.max(radii[ci] * 1.16, baseR * 1.18));
      radii[ci] = cr;
      if (ci - 1 >= 1) radii[ci - 1] = Math.max(radii[ci - 1], cr * 0.90);
      if (ci + 1 < n - 1) radii[ci + 1] = Math.max(radii[ci + 1], cr * 0.90);
    }

    // 末尾窓速度（~25ms の正味移動距離で算出）により微細横揺れ・単一フレーム揺らぎによる誤払い・誤止めを防ぐ
    const lastT = Number(pts[n - 1].t) || 0;
    let tailWinStart = n - 1;
    while (tailWinStart > 0 && lastT - (Number(pts[tailWinStart].t) || 0) < 25) {
      tailWinStart--;
    }
    const tailWinDt = Math.max(8, lastT - (Number(pts[tailWinStart].t) || 0));
    const tailNetDist = Math.hypot(pts[n - 1].x - pts[tailWinStart].x, pts[n - 1].y - pts[tailWinStart].y);
    const tailWinSpeed = (tailNetDist / size) / (tailWinDt / 1000);
    const endSpeed = tailWinSpeed;

    // 終筆判定（ハネ / 払い / 止め）
    let endType = "tome";
    let hookIdx = -1;
    let tailTip = null;
    let hasDryBrush = false;

    const hookArm = Math.max(6, size * 0.025);
    const maxHookDistFromEnd = size * 0.24;
    const maxHookLenRatio = totalLen * 0.38;
    const minHookLen = size * 0.025;
    const minHookNetDist = Math.max(8, baseR * 1.6);
    let bestHookCos = 0.25;

    for (let i = n - 2; i >= 1; i--) {
      const fromEnd = totalLen - cumLen[i];
      if (fromEnd > maxHookDistFromEnd || fromEnd > Math.max(minHookLen * 1.5, maxHookLenRatio)) {
        break;
      }
      if (fromEnd < minHookLen) continue;
      // ペンを離す瞬間の微細なブレをハネと誤判定しないよう正味移動距離も確認
      const netHookDist = Math.hypot(pts[n - 1].x - pts[i].x, pts[n - 1].y - pts[i].y);
      if (netHookDist < minHookNetDist) continue;
      const cosA = getCosAt(i, hookArm);
      if (cosA < bestHookCos) {
        bestHookCos = cosA;
        hookIdx = i;
      }
    }

    if (hookIdx >= 1) {
      endType = "hane";
      const hookR = Math.min(baseR * 1.46, Math.max(radii[hookIdx] * 1.20, baseR * 1.22));
      radii[hookIdx] = hookR;
      if (hookIdx - 1 >= 0) {
        radii[hookIdx - 1] = Math.max(radii[hookIdx - 1], hookR * 0.86);
      }
      const hookLen = Math.max(1, totalLen - cumLen[hookIdx]);
      for (let j = hookIdx + 1; j < n; j++) {
        const u = Math.max(0, Math.min(1, (cumLen[j] - cumLen[hookIdx]) / hookLen));
        radii[j] = Math.max(baseR * 0.10, hookR * Math.pow(1 - u, 1.35));
      }
      const tipPrev = pts[Math.max(hookIdx, n - 2)];
      const tipLast = pts[n - 1];
      const tdx = tipLast.x - tipPrev.x;
      const tdy = tipLast.y - tipPrev.y;
      const tLen = Math.hypot(tdx, tdy) || 1;
      const tipExt = Math.min(baseR * 1.6, hookLen * 0.35);
      tailTip = {
        x: tipLast.x + (tdx / tLen) * tipExt,
        y: tipLast.y + (tdy / tLen) * tipExt
      };
    } else if (endSpeed >= 1.25 && dwell < 65 && totalLen >= baseR * 1.2) {
      endType = "harai";
      const taperDist = Math.min(totalLen * 0.34, size * 0.26);
      for (let j = n - 1; j >= 0; j--) {
        const fromEnd = totalLen - cumLen[j];
        if (fromEnd >= taperDist) break;
        const u = 1 - fromEnd / taperDist; // 0(開始) -> 1(終端)
        const factor = Math.max(0.08, Math.pow(1 - u, 1.25));
        radii[j] *= factor;
      }
      // 終端点が確実に細くなるよう保証
      radii[n - 1] = Math.min(radii[n - 1], baseR * 0.12);
      const refIdx = Math.max(0, n - 3);
      const tdx = pts[n - 1].x - pts[refIdx].x;
      const tdy = pts[n - 1].y - pts[refIdx].y;
      const tLen = Math.hypot(tdx, tdy) || 1;
      const tipExt = Math.min(baseR * 1.4, endSpeed * baseR * 0.45);
      tailTip = {
        x: pts[n - 1].x + (tdx / tLen) * tipExt,
        y: pts[n - 1].y + (tdy / tLen) * tipExt
      };
      if (endSpeed > 2.2) {
        hasDryBrush = true;
      }
    } else {
      endType = "tome";
      const dwellBoost = Math.min(0.26, effDwell / 4200); // 140ms後から約1.2秒かけてゆっくり最大+26%へ溜まる
      const tomeR = Math.min(baseR * 1.48, Math.max(radii[n - 1] * 1.12, baseR * 1.12) * (1 + dwellBoost));
      radii[n - 1] = tomeR;
      if (n - 2 >= 1) {
        radii[n - 2] = Math.max(radii[n - 2], tomeR * 0.88);
      }
      if (n - 3 >= 1) {
        radii[n - 3] = Math.max(radii[n - 3], tomeR * 0.78);
      }
    }

    // 双方向スルーレート制限＋多段平滑化（中盤ボディの急な幅変化＝ギザギザを数学的に防止）
    let smoothed = radii.slice();
    const smoothEnd = endType === "hane" && hookIdx >= 1 ? hookIdx : n - 1;
    const cornerSet = new Set(corners);
    let bodyLimitEnd = smoothEnd;
    if (endType === "harai") {
      const taperDist = Math.min(totalLen * 0.34, size * 0.26);
      while (bodyLimitEnd > 1 && totalLen - cumLen[bodyLimitEnd] < taperDist) {
        bodyLimitEnd--;
      }
    }
    const isProtected = (idx) =>
      cornerSet.has(idx) ||
      idx === hookIdx ||
      cornerSet.has(idx - 1) ||
      cornerSet.has(idx + 1);
    // 前向きパス
    for (let i = 1; i < bodyLimitEnd; i++) {
      if (isProtected(i) || isProtected(i - 1)) continue;
      const maxDelta = Math.max(baseR * 0.04, dists[i] * 0.065);
      if (smoothed[i] > smoothed[i - 1] + maxDelta) smoothed[i] = smoothed[i - 1] + maxDelta;
      else if (smoothed[i] < smoothed[i - 1] - maxDelta) smoothed[i] = smoothed[i - 1] - maxDelta;
    }
    // 後ろ向きパス
    for (let i = bodyLimitEnd - 2; i >= 1; i--) {
      if (isProtected(i) || isProtected(i + 1)) continue;
      const maxDelta = Math.max(baseR * 0.04, dists[i + 1] * 0.065);
      if (smoothed[i] > smoothed[i + 1] + maxDelta) smoothed[i] = smoothed[i + 1] + maxDelta;
      else if (smoothed[i] < smoothed[i + 1] - maxDelta) smoothed[i] = smoothed[i + 1] - maxDelta;
    }
    // 多段平滑化（始点・折れ頂点・ハネ頂点・終端の特徴は維持）
    for (let pass = 0; pass < 3; pass++) {
      const next = smoothed.slice();
      for (let i = 1; i < smoothEnd; i++) {
        if (cornerSet.has(i) || i === hookIdx) continue;
        next[i] = (smoothed[i - 1] + smoothed[i] * 2 + smoothed[i + 1]) / 4;
      }
      smoothed = next;
    }

    return {
      isDot: false,
      baseR,
      radii: smoothed,
      endType,
      hookIdx,
      corners,
      endSpeed,
      tailTip,
      hasDryBrush
    };
  }

  // 筆の色パレット定義（白背景で読みやすい基本7色＋白・チョーク用パステル4色＋虹色）
  const PEN_COLOR_MAP = {
    ink: { pen: "#182032", brush: "#141821", chalk: "#d6dce5", bleed: "rgba(20, 24, 33, 0.13)", dry: "rgba(20, 24, 33, 0.42)" },
    navy: { pen: "#1d4ed8", brush: "#1e3a8a", chalk: "#93c5fd", bleed: "rgba(30, 58, 138, 0.15)", dry: "rgba(30, 58, 138, 0.42)" },
    crimson: { pen: "#dc2626", brush: "#b91c1c", chalk: "#fca5a5", bleed: "rgba(185, 28, 28, 0.15)", dry: "rgba(185, 28, 28, 0.42)" },
    forest: { pen: "#15803d", brush: "#166534", chalk: "#86efac", bleed: "rgba(22, 101, 52, 0.15)", dry: "rgba(22, 101, 52, 0.42)" },
    purple: { pen: "#7e22ce", brush: "#6b21a8", chalk: "#d8b4fe", bleed: "rgba(107, 33, 168, 0.15)", dry: "rgba(107, 33, 168, 0.42)" },
    orange: { pen: "#ea580c", brush: "#c2410c", chalk: "#fdba74", bleed: "rgba(194, 65, 12, 0.15)", dry: "rgba(194, 65, 12, 0.42)" },
    brown: { pen: "#7c2d12", brush: "#6c2710", chalk: "#e2b89b", bleed: "rgba(108, 39, 16, 0.15)", dry: "rgba(108, 39, 16, 0.42)" },
    white: { pen: "#f8fafc", brush: "#f1f5f9", chalk: "#f4f6f4", bleed: "rgba(248, 250, 252, 0.18)", dry: "rgba(248, 250, 252, 0.45)" },
    yellow: { pen: "#eab308", brush: "#ca8a04", chalk: "#fef08a", bleed: "rgba(234, 179, 8, 0.18)", dry: "rgba(234, 179, 8, 0.45)" },
    sky: { pen: "#0284c7", brush: "#0369a1", chalk: "#7dd3fc", bleed: "rgba(14, 165, 233, 0.16)", dry: "rgba(14, 165, 233, 0.45)" },
    pink: { pen: "#ec4899", brush: "#db2777", chalk: "#fda4af", bleed: "rgba(236, 72, 153, 0.16)", dry: "rgba(236, 72, 153, 0.45)" },
    mint: { pen: "#10b981", brush: "#059669", chalk: "#86efac", bleed: "rgba(16, 185, 129, 0.16)", dry: "rgba(16, 185, 129, 0.45)" },
    rainbow: { isRainbow: true }
  };

  function normalizePadPenStyle(s) {
    if (s === "brush") return "brush";
    if (s === "chalk") return "chalk";
    if (s === "crayon") return "crayon";
    return "pen";
  }

  // チョーク描画の粉粒を安定再現するための決定論的ハッシュ（0〜1）
  function chalkHash(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  const RAINBOW_STOPS = [
    [255, 59, 107],  // 明るいピンク赤
    [255, 122, 26],  // 明るいオレンジ
    [245, 184, 0],   // 明るいイエロー
    [34, 197, 94],   // 明るいグリーン
    [14, 165, 233],  // 明るいスカイブルー
    [99, 102, 241],  // 明るいインディゴ
    [168, 85, 247]   // 明るいパープル
  ];

  const VALID_PEN_EFFECTS = ["none", "spark", "sparkle", "fire", "ice", "butterfly", "gun", "smoke", "chalk"];

  function normalizePenColorId(id) {
    return Object.prototype.hasOwnProperty.call(PEN_COLOR_MAP, id) ? id : "ink";
  }

  function normalizePenEffectId(id) {
    return VALID_PEN_EFFECTS.includes(id) ? id : "none";
  }

  // 累積距離と画番号から七色グラデーションを滑らかに補間サンプリング
  function sampleRainbowColor(distPx, strokeIndex, logicalSize, alpha) {
    const span = Math.max(120, (Number(logicalSize) || 200) * 1.05);
    let phase = ((Number(distPx) || 0) / span) + ((Number(strokeIndex) || 0) * 0.17);
    phase = phase - Math.floor(phase);
    const segCount = RAINBOW_STOPS.length;
    const pos = phase * segCount;
    const idx0 = Math.floor(pos) % segCount;
    const idx1 = (idx0 + 1) % segCount;
    const frac = pos - Math.floor(pos);
    const c0 = RAINBOW_STOPS[idx0];
    const c1 = RAINBOW_STOPS[idx1];
    const r = Math.round(c0[0] + (c1[0] - c0[0]) * frac);
    const g = Math.round(c0[1] + (c1[1] - c0[1]) * frac);
    const b = Math.round(c0[2] + (c1[2] - c0[2]) * frac);
    if (typeof alpha === "number" && alpha >= 0 && alpha < 1) {
      return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
    }
    return `rgb(${r}, ${g}, ${b})`;
  }

  // 共通パーティクルエンジン（手書きマス＆設定画面エフェクトライブプレビューで共用）
  function createEffectEngine(fxCanvas, engineOpts) {
    const fxCtx = fxCanvas && typeof fxCanvas.getContext === "function" ? fxCanvas.getContext("2d") : null;
    const maxParticles = Math.max(40, Number(engineOpts && engineOpts.maxParticles) || 160);
    const particles = [];
    let rafId = null;
    let lastFrameMs = 0;
    let lastButterflySpawnAt = 0;
    let width = 200;
    let height = 200;
    let dpr = 1;

    function resize(explicitW, explicitH) {
      if (!fxCanvas) return;
      const rect = typeof fxCanvas.getBoundingClientRect === "function" ? fxCanvas.getBoundingClientRect() : null;
      const w = Math.max(60, Math.round(explicitW || (rect && rect.width) || fxCanvas.clientWidth || width || 200));
      const h = Math.max(60, Math.round(explicitH || (rect && rect.height) || fxCanvas.clientHeight || height || 200));
      const nextDpr = Math.min((typeof window !== "undefined" && window.devicePixelRatio) || 1, 3);
      width = w;
      height = h;
      dpr = nextDpr;
      fxCanvas.width = Math.round(width * dpr);
      fxCanvas.height = Math.round(height * dpr);
    }

    function clearCanvas() {
      if (!fxCtx || !fxCanvas) return;
      fxCtx.save();
      if (typeof fxCtx.setTransform === "function") fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fxCtx.clearRect(0, 0, width, height);
      fxCtx.restore();
    }

    function stopLoop() {
      if (rafId !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(rafId);
      }
      rafId = null;
      lastFrameMs = 0;
    }

    function drawFourPointStar(c, x, y, r, rot, color, alpha) {
      c.save();
      c.globalAlpha = Math.max(0, Math.min(1, alpha));
      c.translate(x, y);
      if (typeof c.rotate === "function") c.rotate(rot);
      c.fillStyle = color;
      c.beginPath();
      const inner = r * 0.28;
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r : inner;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.fill();
      c.restore();
    }

    function drawIceCrystal(c, x, y, r, rot, color, alpha) {
      c.save();
      c.globalAlpha = Math.max(0, Math.min(1, alpha));
      c.translate(x, y);
      if (typeof c.rotate === "function") c.rotate(rot);
      c.strokeStyle = color;
      c.lineWidth = Math.max(1.1, r * 0.2);
      c.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        const ang = (i * Math.PI) / 3;
        const cos = Math.cos(ang);
        const sin = Math.sin(ang);
        c.beginPath();
        c.moveTo(-cos * r, -sin * r);
        c.lineTo(cos * r, sin * r);
        c.stroke();
        // 先端の短いV字枝
        for (const sign of [-1, 1]) {
          const bx = cos * r * 0.62 * sign;
          const by = sin * r * 0.62 * sign;
          const bLen = r * 0.36;
          const a1 = ang + Math.PI / 5;
          const a2 = ang - Math.PI / 5;
          c.beginPath();
          c.moveTo(bx + Math.cos(a1) * bLen * sign, by + Math.sin(a1) * bLen * sign);
          c.lineTo(bx, by);
          c.lineTo(bx + Math.cos(a2) * bLen * sign, by + Math.sin(a2) * bLen * sign);
          c.stroke();
        }
      }
      c.restore();
    }

    function drawButterfly(c, x, y, size, rot, flap, color, alpha) {
      c.save();
      c.globalAlpha = Math.max(0, Math.min(1, alpha));
      c.translate(x, y);
      if (typeof c.rotate === "function") c.rotate(rot);
      const wingW = Math.max(1.2, size * flap);
      const wingH = Math.max(1.2, size * 0.85);
      c.fillStyle = color;
      for (const side of [-1, 1]) {
        c.beginPath();
        if (typeof c.ellipse === "function") {
          c.ellipse(side * wingW * 0.58, -size * 0.16, wingW * 0.62, wingH * 0.66, side * 0.28, 0, Math.PI * 2);
        } else {
          c.arc(side * wingW * 0.55, -size * 0.15, Math.max(1, (wingW + wingH) * 0.3), 0, Math.PI * 2);
        }
        c.fill();
        c.beginPath();
        if (typeof c.ellipse === "function") {
          c.ellipse(side * wingW * 0.44, size * 0.34, wingW * 0.44, wingH * 0.44, side * -0.22, 0, Math.PI * 2);
        } else {
          c.arc(side * wingW * 0.42, size * 0.32, Math.max(0.8, (wingW + wingH) * 0.2), 0, Math.PI * 2);
        }
        c.fill();
      }
      // 胴体
      c.fillStyle = "#64748b";
      c.beginPath();
      if (typeof c.ellipse === "function") {
        c.ellipse(0, size * 0.08, Math.max(0.7, size * 0.14), Math.max(1.4, size * 0.56), 0, 0, Math.PI * 2);
      } else {
        c.arc(0, size * 0.08, Math.max(0.8, size * 0.2), 0, Math.PI * 2);
      }
      c.fill();
      c.restore();
    }

    function renderFrame() {
      if (!fxCtx) return;
      const now = performance.now();
      const dt = lastFrameMs > 0 ? Math.min(0.05, Math.max(0.008, (now - lastFrameMs) / 1000)) : 1 / 60;
      lastFrameMs = now;

      fxCtx.save();
      if (typeof fxCtx.setTransform === "function") fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fxCtx.clearRect(0, 0, width, height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) {
          particles.splice(i, 1);
          continue;
        }
        const t = p.age / p.life;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        if (p.kind === "spark") {
          p.vx *= 0.94;
          p.vy = p.vy * 0.94 + 210 * dt;
          const alpha = Math.pow(1 - t, 1.35);
          fxCtx.save();
          fxCtx.globalAlpha = Math.max(0, Math.min(1, alpha));
          fxCtx.strokeStyle = p.color;
          fxCtx.lineWidth = Math.max(1.0, p.size * (1 - t * 0.5));
          fxCtx.lineCap = "round";
          fxCtx.beginPath();
          fxCtx.moveTo(p.x, p.y);
          fxCtx.lineTo(p.x - p.vx * 0.032, p.y - p.vy * 0.032);
          fxCtx.stroke();
          fxCtx.restore();
        } else if (p.kind === "sparkle") {
          p.vx *= 0.96;
          p.vy -= 18 * dt;
          p.rot += p.vRot * dt;
          const twinkle = 0.55 + 0.45 * Math.sin(p.age * 20 + p.phase);
          const alpha = Math.sin(t * Math.PI) * twinkle;
          if (p.isStar) {
            drawFourPointStar(fxCtx, p.x, p.y, p.size * (0.75 + 0.35 * twinkle), p.rot, p.color, alpha);
          } else {
            fxCtx.save();
            fxCtx.globalAlpha = Math.max(0, Math.min(1, alpha));
            fxCtx.fillStyle = p.color;
            fxCtx.beginPath();
            fxCtx.arc(p.x, p.y, Math.max(0.8, p.size * 0.5), 0, Math.PI * 2);
            fxCtx.fill();
            fxCtx.restore();
          }
        } else if (p.kind === "fire") {
          p.vx += Math.sin(p.age * 16 + p.phase) * 32 * dt;
          p.vx *= 0.95;
          p.vy -= 85 * dt;
          const rad = Math.max(0.8, p.size * (1 - t * 0.72));
          const alpha = (1 - t) * (p.isEmber ? 0.80 : 0.48);
          const color = p.isEmber
            ? p.color
            : t < 0.20 ? "#fde047" : t < 0.50 ? "#fb923c" : t < 0.80 ? "#f97316" : "#dc2626";
          fxCtx.save();
          fxCtx.globalAlpha = Math.max(0, Math.min(1, alpha));
          fxCtx.fillStyle = color;
          fxCtx.beginPath();
          fxCtx.arc(p.x, p.y, rad, 0, Math.PI * 2);
          fxCtx.fill();
          fxCtx.restore();
        } else if (p.kind === "ice") {
          p.vx *= 0.96;
          p.vy = p.vy * 0.96 + 52 * dt;
          p.rot += p.vRot * dt;
          const twinkle = 0.7 + 0.3 * Math.sin(p.age * 16 + p.phase);
          const alpha = Math.pow(1 - t, 1.1) * twinkle;
          if (p.isCrystal) {
            drawIceCrystal(fxCtx, p.x, p.y, p.size, p.rot, p.color, alpha);
          } else {
            fxCtx.save();
            fxCtx.globalAlpha = Math.max(0, Math.min(1, alpha));
            fxCtx.translate(p.x, p.y);
            if (typeof fxCtx.rotate === "function") fxCtx.rotate(p.rot);
            fxCtx.fillStyle = p.color;
            fxCtx.beginPath();
            fxCtx.moveTo(0, -p.size);
            fxCtx.lineTo(p.size * 0.65, 0);
            fxCtx.lineTo(0, p.size);
            fxCtx.lineTo(-p.size * 0.65, 0);
            fxCtx.closePath();
            fxCtx.fill();
            fxCtx.restore();
          }
        } else if (p.kind === "butterfly") {
          p.vx += Math.sin(p.age * 7 + p.phase) * 48 * dt;
          p.vy -= 18 * dt;
          p.vx *= 0.985;
          const flap = 0.25 + 0.75 * Math.abs(Math.sin(p.age * 20 + p.phase));
          const rot = Math.atan2(p.vy, p.vx) + Math.PI / 2;
          const alpha = t < 0.14 ? t / 0.14 : Math.pow(1 - (t - 0.14) / 0.86, 1.05);
          drawButterfly(fxCtx, p.x, p.y, p.size, rot, flap, p.color, alpha);
        } else if (p.kind === "gun") {
          if (p.sub === "flash") {
            const alpha = Math.pow(1 - t, 1.6);
            drawFourPointStar(fxCtx, p.x, p.y, p.size * (1 + t * 0.8), p.rot, p.color, alpha);
          } else if (p.sub === "tracer") {
            const alpha = Math.pow(1 - t, 1.15);
            fxCtx.save();
            fxCtx.globalAlpha = Math.max(0, Math.min(1, alpha));
            fxCtx.strokeStyle = p.color;
            fxCtx.lineWidth = Math.max(1.2, p.size * (1 - t * 0.35));
            fxCtx.lineCap = "round";
            fxCtx.beginPath();
            fxCtx.moveTo(p.x, p.y);
            fxCtx.lineTo(p.x - p.vx * 0.048, p.y - p.vy * 0.048);
            fxCtx.stroke();
            fxCtx.strokeStyle = "#ffffff";
            fxCtx.lineWidth = Math.max(0.7, p.size * 0.42);
            fxCtx.beginPath();
            fxCtx.moveTo(p.x, p.y);
            fxCtx.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025);
            fxCtx.stroke();
            fxCtx.restore();
          } else {
            // 薬莢スパーク／小煙
            p.vx *= 0.92;
            p.vy = p.vy * 0.92 + (p.sub === "shell" ? 190 * dt : -24 * dt);
            const alpha = (1 - t) * (p.sub === "shell" ? 0.9 : 0.48);
            fxCtx.save();
            fxCtx.globalAlpha = Math.max(0, Math.min(1, alpha));
            fxCtx.fillStyle = p.color;
            fxCtx.beginPath();
            fxCtx.arc(p.x, p.y, Math.max(0.8, p.size * (p.sub === "shell" ? 1 : 1 + t * 1.1)), 0, Math.PI * 2);
            fxCtx.fill();
            fxCtx.restore();
          }
        } else if (p.kind === "smoke") {
          p.vx += Math.sin(p.age * 5.2 + p.phase) * 20 * dt;
          p.vx *= 0.97;
          p.vy -= 18 * dt;
          const rad = Math.max(1.5, p.size * (1 + t * 1.15));
          const alpha = (t < 0.16 ? t / 0.16 : Math.pow(1 - (t - 0.16) / 0.84, 1.25)) * 0.24;
          fxCtx.save();
          fxCtx.globalAlpha = Math.max(0, Math.min(1, alpha));
          fxCtx.fillStyle = p.color;
          fxCtx.beginPath();
          fxCtx.arc(p.x, p.y, rad, 0, Math.PI * 2);
          fxCtx.fill();
          fxCtx.restore();
        } else if (p.kind === "chalk") {
          // チョークの粉が重力で下方向へパラパラ落ちる
          p.vx = p.vx * 0.96 + Math.sin(p.age * 7 + p.phase) * 10 * dt;
          p.vy += (p.sub === "dust" ? 65 : 165) * dt;
          const alpha = Math.pow(1 - t, p.sub === "dust" ? 1.2 : 1.15) * (p.sub === "dust" ? 0.28 : 0.85);
          fxCtx.save();
          fxCtx.globalAlpha = Math.max(0, Math.min(1, alpha));
          fxCtx.fillStyle = p.color;
          fxCtx.beginPath();
          fxCtx.arc(p.x, p.y, Math.max(0.7, p.size), 0, Math.PI * 2);
          fxCtx.fill();
          fxCtx.restore();
        }
      }

      fxCtx.restore();

      if (particles.length > 0 && typeof requestAnimationFrame === "function") {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        stopLoop();
        clearCanvas();
      }
    }

    function ensureLoop() {
      if (!fxCtx || rafId !== null || typeof requestAnimationFrame !== "function") return;
      lastFrameMs = performance.now();
      rafId = requestAnimationFrame(renderFrame);
    }

    function spawn(effectKind, x, y, dx, dy, isDown, extra) {
      const kind = normalizePenEffectId(effectKind);
      if (kind === "none") return;
      const moveLen = Math.hypot(dx || 0, dy || 0);
      const fwdAng = moveLen > 0.5 ? Math.atan2(dy || 0, dx || 0) : (Math.random() * Math.PI * 2);
      const backAng = moveLen > 0.5 ? Math.atan2(-(dy || 0), -(dx || 0)) : Math.random() * Math.PI * 2;

      if (kind === "spark") {
        const colors = ["#fffbeb", "#fde047", "#fb923c", "#ef4444"];
        const count = isDown ? 9 : 4;
        for (let i = 0; i < count; i++) {
          const ang = isDown
            ? (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4
            : backAng + (Math.random() - 0.5) * 1.9;
          const speed = 75 + Math.random() * 145;
          particles.push({
            kind: "spark",
            x, y,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 25,
            size: 1.8 + Math.random() * 1.8,
            color: colors[i % colors.length],
            age: 0,
            life: 0.18 + Math.random() * 0.18
          });
        }
      } else if (kind === "sparkle") {
        const colors = ["#ffffff", "#fef08a", "#fde047", "#bae6fd", "#fbcfe8"];
        const count = isDown ? 6 : 2;
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const speed = 12 + Math.random() * 38;
          particles.push({
            kind: "sparkle",
            x: x + (Math.random() - 0.5) * 10,
            y: y + (Math.random() - 0.5) * 10,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 16,
            size: 3.5 + Math.random() * 4.2,
            isStar: Math.random() < 0.72,
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 5.0,
            phase: Math.random() * Math.PI * 2,
            color: colors[Math.floor(Math.random() * colors.length)],
            age: 0,
            life: 0.42 + Math.random() * 0.30
          });
        }
      } else if (kind === "fire") {
        const count = isDown ? 6 : 3;
        for (let i = 0; i < count; i++) {
          const isEmber = i === count - 1 && Math.random() < 0.55;
          particles.push({
            kind: "fire",
            x: x + (Math.random() - 0.5) * (isEmber ? 8 : 6),
            y: y + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * (isEmber ? 46 : 28) - (dx || 0) * 0.8,
            vy: -(isEmber ? 65 + Math.random() * 65 : 28 + Math.random() * 46),
            size: isEmber ? 1.4 + Math.random() * 1.2 : 3.9 + Math.random() * 3.6,
            isEmber,
            phase: Math.random() * Math.PI * 2,
            color: isEmber ? "#fde047" : "#fb923c",
            age: 0,
            life: isEmber ? 0.36 + Math.random() * 0.22 : 0.28 + Math.random() * 0.24
          });
        }
      } else if (kind === "ice") {
        // 白〜淡い氷色を7割、はっきりした水色〜青を3割に抑えたバランス
        const colors = ["#ffffff", "#ffffff", "#f0f9ff", "#f0f9ff", "#e0f2fe", "#e0f2fe", "#bae6fd", "#7dd3fc", "#38bdf8", "#0ea5e9"];
        const count = isDown ? 5 : (Math.random() < 0.7 ? 2 : 1);
        for (let i = 0; i < count; i++) {
          const ang = isDown
            ? (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5
            : backAng + (Math.random() - 0.5) * 2.1;
          const speed = 28 + Math.random() * 72;
          const isCrystal = i % 2 === 0;
          particles.push({
            kind: "ice",
            x: x + (Math.random() - 0.5) * 8,
            y: y + (Math.random() - 0.5) * 8,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 12,
            size: isCrystal ? 5.2 + Math.random() * 4.2 : 2.8 + Math.random() * 2.4,
            isCrystal,
            rot: Math.random() * Math.PI,
            vRot: (Math.random() - 0.5) * 4.2,
            phase: Math.random() * Math.PI * 2,
            color: colors[Math.floor(Math.random() * colors.length)],
            age: 0,
            life: 0.45 + Math.random() * 0.35
          });
        }
      } else if (kind === "butterfly") {
        const colors = ["#ff9ec4", "#ffb3c6", "#93c5fd", "#fde68a", "#c4b5fd", "#6ee7b7", "#fdba74"];
        const nowPerf = performance.now();
        if (!isDown && lastButterflySpawnAt > 0 && nowPerf - lastButterflySpawnAt < 85) {
          return;
        }
        lastButterflySpawnAt = nowPerf;
        const count = isDown ? 3 : 1;
        for (let i = 0; i < count; i++) {
          const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
          const speed = 28 + Math.random() * 48;
          particles.push({
            kind: "butterfly",
            x: x + (Math.random() - 0.5) * 14,
            y: y + (Math.random() - 0.5) * 12,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 16,
            size: 5.5 + Math.random() * 3.8,
            phase: Math.random() * Math.PI * 2,
            color: colors[Math.floor(Math.random() * colors.length)],
            age: 0,
            life: 0.90 + Math.random() * 0.45
          });
        }
      } else if (kind === "gun") {
        const colors = ["#fef08a", "#fb923c", "#facc15"];
        // マズルフラッシュ
        particles.push({
          kind: "gun",
          sub: "flash",
          x, y, vx: 0, vy: 0,
          size: isDown ? 11 : 8,
          rot: Math.random() * Math.PI,
          color: Math.random() < 0.5 ? "#fef08a" : "#fb923c",
          age: 0,
          life: 0.09
        });
        // 光の弾丸トレーサー
        const bulletCount = isDown ? 3 : 2;
        for (let i = 0; i < bulletCount; i++) {
          const ang = fwdAng + (Math.random() - 0.5) * 0.55;
          const speed = 260 + Math.random() * 140;
          particles.push({
            kind: "gun",
            sub: "tracer",
            x, y,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed,
            size: 2.8 + Math.random() * 1.4,
            color: colors[i % colors.length],
            age: 0,
            life: 0.16 + Math.random() * 0.08
          });
        }
        // 薬莢スパーク＋小煙
        particles.push({
          kind: "gun",
          sub: "shell",
          x, y,
          vx: (Math.random() - 0.5) * 110,
          vy: -(65 + Math.random() * 55),
          size: 2.0,
          color: "#eab308",
          age: 0,
          life: 0.30
        });
        particles.push({
          kind: "gun",
          sub: "puff",
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 24,
          vy: -(18 + Math.random() * 20),
          size: 4.5,
          color: "#cbd5e1",
          age: 0,
          life: 0.34
        });
      } else if (kind === "smoke") {
        const colors = ["#e2e8f0", "#cbd5e1", "#94a3b8", "#f1f5f9"];
        const count = isDown ? 5 : 2;
        for (let i = 0; i < count; i++) {
          particles.push({
            kind: "smoke",
            x: x + (Math.random() - 0.5) * 12,
            y: y + (Math.random() - 0.5) * 8,
            vx: (Math.random() - 0.5) * 26 - (dx || 0) * 0.3,
            vy: -(22 + Math.random() * 34),
            size: 5.2 + Math.random() * 4.0,
            phase: Math.random() * Math.PI * 2,
            color: colors[Math.floor(Math.random() * colors.length)],
            age: 0,
            life: 0.65 + Math.random() * 0.40
          });
        }
      } else if (kind === "chalk") {
        const rainbowChalk = ["#f4f6f4", "#fef08a", "#fda4af", "#7dd3fc", "#86efac", "#fdba74"];
        const baseColor = extra && extra.color ? extra.color : "#f4f6f4";
        const pickColor = () => (baseColor === "rainbow" ? rainbowChalk[Math.floor(Math.random() * rainbowChalk.length)] : baseColor);
        const grainCount = isDown ? 6 : 3;
        for (let i = 0; i < grainCount; i++) {
          particles.push({
            kind: "chalk",
            sub: "grain",
            x: x + (Math.random() - 0.5) * 10,
            y: y + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * 34,
            vy: 14 + Math.random() * 28,
            size: 1.0 + Math.random() * 1.5,
            phase: Math.random() * Math.PI * 2,
            color: pickColor(),
            age: 0,
            life: 0.55 + Math.random() * 0.50
          });
        }
        // ごく薄い粉塵
        particles.push({
          kind: "chalk",
          sub: "dust",
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 4,
          vx: (Math.random() - 0.5) * 20,
          vy: 10 + Math.random() * 18,
          size: 2.8 + Math.random() * 1.8,
          phase: Math.random() * Math.PI * 2,
          color: pickColor(),
          age: 0,
          life: 0.55 + Math.random() * 0.40
        });
      }

      if (particles.length > maxParticles) {
        particles.splice(0, particles.length - maxParticles);
      }
      ensureLoop();
    }

    function clear() {
      stopLoop();
      lastButterflySpawnAt = 0;
      particles.length = 0;
      clearCanvas();
    }

    return {
      resize,
      spawn,
      clear,
      getParticleCount: () => particles.length,
      destroy: clear
    };
  }

  function createPad(canvas, options) {
    const opts = options || {};
    const onChange = typeof opts.onChange === "function" ? opts.onChange : () => {};
    const onStrokeStart = typeof opts.onStrokeStart === "function" ? opts.onStrokeStart : () => {};
    const onStrokeMove = typeof opts.onStrokeMove === "function" ? opts.onStrokeMove : () => {};
    const onStrokeEnd = typeof opts.onStrokeEnd === "function" ? opts.onStrokeEnd : () => {};
    let penColor = normalizePenColorId(opts.penColor || "ink");
    let penStyle = normalizePadPenStyle(opts.penStyle);
    let penEffect = normalizePenEffectId(opts.penEffect);
    let widthScale = clampStrokeWidthScale(opts.strokeWidthScale !== undefined ? opts.strokeWidthScale : 1.0);
    const perStrokeStyle = Boolean(opts.perStrokeStyle);
    const fxCanvas = opts.fxCanvas || null;
    const fxEngine = fxCanvas ? createEffectEngine(fxCanvas, { maxParticles: 160 }) : null;

    let ctx = canvas.getContext("2d");
    const strokes = []; // 各画: [{ x, y, t, p, hasPressure }, ...]（論理座標系 0..logicalWidth / 0..logicalHeight、_dwellMs 保持）
    const redoStack = []; // undo された画をやりなおし用に保持
    let currentStroke = null;
    let currentDwellMs = 0;
    let dwellTimerId = null;
    let activePointerId = null;
    let activePointerType = "";
    let strokeStartOrigin = 0;
    let strokeDownPerfMs = 0;
    let lastPointerActivityPerfMs = 0;
    let lastMovePerfMs = 0;
    let lastPointTime = -1;
    let logicalWidth = 200;
    let logicalHeight = 200;
    let logicalSize = 200;
    let dpr = 1;
    let disabled = false;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(120, Math.round(rect.width || canvas.clientWidth || 180));
      const hRaw = rect.height || canvas.clientHeight || w;
      const h = Math.max(120, Math.round(hRaw));
      const nextDpr = Math.min(window.devicePixelRatio || 1, 3);
      if (
        w === logicalWidth &&
        h === logicalHeight &&
        nextDpr === dpr &&
        canvas.width === Math.round(w * nextDpr) &&
        canvas.height === Math.round(h * nextDpr)
      ) {
        return;
      }
      // 縦横回転やリサイズでキャンバス寸法が変わった時は既存ストローク・やりなおしスタックも比例スケーリング
      if (logicalWidth > 0 && logicalHeight > 0 && (w !== logicalWidth || h !== logicalHeight)) {
        const ratioX = w / logicalWidth;
        const ratioY = h / logicalHeight;
        for (let i = 0; i < strokes.length; i++) {
          for (let j = 0; j < strokes[i].length; j++) {
            strokes[i][j].x *= ratioX;
            strokes[i][j].y *= ratioY;
          }
        }
        for (let i = 0; i < redoStack.length; i++) {
          for (let j = 0; j < redoStack[i].length; j++) {
            redoStack[i][j].x *= ratioX;
            redoStack[i][j].y *= ratioY;
          }
        }
      }
      logicalWidth = w;
      logicalHeight = h;
      logicalSize = Math.min(w, h);
      dpr = nextDpr;
      canvas.width = Math.round(logicalWidth * dpr);
      canvas.height = Math.round(logicalHeight * dpr);
      if (fxEngine) fxEngine.resize(logicalWidth, logicalHeight);
      redraw();
    }

    function spawnEffectParticles(x, y, dx, dy, isDown) {
      if (penEffect === "none" || !fxEngine) return;
      const spec = PEN_COLOR_MAP[penColor] || PEN_COLOR_MAP.ink;
      const color = spec.isRainbow ? "rainbow" : (penStyle === "chalk" ? (spec.chalk || spec.pen || "#f4f6f4") : (spec.pen || "#f4f6f4"));
      fxEngine.spawn(penEffect, x, y, dx, dy, isDown, { color });
    }

    // 副作用なしで座標・筆圧・生タイムスタンプを抽出（破棄点では lastPointTime を汚さない）
    function extractRawPoint(e, fallbackPerfNow) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = rect.width > 0 ? logicalWidth / rect.width : 1;
      const scaleY = rect.height > 0 ? logicalHeight / rect.height : 1;
      const x = Math.max(0, Math.min(logicalWidth, (e.clientX - rect.left) * scaleX));
      const y = Math.max(0, Math.min(logicalHeight, (e.clientY - rect.top) * scaleY));
      // 呼び出し元から受け取った単一の perfNow をフォールバックに使い、ループ内での偽の微小増分を防ぐ
      const perfNow = typeof fallbackPerfNow === "number" ? fallbackPerfNow : performance.now();
      const rawNow =
        typeof e.timeStamp === "number" && e.timeStamp > 0 && Math.abs(e.timeStamp - perfNow) < 60000
          ? e.timeStamp
          : perfNow;
      const hasPressure = e.pointerType === "pen" && typeof e.pressure === "number" && e.pressure > 0;
      const p = hasPressure ? Math.max(0.05, Math.min(1, e.pressure)) : 0.5;
      return { x, y, rawNow, p, hasPressure };
    }

    function commitPointTime(rawNow) {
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
      return t;
    }

    function getPoint(e) {
      const raw = extractRawPoint(e);
      const t = commitPointTime(raw.rawNow);
      return { x: raw.x, y: raw.y, t, p: raw.p, hasPressure: raw.hasPressure };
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

    function drawSingleStroke(pts, strokeIndex, styleOverride) {
      if (!pts || pts.length === 0) return;
      const usedColorId = styleOverride && styleOverride.penColor ? normalizePenColorId(styleOverride.penColor) : penColor;
      const usedScale = styleOverride && styleOverride.widthScale !== undefined ? clampStrokeWidthScale(styleOverride.widthScale) : widthScale;
      const baseWidth = Math.max(4.5, logicalSize * 0.042) * usedScale;
      const colorSpec = PEN_COLOR_MAP[usedColorId] || PEN_COLOR_MAP.ink;
      const isRainbow = Boolean(colorSpec.isRainbow);
      ctx.lineWidth = baseWidth;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (pts.length === 1) {
        ctx.fillStyle = isRainbow ? sampleRainbowColor(0, strokeIndex, logicalSize) : colorSpec.pen;
        ctx.beginPath();
        ctx.arc(pts[0].x, pts[0].y, baseWidth * 0.52, 0, Math.PI * 2);
        ctx.fill();
        return;
      }

      if (isRainbow) {
        // 虹色ペン：2次ベジェを密に分割して累積距離ごとに七色へ滑らかに変化
        const segPts = [{ x: pts[0].x, y: pts[0].y, d: 0 }];
        const pushSeg = (x, y) => {
          const prev = segPts[segPts.length - 1];
          const step = Math.hypot(x - prev.x, y - prev.y);
          if (step < 0.8) return;
          segPts.push({ x, y, d: prev.d + step });
        };
        if (pts.length === 2) {
          const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
          const steps = Math.max(1, Math.min(40, Math.ceil(dist / 2.8)));
          for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            pushSeg(pts[0].x + (pts[1].x - pts[0].x) * t, pts[0].y + (pts[1].y - pts[0].y) * t);
          }
        } else {
          let cur = pts[0];
          const sampleQuad = (p0, pc, p1) => {
            const approx = Math.hypot(pc.x - p0.x, pc.y - p0.y) + Math.hypot(p1.x - pc.x, p1.y - pc.y);
            const steps = Math.max(2, Math.min(20, Math.ceil(approx / 2.8)));
            for (let s = 1; s <= steps; s++) {
              const t = s / steps;
              const mt = 1 - t;
              pushSeg(
                mt * mt * p0.x + 2 * mt * t * pc.x + t * t * p1.x,
                mt * mt * p0.y + 2 * mt * t * pc.y + t * t * p1.y
              );
            }
          };
          for (let i = 1; i < pts.length - 1; i++) {
            const mid = { x: (pts[i].x + pts[i + 1].x) * 0.5, y: (pts[i].y + pts[i + 1].y) * 0.5 };
            sampleQuad(cur, pts[i], mid);
            cur = mid;
          }
          const last = pts[pts.length - 1];
          sampleQuad(cur, pts[pts.length - 2], last);
          pushSeg(last.x, last.y);
        }
        for (let i = 1; i < segPts.length; i++) {
          ctx.strokeStyle = sampleRainbowColor((segPts[i - 1].d + segPts[i].d) * 0.5, strokeIndex, logicalSize);
          ctx.beginPath();
          ctx.moveTo(segPts[i - 1].x, segPts[i - 1].y);
          ctx.lineTo(segPts[i].x, segPts[i].y);
          ctx.stroke();
        }
        return;
      }

      ctx.strokeStyle = colorSpec.pen;
      ctx.fillStyle = colorSpec.pen;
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

    function drawEllipseOrCircle(cx, cy, rx, ry, angle, fill) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      if (typeof ctx.ellipse === "function") {
        ctx.ellipse(cx, cy, Math.max(0.4, rx), Math.max(0.4, ry), angle || 0, 0, Math.PI * 2);
      } else {
        ctx.arc(cx, cy, Math.max(0.4, (rx + ry) * 0.5), 0, Math.PI * 2);
      }
      ctx.fill();
    }

    function drawBrushStroke(pts, isFinished, endDwellMs, strokeIndex, styleOverride) {
      if (!pts || pts.length === 0) return;
      const usedColorId = styleOverride && styleOverride.penColor ? normalizePenColorId(styleOverride.penColor) : penColor;
      const usedScale = styleOverride && styleOverride.widthScale !== undefined ? clampStrokeWidthScale(styleOverride.widthScale) : widthScale;
      const prof = computeBrushProfile(pts, logicalSize, isFinished, endDwellMs, usedScale);
      const colorSpec = PEN_COLOR_MAP[usedColorId] || PEN_COLOR_MAP.ink;
      const isRainbow = Boolean(colorSpec.isRainbow);
      const getInkAt = (distPx) => (isRainbow ? sampleRainbowColor(distPx, strokeIndex, logicalSize) : colorSpec.brush);
      const getBleedAt = (distPx) => (isRainbow ? sampleRainbowColor(distPx, strokeIndex, logicalSize, 0.16) : colorSpec.bleed);
      const getDryAt = (distPx) => (isRainbow ? sampleRainbowColor(distPx, strokeIndex, logicalSize, 0.44) : colorSpec.dry);

      if (prof.isDot) {
        const r = prof.dotRadius;
        drawEllipseOrCircle(pts[0].x, pts[0].y, r * 1.18 + 0.8, r * 0.88 + 0.8, prof.angle, getBleedAt(0));
        drawEllipseOrCircle(pts[0].x, pts[0].y, r * 1.15, r * 0.85, prof.angle, getInkAt(0));
        return;
      }

      // 2次ベジェ中点補間で密な点列 { x, y, r, d } を生成
      const dense = [];
      const pushDense = (x, y, r) => {
        if (dense.length > 0) {
          const prev = dense[dense.length - 1];
          const step = Math.hypot(x - prev.x, y - prev.y);
          if (step < 0.35) return;
          dense.push({ x, y, r: Math.max(0.25, r), d: prev.d + step });
          return;
        }
        dense.push({ x, y, r: Math.max(0.25, r), d: 0 });
      };

      const sampleQuad = (p0, r0, pc, rc, p1, r1) => {
        const approxLen = Math.hypot(pc.x - p0.x, pc.y - p0.y) + Math.hypot(p1.x - pc.x, p1.y - pc.y);
        const steps = Math.max(2, Math.min(20, Math.ceil(approxLen / 2.2)));
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const mt = 1 - t;
          const x = mt * mt * p0.x + 2 * mt * t * pc.x + t * t * p1.x;
          const y = mt * mt * p0.y + 2 * mt * t * pc.y + t * t * p1.y;
          const r = mt * mt * r0 + 2 * mt * t * rc + t * t * r1;
          pushDense(x, y, r);
        }
      };

      pushDense(pts[0].x, pts[0].y, prof.radii[0]);
      if (pts.length === 2) {
        const steps = Math.max(2, Math.min(18, Math.ceil(Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) / 2.2)));
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          pushDense(
            pts[0].x + (pts[1].x - pts[0].x) * t,
            pts[0].y + (pts[1].y - pts[0].y) * t,
            prof.radii[0] + (prof.radii[1] - prof.radii[0]) * t
          );
        }
      } else {
        let curPt = pts[0];
        let curR = prof.radii[0];
        for (let i = 1; i < pts.length - 1; i++) {
          const midPt = { x: (pts[i].x + pts[i + 1].x) * 0.5, y: (pts[i].y + pts[i + 1].y) * 0.5 };
          const midR = (prof.radii[i] + prof.radii[i + 1]) * 0.5;
          sampleQuad(curPt, curR, pts[i], prof.radii[i], midPt, midR);
          curPt = midPt;
          curR = midR;
        }
        const lastIdx = pts.length - 1;
        sampleQuad(curPt, curR, pts[lastIdx - 1], prof.radii[lastIdx - 1], pts[lastIdx], prof.radii[lastIdx]);
      }

      if (prof.tailTip) {
        const lastPt = pts[pts.length - 1];
        const lastR = prof.radii[pts.length - 1];
        const tipTargetR = Math.max(0.25, prof.baseR * 0.04);
        for (let s = 1; s <= 3; s++) {
          const u = s / 3;
          pushDense(
            lastPt.x + (prof.tailTip.x - lastPt.x) * u,
            lastPt.y + (prof.tailTip.y - lastPt.y) * u,
            lastR + (tipTargetR - lastR) * u
          );
        }
      }

      // 元点列 pts[i] の累積距離をスタンプ色用に計算
      const ptDists = new Array(pts.length).fill(0);
      for (let i = 1; i < pts.length; i++) {
        ptDists[i] = ptDists[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      }

      if (dense.length >= 2) {
        const left = [];
        const right = [];
        for (let i = 0; i < dense.length; i++) {
          // 接線参照を i±2 まで広げ、サブピクセル量子化によるエッジの微細ギザギザを抑制
          const prev = dense[Math.max(0, i - 2)];
          const next = dense[Math.min(dense.length - 1, i + 2)];
          const dx = next.x - prev.x;
          const dy = next.y - prev.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len;
          const ny = dx / len;
          const r = dense[i].r;
          left.push({ x: dense[i].x + nx * r, y: dense[i].y + ny * r });
          right.push({ x: dense[i].x - nx * r, y: dense[i].y - ny * r });
        }

        if (isRainbow) {
          // 虹色毛筆：各台形セグメントを七色補間し、隙間防止の極細同色ストロークで密着塗り
          ctx.lineWidth = 0.7;
          ctx.lineJoin = "round";
          for (let i = 1; i < dense.length; i++) {
            const cHex = getInkAt((dense[i - 1].d + dense[i].d) * 0.5);
            ctx.fillStyle = cHex;
            ctx.strokeStyle = cHex;
            ctx.beginPath();
            ctx.moveTo(left[i - 1].x, left[i - 1].y);
            ctx.lineTo(left[i].x, left[i].y);
            ctx.lineTo(right[i].x, right[i].y);
            ctx.lineTo(right[i - 1].x, right[i - 1].y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        } else {
          ctx.fillStyle = colorSpec.brush;
          ctx.beginPath();
          ctx.moveTo(left[0].x, left[0].y);
          for (let i = 1; i < left.length; i++) {
            ctx.lineTo(left[i].x, left[i].y);
          }
          for (let i = right.length - 1; i >= 0; i--) {
            ctx.lineTo(right[i].x, right[i].y);
          }
          ctx.closePath();
          ctx.fill();
        }
      }

      // 始筆（入筆スタンプ＋わずかな和紙滲み）
      const r0 = prof.radii[0];
      drawEllipseOrCircle(pts[0].x, pts[0].y, r0 * 1.12 + 0.8, r0 * 0.84 + 0.8, Math.PI * 0.22, getBleedAt(0));
      drawEllipseOrCircle(pts[0].x, pts[0].y, r0 * 1.10, r0 * 0.82, Math.PI * 0.22, getInkAt(0));

      // 折れ（転折）の墨だまり
      for (let i = 0; i < prof.corners.length; i++) {
        const ci = prof.corners[i];
        if (ci === prof.hookIdx) continue;
        const cr = prof.radii[ci];
        drawEllipseOrCircle(pts[ci].x, pts[ci].y, cr + 0.9, cr + 0.9, 0, getBleedAt(ptDists[ci]));
        drawEllipseOrCircle(pts[ci].x, pts[ci].y, cr, cr, 0, getInkAt(ptDists[ci]));
      }

      // ハネ頂点・止めの墨だまり
      if (prof.endType === "hane" && prof.hookIdx >= 0) {
        const hr = prof.radii[prof.hookIdx];
        const hp = pts[prof.hookIdx];
        drawEllipseOrCircle(hp.x, hp.y, hr + 1.0, hr + 1.0, 0, getBleedAt(ptDists[prof.hookIdx]));
        drawEllipseOrCircle(hp.x, hp.y, hr, hr, 0, getInkAt(ptDists[prof.hookIdx]));
      } else if (prof.endType === "tome") {
        const lastIdx = pts.length - 1;
        const tr = prof.radii[lastIdx];
        const tp = pts[lastIdx];
        drawEllipseOrCircle(tp.x, tp.y, tr + 0.9, tr + 0.9, 0, getBleedAt(ptDists[lastIdx]));
        drawEllipseOrCircle(tp.x, tp.y, tr, tr, 0, getInkAt(ptDists[lastIdx]));
      }

      // 高速払いの繊細なかすれ毛筋（2本）
      if (prof.hasDryBrush && dense.length >= 4) {
        const startDry = Math.max(0, Math.floor(dense.length * 0.65));
        const endDist = dense[dense.length - 1].d;
        ctx.save();
        ctx.strokeStyle = getDryAt(endDist);
        ctx.lineWidth = Math.max(0.7, prof.baseR * 0.14);
        ctx.lineCap = "round";
        for (const side of [-1, 1]) {
          ctx.beginPath();
          for (let i = startDry; i < dense.length; i++) {
            const prev = dense[i > 0 ? i - 1 : 0];
            const next = dense[i < dense.length - 1 ? i + 1 : dense.length - 1];
            const dx = next.x - prev.x;
            const dy = next.y - prev.y;
            const len = Math.hypot(dx, dy) || 1;
            const off = Math.max(0.5, dense[i].r * 0.9) * side;
            const px = dense[i].x + (-dy / len) * off;
            const py = dense[i].y + (dx / len) * off;
            if (i === startDry) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    function stopDwellTimer() {
      if (dwellTimerId !== null) {
        clearInterval(dwellTimerId);
        dwellTimerId = null;
      }
    }

    function startDwellTimer() {
      stopDwellTimer();
      if (penStyle !== "brush") return;
      dwellTimerId = setInterval(() => {
        if (!currentStroke || penStyle !== "brush") {
          stopDwellTimer();
          return;
        }
        const elapsed = Math.max(0, performance.now() - lastMovePerfMs);
        if (elapsed >= 140 && elapsed <= 1800) {
          currentDwellMs = Math.min(1800, elapsed);
          redraw();
        } else if (elapsed > 1800) {
          currentDwellMs = 1800;
          redraw();
          stopDwellTimer();
        }
      }, 40);
    }

    // チョーク／クレヨン描画：決定論的粉粒スタンプでかすれ質感を再現
    function drawChalkStroke(pts, strokeIndex, styleOverride, modeKind) {
      if (!pts || pts.length === 0) return;
      const isCrayon = modeKind === "crayon";
      const usedColorId = styleOverride && styleOverride.penColor ? normalizePenColorId(styleOverride.penColor) : penColor;
      const usedScale = styleOverride && styleOverride.widthScale !== undefined ? clampStrokeWidthScale(styleOverride.widthScale) : widthScale;
      const baseWidth = Math.max(2.6, logicalSize * 0.024 * usedScale);
      const colorSpec = PEN_COLOR_MAP[usedColorId] || (isCrayon ? PEN_COLOR_MAP.crimson : PEN_COLOR_MAP.white);
      const isRainbow = Boolean(colorSpec.isRainbow);
      const getColor = (distPx) => {
        if (isRainbow) return sampleRainbowColor(distPx, strokeIndex, logicalSize);
        if (isCrayon) return colorSpec.pen || colorSpec.chalk || "#dc2626";
        return colorSpec.chalk || colorSpec.pen || "#f4f6f4";
      };

      const stampAt = (x, y, nx, ny, distPx, speedRatio, seedBase) => {
        const col = getColor(distPx);
        const density = speedRatio > 1.4 ? 5 : 7;
        ctx.fillStyle = col;
        for (let k = 0; k < density; k++) {
          const r1 = chalkHash(seedBase + k * 3.17);
          const r2 = chalkHash(seedBase + k * 5.41 + 11.3);
          const r3 = chalkHash(seedBase + k * 7.23 + 23.7);
          // 速く書くほど中心部にも細かな抜け（かすれ）が出る
          if (speedRatio > 1.2 && r3 < 0.24) continue;
          const across = (r1 - 0.5) * baseWidth * 1.05;
          const along = (r2 - 0.5) * baseWidth * 0.38;
          const px = x + nx * across + (-ny) * along;
          const py = y + ny * across + nx * along;
          const grainR = Math.max(0.55, baseWidth * (0.13 + r3 * 0.22));
          ctx.globalAlpha = isCrayon
            ? (0.34 + (1 - Math.abs(r1 - 0.5) * 1.8) * 0.46)
            : (0.26 + (1 - Math.abs(r1 - 0.5) * 1.8) * 0.42);
          ctx.beginPath();
          ctx.arc(px, py, grainR, 0, Math.PI * 2);
          ctx.fill();
        }
        // 外側にわずかに飛ぶ粉塵
        if (chalkHash(seedBase + 91.7) < 0.55) {
          const side = chalkHash(seedBase + 42.3) < 0.5 ? -1 : 1;
          const dustOff = baseWidth * (0.55 + chalkHash(seedBase + 53.9) * 0.45) * side;
          ctx.globalAlpha = 0.16 + chalkHash(seedBase + 61.1) * 0.18;
          ctx.beginPath();
          ctx.arc(x + nx * dustOff, y + ny * dustOff, 0.6 + chalkHash(seedBase + 71.3) * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      ctx.save();
      if (pts.length === 1) {
        stampAt(pts[0].x, pts[0].y, 0, 1, 0, 0.5, strokeIndex * 101.3);
        ctx.restore();
        return;
      }

      // 2次ベジェ中点補間で密な点列を作成
      const dense = [{ x: pts[0].x, y: pts[0].y, d: 0, sp: 0.5 }];
      const pushPt = (x, y, sp) => {
        const prev = dense[dense.length - 1];
        const step = Math.hypot(x - prev.x, y - prev.y);
        if (step < 1.8) return;
        dense.push({ x, y, d: prev.d + step, sp });
      };
      if (pts.length === 2) {
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const dt = Math.max(4, (pts[1].t || 0) - (pts[0].t || 0));
        const sp = (dist / Math.max(120, logicalSize)) / (dt / 1000);
        const steps = Math.max(1, Math.min(80, Math.ceil(dist / 2.2)));
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          pushPt(pts[0].x + (pts[1].x - pts[0].x) * t, pts[0].y + (pts[1].y - pts[0].y) * t, sp);
        }
      } else {
        let cur = pts[0];
        const sampleQuad = (p0, pc, p1, sp) => {
          const approx = Math.hypot(pc.x - p0.x, pc.y - p0.y) + Math.hypot(p1.x - pc.x, p1.y - pc.y);
          const steps = Math.max(2, Math.min(28, Math.ceil(approx / 2.2)));
          for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            const mt = 1 - t;
            pushPt(
              mt * mt * p0.x + 2 * mt * t * pc.x + t * t * p1.x,
              mt * mt * p0.y + 2 * mt * t * pc.y + t * t * p1.y,
              sp
            );
          }
        };
        for (let i = 1; i < pts.length - 1; i++) {
          const mid = { x: (pts[i].x + pts[i + 1].x) * 0.5, y: (pts[i].y + pts[i + 1].y) * 0.5 };
          const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
          const dt = Math.max(4, (pts[i].t || 0) - (pts[i - 1].t || 0));
          const sp = (d / Math.max(120, logicalSize)) / (dt / 1000);
          sampleQuad(cur, pts[i], mid, sp);
          cur = mid;
        }
        const last = pts[pts.length - 1];
        const prevL = pts[pts.length - 2];
        const dL = Math.hypot(last.x - prevL.x, last.y - prevL.y);
        const dtL = Math.max(4, (last.t || 0) - (prevL.t || 0));
        sampleQuad(cur, prevL, last, (dL / Math.max(120, logicalSize)) / (dtL / 1000));
        pushPt(last.x, last.y, 0.8);
      }

      // 芯になる柔らかいラインを下地に薄く引いて連続感を出す
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = Math.max(1.4, baseWidth * 0.68);
      if (!isRainbow) {
        ctx.globalAlpha = isCrayon ? 0.34 : 0.24;
        ctx.strokeStyle = getColor(0);
        ctx.beginPath();
        ctx.moveTo(dense[0].x, dense[0].y);
        for (let i = 1; i < dense.length; i++) ctx.lineTo(dense[i].x, dense[i].y);
        ctx.stroke();
      } else {
        ctx.globalAlpha = 0.28;
        for (let i = 1; i < dense.length; i++) {
          ctx.strokeStyle = getColor(dense[i].d);
          ctx.beginPath();
          ctx.moveTo(dense[i - 1].x, dense[i - 1].y);
          ctx.lineTo(dense[i].x, dense[i].y);
          ctx.stroke();
        }
      }

      for (let i = 0; i < dense.length; i++) {
        const prev = dense[i > 0 ? i - 1 : 0];
        const next = dense[i < dense.length - 1 ? i + 1 : dense.length - 1];
        const dx = next.x - prev.x;
        const dy = next.y - prev.y;
        const len = Math.hypot(dx, dy) || 1;
        stampAt(dense[i].x, dense[i].y, -dy / len, dx / len, dense[i].d, dense[i].sp, strokeIndex * 997.1 + i * 13.37);
      }
      ctx.restore();
    }

    function renderAllStrokesTo(targetCtx) {
      const prevCtx = ctx;
      ctx = targetCtx;
      try {
        for (let i = 0; i < strokes.length; i++) {
          const s = strokes[i];
          const ov = perStrokeStyle
            ? { penColor: s._penColor, widthScale: s._widthScale }
            : null;
          const usedStyle = perStrokeStyle && s._penStyle ? s._penStyle : penStyle;
          if (usedStyle === "brush") {
            drawBrushStroke(s, true, typeof s._dwellMs === "number" ? s._dwellMs : 0, i, ov);
          } else if (usedStyle === "chalk" || usedStyle === "crayon") {
            drawChalkStroke(s, i, ov, usedStyle);
          } else {
            drawSingleStroke(s, i, ov);
          }
        }
        if (currentStroke) {
          const ovCur = perStrokeStyle
            ? { penColor: currentStroke._penColor, widthScale: currentStroke._widthScale }
            : null;
          const curStyle = perStrokeStyle && currentStroke._penStyle ? currentStroke._penStyle : penStyle;
          if (curStyle === "brush") {
            drawBrushStroke(currentStroke, false, currentDwellMs, strokes.length, ovCur);
          } else if (curStyle === "chalk" || curStyle === "crayon") {
            drawChalkStroke(currentStroke, strokes.length, ovCur, curStyle);
          } else {
            drawSingleStroke(currentStroke, strokes.length, ovCur);
          }
        }
      } finally {
        ctx = prevCtx;
      }
    }

    function redraw() {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, logicalWidth, logicalHeight);
      renderAllStrokesTo(ctx);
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
      const finalDwellMs = lastMovePerfMs > 0 ? Math.min(1800, Math.max(0, nowPerf - lastMovePerfMs)) : 0;
      let endNormSpeed = 0;
      if (stroke && stroke.length >= 2) {
        const tailStart = Math.max(1, stroke.length - 3);
        let sumSp = 0;
        let cntSp = 0;
        let maxSp = 0;
        for (let i = tailStart; i < stroke.length; i++) {
          const d = Math.hypot(stroke[i].x - stroke[i - 1].x, stroke[i].y - stroke[i - 1].y);
          const dt = Math.max(4, (stroke[i].t || 0) - (stroke[i - 1].t || 0));
          const sp = (d / Math.max(120, logicalSize)) / (dt / 1000);
          sumSp += sp;
          if (sp > maxSp) maxSp = sp;
          cntSp++;
        }
        endNormSpeed = Math.max(cntSp > 0 ? sumSp / cntSp : 0, maxSp * 0.85);
      }
      if (prevType === "pen") lastGlobalPenActiveAt = nowPerf;
      stopDwellTimer();
      releaseCaptureSafe(prevId);

      currentStroke = null;
      currentDwellMs = 0;
      activePointerId = null;
      activePointerType = "";
      lastPointerActivityPerfMs = 0;
      lastMovePerfMs = 0;
      onStrokeEnd({ endNormSpeed, pointerType: prevType, penStyle });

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
          stroke._dwellMs = finalDwellMs;
          strokes.push(stroke);
          redoStack.length = 0;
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
      if (perStrokeStyle) {
        currentStroke._penStyle = penStyle;
        currentStroke._penColor = penColor;
        currentStroke._widthScale = widthScale;
      }
      currentDwellMs = 0;
      startDwellTimer();
      spawnEffectParticles(pt.x, pt.y, 0, 0, true);
      onStrokeStart({ pointerType: activePointerType, x: pt.x, y: pt.y, logicalSize, penStyle, penEffect });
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
      // Apple Pencil（pen）は iPadOS Safari の未フィルタ生 240Hz coalesced イベントによる
      // 周期ノイズ・順序揺れを避けるため、指入力と同等のクリーンなプライマリイベントを使用する
      const events = e.pointerType !== "pen" && typeof e.getCoalescedEvents === "function"
        ? e.getCoalescedEvents()
        : [e];
      const list = events && events.length > 0 ? events : [e];

      // まず距離条件（＋ペンの微細逆戻りノイズ除去）を満たす点だけを採用候補として抽出
      const rawCandidates = [];
      const frameRawNow =
        typeof e.timeStamp === "number" && e.timeStamp > 0 && Math.abs(e.timeStamp - nowPerf) < 60000
          ? e.timeStamp
          : nowPerf;
      let virtualPrev = currentStroke[currentStroke.length - 1];
      let virtualPrev2 = currentStroke.length >= 2 ? currentStroke[currentStroke.length - 2] : null;
      for (let i = 0; i < list.length; i++) {
        const raw = extractRawPoint(list[i], nowPerf);
        const dx = raw.x - virtualPrev.x;
        const dy = raw.y - virtualPrev.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < minStepSq) continue;
        // タブレットペン特有の微細な逆戻りジッター1点を除外（折れ・ハネは minStep*1.6 以上動くため影響なし）
        if (activePointerType === "pen" && virtualPrev2) {
          const dist = Math.sqrt(distSq);
          const pdx = virtualPrev.x - virtualPrev2.x;
          const pdy = virtualPrev.y - virtualPrev2.y;
          const pDist = Math.hypot(pdx, pdy);
          if (pDist > 0.5 && dist < minStep * 1.6) {
            const dot = (dx * pdx + dy * pdy) / (dist * pDist);
            if (dot < -0.5) continue;
          }
        }
        rawCandidates.push(raw);
        virtualPrev2 = virtualPrev;
        virtualPrev = raw;
      }

      let added = false;
      let totalDist = 0;
      let lastDx = 0;
      let lastDy = 0;
      if (rawCandidates.length > 0) {
        // 複数 coalesced イベントで時刻が単調増加していない（同一 timeStamp 連発等）場合は均等補間
        let strictlyIncreasing = true;
        for (let i = 1; i < rawCandidates.length; i++) {
          if (rawCandidates[i].rawNow <= rawCandidates[i - 1].rawNow) {
            strictlyIncreasing = false;
            break;
          }
        }
        const prevAdoptedRaw = strokeStartOrigin + Math.max(0, lastPointTime);
        const spanEnd = Math.max(frameRawNow, prevAdoptedRaw + rawCandidates.length);
        const spanStart = Math.max(prevAdoptedRaw, spanEnd - 16);

        for (let i = 0; i < rawCandidates.length; i++) {
          const raw = rawCandidates[i];
          const interpRawNow = strictlyIncreasing
            ? raw.rawNow
            : spanStart + ((spanEnd - spanStart) * (i + 1)) / rawCandidates.length;
          const t = commitPointTime(interpRawNow);
          const prev = currentStroke[currentStroke.length - 1];
          const dx = raw.x - prev.x;
          const dy = raw.y - prev.y;
          currentStroke.push({ x: raw.x, y: raw.y, t, p: raw.p, hasPressure: raw.hasPressure });
          totalDist += Math.hypot(dx, dy);
          lastDx = dx;
          lastDy = dy;
          added = true;
        }
      }
      if (added) {
        lastMovePerfMs = nowPerf;
        currentDwellMs = 0;
        if (penStyle === "brush" && dwellTimerId === null) {
          startDwellTimer();
        }
        const tip = currentStroke[currentStroke.length - 1];
        spawnEffectParticles(tip.x, tip.y, lastDx, lastDy, false);
        onStrokeMove({
          dist: totalDist,
          dtMs,
          speed: totalDist / dtMs,
          normSpeed: (totalDist / Math.max(120, logicalSize)) / (dtMs / 1000),
          logicalSize,
          pointerType: activePointerType,
          penStyle,
          penEffect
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
        stopDwellTimer();
        if (fxEngine) fxEngine.clear();
        releaseCaptureSafe(activePointerId);
        strokes.length = 0;
        redoStack.length = 0;
        currentStroke = null;
        currentDwellMs = 0;
        activePointerId = null;
        activePointerType = "";
        lastPointerActivityPerfMs = 0;
        lastMovePerfMs = 0;
        if (wasDrawing) onStrokeEnd({ endNormSpeed: 0, pointerType: "", penStyle });
        redraw();
        onChange(0);
      },
      undo() {
        if (strokes.length === 0) return;
        const popped = strokes.pop();
        if (popped) redoStack.push(popped);
        redraw();
        onChange(strokes.length);
      },
      redo() {
        if (redoStack.length === 0) return;
        strokes.push(redoStack.pop());
        redraw();
        onChange(strokes.length);
      },
      canUndo() {
        return strokes.length > 0;
      },
      canRedo() {
        return redoStack.length > 0;
      },
      getRedoCount() {
        return redoStack.length;
      },
      hasInk() {
        return strokes.length > 0;
      },
      getStrokeCount() {
        return strokes.length;
      },
      getStrokes() {
        return strokes.map((s) => {
          const copy = s.map((p) => ({
            x: p.x,
            y: p.y,
            t: p.t,
            p: p.p !== undefined ? p.p : 0.5,
            hasPressure: Boolean(p.hasPressure)
          }));
          if (typeof s._dwellMs === "number") copy._dwellMs = s._dwellMs;
          if (s._penStyle) copy._penStyle = s._penStyle;
          if (s._penColor) copy._penColor = s._penColor;
          if (typeof s._widthScale === "number") copy._widthScale = s._widthScale;
          return copy;
        });
      },
      setStrokes(nextStrokes) {
        const wasDrawing = activePointerId !== null || Boolean(currentStroke);
        stopDwellTimer();
        releaseCaptureSafe(activePointerId);
        strokes.length = 0;
        redoStack.length = 0;
        if (Array.isArray(nextStrokes)) {
          for (let i = 0; i < nextStrokes.length; i++) {
            const copy = nextStrokes[i].map((p) => ({
              x: p.x,
              y: p.y,
              t: p.t,
              p: p.p !== undefined ? p.p : 0.5,
              hasPressure: Boolean(p.hasPressure)
            }));
            if (typeof nextStrokes[i]._dwellMs === "number") copy._dwellMs = nextStrokes[i]._dwellMs;
            if (nextStrokes[i]._penStyle) copy._penStyle = nextStrokes[i]._penStyle;
            if (nextStrokes[i]._penColor) copy._penColor = nextStrokes[i]._penColor;
            if (typeof nextStrokes[i]._widthScale === "number") copy._widthScale = nextStrokes[i]._widthScale;
            strokes.push(copy);
          }
        }
        currentStroke = null;
        currentDwellMs = 0;
        activePointerId = null;
        activePointerType = "";
        lastPointerActivityPerfMs = 0;
        lastMovePerfMs = 0;
        if (wasDrawing) onStrokeEnd({ endNormSpeed: 0, pointerType: "", penStyle });
        redraw();
        onChange(strokes.length);
      },
      setPenStyle(nextStyle) {
        penStyle = normalizePadPenStyle(nextStyle);
        if (penStyle !== "brush") stopDwellTimer();
        if (!perStrokeStyle) redraw();
      },
      getPenStyle() {
        return penStyle;
      },
      setPenColor(nextColor) {
        penColor = normalizePenColorId(nextColor);
        if (!perStrokeStyle) redraw();
      },
      getPenColor() {
        return penColor;
      },
      setWidthScale(nextScale) {
        widthScale = clampStrokeWidthScale(nextScale);
        if (!perStrokeStyle) redraw();
      },
      getWidthScale() {
        return widthScale;
      },
      renderToContext(targetCtx, targetW, targetH) {
        if (!targetCtx) return;
        const sx = (Number(targetW) || logicalWidth) / Math.max(1, logicalWidth);
        const sy = (Number(targetH) || logicalHeight) / Math.max(1, logicalHeight);
        targetCtx.save();
        if (typeof targetCtx.scale === "function") targetCtx.scale(sx, sy);
        renderAllStrokesTo(targetCtx);
        targetCtx.restore();
      },
      setPenEffect(nextEffect) {
        penEffect = normalizePenEffectId(nextEffect);
        if (penEffect === "none" && fxEngine) {
          fxEngine.clear();
        }
      },
      getPenEffect() {
        return penEffect;
      },
      getEffectParticleCount() {
        return fxEngine ? fxEngine.getParticleCount() : 0;
      },
      getLogicalSize() {
        return logicalSize;
      },
      getLogicalWidth() {
        return logicalWidth;
      },
      getLogicalHeight() {
        return logicalHeight;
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
        stopDwellTimer();
        if (fxEngine) fxEngine.destroy();
        releaseCaptureSafe(activePointerId);
        currentStroke = null;
        currentDwellMs = 0;
        activePointerId = null;
        activePointerType = "";
        lastPointerActivityPerfMs = 0;
        lastMovePerfMs = 0;
        if (wasDrawing) onStrokeEnd({ endNormSpeed: 0, pointerType: "", penStyle });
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
    createEffectEngine,
    sampleRainbowColor,
    computeBrushProfile,
    recognizeChar,
    preloadLocalTemplates,
    getStandardStrokeCount,
    evaluateCharResult,
    normalizeInkForOnline,
    getLastOnlineError,
    resetPenStateForTest
  };
})();
