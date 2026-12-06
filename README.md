# 漢字クエスト（小4・小5・小6漢字 マスターの道）

書いておぼえる小学生向け（小4 全202字・小5 全193字・小6 全191字／計586字・1,200問）の漢字・熟語学習 Web アプリ（PWA対応・オフライン動作対応）。

## 主な機能
- **手書き入力モード（iPad・Apple Pencil・iPhone・マウス）**: オンライン＋オフライン自動認識、小学校教育漢字 全1,026字の標準画数辞書による画数違い「△」注意表示
- **紙とえんぴつモード / A4プリント問題集モード**: 問題集No付きA4印刷・答えチェック・苦手マーク連動
- **漢字図鑑・手書きSVG記録＆学習分析グラフ**: 単語例・ピンポイント練習・手書き拡大比較＆保護・日別/時間帯/コース別の学習時間（秒数まで表示）＆問題数グラフ・永続連続コンボ
- **オンライン共通フォント＆サウンド**: 通常UI「Noto Sans JP」＋見本5書体（Klee One / Yuji Syuku / Yomogi / Yusei Magic / BIZ UDPGothic・自動中央揃え＆同サイズ調整）、効果音＆筆音の独立ON/OFF・5段階音量調整
- **学年別漢字自動変換＆保護者向け機能**: 学習中レベルの1学年下までの漢字へUI表記を自動調整、4桁暗証番号ロック、バックアップ書き出し/復元＆引き継ぎコード、Googleスプレッドシート連携

## ファイル構成（`v2.5.2`）
- `index.html` / `styles.css` / `sw.js` / `manifest.webmanifest`
- `questions_g4.js` / `questions_g5.js` / `questions_g6.js`（学年別統一フォーマット問題データ）
- `handwriting.js`（ハイブリッド手書き認識＆全1,026字画数辞書）
- `js/`（機能別9モジュール：`config.js`, `fonts.js`, `sound.js`, `storage.js`, `parent.js`, `play.js`, `print.js`, `pokedex.js`, `app.js`）
- `scripts/build-preview.mjs`（`npm run build:preview` で単一HTMLプレビュー版を自動結合生成）

## デプロイ構成（Cloudflare Workers Static Assets + GitHub）
- GitHub への Push 時に Cloudflare Workers Builds が `npm run deploy`（`npm run build && npx cf deploy dist`）を実行します。
- 家族限定フェーズでは `robots.txt` と `_headers`（`X-Robots-Tag: noindex, nofollow`）で検索エンジン非掲載としています。
