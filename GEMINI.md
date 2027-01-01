# 漢字クエスト 開発ガイド（GEMINI.md）

このリポジトリで作業するエージェント（リモート Linux 環境・ローカル環境を問わず）は、以下のルールと設計方針を常に遵守してください。

---

## 1. プロジェクト概要
- **アプリ名**：漢字クエスト（小学生向け・全6学年 1,026字 / 2,120問完全網羅）
  - 小1：80字・200問 / 小2：160字・320問 / 小3：200字・400問
  - 小4：202字・400問 / 小5：193字・400問 / 小6：191字・400問
- **構成**：依存パッケージゼロの Vanilla HTML / CSS / JavaScript 製 PWA（オフライン動作対応）＋ Google Cloud Run / Firebase（Google ログイン＆Firestore 自動同期）。
- **公開フェーズ**：家族限定・非公開フェーズ。検索エンジン非掲載（`noindex, nofollow`）を必ず維持します。
- **対象端末**：iPad（第8世代の画面サイズで縦スクロールが出ないレイアウト基準）、iPhone、PC（マウス・タッチ・Apple Pencil 対応）。

---

## 2. 作業進行・コミュニケーション・安全ルール
- **言語**：回答・成果物・コードコメントはすべて**丁寧な日本語**で簡潔に記述します。
- **確認タイミング**：意図が曖昧な仕様や破壊的変更は推測せず、事前に確認を取ります。明示的な指示があるまでは、`robots.txt`・`_headers`・`server.mjs` の `noindex, nofollow` 設定を解除しません。
- **変更範囲の厳守**：依頼内容に関係ない既存ファイルや `backup_*` ディレクトリは変更・削除しません。
- **一時ファイルの扱い**：検証用スクリプトや一時データはワークスペース外（スクラッチ領域など）に置き、リポジトリ内に `dist/` や一時ファイルを残しません。
- **機密情報の禁止**：API キー・パスワード・トークン・メールアドレス・個人情報などの機密情報をコード・ドキュメント・コミットメッセージに記載しないでください。
- **Commit & Push 運用**：明示的な自動公開指示がない限り、勝手に Force Push や本番環境破壊操作を行いません（リモート環境では通常の `git` で PR または指定ブランチへ反映し、ローカル環境限定の `publish.bat` / `scripts/publish.mjs` とは運用を使い分けます）。

---

## 3. アプリ設計・UI/UX 方針
- **アプリタイトル**：`漢字クエスト` に統一します（副題の「小4漢字マスターの道」等は付けません）。
- **静的入力欄の禁止**：アプリ本体 HTML に静的 `<input>` / `<textarea>` を配置しません（ソフトウェアキーボードの誤起動やプレビュー自己検証エラーを防ぐため）。50音パネル入力などは `role="textbox"` の `<div>` 等で実装します。
- **ホーム・モード構成**：
  - 3モード別テーマカラー（漢字を書く：緑／読みクイズ：オレンジ／なぞり練習：青）。
  - 1回の問題数のデフォルトは **5問**。
  - ホーム左上は学習達成度に応じた11段階の **「ランク」** プレート（中央揃え。「称」は中学漢字のため使用しません）。
  - 下部に筆設定ドック（フォント・筆タイプ・筆エフェクト・効果音の個別ポップアップ）を配置します。
  - 設定モーダルはタブ切替でウィンドウサイズ固定・タブ縦スクロールなし、フォントタブは見本を固定表示します。
  - 学習タイマーはタブ非アクティブ・別ウィンドウ切替時に一時停止し、なぞり練習も学習時間にカウントします。
- **図鑑・なぞり練習・自由練習**：
  - 漢字図鑑は「書く・よみ・なぞり・すべて」の4モードタブ（`すべて` は一番右）。開く時は選択中モードに応じたタブを開き、詳細パネルもモード別に表示します。
  - 図鑑の「クリアずみ」手書き画像は問題IDと期待漢字の一致ガードを維持します。
  - なぞり練習のお手本は教科書体（Klee One）固定、ON/OFF 切替式（OFF 時は書き順ヒントも連動 OFF、「できた！」押下時は一時 OFF）。書き順番号は最前面表示・書き終わった画は自動消去・画数不足時は警告し、「つぎの1字」は未クリア字から優先選出します。
  - 自由練習は「背景選択 → 全画面キャンバス」の2ステップ構成。ハンコ機能は廃止済み。背景ごとのアスペクト比とデフォルト筆設定を維持し、黒板はチョーク専用（粉落下エフェクト）、画用紙はクレヨン対応。離脱時・全部けす時は確認モーダルを表示し、作品名は50音パネルで入力、作品ギャラリーは端末ローカル保存を維持します（最大30件）。
- **フォント・筆・エフェクト・音声**：
  - UI 通常書体は `Noto Sans JP`、見本は5書体（Klee One / Yuji Syuku / Yomogi / Yusei Magic / BIZ UDPGothic）。
  - 手書きはペン・毛筆（筆）・チョーク／クレヨン、本編の筆の色8種（明るい虹色含む。**自由練習モードではスマホ軽量化のため虹色は廃止し単色のみ**）、リアルタイムエフェクト（なし・火花・キラキラ・燃える・氷・蝶・マシンガン・煙・チョーク）に対応します。
  - **エフェクト選択時は手書き中の効果音はエフェクト音を優先**します。
- **クラウド同期＆保護者向け機能**：
  - ヘッダーの同期ラベルは**表示専用**（`<span>`・`is-readonly`・クリック不可）とします。
  - ログイン・ログアウト・手動同期・競合解消の操作は、設定の **「🔒 保護者」タブ（4桁暗証番号解除後）からのみ** 行えるようにします。
  - 廃止済み機能（復活させないこと）：保護者画面の「ロックするボタン」「ファイルに保存／復元」「スプレッドシート連携」「再設定用メールアドレス機能（登録時プロンプト・管理UI）」。
- **アプリアイコン**：右下のオレンジ色のバッジは削除済みです。`index.html` の `icons/icon.svg`・`icons/icon-192.png`・`icons/apple-touch-icon.png` には `?v=` クエリを**付けません**（`scripts/build-preview.mjs` の Base64 埋め込み置換を保護するため）。

---

## 4. コンテンツ品質ルール（問題集・書き順・読みクイズ）
- **対象漢字**：回答漢字は当該学年までの教育漢字のみで構成します。
- **1学年下ルール**：例文（`before` / `after`）とヒント（`hint`）は「1学年下までの漢字」のみ使用します（小1は漢字ゼロ＝ひらがな・カタカナのみ、小2は小1漢字のみ、小3は小1〜小2漢字のみ）。UI表記も `formatForGrade` / `data-grade-tpl` で学年別に調整します。
- **ネタバレ禁止・現代的な語彙**：例文・ヒントに答えの漢字を含めません。現代で日常的に使われない難読熟語は避け、身近な生活シーンを優先します。
- **画数辞書・書き順データ**：ヒント内の画数表記は `handwriting.js` の標準画数辞書と全問一致させます。小1〜小6全1,026字の書き順データは **KanjiVG（CC BY-SA 3.0・文部科学省『筆順指導の手びき』準拠）** を採用しており、クレジット表記（アップデート履歴モーダル内・`README.md`）を必ず維持します。
- **読みクイズ4択**：音訓シャッフルや類義語を使う際、**正答として成り立つ別読み（例：「山」に対する「さん」等）が誤答選択肢に混ざらないよう**注意し、低学年の難易度が過剰にならないようにします。

---

## 5. ファイル構成・バージョン＆スキーマ同期ルール
### 主な構成
- `index.html` / `sw.js` / `manifest.webmanifest` / `robots.txt` / `_headers`
- `css/`：`base.css`, `home.css`, `play.css`, `modals.css`, `print.css`, `tracing.css`
- `questions_g1.js` 〜 `questions_g6.js`（全6学年問題データ）
- `handwriting.js`（手書き認識・全1,026字画数辞書・筆／エフェクト描画）
- `js/`：`config.js`, `analytics.js`, `fonts.js`, `sound.js`, `storage.js`, `parent.js`, `play.js`, `reading_quiz.js`, `print.js`, `pokedex.js`, `stroke_order_g1.js` 〜 `stroke_order_g6.js`, `tracing.js`, `app.js`, `cloud_sync.js`
- Cloud Run / Firebase：`server.mjs`, `firebase-applet-config.json`, `firestore.rules`, `firebase-blueprint.json`, `.firebaserc`, `.gcloudignore`
- 配信・ビルド設定：`cloudflare.config.ts`, `.assetsignore`, `package.json`, `scripts/build-preview.mjs`
- **ローカル環境限定**：`scripts/publish.mjs`, `publish.bat`（Windows の GitHub Desktop 同梱 `git.exe` 自動検出等を含む）

### バージョン更新時に必ず同時更新する5ファイル
1. `js/config.js`：`APP_VERSION` / `APP_UPDATED_AT` / `APP_CHANGELOG` 先頭エントリ
2. `index.html`：3箇所のバージョン表示（`#app-version-top`・`#app-version-settings`・`#changelog-current-version`）と CSS / JS の `?v=...` クエリ（アイコン3点には付けない）
3. `package.json`：`"version"`
4. `sw.js`：`CACHE_NAME`（例：`kanji-quest-pwa-vX.Y.Z`）
5. `README.md`：`ファイル構成` のバージョン表記と変更機能の説明

### クラウド同期スキーマ変更時
- `js/cloud_sync.js` の保存項目やデータ構造を変更する場合は、`firestore.rules`（厳格なスキーマ検証あり）と `firebase-blueprint.json` も同時に更新し、ルールの再デプロイを行ってください。

---

## 6. ビルド・テスト・デプロイ手順と環境別ルール
### 共通検証（Linux / Windows 共通）
- 構文チェック：`node --check <変更したJS/MJSファイル>`
- 静的ビルド確認：`npm run build`
  - 生成された `dist/` に `firebase-applet-config.json` と `server.mjs` が**含まれていないこと**を確認します（Cloudflare Workers 静的版互換維持のため）。確認後に `dist/` は削除します。
- 単一HTMLプレビュー生成：`scripts/build-preview.mjs`
  - `node scripts/build-preview.mjs --out /tmp/kanji_quest_mock.html`（または環境変数 `PREVIEW_OUT`）で出力先を指定します。
  - ※引数なし時の既定出力先は **ローカル環境限定** のパスのため、リモート Linux VM では必ず `--out` または `PREVIEW_OUT` を指定してください。
  - 静的 `<input>` / `<textarea>` や未置換ローカルアセット参照が残っていないことが自己検証されます。`js/cloud_sync.js`（ES モジュール）はプレビュー版ではコメントアウト除外されます。

### 検索非掲載（`noindex`）＆認証プロキシの必須維持事項
- `robots.txt`（`Disallow: /`）、`_headers`、`server.mjs` の `X-Robots-Tag: noindex, nofollow` を維持します。
- `server.mjs` は `/__/auth/*` と `/__/firebase/init.json` を `projectId` 由来の `<projectId>.firebaseapp.com` へリバースプロキシします（ループ防止のため `authDomain` を参照しないこと）。
- `sw.js` は `/__/auth/`・`/__/firebase/`・`/firebase-applet-config.json` をキャッシュ対象外とします。この除外設定を削除しないでください。

### デプロイ先の制約
- **Google Cloud Run**（公開URL：`https://kanji-quest.cloud.run` / サービス：`kanji-quest` / リージョン：`asia-east1`）
  - 配信サーバーは依存ゼロの Node.js 22 サーバー `server.mjs`（`npm start`）。
  - Starter Tier 無料枠構成はビルドレス・ソースデプロイのため、以下の制約を維持します：
    - `--region=asia-east1 --max=1 --no-cpu-boost`
    - ビルドレス方式：`gcloud beta run deploy kanji-quest --source . --no-build --base-image=nodejs22 ...`（Artifact Registry 有効化権限不要）
  - **環境による違い**：Starter Tier のままでは、個人 PC のローカル `gcloud auth login` 認証は「エンドユーザー認証情報によるデプロイ禁止」で拒否されます。Starter Tier のまま再デプロイする場合はリモート（クラウド側）環境から実行するか、通常プロジェクトへアップグレードした環境から実行してください。
- **Cloudflare Workers Static Assets**（`main` push で `npm run build && npx cf deploy dist` が動作）
  - `npm run build` のコピー対象に `firebase-applet-config.json` / `server.mjs` を追加しないでください。
- **本番除外ファイルの維持**：`GEMINI.md`・`README.md`・`scripts/` 等が配信対象に含まれないよう、`.gcloudignore` と `.assetsignore` の設定を維持してください。

### ローカル環境限定ツール
- `scripts/publish.mjs` / `publish.bat` は Windows デスクトップ環境向けの Commit & Push（および設定済み環境での Cloud Run デプロイ連携）補助ツールです。リモート Linux VM では標準の `git` / `gcloud` コマンドを使用してください。
