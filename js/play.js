// 漢字クエスト 画面制御・ホーム画面・出題・手書きキャンバス・判定・リザルト
(function (KQ) {
  "use strict";

  // 選択中の学年パック（小1〜小6）に合わせて見出し・コース名・図鑑タブ・印刷選択肢のテンプレートを同期
  function syncActiveGradeUI() {
    const pack = KQ.getActiveGradePack();
    const g = pack.grade;
    const isLower = g <= 2;
    const kCount = pack.kanjiList.length;
    const qCount = pack.questions.length;
    const subPlainTpl = pack.subCourse.labelTpl.replace(/^[^\s]+\s+/, "");
    const generalTpl = isLower ? "✏️ {基本|きほん}のことば" : "✏️ {基本|きほん}の{熟語|じゅくご}";
    if (KQ.el.brandGradeTag) KQ.el.brandGradeTag.dataset.gradeTpl = `{小|しょう}${g}・{全|ぜん}${kCount}{字|じ}`;
    if (KQ.el.brandSubText) KQ.el.brandSubText.dataset.gradeTpl = isLower
      ? `{書|か}いておぼえる {小学|しょうがく}${g}{年生|ねんせい}の{漢字|かんじ}{問題集|もんだいしゅう}`
      : `{書|か}いておぼえる {小学|しょうがく}${g}{年生|ねんせい}の{熟語|じゅくご}{問題集|もんだいしゅう}`;
    if (KQ.el.gradeSwitchLabel) KQ.el.gradeSwitchLabel.dataset.gradeTpl = `{学年|がくねん}をかえる：{小|しょう}${g}`;
    if (KQ.el.dashTitle) syncDashRankUI(pack);
    if (KQ.el.dashKanjiTotal) KQ.el.dashKanjiTotal.textContent = String(kCount);
    if (KQ.el.dashMasteryLabel) KQ.el.dashMasteryLabel.dataset.gradeTpl = `クリアした{小|しょう}${g}{漢字|かんじ}`;
    if (KQ.el.courseTitleGeneral) KQ.el.courseTitleGeneral.dataset.gradeTpl = generalTpl;
    if (KQ.el.readingCourseTitleGeneral) KQ.el.readingCourseTitleGeneral.dataset.gradeTpl = generalTpl;
    if (KQ.el.courseTitleSub) KQ.el.courseTitleSub.dataset.gradeTpl = pack.subCourse.labelTpl;
    if (KQ.el.printOptGeneral) KQ.el.printOptGeneral.dataset.gradeTpl = isLower ? "{基本|きほん}のことば" : "{基本|きほん}の{熟語|じゅくご}";
    if (KQ.el.printOptUnseen) KQ.el.printOptUnseen.dataset.gradeTpl = isLower ? "まだ{解|と}いていない{問題|もんだい}" : "まだ{解|と}いていない{熟語|じゅくご}";
    if (KQ.el.printOptSub) KQ.el.printOptSub.dataset.gradeTpl = subPlainTpl;
    if (KQ.el.printOptAll) KQ.el.printOptAll.dataset.gradeTpl = `{全|ぜん}{問題|もんだい}（{小|しょう}${g}{全|ぜん}${kCount}{字|じ}・${qCount}{問|もん}）`;
    if (KQ.el.tabPokedexBtn) KQ.el.tabPokedexBtn.dataset.gradeTpl = `{小|しょう}${g}{全|ぜん}${kCount}{字|じ}{図鑑|ずかん}`;
  }

  // ページ内の全学年連動UIテキスト（data-grade-tpl / data-grade-title-tpl）を「学習学年の1学年下」までに一括反映
  function applyGradeTexts() {
    syncActiveGradeUI();
    document.querySelectorAll("[data-grade-tpl]").forEach((node) => {
      node.textContent = KQ.formatForGrade(node.dataset.gradeTpl);
    });
    document.querySelectorAll("[data-grade-title-tpl]").forEach((node) => {
      node.setAttribute("title", KQ.formatForGrade(node.dataset.gradeTitleTpl));
    });
    document.title = "漢字クエスト";
    if (typeof KQ.syncSettingsModalTitle === "function") KQ.syncSettingsModalTitle();
    if (typeof KQ.syncHomePenDockUI === "function") KQ.syncHomePenDockUI();
  }

  // 学年変更機能（小4・小6の切替、およびテスト時の小1〜小6漢字レベル切替）
  function setStudyGrade(grade) {
    const prevPackGrade = KQ.getActiveGradePack().grade;
    const next = Math.max(1, Math.min(6, Math.floor(Number(grade) || 4)));
    KQ.state.studyGrade = next;
    if (KQ.GRADE_PACKS[next]) {
      try {
        window.localStorage.setItem(KQ.GRADE_STORAGE_KEY, String(next));
      } catch (_) {}
      if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
    }
    const nextPackGrade = KQ.getActiveGradePack().grade;
    if (prevPackGrade !== nextPackGrade) {
      KQ.state.selectedPokedexChar = null;
      KQ.state.expandedHwHistoryKeys.clear();
      KQ.state.draftSheet = null;
      if (KQ.el.generatedSheetPanel) KQ.el.generatedSheetPanel.classList.add("hidden");
      if (KQ.el.printCreateNotice) KQ.el.printCreateNotice.classList.add("hidden");
      if (typeof KQ.trackEvent === "function") {
        KQ.trackEvent("grade_change", { from_grade: prevPackGrade, to_grade: nextPackGrade, grade: nextPackGrade });
      }
    }
    applyGradeTexts();
    KQ.syncSoundUI();
    if (typeof KQ.syncPenStyleUI === "function") KQ.syncPenStyleUI();
    if (typeof KQ.syncPenColorUI === "function") KQ.syncPenColorUI();
    if (typeof KQ.syncPenEffectUI === "function") KQ.syncPenEffectUI();
    updateStartDashboard();
    if (KQ.el.settingsModal && !KQ.el.settingsModal.classList.contains("hidden")) {
      KQ.renderFontOptions();
      KQ.syncPwaStatusUI();
      KQ.syncSheetSyncUI();
    }
    if (KQ.el.gradeModal && !KQ.el.gradeModal.classList.contains("hidden")) {
      KQ.renderGradeOptions();
    }
    if (KQ.el.manageModal && !KQ.el.manageModal.classList.contains("hidden")) {
      KQ.renderModal();
    }
    if (KQ.el.screenPrint && !KQ.el.screenPrint.classList.contains("hidden")) {
      KQ.renderPrintHistory();
    }
    if (KQ.el.changelogModal && !KQ.el.changelogModal.classList.contains("hidden")) {
      KQ.renderChangelogList();
    }
    if (KQ.el.hwZoomModal && !KQ.el.hwZoomModal.classList.contains("hidden") && KQ.state.zoomHwEntrySnapshot) {
      KQ.openHwZoomModal(KQ.state.zoomHwEntrySnapshot, { silent: true });
    }
  }

  function syncModeUI() {
    const isHw = KQ.state.inputMode === "handwriting";
    KQ.el.modeButtons.forEach((btn) => {
      const active = btn.dataset.mode === KQ.state.inputMode;
      btn.classList.toggle("is-selected", active);
      btn.setAttribute("aria-checked", String(active));
    });
    if (isHw && KQ.HW) {
      // オフライン時の即時認識に備えてローカル辞書をバックグラウンドで事前準備
      setTimeout(() => KQ.HW.preloadLocalTemplates(KQ.ALL_ANSWER_CHARS), 60);
    }
  }

  // スマホ用ハンバーガーメニューの開閉制御
  function setHeaderMenuOpen(open) {
    if (!KQ.el.menuToggleBtn || !KQ.el.headerActions) return;
    const isOpen = Boolean(open);
    KQ.el.menuToggleBtn.classList.toggle("is-open", isOpen);
    KQ.el.headerActions.classList.toggle("is-open", isOpen);
    KQ.el.menuToggleBtn.setAttribute("aria-expanded", String(isOpen));
    KQ.el.menuToggleBtn.setAttribute("aria-label", isOpen ? "メニューを閉じる" : "メニューを開く");
  }

  function closeHeaderMenu() {
    setHeaderMenuOpen(false);
  }

  // 2段階確認の吹き出し制御（未入力こたえあわせ・途中終了）
  function clearRevealConfirm() {
    KQ.state.confirmEmptyReveal = false;
    if (KQ.el.revealConfirmBubble) KQ.el.revealConfirmBubble.classList.add("hidden");
    if (KQ.el.revealBtn) KQ.el.revealBtn.classList.remove("is-confirming");
  }

  function clearQuitConfirm() {
    KQ.state.confirmQuit = false;
    if (KQ.el.quitConfirmBubble) KQ.el.quitConfirmBubble.classList.add("hidden");
    if (KQ.el.quitStudyBtn) KQ.el.quitStudyBtn.classList.remove("is-confirming");
  }

  function clearAllConfirmBubbles() {
    clearRevealConfirm();
    clearQuitConfirm();
  }

  // スマホ学習中のヘッダー・HUD・問題文スクロール追従（sticky）の正確な縦オフセットを同期
  function syncMobileStickyOffsets() {
    try {
      const root = document.documentElement;
      if (!root || !root.style || typeof root.style.setProperty !== "function") return;
      const headerEl = document.querySelector ? document.querySelector(".app-header") : null;
      const hudEl = document.querySelector ? document.querySelector("#screen-play .hud-bar") : null;
      const headerH = headerEl && typeof headerEl.getBoundingClientRect === "function"
        ? Math.ceil(headerEl.getBoundingClientRect().height)
        : 0;
      const hudH = hudEl && typeof hudEl.getBoundingClientRect === "function"
        ? Math.ceil(hudEl.getBoundingClientRect().height)
        : 0;
      const safeHeaderH = headerH > 20 ? headerH : 50;
      const safeHudH = hudH > 16 ? hudH : 40;
      root.style.setProperty("--mobile-hud-top", `${safeHeaderH}px`);
      root.style.setProperty("--mobile-qbox-top", `${safeHeaderH + safeHudH + 4}px`);
    } catch (_) {}
  }

  // 問題解答中のブラウザバック（戻るボタン／スワイプ戻り）を検出し、外部離脱を防いでホームへ誘導する履歴ガード
  function pushPlayHistoryGuard(forcePush) {
    if (!forcePush && KQ.state.playHistoryGuardPushed) return;
    try {
      if (window.history && typeof window.history.pushState === "function") {
        window.history.pushState({ kanjiQuestGuard: "play" }, "", window.location ? window.location.href : undefined);
        KQ.state.playHistoryGuardPushed = true;
      }
    } catch (_) {}
  }

  function handlePlayPopState() {
    // プレイ画面表示中のみブラウザバックを捕捉して中断確認を表示
    if (!KQ.el.screenPlay || KQ.el.screenPlay.classList.contains("hidden")) {
      KQ.state.playHistoryGuardPushed = false;
      return;
    }
    KQ.state.playHistoryGuardPushed = false;
    const msg = KQ.formatForGrade("いまの{勉強|べんきょう}を{途中|とちゅう}でやめて、ホームにもどりますか？");
    if (window.confirm(msg)) {
      KQ.closeSettingsModal({ silent: true });
      KQ.closeManageModal({ silent: true });
      KQ.closeGradeModal({ silent: true });
      KQ.closeZoomModal({ silent: true });
      KQ.closeHwZoomModal({ silent: true });
      KQ.closeChangelogModal({ silent: true });
      KQ.sfx.home();
      switchScreen("start");
    } else {
      // キャンセル時はプレイ画面を維持し、次回のブラウザバックも検知できるようガードを再投入
      pushPlayHistoryGuard(true);
    }
  }

  function switchScreen(target) {
    closeHeaderMenu();
    clearAllConfirmBubbles();
    KQ.closeHwZoomModal({ silent: true });
    KQ.closeChangelogModal({ silent: true });
    KQ.el.screenStart.classList.toggle("hidden", target !== "start");
    KQ.el.screenPlay.classList.toggle("hidden", target !== "play");
    KQ.el.screenResult.classList.toggle("hidden", target !== "result");
    if (KQ.el.screenPrint) KQ.el.screenPrint.classList.toggle("hidden", target !== "print");
    if (KQ.el.screenTracing) KQ.el.screenTracing.classList.toggle("hidden", target !== "tracing");
    if (target !== "tracing" && typeof KQ.cleanupTracingScreen === "function") KQ.cleanupTracingScreen();
    // プレイ画面表示中クラスを付与してiPad等でのノー・スクロール最適化＆スマホ追従を適用
    document.body.classList.toggle("is-play-screen", target === "play");
    // トップページでは図鑑の左に「印刷」、それ以外の画面では「ホーム」を表示
    KQ.el.topPrintBtn.classList.toggle("hidden", target !== "start");
    KQ.el.homeBtn.classList.toggle("hidden", target === "start");
    if (target === "play") {
      pushPlayHistoryGuard(false);
      requestAnimationFrame(syncMobileStickyOffsets);
    } else {
      if (target !== "tracing") KQ.stopStudySession();
      clearHintNudge();
      destroyHandwritingPads();
      if (KQ.el.stageCard) KQ.el.stageCard.classList.remove("is-reading-mode");
      if (KQ.el.readingStageArea) KQ.el.readingStageArea.classList.add("hidden");
    }
    if (target === "start") {
      // 選択中の学習モード（書き／読み／なぞり）とテーマカラーをそのまま維持してホームへ戻る
      setHomeTab(KQ.state.homeTab || "write", { silent: true });
      updateStartDashboard();
    }
    // 画面遷移時に前のボタンにフォーカスが残ってEnter/Spaceが誤爆しないよう解除
    if (document.activeElement && document.activeElement.tagName === "BUTTON") {
      document.activeElement.blur();
    }
    // ホームへ戻る時・ホームから移動する最初のページ等は必ず画面トップへ頭出し
    KQ.scrollToTop();
    if (typeof KQ.trackScreen === "function") {
      if (target === "start") {
        KQ.trackScreen("home");
      } else if (target === "play") {
        KQ.trackScreen(KQ.state.quizMode === "reading" ? "play_reading" : "play_write");
      } else if (target === "result") {
        KQ.trackScreen("result", { mode: KQ.state.quizMode === "reading" ? "reading" : "write" });
      } else if (target === "print") {
        KQ.trackScreen("print");
      }
    }
  }

  // ---------- スタート画面の進捗反映＆3層ホーム制御 ----------
  function getKanjiRankTitle(masteredCount, totalCount) {
    const count = Math.max(0, Number(masteredCount) || 0);
    const total = Math.max(0, Number(totalCount) || 0);
    // 100%（全字クリア）のみ「マスター」、それ未満は切り捨て%で厳密判定（例：201/202=99.5%は99%＝達人）
    const pct = total > 0 && count >= total
      ? 100
      : (total > 0 ? Math.min(99, Math.floor((count / total) * 100)) : 0);
    const tiers = KQ.HOME_RANK_TITLES || [];
    let currentIdx = 0;
    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      if (pct >= (Number(t.minPct) || 0)) currentIdx = i;
    }
    const current = tiers[currentIdx] || { titleTpl: "{見習|みなら}い", shortTpl: "{見習|みなら}い" };
    let nextRemaining = 0;
    if (currentIdx + 1 < tiers.length && total > 0) {
      const next = tiers[currentIdx + 1];
      const nextNeed = next.minPct >= 100 ? total : Math.ceil((total * next.minPct) / 100);
      nextRemaining = Math.max(1, nextNeed - count);
    }
    return {
      index: currentIdx,
      pct,
      titleTpl: current.titleTpl,
      shortTpl: current.shortTpl,
      nextRemaining
    };
  }

  function getDashTitleTpl(pack) {
    const p = pack || KQ.getActiveGradePack();
    const masteredCount = typeof KQ.getMasteredKanjiSet === "function" ? KQ.getMasteredKanjiSet(p).size : 0;
    const rank = getKanjiRankTitle(masteredCount, p.kanjiList.length);
    return rank.titleTpl;
  }

  function syncDashRankUI(pack) {
    const p = pack || KQ.getActiveGradePack();
    const masteredCount = typeof KQ.getMasteredKanjiSet === "function" ? KQ.getMasteredKanjiSet(p).size : 0;
    const rank = getKanjiRankTitle(masteredCount, p.kanjiList.length);
    const medal = rank.index >= 10 ? "👑" : rank.index >= 8 ? "🥇" : rank.index >= 6 ? "🥈" : rank.index >= 4 ? "🥉" : "🏅";
    if (KQ.el.dashTitle) {
      KQ.el.dashTitle.dataset.rankTier = String(rank.index);
    }
    if (KQ.el.dashRankMedal) {
      KQ.el.dashRankMedal.textContent = medal;
    }
    if (KQ.el.dashRankName) {
      KQ.el.dashRankName.dataset.gradeTpl = rank.titleTpl;
      KQ.el.dashRankName.textContent = KQ.formatForGrade(rank.titleTpl);
    } else if (KQ.el.dashTitle) {
      KQ.el.dashTitle.dataset.gradeTpl = rank.titleTpl;
      KQ.el.dashTitle.textContent = KQ.formatForGrade(rank.titleTpl);
    }
  }

  function setHomeTab(tab, opts) {
    let targetTab = tab === "reading" || tab === "tracing" ? tab : "write";
    // 「じゅんびちゅう」などで無効化（disabled）されているタブは選択させない
    if (KQ.el.homeModeTabs) {
      const targetBtn = Array.from(KQ.el.homeModeTabs).find((b) => b.dataset.homeTab === targetTab);
      if (targetBtn && (targetBtn.disabled || targetBtn.getAttribute("aria-disabled") === "true")) {
        targetTab = "write";
      }
    }
    KQ.state.homeTab = targetTab;
    if (KQ.el.homeModeTabs) {
      KQ.el.homeModeTabs.forEach((btn) => {
        const active = btn.dataset.homeTab === targetTab;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-selected", String(active));
      });
    }
    if (KQ.el.homePanelWrite) KQ.el.homePanelWrite.classList.toggle("hidden", targetTab !== "write");
    if (KQ.el.homePanelReading) KQ.el.homePanelReading.classList.toggle("hidden", targetTab !== "reading");
    if (KQ.el.homePanelTracing) KQ.el.homePanelTracing.classList.toggle("hidden", targetTab !== "tracing");
    if (targetTab === "tracing" && typeof KQ.updateTracingStartUI === "function") KQ.updateTracingStartUI();
    if (document && document.body) {
      document.body.dataset.learningMode = targetTab;
    }
    if (!(opts && opts.silent)) {
      KQ.sfx.click();
    }
  }

  function updateStartDashboard() {
    const pack = KQ.getActiveGradePack();
    const mastered = KQ.getMasteredKanjiSet(pack);
    const unseenAll = KQ.getUnseenQuestions("all").length;
    const availAll = KQ.getAvailableQuestions("all").length;
    const availGeneral = KQ.getAvailableQuestions("general").length;
    const availPref = KQ.getAvailableQuestions("prefecture").length;
    const availReview = KQ.getAvailableQuestions("review").length;
    const pastSolvedReviewCount = KQ.getPastSolvedReviewQuestions().length;
    const solvedCount = KQ.getActiveIdCount(KQ.progress.solvedIds);
    const reviewCount = KQ.getActiveIdCount(KQ.progress.reviewIds);
    const unlearnedCount = KQ.getActiveIdCount(KQ.progress.unlearnedIds);

    KQ.el.dashKanjiCount.textContent = String(mastered.size);
    if (KQ.el.dashKanjiTotal) KQ.el.dashKanjiTotal.textContent = String(pack.kanjiList.length);
    const pct = pack.kanjiList.length > 0 ? Math.round((mastered.size / pack.kanjiList.length) * 100) : 0;
    KQ.el.dashKanjiBar.style.width = `${pct}%`;
    if (KQ.el.dashKanjiPct) KQ.el.dashKanjiPct.textContent = `${pct}%`;
    if (KQ.el.dashTitle) {
      syncDashRankUI(pack);
    }

    const qUnit = KQ.formatForGrade("{問|もん}");
    KQ.el.statRemain.textContent = `${unseenAll}${qUnit}`;
    KQ.el.statSolved.textContent = `${solvedCount}${qUnit}`;
    KQ.el.statReview.textContent = `${reviewCount}${qUnit}`;
    KQ.el.statUnlearned.textContent = `${unlearnedCount}${qUnit}`;

    // トップ画面の学習時間＆解いた問題数（今日・トータル）を更新
    const timeSummary = KQ.getStudySummary();
    if (KQ.el.statTimeToday) KQ.el.statTimeToday.textContent = KQ.formatStudyDuration(timeSummary.todaySec, false);
    if (KQ.el.statTimeTotal) KQ.el.statTimeTotal.textContent = KQ.formatStudyDuration(timeSummary.totalSec, false);
    if (KQ.el.statSolvedToday) KQ.el.statSolvedToday.textContent = `${timeSummary.todaySolved}${qUnit}`;
    if (KQ.el.statSolvedTotal) KQ.el.statSolvedTotal.textContent = `${timeSummary.totalSolved}${qUnit}`;

    // ホーム画面の現在のコンボ数＆過去最高コンボ数＆連続学習日数を更新
    const comboUnit = KQ.formatForGrade("{連続|れんぞく}");
    const dayUnit = KQ.formatForGrade("{日|にち}");
    if (KQ.el.statComboCurrent) KQ.el.statComboCurrent.textContent = `${KQ.comboStore.currentCombo}${comboUnit}`;
    if (KQ.el.statComboBest) KQ.el.statComboBest.textContent = `${KQ.comboStore.bestCombo}${comboUnit}`;
    if (KQ.el.statStreakDays) KQ.el.statStreakDays.textContent = `${timeSummary.streakDays}${dayUnit}${comboUnit}`;

    // きょうの5問スタンプ目標ドット更新
    const dailyGoal = KQ.DAILY_STAMP_GOAL || 5;
    if (KQ.el.homeDailyDots) {
      const filledCount = Math.min(dailyGoal, Math.max(0, timeSummary.todaySolved));
      KQ.el.homeDailyDots.classList.toggle("is-goal-clear", filledCount >= dailyGoal);
      const dots = KQ.el.homeDailyDots.querySelectorAll(".daily-goal-dot");
      dots.forEach((dot, idx) => {
        dot.classList.toggle("is-filled", idx < filledCount);
      });
    }

    // 下段メニューのメタ表示更新
    if (KQ.el.dockPokedexMeta) {
      KQ.el.dockPokedexMeta.textContent = `${mastered.size} / ${pack.kanjiList.length}${KQ.formatForGrade("{字|じ}")}`;
    }

    const prefix = KQ.state.includeSolved ? KQ.formatForGrade("{対象|たいしょう} ") : "のこり ";
    KQ.el.courseMetaAll.textContent = `${prefix}${availAll}${qUnit}`;
    KQ.el.courseMetaGeneral.textContent = `${prefix}${availGeneral}${qUnit}`;
    KQ.el.courseMetaPrefecture.textContent = `${prefix}${availPref}${qUnit}`;
    KQ.el.courseMetaReview.textContent = KQ.state.includeSolved
      ? (pastSolvedReviewCount > 0
          ? `${prefix}${availReview}${qUnit}（かこ${pastSolvedReviewCount}${qUnit}ふくむ）`
          : `${prefix}${availReview}${qUnit}`)
      : `${reviewCount}${qUnit}`;

    if (KQ.el.includeSolvedSwitch) {
      KQ.el.includeSolvedSwitch.classList.toggle("is-on", KQ.state.includeSolved);
      KQ.el.includeSolvedSwitch.setAttribute("aria-checked", String(KQ.state.includeSolved));
    }
    if (KQ.el.courseButtons) {
      KQ.el.courseButtons.forEach((b) => {
        const active = b.dataset.course === KQ.state.course;
        b.classList.toggle("is-selected", active);
        b.setAttribute("aria-checked", String(active));
      });
    }
    if (KQ.el.countButtons) {
      KQ.el.countButtons.forEach((b) => {
        const active = Number(b.dataset.count) === KQ.state.questionCount;
        b.classList.toggle("is-selected", active);
        b.setAttribute("aria-checked", String(active));
      });
    }

    const selectedAvailable = KQ.getAvailableQuestions(KQ.state.course).length;
    if (selectedAvailable === 0) {
      KQ.el.startBtn.disabled = true;
      KQ.el.startEmptyNotice.classList.remove("hidden");
      if (KQ.state.course === "review") {
        KQ.el.startEmptyNotice.textContent = (!KQ.state.includeSolved && pastSolvedReviewCount > 0)
          ? KQ.formatForGrade(`いま「にがて」に{登録|とうろく}されている{問題|もんだい}はありません！{右上|みぎうえ}の「クリア{済|ず}みの{問題|もんだい}もだす」をONにすると、かこににがてだった${pastSolvedReviewCount}{問|もん}もふくしゅうできるよ。`)
          : KQ.formatForGrade("いま「にがて」に{登録|とうろく}されている{問題|もんだい}はありません！ほかのコースを{選|えら}んでね。");
      } else {
        KQ.el.startEmptyNotice.textContent = KQ.formatForGrade("このコースの{未出題|みしゅつだい}{問題|もんだい}はすべて{解|と}きおわりました！{右上|みぎうえ}の「クリア{済|ず}みの{問題|もんだい}もだす」スイッチをONにするか、{図鑑|ずかん}から{復習|ふくしゅう}してね。");
      }
    } else {
      KQ.el.startBtn.disabled = false;
      KQ.el.startEmptyNotice.classList.add("hidden");
    }

    if (typeof KQ.updateReadingStartUI === "function") {
      KQ.updateReadingStartUI();
    }
    if (typeof KQ.updateTracingStartUI === "function") {
      KQ.updateTracingStartUI();
    }
  }

  // ---------- ゲーム開始・出題（未習時はカウントを増やさず補充） ----------
  function getCourseLabel(course) {
    const isLower = KQ.getActiveGradePack().grade <= 2;
    if (course === "general") return KQ.formatForGrade(isLower ? "{基本|きほん}のことば" : "{基本|きほん}の{熟語|じゅくご}");
    if (course === "prefecture" || course === "special") {
      const subTpl = KQ.getActiveGradePack().subCourse.labelTpl.replace(/^[^\s]+\s+/, "");
      return KQ.formatForGrade(subTpl);
    }
    if (course === "review") return KQ.formatForGrade("にがて{復習|ふくしゅう}");
    return KQ.formatForGrade("{全|ぜん}{問題|もんだい}");
  }

  function startGame(customDeck, customLabel, options) {
    const pool = customDeck && customDeck.length > 0 ? customDeck : KQ.getAvailableQuestions(KQ.state.course);
    if (pool.length === 0) {
      switchScreen("start");
      return;
    }

    KQ.state.quizMode = "write";
    if (document && document.body) {
      document.body.dataset.learningMode = "write";
    }
    if (KQ.el.stageCard) KQ.el.stageCard.classList.remove("is-reading-mode");
    if (KQ.el.readingStageArea) KQ.el.readingStageArea.classList.add("hidden");
    if (KQ.el.questionBox) KQ.el.questionBox.classList.remove("hidden");
    if (KQ.el.beforeAnswerActions) KQ.el.beforeAnswerActions.classList.remove("hidden");

    const shuffled = options && options.noShuffle ? pool.slice() : KQ.shuffle(pool);
    KQ.state.isPracticeMode = Boolean(options && options.isPractice);
    KQ.state.targetCount = customDeck && customDeck.length > 0 ? shuffled.length : Math.min(KQ.state.questionCount, shuffled.length);
    KQ.state.completedCount = 0;
    KQ.state.currentQuestion = shuffled.shift();
    KQ.state.reserveQueue = shuffled; // 未習でスキップされた時の補充用キュー
    KQ.state.stars = 0;
    KQ.state.combo = KQ.comboStore.currentCombo; // 問題数やコースをまたいでも連続コンボを継続
    KQ.state.maxCombo = 0;
    KQ.state.lastComboSuppressed = false;
    KQ.state.results = [];
    KQ.state.history = [];
    KQ.state.hintOpen = false;
    KQ.state.answered = false;
    KQ.state.unlearnedPreview = false;
    KQ.state.transitioning = false;

    KQ.el.hudCourseBadge.textContent = customLabel || getCourseLabel(KQ.state.course);
    KQ.el.quitStudyBtn.textContent = KQ.state.isPracticeMode ? "📚 漢字図鑑へ もどる" : "🏁 勉強を途中で終了する";

    if (!(options && options.silent)) KQ.sfx.start();
    switchScreen("play");
    const resolvedCourseKey = KQ.state.course === "prefecture" ? KQ.getActiveGradePack().subCourse.key : KQ.state.course;
    const sessionCourseKey = KQ.state.isPracticeMode
      ? "practice"
      : (options && options.courseKey ? options.courseKey : resolvedCourseKey);
    KQ.startStudySession(sessionCourseKey);
    if (typeof KQ.trackEvent === "function") {
      KQ.trackEvent("study_start", {
        mode: "write",
        course: sessionCourseKey,
        input_mode: KQ.state.inputMode || "handwriting",
        question_count: KQ.state.targetCount,
        is_practice: Boolean(KQ.state.isPracticeMode)
      });
    }
    renderQuestion();
  }

  // 漢字の練習モードから再び漢字図鑑を開く
  function returnToPokedexFromPractice() {
    KQ.flushStudyTime();
    const attempted = KQ.state.results.filter((r) => r.outcome !== "unlearned");
    const correctCount = KQ.state.results.filter((r) => r.outcome === "correct").length;
    const elapsedSec = KQ.studyTracker.sessionElapsedSec;
    if (attempted.length > 0 && KQ.sheetSync.autoSend && KQ.sheetSync.url) {
      KQ.sendStudyLogToSheet("practice", {
        courseKey: "practice",
        sessionSolved: attempted.length,
        sessionCorrect: correctCount,
        sessionSec: elapsedSec
      }, false);
    }
    const tab = KQ.state.practiceReturnTab || "pokedex";
    const ch = KQ.state.practiceReturnChar || null;
    KQ.state.isPracticeMode = false;
    KQ.state.currentQuestion = null;
    switchScreen("start");
    KQ.openManageModal(tab, ch);
  }

  function clearHintNudge() {
    if (KQ.state.hintNudgeTimer) {
      clearTimeout(KQ.state.hintNudgeTimer);
      KQ.state.hintNudgeTimer = null;
    }
    if (KQ.el.hintBtn) {
      KQ.el.hintBtn.classList.remove("is-nudge");
    }
  }

  // 問題表示後または「ぜんぶけす」後、5秒間書き始めなかったらヒントボタンをぴくぴく膨らませる
  function scheduleHintNudge() {
    clearHintNudge();
    KQ.state.hintNudgeTimer = setTimeout(() => {
      KQ.state.hintNudgeTimer = null;
      if (KQ.el.screenPlay.classList.contains("hidden")) return;
      if (KQ.state.answered || KQ.state.hwRecognizing || KQ.state.hintOpen) return;
      if (KQ.state.inputMode === "handwriting" && KQ.state.hwPads.some((p) => p.hasInk())) return;
      KQ.el.hintBtn.classList.add("is-nudge");
    }, 5000);
  }

  function setHintVisibility(open) {
    KQ.state.hintOpen = open;
    KQ.el.hintBox.classList.toggle("hidden", !open);
    KQ.el.hintBtn.setAttribute("aria-expanded", String(open));
    KQ.el.hintBtn.textContent = open ? "✕ ヒントを閉じる" : "💡 ヒントを見る";
    if (open) clearHintNudge();
  }

  function destroyHandwritingPads() {
    KQ.pencilSfx.stop();
    KQ.state.hwPads.forEach((p) => p.destroy());
    KQ.state.hwPads = [];
    KQ.state.hwSwapButtons = [];
    if (KQ.el.hwPadsGrid) KQ.el.hwPadsGrid.innerHTML = "";
  }

  function updateSwapButtons() {
    if (!KQ.state.hwSwapButtons) return;
    KQ.state.hwSwapButtons.forEach(({ btn, leftIdx, rightIdx }) => {
      const leftPad = KQ.state.hwPads[leftIdx];
      const rightPad = KQ.state.hwPads[rightIdx];
      const canSwap = Boolean((leftPad && leftPad.hasInk()) || (rightPad && rightPad.hasInk()));
      btn.disabled = !canSwap;
    });
  }

  function swapHandwritingPads(idxA, idxB) {
    const padA = KQ.state.hwPads[idxA];
    const padB = KQ.state.hwPads[idxB];
    if (!padA || !padB) return;
    const strokesA = padA.getStrokes();
    const strokesB = padB.getStrokes();
    padA.setStrokes(strokesB);
    padB.setStrokes(strokesA);
    KQ.sfx.click();
    updateSwapButtons();
  }

  function setupHandwritingPads(q) {
    destroyHandwritingPads();
    if (KQ.state.inputMode !== "handwriting" || !KQ.HW) {
      KQ.el.handwritingArea.classList.add("hidden");
      return;
    }

    const chars = Array.from(q.kanji);
    const isSingle = chars.length === 1;
    const strokeUnit = KQ.formatForGrade("{画|かく}");
    KQ.el.hwPadsGrid.classList.toggle("is-single", isSingle);
    KQ.el.hwPadsGrid.classList.toggle("is-long", chars.length >= 3);
    if (KQ.el.hwGuideText) {
      KQ.el.hwGuideText.textContent = isSingle
        ? KQ.formatForGrade("✍️ マスに {大|おお}きく{書|か}こう（iPad・マウス）")
        : KQ.formatForGrade("✍️ 1マスに1{文字|もじ}ずつ {大|おお}きく{書|か}こう（iPad・マウス）");
    }
    KQ.el.handwritingArea.classList.remove("hidden");
    KQ.state.hwSwapButtons = [];

    chars.forEach((_, idx) => {
      const card = document.createElement("div");
      card.className = "hw-pad-card";

      const wrap = document.createElement("div");
      wrap.className = "hw-canvas-wrap";

      const placeholder = document.createElement("span");
      placeholder.className = "hw-placeholder";
      placeholder.textContent = isSingle
        ? KQ.formatForGrade("ここに{書|か}こう")
        : KQ.formatForGrade(`${idx + 1}{文字|もじ}{目|め}`);

      const canvas = document.createElement("canvas");
      canvas.className = "hw-canvas";
      canvas.setAttribute("aria-label", isSingle ? "手書き入力欄" : `${idx + 1}文字目の手書き入力欄`);

      const fxCanvas = document.createElement("canvas");
      fxCanvas.className = "hw-fx-canvas";
      fxCanvas.setAttribute("aria-hidden", "true");

      wrap.appendChild(placeholder);
      wrap.appendChild(canvas);
      wrap.appendChild(fxCanvas);

      const controls = document.createElement("div");
      controls.className = "hw-pad-controls";

      const strokeBadge = document.createElement("span");
      strokeBadge.className = "hw-stroke-badge";
      strokeBadge.textContent = `0${strokeUnit}`;

      const undoBtn = document.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "hw-pad-btn";
      undoBtn.textContent = "↩ もどす";
      undoBtn.disabled = true;

      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "hw-pad-btn";
      clearBtn.textContent = "🗑️ けす";
      clearBtn.disabled = true;

      controls.appendChild(strokeBadge);
      controls.appendChild(undoBtn);
      controls.appendChild(clearBtn);
      card.appendChild(wrap);
      card.appendChild(controls);
      KQ.el.hwPadsGrid.appendChild(card);

      const pad = KQ.HW.createPad(canvas, {
        fxCanvas,
        penStyle: KQ.state.penStyle,
        penColor: KQ.state.penColor,
        penEffect: KQ.state.penEffect,
        onStrokeStart() {
          // 書き始めた瞬間にヒントの発光誘導と確認吹き出しを停止＋紙の筆記音を開始
          clearHintNudge();
          clearAllConfirmBubbles();
          KQ.pencilSfx.start();
        },
        onStrokeMove(info) {
          KQ.pencilSfx.move(info);
        },
        onStrokeEnd(info) {
          KQ.pencilSfx.stop(info);
        },
        onChange(count) {
          strokeBadge.textContent = `${count}${strokeUnit}`;
          wrap.classList.toggle("has-ink", count > 0);
          undoBtn.disabled = count === 0;
          clearBtn.disabled = count === 0;
          updateSwapButtons();
          clearRevealConfirm();
          if (count > 0) {
            clearHintNudge();
          } else if (!KQ.state.answered && !KQ.state.hwPads.some((p) => p.hasInk())) {
            scheduleHintNudge();
          }
        }
      });

      undoBtn.addEventListener("click", () => {
        KQ.sfx.modalClose();
        pad.undo();
      });
      clearBtn.addEventListener("click", () => {
        KQ.sfx.modalClose();
        pad.clear();
      });

      KQ.state.hwPads.push(pad);

      // 隣り合う手書きマスの間に「左右入れ替え」ボタンを配置
      if (idx < chars.length - 1) {
        const swapBtn = document.createElement("button");
        swapBtn.type = "button";
        swapBtn.className = "hw-swap-btn";
        swapBtn.disabled = true;
        const swapLabel = KQ.formatForGrade(`${idx + 1}{文字|もじ}{目|め}と${idx + 2}{文字|もじ}{目|め}を{入|い}れかえる`);
        swapBtn.title = swapLabel;
        swapBtn.setAttribute("aria-label", swapLabel);
        swapBtn.innerHTML = `<span class="hw-swap-icon" aria-hidden="true">⇄</span><span class="hw-swap-label">いれかえ</span>`;
        const leftIdx = idx;
        const rightIdx = idx + 1;
        swapBtn.addEventListener("click", () => swapHandwritingPads(leftIdx, rightIdx));
        KQ.el.hwPadsGrid.appendChild(swapBtn);
        KQ.state.hwSwapButtons.push({ btn: swapBtn, leftIdx, rightIdx });
      }
    });

    // DOM描画後に正確なレイアウト幅で高DPIリサイズを確定
    requestAnimationFrame(() => {
      KQ.state.hwPads.forEach((p) => p.resize());
    });
  }

  // 1問目は「🏠 ホームに戻る」、2問目以降は「◀ 前の問題に戻る」へ切替（常に押下可能）
  function syncPrevQuestionButton() {
    if (!KQ.el.prevQuestionBtn) return;
    const isFirst = KQ.state.history.length === 0;
    KQ.el.prevQuestionBtn.disabled = false;
    KQ.el.prevQuestionBtn.dataset.action = isFirst ? "home" : "prev";
    KQ.el.prevQuestionBtn.title = isFirst ? "ホームに戻る" : "ひとつ前の問題にもどる";
    const labelText = isFirst ? "🏠 ホームに戻る" : "◀ 前の問題に戻る";
    if (KQ.el.prevQuestionBtnLabel) {
      KQ.el.prevQuestionBtnLabel.textContent = labelText;
    } else {
      KQ.el.prevQuestionBtn.textContent = labelText;
    }
  }

  // 最終問題の回答後ボタンラベルを「結果を見る」へ切替（練習モードは従来ラベル維持）
  function updateNextActionLabels() {
    if (KQ.state.isPracticeMode) {
      if (KQ.el.btnHwNextLabel) KQ.el.btnHwNextLabel.textContent = "📚 他の漢字も練習する";
      if (KQ.el.btnNextUnlearnedLabel) KQ.el.btnNextUnlearnedLabel.textContent = "📚 他の漢字も練習する";
      return;
    }
    const isLastByAnswer = KQ.state.completedCount + 1 >= KQ.state.targetCount || KQ.state.reserveQueue.length === 0;
    const isLastByUnlearned = KQ.state.reserveQueue.length === 0;
    if (KQ.el.btnHwNextLabel) {
      KQ.el.btnHwNextLabel.textContent = isLastByAnswer ? "🏁 結果を見る" : "つぎの問題へ すすむ";
    }
    if (KQ.el.btnNextUnlearnedLabel) {
      KQ.el.btnNextUnlearnedLabel.textContent = isLastByUnlearned ? "🏁 結果を見る" : "つぎの問題へ すすむ";
    }
  }

  function renderQuestion() {
    const q = KQ.state.currentQuestion;
    if (!q) {
      showResult(false);
      return;
    }

    // 実際に挑戦可能な上限（残り補充数が目標に足りない場合は自動で調整）
    const maxPossible = KQ.state.completedCount + 1 + KQ.state.reserveQueue.length;
    const effectiveTarget = Math.min(KQ.state.targetCount, maxPossible);
    const isHw = KQ.state.inputMode === "handwriting";

    KQ.state.answered = false;
    KQ.state.unlearnedPreview = false;
    KQ.state.transitioning = false;
    KQ.state.hwRecognizing = false;
    KQ.state.hwAutoJudged = false;
    KQ.state.hwCurrentOutcome = null;
    KQ.state.hwCurrentStrokeWarn = false;
    KQ.state.lastComboSuppressed = false;
    clearAllConfirmBubbles();

    // 回答前レイアウトに戻す
    KQ.el.stageCard.classList.remove("is-revealed");
    KQ.el.stageCard.classList.toggle("is-hw-mode", isHw);
    KQ.el.beforeAnswerActions.classList.remove("hidden");
    syncPrevQuestionButton();
    KQ.el.revealBtn.disabled = false;
    KQ.el.revealBtnLabel.textContent = isHw ? "🔍 こたえあわせ" : "👀 回答を見る";
    updateNextActionLabels();
    KQ.el.answerPanel.classList.add("hidden");
    KQ.el.hwVerdictBar.classList.add("hidden");
    KQ.el.hwCompareGrid.classList.add("hidden");
    KQ.el.judgeHwAuto.classList.add("hidden");
    KQ.el.kanjiGrid.classList.remove("hidden");
    KQ.el.judgeNormal.classList.remove("hidden");
    KQ.el.judgeUnlearnedDone.classList.add("hidden");
    KQ.el.btnCorrect.classList.remove("is-celebrating");
    KQ.el.btnCorrect.querySelector(".judge-main").textContent = "かけた！";
    KQ.el.answerBadge.classList.remove("is-unlearned");
    KQ.el.answerBadge.textContent = "せいかい";

    // HUD更新（未習を押した場合は completedCount が増えないので同じ番号のまま表示）
    KQ.el.hudProgressText.textContent = `第 ${KQ.state.completedCount + 1} / ${effectiveTarget} 問`;
    KQ.el.hudStars.textContent = `⭐ ${KQ.state.stars}`;
    updateComboBadge();

    const pct = Math.round((KQ.state.completedCount / effectiveTarget) * 100);
    KQ.el.progressFill.style.width = `${pct}%`;
    KQ.el.progressWrap.setAttribute("aria-valuenow", String(pct));

    // 問題表示
    const activePack = KQ.getActiveGradePack();
    const isSubQ = KQ.isSubCourseQuestion(q, activePack);
    const isSingle = Array.from(q.kanji).length === 1;
    if (isHw) {
      if (isSingle) {
        KQ.el.questionTag.textContent = isSubQ
          ? `${KQ.formatForGrade(activePack.subCourse.tagTpl)}（${KQ.formatForGrade("{下|した}のマスに{大|おお}きく{書|か}こう")}）`
          : KQ.formatForGrade("✍️ ひらがなのところを {下|した}のマスに{大|おお}きく{書|か}こう");
      } else {
        KQ.el.questionTag.textContent = isSubQ
          ? `${KQ.formatForGrade(activePack.subCourse.tagTpl)}（${KQ.formatForGrade("{下|した}のマスに1{文字|もじ}ずつ{書|か}こう")}）`
          : KQ.formatForGrade("✍️ ひらがなのところを {下|した}のマスに1{文字|もじ}ずつ{書|か}こう");
      }
    } else {
      KQ.el.questionTag.textContent = isSubQ
        ? `${KQ.formatForGrade(activePack.subCourse.tagTpl)}（${KQ.formatForGrade("ひらがなのところを{紙|かみ}に{書|か}こう")}）`
        : KQ.formatForGrade("✏️ ひらがなのところを {紙|かみ}に{漢字|かんじ}で{書|か}こう");
    }
    const targetSpan = `<span class="target-hiragana">${KQ.escapeHtml(q.target)}</span>`;
    KQ.el.questionSentence.innerHTML = `${KQ.escapeHtml(q.before)}${targetSpan}${KQ.escapeHtml(q.after)}`;

    // 手書き入力モードなら解答文字数分の手書きマスを準備
    setupHandwritingPads(q);

    // ヒント初期化（開閉可能）＆5秒間書き始めなかった時のヒントぴくぴく誘導タイマー開始
    KQ.el.hintText.textContent = q.hint;
    setHintVisibility(false);
    scheduleHintNudge();
    // 前の操作ボタンにフォーカスが残ってEnter/Spaceが誤爆しないよう解除
    if (document.activeElement && document.activeElement.tagName === "BUTTON") {
      document.activeElement.blur();
    }
    // 新しい問題表示時も画面トップに頭出し＆スマホ追従オフセットを更新
    KQ.scrollToTop();
    requestAnimationFrame(syncMobileStickyOffsets);
  }

  function updateComboBadge() {
    if (KQ.state.combo >= 2) {
      KQ.el.hudCombo.textContent = `🔥 ${KQ.state.combo}れんぞく！`;
      KQ.el.hudCombo.classList.remove("hidden");
    } else {
      KQ.el.hudCombo.classList.add("hidden");
    }
  }

  // 回答・解説を中央に大きく表示する（紙モード・手書きモード・回答前未習の共通）
  function displayAnswerAndExplanation(isFromUnlearned, hwCheck) {
    const q = KQ.state.currentQuestion;
    if (!q) return;

    clearHintNudge();
    clearAllConfirmBubbles();
    KQ.state.answered = true;
    KQ.state.unlearnedPreview = Boolean(isFromUnlearned);

    // 回答表示の中身を描画
    KQ.el.answerBadge.textContent = isFromUnlearned ? "🌱 まだ習っていないかも・せいかい" : "せいかい";
    KQ.el.answerBadge.classList.toggle("is-unlearned", Boolean(isFromUnlearned));
    KQ.el.answerReading.textContent = q.reading;

    const chars = Array.from(q.kanji);

    if (hwCheck && !isFromUnlearned) {
      // 手書きモードの答え合わせ：自動判定バナー＋「お手本 vs あなたの字」比較表示
      KQ.el.handwritingArea.classList.add("hidden");
      KQ.el.kanjiGrid.classList.add("hidden");
      KQ.el.hwVerdictBar.classList.remove("hidden");
      KQ.el.hwCompareGrid.classList.remove("hidden");

      const strokeUnit = KQ.formatForGrade("{画|かく}");
      const recText = hwCheck.items.map((it) => (it.status === "empty" ? "□" : it.recognized || "？")).join("");
      const strokeDiffList = hwCheck.items
        .filter((it) => it.status === "stroke_mismatch")
        .map((it) => KQ.formatForGrade(`「${it.expected}」${it.drawnStrokes}{画|かく}→{正|ただ}${it.expectedStrokes}{画|かく}`));
      const strokeDiffSummary = strokeDiffList.join(" ／ ");
      KQ.el.hwVerdictBar.classList.remove("is-perfect", "is-stroke-warn", "is-miss", "is-empty");
      if (hwCheck.allExact) {
        KQ.el.hwVerdictBar.classList.add("is-perfect");
        KQ.el.hwVerdictIcon.textContent = "🎉";
        KQ.el.hwVerdictTitle.textContent = "ぜんぶ せいかい！ すごいぞ！";
        KQ.el.hwVerdictSub.textContent = KQ.formatForGrade(`{読|よ}み{取|と}りけっか：「${recText}」が せいかい・{画数|かくすう}とも いっちしました`);
      } else if (hwCheck.allCharMatched && hwCheck.hasStrokeMismatch) {
        KQ.el.hwVerdictBar.classList.add("is-stroke-warn");
        KQ.el.hwVerdictIcon.textContent = "⚠️";
        KQ.el.hwVerdictTitle.textContent = KQ.formatForGrade("△ せいかいだけど、{画数|かくすう}ちがいがあったよ！");
        KQ.el.hwVerdictSub.textContent = KQ.formatForGrade(`{画数|かくすう}に{注意|ちゅうい}：${strokeDiffSummary}`);
      } else if (hwCheck.allEmpty) {
        KQ.el.hwVerdictBar.classList.add("is-empty");
        KQ.el.hwVerdictIcon.textContent = "✏️";
        KQ.el.hwVerdictTitle.textContent = KQ.formatForGrade("お{手本|てほん}を{見|み}て おぼえよう！");
        KQ.el.hwVerdictSub.textContent = KQ.formatForGrade("まだ{書|か}かれていないマスがありました。{書|か}きなおしてチャレンジもできるよ");
      } else {
        KQ.el.hwVerdictBar.classList.add("is-miss");
        KQ.el.hwVerdictIcon.textContent = "👀";
        KQ.el.hwVerdictTitle.textContent = KQ.formatForGrade("おしい！ お{手本|てほん}と{見|み}くらべてみよう");
        KQ.el.hwVerdictSub.textContent = hwCheck.hasStrokeMismatch
          ? KQ.formatForGrade(`{読|よ}み{取|と}り：「${recText}」 ／ せいかい：「${q.kanji}」（⚠️ {画数|かくすう}ちがい：${strokeDiffSummary}）`)
          : KQ.formatForGrade(`{読|よ}み{取|と}りけっか：「${recText}」 ／ せいかい：「${q.kanji}」`);
      }

      if (hwCheck.engineLabel) {
        KQ.el.hwEngineBadge.textContent = hwCheck.engineLabel;
        KQ.el.hwEngineBadge.classList.remove("hidden");
      } else {
        KQ.el.hwEngineBadge.classList.add("hidden");
      }

      // 左側：正解（お手本）＋正しい画数 ／ 右側：手書き（あなたが書いた字）＋判定バッジ の2カラム表示
      KQ.el.hwCompareGrid.classList.toggle("is-long", chars.length >= 3);
      const refCellsHtml = hwCheck.items
        .map((it) => {
          const strokeLabel = it.expectedStrokes !== null ? `${it.expectedStrokes}${strokeUnit}` : "";
          const alertCls = it.status === "stroke_mismatch" ? "is-alert" : "";
          return `
            <div class="hw-ref-col">
              <div class="hw-ref-cell"><span class="hw-ref-char">${KQ.escapeHtml(it.expected)}</span></div>
              ${strokeLabel ? `<span class="hw-ref-stroke-badge ${alertCls}">${KQ.escapeHtml(strokeLabel)}</span>` : ""}
            </div>
          `;
        })
        .join("");

      const drawnCellsHtml = hwCheck.items
        .map((it) => {
          const isStrokeDiff = it.status === "stroke_mismatch";
          const cellStatusCls = isStrokeDiff ? "is-stroke-mismatch" : `is-${it.status}`;
          const badgeHtml =
            it.status === "exact"
              ? `<span class="hw-cell-badge is-exact">⭕ <strong>${KQ.escapeHtml(it.recognized)}</strong></span>`
              : isStrokeDiff
                ? `<span class="hw-cell-badge is-stroke-mismatch" title="${KQ.escapeHtml(KQ.formatForGrade(`{画数|かくすう}ちがい：{書|か}いた${it.drawnStrokes}{画|かく} ／ {正|ただ}しい${it.expectedStrokes}{画|かく}`))}">△ <strong>${KQ.escapeHtml(it.recognized)}</strong><small class="hw-stroke-diff-tag">${it.drawnStrokes}→${it.expectedStrokes}${strokeUnit}</small></span>`
                : it.status === "close"
                  ? `<span class="hw-cell-badge is-close">△ <strong>${KQ.escapeHtml(it.recognized || "？")}</strong></span>`
                  : it.status === "empty"
                    ? `<span class="hw-cell-badge is-empty">✏️ 未記入</span>`
                    : `<span class="hw-cell-badge is-miss">❌ <strong>${KQ.escapeHtml(it.recognized || "？")}</strong></span>`;
          const drawnContent = it.dataUrl
            ? `<img class="hw-drawn-img" src="${it.dataUrl}" alt="あなたが書いた字" />`
            : `<span class="hw-drawn-empty">未記入</span>`;
          return `
            <div class="hw-drawn-col">
              <div class="hw-drawn-cell ${cellStatusCls}">${drawnContent}</div>
              ${badgeHtml}
            </div>
          `;
        })
        .join("");

      KQ.el.hwCompareGrid.innerHTML = `
        <div class="hw-compare-pane is-ref">
          <span class="hw-pane-title">${KQ.escapeHtml(KQ.formatForGrade("お{手本|てほん}（せいかい）"))}</span>
          <div class="hw-pane-cells">${refCellsHtml}</div>
        </div>
        <div class="hw-compare-pane is-drawn">
          <span class="hw-pane-title">${KQ.escapeHtml(KQ.formatForGrade("あなたが{書|か}いた{字|じ}"))}</span>
          <div class="hw-pane-cells">${drawnCellsHtml}</div>
        </div>
      `;

      // 読み取り結果に応じて自動的に「かけた！」「まちがえた」を判定・記録する（画数違いありの場合は△注意つき正解）
      applyHandwritingAutoJudge(hwCheck.allCharMatched ? "correct" : "retry", {
        strokeMismatch: Boolean(hwCheck.allCharMatched && hwCheck.hasStrokeMismatch),
        hwItems: hwCheck.items
      });
    } else {
      // 紙とえんぴつモード、または回答前「まだ習っていない」表示
      KQ.el.handwritingArea.classList.add("hidden");
      KQ.el.hwVerdictBar.classList.add("hidden");
      KQ.el.hwCompareGrid.classList.add("hidden");
      KQ.el.judgeHwAuto.classList.add("hidden");
      KQ.el.kanjiGrid.classList.remove("hidden");
      KQ.el.kanjiGrid.classList.toggle("is-long", chars.length >= 3);
      KQ.el.kanjiGrid.innerHTML = chars
        .map((ch) => `<div class="kanji-cell"><span class="kanji-char">${KQ.escapeHtml(ch)}</span></div>`)
        .join("");

      KQ.state.hwAutoJudged = false;
      KQ.state.hwCurrentOutcome = null;
      KQ.el.judgePrompt.textContent = "紙に書いた漢字と 見くらべてえらんでね";
    }

    KQ.el.answerFullSentence.innerHTML =
      `${KQ.escapeHtml(q.before)}<span class="answer-highlight">${KQ.escapeHtml(q.kanji)}</span>${KQ.escapeHtml(q.after)}`;
    KQ.el.answerNote.textContent = q.note;

    // 問題を上部へコンパクト移動し、正解を大きく中央表示
    KQ.el.stageCard.classList.add("is-revealed");
    KQ.el.beforeAnswerActions.classList.add("hidden");
    KQ.el.answerPanel.classList.remove("hidden");

    const isHwAutoMode = Boolean(hwCheck && !isFromUnlearned);
    KQ.el.judgeHwAuto.classList.toggle("hidden", !isHwAutoMode);
    KQ.el.judgeNormal.classList.toggle("hidden", isHwAutoMode || Boolean(isFromUnlearned));
    KQ.el.judgeUnlearnedDone.classList.toggle("hidden", !isFromUnlearned);
    updateNextActionLabels();
    if (document.activeElement && document.activeElement.tagName === "BUTTON") {
      document.activeElement.blur();
    }
  }

  // 手書きモード自動判定のステータス＆訂正ボタン表示を更新
  function updateHwAutoJudgeUI(isOverridden) {
    const isCorrect = KQ.state.hwCurrentOutcome === "correct";
    const isStrokeWarn = isCorrect && KQ.state.hwCurrentStrokeWarn && !isOverridden;
    const entry = KQ.state.history.length > 0 ? KQ.state.history[KQ.state.history.length - 1] : null;
    const keptSolved = Boolean(KQ.state.isPracticeMode && entry && entry.prevStatus === "solved");
    const comboNote = isCorrect && KQ.state.lastComboSuppressed ? "（30問以内に同じ漢字が出たためコンボ据え置き）" : "";

    KQ.el.hwAutoStatusMsg.classList.remove("is-correct", "is-warn", "is-retry");
    KQ.el.hwAutoStatusMsg.classList.add(isStrokeWarn ? "is-warn" : isCorrect ? "is-correct" : "is-retry");

    if (isOverridden) {
      KQ.el.hwAutoStatusMsg.textContent = isCorrect
        ? `⭕ 「かけた！」（クリア）に訂正しました！${comboNote}`
        : keptSolved
          ? "🔁 「まちがえた」に訂正しました（クリア済みのまま維持します）"
          : "🔁 「まちがえた」（にがて復習）に訂正しました";
    } else if (isStrokeWarn) {
      KQ.el.hwAutoStatusMsg.textContent = `△ 自動判定：「かけた！」（⚠️ 画数ちがいあり）で記録しました${comboNote}`;
    } else {
      KQ.el.hwAutoStatusMsg.textContent = isCorrect
        ? `⭕ 自動判定：「かけた！」（クリア）で記録しました${comboNote}`
        : keptSolved
          ? "🔁 自動判定：「まちがえた」（クリア済みのまま維持します）"
          : "🔁 自動判定：「まちがえた」（にがて）で記録しました";
    }

    // 判定が違っていたときにすぐ逆の結果へ訂正できるボタンを表示
    KQ.el.btnHwOverrideCorrect.classList.toggle("hidden", isCorrect);
    KQ.el.btnHwOverrideRetry.classList.toggle("hidden", !isCorrect);
  }

  // 手書きモード：読み取り結果から「かけた！」「まちがえた」を自動で確定・記録する
  function applyHandwritingAutoJudge(outcome, opts) {
    const q = KQ.state.currentQuestion;
    if (!q) return;

    const prevStatus = KQ.getQuestionStatus(q.id);
    const prevInPastReview = KQ.progress.pastReviewIds.has(q.id);
    const prevComboSnap = KQ.snapshotComboState();
    const keepSolved = KQ.state.isPracticeMode && prevStatus === "solved";
    const strokeMismatch = Boolean(opts && opts.strokeMismatch);
    const hwItems = Array.isArray(opts && opts.hwItems) ? opts.hwItems : [];
    const solvedLogRecord = KQ.recordStudySolved(1, KQ.studyTracker.courseKey, new Date(), true);
    // 正解・画数ちがい・まちがい全ての手書き文字データをSVGベクターとして記録
    const hwLogEntry = KQ.recordHandwritingEntry(q, "handwriting", hwItems, outcome, strokeMismatch);

    KQ.state.history.push({
      question: q,
      prevStatus,
      prevInPastReview,
      prevWeakness: KQ.snapshotKanjiWeakness(q),
      outcome,
      solvedLogRecord,
      hwItems,
      mistakeId: hwLogEntry ? hwLogEntry.id : null,
      prevCompletedCount: KQ.state.completedCount,
      prevStars: KQ.state.stars,
      prevCombo: KQ.state.combo,
      prevMaxCombo: KQ.state.maxCombo,
      prevComboSnap
    });
    KQ.state.results.push({ question: q, outcome, strokeWarn: strokeMismatch, mistakeEntry: hwLogEntry });

    if (outcome === "correct") {
      KQ.setQuestionStatus(q.id, "solved");
      KQ.applyComboOutcome(q, "correct");
      KQ.state.stars += KQ.state.combo >= 3 ? 2 : 1;
      KQ.el.hudStars.textContent = `⭐ ${KQ.state.stars}`;
      updateComboBadge();
      if (!strokeMismatch) KQ.celebrateCorrect(36);
    } else {
      // クリア済み問題の漢字練習では、間違えてもクリア済みのまま維持する
      if (!keepSolved) {
        KQ.setQuestionStatus(q.id, "review");
        KQ.bumpKanjiWeakness(q, 1);
      } else {
        KQ.progress.pastReviewIds.add(q.id);
        KQ.saveProgress();
      }
      KQ.applyComboOutcome(q, "retry");
      updateComboBadge();
    }

    KQ.state.hwAutoJudged = true;
    KQ.state.hwCurrentOutcome = outcome;
    KQ.state.hwCurrentStrokeWarn = strokeMismatch;
    updateHwAutoJudgeUI(false);
  }

  // 手書きモード：自動判定の結果を「かけた！」⇄「まちがえた」へ訂正する（スナップショット復元→再適用でズレ防止）
  function overrideHandwritingOutcome(newOutcome) {
    if (!KQ.state.hwAutoJudged || KQ.state.transitioning || KQ.state.history.length === 0) return;
    if (newOutcome === KQ.state.hwCurrentOutcome) return;

    const entry = KQ.state.history[KQ.state.history.length - 1];
    const q = entry.question;
    const keepSolved = KQ.state.isPracticeMode && entry.prevStatus === "solved";

    // まず判定前の状態へ完全に巻き戻す（手書き筆跡エントリー自体は残し、訂正後の結果ラベルへ更新）
    KQ.setQuestionStatus(q.id, entry.prevStatus);
    KQ.restorePastReviewFlag(q.id, entry.prevInPastReview);
    KQ.restoreKanjiWeakness(entry.prevWeakness);
    KQ.state.stars = entry.prevStars;
    KQ.restoreComboState(entry.prevComboSnap);

    // 訂正後の結果を再適用する
    if (newOutcome === "correct") {
      KQ.setQuestionStatus(q.id, "solved");
      KQ.applyComboOutcome(q, "correct");
      KQ.state.stars += KQ.state.combo >= 3 ? 2 : 1;
      KQ.sfx.correct(KQ.state.combo);
      KQ.celebrateCorrect(34);
    } else {
      if (!keepSolved) {
        KQ.setQuestionStatus(q.id, "review");
        KQ.bumpKanjiWeakness(q, 1);
      } else {
        KQ.progress.pastReviewIds.add(q.id);
        KQ.saveProgress();
      }
      KQ.applyComboOutcome(q, "retry");
      KQ.sfx.retry();
    }

    let updatedEntry = entry.mistakeId ? KQ.updateHandwritingEntryOutcome(entry.mistakeId, newOutcome, false) : null;
    if (!updatedEntry) {
      updatedEntry = KQ.recordHandwritingEntry(q, "handwriting", entry.hwItems || [], newOutcome, false);
      entry.mistakeId = updatedEntry ? updatedEntry.id : null;
    }

    entry.outcome = newOutcome;
    if (KQ.state.results.length > 0) {
      KQ.state.results[KQ.state.results.length - 1].outcome = newOutcome;
      KQ.state.results[KQ.state.results.length - 1].strokeWarn = false;
      KQ.state.results[KQ.state.results.length - 1].mistakeEntry = updatedEntry;
    }

    KQ.el.hudStars.textContent = `⭐ ${KQ.state.stars}`;
    updateComboBadge();
    KQ.state.hwCurrentOutcome = newOutcome;
    updateHwAutoJudgeUI(true);
  }

  // 手書き自動判定後に「つぎの問題へ すすむ / 他の漢字も練習する」を押した時
  function advanceAfterHwAuto() {
    if (!KQ.state.hwAutoJudged || KQ.state.transitioning) return;
    KQ.state.transitioning = true;
    KQ.state.hwAutoJudged = false;
    KQ.state.hwCurrentOutcome = null;
    KQ.state.hwCurrentStrokeWarn = false;
    clearAllConfirmBubbles();
    if (KQ.state.isPracticeMode) {
      returnToPokedexFromPractice();
      return;
    }
    KQ.sfx.click();
    proceedToNext(true);
  }

  // 手書き自動判定後に「まだ習っていない」へ訂正してカウントせず次へ進む
  function markHwAutoAsUnlearned() {
    if (!KQ.state.hwAutoJudged || KQ.state.transitioning || KQ.state.history.length === 0) return;
    KQ.state.transitioning = true;

    const entry = KQ.state.history[KQ.state.history.length - 1];
    const q = entry.question;
    if (entry.mistakeId) {
      KQ.removeHandwritingEntry(entry.mistakeId);
      entry.mistakeId = null;
    }
    KQ.rollbackStudySolved(entry.solvedLogRecord);
    KQ.setQuestionStatus(q.id, entry.prevStatus);
    KQ.restorePastReviewFlag(q.id, entry.prevInPastReview);
    KQ.restoreKanjiWeakness(entry.prevWeakness);
    KQ.state.stars = entry.prevStars;
    KQ.restoreComboState(entry.prevComboSnap);

    KQ.setQuestionStatus(q.id, "unlearned");
    entry.outcome = "unlearned";
    if (KQ.state.results.length > 0) {
      KQ.state.results[KQ.state.results.length - 1].outcome = "unlearned";
    }
    KQ.el.hudStars.textContent = `⭐ ${KQ.state.stars}`;
    updateComboBadge();

    KQ.state.hwAutoJudged = false;
    KQ.state.hwCurrentOutcome = null;
    KQ.state.hwCurrentStrokeWarn = false;
    clearAllConfirmBubbles();
    KQ.sfx.unlearned();
    proceedToNext(false);
  }

  // 「回答を見る」または手書きモード「こたえあわせ」押下
  async function revealAnswer() {
    if (KQ.state.answered || KQ.state.transitioning || KQ.state.hwRecognizing || !KQ.state.currentQuestion) return;

    clearQuitConfirm();

    if (KQ.state.inputMode !== "handwriting" || !KQ.HW || KQ.state.hwPads.length === 0) {
      clearRevealConfirm();
      KQ.sfx.reveal();
      displayAnswerAndExplanation(false, null);
      return;
    }

    // 未入力のマスがある場合、1回目は吹き出しで確認し、2回目の押下で送信する
    const hasEmptyPad = KQ.state.hwPads.some((p) => !p.hasInk());
    if (hasEmptyPad && !KQ.state.confirmEmptyReveal) {
      const allEmpty = KQ.state.hwPads.every((p) => !p.hasInk());
      KQ.state.confirmEmptyReveal = true;
      if (KQ.el.revealConfirmText) {
        KQ.el.revealConfirmText.textContent = allEmpty
          ? "未入力ですが、答えを送信していいですか？"
          : "未入力のマスがありますが、答えを送信していいですか？";
      }
      if (KQ.el.revealConfirmBubble) KQ.el.revealConfirmBubble.classList.remove("hidden");
      KQ.el.revealBtn.classList.add("is-confirming");
      KQ.sfx.click();
      return;
    }
    clearRevealConfirm();

    const q = KQ.state.currentQuestion;
    const chars = Array.from(q.kanji);
    clearHintNudge();
    KQ.state.hwRecognizing = true;
    KQ.el.revealBtn.disabled = true;
    KQ.el.revealBtnLabel.textContent = "🔍 よみとり中...";
    KQ.state.hwPads.forEach((p) => p.setDisabled(true));

    try {
      const results = await Promise.all(
        chars.map(async (expected, idx) => {
          const pad = KQ.state.hwPads[idx];
          const expectedStrokes = KQ.HW.getStandardStrokeCount ? KQ.HW.getStandardStrokeCount(expected) : null;
          if (!pad || !pad.hasInk()) {
            return {
              expected,
              recognized: "",
              candidates: [],
              status: "empty",
              dataUrl: "",
              engine: "empty",
              drawnStrokes: 0,
              expectedStrokes
            };
          }
          const strokes = pad.getStrokes();
          const logicalSize = pad.getLogicalSize();
          const usedPenStyle = pad.getPenStyle ? pad.getPenStyle() : KQ.state.penStyle;
          const usedPenColor = pad.getPenColor ? pad.getPenColor() : KQ.state.penColor;
          const dataUrl = pad.toDataURL();
          const res = await KQ.HW.recognizeChar(strokes, logicalSize, KQ.ALL_ANSWER_CHARS);
          const evalInfo = KQ.HW.evaluateCharResult
            ? KQ.HW.evaluateCharResult(expected, res.char, res.candidates, strokes.length)
            : {
                status: res.char === expected ? "exact" : res.candidates.slice(1, 3).includes(expected) ? "close" : "miss",
                expectedStrokes,
                drawnStrokes: strokes.length
              };
          return {
            expected,
            recognized: res.char,
            candidates: res.candidates,
            status: evalInfo.status,
            dataUrl,
            strokes,
            logicalSize,
            penStyle: usedPenStyle,
            penColor: usedPenColor,
            compactInk: KQ.compressStrokesForLog(strokes, logicalSize, { penStyle: usedPenStyle }),
            engine: res.engine,
            drawnStrokes: evalInfo.drawnStrokes,
            expectedStrokes: evalInfo.expectedStrokes
          };
        })
      );

      // 読み取り途中で画面遷移・問題切替が起きていたら描画を破棄
      if (KQ.state.currentQuestion !== q || KQ.el.screenPlay.classList.contains("hidden")) {
        return;
      }

      const allExact = results.every((it) => it.status === "exact");
      const allCharMatched = results.every((it) => it.status === "exact" || it.status === "stroke_mismatch");
      const hasStrokeMismatch = results.some((it) => it.status === "stroke_mismatch");
      const allEmpty = results.every((it) => it.status === "empty");
      const usedOnline = results.some((it) => it.engine === "online");
      const usedOffline = results.some((it) => it.engine === "offline");
      const engineLabel = usedOnline
        ? "📡 オンライン読み取り"
        : usedOffline
          ? "💻 オフライン読み取り"
          : "";

      if (allExact) KQ.sfx.correct(KQ.isKanjiInRecentComboWindow(q.kanji) ? KQ.state.combo : KQ.state.combo + 1);
      else if (allCharMatched && hasStrokeMismatch) KQ.sfx.reveal();
      else KQ.sfx.retry();

      displayAnswerAndExplanation(false, { items: results, allExact, allCharMatched, hasStrokeMismatch, allEmpty, engineLabel });
    } finally {
      KQ.state.hwRecognizing = false;
      KQ.el.revealBtn.disabled = false;
      KQ.el.revealBtnLabel.textContent = "🔍 こたえあわせ";
    }
  }

  // 手書きモードで答え合わせ後に「書きなおす」を押した時（自動記録を取り消して再入力）
  function rewriteHandwriting() {
    if (!KQ.state.answered || KQ.state.transitioning || KQ.state.inputMode !== "handwriting") return;
    if (KQ.state.hwAutoJudged && KQ.state.history.length > 0) {
      const entry = KQ.state.history.pop();
      KQ.state.results.pop();
      if (entry.mistakeId) KQ.removeHandwritingEntry(entry.mistakeId);
      KQ.rollbackStudySolved(entry.solvedLogRecord);
      KQ.setQuestionStatus(entry.question.id, entry.prevStatus);
      KQ.restorePastReviewFlag(entry.question.id, entry.prevInPastReview);
      KQ.restoreKanjiWeakness(entry.prevWeakness);
      KQ.state.completedCount = entry.prevCompletedCount;
      KQ.state.stars = entry.prevStars;
      KQ.restoreComboState(entry.prevComboSnap);
      KQ.el.hudStars.textContent = `⭐ ${KQ.state.stars}`;
      updateComboBadge();
    }
    KQ.sfx.click();
    KQ.state.answered = false;
    KQ.state.hwAutoJudged = false;
    KQ.state.hwCurrentOutcome = null;
    KQ.state.hwCurrentStrokeWarn = false;
    clearAllConfirmBubbles();
    syncPrevQuestionButton();
    KQ.el.stageCard.classList.remove("is-revealed");
    KQ.el.answerPanel.classList.add("hidden");
    KQ.el.handwritingArea.classList.remove("hidden");
    KQ.el.beforeAnswerActions.classList.remove("hidden");
    KQ.state.hwPads.forEach((p) => {
      p.setDisabled(false);
      p.clear();
      p.resize();
    });
    scheduleHintNudge();
  }

  // 回答前に「まだ習っていない」を押した時：未習登録して回答と解説を表示（カウントは増やさない）
  function handleUnlearnedBeforeAnswer() {
    if (KQ.state.answered || KQ.state.transitioning || KQ.state.hwRecognizing || !KQ.state.currentQuestion) return;
    const q = KQ.state.currentQuestion;
    KQ.state.history.push({
      question: q,
      prevStatus: KQ.getQuestionStatus(q.id),
      prevWeakness: KQ.snapshotKanjiWeakness(q),
      outcome: "unlearned",
      prevCompletedCount: KQ.state.completedCount,
      prevStars: KQ.state.stars,
      prevCombo: KQ.state.combo,
      prevMaxCombo: KQ.state.maxCombo,
      prevComboSnap: KQ.snapshotComboState()
    });
    KQ.setQuestionStatus(q.id, "unlearned");
    KQ.state.results.push({ question: q, outcome: "unlearned" });
    KQ.sfx.unlearned();
    displayAnswerAndExplanation(true);
  }

  // 次の問題へ進む共通処理（countIncrement: 通常回答ならtrue、未習ならfalse）
  function proceedToNext(countIncrement) {
    if (countIncrement) {
      KQ.state.completedCount += 1;
    }

    if (KQ.state.completedCount >= KQ.state.targetCount || KQ.state.reserveQueue.length === 0) {
      KQ.state.currentQuestion = null;
      if (KQ.state.isPracticeMode) {
        returnToPokedexFromPractice();
        return;
      }
      showResult(false);
      return;
    }

    KQ.state.currentQuestion = KQ.state.reserveQueue.shift();
    renderQuestion();
  }

  // 回答後の判定ボタン（outcome: "correct" | "retry" | "unlearned"）
  function recordOutcome(outcome) {
    if (KQ.state.transitioning || !KQ.state.currentQuestion) return;
    KQ.state.transitioning = true;

    const q = KQ.state.currentQuestion;
    const prevStatus = KQ.getQuestionStatus(q.id);
    const prevInPastReview = KQ.progress.pastReviewIds.has(q.id);
    const prevComboSnap = KQ.snapshotComboState();
    const keepSolved = KQ.state.isPracticeMode && prevStatus === "solved";
    const solvedLogRecord = outcome !== "unlearned"
      ? KQ.recordStudySolved(1, KQ.studyTracker.courseKey, new Date(), true)
      : null;
    const mistakeEntry = outcome === "retry" ? KQ.recordHandwritingEntry(q, "paper", null, "retry", false) : null;

    KQ.state.history.push({
      question: q,
      prevStatus,
      prevInPastReview,
      prevWeakness: KQ.snapshotKanjiWeakness(q),
      outcome,
      solvedLogRecord,
      mistakeId: mistakeEntry ? mistakeEntry.id : null,
      prevCompletedCount: KQ.state.completedCount,
      prevStars: KQ.state.stars,
      prevCombo: KQ.state.combo,
      prevMaxCombo: KQ.state.maxCombo,
      prevComboSnap
    });
    KQ.state.results.push({ question: q, outcome, mistakeEntry });

    if (outcome === "correct") {
      KQ.setQuestionStatus(q.id, "solved");
      KQ.applyComboOutcome(q, "correct");
      KQ.state.stars += KQ.state.combo >= 3 ? 2 : 1;
      KQ.el.hudStars.textContent = `⭐ ${KQ.state.stars}`;
      updateComboBadge();
      KQ.el.btnCorrect.classList.add("is-celebrating");
      KQ.el.btnCorrect.querySelector(".judge-main").textContent = "✨ せいかい！";
      KQ.sfx.correct(KQ.state.combo);
      KQ.celebrateCorrect(36);
    } else if (outcome === "retry") {
      // クリア済み問題の漢字練習では、間違えてもクリア済みのまま維持する
      if (!keepSolved) {
        KQ.setQuestionStatus(q.id, "review");
        KQ.bumpKanjiWeakness(q, 1);
      } else {
        KQ.progress.pastReviewIds.add(q.id);
        KQ.saveProgress();
      }
      KQ.applyComboOutcome(q, "retry");
      updateComboBadge();
      KQ.sfx.retry();
    } else {
      // 回答後の「まだ習っていないかも」：未習登録し、問題数カウントを増やさず次へ
      KQ.setQuestionStatus(q.id, "unlearned");
      KQ.applyComboOutcome(q, "unlearned");
      KQ.sfx.unlearned();
    }

    // かけた！押下後は正解演出が見やすいようにウェイトを長めに確保
    const waitMs = outcome === "correct" ? 950 : 240;
    const shouldIncrement = outcome !== "unlearned";
    setTimeout(() => {
      proceedToNext(shouldIncrement);
    }, waitMs);
  }

  // 1問目は「ホームに戻る」、2問目以降は「前の問題に戻る」（直前の判定・記録・コンボ・星を完全に巻き戻す）
  function goToPreviousQuestion() {
    if (KQ.state.transitioning) return;
    if (KQ.state.history.length === 0) {
      clearAllConfirmBubbles();
      KQ.state.isPracticeMode = false;
      KQ.state.currentQuestion = null;
      KQ.sfx.home();
      switchScreen("start");
      return;
    }
    const prev = KQ.state.history.pop();
    KQ.state.results.pop();

    // いま表示していた問題は出題キュー先頭に戻して失われないようにする
    if (KQ.state.currentQuestion) {
      KQ.state.reserveQueue.unshift(KQ.state.currentQuestion);
    }

    // 直前の問題の進捗・にがて度・解いた問題数・間違え記録・コンボ・スコアを元に戻す
    if (prev.mistakeId) KQ.removeHandwritingEntry(prev.mistakeId);
    KQ.rollbackStudySolved(prev.solvedLogRecord);
    KQ.setQuestionStatus(prev.question.id, prev.prevStatus);
    if (typeof prev.prevInPastReview === "boolean") {
      KQ.restorePastReviewFlag(prev.question.id, prev.prevInPastReview);
    }
    KQ.restoreKanjiWeakness(prev.prevWeakness);
    KQ.state.completedCount = prev.prevCompletedCount;
    KQ.state.stars = prev.prevStars;
    KQ.restoreComboState(prev.prevComboSnap);
    KQ.state.currentQuestion = prev.question;

    KQ.sfx.click();
    renderQuestion();
  }

  // 回答前未習の解説確認後に「つぎの問題へ すすむ」を押した時
  function advanceAfterUnlearned() {
    if (!KQ.state.unlearnedPreview || KQ.state.transitioning) return;
    KQ.state.transitioning = true;
    KQ.sfx.click();
    proceedToNext(false); // カウントを増やさず次の問題へ
  }

  // 勉強を途中で終了する（通常モードは1回目で吹き出し確認→2回目で終了、練習モードは図鑑へ戻る）
  function quitStudyMidway() {
    clearRevealConfirm();
    if (KQ.state.isPracticeMode) {
      clearQuitConfirm();
      returnToPokedexFromPractice();
      return;
    }
    if (!KQ.state.confirmQuit) {
      KQ.state.confirmQuit = true;
      if (KQ.el.quitConfirmBubble) KQ.el.quitConfirmBubble.classList.remove("hidden");
      KQ.el.quitStudyBtn.classList.add("is-confirming");
      KQ.sfx.click();
      return;
    }
    clearQuitConfirm();
    if (KQ.state.results.length === 0) {
      KQ.sfx.home();
      switchScreen("start");
      return;
    }
    // 途中終了でも showResult 内で問題終了音（se08）を鳴らす
    showResult(true);
  }

  // ---------- リザルト画面 ----------
  function showResult(isMidwayQuit) {
    const attempted = KQ.state.results.filter((r) => r.outcome !== "unlearned");
    const correctCount = KQ.state.results.filter((r) => r.outcome === "correct").length;
    const missedQuestions = KQ.state.results.filter((r) => r.outcome === "retry").map((r) => r.question);
    const unlearnedCount = KQ.state.results.filter((r) => r.outcome === "unlearned").length;
    const denom = attempted.length;
    const rate = denom > 0 ? correctCount / denom : 0;

    const isReading = KQ.state.quizMode === "reading";
    if (KQ.el.metricScoreLabel) {
      KQ.el.metricScoreLabel.textContent = isReading ? "⭕ よめた" : "⭕ かけた";
    }

    const pack = KQ.getActiveGradePack();
    const gLabel = KQ.formatForGrade(`{小|しょう}${pack.grade}{漢字|かんじ}`);
    const kTotal = pack.kanjiList.length;
    const mCount = KQ.getMasteredKanjiSet(pack).size;

    KQ.el.resultKicker.textContent = isMidwayQuit ? "GOOD WORK!" : "STAGE CLEAR!";

    let rank = isMidwayQuit ? "ここまでよくがんばったね！" : "ナイスチャレンジ！";
    let starCount = 1;
    let summary = isReading
      ? KQ.formatForGrade(`{読|よ}みクイズ ${denom}{問|もん}にチャレンジしたよ！`)
      : KQ.formatForGrade(`${gLabel}クリア：${mCount} / ${kTotal}{字|じ}`);

    if (denom === 0) {
      rank = "チェック完了！";
      starCount = 0;
      summary = `${unlearnedCount}問を「まだ習っていないかも」に登録しました。学校で習ったら図鑑から練習できるよ！`;
    } else if (!isMidwayQuit && rate === 1) {
      rank = isReading
        ? KQ.formatForGrade("パーフェクト！{読|よ}みマスター！")
        : KQ.formatForGrade(pack.grade <= 2 ? "パーフェクト！{漢字|かんじ}マスター！" : "パーフェクト！{熟語|じゅくご}マスター！");
      starCount = 3;
      summary = isReading
        ? KQ.formatForGrade(`{読|よ}みクイズ ${denom}{問|もん}すべてせいかい！`)
        : KQ.formatForGrade(`ちょうせんした ${denom}{問|もん}すべてクリア！${gLabel} ${mCount} / ${kTotal}{字|じ} たっせい！`);
    } else if (rate >= 0.7) {
      rank = isMidwayQuit ? "途中までバッチリがんばったね！" : KQ.formatForGrade("すごいぞ！{漢字|かんじ}ナイト！");
      starCount = 2;
      summary = isReading
        ? KQ.formatForGrade(`たくさん{読|よ}めたね！${correctCount} / ${denom}{問|もん} せいかい！`)
        : KQ.formatForGrade(`たくさん{書|か}けたね！${gLabel} ${mCount} / ${kTotal}{字|じ} クリアちゅう！`);
    }

    KQ.el.resultRank.textContent = rank;
    if (starCount === 0) {
      KQ.el.resultStarsDisplay.textContent = "🌱";
      KQ.el.resultStarsDisplay.setAttribute("aria-label", "チェック完了");
    } else {
      const starText = "★".repeat(starCount) + "☆".repeat(3 - starCount);
      KQ.el.resultStarsDisplay.innerHTML = [1, 2, 3]
        .map((n) => `<span class="result-star ${n <= starCount ? "is-filled" : "is-empty"}">${n <= starCount ? "★" : "☆"}</span>`)
        .join("");
      KQ.el.resultStarsDisplay.setAttribute("data-stars-text", starText);
      KQ.el.resultStarsDisplay.setAttribute("aria-label", `星3つ中${starCount}つ（${starText}）`);
    }
    KQ.el.resultSummary.textContent = summary;
    KQ.el.metricScore.textContent = `${correctCount} / ${denom}`;
    KQ.el.metricCombo.textContent = `${KQ.state.maxCombo}れんぞく`;
    KQ.el.metricStars.textContent = `${KQ.state.stars}`;

    // ふりかえり一覧（手書き解答は正解・間違いすべてSVGで振り返り表示）
    KQ.el.resultList.innerHTML = "";
    KQ.state.results.forEach(({ question, outcome, strokeWarn, mistakeEntry }) => {
      const li = document.createElement("li");
      const hasInkPreview = Boolean(
        outcome !== "unlearned" &&
        mistakeEntry &&
        mistakeEntry.mode === "handwriting" &&
        Array.isArray(mistakeEntry.chars) &&
        mistakeEntry.chars.length > 0
      );
      li.className = hasInkPreview ? "result-item has-mistake-preview" : "result-item";
      const fullText = `${question.before}${question.kanji}${question.after}`;
      const badgeClass = outcome === "correct" ? "is-ok" : outcome === "retry" ? "is-miss" : "is-unlearned";
      const badgeText =
        outcome === "correct"
          ? (isReading ? "⭕ よめた" : (strokeWarn ? "△ かけた（画数注意）" : "⭕ かけた"))
          : outcome === "retry"
            ? "🔁 まちがえた"
            : "🌱 まだ習っていないかも";
      let previewHtml = "";
      if (hasInkPreview) {
        // 正解・画数注意・間違いのすべてでお手本（正解）と自分の字を並べて表示
        const showRef = true;
        const capCls = outcome === "retry" ? "is-miss" : "is-ok";
        const capTxt =
          outcome === "retry"
            ? KQ.formatForGrade("✍️ まちがえたときの{自分|じぶん}の{字|じ}をふりかえろう")
            : strokeWarn
              ? KQ.formatForGrade("⚠️ {画数|かくすう}ちがいがあった{自分|じぶん}の{字|じ}をたしかめよう")
              : KQ.formatForGrade("✍️ お{手本|てほん}と あなたが{書|か}いた{字|じ}");
        previewHtml = `
          <div class="mistake-inline-strip">
            <span class="mistake-inline-caption ${capCls}">${KQ.escapeHtml(capTxt)}</span>
            ${KQ.buildMistakeCompareHtml(mistakeEntry, showRef)}
          </div>
        `;
      }
      li.innerHTML = `
        <div class="result-item-top">
          <div class="result-item-left">
            <span class="result-kanji-pill">${KQ.escapeHtml(question.kanji)}</span>
            <div class="result-item-text">
              <div class="result-item-reading">${KQ.escapeHtml(question.reading)}</div>
              <div class="result-item-sentence">${KQ.escapeHtml(fullText)}</div>
            </div>
          </div>
          <span class="result-status ${badgeClass}">${badgeText}</span>
        </div>
        ${previewHtml}
      `;
      KQ.el.resultList.appendChild(li);
    });

    // リザルト一覧内の手書き画像クリックで拡大モーダルを開く
    KQ.el.resultList.querySelectorAll("[data-zoom-hw-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        KQ.openHwZoomModal(btn.dataset.zoomHwId);
      });
    });

    if (missedQuestions.length > 0) {
      KQ.el.missedCount.textContent = String(missedQuestions.length);
      KQ.el.reviewMissedBtn.classList.remove("hidden");
      KQ.el.reviewMissedBtn.onclick = () => {
        if (isReading && typeof KQ.startReadingQuiz === "function") {
          KQ.startReadingQuiz(missedQuestions, KQ.formatForGrade("📖 よみにがて{復習|ふくしゅう}"), { courseKey: "reading" });
        } else {
          startGame(missedQuestions, getCourseLabel("review"), { courseKey: "review" });
        }
      };
    } else {
      KQ.el.reviewMissedBtn.classList.add("hidden");
    }

    KQ.state.transitioning = false;
    KQ.state.resultShownAt = Date.now();
    KQ.flushStudyTime();
    const sessionSecSnapshot = KQ.studyTracker.sessionElapsedSec;
    const sessionCourseSnapshot = KQ.studyTracker.courseKey;
    switchScreen("result");
    if (typeof KQ.trackEvent === "function") {
      KQ.trackEvent("study_complete", {
        mode: isReading ? "reading" : "write",
        course: sessionCourseSnapshot || "",
        input_mode: isReading ? (KQ.state.readingInputMode || "choice") : (KQ.state.inputMode || "handwriting"),
        question_count: denom,
        correct_count: correctCount,
        accuracy_pct: denom > 0 ? Math.round((correctCount / denom) * 100) : 0,
        stars: starCount,
        max_combo: KQ.state.maxCombo,
        duration_sec: Math.max(0, Math.round(Number(sessionSecSnapshot) || 0)),
        is_midway_quit: Boolean(isMidwayQuit)
      });
    }
    if (attempted.length > 0 && KQ.sheetSync.autoSend && KQ.sheetSync.url) {
      KQ.sendStudyLogToSheet(isMidwayQuit ? "midway" : "session", {
        courseKey: sessionCourseSnapshot,
        sessionSolved: attempted.length,
        sessionCorrect: correctCount,
        sessionSec: sessionSecSnapshot
      }, false);
    }
    KQ.sfx.clear();
    if (!isMidwayQuit && denom > 0 && rate >= 0.7) {
      KQ.confetti.launch(65);
    }
  }

  Object.assign(KQ, {
    syncActiveGradeUI,
    applyGradeTexts,
    setStudyGrade,
    syncModeUI,
    setHeaderMenuOpen,
    closeHeaderMenu,
    clearRevealConfirm,
    clearQuitConfirm,
    clearAllConfirmBubbles,
    syncMobileStickyOffsets,
    pushPlayHistoryGuard,
    handlePlayPopState,
    switchScreen,
    getKanjiRankTitle,
    setHomeTab,
    updateStartDashboard,
    getCourseLabel,
    startGame,
    returnToPokedexFromPractice,
    clearHintNudge,
    scheduleHintNudge,
    setHintVisibility,
    destroyHandwritingPads,
    updateSwapButtons,
    swapHandwritingPads,
    setupHandwritingPads,
    syncPrevQuestionButton,
    updateNextActionLabels,
    renderQuestion,
    updateComboBadge,
    displayAnswerAndExplanation,
    updateHwAutoJudgeUI,
    applyHandwritingAutoJudge,
    overrideHandwritingOutcome,
    advanceAfterHwAuto,
    markHwAutoAsUnlearned,
    revealAnswer,
    rewriteHandwriting,
    handleUnlearnedBeforeAnswer,
    proceedToNext,
    recordOutcome,
    goToPreviousQuestion,
    advanceAfterUnlearned,
    quitStudyMidway,
    showResult
  });
})(window.KQ);
