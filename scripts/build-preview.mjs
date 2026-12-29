// ワークスペース本体（index.html・styles.css・icons・questions_g1〜g6.js・handwriting.js・js/*.js）から
// 単一HTMLプレビュー版（kanji_quest_mock.html）を自動結合生成するビルドスクリプト
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const DEFAULT_OUT =
  "C:/Users/Hiroyuki/.gemini/antigravity/brain/328904ed-3bfd-45e2-857a-1079d1fa3613/kanji_quest_mock.html";

/**
 * コマンドライン引数（--out <path>）または環境変数 PREVIEW_OUT から出力先を解決する
 */
function resolveOutputPath() {
  const args = process.argv.slice(2);
  const idx = args.indexOf("--out");
  if (idx !== -1 && args[idx + 1]) {
    return path.resolve(args[idx + 1]);
  }
  const eqArg = args.find((a) => a.startsWith("--out="));
  if (eqArg) {
    return path.resolve(eqArg.slice("--out=".length));
  }
  if (process.env.PREVIEW_OUT) {
    return path.resolve(process.env.PREVIEW_OUT);
  }
  return path.resolve(DEFAULT_OUT);
}

/**
 * ファイルを読み込み Base64 Data URI 文字列を返す
 */
function toBase64DataUri(filePath, mimeType) {
  const buf = fs.readFileSync(filePath);
  return `data:${mimeType};base64,${buf.toString("base64")}`;
}

function main() {
  const scriptDir = import.meta.dirname || path.dirname(new URL(import.meta.url).pathname);
  const rootDir = path.resolve(scriptDir, "..");
  const outPath = resolveOutputPath();

  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"));
  const indexPath = path.join(rootDir, "index.html");
  let html = fs.readFileSync(indexPath, "utf8");

  // 1. 先頭に自動生成ヘッダコメントを付与
  const headerComment = `<!-- 単一HTMLプレビュー版（v${pkg.version} / scripts/build-preview.mjs によりワークスペース本体から自動結合生成） -->\n`;
  html = headerComment + html;

  // 2. manifest.webmanifest 参照を削除（単一HTMLプレビューではマニフェスト不要）
  html = html.replace(
    /[ \t]*<link\s+rel="manifest"\s+href="manifest\.webmanifest"\s*\/>\r?\n?/,
    () => "  <!-- manifest.webmanifest は単一HTMLプレビュー版では省略 -->\n"
  );

  // 2.5. Google タグ（GA4 / gtag.js）は単一HTMLプレビュー版では省略
  html = html.replace(
    /[ \t]*<!-- Google tag[\s\S]*?<!-- \/Google tag -->\r?\n?/,
    () => "  <!-- Google tag は単一HTMLプレビュー版では省略 -->\n"
  );

  // 3. アイコン画像（3点）を実ファイルから Base64 Data URI へ埋め込み
  const iconReplacements = [
    {
      pattern: /href="icons\/icon\.svg"/,
      attr: "href",
      file: path.join(rootDir, "icons", "icon.svg"),
      mime: "image/svg+xml"
    },
    {
      pattern: /href="icons\/apple-touch-icon\.png"/,
      attr: "href",
      file: path.join(rootDir, "icons", "apple-touch-icon.png"),
      mime: "image/png"
    },
    {
      pattern: /src="icons\/icon-192\.png"/,
      attr: "src",
      file: path.join(rootDir, "icons", "icon-192.png"),
      mime: "image/png"
    }
  ];

  let iconCount = 0;
  for (const item of iconReplacements) {
    if (!item.pattern.test(html)) {
      throw new Error(`アイコン参照が見つかりません: ${item.pattern}`);
    }
    const dataUri = toBase64DataUri(item.file, item.mime);
    html = html.replace(item.pattern, () => `${item.attr}="${dataUri}"`);
    iconCount++;
  }

  // 4. ローカルの <link rel="stylesheet" href="...css">（外部 https:// 以外）を記述順に結合して単一 <style> に展開
  const localCssTagRe = /^[ \t]*<link\s+rel="stylesheet"\s+href="((?!https?:\/\/)[^"]+\.css)(?:\?[^"]*)?"\s*\/>[ \t]*$/gm;
  const cssMatches = [...html.matchAll(localCssTagRe)];
  if (cssMatches.length === 0) {
    throw new Error("ローカルの CSS <link> が見つかりません");
  }
  const cssChunks = [];
  const bundledCssFiles = [];
  for (const cm of cssMatches) {
    const relCssPath = cm[1].split("?")[0];
    const absCssPath = path.join(rootDir, relCssPath);
    if (!fs.existsSync(absCssPath)) {
      throw new Error(`CSSファイルが見つかりません: ${absCssPath}`);
    }
    const cssCode = fs.readFileSync(absCssPath, "utf8");
    cssChunks.push(`/* ===== ${relCssPath} ===== */\n${cssCode}`);
    bundledCssFiles.push(relCssPath);
  }
  const bundledCss = cssChunks.join("\n\n");
  const cssBlockStart = cssMatches[0].index;
  const cssBlockEnd = cssMatches[cssMatches.length - 1].index + cssMatches[cssMatches.length - 1][0].length;
  html = `${html.slice(0, cssBlockStart)}  <style>\n${bundledCss}\n  </style>${html.slice(cssBlockEnd)}`;

  // 4.5. ESモジュールの cloud_sync.js は単一HTMLプレビュー（静的・ログイン無し版）ではコメントアウトして除外
  html = html.replace(
    /^[ \t]*<script\s+type="module"\s+src="js\/cloud_sync\.js(?:\?[^"]*)?"\s*><\/script>[ \t]*$/gm,
    () => "  <!-- js/cloud_sync.js は単一HTMLプレビュー版では省略 -->"
  );

  // 5. ローカルの <script src="..."></script>（外部 https:// 以外）を記述順に連結
  const localScriptTagRe = /^[ \t]*<script\s+src="((?!https?:\/\/)[^"]+)"\s*><\/script>[ \t]*$/gm;
  const matches = [...html.matchAll(localScriptTagRe)];
  if (matches.length === 0) {
    throw new Error("ローカルの <script src=...> タグが見つかりません");
  }

  const jsChunks = ["// 単一HTMLプレビュー版フラグ（Service Worker 登録抑止）\nwindow.__KANJI_QUEST_SINGLE_HTML__ = true;"];
  const bundledFiles = [];

  for (const m of matches) {
    const rawSrc = m[1];
    const relPath = rawSrc.split("?")[0];
    const absPath = path.join(rootDir, relPath);
    if (!fs.existsSync(absPath)) {
      throw new Error(`スクリプトファイルが見つかりません: ${absPath}`);
    }
    const code = fs.readFileSync(absPath, "utf8");
    // HTMLパーサによる </script> 誤終了を防ぐためエスケープ
    const safeCode = code.replace(/<\/script/gi, () => "<\\/script");
    jsChunks.push(`// ===== ${relPath} =====\n${safeCode}`);
    bundledFiles.push(relPath);
  }

  const bundledJs = jsChunks.join("\n\n");

  // 結合JSの構文事前検証
  new vm.Script(bundledJs, { filename: "kanji_quest_mock.html#bundled-script" });

  // 元の連続スクリプトタグ群（最初の一致から最後の一致まで）を1つの <script> に置換
  const firstMatch = matches[0];
  const lastMatch = matches[matches.length - 1];
  const blockStart = firstMatch.index;
  const blockEnd = lastMatch.index + lastMatch[0].length;
  const beforeScripts = html.slice(0, blockStart);
  const afterScripts = html.slice(blockEnd);
  html = `${beforeScripts}  <script>\n${bundledJs}\n  </script>${afterScripts}`;

  // 6. 出力前の自己検証（静的 input ゼロ、未置換ローカルアセット参照ゼロ）
  if (/<input\b|<textarea\b/i.test(html)) {
    throw new Error("自己検証エラー: 静的 <input> または <textarea> が含まれています");
  }
  const leftoverChecks = [
    /styles\.css\?v=/,
    /href="css\//,
    /src="questions_/,
    /src="js\//,
    /src="handwriting\.js/,
    /icons\/icon/,
    /googletagmanager\.com/
  ];
  for (const re of leftoverChecks) {
    if (re.test(html)) {
      throw new Error(`自己検証エラー: ローカルアセット参照が残存しています (${re})`);
    }
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html, "utf8");
  const sizeKb = (Buffer.byteLength(html, "utf8") / 1024).toFixed(1);
  console.log(
    `[build-preview] 生成完了: ${outPath}\n` +
      `  サイズ: ${sizeKb} KB / 結合アセット: CSS ${bundledCssFiles.length} (${bundledCssFiles.join(", ")}) + JS ${bundledFiles.length} (${bundledFiles.join(", ")}) + アイコン ${iconCount}`
  );
}

main();
