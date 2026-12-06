// 漢字クエスト 自動 Commit & Push スクリプト（UTF-8日本語Summary対応）
import fs from "node:fs";
import path from "node:path";
import cp from "node:child_process";

console.log("==================================================");
console.log("  漢字クエスト 自動 Commit & Push ツール");
console.log("==================================================\n");

// 1. システムの git または GitHub Desktop 同梱の最新 git.exe を自動検出
function parseAppVer(name) {
  return name.replace(/^app-/, "").split(".").map((n) => parseInt(n, 10) || 0);
}

function findGit() {
  const test = cp.spawnSync("git", ["--version"], { stdio: "ignore" });
  if (test.status === 0) return "git";
  const base = path.join(process.env.LOCALAPPDATA || "", "GitHubDesktop");
  if (fs.existsSync(base)) {
    const dirs = fs.readdirSync(base).filter((d) => /^app-/.test(d)).sort((a, b) => {
      const va = parseAppVer(a);
      const vb = parseAppVer(b);
      for (let i = 0; i < Math.max(va.length, vb.length); i++) {
        if ((vb[i] || 0) !== (va[i] || 0)) return (vb[i] || 0) - (va[i] || 0);
      }
      return 0;
    });
    for (const d of dirs) {
      const p = path.join(base, d, "resources", "app", "git", "cmd", "git.exe");
      if (fs.existsSync(p)) return p;
    }
  }
  return null;
}

const git = findGit();
if (!git) {
  console.error("エラー: git が見つかりませんでした。GitHub Desktop がインストールされているか確認してください。");
  process.exit(1);
}

function runGit(args, allowFail) {
  const r = cp.spawnSync(git, ["-c", "core.quotepath=false", ...args], { encoding: "utf8" });
  if (r.stdout) process.stdout.write(r.stdout);
  if (r.stderr) process.stderr.write(r.stderr);
  if (!allowFail && r.status !== 0) {
    console.error("\n処理中にエラーが発生しました（終了コード: " + r.status + "）。");
    process.exit(r.status || 1);
  }
  return r;
}

// 2. 変更確認
const stRes = cp.spawnSync(git, ["-c", "core.quotepath=false", "status", "--porcelain"], { encoding: "utf8" });
if (stRes.status !== 0) {
  if (stRes.stderr) process.stderr.write(stRes.stderr);
  process.exit(stRes.status || 1);
}
const statusText = (stRes.stdout || "").trim();
if (!statusText) {
  console.log("変更されたファイルはありませんでした。すでに最新です。");
  process.exit(0);
}

// 3. Summary（コミットメッセージ）の自動生成（引数指定があればそちらを優先）
let ver = "";
try {
  ver = "v" + JSON.parse(fs.readFileSync("package.json", "utf8")).version;
} catch (_) {}

const changed = statusText
  .split(/\r?\n/)
  .map((line) => line.slice(3).trim())
  .filter(Boolean);
const preview = changed.slice(0, 3).join(", ") + (changed.length > 3 ? " ほか" + (changed.length - 3) + "件" : "");

const now = new Date();
const pad = (n) => String(n).padStart(2, "0");
const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

const userArgs = process.argv.slice(2).filter((a) => a !== "--dry-run");
const isDryRun = process.argv.includes("--dry-run");
const customMsg = userArgs.join(" ").trim();
const summary = customMsg || `${ver ? ver + " " : ""}更新: ${preview} (${stamp})`;

console.log("検出した変更ファイル (" + changed.length + "件):");
changed.forEach((f) => console.log("  - " + f));
console.log("\n自動 Summary: " + summary + "\n");

if (isDryRun) {
  console.log("[DRY RUN] Commit と Push はスキップしました。");
  process.exit(0);
}

// 4. git add -> commit -> push を自動実行
runGit(["add", "-A"]);
runGit(["commit", "-m", summary]);
runGit(["push"]);

console.log("\n✅ GitHub への Commit & Push が完了しました！");
console.log("数分後に Cloudflare Workers へ自動デプロイされます。");
