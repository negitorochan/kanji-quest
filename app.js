// 漢字クエスト（小4・小5・小6 熟語問題集・A4印刷対応）メインロジック
(function () {
  "use strict";

  const DATA = window.KANJI_QUEST_DATA;
  const EXTRA_GRADE_DATA = window.KANJI_QUEST_GRADE_DATA || {};
  const HW = window.KANJI_HANDWRITING;
  const APP_VERSION = "v2.5.0";
  const APP_UPDATED_AT = "2026.12.06";
  const HW_INLINE_HISTORY_LIMIT = 4; // クリアずみ・にがてタブで展開表示する手書き履歴の最大件数
  // 過去のバージョンアップ履歴（新しい順・保護者向け一般漢字表記）
  const APP_CHANGELOG = [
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
  const VOLUME_LEVEL_MIN = 1;
  const VOLUME_LEVEL_MAX = 5;
  const VOLUME_LEVEL_DEFAULT = 3;
  // 5段階の聴感音量倍率（1=最小・低音量、3=標準1.0、5=最大）※最小値は無音(0)にしない
  const VOLUME_LEVEL_SCALES = [0.24, 0.48, 1.0, 1.38, 1.78];
  const STUDY_TIME_STORAGE_KEY = "kanji_quest_g4_study_time_v1";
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
    { key: "practice", labelTpl: "✍️ {漢字|かんじ}を{練習|れんしゅう}", color: "#8b5cf6" }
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

  // 学年別問題集パックの統合（小4＋追加ロードされた小6等）
  const GRADE_PACKS = {
    4: {
      grade: 4,
      kanjiList: DATA.grade4Kanji.slice(),
      kanjiSet: new Set(DATA.grade4Kanji),
      questions: DATA.questions.slice(),
      questionIdSet: new Set(DATA.questions.map((q) => q.id)),
      subCourse: {
        key: "prefecture",
        labelTpl: "🗾 {都道府県|とどうふけん}・{地名|ちめい}",
        plainLabel: "都道府県・地名",
        tagTpl: "🗾 {都道府県|とどうふけん}・{地名|ちめい}"
      }
    }
  };
  Object.entries(EXTRA_GRADE_DATA).forEach(([gKey, rawPack]) => {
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
        if (el.settingsModal && !el.settingsModal.classList.contains("hidden")) {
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
    const activeIds = getActiveGradePack().questionIdSet;
    return handwritingHistory.filter((e) => e && activeIds.has(e.questionId));
  }

  // 永続化する学習記録（一度解いた問題・にがて・過去のにがて履歴・まだ習っていない・漢字ごとのにがて度）
  const progress = {
    solvedIds: new Set(),
    reviewIds: new Set(),
    pastReviewIds: new Set(), // 1度でも「にがて」になった問題ID（クリア済み問題も出すON時の過去のにがて復習用）
    unlearnedIds: new Set(),
    kanjiWeakness: {} // { "漢字": 回数 }
  };

  // 永続化する全手書き文字記録（正解・画数ちがい・まちがい全てを軽量SVGベクター座標で保存）
  let handwritingHistory = [];
  let hwLogSeq = 0;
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

  // 永続化する学習時間・といた問題数ログ（日別・時間帯別・コース別・セッション履歴）
  const studyLog = {
    version: 2,
    totalSec: 0,
    daily: {}, // { "YYYY-MM-DD": seconds }
    byHour: Array(24).fill(0), // 0時〜23時ごとの累計秒数
    byCourse: { general: 0, prefecture: 0, special: 0, review: 0, all: 0, practice: 0 },
    totalSolved: 0,
    dailySolved: {}, // { "YYYY-MM-DD": solvedQuestions }
    byHourSolved: Array(24).fill(0), // 0時〜23時ごとの解いた問題数
    byCourseSolved: { general: 0, prefecture: 0, special: 0, review: 0, all: 0, practice: 0 },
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
    unsavedSec: 0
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
    inputMode: "handwriting", // デフォルトは手書き入力（"handwriting" | "paper"）
    kanjiFontId: "klee", // デフォルトは手書き教科書風（Klee One）
    course: "general", // "general" | "review" | "prefecture" | "all"
    includeSolved: false, // 一度解いた問題も出題するスイッチ（デフォルトOFF）
    questionCount: 10,
    soundEnabled: true,
    sfxVolumeLevel: VOLUME_LEVEL_DEFAULT,
    pencilSoundEnabled: true,
    pencilVolumeLevel: VOLUME_LEVEL_DEFAULT,
    targetCount: 10,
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
    pokedexSort: "order", // "order"（あいうえお順） | "weak"（にがて順）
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

  // DOM参照
  const el = {
    screenStart: document.getElementById("screen-start"),
    screenPlay: document.getElementById("screen-play"),
    screenResult: document.getElementById("screen-result"),
    screenPrint: document.getElementById("screen-print"),
    brandHomeBtn: document.getElementById("brand-home-btn"),
    brandGradeTag: document.getElementById("brand-grade-tag"),
    brandSubText: document.getElementById("brand-sub-text"),
    menuToggleBtn: document.getElementById("menu-toggle-btn"),
    headerActions: document.getElementById("header-actions"),
    topPrintBtn: document.getElementById("top-print-btn"),
    manageBtn: document.getElementById("manage-btn"),
    settingsBtn: document.getElementById("settings-btn"),
    soundToggle: document.getElementById("sound-toggle"),
    soundIcon: document.getElementById("sound-icon"),
    soundStateTitle: document.getElementById("sound-state-title"),
    soundToggleLabel: document.getElementById("sound-toggle-label"),
    sfxVolumeRow: document.getElementById("sfx-volume-row"),
    sfxVolumeSlider: document.getElementById("sfx-volume-slider"),
    sfxVolumeFill: document.getElementById("sfx-volume-fill"),
    sfxVolumeThumb: document.getElementById("sfx-volume-thumb"),
    sfxVolumeLabel: document.getElementById("sfx-volume-label"),
    pencilSoundToggle: document.getElementById("pencil-sound-toggle"),
    pencilSoundIcon: document.getElementById("pencil-sound-icon"),
    pencilSoundStateTitle: document.getElementById("pencil-sound-state-title"),
    pencilSoundToggleLabel: document.getElementById("pencil-sound-toggle-label"),
    pencilVolumeRow: document.getElementById("pencil-volume-row"),
    pencilVolumeSlider: document.getElementById("pencil-volume-slider"),
    pencilVolumeFill: document.getElementById("pencil-volume-fill"),
    pencilVolumeThumb: document.getElementById("pencil-volume-thumb"),
    pencilVolumeLabel: document.getElementById("pencil-volume-label"),
    volumeStepDots: document.querySelectorAll(".vol-step-dot"),
    homeBtn: document.getElementById("home-btn"),
    dashPokedexButtons: document.querySelectorAll("[data-open-pokedex]"),

    dashKanjiCount: document.getElementById("dash-kanji-count"),
    dashKanjiTotal: document.getElementById("dash-kanji-total"),
    dashTitle: document.getElementById("dash-title"),
    dashMasteryLabel: document.getElementById("dash-mastery-label"),
    dashKanjiBar: document.getElementById("dash-kanji-bar"),
    statRemain: document.getElementById("stat-remain"),
    statSolved: document.getElementById("stat-solved"),
    statReview: document.getElementById("stat-review"),
    statUnlearned: document.getElementById("stat-unlearned"),
    dashAnalyticsBtn: document.getElementById("dash-analytics-btn"),
    statTimeToday: document.getElementById("stat-time-today"),
    statTimeMonth: document.getElementById("stat-time-month"),
    statTimeTotal: document.getElementById("stat-time-total"),
    statSolvedToday: document.getElementById("stat-solved-today"),
    statSolvedMonth: document.getElementById("stat-solved-month"),
    statSolvedTotal: document.getElementById("stat-solved-total"),
    statComboCurrent: document.getElementById("stat-combo-current"),
    statComboBest: document.getElementById("stat-combo-best"),

    modeButtons: document.querySelectorAll(".mode-option"),
    includeSolvedSwitch: document.getElementById("include-solved-switch"),
    courseButtons: document.querySelectorAll(".course-option"),
    courseTitleSub: document.getElementById("course-title-sub"),
    courseMetaAll: document.getElementById("course-meta-all"),
    courseMetaGeneral: document.getElementById("course-meta-general"),
    courseMetaPrefecture: document.getElementById("course-meta-prefecture"),
    courseMetaReview: document.getElementById("course-meta-review"),
    countButtons: document.querySelectorAll(".count-option"),
    startEmptyNotice: document.getElementById("start-empty-notice"),
    startBtn: document.getElementById("start-btn"),
    openPrintModeBtn: document.getElementById("open-print-mode-btn"),

    hudCourseBadge: document.getElementById("hud-course-badge"),
    hudProgressText: document.getElementById("hud-progress-text"),
    hudTimer: document.getElementById("hud-timer"),
    hudCombo: document.getElementById("hud-combo"),
    hudStars: document.getElementById("hud-stars"),
    progressWrap: document.getElementById("progress-bar-wrap"),
    progressFill: document.getElementById("progress-fill"),

    stageCard: document.getElementById("stage-card"),
    questionTag: document.getElementById("question-tag"),
    hintBtn: document.getElementById("hint-btn"),
    hintBox: document.getElementById("hint-box"),
    hintText: document.getElementById("hint-text"),
    hintCloseBtn: document.getElementById("hint-close-btn"),
    questionSentence: document.getElementById("question-sentence"),
    handwritingArea: document.getElementById("handwriting-area"),
    hwPadsGrid: document.getElementById("hw-pads-grid"),
    hwClearAllBtn: document.getElementById("hw-clear-all-btn"),
    beforeAnswerActions: document.getElementById("before-answer-actions"),
    prevQuestionBtn: document.getElementById("prev-question-btn"),
    prevQuestionBtnLabel: document.getElementById("prev-question-btn-label"),
    revealBtn: document.getElementById("reveal-btn"),
    revealBtnLabel: document.getElementById("reveal-btn-label"),
    revealConfirmBubble: document.getElementById("reveal-confirm-bubble"),
    revealConfirmText: document.getElementById("reveal-confirm-text"),
    unlearnedBeforeBtn: document.getElementById("unlearned-before-btn"),
    answerPanel: document.getElementById("answer-panel"),
    answerBadge: document.getElementById("answer-badge"),
    answerReading: document.getElementById("answer-reading"),
    hwVerdictBar: document.getElementById("hw-verdict-bar"),
    hwVerdictIcon: document.getElementById("hw-verdict-icon"),
    hwVerdictTitle: document.getElementById("hw-verdict-title"),
    hwVerdictSub: document.getElementById("hw-verdict-sub"),
    hwEngineBadge: document.getElementById("hw-engine-badge"),
    hwCompareGrid: document.getElementById("hw-compare-grid"),
    kanjiGrid: document.getElementById("kanji-grid"),
    answerFullSentence: document.getElementById("answer-full-sentence"),
    answerNote: document.getElementById("answer-note"),
    judgeHwAuto: document.getElementById("judge-hw-auto"),
    hwAutoStatusMsg: document.getElementById("hw-auto-status-msg"),
    btnHwNext: document.getElementById("btn-hw-next"),
    btnHwNextLabel: document.getElementById("btn-hw-next-label"),
    btnHwOverrideCorrect: document.getElementById("btn-hw-override-correct"),
    btnHwOverrideRetry: document.getElementById("btn-hw-override-retry"),
    btnHwRewrite: document.getElementById("btn-hw-rewrite"),
    btnHwUnlearned: document.getElementById("btn-hw-unlearned"),
    judgeNormal: document.getElementById("judge-normal"),
    judgePrompt: document.getElementById("judge-prompt"),
    judgeUnlearnedDone: document.getElementById("judge-unlearned-done"),
    btnCorrect: document.getElementById("btn-correct"),
    btnRetry: document.getElementById("btn-retry"),
    btnUnlearnedAfter: document.getElementById("btn-unlearned-after"),
    btnNextAfterUnlearned: document.getElementById("btn-next-after-unlearned"),
    btnNextUnlearnedLabel: document.getElementById("btn-next-unlearned-label"),
    quitStudyBtn: document.getElementById("quit-study-btn"),
    quitConfirmBubble: document.getElementById("quit-confirm-bubble"),

    resultKicker: document.getElementById("result-kicker"),
    resultRank: document.getElementById("result-rank"),
    resultStarsDisplay: document.getElementById("result-stars-display"),
    resultSummary: document.getElementById("result-summary"),
    metricScore: document.getElementById("metric-score"),
    metricCombo: document.getElementById("metric-combo"),
    metricStars: document.getElementById("metric-stars"),
    resultList: document.getElementById("result-list"),
    reviewMissedBtn: document.getElementById("review-missed-btn"),
    missedCount: document.getElementById("missed-count"),
    backTitleBtn: document.getElementById("back-title-btn"),

    // A4プリント画面
    printTabButtons: document.querySelectorAll(".print-tab-btn"),
    printPaneCreate: document.getElementById("print-pane-create"),
    printPaneLookup: document.getElementById("print-pane-lookup"),
    printSourceSelect: document.getElementById("print-source-select"),
    printOptSub: document.getElementById("print-opt-sub"),
    printOptAll: document.getElementById("print-opt-all"),
    printCountSelect: document.getElementById("print-count-select"),
    printCreateNotice: document.getElementById("print-create-notice"),
    generatePrintBtn: document.getElementById("generate-print-btn"),
    generatedSheetPanel: document.getElementById("generated-sheet-panel"),
    genSheetNo: document.getElementById("gen-sheet-no"),
    genSheetMeta: document.getElementById("gen-sheet-meta"),
    printQuestionsBtn: document.getElementById("print-questions-btn"),
    genSheetPreview: document.getElementById("gen-sheet-preview"),
    printHistoryList: document.getElementById("print-history-list"),
    printBackHomeBtn: document.getElementById("print-back-home-btn"),
    printSheetArea: document.getElementById("print-sheet-area"),

    // 設定モーダル（見本漢字フォント選択・効果音・保護者向け機能グループ）
    settingsModal: document.getElementById("settings-modal"),
    settingsBody: document.getElementById("settings-body"),
    settingsCloseBtn: document.getElementById("settings-close-btn"),
    fontOptionList: document.getElementById("font-option-list"),
    parentLockPill: document.getElementById("parent-lock-pill"),
    parentGateBox: document.getElementById("parent-gate-box"),
    parentGateOpenBtn: document.getElementById("parent-gate-open-btn"),
    parentPinPanel: document.getElementById("parent-pin-panel"),
    parentPinTitle: document.getElementById("parent-pin-title"),
    parentPinSub: document.getElementById("parent-pin-sub"),
    parentPinDots: document.getElementById("parent-pin-dots"),
    parentPinKeypad: document.getElementById("parent-pin-keypad"),
    parentPinMsg: document.getElementById("parent-pin-msg"),
    parentPinForgotBtn: document.getElementById("parent-pin-forgot-btn"),
    parentPinCancelBtn: document.getElementById("parent-pin-cancel-btn"),
    parentRecoveryBox: document.getElementById("parent-recovery-box"),
    parentRecoveryHint: document.getElementById("parent-recovery-hint"),
    parentRecoveryStartBtn: document.getElementById("parent-recovery-start-btn"),
    parentRecoveryVerifyCodeBtn: document.getElementById("parent-recovery-verify-code-btn"),
    parentRecoveryMsg: document.getElementById("parent-recovery-msg"),
    parentRecoveryBackBtn: document.getElementById("parent-recovery-back-btn"),
    parentZoneContent: document.getElementById("parent-zone-content"),
    parentAccItems: document.querySelectorAll(".parent-acc-item"),
    parentAccToggles: document.querySelectorAll("[data-parent-acc-toggle]"),
    parentGateLockBtn: document.getElementById("parent-gate-lock-btn"),
    parentAuthPill: document.getElementById("parent-auth-pill"),
    parentRecoveryEmailStatus: document.getElementById("parent-recovery-email-status"),
    parentPinChangeBtn: document.getElementById("parent-pin-change-btn"),
    parentEmailSetBtn: document.getElementById("parent-email-set-btn"),
    parentPinChangePanel: document.getElementById("parent-pin-change-panel"),
    parentChangeTitle: document.getElementById("parent-change-title"),
    parentChangeDots: document.getElementById("parent-change-dots"),
    parentChangeKeypad: document.getElementById("parent-change-keypad"),
    parentChangeCancelBtn: document.getElementById("parent-change-cancel-btn"),
    parentAuthMsg: document.getElementById("parent-auth-msg"),
    parentResetMsg: document.getElementById("parent-reset-msg"),
    pwaStatusPill: document.getElementById("pwa-status-pill"),
    pwaGuideText: document.getElementById("pwa-guide-text"),
    backupExportBtn: document.getElementById("backup-export-btn"),
    backupImportBtn: document.getElementById("backup-import-btn"),
    backupCopyCodeBtn: document.getElementById("backup-copy-code-btn"),
    backupPasteCodeBtn: document.getElementById("backup-paste-code-btn"),
    backupStatusMsg: document.getElementById("backup-status-msg"),
    sheetSyncStatusPill: document.getElementById("sheet-sync-status-pill"),
    sheetAutoToggle: document.getElementById("sheet-auto-toggle"),
    sheetAutoLabel: document.getElementById("sheet-auto-label"),
    sheetSetUrlBtn: document.getElementById("sheet-set-url-btn"),
    sheetSendNowBtn: document.getElementById("sheet-send-now-btn"),
    sheetCopyGasBtn: document.getElementById("sheet-copy-gas-btn"),
    sheetHelpBox: document.getElementById("sheet-help-box"),
    sheetSyncMsg: document.getElementById("sheet-sync-msg"),
    hwLogStatusPill: document.getElementById("hw-log-status-pill"),
    hwStorageDetail: document.getElementById("hw-storage-detail"),
    hwStoragePct: document.getElementById("hw-storage-pct"),
    hwStorageBar: document.getElementById("hw-storage-bar"),
    hwStorageEstimate: document.getElementById("hw-storage-estimate"),
    hwMaxItemsSelect: document.getElementById("hw-max-items-select"),
    hwRetentionDaysSelect: document.getElementById("hw-retention-days-select"),
    hwLogPruneBtn: document.getElementById("hw-log-prune-btn"),
    hwLogClearAllBtn: document.getElementById("hw-log-clear-all-btn"),
    hwLogSettingsMsg: document.getElementById("hw-log-settings-msg"),

    // 学年変更モーダル
    gradeSwitchBtn: document.getElementById("grade-switch-btn"),
    gradeSwitchLabel: document.getElementById("grade-switch-label"),
    gradeModal: document.getElementById("grade-modal"),
    gradeCloseBtn: document.getElementById("grade-close-btn"),
    gradeOptionGrid: document.getElementById("grade-option-grid"),
    gradeSoonNotice: document.getElementById("grade-soon-notice"),

    // 漢字拡大モーダル
    zoomModal: document.getElementById("zoom-modal"),
    zoomCloseBtn: document.getElementById("zoom-close-btn"),
    zoomReading: document.getElementById("zoom-reading"),
    zoomKanjiGrid: document.getElementById("zoom-kanji-grid"),
    zoomSentence: document.getElementById("zoom-sentence"),
    zoomNote: document.getElementById("zoom-note"),
    zoomWeakBtn: document.getElementById("zoom-weak-btn"),

    // 図鑑・管理モーダル
    manageModal: document.getElementById("manage-modal"),
    modalCloseBtn: document.getElementById("modal-close-btn"),
    tabButtons: document.querySelectorAll(".tab-btn"),
    tabPokedexBtn: document.getElementById("tab-pokedex-btn"),
    tabCountUnlearned: document.getElementById("tab-count-unlearned"),
    tabCountReview: document.getElementById("tab-count-review"),
    tabCountMistakes: document.getElementById("tab-count-mistakes"),
    tabCountSolved: document.getElementById("tab-count-solved"),
    modalBody: document.getElementById("modal-body"),
    restoreUnlearnedAllBtn: document.getElementById("restore-unlearned-all-btn"),
    resetStudyTimeBtn: document.getElementById("reset-study-time-btn"),
    resetMistakesBtn: document.getElementById("reset-mistakes-btn"),
    resetAllBtn: document.getElementById("reset-all-btn"),

    // 手書き結果拡大モーダル
    hwZoomModal: document.getElementById("hw-zoom-modal"),
    hwZoomCloseBtn: document.getElementById("hw-zoom-close-btn"),
    hwZoomOutcome: document.getElementById("hw-zoom-outcome"),
    hwZoomDate: document.getElementById("hw-zoom-date"),
    hwZoomReading: document.getElementById("hw-zoom-reading"),
    hwZoomSentence: document.getElementById("hw-zoom-sentence"),
    hwZoomCompare: document.getElementById("hw-zoom-compare"),
    hwZoomNote: document.getElementById("hw-zoom-note"),
    hwZoomPracticeBtn: document.getElementById("hw-zoom-practice-btn"),
    hwZoomProtectBtn: document.getElementById("hw-zoom-protect-btn"),
    hwZoomDeleteBtn: document.getElementById("hw-zoom-delete-btn"),

    // 手書き記録の一括削除3択モーダル（保護データあり時）
    hwClearChoiceModal: document.getElementById("hw-clear-choice-modal"),
    hwClearChoiceCloseBtn: document.getElementById("hw-clear-choice-close-btn"),
    hwClearChoiceDesc: document.getElementById("hw-clear-choice-desc"),
    hwClearKeepProtectedBtn: document.getElementById("hw-clear-keep-protected-btn"),
    hwClearIncludeProtectedBtn: document.getElementById("hw-clear-include-protected-btn"),
    hwClearChoiceCancelBtn: document.getElementById("hw-clear-choice-cancel-btn"),

    // アップデート履歴モーダル
    changelogModal: document.getElementById("changelog-modal"),
    changelogCloseBtn: document.getElementById("changelog-close-btn"),
    changelogList: document.getElementById("changelog-list"),
    changelogCurrentVersion: document.getElementById("changelog-current-version"),
    changelogReloadBtn: document.getElementById("changelog-reload-btn"),

    // バージョン表記＆最新更新ボタン
    appVersionTop: document.getElementById("app-version-top"),
    appVersionSettings: document.getElementById("app-version-settings"),
    appReloadBtn: document.getElementById("app-reload-btn"),

    confettiCanvas: document.getElementById("confetti-canvas")
  };

  // ---------- 学習進捗・プリント履歴の保存・読み込み ----------
  function loadStorage() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const valid = (arr) => (Array.isArray(arr) ? arr.filter((id) => QUESTION_MAP.has(id)) : []);
        progress.solvedIds = new Set(valid(parsed.solvedIds));
        progress.reviewIds = new Set(valid(parsed.reviewIds));
        progress.unlearnedIds = new Set(valid(parsed.unlearnedIds));
        if (parsed.kanjiWeakness && typeof parsed.kanjiWeakness === "object") {
          const cleanWeak = {};
          Object.entries(parsed.kanjiWeakness).forEach(([ch, val]) => {
            if (ALL_GRADE_KANJI_SET.has(ch) && typeof val === "number" && val > 0) {
              cleanWeak[ch] = Math.floor(val);
            }
          });
          progress.kanjiWeakness = cleanWeak;
        }
        // 過去のにがて履歴を復元（旧データからの移行時は現在のにがて＋にがて度>0の漢字を含むクリア済み問題を補完）
        if (Array.isArray(parsed.pastReviewIds)) {
          progress.pastReviewIds = new Set(valid(parsed.pastReviewIds));
        } else {
          progress.pastReviewIds = new Set();
          progress.solvedIds.forEach((id) => {
            const q = QUESTION_MAP.get(id);
            if (q && Array.from(q.kanji).some((ch) => (progress.kanjiWeakness[ch] || 0) > 0)) {
              progress.pastReviewIds.add(id);
            }
          });
        }
        progress.reviewIds.forEach((id) => progress.pastReviewIds.add(id));
      }
    } catch (_) {
      // localStorage利用不可環境ではメモリ上で動作
    }

    try {
      const rawSheets = window.localStorage.getItem(SHEETS_STORAGE_KEY);
      if (rawSheets) {
        const parsed = JSON.parse(rawSheets);
        if (typeof parsed.nextSeq === "number" && parsed.nextSeq >= 1) {
          sheetStore.nextSeq = parsed.nextSeq;
        }
        if (Array.isArray(parsed.sheets)) {
          sheetStore.sheets = parsed.sheets.filter(
            (s) => s && typeof s.no === "string" && Array.isArray(s.questionIds)
          );
        }
      }
    } catch (_) {
      // 保存不可環境では無視
    }

    try {
      const savedMode = window.localStorage.getItem(MODE_STORAGE_KEY);
      if (savedMode === "handwriting" || savedMode === "paper") {
        state.inputMode = savedMode;
      }
      const savedFont = window.localStorage.getItem(FONT_STORAGE_KEY);
      if (savedFont) {
        const normalizedFont = normalizeKanjiFontId(savedFont);
        state.kanjiFontId = normalizedFont;
        if (normalizedFont !== savedFont) {
          try { window.localStorage.setItem(FONT_STORAGE_KEY, normalizedFont); } catch (_) {}
        }
      }
      const savedSound = window.localStorage.getItem(SOUND_STORAGE_KEY);
      if (savedSound === "on" || savedSound === "off") {
        state.soundEnabled = savedSound === "on";
      }
      const savedSfxVol = window.localStorage.getItem(SFX_VOLUME_STORAGE_KEY);
      if (savedSfxVol !== null) {
        state.sfxVolumeLevel = clampVolumeLevel(savedSfxVol);
      }
      const savedPencilSound = window.localStorage.getItem(PENCIL_SOUND_STORAGE_KEY);
      if (savedPencilSound === "on" || savedPencilSound === "off") {
        state.pencilSoundEnabled = savedPencilSound === "on";
      }
      const savedPencilVol = window.localStorage.getItem(PENCIL_VOLUME_STORAGE_KEY);
      if (savedPencilVol !== null) {
        state.pencilVolumeLevel = clampVolumeLevel(savedPencilVol);
      }
      const savedGrade = Number(window.localStorage.getItem(GRADE_STORAGE_KEY));
      if (Number.isInteger(savedGrade) && GRADE_PACKS[savedGrade]) {
        state.studyGrade = savedGrade;
      }
    } catch (_) {}

    loadStudyLog();
    loadComboStore();
    loadSheetSync();
    loadParentAuth();
    loadHandwritingPrefs();
    loadHandwritingHistory();
  }

  // ---------- 永続連続コンボ記録＆過去30問以内の同一漢字重複抑止 ----------
  function saveComboStore() {
    try {
      window.localStorage.setItem(COMBO_STORAGE_KEY, JSON.stringify({
        currentCombo: comboStore.currentCombo,
        bestCombo: comboStore.bestCombo,
        recentKanji: comboStore.recentKanji.slice(-COMBO_RECENT_WINDOW)
      }));
    } catch (_) {}
  }

  function loadComboStore() {
    comboStore.currentCombo = 0;
    comboStore.bestCombo = 0;
    comboStore.recentKanji = [];
    try {
      const raw = window.localStorage.getItem(COMBO_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        const cur = Math.max(0, Math.floor(Number(parsed.currentCombo) || 0));
        const best = Math.max(cur, Math.floor(Number(parsed.bestCombo) || 0));
        comboStore.currentCombo = cur;
        comboStore.bestCombo = best;
        comboStore.recentKanji = Array.isArray(parsed.recentKanji)
          ? parsed.recentKanji.filter((k) => typeof k === "string" && k.length > 0).slice(-COMBO_RECENT_WINDOW)
          : [];
      }
    } catch (_) {}
  }

  function resetComboStore() {
    comboStore.currentCombo = 0;
    comboStore.bestCombo = 0;
    comboStore.recentKanji = [];
    state.combo = 0;
    state.maxCombo = 0;
    state.lastComboSuppressed = false;
    saveComboStore();
  }

  function isKanjiInRecentComboWindow(kanji) {
    if (!kanji) return false;
    return comboStore.recentKanji.slice(-COMBO_RECENT_WINDOW).includes(kanji);
  }

  function pushRecentComboKanji(kanji) {
    if (!kanji) return;
    comboStore.recentKanji.push(kanji);
    if (comboStore.recentKanji.length > COMBO_RECENT_WINDOW) {
      comboStore.recentKanji = comboStore.recentKanji.slice(-COMBO_RECENT_WINDOW);
    }
  }

  function snapshotComboState() {
    return {
      currentCombo: comboStore.currentCombo,
      bestCombo: comboStore.bestCombo,
      recentKanji: comboStore.recentKanji.slice(),
      sessionCombo: state.combo,
      sessionMaxCombo: state.maxCombo,
      lastComboSuppressed: state.lastComboSuppressed
    };
  }

  function restoreComboState(snap) {
    if (!snap) return;
    comboStore.currentCombo = Math.max(0, Math.floor(Number(snap.currentCombo) || 0));
    comboStore.bestCombo = Math.max(comboStore.currentCombo, Math.floor(Number(snap.bestCombo) || 0));
    comboStore.recentKanji = Array.isArray(snap.recentKanji)
      ? snap.recentKanji.filter((k) => typeof k === "string" && k.length > 0).slice(-COMBO_RECENT_WINDOW)
      : [];
    state.combo = Math.max(0, Math.floor(Number(snap.sessionCombo) || 0));
    state.maxCombo = Math.max(0, Math.floor(Number(snap.sessionMaxCombo) || 0));
    state.lastComboSuppressed = Boolean(snap.lastComboSuppressed);
    saveComboStore();
  }

  // 正解・不正解時の連続コンボ更新（過去30問以内に同じ漢字が出題された場合はコンボ加算せず維持）
  function applyComboOutcome(question, outcome) {
    const kanji = question ? String(question.kanji || "") : "";
    if (outcome === "correct") {
      const duplicated = isKanjiInRecentComboWindow(kanji);
      if (!duplicated) {
        comboStore.currentCombo += 1;
        if (comboStore.currentCombo > comboStore.bestCombo) {
          comboStore.bestCombo = comboStore.currentCombo;
        }
      }
      pushRecentComboKanji(kanji);
      state.combo = comboStore.currentCombo;
      state.maxCombo = Math.max(state.maxCombo, state.combo);
      state.lastComboSuppressed = duplicated;
      saveComboStore();
      return { combo: comboStore.currentCombo, bestCombo: comboStore.bestCombo, suppressed: duplicated };
    }
    if (outcome === "retry") {
      comboStore.currentCombo = 0;
      pushRecentComboKanji(kanji);
      state.combo = 0;
      state.lastComboSuppressed = false;
      saveComboStore();
      return { combo: 0, bestCombo: comboStore.bestCombo, suppressed: false };
    }
    // 未習（unlearned）はコンボ維持（増やさず・切らず・30問履歴も押し出さない）
    state.lastComboSuppressed = false;
    return { combo: comboStore.currentCombo, bestCombo: comboStore.bestCombo, suppressed: false };
  }

  // ---------- 全手書き文字データの軽量SVG保存・自動削除・ストレージ容量計測 ----------
  // ストローク列を 0..100 整数座標（1画最大20点）に圧縮して localStorage 容量を極小化
  function compressStrokesForLog(strokes, logicalSize) {
    if (!Array.isArray(strokes) || strokes.length === 0) return [];
    const scale = logicalSize > 0 ? 100 / logicalSize : 1;
    const out = [];
    for (let i = 0; i < strokes.length; i++) {
      const s = strokes[i];
      if (!Array.isArray(s) || s.length === 0) continue;
      const pts = [];
      for (let j = 0; j < s.length; j++) {
        const x = Math.max(0, Math.min(100, Math.round(s[j].x * scale)));
        const y = Math.max(0, Math.min(100, Math.round(s[j].y * scale)));
        if (pts.length > 0 && pts[pts.length - 1][0] === x && pts[pts.length - 1][1] === y) continue;
        pts.push([x, y]);
      }
      let sampled = pts;
      if (pts.length > 20) {
        sampled = [pts[0]];
        const step = (pts.length - 1) / 19;
        for (let k = 1; k < 19; k++) sampled.push(pts[Math.round(k * step)]);
        sampled.push(pts[pts.length - 1]);
      }
      if (sampled.length > 0) {
        out.push([sampled.map((p) => p[0]), sampled.map((p) => p[1])]);
      }
    }
    return out;
  }

  function normalizeHwMaxItems(val) {
    if (val === "" || val === null || val === undefined) return HW_LOG_DEFAULT_MAX;
    const n = Number(val);
    if (!Number.isFinite(n)) return HW_LOG_DEFAULT_MAX;
    if (HW_LOG_ALLOWED_MAX.includes(n)) return n;
    // 廃止された候補（旧300件・2000件など）が保存されていた場合は既存データが消えにくい近傍候補へ安全に移行
    if (n > 0) {
      const upper = HW_LOG_ALLOWED_MAX.find((cap) => cap >= n);
      return upper !== undefined ? upper : HW_LOG_ALLOWED_MAX[HW_LOG_ALLOWED_MAX.length - 1];
    }
    return HW_LOG_DEFAULT_MAX;
  }

  function normalizeHwRetentionDays(val) {
    const n = Number(val);
    return HW_LOG_ALLOWED_RETENTION.includes(n) ? n : 0;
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
    hwLogPrefs.maxItems = HW_LOG_DEFAULT_MAX;
    hwLogPrefs.retentionDays = 0;
    try {
      const raw = window.localStorage.getItem(HW_LOG_PREFS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        hwLogPrefs.maxItems = normalizeHwMaxItems(parsed.maxItems);
        hwLogPrefs.retentionDays = normalizeHwRetentionDays(parsed.retentionDays);
      }
    } catch (_) {}
  }

  function saveHandwritingPrefs() {
    try {
      window.localStorage.setItem(HW_LOG_PREFS_KEY, JSON.stringify({
        maxItems: hwLogPrefs.maxItems,
        retentionDays: hwLogPrefs.retentionDays
      }));
    } catch (_) {}
  }

  function sanitizeHandwritingEntry(raw, fallbackOutcome) {
    if (!raw || typeof raw !== "object" || !QUESTION_MAP.has(raw.questionId)) return null;
    const q = QUESTION_MAP.get(raw.questionId);
    const chars = Array.isArray(raw.chars)
      ? raw.chars.slice(0, 6).map((c) => {
          const expected = String(c.expected || "");
          const fallbackSt = HW && HW.getStandardStrokeCount ? HW.getStandardStrokeCount(expected) : null;
          return {
            expected,
            recognized: String(c.recognized || ""),
            status: String(c.status || "miss"),
            drawnStrokes: Math.max(0, Math.floor(Number(c.drawnStrokes) || 0)),
            expectedStrokes: typeof c.expectedStrokes === "number" ? c.expectedStrokes : fallbackSt,
            ink: Array.isArray(c.ink) ? c.ink.slice(0, 40) : []
          };
        })
      : [];
    const outcome = raw.outcome === "correct" ? "correct" : raw.outcome === "retry" ? "retry" : (fallbackOutcome || "retry");
    const strokeWarn = Boolean(raw.strokeWarn || (outcome === "correct" && chars.some((c) => c.status === "stroke_mismatch")));
    const createdAt = typeof raw.createdAt === "string" ? raw.createdAt : "";
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : `hw_${Date.now()}_${++hwLogSeq}`,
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
    const res = computeHandwritingPruneResult(handwritingHistory, nextMaxItems, nextRetentionDays, nowMs);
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
    const res = computeHandwritingPruneResult(handwritingHistory, hwLogPrefs.maxItems, hwLogPrefs.retentionDays, nowMs);
    handwritingHistory = res.kept;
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
    handwritingHistory = [];
    try {
      const rawNew = window.localStorage.getItem(HW_LOG_STORAGE_KEY);
      if (rawNew) {
        const parsed = JSON.parse(rawNew);
        if (Array.isArray(parsed)) {
          handwritingHistory = parsed.map((e) => sanitizeHandwritingEntry(e, "retry")).filter(Boolean);
        }
      } else {
        // 旧 v1.4.0 のまちがい記録キーから自動マイグレーション
        const rawOld = window.localStorage.getItem(MISTAKE_STORAGE_KEY);
        if (rawOld) {
          const parsedOld = JSON.parse(rawOld);
          if (Array.isArray(parsedOld)) {
            handwritingHistory = parsedOld.map((e) => sanitizeHandwritingEntry(e, "retry")).filter(Boolean);
            saveHandwritingHistory();
          }
        }
      }
    } catch (_) {}
    pruneHandwritingHistory(Date.now(), true);
  }

  function saveHandwritingHistory() {
    // 保護中データは常に保持し、通常データのみ保存上限件数内に収める
    const res = computeHandwritingPruneResult(handwritingHistory, hwLogPrefs.maxItems, 0, Date.now());
    handwritingHistory = res.kept;
    try {
      window.localStorage.setItem(HW_LOG_STORAGE_KEY, JSON.stringify(handwritingHistory));
    } catch (_) {
      // 容量不足時は保護データを残しつつ通常記録を半減して再保存
      try {
        const normalLimit = Math.max(10, Math.floor(res.normalCount / 2));
        let keptNormal = 0;
        handwritingHistory = handwritingHistory.filter((item) => {
          if (item.protected) return true;
          if (keptNormal < normalLimit) {
            keptNormal += 1;
            return true;
          }
          return false;
        });
        window.localStorage.setItem(HW_LOG_STORAGE_KEY, JSON.stringify(handwritingHistory));
      } catch (__) {}
    }
  }

  function recordHandwritingEntry(question, mode, hwItems, outcome, strokeWarn, customNowMs) {
    if (!question) return null;
    // 「保存しない（0件）」設定時は新規記録を作成・保存しない（既存の保護データのみ保持）
    if (normalizeHwMaxItems(hwLogPrefs.maxItems) === 0) return null;
    const nowMs = typeof customNowMs === "number" ? customNowMs : Date.now();
    const chars = Array.isArray(hwItems)
      ? hwItems.map((it) => ({
          expected: it.expected,
          recognized: it.recognized || "",
          status: it.status || "miss",
          drawnStrokes: it.drawnStrokes || 0,
          expectedStrokes:
            typeof it.expectedStrokes === "number"
              ? it.expectedStrokes
              : (HW && HW.getStandardStrokeCount ? HW.getStandardStrokeCount(it.expected) : null),
          ink: Array.isArray(it.compactInk)
            ? it.compactInk
            : compressStrokesForLog(it.strokes || [], it.logicalSize || 200)
        }))
      : [];
    const entry = {
      id: `hw_${nowMs}_${++hwLogSeq}`,
      questionId: question.id,
      kanji: question.kanji,
      reading: question.reading,
      createdAt: formatDateTime(new Date(nowMs)),
      createdAtMs: nowMs,
      outcome: outcome === "correct" ? "correct" : "retry",
      strokeWarn: Boolean(strokeWarn),
      protected: false,
      mode: mode === "handwriting" ? "handwriting" : "paper",
      chars
    };
    handwritingHistory.unshift(entry);
    pruneHandwritingHistory(nowMs, false);
    saveHandwritingHistory();
    return entry;
  }

  function updateHandwritingEntryOutcome(entryId, nextOutcome, nextStrokeWarn) {
    if (!entryId) return null;
    const target = handwritingHistory.find((m) => m.id === entryId);
    if (!target) return null;
    target.outcome = nextOutcome === "correct" ? "correct" : "retry";
    target.strokeWarn = Boolean(nextStrokeWarn);
    saveHandwritingHistory();
    return target;
  }

  function getProtectedHandwritingCount() {
    return handwritingHistory.reduce((acc, m) => acc + (m && m.protected ? 1 : 0), 0);
  }

  function setHandwritingEntryProtected(entryId, nextProtected, opts) {
    if (!entryId) return { ok: false, protected: false, removedAfterUnprotect: false };
    const target = handwritingHistory.find((m) => m.id === entryId);
    if (!target) return { ok: false, protected: false, removedAfterUnprotect: false };
    const nextVal = Boolean(nextProtected);
    if (target.protected === nextVal) {
      return { ok: true, protected: target.protected, removedAfterUnprotect: false };
    }
    // 保護解除時：現在の保存設定（0件・上限超過・保存期間切れ）により自動削除対象になる場合は事前確認する
    if (!nextVal && !(opts && opts.skipConfirm)) {
      const simulated = handwritingHistory.map((m) => (m.id === entryId ? { ...m, protected: false } : m));
      const simRes = computeHandwritingPruneResult(simulated, hwLogPrefs.maxItems, hwLogPrefs.retentionDays, Date.now());
      const willBeDeleted = !simRes.kept.some((m) => m.id === entryId);
      if (willBeDeleted) {
        const msg = hwLogPrefs.maxItems === 0
          ? formatForGrade("いまは「{保存|ほぞん}しない」{設定|せってい}のため、{保護|ほご}を{解除|かいじょ}するとこの{記録|きろく}はけされます。{保護|ほご}を{解除|かいじょ}しますか？")
          : formatForGrade("{保存|ほぞん}じょうげんや{期間|きかん}をこえているため、{保護|ほご}を{解除|かいじょ}するとこの{記録|きろく}は{自動|じどう}でけされます。{保護|ほご}を{解除|かいじょ}しますか？");
        if (!window.confirm(msg)) {
          return { ok: false, protected: true, cancelled: true, removedAfterUnprotect: false };
        }
      }
    }

    target.protected = nextVal;
    let removedAfterUnprotect = false;
    if (!nextVal) {
      const pruneRes = pruneHandwritingHistory(Date.now(), false);
      if (pruneRes.totalRemoved > 0 && !handwritingHistory.some((m) => m.id === entryId)) {
        removedAfterUnprotect = true;
      }
    }
    saveHandwritingHistory();
    syncHandwritingPrefsUI();
    if (state.zoomHwEntryId === entryId) {
      if (removedAfterUnprotect) {
        closeHwZoomModal({ silent: true });
      } else {
        updateHwZoomProtectAndDeleteUI(target);
      }
    }
    if (el.manageModal && !el.manageModal.classList.contains("hidden")) {
      renderModal();
    }
    if (!(opts && opts.silent)) {
      if (nextVal) sfx.modalOpen();
      else sfx.modalClose();
    }
    return { ok: true, protected: nextVal, removedAfterUnprotect };
  }

  function toggleHandwritingProtected(entryId, opts) {
    const target = handwritingHistory.find((m) => m.id === entryId);
    if (!target) return { ok: false, protected: false, removedAfterUnprotect: false };
    return setHandwritingEntryProtected(entryId, !target.protected, opts);
  }

  function clearHandwritingHistory(options) {
    const keepProtected = Boolean(options && options.keepProtected);
    const beforeCount = handwritingHistory.length;
    if (keepProtected) {
      handwritingHistory = handwritingHistory.filter((m) => Boolean(m && m.protected));
    } else {
      handwritingHistory = [];
    }
    const removedCount = beforeCount - handwritingHistory.length;
    const remainingProtected = getProtectedHandwritingCount();
    saveHandwritingHistory();
    syncHandwritingPrefsUI();
    if (state.zoomHwEntryId && !handwritingHistory.some((m) => m.id === state.zoomHwEntryId)) {
      closeHwZoomModal({ silent: true });
    }
    if (el.manageModal && !el.manageModal.classList.contains("hidden")) {
      renderModal();
    }
    return { removedCount, remainingProtected };
  }

  function removeHandwritingEntry(entryId, opts) {
    if (!entryId) return false;
    const target = handwritingHistory.find((m) => m.id === entryId);
    if (!target) return false;
    if (target.protected && !(opts && opts.force)) return false;
    const before = handwritingHistory.length;
    handwritingHistory = handwritingHistory.filter((m) => m.id !== entryId);
    if (handwritingHistory.length !== before) {
      saveHandwritingHistory();
      return true;
    }
    return false;
  }

  function findHandwritingEntryById(entryId) {
    if (!entryId) return null;
    const found = handwritingHistory.find((m) => m.id === entryId);
    if (found) return found;
    // リザルト画面直後など上限整理済みのスナップショットからもフォールバック探索
    const fromResult = (state.results || []).find((r) => r && r.mistakeEntry && r.mistakeEntry.id === entryId);
    return fromResult ? fromResult.mistakeEntry : null;
  }

  function getRecentHandwritingForQuestion(questionId, limit, filterOutcome) {
    const maxN = typeof limit === "number" && limit > 0 ? limit : HW_INLINE_HISTORY_LIMIT;
    const out = [];
    for (let i = 0; i < handwritingHistory.length; i++) {
      const m = handwritingHistory[i];
      if (
        m.questionId === questionId &&
        m.mode === "handwriting" &&
        Array.isArray(m.chars) &&
        m.chars.length > 0 &&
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
    const isOk = entry && entry.outcome === "correct";
    const isWarn = Boolean(isOk && entry.strokeWarn);
    return {
      cls: isOk ? (isWarn ? "is-warn" : "is-ok") : "is-miss",
      label: isOk
        ? (isWarn ? formatForGrade("⚠️ {画数|かくすう}ちがい") : formatForGrade("⭕ {正解|せいかい}"))
        : "🔁 まちがえた"
    };
  }

  // 誰でも手書き記録を1件ずつ安全に削除できるハンドラ（保護中の記録は削除不可）
  function confirmAndDeleteHandwritingEntry(entryId) {
    if (!entryId) return false;
    const target = handwritingHistory.find((m) => m.id === entryId);
    if (!target) return false;
    if (target.protected) {
      sfx.retry();
      if (typeof window.alert === "function") {
        window.alert(formatForGrade("🔒 この{記録|きろく}は{保護中|ほごちゅう}のためけせません。さきに「{保護中|ほごちゅう}」をおして{保護|ほご}を{解除|かいじょ}してね。"));
      }
      return false;
    }
    if (!window.confirm(formatForGrade("この{手書|てが}き{記録|きろく}を1{件|けん}だけけしますか？"))) {
      return false;
    }
    const deleted = removeHandwritingEntry(entryId);
    if (!deleted) return false;
    syncHandwritingPrefsUI();
    if (state.zoomHwEntryId === entryId) {
      closeHwZoomModal({ silent: true });
    }
    if (el.manageModal && !el.manageModal.classList.contains("hidden")) {
      renderModal();
    }
    sfx.modalClose();
    return true;
  }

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

  function getHandwritingStorageStats() {
    let hwBytes = 0;
    let totalBytes = 0;
    try {
      hwBytes = measureUtf8Bytes(JSON.stringify(handwritingHistory));
    } catch (_) {}
    const allKeys = [
      STORAGE_KEY,
      GRADE_STORAGE_KEY,
      SHEETS_STORAGE_KEY,
      MODE_STORAGE_KEY,
      FONT_STORAGE_KEY,
      SOUND_STORAGE_KEY,
      SFX_VOLUME_STORAGE_KEY,
      PENCIL_SOUND_STORAGE_KEY,
      PENCIL_VOLUME_STORAGE_KEY,
      STUDY_TIME_STORAGE_KEY,
      COMBO_STORAGE_KEY,
      SHEET_SYNC_STORAGE_KEY,
      PARENT_AUTH_STORAGE_KEY,
      HW_LOG_STORAGE_KEY,
      HW_LOG_PREFS_KEY
    ];
    allKeys.forEach((k) => {
      try {
        const v = window.localStorage.getItem(k);
        if (v) totalBytes += measureUtf8Bytes(v);
      } catch (_) {}
    });
    if (totalBytes < hwBytes) totalBytes = hwBytes;
    const estimatedMaxBytes = hwLogPrefs.maxItems * HW_ESTIMATED_BYTES_PER_ITEM;
    const usedPct = Math.min(100, Math.round((totalBytes / STORAGE_QUOTA_BYTES) * 1000) / 10);
    const estPct = Math.min(100, Math.round((estimatedMaxBytes / STORAGE_QUOTA_BYTES) * 100));
    const protectedCount = getProtectedHandwritingCount();
    const normalCount = Math.max(0, handwritingHistory.length - protectedCount);
    return {
      count: handwritingHistory.length,
      protectedCount,
      normalCount,
      maxItems: hwLogPrefs.maxItems,
      retentionDays: hwLogPrefs.retentionDays,
      hwBytes,
      totalBytes,
      estimatedMaxBytes,
      quotaBytes: STORAGE_QUOTA_BYTES,
      usedPct,
      estPct
    };
  }

  function syncHandwritingPrefsUI() {
    const stats = getHandwritingStorageStats();
    const isDisabled = stats.maxItems === 0;
    const protTag = stats.protectedCount > 0 ? `・うち保護 ${stats.protectedCount}件` : "";
    if (el.hwLogStatusPill) {
      el.hwLogStatusPill.classList.toggle("is-ok", (!isDisabled && stats.count > 0) || stats.protectedCount > 0);
      el.hwLogStatusPill.textContent = isDisabled
        ? (stats.protectedCount > 0 ? `⏸️ 保存しない（保護 ${stats.protectedCount}件保持中）` : "⏸️ 保存しない（0件）")
        : `保存中 ${stats.count}件（${formatByteSize(stats.hwBytes)}）`;
    }
    if (el.hwStorageDetail) {
      el.hwStorageDetail.textContent = `手書き記録：${formatByteSize(stats.hwBytes)}（${stats.count}件${protTag}）／ アプリ全体：${formatByteSize(stats.totalBytes)}`;
    }
    if (el.hwStoragePct) {
      el.hwStoragePct.textContent = `${stats.usedPct}% / 5 MB`;
    }
    if (el.hwStorageBar) {
      const barWidth = stats.totalBytes > 0 ? Math.max(2, Math.min(100, stats.usedPct)) : 0;
      el.hwStorageBar.style.width = `${barWidth}%`;
      el.hwStorageBar.classList.toggle("is-warn", stats.usedPct >= 50 && stats.usedPct < 80);
      el.hwStorageBar.classList.toggle("is-danger", stats.usedPct >= 80);
    }
    if (el.hwStorageEstimate) {
      if (isDisabled) {
        el.hwStorageEstimate.textContent = stats.protectedCount > 0
          ? `新規の手書き記録は保存しません（保護中の ${stats.protectedCount}件は解除するまで保持されます）`
          : "手書き記録を保存しない設定です（問題をといても手書きデータは記録されません）";
      } else {
        const retLabel = stats.retentionDays > 0 ? `・${stats.retentionDays}日超を自動削除` : "・保存期間は無期限";
        el.hwStorageEstimate.textContent =
          `上限 ${stats.maxItems.toLocaleString()}件 の場合の目安容量：${formatByteSize(stats.estimatedMaxBytes)}（5 MB 上限の約 ${stats.estPct}%${retLabel}）`;
      }
    }
    if (el.hwMaxItemsSelect) {
      el.hwMaxItemsSelect.value = String(stats.maxItems);
    }
    if (el.hwRetentionDaysSelect) {
      el.hwRetentionDaysSelect.value = String(stats.retentionDays);
      el.hwRetentionDaysSelect.disabled = isDisabled;
    }
  }

  function setHandwritingLogPrefs(nextPrefs) {
    if (nextPrefs && typeof nextPrefs === "object") {
      if (nextPrefs.maxItems !== undefined) {
        hwLogPrefs.maxItems = normalizeHwMaxItems(nextPrefs.maxItems);
      }
      if (nextPrefs.retentionDays !== undefined) {
        hwLogPrefs.retentionDays = normalizeHwRetentionDays(nextPrefs.retentionDays);
      }
    }
    saveHandwritingPrefs();
    const res = pruneHandwritingHistory(Date.now(), true);
    syncHandwritingPrefsUI();
    if (el.manageModal && !el.manageModal.classList.contains("hidden")) renderModal();
    return res;
  }

  function renderCompactInkSvg(ink) {
    if (!Array.isArray(ink) || ink.length === 0) {
      return `<span class="mistake-ink-empty">${escapeHtml(formatForGrade("{未記入|みきにゅう}"))}</span>`;
    }
    const parts = [];
    for (let i = 0; i < ink.length; i++) {
      const s = ink[i];
      if (!Array.isArray(s) || !Array.isArray(s[0]) || !Array.isArray(s[1]) || s[0].length === 0) continue;
      const xs = s[0], ys = s[1];
      if (xs.length === 1) {
        parts.push(`<circle cx="${xs[0]}" cy="${ys[0]}" r="2.7" fill="#182032"/>`);
      } else {
        let d = `M${xs[0]} ${ys[0]}`;
        for (let j = 1; j < xs.length; j++) d += ` L${xs[j]} ${ys[j]}`;
        parts.push(`<path d="${d}" fill="none" stroke="#182032" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>`);
      }
    }
    return `
      <svg class="mistake-ink-svg" viewBox="0 0 100 100" aria-hidden="true">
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
    const refTitle = formatForGrade("お{手本|てほん}（{正解|せいかい}）");
    const drawnTitle = formatForGrade("あなたが{書|か}いた{字|じ}") + (zoomable ? " 🔍" : "");
    const zoomTitleAttr = escapeHtml(formatForGrade("クリックで{拡大|かくだい}して{見|み}る"));

    const refPaneHtml = showRef
      ? `
        <div class="mistake-pane is-ref">
          <span class="mistake-pane-title">${escapeHtml(refTitle)}</span>
          <div class="mistake-pane-cells">
            ${entry.chars.map((c) => {
              const stNum =
                typeof c.expectedStrokes === "number"
                  ? c.expectedStrokes
                  : (HW && HW.getStandardStrokeCount ? HW.getStandardStrokeCount(c.expected) : null);
              const badgeHtml =
                stNum !== null
                  ? `<span class="mistake-sub-badge ${c.status === "stroke_mismatch" ? "is-stroke-alert" : "is-stroke"}">${stNum}画</span>`
                  : `<span class="mistake-sub-badge is-spacer" aria-hidden="true">-</span>`;
              return `
                <div class="mistake-char-col">
                  <div class="mistake-ref-box"><span class="mistake-ref-char">${escapeHtml(c.expected)}</span></div>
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
        <span class="mistake-pane-title">${escapeHtml(drawnTitle)}</span>
        <div class="mistake-pane-cells">
          ${entry.chars.map((c) => {
            const stCls = c.status === "stroke_mismatch" ? "is-stroke-mismatch" : `is-${c.status || "miss"}`;
            const recText =
              c.status === "empty"
                ? "✏️ みきにゅう"
                : c.status === "exact"
                  ? `⭕ ${c.recognized}`
                  : c.status === "stroke_mismatch"
                    ? `△ ${c.recognized} (${c.drawnStrokes}→${c.expectedStrokes}画)`
                    : c.status === "close"
                      ? `△ ${c.recognized || "？"}`
                      : `❌ ${c.recognized || "？"}`;
            const boxHtml = zoomable
              ? `<button type="button" class="mistake-ink-box is-zoomable ${stCls}" data-zoom-hw-id="${escapeHtml(entry.id)}" title="${zoomTitleAttr}" aria-label="${zoomTitleAttr}">${renderCompactInkSvg(c.ink)}</button>`
              : `<div class="mistake-ink-box ${stCls}">${renderCompactInkSvg(c.ink)}</div>`;
            return `
              <div class="mistake-char-col">
                ${boxHtml}
                <span class="mistake-sub-badge ${stCls}">${escapeHtml(recText)}</span>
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
      const raw = window.localStorage.getItem(SHEET_SYNC_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      if (typeof parsed.url === "string") sheetSync.url = parsed.url.trim();
      if (typeof parsed.autoSend === "boolean") sheetSync.autoSend = parsed.autoSend;
      if (typeof parsed.lastSentAt === "string") sheetSync.lastSentAt = parsed.lastSentAt;
    } catch (_) {}
  }

  function saveSheetSync() {
    try {
      window.localStorage.setItem(SHEET_SYNC_STORAGE_KEY, JSON.stringify(sheetSync));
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
    if (el.pwaStatusPill) {
      el.pwaStatusPill.classList.toggle("is-ok", standalone);
      el.pwaStatusPill.textContent = standalone
        ? "✅ ホーム画面アプリで動作中"
        : "🌐 ブラウザで表示中";
    }
    if (el.pwaGuideText) {
      el.pwaGuideText.textContent = standalone
        ? "ホーム画面アプリとして動作しているため、全画面で使えてデータが消えにくい状態です。"
        : "iPad・iPhone では Safari の共有メニューから「ホーム画面に追加」して起動すると、全画面で使えてデータが消えにくくなります。";
    }
  }

  function syncVersionUI() {
    const shortText = `${APP_VERSION}（${APP_UPDATED_AT}）`;
    if (el.appVersionTop) el.appVersionTop.textContent = shortText;
    if (el.appVersionSettings) el.appVersionSettings.textContent = `バージョン：${shortText}`;
    if (el.changelogCurrentVersion) el.changelogCurrentVersion.textContent = `現在のバージョン：${shortText}`;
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
        solvedIds: Array.from(progress.solvedIds),
        reviewIds: Array.from(progress.reviewIds),
        pastReviewIds: Array.from(progress.pastReviewIds),
        unlearnedIds: Array.from(progress.unlearnedIds),
        kanjiWeakness: { ...progress.kanjiWeakness }
      },
      handwritingHistory: handwritingHistory.slice(),
      handwritingPrefs: { ...hwLogPrefs },
      parentAuth: {
        pinHash: parentAuth.pinHash,
        recoveryEmailHash: parentAuth.recoveryEmailHash,
        recoveryEmailMask: parentAuth.recoveryEmailMask
      },
      mistakeHistory: handwritingHistory.filter((e) => e.outcome === "retry").slice(0, 60),
      studyLog: {
        version: 2,
        totalSec: studyLog.totalSec,
        daily: { ...studyLog.daily },
        byHour: studyLog.byHour.slice(0, 24),
        byCourse: { ...studyLog.byCourse },
        totalSolved: studyLog.totalSolved,
        dailySolved: { ...studyLog.dailySolved },
        byHourSolved: studyLog.byHourSolved.slice(0, 24),
        byCourseSolved: { ...studyLog.byCourseSolved },
        sessions: studyLog.sessions.slice(0, 300).map((s) => ({ ...s }))
      },
      comboStore: {
        currentCombo: comboStore.currentCombo,
        bestCombo: comboStore.bestCombo,
        recentKanji: comboStore.recentKanji.slice(-COMBO_RECENT_WINDOW)
      },
      sheetStore: {
        nextSeq: sheetStore.nextSeq,
        sheets: sheetStore.sheets.map((s) => ({ ...s, questionIds: (s.questionIds || []).slice() }))
      },
      prefs: {
        inputMode: state.inputMode,
        kanjiFontId: state.kanjiFontId,
        soundEnabled: state.soundEnabled,
        sfxVolumeLevel: state.sfxVolumeLevel,
        pencilSoundEnabled: state.pencilSoundEnabled,
        pencilVolumeLevel: state.pencilVolumeLevel,
        studyGrade: state.studyGrade
      }
    };
  }

  // バックアップJSONを検証し、端末データへ安全に復元する
  function applyBackupPayload(rawPayload) {
    const data = typeof rawPayload === "string" ? JSON.parse(rawPayload) : rawPayload;
    if (!data || typeof data !== "object" || data.app !== "kanji-quest-g4" || !data.progress) {
      throw new Error("漢字クエストのバックアップデータではありません。");
    }
    const validIds = (arr) => (Array.isArray(arr) ? arr.filter((id) => QUESTION_MAP.has(id)) : []);
    progress.solvedIds = new Set(validIds(data.progress.solvedIds));
    progress.reviewIds = new Set(validIds(data.progress.reviewIds));
    progress.unlearnedIds = new Set(validIds(data.progress.unlearnedIds));
    progress.pastReviewIds = new Set(validIds(data.progress.pastReviewIds));
    progress.reviewIds.forEach((id) => progress.pastReviewIds.add(id));
    const cleanWeak = {};
    if (data.progress.kanjiWeakness && typeof data.progress.kanjiWeakness === "object") {
      Object.entries(data.progress.kanjiWeakness).forEach(([ch, val]) => {
        if (ALL_GRADE_KANJI_SET.has(ch) && typeof val === "number" && val > 0) cleanWeak[ch] = Math.floor(val);
      });
    }
    progress.kanjiWeakness = cleanWeak;
    saveProgress();

    // 手書き文字記録＆保存設定を復元（新形式・旧形式どちらにも対応）
    if (data.parentAuth && typeof data.parentAuth === "object") {
      if (typeof data.parentAuth.pinHash === "string") parentAuth.pinHash = data.parentAuth.pinHash;
      if (typeof data.parentAuth.recoveryEmailHash === "string") parentAuth.recoveryEmailHash = data.parentAuth.recoveryEmailHash;
      if (typeof data.parentAuth.recoveryEmailMask === "string") parentAuth.recoveryEmailMask = data.parentAuth.recoveryEmailMask;
      saveParentAuth();
      syncParentAuthUI();
    }
    if (data.handwritingPrefs && typeof data.handwritingPrefs === "object") {
      hwLogPrefs.maxItems = normalizeHwMaxItems(data.handwritingPrefs.maxItems);
      hwLogPrefs.retentionDays = normalizeHwRetentionDays(data.handwritingPrefs.retentionDays);
      saveHandwritingPrefs();
    }
    const rawHwList = Array.isArray(data.handwritingHistory)
      ? data.handwritingHistory
      : Array.isArray(data.mistakeHistory)
        ? data.mistakeHistory
        : [];
    handwritingHistory = rawHwList.map((e) => sanitizeHandwritingEntry(e, "retry")).filter(Boolean);
    pruneHandwritingHistory(Date.now(), false);
    saveHandwritingHistory();
    syncHandwritingPrefsUI();

    // 学習時間＆問題数ログ復元
    resetStudyLogData();
    if (data.studyLog && typeof data.studyLog === "object") {
      try {
        window.localStorage.setItem(STUDY_TIME_STORAGE_KEY, JSON.stringify(data.studyLog));
      } catch (_) {}
      loadStudyLog();
      saveStudyLog();
    }

    // 連続コンボ記録復元
    resetComboStore();
    if (data.comboStore && typeof data.comboStore === "object") {
      const cur = Math.max(0, Math.floor(Number(data.comboStore.currentCombo) || 0));
      const best = Math.max(cur, Math.floor(Number(data.comboStore.bestCombo) || 0));
      comboStore.currentCombo = cur;
      comboStore.bestCombo = best;
      comboStore.recentKanji = Array.isArray(data.comboStore.recentKanji)
        ? data.comboStore.recentKanji.filter((k) => typeof k === "string" && k.length > 0).slice(-COMBO_RECENT_WINDOW)
        : [];
      saveComboStore();
    }

    // 印刷問題集履歴復元
    if (data.sheetStore && typeof data.sheetStore === "object") {
      sheetStore.nextSeq = typeof data.sheetStore.nextSeq === "number" && data.sheetStore.nextSeq >= 1
        ? Math.floor(data.sheetStore.nextSeq)
        : 1;
      sheetStore.sheets = Array.isArray(data.sheetStore.sheets)
        ? data.sheetStore.sheets.filter((s) => s && typeof s.no === "string" && Array.isArray(s.questionIds))
        : [];
      saveSheets();
    }

    // 設定復元
    if (data.prefs && typeof data.prefs === "object") {
      if (data.prefs.inputMode === "handwriting" || data.prefs.inputMode === "paper") {
        state.inputMode = data.prefs.inputMode;
        try { window.localStorage.setItem(MODE_STORAGE_KEY, state.inputMode); } catch (_) {}
      }
      if (data.prefs.kanjiFontId) {
        state.kanjiFontId = normalizeKanjiFontId(data.prefs.kanjiFontId);
        try { window.localStorage.setItem(FONT_STORAGE_KEY, state.kanjiFontId); } catch (_) {}
      }
      if (typeof data.prefs.soundEnabled === "boolean") {
        state.soundEnabled = data.prefs.soundEnabled;
        try { window.localStorage.setItem(SOUND_STORAGE_KEY, state.soundEnabled ? "on" : "off"); } catch (_) {}
      }
      if (typeof data.prefs.sfxVolumeLevel === "number") {
        state.sfxVolumeLevel = clampVolumeLevel(data.prefs.sfxVolumeLevel);
        try { window.localStorage.setItem(SFX_VOLUME_STORAGE_KEY, String(state.sfxVolumeLevel)); } catch (_) {}
      }
      if (typeof data.prefs.pencilSoundEnabled === "boolean") {
        state.pencilSoundEnabled = data.prefs.pencilSoundEnabled;
        try { window.localStorage.setItem(PENCIL_SOUND_STORAGE_KEY, state.pencilSoundEnabled ? "on" : "off"); } catch (_) {}
      }
      if (typeof data.prefs.pencilVolumeLevel === "number") {
        state.pencilVolumeLevel = clampVolumeLevel(data.prefs.pencilVolumeLevel);
        try { window.localStorage.setItem(PENCIL_VOLUME_STORAGE_KEY, String(state.pencilVolumeLevel)); } catch (_) {}
      }
      if (typeof data.prefs.studyGrade === "number") {
        state.studyGrade = Math.max(1, Math.min(6, Math.floor(data.prefs.studyGrade)));
        if (GRADE_PACKS[state.studyGrade]) {
          try { window.localStorage.setItem(GRADE_STORAGE_KEY, String(state.studyGrade)); } catch (_) {}
        }
      }
    }

    applyKanjiFont();
    applyGradeTexts();
    syncSoundUI();
    syncModeUI();
    updateStartDashboard();
    if (el.settingsModal && !el.settingsModal.classList.contains("hidden")) renderFontOptions();
    if (el.manageModal && !el.manageModal.classList.contains("hidden")) renderModal();

    return {
      masteredCount: getMasteredKanjiSet().size,
      solvedCount: progress.solvedIds.size,
      totalSec: studyLog.totalSec,
      totalSolved: studyLog.totalSolved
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
        el.backupStatusMsg,
        `✅ バックアップファイルを保存しました（クリア漢字 ${getMasteredKanjiSet().size}字・合計 ${studyLog.totalSolved}問）`,
        false
      );
    } catch (_) {
      showSettingsFeedback(el.backupStatusMsg, "ファイルの保存に失敗しました。引き継ぎコードをお試しください。", true);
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
    sfx.click();
    showSettingsFeedback(
      el.backupStatusMsg,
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
          showSettingsFeedback(el.backupStatusMsg, "ファイルの読み込みに失敗しました。正しいバックアップファイルを選択してください。", true);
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
          showSettingsFeedback(el.backupStatusMsg, "ファイルの読み込みに失敗しました。正しいバックアップファイルを選択してください。", true);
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
          el.backupStatusMsg,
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
      showSettingsFeedback(el.backupStatusMsg, "コードを読み込めませんでした。先頭から末尾まで正しくコピーできているかご確認ください。", true);
    }
  }

  // Googleスプレッドシート連携UI更新＆送信処理（保護者向け機能のため常用漢字表記）
  function syncSheetSyncUI() {
    const hasUrl = /^https:\/\//i.test(sheetSync.url);
    if (el.sheetSyncStatusPill) {
      el.sheetSyncStatusPill.classList.toggle("is-ok", hasUrl);
      el.sheetSyncStatusPill.textContent = hasUrl
        ? (sheetSync.lastSentAt ? `✅ 連携中（${sheetSync.lastSentAt}）` : "✅ 連携中")
        : "未設定";
    }
    if (el.sheetAutoToggle) {
      el.sheetAutoToggle.classList.toggle("is-on", Boolean(sheetSync.autoSend));
      el.sheetAutoToggle.setAttribute("aria-checked", String(Boolean(sheetSync.autoSend)));
    }
    if (el.sheetAutoLabel) {
      el.sheetAutoLabel.textContent = sheetSync.autoSend ? "ON" : "OFF";
    }
    if (el.sheetSendNowBtn) {
      el.sheetSendNowBtn.disabled = !hasUrl;
    }
  }

  function setSheetSyncUrl(url) {
    const trimmed = String(url || "").trim();
    if (trimmed && !/^https:\/\//i.test(trimmed)) {
      throw new Error("https:// で始まるURLを入力してください。");
    }
    sheetSync.url = trimmed;
    if (!trimmed) sheetSync.lastSentAt = "";
    saveSheetSync();
    syncSheetSyncUI();
    syncParentAuthUI();
  }

  function setSheetAutoSend(enabled) {
    sheetSync.autoSend = Boolean(enabled);
    saveSheetSync();
    syncSheetSyncUI();
    syncParentAuthUI();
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
    const pack = getActiveGradePack();
    const cKey = (meta && meta.courseKey) || studyTracker.courseKey || state.course;
    const sessionSec = Math.max(0, Math.floor((meta && meta.sessionSec) || 0));
    return {
      sentAt: formatDateTime(now),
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
    if (!/^https:\/\//i.test(sheetSync.url)) {
      if (showNotice) {
        showSettingsFeedback(el.sheetSyncMsg, "先に「連携URLを設定」から GoogleスプレッドシートのURLを登録してください。", true);
      }
      return false;
    }
    if (typeof fetch !== "function") return false;
    const payload = buildSheetPayload(eventType, meta);
    try {
      await fetch(sheetSync.url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload)
      });
      sheetSync.lastSentAt = formatDateTime(new Date()).slice(5);
      saveSheetSync();
      syncSheetSyncUI();
      if (showNotice) {
        showSettingsFeedback(
          el.sheetSyncMsg,
          `✅ スプレッドシートへ送信しました！（${sheetSync.lastSentAt}）シートに1行追加されているかご確認ください。`,
          false
        );
      }
      return true;
    } catch (_) {
      if (showNotice) {
        showSettingsFeedback(el.sheetSyncMsg, "送信に失敗しました。インターネット接続と連携URLをご確認ください。", true);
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
      const raw = window.localStorage.getItem(STUDY_TIME_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;

      studyLog.daily = {};
      let sumDaily = 0;
      if (parsed.daily && typeof parsed.daily === "object") {
        Object.entries(parsed.daily).forEach(([k, v]) => {
          if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === "number" && v > 0) {
            const sec = Math.floor(v);
            studyLog.daily[k] = sec;
            sumDaily += sec;
          }
        });
      }
      studyLog.totalSec = typeof parsed.totalSec === "number" && parsed.totalSec >= sumDaily
        ? Math.floor(parsed.totalSec)
        : sumDaily;

      studyLog.byHour = Array(24).fill(0);
      if (Array.isArray(parsed.byHour) && parsed.byHour.length === 24) {
        for (let i = 0; i < 24; i++) {
          const val = parsed.byHour[i];
          studyLog.byHour[i] = typeof val === "number" && val > 0 ? Math.floor(val) : 0;
        }
      }

      studyLog.byCourse = { general: 0, prefecture: 0, special: 0, review: 0, all: 0, practice: 0 };
      if (parsed.byCourse && typeof parsed.byCourse === "object") {
        Object.keys(studyLog.byCourse).forEach((key) => {
          const val = parsed.byCourse[key];
          if (typeof val === "number" && val > 0) studyLog.byCourse[key] = Math.floor(val);
        });
      }

      // 解いた問題数ログを復元（旧バージョンの保存データとも互換）
      studyLog.dailySolved = {};
      let sumDailySolved = 0;
      if (parsed.dailySolved && typeof parsed.dailySolved === "object") {
        Object.entries(parsed.dailySolved).forEach(([k, v]) => {
          if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === "number" && v > 0) {
            const cnt = Math.floor(v);
            studyLog.dailySolved[k] = cnt;
            sumDailySolved += cnt;
          }
        });
      }
      studyLog.totalSolved = typeof parsed.totalSolved === "number" && parsed.totalSolved >= sumDailySolved
        ? Math.floor(parsed.totalSolved)
        : sumDailySolved;

      studyLog.byHourSolved = Array(24).fill(0);
      if (Array.isArray(parsed.byHourSolved) && parsed.byHourSolved.length === 24) {
        for (let i = 0; i < 24; i++) {
          const val = parsed.byHourSolved[i];
          studyLog.byHourSolved[i] = typeof val === "number" && val > 0 ? Math.floor(val) : 0;
        }
      }

      studyLog.byCourseSolved = { general: 0, prefecture: 0, special: 0, review: 0, all: 0, practice: 0 };
      if (parsed.byCourseSolved && typeof parsed.byCourseSolved === "object") {
        Object.keys(studyLog.byCourseSolved).forEach((key) => {
          const val = parsed.byCourseSolved[key];
          if (typeof val === "number" && val > 0) studyLog.byCourseSolved[key] = Math.floor(val);
        });
      }

      if (Array.isArray(parsed.sessions)) {
        studyLog.sessions = parsed.sessions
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

  function saveStudyLog() {
    try {
      window.localStorage.setItem(STUDY_TIME_STORAGE_KEY, JSON.stringify(studyLog));
      studyTracker.unsavedSec = 0;
    } catch (_) {}
  }

  function resetStudyLogData() {
    studyLog.totalSec = 0;
    studyLog.daily = {};
    studyLog.byHour = Array(24).fill(0);
    studyLog.byCourse = { general: 0, prefecture: 0, special: 0, review: 0, all: 0, practice: 0 };
    studyLog.totalSolved = 0;
    studyLog.dailySolved = {};
    studyLog.byHourSolved = Array(24).fill(0);
    studyLog.byCourseSolved = { general: 0, prefecture: 0, special: 0, review: 0, all: 0, practice: 0 };
    studyLog.sessions = [];
    studyTracker.activeSession = null;
    studyTracker.sessionElapsedSec = 0;
    studyTracker.unsavedSec = 0;
    saveStudyLog();
  }

  function normalizeStudyCourseKey(courseKey) {
    if (courseKey && Object.prototype.hasOwnProperty.call(studyLog.byCourse, courseKey)) {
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

    studyLog.totalSec += sec;
    studyLog.daily[dateKey] = (studyLog.daily[dateKey] || 0) + sec;
    studyLog.byHour[hour] = (studyLog.byHour[hour] || 0) + sec;
    studyLog.byCourse[cKey] = (studyLog.byCourse[cKey] || 0) + sec;

    if (mergeActiveSession && studyTracker.activeSession && studyTracker.activeSession.date === dateKey && studyTracker.activeSession.course === cKey) {
      studyTracker.activeSession.sec += sec;
    } else {
      const entry = {
        date: dateKey,
        month: monthKey,
        startAt: formatDateTime(d),
        hour,
        course: cKey,
        sec,
        solved: 0
      };
      studyLog.sessions.unshift(entry);
      if (studyLog.sessions.length > 300) studyLog.sessions.length = 300;
      if (mergeActiveSession) studyTracker.activeSession = entry;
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
    const cKey = normalizeStudyCourseKey(courseKey || studyTracker.courseKey);

    studyLog.totalSolved += cnt;
    studyLog.dailySolved[dateKey] = (studyLog.dailySolved[dateKey] || 0) + cnt;
    studyLog.byHourSolved[hour] = (studyLog.byHourSolved[hour] || 0) + cnt;
    studyLog.byCourseSolved[cKey] = (studyLog.byCourseSolved[cKey] || 0) + cnt;

    let sessionRef = null;
    if (mergeActiveSession && studyTracker.activeSession && studyTracker.activeSession.date === dateKey && studyTracker.activeSession.course === cKey) {
      studyTracker.activeSession.solved = (studyTracker.activeSession.solved || 0) + cnt;
      sessionRef = studyTracker.activeSession;
    } else {
      const entry = {
        date: dateKey,
        month: monthKey,
        startAt: formatDateTime(d),
        hour,
        course: cKey,
        sec: 0,
        solved: cnt
      };
      studyLog.sessions.unshift(entry);
      if (studyLog.sessions.length > 300) studyLog.sessions.length = 300;
      if (mergeActiveSession) studyTracker.activeSession = entry;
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
    studyLog.totalSolved = Math.max(0, studyLog.totalSolved - cnt);
    if (studyLog.dailySolved[rec.dateKey]) {
      const nextDaily = Math.max(0, studyLog.dailySolved[rec.dateKey] - cnt);
      if (nextDaily > 0) studyLog.dailySolved[rec.dateKey] = nextDaily;
      else delete studyLog.dailySolved[rec.dateKey];
    }
    if (typeof rec.hour === "number" && rec.hour >= 0 && rec.hour < 24) {
      studyLog.byHourSolved[rec.hour] = Math.max(0, (studyLog.byHourSolved[rec.hour] || 0) - cnt);
    }
    if (rec.courseKey && Object.prototype.hasOwnProperty.call(studyLog.byCourseSolved, rec.courseKey)) {
      studyLog.byCourseSolved[rec.courseKey] = Math.max(0, (studyLog.byCourseSolved[rec.courseKey] || 0) - cnt);
    }
    if (rec.sessionRef) {
      rec.sessionRef.solved = Math.max(0, (rec.sessionRef.solved || 0) - cnt);
    }
    saveStudyLog();
  }

  function getTodayStudySec(now) {
    return studyLog.daily[getLocalDateKey(now)] || 0;
  }

  function getMonthStudySec(now) {
    const prefix = `${getLocalMonthKey(now)}-`;
    let total = 0;
    Object.entries(studyLog.daily).forEach(([k, v]) => {
      if (k.startsWith(prefix)) total += v;
    });
    return total;
  }

  function getTodayStudySolved(now) {
    return studyLog.dailySolved[getLocalDateKey(now)] || 0;
  }

  function getMonthStudySolved(now) {
    const prefix = `${getLocalMonthKey(now)}-`;
    let total = 0;
    Object.entries(studyLog.dailySolved).forEach(([k, v]) => {
      if (k.startsWith(prefix)) total += v;
    });
    return total;
  }

  function getStudyDaysStats(now) {
    const dateSet = new Set();
    Object.keys(studyLog.daily).forEach((k) => { if (studyLog.daily[k] > 0) dateSet.add(k); });
    Object.keys(studyLog.dailySolved).forEach((k) => { if (studyLog.dailySolved[k] > 0) dateSet.add(k); });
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
      totalSec: studyLog.totalSec,
      todaySolved: getTodayStudySolved(d),
      monthSolved: getMonthStudySolved(d),
      totalSolved: studyLog.totalSolved,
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
      if (s === 0) return formatForGrade("0{秒|びょう}");
      if (s < 60) return formatForGrade(`${s}{秒|びょう}`);
      if (hours > 0) {
        return formatForGrade(`${hours}{時間|じかん}${mins}{分|ふん}${remSec}{秒|びょう}`);
      }
      return formatForGrade(`${mins}{分|ふん}${remSec}{秒|びょう}`);
    }
    if (s === 0) return formatForGrade("0{分|ふん}");
    if (s < 60) return formatForGrade(`${s}{秒|びょう}`);
    if (hours > 0) {
      return mins > 0
        ? formatForGrade(`${hours}{時間|じかん}${mins}{分|ふん}`)
        : formatForGrade(`${hours}{時間|じかん}`);
    }
    return formatForGrade(`${mins}{分|ふん}`);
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
    if (!el.hudTimer) return;
    el.hudTimer.textContent = `⏱️ ${formatTimerClock(studyTracker.sessionElapsedSec)}`;
  }

  function isAnyModalOpen() {
    return (
      (el.manageModal && !el.manageModal.classList.contains("hidden")) ||
      (el.settingsModal && !el.settingsModal.classList.contains("hidden")) ||
      (el.gradeModal && !el.gradeModal.classList.contains("hidden")) ||
      (el.zoomModal && !el.zoomModal.classList.contains("hidden")) ||
      (el.hwZoomModal && !el.hwZoomModal.classList.contains("hidden")) ||
      (el.changelogModal && !el.changelogModal.classList.contains("hidden"))
    );
  }

  function shouldCountStudyTime() {
    if (!el.screenPlay || el.screenPlay.classList.contains("hidden")) return false;
    if (typeof document.visibilityState === "string" && document.visibilityState === "hidden") return false;
    if (isAnyModalOpen()) return false;
    return true;
  }

  function tickStudyTime(nowMs) {
    const now = typeof nowMs === "number" ? nowMs : Date.now();
    if (!shouldCountStudyTime()) {
      studyTracker.lastTickMs = now;
      return;
    }
    if (!studyTracker.lastTickMs) {
      studyTracker.lastTickMs = now;
      return;
    }
    const rawDelta = Math.floor((now - studyTracker.lastTickMs) / 1000);
    if (rawDelta <= 0) return;

    // 端末スリープ復帰時の異常な長時間ジャンプを防ぐため1ティック上限60秒にクランプ
    const deltaSec = Math.min(rawDelta, 60);
    studyTracker.lastTickMs = rawDelta > 60 ? now : studyTracker.lastTickMs + rawDelta * 1000;
    studyTracker.sessionElapsedSec += deltaSec;
    studyTracker.unsavedSec += deltaSec;
    addStudySeconds(deltaSec, studyTracker.courseKey, new Date(now), true);
    updateHudTimerUI();

    if (studyTracker.unsavedSec >= 5) {
      saveStudyLog();
    }
  }

  function flushStudyTime() {
    if (studyTracker.timerId) {
      tickStudyTime(Date.now());
      if (studyTracker.unsavedSec > 0) saveStudyLog();
    }
  }

  function startStudySession(courseKey) {
    stopStudySession();
    studyTracker.courseKey = normalizeStudyCourseKey(courseKey);
    studyTracker.sessionElapsedSec = 0;
    studyTracker.activeSession = null;
    studyTracker.unsavedSec = 0;
    studyTracker.lastTickMs = Date.now();
    updateHudTimerUI();
    if (typeof setInterval === "function") {
      studyTracker.timerId = setInterval(() => tickStudyTime(Date.now()), 1000);
    }
  }

  function stopStudySession() {
    if (studyTracker.timerId) {
      tickStudyTime(Date.now());
      if (typeof clearInterval === "function") clearInterval(studyTracker.timerId);
      studyTracker.timerId = null;
    }
    if (studyTracker.unsavedSec > 0) {
      saveStudyLog();
    }
    studyTracker.activeSession = null;
    studyTracker.lastTickMs = 0;
  }

  function resumeStudyClockAnchor() {
    if (studyTracker.timerId && shouldCountStudyTime()) {
      studyTracker.lastTickMs = Date.now();
    }
  }

  // 選択中の学年パック（小4・小6等）に合わせて見出し・コース名・図鑑タブ・印刷選択肢のテンプレートを同期
  function syncActiveGradeUI() {
    const pack = getActiveGradePack();
    const g = pack.grade;
    const kCount = pack.kanjiList.length;
    const qCount = pack.questions.length;
    const subPlainTpl = pack.subCourse.labelTpl.replace(/^[^\s]+\s+/, "");
    if (el.brandGradeTag) el.brandGradeTag.dataset.gradeTpl = `{小|しょう}${g}・{全|ぜん}${kCount}{字|じ}`;
    if (el.brandSubText) el.brandSubText.dataset.gradeTpl = `{書|か}いておぼえる {小学|しょうがく}${g}{年生|ねんせい}の{熟語|じゅくご}{問題集|もんだいしゅう}`;
    if (el.gradeSwitchLabel) el.gradeSwitchLabel.dataset.gradeTpl = `{学年|がくねん}をかえる：{小|しょう}${g}`;
    if (el.dashTitle) el.dashTitle.dataset.gradeTpl = `{小|しょう}${g}{漢字|かんじ} マスターの{道|みち}`;
    if (el.dashKanjiTotal) el.dashKanjiTotal.textContent = String(kCount);
    if (el.dashMasteryLabel) el.dashMasteryLabel.dataset.gradeTpl = `クリアした{小|しょう}${g}{漢字|かんじ}`;
    if (el.courseTitleSub) el.courseTitleSub.dataset.gradeTpl = pack.subCourse.labelTpl;
    if (el.printOptSub) el.printOptSub.dataset.gradeTpl = subPlainTpl;
    if (el.printOptAll) el.printOptAll.dataset.gradeTpl = `{全|ぜん}{問題|もんだい}（{小|しょう}${g}{全|ぜん}${kCount}{字|じ}・${qCount}{問|もん}）`;
    if (el.tabPokedexBtn) el.tabPokedexBtn.dataset.gradeTpl = `{小|しょう}${g}{全|ぜん}${kCount}{字|じ}{図鑑|ずかん}`;
  }

  // ページ内の全学年連動UIテキスト（data-grade-tpl / data-grade-title-tpl）を「学習学年の1学年下」までに一括反映
  function applyGradeTexts() {
    syncActiveGradeUI();
    document.querySelectorAll("[data-grade-tpl]").forEach((node) => {
      node.textContent = formatForGrade(node.dataset.gradeTpl);
    });
    document.querySelectorAll("[data-grade-title-tpl]").forEach((node) => {
      node.setAttribute("title", formatForGrade(node.dataset.gradeTitleTpl));
    });
    document.title = formatForGrade(`{漢字|かんじ}クエスト｜{小|しょう}${state.studyGrade}{漢字|かんじ} マスターの{道|みち}`);
  }

  // 学年変更機能（小4・小6の切替、およびテスト時の小1〜小6漢字レベル切替）
  function setStudyGrade(grade) {
    const prevPackGrade = getActiveGradePack().grade;
    const next = Math.max(1, Math.min(6, Math.floor(Number(grade) || 4)));
    state.studyGrade = next;
    if (GRADE_PACKS[next]) {
      try {
        window.localStorage.setItem(GRADE_STORAGE_KEY, String(next));
      } catch (_) {}
    }
    const nextPackGrade = getActiveGradePack().grade;
    if (prevPackGrade !== nextPackGrade) {
      state.selectedPokedexChar = null;
      state.expandedHwHistoryKeys.clear();
      state.draftSheet = null;
      if (el.generatedSheetPanel) el.generatedSheetPanel.classList.add("hidden");
      if (el.printCreateNotice) el.printCreateNotice.classList.add("hidden");
    }
    applyGradeTexts();
    syncSoundUI();
    updateStartDashboard();
    if (el.settingsModal && !el.settingsModal.classList.contains("hidden")) {
      renderFontOptions();
      syncPwaStatusUI();
      syncSheetSyncUI();
    }
    if (el.gradeModal && !el.gradeModal.classList.contains("hidden")) {
      renderGradeOptions();
    }
    if (el.manageModal && !el.manageModal.classList.contains("hidden")) {
      renderModal();
    }
    if (el.screenPrint && !el.screenPrint.classList.contains("hidden")) {
      renderPrintHistory();
    }
    if (el.changelogModal && !el.changelogModal.classList.contains("hidden")) {
      renderChangelogList();
    }
    if (el.hwZoomModal && !el.hwZoomModal.classList.contains("hidden") && state.zoomHwEntrySnapshot) {
      openHwZoomModal(state.zoomHwEntrySnapshot, { silent: true });
    }
  }

  function clampVolumeLevel(val) {
    const n = Math.round(Number(val));
    if (!Number.isFinite(n)) return VOLUME_LEVEL_DEFAULT;
    return Math.max(VOLUME_LEVEL_MIN, Math.min(VOLUME_LEVEL_MAX, n));
  }

  function getVolumeScale(level) {
    const lv = clampVolumeLevel(level);
    return VOLUME_LEVEL_SCALES[lv - 1] || 1.0;
  }

  function syncVolumeSliderUI(target, enabled, level) {
    const lv = clampVolumeLevel(level);
    const pct = ((lv - VOLUME_LEVEL_MIN) / (VOLUME_LEVEL_MAX - VOLUME_LEVEL_MIN)) * 100;
    const row = target === "sfx" ? el.sfxVolumeRow : el.pencilVolumeRow;
    const slider = target === "sfx" ? el.sfxVolumeSlider : el.pencilVolumeSlider;
    const fill = target === "sfx" ? el.sfxVolumeFill : el.pencilVolumeFill;
    const thumb = target === "sfx" ? el.sfxVolumeThumb : el.pencilVolumeThumb;
    const label = target === "sfx" ? el.sfxVolumeLabel : el.pencilVolumeLabel;
    if (row) row.classList.toggle("is-disabled", !enabled);
    if (slider) {
      slider.setAttribute("aria-valuenow", String(lv));
      slider.setAttribute("aria-disabled", String(!enabled));
      slider.setAttribute("tabindex", enabled ? "0" : "-1");
    }
    if (fill) fill.style.width = `${pct}%`;
    if (thumb) thumb.style.left = `${pct}%`;
    if (label) label.textContent = `${lv} / ${VOLUME_LEVEL_MAX}`;
    if (el.volumeStepDots) {
      el.volumeStepDots.forEach((dot) => {
        if (dot.dataset.volTarget === target) {
          const step = Number(dot.dataset.step);
          dot.classList.toggle("is-passed", step <= lv);
          dot.classList.toggle("is-current", step === lv);
          dot.disabled = !enabled;
        }
      });
    }
  }

  // 設定画面内の効果音・筆（筆記音）スイッチおよび5段階ボリュームスライダー表示を同期
  function syncSoundUI() {
    const sfxOn = Boolean(state.soundEnabled);
    if (el.soundToggle) {
      el.soundToggle.classList.toggle("is-on", sfxOn);
      el.soundToggle.setAttribute("aria-checked", String(sfxOn));
      el.soundToggle.setAttribute("aria-pressed", String(sfxOn));
    }
    if (el.soundIcon) el.soundIcon.textContent = sfxOn ? "🔊" : "🔇";
    if (el.soundStateTitle) {
      el.soundStateTitle.textContent = formatForGrade(sfxOn ? "{効果音|こうかおん} ON" : "{効果音|こうかおん} OFF");
    }
    if (el.soundToggleLabel) el.soundToggleLabel.textContent = sfxOn ? "ON" : "OFF";
    syncVolumeSliderUI("sfx", sfxOn, state.sfxVolumeLevel);

    const pencilOn = Boolean(state.pencilSoundEnabled);
    if (el.pencilSoundToggle) {
      el.pencilSoundToggle.classList.toggle("is-on", pencilOn);
      el.pencilSoundToggle.setAttribute("aria-checked", String(pencilOn));
      el.pencilSoundToggle.setAttribute("aria-pressed", String(pencilOn));
    }
    if (el.pencilSoundIcon) el.pencilSoundIcon.textContent = pencilOn ? "✏️" : "🔇";
    if (el.pencilSoundStateTitle) {
      el.pencilSoundStateTitle.textContent = formatForGrade(pencilOn ? "{筆|ふで}のおと ON" : "{筆|ふで}のおと OFF");
    }
    if (el.pencilSoundToggleLabel) el.pencilSoundToggleLabel.textContent = pencilOn ? "ON" : "OFF";
    syncVolumeSliderUI("pencil", pencilOn, state.pencilVolumeLevel);
  }

  function setSfxEnabled(nextOn, opts) {
    state.soundEnabled = Boolean(nextOn);
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, state.soundEnabled ? "on" : "off");
    } catch (_) {}
    syncSoundUI();
    if (!(opts && opts.silent) && state.soundEnabled) {
      sfx.modalOpen();
    }
  }

  function setSfxVolumeLevel(nextLevel, opts) {
    const lv = clampVolumeLevel(nextLevel);
    state.sfxVolumeLevel = lv;
    try {
      window.localStorage.setItem(SFX_VOLUME_STORAGE_KEY, String(lv));
    } catch (_) {}
    syncSoundUI();
    if (!(opts && opts.silent) && state.soundEnabled) {
      sfx.click();
    }
  }

  function setPencilSoundEnabled(nextOn, opts) {
    state.pencilSoundEnabled = Boolean(nextOn);
    try {
      window.localStorage.setItem(PENCIL_SOUND_STORAGE_KEY, state.pencilSoundEnabled ? "on" : "off");
    } catch (_) {}
    if (!state.pencilSoundEnabled) {
      pencilSfx.stop();
    }
    syncSoundUI();
    if (!(opts && opts.silent)) {
      if (state.soundEnabled) {
        if (state.pencilSoundEnabled) sfx.modalOpen();
        else sfx.modalClose();
      } else if (state.pencilSoundEnabled) {
        pencilSfx.preview();
      }
    }
  }

  function setPencilVolumeLevel(nextLevel, opts) {
    const lv = clampVolumeLevel(nextLevel);
    state.pencilVolumeLevel = lv;
    try {
      window.localStorage.setItem(PENCIL_VOLUME_STORAGE_KEY, String(lv));
    } catch (_) {}
    syncSoundUI();
    if (!(opts && opts.silent) && state.pencilSoundEnabled) {
      pencilSfx.preview();
    }
  }

  // 見本漢字フォントをCSSカスタムプロパティに即時適用（フォントごとの縦位置・サイズ拡大・字間補正も同時適用）
  function applyKanjiFont() {
    const font = KANJI_FONTS.find((f) => f.id === state.kanjiFontId) || KANJI_FONTS[0];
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
            if (measureKanjiFontMetrics(font, { force: true }) && state.kanjiFontId === font.id) {
              document.documentElement.style.setProperty("--font-kanji-offset-y", resolveFontOffsetY(font));
              document.documentElement.style.setProperty("--font-kanji-scale", String(resolveFontScale(font)));
              document.documentElement.style.setProperty("--font-kanji-tracking", resolveFontTracking(font, false));
              if (el.settingsModal && !el.settingsModal.classList.contains("hidden")) {
                renderFontOptions();
              }
            }
          })
          .catch(() => {});
      } catch (_) {}
    }
  }

  function renderFontOptions() {
    if (!el.fontOptionList) return;
    el.fontOptionList.innerHTML = KANJI_FONTS.map((f) => {
      const selected = f.id === state.kanjiFontId;
      const badgeHtml = f.badge ? `<span class="font-rec-tag">${escapeHtml(formatForGrade(f.badge))}</span>` : "";
      const offsetY = resolveFontOffsetY(f);
      const scale = resolveFontScale(f);
      const sampleTracking = resolveFontTracking(f, true);
      const sampleFontSize = Math.round(26 * scale);
      const nameText = formatForGrade(f.name);
      const descText = formatForGrade(f.desc);
      return `
        <button type="button" class="font-option-btn ${selected ? "is-selected" : ""}" data-font-id="${escapeHtml(f.id)}" role="radio" aria-checked="${selected}">
          <div class="font-option-info">
            <div class="font-option-name">${escapeHtml(nameText)}${badgeHtml}</div>
            <div class="font-option-desc">${escapeHtml(descText)}</div>
          </div>
          <span class="font-option-sample" style='font-family:${f.family};font-weight:${f.weight};font-size:${sampleFontSize}px;'><span class="font-option-sample-inner" style="letter-spacing:${sampleTracking};margin-right:calc(${sampleTracking} * -1);transform:translateY(${offsetY});">愛令道飛</span></span>
        </button>
      `;
    }).join("");

    el.fontOptionList.querySelectorAll("[data-font-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.kanjiFontId = btn.dataset.fontId;
        try {
          window.localStorage.setItem(FONT_STORAGE_KEY, state.kanjiFontId);
        } catch (_) {}
        applyKanjiFont();
        sfx.click();
        renderFontOptions();
      });
    });
  }

  // ---------- 保護者向け：4桁暗証番号認証・変更・再設定用メールアドレス管理 ----------
  // ソルト付き128bit多段ハッシュ（外部ライブラリ不要・同期・決定的・平文をlocalStorageに残さない）
  function hashSecret(salt, text) {
    const str = `${salt}|${String(text || "")}`;
    const seeds = [0x811c9dc5, 0x9e3779b9, 0x85ebca6b, 0xc2b2ae35];
    const h = seeds.slice();
    for (let r = 0; r < 6; r++) {
      for (let i = 0; i < str.length; i++) {
        const c = str.charCodeAt(i);
        for (let k = 0; k < 4; k++) {
          h[k] ^= (c + r * 31 + k * 17) & 0xff;
          h[k] = Math.imul(h[k], 0x01000193 + k * 6);
          h[k] = ((h[k] << 13) | (h[k] >>> 19)) ^ h[(k + 1) & 3];
        }
      }
    }
    return h.map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("");
  }

  function hashPin(pin) {
    return hashSecret("kq_g4_pin_v1", String(pin || "").trim());
  }

  function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));
  }

  function hashEmail(email) {
    return hashSecret("kq_g4_mail_v1", normalizeEmail(email));
  }

  function maskEmail(email) {
    const norm = normalizeEmail(email);
    const parts = norm.split("@");
    if (parts.length !== 2) return "";
    const local = parts[0];
    const head = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
    return `${head}***@${parts[1]}`;
  }

  function loadParentAuth() {
    parentAuth.pinHash = "";
    parentAuth.recoveryEmailHash = "";
    parentAuth.recoveryEmailMask = "";
    try {
      const raw = window.localStorage.getItem(PARENT_AUTH_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        if (typeof parsed.pinHash === "string") parentAuth.pinHash = parsed.pinHash;
        if (typeof parsed.recoveryEmailHash === "string") parentAuth.recoveryEmailHash = parsed.recoveryEmailHash;
        if (typeof parsed.recoveryEmailMask === "string") parentAuth.recoveryEmailMask = parsed.recoveryEmailMask;
      }
    } catch (_) {}
  }

  function saveParentAuth() {
    try {
      window.localStorage.setItem(PARENT_AUTH_STORAGE_KEY, JSON.stringify({
        pinHash: parentAuth.pinHash,
        recoveryEmailHash: parentAuth.recoveryEmailHash,
        recoveryEmailMask: parentAuth.recoveryEmailMask
      }));
    } catch (_) {}
  }

  function setParentRecoveryEmail(rawEmail) {
    const norm = normalizeEmail(rawEmail);
    if (!norm) {
      parentAuth.recoveryEmailHash = "";
      parentAuth.recoveryEmailMask = "";
      saveParentAuth();
      syncParentAuthUI();
      return { cleared: true };
    }
    if (!isValidEmail(norm)) {
      throw new Error("正しいメールアドレスの形式（例：name@example.com）で入力してください。");
    }
    parentAuth.recoveryEmailHash = hashEmail(norm);
    parentAuth.recoveryEmailMask = maskEmail(norm);
    saveParentAuth();
    syncParentAuthUI();
    return { cleared: false, mask: parentAuth.recoveryEmailMask };
  }

  function updatePinDots(container, count) {
    if (!container) return;
    const dots = container.querySelectorAll(".pin-dot");
    dots.forEach((dot, idx) => {
      dot.classList.toggle("is-filled", idx < count);
    });
  }

  function syncParentAuthUI() {
    const hasPin = Boolean(parentAuth.pinHash);
    const hasMail = Boolean(parentAuth.recoveryEmailHash);
    if (el.parentGateOpenBtn) {
      el.parentGateOpenBtn.textContent = hasPin
        ? "🔓 暗証番号を入力して開く"
        : "🔑 はじめての暗証番号を設定して開く";
    }
    if (el.parentAuthPill) {
      el.parentAuthPill.classList.toggle("is-ok", hasPin);
      el.parentAuthPill.textContent = hasPin ? "✅ 暗証番号 設定済み" : "未設定";
    }
    if (el.parentRecoveryEmailStatus) {
      const gasTxt = /^https:\/\//i.test(sheetSync.url) ? " ／ メール自動送信連携中" : "";
      el.parentRecoveryEmailStatus.textContent = hasMail
        ? `再設定用メールアドレス：${parentAuth.recoveryEmailMask}（登録済み${gasTxt}）`
        : "再設定用メールアドレス：未登録（暗証番号を忘れた時のため登録をおすすめします）";
    }
    if (el.parentPinForgotBtn) {
      el.parentPinForgotBtn.classList.toggle("hidden", !(hasPin && pinFlow.mode === "unlock"));
    }
  }

  function hidePinPanels() {
    if (el.parentPinPanel) el.parentPinPanel.classList.add("hidden");
    if (el.parentRecoveryBox) el.parentRecoveryBox.classList.add("hidden");
    if (el.parentPinMsg) el.parentPinMsg.classList.add("hidden");
    if (el.parentRecoveryMsg) el.parentRecoveryMsg.classList.add("hidden");
    if (el.parentGateOpenBtn && !state.parentUnlocked) el.parentGateOpenBtn.classList.remove("hidden");
    pinFlow.buffer = "";
    updatePinDots(el.parentPinDots, 0);
  }

  // 設定モーダル内で新しく開いたパネル（暗証番号テンキー等）が画面内に収まるよう自動スクロールする
  function scrollSettingsToElement(targetEl) {
    if (!targetEl) return;
    const run = () => {
      try {
        const container = el.settingsBody || (el.settingsModal && el.settingsModal.querySelector ? el.settingsModal.querySelector(".settings-body") : null);
        if (container && typeof container.getBoundingClientRect === "function" && typeof targetEl.getBoundingClientRect === "function") {
          const cRect = container.getBoundingClientRect();
          const tRect = targetEl.getBoundingClientRect();
          const curTop = Number(container.scrollTop) || 0;
          const targetTopRel = tRect.top - cRect.top + curTop;
          const targetBottomRel = tRect.bottom - cRect.top + curTop;
          const margin = 18;
          let nextTop = curTop;
          if (cRect.height > 0 && tRect.height + margin * 2 <= cRect.height) {
            if (targetBottomRel + margin > curTop + cRect.height) {
              nextTop = targetBottomRel + margin - cRect.height;
            } else if (targetTopRel - margin < curTop) {
              nextTop = Math.max(0, targetTopRel - margin);
            }
          } else {
            nextTop = Math.max(0, targetTopRel - 12);
          }
          nextTop = Math.max(0, Math.round(nextTop));
          if (typeof container.scrollTo === "function") {
            container.scrollTo({ top: nextTop, behavior: "smooth" });
          }
          container.scrollTop = nextTop;
          return;
        }
        if (typeof targetEl.scrollIntoView === "function") {
          targetEl.scrollIntoView({ behavior: "smooth", block: "end" });
        }
      } catch (_) {}
    };
    if (typeof requestAnimationFrame === "function") {
      requestAnimationFrame(run);
    } else {
      run();
    }
  }

  function startPinFlow(mode, infoMsg) {
    pinFlow.mode = mode;
    pinFlow.buffer = "";
    if (mode === "setup1" || mode === "reset1") pinFlow.firstPin = "";
    if (el.parentGateOpenBtn) el.parentGateOpenBtn.classList.add("hidden");
    if (el.parentRecoveryBox) el.parentRecoveryBox.classList.add("hidden");
    if (el.parentPinPanel) el.parentPinPanel.classList.remove("hidden");
    updatePinDots(el.parentPinDots, 0);

    const titles = {
      unlock: "保護者用の暗証番号（4桁）を入力してください",
      setup1: "【初回設定 1/2】新しい暗証番号（4桁）を入力してください",
      setup2: "【初回設定 2/2】確認のため、もう一度同じ4桁を入力してください",
      reset1: "【再設定 1/2】新しい暗証番号（4桁）を入力してください",
      reset2: "【再設定 2/2】確認のため、もう一度同じ4桁を入力してください"
    };
    const subs = {
      unlock: "",
      setup1: "お子様に分かりにくい4桁の数字をおすすめします。",
      setup2: "先ほど入力した4桁と同じ数字を入力してください。",
      reset1: "新しい4桁の暗証番号を決めて入力してください。",
      reset2: "確認のため、もう一度同じ4桁を入力してください。"
    };
    if (el.parentPinTitle) el.parentPinTitle.textContent = titles[mode] || titles.unlock;
    if (el.parentPinSub) {
      const subText = subs[mode] || "";
      el.parentPinSub.textContent = subText;
      el.parentPinSub.classList.toggle("hidden", !subText);
    }
    if (el.parentPinMsg) {
      if (infoMsg) {
        showSettingsFeedback(el.parentPinMsg, infoMsg, false);
      } else {
        el.parentPinMsg.classList.add("hidden");
      }
    }
    syncParentAuthUI();
    scrollSettingsToElement(el.parentPinPanel);
  }

  function handleGatePinKey(key) {
    if (!el.parentPinPanel || el.parentPinPanel.classList.contains("hidden")) return;
    if (pinFlow.mode === "unlock" && pinFlow.lockUntilMs > Date.now()) {
      const sec = Math.max(1, Math.ceil((pinFlow.lockUntilMs - Date.now()) / 1000));
      showSettingsFeedback(el.parentPinMsg, `連続して間違えたため一時ロック中です（あと ${sec} 秒お待ちください）。`, true);
      sfx.retry();
      return;
    }

    if (key === "clear") {
      pinFlow.buffer = "";
      updatePinDots(el.parentPinDots, 0);
      sfx.modalClose();
      return;
    }
    if (key === "back") {
      pinFlow.buffer = pinFlow.buffer.slice(0, -1);
      updatePinDots(el.parentPinDots, pinFlow.buffer.length);
      sfx.modalClose();
      return;
    }
    if (!/^\d$/.test(String(key)) || pinFlow.buffer.length >= 4) return;

    pinFlow.buffer += String(key);
    updatePinDots(el.parentPinDots, pinFlow.buffer.length);
    sfx.click();

    if (pinFlow.buffer.length < 4) return;
    const entered = pinFlow.buffer;

    if (pinFlow.mode === "setup1") {
      pinFlow.firstPin = entered;
      startPinFlow("setup2");
      return;
    }
    if (pinFlow.mode === "setup2") {
      if (entered !== pinFlow.firstPin) {
        sfx.retry();
        pinFlow.firstPin = "";
        startPinFlow("setup1");
        showSettingsFeedback(el.parentPinMsg, "確認用の暗証番号が一致しませんでした。最初から入力してください。", true);
        return;
      }
      parentAuth.pinHash = hashPin(entered);
      saveParentAuth();
      pinFlow.failCount = 0;
      pinFlow.lockUntilMs = 0;
      setParentUnlocked(true);
      sfx.modalOpen();
      // 初回設定時に続けて再設定用メールアドレスの登録を案内（任意・後からでも登録可）
      let mailMsg = "✅ 暗証番号（4桁）を設定しました！";
      try {
        const enteredMail = window.prompt(
          "暗証番号を設定しました！\n続けて、暗証番号を忘れた時のための「再設定用メールアドレス」を登録しますか？\n（あとから「暗証番号・再設定用メールの管理」でも登録できます。今はスキップする場合はキャンセルを押してください）",
          ""
        );
        if (enteredMail && enteredMail.trim()) {
          const r = setParentRecoveryEmail(enteredMail);
          if (!r.cleared) mailMsg = `✅ 暗証番号と再設定用メール（${r.mask}）を登録しました！`;
        }
      } catch (err) {
        mailMsg = `✅ 暗証番号を設定しました！（※メール登録：${err.message}）`;
      }
      showSettingsFeedback(el.parentAuthMsg, mailMsg, false);
      return;
    }

    if (pinFlow.mode === "reset1") {
      pinFlow.firstPin = entered;
      startPinFlow("reset2");
      return;
    }
    if (pinFlow.mode === "reset2") {
      if (entered !== pinFlow.firstPin) {
        sfx.retry();
        pinFlow.firstPin = "";
        startPinFlow("reset1");
        showSettingsFeedback(el.parentPinMsg, "確認用の暗証番号が一致しませんでした。もう一度新しい4桁を入力してください。", true);
        return;
      }
      parentAuth.pinHash = hashPin(entered);
      saveParentAuth();
      pinFlow.failCount = 0;
      pinFlow.lockUntilMs = 0;
      pinFlow.pendingCode = "";
      pinFlow.pendingCodeExpireMs = 0;
      setParentUnlocked(true);
      sfx.modalOpen();
      showSettingsFeedback(el.parentAuthMsg, "✅ 新しい暗証番号を再設定しました！", false);
      return;
    }

    // ロック解除モード
    if (hashPin(entered) === parentAuth.pinHash) {
      pinFlow.failCount = 0;
      pinFlow.lockUntilMs = 0;
      setParentUnlocked(true);
      sfx.modalOpen();
    } else {
      pinFlow.failCount += 1;
      pinFlow.buffer = "";
      updatePinDots(el.parentPinDots, 0);
      sfx.retry();
      if (pinFlow.failCount >= 5) {
        pinFlow.lockUntilMs = Date.now() + 30000;
        pinFlow.failCount = 0;
        showSettingsFeedback(el.parentPinMsg, "5回連続で間違えたため、30秒間ロックしました。暗証番号を忘れた場合は下から再設定できます。", true);
      } else {
        showSettingsFeedback(el.parentPinMsg, `暗証番号が違います。（あと ${5 - pinFlow.failCount} 回で一時ロック）`, true);
      }
    }
  }

  function openPinRecoveryPanel() {
    if (el.parentPinPanel) el.parentPinPanel.classList.add("hidden");
    if (el.parentRecoveryBox) el.parentRecoveryBox.classList.remove("hidden");
    if (el.parentRecoveryMsg) el.parentRecoveryMsg.classList.add("hidden");
    if (el.parentRecoveryVerifyCodeBtn) el.parentRecoveryVerifyCodeBtn.classList.add("hidden");
    const hasMail = Boolean(parentAuth.recoveryEmailHash);
    const hasGas = /^https:\/\//i.test(sheetSync.url);
    if (el.parentRecoveryHint) {
      el.parentRecoveryHint.textContent = hasMail
        ? `登録中のメールアドレス：${parentAuth.recoveryEmailMask}（${hasGas ? "確認後、6桁の再設定コードをメール送信します" : "登録メールアドレスを入力して本人確認を行います"}）`
        : "再設定用メールアドレスが登録されていないため、メールからの再設定は利用できません。";
    }
    if (el.parentRecoveryStartBtn) el.parentRecoveryStartBtn.disabled = !hasMail;
    scrollSettingsToElement(el.parentRecoveryBox);
  }

  async function sendPinResetCodeViaGas(email, code) {
    if (!/^https:\/\//i.test(sheetSync.url) || typeof fetch !== "function") return false;
    try {
      await fetch(sheetSync.url, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "sendPinReset", email, code })
      });
      return true;
    } catch (_) {
      return false;
    }
  }

  async function startPinRecoveryByEmail() {
    if (!parentAuth.recoveryEmailHash) {
      showSettingsFeedback(el.parentRecoveryMsg, "再設定用メールアドレスが未登録です。", true);
      return;
    }
    const entered = window.prompt(
      `登録している再設定用メールアドレスを入力してください\n（ヒント：${parentAuth.recoveryEmailMask}）`,
      ""
    );
    if (entered === null) return;
    if (hashEmail(entered) !== parentAuth.recoveryEmailHash) {
      sfx.retry();
      showSettingsFeedback(el.parentRecoveryMsg, "登録されているメールアドレスと一致しませんでした。", true);
      return;
    }

    // Google Apps Script連携が設定済みの場合は6桁コードをメール自動送信して2段階確認
    if (/^https:\/\//i.test(sheetSync.url)) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      pinFlow.pendingCode = code;
      pinFlow.pendingCodeExpireMs = Date.now() + 10 * 60 * 1000;
      const sent = await sendPinResetCodeViaGas(normalizeEmail(entered), code);
      if (sent) {
        sfx.click();
        if (el.parentRecoveryVerifyCodeBtn) el.parentRecoveryVerifyCodeBtn.classList.remove("hidden");
        showSettingsFeedback(
          el.parentRecoveryMsg,
          `📧 ${parentAuth.recoveryEmailMask} へ6桁の再設定コードを送信しました。「届いた6桁コードを入力」から入力してください。`,
          false
        );
        return;
      }
    }

    // GAS未設定（またはオフライン）時はメールアドレス完全一致確認のみで再設定ステップへ
    sfx.click();
    startPinFlow("reset1", "✅ メールアドレスを確認しました。新しい4桁の暗証番号を入力してください。");
  }

  function verifyRecoveryCodePrompt() {
    if (!pinFlow.pendingCode || Date.now() > pinFlow.pendingCodeExpireMs) {
      showSettingsFeedback(el.parentRecoveryMsg, "再設定コードの有効期限が切れました。もう一度メールアドレス確認からやり直してください。", true);
      return;
    }
    const entered = window.prompt("メールに届いた6桁の再設定コードを入力してください：", "");
    if (entered === null) return;
    if (String(entered).trim() !== pinFlow.pendingCode) {
      sfx.retry();
      showSettingsFeedback(el.parentRecoveryMsg, "再設定コードが一致しません。メールの内容をご確認ください。", true);
      return;
    }
    sfx.click();
    startPinFlow("reset1", "✅ 再設定コードを確認しました。新しい4桁の暗証番号を入力してください。");
  }

  // ロック解除後：暗証番号の変更フロー（現在4桁 → 新4桁 → 新4桁確認）
  function closeChangePinPanel() {
    changePinFlow.active = false;
    changePinFlow.buffer = "";
    changePinFlow.firstPin = "";
    if (el.parentPinChangePanel) el.parentPinChangePanel.classList.add("hidden");
    updatePinDots(el.parentChangeDots, 0);
  }

  function startChangePinFlow(step) {
    changePinFlow.active = true;
    changePinFlow.step = step;
    changePinFlow.buffer = "";
    if (step === "current") changePinFlow.firstPin = "";
    if (el.parentPinChangePanel) el.parentPinChangePanel.classList.remove("hidden");
    updatePinDots(el.parentChangeDots, 0);
    const labels = {
      current: "【変更 1/3】現在の暗証番号（4桁）を入力してください",
      new1: "【変更 2/3】新しい暗証番号（4桁）を入力してください",
      new2: "【変更 3/3】確認のため、もう一度新しい4桁を入力してください"
    };
    if (el.parentChangeTitle) el.parentChangeTitle.textContent = labels[step] || labels.current;
    scrollSettingsToElement(el.parentPinChangePanel);
  }

  function handleChangePinKey(key) {
    if (!changePinFlow.active || !el.parentPinChangePanel || el.parentPinChangePanel.classList.contains("hidden")) return;
    if (key === "clear") {
      changePinFlow.buffer = "";
      updatePinDots(el.parentChangeDots, 0);
      sfx.modalClose();
      return;
    }
    if (key === "back") {
      changePinFlow.buffer = changePinFlow.buffer.slice(0, -1);
      updatePinDots(el.parentChangeDots, changePinFlow.buffer.length);
      sfx.modalClose();
      return;
    }
    if (!/^\d$/.test(String(key)) || changePinFlow.buffer.length >= 4) return;
    changePinFlow.buffer += String(key);
    updatePinDots(el.parentChangeDots, changePinFlow.buffer.length);
    sfx.click();

    if (changePinFlow.buffer.length < 4) return;
    const entered = changePinFlow.buffer;

    if (changePinFlow.step === "current") {
      if (parentAuth.pinHash && hashPin(entered) !== parentAuth.pinHash) {
        sfx.retry();
        changePinFlow.buffer = "";
        updatePinDots(el.parentChangeDots, 0);
        showSettingsFeedback(el.parentAuthMsg, "現在の暗証番号が違います。", true);
        return;
      }
      if (el.parentAuthMsg) el.parentAuthMsg.classList.add("hidden");
      startChangePinFlow("new1");
      return;
    }
    if (changePinFlow.step === "new1") {
      changePinFlow.firstPin = entered;
      startChangePinFlow("new2");
      return;
    }
    if (changePinFlow.step === "new2") {
      if (entered !== changePinFlow.firstPin) {
        sfx.retry();
        changePinFlow.firstPin = "";
        startChangePinFlow("new1");
        showSettingsFeedback(el.parentAuthMsg, "確認用の新しい暗証番号が一致しませんでした。もう一度入力してください。", true);
        return;
      }
      parentAuth.pinHash = hashPin(entered);
      saveParentAuth();
      closeChangePinPanel();
      syncParentAuthUI();
      sfx.modalOpen();
      showSettingsFeedback(el.parentAuthMsg, "✅ 暗証番号を新しい4桁に変更しました！", false);
    }
  }

  // 保護者向け機能：全メニューを折りたたみ／個別クリックで展開
  function collapseAllParentAccordions() {
    (el.parentAccItems || []).forEach((item) => {
      item.classList.remove("is-open");
      const btn = item.querySelector ? item.querySelector("[data-parent-acc-toggle]") : null;
      const body = item.querySelector ? item.querySelector(".parent-acc-body") : null;
      if (btn) btn.setAttribute("aria-expanded", "false");
      if (body) body.classList.add("hidden");
    });
  }

  function toggleParentAccordion(key, forceOpen) {
    if (!key) return false;
    let nowOpen = false;
    let openedItem = null;
    (el.parentAccItems || []).forEach((item) => {
      if (item.dataset.parentAcc !== key) return;
      const btn = item.querySelector ? item.querySelector("[data-parent-acc-toggle]") : null;
      const body = item.querySelector ? item.querySelector(".parent-acc-body") : null;
      const currentlyOpen = item.classList.contains("is-open");
      nowOpen = forceOpen === undefined ? !currentlyOpen : Boolean(forceOpen);
      item.classList.toggle("is-open", nowOpen);
      if (btn) btn.setAttribute("aria-expanded", String(nowOpen));
      if (body) body.classList.toggle("hidden", !nowOpen);
      if (nowOpen) openedItem = item;
    });
    if (openedItem) scrollSettingsToElement(openedItem);
    return nowOpen;
  }

  function setParentUnlocked(unlocked) {
    state.parentUnlocked = Boolean(unlocked);
    if (el.parentLockPill) {
      el.parentLockPill.classList.toggle("is-ok", state.parentUnlocked);
      el.parentLockPill.textContent = state.parentUnlocked ? "🔓 ロック解除中" : "🔒 ロック中";
    }
    if (el.parentGateBox) el.parentGateBox.classList.toggle("hidden", state.parentUnlocked);
    if (el.parentZoneContent) el.parentZoneContent.classList.toggle("hidden", !state.parentUnlocked);
    closeChangePinPanel();
    collapseAllParentAccordions();
    if (!state.parentUnlocked) {
      hidePinPanels();
    }
    syncParentAuthUI();
    if (state.parentUnlocked && el.parentZoneContent) {
      scrollSettingsToElement(el.parentZoneContent);
    }
  }

  function openSettingsModal(opts) {
    const wasOpen = el.settingsModal && !el.settingsModal.classList.contains("hidden");
    flushStudyTime();
    syncVersionUI();
    syncSoundUI();
    syncPwaStatusUI();
    syncSheetSyncUI();
    syncHandwritingPrefsUI();
    syncParentAuthUI();
    renderFontOptions();
    ensureKanjiFontsLoaded();
    setParentUnlocked(false);
    if (el.backupStatusMsg) el.backupStatusMsg.classList.add("hidden");
    if (el.sheetSyncMsg) el.sheetSyncMsg.classList.add("hidden");
    if (el.hwLogSettingsMsg) el.hwLogSettingsMsg.classList.add("hidden");
    if (el.parentAuthMsg) el.parentAuthMsg.classList.add("hidden");
    if (el.parentResetMsg) el.parentResetMsg.classList.add("hidden");
    el.settingsModal.classList.remove("hidden");
    if (!wasOpen && !(opts && opts.silent)) sfx.modalOpen();
  }

  function closeSettingsModal(opts) {
    const wasOpen = el.settingsModal && !el.settingsModal.classList.contains("hidden");
    el.settingsModal.classList.add("hidden");
    setParentUnlocked(false);
    if (wasOpen && !(opts && opts.silent)) sfx.modalClose();
    resumeStudyClockAnchor();
  }

  // 学年変更モーダル（小4・小6対応、他学年も順次拡張可能）
  function renderGradeOptions() {
    if (!el.gradeOptionGrid) return;
    const activePackGrade = getActiveGradePack().grade;
    el.gradeOptionGrid.innerHTML = GRADE_CATALOG.map((item) => {
      const isActive = item.grade === activePackGrade;
      const titleText = formatForGrade(`{小|しょう}${item.grade}`);
      const countText = formatForGrade(`{全|ぜん}${item.kanjiCount}{字|じ}`);
      const badgeText = item.available
        ? formatForGrade(isActive ? `{学習中|がくしゅうちゅう}（${item.questionCount}{問|もん}）` : `{全|ぜん}${item.questionCount}{問|もん}`)
        : "じゅんびちゅう";
      return `
        <button type="button" class="grade-option-card ${isActive ? "is-active" : ""} ${item.available ? "" : "is-soon"}" data-grade-choice="${item.grade}" role="radio" aria-checked="${isActive}">
          <span class="grade-option-title">${escapeHtml(titleText)}</span>
          <span class="grade-option-count">${escapeHtml(countText)}</span>
          <span class="grade-option-badge">${escapeHtml(badgeText)}</span>
        </button>
      `;
    }).join("");

    el.gradeOptionGrid.querySelectorAll("[data-grade-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const g = Number(btn.dataset.gradeChoice);
        const item = GRADE_CATALOG.find((x) => x.grade === g);
        if (!item) return;
        if (item.available) {
          if (el.gradeSoonNotice) el.gradeSoonNotice.classList.add("hidden");
          setStudyGrade(g);
          closeGradeModal();
        } else if (el.gradeSoonNotice) {
          sfx.click();
          const availText = getAvailableGradePacks()
            .map((p) => `{小|しょう}${p.grade}（{全|ぜん}${p.kanjiList.length}{字|じ}・${p.questions.length}{問|もん}）`)
            .join("・");
          el.gradeSoonNotice.textContent = formatForGrade(
            `📢 {小|しょう}${g}{漢字|かんじ}の{問題集|もんだいしゅう}は ただいまじゅんびちゅうです！いまは ${availText}であそべます。`
          );
          el.gradeSoonNotice.classList.remove("hidden");
        }
      });
    });
  }

  function openGradeModal(opts) {
    const wasOpen = el.gradeModal && !el.gradeModal.classList.contains("hidden");
    flushStudyTime();
    if (el.gradeSoonNotice) el.gradeSoonNotice.classList.add("hidden");
    renderGradeOptions();
    if (el.gradeModal) el.gradeModal.classList.remove("hidden");
    if (!wasOpen && !(opts && opts.silent)) sfx.modalOpen();
  }

  function closeGradeModal(opts) {
    const wasOpen = el.gradeModal && !el.gradeModal.classList.contains("hidden");
    if (el.gradeModal) el.gradeModal.classList.add("hidden");
    if (wasOpen && !(opts && opts.silent)) sfx.modalClose();
    resumeStudyClockAnchor();
  }

  function syncModeUI() {
    const isHw = state.inputMode === "handwriting";
    el.modeButtons.forEach((btn) => {
      const active = btn.dataset.mode === state.inputMode;
      btn.classList.toggle("is-selected", active);
      btn.setAttribute("aria-checked", String(active));
    });
    if (isHw && HW) {
      // オフライン時の即時認識に備えてローカル辞書をバックグラウンドで事前準備
      setTimeout(() => HW.preloadLocalTemplates(ALL_ANSWER_CHARS), 60);
    }
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          solvedIds: Array.from(progress.solvedIds),
          reviewIds: Array.from(progress.reviewIds),
          pastReviewIds: Array.from(progress.pastReviewIds),
          unlearnedIds: Array.from(progress.unlearnedIds),
          kanjiWeakness: progress.kanjiWeakness
        })
      );
    } catch (_) {}
  }

  function saveSheets() {
    try {
      window.localStorage.setItem(
        SHEETS_STORAGE_KEY,
        JSON.stringify({
          nextSeq: sheetStore.nextSeq,
          sheets: sheetStore.sheets
        })
      );
    } catch (_) {}
  }

  function getQuestionStatus(id) {
    if (progress.solvedIds.has(id)) return "solved";
    if (progress.reviewIds.has(id)) return "review";
    if (progress.unlearnedIds.has(id)) return "unlearned";
    return "unseen";
  }

  function snapshotKanjiWeakness(question) {
    const snap = {};
    if (!question) return snap;
    for (const ch of question.kanji) {
      if (ALL_GRADE_KANJI_SET.has(ch) && !(ch in snap)) {
        snap[ch] = progress.kanjiWeakness[ch] || 0;
      }
    }
    return snap;
  }

  function restoreKanjiWeakness(snap) {
    if (!snap) return;
    Object.entries(snap).forEach(([ch, val]) => {
      if (val > 0) progress.kanjiWeakness[ch] = val;
      else delete progress.kanjiWeakness[ch];
    });
    saveProgress();
  }

  // 問題の状態を排他的に更新（"solved" | "review" | "unlearned" | "unseen"）
  function setQuestionStatus(id, status) {
    progress.solvedIds.delete(id);
    progress.reviewIds.delete(id);
    progress.unlearnedIds.delete(id);

    if (status === "solved") progress.solvedIds.add(id);
    else if (status === "review") {
      progress.reviewIds.add(id);
      progress.pastReviewIds.add(id);
    } else if (status === "unlearned") progress.unlearnedIds.add(id);

    saveProgress();
  }

  function restorePastReviewFlag(id, wasInPastReview) {
    if (wasInPastReview) progress.pastReviewIds.add(id);
    else progress.pastReviewIds.delete(id);
    saveProgress();
  }

  // 問題に含まれる対象学年漢字のにがて度を増減する
  function bumpKanjiWeakness(question, delta) {
    if (!question) return;
    const seen = new Set();
    for (const ch of question.kanji) {
      if (!ALL_GRADE_KANJI_SET.has(ch) || seen.has(ch)) continue;
      seen.add(ch);
      const next = Math.max(0, (progress.kanjiWeakness[ch] || 0) + delta);
      if (next > 0) progress.kanjiWeakness[ch] = next;
      else delete progress.kanjiWeakness[ch];
    }
    saveProgress();
  }

  // 漢字1文字の実効にがて度（保存値と現在のにがて登録中を合算考慮）
  function getKanjiWeaknessScore(ch) {
    const stored = progress.kanjiWeakness[ch] || 0;
    if (stored > 0) return stored;
    for (const id of progress.reviewIds) {
      const q = QUESTION_MAP.get(id);
      if (q && q.kanji.includes(ch)) return 1;
    }
    return 0;
  }

  // 問題単位のにがて度（含まれる対象学年漢字の最大にがて度）
  function getQuestionWeaknessScore(question) {
    let maxScore = 0;
    for (const ch of question.kanji) {
      if (ALL_GRADE_KANJI_SET.has(ch)) {
        maxScore = Math.max(maxScore, getKanjiWeaknessScore(ch));
      }
    }
    return maxScore;
  }

  // こたえカード／拡大モーダルから「にがて」マークをトグル
  function toggleWeakMarkForQuestion(questionId) {
    const q = QUESTION_MAP.get(questionId);
    if (!q) return false;
    const isNowWeak = !progress.reviewIds.has(questionId);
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
    const pack = targetPack || getActiveGradePack();
    const set = new Set();
    progress.solvedIds.forEach((id) => {
      if (!pack.questionIdSet.has(id)) return;
      const q = QUESTION_MAP.get(id);
      if (!q) return;
      for (const ch of q.kanji) {
        if (pack.kanjiSet.has(ch)) set.add(ch);
      }
    });
    return set;
  }

  // 純粋に未出題（一度も解いていない）の問題を取得（現在選択中の学年スコープ）
  function getUnseenQuestions(course) {
    const pack = getActiveGradePack();
    return pack.questions.filter((q) => {
      if (progress.solvedIds.has(q.id)) return false;
      if (progress.reviewIds.has(q.id)) return false;
      if (progress.unlearnedIds.has(q.id)) return false;
      if (course === "general") return q.category === "general";
      if (course === "prefecture" || course === "special") return isSubCourseQuestion(q, pack);
      return true;
    });
  }

  // 過去ににがてだったクリア済み問題（現在にがて中・未習を除く）を取得
  function getPastSolvedReviewQuestions() {
    const pack = getActiveGradePack();
    return pack.questions.filter(
      (q) =>
        progress.pastReviewIds.has(q.id) &&
        progress.solvedIds.has(q.id) &&
        !progress.reviewIds.has(q.id) &&
        !progress.unlearnedIds.has(q.id)
    );
  }

  // 出題コース・トグルスイッチ設定に応じた出題可能問題を取得
  function getAvailableQuestions(course) {
    const pack = getActiveGradePack();
    if (course === "review") {
      if (!state.includeSolved) {
        return pack.questions.filter((q) => progress.reviewIds.has(q.id));
      }
      // 「クリアずみの問題もだす」ON時：現在のにがて＋過去ににがてだったクリア済み問題も復習対象にする
      return pack.questions.filter(
        (q) =>
          !progress.unlearnedIds.has(q.id) &&
          (progress.reviewIds.has(q.id) || (progress.pastReviewIds.has(q.id) && progress.solvedIds.has(q.id)))
      );
    }
    if (!state.includeSolved) {
      return getUnseenQuestions(course);
    }
    // 「一度解いた問題も出す」ON時：まだ習っていないかも以外は全問対象
    return pack.questions.filter((q) => {
      if (progress.unlearnedIds.has(q.id)) return false;
      if (course === "general") return q.category === "general";
      if (course === "prefecture" || course === "special") return isSubCourseQuestion(q, pack);
      return true;
    });
  }

  // ---------- 効果音（Web Audio API・優しい音色の均一ラウドネス設計 se01〜se08 ＋ 紙の筆記音） ----------
  let audioCtx = null;
  const SFX_BASE_GAIN = 0.19; // 柔らかい sine 波基準のピーク音量（triangle 波は倍音ぶん自動で抑制して聴感音量を揃える）

  function getAudioContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    return audioCtx;
  }

  // 波形と周波数ごとの聴感補正（前の丸く優しい音色を保ちつつ、全効果音の体感音量を均一化＋5段階ボリューム反映）
  function calcLoudnessGain(freq, relVolume, type, volumeLevelOverride) {
    const f = Math.max(180, Number(freq) || 520);
    const waveComp = type === "triangle" ? 0.72 : 1.0;
    const freqComp = f < 420 ? 1.15 : f > 880 ? 0.90 : 1.0;
    const rel = typeof relVolume === "number" && relVolume > 0 ? relVolume : 1.0;
    const volScale = getVolumeScale(volumeLevelOverride !== undefined ? volumeLevelOverride : state.sfxVolumeLevel);
    return Math.min(0.42, SFX_BASE_GAIN * waveComp * freqComp * rel * volScale);
  }

  function scheduleTone(ctx, freq, duration, type, startOffset, relVolume) {
    const lead = 0.008; // 最初の1音目の頭切れを防ぐ微小リードタイム
    const now = ctx.currentTime + lead + (startOffset || 0);
    const dur = Math.max(0.06, duration || 0.09);
    const waveType = type || "sine";
    const peak = calcLoudnessGain(freq, relVolume, waveType);
    const attack = Math.min(0.015, dur * 0.22);
    const endTime = now + dur;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = waveType;
    osc.frequency.setValueAtTime(freq, now);

    // アタック直後から自然に減衰する丸いカーブ（8ビット風にならない柔らかい響き）
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, endTime);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(endTime + 0.02);
  }

  function playTone(freq, duration, type, startOffset, relVolume) {
    if (!state.soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      try {
        const p = ctx.resume();
        if (p && typeof p.then === "function") {
          p.then(() => scheduleTone(ctx, freq, duration, type, startOffset, relVolume)).catch(() => {});
          return;
        }
      } catch (_) {}
    }
    scheduleTone(ctx, freq, duration, type, startOffset, relVolume);
  }

  // 手書き中の「紙に鉛筆で線を書く摩擦音」リアルタイム合成エンジン（外部ファイル不要・完全オフライン対応）
  const pencilSfx = (() => {
    let nodes = null;
    let idleTimer = null;
    let active = false;
    let lastGain = 0;
    let lastFreq = 2200;

    function setParamSmooth(param, val, now, tc) {
      if (!param) return;
      if (typeof param.setTargetAtTime === "function") {
        param.setTargetAtTime(val, now, tc);
      } else if (typeof param.setValueAtTime === "function") {
        param.setValueAtTime(val, now);
      }
    }

    function ensureNodes(ctx) {
      if (nodes && nodes.ctx === ctx) return nodes;
      if (
        !ctx ||
        typeof ctx.createBuffer !== "function" ||
        typeof ctx.createBufferSource !== "function" ||
        typeof ctx.createBiquadFilter !== "function" ||
        typeof ctx.createGain !== "function"
      ) {
        return null;
      }
      try {
        const sampleRate = Math.max(22050, Number(ctx.sampleRate) || 44100);
        const len = Math.round(sampleRate * 1.8); // 周期感が出ない1.8秒バッファ
        const buffer = ctx.createBuffer(1, len, sampleRate);
        const data = buffer.getChannelData(0);

        // ピンクノイズ＋紙の繊維粒状感を合成し、上質紙を黒鉛の芯が滑る質感を作成
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        let grain = 0.85;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
          b6 = white * 0.115926;
          // 紙の細かな凹凸によるごく自然な微小ゆらぎ
          if ((i & 31) === 0) grain = 0.72 + Math.random() * 0.56;
          data[i] = (pink * 0.72 + white * 0.28) * grain;
        }
        // ループ継ぎ目のクリック音を防ぐため先頭・末尾をクロスフェード
        const fade = Math.min(256, Math.floor(len / 8));
        for (let i = 0; i < fade; i++) {
          const t = i / fade;
          data[len - fade + i] = data[len - fade + i] * (1 - t) + data[i] * t;
        }

        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;

        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.setValueAtTime(950, ctx.currentTime);
        if (hp.Q && typeof hp.Q.setValueAtTime === "function") hp.Q.setValueAtTime(0.7, ctx.currentTime);

        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(2200, ctx.currentTime);
        if (bp.Q && typeof bp.Q.setValueAtTime === "function") bp.Q.setValueAtTime(1.35, ctx.currentTime);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);

        src.connect(hp);
        hp.connect(bp);
        bp.connect(gain);
        gain.connect(ctx.destination);
        src.start(ctx.currentTime);

        nodes = { ctx, src, hp, bp, gain };
        return nodes;
      } catch (_) {
        return null;
      }
    }

    function clearIdle() {
      if (idleTimer) {
        clearTimeout(idleTimer);
        idleTimer = null;
      }
    }

    function silenceNow(tc) {
      clearIdle();
      active = false;
      lastGain = 0;
      if (!nodes) return;
      try {
        setParamSmooth(nodes.gain.gain, 0.0001, nodes.ctx.currentTime, tc || 0.018);
      } catch (_) {}
    }

    function start() {
      if (!state.pencilSoundEnabled) return;
      const ctx = getAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        try { ctx.resume(); } catch (_) {}
      }
      const n = ensureNodes(ctx);
      if (!n) return;
      active = true;
      clearIdle();
      const now = ctx.currentTime;
      const volScale = getVolumeScale(state.pencilVolumeLevel);
      lastFreq = 2050;
      lastGain = Math.min(0.36, 0.03 * volScale);
      setParamSmooth(n.bp.frequency, lastFreq, now, 0.015);
      setParamSmooth(n.gain.gain, lastGain, now, 0.012);
      // ペン先を着けたまま動かない場合は45ms後にすぐ無音へ落とす
      idleTimer = setTimeout(() => silenceNow(0.022), 45);
    }

    function move(info) {
      if (!state.pencilSoundEnabled) {
        if (active) silenceNow(0.012);
        return;
      }
      const ctx = getAudioContext();
      if (!ctx) return;
      const n = ensureNodes(ctx);
      if (!n) return;
      active = true;
      clearIdle();

      const normSpeed = Math.max(0, Number(info && info.normSpeed) || 0);
      const intensity = Math.min(1, Math.pow(normSpeed / 3.2, 0.72));
      const volScale = getVolumeScale(state.pencilVolumeLevel);
      const targetFreq = Math.round(1900 + intensity * 1600); // 1900Hz(ゆっくり)〜3500Hz(素早い払い)
      const targetGain = Math.min(0.36, (0.032 + intensity * 0.135) * volScale); // 上品で心地よい紙擦れ音量（5段階調整反映）
      const now = ctx.currentTime;

      lastFreq = targetFreq;
      lastGain = targetGain;
      setParamSmooth(n.bp.frequency, targetFreq, now, 0.018);
      setParamSmooth(n.gain.gain, targetGain, now, 0.016);

      // 65ms 移動が止まったら自然に消音（鳴りっぱなし防止）
      idleTimer = setTimeout(() => silenceNow(0.024), 65);
    }

    // 設定画面で筆の音量スライダーを動かした時の短い試聴音（1画さっと書いたような摩擦音）
    function preview() {
      if (!state.pencilSoundEnabled) return;
      const ctx = getAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        try { ctx.resume(); } catch (_) {}
      }
      const n = ensureNodes(ctx);
      if (!n) return;
      active = true;
      clearIdle();
      const now = ctx.currentTime;
      const volScale = getVolumeScale(state.pencilVolumeLevel);
      lastFreq = 2550;
      lastGain = Math.min(0.36, 0.115 * volScale);
      setParamSmooth(n.bp.frequency, lastFreq, now, 0.015);
      setParamSmooth(n.gain.gain, lastGain, now, 0.014);
      idleTimer = setTimeout(() => silenceNow(0.03), 170);
    }

    function stop() {
      silenceNow(0.018);
    }

    return {
      start,
      move,
      preview,
      stop,
      getState: () => ({ active, hasNodes: Boolean(nodes), lastGain, lastFreq })
    };
  })();

  // se01〜se08 統一サウンドルール（前の優しい音色を維持＋音量バランスを均一化）
  function playSe01() {
    // （se01）ホームなど画面全体が変わる時：「ポピピ↑」
    playTone(523, 0.07, "sine", 0, 1.0);
    playTone(659, 0.07, "sine", 0.058, 1.0);
    playTone(784, 0.14, "sine", 0.116, 1.0);
  }
  function playSe03() {
    // （se03 / se02）ウィンドウ開く・トグルON・ボタン押下時：「ポピ↑」
    playTone(520, 0.07, "sine", 0, 1.0);
    playTone(740, 0.105, "sine", 0.055, 1.0);
  }
  function playSe04() {
    // （se04）ウィンドウ閉じる・トグルOFF・もどす/けすボタン：「ピポ↓」
    playTone(740, 0.07, "sine", 0, 1.0);
    playTone(520, 0.105, "sine", 0.055, 1.0);
  }
  function playSe05() {
    // （se05）問題をはじめるスタート音：「ポポピパ↑」（階段状に音程を上げる優しい4音）
    playTone(523, 0.075, "sine", 0, 1.0);
    playTone(587, 0.075, "sine", 0.06, 1.0);
    playTone(784, 0.09, "sine", 0.12, 1.0);
    playTone(1046, 0.18, "sine", 0.185, 1.0);
  }
  function playSe06(combo) {
    // （se06）正解音：「ピロリン」（従来の澄んだ triangle 波＋自然な減衰）
    const boost = Math.min(Number(combo) || 0, 6) * 26;
    playTone(523 + boost, 0.11, "triangle", 0, 1.0);
    playTone(659 + boost, 0.11, "triangle", 0.07, 1.0);
    playTone(784 + boost, 0.20, "triangle", 0.14, 1.0);
  }
  function playSe07() {
    // （se07）不正解音：「ペ↑ポポ↓」（柔らかく少し残念な音）
    playTone(370, 0.06, "sine", 0, 1.0);
    playTone(440, 0.085, "sine", 0.038, 1.0);
    playTone(330, 0.11, "sine", 0.12, 1.0);
    playTone(262, 0.21, "sine", 0.22, 1.0);
  }
  function playSe08() {
    // （se08）問題終了音（通常クリア・途中終了共通）：「ピポパポ」（従来の軽やかな triangle 波＋自然な減衰）
    [523, 659, 784, 1046].forEach((n, idx) => playTone(n, 0.22, "triangle", idx * 0.1, 1.0));
  }

  const sfx = {
    se01: playSe01,
    se02: playSe03, // （se02）ボタン押下は聞こえやすさのため se03 を適用
    se03: playSe03,
    se04: playSe04,
    se05: playSe05,
    se06: playSe06,
    se07: playSe07,
    se08: playSe08,
    home: playSe01,
    click: playSe03,
    modalOpen: playSe03,
    modalClose: playSe04,
    start: playSe05,
    reveal: playSe03,
    correct: playSe06,
    retry: playSe07,
    unlearned: playSe03,
    clear: playSe08,
    pencilStart: pencilSfx.start,
    pencilMove: pencilSfx.move,
    pencilStop: pencilSfx.stop
  };

  // ---------- 紙吹雪エフェクト ----------
  const confetti = {
    particles: [],
    rafId: null,
    launch(count) {
      const canvas = el.confettiCanvas;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const colors = ["#1f8a70", "#f59e0b", "#60a5fa", "#fb7185", "#a78bfa", "#34d399"];

      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: canvas.width * (0.2 + Math.random() * 0.6),
          y: canvas.height * 0.35,
          vx: (Math.random() - 0.5) * 11,
          vy: -Math.random() * 10 - 3,
          size: Math.random() * 7 + 5,
          color: colors[i % colors.length],
          rotation: Math.random() * 360,
          vRot: (Math.random() - 0.5) * 12,
          life: 1
        });
      }

      if (!this.rafId) {
        const tick = () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          this.particles.forEach((p) => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.28;
            p.rotation += p.vRot;
            p.life -= 0.014;
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
            ctx.restore();
          });
          this.particles = this.particles.filter((p) => p.life > 0 && p.y < canvas.height + 30);
          if (this.particles.length > 0) {
            this.rafId = requestAnimationFrame(tick);
          } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            this.rafId = null;
          }
        };
        this.rafId = requestAnimationFrame(tick);
      }
    }
  };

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

  // スマホ用ハンバーガーメニューの開閉制御
  function setHeaderMenuOpen(open) {
    if (!el.menuToggleBtn || !el.headerActions) return;
    const isOpen = Boolean(open);
    el.menuToggleBtn.classList.toggle("is-open", isOpen);
    el.headerActions.classList.toggle("is-open", isOpen);
    el.menuToggleBtn.setAttribute("aria-expanded", String(isOpen));
    el.menuToggleBtn.setAttribute("aria-label", isOpen ? "メニューを閉じる" : "メニューを開く");
  }

  function closeHeaderMenu() {
    setHeaderMenuOpen(false);
  }

  // 2段階確認の吹き出し制御（未入力こたえあわせ・途中終了）
  function clearRevealConfirm() {
    state.confirmEmptyReveal = false;
    if (el.revealConfirmBubble) el.revealConfirmBubble.classList.add("hidden");
    if (el.revealBtn) el.revealBtn.classList.remove("is-confirming");
  }

  function clearQuitConfirm() {
    state.confirmQuit = false;
    if (el.quitConfirmBubble) el.quitConfirmBubble.classList.add("hidden");
    if (el.quitStudyBtn) el.quitStudyBtn.classList.remove("is-confirming");
  }

  function clearAllConfirmBubbles() {
    clearRevealConfirm();
    clearQuitConfirm();
  }

  // スマホ学習中のヘッダー・HUD・問題文スクロール追従（sticky）の正確な縦オフセットを同期
  function syncMobileStickyOffsets() {
    try {
      const root = document.documentElement;
      if (!root || !root.style || typeof root.style.setProperty !== "function") return;
      const headerEl = document.querySelector ? document.querySelector(".app-header") : null;
      const hudEl = document.querySelector ? document.querySelector("#screen-play .hud-bar") : null;
      const headerH = headerEl && typeof headerEl.getBoundingClientRect === "function"
        ? Math.ceil(headerEl.getBoundingClientRect().height)
        : 0;
      const hudH = hudEl && typeof hudEl.getBoundingClientRect === "function"
        ? Math.ceil(hudEl.getBoundingClientRect().height)
        : 0;
      const safeHeaderH = headerH > 20 ? headerH : 50;
      const safeHudH = hudH > 16 ? hudH : 40;
      root.style.setProperty("--mobile-hud-top", `${safeHeaderH}px`);
      root.style.setProperty("--mobile-qbox-top", `${safeHeaderH + safeHudH + 4}px`);
    } catch (_) {}
  }

  // 問題解答中のブラウザバック（戻るボタン／スワイプ戻り）を検出し、外部離脱を防いでホームへ誘導する履歴ガード
  function pushPlayHistoryGuard(forcePush) {
    if (!forcePush && state.playHistoryGuardPushed) return;
    try {
      if (window.history && typeof window.history.pushState === "function") {
        window.history.pushState({ kanjiQuestGuard: "play" }, "", window.location ? window.location.href : undefined);
        state.playHistoryGuardPushed = true;
      }
    } catch (_) {}
  }

  function handlePlayPopState() {
    // プレイ画面表示中のみブラウザバックを捕捉して中断確認を表示
    if (!el.screenPlay || el.screenPlay.classList.contains("hidden")) {
      state.playHistoryGuardPushed = false;
      return;
    }
    state.playHistoryGuardPushed = false;
    const msg = formatForGrade("いまの{勉強|べんきょう}を{途中|とちゅう}でやめて、ホームにもどりますか？");
    if (window.confirm(msg)) {
      closeSettingsModal({ silent: true });
      closeManageModal({ silent: true });
      closeGradeModal({ silent: true });
      closeZoomModal({ silent: true });
      closeHwZoomModal({ silent: true });
      closeChangelogModal({ silent: true });
      sfx.home();
      switchScreen("start");
    } else {
      // キャンセル時はプレイ画面を維持し、次回のブラウザバックも検知できるようガードを再投入
      pushPlayHistoryGuard(true);
    }
  }

  function switchScreen(target) {
    closeHeaderMenu();
    clearAllConfirmBubbles();
    closeHwZoomModal({ silent: true });
    closeChangelogModal({ silent: true });
    el.screenStart.classList.toggle("hidden", target !== "start");
    el.screenPlay.classList.toggle("hidden", target !== "play");
    el.screenResult.classList.toggle("hidden", target !== "result");
    el.screenPrint.classList.toggle("hidden", target !== "print");
    // プレイ画面表示中クラスを付与してiPad等でのノー・スクロール最適化＆スマホ追従を適用
    document.body.classList.toggle("is-play-screen", target === "play");
    // トップページでは図鑑の左に「印刷」、それ以外の画面では「ホーム」を表示
    el.topPrintBtn.classList.toggle("hidden", target !== "start");
    el.homeBtn.classList.toggle("hidden", target === "start");
    if (target === "play") {
      pushPlayHistoryGuard(false);
      requestAnimationFrame(syncMobileStickyOffsets);
    } else {
      stopStudySession();
      clearHintNudge();
      destroyHandwritingPads();
    }
    if (target === "start") {
      updateStartDashboard();
    }
    // 画面遷移時に前のボタンにフォーカスが残ってEnter/Spaceが誤爆しないよう解除
    if (document.activeElement && document.activeElement.tagName === "BUTTON") {
      document.activeElement.blur();
    }
    // ホームへ戻る時・ホームから移動する最初のページ等は必ず画面トップへ頭出し
    scrollToTop();
  }

  // ---------- スタート画面の進捗反映 ----------
  function updateStartDashboard() {
    const pack = getActiveGradePack();
    const mastered = getMasteredKanjiSet(pack);
    const unseenAll = getUnseenQuestions("all").length;
    const availAll = getAvailableQuestions("all").length;
    const availGeneral = getAvailableQuestions("general").length;
    const availPref = getAvailableQuestions("prefecture").length;
    const availReview = getAvailableQuestions("review").length;
    const pastSolvedReviewCount = getPastSolvedReviewQuestions().length;
    const solvedCount = getActiveIdCount(progress.solvedIds);
    const reviewCount = getActiveIdCount(progress.reviewIds);
    const unlearnedCount = getActiveIdCount(progress.unlearnedIds);

    el.dashKanjiCount.textContent = String(mastered.size);
    if (el.dashKanjiTotal) el.dashKanjiTotal.textContent = String(pack.kanjiList.length);
    const pct = pack.kanjiList.length > 0 ? Math.round((mastered.size / pack.kanjiList.length) * 100) : 0;
    el.dashKanjiBar.style.width = `${pct}%`;

    const qUnit = formatForGrade("{問|もん}");
    el.statRemain.textContent = `${unseenAll}${qUnit}`;
    el.statSolved.textContent = `${solvedCount}${qUnit}`;
    el.statReview.textContent = `${reviewCount}${qUnit}`;
    el.statUnlearned.textContent = `${unlearnedCount}${qUnit}`;

    // トップ画面の学習時間＆解いた問題数（今日・今月・トータル）を更新
    const timeSummary = getStudySummary();
    if (el.statTimeToday) el.statTimeToday.textContent = formatStudyDuration(timeSummary.todaySec, false);
    if (el.statTimeMonth) el.statTimeMonth.textContent = formatStudyDuration(timeSummary.monthSec, false);
    if (el.statTimeTotal) el.statTimeTotal.textContent = formatStudyDuration(timeSummary.totalSec, false);
    if (el.statSolvedToday) el.statSolvedToday.textContent = `${timeSummary.todaySolved}${qUnit}`;
    if (el.statSolvedMonth) el.statSolvedMonth.textContent = `${timeSummary.monthSolved}${qUnit}`;
    if (el.statSolvedTotal) el.statSolvedTotal.textContent = `${timeSummary.totalSolved}${qUnit}`;

    // ホーム画面の現在のコンボ数＆過去最高コンボ数を更新
    const comboUnit = formatForGrade("{連続|れんぞく}");
    if (el.statComboCurrent) el.statComboCurrent.textContent = `${comboStore.currentCombo}${comboUnit}`;
    if (el.statComboBest) el.statComboBest.textContent = `${comboStore.bestCombo}${comboUnit}`;

    const prefix = state.includeSolved ? formatForGrade("{対象|たいしょう} ") : "のこり ";
    el.courseMetaAll.textContent = `${prefix}${availAll}${qUnit}`;
    el.courseMetaGeneral.textContent = `${prefix}${availGeneral}${qUnit}`;
    el.courseMetaPrefecture.textContent = `${prefix}${availPref}${qUnit}`;
    el.courseMetaReview.textContent = state.includeSolved
      ? (pastSolvedReviewCount > 0
          ? `${prefix}${availReview}${qUnit}（かこ${pastSolvedReviewCount}${qUnit}ふくむ）`
          : `${prefix}${availReview}${qUnit}`)
      : `${reviewCount}${qUnit}`;

    if (el.includeSolvedSwitch) {
      el.includeSolvedSwitch.classList.toggle("is-on", state.includeSolved);
      el.includeSolvedSwitch.setAttribute("aria-checked", String(state.includeSolved));
    }

    const selectedAvailable = getAvailableQuestions(state.course).length;
    if (selectedAvailable === 0) {
      el.startBtn.disabled = true;
      el.startEmptyNotice.classList.remove("hidden");
      if (state.course === "review") {
        el.startEmptyNotice.textContent = (!state.includeSolved && pastSolvedReviewCount > 0)
          ? formatForGrade(`いま「にがて」に{登録|とうろく}されている{問題|もんだい}はありません！{右上|みぎうえ}の「クリア{済|ず}みの{問題|もんだい}もだす」をONにすると、かこににがてだった${pastSolvedReviewCount}{問|もん}もふくしゅうできるよ。`)
          : formatForGrade("いま「にがて」に{登録|とうろく}されている{問題|もんだい}はありません！ほかのコースを{選|えら}んでね。");
      } else {
        el.startEmptyNotice.textContent = formatForGrade("このコースの{未出題|みしゅつだい}{問題|もんだい}はすべて{解|と}きおわりました！{右上|みぎうえ}の「クリア{済|ず}みの{問題|もんだい}もだす」スイッチをONにするか、{図鑑|ずかん}から{復習|ふくしゅう}してね。");
      }
    } else {
      el.startBtn.disabled = false;
      el.startEmptyNotice.classList.add("hidden");
    }
  }

  // ---------- ゲーム開始・出題（未習時はカウントを増やさず補充） ----------
  function getCourseLabel(course) {
    if (course === "general") return formatForGrade("{基本|きほん}の{熟語|じゅくご}");
    if (course === "prefecture" || course === "special") {
      const subTpl = getActiveGradePack().subCourse.labelTpl.replace(/^[^\s]+\s+/, "");
      return formatForGrade(subTpl);
    }
    if (course === "review") return formatForGrade("にがて{復習|ふくしゅう}");
    return formatForGrade("{全|ぜん}{問題|もんだい}");
  }

  function startGame(customDeck, customLabel, options) {
    const pool = customDeck && customDeck.length > 0 ? customDeck : getAvailableQuestions(state.course);
    if (pool.length === 0) {
      switchScreen("start");
      return;
    }

    const shuffled = options && options.noShuffle ? pool.slice() : shuffle(pool);
    state.isPracticeMode = Boolean(options && options.isPractice);
    state.targetCount = customDeck && customDeck.length > 0 ? shuffled.length : Math.min(state.questionCount, shuffled.length);
    state.completedCount = 0;
    state.currentQuestion = shuffled.shift();
    state.reserveQueue = shuffled; // 未習でスキップされた時の補充用キュー
    state.stars = 0;
    state.combo = comboStore.currentCombo; // 問題数やコースをまたいでも連続コンボを継続
    state.maxCombo = 0;
    state.lastComboSuppressed = false;
    state.results = [];
    state.history = [];
    state.hintOpen = false;
    state.answered = false;
    state.unlearnedPreview = false;
    state.transitioning = false;

    el.hudCourseBadge.textContent = customLabel || getCourseLabel(state.course);
    el.quitStudyBtn.textContent = state.isPracticeMode ? "📚 漢字図鑑へ もどる" : "🏁 勉強を途中で終了する";

    if (!(options && options.silent)) sfx.start();
    switchScreen("play");
    const resolvedCourseKey = state.course === "prefecture" ? getActiveGradePack().subCourse.key : state.course;
    const sessionCourseKey = state.isPracticeMode
      ? "practice"
      : (options && options.courseKey ? options.courseKey : resolvedCourseKey);
    startStudySession(sessionCourseKey);
    renderQuestion();
  }

  // 漢字の練習モードから再び漢字図鑑を開く
  function returnToPokedexFromPractice() {
    flushStudyTime();
    const attempted = state.results.filter((r) => r.outcome !== "unlearned");
    const correctCount = state.results.filter((r) => r.outcome === "correct").length;
    const elapsedSec = studyTracker.sessionElapsedSec;
    if (attempted.length > 0 && sheetSync.autoSend && sheetSync.url) {
      sendStudyLogToSheet("practice", {
        courseKey: "practice",
        sessionSolved: attempted.length,
        sessionCorrect: correctCount,
        sessionSec: elapsedSec
      }, false);
    }
    const tab = state.practiceReturnTab || "pokedex";
    const ch = state.practiceReturnChar || null;
    state.isPracticeMode = false;
    state.currentQuestion = null;
    switchScreen("start");
    openManageModal(tab, ch);
  }

  function clearHintNudge() {
    if (state.hintNudgeTimer) {
      clearTimeout(state.hintNudgeTimer);
      state.hintNudgeTimer = null;
    }
    if (el.hintBtn) {
      el.hintBtn.classList.remove("is-nudge");
    }
  }

  // 問題表示後または「ぜんぶけす」後、5秒間書き始めなかったらヒントボタンをぴくぴく膨らませる
  function scheduleHintNudge() {
    clearHintNudge();
    state.hintNudgeTimer = setTimeout(() => {
      state.hintNudgeTimer = null;
      if (el.screenPlay.classList.contains("hidden")) return;
      if (state.answered || state.hwRecognizing || state.hintOpen) return;
      if (state.inputMode === "handwriting" && state.hwPads.some((p) => p.hasInk())) return;
      el.hintBtn.classList.add("is-nudge");
    }, 5000);
  }

  function setHintVisibility(open) {
    state.hintOpen = open;
    el.hintBox.classList.toggle("hidden", !open);
    el.hintBtn.setAttribute("aria-expanded", String(open));
    el.hintBtn.textContent = open ? "✕ ヒントを閉じる" : "💡 ヒントを見る";
    if (open) clearHintNudge();
  }

  function destroyHandwritingPads() {
    pencilSfx.stop();
    state.hwPads.forEach((p) => p.destroy());
    state.hwPads = [];
    state.hwSwapButtons = [];
    if (el.hwPadsGrid) el.hwPadsGrid.innerHTML = "";
  }

  function updateSwapButtons() {
    if (!state.hwSwapButtons) return;
    state.hwSwapButtons.forEach(({ btn, leftIdx, rightIdx }) => {
      const leftPad = state.hwPads[leftIdx];
      const rightPad = state.hwPads[rightIdx];
      const canSwap = Boolean((leftPad && leftPad.hasInk()) || (rightPad && rightPad.hasInk()));
      btn.disabled = !canSwap;
    });
  }

  function swapHandwritingPads(idxA, idxB) {
    const padA = state.hwPads[idxA];
    const padB = state.hwPads[idxB];
    if (!padA || !padB) return;
    const strokesA = padA.getStrokes();
    const strokesB = padB.getStrokes();
    padA.setStrokes(strokesB);
    padB.setStrokes(strokesA);
    sfx.click();
    updateSwapButtons();
  }

  function setupHandwritingPads(q) {
    destroyHandwritingPads();
    if (state.inputMode !== "handwriting" || !HW) {
      el.handwritingArea.classList.add("hidden");
      return;
    }

    const chars = Array.from(q.kanji);
    el.hwPadsGrid.classList.toggle("is-long", chars.length >= 3);
    el.handwritingArea.classList.remove("hidden");
    state.hwSwapButtons = [];

    chars.forEach((_, idx) => {
      const card = document.createElement("div");
      card.className = "hw-pad-card";

      const wrap = document.createElement("div");
      wrap.className = "hw-canvas-wrap";

      const placeholder = document.createElement("span");
      placeholder.className = "hw-placeholder";
      placeholder.textContent = `${idx + 1}文字目`;

      const canvas = document.createElement("canvas");
      canvas.className = "hw-canvas";
      canvas.setAttribute("aria-label", `${idx + 1}文字目の手書き入力欄`);

      wrap.appendChild(placeholder);
      wrap.appendChild(canvas);

      const controls = document.createElement("div");
      controls.className = "hw-pad-controls";

      const strokeBadge = document.createElement("span");
      strokeBadge.className = "hw-stroke-badge";
      strokeBadge.textContent = "0画";

      const undoBtn = document.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "hw-pad-btn";
      undoBtn.textContent = "↩ もどす";
      undoBtn.disabled = true;

      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "hw-pad-btn";
      clearBtn.textContent = "🗑️ けす";
      clearBtn.disabled = true;

      controls.appendChild(strokeBadge);
      controls.appendChild(undoBtn);
      controls.appendChild(clearBtn);
      card.appendChild(wrap);
      card.appendChild(controls);
      el.hwPadsGrid.appendChild(card);

      const pad = HW.createPad(canvas, {
        onStrokeStart() {
          // 書き始めた瞬間にヒントの発光誘導と確認吹き出しを停止＋紙の筆記音を開始
          clearHintNudge();
          clearAllConfirmBubbles();
          pencilSfx.start();
        },
        onStrokeMove(info) {
          pencilSfx.move(info);
        },
        onStrokeEnd() {
          pencilSfx.stop();
        },
        onChange(count) {
          strokeBadge.textContent = `${count}画`;
          wrap.classList.toggle("has-ink", count > 0);
          undoBtn.disabled = count === 0;
          clearBtn.disabled = count === 0;
          updateSwapButtons();
          clearRevealConfirm();
          if (count > 0) {
            clearHintNudge();
          } else if (!state.answered && !state.hwPads.some((p) => p.hasInk())) {
            scheduleHintNudge();
          }
        }
      });

      undoBtn.addEventListener("click", () => {
        sfx.modalClose();
        pad.undo();
      });
      clearBtn.addEventListener("click", () => {
        sfx.modalClose();
        pad.clear();
      });

      state.hwPads.push(pad);

      // 隣り合う手書きマスの間に「左右入れ替え」ボタンを配置
      if (idx < chars.length - 1) {
        const swapBtn = document.createElement("button");
        swapBtn.type = "button";
        swapBtn.className = "hw-swap-btn";
        swapBtn.disabled = true;
        swapBtn.title = `${idx + 1}文字目と${idx + 2}文字目を入れかえる`;
        swapBtn.setAttribute("aria-label", `${idx + 1}文字目と${idx + 2}文字目を入れかえる`);
        swapBtn.innerHTML = `<span class="hw-swap-icon" aria-hidden="true">⇄</span><span class="hw-swap-label">いれかえ</span>`;
        const leftIdx = idx;
        const rightIdx = idx + 1;
        swapBtn.addEventListener("click", () => swapHandwritingPads(leftIdx, rightIdx));
        el.hwPadsGrid.appendChild(swapBtn);
        state.hwSwapButtons.push({ btn: swapBtn, leftIdx, rightIdx });
      }
    });

    // DOM描画後に正確なレイアウト幅で高DPIリサイズを確定
    requestAnimationFrame(() => {
      state.hwPads.forEach((p) => p.resize());
    });
  }

  // 1問目は「🏠 ホームに戻る」、2問目以降は「◀ 前の問題に戻る」へ切替（常に押下可能）
  function syncPrevQuestionButton() {
    if (!el.prevQuestionBtn) return;
    const isFirst = state.history.length === 0;
    el.prevQuestionBtn.disabled = false;
    el.prevQuestionBtn.dataset.action = isFirst ? "home" : "prev";
    el.prevQuestionBtn.title = isFirst ? "ホームに戻る" : "ひとつ前の問題にもどる";
    const labelText = isFirst ? "🏠 ホームに戻る" : "◀ 前の問題に戻る";
    if (el.prevQuestionBtnLabel) {
      el.prevQuestionBtnLabel.textContent = labelText;
    } else {
      el.prevQuestionBtn.textContent = labelText;
    }
  }

  // 最終問題の回答後ボタンラベルを「結果を見る」へ切替（練習モードは従来ラベル維持）
  function updateNextActionLabels() {
    if (state.isPracticeMode) {
      if (el.btnHwNextLabel) el.btnHwNextLabel.textContent = "📚 他の漢字も練習する";
      if (el.btnNextUnlearnedLabel) el.btnNextUnlearnedLabel.textContent = "📚 他の漢字も練習する";
      return;
    }
    const isLastByAnswer = state.completedCount + 1 >= state.targetCount || state.reserveQueue.length === 0;
    const isLastByUnlearned = state.reserveQueue.length === 0;
    if (el.btnHwNextLabel) {
      el.btnHwNextLabel.textContent = isLastByAnswer ? "🏁 結果を見る" : "つぎの問題へ すすむ";
    }
    if (el.btnNextUnlearnedLabel) {
      el.btnNextUnlearnedLabel.textContent = isLastByUnlearned ? "🏁 結果を見る" : "つぎの問題へ すすむ";
    }
  }

  function renderQuestion() {
    const q = state.currentQuestion;
    if (!q) {
      showResult(false);
      return;
    }

    // 実際に挑戦可能な上限（残り補充数が目標に足りない場合は自動で調整）
    const maxPossible = state.completedCount + 1 + state.reserveQueue.length;
    const effectiveTarget = Math.min(state.targetCount, maxPossible);
    const isHw = state.inputMode === "handwriting";

    state.answered = false;
    state.unlearnedPreview = false;
    state.transitioning = false;
    state.hwRecognizing = false;
    state.hwAutoJudged = false;
    state.hwCurrentOutcome = null;
    state.hwCurrentStrokeWarn = false;
    state.lastComboSuppressed = false;
    clearAllConfirmBubbles();

    // 回答前レイアウトに戻す
    el.stageCard.classList.remove("is-revealed");
    el.stageCard.classList.toggle("is-hw-mode", isHw);
    el.beforeAnswerActions.classList.remove("hidden");
    syncPrevQuestionButton();
    el.revealBtn.disabled = false;
    el.revealBtnLabel.textContent = isHw ? "🔍 こたえあわせ" : "👀 回答を見る";
    updateNextActionLabels();
    el.answerPanel.classList.add("hidden");
    el.hwVerdictBar.classList.add("hidden");
    el.hwCompareGrid.classList.add("hidden");
    el.judgeHwAuto.classList.add("hidden");
    el.kanjiGrid.classList.remove("hidden");
    el.judgeNormal.classList.remove("hidden");
    el.judgeUnlearnedDone.classList.add("hidden");
    el.btnCorrect.classList.remove("is-celebrating");
    el.btnCorrect.querySelector(".judge-main").textContent = "かけた！";
    el.answerBadge.classList.remove("is-unlearned");
    el.answerBadge.textContent = "せいかい";

    // HUD更新（未習を押した場合は completedCount が増えないので同じ番号のまま表示）
    el.hudProgressText.textContent = `第 ${state.completedCount + 1} / ${effectiveTarget} 問`;
    el.hudStars.textContent = `⭐ ${state.stars}`;
    updateComboBadge();

    const pct = Math.round((state.completedCount / effectiveTarget) * 100);
    el.progressFill.style.width = `${pct}%`;
    el.progressWrap.setAttribute("aria-valuenow", String(pct));

    // 問題表示
    const activePack = getActiveGradePack();
    const isSubQ = isSubCourseQuestion(q, activePack);
    if (isHw) {
      el.questionTag.textContent = isSubQ
        ? `${formatForGrade(activePack.subCourse.tagTpl)}（下のマスに1文字ずつ書こう）`
        : "✍️ ひらがな部分を下のマスに1文字ずつ書こう";
    } else {
      el.questionTag.textContent = isSubQ
        ? `${formatForGrade(activePack.subCourse.tagTpl)}（ひらがな部分を紙に書こう）`
        : "✏️ ひらがな部分を紙に漢字で書こう";
    }
    const targetSpan = `<span class="target-hiragana">${escapeHtml(q.target)}</span>`;
    el.questionSentence.innerHTML = `${escapeHtml(q.before)}${targetSpan}${escapeHtml(q.after)}`;

    // 手書き入力モードなら解答文字数分の手書きマスを準備
    setupHandwritingPads(q);

    // ヒント初期化（開閉可能）＆5秒間書き始めなかった時のヒントぴくぴく誘導タイマー開始
    el.hintText.textContent = q.hint;
    setHintVisibility(false);
    scheduleHintNudge();
    // 前の操作ボタンにフォーカスが残ってEnter/Spaceが誤爆しないよう解除
    if (document.activeElement && document.activeElement.tagName === "BUTTON") {
      document.activeElement.blur();
    }
    // 新しい問題表示時も画面トップに頭出し＆スマホ追従オフセットを更新
    scrollToTop();
    requestAnimationFrame(syncMobileStickyOffsets);
  }

  function updateComboBadge() {
    if (state.combo >= 2) {
      el.hudCombo.textContent = `🔥 ${state.combo}れんぞく！`;
      el.hudCombo.classList.remove("hidden");
    } else {
      el.hudCombo.classList.add("hidden");
    }
  }

  // 回答・解説を中央に大きく表示する（紙モード・手書きモード・回答前未習の共通）
  function displayAnswerAndExplanation(isFromUnlearned, hwCheck) {
    const q = state.currentQuestion;
    if (!q) return;

    clearHintNudge();
    clearAllConfirmBubbles();
    state.answered = true;
    state.unlearnedPreview = Boolean(isFromUnlearned);

    // 回答表示の中身を描画
    el.answerBadge.textContent = isFromUnlearned ? "🌱 まだ習っていないかも・せいかい" : "せいかい";
    el.answerBadge.classList.toggle("is-unlearned", Boolean(isFromUnlearned));
    el.answerReading.textContent = q.reading;

    const chars = Array.from(q.kanji);

    if (hwCheck && !isFromUnlearned) {
      // 手書きモードの答え合わせ：自動判定バナー＋「お手本 vs あなたの字」比較表示
      el.handwritingArea.classList.add("hidden");
      el.kanjiGrid.classList.add("hidden");
      el.hwVerdictBar.classList.remove("hidden");
      el.hwCompareGrid.classList.remove("hidden");

      const recText = hwCheck.items.map((it) => (it.status === "empty" ? "□" : it.recognized || "？")).join("");
      const strokeDiffList = hwCheck.items
        .filter((it) => it.status === "stroke_mismatch")
        .map((it) => `「${it.expected}」${it.drawnStrokes}画→正${it.expectedStrokes}画`);
      const strokeDiffSummary = strokeDiffList.join(" ／ ");
      el.hwVerdictBar.classList.remove("is-perfect", "is-stroke-warn", "is-miss", "is-empty");
      if (hwCheck.allExact) {
        el.hwVerdictBar.classList.add("is-perfect");
        el.hwVerdictIcon.textContent = "🎉";
        el.hwVerdictTitle.textContent = "ぜんぶ せいかい！ すごいぞ！";
        el.hwVerdictSub.textContent = `読み取り結果：「${recText}」が せいかい・画数とも一致しました`;
      } else if (hwCheck.allCharMatched && hwCheck.hasStrokeMismatch) {
        el.hwVerdictBar.classList.add("is-stroke-warn");
        el.hwVerdictIcon.textContent = "⚠️";
        el.hwVerdictTitle.textContent = "△ せいかいだけど、画数ちがいがあったよ！";
        el.hwVerdictSub.textContent = `画数に注意：${strokeDiffSummary}`;
      } else if (hwCheck.allEmpty) {
        el.hwVerdictBar.classList.add("is-empty");
        el.hwVerdictIcon.textContent = "✏️";
        el.hwVerdictTitle.textContent = "お手本を見て おぼえよう！";
        el.hwVerdictSub.textContent = "まだ書かれていないマスがありました。書きなおして挑戦もできるよ";
      } else {
        el.hwVerdictBar.classList.add("is-miss");
        el.hwVerdictIcon.textContent = "👀";
        el.hwVerdictTitle.textContent = "おしい！ お手本と見くらべてみよう";
        el.hwVerdictSub.textContent = hwCheck.hasStrokeMismatch
          ? `読み取り：「${recText}」 ／ せいかい：「${q.kanji}」（⚠️ 画数ちがい：${strokeDiffSummary}）`
          : `読み取り結果：「${recText}」 ／ せいかい：「${q.kanji}」`;
      }

      if (hwCheck.engineLabel) {
        el.hwEngineBadge.textContent = hwCheck.engineLabel;
        el.hwEngineBadge.classList.remove("hidden");
      } else {
        el.hwEngineBadge.classList.add("hidden");
      }

      // 左側：正解（お手本）＋正しい画数 ／ 右側：手書き（あなたが書いた字）＋判定バッジ の2カラム表示
      el.hwCompareGrid.classList.toggle("is-long", chars.length >= 3);
      const refCellsHtml = hwCheck.items
        .map((it) => {
          const strokeLabel = it.expectedStrokes !== null ? `${it.expectedStrokes}画` : "";
          const alertCls = it.status === "stroke_mismatch" ? "is-alert" : "";
          return `
            <div class="hw-ref-col">
              <div class="hw-ref-cell"><span class="hw-ref-char">${escapeHtml(it.expected)}</span></div>
              ${strokeLabel ? `<span class="hw-ref-stroke-badge ${alertCls}">${escapeHtml(strokeLabel)}</span>` : ""}
            </div>
          `;
        })
        .join("");

      const drawnCellsHtml = hwCheck.items
        .map((it) => {
          const isStrokeDiff = it.status === "stroke_mismatch";
          const cellStatusCls = isStrokeDiff ? "is-stroke-mismatch" : `is-${it.status}`;
          const badgeHtml =
            it.status === "exact"
              ? `<span class="hw-cell-badge is-exact">⭕ <strong>${escapeHtml(it.recognized)}</strong></span>`
              : isStrokeDiff
                ? `<span class="hw-cell-badge is-stroke-mismatch" title="画数ちがい：書いた${it.drawnStrokes}画 ／ 正しい${it.expectedStrokes}画">△ <strong>${escapeHtml(it.recognized)}</strong><small class="hw-stroke-diff-tag">${it.drawnStrokes}→${it.expectedStrokes}画</small></span>`
                : it.status === "close"
                  ? `<span class="hw-cell-badge is-close">△ <strong>${escapeHtml(it.recognized || "？")}</strong></span>`
                  : it.status === "empty"
                    ? `<span class="hw-cell-badge is-empty">✏️ 未記入</span>`
                    : `<span class="hw-cell-badge is-miss">❌ <strong>${escapeHtml(it.recognized || "？")}</strong></span>`;
          const drawnContent = it.dataUrl
            ? `<img class="hw-drawn-img" src="${it.dataUrl}" alt="あなたが書いた字" />`
            : `<span class="hw-drawn-empty">未記入</span>`;
          return `
            <div class="hw-drawn-col">
              <div class="hw-drawn-cell ${cellStatusCls}">${drawnContent}</div>
              ${badgeHtml}
            </div>
          `;
        })
        .join("");

      el.hwCompareGrid.innerHTML = `
        <div class="hw-compare-pane is-ref">
          <span class="hw-pane-title">お手本（せいかい）</span>
          <div class="hw-pane-cells">${refCellsHtml}</div>
        </div>
        <div class="hw-compare-pane is-drawn">
          <span class="hw-pane-title">あなたが書いた字</span>
          <div class="hw-pane-cells">${drawnCellsHtml}</div>
        </div>
      `;

      // 読み取り結果に応じて自動的に「かけた！」「まちがえた」を判定・記録する（画数違いありの場合は△注意つき正解）
      applyHandwritingAutoJudge(hwCheck.allCharMatched ? "correct" : "retry", {
        strokeMismatch: Boolean(hwCheck.allCharMatched && hwCheck.hasStrokeMismatch),
        hwItems: hwCheck.items
      });
    } else {
      // 紙とえんぴつモード、または回答前「まだ習っていない」表示
      el.handwritingArea.classList.add("hidden");
      el.hwVerdictBar.classList.add("hidden");
      el.hwCompareGrid.classList.add("hidden");
      el.judgeHwAuto.classList.add("hidden");
      el.kanjiGrid.classList.remove("hidden");
      el.kanjiGrid.classList.toggle("is-long", chars.length >= 3);
      el.kanjiGrid.innerHTML = chars
        .map((ch) => `<div class="kanji-cell"><span class="kanji-char">${escapeHtml(ch)}</span></div>`)
        .join("");

      state.hwAutoJudged = false;
      state.hwCurrentOutcome = null;
      el.judgePrompt.textContent = "紙に書いた漢字と 見くらべてえらんでね";
    }

    el.answerFullSentence.innerHTML =
      `${escapeHtml(q.before)}<span class="answer-highlight">${escapeHtml(q.kanji)}</span>${escapeHtml(q.after)}`;
    el.answerNote.textContent = q.note;

    // 問題を上部へコンパクト移動し、正解を大きく中央表示
    el.stageCard.classList.add("is-revealed");
    el.beforeAnswerActions.classList.add("hidden");
    el.answerPanel.classList.remove("hidden");

    const isHwAutoMode = Boolean(hwCheck && !isFromUnlearned);
    el.judgeHwAuto.classList.toggle("hidden", !isHwAutoMode);
    el.judgeNormal.classList.toggle("hidden", isHwAutoMode || Boolean(isFromUnlearned));
    el.judgeUnlearnedDone.classList.toggle("hidden", !isFromUnlearned);
    updateNextActionLabels();
    if (document.activeElement && document.activeElement.tagName === "BUTTON") {
      document.activeElement.blur();
    }
  }

  // 手書きモード自動判定のステータス＆訂正ボタン表示を更新
  function updateHwAutoJudgeUI(isOverridden) {
    const isCorrect = state.hwCurrentOutcome === "correct";
    const isStrokeWarn = isCorrect && state.hwCurrentStrokeWarn && !isOverridden;
    const entry = state.history.length > 0 ? state.history[state.history.length - 1] : null;
    const keptSolved = Boolean(state.isPracticeMode && entry && entry.prevStatus === "solved");
    const comboNote = isCorrect && state.lastComboSuppressed ? "（30問以内に同じ漢字が出たためコンボ据え置き）" : "";

    el.hwAutoStatusMsg.classList.remove("is-correct", "is-warn", "is-retry");
    el.hwAutoStatusMsg.classList.add(isStrokeWarn ? "is-warn" : isCorrect ? "is-correct" : "is-retry");

    if (isOverridden) {
      el.hwAutoStatusMsg.textContent = isCorrect
        ? `⭕ 「かけた！」（クリア）に訂正しました！${comboNote}`
        : keptSolved
          ? "🔁 「まちがえた」に訂正しました（クリア済みのまま維持します）"
          : "🔁 「まちがえた」（にがて復習）に訂正しました";
    } else if (isStrokeWarn) {
      el.hwAutoStatusMsg.textContent = `△ 自動判定：「かけた！」（⚠️ 画数ちがいあり）で記録しました${comboNote}`;
    } else {
      el.hwAutoStatusMsg.textContent = isCorrect
        ? `⭕ 自動判定：「かけた！」（クリア）で記録しました${comboNote}`
        : keptSolved
          ? "🔁 自動判定：「まちがえた」（クリア済みのまま維持します）"
          : "🔁 自動判定：「まちがえた」（にがて）で記録しました";
    }

    // 判定が違っていたときにすぐ逆の結果へ訂正できるボタンを表示
    el.btnHwOverrideCorrect.classList.toggle("hidden", isCorrect);
    el.btnHwOverrideRetry.classList.toggle("hidden", !isCorrect);
  }

  // 手書きモード：読み取り結果から「かけた！」「まちがえた」を自動で確定・記録する
  function applyHandwritingAutoJudge(outcome, opts) {
    const q = state.currentQuestion;
    if (!q) return;

    const prevStatus = getQuestionStatus(q.id);
    const prevInPastReview = progress.pastReviewIds.has(q.id);
    const prevComboSnap = snapshotComboState();
    const keepSolved = state.isPracticeMode && prevStatus === "solved";
    const strokeMismatch = Boolean(opts && opts.strokeMismatch);
    const hwItems = Array.isArray(opts && opts.hwItems) ? opts.hwItems : [];
    const solvedLogRecord = recordStudySolved(1, studyTracker.courseKey, new Date(), true);
    // 正解・画数ちがい・まちがい全ての手書き文字データをSVGベクターとして記録
    const hwLogEntry = recordHandwritingEntry(q, "handwriting", hwItems, outcome, strokeMismatch);

    state.history.push({
      question: q,
      prevStatus,
      prevInPastReview,
      prevWeakness: snapshotKanjiWeakness(q),
      outcome,
      solvedLogRecord,
      hwItems,
      mistakeId: hwLogEntry ? hwLogEntry.id : null,
      prevCompletedCount: state.completedCount,
      prevStars: state.stars,
      prevCombo: state.combo,
      prevMaxCombo: state.maxCombo,
      prevComboSnap
    });
    state.results.push({ question: q, outcome, strokeWarn: strokeMismatch, mistakeEntry: hwLogEntry });

    if (outcome === "correct") {
      setQuestionStatus(q.id, "solved");
      applyComboOutcome(q, "correct");
      state.stars += state.combo >= 3 ? 2 : 1;
      el.hudStars.textContent = `⭐ ${state.stars}`;
      updateComboBadge();
      if (!strokeMismatch) confetti.launch(26);
    } else {
      // クリア済み問題の漢字練習では、間違えてもクリア済みのまま維持する
      if (!keepSolved) {
        setQuestionStatus(q.id, "review");
        bumpKanjiWeakness(q, 1);
      } else {
        progress.pastReviewIds.add(q.id);
        saveProgress();
      }
      applyComboOutcome(q, "retry");
      updateComboBadge();
    }

    state.hwAutoJudged = true;
    state.hwCurrentOutcome = outcome;
    state.hwCurrentStrokeWarn = strokeMismatch;
    updateHwAutoJudgeUI(false);
  }

  // 手書きモード：自動判定の結果を「かけた！」⇄「まちがえた」へ訂正する（スナップショット復元→再適用でズレ防止）
  function overrideHandwritingOutcome(newOutcome) {
    if (!state.hwAutoJudged || state.transitioning || state.history.length === 0) return;
    if (newOutcome === state.hwCurrentOutcome) return;

    const entry = state.history[state.history.length - 1];
    const q = entry.question;
    const keepSolved = state.isPracticeMode && entry.prevStatus === "solved";

    // まず判定前の状態へ完全に巻き戻す（手書き筆跡エントリー自体は残し、訂正後の結果ラベルへ更新）
    setQuestionStatus(q.id, entry.prevStatus);
    restorePastReviewFlag(q.id, entry.prevInPastReview);
    restoreKanjiWeakness(entry.prevWeakness);
    state.stars = entry.prevStars;
    restoreComboState(entry.prevComboSnap);

    // 訂正後の結果を再適用する
    if (newOutcome === "correct") {
      setQuestionStatus(q.id, "solved");
      applyComboOutcome(q, "correct");
      state.stars += state.combo >= 3 ? 2 : 1;
      sfx.correct(state.combo);
      confetti.launch(24);
    } else {
      if (!keepSolved) {
        setQuestionStatus(q.id, "review");
        bumpKanjiWeakness(q, 1);
      } else {
        progress.pastReviewIds.add(q.id);
        saveProgress();
      }
      applyComboOutcome(q, "retry");
      sfx.retry();
    }

    let updatedEntry = entry.mistakeId ? updateHandwritingEntryOutcome(entry.mistakeId, newOutcome, false) : null;
    if (!updatedEntry) {
      updatedEntry = recordHandwritingEntry(q, "handwriting", entry.hwItems || [], newOutcome, false);
      entry.mistakeId = updatedEntry ? updatedEntry.id : null;
    }

    entry.outcome = newOutcome;
    if (state.results.length > 0) {
      state.results[state.results.length - 1].outcome = newOutcome;
      state.results[state.results.length - 1].strokeWarn = false;
      state.results[state.results.length - 1].mistakeEntry = updatedEntry;
    }

    el.hudStars.textContent = `⭐ ${state.stars}`;
    updateComboBadge();
    state.hwCurrentOutcome = newOutcome;
    updateHwAutoJudgeUI(true);
  }

  // 手書き自動判定後に「つぎの問題へ すすむ / 他の漢字も練習する」を押した時
  function advanceAfterHwAuto() {
    if (!state.hwAutoJudged || state.transitioning) return;
    state.transitioning = true;
    state.hwAutoJudged = false;
    state.hwCurrentOutcome = null;
    state.hwCurrentStrokeWarn = false;
    clearAllConfirmBubbles();
    if (state.isPracticeMode) {
      returnToPokedexFromPractice();
      return;
    }
    sfx.click();
    proceedToNext(true);
  }

  // 手書き自動判定後に「まだ習っていない」へ訂正してカウントせず次へ進む
  function markHwAutoAsUnlearned() {
    if (!state.hwAutoJudged || state.transitioning || state.history.length === 0) return;
    state.transitioning = true;

    const entry = state.history[state.history.length - 1];
    const q = entry.question;
    if (entry.mistakeId) {
      removeHandwritingEntry(entry.mistakeId);
      entry.mistakeId = null;
    }
    rollbackStudySolved(entry.solvedLogRecord);
    setQuestionStatus(q.id, entry.prevStatus);
    restorePastReviewFlag(q.id, entry.prevInPastReview);
    restoreKanjiWeakness(entry.prevWeakness);
    state.stars = entry.prevStars;
    restoreComboState(entry.prevComboSnap);

    setQuestionStatus(q.id, "unlearned");
    entry.outcome = "unlearned";
    if (state.results.length > 0) {
      state.results[state.results.length - 1].outcome = "unlearned";
    }
    el.hudStars.textContent = `⭐ ${state.stars}`;
    updateComboBadge();

    state.hwAutoJudged = false;
    state.hwCurrentOutcome = null;
    state.hwCurrentStrokeWarn = false;
    clearAllConfirmBubbles();
    sfx.unlearned();
    proceedToNext(false);
  }

  // 「回答を見る」または手書きモード「こたえあわせ」押下
  async function revealAnswer() {
    if (state.answered || state.transitioning || state.hwRecognizing || !state.currentQuestion) return;

    clearQuitConfirm();

    if (state.inputMode !== "handwriting" || !HW || state.hwPads.length === 0) {
      clearRevealConfirm();
      sfx.reveal();
      displayAnswerAndExplanation(false, null);
      return;
    }

    // 未入力のマスがある場合、1回目は吹き出しで確認し、2回目の押下で送信する
    const hasEmptyPad = state.hwPads.some((p) => !p.hasInk());
    if (hasEmptyPad && !state.confirmEmptyReveal) {
      const allEmpty = state.hwPads.every((p) => !p.hasInk());
      state.confirmEmptyReveal = true;
      if (el.revealConfirmText) {
        el.revealConfirmText.textContent = allEmpty
          ? "未入力ですが、答えを送信していいですか？"
          : "未入力のマスがありますが、答えを送信していいですか？";
      }
      if (el.revealConfirmBubble) el.revealConfirmBubble.classList.remove("hidden");
      el.revealBtn.classList.add("is-confirming");
      sfx.click();
      return;
    }
    clearRevealConfirm();

    const q = state.currentQuestion;
    const chars = Array.from(q.kanji);
    clearHintNudge();
    state.hwRecognizing = true;
    el.revealBtn.disabled = true;
    el.revealBtnLabel.textContent = "🔍 よみとり中...";
    state.hwPads.forEach((p) => p.setDisabled(true));

    try {
      const results = await Promise.all(
        chars.map(async (expected, idx) => {
          const pad = state.hwPads[idx];
          const expectedStrokes = HW.getStandardStrokeCount ? HW.getStandardStrokeCount(expected) : null;
          if (!pad || !pad.hasInk()) {
            return {
              expected,
              recognized: "",
              candidates: [],
              status: "empty",
              dataUrl: "",
              engine: "empty",
              drawnStrokes: 0,
              expectedStrokes
            };
          }
          const strokes = pad.getStrokes();
          const logicalSize = pad.getLogicalSize();
          const dataUrl = pad.toDataURL();
          const res = await HW.recognizeChar(strokes, logicalSize, ALL_ANSWER_CHARS);
          const evalInfo = HW.evaluateCharResult
            ? HW.evaluateCharResult(expected, res.char, res.candidates, strokes.length)
            : {
                status: res.char === expected ? "exact" : res.candidates.slice(1, 3).includes(expected) ? "close" : "miss",
                expectedStrokes,
                drawnStrokes: strokes.length
              };
          return {
            expected,
            recognized: res.char,
            candidates: res.candidates,
            status: evalInfo.status,
            dataUrl,
            strokes,
            logicalSize,
            compactInk: compressStrokesForLog(strokes, logicalSize),
            engine: res.engine,
            drawnStrokes: evalInfo.drawnStrokes,
            expectedStrokes: evalInfo.expectedStrokes
          };
        })
      );

      // 読み取り途中で画面遷移・問題切替が起きていたら描画を破棄
      if (state.currentQuestion !== q || el.screenPlay.classList.contains("hidden")) {
        return;
      }

      const allExact = results.every((it) => it.status === "exact");
      const allCharMatched = results.every((it) => it.status === "exact" || it.status === "stroke_mismatch");
      const hasStrokeMismatch = results.some((it) => it.status === "stroke_mismatch");
      const allEmpty = results.every((it) => it.status === "empty");
      const usedOnline = results.some((it) => it.engine === "online");
      const usedOffline = results.some((it) => it.engine === "offline");
      const engineLabel = usedOnline
        ? "📡 オンライン読み取り"
        : usedOffline
          ? "💻 オフライン読み取り"
          : "";

      if (allExact) sfx.correct(isKanjiInRecentComboWindow(q.kanji) ? state.combo : state.combo + 1);
      else if (allCharMatched && hasStrokeMismatch) sfx.reveal();
      else sfx.retry();

      displayAnswerAndExplanation(false, { items: results, allExact, allCharMatched, hasStrokeMismatch, allEmpty, engineLabel });
    } finally {
      state.hwRecognizing = false;
      el.revealBtn.disabled = false;
      el.revealBtnLabel.textContent = "🔍 こたえあわせ";
    }
  }

  // 手書きモードで答え合わせ後に「書きなおす」を押した時（自動記録を取り消して再入力）
  function rewriteHandwriting() {
    if (!state.answered || state.transitioning || state.inputMode !== "handwriting") return;
    if (state.hwAutoJudged && state.history.length > 0) {
      const entry = state.history.pop();
      state.results.pop();
      if (entry.mistakeId) removeHandwritingEntry(entry.mistakeId);
      rollbackStudySolved(entry.solvedLogRecord);
      setQuestionStatus(entry.question.id, entry.prevStatus);
      restorePastReviewFlag(entry.question.id, entry.prevInPastReview);
      restoreKanjiWeakness(entry.prevWeakness);
      state.completedCount = entry.prevCompletedCount;
      state.stars = entry.prevStars;
      restoreComboState(entry.prevComboSnap);
      el.hudStars.textContent = `⭐ ${state.stars}`;
      updateComboBadge();
    }
    sfx.click();
    state.answered = false;
    state.hwAutoJudged = false;
    state.hwCurrentOutcome = null;
    state.hwCurrentStrokeWarn = false;
    clearAllConfirmBubbles();
    syncPrevQuestionButton();
    el.stageCard.classList.remove("is-revealed");
    el.answerPanel.classList.add("hidden");
    el.handwritingArea.classList.remove("hidden");
    el.beforeAnswerActions.classList.remove("hidden");
    state.hwPads.forEach((p) => {
      p.setDisabled(false);
      p.clear();
      p.resize();
    });
    scheduleHintNudge();
  }

  // 回答前に「まだ習っていない」を押した時：未習登録して回答と解説を表示（カウントは増やさない）
  function handleUnlearnedBeforeAnswer() {
    if (state.answered || state.transitioning || state.hwRecognizing || !state.currentQuestion) return;
    const q = state.currentQuestion;
    state.history.push({
      question: q,
      prevStatus: getQuestionStatus(q.id),
      prevWeakness: snapshotKanjiWeakness(q),
      outcome: "unlearned",
      prevCompletedCount: state.completedCount,
      prevStars: state.stars,
      prevCombo: state.combo,
      prevMaxCombo: state.maxCombo,
      prevComboSnap: snapshotComboState()
    });
    setQuestionStatus(q.id, "unlearned");
    state.results.push({ question: q, outcome: "unlearned" });
    sfx.unlearned();
    displayAnswerAndExplanation(true);
  }

  // 次の問題へ進む共通処理（countIncrement: 通常回答ならtrue、未習ならfalse）
  function proceedToNext(countIncrement) {
    if (countIncrement) {
      state.completedCount += 1;
    }

    if (state.completedCount >= state.targetCount || state.reserveQueue.length === 0) {
      state.currentQuestion = null;
      if (state.isPracticeMode) {
        returnToPokedexFromPractice();
        return;
      }
      showResult(false);
      return;
    }

    state.currentQuestion = state.reserveQueue.shift();
    renderQuestion();
  }

  // 回答後の判定ボタン（outcome: "correct" | "retry" | "unlearned"）
  function recordOutcome(outcome) {
    if (state.transitioning || !state.currentQuestion) return;
    state.transitioning = true;

    const q = state.currentQuestion;
    const prevStatus = getQuestionStatus(q.id);
    const prevInPastReview = progress.pastReviewIds.has(q.id);
    const prevComboSnap = snapshotComboState();
    const keepSolved = state.isPracticeMode && prevStatus === "solved";
    const solvedLogRecord = outcome !== "unlearned"
      ? recordStudySolved(1, studyTracker.courseKey, new Date(), true)
      : null;
    const mistakeEntry = outcome === "retry" ? recordHandwritingEntry(q, "paper", null, "retry", false) : null;

    state.history.push({
      question: q,
      prevStatus,
      prevInPastReview,
      prevWeakness: snapshotKanjiWeakness(q),
      outcome,
      solvedLogRecord,
      mistakeId: mistakeEntry ? mistakeEntry.id : null,
      prevCompletedCount: state.completedCount,
      prevStars: state.stars,
      prevCombo: state.combo,
      prevMaxCombo: state.maxCombo,
      prevComboSnap
    });
    state.results.push({ question: q, outcome, mistakeEntry });

    if (outcome === "correct") {
      setQuestionStatus(q.id, "solved");
      applyComboOutcome(q, "correct");
      state.stars += state.combo >= 3 ? 2 : 1;
      el.hudStars.textContent = `⭐ ${state.stars}`;
      updateComboBadge();
      el.btnCorrect.classList.add("is-celebrating");
      el.btnCorrect.querySelector(".judge-main").textContent = "✨ せいかい！";
      sfx.correct(state.combo);
      confetti.launch(26);
    } else if (outcome === "retry") {
      // クリア済み問題の漢字練習では、間違えてもクリア済みのまま維持する
      if (!keepSolved) {
        setQuestionStatus(q.id, "review");
        bumpKanjiWeakness(q, 1);
      } else {
        progress.pastReviewIds.add(q.id);
        saveProgress();
      }
      applyComboOutcome(q, "retry");
      updateComboBadge();
      sfx.retry();
    } else {
      // 回答後の「まだ習っていないかも」：未習登録し、問題数カウントを増やさず次へ
      setQuestionStatus(q.id, "unlearned");
      applyComboOutcome(q, "unlearned");
      sfx.unlearned();
    }

    // かけた！押下後は正解演出が見やすいようにウェイトを長めに確保
    const waitMs = outcome === "correct" ? 950 : 240;
    const shouldIncrement = outcome !== "unlearned";
    setTimeout(() => {
      proceedToNext(shouldIncrement);
    }, waitMs);
  }

  // 1問目は「ホームに戻る」、2問目以降は「前の問題に戻る」（直前の判定・記録・コンボ・星を完全に巻き戻す）
  function goToPreviousQuestion() {
    if (state.transitioning) return;
    if (state.history.length === 0) {
      clearAllConfirmBubbles();
      state.isPracticeMode = false;
      state.currentQuestion = null;
      sfx.home();
      switchScreen("start");
      return;
    }
    const prev = state.history.pop();
    state.results.pop();

    // いま表示していた問題は出題キュー先頭に戻して失われないようにする
    if (state.currentQuestion) {
      state.reserveQueue.unshift(state.currentQuestion);
    }

    // 直前の問題の進捗・にがて度・解いた問題数・間違え記録・コンボ・スコアを元に戻す
    if (prev.mistakeId) removeHandwritingEntry(prev.mistakeId);
    rollbackStudySolved(prev.solvedLogRecord);
    setQuestionStatus(prev.question.id, prev.prevStatus);
    if (typeof prev.prevInPastReview === "boolean") {
      restorePastReviewFlag(prev.question.id, prev.prevInPastReview);
    }
    restoreKanjiWeakness(prev.prevWeakness);
    state.completedCount = prev.prevCompletedCount;
    state.stars = prev.prevStars;
    restoreComboState(prev.prevComboSnap);
    state.currentQuestion = prev.question;

    sfx.click();
    renderQuestion();
  }

  // 回答前未習の解説確認後に「つぎの問題へ すすむ」を押した時
  function advanceAfterUnlearned() {
    if (!state.unlearnedPreview || state.transitioning) return;
    state.transitioning = true;
    sfx.click();
    proceedToNext(false); // カウントを増やさず次の問題へ
  }

  // 勉強を途中で終了する（通常モードは1回目で吹き出し確認→2回目で終了、練習モードは図鑑へ戻る）
  function quitStudyMidway() {
    clearRevealConfirm();
    if (state.isPracticeMode) {
      clearQuitConfirm();
      returnToPokedexFromPractice();
      return;
    }
    if (!state.confirmQuit) {
      state.confirmQuit = true;
      if (el.quitConfirmBubble) el.quitConfirmBubble.classList.remove("hidden");
      el.quitStudyBtn.classList.add("is-confirming");
      sfx.click();
      return;
    }
    clearQuitConfirm();
    if (state.results.length === 0) {
      sfx.home();
      switchScreen("start");
      return;
    }
    // 途中終了でも showResult 内で問題終了音（se08）を鳴らす
    showResult(true);
  }

  // ---------- リザルト画面 ----------
  function showResult(isMidwayQuit) {
    const attempted = state.results.filter((r) => r.outcome !== "unlearned");
    const correctCount = state.results.filter((r) => r.outcome === "correct").length;
    const missedQuestions = state.results.filter((r) => r.outcome === "retry").map((r) => r.question);
    const unlearnedCount = state.results.filter((r) => r.outcome === "unlearned").length;
    const denom = attempted.length;
    const rate = denom > 0 ? correctCount / denom : 0;

    const pack = getActiveGradePack();
    const gLabel = `小${pack.grade}漢字`;
    const kTotal = pack.kanjiList.length;
    const mCount = getMasteredKanjiSet(pack).size;

    el.resultKicker.textContent = isMidwayQuit ? "GOOD WORK!" : "STAGE CLEAR!";

    let rank = isMidwayQuit ? "ここまでよくがんばったね！" : "ナイスチャレンジ！";
    let starCount = 1;
    let summary = `${gLabel}クリア状況：${mCount} / ${kTotal}字`;

    if (denom === 0) {
      rank = "チェック完了！";
      starCount = 0;
      summary = `${unlearnedCount}問を「まだ習っていないかも」に登録しました。学校で習ったら図鑑から練習できるよ！`;
    } else if (!isMidwayQuit && rate === 1) {
      rank = "パーフェクト！熟語マスター！";
      starCount = 3;
      summary = `挑戦した ${denom}問すべてクリア！${gLabel} ${mCount} / ${kTotal}字 達成！`;
    } else if (rate >= 0.7) {
      rank = isMidwayQuit ? "途中までバッチリがんばったね！" : "すごいぞ！漢字ナイト！";
      starCount = 2;
      summary = `たくさん書けたね！${gLabel} ${mCount} / ${kTotal}字 クリア中！`;
    }

    el.resultRank.textContent = rank;
    if (starCount === 0) {
      el.resultStarsDisplay.textContent = "🌱";
      el.resultStarsDisplay.setAttribute("aria-label", "チェック完了");
    } else {
      const starText = "★".repeat(starCount) + "☆".repeat(3 - starCount);
      el.resultStarsDisplay.innerHTML = [1, 2, 3]
        .map((n) => `<span class="result-star ${n <= starCount ? "is-filled" : "is-empty"}">${n <= starCount ? "★" : "☆"}</span>`)
        .join("");
      el.resultStarsDisplay.setAttribute("data-stars-text", starText);
      el.resultStarsDisplay.setAttribute("aria-label", `星3つ中${starCount}つ（${starText}）`);
    }
    el.resultSummary.textContent = summary;
    el.metricScore.textContent = `${correctCount} / ${denom}`;
    el.metricCombo.textContent = `${state.maxCombo}れんぞく`;
    el.metricStars.textContent = `${state.stars}`;

    // ふりかえり一覧（手書き解答は正解・間違いすべてSVGで振り返り表示）
    el.resultList.innerHTML = "";
    state.results.forEach(({ question, outcome, strokeWarn, mistakeEntry }) => {
      const li = document.createElement("li");
      const hasInkPreview = Boolean(
        outcome !== "unlearned" &&
        mistakeEntry &&
        mistakeEntry.mode === "handwriting" &&
        Array.isArray(mistakeEntry.chars) &&
        mistakeEntry.chars.length > 0
      );
      li.className = hasInkPreview ? "result-item has-mistake-preview" : "result-item";
      const fullText = `${question.before}${question.kanji}${question.after}`;
      const badgeClass = outcome === "correct" ? "is-ok" : outcome === "retry" ? "is-miss" : "is-unlearned";
      const badgeText =
        outcome === "correct"
          ? (strokeWarn ? "△ かけた（画数注意）" : "⭕ かけた")
          : outcome === "retry"
            ? "🔁 まちがえた"
            : "🌱 まだ習っていないかも";
      let previewHtml = "";
      if (hasInkPreview) {
        // 正解・画数注意・間違いのすべてでお手本（正解）と自分の字を並べて表示
        const showRef = true;
        const capCls = outcome === "retry" ? "is-miss" : "is-ok";
        const capTxt =
          outcome === "retry"
            ? formatForGrade("✍️ まちがえたときの{自分|じぶん}の{字|じ}をふりかえろう")
            : strokeWarn
              ? formatForGrade("⚠️ {画数|かくすう}ちがいがあった{自分|じぶん}の{字|じ}をたしかめよう")
              : formatForGrade("✍️ お{手本|てほん}と あなたが{書|か}いた{字|じ}");
        previewHtml = `
          <div class="mistake-inline-strip">
            <span class="mistake-inline-caption ${capCls}">${escapeHtml(capTxt)}</span>
            ${buildMistakeCompareHtml(mistakeEntry, showRef)}
          </div>
        `;
      }
      li.innerHTML = `
        <div class="result-item-top">
          <div class="result-item-left">
            <span class="result-kanji-pill">${escapeHtml(question.kanji)}</span>
            <div class="result-item-text">
              <div class="result-item-reading">${escapeHtml(question.reading)}</div>
              <div class="result-item-sentence">${escapeHtml(fullText)}</div>
            </div>
          </div>
          <span class="result-status ${badgeClass}">${badgeText}</span>
        </div>
        ${previewHtml}
      `;
      el.resultList.appendChild(li);
    });

    // リザルト一覧内の手書き画像クリックで拡大モーダルを開く
    el.resultList.querySelectorAll("[data-zoom-hw-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openHwZoomModal(btn.dataset.zoomHwId);
      });
    });

    if (missedQuestions.length > 0) {
      el.missedCount.textContent = String(missedQuestions.length);
      el.reviewMissedBtn.classList.remove("hidden");
      el.reviewMissedBtn.onclick = () => startGame(missedQuestions, getCourseLabel("review"), { courseKey: "review" });
    } else {
      el.reviewMissedBtn.classList.add("hidden");
    }

    state.transitioning = false;
    state.resultShownAt = Date.now();
    flushStudyTime();
    const sessionSecSnapshot = studyTracker.sessionElapsedSec;
    const sessionCourseSnapshot = studyTracker.courseKey;
    switchScreen("result");
    if (attempted.length > 0 && sheetSync.autoSend && sheetSync.url) {
      sendStudyLogToSheet(isMidwayQuit ? "midway" : "session", {
        courseKey: sessionCourseSnapshot,
        sessionSolved: attempted.length,
        sessionCorrect: correctCount,
        sessionSec: sessionSecSnapshot
      }, false);
    }
    sfx.clear();
    if (!isMidwayQuit && denom > 0 && rate >= 0.7) {
      confetti.launch(65);
    }
  }

  // ==========================================================================
  // A4プリント問題集モード（印刷時に問題集Noを登録・一覧から解答確認/印刷）
  // ==========================================================================
  function openPrintScreen(tabName) {
    state.activePrintTab = tabName || "create";
    // 回答を見るタブを開く際は初期状態で回答を非表示にする
    state.expandedAnswerNos.clear();
    switchScreen("print");
    renderPrintTabs();
    renderPrintHistory();
  }

  function renderPrintTabs() {
    el.printTabButtons.forEach((btn) => {
      const active = btn.dataset.printTab === state.activePrintTab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    el.printPaneCreate.classList.toggle("hidden", state.activePrintTab !== "create");
    el.printPaneLookup.classList.toggle("hidden", state.activePrintTab !== "lookup");
  }

  function getPrintPool(source) {
    const pack = getActiveGradePack();
    if (source === "unseen") return getUnseenQuestions("all");
    if (source === "general") return pack.questions.filter((q) => q.category === "general");
    if (source === "prefecture" || source === "special") return pack.questions.filter((q) => isSubCourseQuestion(q, pack));
    if (source === "review") return pack.questions.filter((q) => progress.reviewIds.has(q.id));
    return pack.questions.slice();
  }

  function getPrintSourceLabel(source) {
    const pack = getActiveGradePack();
    const map = {
      general: "基本の熟語",
      unseen: "まだ解いていない熟語",
      prefecture: pack.subCourse.plainLabel,
      special: pack.subCourse.plainLabel,
      review: "にがて問題",
      all: "全問題"
    };
    return map[source] || "基本の熟語";
  }

  function getNextSheetNoPreview() {
    return `P-${String(sheetStore.nextSeq).padStart(3, "0")}`;
  }

  // 下書き問題集を作成（この時点ではまだ問題集Noを登録しない）
  function generatePrintableSheet() {
    const source = el.printSourceSelect.value;
    const count = Number(el.printCountSelect.value);
    const pool = getPrintPool(source);

    if (pool.length === 0) {
      el.printCreateNotice.textContent = "選んだ範囲に出題できる問題がありません。別の範囲を選んでください。";
      el.printCreateNotice.classList.remove("hidden");
      return;
    }

    el.printCreateNotice.classList.add("hidden");
    const picked = shuffle(pool).slice(0, Math.min(count, pool.length));

    state.draftSheet = {
      grade: getActiveGradePack().grade,
      sourceLabel: getPrintSourceLabel(source),
      questionIds: picked.map((q) => q.id),
      registeredNo: null
    };

    sfx.click();
    renderDraftSheetPreview();
  }

  // 印刷ボタン押下時に初めて問題集Noを確定・登録する
  function registerDraftIfNeeded() {
    if (!state.draftSheet) return null;
    if (state.draftSheet.registeredNo) {
      return findSheetByNo(state.draftSheet.registeredNo);
    }

    const sheetNo = getNextSheetNoPreview();
    sheetStore.nextSeq += 1;
    const newSheet = {
      no: sheetNo,
      grade: state.draftSheet.grade || getActiveGradePack().grade,
      createdAt: formatDateTime(new Date()),
      sourceLabel: state.draftSheet.sourceLabel,
      questionIds: state.draftSheet.questionIds.slice()
    };
    sheetStore.sheets.unshift(newSheet);
    saveSheets();

    state.draftSheet.registeredNo = sheetNo;
    renderDraftSheetPreview();
    renderPrintHistory();
    return newSheet;
  }

  function getSheetQuestions(sheet) {
    return sheet.questionIds.map((id) => QUESTION_MAP.get(id)).filter(Boolean);
  }

  function renderDraftSheetPreview() {
    const draft = state.draftSheet;
    if (!draft) return;
    const qs = getSheetQuestions(draft);

    if (draft.registeredNo) {
      el.genSheetNo.textContent = `問題集No：${draft.registeredNo}（登録済み）`;
    } else {
      el.genSheetNo.textContent = `未登録（印刷すると ${getNextSheetNoPreview()} で登録されます）`;
    }
    el.genSheetMeta.textContent = `小${getSheetGrade(draft)}・${draft.sourceLabel}（${qs.length}問）`;

    const isSingle = qs.length <= 10;
    el.genSheetPreview.innerHTML = `
      <div class="preview-q-grid ${isSingle ? "is-single" : ""}">
        ${qs.map((q, idx) => {
          const boxes = Array.from(q.kanji).map(() => `<span class="preview-box-cell"></span>`).join("");
          return `
            <div class="preview-q-item">
              <div class="preview-q-text">
                <span class="preview-q-num">(${idx + 1})</span>
                ${escapeHtml(q.before)}<span class="preview-q-target">${escapeHtml(q.target)}</span>${escapeHtml(q.after)}
              </div>
              <div class="preview-boxes" aria-hidden="true">${boxes}</div>
            </div>
          `;
        }).join("")}
      </div>
    `;
    el.generatedSheetPanel.classList.remove("hidden");
  }

  function findSheetByNo(no) {
    return sheetStore.sheets.find((s) => s.no === no) || null;
  }

  // こたえを見るタブ：問題集番号の一覧を表示（初期状態ではこたえを表示しない）
  function renderPrintHistory() {
    if (sheetStore.sheets.length === 0) {
      el.printHistoryList.innerHTML = `<p class="modal-empty">まだ印刷した問題集がありません。「新しい問題集を作る」から印刷するとここに問題集Noが登録されます。</p>`;
      return;
    }

    el.printHistoryList.innerHTML = sheetStore.sheets
      .map((s) => {
        const isOpen = state.expandedAnswerNos.has(s.no);
        const qs = getSheetQuestions(s);
        const answersHtml = isOpen
          ? `
            <div class="history-answer-drawer">
              <div class="lookup-answer-list">
                ${qs.map((q, idx) => {
                  const isWeak = progress.reviewIds.has(q.id);
                  return `
                    <div class="lookup-answer-card ${isWeak ? "is-weak" : ""}">
                      <span class="lookup-num">(${idx + 1})</span>
                      <button type="button" class="lookup-kanji" data-zoom-id="${escapeHtml(q.id)}" title="クリックで漢字を拡大">
                        ${escapeHtml(q.kanji)}
                      </button>
                      <div class="lookup-info">
                        <div class="lookup-reading">${escapeHtml(q.reading)}</div>
                        <div class="lookup-sentence">${escapeHtml(q.before + q.kanji + q.after)}</div>
                      </div>
                      <button type="button" class="weak-toggle-btn ${isWeak ? "is-active" : ""}" data-weak-id="${escapeHtml(q.id)}">
                        ${isWeak ? "🔥 にがて中" : "🔥 にがて"}
                      </button>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          `
          : "";

        return `
          <div class="history-card">
            <div class="history-card-top">
              <div class="history-card-info">
                <span class="history-no-pill">問題集No：${escapeHtml(s.no)}</span>
                <span class="history-meta">${escapeHtml(s.createdAt)} ／ 小${getSheetGrade(s)}・${escapeHtml(s.sourceLabel)}（${qs.length}問）</span>
              </div>
            </div>
            <div class="history-card-actions">
              <button type="button" class="ghost-btn-inline" data-action="reprint-q" data-sheet-no="${escapeHtml(s.no)}">
                ${escapeHtml(formatForGrade("🖨️ {問題用紙|もんだいようし}を{再印刷|さいいんさつ}"))}
              </button>
              <button type="button" class="secondary-btn-sm toggle-ans-btn" data-action="toggle-ans" data-sheet-no="${escapeHtml(s.no)}" aria-expanded="${isOpen}">
                <span class="toggle-ans-label ${isOpen ? "is-hidden-keep-size" : ""}" ${isOpen ? 'aria-hidden="true"' : ""}>${escapeHtml(formatForGrade("👀 こたえを{表示|ひょうじ}・にがてチェック"))}</span>
                <span class="toggle-ans-label ${isOpen ? "" : "is-hidden-keep-size"}" ${isOpen ? "" : 'aria-hidden="true"'}>🙈 こたえをとじる</span>
              </button>
              <button type="button" class="primary-btn-sm" data-action="print-ans" data-sheet-no="${escapeHtml(s.no)}">
                ${escapeHtml(formatForGrade("🖨️ こたえを{印刷|いんさつ}"))}
              </button>
            </div>
            ${answersHtml}
          </div>
        `;
      })
      .join("");

    el.printHistoryList.querySelectorAll("[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sheet = findSheetByNo(btn.dataset.sheetNo);
        if (!sheet) return;
        const action = btn.dataset.action;
        if (action === "print-ans") {
          executePrintSheet(sheet, "answers");
        } else if (action === "toggle-ans") {
          const willOpen = !state.expandedAnswerNos.has(sheet.no);
          if (willOpen) {
            state.expandedAnswerNos.add(sheet.no);
            sfx.modalOpen();
          } else {
            state.expandedAnswerNos.delete(sheet.no);
            sfx.modalClose();
          }
          renderPrintHistory();
        } else if (action === "reprint-q") {
          executePrintSheet(sheet, "questions");
        }
      });
    });

    // 漢字クリックで拡大モーダルを表示
    el.printHistoryList.querySelectorAll("[data-zoom-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openZoomModal(btn.dataset.zoomId);
      });
    });

    // こたえカード内の「にがて」マーク切り替え
    el.printHistoryList.querySelectorAll("[data-weak-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nowWeak = toggleWeakMarkForQuestion(btn.dataset.weakId);
        if (nowWeak) sfx.retry();
        else sfx.click();
        renderPrintHistory();
      });
    });
  }

  // ---------- 漢字拡大モーダル ----------
  function openZoomModal(questionId, opts) {
    const q = QUESTION_MAP.get(questionId);
    if (!q) return;
    const wasOpen = el.zoomModal && !el.zoomModal.classList.contains("hidden");
    state.zoomQuestionId = q.id;

    el.zoomReading.textContent = `読み：${q.reading}`;
    const chars = Array.from(q.kanji);
    el.zoomKanjiGrid.classList.toggle("is-long", chars.length >= 3);
    el.zoomKanjiGrid.innerHTML = chars
      .map((ch) => `<div class="kanji-cell"><span class="kanji-char">${escapeHtml(ch)}</span></div>`)
      .join("");
    el.zoomSentence.innerHTML = `${escapeHtml(q.before)}<span class="answer-highlight">${escapeHtml(q.kanji)}</span>${escapeHtml(q.after)}`;
    el.zoomNote.textContent = q.note;

    updateZoomWeakButton();
    el.zoomModal.classList.remove("hidden");
    if (!wasOpen && !(opts && opts.silent)) sfx.modalOpen();
  }

  function updateZoomWeakButton() {
    if (!state.zoomQuestionId) return;
    const isWeak = progress.reviewIds.has(state.zoomQuestionId);
    el.zoomWeakBtn.classList.toggle("is-active", isWeak);
    el.zoomWeakBtn.textContent = isWeak ? "🔥 にがてマーク中（外す）" : "🔥 にがてマークをつける";
  }

  function closeZoomModal(opts) {
    const wasOpen = el.zoomModal && !el.zoomModal.classList.contains("hidden");
    el.zoomModal.classList.add("hidden");
    state.zoomQuestionId = null;
    if (wasOpen && !(opts && opts.silent)) sfx.modalClose();
  }

  function updateHwZoomProtectAndDeleteUI(entry) {
    const existsInStore = Boolean(entry && entry.id && handwritingHistory.some((m) => m.id === entry.id));
    const isProt = Boolean(entry && entry.protected);
    if (el.hwZoomProtectBtn) {
      el.hwZoomProtectBtn.classList.toggle("hidden", !existsInStore);
      el.hwZoomProtectBtn.classList.toggle("is-protected", isProt);
      el.hwZoomProtectBtn.setAttribute("aria-pressed", String(isProt));
      el.hwZoomProtectBtn.textContent = isProt
        ? formatForGrade("🔒 {保護中|ほごちゅう}")
        : formatForGrade("📌 {保護|ほご}する");
    }
    if (el.hwZoomDeleteBtn) {
      el.hwZoomDeleteBtn.classList.toggle("hidden", !existsInStore);
      el.hwZoomDeleteBtn.classList.toggle("is-locked", isProt);
      el.hwZoomDeleteBtn.title = isProt
        ? formatForGrade("{保護中|ほごちゅう}のためけせません")
        : "";
    }
  }

  // ---------- 手書き結果拡大モーダル ----------
  function openHwZoomModal(entryOrId, opts) {
    if (!el.hwZoomModal) return;
    const entry = typeof entryOrId === "string" ? findHandwritingEntryById(entryOrId) : entryOrId;
    if (!entry || entry.mode !== "handwriting" || !Array.isArray(entry.chars) || entry.chars.length === 0) return;

    const wasOpen = !el.hwZoomModal.classList.contains("hidden");
    const q = QUESTION_MAP.get(entry.questionId);
    const meta = getOutcomeBadgeMeta(entry);
    state.zoomHwEntryId = entry.id || null;
    state.zoomHwEntrySnapshot = entry;

    if (el.hwZoomOutcome) {
      el.hwZoomOutcome.className = `mistake-outcome-pill ${meta.cls}`;
      el.hwZoomOutcome.textContent = meta.label;
    }
    if (el.hwZoomDate) {
      el.hwZoomDate.textContent = entry.createdAt || "";
    }
    if (el.hwZoomReading) {
      el.hwZoomReading.textContent = q ? q.reading : (entry.reading || "");
    }
    if (el.hwZoomSentence) {
      el.hwZoomSentence.innerHTML = q
        ? `${escapeHtml(q.before)}<span class="answer-highlight">${escapeHtml(q.kanji)}</span>${escapeHtml(q.after)}`
        : "";
    }
    if (el.hwZoomCompare) {
      el.hwZoomCompare.innerHTML = buildMistakeCompareHtml(entry, true, { zoomable: false });
    }
    if (el.hwZoomNote) {
      el.hwZoomNote.textContent = q && q.note ? q.note : "";
      el.hwZoomNote.classList.toggle("hidden", !(q && q.note));
    }
    if (el.hwZoomPracticeBtn) {
      el.hwZoomPracticeBtn.classList.toggle("hidden", !q);
    }
    updateHwZoomProtectAndDeleteUI(entry);

    el.hwZoomModal.classList.remove("hidden");
    if (!wasOpen && !(opts && opts.silent)) sfx.modalOpen();
  }

  function closeHwZoomModal(opts) {
    if (!el.hwZoomModal) return;
    const wasOpen = !el.hwZoomModal.classList.contains("hidden");
    el.hwZoomModal.classList.add("hidden");
    state.zoomHwEntryId = null;
    state.zoomHwEntrySnapshot = null;
    if (wasOpen && !(opts && opts.silent)) sfx.modalClose();
  }

  // ---------- 手書き記録一括削除3択モーダル（保護データあり時） ----------
  function openHwClearChoiceModal(feedbackEl) {
    const totalCnt = handwritingHistory.length;
    const protCnt = getProtectedHandwritingCount();
    const normalCnt = Math.max(0, totalCnt - protCnt);
    if (totalCnt === 0) {
      if (feedbackEl) showSettingsFeedback(feedbackEl, "削除する手書き記録はありません。", false);
      return false;
    }
    // 保護データが0件のときは従来通りの確認ダイアログで即時削除
    if (protCnt === 0 || !el.hwClearChoiceModal) {
      if (!window.confirm("保存されている手書き文字データをすべて削除しますか？（学習進捗やクリア状況は残ります）")) {
        return false;
      }
      clearHandwritingHistory({ keepProtected: false });
      sfx.click();
      if (feedbackEl) showSettingsFeedback(feedbackEl, "🗑️ 手書き文字データをすべて削除しました。", false);
      return true;
    }

    state.hwClearChoiceFeedbackEl = feedbackEl || el.hwLogSettingsMsg;
    if (el.hwClearChoiceDesc) {
      el.hwClearChoiceDesc.textContent =
        `現在、手書き記録が全 ${totalCnt}件（保護中 ${protCnt}件・通常 ${normalCnt}件）あります。保護中のデータを残して削除するか、保護データも含めてすべて削除するか選んでください。（学習進捗やクリア状況は残ります）`;
    }
    if (el.hwClearKeepProtectedBtn) {
      el.hwClearKeepProtectedBtn.disabled = normalCnt === 0;
      el.hwClearKeepProtectedBtn.textContent = normalCnt > 0
        ? `🔒 保護データを残して削除（通常 ${normalCnt}件のみ削除・保護 ${protCnt}件は残す）`
        : `🔒 通常記録はありません（${protCnt}件すべて保護中です）`;
    }
    if (el.hwClearIncludeProtectedBtn) {
      el.hwClearIncludeProtectedBtn.textContent = `🗑️ 保護データも含めてすべて削除（全 ${totalCnt}件を削除）`;
    }
    el.hwClearChoiceModal.classList.remove("hidden");
    sfx.modalOpen();
    return true;
  }

  function closeHwClearChoiceModal(opts) {
    if (!el.hwClearChoiceModal) return;
    const wasOpen = !el.hwClearChoiceModal.classList.contains("hidden");
    el.hwClearChoiceModal.classList.add("hidden");
    state.hwClearChoiceFeedbackEl = null;
    if (wasOpen && !(opts && opts.silent)) sfx.modalClose();
  }

  // ---------- アップデート履歴モーダル（保護者向け一般漢字表記） ----------
  function renderChangelogList() {
    if (!el.changelogList) return;
    el.changelogList.innerHTML = APP_CHANGELOG.map((item, idx) => {
      const isLatest = idx === 0;
      const lis = (item.items || []).map((txt) => `<li>${escapeHtml(txt)}</li>`).join("");
      return `
        <article class="changelog-card ${isLatest ? "is-latest" : ""}">
          <div class="changelog-card-head">
            <span class="changelog-ver-badge">${escapeHtml(item.version)}</span>
            ${isLatest ? `<span class="changelog-latest-tag">✨ 最新</span>` : ""}
            <span class="changelog-date">${escapeHtml(item.date)}</span>
          </div>
          <h3 class="changelog-title">${escapeHtml(item.title || "")}</h3>
          <ul class="changelog-items">${lis}</ul>
        </article>
      `;
    }).join("");
  }

  function openChangelogModal(opts) {
    if (!el.changelogModal) return;
    const wasOpen = !el.changelogModal.classList.contains("hidden");
    flushStudyTime();
    renderChangelogList();
    el.changelogModal.classList.remove("hidden");
    if (!wasOpen && !(opts && opts.silent)) sfx.modalOpen();
  }

  function closeChangelogModal(opts) {
    if (!el.changelogModal) return;
    const wasOpen = !el.changelogModal.classList.contains("hidden");
    el.changelogModal.classList.add("hidden");
    if (wasOpen && !(opts && opts.silent)) sfx.modalClose();
    resumeStudyClockAnchor();
  }

  // A4印刷用HTMLを構築して window.print() を実行（印刷当日の日付を自動入力）
  function executePrintSheet(sheet, mode) {
    if (!sheet) return;
    const qs = getSheetQuestions(sheet);
    const isSingle = qs.length <= 10;
    const printDateText = formatJapaneseDate(new Date());
    const sheetGrade = getSheetGrade(sheet);

    if (mode === "questions") {
      el.printSheetArea.innerHTML = `
        <div class="a4-header">
          <div>
            <h1 class="a4-title">小学${sheetGrade}年生 漢字 熟語プリント</h1>
            <p class="a4-sub">下線のあるひらがなを、右のマスに漢字で書きましょう。（${escapeHtml(sheet.sourceLabel)}）</p>
          </div>
          <div class="a4-sheet-no">問題集No：${escapeHtml(sheet.no)}</div>
        </div>
        <div class="a4-meta-bar">
          <span>日づけ：${escapeHtml(printDateText)}</span>
          <span class="a4-name-line">なまえ：</span>
          <span class="a4-score-box">てんすう：　　　 / ${qs.length}</span>
        </div>
        <div class="a4-q-grid ${isSingle ? "is-single" : ""}">
          ${qs.map((q, idx) => {
            const boxes = Array.from(q.kanji).map(() => `<span class="a4-box"></span>`).join("");
            return `
              <div class="a4-q-row">
                <div class="a4-q-left">
                  <span class="a4-q-num">(${idx + 1})</span>${escapeHtml(q.before)}<span class="a4-q-target">${escapeHtml(q.target)}</span>${escapeHtml(q.after)}
                </div>
                <div class="a4-write-boxes">${boxes}</div>
              </div>
            `;
          }).join("")}
        </div>
        <div class="a4-footer">
          こたえ合わせはアプリの「📋 作った問題集のこたえを見る・印刷する」から「${escapeHtml(sheet.no)}」を選んでね！ ／ 印刷日：${escapeHtml(printDateText)}
        </div>
      `;
    } else {
      el.printSheetArea.innerHTML = `
        <div class="a4-header">
          <div>
            <h1 class="a4-title">小学${sheetGrade}年生 漢字 熟語プリント【こたえ】</h1>
            <p class="a4-sub">トメ・ハネ・形をしっかり見くらべて丸つけしよう！</p>
          </div>
          <div class="a4-sheet-no">問題集No：${escapeHtml(sheet.no)}（こたえ）</div>
        </div>
        <div class="a4-ans-grid">
          ${qs.map((q, idx) => `
            <div class="a4-ans-row">
              <span class="a4-ans-num">(${idx + 1})</span>
              <span class="a4-ans-kanji">${escapeHtml(q.kanji)}</span>
              <div class="a4-ans-detail">
                <div class="a4-ans-reading">${escapeHtml(q.reading)}</div>
                <div>${escapeHtml(q.before + q.kanji + q.after)}</div>
              </div>
            </div>
          `).join("")}
        </div>
        <div class="a4-footer">
          漢字クエスト 小${sheetGrade} ／ 問題集No：${escapeHtml(sheet.no)} ／ 印刷日：${escapeHtml(printDateText)}
        </div>
      `;
    }

    window.print();
  }

  // 図鑑・学習記録から特定の1問をピンポイントで練習し直す
  function practiceSingleQuestion(questionId) {
    const q = QUESTION_MAP.get(questionId);
    if (!q) return;
    state.practiceReturnTab = state.activeModalTab;
    state.practiceReturnChar = state.selectedPokedexChar;
    closeManageModal({ silent: true });
    startGame([q], "漢字を練習", { isPractice: true });
  }

  // ---------- 図鑑・学習記録・学習分析モーダル ----------
  function openManageModal(tabName, keepChar, opts) {
    const wasOpen = el.manageModal && !el.manageModal.classList.contains("hidden");
    flushStudyTime();
    state.activeModalTab = tabName || "pokedex";
    state.selectedPokedexChar = keepChar || null;
    if (!wasOpen) {
      state.expandedHwHistoryKeys.clear();
    }
    el.manageModal.classList.remove("hidden");
    renderModal();
    if (!wasOpen && !(opts && opts.silent)) sfx.modalOpen();
  }

  function closeManageModal(opts) {
    const wasOpen = el.manageModal && !el.manageModal.classList.contains("hidden");
    el.manageModal.classList.add("hidden");
    if (wasOpen && !(opts && opts.silent)) sfx.modalClose();
    updateStartDashboard();
    resumeStudyClockAnchor();
  }

  function getStudyCourseMeta(courseKey) {
    const base = STUDY_COURSE_META.find((c) => c.key === courseKey) || STUDY_COURSE_META[0];
    if (courseKey === "special") {
      const pack = getActiveGradePack();
      if (pack && pack.subCourse && pack.subCourse.key === "special" && pack.subCourse.labelTpl) {
        return { ...base, labelTpl: pack.subCourse.labelTpl };
      }
    }
    return base;
  }

  function getHourPeriodClass(hour) {
    if (hour >= 6 && hour <= 11) return "is-morning";
    if (hour >= 12 && hour <= 15) return "is-day";
    if (hour >= 16 && hour <= 18) return "is-evening";
    return "is-night";
  }

  function getHourPeriodLabel(hour) {
    if (hour >= 6 && hour <= 11) return formatForGrade("{朝|あさ}");
    if (hour >= 12 && hour <= 15) return formatForGrade("{昼|ひる}");
    if (hour >= 16 && hour <= 18) return formatForGrade("{夕方|ゆうがた}");
    return formatForGrade("{夜|よる}");
  }

  // 学習分析タブ（日別縦棒グラフ・時間帯別24時間グラフ・コース別ドーナツ＆横棒・最近の履歴）を描画
  function renderAnalyticsView() {
    const now = new Date();
    const summary = getStudySummary(now);
    const todayKey = getLocalDateKey(now);
    const isSolvedMetric = state.analyticsMetric === "solved";
    const qUnit = formatForGrade("{問|もん}");
    const weekdays = state.studyGrade <= 1
      ? ["にち", "げつ", "か", "すい", "もく", "きん", "ど"]
      : ["日", "月", "火", "水", "木", "金", "土"];

    // 1. 日別グラフのデータ列生成（7日 / 14日 / 今月）
    const dailyPoints = [];
    if (state.analyticsRange === "month") {
      const year = now.getFullYear();
      const month = now.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(year, month, day);
        const key = getLocalDateKey(d);
        dailyPoints.push({
          key,
          label: `${day}`,
          fullLabel: `${month + 1}/${day}(${weekdays[d.getDay()]})`,
          sec: studyLog.daily[key] || 0,
          solved: studyLog.dailySolved[key] || 0,
          isToday: key === todayKey
        });
      }
    } else {
      const span = state.analyticsRange === "14d" ? 14 : 7;
      for (let offset = span - 1; offset >= 0; offset--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
        const key = getLocalDateKey(d);
        dailyPoints.push({
          key,
          label: span <= 7 ? `${d.getMonth() + 1}/${d.getDate()}(${weekdays[d.getDay()]})` : `${d.getMonth() + 1}/${d.getDate()}`,
          fullLabel: `${d.getMonth() + 1}/${d.getDate()}(${weekdays[d.getDay()]})`,
          sec: studyLog.daily[key] || 0,
          solved: studyLog.dailySolved[key] || 0,
          isToday: key === todayKey
        });
      }
    }

    const maxDailyVal = isSolvedMetric
      ? Math.max(5, ...dailyPoints.map((p) => p.solved))
      : Math.max(60, ...dailyPoints.map((p) => p.sec));
    const dailyBarsHtml = dailyPoints
      .map((p) => {
        const val = isSolvedMetric ? p.solved : p.sec;
        const pct = val > 0 ? Math.max(6, Math.round((val / maxDailyVal) * 100)) : 0;
        const valText = val === 0
          ? ""
          : isSolvedMetric
            ? `${p.solved}${qUnit}`
            : formatStudyDuration(p.sec, true);
        const tip = `${p.fullLabel}：${formatStudyDuration(p.sec, true)}（${p.solved}${qUnit}）`;
        const showLabel = state.analyticsRange !== "month" || p.isToday || Number(p.label) === 1 || Number(p.label) % 5 === 0;
        const hideCompactVal = val === 0;
        return `
          <div class="daily-bar-col ${p.isToday ? "is-today" : ""} ${val === 0 ? "is-empty" : ""}" title="${escapeHtml(tip)}">
            <span class="daily-bar-val">${hideCompactVal ? "" : escapeHtml(valText)}</span>
            <div class="daily-bar-track">
              <div class="daily-bar-fill ${isSolvedMetric ? "is-solved-bar" : ""}" style="height:${pct}%"></div>
            </div>
            <span class="daily-bar-label">${showLabel ? escapeHtml(p.label) : ""}</span>
          </div>
        `;
      })
      .join("");

    // 2. 時間帯別（0時〜23時）データ（時間 or 解いた問題数）
    const hourSeries = isSolvedMetric ? studyLog.byHourSolved : studyLog.byHour;
    const maxHourVal = Math.max(1, ...hourSeries);
    let peakHour = -1;
    let peakVal = 0;
    for (let h = 0; h < 24; h++) {
      if (hourSeries[h] > peakVal) {
        peakVal = hourSeries[h];
        peakHour = h;
      }
    }
    const peakBadge = peakHour >= 0
      ? formatForGrade(`⭐ ${peakHour}{時|じ}だい（${getHourPeriodLabel(peakHour)}）がいちばん{多|おお}いよ！`)
      : formatForGrade("まだきろくがありません");

    const hourBarsHtml = hourSeries
      .map((val, h) => {
        const pct = val > 0 ? Math.max(8, Math.round((val / maxHourVal) * 100)) : 0;
        const cls = val > 0 ? getHourPeriodClass(h) : "";
        const tip = formatForGrade(`${h}{時|じ}〜${h + 1}{時|じ}：`)
          + `${formatStudyDuration(studyLog.byHour[h] || 0, true)}（${studyLog.byHourSolved[h] || 0}${qUnit}）`;
        return `
          <div class="hour-bar-col" title="${escapeHtml(tip)}">
            <div class="hour-bar-fill ${cls}" style="height:${pct}%"></div>
          </div>
        `;
      })
      .join("");

    // 3. コース別ドーナツ＆横棒グラフ（時間と問題数を両方表示・割合は選択中メトリクス基準）
    const activeSubKey = getActiveGradePack().subCourse.key;
    const visibleCourseMeta = STUDY_COURSE_META.filter((c) => {
      if (c.key === "prefecture" || c.key === "special") {
        return c.key === activeSubKey || (studyLog.byCourse[c.key] || 0) > 0 || (studyLog.byCourseSolved[c.key] || 0) > 0;
      }
      return true;
    });
    const courseTotalSec = STUDY_COURSE_META.reduce((acc, c) => acc + (studyLog.byCourse[c.key] || 0), 0);
    const courseTotalSolved = STUDY_COURSE_META.reduce((acc, c) => acc + (studyLog.byCourseSolved[c.key] || 0), 0);
    const courseTotalMetric = isSolvedMetric ? courseTotalSolved : courseTotalSec;
    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    let offsetAcc = 0;
    const donutSegments = courseTotalMetric > 0
      ? visibleCourseMeta.map((c) => {
          const val = isSolvedMetric ? (studyLog.byCourseSolved[c.key] || 0) : (studyLog.byCourse[c.key] || 0);
          if (val <= 0) return "";
          const ratio = val / courseTotalMetric;
          const dash = ratio * circumference;
          const seg = `<circle cx="64" cy="64" r="${radius}" fill="none" stroke="${c.color}" stroke-width="18" stroke-dasharray="${dash.toFixed(2)} ${circumference.toFixed(2)}" stroke-dashoffset="${(-offsetAcc).toFixed(2)}" />`;
          offsetAcc += dash;
          return seg;
        }).join("")
      : "";

    const courseRowsHtml = visibleCourseMeta.map((c) => {
      const sec = studyLog.byCourse[c.key] || 0;
      const solved = studyLog.byCourseSolved[c.key] || 0;
      const metricVal = isSolvedMetric ? solved : sec;
      const pct = courseTotalMetric > 0 ? Math.round((metricVal / courseTotalMetric) * 100) : 0;
      const detailText = isSolvedMetric
        ? `${solved}${qUnit}・${formatStudyDuration(sec, true)}（${pct}%）`
        : `${formatStudyDuration(sec, true)}・${solved}${qUnit}（${pct}%）`;
      return `
        <div class="course-bar-item">
          <div class="course-bar-top">
            <span class="course-bar-name">
              <span class="course-color-dot" style="background:${c.color};"></span>
              <span>${escapeHtml(formatForGrade(getStudyCourseMeta(c.key).labelTpl))}</span>
            </span>
            <span>${escapeHtml(detailText)}</span>
          </div>
          <div class="course-bar-track">
            <div class="course-bar-fill" style="width:${pct}%;background:${c.color};"></div>
          </div>
        </div>
      `;
    }).join("");

    // 4. 最近の学習セッション履歴（最大20件・問題数と時間の両方を表示）
    const recentHtml = studyLog.sessions.length > 0
      ? `<ul class="session-log-list">${studyLog.sessions.slice(0, 20).map((s) => {
          const meta = getStudyCourseMeta(s.course);
          const period = getHourPeriodLabel(s.hour);
          const solvedNum = Math.max(0, Math.floor(Number(s.solved) || 0));
          return `
            <li class="session-log-item">
              <div class="session-log-left">
                <span class="session-log-date">${escapeHtml(s.startAt)}（${escapeHtml(period)}）</span>
                <span class="session-log-course" style="border-color:${meta.color};">${escapeHtml(formatForGrade(meta.labelTpl))}</span>
              </div>
              <div class="session-log-metrics">
                <span class="session-log-solved">📝 ${solvedNum}${escapeHtml(qUnit)}</span>
                <span class="session-log-dur">⏱️ ${escapeHtml(formatStudyDuration(s.sec, true))}</span>
              </div>
            </li>
          `;
        }).join("")}</ul>`
      : `<p class="modal-empty">${escapeHtml(formatForGrade("{問題|もんだい}をとくと、ここに{学習|がくしゅう}きろくがたまっていくよ！"))}</p>`;

    el.modalBody.innerHTML = `
      <div class="analytics-wrap">
        <div class="analytics-kpi-grid">
          <div class="analytics-kpi is-today">
            <span class="analytics-kpi-label">${escapeHtml(formatForGrade("⏱️ {今日|きょう}の{学習|がくしゅう}"))}</span>
            <strong class="analytics-kpi-val">${escapeHtml(formatStudyDuration(summary.todaySec, true))}</strong>
            <span class="analytics-kpi-sub">${escapeHtml(`📝 ${summary.todaySolved}${qUnit}`)}</span>
          </div>
          <div class="analytics-kpi is-month">
            <span class="analytics-kpi-label">${escapeHtml(formatForGrade("📅 {今月|こんげつ}の{学習|がくしゅう}"))}</span>
            <strong class="analytics-kpi-val">${escapeHtml(formatStudyDuration(summary.monthSec, true))}</strong>
            <span class="analytics-kpi-sub">${escapeHtml(`📝 ${summary.monthSolved}${qUnit}`)}</span>
          </div>
          <div class="analytics-kpi is-total">
            <span class="analytics-kpi-label">${escapeHtml(formatForGrade("🏆 トータル{学習|がくしゅう}"))}</span>
            <strong class="analytics-kpi-val">${escapeHtml(formatStudyDuration(summary.totalSec, true))}</strong>
            <span class="analytics-kpi-sub">${escapeHtml(`📝 ${summary.totalSolved}${qUnit}`)}</span>
          </div>
          <div class="analytics-kpi is-streak">
            <span class="analytics-kpi-label">${escapeHtml(formatForGrade("🔥 {連続|れんぞく}{学習|がくしゅう}"))}</span>
            <strong class="analytics-kpi-val">${escapeHtml(formatForGrade(`${summary.streakDays}{日|にち}`))}</strong>
            <span class="analytics-kpi-sub">${escapeHtml(formatForGrade(`{合計|ごうけい} ${summary.totalDays}{日|にち}`))}</span>
          </div>
        </div>

        <section class="analytics-section">
          <div class="analytics-section-head">
            <h3 class="analytics-section-title">${escapeHtml(formatForGrade(isSolvedMetric ? "📈 {日|ひ}ごとの といた{問題数|もんだいすう}" : "📈 {日|ひ}ごとの{学習|がくしゅう}{時間|じかん}"))}</h3>
            <div class="analytics-controls-row">
              <div class="pokedex-sort-group" role="group" aria-label="グラフ項目">
                <button type="button" class="sort-pill-btn ${!isSolvedMetric ? "is-active" : ""}" data-analytics-metric="time">${escapeHtml(formatForGrade("⏱️ {時間|じかん}"))}</button>
                <button type="button" class="sort-pill-btn ${isSolvedMetric ? "is-active" : ""}" data-analytics-metric="solved">${escapeHtml(formatForGrade("📝 {問題数|もんだいすう}"))}</button>
              </div>
              <div class="pokedex-sort-group" role="group" aria-label="グラフ期間">
                <button type="button" class="sort-pill-btn ${state.analyticsRange === "7d" ? "is-active" : ""}" data-analytics-range="7d">${escapeHtml(formatForGrade("{最近|さいきん}7{日|にち}"))}</button>
                <button type="button" class="sort-pill-btn ${state.analyticsRange === "14d" ? "is-active" : ""}" data-analytics-range="14d">${escapeHtml(formatForGrade("{最近|さいきん}14{日|にち}"))}</button>
                <button type="button" class="sort-pill-btn ${state.analyticsRange === "month" ? "is-active" : ""}" data-analytics-range="month">${escapeHtml(formatForGrade("{今月|こんげつ}"))}</button>
              </div>
            </div>
          </div>
          <div class="daily-chart-scroll">
            <div class="daily-chart-bars ${state.analyticsRange === "month" ? "is-month" : ""}">
              ${dailyBarsHtml}
            </div>
          </div>
        </section>

        <section class="analytics-section">
          <div class="analytics-section-head">
            <h3 class="analytics-section-title">${escapeHtml(formatForGrade("🕒 {学習|がくしゅう}した{時間帯|じかんたい}"))}</h3>
            <span class="analytics-section-note">${escapeHtml(peakBadge)}</span>
          </div>
          <div>
            <div class="hour-chart-bars">${hourBarsHtml}</div>
            <div class="hour-chart-axis">
              <span>${escapeHtml(formatForGrade("0{時|じ}"))}</span>
              <span>${escapeHtml(formatForGrade("4{時|じ}"))}</span>
              <span>${escapeHtml(formatForGrade("8{時|じ}"))}</span>
              <span>${escapeHtml(formatForGrade("12{時|じ}"))}</span>
              <span>${escapeHtml(formatForGrade("16{時|じ}"))}</span>
              <span>${escapeHtml(formatForGrade("20{時|じ}"))}</span>
            </div>
          </div>
          <div class="hour-legend">
            <span><i class="hour-dot is-morning"></i>${escapeHtml(formatForGrade("{朝|あさ}（6〜11{時|じ}）"))}</span>
            <span><i class="hour-dot is-day"></i>${escapeHtml(formatForGrade("{昼|ひる}（12〜15{時|じ}）"))}</span>
            <span><i class="hour-dot is-evening"></i>${escapeHtml(formatForGrade("{夕方|ゆうがた}（16〜18{時|じ}）"))}</span>
            <span><i class="hour-dot is-night"></i>${escapeHtml(formatForGrade("{夜|よる}（19〜5{時|じ}）"))}</span>
          </div>
        </section>

        <section class="analytics-section">
          <div class="analytics-section-head">
            <h3 class="analytics-section-title">${escapeHtml(formatForGrade("🎯 コースべつ{学習|がくしゅう}{時間|じかん}・{問題数|もんだいすう}"))}</h3>
          </div>
          <div class="course-analytics-layout">
            <div class="course-donut-wrap">
              <svg class="course-donut-svg" viewBox="0 0 128 128" aria-hidden="true">
                <circle cx="64" cy="64" r="${radius}" fill="none" stroke="#ede9da" stroke-width="18" />
                ${donutSegments}
              </svg>
              <div class="course-donut-center">
                <strong>${escapeHtml(isSolvedMetric ? `${courseTotalSolved}${qUnit}` : formatStudyDuration(courseTotalSec, true))}</strong>
                <span>${escapeHtml(isSolvedMetric ? formatStudyDuration(courseTotalSec, true) : formatForGrade(`{合計|ごうけい} ${courseTotalSolved}{問|もん}`))}</span>
              </div>
            </div>
            <div class="course-bars-list">${courseRowsHtml}</div>
          </div>
        </section>

        <section class="analytics-section">
          <div class="analytics-section-head">
            <h3 class="analytics-section-title">${escapeHtml(formatForGrade("📝 {最近|さいきん}の{学習|がくしゅう}{記録|きろく}"))}</h3>
          </div>
          ${recentHtml}
        </section>
      </div>
    `;

    el.modalBody.querySelectorAll("[data-analytics-metric]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.analyticsMetric = btn.dataset.analyticsMetric === "solved" ? "solved" : "time";
        sfx.click();
        renderModal();
      });
    });
    el.modalBody.querySelectorAll("[data-analytics-range]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.analyticsRange = btn.dataset.analyticsRange;
        sfx.click();
        renderModal();
      });
    });
  }

  function renderModal() {
    const pack = getActiveGradePack();
    const activeIds = pack.questionIdSet;
    const activeUnlearnedCount = getActiveIdCount(progress.unlearnedIds);
    const activeReviewCount = getActiveIdCount(progress.reviewIds);
    const activeSolvedCount = getActiveIdCount(progress.solvedIds);
    const activeHwHistory = getActiveHandwritingHistory();

    el.tabCountUnlearned.textContent = String(activeUnlearnedCount);
    el.tabCountReview.textContent = String(activeReviewCount);
    if (el.tabCountMistakes) el.tabCountMistakes.textContent = String(activeHwHistory.length);
    el.tabCountSolved.textContent = String(activeSolvedCount);

    el.tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === state.activeModalTab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    const isAnalytics = state.activeModalTab === "analytics";
    const isMistakes = state.activeModalTab === "mistakes";
    el.restoreUnlearnedAllBtn.classList.toggle(
      "hidden",
      !(state.activeModalTab === "unlearned" && activeUnlearnedCount > 0)
    );

    if (isAnalytics) {
      renderAnalyticsView();
      return;
    }

    if (isMistakes) {
      const totalCnt = activeHwHistory.length;
      const retryCnt = activeHwHistory.filter((e) => e.outcome === "retry").length;
      const correctCnt = activeHwHistory.filter((e) => e.outcome === "correct").length;
      const strokeCnt = activeHwHistory.filter((e) => e.strokeWarn).length;
      const protectedCnt = activeHwHistory.filter((e) => e.protected).length;
      const filtered = activeHwHistory.filter((e) => {
        if (state.hwLogFilter === "retry") return e.outcome === "retry";
        if (state.hwLogFilter === "correct") return e.outcome === "correct";
        if (state.hwLogFilter === "stroke") return Boolean(e.strokeWarn);
        if (state.hwLogFilter === "protected") return Boolean(e.protected);
        return true;
      });
      const stats = getHandwritingStorageStats();
      const capHintText = stats.maxItems === 0
        ? (protectedCnt > 0
            ? formatForGrade(`{保存|ほぞん}しない（{保護中|ほごちゅう} ${protectedCnt}{件|けん}）`)
            : formatForGrade("{保存|ほぞん}しない{設定中|せっていちゅう}"))
        : `${totalCnt} / ${stats.maxItems}件（${formatByteSize(stats.hwBytes)}）`;
      const filterBarHtml = `
        <div class="hw-log-filter-bar">
          <div class="hw-log-filter-group" role="group" aria-label="記録の絞り込み">
            <button type="button" class="hw-log-filter-btn ${state.hwLogFilter === "all" ? "is-active" : ""}" data-hw-filter="all">${escapeHtml(`すべて (${totalCnt})`)}</button>
            <button type="button" class="hw-log-filter-btn ${state.hwLogFilter === "protected" ? "is-active" : ""}" data-hw-filter="protected">${escapeHtml(formatForGrade(`🔒 {保護中|ほごちゅう} (${protectedCnt})`))}</button>
            <button type="button" class="hw-log-filter-btn ${state.hwLogFilter === "retry" ? "is-active" : ""}" data-hw-filter="retry">${escapeHtml(`🔁 まちがい (${retryCnt})`)}</button>
            <button type="button" class="hw-log-filter-btn ${state.hwLogFilter === "correct" ? "is-active" : ""}" data-hw-filter="correct">${escapeHtml(formatForGrade(`⭕ {正解|せいかい} (${correctCnt})`))}</button>
            ${strokeCnt > 0 ? `<button type="button" class="hw-log-filter-btn ${state.hwLogFilter === "stroke" ? "is-active" : ""}" data-hw-filter="stroke">${escapeHtml(formatForGrade(`⚠️ {画数|かくすう}ちがい (${strokeCnt})`))}</button>` : ""}
          </div>
          <span class="hw-log-cap-hint">${escapeHtml(capHintText)}</span>
        </div>
      `;

      if (totalCnt === 0) {
        const emptyText = stats.maxItems === 0
          ? formatForGrade("いまは{手書|てが}き{記録|きろく}を「ほぞんしない」{設定|せってい}になっています。（⚙️ {設定|せってい} のほごしゃむけきのうからかえられます）")
          : formatForGrade("まだ{手書|てが}きの{記録|きろく}はありません。{問題|もんだい}をとくと、{書|か}いた{字|じ}がここにのこるよ！");
        el.modalBody.innerHTML = `${filterBarHtml}<p class="modal-empty">${escapeHtml(emptyText)}</p>`;
        return;
      }
      if (filtered.length === 0) {
        el.modalBody.innerHTML = `${filterBarHtml}<p class="modal-empty">${escapeHtml(formatForGrade("このしぼりこみにあう{記録|きろく}はありません。"))}</p>`;
        el.modalBody.querySelectorAll("[data-hw-filter]").forEach((btn) => {
          btn.addEventListener("click", () => {
            state.hwLogFilter = btn.dataset.hwFilter || "all";
            sfx.click();
            renderModal();
          });
        });
        return;
      }

      const ul = document.createElement("ul");
      ul.className = "mistake-list";
      filtered.forEach((entry) => {
        const q = QUESTION_MAP.get(entry.questionId);
        if (!q) return;
        const li = document.createElement("li");
        const isProt = Boolean(entry.protected);
        li.className = `mistake-card ${isProt ? "is-protected" : ""}`;
        const modeLabel = entry.mode === "handwriting" ? formatForGrade("✍️ {手書|てが}き") : formatForGrade("✏️ {紙|かみ}");
        const meta = getOutcomeBadgeMeta(entry);
        const protBadgeHtml = isProt ? `<span class="hw-protected-badge">${escapeHtml(formatForGrade("🔒 {保護中|ほごちゅう}"))}</span>` : "";
        const protBtnLabel = isProt ? formatForGrade("🔒 {保護中|ほごちゅう}") : formatForGrade("📌 {保護|ほご}する");
        const sentenceHtml = `${escapeHtml(q.before)}<span class="masked-target-inline">${escapeHtml(q.target)}</span>${escapeHtml(q.after)}`;
        const compareHtml = entry.mode === "handwriting" && entry.chars.length > 0
          ? buildMistakeCompareHtml(entry, true, { zoomable: true })
          : `
            <div class="mistake-compare-grid is-single-pane ${Array.from(q.kanji).length >= 3 ? "is-long" : ""}">
              <div class="mistake-pane is-ref">
                <span class="mistake-pane-title">${escapeHtml(formatForGrade("お{手本|てほん}（{正解|せいかい}）"))}</span>
                <div class="mistake-pane-cells">
                  ${Array.from(q.kanji).map((ch) => {
                    const stNum = HW && HW.getStandardStrokeCount ? HW.getStandardStrokeCount(ch) : null;
                    return `
                      <div class="mistake-char-col">
                        <div class="mistake-ref-box"><span class="mistake-ref-char">${escapeHtml(ch)}</span></div>
                        ${stNum !== null ? `<span class="mistake-sub-badge is-stroke">${stNum}画</span>` : `<span class="mistake-sub-badge is-spacer" aria-hidden="true">-</span>`}
                      </div>
                    `;
                  }).join("")}
                </div>
              </div>
            </div>
          `;
        li.innerHTML = `
          <div class="mistake-card-head">
            <div class="mistake-card-meta">
              <span class="mistake-date-pill">${escapeHtml(entry.createdAt || "")}</span>
              <span class="mistake-outcome-pill ${meta.cls}">${escapeHtml(meta.label)}</span>
              <span class="mistake-mode-pill">${escapeHtml(modeLabel)}</span>
              ${protBadgeHtml}
              <strong>${escapeHtml(q.reading)}</strong>
            </div>
            <div class="mistake-card-actions">
              <button type="button" class="practice-btn" data-practice-id="${q.id}">${escapeHtml(formatForGrade("✍️ {漢字|かんじ}を{練習|れんしゅう}する"))}</button>
              <button type="button" class="hw-protect-btn ${isProt ? "is-protected" : ""}" data-protect-hw-id="${escapeHtml(entry.id)}" aria-pressed="${isProt}">${escapeHtml(protBtnLabel)}</button>
              <button type="button" class="hw-delete-btn ${isProt ? "is-locked" : ""}" data-delete-hw-id="${escapeHtml(entry.id)}">${escapeHtml("🗑️ けす")}</button>
            </div>
          </div>
          <p class="mistake-sentence">${sentenceHtml}</p>
          ${compareHtml}
        `;
        ul.appendChild(li);
      });
      el.modalBody.innerHTML = filterBarHtml;
      el.modalBody.appendChild(ul);
      el.modalBody.querySelectorAll("[data-hw-filter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.hwLogFilter = btn.dataset.hwFilter || "all";
          sfx.click();
          renderModal();
        });
      });
      el.modalBody.querySelectorAll("[data-practice-id]").forEach((btn) => {
        btn.addEventListener("click", () => practiceSingleQuestion(btn.dataset.practiceId));
      });
      el.modalBody.querySelectorAll("[data-protect-hw-id]").forEach((btn) => {
        btn.addEventListener("click", () => toggleHandwritingProtected(btn.dataset.protectHwId));
      });
      el.modalBody.querySelectorAll("[data-delete-hw-id]").forEach((btn) => {
        btn.addEventListener("click", () => confirmAndDeleteHandwritingEntry(btn.dataset.deleteHwId));
      });
      el.modalBody.querySelectorAll("[data-zoom-hw-id]").forEach((btn) => {
        btn.addEventListener("click", () => openHwZoomModal(btn.dataset.zoomHwId));
      });
      return;
    }

    if (state.activeModalTab === "pokedex") {
      const mastered = getMasteredKanjiSet(pack);
      const list = pack.kanjiList.map((ch, idx) => ({
        ch,
        idx,
        mastered: mastered.has(ch),
        weakness: getKanjiWeaknessScore(ch)
      }));

      if (state.pokedexSort === "weak") {
        list.sort((a, b) => b.weakness - a.weakness || a.idx - b.idx);
      }

      const cells = list
        .map(({ ch, mastered: isM, weakness: w }) => {
          let cls = "";
          if (w >= 3) cls = "is-weak-3";
          else if (w === 2) cls = "is-weak-2";
          else if (w === 1) cls = "is-weak-1";
          else if (isM) cls = "is-mastered";
          if (state.selectedPokedexChar === ch) cls += " is-selected";
          const badge = w > 0 ? `<span class="weak-badge">🔥${w}</span>` : "";
          const title = w > 0 ? `${ch}（にがて度 ${w}・クリックで単語の例を見る）` : isM ? `${ch}（クリア済み・クリックで単語の例を見る）` : `${ch}（クリックで単語の例を見る）`;
          return `<button type="button" class="pokedex-cell ${cls}" data-pokedex-char="${escapeHtml(ch)}" title="${title}"><span class="pokedex-cell-char">${escapeHtml(ch)}</span>${badge}</button>`;
        })
        .join("");

      // 漢字クリック時に表示する「この漢字を使った単語の例」パネル
      let detailHtml = "";
      if (state.selectedPokedexChar) {
        const ch = state.selectedPokedexChar;
        const related = pack.questions.filter((q) => q.kanji.includes(ch));
        const w = getKanjiWeaknessScore(ch);
        const isM = mastered.has(ch);
        const statusDesc = w > 0 ? `🔥 にがて度 ${w}` : isM ? "⭕ クリア済み" : "まだクリアしていません";
        const wordRows = related
          .map((q) => {
            const solved = progress.solvedIds.has(q.id);
            const maskStr = "？".repeat(Array.from(q.kanji).length);
            const kanjiBox = solved
              ? `<span class="pokedex-word-kanji">${escapeHtml(q.kanji)}</span>`
              : `<span class="pokedex-word-kanji is-masked" title="クリアすると漢字が表示されます">${maskStr}</span>`;
            const sentenceHtml = solved
              ? escapeHtml(q.before + q.kanji + q.after)
              : `${escapeHtml(q.before)}<span class="masked-target-inline">${escapeHtml(q.target)}</span>${escapeHtml(q.after)}`;
            return `
              <li class="pokedex-word-item">
                <div class="pokedex-word-main">
                  ${kanjiBox}
                  <div class="pokedex-word-text">
                    <div class="pokedex-word-reading">${escapeHtml(q.reading)}${solved ? "" : "（未クリア）"}</div>
                    <div class="pokedex-word-sentence">${sentenceHtml}</div>
                  </div>
                </div>
                <button type="button" class="practice-btn" data-practice-id="${q.id}">✍️ 漢字を練習する</button>
              </li>
            `;
          })
          .join("");

        detailHtml = `
          <div class="pokedex-detail">
            <div class="pokedex-detail-head">
              <div class="pokedex-detail-hero">
                <div class="pokedex-detail-box"><span class="pokedex-detail-char">${escapeHtml(ch)}</span></div>
                <div class="pokedex-detail-meta">
                  <div class="pokedex-detail-title">「${escapeHtml(ch)}」を使った単語の例（${related.length}問）</div>
                  <div class="pokedex-detail-sub">${statusDesc}</div>
                </div>
              </div>
              <button type="button" class="icon-btn pokedex-detail-close-btn">✕ とじる</button>
            </div>
            <ul class="pokedex-word-list">${wordRows}</ul>
          </div>
        `;
      }

      el.modalBody.innerHTML = `
        <div class="pokedex-toolbar">
          <p class="pokedex-intro">
            クリア：<strong>${mastered.size} / ${pack.kanjiList.length}字</strong>（漢字をクリックすると単語の例が見られます）
          </p>
          <div class="pokedex-sort-group" role="group" aria-label="並べ替え">
            <button type="button" class="sort-pill-btn ${state.pokedexSort === "order" ? "is-active" : ""}" data-pokedex-sort="order">あいうえお順</button>
            <button type="button" class="sort-pill-btn ${state.pokedexSort === "weak" ? "is-active" : ""}" data-pokedex-sort="weak">🔥 にがて順</button>
          </div>
        </div>
        <div class="pokedex-legend">
          <span class="legend-chip is-mastered">クリア</span>
          <span class="legend-chip is-weak-1">🔥1 注意</span>
          <span class="legend-chip is-weak-2">🔥2 にがて</span>
          <span class="legend-chip is-weak-3">🔥3+ 超にがて</span>
        </div>
        ${detailHtml}
        <div class="pokedex-grid">${cells}</div>
      `;

      el.modalBody.querySelectorAll("[data-pokedex-sort]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.pokedexSort = btn.dataset.pokedexSort;
          sfx.click();
          renderModal();
        });
      });

      el.modalBody.querySelectorAll("[data-pokedex-char]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ch = btn.dataset.pokedexChar;
          const willOpen = state.selectedPokedexChar !== ch;
          state.selectedPokedexChar = willOpen ? ch : null;
          if (willOpen) sfx.modalOpen();
          else sfx.modalClose();
          renderModal();
          if (state.selectedPokedexChar) {
            el.modalBody.scrollTo({ top: 0, behavior: "smooth" });
          }
        });
      });

      const closeDetailBtn = el.modalBody.querySelector(".pokedex-detail-close-btn");
      if (closeDetailBtn) {
        closeDetailBtn.addEventListener("click", () => {
          state.selectedPokedexChar = null;
          sfx.modalClose();
          renderModal();
        });
      }

      el.modalBody.querySelectorAll("[data-practice-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          practiceSingleQuestion(btn.dataset.practiceId);
        });
      });
      return;
    }

    const idSet =
      state.activeModalTab === "unlearned"
        ? progress.unlearnedIds
        : state.activeModalTab === "review"
          ? progress.reviewIds
          : progress.solvedIds;

    const items = Array.from(idSet)
      .filter((id) => activeIds.has(id))
      .map((id) => QUESTION_MAP.get(id))
      .filter(Boolean);

    // 「にがて」タブはにがて度が高い順に並べる
    if (state.activeModalTab === "review") {
      items.sort((a, b) => getQuestionWeaknessScore(b) - getQuestionWeaknessScore(a));
    }

    if (items.length === 0) {
      const emptyMsg =
        state.activeModalTab === "unlearned"
          ? "「まだ習っていないかも」に登録された問題はありません。"
          : state.activeModalTab === "review"
            ? "「にがて」に登録された問題はありません。"
            : "まだクリア済みの問題はありません。さっそく挑戦してみよう！";
      el.modalBody.innerHTML = `<p class="modal-empty">${emptyMsg}</p>`;
      return;
    }

    const ul = document.createElement("ul");
    ul.className = "manage-list";

    items.forEach((q) => {
      const li = document.createElement("li");
      li.className = "manage-item";
      const solved = progress.solvedIds.has(q.id);
      const weakScore = state.activeModalTab === "review" ? getQuestionWeaknessScore(q) : 0;
      const weakPill = weakScore > 0 ? `<span class="weak-level-pill">🔥 にがて度 ${weakScore}</span>` : "";
      const maskStr = "？".repeat(Array.from(q.kanji).length);
      const pillHtml = solved
        ? `<span class="result-kanji-pill">${escapeHtml(q.kanji)}</span>`
        : `<span class="result-kanji-pill is-masked" title="クリアすると漢字が表示されます">${maskStr}</span>`;
      const sentenceHtml = solved
        ? escapeHtml(q.before + q.kanji + q.after)
        : `${escapeHtml(q.before)}<span class="masked-target-inline">${escapeHtml(q.target)}</span>${escapeHtml(q.after)}`;
      // クリアずみ・にがてタブでは直近4件の手書き履歴を「クリック時のみ展開」表示＆クリックで拡大・1件削除可能
      const recentHwList =
        state.activeModalTab === "review" || state.activeModalTab === "solved"
          ? getRecentHandwritingForQuestion(q.id, HW_INLINE_HISTORY_LIMIT)
          : [];
      const toggleKey = `${state.activeModalTab}:${q.id}`;
      const isExpanded = recentHwList.length > 0 && state.expandedHwHistoryKeys.has(toggleKey);
      const toggleBtnHtml =
        recentHwList.length > 0
          ? `<button type="button" class="hw-expand-toggle-btn ${isExpanded ? "is-open" : ""}" data-toggle-hw-key="${escapeHtml(toggleKey)}" aria-expanded="${isExpanded}">${escapeHtml(
              isExpanded
                ? formatForGrade("✍️ {書|か}いた{字|じ}をとじる ▲")
                : formatForGrade(`✍️ {書|か}いた{字|じ}を{見|み}る（${recentHwList.length}{件|けん}）▼`)
            )}</button>`
          : "";
      const expandedHistoryHtml = isExpanded
        ? `
          <div class="hw-expand-panel">
            <p class="hw-expand-note">${escapeHtml(formatForGrade(`さいきん{書|か}いた{字|じ}（{直近|ちょっきん}${recentHwList.length}{件|けん}・{画像|がぞう}をクリックで{拡大|かくだい}）`))}</p>
            <div class="hw-expand-grid">
              ${recentHwList.map((entry) => {
                const meta = getOutcomeBadgeMeta(entry);
                const isProt = Boolean(entry.protected);
                const protMiniLabel = isProt ? formatForGrade("🔒 {保護中|ほごちゅう}") : formatForGrade("📌 {保護|ほご}");
                return `
                  <div class="hw-history-mini-card${isProt ? " is-protected" : ""}">
                    <div class="hw-history-mini-head">
                      <div class="hw-history-mini-meta">
                        <span class="mistake-date-pill">${escapeHtml(entry.createdAt || "")}</span>
                        <span class="mistake-outcome-pill ${meta.cls}">${escapeHtml(meta.label)}</span>
                      </div>
                      <div class="hw-history-mini-actions">
                        <button type="button" class="hw-protect-btn is-mini ${isProt ? "is-protected" : ""}" data-protect-hw-id="${escapeHtml(entry.id)}" aria-pressed="${isProt}">${escapeHtml(protMiniLabel)}</button>
                        <button type="button" class="hw-delete-btn is-mini ${isProt ? "is-locked" : ""}" data-delete-hw-id="${escapeHtml(entry.id)}">🗑️ けす</button>
                      </div>
                    </div>
                    ${buildMistakeCompareHtml(entry, false, { zoomable: true })}
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `
        : "";
      li.innerHTML = `
        <div class="result-item-left">
          ${pillHtml}
          <div class="result-item-text">
            <div class="result-item-reading">${escapeHtml(q.reading)}${weakPill}</div>
            <div class="result-item-sentence">${sentenceHtml}</div>
          </div>
        </div>
        <div class="manage-item-actions">
          ${toggleBtnHtml}
          <button type="button" class="practice-btn" data-practice-id="${q.id}">✍️ 漢字を練習する</button>
          <button type="button" class="restore-btn" data-restore-id="${q.id}">出題に戻す</button>
        </div>
        ${expandedHistoryHtml}
      `;
      ul.appendChild(li);
    });

    el.modalBody.innerHTML = "";
    el.modalBody.appendChild(ul);

    el.modalBody.querySelectorAll("[data-toggle-hw-key]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.toggleHwKey;
        if (!key) return;
        const willOpen = !state.expandedHwHistoryKeys.has(key);
        if (willOpen) {
          state.expandedHwHistoryKeys.add(key);
          sfx.modalOpen();
        } else {
          state.expandedHwHistoryKeys.delete(key);
          sfx.modalClose();
        }
        renderModal();
      });
    });

    el.modalBody.querySelectorAll("[data-zoom-hw-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openHwZoomModal(btn.dataset.zoomHwId);
      });
    });

    el.modalBody.querySelectorAll("[data-protect-hw-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleHandwritingProtected(btn.dataset.protectHwId);
      });
    });

    el.modalBody.querySelectorAll("[data-delete-hw-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        confirmAndDeleteHandwritingEntry(btn.dataset.deleteHwId);
      });
    });

    el.modalBody.querySelectorAll("[data-practice-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        practiceSingleQuestion(btn.dataset.practiceId);
      });
    });

    el.modalBody.querySelectorAll("[data-restore-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setQuestionStatus(btn.dataset.restoreId, "unseen");
        sfx.click();
        renderModal();
        updateStartDashboard();
      });
    });
  }

  // ---------- イベント登録 ----------
  function bindEvents() {
    // チャレンジ方法（紙とえんぴつ / 手書き入力）選択
    el.modeButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.inputMode = btn.dataset.mode === "handwriting" ? "handwriting" : "paper";
        try {
          window.localStorage.setItem(MODE_STORAGE_KEY, state.inputMode);
        } catch (_) {}
        btn.blur();
        sfx.click();
        syncModeUI();
      });
    });

    // 「一度解いた問題も出す」トグルスイッチ（ON=se03 / OFF=se04）
    el.includeSolvedSwitch.addEventListener("click", () => {
      state.includeSolved = !state.includeSolved;
      el.includeSolvedSwitch.blur();
      if (state.includeSolved) sfx.modalOpen();
      else sfx.modalClose();
      updateStartDashboard();
    });

    // コース選択（選択後すぐにEnter/Spaceで開始できるようフォーカスを外す）
    el.courseButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.course = btn.dataset.course;
        el.courseButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-selected", active);
          b.setAttribute("aria-checked", String(active));
        });
        btn.blur();
        sfx.click();
        updateStartDashboard();
      });
    });

    // 問題数選択（選択後すぐにEnter/Spaceで開始できるようフォーカスを外す）
    el.countButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.questionCount = Number(btn.dataset.count);
        el.countButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle("is-selected", active);
          b.setAttribute("aria-checked", String(active));
        });
        btn.blur();
        sfx.click();
      });
    });

    // 効果音ON/OFF（独立切替・ON時=se03）
    el.soundToggle.addEventListener("click", () => {
      setSfxEnabled(!state.soundEnabled);
    });

    // 筆（筆記音）ON/OFF（独立切替）
    if (el.pencilSoundToggle) {
      el.pencilSoundToggle.addEventListener("click", () => {
        setPencilSoundEnabled(!state.pencilSoundEnabled);
      });
    }

    // 効果音・筆の5段階ボリュームスライダー（ドラッグ・クリック・目盛りタップ・キーボード矢印キー対応）
    function bindVolumeSlider(sliderEl, target) {
      if (!sliderEl) return;
      const isSfx = target === "sfx";
      const isEnabled = () => (isSfx ? state.soundEnabled : state.pencilSoundEnabled);
      const getLevel = () => (isSfx ? state.sfxVolumeLevel : state.pencilVolumeLevel);
      const applyLevel = (lv, silent) => (isSfx ? setSfxVolumeLevel(lv, { silent }) : setPencilVolumeLevel(lv, { silent }));

      const clientXToStep = (clientX) => {
        const rect = sliderEl.getBoundingClientRect();
        if (!rect || rect.width <= 0) return getLevel();
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        return Math.round(ratio * (VOLUME_LEVEL_MAX - VOLUME_LEVEL_MIN)) + VOLUME_LEVEL_MIN;
      };

      let draggingPointerId = null;
      sliderEl.addEventListener("pointerdown", (e) => {
        if (!isEnabled()) return;
        if (e.target && e.target.dataset && e.target.dataset.step) return;
        if (typeof e.preventDefault === "function") e.preventDefault();
        draggingPointerId = e.pointerId !== undefined ? e.pointerId : 0;
        if (typeof sliderEl.setPointerCapture === "function" && e.pointerId !== undefined) {
          try { sliderEl.setPointerCapture(e.pointerId); } catch (_) {}
        }
        applyLevel(clientXToStep(e.clientX), false);
      });
      sliderEl.addEventListener("pointermove", (e) => {
        if (draggingPointerId === null || !isEnabled()) return;
        const pid = e.pointerId !== undefined ? e.pointerId : 0;
        if (pid !== draggingPointerId) return;
        const nextStep = clientXToStep(e.clientX);
        if (nextStep !== getLevel()) {
          applyLevel(nextStep, false);
        }
      });
      const endDrag = (e) => {
        if (draggingPointerId === null) return;
        if (typeof sliderEl.releasePointerCapture === "function" && e && e.pointerId !== undefined) {
          try { sliderEl.releasePointerCapture(e.pointerId); } catch (_) {}
        }
        draggingPointerId = null;
      };
      sliderEl.addEventListener("pointerup", endDrag);
      sliderEl.addEventListener("pointercancel", endDrag);

      sliderEl.addEventListener("keydown", (e) => {
        if (!isEnabled()) return;
        const cur = getLevel();
        let next = cur;
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = Math.max(VOLUME_LEVEL_MIN, cur - 1);
        else if (e.key === "ArrowRight" || e.key === "ArrowUp") next = Math.min(VOLUME_LEVEL_MAX, cur + 1);
        else if (e.key === "Home") next = VOLUME_LEVEL_MIN;
        else if (e.key === "End") next = VOLUME_LEVEL_MAX;
        else return;
        if (typeof e.preventDefault === "function") e.preventDefault();
        if (next !== cur) applyLevel(next, false);
      });
    }
    bindVolumeSlider(el.sfxVolumeSlider, "sfx");
    bindVolumeSlider(el.pencilVolumeSlider, "pencil");

    if (el.volumeStepDots) {
      el.volumeStepDots.forEach((dot) => {
        dot.addEventListener("click", () => {
          const target = dot.dataset.volTarget;
          const step = clampVolumeLevel(dot.dataset.step);
          if (target === "sfx" && state.soundEnabled) setSfxVolumeLevel(step);
          else if (target === "pencil" && state.pencilSoundEnabled) setPencilVolumeLevel(step);
        });
      });
    }

    // トップ画面の各ステータスクリックで漢字図鑑モーダルの対応タブへ遷移
    el.dashPokedexButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        closeHeaderMenu();
        openManageModal(btn.dataset.openPokedex || "pokedex");
      });
    });

    // トップ画面の学習時間カードクリックで学習分析グラフを開く
    if (el.dashAnalyticsBtn) {
      el.dashAnalyticsBtn.addEventListener("click", () => {
        closeHeaderMenu();
        openManageModal("analytics");
      });
    }

    // 全画面でドラッグ操作による範囲選択・青反転・画像ドラッグを完全にブロック
    document.addEventListener("selectstart", (e) => {
      e.preventDefault();
    });
    document.addEventListener("dragstart", (e) => {
      e.preventDefault();
    });

    // iPad でのダブルタップ拡大・ピンチ拡大を抑止
    document.addEventListener("dblclick", (e) => {
      e.preventDefault();
    }, { passive: false });
    document.addEventListener("gesturestart", (e) => {
      e.preventDefault();
    }, { passive: false });

    // タブ切替・画面スリープ・ページ離脱時に学習時間を安全にフラッシュ保存＆復帰再開
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        flushStudyTime();
      } else {
        resumeStudyClockAnchor();
      }
    });
    window.addEventListener("pagehide", flushStudyTime);
    window.addEventListener("beforeunload", flushStudyTime);

    // スマホ用ハンバーガーメニュー開閉・メニュー外クリックで閉じる
    if (el.menuToggleBtn && el.headerActions) {
      el.menuToggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = el.headerActions.classList.contains("is-open");
        if (isOpen) sfx.modalClose();
        else sfx.modalOpen();
        setHeaderMenuOpen(!isOpen);
      });
      document.addEventListener("click", (e) => {
        if (!el.headerActions.classList.contains("is-open")) return;
        if (!el.headerActions.contains(e.target) && !el.menuToggleBtn.contains(e.target)) {
          closeHeaderMenu();
        }
      });
    }

    // ヘッダー・スタート画面ナビ
    el.brandHomeBtn.addEventListener("click", () => {
      sfx.home();
      closeHeaderMenu();
      closeZoomModal({ silent: true });
      closeSettingsModal({ silent: true });
      closeGradeModal({ silent: true });
      closeManageModal({ silent: true });
      switchScreen("start");
    });
    if (el.gradeSwitchBtn) {
      el.gradeSwitchBtn.addEventListener("click", () => {
        closeHeaderMenu();
        openGradeModal();
      });
    }
    if (el.gradeCloseBtn) {
      el.gradeCloseBtn.addEventListener("click", () => {
        closeGradeModal();
      });
    }
    if (el.gradeModal) {
      el.gradeModal.addEventListener("click", (e) => {
        if (e.target === el.gradeModal) closeGradeModal();
      });
    }
    el.topPrintBtn.addEventListener("click", () => {
      sfx.home();
      closeHeaderMenu();
      openPrintScreen("create");
    });
    el.homeBtn.addEventListener("click", () => {
      sfx.home();
      closeHeaderMenu();
      switchScreen("start");
    });
    el.openPrintModeBtn.addEventListener("click", () => {
      sfx.home();
      openPrintScreen("create");
    });
    el.printBackHomeBtn.addEventListener("click", () => {
      sfx.home();
      switchScreen("start");
    });

    // クイズ開始
    el.startBtn.addEventListener("click", () => startGame());

    // 手書き枠内での誤ドラッグによる文字選択（青反転）を完全に防ぐ
    if (el.handwritingArea) {
      el.handwritingArea.addEventListener("selectstart", (e) => e.preventDefault());
      el.handwritingArea.addEventListener("dragstart", (e) => e.preventDefault());
    }

    // 確認吹き出しの外をクリックしたらキャンセルして閉じる
    document.addEventListener("click", (e) => {
      if (state.confirmEmptyReveal) {
        const inReveal =
          (el.revealBtn && el.revealBtn.contains(e.target)) ||
          (el.revealConfirmBubble && el.revealConfirmBubble.contains(e.target));
        if (!inReveal) clearRevealConfirm();
      }
      if (state.confirmQuit) {
        const inQuit =
          (el.quitStudyBtn && el.quitStudyBtn.contains(e.target)) ||
          (el.quitConfirmBubble && el.quitConfirmBubble.contains(e.target));
        if (!inQuit) clearQuitConfirm();
      }
    });

    // ヒントの開閉トグル（開く=se03 / 閉じる=se04）
    el.hintBtn.addEventListener("click", () => {
      const nextOpen = !state.hintOpen;
      if (nextOpen) sfx.modalOpen();
      else sfx.modalClose();
      clearAllConfirmBubbles();
      setHintVisibility(nextOpen);
    });
    el.hintCloseBtn.addEventListener("click", () => {
      sfx.modalClose();
      setHintVisibility(false);
    });

    // 前の問題に戻る / 回答を見る / 回答前未習 / 手書き一括消去・自動判定後の操作
    el.prevQuestionBtn.addEventListener("click", goToPreviousQuestion);
    el.revealBtn.addEventListener("click", revealAnswer);
    el.unlearnedBeforeBtn.addEventListener("click", handleUnlearnedBeforeAnswer);
    el.hwClearAllBtn.addEventListener("click", () => {
      sfx.modalClose();
      clearAllConfirmBubbles();
      state.hwPads.forEach((p) => p.clear());
      // ぜんぶけす後、5秒間書き始めなかったらヒントボタンをふんわり発光させる
      scheduleHintNudge();
    });
    el.btnHwNext.addEventListener("click", advanceAfterHwAuto);
    el.btnHwOverrideCorrect.addEventListener("click", () => overrideHandwritingOutcome("correct"));
    el.btnHwOverrideRetry.addEventListener("click", () => overrideHandwritingOutcome("retry"));
    el.btnHwRewrite.addEventListener("click", rewriteHandwriting);
    el.btnHwUnlearned.addEventListener("click", markHwAutoAsUnlearned);

    // 画面回転・リサイズ時に手書きCanvasを再調整＆スマホ追従オフセット更新＆PC/タブレット幅ならハンバーガーメニューを閉じる
    const handleViewportResize = () => {
      if (window.innerWidth > 680) {
        closeHeaderMenu();
      }
      if (!el.screenPlay.classList.contains("hidden") && !state.answered) {
        state.hwPads.forEach((p) => p.resize());
        syncMobileStickyOffsets();
      }
    };
    window.addEventListener("resize", handleViewportResize);
    window.addEventListener("orientationchange", () => {
      setTimeout(handleViewportResize, 120);
    });
    window.addEventListener("popstate", handlePlayPopState);

    // 回答後3ボタン / 解説確認後の次へ / 途中終了
    el.btnCorrect.addEventListener("click", () => recordOutcome("correct"));
    el.btnRetry.addEventListener("click", () => recordOutcome("retry"));
    el.btnUnlearnedAfter.addEventListener("click", () => recordOutcome("unlearned"));
    el.btnNextAfterUnlearned.addEventListener("click", advanceAfterUnlearned);
    el.quitStudyBtn.addEventListener("click", quitStudyMidway);

    // キーボードショートカット（Escapeでモーダルやメニューを閉じる / Enter・Spaceで開始・回答を見る・かけた！・次へ進む）
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (state.confirmEmptyReveal || state.confirmQuit) {
          clearAllConfirmBubbles();
          return;
        }
        if (el.headerActions && el.headerActions.classList.contains("is-open")) {
          closeHeaderMenu();
          return;
        }
        if (el.hwClearChoiceModal && !el.hwClearChoiceModal.classList.contains("hidden")) {
          closeHwClearChoiceModal();
          return;
        }
        if (el.changelogModal && !el.changelogModal.classList.contains("hidden")) {
          closeChangelogModal();
          return;
        }
        if (el.hwZoomModal && !el.hwZoomModal.classList.contains("hidden")) {
          closeHwZoomModal();
          return;
        }
        if (el.gradeModal && !el.gradeModal.classList.contains("hidden")) {
          closeGradeModal();
          return;
        }
        if (!el.zoomModal.classList.contains("hidden")) {
          closeZoomModal();
          return;
        }
        if (!el.settingsModal.classList.contains("hidden")) {
          closeSettingsModal();
          return;
        }
        if (!el.manageModal.classList.contains("hidden")) {
          closeManageModal();
          return;
        }
      }
      if (e.isComposing || e.repeat) return;
      if (el.hwClearChoiceModal && !el.hwClearChoiceModal.classList.contains("hidden")) return;
      if (el.changelogModal && !el.changelogModal.classList.contains("hidden")) return;
      if (el.hwZoomModal && !el.hwZoomModal.classList.contains("hidden")) return;
      // 設定モーダル内で暗証番号テンキーが開いている時はキーボードの数字・Backspaceでも入力可能
      if (!el.settingsModal.classList.contains("hidden")) {
        const isDigit = /^[0-9]$/.test(e.key);
        const isBack = e.key === "Backspace";
        if (isDigit || isBack) {
          if (changePinFlow.active && el.parentPinChangePanel && !el.parentPinChangePanel.classList.contains("hidden")) {
            e.preventDefault();
            handleChangePinKey(isBack ? "back" : e.key);
            return;
          }
          if (el.parentPinPanel && !el.parentPinPanel.classList.contains("hidden")) {
            e.preventDefault();
            handleGatePinKey(isBack ? "back" : e.key);
            return;
          }
        }
        return;
      }
      if (el.gradeModal && !el.gradeModal.classList.contains("hidden")) return;
      if (!el.manageModal.classList.contains("hidden")) return;
      if (!el.zoomModal.classList.contains("hidden")) return;

      const isTriggerKey = e.key === "Enter" || e.key === " " || e.code === "Space";
      if (!isTriggerKey) return;

      const active = document.activeElement;
      const isInteractive = active && ["BUTTON", "A", "INPUT", "SELECT", "TEXTAREA"].includes(active.tagName);

      // 1. スタート画面：「もんだいを はじめる！」を実行
      if (!el.screenStart.classList.contains("hidden")) {
        if (isInteractive && active !== el.startBtn) return;
        if (!el.startBtn.disabled) {
          e.preventDefault();
          startGame();
        }
        return;
      }

      // 2. プレイ画面：「回答を見る / こたえあわせ」／次へ進む／紙モードの「かけた！」
      if (!el.screenPlay.classList.contains("hidden")) {
        if (state.transitioning || state.hwRecognizing) return;
        const isOtherButton =
          isInteractive &&
          active !== el.revealBtn &&
          active !== el.btnCorrect &&
          active !== el.btnHwNext &&
          active !== el.btnNextAfterUnlearned;
        if (isOtherButton) return;

        if (!state.answered) {
          e.preventDefault();
          revealAnswer();
        } else if (state.unlearnedPreview) {
          e.preventDefault();
          advanceAfterUnlearned();
        } else if (state.hwAutoJudged) {
          e.preventDefault();
          advanceAfterHwAuto();
        } else {
          e.preventDefault();
          recordOutcome("correct");
        }
        return;
      }

      // 3. リザルト画面（全問題終了後）：「ホームへ もどる」でいったんホームへ戻る
      if (!el.screenResult.classList.contains("hidden")) {
        if (Date.now() - state.resultShownAt < 350) return;
        if (isInteractive && active !== el.backTitleBtn) return;

        e.preventDefault();
        sfx.clear();
        switchScreen("start");
      }
    });

    // リザルト最下部の「ホームへもどる」ボタンは se08（問題終了音）を鳴らしてホームへ戻る
    el.backTitleBtn.addEventListener("click", () => {
      sfx.clear();
      switchScreen("start");
    });

    // A4プリント画面のタブ・作成・印刷
    el.printTabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activePrintTab = btn.dataset.printTab;
        sfx.click();
        if (state.activePrintTab === "lookup") {
          state.expandedAnswerNos.clear();
          renderPrintHistory();
        }
        renderPrintTabs();
      });
    });

    el.generatePrintBtn.addEventListener("click", generatePrintableSheet);

    // 印刷ボタンを押した時に初めて問題集Noを登録してからA4印刷する
    el.printQuestionsBtn.addEventListener("click", () => {
      const sheet = registerDraftIfNeeded();
      if (sheet) executePrintSheet(sheet, "questions");
    });

    // 設定モーダル（見本漢字フォント選択・データ保存/復元・スプレッドシート連携・バージョン更新）
    el.settingsBtn.addEventListener("click", () => {
      closeHeaderMenu();
      openSettingsModal();
    });
    el.settingsCloseBtn.addEventListener("click", () => {
      closeSettingsModal();
    });
    el.settingsModal.addEventListener("click", (e) => {
      if (e.target === el.settingsModal) closeSettingsModal();
    });
    if (el.appReloadBtn) {
      el.appReloadBtn.addEventListener("click", () => {
        sfx.click();
        reloadLatestApp();
      });
    }
    if (el.parentGateOpenBtn) {
      el.parentGateOpenBtn.addEventListener("click", () => {
        sfx.click();
        startPinFlow(parentAuth.pinHash ? "unlock" : "setup1");
      });
    }
    if (el.parentPinKeypad) {
      el.parentPinKeypad.querySelectorAll("[data-pin-key]").forEach((btn) => {
        btn.addEventListener("click", () => handleGatePinKey(btn.dataset.pinKey));
      });
    }
    if (el.parentPinCancelBtn) {
      el.parentPinCancelBtn.addEventListener("click", () => {
        sfx.modalClose();
        hidePinPanels();
      });
    }
    if (el.parentPinForgotBtn) {
      el.parentPinForgotBtn.addEventListener("click", () => {
        sfx.click();
        openPinRecoveryPanel();
      });
    }
    if (el.parentRecoveryStartBtn) {
      el.parentRecoveryStartBtn.addEventListener("click", () => {
        startPinRecoveryByEmail();
      });
    }
    if (el.parentRecoveryVerifyCodeBtn) {
      el.parentRecoveryVerifyCodeBtn.addEventListener("click", () => {
        verifyRecoveryCodePrompt();
      });
    }
    if (el.parentRecoveryBackBtn) {
      el.parentRecoveryBackBtn.addEventListener("click", () => {
        sfx.click();
        startPinFlow("unlock");
      });
    }
    if (el.parentPinChangeBtn) {
      el.parentPinChangeBtn.addEventListener("click", () => {
        sfx.click();
        if (el.parentAuthMsg) el.parentAuthMsg.classList.add("hidden");
        startChangePinFlow(parentAuth.pinHash ? "current" : "new1");
      });
    }
    if (el.parentChangeKeypad) {
      el.parentChangeKeypad.querySelectorAll("[data-change-key]").forEach((btn) => {
        btn.addEventListener("click", () => handleChangePinKey(btn.dataset.changeKey));
      });
    }
    if (el.parentChangeCancelBtn) {
      el.parentChangeCancelBtn.addEventListener("click", () => {
        sfx.modalClose();
        closeChangePinPanel();
      });
    }
    if (el.parentEmailSetBtn) {
      el.parentEmailSetBtn.addEventListener("click", () => {
        sfx.click();
        const hint = parentAuth.recoveryEmailMask ? `\n現在の登録：${parentAuth.recoveryEmailMask}` : "";
        const entered = window.prompt(
          `暗証番号を忘れた時の「再設定用メールアドレス」を入力してください。${hint}\n※空にしてOKを押すと登録を解除します。`,
          ""
        );
        if (entered === null) return;
        try {
          const r = setParentRecoveryEmail(entered);
          showSettingsFeedback(
            el.parentAuthMsg,
            r.cleared
              ? "再設定用メールアドレスの登録を解除しました。"
              : `✅ 再設定用メールアドレス（${r.mask}）を登録しました！`,
            false
          );
        } catch (err) {
          showSettingsFeedback(el.parentAuthMsg, err.message || "メールアドレスの形式が正しくありません。", true);
        }
      });
    }
    if (el.parentGateLockBtn) {
      el.parentGateLockBtn.addEventListener("click", () => {
        sfx.modalClose();
        setParentUnlocked(false);
      });
    }
    (el.parentAccToggles || []).forEach((btn) => {
      btn.addEventListener("click", () => {
        const opened = toggleParentAccordion(btn.dataset.parentAccToggle);
        if (opened) sfx.modalOpen();
        else sfx.modalClose();
      });
    });
    if (el.backupExportBtn) el.backupExportBtn.addEventListener("click", () => { sfx.click(); exportBackupFile(); });
    if (el.backupImportBtn) el.backupImportBtn.addEventListener("click", () => { sfx.click(); importBackupFile(); });
    if (el.backupCopyCodeBtn) el.backupCopyCodeBtn.addEventListener("click", () => { sfx.click(); copyBackupCode(); });
    if (el.backupPasteCodeBtn) el.backupPasteCodeBtn.addEventListener("click", () => { sfx.click(); pasteBackupCode(); });
    if (el.sheetAutoToggle) {
      el.sheetAutoToggle.addEventListener("click", () => {
        const nextAuto = !sheetSync.autoSend;
        if (nextAuto) sfx.modalOpen();
        else sfx.modalClose();
        setSheetAutoSend(nextAuto);
      });
    }
    if (el.sheetSetUrlBtn) {
      el.sheetSetUrlBtn.addEventListener("click", () => {
        sfx.click();
        const entered = window.prompt(
          "Google Apps Script で公開したウェブアプリURL（https://script.google.com/.../exec）を入力してください。\n※空にしてOKを押すと連携を解除します。",
          sheetSync.url || ""
        );
        if (entered === null) return;
        try {
          setSheetSyncUrl(entered);
          showSettingsFeedback(
            el.sheetSyncMsg,
            sheetSync.url
              ? "✅ 連携URLを保存しました！「今すぐ記録を送信（テスト）」で動作確認できます。"
              : "スプレッドシート連携を解除しました。",
            false
          );
        } catch (err) {
          showSettingsFeedback(el.sheetSyncMsg, err.message || "URLの形式が正しくありません。", true);
        }
      });
    }
    if (el.sheetSendNowBtn) {
      el.sheetSendNowBtn.addEventListener("click", () => {
        sfx.click();
        sendStudyLogToSheet("test", { courseKey: state.course, sessionSolved: 0, sessionCorrect: 0, sessionSec: 0 }, true);
      });
    }
    if (el.sheetCopyGasBtn) {
      el.sheetCopyGasBtn.addEventListener("click", async () => {
        sfx.click();
        try {
          if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            await navigator.clipboard.writeText(GAS_TEMPLATE_CODE);
            showSettingsFeedback(el.sheetSyncMsg, "📋 スプレッドシート用コードをコピーしました！Apps Script にそのまま貼り付けてください。", false);
          } else {
            window.prompt("下のコードをコピーして Apps Script に貼り付けてください：", GAS_TEMPLATE_CODE);
          }
        } catch (_) {
          window.prompt("下のコードをコピーして Apps Script に貼り付けてください：", GAS_TEMPLATE_CODE);
        }
      });
    }
    // 保護者向け：手書き文字データの最大保存件数＆自動削除期間の設定（既存データが削除される変更は事前警告・保護データは自動削除対象外）
    if (el.hwMaxItemsSelect) {
      el.hwMaxItemsSelect.addEventListener("change", () => {
        const prevMax = hwLogPrefs.maxItems;
        const nextMax = normalizeHwMaxItems(el.hwMaxItemsSelect.value);
        const preview = previewHandwritingPrune(nextMax, hwLogPrefs.retentionDays);
        if (preview.totalRemoved > 0) {
          const protNote = preview.protectedCount > 0 ? `（保護中の ${preview.protectedCount}件はそのまま残ります）` : "";
          const warnMsg = nextMax === 0
            ? `「保存しない」に変更すると、保護されていない手書き記録 ${preview.totalRemoved}件 がすべて削除され、元に戻せません。${protNote}\nこのまま変更してよろしいですか？`
            : `最大保存件数を ${prevMax.toLocaleString()}件 から ${nextMax.toLocaleString()}件 に減らすと、保護されていない古い記録 ${preview.totalRemoved}件 が削除され、元に戻せません。${protNote}\nこのまま変更してよろしいですか？`;
          if (!window.confirm(warnMsg)) {
            sfx.modalClose();
            syncHandwritingPrefsUI();
            showSettingsFeedback(
              el.hwLogSettingsMsg,
              "最大保存件数の変更をキャンセルしました（保存済みの手書き記録はそのまま残っています）。",
              false
            );
            return;
          }
        }
        sfx.click();
        const res = setHandwritingLogPrefs({ maxItems: nextMax });
        const stats = getHandwritingStorageStats();
        const protKeepTxt = stats.protectedCount > 0 ? `・保護中の ${stats.protectedCount}件は保持されています` : "";
        if (stats.maxItems === 0) {
          const extra = res.totalRemoved > 0 ? `（通常の記録 ${res.totalRemoved}件を削除しました${protKeepTxt}）` : (protKeepTxt ? `（保護中の ${stats.protectedCount}件は保持されています）` : "");
          showSettingsFeedback(
            el.hwLogSettingsMsg,
            `✅ 手書き記録を「保存しない」に設定しました${extra}`,
            false
          );
          return;
        }
        const extra = res.totalRemoved > 0 ? `（上限を超えた古い通常記録 ${res.totalRemoved}件を整理しました${protKeepTxt}）` : "";
        showSettingsFeedback(
          el.hwLogSettingsMsg,
          `✅ 最大保存件数を ${stats.maxItems.toLocaleString()}件（目安：${formatByteSize(stats.estimatedMaxBytes)}）に変更しました${extra}`,
          false
        );
      });
    }
    if (el.hwRetentionDaysSelect) {
      el.hwRetentionDaysSelect.addEventListener("change", () => {
        const prevDays = hwLogPrefs.retentionDays;
        const days = normalizeHwRetentionDays(el.hwRetentionDaysSelect.value);
        const isShortened = days > 0 && (prevDays === 0 || days < prevDays);
        if (isShortened) {
          const preview = previewHandwritingPrune(hwLogPrefs.maxItems, days);
          if (preview.removedExpired > 0) {
            const prevLabel = prevDays > 0 ? `${prevDays}日間` : "無期限";
            const protNote = preview.protectedCount > 0 ? `（保護中の ${preview.protectedCount}件はそのまま残ります）` : "";
            const warnMsg = `保存期間を「${prevLabel}」から「${days}日間」に短くすると、期限を過ぎた通常の手書き記録 ${preview.removedExpired}件 が削除され、元に戻せません。${protNote}\nこのまま変更してよろしいですか？`;
            if (!window.confirm(warnMsg)) {
              sfx.modalClose();
              syncHandwritingPrefsUI();
              showSettingsFeedback(
                el.hwLogSettingsMsg,
                "保存期間の変更をキャンセルしました（保存済みの手書き記録はそのまま残っています）。",
                false
              );
              return;
            }
          }
        }
        sfx.click();
        const res = setHandwritingLogPrefs({ retentionDays: days });
        const periodTxt = days > 0 ? `${days}日間（期限経過で自動削除）` : "無期限（期間では削除しない）";
        const extra = res.removedExpired > 0 ? `（期限を過ぎた ${res.removedExpired}件を自動削除しました）` : "";
        showSettingsFeedback(el.hwLogSettingsMsg, `✅ 保存期間を「${periodTxt}」に変更しました${extra}`, false);
      });
    }
    if (el.hwLogPruneBtn) {
      el.hwLogPruneBtn.addEventListener("click", () => {
        sfx.click();
        const res = pruneHandwritingHistory(Date.now(), true);
        syncHandwritingPrefsUI();
        if (el.manageModal && !el.manageModal.classList.contains("hidden")) renderModal();
        showSettingsFeedback(
          el.hwLogSettingsMsg,
          res.totalRemoved > 0
            ? `🧹 古い手書き記録を ${res.totalRemoved}件 整理しました。`
            : "期限切れ・上限超過の通常記録はありませんでした。",
          false
        );
      });
    }
    if (el.hwLogClearAllBtn) {
      el.hwLogClearAllBtn.addEventListener("click", () => {
        openHwClearChoiceModal(el.hwLogSettingsMsg);
      });
    }

    // 手書き記録の一括削除3択モーダル
    if (el.hwClearChoiceCloseBtn) {
      el.hwClearChoiceCloseBtn.addEventListener("click", () => closeHwClearChoiceModal());
    }
    if (el.hwClearChoiceCancelBtn) {
      el.hwClearChoiceCancelBtn.addEventListener("click", () => closeHwClearChoiceModal());
    }
    if (el.hwClearChoiceModal) {
      el.hwClearChoiceModal.addEventListener("click", (e) => {
        if (e.target === el.hwClearChoiceModal) closeHwClearChoiceModal();
      });
    }
    if (el.hwClearKeepProtectedBtn) {
      el.hwClearKeepProtectedBtn.addEventListener("click", () => {
        const feedbackEl = state.hwClearChoiceFeedbackEl || el.hwLogSettingsMsg;
        const r = clearHandwritingHistory({ keepProtected: true });
        closeHwClearChoiceModal({ silent: true });
        sfx.click();
        if (feedbackEl) {
          showSettingsFeedback(
            feedbackEl,
            `🔒 保護中の ${r.remainingProtected}件を残し、通常の手書き記録 ${r.removedCount}件を削除しました。`,
            false
          );
        }
      });
    }
    if (el.hwClearIncludeProtectedBtn) {
      el.hwClearIncludeProtectedBtn.addEventListener("click", () => {
        const feedbackEl = state.hwClearChoiceFeedbackEl || el.hwLogSettingsMsg;
        const r = clearHandwritingHistory({ keepProtected: false });
        closeHwClearChoiceModal({ silent: true });
        sfx.click();
        if (feedbackEl) {
          showSettingsFeedback(
            feedbackEl,
            `🗑️ 保護データを含め、手書き文字データ全 ${r.removedCount}件を削除しました。`,
            false
          );
        }
      });
    }

    // バージョンクリックでアップデート履歴モーダルを開く
    if (el.appVersionTop) {
      el.appVersionTop.addEventListener("click", () => {
        closeHeaderMenu();
        openChangelogModal();
      });
    }
    if (el.appVersionSettings) {
      el.appVersionSettings.addEventListener("click", () => {
        openChangelogModal();
      });
    }
    if (el.changelogCloseBtn) {
      el.changelogCloseBtn.addEventListener("click", () => {
        closeChangelogModal();
      });
    }
    if (el.changelogModal) {
      el.changelogModal.addEventListener("click", (e) => {
        if (e.target === el.changelogModal) closeChangelogModal();
      });
    }
    if (el.changelogReloadBtn) {
      el.changelogReloadBtn.addEventListener("click", () => {
        sfx.click();
        reloadLatestApp();
      });
    }

    // 手書き結果拡大モーダル
    if (el.hwZoomCloseBtn) {
      el.hwZoomCloseBtn.addEventListener("click", () => {
        closeHwZoomModal();
      });
    }
    if (el.hwZoomModal) {
      el.hwZoomModal.addEventListener("click", (e) => {
        if (e.target === el.hwZoomModal) closeHwZoomModal();
      });
    }
    if (el.hwZoomPracticeBtn) {
      el.hwZoomPracticeBtn.addEventListener("click", () => {
        const entry = state.zoomHwEntrySnapshot;
        if (!entry) return;
        const qId = entry.questionId;
        const fromManage = el.manageModal && !el.manageModal.classList.contains("hidden");
        closeHwZoomModal({ silent: true });
        if (fromManage) {
          practiceSingleQuestion(qId);
        } else {
          const q = QUESTION_MAP.get(qId);
          if (q) startGame([q], formatForGrade("{漢字|かんじ}を{練習|れんしゅう}"), { isPractice: true });
        }
      });
    }
    if (el.hwZoomProtectBtn) {
      el.hwZoomProtectBtn.addEventListener("click", () => {
        if (!state.zoomHwEntryId) return;
        toggleHandwritingProtected(state.zoomHwEntryId);
      });
    }
    if (el.hwZoomDeleteBtn) {
      el.hwZoomDeleteBtn.addEventListener("click", () => {
        if (!state.zoomHwEntryId) return;
        confirmAndDeleteHandwritingEntry(state.zoomHwEntryId);
      });
    }

    // 漢字拡大モーダル
    el.zoomCloseBtn.addEventListener("click", () => {
      closeZoomModal();
    });
    el.zoomModal.addEventListener("click", (e) => {
      if (e.target === el.zoomModal) closeZoomModal();
    });
    el.zoomWeakBtn.addEventListener("click", () => {
      if (!state.zoomQuestionId) return;
      const nowWeak = toggleWeakMarkForQuestion(state.zoomQuestionId);
      if (nowWeak) sfx.retry();
      else sfx.click();
      updateZoomWeakButton();
      renderPrintHistory();
    });

    // 図鑑・管理モーダル
    el.manageBtn.addEventListener("click", () => {
      closeHeaderMenu();
      openManageModal("pokedex");
    });
    el.modalCloseBtn.addEventListener("click", () => {
      closeManageModal();
    });
    el.manageModal.addEventListener("click", (e) => {
      if (e.target === el.manageModal) closeManageModal();
    });
    el.tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeModalTab = btn.dataset.tab;
        sfx.click();
        renderModal();
      });
    });
    el.restoreUnlearnedAllBtn.addEventListener("click", () => {
      const activeIds = getActiveGradePack().questionIdSet;
      Array.from(progress.unlearnedIds).forEach((id) => {
        if (activeIds.has(id)) progress.unlearnedIds.delete(id);
      });
      saveProgress();
      sfx.click();
      renderModal();
      updateStartDashboard();
    });
    if (el.resetStudyTimeBtn) {
      el.resetStudyTimeBtn.addEventListener("click", () => {
        if (!window.confirm("これまでの学習時間・問題数の記録（日別・時間帯・コース別）をすべてリセットしますか？")) {
          return;
        }
        resetStudyLogData();
        sfx.click();
        syncHandwritingPrefsUI();
        if (el.manageModal && !el.manageModal.classList.contains("hidden")) renderModal();
        updateStartDashboard();
        showSettingsFeedback(el.parentResetMsg, "✅ 学習時間・問題数の記録をリセットしました。", false);
      });
    }
    if (el.resetMistakesBtn) {
      el.resetMistakesBtn.addEventListener("click", () => {
        openHwClearChoiceModal(el.parentResetMsg);
      });
    }
    if (el.resetAllBtn) {
      el.resetAllBtn.addEventListener("click", () => {
        if (!window.confirm("クリア済み・にがて（にがて度・過去履歴含む）・手書き記録・コンボ記録・まだ習っていないかもの記録をすべてリセットして、全学年の問題集を最初からやり直しますか？")) {
          return;
        }
        progress.solvedIds.clear();
        progress.reviewIds.clear();
        progress.pastReviewIds.clear();
        progress.unlearnedIds.clear();
        progress.kanjiWeakness = {};
        saveProgress();
        resetComboStore();
        handwritingHistory = [];
        saveHandwritingHistory();
        syncHandwritingPrefsUI();
        sfx.click();
        if (el.manageModal && !el.manageModal.classList.contains("hidden")) renderModal();
        updateStartDashboard();
        showSettingsFeedback(el.parentResetMsg, "✅ 図鑑・進捗・コンボの記録をすべてリセットしました。", false);
      });
    }
  }

  // 初期化
  function init() {
    loadStorage();
    applyKanjiFont();
    applyGradeTexts();
    syncSoundUI();
    syncModeUI();
    syncSheetSyncUI();
    syncHandwritingPrefsUI();
    syncParentAuthUI();
    initPwaSupport();
    bindEvents();
    updateStartDashboard();
    // オンライン共通5書体（Klee One / Yuji Syuku / Yomogi / Yusei Magic / BIZ UDPGothic）の読み込み＆自動中央揃えキャリブレーション
    ensureKanjiFontsLoaded();
    if (document.fonts && typeof document.fonts.addEventListener === "function") {
      try {
        document.fonts.addEventListener("loadingdone", () => {
          if (calibrateAllKanjiFonts({ force: true })) {
            applyKanjiFont();
            if (el.settingsModal && !el.settingsModal.classList.contains("hidden")) {
              renderFontOptions();
            }
          }
        });
      } catch (_) {}
    }
  }

  // 学年切替＆問題集パック公開API
  window.KANJI_QUEST_GRADE_API = {
    setStudyGrade,
    formatForGrade,
    getKanjiGrade,
    getStudyGrade: () => state.studyGrade,
    getActivePack: getActiveGradePack,
    getAvailableGrades: () => getAvailableGradePacks().map((p) => p.grade),
    getGradePack: (g) => GRADE_PACKS[g] || null
  };

  // 学習時間・といた問題数記録・集計API
  window.KANJI_QUEST_STUDY_API = {
    addStudySeconds,
    recordStudySolved,
    getStudySummary,
    getStudyLog: () => studyLog,
    formatStudyDuration,
    flushStudyTime,
    tickStudyTime,
    resetStudyLogData
  };

  // 永続連続コンボ記録＆過去30問重複抑止API
  window.KANJI_QUEST_COMBO_API = {
    getState: () => ({
      currentCombo: comboStore.currentCombo,
      bestCombo: comboStore.bestCombo,
      recentKanji: comboStore.recentKanji.slice(),
      lastComboSuppressed: state.lastComboSuppressed,
      windowSize: COMBO_RECENT_WINDOW
    }),
    isInRecentWindow: isKanjiInRecentComboWindow,
    reset: () => {
      resetComboStore();
      updateStartDashboard();
    },
    startCustomGameForTest: (qIds, label, opts) => {
      const deck = (qIds || []).map((id) => QUESTION_MAP.get(id)).filter(Boolean);
      if (deck.length > 0) startGame(deck, label, opts);
    }
  };

  // バックアップ・引き継ぎAPI
  window.KANJI_QUEST_BACKUP_API = {
    buildBackupPayload,
    applyBackupPayload,
    encodeTransferCode,
    decodeTransferCode
  };

  // Googleスプレッドシート連携API
  window.KANJI_QUEST_SYNC_API = {
    getSheetSyncConfig: () => ({ ...sheetSync }),
    setSheetSyncUrl,
    setSheetAutoSend,
    buildSheetPayload,
    sendStudyLogToSheet,
    GAS_TEMPLATE_CODE
  };

  // 保護者認証（4桁暗証番号・再設定用メール）公開API
  window.KANJI_QUEST_PARENT_API = {
    isUnlocked: () => state.parentUnlocked,
    unlock: () => setParentUnlocked(true),
    lock: () => setParentUnlocked(false),
    toggleSection: toggleParentAccordion,
    collapseAllSections: collapseAllParentAccordions,
    scrollToElement: scrollSettingsToElement,
    hasPin: () => Boolean(parentAuth.pinHash),
    hasRecoveryEmail: () => Boolean(parentAuth.recoveryEmailHash),
    getRecoveryEmailMask: () => parentAuth.recoveryEmailMask,
    verifyPin: (pin) => Boolean(parentAuth.pinHash && hashPin(pin) === parentAuth.pinHash),
    setPinForTest: (pin) => {
      parentAuth.pinHash = pin ? hashPin(pin) : "";
      saveParentAuth();
      syncParentAuthUI();
    },
    setRecoveryEmail: setParentRecoveryEmail,
    verifyRecoveryEmail: (email) => Boolean(parentAuth.recoveryEmailHash && hashEmail(email) === parentAuth.recoveryEmailHash),
    getPendingResetCode: () => pinFlow.pendingCode,
    clearAuthForTest: () => {
      parentAuth.pinHash = "";
      parentAuth.recoveryEmailHash = "";
      parentAuth.recoveryEmailMask = "";
      pinFlow.failCount = 0;
      pinFlow.lockUntilMs = 0;
      pinFlow.pendingCode = "";
      saveParentAuth();
      syncParentAuthUI();
    }
  };

  // 間違い・全手書き筆跡＆過去のにがて復習 公開API
  window.KANJI_QUEST_MISTAKE_API = {
    getMistakeHistory: () => handwritingHistory.filter((e) => e.outcome === "retry"),
    getAllHandwritingHistory: () => handwritingHistory.slice(),
    getPastReviewIds: () => Array.from(progress.pastReviewIds),
    getAvailableQuestions,
    compressStrokesForLog,
    renderCompactInkSvg
  };

  window.KANJI_QUEST_HW_LOG_API = {
    getAllHistory: () => handwritingHistory.slice(),
    getMistakeHistory: () => handwritingHistory.filter((e) => e.outcome === "retry"),
    getCorrectHistory: () => handwritingHistory.filter((e) => e.outcome === "correct"),
    getRecentForQuestion: getRecentHandwritingForQuestion,
    deleteEntry: removeHandwritingEntry,
    toggleProtected: toggleHandwritingProtected,
    setProtected: setHandwritingEntryProtected,
    getProtectedCount: getProtectedHandwritingCount,
    clearHistory: clearHandwritingHistory,
    openClearChoice: openHwClearChoiceModal,
    closeClearChoice: closeHwClearChoiceModal,
    openZoom: openHwZoomModal,
    closeZoom: closeHwZoomModal,
    getPrefs: () => ({ ...hwLogPrefs }),
    setPrefs: setHandwritingLogPrefs,
    getStorageStats: getHandwritingStorageStats,
    previewPrune: previewHandwritingPrune,
    allowedMaxItems: HW_LOG_ALLOWED_MAX.slice(),
    pruneHistory: pruneHandwritingHistory,
    recordEntryForTest: (qId, outcome, hwItems, customNowMs, strokeWarn) => {
      const q = QUESTION_MAP.get(qId);
      return q ? recordHandwritingEntry(q, "handwriting", hwItems, outcome, Boolean(strokeWarn), customNowMs) : null;
    }
  };

  // バージョン情報＆ナビゲーション保護公開API
  window.KANJI_QUEST_VERSION = {
    version: APP_VERSION,
    updatedAt: APP_UPDATED_AT,
    changelog: APP_CHANGELOG,
    openChangelog: openChangelogModal,
    closeChangelog: closeChangelogModal,
    syncMobileStickyOffsets,
    handlePlayPopState,
    isPlayHistoryGuardPushed: () => state.playHistoryGuardPushed
  };

  // サウンド公開API（se01〜se08＆紙の筆記音の検証・独立ON/OFF・5段階音量調整）
  window.KANJI_QUEST_SOUND_API = {
    baseGain: SFX_BASE_GAIN,
    volumeMin: VOLUME_LEVEL_MIN,
    volumeMax: VOLUME_LEVEL_MAX,
    volumeScales: VOLUME_LEVEL_SCALES.slice(),
    calcLoudnessGain,
    getState: () => ({
      sfxEnabled: state.soundEnabled,
      sfxVolumeLevel: state.sfxVolumeLevel,
      sfxVolumeScale: getVolumeScale(state.sfxVolumeLevel),
      pencilEnabled: state.pencilSoundEnabled,
      pencilVolumeLevel: state.pencilVolumeLevel,
      pencilVolumeScale: getVolumeScale(state.pencilVolumeLevel)
    }),
    setSfxEnabled,
    setSfxVolume: setSfxVolumeLevel,
    setPencilEnabled: setPencilSoundEnabled,
    setPencilVolume: setPencilVolumeLevel,
    playSe: (code, arg) => {
      if (typeof sfx[code] === "function") sfx[code](arg);
    },
    pencil: {
      start: pencilSfx.start,
      move: pencilSfx.move,
      preview: pencilSfx.preview,
      stop: pencilSfx.stop,
      getState: pencilSfx.getState
    },
    rules: {
      se01: "ホームなど画面全体が変わる時（ポピピ↑）",
      se02: "ボタン押下時（se03を適用：ポピ↑）",
      se03: "ウィンドウ開く・トグルON・ボタン押下時（ポピ↑）",
      se04: "ウィンドウ閉じる・トグルOFF・もどす/けすボタン（ピポ↓）",
      se05: "問題をはじめるスタート音（ポポピパ↑）",
      se06: "正解音（ピロリン）",
      se07: "不正解音（ペ↑ポポ↓）",
      se08: "問題終了音・途中終了含む（ピポパポ）"
    }
  };

  // フォント公開API（共通UIフォント・オンライン共通5書体・自動中央揃え＆同サイズキャリブレーション・旧ID移行検証用）
  window.KANJI_QUEST_FONT_API = {
    uiFont: UI_FONT_FAMILY,
    getFonts: () => KANJI_FONTS.map((f) => ({ ...f })),
    getCurrentFontId: () => state.kanjiFontId,
    normalizeKanjiFontId,
    measureKanjiFontMetrics,
    calibrateAllKanjiFonts,
    ensureKanjiFontsLoaded,
    getCalibratedMetrics: (id) => (fontMetricsCache.has(id) ? { ...fontMetricsCache.get(id) } : null),
    clearCalibratedMetrics: () => fontMetricsCache.clear(),
    resolveFontOffsetY,
    resolveFontScale,
    resolveFontTracking,
    applyKanjiFont
  };

  init();
})();
