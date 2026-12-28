// 漢字クエスト 自動 Commit & Push & Cloud Run デプロイスクリプト（UTF-8日本語 Summary & Description 対応）
import fs from "node:fs";
import path from "node:path";
import cp from "node:child_process";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

// Google Cloud Run デプロイ設定（Starter Tier 無料枠制約を維持）
export const CLOUD_RUN_CONFIG = {
  project: "funky-waters-m4flp",
  service: "kanji-quest",
  region: "asia-east1",
  maxInstances: 1,
  noCpuBoost: true,
  url: "https://kanji-quest.cloud.run"
};

/**
 * Cloud Run デプロイ用の gcloud 引数配列を生成する
 */
export function buildCloudRunArgs(cfg = CLOUD_RUN_CONFIG) {
  const args = [
    "run",
    "deploy",
    cfg.service,
    "--source",
    ".",
    `--region=${cfg.region}`,
    `--max=${cfg.maxInstances}`
  ];
  if (cfg.noCpuBoost) args.push("--no-cpu-boost");
  args.push(`--project=${cfg.project}`, "--quiet");
  return args;
}

/**
 * gcloud CLI の場所を検出して { bin, binDir } を返す（未検出時は null）
 */
export function findGcloud() {
  const isWin = process.platform === "win32";
  const envBin = (process.env.GCLOUD_BIN || "").trim();
  if (envBin && fs.existsSync(envBin)) {
    return { bin: path.basename(envBin), binDir: path.dirname(envBin) };
  }

  // PATH 上の gcloud を確認
  const pathCheck = isWin
    ? cp.spawnSync("cmd.exe", ["/d", "/c", "gcloud", "--version"], { stdio: "ignore" })
    : cp.spawnSync("gcloud", ["--version"], { stdio: "ignore" });
  if (pathCheck.status === 0) {
    return { bin: isWin ? "gcloud.cmd" : "gcloud", binDir: "" };
  }

  if (isWin) {
    const candidates = [
      path.join(process.env.LOCALAPPDATA || "", "Google", "Cloud SDK", "google-cloud-sdk", "bin", "gcloud.cmd"),
      "C:\\Program Files (x86)\\Google\\Cloud SDK\\google-cloud-sdk\\bin\\gcloud.cmd",
      "C:\\Program Files\\Google\\Cloud SDK\\google-cloud-sdk\\bin\\gcloud.cmd"
    ];
    for (const fullPath of candidates) {
      if (fullPath && fs.existsSync(fullPath)) {
        return { bin: path.basename(fullPath), binDir: path.dirname(fullPath) };
      }
    }
  }
  return null;
}

/**
 * Windows の空白入りインストールパスでも安全に gcloud を実行する
 */
export function spawnGcloud(gcloudInfo, args, opts = {}) {
  const isWin = process.platform === "win32";
  const env = { ...process.env, ...(opts.env || {}) };
  if (gcloudInfo && gcloudInfo.binDir) {
    const sep = isWin ? ";" : ":";
    env.PATH = `${gcloudInfo.binDir}${sep}${env.PATH || ""}`;
  }
  const cmd = gcloudInfo && gcloudInfo.bin ? gcloudInfo.bin : isWin ? "gcloud.cmd" : "gcloud";
  return cp.spawnSync(cmd, args, {
    ...opts,
    env,
    shell: isWin
  });
}

/**
 * Cloud Run へソースデプロイを実行する
 */
export function deployToCloudRun({ dryRun = false, cfg = CLOUD_RUN_CONFIG } = {}) {
  console.log("\n--------------------------------------------------");
  console.log("  Google Cloud Run デプロイ");
  console.log("--------------------------------------------------");

  if (!fs.existsSync("firebase-applet-config.json") || !fs.existsSync("server.mjs")) {
    console.log("firebase-applet-config.json または server.mjs が無いため、Cloud Run デプロイをスキップしました。");
    return { ok: true, skipped: true };
  }

  const args = buildCloudRunArgs(cfg);
  if (dryRun) {
    console.log(`[DRY RUN] 実行予定コマンド:\n  gcloud ${args.join(" ")}`);
    return { ok: true, dryRun: true };
  }

  const gcloudInfo = findGcloud();
  if (!gcloudInfo) {
    console.error("エラー: gcloud CLI が見つかりませんでした。");
    console.error("以下のコマンドでインストールし、初回のみサインインしてください:");
    console.error("  winget install --id Google.CloudSDK -e");
    console.error("  gcloud auth login");
    return { ok: false, reason: "not_installed" };
  }

  const authRes = spawnGcloud(
    gcloudInfo,
    ["auth", "list", "--filter=status:ACTIVE", "--format=value(account)"],
    { encoding: "utf8" }
  );
  const activeAccount = (authRes.stdout || "").trim();
  if (authRes.status !== 0 || !activeAccount) {
    console.error("エラー: Google Cloud へのサインインが確認できませんでした。");
    console.error("PowerShell で以下のコマンドを実行し、funky-waters-m4flp のアカウントでサインインしてください:");
    console.error("  gcloud auth login");
    return { ok: false, reason: "not_authenticated" };
  }

  console.log(`アカウント: ${activeAccount}`);
  console.log(`実行コマンド: gcloud ${args.join(" ")}\n`);

  const depRes = spawnGcloud(gcloudInfo, args, { stdio: "inherit" });
  if (depRes.status !== 0) {
    console.error(`\nCloud Run デプロイに失敗しました（終了コード: ${depRes.status}）。`);
    return { ok: false, reason: "deploy_failed", status: depRes.status };
  }

  console.log(`\n✅ Google Cloud Run へのデプロイが完了しました！`);
  console.log(`公開URL: ${cfg.url}`);
  return { ok: true };
}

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
  console.log("  漢字クエスト 自動 Commit & Push & Cloud Run ツール");
  console.log("==================================================\n");

  const rawArgs = process.argv.slice(2);
  const isDryRun = rawArgs.includes("--dry-run");
  const skipCloudRun = rawArgs.includes("--skip-cloudrun") || rawArgs.includes("--no-cloudrun");
  const cloudRunOnly = rawArgs.includes("--cloudrun-only");
  const knownFlags = new Set(["--dry-run", "--skip-cloudrun", "--no-cloudrun", "--cloudrun-only"]);
  const userArgs = rawArgs.filter((a) => !knownFlags.has(a));

  if (cloudRunOnly) {
    const crRes = deployToCloudRun({ dryRun: isDryRun });
    if (!crRes.ok) process.exit(crRes.status || 1);
    process.exit(0);
  }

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
  console.log("Cloud Run だけ再デプロイしたい場合は `node scripts/publish.mjs --cloudrun-only` を実行してください。");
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

  const customMsg = userArgs.join(" ").trim();
  const latestChangelog = readLatestChangelog();
  const { summary, description } = buildCommitMessage({ ver, changed, customMsg, latestChangelog });

  console.log("検出した変更ファイル (" + changed.length + "件):");
  changed.forEach((f) => console.log("  - " + f));
  console.log("\n自動 Summary:\n  " + summary);
  console.log("\n自動 Description:\n" + description.split("\n").map((l) => "  " + l).join("\n") + "\n");

  if (isDryRun) {
    console.log("[DRY RUN] Commit と Push はスキップしました。");
    if (!skipCloudRun) {
      deployToCloudRun({ dryRun: true });
    }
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

  // 5. 続けて Google Cloud Run へデプロイ（--skip-cloudrun 指定時は省略）
  if (!skipCloudRun) {
    const crRes = deployToCloudRun({ dryRun: false });
    if (!crRes.ok) {
      console.error("\nGitHub への Push（Cloudflare Workers 自動デプロイ）は完了しましたが、Cloud Run へのデプロイに失敗しました。");
      process.exit(crRes.status || 1);
    }
  }
}

const isDirectRun = process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase() === path.resolve(fileURLToPath(import.meta.url)).toLowerCase();
if (isDirectRun) {
  main();
}
