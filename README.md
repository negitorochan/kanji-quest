# 漢字クエスト（小1〜小6 全1,026字・2,120問 マスターの道）

書いておぼえる小学生向け（小1 全80字・200問／小2 全160字・320問／小3 全200字・400問／小4 全202字・400問／小5 全193字・400問／小6 全191字・400問：計1,026字・2,120問完全網羅）の漢字・熟語学習 Web アプリ（PWA対応・オフライン動作対応）。

## 主な機能
- **Google ログイン＆クラウド自動同期（Cloud Run 版）**: 設定の「🔒 保護者」タブ（暗証番号解除後）から Google アカウントでログインすると、学習進捗・にがて漢字・スタンプ・なぞり記録・設定・保護済み＆直近の手書き記録を Firestore へ自動保存・同期。ヘッダーには同期状態を表示専用ラベルで表示し、複数端末の差分は保護者解除後に競合解消モーダル（「おすすめ：両方あわせる」・クラウド優先・この端末優先）で統合可能（自由練習ギャラリーは端末ローカル保存を維持）
- **なぞり練習＆全画面リアル自由練習モード**: 自分で選ぶ・ランダム出題・にがて漢字での一致率（％）採点とKanjiVG（CC BY-SA 3.0）準拠の小1〜小6全1,026字書き順ガイド＆アニメ・画数不足警告。自由練習は背景選択→全画面6種シーン（習字・掛け軸・A4横デスク・チョーク専用黒板・画用紙・シンプル）＋左下丸型もどす/やりなおす＋最大30件ギャラリー＆PNG保存（スマホ軽量化のため自由練習は単色パレットのみ）
- **読みクイズモード（4択・50音パネル入力）**: 小1〜小6の全2,120問データを活用した音訓シャッフル＆難関4択（2段階こたえあわせ・低学年音訓辞書完備）および左上配列の50音パネル入力（大型濁点・半濁点対応）、モード別テーマカラー、専用進捗＆にがて復習・学習分析・コンボ連動
- **ホーム画面3層ダッシュボード**: 学習達成度に応じた11段階の「ランク」プレート、連続学習日数・5問目標ドット・コンボ＆今日/トータル学習時間、学習モードタブ、下部筆設定ドックを搭載
- **手書き入力モード（iPad・Apple Pencil・iPhone・マウス）**: ペン／毛筆（筆）、筆の色8種（明るい虹色含む）、8種のリアルタイムエフェクト＆優先効果音、オンライン＋オフライン自動認識、小学校教育漢字 全1,026字の標準画数辞書による画数違い「△」注意表示
- **紙とえんぴつモード / A4プリント問題集モード**: 問題集No付きA4印刷・答えチェック・苦手マーク連動
- **漢字図鑑・手書きSVG記録＆学習分析グラフ**: 単語例・ピンポイント練習・手書き拡大比較＆保護・日別/時間帯/コース別の学習時間（秒数まで表示）＆問題数グラフ・永続連続コンボ
- **オンライン共通フォント＆サウンド**: 通常UI「Noto Sans JP」＋見本5書体（Klee One / Yuji Syuku / Yomogi / Yusei Magic / BIZ UDPGothic・自動中央揃え＆同サイズ調整）、効果音＆筆音の独立ON/OFF・5段階音量調整
- **学年別漢字自動変換＆保護者向け機能**: 学習中レベルの1学年下までの漢字へUI表記を自動調整、4桁暗証番号ロック、引き継ぎコード

## ファイル構成（`v2.12.1`）
- `index.html` / `sw.js` / `manifest.webmanifest`
- `css/`（機能別6ファイル：`base.css`, `home.css`, `play.css`, `modals.css`, `print.css`, `tracing.css`）
- `questions_g1.js` 〜 `questions_g6.js`（全6学年統一フォーマット問題データ・全1,026字・2,120問）
- `handwriting.js`（ハイブリッド手書き認識＆全1,026字画数辞書＆ペン/毛筆/チョーク/エフェクト）
- `js/`（機能別19モジュール：`config.js`, `analytics.js`, `fonts.js`, `sound.js`, `storage.js`, `parent.js`, `play.js`, `reading_quiz.js`, `print.js`, `pokedex.js`, `stroke_order_g1.js` 〜 `stroke_order_g6.js`, `tracing.js`, `app.js`, `cloud_sync.js`）
- Cloud Run / Firebase 構成ファイル：`server.mjs`, `firebase-applet-config.json`, `firestore.rules`, `firebase-blueprint.json`, `.firebaserc`, `.gcloudignore`
- `scripts/`（`build-preview.mjs`：単一HTMLプレビュー自動ビルド、`publish.mjs`：Git Commit & Push＋Cloud Run 自動デプロイ統合）

## デプロイ構成
- **Cloudflare Workers Static Assets + GitHub**: GitHub への Push 時に Cloudflare Workers Builds が `npm run deploy`（`npm run build && npx cf deploy dist`）を実行します（`firebase-applet-config.json` は `dist/` に含めないため Cloudflare 静的版は従来通り動作）。
- **Google Cloud Run + Firebase Auth / Firestore**: `server.mjs`（依存ゼロの Node.js 22 サーバー）から配信（公開URL：`https://kanji-quest.cloud.run`）。`X-Robots-Tag: noindex, nofollow` 維持と `/__/auth/*`・`/__/firebase/init.json` リバースプロキシを備え、Google ログイン時の認証ドメインも `kanji-quest.cloud.run` に統一しています。`node scripts/publish.mjs` 実行で GitHub Push とあわせて Cloud Run へ自動デプロイできます（`--cloudrun-only` / `npm run deploy:cloudrun` で Cloud Run のみ、`--skip-cloudrun` で GitHub Push のみ実行可能）。
- 家族限定フェーズでは `robots.txt` と `_headers` / `server.mjs`（`X-Robots-Tag: noindex, nofollow`）で検索エンジン非掲載としています。

## クレジット
- 書き順データ（小1〜小6 全1,026字）：[KanjiVG](https://kanjivg.tagaini.net/)（Copyright (C) 2009-2013 Ulrich Apel / CC BY-SA 3.0）
