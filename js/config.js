// 漢字クエスト 設定・定数・学年別問題集パック・共有状態コンテナ・汎用ユーティリティ
(function () {
  "use strict";
  const KQ = (window.KQ = window.KQ || {});

  const HW = window.KANJI_HANDWRITING;

  const APP_VERSION = "v2.12.3";

  const APP_UPDATED_AT = "2027.01.01";

  const HW_INLINE_HISTORY_LIMIT = 4; // クリアずみ・にがてタブで展開表示する手書き履歴の最大件数
  const DAILY_STAMP_GOAL = 5; // 1日のスタンプ目標問題数

  // 学習達成度（%）に応じた11段階の称号（学年表記ルール対応テンプレート）
  const HOME_RANK_TITLES = [
    { minPct: 0, titleTpl: "{見習|みなら}い", shortTpl: "{見習|みなら}い" },
    { minPct: 10, titleTpl: "{初心者|しょしんしゃ}", shortTpl: "{初心者|しょしんしゃ}" },
    { minPct: 20, titleTpl: "{駆|か}け{出|だ}し", shortTpl: "{駆|か}け{出|だ}し" },
    { minPct: 30, titleTpl: "{半人前|はんにんまえ}", shortTpl: "{半人前|はんにんまえ}" },
    { minPct: 40, titleTpl: "{一人前|いちにんまえ}", shortTpl: "{一人前|いちにんまえ}" },
    { minPct: 50, titleTpl: "{熟練|じゅくれん}", shortTpl: "{熟練|じゅくれん}" },
    { minPct: 60, titleTpl: "{上級|じょうきゅう}", shortTpl: "{上級|じょうきゅう}" },
    { minPct: 70, titleTpl: "ベテラン", shortTpl: "ベテラン" },
    { minPct: 80, titleTpl: "{名人|めいじん}", shortTpl: "{名人|めいじん}" },
    { minPct: 90, titleTpl: "{達人|たつじん}", shortTpl: "{達人|たつじん}" },
    { minPct: 100, titleTpl: "マスター", shortTpl: "マスター" }
  ];

  // 過去のバージョンアップ履歴（新しい順・保護者向け一般漢字表記）
  const APP_CHANGELOG = [
    {
      version: "v2.12.3",
      date: "2027.01.01",
      title: "🖌️ Apple Pencil で毛筆の直線を引いた時のギザギザ・終端の針先化を修正",
      items: [
        "Apple Pencil 入力時に iPadOS Safari の未フィルタ高頻度 coalesced イベント展開をやめ、指入力と同等のクリーンなサンプリング＋2次ベジェ補間に統一しました。",
        "時間＋距離のデュアル窓平滑化・双方向スルーレート制限（幅変化の最大傾き制限）・法線ベクトル平滑化（±2点参照）を追加し、大キャンバスや高速直線でも滑らかな毛筆線になるようにしました。",
        "直線終端の離す瞬間の微細ブレによる誤ハネ（太い棒＋針先）を防ぎ、払いの穂先も3分割補間で自然に整えました。"
      ]
    },
    {
      version: "v2.12.2",
      date: "2027.01.01",
      title: "📊 Google Analytics（GA4 / gtag.js）アクセス解析に対応",
      items: [
        "Google Analytics 4（G-9PB8WVMGWL / gtag.js）および学習イベント計測モジュール（js/analytics.js）を追加し、画面遷移・学年切替・各学習モード（書く／読み／なぞり／自由練習）の開始・完了・なぞり採点・作品保存・印刷・図鑑表示を計測できるようにしました。",
        "個人情報・メールアドレス・UID・自由練習の作品名・手書き画像データ等は一切送信せず、Google シグナルおよび広告パーソナライズも無効化しています。",
        "localhost・単一HTMLプレビュー版では自動無効化し、Service Worker でも Google タグ / Analytics 通信をキャッシュ対象外としました（Cloud Run 版・Cloudflare 版の両方で計測可能）。"
      ]
    },
    {
      version: "v2.12.1",
      date: "2027.01.01",
      title: "🖌️ タブレットのペンで毛筆の直線を引いた時の凸凹・墨だまり誤発生を修正",
      items: [
        "タブレットのペン（Apple Pencil・スタイラス等）の高頻度入力時に、同一タイムスタンプ連発や微細な横揺れ・逆戻りが原因で直線の途中に墨だまりや凸凹ができる不具合を修正しました。",
        "時間・距離窓つきの速度算出、筆圧の欠落補間＆弧長平滑化、折れ（転折）検出アームの最適化（クラスタ代表1点採用）により、意図的な筆圧の強弱や止め・ハネ・払いは残しつつ滑らかな毛筆の直線が描けるようにしました。"
      ]
    },
    {
      version: "v2.12.0",
      date: "2026.12.29",
      title: "✨ なぞり練習の全6学年（1,026字）書き順完全対応＆自由練習の虹色ペン廃止（スマホ軽量化）",
      items: [
        "なぞり練習の書き順データ（KanjiVG / CC BY-SA 3.0・文部科学省『筆順指導の手びき』準拠）を小学1〜6年生の全1,026字（計9,662画）へ拡張し、全学年で書き順番号ヒント＆書き順アニメーションが使えるようにしました。",
        "高学年などの画数が多い漢字（10〜20画）でも見やすく操作しやすいよう、書き順番号バッジのサイズ・2桁数字表記・アニメーション速度を最適化しました。",
        "座標データをRDP単純化で軽量化（全6学年合計 約447 KB）し、スマホ・iPadでも快適に読み込めるようにしました。",
        "自由練習モードで処理が重くなりスマホで固まる原因となっていた「虹色」のペン・チョークを削除し、単色パレットで軽快に描けるようにしました（本編の手書き入力モードの虹色は引き続き利用できます）。"
      ]
    },
    {
      version: "v2.11.0",
      date: "2026.12.29",
      title: "🎨 アプリアイコン整理・クラウド同期の保護者設定限定化＆再設定メール廃止",
      items: [
        "アプリアイコン右下のオレンジ色のバッジを削除し、すっきりとしたデザインに整えました。",
        "ヘッダー右上のクラウド同期ラベルを表示専用に変更し、ログイン・ログアウト・手動同期・データ統合などの操作を設定の「🔒 保護者」タブ（暗証番号解除後）からのみに限定しました。",
        "保護者向け機能の「再設定用メールアドレス」関連の入力・設定項目を削除し、暗証番号の登録・管理をシンプルにしました。"
      ]
    },
    {
      version: "v2.10.0",
      date: "2026.12.28",
      title: "☁️ Google ログイン＆クラウド自動同期・専用URL（kanji-quest.cloud.run）に対応",
      items: [
        "Google アカウントでログインすると、学習の進み具合・にがて漢字・スタンプ・なぞり記録・設定・保護済み＆直近の手書き記録をクラウド（Firestore）へ自動保存・同期できるようになりました（端末間の引き継ぎやデータ保護に対応）。",
        "ヘッダーにログイン／同期状態ボタンを新設し、設定画面の保護者向けタブからも手動での保存・読み込みやログアウトを操作できるようにしました。",
        "複数端末で学習データに差分がある場合は、データを賢く統合する「おすすめ：両方あわせる」・クラウド優先・この端末優先から選べる競合解消モーダルを追加しました（自由練習の作品ギャラリーは端末ローカル保存を維持）。",
        "Google Cloud Run 向けの軽量配信サーバー（検索エンジン非掲載の noindex ヘッダー維持）と専用URL「kanji-quest.cloud.run」に対応し、Google ログイン時の認証ドメインも同ドメインへ統一しました。"
      ]
    },
    {
      version: "v2.9.0",
      date: "2026.12.27",
      title: "✨ なぞり練習モード＆全画面リアル自由練習モードを追加",
      items: [
        "ホーム画面の「✨ なぞり練習」タブを開放し、自分で選ぶ・ランダム出題・にがて漢字の3モードでお手本一致率（％）採点とS/A/B/Cランク・ベスト記録に対応しました。",
        "小1全80字の書き順データにオープンソースの標準筆順データ「KanjiVG（CC BY-SA 3.0・文部科学省『筆順指導の手びき』準拠）」を採用し、書き順番号（完了した画は自動消去・最前面表示）、書き順アニメーション、画数不足時の警告表示、採点後の「次の漢字に進む」切替に対応しました。",
        "自由練習モードを「最初に背景を選ぶ → 全画面キャンバスで描く」2ステップ構成へ刷新し、6種のリアルシーン（習字〔縦3:4・文鎮・硯・筆〕／掛け軸〔縦長9:16〕／デスク〔A4横・湯気コーヒー・筆記用具〕／黒板〔横長16:9・チョーク専用描画＆専用音〕／画用紙〔横4:3・クレヨン＆色鉛筆〕／シンプル）と最大30件の作品ギャラリー・PNG保存を実装しました。",
        "自由練習画面の左下に丸型の「もどす」「やりなおす」アイコンボタンを独立配置し、背景変更・ホームへ戻る前の保存確認モーダルおよび「全部けす」前の確認モーダルを追加しました。"
      ]
    },
    {
      version: "v2.8.1",
      date: "2026.12.26",
      title: "🖌️ 毛筆（筆）・8種エフェクト・筆の色8種・ランク表示＆問題品質改善",
      items: [
        "手書き入力に「毛筆（筆）」モード（止め・ハネ・払いの強弱と筆専用音）、筆の色8種（基本7色＋明るい虹色）、8種のリアルタイムエフェクト＆優先効果音（火花・キラキラ・燃える・氷・蝶・マシンガン・煙＋押下中ライブプレビュー）を追加し、なぞり練習中の設定変更も即時反映されるようにしました。",
        "ホーム下部の筆設定ドック（フォント・筆タイプ・エフェクト・効果音の個別ポップアップ）とタブ構成の設定画面を新設し、ホーム左上を学習達成度に応じた11段階の「ランク」プレートへ刷新しました。",
        "1回のデフォルト問題数を5問へ変更し、アプリタイトルを「漢字クエスト」へ統一、小1・小2の難読語や読み4択の選択肢品質を改善し、保護者機能・手書き保存設定画面をわかりやすく整理しました。"
      ]
    },
    {
      version: "v2.8.0",
      date: "2026.12.22",
      title: "🎓 小1〜小3漢字問題集（計920問）を追加＆全1,026字・2,120問を完全網羅",
      items: [
        "小学1年生（全80字・200問／自然・生きもの・かず）、小学2年生（全160字・320問／季節・時間・くらし）、小学3年生（全200字・400問／自然・社会・くらし）を追加し、小1〜小6の全1,026字・2,120問を完全網羅しました。",
        "例文・ヒントはすべて「1学年下ルール」（小1は漢字ゼロ、小2は小1漢字のみ、小3は小1〜小2漢字のみ）およびネタバレ禁止・標準画数辞書100%一致を自動監査で検証済みです。",
        "低学年向けのUI表記（基本のことば・漢字プリント等）と1文字問題用の手書きマス表記（「ここにかこう」「0かく」等）に対応しました。",
        "読みクイズの音訓辞書へ小1〜小3の未登録141字を追加し、全6学年・2,120問すべてで音訓シャッフル＆難関4択が機能するよう強化しました。"
      ]
    },
    {
      version: "v2.7.3",
      date: "2026.12.09",
      title: "⭕️ 正解時のビッグ⭕️＆花吹雪・ホームタブ刷新・iPad8表示最適化",
      items: [
        "書くモード・読みクイズモードどちらでも、正解した瞬間に画面中央へ大きな⭕️が一瞬表示され、花吹雪も一緒に少し長めに舞うお祝い演出を追加しました。",
        "ホーム画面の「漢字を書く・読みクイズ・なぞり練習」をフォルダータブデザインへ刷新し、左右カードの高さを揃えて iPad 8 で縦スクロールが出ないよう調整しました。",
        "書くモード（手書き入力・紙とえんぴつ）の回答前・回答後レイアウトを iPad 8 の1画面に収まるよう調整し、3文字熟語や比較ペインの横はみ出し・崩れを防止しました。",
        "タブ非アクティブ時や別ウィンドウへ切り替えた間は学習タイマーを進めないよう一時停止処理を強化し、読みクイズ問題文の漢字枠の縦ズレも修正しました。"
      ]
    },
    {
      version: "v2.7.2",
      date: "2026.12.08",
      title: "🎨 読みクイズの操作性・配色・50音パネル配列をさらに改善",
      items: [
        "4択クイズを「選択肢を選ぶ → こたえあわせボタンを押す」の2段階へ変更し、回答後も選択肢サイズを維持するようにしました。",
        "正解（緑）／間違い（赤）を問題フォーム内で鮮明に中央大きく表示し、全体がガクッと縮まない安定したレイアウトへ整えました。",
        "50音パネルを左上から右に並ぶ「あいうえお・はひふへほ」配列と右端操作列（消す・大きな濁点/半濁点）へ刷新し、書き／読みのチャレンジ方法の独立記憶＆コース・問題数の引き継ぎにも対応しました。"
      ]
    },
    {
      version: "v2.7.1",
      date: "2026.12.08",
      title: "🎨 モード別テーマカラー・難関4択・50音パネル入力を追加",
      items: [
        "学習モードに応じて画面全体のテーマカラー（漢字を書く：緑／読みクイズ：オレンジ／なぞり練習：青）が切り替わるようにしました。",
        "読みクイズの4択を音訓シャッフル・類義熟語・1音変化の本格ひっかけ選択肢へ強化し、「4択クイズ」と「50音パネル入力」の2つのチャレンジ方法を選べるようにしました。",
        "読みクイズの出題コース順を「漢字を書く」と統一し、読みクイズを終えてホームへ戻った時も選んだモードが維持されるよう改善しました。"
      ]
    },
    {
      version: "v2.7.0",
      date: "2026.12.08",
      title: "📖 漢字の「読み」4択スピードクイズモードを追加",
      items: [
        "ホーム画面の「📖 読みクイズ」タブを開放し、小4・小5・小6の全1,200問データを使った4択スピードクイズを実装しました。",
        "1〜4キーやタップで素早く回答でき、連続コンボ・今日の5問目標・学習分析グラフ（読みクイズ集計）とも連動します（書き問題の達成記録とは独立管理のため図鑑クリア率を汚しません）。"
      ]
    },
    {
      version: "v2.6.0",
      date: "2026.12.06",
      title: "ホーム画面を3層ダッシュボードへ刷新＆CSSを5ファイルへ機能分割",
      items: [
        "ホーム画面を「上：学習サマリー（達成率％・連続学習・5問目標ドット・今日/トータル学習時間）」「中：学習モードタブ」「下：漢字ずかん・問題集印刷・バージョン」の落ち着いた配色＆3層レイアウトへ整理して刷新しました。",
        "約7,100行あった styles.css を役割別の5ファイル（css/base・home・play・modals・print）へ分割し、単一HTMLプレビューの自動結合ビルドも複数CSSに対応させました。"
      ]
    },
    {
      version: "v2.5.2",
      date: "2026.12.06",
      title: "単一HTMLプレビュー版の自動結合ビルド導入（ワークスペース本体と100%完全統一）",
      items: [
        "プレビュー用単一HTMLをワークスペース本体（HTML・CSS・9分割JS・アイコン画像）から自動結合生成するビルドスクリプト（npm run build:preview）を導入しました。",
        "手動の二重管理を解消し、プレビュー版と本番公開版で見た目・操作感・全機能が常に100%一致するようにしました。"
      ]
    },
    {
      version: "v2.5.1",
      date: "2026.12.06",
      title: "内部コードの機能別モジュール分割（9ファイル化）＆小4問題データ命名統一",
      items: [
        "今後の大型アップデート（ホーム画面刷新・なぞり書き・読みクイズ・スタンプ帳など）に備え、約8,400行の単一スクリプトを機能別の9モジュール（js/config・fonts・sound・storage・parent・play・print・pokedex・app）へ分割しました。",
        "小4問題データファイルを他学年と揃えて questions_g4.js へ統一し、小4・小5・小6すべての学年データを同一フォーマットで読み込む構造へ整理しました（操作感・保存データ・全機能は従来どおり100%互換です）。"
      ]
    },
    {
      version: "v2.5.0",
      date: "2026.12.06",
      title: "小5漢字問題集（全193字・400問）を追加＆高学年（小4・小5・小6）完全網羅",
      items: [
        "小学5年生の配当漢字（全193字・100%網羅）を収録した熟語問題集（全400問：「基本の熟語」317問＋「社会・科学・言葉」83問）を追加しました。",
        "ホームの「学年をかえる」から、小4・小5・小6の3学年をいつでも切り替えられるようになりました（進捗・漢字図鑑・手書き記録・A4プリントは学年ごとに独立して管理されます）。",
        "小5学習時の例文・ヒント・UI表記はすべて「1学年下ルール（小1〜小4既習漢字＋かな）」および標準画数辞書との完全一致を確認済みです。"
      ]
    },
    {
      version: "v2.4.1",
      date: "2026.12.06",
      title: "通常UIフォントを全デバイス・ローカル/オンライン共通の「Noto Sans JP」へ統一",
      items: [
        "画面の見出し・問題文・ボタン・説明文などに使われる通常UIフォントを、OSごとのシステムフォント依存から Google Fonts の標準日本語書体「Noto Sans JP（ウェイト400〜900対応可変フォント）」へ統一しました。",
        "Windows・Mac・iPad・iPhone・Android やローカル／オンライン環境の違いによる文字の太さ・幅・字形のズレを解消し、すべてのボタン・セレクト・A4プリント印刷まで一貫した見やすさで表示されるようにしました。"
      ]
    },
    {
      version: "v2.4.0",
      date: "2026.12.06",
      title: "見本漢字フォントをオンライン共通5書体へ刷新＆全書体のマス中央・同サイズ自動調整",
      items: [
        "ローカル環境でもオンライン環境（PC・iPad・iPhone）でも完全に同じ書体で見本が表示されるよう、Google Fonts の漢字見本向け5書体（手書き教科書風 Klee One／毛筆風 Yuji Syuku／かわいい手書き風 Yomogi／スーパーPOP油性マジック風 Yusei Magic／UDゴシック BIZ UDPGothic）へ刷新しました。",
        "5書体すべての実際の文字外形を自動計測して拡大率・縦中央位置・文字間をリアルタイムに最適化する仕組みを導入し、どの書体・端末でもマスの中央に同じ見やすいサイズでおさまるように調整しました。",
        "以前のバージョンで旧フォント（UDデジタル教科書体・毛筆HG教科書体・明朝体）を選択していた保存データ・バックアップも、新しい5書体へ自動で安全に引き継がれるようにしました。"
      ]
    },
    {
      version: "v2.3.1",
      date: "2026.12.06",
      title: "スマホ学習画面の追従ヘッダー・HUD・問題エリアのスリムデザイン化",
      items: [
        "iPhone 13 などのスマホ画面で問題を解く際、上部追従ヘッダー・ステータスHUD・問題ボックスの縦幅をコンパクト化し、手書きスペースを広く使えるようにしました。",
        "ステータスHUDのコース名・問題数・タイマー・コンボ・星や「ヒントを見る」ボタンが狭い幅で2行折り返し（縦割れ）しないよう完全1行レイアウトへ改善しました。",
        "問題ボックス内の重複ガイド文をスマホ時は非表示にし、手書きエリア上部のガイドと「ぜんぶけす」ボタンも横1列へスッキリ整理しました。"
      ]
    },
    {
      version: "v2.3.0",
      date: "2026.12.06",
      title: "効果音・筆の独立音量調整（ON/OFF＋5段階スライダー）＆オンライン環境でのフォント変更不具合修正",
      items: [
        "設定画面で「効果音」と「筆のおと（手書き中の筆記音）」をそれぞれ独立してON/OFFおよび5段階（1〜5、最小値も無音ではなく低音量）のボリュームスライダーで音量調整できるようにしました。",
        "UDデジタル教科書体・毛筆HG教科書体について、端末に本物フォントが搭載されている場合は @font-face のローカル解決補強で確実に適用しつつ、iPad・スマホやオンライン制限ブラウザなど非搭載環境でも専用の無料Webフォント（UDデジタル代替：Kiwi Maru、毛筆代替：Yuji Syuku、明朝体：BIZ UDPMincho）へ自動切替され全5書体の違いが反映されるように修正しました。"
      ]
    },
    {
      version: "v2.2.0",
      date: "2026.12.06",
      title: "連続コンボの永続記録＆ホーム表示・学習記録の秒数表記・UDフォント位置とボタン動作の改善",
      items: [
        "1回の問題数やコース・学年をまたいでも継続する「連続コンボ記録」と「過去最高コンボ数」を保存し、ホーム画面に表示するようにしました（過去30問以内に同じ漢字が出題された場合はコンボを増やさず据え置きにします）。",
        "学習記録（学習分析）画面に表示される学習時間（今日・今月・トータル・日別グラフ・時間帯別・コース別・最近の学習記録）をすべて正確に秒数まで表示するようにしました。",
        "問題の最終問題に回答した後の「つぎの問題へ すすむ」ボタンが「結果を見る」に表示変更されるようにしました。",
        "1問目の「前の問題に戻る」ボタンを「ホームに戻る」へ変更し、押すとそのままホーム画面へ戻れるようにしました。",
        "UDデジタル教科書体の見本がわずかに上寄りだった縦位置を中央へ微調整し、ホーム画面右下のバージョン表記を下詰め配置へ変更しました。"
      ]
    },
    {
      version: "v2.1.3",
      date: "2026.12.06",
      title: "見本漢字フォントのサイズ・縦位置・文字間の微調整",
      items: [
        "毛筆・HG教科書体の小さいプレビュー枠および熟語チップの文字間を負の字間補正で引き締め、他フォントと同じ間隔・枠幅に揃えました。",
        "手書き教科書風（Klee One）とUDデジタル教科書体の見本が枠中央よりわずかに下に寄っていた縦位置を中央へ補正し、文字サイズも少し大きく見やすく調整しました。"
      ]
    },
    {
      version: "v2.1.2",
      date: "2026.12.06",
      title: "リザルトお手本常時表示・3段階星表記・毛筆体サイズ拡大・小6送り仮名修正・リザルトボタン音変更",
      items: [
        "リザルト画面の「今回のふりかえり」で、正解した手書き問題にもお手本（正解）と自分の字を並べて表示するようにしました。",
        "リザルト画面の星評価を3段階の「★★★」「★★☆」「★☆☆」表記へ変更しました。",
        "毛筆・HG教科書体の字面が枠に対して小さく見えないよう、表示サイズを約1.24倍へ拡大調整しました。",
        "小6問題集で送り仮名が抜けていた問題（「宙返り」「手洗い」等を含む計14問）を、すべて送り仮名不要の正しい熟語問題へ修正しました。",
        "リザルト画面最下部の「ホームへもどる」ボタンの効果音をse08（問題終了音）へ変更しました。"
      ]
    },
    {
      version: "v2.1.1",
      date: "2026.12.06",
      title: "効果音を優しい音色へ調整・手書き中の紙の筆記音追加・もどす/けすボタン音変更",
      items: [
        "すべての効果音を、以前の柔らかく自然な音色（丸い減衰）へ戻したうえで音量バランスを均一に整えました。",
        "手書き入力中に、紙の上を鉛筆で書いているような自然な摩擦音（筆記速度に連動）が鳴るようにしました（効果音ON/OFF設定に連動）。",
        "手書き入力の「もどす」「けす」「ぜんぶけす」ボタンおよび削除操作の効果音を「ピポ↓（se04）」へ変更しました。"
      ]
    },
    {
      version: "v2.1.0",
      date: "2026.12.06",
      title: "効果音の音量均一化＆ルール再設計・アップデート履歴に更新ボタン追加・ホーム表記統一",
      items: [
        "すべての効果音の音量を均一に聞き取りやすく調整し、波形・周波数バランスを最適化しました。",
        "効果音の鳴らし分けを整理しました（ボタン押下を「ポピ↑」へ変更、トグルON/OFFで「ポピ↑／ピポ↓」を使い分け、問題開始音「ポポピパ↑」と不正解音「ペ↑ポポ↓」を新規追加）。",
        "アップデート履歴画面からも「最新版に更新」ボタンでアプリを更新できるようにしました。",
        "アプリ内の「タイトル」表記を「ホーム」へ統一しました。"
      ]
    },
    {
      version: "v2.0.1",
      date: "2026.12.06",
      title: "iPad・iPhoneでの指による手書き入力の不具合修正",
      items: [
        "iPadで指での手書き入力が反応せずペン入力のみ反応する不具合、およびiPhoneでまれに指入力が入らなくなる不具合を修正しました（指の接触サイズが手のひらと誤判定されていた基準を見直しました）。",
        "描画中に画面端や枠外へ指が外れた場合でも入力が固まらないよう、ポインタ終了・自動復帰処理を強化しました。",
        "Apple Pencil使用中（筆記直後）の手のひら誤タッチ防止およびペン優先割り込みは引き続き維持しています。"
      ]
    },
    {
      version: "v2.0.0",
      date: "2026.12.06",
      title: "小6漢字問題集（全191字・400問）の追加・学年切替対応・TOPバージョン配置変更",
      items: [
        "小学6年生の配当漢字（全191字・100%網羅）を収録した熟語問題集（全400問：「基本の熟語」318問＋「歴史・社会・言葉」82問）を追加しました。",
        "トップ画面左上の「学年をかえる」から、小4と小6をいつでも切り替えられるようにしました。進捗・漢字図鑑・手書き記録・A4プリントは学年ごとに混ざらず独立して管理されます。",
        "手書き認識の標準画数辞書を小学校教育漢字の全1,026字へ拡張しました。",
        "トップ画面のバージョン表記を、右下の問題集印刷モード右端のスペースへ枠・アイコンなしのテキスト形式で配置しました（クリックで引き続きアップデート履歴を確認できます）。"
      ]
    },
    {
      version: "v1.11.0",
      date: "2026.12.06",
      title: "手書き記録の保護機能・全削除時の保護選択・暗証番号画面の自動スクロール",
      items: [
        "図鑑の手書き記録（一覧・クリア済み/にがて展開・拡大表示）で、消したくない記録を「保護」できる機能を追加しました。",
        "保護した記録は個別削除や期限自動削除の対象外となり、最大保存件数を「0（保存しない）」にしても保護を解除するまで保持されます。",
        "保護者向け機能の「手書き記録をすべて削除／リセット」実行時、保護データがある場合は「保護データを残して削除」か「保護データも含めてすべて削除」か選べるようにしました。",
        "保護者向け機能で暗証番号の入力画面を開いた際、テンキー全体が画面内に表示されるよう自動スクロールするようにしました。",
        "手書きデータはすべてお使いの端末（ブラウザ内）だけに保存され、サーバー容量を使用しない旨を設定画面に明記しました。"
      ]
    },
    {
      version: "v1.10.0",
      date: "2026.12.06",
      title: "手書き保存設定変更時の削除警告・保存件数候補の整理",
      items: [
        "手書き文字データの最大保存件数や保存期間を減らして既存データが削除される場合は、実行前に削除件数を明示した警告確認を表示するようにしました（キャンセル時は設定・データともに元のまま維持されます）。",
        "最大保存件数の候補から「300件」「2,000件」を削除し、選びやすい6段階（保存しない・50・100・200・500・1,000件）へ整理しました。"
      ]
    },
    {
      version: "v1.9.0",
      date: "2026.12.06",
      title: "画面幅はみ出し修正・スマホ手入力追従・ブラウザバック中断確認・履歴表記改善",
      items: [
        "中間画面幅（641px〜760px前後）で手書き入力枠が横にはみ出す問題を修正し、全画面幅に収まるようにしました。",
        "スマホ画面で手書き入力中にスクロールしても、ヘッダー・進捗・問題文が画面上部に追従表示されるようにしました。",
        "スマホ画面の手書き入力枠サイズを微調整し、左右にスクロール用の余白を確保しました。",
        "問題解答中にブラウザの戻る操作を行った際、中断確認ダイアログを表示し、OK時は前のページへ離脱せずホーム画面へ戻るようにしました。",
        "アップデート履歴を保護者向けの一般漢字表記にし、見出し以外の詳細テキストを標準の太さへ変更しました。"
      ]
    },
    {
      version: "v1.8.0",
      date: "2026.12.06",
      title: "スマホ手書きレイアウト改善・保存200件/保存しない設定・保護者メニュー折りたたみ",
      items: [
        "スマホ学習時の手書き入力枠を縦1列レイアウトへ変更し、文字位置の入れ替えボタンを入力枠の下に配置しました。",
        "トップ画面の学習時間カードから「ぶんせきグラフを見る」ラベルを削除しました。",
        "手書き文字データの保存設定に「200件（標準）」と「保存しない（0件）」を追加しました。",
        "保護者向け機能の全メニューを見出しのみの初期折りたたみ表示にし、クリックで展開できるようにしました。"
      ]
    },
    {
      version: "v1.7.0",
      date: "2026.12.06",
      title: "手書き記録の拡大表示・1件削除・直近4件展開・アップデート履歴",
      items: [
        "バージョン表記をクリックすると、過去のアップデート履歴を確認できるようになりました。",
        "手書き記録を1件ずつ手動で削除できるボタンを追加しました。",
        "手書き記録・クリア済み・にがて・リザルトの手書き画像をクリックすると、お手本と自分の字を大きく拡大比較できるようになりました。",
        "クリア済み・にがてタブで、クリックした時だけ直近4件までの手書き履歴を展開表示できるようにしました。",
        "図鑑メニューの並び順で、「クリアずみ」と「手書ききろく」の位置を入れ替えました。"
      ]
    },
    {
      version: "v1.6.0",
      date: "2026.12.06",
      title: "保護者確認を4桁暗証番号へ刷新・リセット機能の集約",
      items: [
        "保護者確認を4桁の暗証番号（テンキー入力）に変更し、初回設定と変更機能を追加しました。",
        "暗証番号を忘れた時のための再設定用メールアドレス登録および再設定機能を追加しました。",
        "学習時間リセット・手書き記録リセット・図鑑記録リセットをすべて保護者向け機能へ移設しました。"
      ]
    },
    {
      version: "v1.5.0",
      date: "2026.12.06",
      title: "全手書きSVG記録・2ペイン比較表示・保存設定追加",
      items: [
        "正解・画数違い・間違いを問わず、すべての手書き解答を軽量なSVGデータで自動記録するようにしました。",
        "手書き記録を「お手本（せいかい）」と「あなたが書いた字」の2ペイン対比レイアウトにし、左右の段ズレを解消しました。",
        "保護者向け機能に、手書きデータの最大保存件数・自動削除期間・ストレージ使用容量の目安表示を追加しました。"
      ]
    },
    {
      version: "v1.4.0",
      date: "2026.12.06",
      title: "間違い手書き振り返り・過去のにがて復習・範囲選択ブロック",
      items: [
        "間違えた時に自分が書いた手書きの字を残して振り返れるようにしました。",
        "「クリアずみの問題もだす」ON時に、過去に苦手だった問題も復習できるようにしました。",
        "全画面でドラッグ操作によるテキストの範囲選択が起きないようブロックしました。",
        "印刷モードへ切り替える効果音をホーム復帰時と同じ3音サウンドに統一しました。"
      ]
    },
    {
      version: "v1.3.0",
      date: "2026.12.06",
      title: "保護者向け機能の整理・バージョン配置改善・iPad表示対策",
      items: [
        "データの保存・引き継ぎやGoogleスプレッドシート連携を保護者向け機能グループにまとめ、常用漢字化および説明の常時表示に対応しました。",
        "バージョン表記を学習時間カードの下へ移動し、ページタイトルを「漢字クエスト｜小4漢字 マスターの道」に変更しました。",
        "iPadホーム画面アプリ起動時の画面上端ぼやけ対策を実装しました。"
      ]
    },
    {
      version: "v1.2.0",
      date: "2026.12.06",
      title: "iPad手書き精度改善・アイコン刷新・効果音強化",
      items: [
        "iPadでの手書き読み取り精度を改善し、ダブルタップによる画面拡大を防止しました。",
        "アプリアイコンをタイトル左上の漢字アイコンに統一し、バージョン表記と最新版更新ボタンを追加しました。",
        "ウィンドウを開く音・閉じる音・ホームへ戻る3音サウンドを追加しました。"
      ]
    },
    {
      version: "v1.1.0",
      date: "2026.12.06",
      title: "学習時間分析・データ引き継ぎ・PWA対応",
      items: [
        "学習時間と解いた問題数の計測機能、および日別・時間帯別・コース別の分析グラフを追加しました。",
        "ファイルや引き継ぎコードによるバックアップ・復元、Googleスプレッドシート連携、PWAホーム画面アプリに対応しました。"
      ]
    },
    {
      version: "v1.0.0",
      date: "2026.12.05",
      title: "漢字クエスト 小4（全202字・400問）初回公開",
      items: [
        "手書き入力・紙とえんぴつモード、A4プリント問題集、漢字図鑑、見本漢字フォント切替機能を搭載して公開しました。"
      ]
    }
  ];

  const STORAGE_KEY = "kanji_quest_g4_progress_v1";

  const GRADE_STORAGE_KEY = "kanji_quest_study_grade_v1";

  const SHEETS_STORAGE_KEY = "kanji_quest_g4_sheets_v1";

  const MODE_STORAGE_KEY = "kanji_quest_g4_mode_v2";

  const FONT_STORAGE_KEY = "kanji_quest_g4_font_v2";

  const SOUND_STORAGE_KEY = "kanji_quest_g4_sound_v1";

  const SFX_VOLUME_STORAGE_KEY = "kanji_quest_g4_sfx_vol_v1";

  const PENCIL_SOUND_STORAGE_KEY = "kanji_quest_g4_pencil_sound_v1";

  const PENCIL_VOLUME_STORAGE_KEY = "kanji_quest_g4_pencil_vol_v1";

  const PEN_STYLE_STORAGE_KEY = "kanji_quest_g4_pen_style_v1";

  const PEN_COLOR_STORAGE_KEY = "kanji_quest_g4_pen_color_v1";

  const PEN_EFFECT_STORAGE_KEY = "kanji_quest_g4_pen_effect_v1";

  const TRACING_SCORES_STORAGE_KEY = "kanji_quest_tracing_scores_v1";

  const TRACING_GALLERY_STORAGE_KEY = "kanji_quest_tracing_gallery_v1";

  const TRACING_GALLERY_MAX = 30;

  // 自由練習モード用背景テーマ（6種・比率＆デフォルト筆・太さ・色・エフェクト・チョーク/クレヨン指定付き）
  const TRACING_BG_THEMES = [
    { id: "shodo", icon: "🖌️", labelTpl: "しゅうじ", subTpl: "たて・{半紙|はんし}", aspectW: 3, aspectH: 4, defaultPenStyle: "brush", defaultWidthScale: 1.0, defaultColor: "ink", defaultEffect: "none" },
    { id: "scroll", icon: "🏮", labelTpl: "かけじく", subTpl: "たてなが・そのまま{書|か}ける", aspectW: 9, aspectH: 16, defaultPenStyle: "brush", defaultWidthScale: 0.42, defaultColor: "ink", defaultEffect: "none" },
    { id: "desk", icon: "🪵", labelTpl: "デスクのうえ", subTpl: "A4よこ・コーヒーと{筆記用具|ひっきようぐ}", aspectW: 297, aspectH: 210, defaultPenStyle: "pen", defaultWidthScale: 0.42, defaultColor: "ink", defaultEffect: "none" },
    { id: "chalkboard", icon: "🏫", labelTpl: "{黒板|こくばん}", subTpl: "よこなが・チョークせんよう", aspectW: 16, aspectH: 9, chalkOnly: true, defaultPenStyle: "chalk", defaultWidthScale: 0.42, defaultColor: "white", defaultEffect: "chalk" },
    { id: "paper", icon: "🖼️", labelTpl: "{画用紙|がようし}", subTpl: "よこ・おえかき", aspectW: 4, aspectH: 3, allowCrayon: true, defaultPenStyle: "crayon", defaultWidthScale: 0.42, defaultColor: "crimson", defaultEffect: "butterfly" },
    { id: "default", icon: "📝", labelTpl: "シンプル", subTpl: "よこ・しろいボード", aspectW: 4, aspectH: 3, defaultPenStyle: "pen", defaultWidthScale: 0.42, defaultColor: "ink", defaultEffect: "none" }
  ];

  // 白い手書きマス上で読みやすい基本7色＋七色の「虹色」パレット定義（1学年下ルール対応テンプレート）
  const PEN_COLOR_OPTIONS = [
    {
      id: "ink",
      labelTpl: "{黒|くろ}",
      shortTpl: "{黒|くろ}",
      penColor: "#182032",
      brushColor: "#141821",
      bleedColor: "rgba(20, 24, 33, 0.14)",
      dryColor: "rgba(20, 24, 33, 0.42)",
      swatch: "#182032"
    },
    {
      id: "navy",
      labelTpl: "{青|あお}",
      shortTpl: "{青|あお}",
      penColor: "#1d4ed8",
      brushColor: "#1e3a8a",
      bleedColor: "rgba(30, 58, 138, 0.15)",
      dryColor: "rgba(30, 58, 138, 0.42)",
      swatch: "#1d4ed8"
    },
    {
      id: "crimson",
      labelTpl: "{赤|あか}",
      shortTpl: "{赤|あか}",
      penColor: "#dc2626",
      brushColor: "#b91c1c",
      bleedColor: "rgba(185, 28, 28, 0.15)",
      dryColor: "rgba(185, 28, 28, 0.42)",
      swatch: "#dc2626"
    },
    {
      id: "forest",
      labelTpl: "{緑|みどり}",
      shortTpl: "{緑|みどり}",
      penColor: "#15803d",
      brushColor: "#166534",
      bleedColor: "rgba(22, 101, 52, 0.15)",
      dryColor: "rgba(22, 101, 52, 0.42)",
      swatch: "#15803d"
    },
    {
      id: "purple",
      labelTpl: "むらさき",
      shortTpl: "むらさき",
      penColor: "#7e22ce",
      brushColor: "#6b21a8",
      bleedColor: "rgba(107, 33, 168, 0.15)",
      dryColor: "rgba(107, 33, 168, 0.42)",
      swatch: "#7e22ce"
    },
    {
      id: "orange",
      labelTpl: "オレンジ",
      shortTpl: "オレンジ",
      penColor: "#ea580c",
      brushColor: "#c2410c",
      bleedColor: "rgba(194, 65, 12, 0.15)",
      dryColor: "rgba(194, 65, 12, 0.42)",
      swatch: "#ea580c"
    },
    {
      id: "brown",
      labelTpl: "{茶色|ちゃいろ}",
      shortTpl: "{茶|ちゃ}",
      penColor: "#7c2d12",
      brushColor: "#6c2710",
      bleedColor: "rgba(108, 39, 16, 0.15)",
      dryColor: "rgba(108, 39, 16, 0.42)",
      swatch: "#7c2d12"
    },
    {
      id: "rainbow",
      labelTpl: "{虹色|にじいろ}",
      shortTpl: "{虹色|にじいろ}",
      isRainbow: true,
      swatch: "conic-gradient(from 0deg, #ff3b6b, #ff7a1a, #f5b800, #22c55e, #0ea5e9, #6366f1, #a855f7, #ff3b6b)"
    }
  ];

  // 手書き入力時のエフェクト定義（計8種・1学年下ルール対応テンプレート）
  const PEN_EFFECT_OPTIONS = [
    {
      id: "none",
      icon: "🚫",
      labelTpl: "{何|なに}もしない",
      shortTpl: "なし",
      descTpl: "エフェクトなしで、いつもの{書|か}きごこちと{音|おと}のまま"
    },
    {
      id: "spark",
      icon: "⚡",
      labelTpl: "{火花|ひばな}を{散|ち}らす",
      shortTpl: "{火花|ひばな}",
      descTpl: "{書|か}いたところから{火花|ひばな}がバチバチ{飛|と}び{散|ち}る（{音|おと}：ジジジッ）"
    },
    {
      id: "sparkle",
      icon: "✨",
      labelTpl: "キラキラと{光|ひか}る",
      shortTpl: "キラキラ",
      descTpl: "{書|か}いた{線|せん}にそって{星|ほし}と{光|ひかり}がキラキラまう（{音|おと}：シャララン）"
    },
    {
      id: "fire",
      icon: "🔥",
      labelTpl: "{燃|も}える",
      shortTpl: "{燃|も}える",
      descTpl: "{書|か}いた{筆|ふで}{先|さき}から{炎|ほのお}がメラメラと{燃|も}えあがる（{音|おと}：ボボボ）"
    },
    {
      id: "ice",
      icon: "❄️",
      labelTpl: "{氷|こおり}",
      shortTpl: "{氷|こおり}",
      descTpl: "{書|か}いた{線|せん}から{氷|こおり}のつぶと{結晶|けっしょう}がキラキラ{飛|と}ぶ（{音|おと}：シャリシャリ）"
    },
    {
      id: "butterfly",
      icon: "🦋",
      labelTpl: "{蝶|ちょう}",
      shortTpl: "{蝶|ちょう}",
      descTpl: "{書|か}いたところから{色|いろ}とりどりの{蝶|ちょう}がひらひら{飛|と}びたつ（{音|おと}：ヒラヒラ）"
    },
    {
      id: "gun",
      icon: "🔫",
      labelTpl: "マシンガン",
      shortTpl: "マシンガン",
      descTpl: "{書|か}いた{先|さき}から{光|ひかり}のたまがダダダッと{飛|と}びだす（{音|おと}：ダダダ）"
    },
    {
      id: "smoke",
      icon: "💨",
      labelTpl: "{煙|けむり}",
      shortTpl: "{煙|けむり}",
      descTpl: "{書|か}いたところからモクモクと{煙|けむり}がたちのぼる（{音|おと}：ジュー）"
    }
  ];

  const VALID_PEN_EFFECT_IDS = PEN_EFFECT_OPTIONS.map((o) => o.id);
  const FREE_PEN_COLOR_OPTIONS = PEN_COLOR_OPTIONS.filter((o) => o.id !== "rainbow").concat([
    {
      id: "white",
      labelTpl: "{白|しろ}",
      shortTpl: "{白|しろ}",
      penColor: "#f8fafc",
      brushColor: "#f1f5f9",
      bleedColor: "rgba(248, 250, 252, 0.18)",
      dryColor: "rgba(248, 250, 252, 0.45)",
      swatch: "#f8fafc",
      isLight: true
    }
  ]);
  // 黒板専用チョークパレット（7色：パステル調で深緑の黒板に映える色／スマホ軽量化のため虹色除外）
  const FREE_CHALK_COLOR_OPTIONS = [
    { id: "white", labelTpl: "{白|しろ}", swatch: "#f4f6f4", isLight: true },
    { id: "yellow", labelTpl: "{黄|き}いろ", swatch: "#fef08a", isLight: true },
    { id: "pink", labelTpl: "ピンク", swatch: "#fda4af", isLight: true },
    { id: "sky", labelTpl: "{水色|みずいろ}", swatch: "#7dd3fc", isLight: true },
    { id: "mint", labelTpl: "{黄緑|きみどり}", swatch: "#86efac", isLight: true },
    { id: "orange", labelTpl: "オレンジ", swatch: "#fdba74", isLight: true },
    { id: "crimson", labelTpl: "{赤|あか}", swatch: "#fca5a5", isLight: true }
  ];
  const VALID_PEN_COLOR_IDS = Array.from(new Set(
    PEN_COLOR_OPTIONS.map((o) => o.id)
      .concat(FREE_PEN_COLOR_OPTIONS.map((o) => o.id))
      .concat(FREE_CHALK_COLOR_OPTIONS.map((o) => o.id))
  ));

  const VALID_FREE_PEN_EFFECT_IDS = VALID_PEN_EFFECT_IDS.concat(["chalk"]);

  function normalizePenEffect(id) {
    return VALID_PEN_EFFECT_IDS.includes(id) ? id : "none";
  }

  function normalizeFreePenEffect(id) {
    return VALID_FREE_PEN_EFFECT_IDS.includes(id) ? id : "none";
  }

  function normalizePenColor(id) {
    return VALID_PEN_COLOR_IDS.includes(id) ? id : "ink";
  }

  const VOLUME_LEVEL_MIN = 1;

  const VOLUME_LEVEL_MAX = 5;

  const VOLUME_LEVEL_DEFAULT = 3;

  // 5段階の聴感音量倍率（1=最小・低音量、3=標準1.0、5=最大）※最小値は無音(0)にしない
  const VOLUME_LEVEL_SCALES = [0.24, 0.48, 1.0, 1.38, 1.78];

  const STUDY_TIME_STORAGE_KEY = "kanji_quest_g4_study_time_v1";

  const READING_STORAGE_KEY = "kanji_quest_g4_reading_v1";

  const READING_MODE_STORAGE_KEY = "kanji_quest_g4_reading_mode_v1";

  const COMBO_STORAGE_KEY = "kanji_quest_g4_combo_v1";

  const COMBO_RECENT_WINDOW = 30; // 過去30問以内に同じ漢字が出題された場合はコンボ加算を抑止

  const SHEET_SYNC_STORAGE_KEY = "kanji_quest_g4_sheet_sync_v1";

  const PARENT_AUTH_STORAGE_KEY = "kanji_quest_g4_parent_auth_v1";

  const MISTAKE_STORAGE_KEY = "kanji_quest_g4_mistakes_v1"; // 旧キー（自動移行用）

  const HW_LOG_STORAGE_KEY = "kanji_quest_g4_hw_logs_v1";

  const HW_LOG_PREFS_KEY = "kanji_quest_g4_hw_log_prefs_v1";

  const HW_LOG_ALLOWED_MAX = [0, 50, 100, 200, 500, 1000];

  const HW_LOG_DEFAULT_MAX = 200;

  const HW_LOG_ALLOWED_RETENTION = [0, 7, 30, 90, 180, 365];

  const HW_ESTIMATED_BYTES_PER_ITEM = 1536; // 1問（約2文字・SVGベクター座標）あたりの容量目安（約1.5KB）

  const STORAGE_QUOTA_BYTES = 5 * 1024 * 1024; // ブラウザlocalStorageの目安上限（5MB）

  // 保護者向け：Googleスプレッドシート受信＆暗証番号再設定メール送信用 Google Apps Script テンプレートコード
  const GAS_TEMPLATE_CODE = [
    "// 漢字クエスト 学習きろく受信＆暗証番号再設定メール送信用 Google Apps Script",
    "// 使い方：Googleスプレッドシートの「拡張機能」→「Apps Script」に貼り付けて保存し、",
    "// 「デプロイ」→「新しいデプロイ」→「ウェブアプリ」（アクセスできるユーザー：全員）で公開してください。",
    "function doPost(e) {",
    '  var data = JSON.parse((e && e.postData && e.postData.contents) ? e.postData.contents : "{}");',
    '  if (data.action === "sendPinReset" && data.email && data.code) {',
    "    MailApp.sendEmail(",
    "      String(data.email),",
    '      "【漢字クエスト】保護者用 暗証番号の再設定コード",',
    '      "暗証番号の再設定コードは「" + data.code + "」です。\\nアプリの画面に入力して、新しい4桁の暗証番号を設定してください。"',
    "    );",
    "    return ContentService.createTextOutput(JSON.stringify({ ok: true }))",
    "      .setMimeType(ContentService.MimeType.JSON);",
    "  }",
    "  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();",
    "  if (sheet.getLastRow() === 0) {",
    "    sheet.appendRow([",
    '      "送信日時", "種別", "学年", "コース",',
    '      "今回といた問題数", "今回せいかい数", "今回の学習時間(分)",',
    '      "累計クリア漢字数", "今日の学習(分)", "今日の問題数",',
    '      "トータル学習(分)", "トータル問題数"',
    "    ]);",
    "  }",
    "  sheet.appendRow([",
    '    data.sentAt || Utilities.formatDate(new Date(), "Asia/Tokyo", "yyyy/MM/dd HH:mm"),',
    '    data.eventLabel || "学習きろく",',
    '    data.grade || "小4",',
    '    data.courseLabel || "",',
    "    data.sessionSolved || 0,",
    "    data.sessionCorrect || 0,",
    "    data.sessionMin || 0,",
    "    data.masteredKanjiCount || 0,",
    "    data.todayMin || 0,",
    "    data.todaySolved || 0,",
    "    data.totalMin || 0,",
    "    data.totalSolved || 0",
    "  ]);",
    "  return ContentService.createTextOutput(JSON.stringify({ ok: true }))",
    "    .setMimeType(ContentService.MimeType.JSON);",
    "}"
  ].join("\n");

  // 学習分析グラフ用のコース定義（色・学年連動ラベル）
  const STUDY_COURSE_META = [
    { key: "general", labelTpl: "✏️ {基本|きほん}の{熟語|じゅくご}", color: "#1f8a70" },
    { key: "prefecture", labelTpl: "🗾 {都道府県|とどうふけん}・{地名|ちめい}", color: "#3b5bdb" },
    { key: "special", labelTpl: "🏛️ {歴史|れきし}・{社会|しゃかい}・{言葉|ことば}", color: "#7c3aed" },
    { key: "review", labelTpl: "🔥 にがて{復習|ふくしゅう}", color: "#df5744" },
    { key: "all", labelTpl: "📘 {全|ぜん}{問題|もんだい}ミックス", color: "#f59e0b" },
    { key: "practice", labelTpl: "✍️ {漢字|かんじ}を{練習|れんしゅう}", color: "#8b5cf6" },
    { key: "reading", labelTpl: "📖 {読|よ}みクイズ", color: "#0ea5e9" },
    { key: "tracing", labelTpl: "✨ なぞり{練習|れんしゅう}", color: "#2563eb" }
  ];

  // 文部科学省 学習指導要領（平成29年告示・2020年度全面実施）学年別漢字配当表 全1,026字
  // 今後の学年変更に備え、学習中レベルの「1学年下」までの漢字に合わせてUI表記を自動変換するために使用
  const ELEMENTARY_KANJI_BY_GRADE = {
    1: "一右雨円王音下火花貝学気九休玉金空月犬見五口校左三山子四糸字耳七車手十出女小上森人水正生青夕石赤千川先早草足村大男竹中虫町天田土二日入年白八百文木本名目立力林六",
    2: "引羽雲園遠何科夏家歌画回会海絵外角楽活間丸岩顔汽記帰弓牛魚京強教近兄形計元言原戸古午後語工公広交光考行高黄合谷国黒今才細作算止市矢姉思紙寺自時室社弱首秋週春書少場色食心新親図数西声星晴切雪船線前組走多太体台地池知茶昼長鳥朝直通弟店点電刀冬当東答頭同道読内南肉馬売買麦半番父風分聞米歩母方北毎妹万明鳴毛門夜野友用曜来里理話",
    3: "悪安暗医委意育員院飲運泳駅央横屋温化荷界開階寒感漢館岸起期客究急級宮球去橋業曲局銀区苦具君係軽血決研県庫湖向幸港号根祭皿仕死使始指歯詩次事持式実写者主守取酒受州拾終習集住重宿所暑助昭消商章勝乗植申身神真深進世整昔全相送想息速族他打対待代第題炭短談着注柱丁帳調追定庭笛鉄転都度投豆島湯登等動童農波配倍箱畑発反坂板皮悲美鼻筆氷表秒病品負部服福物平返勉放味命面問役薬由油有遊予羊洋葉陽様落流旅両緑礼列練路和",
    4: "愛案以衣位茨印英栄媛塩岡億加果貨課芽賀改械害街各覚潟完官管関観願岐希季旗器機議求泣給挙漁共協鏡競極熊訓軍郡群径景芸欠結建健験固功好香候康佐差菜最埼材崎昨札刷察参産散残氏司試児治滋辞鹿失借種周祝順初松笑唱焼照城縄臣信井成省清静席積折節説浅戦選然争倉巣束側続卒孫帯隊達単置仲沖兆低底的典伝徒努灯働特徳栃奈梨熱念敗梅博阪飯飛必票標不夫付府阜富副兵別辺変便包法望牧末満未民無約勇要養浴利陸良料量輪類令冷例連老労録",
    5: "圧囲移因永営衛易益液演応往桜可仮価河過快解格確額刊幹慣眼紀基寄規喜技義逆久旧救居許境均禁句型経潔件険検限現減故個護効厚耕航鉱構興講告混査再災妻採際在財罪殺雑酸賛士支史志枝師資飼示似識質舎謝授修述術準序招証象賞条状常情織職制性政勢精製税責績接設絶祖素総造像増則測属率損貸態団断築貯張停提程適統堂銅導得毒独任燃能破犯判版比肥非費備評貧布婦武復複仏粉編弁保墓報豊防貿暴脈務夢迷綿輸余容略留領歴",
    6: "胃異遺域宇映延沿恩我灰拡革閣割株干巻看簡危机揮貴疑吸供胸郷勤筋系敬警劇激穴券絹権憲源厳己呼誤后孝皇紅降鋼刻穀骨困砂座済裁策冊蚕至私姿視詞誌磁射捨尺若樹収宗就衆従縦縮熟純処署諸除承将傷障蒸針仁垂推寸盛聖誠舌宣専泉洗染銭善奏窓創装層操蔵臓存尊退宅担探誕段暖値宙忠著庁頂腸潮賃痛敵展討党糖届難乳認納脳派拝背肺俳班晩否批秘俵腹奮並陛閉片補暮宝訪亡忘棒枚幕密盟模訳郵優預幼欲翌乱卵覧裏律臨朗論"
  };

  const KANJI_GRADE_MAP = new Map();

  Object.entries(ELEMENTARY_KANJI_BY_GRADE).forEach(([gStr, chars]) => {
    const gNum = Number(gStr);
    for (const ch of chars) KANJI_GRADE_MAP.set(ch, gNum);
  });

  const KANJI_CHAR_TEST_RE = /[\u3400-\u4DBF\u4E00-\u9FFF\u3005]/;

  function getKanjiGrade(ch) {
    return KANJI_GRADE_MAP.get(ch) || 7; // 小学校配当外は7（中学校以上）
  }

  // テンプレート中の {漢字表記|かな} を「学習中レベルの1学年下（studyGrade - 1）」までの漢字へ自動変換
  function formatForGrade(template, studyGrade) {
    const g = typeof studyGrade === "number" ? studyGrade : state.studyGrade;
    const allowedGrade = Math.max(0, g - 1);
    return String(template).replace(/\{([^|{}]+)\|([^{}]+)\}/g, (_, word, kana) => {
      for (const ch of word) {
        if (KANJI_CHAR_TEST_RE.test(ch) && getKanjiGrade(ch) > allowedGrade) {
          return kana;
        }
      }
      return word;
    });
  }

  // 学年別問題集パックの統合（questions_g1.js〜questions_g6.js を統一形式で読み込み）
  const GRADE_PACKS = {};
  const RAW_GRADE_DATA = Object.assign({}, window.KANJI_QUEST_GRADE_DATA || {});
  if (!RAW_GRADE_DATA[4] && window.KANJI_QUEST_DATA) {
    RAW_GRADE_DATA[4] = {
      grade: 4,
      kanjiList: window.KANJI_QUEST_DATA.grade4Kanji,
      questions: window.KANJI_QUEST_DATA.questions,
      subCourse: {
        key: "prefecture",
        labelTpl: "🗾 {都道府県|とどうふけん}・{地名|ちめい}",
        plainLabel: "都道府県・地名",
        tagTpl: "🗾 {都道府県|とどうふけん}・{地名|ちめい}"
      }
    };
  }
  Object.entries(RAW_GRADE_DATA).forEach(([gKey, rawPack]) => {
    const gNum = Number(gKey);
    if (!Number.isInteger(gNum) || gNum < 1 || gNum > 6 || !rawPack || !Array.isArray(rawPack.questions) || !Array.isArray(rawPack.kanjiList)) {
      return;
    }
    const sub = rawPack.subCourse && typeof rawPack.subCourse === "object"
      ? rawPack.subCourse
      : {
          key: "special",
          labelTpl: "🏛️ {歴史|れきし}・{社会|しゃかい}・{言葉|ことば}",
          plainLabel: "歴史・社会・言葉",
          tagTpl: "🏛️ {歴史|れきし}・{社会|しゃかい}・{言葉|ことば}"
        };
    GRADE_PACKS[gNum] = {
      grade: gNum,
      kanjiList: rawPack.kanjiList.slice(),
      kanjiSet: new Set(rawPack.kanjiList),
      questions: rawPack.questions.slice(),
      questionIdSet: new Set(rawPack.questions.map((q) => q.id)),
      subCourse: {
        key: sub.key || "special",
        labelTpl: sub.labelTpl || "🏛️ {歴史|れきし}・{社会|しゃかい}・{言葉|ことば}",
        plainLabel: sub.plainLabel || "歴史・社会・言葉",
        tagTpl: sub.tagTpl || sub.labelTpl || "🏛️ {歴史|れきし}・{社会|しゃかい}・{言葉|ことば}"
      }
    };
  });

  // 全学年対応用カタログ（GRADE_PACKS に存在する学年を自動で選択可能にする）
  const GRADE_CATALOG = [
    { grade: 1, kanjiCount: 80 },
    { grade: 2, kanjiCount: 160 },
    { grade: 3, kanjiCount: 200 },
    { grade: 4, kanjiCount: 202 },
    { grade: 5, kanjiCount: 193 },
    { grade: 6, kanjiCount: 191 }
  ].map((item) => {
    const pack = GRADE_PACKS[item.grade];
    return {
      grade: item.grade,
      kanjiCount: pack ? pack.kanjiList.length : item.kanjiCount,
      available: Boolean(pack),
      questionCount: pack ? pack.questions.length : 0
    };
  });

  const ALL_QUESTIONS = Object.values(GRADE_PACKS).flatMap((p) => p.questions);

  const QUESTION_MAP = new Map(ALL_QUESTIONS.map((q) => [q.id, q]));

  const ALL_GRADE_KANJI_SET = new Set(Object.values(GRADE_PACKS).flatMap((p) => p.kanjiList));

  const ALL_ANSWER_CHARS = Array.from(
    new Set([...ALL_GRADE_KANJI_SET, ...ALL_QUESTIONS.flatMap((q) => Array.from(q.kanji))])
  );

  function getActiveGradePack() {
    return GRADE_PACKS[state.studyGrade] || GRADE_PACKS[4];
  }

  function getAvailableGradePacks() {
    return Object.values(GRADE_PACKS).sort((a, b) => a.grade - b.grade);
  }

  function getQuestionGrade(qId) {
    for (const pack of Object.values(GRADE_PACKS)) {
      if (pack.questionIdSet.has(qId)) return pack.grade;
    }
    return 4;
  }

  function getSheetGrade(sheet) {
    if (sheet && typeof sheet.grade === "number" && GRADE_PACKS[sheet.grade]) {
      return sheet.grade;
    }
    if (sheet && Array.isArray(sheet.questionIds) && sheet.questionIds.length > 0) {
      return getQuestionGrade(sheet.questionIds[0]);
    }
    return 4;
  }

  function isSubCourseQuestion(q, pack) {
    const p = pack || getActiveGradePack();
    return Boolean(q && p && q.category === p.subCourse.key);
  }

  function getActiveIdCount(idSet) {
    const activeIds = getActiveGradePack().questionIdSet;
    let cnt = 0;
    idSet.forEach((id) => {
      if (activeIds.has(id)) cnt += 1;
    });
    return cnt;
  }

  function getActiveHandwritingHistory() {
    const pack = getActiveGradePack();
    const activeIds = pack.questionIdSet;
    return KQ.hwLog.history.filter((e) => {
      if (!e) return false;
      if (e.source === "tracing") {
        return e.grade === pack.grade || pack.kanjiSet.has(e.kanji);
      }
      if (e.source === "legacy") {
        return e.grade === pack.grade || Array.from(e.kanji || "").some((ch) => pack.kanjiSet.has(ch));
      }
      return activeIds.has(e.questionId);
    });
  }

  // 永続化する学習記録（一度解いた問題・にがて・過去のにがて履歴・まだ習っていない・漢字ごとのにがて度）
  const progress = {
    solvedIds: new Set(),
    reviewIds: new Set(),
    pastReviewIds: new Set(), // 1度でも「にがて」になった問題ID（クリア済み問題も出すON時の過去のにがて復習用）
    unlearnedIds: new Set(),
    kanjiWeakness: {} // { "漢字": 回数 }
  };

  // 保護者向け：手書きデータ保存件数上限＆保存期間（自動削除）設定（0 = 保存しない、標準 = 200件）
  const hwLogPrefs = {
    maxItems: HW_LOG_DEFAULT_MAX,
    retentionDays: 0 // 0 = 無期限（期間では削除しない）
  };

  // 永続化するA4プリント問題集の履歴（問題集Noで管理）
  const sheetStore = {
    nextSeq: 1,
    sheets: [] // { no, createdAt, sourceLabel, questionIds }
  };

  // 永続化する読みクイズの学習記録（読み専用のクリア・にがて）
  const readingProgress = {
    solvedIds: new Set(),
    reviewIds: new Set()
  };

  // 永続化する学習時間・といた問題数ログ（日別・時間帯別・コース別・セッション履歴）
  const studyLog = {
    version: 2,
    totalSec: 0,
    daily: {}, // { "YYYY-MM-DD": seconds }
    byHour: Array(24).fill(0), // 0時〜23時ごとの累計秒数
    byCourse: { general: 0, prefecture: 0, special: 0, review: 0, all: 0, practice: 0, reading: 0, tracing: 0 },
    totalSolved: 0,
    dailySolved: {}, // { "YYYY-MM-DD": solvedQuestions }
    byHourSolved: Array(24).fill(0), // 0時〜23時ごとの解いた問題数
    byCourseSolved: { general: 0, prefecture: 0, special: 0, review: 0, all: 0, practice: 0, reading: 0, tracing: 0 },
    sessions: [] // 最新順 [{ date, month, startAt, hour, course, sec, solved }]
  };

  // 永続化する連続コンボ記録（1回の問題数・コース・学年をまたいで継続＋過去30問の重複抑止履歴）
  const comboStore = {
    currentCombo: 0,
    bestCombo: 0,
    recentKanji: [] // 解答済み直近最大30問の熟語（古い順→末尾が最新）
  };

  // 学習時間常時カウント用トラッカー（問題画面・練習・こたえあわせ表示中は常にカウント）
  const studyTracker = {
    timerId: null,
    lastTickMs: 0,
    courseKey: "general",
    sessionElapsedSec: 0,
    activeSession: null,
    unsavedSec: 0,
    windowFocused: true
  };

  // 保護者向け：Googleスプレッドシート自動連携設定
  const sheetSync = {
    url: "",
    autoSend: true,
    lastSentAt: ""
  };

  // ゲームセッション状態
  const state = {
    studyGrade: 4, // 現在の学習学年（1〜6）。トップ・メニュー・設定画面の漢字を1学年下（studyGrade - 1）までに自動調整
    homeTab: "write", // ホーム画面の選択中モードタブ（"write" | "reading" | "tracing"）
    quizMode: "write", // プレイ中のモード（"write" | "reading"）
    readingInputMode: "choice", // 読みクイズのチャレンジ方法（"choice" | "kana"）
    readingCourse: "general", // 読みクイズの出題コース（"general" | "review" | "prefecture" | "all"）
    readingIncludeSolved: false, // 読みクイズ：クリア済み問題も出す（デフォルトOFF）
    readingCount: 5, // 読みクイズの1回問題数
    readingChoices: [], // 現在の読みクイズ4択配列
    readingSelectedIndex: -1, // 選択した選択肢インデックス（0〜3）
    readingKanaInput: "", // 50音パネル入力中のひらがな文字列
    inputMode: "handwriting", // デフォルトは手書き入力（"handwriting" | "paper"）
    penStyle: "pen", // 手書きのかきごこち（"pen" | "brush"）
    penColor: "ink", // 手書きの色（基本7色＋"rainbow"）
    penEffect: "none", // 手書き入力時エフェクト（8種）
    tracingSubMode: "pick", // なぞり練習モード（"pick" | "random" | "weak" | "free"）
    tracingIncludeSolved: false, // なぞり練習：クリア済み（75%以上）の漢字も出す（デフォルトOFF）
    tracingChar: "", // なぞり練習で表示中の1文字
    tracingModelVisible: true, // お手本表示（ON時は既存の「こい」と同じ濃さ）
    tracingGridVisible: true, // 十字ガイド線表示
    tracingHintVisible: true, // 書き順番号＆次画ガイド表示
    tracingBgTheme: "default", // 自由練習の背景テーマ（6種）
    tracingFreeStep: "picker", // 自由練習ステップ（"picker" | "canvas"）
    tracingFreePenStyle: "pen", // 自由練習の筆タイプ（"pen" | "brush" | "chalk" | "crayon"）
    tracingFreeColor: "ink", // 自由練習の色
    tracingFreeWidthScale: 0.42, // 自由練習の太さ倍率（0.42 / 1.0 / 1.45）
    tracingFreeEffect: "none", // 自由練習専用のエフェクト（本編の state.penEffect とは独立）
    activeSettingsTab: "font", // 設定モーダル選択中タブ（"font" | "pen" | "effect" | "sound" | "parent"）
    settingsSingleMode: false, // ホームの筆設定フッターからの個別飛び出し表示か
    kanjiFontId: "klee", // デフォルトは手書き教科書風（Klee One）
    course: "general", // "general" | "review" | "prefecture" | "all"
    includeSolved: false, // 一度解いた問題も出題するスイッチ（デフォルトOFF）
    questionCount: 5,
    soundEnabled: true,
    sfxVolumeLevel: VOLUME_LEVEL_DEFAULT,
    pencilSoundEnabled: true,
    pencilVolumeLevel: VOLUME_LEVEL_DEFAULT,
    targetCount: 5,
    completedCount: 0, // 実際に挑戦した問題数（「まだ習っていないかも」は増えない）
    currentQuestion: null,
    reserveQueue: [], // 補充用の出題キュー
    isPracticeMode: false, // 図鑑・学習記録からのピンポイント練習中か
    practiceReturnTab: "pokedex", // 練習終了後に戻す図鑑タブ
    practiceReturnChar: null, // 練習終了後に戻す選択中漢字
    stars: 0,
    combo: 0,
    maxCombo: 0,
    lastComboSuppressed: false, // 過去30問以内の同一漢字重複によりコンボ加算が据え置きになったか
    hintOpen: false,
    hintNudgeTimer: null, // 5秒間書き始めなかった時のヒントぴくぴく用タイマー
    answered: false,
    unlearnedPreview: false, // 回答前に「まだ習っていないかも」を押して解説確認中か
    transitioning: false,
    hwPads: [], // 手書き入力モードの1文字ずつCanvasパッド一覧
    hwRecognizing: false, // 手書き文字の読み取り中フラグ
    hwAutoJudged: false, // 手書き自動判定で現在問題が記録済みか
    hwCurrentOutcome: null, // 手書き自動判定／訂正後の現在ステータス（"correct" | "retry" | null）
    hwCurrentStrokeWarn: false, // 手書き自動判定で画数違い注意が出ているか
    confirmEmptyReveal: false, // 未入力こたえあわせの2段階確認吹き出し表示中か
    confirmQuit: false, // 途中終了の2段階確認吹き出し表示中か
    results: [], // { question, outcome: "correct" | "retry" | "unlearned" }
    history: [], // 前の問題へ戻るための巻き戻しスタック
    activeModalTab: "pokedex",
    hwLogFilter: "all", // "all" | "retry" | "correct" | "stroke"
    analyticsRange: "7d", // "7d" | "14d" | "month"
    analyticsMetric: "time", // "time" | "solved"
    pokedexSort: "order", // "order"（あいうえお順） | "weak"（にがて順） | "score"（スコア順）
    pokedexMode: "write", // 漢字図鑑モードタブ（"write" | "reading" | "tracing" | "all"）
    selectedPokedexChar: null, // 漢字図鑑で単語例を表示中の漢字
    activePrintTab: "create",
    draftSheet: null, // 印刷前の仮問題集 { sourceLabel, questionIds, registeredNo }
    expandedAnswerNos: new Set(), // こたえタブで画面表示を開いている問題集No
    expandedHwHistoryKeys: new Set(), // クリアずみ・にがてタブで展開している手書き履歴キー（"tab:qId"）
    zoomQuestionId: null,
    zoomHwEntryId: null,
    zoomHwEntrySnapshot: null,
    hwClearChoiceFeedbackEl: null, // 一括削除3択モーダルからの結果表示先要素
    playHistoryGuardPushed: false, // プレイ中のブラウザバック検出用 History ガード投入済みフラグ
    parentUnlocked: false, // 設定画面の保護者向け機能ロック解除状態（モーダルを閉じると自動で再ロック）
    resultShownAt: 0 // リザルト画面表示時刻（直後の誤連打防止用）
  };

  // 保護者向け：4桁暗証番号＆再設定用メールアドレス認証状態（ハッシュのみ永続保存）
  const parentAuth = {
    pinHash: "",
    recoveryEmailHash: "",
    recoveryEmailMask: ""
  };

  const pinFlow = {
    mode: "unlock", // "unlock" | "setup1" | "setup2" | "reset1" | "reset2"
    buffer: "",
    firstPin: "",
    failCount: 0,
    lockUntilMs: 0,
    pendingCode: "",
    pendingCodeExpireMs: 0
  };

  const changePinFlow = {
    active: false,
    step: "current", // "current" | "new1" | "new2"
    buffer: "",
    firstPin: ""
  };

  function measureUtf8Bytes(str) {
    if (!str) return 0;
    try {
      if (typeof TextEncoder !== "undefined") return new TextEncoder().encode(str).length;
    } catch (_) {}
    return str.length * 2;
  }

  function formatByteSize(bytes) {
    const b = Math.max(0, Number(bytes) || 0);
    if (b < 1024) return `${Math.round(b)} B`;
    if (b < 1024 * 1024) return `約 ${Math.max(1, Math.round(b / 1024))} KB`;
    return `約 ${(b / (1024 * 1024)).toFixed(2)} MB`;
  }

  // ---------- ユーティリティ ----------
  function shuffle(array) {
    const copy = array.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDateTime(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    return `${y}/${m}/${d} ${hh}:${mm}`;
  }

  function formatJapaneseDate(date) {
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
  }

  // 画面遷移時にスクロール位置を保持せず必ず画面トップへ頭出しする
  function scrollToTop() {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    } catch (_) {
      window.scrollTo(0, 0);
    }
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
    requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
    });
  }

  // 手書き履歴の可変ストア＆DOM参照コンテナ（全モジュールで共有）
  const hwLog = { history: [], seq: 0 };
  const el = {};

  Object.assign(KQ, {
    HW,
    APP_VERSION,
    APP_UPDATED_AT,
    HW_INLINE_HISTORY_LIMIT,
    DAILY_STAMP_GOAL,
    HOME_RANK_TITLES,
    APP_CHANGELOG,
    STORAGE_KEY,
    GRADE_STORAGE_KEY,
    SHEETS_STORAGE_KEY,
    MODE_STORAGE_KEY,
    FONT_STORAGE_KEY,
    SOUND_STORAGE_KEY,
    SFX_VOLUME_STORAGE_KEY,
    PENCIL_SOUND_STORAGE_KEY,
    PENCIL_VOLUME_STORAGE_KEY,
    PEN_STYLE_STORAGE_KEY,
    PEN_COLOR_STORAGE_KEY,
    PEN_COLOR_OPTIONS,
    FREE_PEN_COLOR_OPTIONS,
    FREE_CHALK_COLOR_OPTIONS,
    PEN_EFFECT_STORAGE_KEY,
    PEN_EFFECT_OPTIONS,
    TRACING_SCORES_STORAGE_KEY,
    TRACING_GALLERY_STORAGE_KEY,
    TRACING_GALLERY_MAX,
    TRACING_BG_THEMES,
    normalizePenEffect,
    normalizeFreePenEffect,
    normalizePenColor,
    VOLUME_LEVEL_MIN,
    VOLUME_LEVEL_MAX,
    VOLUME_LEVEL_DEFAULT,
    VOLUME_LEVEL_SCALES,
    STUDY_TIME_STORAGE_KEY,
    READING_STORAGE_KEY,
    READING_MODE_STORAGE_KEY,
    COMBO_STORAGE_KEY,
    COMBO_RECENT_WINDOW,
    SHEET_SYNC_STORAGE_KEY,
    PARENT_AUTH_STORAGE_KEY,
    MISTAKE_STORAGE_KEY,
    HW_LOG_STORAGE_KEY,
    HW_LOG_PREFS_KEY,
    HW_LOG_ALLOWED_MAX,
    HW_LOG_DEFAULT_MAX,
    HW_LOG_ALLOWED_RETENTION,
    HW_ESTIMATED_BYTES_PER_ITEM,
    STORAGE_QUOTA_BYTES,
    GAS_TEMPLATE_CODE,
    STUDY_COURSE_META,
    ELEMENTARY_KANJI_BY_GRADE,
    KANJI_GRADE_MAP,
    KANJI_CHAR_TEST_RE,
    getKanjiGrade,
    formatForGrade,
    GRADE_PACKS,
    GRADE_CATALOG,
    ALL_QUESTIONS,
    QUESTION_MAP,
    ALL_GRADE_KANJI_SET,
    ALL_ANSWER_CHARS,
    getActiveGradePack,
    getAvailableGradePacks,
    getQuestionGrade,
    getSheetGrade,
    isSubCourseQuestion,
    getActiveIdCount,
    getActiveHandwritingHistory,
    progress,
    readingProgress,
    hwLogPrefs,
    sheetStore,
    studyLog,
    comboStore,
    studyTracker,
    sheetSync,
    state,
    parentAuth,
    pinFlow,
    changePinFlow,
    measureUtf8Bytes,
    formatByteSize,
    shuffle,
    escapeHtml,
    formatDateTime,
    formatJapaneseDate,
    scrollToTop,
    hwLog,
    el
  });
})();
