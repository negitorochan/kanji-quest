# 漢字クエスト（小1〜小6 全1,026字・2,120問 マスターの道）

書いておぼえる小学生向け（小1 全80字・200問／小2 全160字・320問／小3 全200字・400問／小4 全202字・400問／小5 全193字・400問／小6 全191字・400問：計1,026字・2,120問完全網羅）の漢字・熟語学習 Web アプリ（PWA対応・オフライン動作対応）。

## 主な機能
- **読みクイズモード（4択・50音パネル入力）**: 小1〜小6の全2,120問データを活用した音訓シャッフル＆難関4択（2段階こたえあわせ・低学年音訓辞書完備）および左上配列の50音パネル入力（大型濁点・半濁点対応）、モード別テーマカラー、専用進捗＆にがて復習・学習分析・コンボ連動
- **ホーム画面3層ダッシュボード**: 学習サマリー（達成率％・連続学習日数・5問目標ドット・コンボ＆今日/トータル学習時間）、学習モードタブ、漢字ずかん・問題集印刷へのナビゲーションを搭載
- **手書き入力モード（iPad・Apple Pencil・iPhone・マウス）**: オンライン＋オフライン自動認識、小学校教育漢字 全1,026字の標準画数辞書による画数違い「△」注意表示
- **紙とえんぴつモード / A4プリント問題集モード**: 問題集No付きA4印刷・答えチェック・苦手マーク連動
- **漢字図鑑・手書きSVG記録＆学習分析グラフ**: 単語例・ピンポイント練習・手書き拡大比較＆保護・日別/時間帯/コース別の学習時間（秒数まで表示）＆問題数グラフ・永続連続コンボ
- **オンライン共通フォント＆サウンド**: 通常UI「Noto Sans JP」＋見本5書体（Klee One / Yuji Syuku / Yomogi / Yusei Magic / BIZ UDPGothic・自動中央揃え＆同サイズ調整）、効果音＆筆音の独立ON/OFF・5段階音量調整
- **学年別漢字自動変換＆保護者向け機能**: 学習中レベルの1学年下までの漢字へUI表記を自動調整、4桁暗証番号ロック、バックアップ書き出し/復元＆引き継ぎコード、Googleスプレッドシート連携

## ファイル構成（`v2.8.0`）
- `index.html` / `sw.js` / `manifest.webmanifest`
- `css/`（機能別5ファイル：`base.css`, `home.css`, `play.css`, `modals.css`, `print.css`）
- `questions_g1.js` 〜 `questions_g6.js`（全6学年統一フォーマット問題データ・全1,026字・2,120問）
- `handwriting.js`（ハイブリッド手書き認識＆全1,026字画数辞書）
- `js/`（機能別10モジュール：`config.js`, `fonts.js`, `sound.js`, `storage.js`, `parent.js`, `play.js`, `reading_quiz.js`, `print.js`, `pokedex.js`, `app.js`）
- `scripts/`（`build-preview.mjs`：単一HTMLプレビュー自動ビルド、`publish.mjs`：Git Commit & Push 支援）

## デプロイ構成（Cloudflare Workers Static Assets + GitHub）
- GitHub への Push 時に Cloudflare Workers Builds が `npm run deploy`（`npm run build && npx cf deploy dist`）を実行します。
- 家族限定フェーズでは `robots.txt` と `_headers`（`X-Robots-Tag: noindex, nofollow`）で検索エンジン非掲載としています。

## クレジット
- 書き順データ（小1全80字）：[KanjiVG](https://kanjivg.tagaini.net/)（Copyright (C) 2009-2013 Ulrich Apel / CC BY-SA 3.0）
