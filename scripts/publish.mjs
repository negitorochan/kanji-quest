// 漢字クエスト 自動 Commit & Push スクリプト（UTF-8日本語 Summary & Description 対応）
import fs from "node:fs";
import path from "node:path";
import cp from "node:child_process";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

/**
 * js/config.js から最新の APP_CHANGELOG エントリを安全に取得する
 */
export function readLatestChangelog(configPath = path.join(process.cwd(), "js", "config.js")) {
  try {
    if (!fs.existsSync(configPath)) return null;
    const src = fs.readFileSync(configPath, "utf8");
    const marker = "const APP_CHANGELOG = ";
    const markerIdx = src.indexOf(marker);
    if (markerIdx === -1) return null;
    const startIdx = src.indexOf("[", markerIdx + marker.length);
    if (startIdx === -1) return null;

    let depth = 0;
    let quote = null;
    let escaped = false;
    let endIdx = -1;
    for (let i = startIdx; i < src.length; i++) {
      const ch = src[i];
      if (quote) {
        if (escaped) {
          escaped = false;
        } else if (ch === "\\") {
          escaped = true;
        } else if (ch === quote) {
          quote = null;
        }
        continue;
      }
      if (ch === '"' || ch === "'" || ch === "`") {
        quote = ch;
      } else if (ch === "[") {
        depth++;
      } else if (ch === "]") {
        depth--;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }
    if (endIdx === -1) return null;
    const list = vm.runInNewContext("(" + src.slice(startIdx, endIdx + 1) + ")", {});
    return Array.isArray(list) && list.length > 0 ? list[0] : null;
  } catch (_) {
    return null;
  }
}

/**
 * コミット用の Summary（1行目）と Description（詳細本文）を生成する
 */
export function buildCommitMessage({ ver = "", changed = [], customMsg = "", latestChangelog = null, now = new Date() } = {}) {
  const preview = changed.slice(0, 3).join(", ") + (changed.length > 3 ? " ほか" + (changed.length - 3) + "件" : "");
  const pad = (n) => String(n).padStart(2, "0");
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

  const MAX_FILES = 20;
  const listedFiles = changed.slice(0, MAX_FILES).map((f) => `- ${f}`);
  if (changed.length > MAX_FILES) {
    listedFiles.push(`- ... ほか${changed.length - MAX_FILES}件`);
  }
  const filesSection = listedFiles.length > 0
    ? `【変更ファイル (${changed.length}件)】\n${listedFiles.join("\n")}`
    : "";

  const matchesChangelog = Boolean(ver && latestChangelog && latestChangelog.version === ver && latestChangelog.title);
  const summary = customMsg || (
    matchesChangelog
      ? `${ver} ${latestChangelog.title}`
      : `${ver ? ver + " " : ""}更新: ${preview} (${stamp})`
  );

  const descParts = [];
  if (matchesChangelog && Array.isArray(latestChangelog.items) && latestChangelog.items.length > 0) {
    descParts.push(latestChangelog.items.map((item) => `- ${item}`).join("\n"));
  }
  if (filesSection) {
    descParts.push(filesSection);
  }
  const description = descParts.join("\n\n");

  return { summary, description };
}

function main() {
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
const statusText = (stRes.stdout || "").replace(/\r?\n+$/, "");
if (!statusText.trim()) {
  console.log("変更されたファイルはありませんでした。すでに最新です。");
  process.exit(0);
}

  // 3. Summary & Description（コミットメッセージ）の自動生成（引数指定があればSummaryのみそちらを優先）
  let ver = "";
  try {
    ver = "v" + JSON.parse(fs.readFileSync("package.json", "utf8")).version;
  } catch (_) {}

  const changed = statusText
    .split(/\r?\n/)
    .map((line) => line.slice(3).trim())
    .filter(Boolean);

  const userArgs = process.argv.slice(2).filter((a) => a !== "--dry-run");
  const isDryRun = process.argv.includes("--dry-run");
  const customMsg = userArgs.join(" ").trim();
  const latestChangelog = readLatestChangelog();
  const { summary, description } = buildCommitMessage({ ver, changed, customMsg, latestChangelog });

  console.log("検出した変更ファイル (" + changed.length + "件):");
  changed.forEach((f) => console.log("  - " + f));
  console.log("\n自動 Summary:\n  " + summary);
  console.log("\n自動 Description:\n" + description.split("\n").map((l) => "  " + l).join("\n") + "\n");

  if (isDryRun) {
    console.log("[DRY RUN] Commit と Push はスキップしました。");
    process.exit(0);
  }

  // 4. git add -> commit (-m Summary -m Description) -> push を自動実行
  runGit(["add", "-A"]);
  const commitArgs = ["commit", "-m", summary];
  if (description) commitArgs.push("-m", description);
  runGit(commitArgs);
  runGit(["push"]);

  console.log("\n✅ GitHub への Commit & Push が完了しました！");
  console.log("数分後に Cloudflare Workers へ自動デプロイされます。");
}

const isDirectRun = process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase() === path.resolve(fileURLToPath(import.meta.url)).toLowerCase();
if (isDirectRun) {
  main();
}
