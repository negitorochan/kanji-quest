// 漢字クエスト Google ログイン＆Firestore クラウド自動同期モジュール
// （firebase-applet-config.json が存在する場合のみ有効。Cloudflare版・単一HTMLプレビュー版では自動無効化）
(async function initCloudSync() {
  "use strict";

  const KQ = window.KQ;
  if (!KQ || window.__KANJI_QUEST_SINGLE_HTML__) return;

  const SYNC_META_KEY = "kanji_quest_cloud_sync_meta_v1";
  const FIREBASE_SDK_VERSION = "13.5.1";
  const PROGRESS_MAX_BYTES = 340000;
  const HANDWRITING_MAX_BYTES = 380000;
  const HANDWRITING_MAX_ENTRIES = 120;
  const DEBOUNCE_PROGRESS_MS = 2500;
  const DEBOUNCE_LOW_PRIORITY_MS = 15000;
  const DEBOUNCE_HANDWRITING_MS = 3000;

  const textEncoder = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
  function byteSize(str) {
    if (!str) return 0;
    if (textEncoder) return textEncoder.encode(str).length;
    return str.length * 3;
  }

  function clampInt(val, min, max, fallback) {
    const n = Math.floor(Number(val));
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function safeStr(val, maxLen) {
    const s = typeof val === "string" ? val : "";
    return s.length > maxLen ? s.slice(0, maxLen) : s;
  }

  function normalizePhotoUrl(val) {
    const s = safeStr(val, 2048).trim();
    if (s.startsWith("https://") || s.startsWith("http://")) return s;
    return "";
  }

  // Firebase Web SDK 設定を取得（未配置環境では静かに無効化）
  let firebaseConfig = null;
  try {
    const res = await fetch("./firebase-applet-config.json", { cache: "no-cache" });
    if (!res.ok) return;
    const json = await res.json();
    if (!json || !json.apiKey || !json.projectId || !json.firestoreDatabaseId) return;
    firebaseConfig = json;
  } catch {
    return;
  }

  // Firebase Modular Web SDK (CDN ESM) を動的読み込み
  let initializeApp;
  let getAuth;
  let GoogleAuthProvider;
  let signInWithPopup;
  let signOut;
  let onAuthStateChanged;
  let getFirestore;
  let doc;
  let getDoc;
  let setDoc;
  let updateDoc;
  let serverTimestamp;

  try {
    const base = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;
    const [appMod, authMod, fsMod] = await Promise.all([
      import(`${base}/firebase-app.js`),
      import(`${base}/firebase-auth.js`),
      import(`${base}/firebase-firestore.js`)
    ]);
    ({ initializeApp } = appMod);
    ({ getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } = authMod);
    ({ getFirestore, doc, getDoc, setDoc, updateDoc, serverTimestamp } = fsMod);
  } catch (err) {
    console.warn("Firebase SDK を読み込めなかったため、クラウド同期を無効化します:", err);
    return;
  }

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

  const OperationType = {
    CREATE: "create",
    UPDATE: "update",
    DELETE: "delete",
    LIST: "list",
    GET: "get",
    WRITE: "write"
  };

  function handleFirestoreError(error, operationType, path) {
    const u = auth.currentUser;
    const errInfo = {
      error: error instanceof Error ? error.message : String(error),
      operationType,
      path,
      authInfo: {
        userId: u ? u.uid : null,
        email: u ? u.email : null,
        emailVerified: u ? u.emailVerified : null,
        isAnonymous: u ? u.isAnonymous : null,
        tenantId: u ? u.tenantId : null,
        providerInfo:
          u && Array.isArray(u.providerData)
            ? u.providerData.map((p) => ({ providerId: p.providerId, email: p.email }))
            : []
      }
    };
    const msg = JSON.stringify(errInfo);
    console.error("Firestore Error: ", msg);
    throw new Error(msg);
  }

  // ---------- UI 要素参照 ----------
  const els = {
    headerBtn: document.getElementById("cloud-auth-btn"),
    headerIcon: document.getElementById("cloud-auth-icon"),
    headerAvatar: document.getElementById("cloud-auth-avatar"),
    headerLabel: document.getElementById("cloud-auth-label"),
    parentBox: document.getElementById("parent-cloud-sync-box"),
    parentPill: document.getElementById("cloud-parent-status-pill"),
    parentDesc: document.getElementById("cloud-parent-desc"),
    parentAccount: document.getElementById("cloud-parent-account"),
    parentSignInBtn: document.getElementById("cloud-parent-signin-btn"),
    parentResolveBtn: document.getElementById("cloud-parent-resolve-btn"),
    parentSignOutBtn: document.getElementById("cloud-parent-signout-btn"),
    parentPushBtn: document.getElementById("cloud-parent-push-btn"),
    parentPullBtn: document.getElementById("cloud-parent-pull-btn"),
    parentFallbackWrap: document.getElementById("cloud-parent-fallback-wrap"),
    parentFallbackLink: document.getElementById("cloud-parent-fallback-link"),
    parentMsg: document.getElementById("cloud-parent-msg"),
    modal: document.getElementById("cloud-sync-modal"),
    modalCloseBtn: document.getElementById("cloud-sync-close-btn"),
    modalSignedOut: document.getElementById("cloud-modal-signed-out"),
    modalSignedIn: document.getElementById("cloud-modal-signed-in"),
    modalConflict: document.getElementById("cloud-modal-conflict"),
    modalSignInBtn: document.getElementById("cloud-modal-signin-btn"),
    modalSignOutBtn: document.getElementById("cloud-modal-signout-btn"),
    modalPushBtn: document.getElementById("cloud-modal-push-btn"),
    modalPullBtn: document.getElementById("cloud-modal-pull-btn"),
    modalUserAvatar: document.getElementById("cloud-modal-avatar"),
    modalUserName: document.getElementById("cloud-modal-name"),
    modalUserEmail: document.getElementById("cloud-modal-email"),
    modalSyncStatus: document.getElementById("cloud-modal-status"),
    modalLastSynced: document.getElementById("cloud-modal-last-synced"),
    modalMsg: document.getElementById("cloud-modal-msg"),
    modalFallbackWrap: document.getElementById("cloud-modal-fallback-wrap"),
    modalFallbackLink: document.getElementById("cloud-modal-fallback-link"),
    conflictLocalStats: document.getElementById("cloud-conflict-local-stats"),
    conflictCloudStats: document.getElementById("cloud-conflict-cloud-stats"),
    conflictMergeBtn: document.getElementById("cloud-conflict-merge-btn"),
    conflictUseCloudBtn: document.getElementById("cloud-conflict-use-cloud-btn"),
    conflictUseLocalBtn: document.getElementById("cloud-conflict-use-local-btn")
  };

  // 設定ロード成功時のみクラウド UI を表示
  if (els.headerBtn) els.headerBtn.classList.remove("hidden");
  if (els.parentBox) els.parentBox.classList.remove("hidden");

  // ---------- 同期状態 ----------
  let currentUser = null;
  let syncStatus = "signed_out"; // signed_out | checking | synced | dirty | syncing | conflict | error
  let lastSyncedAtMs = 0;
  let applyingRemote = false;
  let pendingConflict = null; // { localPayload, cloudPayload, cloudHwEntries, cloudProgressMeta, cloudHwMeta }
  let dirtyProgress = false;
  let dirtyHandwriting = false;
  let progressTimer = null;
  let handwritingTimer = null;
  let activeUploadPromise = null;
  const remoteExists = {
    profile: false,
    progress: false,
    handwriting: false
  };

  function readSyncMeta() {
    try {
      const raw = window.localStorage.getItem(SYNC_META_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && typeof parsed.uid === "string") {
        return {
          uid: parsed.uid,
          lastSyncedAtMs: clampInt(parsed.lastSyncedAtMs, 0, 999999999999999, 0)
        };
      }
    } catch {}
    return null;
  }

  function writeSyncMeta(uid, tsMs) {
    lastSyncedAtMs = clampInt(tsMs, 0, 999999999999999, 0);
    try {
      window.localStorage.setItem(
        SYNC_META_KEY,
        JSON.stringify({ uid, lastSyncedAtMs })
      );
    } catch {}
  }

  function formatTimestamp(ms) {
    if (!ms || ms <= 0) return "まだ同期していません";
    try {
      const d = new Date(ms);
      const pad = (n) => String(n).padStart(2, "0");
      return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    } catch {
      return "";
    }
  }

  function showFeedback(text, isError) {
    [els.modalMsg, els.parentMsg].forEach((node) => {
      if (!node) return;
      if (!text) {
        node.textContent = "";
        node.classList.add("hidden");
        node.classList.remove("is-error");
        return;
      }
      node.textContent = text;
      node.classList.toggle("is-error", Boolean(isError));
      node.classList.remove("hidden");
    });
  }

  function isParentUnlocked() {
    return Boolean(KQ.state && KQ.state.parentUnlocked);
  }

  function hideFallbackLink() {
    if (els.modalFallbackWrap) els.modalFallbackWrap.classList.add("hidden");
    if (els.parentFallbackWrap) els.parentFallbackWrap.classList.add("hidden");
  }

  function showFallbackLink(reasonText) {
    const standaloneUrl = new URL(window.location.href);
    if (standaloneUrl.hostname === "127.0.0.1") {
      standaloneUrl.hostname = "localhost";
    }
    const href = standaloneUrl.toString();
    if (els.modalFallbackWrap && els.modalFallbackLink) {
      els.modalFallbackLink.href = href;
      els.modalFallbackWrap.classList.remove("hidden");
    }
    if (els.parentFallbackWrap && els.parentFallbackLink) {
      els.parentFallbackLink.href = href;
      els.parentFallbackWrap.classList.remove("hidden");
    }
    if (reasonText) showFeedback(reasonText, true);
  }

  function getHeaderStatusText() {
    if (!currentUser) return "未ログイン";
    if (syncStatus === "syncing") return "保存中…";
    if (syncStatus === "dirty") return "未保存";
    if (syncStatus === "checking") return "確認中…";
    if (syncStatus === "conflict") return "統合確認";
    if (syncStatus === "error") return "同期エラー";
    return "同期ずみ";
  }

  function getParentStatusText() {
    if (!currentUser) return "未ログイン（端末のみ）";
    if (syncStatus === "syncing") return "クラウド保存中…";
    if (syncStatus === "dirty") return "保存待ち";
    if (syncStatus === "checking") return "クラウド確認中…";
    if (syncStatus === "conflict") return "データ統合の確認待ち";
    if (syncStatus === "error") return "同期エラー";
    return "クラウド同期中";
  }

  function syncUI() {
    const signedIn = Boolean(currentUser);
    const photo = signedIn ? normalizePhotoUrl(currentUser.photoURL) : "";

    if (els.headerBtn) {
      els.headerBtn.classList.toggle("is-signed-in", signedIn);
      els.headerBtn.classList.toggle("is-sync-warn", syncStatus === "conflict" || syncStatus === "error");
      els.headerBtn.title = "設定の「保護者」からクラウド同期を管理できます";
    }
    if (els.headerAvatar) {
      if (signedIn && photo) {
        els.headerAvatar.src = photo;
        els.headerAvatar.classList.remove("hidden");
        if (els.headerIcon) els.headerIcon.classList.add("hidden");
      } else {
        els.headerAvatar.classList.add("hidden");
        if (els.headerIcon) {
          els.headerIcon.classList.remove("hidden");
          els.headerIcon.textContent = signedIn ? "🟢" : "☁️";
        }
      }
    }
    if (els.headerLabel) {
      els.headerLabel.textContent = getHeaderStatusText();
    }

    if (els.parentPill) els.parentPill.textContent = getParentStatusText();
    if (els.parentAccount) {
      els.parentAccount.textContent = signedIn
        ? `ログイン中：${currentUser.displayName || "ユーザー"}（${currentUser.email || ""}） / 最終同期：${formatTimestamp(lastSyncedAtMs)}`
        : "未ログインです。ログインしなくてもこのまま遊べますが、Google アカウントでログインすると別端末とも進捗を共有できます。";
    }
    if (els.parentSignInBtn) els.parentSignInBtn.classList.toggle("hidden", signedIn);
    if (els.parentResolveBtn) els.parentResolveBtn.classList.toggle("hidden", !signedIn || !pendingConflict);
    if (els.parentSignOutBtn) els.parentSignOutBtn.classList.toggle("hidden", !signedIn);
    if (els.parentPushBtn) els.parentPushBtn.classList.toggle("hidden", !signedIn || Boolean(pendingConflict));
    if (els.parentPullBtn) els.parentPullBtn.classList.toggle("hidden", !signedIn || Boolean(pendingConflict));

    if (els.modalSignedOut) els.modalSignedOut.classList.toggle("hidden", signedIn);
    if (els.modalSignedIn) els.modalSignedIn.classList.toggle("hidden", !signedIn || Boolean(pendingConflict));
    if (els.modalConflict) els.modalConflict.classList.toggle("hidden", !signedIn || !pendingConflict);

    if (signedIn) {
      if (els.modalUserAvatar) {
        if (photo) {
          els.modalUserAvatar.src = photo;
          els.modalUserAvatar.classList.remove("hidden");
        } else {
          els.modalUserAvatar.classList.add("hidden");
        }
      }
      if (els.modalUserName) els.modalUserName.textContent = currentUser.displayName || "Google アカウント";
      if (els.modalUserEmail) els.modalUserEmail.textContent = currentUser.email || "";
      if (els.modalSyncStatus) els.modalSyncStatus.textContent = getParentStatusText();
      if (els.modalLastSynced) els.modalLastSynced.textContent = `最終同期：${formatTimestamp(lastSyncedAtMs)}`;
    }
  }

  function openModal() {
    // クラウド同期の操作・競合解消は保護者ロック解除中のみ許可
    if (!els.modal || !isParentUnlocked() || !pendingConflict) return;
    if (typeof KQ.closeHeaderMenu === "function") KQ.closeHeaderMenu();
    els.modal.classList.remove("hidden");
    if (typeof KQ.pauseStudyClock === "function") KQ.pauseStudyClock();
    syncUI();
    if (KQ.sfx && typeof KQ.sfx.modalOpen === "function") KQ.sfx.modalOpen();
  }

  function closeModal() {
    if (!els.modal || els.modal.classList.contains("hidden")) return;
    els.modal.classList.add("hidden");
    if (typeof KQ.resumeStudyClockAnchor === "function") KQ.resumeStudyClockAnchor();
    if (KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
  }

  // ---------- 集計＆ペイロード構築 ----------
  function countTotalMasteredKanji(payload) {
    const solved = new Set((payload && payload.progress && payload.progress.solvedIds) || []);
    if (!KQ.GRADE_PACKS || !KQ.QUESTION_MAP) return 0;
    let total = 0;
    Object.values(KQ.GRADE_PACKS).forEach((pack) => {
      if (!pack || !pack.kanjiSet || !pack.questionIdSet) return;
      const mastered = new Set();
      solved.forEach((id) => {
        if (!pack.questionIdSet.has(id)) return;
        const q = KQ.QUESTION_MAP.get(id);
        if (!q || !q.kanji) return;
        for (const ch of q.kanji) {
          if (pack.kanjiSet.has(ch)) mastered.add(ch);
        }
      });
      total += mastered.size;
    });
    return clampInt(total, 0, 5000, 0);
  }

  function hasMeaningfulProgress(payload, hwEntries) {
    if (!payload || typeof payload !== "object") return false;
    const p = payload.progress || {};
    const rp = payload.readingProgress || {};
    const sl = payload.studyLog || {};
    const ts = payload.tracingScores || {};
    const cs = payload.comboStore || {};
    const ss = payload.sheetStore || {};
    const pa = payload.parentAuth || {};
    if ((p.solvedIds || []).length > 0) return true;
    if ((p.reviewIds || []).length > 0) return true;
    if ((p.pastReviewIds || []).length > 0) return true;
    if ((p.unlearnedIds || []).length > 0) return true;
    if (Object.keys(p.kanjiWeakness || {}).length > 0) return true;
    if ((rp.solvedIds || []).length > 0 || (rp.reviewIds || []).length > 0) return true;
    if (Object.keys(ts).length > 0) return true;
    if ((sl.totalSec || 0) > 0 || (sl.totalSolved || 0) > 0) return true;
    if ((cs.bestCombo || 0) > 0 || (cs.currentCombo || 0) > 0) return true;
    if ((ss.sheets || []).length > 0) return true;
    if (Array.isArray(hwEntries) && hwEntries.length > 0) return true;
    if (pa.pinHash) return true;
    return false;
  }

  function buildCoreProgressDocPayload(fullPayload) {
    const base = fullPayload || KQ.buildBackupPayload();
    const core = {
      app: "kanji-quest-g4",
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      progress: base.progress || { solvedIds: [], reviewIds: [], pastReviewIds: [], unlearnedIds: [], kanjiWeakness: {} },
      readingProgress: base.readingProgress || { solvedIds: [], reviewIds: [] },
      tracingScores: base.tracingScores || {},
      handwritingPrefs: base.handwritingPrefs || { maxItems: 200, retentionDays: 0 },
      parentAuth: base.parentAuth || { pinHash: "", recoveryEmailHash: "", recoveryEmailMask: "" },
      studyLog: base.studyLog
        ? {
            ...base.studyLog,
            sessions: Array.isArray(base.studyLog.sessions) ? base.studyLog.sessions.slice(0, 300) : []
          }
        : {
            version: 2,
            totalSec: 0,
            daily: {},
            byHour: Array(24).fill(0),
            byCourse: {},
            totalSolved: 0,
            dailySolved: {},
            byHourSolved: Array(24).fill(0),
            byCourseSolved: {},
            sessions: []
          },
      comboStore: base.comboStore || { currentCombo: 0, bestCombo: 0, recentKanji: [] },
      sheetStore: base.sheetStore
        ? {
            nextSeq: clampInt(base.sheetStore.nextSeq, 1, 1000000, 1),
            sheets: Array.isArray(base.sheetStore.sheets) ? base.sheetStore.sheets.slice(0, 200) : []
          }
        : { nextSeq: 1, sheets: [] },
      prefs: base.prefs || {}
    };

    let payloadJson = JSON.stringify(core);
    // サイズ超過時のみ古いセッション履歴・古いプリント履歴をトリムして確実に保存する
    while (byteSize(payloadJson) > PROGRESS_MAX_BYTES && core.studyLog.sessions.length > 20) {
      core.studyLog.sessions = core.studyLog.sessions.slice(0, Math.floor(core.studyLog.sessions.length / 2));
      payloadJson = JSON.stringify(core);
    }
    while (byteSize(payloadJson) > PROGRESS_MAX_BYTES && core.sheetStore.sheets.length > 20) {
      core.sheetStore.sheets = core.sheetStore.sheets.slice(0, Math.floor(core.sheetStore.sheets.length / 2));
      payloadJson = JSON.stringify(core);
    }
    if (byteSize(payloadJson) > PROGRESS_MAX_BYTES) {
      core.studyLog.sessions = [];
      payloadJson = JSON.stringify(core);
    }

    const updatedAtMs = clampInt(Date.now(), 0, 999999999999999, 0);
    return {
      core,
      fields: {
        app: "kanji-quest-g4",
        schemaVersion: 1,
        payloadJson,
        masteredCount: countTotalMasteredKanji(core),
        totalSolved: clampInt(core.studyLog.totalSolved, 0, 10000000, 0),
        totalSec: clampInt(core.studyLog.totalSec, 0, 1000000000, 0),
        studyGrade: clampInt(core.prefs.studyGrade || (KQ.state && KQ.state.studyGrade) || 4, 1, 6, 4),
        updatedAtMs
      }
    };
  }

  function buildHandwritingDocPayload(rawEntries) {
    const source = Array.isArray(rawEntries) ? rawEntries : ((KQ.hwLog && KQ.hwLog.history) || []);
    const protectedItems = [];
    const normalItems = [];
    for (let i = 0; i < source.length; i++) {
      const it = source[i];
      if (!it || typeof it !== "object") continue;
      if (it.protected) protectedItems.push(it);
      else normalItems.push(it);
    }

    // 保護データを最優先し、残りの枠へ新しい順の通常手書き記録を詰める
    const ordered = protectedItems.concat(normalItems);
    const chosen = [];
    for (let i = 0; i < ordered.length && chosen.length < HANDWRITING_MAX_ENTRIES; i++) {
      const next = ordered[i];
      chosen.push(next);
      if (byteSize(JSON.stringify(chosen)) > HANDWRITING_MAX_BYTES) {
        chosen.pop();
        // 保護データ自体が大きすぎる場合を除き、通常データの追加はここで止める
        if (!next.protected) break;
      }
    }

    const entriesJson = JSON.stringify(chosen);
    const entryCount = clampInt(chosen.length, 0, 1000, 0);
    const protectedCount = clampInt(
      chosen.reduce((acc, item) => acc + (item && item.protected ? 1 : 0), 0),
      0,
      entryCount,
      0
    );
    const updatedAtMs = clampInt(Date.now(), 0, 999999999999999, 0);
    return {
      chosen,
      fields: {
        schemaVersion: 1,
        entriesJson,
        entryCount,
        protectedCount,
        updatedAtMs
      }
    };
  }

  // ---------- 端末・クラウド データ統合 ----------
  function unionArr(a, b) {
    return Array.from(new Set([].concat(Array.isArray(a) ? a : [], Array.isArray(b) ? b : [])));
  }

  function mergeMaxMap(a, b) {
    const out = {};
    Object.entries(a || {}).forEach(([k, v]) => {
      const n = Math.floor(Number(v) || 0);
      if (n > 0) out[k] = n;
    });
    Object.entries(b || {}).forEach(([k, v]) => {
      const n = Math.floor(Number(v) || 0);
      if (n > (out[k] || 0)) out[k] = n;
    });
    return out;
  }

  function mergeMaxArray24(a, b) {
    const out = Array(24).fill(0);
    for (let i = 0; i < 24; i++) {
      const va = Math.max(0, Math.floor(Number((a || [])[i]) || 0));
      const vb = Math.max(0, Math.floor(Number((b || [])[i]) || 0));
      out[i] = Math.max(va, vb);
    }
    return out;
  }

  function mergeHandwritingEntries(localList, cloudList) {
    const byId = new Map();
    const put = (item) => {
      if (!item || typeof item !== "object" || !item.id) return;
      const existing = byId.get(item.id);
      if (!existing) {
        byId.set(item.id, { ...item });
      } else {
        byId.set(item.id, {
          ...(existing.createdAtMs >= (item.createdAtMs || 0) ? existing : item),
          protected: Boolean(existing.protected || item.protected)
        });
      }
    };
    (localList || []).forEach(put);
    (cloudList || []).forEach(put);
    return Array.from(byId.values()).sort((x, y) => (Number(y.createdAtMs) || 0) - (Number(x.createdAtMs) || 0));
  }

  function mergePayloads(localFull, cloudCore, cloudHwEntries) {
    const lp = localFull.progress || {};
    const cp = cloudCore.progress || {};
    const solvedIds = unionArr(lp.solvedIds, cp.solvedIds);
    const solvedSet = new Set(solvedIds);
    const reviewIds = unionArr(lp.reviewIds, cp.reviewIds).filter((id) => !solvedSet.has(id));
    const reviewSet = new Set(reviewIds);
    const pastReviewIds = unionArr(unionArr(lp.pastReviewIds, cp.pastReviewIds), reviewIds);
    const unlearnedIds = unionArr(lp.unlearnedIds, cp.unlearnedIds).filter((id) => !solvedSet.has(id) && !reviewSet.has(id));

    const lrp = localFull.readingProgress || {};
    const crp = cloudCore.readingProgress || {};
    const rSolvedIds = unionArr(lrp.solvedIds, crp.solvedIds);
    const rSolvedSet = new Set(rSolvedIds);
    const rReviewIds = unionArr(lrp.reviewIds, crp.reviewIds).filter((id) => !rSolvedSet.has(id));

    const lsl = localFull.studyLog || {};
    const csl = cloudCore.studyLog || {};
    const daily = mergeMaxMap(lsl.daily, csl.daily);
    const dailySolved = mergeMaxMap(lsl.dailySolved, csl.dailySolved);
    const byCourse = mergeMaxMap(lsl.byCourse, csl.byCourse);
    const byCourseSolved = mergeMaxMap(lsl.byCourseSolved, csl.byCourseSolved);
    const sumDailySec = Object.values(daily).reduce((acc, v) => acc + v, 0);
    const sumDailySolved = Object.values(dailySolved).reduce((acc, v) => acc + v, 0);

    const sessionMap = new Map();
    [].concat(lsl.sessions || [], csl.sessions || []).forEach((s) => {
      if (!s || !s.startAt) return;
      const key = `${s.startAt}|${s.course || ""}`;
      const prev = sessionMap.get(key);
      if (!prev || (s.sec || 0) > (prev.sec || 0) || (s.solved || 0) > (prev.solved || 0)) {
        sessionMap.set(key, {
          ...s,
          sec: Math.max(s.sec || 0, prev ? prev.sec || 0 : 0),
          solved: Math.max(s.solved || 0, prev ? prev.solved || 0 : 0)
        });
      }
    });
    const sessions = Array.from(sessionMap.values())
      .sort((a, b) => String(b.startAt || "").localeCompare(String(a.startAt || "")))
      .slice(0, 300);

    const lcs = localFull.comboStore || {};
    const ccs = cloudCore.comboStore || {};
    const useLocalCombo = (lcs.currentCombo || 0) >= (ccs.currentCombo || 0);

    const sheetMap = new Map();
    [].concat((localFull.sheetStore && localFull.sheetStore.sheets) || [], (cloudCore.sheetStore && cloudCore.sheetStore.sheets) || []).forEach((s) => {
      if (!s || !s.no) return;
      sheetMap.set(s.no, { ...s, questionIds: Array.isArray(s.questionIds) ? s.questionIds.slice() : [] });
    });

    const localPin = localFull.parentAuth && localFull.parentAuth.pinHash;
    const mergedParentAuth = localPin ? localFull.parentAuth : (cloudCore.parentAuth || localFull.parentAuth);

    const mergedHw = mergeHandwritingEntries(localFull.handwritingHistory || [], cloudHwEntries || []);

    return {
      app: "kanji-quest-g4",
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      progress: {
        solvedIds,
        reviewIds,
        pastReviewIds,
        unlearnedIds,
        kanjiWeakness: mergeMaxMap(lp.kanjiWeakness, cp.kanjiWeakness)
      },
      readingProgress: {
        solvedIds: rSolvedIds,
        reviewIds: rReviewIds
      },
      tracingScores: mergeMaxMap(localFull.tracingScores, cloudCore.tracingScores),
      handwritingHistory: mergedHw,
      handwritingPrefs: localFull.handwritingPrefs || cloudCore.handwritingPrefs || { maxItems: 200, retentionDays: 0 },
      parentAuth: mergedParentAuth || { pinHash: "", recoveryEmailHash: "", recoveryEmailMask: "" },
      studyLog: {
        version: 2,
        totalSec: Math.max(lsl.totalSec || 0, csl.totalSec || 0, sumDailySec),
        daily,
        byHour: mergeMaxArray24(lsl.byHour, csl.byHour),
        byCourse: { general: 0, prefecture: 0, special: 0, review: 0, all: 0, practice: 0, reading: 0, tracing: 0, ...byCourse },
        totalSolved: Math.max(lsl.totalSolved || 0, csl.totalSolved || 0, sumDailySolved),
        dailySolved,
        byHourSolved: mergeMaxArray24(lsl.byHourSolved, csl.byHourSolved),
        byCourseSolved: { general: 0, prefecture: 0, special: 0, review: 0, all: 0, practice: 0, reading: 0, tracing: 0, ...byCourseSolved },
        sessions
      },
      comboStore: {
        currentCombo: useLocalCombo ? (lcs.currentCombo || 0) : (ccs.currentCombo || 0),
        bestCombo: Math.max(lcs.bestCombo || 0, ccs.bestCombo || 0),
        recentKanji: (useLocalCombo ? (lcs.recentKanji || []) : (ccs.recentKanji || [])).slice(-KQ.COMBO_RECENT_WINDOW)
      },
      sheetStore: {
        nextSeq: Math.max(
          (localFull.sheetStore && localFull.sheetStore.nextSeq) || 1,
          (cloudCore.sheetStore && cloudCore.sheetStore.nextSeq) || 1
        ),
        sheets: Array.from(sheetMap.values())
      },
      prefs: { ...(cloudCore.prefs || {}), ...(localFull.prefs || {}) }
    };
  }

  function applyCloudDataToLocal(cloudCore, cloudHwEntries, syncedAtMs) {
    applyingRemote = true;
    try {
      const payload = {
        ...cloudCore,
        app: "kanji-quest-g4",
        handwritingHistory: Array.isArray(cloudHwEntries) ? cloudHwEntries : []
      };
      KQ.applyBackupPayload(payload);
      if (currentUser) {
        writeSyncMeta(currentUser.uid, syncedAtMs || Date.now());
      }
      dirtyProgress = false;
      dirtyHandwriting = false;
    } finally {
      applyingRemote = false;
    }
  }

  // ---------- Firestore 読み書き ----------
  async function upsertProfile(user) {
    const path = `users/${user.uid}`;
    const ref = doc(db, "users", user.uid);
    const profileFields = {
      displayName: safeStr(user.displayName || "", 100),
      photoURL: normalizePhotoUrl(user.photoURL || "")
    };
    try {
      const snap = await getDoc(ref);
      remoteExists.profile = snap.exists();
      if (!remoteExists.profile) {
        await setDoc(ref, {
          uid: user.uid,
          ...profileFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        remoteExists.profile = true;
      } else {
        await updateDoc(ref, {
          ...profileFields,
          updatedAt: serverTimestamp()
        });
      }
    } catch (err) {
      if (err && err.code === "not-found") {
        await setDoc(ref, {
          uid: user.uid,
          ...profileFields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        remoteExists.profile = true;
        return;
      }
      handleFirestoreError(err, remoteExists.profile ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  }

  async function writeProgressDoc(user, fullPayload) {
    const path = `users/${user.uid}/sync/progress`;
    const ref = doc(db, "users", user.uid, "sync", "progress");
    const { fields } = buildCoreProgressDocPayload(fullPayload);
    try {
      if (!remoteExists.progress) {
        await setDoc(ref, {
          ownerId: user.uid,
          ...fields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        remoteExists.progress = true;
      } else {
        await updateDoc(ref, {
          ...fields,
          updatedAt: serverTimestamp()
        });
      }
    } catch (err) {
      if (err && err.code === "not-found") {
        await setDoc(ref, {
          ownerId: user.uid,
          ...fields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        remoteExists.progress = true;
        return fields.updatedAtMs;
      }
      handleFirestoreError(err, remoteExists.progress ? OperationType.UPDATE : OperationType.CREATE, path);
    }
    return fields.updatedAtMs;
  }

  async function writeHandwritingDoc(user, rawEntries) {
    const path = `users/${user.uid}/sync/handwriting`;
    const ref = doc(db, "users", user.uid, "sync", "handwriting");
    const { fields } = buildHandwritingDocPayload(rawEntries);
    try {
      if (!remoteExists.handwriting) {
        await setDoc(ref, {
          ownerId: user.uid,
          ...fields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        remoteExists.handwriting = true;
      } else {
        await updateDoc(ref, {
          ...fields,
          updatedAt: serverTimestamp()
        });
      }
    } catch (err) {
      if (err && err.code === "not-found") {
        await setDoc(ref, {
          ownerId: user.uid,
          ...fields,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        remoteExists.handwriting = true;
        return fields.updatedAtMs;
      }
      handleFirestoreError(err, remoteExists.handwriting ? OperationType.UPDATE : OperationType.CREATE, path);
    }
    return fields.updatedAtMs;
  }

  async function fetchCloudState(user) {
    const progressPath = `users/${user.uid}/sync/progress`;
    const hwPath = `users/${user.uid}/sync/handwriting`;
    let progressSnap = null;
    let hwSnap = null;

    try {
      progressSnap = await getDoc(doc(db, "users", user.uid, "sync", "progress"));
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, progressPath);
    }
    try {
      hwSnap = await getDoc(doc(db, "users", user.uid, "sync", "handwriting"));
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, hwPath);
    }

    remoteExists.progress = Boolean(progressSnap && progressSnap.exists());
    remoteExists.handwriting = Boolean(hwSnap && hwSnap.exists());

    let cloudCore = null;
    let cloudProgressMeta = null;
    if (remoteExists.progress) {
      const data = progressSnap.data();
      try {
        cloudCore = JSON.parse(data.payloadJson);
        cloudProgressMeta = {
          masteredCount: data.masteredCount || 0,
          totalSolved: data.totalSolved || 0,
          totalSec: data.totalSec || 0,
          updatedAtMs: data.updatedAtMs || 0
        };
      } catch (err) {
        console.warn("クラウド進捗データの解析に失敗しました:", err);
      }
    }

    let cloudHwEntries = [];
    let cloudHwMeta = null;
    if (remoteExists.handwriting) {
      const data = hwSnap.data();
      try {
        const arr = JSON.parse(data.entriesJson);
        cloudHwEntries = Array.isArray(arr) ? arr : [];
        cloudHwMeta = {
          entryCount: data.entryCount || cloudHwEntries.length,
          protectedCount: data.protectedCount || 0,
          updatedAtMs: data.updatedAtMs || 0
        };
      } catch (err) {
        console.warn("クラウド手書き履歴の解析に失敗しました:", err);
      }
    }

    return { cloudCore, cloudProgressMeta, cloudHwEntries, cloudHwMeta };
  }

  async function uploadBothNow(user, payloadOverride, showSuccess) {
    if (!user) return;
    clearTimeout(progressTimer);
    clearTimeout(handwritingTimer);
    progressTimer = null;
    handwritingTimer = null;
    dirtyProgress = false;
    dirtyHandwriting = false;
    syncStatus = "syncing";
    syncUI();

    const fullPayload = payloadOverride || KQ.buildBackupPayload();
    try {
      const pTs = await writeProgressDoc(user, fullPayload);
      const hTs = await writeHandwritingDoc(user, fullPayload.handwritingHistory || []);
      writeSyncMeta(user.uid, Math.max(pTs || 0, hTs || 0, Date.now()));
      syncStatus = "synced";
      syncUI();
      if (showSuccess) {
        showFeedback(`✅ クラウドに保存しました（${formatTimestamp(lastSyncedAtMs)}）`, false);
      }
    } catch (err) {
      dirtyProgress = true;
      dirtyHandwriting = true;
      syncStatus = "error";
      syncUI();
      showFeedback("⚠️ クラウドへの保存に失敗しました。通信状態やログイン状態をご確認ください。", true);
      throw err;
    }
  }

  function scheduleUpload(scope, opts) {
    if (!currentUser || applyingRemote || pendingConflict) return;
    const lowPriority = Boolean(opts && opts.lowPriority);

    if (scope === "progress" || scope === "both") {
      dirtyProgress = true;
      if (lowPriority && progressTimer) {
        // すでに送信予定タイマーがある場合は遅延上書きしない
      } else {
        clearTimeout(progressTimer);
        progressTimer = setTimeout(() => {
          progressTimer = null;
          flushPendingWrites();
        }, lowPriority ? DEBOUNCE_LOW_PRIORITY_MS : DEBOUNCE_PROGRESS_MS);
      }
    }

    if (scope === "handwriting" || scope === "both") {
      dirtyHandwriting = true;
      clearTimeout(handwritingTimer);
      handwritingTimer = setTimeout(() => {
        handwritingTimer = null;
        flushPendingWrites();
      }, DEBOUNCE_HANDWRITING_MS);
    }

    if (syncStatus === "synced" || syncStatus === "error") {
      syncStatus = "dirty";
      syncUI();
    }
  }

  async function flushPendingWrites() {
    if (!currentUser || applyingRemote || pendingConflict) return;
    if (!dirtyProgress && !dirtyHandwriting) return;
    if (activeUploadPromise) return activeUploadPromise;

    const doProg = dirtyProgress;
    const doHw = dirtyHandwriting;
    dirtyProgress = false;
    dirtyHandwriting = false;
    clearTimeout(progressTimer);
    clearTimeout(handwritingTimer);
    progressTimer = null;
    handwritingTimer = null;

    syncStatus = "syncing";
    syncUI();

    activeUploadPromise = (async () => {
      try {
        const fullPayload = KQ.buildBackupPayload();
        let latestTs = lastSyncedAtMs;
        if (doProg) {
          latestTs = Math.max(latestTs, (await writeProgressDoc(currentUser, fullPayload)) || 0);
        }
        if (doHw) {
          latestTs = Math.max(latestTs, (await writeHandwritingDoc(currentUser, fullPayload.handwritingHistory || [])) || 0);
        }
        writeSyncMeta(currentUser.uid, latestTs || Date.now());
        if (dirtyProgress || dirtyHandwriting) {
          syncStatus = "dirty";
        } else {
          syncStatus = "synced";
        }
        syncUI();
      } catch (err) {
        if (doProg) dirtyProgress = true;
        if (doHw) dirtyHandwriting = true;
        syncStatus = "error";
        syncUI();
        console.warn("自動同期に失敗しました:", err);
      } finally {
        activeUploadPromise = null;
      }
    })();

    return activeUploadPromise;
  }

  function showConflictPrompt(localPayload, cloudCore, cloudHwEntries, cloudProgressMeta, cloudHwMeta) {
    pendingConflict = {
      localPayload,
      cloudCore,
      cloudHwEntries,
      cloudProgressMeta,
      cloudHwMeta
    };
    syncStatus = "conflict";

    const localMastered = countTotalMasteredKanji(localPayload);
    const localSolved = (localPayload.studyLog && localPayload.studyLog.totalSolved) || 0;
    const localHw = (localPayload.handwritingHistory || []).length;
    const cloudMastered = (cloudProgressMeta && cloudProgressMeta.masteredCount) || countTotalMasteredKanji(cloudCore);
    const cloudSolved = (cloudProgressMeta && cloudProgressMeta.totalSolved) || (cloudCore.studyLog && cloudCore.studyLog.totalSolved) || 0;
    const cloudHw = (cloudHwMeta && cloudHwMeta.entryCount) || (cloudHwEntries || []).length;
    const cloudTime = formatTimestamp(cloudProgressMeta && cloudProgressMeta.updatedAtMs);

    if (els.conflictLocalStats) {
      els.conflictLocalStats.textContent = `クリア漢字 ${localMastered}字 ／ 累計 ${localSolved}問 ／ 手書き記録 ${localHw}件`;
    }
    if (els.conflictCloudStats) {
      els.conflictCloudStats.textContent = `クリア漢字 ${cloudMastered}字 ／ 累計 ${cloudSolved}問 ／ 手書き記録 ${cloudHw}件（${cloudTime}）`;
    }

    syncUI();
    // 保護者ロック解除中の場合のみ競合解消モーダルを自動で開く（未解除時は保護者タブ内に案内ボタンを表示）
    if (isParentUnlocked()) {
      openModal();
      showFeedback("この端末とクラウドの両方に学習記録があります。どう扱うか選んでください。", false);
    } else {
      showFeedback("この端末とクラウドの両方に学習記録があります。設定の「保護者」から統合方法を選んでください。", false);
    }
  }

  async function initialSyncForUser(user, forcePull) {
    syncStatus = "checking";
    pendingConflict = null;
    syncUI();

    try {
      await upsertProfile(user);
      const { cloudCore, cloudProgressMeta, cloudHwEntries, cloudHwMeta } = await fetchCloudState(user);
      const localPayload = KQ.buildBackupPayload();
      const localHasData = hasMeaningfulProgress(localPayload, localPayload.handwritingHistory);
      const cloudHasData = Boolean(cloudCore && hasMeaningfulProgress(cloudCore, cloudHwEntries));
      const meta = readSyncMeta();
      const cloudUpdatedAtMs = (cloudProgressMeta && cloudProgressMeta.updatedAtMs) || 0;

      if (forcePull) {
        if (!cloudCore) {
          syncStatus = "synced";
          syncUI();
          showFeedback("クラウドに保存された学習記録はまだありません。", false);
          return;
        }
        applyCloudDataToLocal(cloudCore, cloudHwEntries, cloudUpdatedAtMs || Date.now());
        syncStatus = "synced";
        syncUI();
        showFeedback(`✅ クラウドの学習記録を読み込みました（${formatTimestamp(lastSyncedAtMs)}）`, false);
        return;
      }

      if (cloudHasData && !localHasData) {
        applyCloudDataToLocal(cloudCore, cloudHwEntries, cloudUpdatedAtMs || Date.now());
        syncStatus = "synced";
        syncUI();
        showFeedback(`✅ クラウドの学習記録を読み込みました（クリア漢字 ${countTotalMasteredKanji(cloudCore)}字）`, false);
        return;
      }

      if (!cloudHasData && localHasData) {
        await uploadBothNow(user, localPayload, false);
        showFeedback("✅ この端末の学習記録をクラウドに保存しました。今後は自動で同期されます。", false);
        return;
      }

      if (!cloudHasData && !localHasData) {
        syncStatus = "synced";
        writeSyncMeta(user.uid, cloudUpdatedAtMs || 0);
        syncUI();
        return;
      }

      // 両方にデータがある場合：前回この端末と同期済みで更新時刻が一致すればそのまま同期済み扱い
      if (meta && meta.uid === user.uid && cloudUpdatedAtMs > 0 && meta.lastSyncedAtMs === cloudUpdatedAtMs) {
        syncStatus = "synced";
        lastSyncedAtMs = meta.lastSyncedAtMs;
        syncUI();
        return;
      }

      showConflictPrompt(localPayload, cloudCore, cloudHwEntries, cloudProgressMeta, cloudHwMeta);
    } catch (err) {
      syncStatus = "error";
      syncUI();
      showFeedback("⚠️ クラウド同期の初期確認に失敗しました。通信状態をご確認ください。", true);
      console.warn("Initial cloud sync failed:", err);
    }
  }

  // ---------- 認証アクション（保護者ロック解除中のみ実行可能） ----------
  async function handleSignIn() {
    if (!isParentUnlocked()) return;
    hideFallbackLink();
    showFeedback("", false);

    // Firebase Auth は 127.0.0.1 ではなく localhost を事前承認しているため自動正規化
    const standaloneUrl = new URL(window.location.href);
    if (standaloneUrl.hostname === "127.0.0.1") {
      standaloneUrl.hostname = "localhost";
      window.location.replace(standaloneUrl.toString());
      return;
    }

    if (window.self !== window.top) {
      showFallbackLink("埋め込みプレビュー内では Google ログインがブロックされることがあります。下のリンクからブラウザで開いてログインしてください。");
    }

    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      await signInWithPopup(auth, provider);
      hideFallbackLink();
      if (KQ.sfx && typeof KQ.sfx.modalOpen === "function") KQ.sfx.modalOpen();
    } catch (err) {
      const code = err && err.code ? String(err.code) : "";
      if (
        code === "auth/popup-blocked" ||
        code === "auth/popup-closed-by-user" ||
        code === "auth/cancelled-popup-request" ||
        code === "auth/unauthorized-domain"
      ) {
        showFallbackLink(
          code === "auth/unauthorized-domain"
            ? "このURLでの Google ログイン設定を反映中の可能性があります（数十秒後に再読み込みしてお試しください）。"
            : "ログイン画面がブロックされたか閉じられました。ポップアップを許可するか、下のリンクからブラウザで開いてログインしてください。"
        );
      } else {
        showFeedback("⚠️ Google ログインに失敗しました。しばらくしてからお試しください。", true);
      }
      console.warn("Google Sign-In error:", err);
    }
  }

  async function handleSignOut() {
    if (!isParentUnlocked()) return;
    if (dirtyProgress || dirtyHandwriting) {
      await flushPendingWrites();
    }
    clearTimeout(progressTimer);
    clearTimeout(handwritingTimer);
    progressTimer = null;
    handwritingTimer = null;
    pendingConflict = null;
    dirtyProgress = false;
    dirtyHandwriting = false;
    remoteExists.profile = false;
    remoteExists.progress = false;
    remoteExists.handwriting = false;
    try {
      await signOut(auth);
      showFeedback("ログアウトしました（この端末の学習記録はそのまま残ります）。", false);
      if (KQ.sfx && typeof KQ.sfx.modalClose === "function") KQ.sfx.modalClose();
    } catch (err) {
      showFeedback("⚠️ ログアウトに失敗しました。", true);
      console.warn("Sign-out error:", err);
    }
  }

  // ---------- イベント結線（ヘッダーラベルは表示専用のためクリック無効・操作は保護者タブのみ） ----------
  if (els.modalCloseBtn) els.modalCloseBtn.addEventListener("click", closeModal);
  if (els.modal) {
    els.modal.addEventListener("click", (e) => {
      if (e.target === els.modal) closeModal();
    });
  }

  if (els.modalSignInBtn) els.modalSignInBtn.addEventListener("click", handleSignIn);
  if (els.parentSignInBtn) els.parentSignInBtn.addEventListener("click", handleSignIn);
  if (els.parentResolveBtn) els.parentResolveBtn.addEventListener("click", openModal);
  if (els.modalSignOutBtn) els.modalSignOutBtn.addEventListener("click", handleSignOut);
  if (els.parentSignOutBtn) els.parentSignOutBtn.addEventListener("click", handleSignOut);

  const onManualPush = async () => {
    if (!currentUser || !isParentUnlocked()) return;
    try {
      await uploadBothNow(currentUser, null, true);
    } catch {}
  };
  const onManualPull = async () => {
    if (!currentUser || !isParentUnlocked()) return;
    await initialSyncForUser(currentUser, true);
  };

  if (els.modalPushBtn) els.modalPushBtn.addEventListener("click", onManualPush);
  if (els.parentPushBtn) els.parentPushBtn.addEventListener("click", onManualPush);
  if (els.modalPullBtn) els.modalPullBtn.addEventListener("click", onManualPull);
  if (els.parentPullBtn) els.parentPullBtn.addEventListener("click", onManualPull);

  if (els.conflictMergeBtn) {
    els.conflictMergeBtn.addEventListener("click", async () => {
      if (!pendingConflict || !currentUser || !isParentUnlocked()) return;
      const { localPayload, cloudCore, cloudHwEntries } = pendingConflict;
      pendingConflict = null;
      const merged = mergePayloads(localPayload, cloudCore, cloudHwEntries);
      applyCloudDataToLocal(merged, merged.handwritingHistory, Date.now());
      try {
        await uploadBothNow(currentUser, merged, false);
        showFeedback(`✅ データを統合してクラウドに保存しました（クリア漢字 ${countTotalMasteredKanji(merged)}字）`, false);
      } catch {}
      syncUI();
    });
  }

  if (els.conflictUseCloudBtn) {
    els.conflictUseCloudBtn.addEventListener("click", () => {
      if (!pendingConflict || !currentUser || !isParentUnlocked()) return;
      const { cloudCore, cloudHwEntries, cloudProgressMeta } = pendingConflict;
      pendingConflict = null;
      applyCloudDataToLocal(cloudCore, cloudHwEntries, (cloudProgressMeta && cloudProgressMeta.updatedAtMs) || Date.now());
      syncStatus = "synced";
      syncUI();
      showFeedback(`✅ クラウドの学習記録を読み込みました（クリア漢字 ${countTotalMasteredKanji(cloudCore)}字）`, false);
    });
  }

  if (els.conflictUseLocalBtn) {
    els.conflictUseLocalBtn.addEventListener("click", async () => {
      if (!pendingConflict || !currentUser || !isParentUnlocked()) return;
      const { localPayload } = pendingConflict;
      pendingConflict = null;
      try {
        await uploadBothNow(currentUser, localPayload, false);
        showFeedback("✅ この端末の学習記録でクラウドを更新しました。", false);
      } catch {}
      syncUI();
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && (dirtyProgress || dirtyHandwriting)) {
      flushPendingWrites();
    }
  });
  window.addEventListener("pagehide", () => {
    if (dirtyProgress || dirtyHandwriting) {
      flushPendingWrites();
    }
  });

  // ---------- グローバル連携フック ----------
  KQ.notifyCloudDirty = (scope, opts) => scheduleUpload(scope || "progress", opts);
  KQ.flushCloudSync = () => flushPendingWrites();
  KQ.openCloudSyncModal = openModal;
  KQ.closeCloudSyncModal = closeModal;

  window.KANJI_QUEST_CLOUD_API = {
    getStatus: () => ({
      enabled: true,
      signedIn: Boolean(currentUser),
      uid: currentUser ? currentUser.uid : null,
      email: currentUser ? currentUser.email : null,
      syncStatus,
      lastSyncedAtMs,
      dirtyProgress,
      dirtyHandwriting,
      projectId: firebaseConfig.projectId,
      databaseId: firebaseConfig.firestoreDatabaseId
    }),
    syncNow: () => (currentUser ? uploadBothNow(currentUser, null, false) : Promise.resolve()),
    pullNow: () => (currentUser ? initialSyncForUser(currentUser, true) : Promise.resolve()),
    signOut: handleSignOut
  };

  // ---------- 認証状態監視 ----------
  onAuthStateChanged(auth, (user) => {
    currentUser = user || null;
    if (!currentUser) {
      syncStatus = "signed_out";
      pendingConflict = null;
      lastSyncedAtMs = 0;
      syncUI();
      return;
    }
    const meta = readSyncMeta();
    if (meta && meta.uid === currentUser.uid) {
      lastSyncedAtMs = meta.lastSyncedAtMs;
    } else {
      lastSyncedAtMs = 0;
    }
    initialSyncForUser(currentUser, false);
  });
})();
