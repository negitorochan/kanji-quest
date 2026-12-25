// 漢字クエスト 保護者向け機能（4桁暗証番号認証・変更・再設定メール・設定/学年モーダル）
(function (KQ) {
  "use strict";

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
    KQ.parentAuth.pinHash = "";
    KQ.parentAuth.recoveryEmailHash = "";
    KQ.parentAuth.recoveryEmailMask = "";
    try {
      const raw = window.localStorage.getItem(KQ.PARENT_AUTH_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        if (typeof parsed.pinHash === "string") KQ.parentAuth.pinHash = parsed.pinHash;
        if (typeof parsed.recoveryEmailHash === "string") KQ.parentAuth.recoveryEmailHash = parsed.recoveryEmailHash;
        if (typeof parsed.recoveryEmailMask === "string") KQ.parentAuth.recoveryEmailMask = parsed.recoveryEmailMask;
      }
    } catch (_) {}
  }

  function saveParentAuth() {
    try {
      window.localStorage.setItem(KQ.PARENT_AUTH_STORAGE_KEY, JSON.stringify({
        pinHash: KQ.parentAuth.pinHash,
        recoveryEmailHash: KQ.parentAuth.recoveryEmailHash,
        recoveryEmailMask: KQ.parentAuth.recoveryEmailMask
      }));
    } catch (_) {}
  }

  function setParentRecoveryEmail(rawEmail) {
    const norm = normalizeEmail(rawEmail);
    if (!norm) {
      KQ.parentAuth.recoveryEmailHash = "";
      KQ.parentAuth.recoveryEmailMask = "";
      saveParentAuth();
      syncParentAuthUI();
      return { cleared: true };
    }
    if (!isValidEmail(norm)) {
      throw new Error("正しいメールアドレスの形式（例：name@example.com）で入力してください。");
    }
    KQ.parentAuth.recoveryEmailHash = hashEmail(norm);
    KQ.parentAuth.recoveryEmailMask = maskEmail(norm);
    saveParentAuth();
    syncParentAuthUI();
    return { cleared: false, mask: KQ.parentAuth.recoveryEmailMask };
  }

  function updatePinDots(container, count) {
    if (!container) return;
    const dots = container.querySelectorAll(".pin-dot");
    dots.forEach((dot, idx) => {
      dot.classList.toggle("is-filled", idx < count);
    });
  }

  function syncParentAuthUI() {
    const hasPin = Boolean(KQ.parentAuth.pinHash);
    const hasMail = Boolean(KQ.parentAuth.recoveryEmailHash);
    if (KQ.el.parentGateOpenBtn) {
      KQ.el.parentGateOpenBtn.textContent = hasPin
        ? "🔓 暗証番号を入力して開く"
        : "🔑 はじめての暗証番号を設定して開く";
    }
    if (KQ.el.parentAuthPill) {
      KQ.el.parentAuthPill.classList.toggle("is-ok", hasPin);
      KQ.el.parentAuthPill.textContent = hasPin ? "✅ 暗証番号 設定済み" : "未設定";
    }
    if (KQ.el.parentRecoveryEmailStatus) {
      const gasTxt = /^https:\/\//i.test(KQ.sheetSync.url) ? " ／ メール自動送信連携中" : "";
      KQ.el.parentRecoveryEmailStatus.textContent = hasMail
        ? `再設定用メールアドレス：${KQ.parentAuth.recoveryEmailMask}（登録済み${gasTxt}）`
        : "再設定用メールアドレス：未登録（暗証番号を忘れた時のため登録をおすすめします）";
    }
    if (KQ.el.parentPinForgotBtn) {
      KQ.el.parentPinForgotBtn.classList.toggle("hidden", !(hasPin && KQ.pinFlow.mode === "unlock"));
    }
  }

  function hidePinPanels() {
    if (KQ.el.parentPinPanel) KQ.el.parentPinPanel.classList.add("hidden");
    if (KQ.el.parentRecoveryBox) KQ.el.parentRecoveryBox.classList.add("hidden");
    if (KQ.el.parentPinMsg) KQ.el.parentPinMsg.classList.add("hidden");
    if (KQ.el.parentRecoveryMsg) KQ.el.parentRecoveryMsg.classList.add("hidden");
    if (KQ.el.parentGateOpenBtn && !KQ.state.parentUnlocked) KQ.el.parentGateOpenBtn.classList.remove("hidden");
    KQ.pinFlow.buffer = "";
    updatePinDots(KQ.el.parentPinDots, 0);
  }

  // 設定モーダル内で新しく開いたパネル（暗証番号テンキー等）が画面内に収まるよう自動スクロールする
  function scrollSettingsToElement(targetEl) {
    if (!targetEl) return;
    const run = () => {
      try {
        const container = KQ.el.settingsBody || (KQ.el.settingsModal && KQ.el.settingsModal.querySelector ? KQ.el.settingsModal.querySelector(".settings-body") : null);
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
    KQ.pinFlow.mode = mode;
    KQ.pinFlow.buffer = "";
    if (mode === "setup1" || mode === "reset1") KQ.pinFlow.firstPin = "";
    if (KQ.el.parentGateOpenBtn) KQ.el.parentGateOpenBtn.classList.add("hidden");
    if (KQ.el.parentRecoveryBox) KQ.el.parentRecoveryBox.classList.add("hidden");
    if (KQ.el.parentPinPanel) KQ.el.parentPinPanel.classList.remove("hidden");
    updatePinDots(KQ.el.parentPinDots, 0);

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
    if (KQ.el.parentPinTitle) KQ.el.parentPinTitle.textContent = titles[mode] || titles.unlock;
    if (KQ.el.parentPinSub) {
      const subText = subs[mode] || "";
      KQ.el.parentPinSub.textContent = subText;
      KQ.el.parentPinSub.classList.toggle("hidden", !subText);
    }
    if (KQ.el.parentPinMsg) {
      if (infoMsg) {
        KQ.showSettingsFeedback(KQ.el.parentPinMsg, infoMsg, false);
      } else {
        KQ.el.parentPinMsg.classList.add("hidden");
      }
    }
    syncParentAuthUI();
    scrollSettingsToElement(KQ.el.parentPinPanel);
  }

  function handleGatePinKey(key) {
    if (!KQ.el.parentPinPanel || KQ.el.parentPinPanel.classList.contains("hidden")) return;
    if (KQ.pinFlow.mode === "unlock" && KQ.pinFlow.lockUntilMs > Date.now()) {
      const sec = Math.max(1, Math.ceil((KQ.pinFlow.lockUntilMs - Date.now()) / 1000));
      KQ.showSettingsFeedback(KQ.el.parentPinMsg, `連続して間違えたため一時ロック中です（あと ${sec} 秒お待ちください）。`, true);
      KQ.sfx.retry();
      return;
    }

    if (key === "clear") {
      KQ.pinFlow.buffer = "";
      updatePinDots(KQ.el.parentPinDots, 0);
      KQ.sfx.modalClose();
      return;
    }
    if (key === "back") {
      KQ.pinFlow.buffer = KQ.pinFlow.buffer.slice(0, -1);
      updatePinDots(KQ.el.parentPinDots, KQ.pinFlow.buffer.length);
      KQ.sfx.modalClose();
      return;
    }
    if (!/^\d$/.test(String(key)) || KQ.pinFlow.buffer.length >= 4) return;

    KQ.pinFlow.buffer += String(key);
    updatePinDots(KQ.el.parentPinDots, KQ.pinFlow.buffer.length);
    KQ.sfx.click();

    if (KQ.pinFlow.buffer.length < 4) return;
    const entered = KQ.pinFlow.buffer;

    if (KQ.pinFlow.mode === "setup1") {
      KQ.pinFlow.firstPin = entered;
      startPinFlow("setup2");
      return;
    }
    if (KQ.pinFlow.mode === "setup2") {
      if (entered !== KQ.pinFlow.firstPin) {
        KQ.sfx.retry();
        KQ.pinFlow.firstPin = "";
        startPinFlow("setup1");
        KQ.showSettingsFeedback(KQ.el.parentPinMsg, "確認用の暗証番号が一致しませんでした。最初から入力してください。", true);
        return;
      }
      KQ.parentAuth.pinHash = hashPin(entered);
      saveParentAuth();
      KQ.pinFlow.failCount = 0;
      KQ.pinFlow.lockUntilMs = 0;
      setParentUnlocked(true);
      KQ.sfx.modalOpen();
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
      KQ.showSettingsFeedback(KQ.el.parentAuthMsg, mailMsg, false);
      return;
    }

    if (KQ.pinFlow.mode === "reset1") {
      KQ.pinFlow.firstPin = entered;
      startPinFlow("reset2");
      return;
    }
    if (KQ.pinFlow.mode === "reset2") {
      if (entered !== KQ.pinFlow.firstPin) {
        KQ.sfx.retry();
        KQ.pinFlow.firstPin = "";
        startPinFlow("reset1");
        KQ.showSettingsFeedback(KQ.el.parentPinMsg, "確認用の暗証番号が一致しませんでした。もう一度新しい4桁を入力してください。", true);
        return;
      }
      KQ.parentAuth.pinHash = hashPin(entered);
      saveParentAuth();
      KQ.pinFlow.failCount = 0;
      KQ.pinFlow.lockUntilMs = 0;
      KQ.pinFlow.pendingCode = "";
      KQ.pinFlow.pendingCodeExpireMs = 0;
      setParentUnlocked(true);
      KQ.sfx.modalOpen();
      KQ.showSettingsFeedback(KQ.el.parentAuthMsg, "✅ 新しい暗証番号を再設定しました！", false);
      return;
    }

    // ロック解除モード
    if (hashPin(entered) === KQ.parentAuth.pinHash) {
      KQ.pinFlow.failCount = 0;
      KQ.pinFlow.lockUntilMs = 0;
      setParentUnlocked(true);
      KQ.sfx.modalOpen();
    } else {
      KQ.pinFlow.failCount += 1;
      KQ.pinFlow.buffer = "";
      updatePinDots(KQ.el.parentPinDots, 0);
      KQ.sfx.retry();
      if (KQ.pinFlow.failCount >= 5) {
        KQ.pinFlow.lockUntilMs = Date.now() + 30000;
        KQ.pinFlow.failCount = 0;
        KQ.showSettingsFeedback(KQ.el.parentPinMsg, "5回連続で間違えたため、30秒間ロックしました。暗証番号を忘れた場合は下から再設定できます。", true);
      } else {
        KQ.showSettingsFeedback(KQ.el.parentPinMsg, `暗証番号が違います。（あと ${5 - KQ.pinFlow.failCount} 回で一時ロック）`, true);
      }
    }
  }

  function openPinRecoveryPanel() {
    if (KQ.el.parentPinPanel) KQ.el.parentPinPanel.classList.add("hidden");
    if (KQ.el.parentRecoveryBox) KQ.el.parentRecoveryBox.classList.remove("hidden");
    if (KQ.el.parentRecoveryMsg) KQ.el.parentRecoveryMsg.classList.add("hidden");
    if (KQ.el.parentRecoveryVerifyCodeBtn) KQ.el.parentRecoveryVerifyCodeBtn.classList.add("hidden");
    const hasMail = Boolean(KQ.parentAuth.recoveryEmailHash);
    const hasGas = /^https:\/\//i.test(KQ.sheetSync.url);
    if (KQ.el.parentRecoveryHint) {
      KQ.el.parentRecoveryHint.textContent = hasMail
        ? `登録中のメールアドレス：${KQ.parentAuth.recoveryEmailMask}（${hasGas ? "確認後、6桁の再設定コードをメール送信します" : "登録メールアドレスを入力して本人確認を行います"}）`
        : "再設定用メールアドレスが登録されていないため、メールからの再設定は利用できません。";
    }
    if (KQ.el.parentRecoveryStartBtn) KQ.el.parentRecoveryStartBtn.disabled = !hasMail;
    scrollSettingsToElement(KQ.el.parentRecoveryBox);
  }

  async function sendPinResetCodeViaGas(email, code) {
    if (!/^https:\/\//i.test(KQ.sheetSync.url) || typeof fetch !== "function") return false;
    try {
      await fetch(KQ.sheetSync.url, {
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
    if (!KQ.parentAuth.recoveryEmailHash) {
      KQ.showSettingsFeedback(KQ.el.parentRecoveryMsg, "再設定用メールアドレスが未登録です。", true);
      return;
    }
    const entered = window.prompt(
      `登録している再設定用メールアドレスを入力してください\n（ヒント：${KQ.parentAuth.recoveryEmailMask}）`,
      ""
    );
    if (entered === null) return;
    if (hashEmail(entered) !== KQ.parentAuth.recoveryEmailHash) {
      KQ.sfx.retry();
      KQ.showSettingsFeedback(KQ.el.parentRecoveryMsg, "登録されているメールアドレスと一致しませんでした。", true);
      return;
    }

    // Google Apps Script連携が設定済みの場合は6桁コードをメール自動送信して2段階確認
    if (/^https:\/\//i.test(KQ.sheetSync.url)) {
      const code = String(Math.floor(100000 + Math.random() * 900000));
      KQ.pinFlow.pendingCode = code;
      KQ.pinFlow.pendingCodeExpireMs = Date.now() + 10 * 60 * 1000;
      const sent = await sendPinResetCodeViaGas(normalizeEmail(entered), code);
      if (sent) {
        KQ.sfx.click();
        if (KQ.el.parentRecoveryVerifyCodeBtn) KQ.el.parentRecoveryVerifyCodeBtn.classList.remove("hidden");
        KQ.showSettingsFeedback(
          KQ.el.parentRecoveryMsg,
          `📧 ${KQ.parentAuth.recoveryEmailMask} へ6桁の再設定コードを送信しました。「届いた6桁コードを入力」から入力してください。`,
          false
        );
        return;
      }
    }

    // GAS未設定（またはオフライン）時はメールアドレス完全一致確認のみで再設定ステップへ
    KQ.sfx.click();
    startPinFlow("reset1", "✅ メールアドレスを確認しました。新しい4桁の暗証番号を入力してください。");
  }

  function verifyRecoveryCodePrompt() {
    if (!KQ.pinFlow.pendingCode || Date.now() > KQ.pinFlow.pendingCodeExpireMs) {
      KQ.showSettingsFeedback(KQ.el.parentRecoveryMsg, "再設定コードの有効期限が切れました。もう一度メールアドレス確認からやり直してください。", true);
      return;
    }
    const entered = window.prompt("メールに届いた6桁の再設定コードを入力してください：", "");
    if (entered === null) return;
    if (String(entered).trim() !== KQ.pinFlow.pendingCode) {
      KQ.sfx.retry();
      KQ.showSettingsFeedback(KQ.el.parentRecoveryMsg, "再設定コードが一致しません。メールの内容をご確認ください。", true);
      return;
    }
    KQ.sfx.click();
    startPinFlow("reset1", "✅ 再設定コードを確認しました。新しい4桁の暗証番号を入力してください。");
  }

  // ロック解除後：暗証番号の変更フロー（現在4桁 → 新4桁 → 新4桁確認）
  function closeChangePinPanel() {
    KQ.changePinFlow.active = false;
    KQ.changePinFlow.buffer = "";
    KQ.changePinFlow.firstPin = "";
    if (KQ.el.parentPinChangePanel) KQ.el.parentPinChangePanel.classList.add("hidden");
    updatePinDots(KQ.el.parentChangeDots, 0);
  }

  function startChangePinFlow(step) {
    KQ.changePinFlow.active = true;
    KQ.changePinFlow.step = step;
    KQ.changePinFlow.buffer = "";
    if (step === "current") KQ.changePinFlow.firstPin = "";
    if (KQ.el.parentPinChangePanel) KQ.el.parentPinChangePanel.classList.remove("hidden");
    updatePinDots(KQ.el.parentChangeDots, 0);
    const labels = {
      current: "【変更 1/3】現在の暗証番号（4桁）を入力してください",
      new1: "【変更 2/3】新しい暗証番号（4桁）を入力してください",
      new2: "【変更 3/3】確認のため、もう一度新しい4桁を入力してください"
    };
    if (KQ.el.parentChangeTitle) KQ.el.parentChangeTitle.textContent = labels[step] || labels.current;
    scrollSettingsToElement(KQ.el.parentPinChangePanel);
  }

  function handleChangePinKey(key) {
    if (!KQ.changePinFlow.active || !KQ.el.parentPinChangePanel || KQ.el.parentPinChangePanel.classList.contains("hidden")) return;
    if (key === "clear") {
      KQ.changePinFlow.buffer = "";
      updatePinDots(KQ.el.parentChangeDots, 0);
      KQ.sfx.modalClose();
      return;
    }
    if (key === "back") {
      KQ.changePinFlow.buffer = KQ.changePinFlow.buffer.slice(0, -1);
      updatePinDots(KQ.el.parentChangeDots, KQ.changePinFlow.buffer.length);
      KQ.sfx.modalClose();
      return;
    }
    if (!/^\d$/.test(String(key)) || KQ.changePinFlow.buffer.length >= 4) return;
    KQ.changePinFlow.buffer += String(key);
    updatePinDots(KQ.el.parentChangeDots, KQ.changePinFlow.buffer.length);
    KQ.sfx.click();

    if (KQ.changePinFlow.buffer.length < 4) return;
    const entered = KQ.changePinFlow.buffer;

    if (KQ.changePinFlow.step === "current") {
      if (KQ.parentAuth.pinHash && hashPin(entered) !== KQ.parentAuth.pinHash) {
        KQ.sfx.retry();
        KQ.changePinFlow.buffer = "";
        updatePinDots(KQ.el.parentChangeDots, 0);
        KQ.showSettingsFeedback(KQ.el.parentAuthMsg, "現在の暗証番号が違います。", true);
        return;
      }
      if (KQ.el.parentAuthMsg) KQ.el.parentAuthMsg.classList.add("hidden");
      startChangePinFlow("new1");
      return;
    }
    if (KQ.changePinFlow.step === "new1") {
      KQ.changePinFlow.firstPin = entered;
      startChangePinFlow("new2");
      return;
    }
    if (KQ.changePinFlow.step === "new2") {
      if (entered !== KQ.changePinFlow.firstPin) {
        KQ.sfx.retry();
        KQ.changePinFlow.firstPin = "";
        startChangePinFlow("new1");
        KQ.showSettingsFeedback(KQ.el.parentAuthMsg, "確認用の新しい暗証番号が一致しませんでした。もう一度入力してください。", true);
        return;
      }
      KQ.parentAuth.pinHash = hashPin(entered);
      saveParentAuth();
      closeChangePinPanel();
      syncParentAuthUI();
      KQ.sfx.modalOpen();
      KQ.showSettingsFeedback(KQ.el.parentAuthMsg, "✅ 暗証番号を新しい4桁に変更しました！", false);
    }
  }

  // 保護者向け機能：全メニューを折りたたみ／個別クリックで展開
  function collapseAllParentAccordions() {
    (KQ.el.parentAccItems || []).forEach((item) => {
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
    (KQ.el.parentAccItems || []).forEach((item) => {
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
    KQ.state.parentUnlocked = Boolean(unlocked);
    if (KQ.el.parentLockPill) {
      KQ.el.parentLockPill.classList.toggle("is-ok", KQ.state.parentUnlocked);
      KQ.el.parentLockPill.textContent = KQ.state.parentUnlocked ? "🔓 ロック解除中" : "🔒 ロック中";
    }
    if (KQ.el.parentGateBox) KQ.el.parentGateBox.classList.toggle("hidden", KQ.state.parentUnlocked);
    if (KQ.el.parentZoneContent) KQ.el.parentZoneContent.classList.toggle("hidden", !KQ.state.parentUnlocked);
    closeChangePinPanel();
    collapseAllParentAccordions();
    if (!KQ.state.parentUnlocked) {
      hidePinPanels();
    }
    syncParentAuthUI();
    if (KQ.state.parentUnlocked && KQ.el.parentZoneContent) {
      scrollSettingsToElement(KQ.el.parentZoneContent);
    }
  }

  const SETTINGS_TAB_TITLES = {
    font: "🔤 フォントを{選|えら}ぶ",
    pen: "🖌️ {筆|ふで}タイプを{選|えら}ぶ",
    effect: "✨ {筆|ふで}エフェクトを{選|えら}ぶ",
    sound: "🔊 {効果音|こうかおん}",
    parent: "🔒 {保護者|ほごしゃ}むけ{機能|きのう}"
  };

  function syncSettingsModalTitle() {
    if (!KQ.el.settingsModalTitle) return;
    if (KQ.state.settingsSingleMode) {
      const tpl = SETTINGS_TAB_TITLES[KQ.state.activeSettingsTab] || "⚙️ {設定|せってい}";
      KQ.el.settingsModalTitle.textContent = KQ.formatForGrade(tpl);
    } else {
      KQ.el.settingsModalTitle.textContent = KQ.formatForGrade("⚙️ {設定|せってい}");
    }
  }

  function setSettingsTab(tabKey, opts) {
    if (typeof KQ.stopEffectPreview === "function") KQ.stopEffectPreview();
    const valid = ["font", "pen", "effect", "sound", "parent"];
    const normalized = valid.includes(tabKey) ? tabKey : "font";
    KQ.state.activeSettingsTab = normalized;
    if (KQ.el.settingsTabButtons) {
      KQ.el.settingsTabButtons.forEach((btn) => {
        const active = btn.dataset.settingsTab === normalized;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
    }
    if (KQ.el.settingsTabPanes) {
      KQ.el.settingsTabPanes.forEach((pane) => {
        pane.classList.toggle("hidden", pane.dataset.settingsPane !== normalized);
      });
    }
    syncSettingsModalTitle();
    if (KQ.el.settingsBody) {
      KQ.el.settingsBody.classList.toggle("is-font-pane", normalized === "font");
      KQ.el.settingsBody.scrollTop = 0;
      const fontScroll = KQ.el.settingsBody.querySelector ? KQ.el.settingsBody.querySelector(".font-scroll-area") : null;
      if (fontScroll) fontScroll.scrollTop = 0;
    }
    if (!(opts && opts.silent)) KQ.sfx.click();
  }

  function openSettingsModal(opts) {
    const wasOpen = KQ.el.settingsModal && !KQ.el.settingsModal.classList.contains("hidden");
    const tab = opts && opts.tab ? opts.tab : "font";
    const singleMode = Boolean(opts && opts.singleMode);
    KQ.state.settingsSingleMode = singleMode;
    if (KQ.el.settingsDialog) {
      KQ.el.settingsDialog.classList.toggle("is-single-pane", singleMode);
    }
    if (KQ.el.settingsTabs) {
      KQ.el.settingsTabs.classList.toggle("hidden", singleMode);
    }
    if (KQ.el.settingsVersionFoot) {
      KQ.el.settingsVersionFoot.classList.toggle("hidden", singleMode);
    }
    KQ.flushStudyTime();
    KQ.syncVersionUI();
    KQ.syncSoundUI();
    if (typeof KQ.syncPenStyleUI === "function") KQ.syncPenStyleUI();
    if (typeof KQ.syncPenColorUI === "function") KQ.syncPenColorUI();
    if (typeof KQ.syncPenEffectUI === "function") KQ.syncPenEffectUI();
    KQ.syncPwaStatusUI();
    KQ.syncSheetSyncUI();
    KQ.syncHandwritingPrefsUI();
    syncParentAuthUI();
    KQ.renderFontOptions();
    KQ.ensureKanjiFontsLoaded();
    setParentUnlocked(false);
    setSettingsTab(tab, { silent: true });
    if (KQ.el.backupStatusMsg) KQ.el.backupStatusMsg.classList.add("hidden");
    if (KQ.el.sheetSyncMsg) KQ.el.sheetSyncMsg.classList.add("hidden");
    if (KQ.el.hwLogSettingsMsg) KQ.el.hwLogSettingsMsg.classList.add("hidden");
    if (KQ.el.parentAuthMsg) KQ.el.parentAuthMsg.classList.add("hidden");
    if (KQ.el.parentResetMsg) KQ.el.parentResetMsg.classList.add("hidden");
    KQ.el.settingsModal.classList.remove("hidden");
    if (!wasOpen && !(opts && opts.silent)) KQ.sfx.modalOpen();
  }

  function closeSettingsModal(opts) {
    if (typeof KQ.stopEffectPreview === "function") KQ.stopEffectPreview();
    const wasOpen = KQ.el.settingsModal && !KQ.el.settingsModal.classList.contains("hidden");
    KQ.el.settingsModal.classList.add("hidden");
    setParentUnlocked(false);
    if (wasOpen && !(opts && opts.silent)) KQ.sfx.modalClose();
    KQ.resumeStudyClockAnchor();
  }

  // 学年変更モーダル（小4・小6対応、他学年も順次拡張可能）
  function renderGradeOptions() {
    if (!KQ.el.gradeOptionGrid) return;
    const activePackGrade = KQ.getActiveGradePack().grade;
    KQ.el.gradeOptionGrid.innerHTML = KQ.GRADE_CATALOG.map((item) => {
      const isActive = item.grade === activePackGrade;
      const titleText = KQ.formatForGrade(`{小|しょう}${item.grade}`);
      const countText = KQ.formatForGrade(`{全|ぜん}${item.kanjiCount}{字|じ}`);
      const badgeText = item.available
        ? KQ.formatForGrade(isActive ? `{学習中|がくしゅうちゅう}（${item.questionCount}{問|もん}）` : `{全|ぜん}${item.questionCount}{問|もん}`)
        : "じゅんびちゅう";
      return `
        <button type="button" class="grade-option-card ${isActive ? "is-active" : ""} ${item.available ? "" : "is-soon"}" data-grade-choice="${item.grade}" role="radio" aria-checked="${isActive}">
          <span class="grade-option-title">${KQ.escapeHtml(titleText)}</span>
          <span class="grade-option-count">${KQ.escapeHtml(countText)}</span>
          <span class="grade-option-badge">${KQ.escapeHtml(badgeText)}</span>
        </button>
      `;
    }).join("");

    KQ.el.gradeOptionGrid.querySelectorAll("[data-grade-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const g = Number(btn.dataset.gradeChoice);
        const item = KQ.GRADE_CATALOG.find((x) => x.grade === g);
        if (!item) return;
        if (item.available) {
          if (KQ.el.gradeSoonNotice) KQ.el.gradeSoonNotice.classList.add("hidden");
          KQ.setStudyGrade(g);
          closeGradeModal();
        } else if (KQ.el.gradeSoonNotice) {
          KQ.sfx.click();
          const availText = KQ.getAvailableGradePacks()
            .map((p) => `{小|しょう}${p.grade}（{全|ぜん}${p.kanjiList.length}{字|じ}・${p.questions.length}{問|もん}）`)
            .join("・");
          KQ.el.gradeSoonNotice.textContent = KQ.formatForGrade(
            `📢 {小|しょう}${g}{漢字|かんじ}の{問題集|もんだいしゅう}は ただいまじゅんびちゅうです！いまは ${availText}であそべます。`
          );
          KQ.el.gradeSoonNotice.classList.remove("hidden");
        }
      });
    });
  }

  function openGradeModal(opts) {
    const wasOpen = KQ.el.gradeModal && !KQ.el.gradeModal.classList.contains("hidden");
    KQ.flushStudyTime();
    if (KQ.el.gradeSoonNotice) KQ.el.gradeSoonNotice.classList.add("hidden");
    renderGradeOptions();
    if (KQ.el.gradeModal) KQ.el.gradeModal.classList.remove("hidden");
    if (!wasOpen && !(opts && opts.silent)) KQ.sfx.modalOpen();
  }

  function closeGradeModal(opts) {
    const wasOpen = KQ.el.gradeModal && !KQ.el.gradeModal.classList.contains("hidden");
    if (KQ.el.gradeModal) KQ.el.gradeModal.classList.add("hidden");
    if (wasOpen && !(opts && opts.silent)) KQ.sfx.modalClose();
    KQ.resumeStudyClockAnchor();
  }

  Object.assign(KQ, {
    hashSecret,
    hashPin,
    normalizeEmail,
    isValidEmail,
    hashEmail,
    maskEmail,
    loadParentAuth,
    saveParentAuth,
    setParentRecoveryEmail,
    updatePinDots,
    syncParentAuthUI,
    hidePinPanels,
    scrollSettingsToElement,
    startPinFlow,
    handleGatePinKey,
    openPinRecoveryPanel,
    sendPinResetCodeViaGas,
    startPinRecoveryByEmail,
    verifyRecoveryCodePrompt,
    closeChangePinPanel,
    startChangePinFlow,
    handleChangePinKey,
    collapseAllParentAccordions,
    toggleParentAccordion,
    setParentUnlocked,
    syncSettingsModalTitle,
    setSettingsTab,
    openSettingsModal,
    closeSettingsModal,
    renderGradeOptions,
    openGradeModal,
    closeGradeModal
  });
})(window.KQ);
