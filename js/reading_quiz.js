// 漢字クエスト 読みクイズモード（本格ひっかけ4択・50音パネル入力・小1〜小6 全2,120問対応）
(function (KQ) {
  "use strict";

  // 50音パネル配列（左上から右へ：あ行〜な行・は行〜を・小書き）
  const KANA_PANEL_ROWS = [
    ["あ", "い", "う", "え", "お", "は", "ひ", "ふ", "へ", "ほ"],
    ["か", "き", "く", "け", "こ", "ま", "み", "む", "め", "も"],
    ["さ", "し", "す", "せ", "そ", "ら", "り", "る", "れ", "ろ"],
    ["た", "ち", "つ", "て", "と", "や", "ゆ", "よ", "わ", "ん"],
    ["な", "に", "ぬ", "ね", "の", "ゃ", "ゅ", "ょ", "っ", "を"]
  ];

  // 濁点トグル表（直前文字に対して清音⇄濁音・半濁音→濁音を切り替え）
  const DAKUTEN_MAP = {
    か: "が", が: "か", き: "ぎ", ぎ: "き", く: "ぐ", ぐ: "く", け: "げ", げ: "け", こ: "ご", ご: "こ",
    さ: "ざ", ざ: "さ", し: "じ", じ: "し", す: "ず", ず: "す", せ: "ぜ", ぜ: "せ", そ: "ぞ", ぞ: "そ",
    た: "だ", だ: "た", ち: "ぢ", ぢ: "ち", つ: "づ", づ: "つ", て: "で", で: "て", と: "ど", ど: "と",
    は: "ば", ば: "は", ぱ: "ば", ひ: "び", び: "ひ", ぴ: "び", ふ: "ぶ", ぶ: "ふ", ぷ: "ぶ", へ: "べ", べ: "へ", ぺ: "べ", ほ: "ぼ", ぼ: "ほ", ぽ: "ぼ",
    う: "ゔ", ゔ: "う"
  };

  // 半濁点トグル表（は行・ば行⇄ぱ行）
  const HANDAKUTEN_MAP = {
    は: "ぱ", ば: "ぱ", ぱ: "は",
    ひ: "ぴ", び: "ぴ", ぴ: "ひ",
    ふ: "ぷ", ぶ: "ぷ", ぷ: "ふ",
    へ: "ぺ", べ: "ぺ", ぺ: "へ",
    ほ: "ぽ", ぼ: "ぽ", ぽ: "ほ"
  };

  // 小書き文字トグル表（やゆよつ・あいうえお・わ）
  const SMALL_KANA_MAP = {
    や: "ゃ", ゃ: "や", ゆ: "ゅ", ゅ: "ゆ", よ: "ょ", ょ: "よ",
    つ: "っ", っ: "つ", づ: "っ",
    あ: "ぁ", ぁ: "あ", い: "ぃ", ぃ: "い", う: "ぅ", ぅ: "う", え: "ぇ", ぇ: "え", お: "ぉ", ぉ: "お",
    わ: "ゎ", ゎ: "わ"
  };

  // 難関4択用：小学校主要漢字・日常熟語頻出漢字の音訓読み辞書（語幹ベース含む）
  const KANJI_ALT_READINGS = {
    一: ["いち", "いつ", "ひと"], 二: ["に", "ふた"], 三: ["さん", "み"], 四: ["し", "よん", "よ"],
    五: ["ご", "いつ"], 六: ["ろく", "む"], 七: ["しち", "なな"], 八: ["はち", "や"],
    九: ["きゅう", "く", "ここの"], 十: ["じゅう", "とお"], 百: ["ひゃく", "もも"], 千: ["せん", "ち"],
    万: ["まん", "ばん", "よろず"], 上: ["じょう", "うえ", "うわ", "かみ", "あ", "のぼ", "しょう"],
    下: ["か", "げ", "した", "しも", "もと", "さ", "くだ", "お"], 大: ["だい", "たい", "おお"],
    小: ["しょう", "ちい", "こ", "お"], 中: ["ちゅう", "なか"], 人: ["じん", "にん", "ひと"],
    日: ["にち", "じつ", "ひ", "か"], 月: ["げつ", "がつ", "つき"], 火: ["か", "ひ", "ほ"],
    水: ["すい", "みず"], 木: ["もく", "ぼく", "き", "こ"], 金: ["きん", "こん", "かね", "かな"],
    土: ["ど", "と", "つち"], 山: ["さん", "やま"], 川: ["せん", "かわ"], 田: ["でん", "た"],
    空: ["くう", "そら", "あ", "から"], 雨: ["う", "あめ", "あま"], 天: ["てん", "あめ", "あま"],
    気: ["き", "け"], 風: ["ふう", "かぜ", "かざ"], 花: ["か", "はな"], 草: ["そう", "くさ"],
    林: ["りん", "はやし"], 森: ["しん", "もり"], 石: ["せき", "しゃく", "こく", "いし"],
    生: ["せい", "しょう", "い", "う", "お", "は", "なま", "き"], 年: ["ねん", "とし"],
    先: ["せん", "さき"], 名: ["めい", "みょう", "な"], 字: ["じ", "あざ"], 本: ["ほん", "もと"],
    手: ["しゅ", "て", "た"], 足: ["そく", "あし", "た"], 目: ["もく", "ぼく", "め", "ま"],
    耳: ["じ", "みみ"], 口: ["こう", "く", "くち"], 力: ["りょく", "りき", "ちから"],
    心: ["しん", "こころ"], 体: ["たい", "てい", "からだ"], 文: ["ぶん", "もん", "ふみ"],
    学: ["がく", "まな"], 校: ["こう"], 正: ["せい", "しょう", "ただ", "まさ"],
    男: ["だん", "なん", "おとこ"], 女: ["じょ", "にょ", "おんな", "め"], 子: ["し", "す", "こ"],
    見: ["けん", "み"], 音: ["おん", "いん", "おと", "ね"], 早: ["そう", "さっ", "はや"],
    白: ["はく", "びゃく", "しろ", "しら"], 赤: ["せき", "しゃく", "あか"], 青: ["せい", "しょう", "あお"],
    黒: ["こく", "くろ"], 黄: ["こう", "おう", "き", "こ"], 茶: ["ちゃ", "さ"],
    行: ["こう", "ぎょう", "あん", "い", "ゆ", "おこな"], 来: ["らい", "く", "き"],
    帰: ["き", "かえ"], 出: ["しゅつ", "すい", "で", "だ"], 入: ["にゅう", "はい", "い"],
    立: ["りつ", "りゅう", "た"], 休: ["きゅう", "やす"], 言: ["げん", "ごん", "い", "こと"],
    話: ["わ", "はなし", "はな"], 語: ["ご", "かた"], 読: ["どく", "とく", "とう", "よ"],
    書: ["しょ", "か"], 聞: ["ぶん", "もん", "き"], 食: ["しょく", "じき", "た", "く"],
    飲: ["いん", "の"], 買: ["ばい", "か"], 売: ["ばい", "う"], 作: ["さく", "さ", "つく"],
    使: ["し", "つか"], 思: ["し", "おも"], 知: ["ち", "し"], 考: ["こう", "かんが"],
    合: ["ごう", "がっ", "かっ", "あ"], 同: ["どう", "おな"], 新: ["しん", "あたら", "あら", "にい"],
    古: ["こ", "ふる"], 高: ["こう", "たか"], 低: ["てい", "ひく"], 長: ["ちょう", "なが"],
    短: ["たん", "みじか"], 多: ["た", "おお"], 少: ["しょう", "すく", "すこ"],
    強: ["きょう", "ごう", "つよ"], 弱: ["じゃく", "よわ"], 明: ["めい", "みょう", "あか", "あき"],
    暗: ["あん", "くら"], 広: ["こう", "ひろ"], 狭: ["きょう", "せま"], 重: ["じゅう", "ちょう", "おも", "かさ"],
    軽: ["けい", "かる", "かろ"], 太: ["たい", "た", "ふと"], 細: ["さい", "ほそ", "こま"],
    遠: ["えん", "おん", "とお"], 近: ["きん", "ちか"], 深: ["しん", "ふか"], 浅: ["せん", "あさ"],
    安: ["あん", "やす"], 危: ["き", "あぶ", "あや"], 美: ["び", "うつく"], 悪: ["あく", "お", "わる"],
    好: ["こう", "す", "この"], 嫌: ["けん", "げん", "きら", "いや"],
    機: ["き", "はた"], 机: ["つくえ", "き", "たく"], 卓: ["たく", "き"], 傷: ["きず", "しょう", "いた"],
    議: ["ぎ", "はか"], 論: ["ろん", "あげつら"], 案: ["あん", "つくえ"], 試: ["し", "こころ", "ため"],
    験: ["けん", "げん", "ため"], 説: ["せつ", "ぜい", "と"], 決: ["けつ", "き"],
    定: ["てい", "じょう", "さだ"], 変: ["へん", "か"], 化: ["か", "け", "ば"],
    伝: ["でん", "てん", "つた"], 達: ["たつ", "たち"], 成: ["せい", "じょう", "な"],
    功: ["こう", "く"], 敗: ["はい", "やぶ"], 勝: ["しょう", "か", "まさ"], 負: ["ふ", "ま", "お"],
    助: ["じょ", "たす", "すけ"], 救: ["きゅう", "すく"], 護: ["ご", "まも"], 守: ["しゅ", "す", "まも", "もり"],
    防: ["ぼう", "ふせ"], 備: ["び", "そな"], 準: ["じゅん"], 整: ["せい", "ととの"],
    理: ["り", "ことわり"], 由: ["ゆう", "ゆ", "よし"], 訳: ["やく", "わけ"], 義: ["ぎ"],
    礼: ["れい", "らい"], 節: ["せつ", "せち", "ふし"], 度: ["ど", "と", "たく", "たび"],
    量: ["りょう", "はか"], 測: ["そく", "はか"], 計: ["けい", "はか"], 算: ["さん"],
    数: ["すう", "す", "かず", "かぞ"], 倍: ["ばい"], 差: ["さ"], 残: ["ざん", "のこ"],
    増: ["ぞう", "ま", "ふ"], 減: ["げん", "へ"], 加: ["か", "くわ"], 利: ["り", "き"],
    害: ["がい", "そこ"], 損: ["そん", "そこ"], 得: ["とく", "え", "う"], 失: ["しつ", "うしな"],
    便: ["べん", "びん", "たよ"], 健: ["けん", "すこ"], 康: ["こう", "やす"], 病: ["びょう", "へい", "や", "やまい"],
    痛: ["つう", "いた"], 治: ["じ", "ち", "なお", "おさ"], 薬: ["やく", "くすり"], 医: ["い"],
    熱: ["ねつ", "あつ"], 冷: ["れい", "つめ", "ひ", "さ"], 温: ["おん", "あたた"], 寒: ["かん", "さむ"],
    暑: ["しょ", "あつ"], 暖: ["だん", "あたた"], 涼: ["りょう", "すず"],
    春: ["しゅん", "はる"], 夏: ["か", "げ", "なつ"], 秋: ["しゅう", "あき"], 冬: ["とう", "ふゆ"],
    朝: ["ちょう", "あさ"], 昼: ["ちゅう", "ひる"], 夕: ["せき", "ゆう"], 夜: ["や", "よ", "よる"],
    晩: ["ばん"], 週: ["しゅう"], 末: ["まつ", "ばつ", "すえ"], 期: ["き", "ご"],
    間: ["かん", "けん", "あいだ", "ま"], 場: ["じょう", "ば"], 所: ["しょ", "ところ"],
    地: ["ち", "じ"], 域: ["いき"], 界: ["かい"], 世: ["せい", "せ", "よ"],
    国: ["こく", "くに"], 都: ["と", "つ", "みやこ"], 府: ["ふ"], 県: ["けん"],
    市: ["し", "いち"], 町: ["ちょう", "まち"], 村: ["そん", "むら"], 区: ["く"],
    道: ["どう", "とう", "みち"], 路: ["ろ", "じ", "みち"], 橋: ["きょう", "はし"], 駅: ["えき"],
    港: ["こう", "みなと"], 島: ["とう", "しま"], 海: ["かい", "うみ"], 湖: ["こ", "みずうみ"],
    池: ["ち", "いけ"], 谷: ["こく", "たに"], 岸: ["がん", "きし"], 波: ["は", "なみ"],
    流: ["りゅう", "る", "なが"], 泳: ["えい", "およ"], 漁: ["ぎょ", "りょう"], 船: ["せん", "ふね", "ふな"],
    航: ["こう"], 飛: ["ひ", "と"], 機: ["き", "はた"], 鉄: ["てつ", "くろがね"], 鋼: ["こう", "はがね"],
    銅: ["どう", "あかがね"], 銀: ["ぎん", "しろがね"], 鉱: ["こう", "あらがね"], 岩: ["がん", "いわ"],
    砂: ["さ", "しゃ", "すな"], 塩: ["えん", "しお"], 油: ["ゆ", "あぶら"], 湯: ["とう", "ゆ"],
    灯: ["とう", "ひ"], 光: ["こう", "ひかり", "ひか"], 星: ["せい", "しょう", "ほし"],
    雲: ["うん", "くも"], 雪: ["せつ", "ゆき"], 氷: ["ひょう", "こおり", "ひ"], 霧: ["む", "きり"],
    晴: ["せい", "は"], 曇: ["どん", "くも"], 雷: ["らい", "かみなり"], 電: ["でん"],
    車: ["しゃ", "くるま"], 輪: ["りん", "わ"], 転: ["てん", "ころ"], 動: ["どう", "うご"],
    静: ["せい", "じょう", "しず"], 走: ["そう", "はし"], 歩: ["ほ", "ぶ", "ふ", "ある", "あゆ"],
    止: ["し", "と", "や"], 進: ["しん", "すす"], 退: ["たい", "しりぞ"], 続: ["ぞく", "つづ"],
    終: ["しゅう", "お"], 始: ["し", "はじ"], 開: ["かい", "ひら", "あ"], 閉: ["へい", "と", "し"],
    起: ["き", "お"], 寝: ["しん", "ね"], 働: ["どう", "はたら"], 労: ["ろう", "いたわ"],
    努: ["ど", "つと"], 力: ["りょく", "りき", "ちから"], 勉: ["べん"], 強: ["きょう", "ごう", "つよ"],
    練: ["れん", "ね"], 習: ["しゅう", "なら"], 復: ["ふく", "また"], 予: ["よ", "あらかじ"],
    記: ["き", "しる"], 覚: ["かく", "おぼ", "さ"], 忘: ["ぼう", "わす"], 念: ["ねん"],
    感: ["かん"], 情: ["じょう", "せい", "なさ"], 喜: ["き", "よろこ"], 悲: ["ひ", "かな"],
    笑: ["しょう", "わら", "え"], 泣: ["きゅう", "な"], 怒: ["ど", "いか", "おこ"],
    恐: ["きょう", "おそ"], 驚: ["きょう", "おどろ"], 希: ["き", "まれ"], 望: ["ぼう", "もう", "のぞ"],
    夢: ["む", "ゆめ"], 信: ["しん", "まこと"], 疑: ["ぎ", "うたが"], 認: ["にん", "みと"],
    許: ["きょ", "ゆる"], 謝: ["しゃ", "あやま"], 願: ["がん", "ねが"], 頼: ["らい", "たの", "たよ"],
    約: ["やく"], 束: ["そく", "たば"], 守: ["しゅ", "す", "まも"], 破: ["は", "やぶ"],
    壊: ["かい", "こわ"], 建: ["けん", "こん", "た"], 築: ["ちく", "きず"], 造: ["ぞう", "つく"],
    製: ["せい", "つく"], 産: ["さん", "う"], 業: ["ぎょう", "ごう", "わざ"], 商: ["しょう", "あきな"],
    工: ["こう", "く"], 農: ["のう"], 林: ["りん", "はやし"], 牧: ["ぼく", "まき"],
    飼: ["し", "か"], 育: ["いく", "そだ"], 植: ["しょく", "う"], 種: ["しゅ", "たね"],
    芽: ["が", "め"], 葉: ["よう", "は"], 根: ["こん", "ね"], 枝: ["し", "えだ"],
    実: ["じつ", "み", "みの"], 果: ["か", "は"], 米: ["べい", "まい", "こめ"], 麦: ["ばく", "むぎ"],
    豆: ["とう", "ず", "まめ"], 菜: ["さい", "な"], 肉: ["にく"], 魚: ["ぎょ", "うお", "さかな"],
    鳥: ["ちょう", "とり"], 虫: ["ちゅう", "むし"], 犬: ["けん", "いぬ"], 猫: ["びょう", "ねこ"],
    牛: ["ぎゅう", "うし"], 馬: ["ば", "うま", "ま"], 羊: ["よう", "ひつじ"], 羽: ["う", "は", "はね"],
    毛: ["もう", "け"], 皮: ["ひ", "かわ"], 骨: ["こつ", "ほね"], 血: ["けつ", "ち"],
    頭: ["とう", "ず", "と", "あたま", "かしら"], 顔: ["がん", "かお"], 首: ["しゅ", "くび"],
    胸: ["きょう", "むね", "むな"], 腹: ["ふく", "はら"], 背: ["はい", "せ", "せい", "そむ"],
    腰: ["よう", "こし"], 腕: ["わん", "うで"], 指: ["し", "ゆび", "さ"], 爪: ["そう", "つめ"],
    歯: ["し", "は"], 声: ["せい", "しょう", "こえ"], 息: ["そく", "いき"], 命: ["めい", "みょう", "いのち"],
    死: ["し", "し"], 殺: ["さつ", "さい", "せつ", "ころ"], 活: ["かつ", "い"],
    栄: ["えい", "さか", "は"], 養: ["よう", "やしな"], 衛: ["えい"], 潔: ["けつ", "いさぎよ"],
    清: ["せい", "しょう", "きよ"], 濁: ["だく", "にご"], 純: ["じゅん"], 混: ["こん", "ま", "こ"],
    雑: ["ざつ", "ぞう"], 簡: ["かん"], 単: ["たん", "ひとえ"], 複: ["ふく"],
    難: ["なん", "かた", "むずか"], 易: ["えき", "い", "やさ"], 優: ["ゆう", "やさ", "すぐ"],
    良: ["りょう", "よ"], 秀: ["しゅう", "ひい"], 劣: ["れつ", "おと"], 勝: ["しょう", "か"],
    特: ["とく"], 別: ["べつ", "わか"], 共: ["きょう", "とも"], 通: ["つう", "つ", "とお", "かよ"],
    常: ["じょう", "つね", "とこ"], 非: ["ひ", "あら"], 普: ["ふ", "あまね"], 段: ["だん"],
    階: ["かい"], 層: ["そう"], 部: ["ぶ"], 分: ["ぶん", "ふん", "ぶ", "わ"],
    全: ["ぜん", "まった", "すべ"], 半: ["はん", "なか"], 各: ["かく", "おのおの"], 個: ["こ"],
    団: ["だん", "とん"], 体: ["たい", "てい", "からだ"], 組: ["そ", "く", "くみ"], 織: ["しき", "しょく", "お"],
    会: ["かい", "え", "あ"], 社: ["しゃ", "やしろ"], 議: ["ぎ"], 員: ["いん"],
    長: ["ちょう", "なが"], 役: ["やく", "えき"], 職: ["しょく", "そく"], 務: ["む", "つと"],
    任: ["にん", "まか"], 責: ["せき", "せ"], 義: ["ぎ"], 権: ["けん", "ごん"],
    利: ["り"], 法: ["ほう", "はっ", "ほっ"], 律: ["りつ", "りち"], 則: ["そく", "のっと"],
    規: ["き"], 制: ["せい"], 限: ["げん", "かぎ"], 許: ["きょ", "ゆる"],
    禁: ["きん"], 令: ["れい"], 命: ["めい", "みょう"], 従: ["じゅう", "しょう", "じゅ", "したが"],
    反: ["はん", "ほん", "たん", "そ"], 対: ["たい", "つい"], 比: ["ひ", "くら"], 較: ["かく"],
    似: ["じ", "に"], 差: ["さ"], 異: ["い", "こと"], 等: ["とう", "ひと"],
    均: ["きん", "なら"], 平: ["へい", "びょう", "たい", "ひら"], 和: ["わ", "お", "やわ", "なご"],
    戦: ["せん", "いくさ", "たたか"], 争: ["そう", "あらそ"], 軍: ["ぐん"], 兵: ["へい", "ひょう", "つわもの"],
    武: ["ぶ", "む"], 器: ["き", "うつわ"], 具: ["ぐ", "そな"], 用: ["よう", "もち"],
    資: ["し"], 材: ["ざい"], 料: ["りょう"], 費: ["ひ", "つい"],
    価: ["か", "あたい"], 値: ["ち", "ね", "あたい"], 額: ["がく", "ひたい"], 税: ["ぜい"],
    給: ["きゅう", "たま"], 賞: ["しょう"], 罰: ["ばつ", "ばち"], 罪: ["ざい", "つみ"],
    犯: ["はん", "おか"], 捕: ["ほ", "と", "つか"], 捜: ["そう", "さが"], 査: ["さ"],
    検: ["けん"], 証: ["しょう", "あかし"], 拠: ["きょ", "こ", "よ"], 判: ["はん", "ばん"],
    断: ["だん", "た", "ことわ"], 決: ["けつ", "き"], 採: ["さい", "と"], 選: ["せん", "えら"],
    挙: ["きょ", "あ"], 票: ["ひょう"], 賛: ["さん"],
    成: ["せい", "じょう", "な"], 否: ["ひ", "いな"], 可: ["か"], 能: ["のう", "あた"],
    力: ["りょく", "りき", "ちから"], 効: ["こう", "き"], 果: ["か", "は"], 結: ["けつ", "むす", "ゆ"],
    構: ["こう", "かま"], 造: ["ぞう", "つく"], 設: ["せつ", "もう"], 置: ["ち", "お"],
    保: ["ほ", "たも"], 存: ["そん", "ぞん"], 維: ["い"], 持: ["じ", "も"],
    支: ["し", "ささ"], 配: ["はい", "くば"], 導: ["どう", "みちび"], 率: ["りつ", "そつ", "ひき"],
    統: ["とう", "す"], 治: ["じ", "ち", "おさ"], 政: ["せい", "しょう", "まつりごと"], 経: ["けい", "きょう", "へ"],
    済: ["さい", "す"], 財: ["ざい", "さい"], 産: ["さん", "う"], 富: ["ふ", "ふう", "とみ", "と"],
    貧: ["ひん", "びん", "まず"], 困: ["こん", "こま"], 苦: ["く", "くる", "にが"], 楽: ["らく", "がく", "たの"],
    幸: ["こう", "さいわ", "さち", "しあわ"], 福: ["ふく"], 祝: ["しゅく", "しゅう", "いわ"], 祭: ["さい", "まつ"],
    礼: ["れい", "らい"], 儀: ["ぎ"], 式: ["しき"], 典: ["てん"],
    史: ["し"], 歴: ["れき"], 伝: ["でん", "てん", "つた"], 記: ["き", "しる"],
    録: ["ろく"], 報: ["ほう", "むく"], 告: ["こく", "つ"],
    表: ["ひょう", "おもて", "あらわ"], 示: ["じ", "し", "しめ"], 現: ["げん", "あらわ"], 実: ["じつ", "み"],
    在: ["ざい", "あ"], 過: ["か", "す", "あやま"], 去: ["きょ", "こ", "さ"], 来: ["らい", "く", "き"],
    未: ["み", "いま"], 将: ["しょう", "まさ", "はた"], 予: ["よ"], 想: ["そう", "そ", "おも"],
    像: ["ぞう"], 観: ["かん", "み"], 察: ["さつ"], 念: ["ねん"],
    見: ["けん", "み"], 視: ["し", "み"], 聴: ["ちょう", "き"], 触: ["しょく", "ふ", "さわ"],
    味: ["み", "あじ"], 匂: ["にお"], 臭: ["しゅう", "くさ", "にお"], 音: ["おん", "いん", "おと", "ね"],
    響: ["きょう", "ひび"], 歌: ["か", "うた"], 曲: ["きょく", "ま"], 絵: ["かい", "え"],
    画: ["が", "かく"], 写: ["しゃ", "うつ"], 真: ["しん", "ま", "まこと"], 映: ["えい", "うつ", "は"],
    劇: ["げき"], 演: ["えん"], 舞: ["ぶ", "ま"], 踊: ["よう", "おど"],
    遊: ["ゆう", "ゆ", "あそ"], 競: ["きょう", "けい", "きそ", "せ"], 技: ["ぎ", "わざ"],
    術: ["じゅつ", "すべ"], 芸: ["げい"], 展: ["てん"], 覧: ["らん"],
    館: ["かん", "やかた"], 園: ["えん", "その"], 寺: ["じ", "てら"], 院: ["いん"],
    宮: ["きゅう", "ぐう", "く", "みや"], 城: ["じょう", "しろ"], 塔: ["とう"], 堂: ["どう"],
    室: ["しつ", "むろ"], 屋: ["おく", "や"], 家: ["か", "け", "いえ", "や"], 族: ["ぞく"],
    親: ["しん", "おや", "した"], 友: ["ゆう", "とも"], 兄: ["けい", "きょう", "あに"], 弟: ["てい", "だい", "で", "おとうと"],
    姉: ["し", "あね"], 妹: ["まい", "いもうと"], 父: ["ふ", "ちち"], 母: ["ぼ", "はは"],
    夫: ["ふ", "ふう", "おっと"], 婦: ["ふ"], 児: ["じ", "に", "こ"], 童: ["どう", "わらべ"],
    老: ["ろう", "お", "ふ"], 幼: ["よう", "おさな"], 若: ["じゃく", "にゃく", "わか", "も"],
    敬: ["けい", "うやま"], 愛: ["あい"], 恋: ["れん", "こい", "こ"], 忠: ["ちゅう"],
    誠: ["せい", "まこと"], 勇: ["ゆう", "いさ"], 厳: ["げん", "ごん", "きび", "おごそ"], 優: ["ゆう", "やさ"],
    温: ["おん", "あたた"], 厚: ["こう", "あつ"], 薄: ["はく", "うす"], 純: ["じゅん"],
    素: ["そ", "す", "もと"], 簡: ["かん"], 略: ["りゃく"], 精: ["せい", "しょう"],
    密: ["みつ"], 細: ["さい", "ほそ", "こま"], 荒: ["こう", "あら", "あ"], 乱: ["らん", "みだ"],
    整: ["せい", "ととの"], 順: ["じゅん"], 序: ["じょ"], 列: ["れつ"],
    番: ["ばん"], 号: ["ごう"], 印: ["いん", "しるし"], 象: ["しょう", "ぞう"],
    形: ["けい", "ぎょう", "かた", "かたち"], 姿: ["し", "すがた"], 態: ["たい"], 様: ["よう", "さま"],
    種: ["しゅ", "たね"], 類: ["るい", "たぐ"], 質: ["しつ", "しち", "ち", "たち"], 量: ["りょう", "はか"],
    // 小1〜小3 補完（141字・低学年音訓網羅）
    右: ["う", "ゆう", "みぎ"], 円: ["えん", "まる"], 王: ["おう"], 貝: ["かい"], 玉: ["ぎょく", "たま"],
    左: ["さ", "ひだり"], 糸: ["し", "いと"], 竹: ["ちく", "たけ"],
    引: ["いん", "ひ"], 何: ["か", "なに", "なん"], 科: ["か"], 回: ["かい", "まわ"], 外: ["がい", "げ", "そと", "ほか", "はず"],
    角: ["かく", "かど", "つの"], 丸: ["がん", "まる"], 汽: ["き"], 弓: ["きゅう", "ゆみ"], 京: ["きょう", "けい"],
    教: ["きょう", "おし", "おそ"], 元: ["げん", "がん", "もと"], 原: ["げん", "はら"], 戸: ["こ", "と"], 午: ["ご"],
    後: ["ご", "こう", "のち", "うし", "あと"], 公: ["こう", "おおやけ"], 交: ["こう", "まじ", "か"], 今: ["こん", "きん", "いま"],
    才: ["さい"], 矢: ["し", "や"], 紙: ["し", "かみ"], 自: ["じ", "し", "みずか"], 時: ["じ", "とき"],
    色: ["しょく", "しき", "いろ"], 図: ["ず", "と", "はか"], 西: ["せい", "さい", "にし"], 切: ["せつ", "さい", "き"],
    線: ["せん"], 前: ["ぜん", "まえ"], 台: ["だい", "たい"], 直: ["ちょく", "じき", "ただ", "なお"], 店: ["てん", "みせ"],
    点: ["てん"], 刀: ["とう", "かたな"], 当: ["とう", "あ"], 東: ["とう", "ひがし"], 答: ["とう", "こた"],
    内: ["ない", "だい", "うち"], 南: ["なん", "な", "みなみ"], 方: ["ほう", "かた"], 北: ["ほく", "きた"], 毎: ["まい"],
    鳴: ["めい", "な"], 門: ["もん", "かど"], 野: ["や", "の"], 曜: ["よう"], 里: ["り", "さと"],
    委: ["い", "ゆだ"], 意: ["い"], 運: ["うん", "はこ"], 央: ["おう"], 横: ["おう", "よこ"],
    荷: ["か", "に"], 漢: ["かん"], 客: ["きゃく", "かく"], 究: ["きゅう", "きわ"], 急: ["きゅう", "いそ"],
    級: ["きゅう"], 球: ["きゅう", "たま"], 局: ["きょく"], 君: ["くん", "きみ"], 係: ["けい", "かか"],
    研: ["けん", "と"], 庫: ["こ", "く"], 向: ["こう", "む"], 皿: ["さら"], 仕: ["し", "じ", "つか"],
    詩: ["し"], 次: ["じ", "し", "つぎ", "つ"], 事: ["じ", "ず", "こと"], 者: ["しゃ", "もの"], 主: ["しゅ", "す", "ぬし", "おも"],
    取: ["しゅ", "と"], 酒: ["しゅ", "さけ", "さか"], 受: ["じゅ", "う"], 州: ["しゅう", "す"], 拾: ["しゅう", "じゅう", "ひろ"],
    集: ["しゅう", "あつ"], 住: ["じゅう", "す"], 宿: ["しゅく", "やど"], 昭: ["しょう"], 消: ["しょう", "き", "け"],
    章: ["しょう"], 乗: ["じょう", "の"], 申: ["しん", "もう"], 身: ["しん", "み"], 神: ["しん", "じん", "かみ"],
    昔: ["せき", "しゃく", "むかし"], 相: ["そう", "しょう", "あい"], 送: ["そう", "おく"], 速: ["そく", "はや"],
    他: ["た", "ほか"], 打: ["だ", "う"], 待: ["たい", "ま"], 代: ["だい", "たい", "か", "よ", "しろ"], 第: ["だい"],
    題: ["だい"], 炭: ["たん", "すみ"], 談: ["だん"], 着: ["ちゃく", "じゃく", "き", "つ"], 注: ["ちゅう", "そそ"],
    柱: ["ちゅう", "はしら"], 丁: ["ちょう", "てい"], 帳: ["ちょう"], 調: ["ちょう", "しら", "ととの"], 追: ["つい", "お"],
    庭: ["てい", "にわ"], 笛: ["てき", "ふえ"], 投: ["とう", "な"], 登: ["とう", "と", "のぼ"], 箱: ["はこ"],
    畑: ["はた", "はたけ"], 発: ["はつ", "ほつ"], 坂: ["はん", "さか"], 板: ["はん", "ばん", "いた"], 鼻: ["び", "はな"],
    筆: ["ひつ", "ふで"], 秒: ["びょう"], 品: ["ひん", "しな"], 服: ["ふく"], 物: ["ぶつ", "もつ", "もの"],
    返: ["へん", "かえ"], 放: ["ほう", "はな"], 面: ["めん", "おも", "おもて", "つら"], 問: ["もん", "と"],
    有: ["ゆう", "う", "あ"], 洋: ["よう"], 陽: ["よう"], 落: ["らく", "お"], 旅: ["りょ", "たび"],
    両: ["りょう"], 緑: ["りょく", "ろく", "みどり"]
  };

  let cachedReadingIndex = null;

  function toHiragana(str) {
    return String(str || "").replace(/[\u30a1-\u30f6]/g, (ch) =>
      String.fromCharCode(ch.charCodeAt(0) - 0x60)
    );
  }

  function normalizeReadingInput(str) {
    return toHiragana(String(str || ""))
      .replace(/[\s　]+/g, "")
      .trim();
  }

  /**
   * 選択肢候補として日本語の読みとして破綻していないか検証する
   */
  function isValidDistractorKana(cand, answer) {
    if (!cand || typeof cand !== "string") return false;
    if (cand === answer) return false;
    if (!/^[\u3041-\u3096ー]+$/.test(cand)) return false;
    // 先頭に「っ」「ん」「ー」「ぁぃぅぇぉゃゅょ」は不自然なので除外
    if (/^[っんーぁぃぅぇぉゃゅょゎ]/.test(cand)) return false;
    // 末尾が「っ」単独で終わる不自然な語形を除外
    if (/っ$/.test(cand)) return false;
    // 日本語として不自然な拗音結合（「くょ」「けゃ」等）や促音・長音の連続を除外
    if (/[^きしちにひみりぎじぢびぴ][ゃゅょ]/.test(cand)) return false;
    if (/っ[っんーぁぃぅぇぉゃゅょゎ]|ーー|んっ/.test(cand)) return false;
    // 極端な長さ乖離を防止
    if (cand.length < 1 || cand.length > Math.max(8, answer.length + 3)) return false;
    return true;
  }

  /**
   * 全2,120問から「1文字漢字 → 使われている読み」「1文字漢字 → 含む2字熟語群」の索引を初回のみ構築する
   */
  function getKanjiReadingIndex() {
    if (cachedReadingIndex) return cachedReadingIndex;
    const readingsByKanji = new Map();
    const compoundsByKanji = new Map();

    const addReading = (ch, r) => {
      if (!ch || !r || !/^[\u3041-\u3096ー]+$/.test(r)) return;
      if (!readingsByKanji.has(ch)) readingsByKanji.set(ch, new Set());
      readingsByKanji.get(ch).add(r);
    };

    Object.entries(KANJI_ALT_READINGS).forEach(([ch, list]) => {
      list.forEach((r) => addReading(ch, r));
    });

    (KQ.ALL_QUESTIONS || []).forEach((q) => {
      const k = String(q.kanji || "").trim();
      const r = String(q.reading || "").trim();
      if (!k || !r) return;

      if (k.length === 1) {
        addReading(k, r);
      } else if (k.length === 2 && q.category !== "prefecture") {
        const c1 = k[0];
        const c2 = k[1];
        if (!compoundsByKanji.has(c1)) compoundsByKanji.set(c1, []);
        if (!compoundsByKanji.has(c2)) compoundsByKanji.set(c2, []);
        compoundsByKanji.get(c1).push({ kanji: k, reading: r, pos: 0 });
        compoundsByKanji.get(c2).push({ kanji: k, reading: r, pos: 1 });

        // 既知辞書または文字長分割で片側の読みを推定して索引に追加
        const r1Known = Array.from(readingsByKanji.get(c1) || []);
        for (let i = 0; i < r1Known.length; i++) {
          const p = r1Known[i];
          if (r.startsWith(p) && r.length > p.length) {
            addReading(c2, r.slice(p.length));
          }
        }
        const r2Known = Array.from(readingsByKanji.get(c2) || []);
        for (let i = 0; i < r2Known.length; i++) {
          const s = r2Known[i];
          if (r.endsWith(s) && r.length > s.length) {
            addReading(c1, r.slice(0, r.length - s.length));
          }
        }
      }
    });

    cachedReadingIndex = { readingsByKanji, compoundsByKanji };
    return cachedReadingIndex;
  }

  /**
   * 2字熟語の境界（前半読み・後半読み）を推定する
   */
  function splitTwoKanjiReading(kanjiWord, reading, index) {
    if (!kanjiWord || kanjiWord.length !== 2 || !reading || reading.length < 2) return null;
    const c1 = kanjiWord[0];
    const c2 = kanjiWord[1];
    const set1 = index.readingsByKanji.get(c1);
    const set2 = index.readingsByKanji.get(c2);

    // 1. 両方の辞書に一致する分割を最優先
    if (set1 && set2) {
      for (let i = 1; i < reading.length; i++) {
        const left = reading.slice(0, i);
        const right = reading.slice(i);
        if (set1.has(left) && set2.has(right)) {
          return { left, right };
        }
      }
    }
    // 2. 片方の辞書に一致する分割
    if (set1) {
      for (let i = 1; i < reading.length; i++) {
        const left = reading.slice(0, i);
        if (set1.has(left)) return { left, right: reading.slice(i) };
      }
    }
    if (set2) {
      for (let i = 1; i < reading.length; i++) {
        const right = reading.slice(i);
        if (set2.has(right)) return { left: reading.slice(0, i), right };
      }
    }
    // 3. 一般的な2文字音読みペアのヒューリスティック分割
    const mid = Math.ceil(reading.length / 2);
    return { left: reading.slice(0, mid), right: reading.slice(mid) };
  }

  /**
   * 音韻的に似ていて読み間違えやすい1音・濁音・撥音・長音バリエーションを生成する（Strategy C）
   */
  function generatePhonologicalDistractors(answer) {
    const out = [];
    const seen = new Set([answer]);
    const pushIfValid = (cand) => {
      if (isValidDistractorKana(cand, answer) && !seen.has(cand)) {
        seen.add(cand);
        out.push(cand);
      }
    };

    // 「けいしょう→けんしょう」「こう→ごう」など音読みでよくある鼻音・促音・長音ゆれ
    const subRules = [
      ["けい", ["けん", "けっ", "きょう"]],
      ["せい", ["せん", "せっ", "しょう"]],
      ["てい", ["てん", "てっ", "ちょう"]],
      ["へい", ["へん", "べい", "ひょう"]],
      ["めい", ["めん", "みょう"]],
      ["れい", ["れん", "りょう"]],
      ["きゅう", ["きょう", "くう", "きゅ"]],
      ["しゅう", ["しょう", "じゅう", "すう"]],
      ["ちゅう", ["ちょう", "じゅう", "つう"]],
      ["にゅう", ["にょう", "じゅう"]],
      ["りゅう", ["りょう", "る"]],
      ["しょう", ["そう", "じょう", "しゅう", "しょ"]],
      ["じょう", ["しょう", "ぞう", "じゅう"]],
      ["ちょう", ["とう", "じょう", "ちゅう"]],
      ["きょう", ["こう", "ぎょう", "きゅう"]],
      ["ぎょう", ["きょう", "ごう", "ぎゅう"]],
      ["りょう", ["ろう", "りゅう"]],
      ["こう", ["ごう", "きょう", "く"]],
      ["そう", ["ぞう", "しょう", "すう"]],
      ["とう", ["どう", "ちょう"]],
      ["き", ["く", "け", "ぎ"]],
      ["し", ["す", "じ", "ち"]],
      ["つ", ["ち", "ず", "と"]],
      ["は", ["ば", "ぱ", "わ"]],
      ["ひ", ["び", "ぴ"]],
      ["ふ", ["ぶ", "ぷ"]],
      ["か", ["が", "こ", "く"]],
      ["さ", ["ざ", "し"]],
      ["た", ["だ", "と"]]
    ];

    // 後半・前半それぞれにルール適用して自然な揺れを作る
    subRules.forEach(([pat, replacements]) => {
      const idx = answer.indexOf(pat);
      if (idx !== -1) {
        replacements.forEach((rep) => {
          pushIfValid(answer.slice(0, idx) + rep + answer.slice(idx + pat.length));
        });
      }
      const lastIdx = answer.lastIndexOf(pat);
      if (lastIdx > 0 && lastIdx !== idx) {
        replacements.forEach((rep) => {
          pushIfValid(answer.slice(0, lastIdx) + rep + answer.slice(lastIdx + pat.length));
        });
      }
    });

    // 清音⇄濁音 1文字変化（先頭および境界）※「う→ゔ」「ち→ぢ」「つ→づ」等の不自然かなは除外
    for (let i = 0; i < answer.length; i++) {
      const ch = answer[i];
      if (ch === "う" || ch === "ち" || ch === "つ") continue;
      if (DAKUTEN_MAP[ch]) {
        pushIfValid(answer.slice(0, i) + DAKUTEN_MAP[ch] + answer.slice(i + 1));
      }
    }

    // 「い」⇄「ん」、「う」⇄「ん」などの撥音・長音混同
    for (let i = 1; i < answer.length; i++) {
      const ch = answer[i];
      if (ch === "い") {
        pushIfValid(answer.slice(0, i) + "ん" + answer.slice(i + 1));
        pushIfValid(answer.slice(0, i) + "う" + answer.slice(i + 1));
      } else if (ch === "う") {
        pushIfValid(answer.slice(0, i) + "ん" + answer.slice(i + 1));
        pushIfValid(answer.slice(0, i) + "い" + answer.slice(i + 1));
      } else if (ch === "ん") {
        pushIfValid(answer.slice(0, i) + "い" + answer.slice(i + 1));
        pushIfValid(answer.slice(0, i) + "う" + answer.slice(i + 1));
      }
    }

    return out;
  }

  /**
   * 音訓シャッフル・構成漢字共有熟語・音韻ひっかけを組み合わせた難関4択を生成する
   * 例：机上 → [つくえじょう, たくじょう, きじょう, くじょう]
   * 例：軽傷 → [かるきず, けいきず, けんしょう, けいしょう]
   */
  function buildReadingChoices(question, gradePool) {
    const answer = String(question && question.reading ? question.reading : "").trim();
    if (!answer) return [];

    const kanjiWord = String(question && question.kanji ? question.kanji : "").trim();
    const index = getKanjiReadingIndex();
    const primaryPool = Array.isArray(gradePool) && gradePool.length > 0 ? gradePool : KQ.ALL_QUESTIONS;
    const qGrade = question && question.id ? KQ.getQuestionGrade(question.id) : 4;

    const picked = [];
    const used = new Set([answer]);
    const tryAdd = (cand) => {
      if (picked.length >= 3) return false;
      if (!isValidDistractorKana(cand, answer)) return false;
      if (used.has(cand)) return false;
      used.add(cand);
      picked.push(cand);
      return true;
    };

    // 小1向け：他学年の難しい語彙や造語・濁点1字ひっかけを使わず、小1の身近な語彙中心で自然な4択を作る
    if (qGrade === 1) {
      const sameLenPool = primaryPool.filter((item) => item && item.id !== question.id && Array.from(String(item.kanji || "")).length === Array.from(kanjiWord).length);
      const sortBySimilarity = (list) =>
        KQ.shuffle(list).sort((a, b) => {
          const catA = a.category === question.category ? 0 : 1;
          const catB = b.category === question.category ? 0 : 1;
          if (catA !== catB) return catA - catB;
          const diffA = Math.abs(String(a.reading || "").length - answer.length);
          const diffB = Math.abs(String(b.reading || "").length - answer.length);
          return diffA - diffB;
        });

      if (Array.from(kanjiWord).length === 1) {
        // 1文字問題：同じ漢字の別音・別訓（例：「山」の「さん」）が誤答に混ざらないよう完全除外
        const ownReadings = new Set([
          answer,
          ...(KANJI_ALT_READINGS[kanjiWord] || []),
          ...(index.readingsByKanji.get(kanjiWord) || [])
        ]);
        const tryAddNonOwn = (cand) => {
          if (ownReadings.has(cand)) return false;
          return tryAdd(cand);
        };
        // 小1内の他の1文字語（同カテゴリ・文字数近接優先）から3つ選出
        sortBySimilarity(sameLenPool).forEach((item) => tryAddNonOwn(String(item.reading || "").trim()));
        if (picked.length < 3) {
          sortBySimilarity(primaryPool).forEach((item) => tryAddNonOwn(String(item.reading || "").trim()));
        }
      } else {
        // 2文字問題：同じ漢字を1字含む小1の別2字熟語から最大2つまで追加
        const chars = Array.from(kanjiWord);
        const sharedComp = sameLenPool.filter((item) => {
          const ik = String(item.kanji || "");
          return ik !== kanjiWord && chars.some((ch) => ik.includes(ch));
        });
        const shuffledShared = sortBySimilarity(sharedComp);
        for (let i = 0; i < shuffledShared.length && picked.length < 2; i++) {
          tryAdd(String(shuffledShared[i].reading || "").trim());
        }
        // 残りは小1内の他の2字熟語（同カテゴリ・文字数差0〜1優先）
        const closeLen = sameLenPool.filter((item) => Math.abs(String(item.reading || "").length - answer.length) <= 1);
        sortBySimilarity(closeLen).forEach((item) => tryAdd(String(item.reading || "").trim()));
        sortBySimilarity(sameLenPool).forEach((item) => tryAdd(String(item.reading || "").trim()));
      }

      // それでも不足する場合の安全補完
      if (picked.length < 3) {
        sortBySimilarity(primaryPool).forEach((item) => tryAdd(String(item.reading || "").trim()));
      }
      if (picked.length < 3) {
        generatePhonologicalDistractors(answer).forEach((c) => tryAdd(c));
      }
      const fallbackReadings = ["かんじ", "がくしゅう", "もんだい", "ことば"];
      for (let i = 0; i < fallbackReadings.length && picked.length < 3; i++) {
        tryAdd(fallbackReadings[i]);
      }
      return KQ.shuffle([answer, picked[0], picked[1], picked[2]]);
    }

    // 全学年共通（小2以降含む）：1文字漢字の問題では対象漢字自身の別音・別訓が誤答に混ざらないよう除外する
    if (Array.from(kanjiWord).length === 1) {
      const ownReadings = new Set([
        answer,
        ...(KANJI_ALT_READINGS[kanjiWord] || []),
        ...(index.readingsByKanji.get(kanjiWord) || [])
      ]);
      const tryAddNonOwn = (cand) => {
        if (ownReadings.has(cand)) return false;
        return tryAdd(cand);
      };
      const sortSinglePool = (list) =>
        KQ.shuffle(list).sort((a, b) => {
          const catA = a.category === question.category ? 0 : 1;
          const catB = b.category === question.category ? 0 : 1;
          if (catA !== catB) return catA - catB;
          const diffA = Math.abs(String(a.reading || "").length - answer.length);
          const diffB = Math.abs(String(b.reading || "").length - answer.length);
          return diffA - diffB;
        });

      const otherSinglePool = primaryPool.filter(
        (item) => item && item.id !== question.id && Array.from(String(item.kanji || "")).length === 1 && String(item.kanji || "") !== kanjiWord
      );
      sortSinglePool(otherSinglePool).forEach((item) => tryAddNonOwn(String(item.reading || "").trim()));
      if (picked.length < 3) {
        sortSinglePool(primaryPool.filter((item) => item && item.id !== question.id)).forEach((item) =>
          tryAddNonOwn(String(item.reading || "").trim())
        );
      }
      if (picked.length < 3) {
        const allSingle = KQ.ALL_QUESTIONS.filter(
          (item) => item && item.id !== question.id && Array.from(String(item.kanji || "")).length === 1 && String(item.kanji || "") !== kanjiWord
        );
        sortSinglePool(allSingle).forEach((item) => tryAddNonOwn(String(item.reading || "").trim()));
      }
      const fallbackSingle = ["かんじ", "ことば", "なまえ", "もんだい"];
      for (let i = 0; i < fallbackSingle.length && picked.length < 3; i++) {
        tryAddNonOwn(fallbackSingle[i]);
      }
      return KQ.shuffle([answer, picked[0], picked[1], picked[2]]);
    }

    const stratA = []; // 音訓シャッフル（例：かるきず・けいきず・つくえじょう）
    const stratB = []; // 同構成漢字の別熟語・同漢字問題からの読み（例：たくじょう）
    const stratC = []; // 1音・清濁・撥音シフト（例：くじょう・けんしょう）

    // 1. Strategy A & B：漢字構成に基づくひっかけ候補生成（代表訓・元読み維持を最優先）
    if (kanjiWord.length === 2 && question.category !== "prefecture") {
      const c1 = kanjiWord[0];
      const c2 = kanjiWord[1];
      const split = splitTwoKanjiReading(kanjiWord, answer, index);
      const dict1 = KANJI_ALT_READINGS[c1] || [];
      const dict2 = KANJI_ALT_READINGS[c2] || [];
      const r1List = Array.from(new Set([...dict1, ...(index.readingsByKanji.get(c1) || [])]));
      const r2List = Array.from(new Set([...dict2, ...(index.readingsByKanji.get(c2) || [])]));
      const primaryAlt1 = r1List.filter((a) => a !== (split ? split.left : ""));
      const primaryAlt2 = r2List.filter((a) => a !== (split ? split.right : ""));

      if (split) {
        const { left, right } = split;
        // 優先度1: 代表訓・代表別音と元の片方を組み合わせた定番ひっかけ（例: つくえじょう・けいきず・たくじょう・かるしょう）
        if (primaryAlt1[0]) stratA.push(`${primaryAlt1[0]}${right}`);
        if (primaryAlt2[0]) stratA.push(`${left}${primaryAlt2[0]}`);
        if (primaryAlt1[0] && primaryAlt2[0]) stratA.push(`${primaryAlt1[0]}${primaryAlt2[0]}`);
        if (primaryAlt1[1]) stratA.push(`${primaryAlt1[1]}${right}`);
        if (primaryAlt2[1]) stratA.push(`${left}${primaryAlt2[1]}`);
        primaryAlt1.slice(0, 3).forEach((a1) => stratA.push(`${a1}${right}`));
        primaryAlt2.slice(0, 3).forEach((a2) => stratA.push(`${left}${a2}`));
        // 優先度2: その他すべての組み合わせ
        primaryAlt1.forEach((a1) => {
          primaryAlt2.forEach((a2) => stratA.push(`${a1}${a2}`));
        });
      }

      // 同じ漢字を共有する実在の別熟語の読み（文字数差が小さいものを優先）
      const comp2 = (index.compoundsByKanji.get(c2) || []).filter((e) => e.pos === 1 && e.kanji !== kanjiWord);
      const comp1 = (index.compoundsByKanji.get(c1) || []).filter((e) => e.pos === 0 && e.kanji !== kanjiWord);
      [...comp2, ...comp1]
        .sort((a, b) => Math.abs(a.reading.length - answer.length) - Math.abs(b.reading.length - answer.length))
        .forEach((entry) => stratB.push(entry.reading));
    }

    // 2. Strategy C：音韻ひっかけ（1音ズレ・撥音・長音・濁音）
    generatePhonologicalDistractors(answer).forEach((cand) => stratC.push(cand));

    // 各戦略からバランスよく3つの難関誤答を選出（自然度の高い上位数件を優先しつつ適度にばらけさせる）
    const cleanList = (list) => Array.from(new Set(list.filter((c) => isValidDistractorKana(c, answer))));
    const rawA = cleanList(stratA);
    const rawB = cleanList(stratB);
    const rawC = cleanList(stratC);

    const pickOneFromTop = (arr, topN) => {
      if (arr.length === 0) return;
      const head = KQ.shuffle(arr.slice(0, Math.min(topN, arr.length)));
      for (let i = 0; i < head.length; i++) {
        if (tryAdd(head[i])) return;
      }
    };

    // 音訓シャッフル(A上位2件から最有力1件)・音韻変化(C)・共有熟語(B)から各1問を狙う
    pickOneFromTop(rawA, 2);
    pickOneFromTop(rawC, 3);
    pickOneFromTop(rawB, 4);

    // 残り枠があれば A上位 → C → A残り → B の優先順で補充
    rawA.slice(0, 6).forEach((c) => tryAdd(c));
    KQ.shuffle(rawC).forEach((c) => tryAdd(c));
    KQ.shuffle(rawA).forEach((c) => tryAdd(c));
    KQ.shuffle(rawB).forEach((c) => tryAdd(c));

    // 3. それでも不足する場合（都道府県名や特殊送り仮名付きなど）：文字長・頭文字一致プールから補完
    if (picked.length < 3) {
      const extractPoolCandidates = (sourceList) => {
        const tier1 = [];
        const tier2 = [];
        const tier3 = [];
        const shuffled = KQ.shuffle(sourceList);
        for (let i = 0; i < shuffled.length; i++) {
          const cand = shuffled[i] && typeof shuffled[i].reading === "string" ? shuffled[i].reading.trim() : "";
          if (!isValidDistractorKana(cand, answer) || used.has(cand)) continue;
          const lenDiff = Math.abs(cand.length - answer.length);
          const sameEdge = cand[0] === answer[0] || cand[cand.length - 1] === answer[answer.length - 1];
          if (lenDiff === 0 && sameEdge) tier1.push(cand);
          else if (lenDiff <= 1) tier2.push(cand);
          else tier3.push(cand);
        }
        return [...tier1, ...tier2, ...tier3];
      };
      extractPoolCandidates(primaryPool).forEach((c) => tryAdd(c));
      if (picked.length < 3) {
        extractPoolCandidates(KQ.ALL_QUESTIONS).forEach((c) => tryAdd(c));
      }
    }

    // 4. 最終安全フォールバック
    const fallbackReadings = ["かんじ", "がくしゅう", "もんだい", "ことば"];
    for (let i = 0; i < fallbackReadings.length && picked.length < 3; i++) {
      tryAdd(fallbackReadings[i]);
    }

    return KQ.shuffle([answer, picked[0], picked[1], picked[2]]);
  }

  function getReadingCourseLabel(course) {
    if (course === "general") return KQ.formatForGrade("📖 {基本|きほん}の{読み|よみ}");
    if (course === "prefecture" || course === "special") {
      const subTpl = KQ.getActiveGradePack().subCourse.labelTpl.replace(/^[^\s]+\s+/, "");
      return KQ.formatForGrade(`📖 ${subTpl}`);
    }
    if (course === "review") return KQ.formatForGrade("📖 よみにがて{復習|ふくしゅう}");
    return KQ.formatForGrade("📖 {読|よ}みクイズ");
  }

  /**
   * 読みクイズのチャレンジ方法（4択 / 50音パネル入力）を切り替えて保存する
   */
  function setReadingInputMode(mode, opts) {
    const normalized = mode === "kana" ? "kana" : "choice";
    KQ.state.readingInputMode = normalized;
    try {
      window.localStorage.setItem(KQ.READING_MODE_STORAGE_KEY, normalized);
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
    if (!(opts && opts.silent)) {
      KQ.sfx.click();
    }
    updateReadingStartUI();
  }

  /**
   * ホーム画面「読みクイズ」タブ内のチャレンジ方法・コース件数・選択状態・開始ボタンを最新化する
   */
  function updateReadingStartUI() {
    const pack = KQ.getActiveGradePack();
    const qUnit = KQ.formatForGrade("{問|もん}");
    const includeSolved = Boolean(KQ.state.readingIncludeSolved);
    const subPrefix = includeSolved ? KQ.formatForGrade("{全|ぜん}") : "のこり";

    if (KQ.el.readingIncludeSolvedSwitch) {
      KQ.el.readingIncludeSolvedSwitch.classList.toggle("is-on", includeSolved);
      KQ.el.readingIncludeSolvedSwitch.setAttribute("aria-checked", String(includeSolved));
    }

    const availAll = KQ.getAvailableReadingQuestions("all").length;
    const availGeneral = KQ.getAvailableReadingQuestions("general").length;
    const availSub = KQ.getAvailableReadingQuestions("prefecture").length;
    const availReview = KQ.getAvailableReadingQuestions("review").length;

    if (KQ.el.readingCourseTitleSub) {
      KQ.el.readingCourseTitleSub.textContent = KQ.formatForGrade(pack.subCourse.labelTpl);
    }
    if (KQ.el.readingMetaAll) KQ.el.readingMetaAll.textContent = `${subPrefix} ${availAll}${qUnit}`;
    if (KQ.el.readingMetaGeneral) KQ.el.readingMetaGeneral.textContent = `${subPrefix} ${availGeneral}${qUnit}`;
    if (KQ.el.readingMetaSub) KQ.el.readingMetaSub.textContent = `${subPrefix} ${availSub}${qUnit}`;
    if (KQ.el.readingMetaReview) KQ.el.readingMetaReview.textContent = `${availReview}${qUnit}`;

    if (KQ.el.readingModeButtons) {
      KQ.el.readingModeButtons.forEach((btn) => {
        const active = btn.dataset.readingMode === KQ.state.readingInputMode;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-checked", String(active));
      });
    }
    if (KQ.el.readingCourseButtons) {
      KQ.el.readingCourseButtons.forEach((btn) => {
        const active = btn.dataset.readingCourse === KQ.state.readingCourse;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-checked", String(active));
      });
    }
    if (KQ.el.readingCountButtons) {
      KQ.el.readingCountButtons.forEach((btn) => {
        const active = Number(btn.dataset.readingCount) === KQ.state.readingCount;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-checked", String(active));
      });
    }

    const selectedAvailable = KQ.getAvailableReadingQuestions(KQ.state.readingCourse).length;
    if (KQ.el.readingStartBtn && KQ.el.readingEmptyNotice) {
      if (selectedAvailable === 0) {
        KQ.el.readingStartBtn.disabled = true;
        KQ.el.readingEmptyNotice.classList.remove("hidden");
        KQ.el.readingEmptyNotice.textContent = KQ.state.readingCourse === "review"
          ? KQ.formatForGrade("いま「読みクイズ」のにがて{問題|もんだい}はありません！ほかのコースをえらんでね。")
          : !includeSolved
            ? KQ.formatForGrade("すべてクリアずみだよ！「クリア{済|ず}みの{問題|もんだい}もだす」をONにすると、もういちどちょうせんできるよ！")
            : KQ.formatForGrade("このコースでだせる{問題|もんだい}がありません。");
      } else {
        KQ.el.readingStartBtn.disabled = false;
        KQ.el.readingEmptyNotice.classList.add("hidden");
      }
    }
  }

  function updateReadingHud() {
    const total = KQ.state.targetCount;
    const stepIndex = Math.min(total, KQ.state.completedCount + (KQ.state.answered ? 0 : 1));
    const pct = total > 0 ? Math.round((KQ.state.completedCount / total) * 100) : 0;

    if (KQ.el.hudProgressText) {
      KQ.el.hudProgressText.textContent = `第 ${stepIndex} / ${total} 問`;
    }
    if (KQ.el.progressFill) {
      KQ.el.progressFill.style.width = `${pct}%`;
    }
    if (KQ.el.progressWrap) {
      KQ.el.progressWrap.setAttribute("aria-valuenow", String(pct));
    }
    if (KQ.el.hudStars) {
      KQ.el.hudStars.textContent = `⭐ ${KQ.state.stars}`;
    }
    KQ.updateComboBadge();
  }

  /**
   * 50音パネルの5×10ボタン群を生成する（左上から右：あ行〜な行 | は行〜小書き）
   */
  function renderKanaPanel() {
    if (!KQ.el.readingKanaPanel) return;
    if (KQ.el.readingKanaPanel.dataset.built === "1") return;
    const html = [];
    for (let r = 0; r < KANA_PANEL_ROWS.length; r++) {
      const row = KANA_PANEL_ROWS[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (!ch) {
          html.push(`<span class="kana-key-spacer" aria-hidden="true"></span>`);
        } else {
          html.push(`<button type="button" class="kana-key-btn" data-kana-char="${KQ.escapeHtml(ch)}">${KQ.escapeHtml(ch)}</button>`);
        }
        if (c === 4) {
          html.push(`<span class="kana-col-gap" aria-hidden="true"></span>`);
        }
      }
    }
    KQ.el.readingKanaPanel.innerHTML = html.join("");
    KQ.el.readingKanaPanel.dataset.built = "1";
  }

  /**
   * 50音入力欄および操作ボタンの状態を最新化する
   */
  function syncKanaInputUI(verdictState) {
    const val = KQ.state.readingKanaInput || "";
    const answered = Boolean(KQ.state.answered);

    if (KQ.el.readingKanaDisplay) {
      KQ.el.readingKanaDisplay.classList.remove("is-correct", "is-wrong");
      if (verdictState === "correct") KQ.el.readingKanaDisplay.classList.add("is-correct");
      else if (verdictState === "wrong") KQ.el.readingKanaDisplay.classList.add("is-wrong");
    }
    if (KQ.el.readingKanaText) {
      if (val.length === 0) {
        KQ.el.readingKanaText.classList.add("is-empty");
        KQ.el.readingKanaText.innerHTML = `したのパネルで よみがなをうとう`;
      } else {
        KQ.el.readingKanaText.classList.remove("is-empty");
        const cursor = answered ? "" : `<span class="kana-cursor" aria-hidden="true"></span>`;
        KQ.el.readingKanaText.innerHTML = `${KQ.escapeHtml(val)}${cursor}`;
      }
    }
    if (KQ.el.readingKanaLen) {
      KQ.el.readingKanaLen.textContent = `${val.length}もじ`;
    }
    if (KQ.el.readingKanaPanel) {
      KQ.el.readingKanaPanel.querySelectorAll(".kana-key-btn").forEach((btn) => {
        btn.disabled = answered;
      });
    }
    if (KQ.el.readingKanaMods) {
      KQ.el.readingKanaMods.querySelectorAll(".kana-mod-btn").forEach((btn) => {
        btn.disabled = answered;
      });
    }
    if (KQ.el.readingKanaSubmitBtn) {
      KQ.el.readingKanaSubmitBtn.classList.toggle("hidden", answered);
      KQ.el.readingKanaSubmitBtn.disabled = answered || val.length === 0;
    }
  }

  function appendReadingKana(ch) {
    if (KQ.state.quizMode !== "reading" || KQ.state.answered || KQ.state.readingInputMode !== "kana") return;
    if (!ch || typeof ch !== "string") return;
    if ((KQ.state.readingKanaInput || "").length >= 16) return;
    KQ.state.readingKanaInput = `${KQ.state.readingKanaInput || ""}${ch}`;
    KQ.sfx.click();
    syncKanaInputUI();
  }

  function transformReadingKana(action) {
    if (KQ.state.quizMode !== "reading" || KQ.state.answered || KQ.state.readingInputMode !== "kana") return;
    const cur = KQ.state.readingKanaInput || "";
    if (!cur) return;
    const last = cur[cur.length - 1];
    let next = null;
    if (action === "dakuten") next = DAKUTEN_MAP[last] || null;
    else if (action === "handakuten") next = HANDAKUTEN_MAP[last] || null;
    else if (action === "small") next = SMALL_KANA_MAP[last] || null;
    if (!next) return;
    KQ.state.readingKanaInput = cur.slice(0, -1) + next;
    KQ.sfx.click();
    syncKanaInputUI();
  }

  function backspaceReadingKana() {
    if (KQ.state.quizMode !== "reading" || KQ.state.answered || KQ.state.readingInputMode !== "kana") return;
    const cur = KQ.state.readingKanaInput || "";
    if (!cur) return;
    KQ.state.readingKanaInput = cur.slice(0, -1);
    KQ.sfx.modalClose();
    syncKanaInputUI();
  }

  function clearReadingKana() {
    if (KQ.state.quizMode !== "reading" || KQ.state.answered || KQ.state.readingInputMode !== "kana") return;
    if (!KQ.state.readingKanaInput) return;
    KQ.state.readingKanaInput = "";
    KQ.sfx.modalClose();
    syncKanaInputUI();
  }

  /**
   * 読みクイズのセッションを開始する
   */
  function startReadingQuiz(customDeck, customLabel, options) {
    let deck = [];
    if (Array.isArray(customDeck) && customDeck.length > 0) {
      deck = options && options.noShuffle ? customDeck.slice() : KQ.shuffle(customDeck);
    } else {
      const pool = KQ.getAvailableReadingQuestions(KQ.state.readingCourse);
      if (pool.length === 0) {
        updateReadingStartUI();
        return;
      }
      // 未クリア問題を優先して先頭に並べ、不足分をクリア済み問題で補う
      const unseen = pool.filter((q) => !KQ.readingProgress.solvedIds.has(q.id));
      const solved = pool.filter((q) => KQ.readingProgress.solvedIds.has(q.id));
      deck = [...KQ.shuffle(unseen), ...KQ.shuffle(solved)];
    }

    if (options && (options.inputMode === "choice" || options.inputMode === "kana")) {
      KQ.state.readingInputMode = options.inputMode;
    }

    KQ.state.quizMode = "reading";
    KQ.state.isPracticeMode = Boolean(options && options.isPractice);
    KQ.state.targetCount = Array.isArray(customDeck) && customDeck.length > 0
      ? deck.length
      : Math.min(KQ.state.readingCount, deck.length);
    KQ.state.completedCount = 0;
    KQ.state.currentQuestion = deck.shift();
    KQ.state.reserveQueue = deck;
    KQ.state.stars = 0;
    KQ.state.combo = KQ.comboStore.currentCombo;
    KQ.state.maxCombo = 0;
    KQ.state.lastComboSuppressed = false;
    KQ.state.results = [];
    KQ.state.history = [];
    KQ.state.answered = false;
    KQ.state.unlearnedPreview = false;
    KQ.state.transitioning = false;
    KQ.state.readingChoices = [];
    KQ.state.readingSelectedIndex = -1;
    KQ.state.readingKanaInput = "";

    if (document && document.body) {
      document.body.dataset.learningMode = "reading";
    }
    if (KQ.el.hudCourseBadge) {
      KQ.el.hudCourseBadge.textContent = customLabel || getReadingCourseLabel(KQ.state.readingCourse);
    }

    renderKanaPanel();
    KQ.clearAllConfirmBubbles();
    KQ.clearHintNudge();
    KQ.destroyHandwritingPads();
    KQ.switchScreen("play");
    KQ.startStudySession("reading");
    if (typeof KQ.trackEvent === "function") {
      KQ.trackEvent("study_start", {
        mode: "reading",
        course: (options && options.courseKey) || KQ.state.readingCourse || "all",
        input_mode: KQ.state.readingInputMode || "choice",
        question_count: KQ.state.targetCount,
        is_practice: Boolean(KQ.state.isPracticeMode)
      });
    }
    KQ.sfx.start();
    renderReadingQuestion();
  }

  /**
   * 現在の読みクイズ問題と選択中入力UI（4択または50音パネル）を描画する
   */
  function renderReadingQuestion() {
    const q = KQ.state.currentQuestion;
    if (!q) return;

    KQ.state.answered = false;
    KQ.state.readingSelectedIndex = -1;
    KQ.state.readingKanaInput = "";

    // 書き用の要素を隠し、読みクイズ専用エリアを表示する
    if (KQ.el.stageCard) {
      KQ.el.stageCard.classList.remove("is-revealed");
      KQ.el.stageCard.classList.add("is-reading-mode");
    }
    if (KQ.el.readingStageArea) {
      KQ.el.readingStageArea.classList.remove("hidden");
      KQ.el.readingStageArea.classList.remove("is-answered");
    }
    if (KQ.el.questionBox) KQ.el.questionBox.classList.add("hidden");
    if (KQ.el.handwritingArea) KQ.el.handwritingArea.classList.add("hidden");
    if (KQ.el.beforeAnswerActions) KQ.el.beforeAnswerActions.classList.add("hidden");
    if (KQ.el.answerPanel) KQ.el.answerPanel.classList.add("hidden");
    if (KQ.el.hintBox) KQ.el.hintBox.classList.add("hidden");

    const isKanaMode = KQ.state.readingInputMode === "kana";
    if (KQ.el.readingStageTag) {
      KQ.el.readingStageTag.textContent = isKanaMode
        ? KQ.formatForGrade("⌨️ あかわくの{漢字|かんじ}の よみがなを 50{音|おん}で いれよう")
        : KQ.formatForGrade("📖 あかわくの{漢字|かんじ}の よみがなを えらぼう");
    }

    if (KQ.el.readingSentence) {
      KQ.el.readingSentence.innerHTML =
        `${KQ.escapeHtml(q.before)}<mark class="reading-target-kanji"><span class="reading-target-kanji-text">${KQ.escapeHtml(q.kanji)}</span></mark>${KQ.escapeHtml(q.after)}`;
    }

    if (isKanaMode) {
      KQ.state.readingChoices = [];
      if (KQ.el.readingChoicesGrid) {
        KQ.el.readingChoicesGrid.classList.add("hidden");
        KQ.el.readingChoicesGrid.innerHTML = "";
      }
      if (KQ.el.readingChoiceSubmitBtn) {
        KQ.el.readingChoiceSubmitBtn.classList.add("hidden");
        KQ.el.readingChoiceSubmitBtn.disabled = true;
      }
      if (KQ.el.readingKanaArea) {
        KQ.el.readingKanaArea.classList.remove("hidden");
      }
      renderKanaPanel();
      syncKanaInputUI();
    } else {
      const pack = KQ.getActiveGradePack();
      KQ.state.readingChoices = buildReadingChoices(q, pack.questions);
      if (KQ.el.readingKanaArea) {
        KQ.el.readingKanaArea.classList.add("hidden");
      }
      if (KQ.el.readingChoicesGrid) {
        KQ.el.readingChoicesGrid.classList.remove("hidden");
        KQ.el.readingChoicesGrid.innerHTML = KQ.state.readingChoices
          .map((choice, idx) => `
            <button type="button" class="reading-choice-btn" data-choice-index="${idx}" aria-pressed="false">
              <kbd class="reading-choice-key">${idx + 1}</kbd>
              <span class="reading-choice-text">${KQ.escapeHtml(choice)}</span>
            </button>
          `)
          .join("");
      }
      if (KQ.el.readingChoiceSubmitBtn) {
        KQ.el.readingChoiceSubmitBtn.classList.remove("hidden");
        KQ.el.readingChoiceSubmitBtn.disabled = true;
      }
    }

    if (KQ.el.readingSentenceBox) {
      KQ.el.readingSentenceBox.classList.remove("is-correct", "is-wrong");
    }
    if (KQ.el.readingFeedbackBox) {
      KQ.el.readingFeedbackBox.classList.add("hidden");
      KQ.el.readingFeedbackBox.classList.remove("is-correct", "is-wrong");
      KQ.el.readingFeedbackBox.innerHTML = "";
    }
    if (KQ.el.readingNextBtn) {
      KQ.el.readingNextBtn.classList.add("hidden");
    }

    updateReadingHud();
    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(KQ.syncMobileStickyOffsets);
    }
  }

  /**
   * 4択・50音パネル共通の正誤確定処理とフィードバック描画
   */
  function finalizeReadingAnswer(chosenReading, selectedIdx) {
    const q = KQ.state.currentQuestion;
    if (!q || KQ.state.answered) return;

    const normalizedChosen = normalizeReadingInput(chosenReading);
    const normalizedAnswer = normalizeReadingInput(q.reading);
    const isCorrect = normalizedChosen === normalizedAnswer;

    KQ.state.answered = true;
    KQ.state.readingSelectedIndex = typeof selectedIdx === "number" ? selectedIdx : -1;
    KQ.state.completedCount += 1;

    if (KQ.el.readingStageArea) KQ.el.readingStageArea.classList.add("is-answered");
    if (KQ.el.readingSentenceBox) {
      KQ.el.readingSentenceBox.classList.remove("is-correct", "is-wrong");
      KQ.el.readingSentenceBox.classList.add(isCorrect ? "is-correct" : "is-wrong");
    }

    if (isCorrect) {
      KQ.state.stars += 1;
      KQ.setReadingQuestionStatus(q.id, "solved");
      KQ.applyComboOutcome(q, "correct");
      KQ.sfx.correct(KQ.state.combo);
      KQ.celebrateCorrect(36);
    } else {
      KQ.sfx.retry();
      KQ.setReadingQuestionStatus(q.id, "review");
      KQ.applyComboOutcome(q, "retry");
    }
    KQ.recordStudySolved(1, "reading", null, true);

    KQ.state.results.push({
      question: q,
      outcome: isCorrect ? "correct" : "retry",
      chosenReading
    });

    if (KQ.state.readingInputMode === "kana") {
      syncKanaInputUI(isCorrect ? "correct" : "wrong");
    } else {
      if (KQ.el.readingChoiceSubmitBtn) {
        KQ.el.readingChoiceSubmitBtn.classList.add("hidden");
        KQ.el.readingChoiceSubmitBtn.disabled = true;
      }
      if (KQ.el.readingChoicesGrid) {
        const btns = KQ.el.readingChoicesGrid.querySelectorAll(".reading-choice-btn");
        btns.forEach((btn, bIdx) => {
          btn.disabled = true;
          btn.classList.remove("is-selected");
          const val = KQ.state.readingChoices[bIdx];
          if (val === q.reading) {
            btn.classList.add(isCorrect ? "is-correct" : "is-correct-reveal");
          } else if (bIdx === selectedIdx && !isCorrect) {
            btn.classList.add("is-wrong");
          }
        });
      }
    }

    // フィードバック（正解読み＆解説）を問題フォーム内へ大きく中央表示
    if (KQ.el.readingFeedbackBox) {
      KQ.el.readingFeedbackBox.classList.remove("hidden", "is-correct", "is-wrong");
      KQ.el.readingFeedbackBox.classList.add(isCorrect ? "is-correct" : "is-wrong");
      const titleText = isCorrect
        ? KQ.formatForGrade("⭕ せいかい！")
        : KQ.formatForGrade("❌ まちがい");
      const comboSuppressedHtml = isCorrect && KQ.state.lastComboSuppressed
        ? `<div class="reading-feedback-sub">${KQ.formatForGrade(`※ おなじ{漢字|かんじ}がつづいたため、コンボはそのままです`)}</div>`
        : "";
      const noteText = q.note ? `<div class="reading-feedback-note">${KQ.escapeHtml(q.note)}</div>` : "";
      KQ.el.readingFeedbackBox.innerHTML = `
        <div class="reading-feedback-main">
          <div class="reading-feedback-head">${titleText}</div>
          <div class="reading-feedback-answer"><strong>${KQ.escapeHtml(q.kanji)}</strong>（${KQ.escapeHtml(q.reading)}）</div>
        </div>
        ${comboSuppressedHtml}
        ${noteText}
      `;
    }

    const isFinal = KQ.state.completedCount >= KQ.state.targetCount || KQ.state.reserveQueue.length === 0;
    if (KQ.el.readingNextBtnLabel) {
      KQ.el.readingNextBtnLabel.textContent = isFinal
        ? KQ.formatForGrade("{結果|けっか}を{見|み}る")
        : KQ.formatForGrade("つぎの{問題|もんだい}へ すすむ");
    }
    if (KQ.el.readingNextBtn) {
      KQ.el.readingNextBtn.classList.remove("hidden");
    }

    updateReadingHud();
    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(KQ.syncMobileStickyOffsets);
    }
  }

  /**
   * 4択ボタンを仮選択し、「こたえあわせ」ボタンを有効化する
   */
  function selectReadingChoice(index) {
    if (KQ.state.quizMode !== "reading" || KQ.state.answered || !KQ.state.currentQuestion) return;
    if (KQ.state.readingInputMode !== "choice") return;
    const idx = Number(index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= KQ.state.readingChoices.length) return;

    KQ.state.readingSelectedIndex = idx;
    if (KQ.el.readingChoicesGrid) {
      const btns = KQ.el.readingChoicesGrid.querySelectorAll(".reading-choice-btn");
      btns.forEach((btn, bIdx) => {
        const active = bIdx === idx;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }
    if (KQ.el.readingChoiceSubmitBtn) {
      KQ.el.readingChoiceSubmitBtn.disabled = false;
    }
    KQ.sfx.click();
  }

  /**
   * 選択中の4択回答で「こたえあわせ」を実行する
   */
  function confirmReadingChoice() {
    if (KQ.state.quizMode !== "reading" || KQ.state.answered || !KQ.state.currentQuestion) return;
    if (KQ.state.readingInputMode !== "choice") return;
    const idx = KQ.state.readingSelectedIndex;
    if (!Number.isInteger(idx) || idx < 0 || idx >= KQ.state.readingChoices.length) return;
    finalizeReadingAnswer(KQ.state.readingChoices[idx], idx);
  }

  /**
   * 4択回答の即時確定（テスト互換：引数指定時は選択＋確定、未指定時は選択中のものを確定）
   */
  function submitReadingChoice(index) {
    if (index !== undefined && index !== null) {
      selectReadingChoice(index);
    }
    confirmReadingChoice();
  }

  /**
   * 50音パネル入力の「こたえあわせ」実行
   */
  function submitReadingKanaAnswer(directInput) {
    if (KQ.state.quizMode !== "reading" || KQ.state.answered || !KQ.state.currentQuestion) return;
    if (KQ.state.readingInputMode !== "kana") return;
    const raw = typeof directInput === "string" ? directInput : KQ.state.readingKanaInput;
    const cleaned = normalizeReadingInput(raw);
    if (!cleaned) return;
    KQ.state.readingKanaInput = cleaned;
    finalizeReadingAnswer(cleaned, -1);
  }

  /**
   * 読みクイズで次の問題またはリザルトへ進む
   */
  function proceedReadingNext() {
    if (KQ.state.quizMode !== "reading" || !KQ.state.answered) return;
    if (KQ.state.completedCount >= KQ.state.targetCount || KQ.state.reserveQueue.length === 0) {
      KQ.showResult(false);
      return;
    }
    KQ.state.currentQuestion = KQ.state.reserveQueue.shift();
    KQ.sfx.click();
    renderReadingQuestion();
  }

  Object.assign(KQ, {
    KANA_PANEL_ROWS,
    buildReadingChoices,
    getReadingCourseLabel,
    setReadingInputMode,
    updateReadingStartUI,
    renderKanaPanel,
    syncKanaInputUI,
    appendReadingKana,
    transformReadingKana,
    backspaceReadingKana,
    clearReadingKana,
    startReadingQuiz,
    renderReadingQuestion,
    selectReadingChoice,
    confirmReadingChoice,
    submitReadingChoice,
    submitReadingKanaAnswer,
    proceedReadingNext
  });
})(window.KQ);
