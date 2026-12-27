// 漢字クエスト DOM結線・イベント登録・公開API登録・アプリ初期化
(function (KQ) {
  "use strict";

  // DOM要素参照の一括取得（共有コンテナ KQ.el へ格納）
  // DOM参照
  Object.assign(KQ.el, {
    screenStart: document.getElementById("screen-start"),
    screenPlay: document.getElementById("screen-play"),
    screenResult: document.getElementById("screen-result"),
    screenPrint: document.getElementById("screen-print"),
    screenTracing: document.getElementById("screen-tracing"),
    brandHomeBtn: document.getElementById("brand-home-btn"),
    brandGradeTag: document.getElementById("brand-grade-tag"),
    brandSubText: document.getElementById("brand-sub-text"),
    menuToggleBtn: document.getElementById("menu-toggle-btn"),
    headerActions: document.getElementById("header-actions"),
    topPrintBtn: document.getElementById("top-print-btn"),
    manageBtn: document.getElementById("manage-btn"),
    settingsBtn: document.getElementById("settings-btn"),
    settingsDialog: document.getElementById("settings-dialog"),
    settingsModalTitle: document.getElementById("settings-modal-title"),
    settingsTabs: document.getElementById("settings-tabs"),
    settingsTabButtons: document.querySelectorAll("[data-settings-tab]"),
    settingsTabPanes: document.querySelectorAll("[data-settings-pane]"),
    settingsVersionFoot: document.getElementById("settings-version-foot"),
    penDockButtons: document.querySelectorAll("[data-open-setting]"),
    dockMetaFont: document.getElementById("dock-meta-font"),
    dockMetaPen: document.getElementById("dock-meta-pen"),
    dockMetaEffect: document.getElementById("dock-meta-effect"),
    dockMetaSound: document.getElementById("dock-meta-sound"),
    penStyleButtons: document.querySelectorAll(".pen-style-card"),
    penColorButtons: document.querySelectorAll(".pen-color-chip"),
    penEffectButtons: document.querySelectorAll(".pen-effect-card"),
    effectPreviewCanvas: document.getElementById("effect-preview-canvas"),
    effectPreviewStage: document.querySelector(".pen-effect-stage"),
    soundToggle: document.getElementById("sound-toggle"),
    soundIcon: document.getElementById("sound-icon"),
    soundStateTitle: document.getElementById("sound-state-title"),
    soundToggleLabel: document.getElementById("sound-toggle-label"),
    sfxVolumeRow: document.getElementById("sfx-volume-row"),
    sfxVolumeSlider: document.getElementById("sfx-volume-slider"),
    sfxVolumeFill: document.getElementById("sfx-volume-fill"),
    sfxVolumeThumb: document.getElementById("sfx-volume-thumb"),
    sfxVolumeLabel: document.getElementById("sfx-volume-label"),
    pencilSoundToggle: document.getElementById("pencil-sound-toggle"),
    pencilSoundIcon: document.getElementById("pencil-sound-icon"),
    pencilSoundStateTitle: document.getElementById("pencil-sound-state-title"),
    pencilSoundToggleLabel: document.getElementById("pencil-sound-toggle-label"),
    pencilVolumeRow: document.getElementById("pencil-volume-row"),
    pencilVolumeSlider: document.getElementById("pencil-volume-slider"),
    pencilVolumeFill: document.getElementById("pencil-volume-fill"),
    pencilVolumeThumb: document.getElementById("pencil-volume-thumb"),
    pencilVolumeLabel: document.getElementById("pencil-volume-label"),
    volumeStepDots: document.querySelectorAll(".vol-step-dot"),
    homeBtn: document.getElementById("home-btn"),
    dashPokedexButtons: document.querySelectorAll("[data-open-pokedex]"),

    dashKanjiCount: document.getElementById("dash-kanji-count"),
    dashKanjiTotal: document.getElementById("dash-kanji-total"),
    dashKanjiPct: document.getElementById("dash-kanji-pct"),
    dashTitle: document.getElementById("dash-title"),
    dashRankMedal: document.getElementById("dash-rank-medal"),
    dashRankName: document.getElementById("dash-rank-name"),
    dashMasteryLabel: document.getElementById("dash-mastery-label"),
    dashKanjiBar: document.getElementById("dash-kanji-bar"),
    statRemain: document.getElementById("stat-remain"),
    statSolved: document.getElementById("stat-solved"),
    statReview: document.getElementById("stat-review"),
    statUnlearned: document.getElementById("stat-unlearned"),
    dashAnalyticsBtn: document.getElementById("dash-analytics-btn"),
    statTimeToday: document.getElementById("stat-time-today"),
    statTimeTotal: document.getElementById("stat-time-total"),
    statSolvedToday: document.getElementById("stat-solved-today"),
    statSolvedTotal: document.getElementById("stat-solved-total"),
    statComboCurrent: document.getElementById("stat-combo-current"),
    statComboBest: document.getElementById("stat-combo-best"),
    statStreakDays: document.getElementById("stat-streak-days"),
    homeDailyDots: document.getElementById("home-daily-dots"),

    homeModeTabs: document.querySelectorAll(".home-mode-tab"),
    homePanelWrite: document.getElementById("home-panel-write"),
    homePanelReading: document.getElementById("home-panel-reading"),
    homePanelTracing: document.getElementById("home-panel-tracing"),
    tracingModeCards: document.querySelectorAll(".tracing-mode-card"),
    tracingIncludeSolvedSwitch: document.getElementById("tracing-include-solved-switch"),
    tracingMetaPick: document.getElementById("tracing-meta-pick"),
    tracingMetaRandom: document.getElementById("tracing-meta-random"),
    tracingMetaWeak: document.getElementById("tracing-meta-weak"),
    tracingMetaGallery: document.getElementById("tracing-meta-gallery"),
    tracingEmptyNotice: document.getElementById("tracing-empty-notice"),
    tracingStartBtn: document.getElementById("tracing-start-btn"),
    tracingStartBtnLabel: document.getElementById("tracing-start-btn-label"),
    tracingHomeGalleryBtn: document.getElementById("tracing-home-gallery-btn"),
    tracingPracticeView: document.getElementById("tracing-practice-view"),
    tracingModeTitle: document.getElementById("tracing-mode-title"),
    tracingBackHomeBtn: document.getElementById("tracing-back-home-btn"),
    tracingStageFrame: document.getElementById("tracing-stage-frame"),
    tracingModelChar: document.getElementById("tracing-model-char"),
    tracingGuideCanvas: document.getElementById("tracing-guide-canvas"),
    tracingCanvas: document.getElementById("tracing-canvas"),
    tracingFxCanvas: document.getElementById("tracing-fx-canvas"),
    tracingStrokeCountBadge: document.getElementById("tracing-stroke-count-badge"),
    tracingUndoBtn: document.getElementById("tracing-undo-btn"),
    tracingClearBtn: document.getElementById("tracing-clear-btn"),
    tracingPracticePanel: document.getElementById("tracing-practice-panel"),
    tracingCharHeading: document.getElementById("tracing-char-heading"),
    tracingStrokeMeta: document.getElementById("tracing-stroke-meta"),
    tracingWordMeta: document.getElementById("tracing-word-meta"),
    tracingBestMeta: document.getElementById("tracing-best-meta"),
    tracingModelToggle: document.getElementById("tracing-model-toggle"),
    tracingHintToggle: document.getElementById("tracing-hint-toggle"),
    tracingGridToggle: document.getElementById("tracing-grid-toggle"),
    tracingAnimBtn: document.getElementById("tracing-anim-btn"),
    tracingOrderSupportNote: document.getElementById("tracing-order-support-note"),
    tracingStrokeWarn: document.getElementById("tracing-stroke-warn"),
    tracingCheckBtn: document.getElementById("tracing-check-btn"),
    tracingRetrySameBtn: document.getElementById("tracing-retry-same-btn"),
    tracingResultCard: document.getElementById("tracing-result-card"),
    tracingResultRank: document.getElementById("tracing-result-rank"),
    tracingResultPct: document.getElementById("tracing-result-pct"),
    tracingResultStars: document.getElementById("tracing-result-stars"),
    tracingResultMsg: document.getElementById("tracing-result-msg"),
    tracingResultDetail: document.getElementById("tracing-result-detail"),
    tracingPickOtherBtn: document.getElementById("tracing-pick-other-btn"),
    tracingNextRandomBtn: document.getElementById("tracing-next-random-btn"),
    freeBgPickerView: document.getElementById("free-bg-picker-view"),
    freeBgPickCards: document.querySelectorAll("[data-free-pick-bg]"),
    freePickerGalleryBtn: document.getElementById("free-picker-gallery-btn"),
    freePickerHomeBtn: document.getElementById("free-picker-home-btn"),
    freeFullscreenView: document.getElementById("free-fullscreen-view"),
    freeBackPickerBtn: document.getElementById("free-back-picker-btn"),
    freeBackHomeBtn: document.getElementById("free-back-home-btn"),
    freeSceneTitle: document.getElementById("free-scene-title"),
    freeUndoBtn: document.getElementById("free-undo-btn"),
    freeRedoBtn: document.getElementById("free-redo-btn"),
    freeClearBtn: document.getElementById("free-clear-btn"),
    freeSaveArtBtn: document.getElementById("free-save-art-btn"),
    freeSaveMsg: document.getElementById("free-save-msg"),
    freeOpenGalleryBtn: document.getElementById("free-open-gallery-btn"),
    freeConfirmModal: document.getElementById("free-confirm-modal"),
    freeConfirmTitle: document.getElementById("free-confirm-title"),
    freeConfirmMsg: document.getElementById("free-confirm-msg"),
    freeConfirmCloseBtn: document.getElementById("free-confirm-close-btn"),
    freeConfirmSaveBtn: document.getElementById("free-confirm-save-btn"),
    freeConfirmPrimaryBtn: document.getElementById("free-confirm-primary-btn"),
    freeConfirmCancelBtn: document.getElementById("free-confirm-cancel-btn"),
    freeNameModal: document.getElementById("free-name-modal"),
    freeNameModalTitle: document.getElementById("free-name-modal-title"),
    freeNameCloseBtn: document.getElementById("free-name-close-btn"),
    freeNameInput: document.getElementById("free-name-input"),
    freeNameLen: document.getElementById("free-name-len"),
    freeNameKanaPanel: document.getElementById("free-name-kana-panel"),
    freeNameCancelBtn: document.getElementById("free-name-cancel-btn"),
    freeNameSubmitBtn: document.getElementById("free-name-submit-btn"),
    freeSceneStage: document.getElementById("free-scene-stage"),
    freeCanvasShell: document.getElementById("free-canvas-shell"),
    freeCanvasBoard: document.getElementById("free-canvas-board"),
    freeCanvas: document.getElementById("free-canvas"),
    freeFxCanvas: document.getElementById("free-fx-canvas"),
    freePenStyleGroup: document.getElementById("free-pen-style-group"),
    freePenStyleButtons: document.querySelectorAll("[data-free-pen-style]"),
    freeChalkLockBadge: document.getElementById("free-chalk-lock-badge"),
    freeWidthButtons: document.querySelectorAll("[data-free-width]"),
    freeColorRow: document.getElementById("free-color-row"),
    freeEffectSelect: document.getElementById("free-effect-select"),
    tracingPickerModal: document.getElementById("tracing-picker-modal"),
    tracingPickerTitle: document.getElementById("tracing-picker-title"),
    tracingPickerCloseBtn: document.getElementById("tracing-picker-close-btn"),
    tracingPickerGrid: document.getElementById("tracing-picker-grid"),
    tracingGalleryModal: document.getElementById("tracing-gallery-modal"),
    tracingGalleryCloseBtn: document.getElementById("tracing-gallery-close-btn"),
    tracingGalleryGridView: document.getElementById("tracing-gallery-grid-view"),
    tracingGalleryGrid: document.getElementById("tracing-gallery-grid"),
    tracingGalleryZoomView: document.getElementById("tracing-gallery-zoom-view"),
    tracingArtZoomStage: document.getElementById("tracing-art-zoom-stage"),
    tracingArtZoomImg: document.getElementById("tracing-art-zoom-img"),
    tracingArtZoomTitle: document.getElementById("tracing-art-zoom-title"),
    tracingArtZoomDate: document.getElementById("tracing-art-zoom-date"),
    tracingArtResumeBtn: document.getElementById("tracing-art-resume-btn"),
    tracingArtResumeNote: document.getElementById("tracing-art-resume-note"),
    tracingArtFullscreenBtn: document.getElementById("tracing-art-fullscreen-btn"),
    tracingArtFullscreenModal: document.getElementById("tracing-art-fullscreen-modal"),
    tracingArtFsTitle: document.getElementById("tracing-art-fs-title"),
    tracingArtFsStage: document.getElementById("tracing-art-fs-stage"),
    tracingArtFsImg: document.getElementById("tracing-art-fs-img"),
    tracingArtFsCloseBtn: document.getElementById("tracing-art-fs-close-btn"),
    tracingArtDownloadBtn: document.getElementById("tracing-art-download-btn"),
    tracingArtRenameBtn: document.getElementById("tracing-art-rename-btn"),
    tracingArtDeleteBtn: document.getElementById("tracing-art-delete-btn"),
    tracingArtBackBtn: document.getElementById("tracing-art-back-btn"),
    readingModeButtons: document.querySelectorAll(".reading-mode-option"),
    readingIncludeSolvedSwitch: document.getElementById("reading-include-solved-switch"),
    readingCourseButtons: document.querySelectorAll(".reading-course-option"),
    readingCourseTitleGeneral: document.getElementById("reading-course-title-general"),
    readingCourseTitleSub: document.getElementById("reading-course-title-sub"),
    readingMetaAll: document.getElementById("reading-meta-all"),
    readingMetaGeneral: document.getElementById("reading-meta-general"),
    readingMetaSub: document.getElementById("reading-meta-sub"),
    readingMetaReview: document.getElementById("reading-meta-review"),
    readingCountButtons: document.querySelectorAll(".reading-count-option"),
    readingEmptyNotice: document.getElementById("reading-empty-notice"),
    readingStartBtn: document.getElementById("reading-start-btn"),
    dockPokedexMeta: document.getElementById("dock-pokedex-meta"),

    modeButtons: Array.from(document.querySelectorAll(".mode-option")).filter((b) => !b.classList.contains("reading-mode-option")),
    includeSolvedSwitch: document.getElementById("include-solved-switch"),
    courseButtons: Array.from(document.querySelectorAll(".course-option")).filter((b) => !b.classList.contains("reading-course-option")),
    courseTitleGeneral: document.getElementById("course-title-general"),
    courseTitleSub: document.getElementById("course-title-sub"),
    courseMetaAll: document.getElementById("course-meta-all"),
    courseMetaGeneral: document.getElementById("course-meta-general"),
    courseMetaPrefecture: document.getElementById("course-meta-prefecture"),
    courseMetaReview: document.getElementById("course-meta-review"),
    countButtons: Array.from(document.querySelectorAll(".count-option")).filter((b) => !b.classList.contains("reading-count-option")),
    startEmptyNotice: document.getElementById("start-empty-notice"),
    startBtn: document.getElementById("start-btn"),
    openPrintModeBtn: document.getElementById("open-print-mode-btn"),

    hudCourseBadge: document.getElementById("hud-course-badge"),
    hudProgressText: document.getElementById("hud-progress-text"),
    hudTimer: document.getElementById("hud-timer"),
    hudCombo: document.getElementById("hud-combo"),
    hudStars: document.getElementById("hud-stars"),
    progressWrap: document.getElementById("progress-bar-wrap"),
    progressFill: document.getElementById("progress-fill"),

    stageCard: document.getElementById("stage-card"),
    questionBox: document.getElementById("question-box"),
    questionTag: document.getElementById("question-tag"),
    hintBtn: document.getElementById("hint-btn"),
    hintBox: document.getElementById("hint-box"),
    hintText: document.getElementById("hint-text"),
    hintCloseBtn: document.getElementById("hint-close-btn"),
    questionSentence: document.getElementById("question-sentence"),
    handwritingArea: document.getElementById("handwriting-area"),
    hwGuideText: document.getElementById("hw-guide-text"),
    hwPadsGrid: document.getElementById("hw-pads-grid"),
    hwClearAllBtn: document.getElementById("hw-clear-all-btn"),
    beforeAnswerActions: document.getElementById("before-answer-actions"),
    prevQuestionBtn: document.getElementById("prev-question-btn"),
    prevQuestionBtnLabel: document.getElementById("prev-question-btn-label"),
    revealBtn: document.getElementById("reveal-btn"),
    revealBtnLabel: document.getElementById("reveal-btn-label"),
    revealConfirmBubble: document.getElementById("reveal-confirm-bubble"),
    revealConfirmText: document.getElementById("reveal-confirm-text"),
    unlearnedBeforeBtn: document.getElementById("unlearned-before-btn"),
    answerPanel: document.getElementById("answer-panel"),
    answerBadge: document.getElementById("answer-badge"),
    answerReading: document.getElementById("answer-reading"),
    hwVerdictBar: document.getElementById("hw-verdict-bar"),
    hwVerdictIcon: document.getElementById("hw-verdict-icon"),
    hwVerdictTitle: document.getElementById("hw-verdict-title"),
    hwVerdictSub: document.getElementById("hw-verdict-sub"),
    hwEngineBadge: document.getElementById("hw-engine-badge"),
    hwCompareGrid: document.getElementById("hw-compare-grid"),
    kanjiGrid: document.getElementById("kanji-grid"),
    answerFullSentence: document.getElementById("answer-full-sentence"),
    answerNote: document.getElementById("answer-note"),
    judgeHwAuto: document.getElementById("judge-hw-auto"),
    hwAutoStatusMsg: document.getElementById("hw-auto-status-msg"),
    btnHwNext: document.getElementById("btn-hw-next"),
    btnHwNextLabel: document.getElementById("btn-hw-next-label"),
    btnHwOverrideCorrect: document.getElementById("btn-hw-override-correct"),
    btnHwOverrideRetry: document.getElementById("btn-hw-override-retry"),
    btnHwRewrite: document.getElementById("btn-hw-rewrite"),
    btnHwUnlearned: document.getElementById("btn-hw-unlearned"),
    judgeNormal: document.getElementById("judge-normal"),
    judgePrompt: document.getElementById("judge-prompt"),
    judgeUnlearnedDone: document.getElementById("judge-unlearned-done"),
    btnCorrect: document.getElementById("btn-correct"),
    btnRetry: document.getElementById("btn-retry"),
    btnUnlearnedAfter: document.getElementById("btn-unlearned-after"),
    btnNextAfterUnlearned: document.getElementById("btn-next-after-unlearned"),
    btnNextUnlearnedLabel: document.getElementById("btn-next-unlearned-label"),
    quitStudyBtn: document.getElementById("quit-study-btn"),
    quitConfirmBubble: document.getElementById("quit-confirm-bubble"),

    readingStageArea: document.getElementById("reading-stage-area"),
    readingStageTag: document.getElementById("reading-stage-tag"),
    readingSentenceBox: document.getElementById("reading-sentence-box"),
    readingSentence: document.getElementById("reading-sentence"),
    readingChoicesGrid: document.getElementById("reading-choices-grid"),
    readingChoiceSubmitBtn: document.getElementById("reading-choice-submit-btn"),
    readingKanaArea: document.getElementById("reading-kana-area"),
    readingKanaDisplay: document.getElementById("reading-kana-display"),
    readingKanaText: document.getElementById("reading-kana-text"),
    readingKanaLen: document.getElementById("reading-kana-len"),
    readingKanaPanel: document.getElementById("reading-kana-panel"),
    readingKanaMods: document.getElementById("reading-kana-mods"),
    readingKanaSubmitBtn: document.getElementById("reading-kana-submit-btn"),
    readingFeedbackBox: document.getElementById("reading-feedback-box"),
    readingNextBtn: document.getElementById("reading-next-btn"),
    readingNextBtnLabel: document.getElementById("reading-next-btn-label"),

    resultKicker: document.getElementById("result-kicker"),
    resultRank: document.getElementById("result-rank"),
    resultStarsDisplay: document.getElementById("result-stars-display"),
    resultSummary: document.getElementById("result-summary"),
    metricScoreLabel: document.getElementById("metric-score-label"),
    metricScore: document.getElementById("metric-score"),
    metricCombo: document.getElementById("metric-combo"),
    metricStars: document.getElementById("metric-stars"),
    resultList: document.getElementById("result-list"),
    reviewMissedBtn: document.getElementById("review-missed-btn"),
    missedCount: document.getElementById("missed-count"),
    backTitleBtn: document.getElementById("back-title-btn"),

    // A4プリント画面
    printTabButtons: document.querySelectorAll(".print-tab-btn"),
    printPaneCreate: document.getElementById("print-pane-create"),
    printPaneLookup: document.getElementById("print-pane-lookup"),
    printSourceSelect: document.getElementById("print-source-select"),
    printOptGeneral: document.getElementById("print-opt-general"),
    printOptUnseen: document.getElementById("print-opt-unseen"),
    printOptSub: document.getElementById("print-opt-sub"),
    printOptAll: document.getElementById("print-opt-all"),
    printCountSelect: document.getElementById("print-count-select"),
    printCreateNotice: document.getElementById("print-create-notice"),
    generatePrintBtn: document.getElementById("generate-print-btn"),
    generatedSheetPanel: document.getElementById("generated-sheet-panel"),
    genSheetNo: document.getElementById("gen-sheet-no"),
    genSheetMeta: document.getElementById("gen-sheet-meta"),
    printQuestionsBtn: document.getElementById("print-questions-btn"),
    genSheetPreview: document.getElementById("gen-sheet-preview"),
    printHistoryList: document.getElementById("print-history-list"),
    printBackHomeBtn: document.getElementById("print-back-home-btn"),
    printSheetArea: document.getElementById("print-sheet-area"),

    // 設定モーダル（見本漢字フォント選択・効果音・保護者向け機能グループ）
    cloudAuthBtn: document.getElementById("cloud-auth-btn"),
    cloudSyncModal: document.getElementById("cloud-sync-modal"),
    settingsModal: document.getElementById("settings-modal"),
    settingsBody: document.getElementById("settings-body"),
    settingsCloseBtn: document.getElementById("settings-close-btn"),
    fontOptionList: document.getElementById("font-option-list"),
    parentLockPill: document.getElementById("parent-lock-pill"),
    parentGateBox: document.getElementById("parent-gate-box"),
    parentGateOpenBtn: document.getElementById("parent-gate-open-btn"),
    parentPinPanel: document.getElementById("parent-pin-panel"),
    parentPinTitle: document.getElementById("parent-pin-title"),
    parentPinSub: document.getElementById("parent-pin-sub"),
    parentPinDots: document.getElementById("parent-pin-dots"),
    parentPinKeypad: document.getElementById("parent-pin-keypad"),
    parentPinMsg: document.getElementById("parent-pin-msg"),
    parentPinForgotBtn: document.getElementById("parent-pin-forgot-btn"),
    parentPinCancelBtn: document.getElementById("parent-pin-cancel-btn"),
    parentRecoveryBox: document.getElementById("parent-recovery-box"),
    parentRecoveryHint: document.getElementById("parent-recovery-hint"),
    parentRecoveryStartBtn: document.getElementById("parent-recovery-start-btn"),
    parentRecoveryVerifyCodeBtn: document.getElementById("parent-recovery-verify-code-btn"),
    parentRecoveryMsg: document.getElementById("parent-recovery-msg"),
    parentRecoveryBackBtn: document.getElementById("parent-recovery-back-btn"),
    parentZoneContent: document.getElementById("parent-zone-content"),
    parentAccItems: document.querySelectorAll(".parent-acc-item"),
    parentAccToggles: document.querySelectorAll("[data-parent-acc-toggle]"),
    parentAuthPill: document.getElementById("parent-auth-pill"),
    parentRecoveryEmailStatus: document.getElementById("parent-recovery-email-status"),
    parentPinChangeBtn: document.getElementById("parent-pin-change-btn"),
    parentEmailSetBtn: document.getElementById("parent-email-set-btn"),
    parentPinChangePanel: document.getElementById("parent-pin-change-panel"),
    parentChangeTitle: document.getElementById("parent-change-title"),
    parentChangeDots: document.getElementById("parent-change-dots"),
    parentChangeKeypad: document.getElementById("parent-change-keypad"),
    parentChangeCancelBtn: document.getElementById("parent-change-cancel-btn"),
    parentAuthMsg: document.getElementById("parent-auth-msg"),
    parentResetMsg: document.getElementById("parent-reset-msg"),
    pwaStatusPill: document.getElementById("pwa-status-pill"),
    pwaGuideText: document.getElementById("pwa-guide-text"),
    backupCopyCodeBtn: document.getElementById("backup-copy-code-btn"),
    backupPasteCodeBtn: document.getElementById("backup-paste-code-btn"),
    backupStatusMsg: document.getElementById("backup-status-msg"),
    hwLogStatusPill: document.getElementById("hw-log-status-pill"),
    hwStorageDetail: document.getElementById("hw-storage-detail"),
    hwStoragePct: document.getElementById("hw-storage-pct"),
    hwStorageBar: document.getElementById("hw-storage-bar"),
    hwMaxItemsSelect: document.getElementById("hw-max-items-select"),
    hwRetentionDaysSelect: document.getElementById("hw-retention-days-select"),
    hwLogPruneBtn: document.getElementById("hw-log-prune-btn"),
    hwLogClearAllBtn: document.getElementById("hw-log-clear-all-btn"),
    hwLogSettingsMsg: document.getElementById("hw-log-settings-msg"),

    // 学年変更モーダル
    gradeSwitchBtn: document.getElementById("grade-switch-btn"),
    gradeSwitchLabel: document.getElementById("grade-switch-label"),
    gradeModal: document.getElementById("grade-modal"),
    gradeCloseBtn: document.getElementById("grade-close-btn"),
    gradeOptionGrid: document.getElementById("grade-option-grid"),
    gradeSoonNotice: document.getElementById("grade-soon-notice"),

    // 漢字拡大モーダル
    zoomModal: document.getElementById("zoom-modal"),
    zoomCloseBtn: document.getElementById("zoom-close-btn"),
    zoomReading: document.getElementById("zoom-reading"),
    zoomKanjiGrid: document.getElementById("zoom-kanji-grid"),
    zoomSentence: document.getElementById("zoom-sentence"),
    zoomNote: document.getElementById("zoom-note"),
    zoomWeakBtn: document.getElementById("zoom-weak-btn"),

    // 図鑑・管理モーダル
    manageModal: document.getElementById("manage-modal"),
    modalCloseBtn: document.getElementById("modal-close-btn"),
    tabButtons: document.querySelectorAll(".tab-btn"),
    tabPokedexBtn: document.getElementById("tab-pokedex-btn"),
    tabCountUnlearned: document.getElementById("tab-count-unlearned"),
    tabCountReview: document.getElementById("tab-count-review"),
    tabCountMistakes: document.getElementById("tab-count-mistakes"),
    tabCountSolved: document.getElementById("tab-count-solved"),
    modalBody: document.getElementById("modal-body"),
    restoreUnlearnedAllBtn: document.getElementById("restore-unlearned-all-btn"),
    resetStudyTimeBtn: document.getElementById("reset-study-time-btn"),
    resetMistakesBtn: document.getElementById("reset-mistakes-btn"),
    resetAllBtn: document.getElementById("reset-all-btn"),

    // 手書き結果拡大モーダル
    hwZoomModal: document.getElementById("hw-zoom-modal"),
    hwZoomCloseBtn: document.getElementById("hw-zoom-close-btn"),
    hwZoomOutcome: document.getElementById("hw-zoom-outcome"),
    hwZoomDate: document.getElementById("hw-zoom-date"),
    hwZoomReading: document.getElementById("hw-zoom-reading"),
    hwZoomSentence: document.getElementById("hw-zoom-sentence"),
    hwZoomCompare: document.getElementById("hw-zoom-compare"),
    hwZoomNote: document.getElementById("hw-zoom-note"),
    hwZoomPracticeBtn: document.getElementById("hw-zoom-practice-btn"),
    hwZoomProtectBtn: document.getElementById("hw-zoom-protect-btn"),
    hwZoomDeleteBtn: document.getElementById("hw-zoom-delete-btn"),

    // 手書き記録の一括削除3択モーダル（保護データあり時）
    hwClearChoiceModal: document.getElementById("hw-clear-choice-modal"),
    hwClearChoiceCloseBtn: document.getElementById("hw-clear-choice-close-btn"),
    hwClearChoiceDesc: document.getElementById("hw-clear-choice-desc"),
    hwClearKeepProtectedBtn: document.getElementById("hw-clear-keep-protected-btn"),
    hwClearIncludeProtectedBtn: document.getElementById("hw-clear-include-protected-btn"),
    hwClearChoiceCancelBtn: document.getElementById("hw-clear-choice-cancel-btn"),

    // アップデート履歴モーダル
    changelogModal: document.getElementById("changelog-modal"),
    changelogCloseBtn: document.getElementById("changelog-close-btn"),
    changelogList: document.getElementById("changelog-list"),
    changelogCurrentVersion: document.getElementById("changelog-current-version"),
    changelogReloadBtn: document.getElementById("changelog-reload-btn"),

    // バージョン表記＆最新更新ボタン
    appVersionTop: document.getElementById("app-version-top"),
    appVersionSettings: document.getElementById("app-version-settings"),
    appReloadBtn: document.getElementById("app-reload-btn"),

    confettiCanvas: document.getElementById("confetti-canvas"),
    correctBurstOverlay: document.getElementById("correct-burst-overlay")
    });

  // ---------- イベント登録 ----------
  function bindEvents() {
    // 学習モードタブ選択（準備中 disabled タブは押下不可）
    if (KQ.el.homeModeTabs) {
      KQ.el.homeModeTabs.forEach((tabBtn) => {
        tabBtn.addEventListener("click", () => {
          if (tabBtn.disabled || tabBtn.getAttribute("aria-disabled") === "true") return;
          KQ.setHomeTab(tabBtn.dataset.homeTab);
          tabBtn.blur();
        });
      });
    }

    KQ.el.modeButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        KQ.state.inputMode = btn.dataset.mode === "handwriting" ? "handwriting" : "paper";
        try {
          window.localStorage.setItem(KQ.MODE_STORAGE_KEY, KQ.state.inputMode);
        } catch (_) {}
        if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
        btn.blur();
        KQ.sfx.click();
        KQ.syncModeUI();
      });
    });

    // 「一度解いた問題も出す」トグルスイッチ（ON=se03 / OFF=se04）
    KQ.el.includeSolvedSwitch.addEventListener("click", () => {
      KQ.state.includeSolved = !KQ.state.includeSolved;
      KQ.el.includeSolvedSwitch.blur();
      if (KQ.state.includeSolved) KQ.sfx.modalOpen();
      else KQ.sfx.modalClose();
      KQ.updateStartDashboard();
    });

    // 読みクイズ用「クリアずみの問題もだす」トグルスイッチ
    if (KQ.el.readingIncludeSolvedSwitch) {
      KQ.el.readingIncludeSolvedSwitch.addEventListener("click", () => {
        KQ.state.readingIncludeSolved = !KQ.state.readingIncludeSolved;
        KQ.el.readingIncludeSolvedSwitch.blur();
        if (KQ.state.readingIncludeSolved) KQ.sfx.modalOpen();
        else KQ.sfx.modalClose();
        KQ.updateReadingStartUI();
      });
    }

    // コース選択（書き・読み共通で引き継ぐ。選択後すぐにEnter/Spaceで開始できるようフォーカスを外す）
    KQ.el.courseButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextCourse = btn.dataset.course || "general";
        KQ.state.course = nextCourse;
        KQ.state.readingCourse = nextCourse;
        btn.blur();
        KQ.sfx.click();
        KQ.updateStartDashboard();
      });
    });

    // 問題数選択（書き・読み共通で引き継ぐ。選択後すぐにEnter/Spaceで開始できるようフォーカスを外す）
    KQ.el.countButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextCount = Number(btn.dataset.count) || 10;
        KQ.state.questionCount = nextCount;
        KQ.state.readingCount = nextCount;
        btn.blur();
        KQ.sfx.click();
        KQ.updateStartDashboard();
      });
    });

    // 手書きのかきごこち（ペン／筆）切替
    if (KQ.el.penStyleButtons) {
      KQ.el.penStyleButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          KQ.setPenStyle(btn.dataset.penStyle || "pen");
          btn.blur();
        });
      });
    }

    // 手書きの色（基本7色＋虹色）切替
    if (KQ.el.penColorButtons) {
      KQ.el.penColorButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          KQ.setPenColor(btn.dataset.penColor || "ink");
          btn.blur();
        });
      });
    }

    // 手書きエフェクト（8択）切替＆押下中ライブプレビュー
    let effectPreviewEngine = null;
    let effectPreviewTimerId = null;
    let effectPreviewStopTimerId = null;
    let effectPreviewBtn = null;
    let effectPreviewId = "none";
    let effectPreviewPointerId = null;
    let effectPreviewX = 120;
    let effectPreviewY = 120;
    let effectPreviewAngle = 0;
    let effectPreviewStartedAt = 0;
    let effectPreviewHandledPointerDown = false;

    function getEffectPreviewEngine() {
      if (!effectPreviewEngine && KQ.el.effectPreviewCanvas && KQ.HW && typeof KQ.HW.createEffectEngine === "function") {
        effectPreviewEngine = KQ.HW.createEffectEngine(KQ.el.effectPreviewCanvas, { maxParticles: 200 });
      }
      return effectPreviewEngine;
    }

    function updateEffectPreviewCoords(ev, btn) {
      const cv = KQ.el.effectPreviewCanvas;
      if (!cv || typeof cv.getBoundingClientRect !== "function") return;
      const cvRect = cv.getBoundingClientRect();
      if (!cvRect || cvRect.width <= 0 || cvRect.height <= 0) return;
      if (ev && typeof ev.clientX === "number" && typeof ev.clientY === "number" && (ev.clientX !== 0 || ev.clientY !== 0)) {
        effectPreviewX = Math.max(0, Math.min(cvRect.width, ev.clientX - cvRect.left));
        effectPreviewY = Math.max(0, Math.min(cvRect.height, ev.clientY - cvRect.top));
      } else if (btn && typeof btn.getBoundingClientRect === "function") {
        const bRect = btn.getBoundingClientRect();
        effectPreviewX = bRect.left - cvRect.left + bRect.width * 0.5;
        effectPreviewY = bRect.top - cvRect.top + bRect.height * 0.5;
      }
    }

    function stopEffectPreview() {
      if (effectPreviewStopTimerId) {
        clearTimeout(effectPreviewStopTimerId);
        effectPreviewStopTimerId = null;
      }
      if (effectPreviewTimerId) {
        clearInterval(effectPreviewTimerId);
        effectPreviewTimerId = null;
      }
      if (effectPreviewBtn) {
        effectPreviewBtn.classList.remove("is-previewing");
        effectPreviewBtn = null;
      }
      effectPreviewPointerId = null;
      effectPreviewId = "none";
      if (KQ.pencilSfx && typeof KQ.pencilSfx.stop === "function") {
        KQ.pencilSfx.stop();
      }
    }
    KQ.stopEffectPreview = stopEffectPreview;

    function startEffectPreview(effectId, btn, ev, autoStopMs) {
      stopEffectPreview();
      if (!effectId || effectId === "none") return;
      const eng = getEffectPreviewEngine();
      if (eng) eng.resize();
      updateEffectPreviewCoords(ev, btn);
      effectPreviewBtn = btn;
      effectPreviewId = effectId;
      effectPreviewAngle = 0;
      effectPreviewStartedAt = Date.now();
      effectPreviewPointerId = ev && ev.pointerId !== undefined ? ev.pointerId : null;
      if (btn) btn.classList.add("is-previewing");

      if (eng) {
        eng.spawn(effectId, effectPreviewX, effectPreviewY, 12, -4, true);
      }
      if (KQ.state.pencilSoundEnabled && KQ.pencilSfx) {
        KQ.pencilSfx.start();
      }
      effectPreviewTimerId = setInterval(() => {
        const curEng = getEffectPreviewEngine();
        if (!effectPreviewId || effectPreviewId === "none") return;
        effectPreviewAngle += 0.55;
        const r = 18;
        const ox = Math.cos(effectPreviewAngle) * r;
        const oy = Math.sin(effectPreviewAngle) * (r * 0.55);
        const dx = -Math.sin(effectPreviewAngle) * 14;
        const dy = Math.cos(effectPreviewAngle) * 9;
        if (curEng) {
          curEng.spawn(effectPreviewId, effectPreviewX + ox, effectPreviewY + oy, dx, dy, false);
        }
        if (KQ.state.pencilSoundEnabled && KQ.pencilSfx && typeof KQ.pencilSfx.previewPulse === "function") {
          KQ.pencilSfx.previewPulse(effectPreviewId);
        }
      }, 55);

      if (autoStopMs && autoStopMs > 0) {
        effectPreviewStopTimerId = setTimeout(stopEffectPreview, autoStopMs);
      }
    }

    function releaseEffectPreview() {
      if (!effectPreviewTimerId) return;
      const elapsed = Date.now() - effectPreviewStartedAt;
      const minHoldMs = 360;
      if (elapsed < minHoldMs) {
        if (effectPreviewStopTimerId) clearTimeout(effectPreviewStopTimerId);
        effectPreviewStopTimerId = setTimeout(stopEffectPreview, minHoldMs - elapsed);
      } else {
        stopEffectPreview();
      }
    }

    if (KQ.el.penEffectButtons) {
      KQ.el.penEffectButtons.forEach((btn) => {
        const effectId = btn.dataset.penEffect || "none";
        btn.addEventListener("pointerdown", (ev) => {
          if (ev && ev.pointerType === "mouse" && ev.button !== 0) return;
          effectPreviewHandledPointerDown = true;
          KQ.setPenEffect(effectId, { silent: true });
          if (effectId === "none") {
            stopEffectPreview();
            if (KQ.state.soundEnabled) KQ.sfx.click();
          } else {
            startEffectPreview(effectId, btn, ev, 0);
          }
        });
        btn.addEventListener("pointermove", (ev) => {
          if (!effectPreviewTimerId || effectPreviewBtn !== btn) return;
          if (effectPreviewPointerId !== null && ev.pointerId !== undefined && ev.pointerId !== effectPreviewPointerId) return;
          updateEffectPreviewCoords(ev, btn);
        });
        btn.addEventListener("pointerup", () => releaseEffectPreview());
        btn.addEventListener("pointercancel", () => releaseEffectPreview());
        btn.addEventListener("pointerleave", () => {
          if (effectPreviewBtn === btn) releaseEffectPreview();
        });
        btn.addEventListener("click", (ev) => {
          if (effectPreviewHandledPointerDown) {
            effectPreviewHandledPointerDown = false;
            btn.blur();
            return;
          }
          // キーボード（Enter / Space）操作時
          KQ.setPenEffect(effectId, { silent: true });
          if (effectId === "none") {
            stopEffectPreview();
            if (KQ.state.soundEnabled) KQ.sfx.click();
          } else {
            startEffectPreview(effectId, btn, ev, 420);
          }
          btn.blur();
        });
      });
      if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
        window.addEventListener("pointerup", releaseEffectPreview);
        window.addEventListener("pointercancel", releaseEffectPreview);
        window.addEventListener("blur", stopEffectPreview);
      }
    }

    // ホーム画面の筆設定フッター（4項目）：各ボタンで個別設定ページが飛び出す
    if (KQ.el.penDockButtons) {
      KQ.el.penDockButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          KQ.closeHeaderMenu();
          KQ.openSettingsModal({ tab: btn.dataset.openSetting || "font", singleMode: true });
          btn.blur();
        });
      });
    }

    // 設定モーダル内のタブ切替
    if (KQ.el.settingsTabButtons) {
      KQ.el.settingsTabButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          KQ.setSettingsTab(btn.dataset.settingsTab || "font");
          btn.blur();
        });
      });
    }

    // 効果音ON/OFF（独立切替・ON時=se03）
    KQ.el.soundToggle.addEventListener("click", () => {
      KQ.setSfxEnabled(!KQ.state.soundEnabled);
    });

    // 筆（筆記音）ON/OFF（独立切替）
    if (KQ.el.pencilSoundToggle) {
      KQ.el.pencilSoundToggle.addEventListener("click", () => {
        KQ.setPencilSoundEnabled(!KQ.state.pencilSoundEnabled);
      });
    }

    // 効果音・筆の5段階ボリュームスライダー（ドラッグ・クリック・目盛りタップ・キーボード矢印キー対応）
    function bindVolumeSlider(sliderEl, target) {
      if (!sliderEl) return;
      const isSfx = target === "sfx";
      const isEnabled = () => (isSfx ? KQ.state.soundEnabled : KQ.state.pencilSoundEnabled);
      const getLevel = () => (isSfx ? KQ.state.sfxVolumeLevel : KQ.state.pencilVolumeLevel);
      const applyLevel = (lv, silent) => (isSfx ? KQ.setSfxVolumeLevel(lv, { silent }) : KQ.setPencilVolumeLevel(lv, { silent }));

      const clientXToStep = (clientX) => {
        const rect = sliderEl.getBoundingClientRect();
        if (!rect || rect.width <= 0) return getLevel();
        const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
        return Math.round(ratio * (KQ.VOLUME_LEVEL_MAX - KQ.VOLUME_LEVEL_MIN)) + KQ.VOLUME_LEVEL_MIN;
      };

      let draggingPointerId = null;
      sliderEl.addEventListener("pointerdown", (e) => {
        if (!isEnabled()) return;
        if (e.target && e.target.dataset && e.target.dataset.step) return;
        if (typeof e.preventDefault === "function") e.preventDefault();
        draggingPointerId = e.pointerId !== undefined ? e.pointerId : 0;
        if (typeof sliderEl.setPointerCapture === "function" && e.pointerId !== undefined) {
          try { sliderEl.setPointerCapture(e.pointerId); } catch (_) {}
        }
        applyLevel(clientXToStep(e.clientX), false);
      });
      sliderEl.addEventListener("pointermove", (e) => {
        if (draggingPointerId === null || !isEnabled()) return;
        const pid = e.pointerId !== undefined ? e.pointerId : 0;
        if (pid !== draggingPointerId) return;
        const nextStep = clientXToStep(e.clientX);
        if (nextStep !== getLevel()) {
          applyLevel(nextStep, false);
        }
      });
      const endDrag = (e) => {
        if (draggingPointerId === null) return;
        if (typeof sliderEl.releasePointerCapture === "function" && e && e.pointerId !== undefined) {
          try { sliderEl.releasePointerCapture(e.pointerId); } catch (_) {}
        }
        draggingPointerId = null;
      };
      sliderEl.addEventListener("pointerup", endDrag);
      sliderEl.addEventListener("pointercancel", endDrag);

      sliderEl.addEventListener("keydown", (e) => {
        if (!isEnabled()) return;
        const cur = getLevel();
        let next = cur;
        if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = Math.max(KQ.VOLUME_LEVEL_MIN, cur - 1);
        else if (e.key === "ArrowRight" || e.key === "ArrowUp") next = Math.min(KQ.VOLUME_LEVEL_MAX, cur + 1);
        else if (e.key === "Home") next = KQ.VOLUME_LEVEL_MIN;
        else if (e.key === "End") next = KQ.VOLUME_LEVEL_MAX;
        else return;
        if (typeof e.preventDefault === "function") e.preventDefault();
        if (next !== cur) applyLevel(next, false);
      });
    }
    bindVolumeSlider(KQ.el.sfxVolumeSlider, "sfx");
    bindVolumeSlider(KQ.el.pencilVolumeSlider, "pencil");

    if (KQ.el.volumeStepDots) {
      KQ.el.volumeStepDots.forEach((dot) => {
        dot.addEventListener("click", () => {
          const target = dot.dataset.volTarget;
          const step = KQ.clampVolumeLevel(dot.dataset.step);
          if (target === "sfx" && KQ.state.soundEnabled) KQ.setSfxVolumeLevel(step);
          else if (target === "pencil" && KQ.state.pencilSoundEnabled) KQ.setPencilVolumeLevel(step);
        });
      });
    }

    // トップ画面の各ステータスクリックで漢字図鑑モーダルの対応タブへ遷移
    KQ.el.dashPokedexButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        KQ.closeHeaderMenu();
        KQ.openManageModal(btn.dataset.openPokedex || "pokedex");
      });
    });

    // トップ画面の学習時間カードクリックで学習分析グラフを開く
    if (KQ.el.dashAnalyticsBtn) {
      KQ.el.dashAnalyticsBtn.addEventListener("click", () => {
        KQ.closeHeaderMenu();
        KQ.openManageModal("analytics");
      });
    }

    // 全画面でドラッグ操作による範囲選択・青反転・画像ドラッグを完全にブロック（入力欄は除外）
    document.addEventListener("selectstart", (e) => {
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      e.preventDefault();
    });
    document.addEventListener("dragstart", (e) => {
      e.preventDefault();
    });

    // iPad でのダブルタップ拡大・ピンチ拡大を抑止
    document.addEventListener("dblclick", (e) => {
      e.preventDefault();
    }, { passive: false });
    document.addEventListener("gesturestart", (e) => {
      e.preventDefault();
    }, { passive: false });

    // タブ非アクティブ・別ウィンドウ切替・画面スリープ・ページ離脱時に学習タイマーを即一時停止＆保存
    document.addEventListener("visibilitychange", () => {
      if (document.hidden || document.visibilityState !== "visible") {
        KQ.pauseStudyClock();
      } else {
        KQ.studyTracker.windowFocused = typeof document.hasFocus === "function" ? document.hasFocus() : true;
        KQ.resumeStudyClockAnchor();
      }
    });
    window.addEventListener("blur", () => {
      KQ.pauseStudyClock();
      KQ.studyTracker.windowFocused = false;
    });
    window.addEventListener("focus", () => {
      KQ.studyTracker.windowFocused = true;
      KQ.resumeStudyClockAnchor();
    });
    window.addEventListener("pagehide", () => KQ.pauseStudyClock());
    window.addEventListener("pageshow", () => {
      KQ.studyTracker.windowFocused = typeof document.hasFocus === "function" ? document.hasFocus() : true;
      KQ.resumeStudyClockAnchor();
    });
    window.addEventListener("beforeunload", KQ.flushStudyTime);

    // スマホ用ハンバーガーメニュー開閉・メニュー外クリックで閉じる
    if (KQ.el.menuToggleBtn && KQ.el.headerActions) {
      KQ.el.menuToggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isOpen = KQ.el.headerActions.classList.contains("is-open");
        if (isOpen) KQ.sfx.modalClose();
        else KQ.sfx.modalOpen();
        KQ.setHeaderMenuOpen(!isOpen);
      });
      document.addEventListener("click", (e) => {
        if (!KQ.el.headerActions.classList.contains("is-open")) return;
        if (!KQ.el.headerActions.contains(e.target) && !KQ.el.menuToggleBtn.contains(e.target)) {
          KQ.closeHeaderMenu();
        }
      });
    }

    // ヘッダー・スタート画面ナビ
    KQ.el.brandHomeBtn.addEventListener("click", () => {
      KQ.sfx.home();
      KQ.closeHeaderMenu();
      KQ.closeZoomModal({ silent: true });
      KQ.closeSettingsModal({ silent: true });
      KQ.closeGradeModal({ silent: true });
      KQ.closeManageModal({ silent: true });
      KQ.switchScreen("start");
    });
    if (KQ.el.gradeSwitchBtn) {
      KQ.el.gradeSwitchBtn.addEventListener("click", () => {
        KQ.closeHeaderMenu();
        KQ.openGradeModal();
      });
    }
    if (KQ.el.gradeCloseBtn) {
      KQ.el.gradeCloseBtn.addEventListener("click", () => {
        KQ.closeGradeModal();
      });
    }
    if (KQ.el.gradeModal) {
      KQ.el.gradeModal.addEventListener("click", (e) => {
        if (e.target === KQ.el.gradeModal) KQ.closeGradeModal();
      });
    }
    KQ.el.topPrintBtn.addEventListener("click", () => {
      KQ.sfx.home();
      KQ.closeHeaderMenu();
      KQ.openPrintScreen("create");
    });
    KQ.el.homeBtn.addEventListener("click", () => {
      KQ.sfx.home();
      KQ.closeHeaderMenu();
      KQ.switchScreen("start");
    });
    if (KQ.el.openPrintModeBtn) {
      KQ.el.openPrintModeBtn.addEventListener("click", () => {
        KQ.sfx.home();
        KQ.openPrintScreen("create");
      });
    }
    KQ.el.printBackHomeBtn.addEventListener("click", () => {
      KQ.sfx.home();
      KQ.switchScreen("start");
    });

    // クイズ開始（書き・読み）
    KQ.el.startBtn.addEventListener("click", () => KQ.startGame());
    if (KQ.el.readingModeButtons) {
      KQ.el.readingModeButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          KQ.setReadingInputMode(btn.dataset.readingMode || "choice");
          btn.blur();
        });
      });
    }
    if (KQ.el.readingCourseButtons) {
      KQ.el.readingCourseButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const nextCourse = btn.dataset.readingCourse || "general";
          KQ.state.readingCourse = nextCourse;
          KQ.state.course = nextCourse;
          btn.blur();
          KQ.sfx.click();
          KQ.updateStartDashboard();
        });
      });
    }
    if (KQ.el.readingCountButtons) {
      KQ.el.readingCountButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const nextCount = Number(btn.dataset.readingCount) || 10;
          KQ.state.readingCount = nextCount;
          KQ.state.questionCount = nextCount;
          btn.blur();
          KQ.sfx.click();
          KQ.updateStartDashboard();
        });
      });
    }
    if (KQ.el.readingStartBtn) {
      KQ.el.readingStartBtn.addEventListener("click", () => KQ.startReadingQuiz());
    }
    if (KQ.el.readingChoicesGrid) {
      KQ.el.readingChoicesGrid.addEventListener("click", (e) => {
        const targetBtn = e.target && e.target.closest ? e.target.closest("[data-choice-index]") : null;
        if (!targetBtn || targetBtn.disabled) return;
        KQ.selectReadingChoice(Number(targetBtn.dataset.choiceIndex));
      });
    }
    if (KQ.el.readingChoiceSubmitBtn) {
      KQ.el.readingChoiceSubmitBtn.addEventListener("click", () => KQ.confirmReadingChoice());
    }
    if (KQ.el.readingKanaPanel) {
      KQ.el.readingKanaPanel.addEventListener("click", (e) => {
        const targetBtn = e.target && e.target.closest ? e.target.closest("[data-kana-char]") : null;
        if (!targetBtn || targetBtn.disabled) return;
        KQ.appendReadingKana(targetBtn.dataset.kanaChar);
      });
    }
    if (KQ.el.readingKanaMods) {
      KQ.el.readingKanaMods.addEventListener("click", (e) => {
        const targetBtn = e.target && e.target.closest ? e.target.closest("[data-kana-action]") : null;
        if (!targetBtn || targetBtn.disabled) return;
        const action = targetBtn.dataset.kanaAction;
        if (action === "backspace") KQ.backspaceReadingKana();
        else if (action === "clear") KQ.clearReadingKana();
        else KQ.transformReadingKana(action);
      });
    }
    if (KQ.el.readingKanaSubmitBtn) {
      KQ.el.readingKanaSubmitBtn.addEventListener("click", () => KQ.submitReadingKanaAnswer());
    }
    if (KQ.el.readingNextBtn) {
      KQ.el.readingNextBtn.addEventListener("click", () => KQ.proceedReadingNext());
    }

    // 手書き枠内での誤ドラッグによる文字選択（青反転）を完全に防ぐ
    if (KQ.el.handwritingArea) {
      KQ.el.handwritingArea.addEventListener("selectstart", (e) => e.preventDefault());
      KQ.el.handwritingArea.addEventListener("dragstart", (e) => e.preventDefault());
    }

    // 確認吹き出しの外をクリックしたらキャンセルして閉じる
    document.addEventListener("click", (e) => {
      if (KQ.state.confirmEmptyReveal) {
        const inReveal =
          (KQ.el.revealBtn && KQ.el.revealBtn.contains(e.target)) ||
          (KQ.el.revealConfirmBubble && KQ.el.revealConfirmBubble.contains(e.target));
        if (!inReveal) KQ.clearRevealConfirm();
      }
      if (KQ.state.confirmQuit) {
        const inQuit =
          (KQ.el.quitStudyBtn && KQ.el.quitStudyBtn.contains(e.target)) ||
          (KQ.el.quitConfirmBubble && KQ.el.quitConfirmBubble.contains(e.target));
        if (!inQuit) KQ.clearQuitConfirm();
      }
    });

    // ヒントの開閉トグル（開く=se03 / 閉じる=se04）
    KQ.el.hintBtn.addEventListener("click", () => {
      const nextOpen = !KQ.state.hintOpen;
      if (nextOpen) KQ.sfx.modalOpen();
      else KQ.sfx.modalClose();
      KQ.clearAllConfirmBubbles();
      KQ.setHintVisibility(nextOpen);
    });
    KQ.el.hintCloseBtn.addEventListener("click", () => {
      KQ.sfx.modalClose();
      KQ.setHintVisibility(false);
    });

    // 前の問題に戻る / 回答を見る / 回答前未習 / 手書き一括消去・自動判定後の操作
    KQ.el.prevQuestionBtn.addEventListener("click", KQ.goToPreviousQuestion);
    KQ.el.revealBtn.addEventListener("click", KQ.revealAnswer);
    KQ.el.unlearnedBeforeBtn.addEventListener("click", KQ.handleUnlearnedBeforeAnswer);
    KQ.el.hwClearAllBtn.addEventListener("click", () => {
      KQ.sfx.modalClose();
      KQ.clearAllConfirmBubbles();
      KQ.state.hwPads.forEach((p) => p.clear());
      // ぜんぶけす後、5秒間書き始めなかったらヒントボタンをふんわり発光させる
      KQ.scheduleHintNudge();
    });
    KQ.el.btnHwNext.addEventListener("click", KQ.advanceAfterHwAuto);
    KQ.el.btnHwOverrideCorrect.addEventListener("click", () => KQ.overrideHandwritingOutcome("correct"));
    KQ.el.btnHwOverrideRetry.addEventListener("click", () => KQ.overrideHandwritingOutcome("retry"));
    KQ.el.btnHwRewrite.addEventListener("click", KQ.rewriteHandwriting);
    KQ.el.btnHwUnlearned.addEventListener("click", KQ.markHwAutoAsUnlearned);

    // 画面回転・リサイズ時に手書きCanvasを再調整＆スマホ追従オフセット更新＆PC/タブレット幅ならハンバーガーメニューを閉じる
    const handleViewportResize = () => {
      if (window.innerWidth > 680) {
        KQ.closeHeaderMenu();
      }
      if (!KQ.el.screenPlay.classList.contains("hidden") && !KQ.state.answered) {
        KQ.state.hwPads.forEach((p) => p.resize());
        KQ.syncMobileStickyOffsets();
      }
    };
    window.addEventListener("resize", handleViewportResize);
    window.addEventListener("orientationchange", () => {
      setTimeout(handleViewportResize, 120);
    });
    window.addEventListener("popstate", KQ.handlePlayPopState);

    // 回答後3ボタン / 解説確認後の次へ / 途中終了
    KQ.el.btnCorrect.addEventListener("click", () => KQ.recordOutcome("correct"));
    KQ.el.btnRetry.addEventListener("click", () => KQ.recordOutcome("retry"));
    KQ.el.btnUnlearnedAfter.addEventListener("click", () => KQ.recordOutcome("unlearned"));
    KQ.el.btnNextAfterUnlearned.addEventListener("click", KQ.advanceAfterUnlearned);
    KQ.el.quitStudyBtn.addEventListener("click", KQ.quitStudyMidway);

    // キーボードショートカット（Escapeでモーダルやメニューを閉じる / Enter・Spaceで開始・回答を見る・かけた！・次へ進む）
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (KQ.el.tracingArtFullscreenModal && !KQ.el.tracingArtFullscreenModal.classList.contains("hidden")) {
          KQ.closeGalleryFullscreen();
          return;
        }
        if (KQ.state.confirmEmptyReveal || KQ.state.confirmQuit) {
          KQ.clearAllConfirmBubbles();
          return;
        }
        if (KQ.el.headerActions && KQ.el.headerActions.classList.contains("is-open")) {
          KQ.closeHeaderMenu();
          return;
        }
        if (KQ.el.hwClearChoiceModal && !KQ.el.hwClearChoiceModal.classList.contains("hidden")) {
          KQ.closeHwClearChoiceModal();
          return;
        }
        if (KQ.el.freeNameModal && !KQ.el.freeNameModal.classList.contains("hidden")) {
          KQ.closeFreeNameModal();
          return;
        }
        if (KQ.el.freeConfirmModal && !KQ.el.freeConfirmModal.classList.contains("hidden")) {
          KQ.closeFreeConfirmModal();
          return;
        }
        if (KQ.el.changelogModal && !KQ.el.changelogModal.classList.contains("hidden")) {
          KQ.closeChangelogModal();
          return;
        }
        if (KQ.el.hwZoomModal && !KQ.el.hwZoomModal.classList.contains("hidden")) {
          KQ.closeHwZoomModal();
          return;
        }
        if (KQ.el.gradeModal && !KQ.el.gradeModal.classList.contains("hidden")) {
          KQ.closeGradeModal();
          return;
        }
        if (!KQ.el.zoomModal.classList.contains("hidden")) {
          KQ.closeZoomModal();
          return;
        }
        if (KQ.el.cloudSyncModal && !KQ.el.cloudSyncModal.classList.contains("hidden")) {
          if (typeof KQ.closeCloudSyncModal === "function") KQ.closeCloudSyncModal();
          else KQ.el.cloudSyncModal.classList.add("hidden");
          return;
        }
        if (!KQ.el.settingsModal.classList.contains("hidden")) {
          KQ.closeSettingsModal();
          return;
        }
        if (!KQ.el.manageModal.classList.contains("hidden")) {
          KQ.closeManageModal();
          return;
        }
      }
      if (e.isComposing || e.repeat) return;
      if (KQ.el.cloudSyncModal && !KQ.el.cloudSyncModal.classList.contains("hidden")) return;
      if (KQ.el.tracingArtFullscreenModal && !KQ.el.tracingArtFullscreenModal.classList.contains("hidden")) return;
      if (KQ.el.freeNameModal && !KQ.el.freeNameModal.classList.contains("hidden")) return;
      if (KQ.el.freeConfirmModal && !KQ.el.freeConfirmModal.classList.contains("hidden")) return;
      if (KQ.el.hwClearChoiceModal && !KQ.el.hwClearChoiceModal.classList.contains("hidden")) return;
      if (KQ.el.changelogModal && !KQ.el.changelogModal.classList.contains("hidden")) return;
      if (KQ.el.hwZoomModal && !KQ.el.hwZoomModal.classList.contains("hidden")) return;
      // 設定モーダル内で暗証番号テンキーが開いている時はキーボードの数字・Backspaceでも入力可能
      if (!KQ.el.settingsModal.classList.contains("hidden")) {
        const isDigit = /^[0-9]$/.test(e.key);
        const isBack = e.key === "Backspace";
        if (isDigit || isBack) {
          if (KQ.changePinFlow.active && KQ.el.parentPinChangePanel && !KQ.el.parentPinChangePanel.classList.contains("hidden")) {
            e.preventDefault();
            KQ.handleChangePinKey(isBack ? "back" : e.key);
            return;
          }
          if (KQ.el.parentPinPanel && !KQ.el.parentPinPanel.classList.contains("hidden")) {
            e.preventDefault();
            KQ.handleGatePinKey(isBack ? "back" : e.key);
            return;
          }
        }
        return;
      }
      if (KQ.el.gradeModal && !KQ.el.gradeModal.classList.contains("hidden")) return;
      if (!KQ.el.manageModal.classList.contains("hidden")) return;
      if (!KQ.el.zoomModal.classList.contains("hidden")) return;

      // プレイ画面での読みクイズ キー操作（4択: 1〜4で選択 / 50音入力: Backspace・Enter）
      if (KQ.el.screenStart.classList.contains("hidden") && !KQ.el.screenPlay.classList.contains("hidden")) {
        if (KQ.state.quizMode === "reading" && !KQ.state.answered) {
          if (KQ.state.readingInputMode === "choice" && /^[1-4]$/.test(e.key)) {
            e.preventDefault();
            KQ.selectReadingChoice(Number(e.key) - 1);
            return;
          }
          if (KQ.state.readingInputMode === "kana") {
            if (e.key === "Backspace") {
              e.preventDefault();
              KQ.backspaceReadingKana();
              return;
            }
            if (e.key === "Enter" && KQ.state.readingKanaInput) {
              e.preventDefault();
              KQ.submitReadingKanaAnswer();
              return;
            }
          }
        }
      }

      const isTriggerKey = e.key === "Enter" || e.key === " " || e.code === "Space";
      if (!isTriggerKey) return;

      const active = document.activeElement;
      const isInteractive = active && ["BUTTON", "A", "INPUT", "SELECT", "TEXTAREA"].includes(active.tagName);

      // 1. スタート画面：「はじめる！」を実行（選択中タブに応じて書き／読みを開始）
      if (!KQ.el.screenStart.classList.contains("hidden")) {
        if (KQ.state.homeTab === "reading" && KQ.el.readingStartBtn) {
          if (isInteractive && active !== KQ.el.readingStartBtn) return;
          if (!KQ.el.readingStartBtn.disabled) {
            e.preventDefault();
            KQ.startReadingQuiz();
          }
          return;
        }
        if (KQ.state.homeTab !== "write") return;
        if (isInteractive && active !== KQ.el.startBtn) return;
        if (!KQ.el.startBtn.disabled) {
          e.preventDefault();
          KQ.startGame();
        }
        return;
      }

      // 2. プレイ画面：「回答を見る / こたえあわせ」／次へ進む／紙モードの「かけた！」／読みクイズの次へ
      if (!KQ.el.screenPlay.classList.contains("hidden")) {
        if (KQ.state.transitioning || KQ.state.hwRecognizing) return;
        if (KQ.state.quizMode === "reading") {
          if (!KQ.state.answered) {
            if (KQ.state.readingInputMode === "choice" && KQ.state.readingSelectedIndex >= 0) {
              const isOtherChoiceBtn =
                isInteractive &&
                active !== KQ.el.readingChoiceSubmitBtn &&
                !(active.classList && active.classList.contains("reading-choice-btn"));
              if (isOtherChoiceBtn) return;
              e.preventDefault();
              KQ.confirmReadingChoice();
            }
            return;
          }
          const isOtherReadingBtn = isInteractive && active !== KQ.el.readingNextBtn;
          if (isOtherReadingBtn) return;
          e.preventDefault();
          KQ.proceedReadingNext();
          return;
        }
        const isOtherButton =
          isInteractive &&
          active !== KQ.el.revealBtn &&
          active !== KQ.el.btnCorrect &&
          active !== KQ.el.btnHwNext &&
          active !== KQ.el.btnNextAfterUnlearned;
        if (isOtherButton) return;

        if (!KQ.state.answered) {
          e.preventDefault();
          KQ.revealAnswer();
        } else if (KQ.state.unlearnedPreview) {
          e.preventDefault();
          KQ.advanceAfterUnlearned();
        } else if (KQ.state.hwAutoJudged) {
          e.preventDefault();
          KQ.advanceAfterHwAuto();
        } else {
          e.preventDefault();
          KQ.recordOutcome("correct");
        }
        return;
      }

      // 3. リザルト画面（全問題終了後）：「ホームへ もどる」でいったんホームへ戻る
      if (!KQ.el.screenResult.classList.contains("hidden")) {
        if (Date.now() - KQ.state.resultShownAt < 350) return;
        if (isInteractive && active !== KQ.el.backTitleBtn) return;

        e.preventDefault();
        KQ.sfx.clear();
        KQ.switchScreen("start");
      }
    });

    // リザルト最下部の「ホームへもどる」ボタンは se08（問題終了音）を鳴らしてホームへ戻る
    KQ.el.backTitleBtn.addEventListener("click", () => {
      KQ.sfx.clear();
      KQ.switchScreen("start");
    });

    // A4プリント画面のタブ・作成・印刷
    KQ.el.printTabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        KQ.state.activePrintTab = btn.dataset.printTab;
        KQ.sfx.click();
        if (KQ.state.activePrintTab === "lookup") {
          KQ.state.expandedAnswerNos.clear();
          KQ.renderPrintHistory();
        }
        KQ.renderPrintTabs();
      });
    });

    KQ.el.generatePrintBtn.addEventListener("click", KQ.generatePrintableSheet);

    // 印刷ボタンを押した時に初めて問題集Noを登録してからA4印刷する
    KQ.el.printQuestionsBtn.addEventListener("click", () => {
      const sheet = KQ.registerDraftIfNeeded();
      if (sheet) KQ.executePrintSheet(sheet, "questions");
    });

    // 設定モーダル（見本漢字フォント選択・データ保存/復元・スプレッドシート連携・バージョン更新）
    KQ.el.settingsBtn.addEventListener("click", () => {
      KQ.closeHeaderMenu();
      KQ.openSettingsModal({ tab: "font", singleMode: false });
    });
    KQ.el.settingsCloseBtn.addEventListener("click", () => {
      KQ.closeSettingsModal();
    });
    KQ.el.settingsModal.addEventListener("click", (e) => {
      if (e.target === KQ.el.settingsModal) KQ.closeSettingsModal();
    });
    if (KQ.el.appReloadBtn) {
      KQ.el.appReloadBtn.addEventListener("click", () => {
        KQ.sfx.click();
        KQ.reloadLatestApp();
      });
    }
    if (KQ.el.parentGateOpenBtn) {
      KQ.el.parentGateOpenBtn.addEventListener("click", () => {
        KQ.sfx.click();
        KQ.startPinFlow(KQ.parentAuth.pinHash ? "unlock" : "setup1");
      });
    }
    if (KQ.el.parentPinKeypad) {
      KQ.el.parentPinKeypad.querySelectorAll("[data-pin-key]").forEach((btn) => {
        btn.addEventListener("click", () => KQ.handleGatePinKey(btn.dataset.pinKey));
      });
    }
    if (KQ.el.parentPinCancelBtn) {
      KQ.el.parentPinCancelBtn.addEventListener("click", () => {
        KQ.sfx.modalClose();
        KQ.hidePinPanels();
      });
    }
    if (KQ.el.parentPinForgotBtn) {
      KQ.el.parentPinForgotBtn.addEventListener("click", () => {
        KQ.sfx.click();
        KQ.openPinRecoveryPanel();
      });
    }
    if (KQ.el.parentRecoveryStartBtn) {
      KQ.el.parentRecoveryStartBtn.addEventListener("click", () => {
        KQ.startPinRecoveryByEmail();
      });
    }
    if (KQ.el.parentRecoveryVerifyCodeBtn) {
      KQ.el.parentRecoveryVerifyCodeBtn.addEventListener("click", () => {
        KQ.verifyRecoveryCodePrompt();
      });
    }
    if (KQ.el.parentRecoveryBackBtn) {
      KQ.el.parentRecoveryBackBtn.addEventListener("click", () => {
        KQ.sfx.click();
        KQ.startPinFlow("unlock");
      });
    }
    if (KQ.el.parentPinChangeBtn) {
      KQ.el.parentPinChangeBtn.addEventListener("click", () => {
        KQ.sfx.click();
        if (KQ.el.parentAuthMsg) KQ.el.parentAuthMsg.classList.add("hidden");
        KQ.startChangePinFlow(KQ.parentAuth.pinHash ? "current" : "new1");
      });
    }
    if (KQ.el.parentChangeKeypad) {
      KQ.el.parentChangeKeypad.querySelectorAll("[data-change-key]").forEach((btn) => {
        btn.addEventListener("click", () => KQ.handleChangePinKey(btn.dataset.changeKey));
      });
    }
    if (KQ.el.parentChangeCancelBtn) {
      KQ.el.parentChangeCancelBtn.addEventListener("click", () => {
        KQ.sfx.modalClose();
        KQ.closeChangePinPanel();
      });
    }
    if (KQ.el.parentEmailSetBtn) {
      KQ.el.parentEmailSetBtn.addEventListener("click", () => {
        KQ.sfx.click();
        const hint = KQ.parentAuth.recoveryEmailMask ? `\n現在の登録：${KQ.parentAuth.recoveryEmailMask}` : "";
        const entered = window.prompt(
          `暗証番号を忘れた時の「再設定用メールアドレス」を入力してください。${hint}\n※空にしてOKを押すと登録を解除します。`,
          ""
        );
        if (entered === null) return;
        try {
          const r = KQ.setParentRecoveryEmail(entered);
          KQ.showSettingsFeedback(
            KQ.el.parentAuthMsg,
            r.cleared
              ? "再設定用メールアドレスの登録を解除しました。"
              : `✅ 再設定用メールアドレス（${r.mask}）を登録しました！`,
            false
          );
        } catch (err) {
          KQ.showSettingsFeedback(KQ.el.parentAuthMsg, err.message || "メールアドレスの形式が正しくありません。", true);
        }
      });
    }
    (KQ.el.parentAccToggles || []).forEach((btn) => {
      btn.addEventListener("click", () => {
        const opened = KQ.toggleParentAccordion(btn.dataset.parentAccToggle);
        if (opened) KQ.sfx.modalOpen();
        else KQ.sfx.modalClose();
      });
    });
    if (KQ.el.backupCopyCodeBtn) KQ.el.backupCopyCodeBtn.addEventListener("click", () => { KQ.sfx.click(); KQ.copyBackupCode(); });
    if (KQ.el.backupPasteCodeBtn) KQ.el.backupPasteCodeBtn.addEventListener("click", () => { KQ.sfx.click(); KQ.pasteBackupCode(); });
    // 保護者向け：手書き文字データの最大保存件数＆自動削除期間の設定（既存データが削除される変更は事前警告・保護データは自動削除対象外）
    if (KQ.el.hwMaxItemsSelect) {
      KQ.el.hwMaxItemsSelect.addEventListener("change", () => {
        const prevMax = KQ.hwLogPrefs.maxItems;
        const nextMax = KQ.normalizeHwMaxItems(KQ.el.hwMaxItemsSelect.value);
        const preview = KQ.previewHandwritingPrune(nextMax, KQ.hwLogPrefs.retentionDays);
        if (preview.totalRemoved > 0) {
          const protNote = preview.protectedCount > 0 ? `（保護中の ${preview.protectedCount}件はそのまま残ります）` : "";
          const warnMsg = nextMax === 0
            ? `「保存しない」に変更すると、保護されていない手書き記録 ${preview.totalRemoved}件 がすべて削除され、元に戻せません。${protNote}\nこのまま変更してよろしいですか？`
            : `最大保存件数を ${prevMax.toLocaleString()}件 から ${nextMax.toLocaleString()}件 に減らすと、保護されていない古い記録 ${preview.totalRemoved}件 が削除され、元に戻せません。${protNote}\nこのまま変更してよろしいですか？`;
          if (!window.confirm(warnMsg)) {
            KQ.sfx.modalClose();
            KQ.syncHandwritingPrefsUI();
            KQ.showSettingsFeedback(
              KQ.el.hwLogSettingsMsg,
              "最大保存件数の変更をキャンセルしました（保存済みの手書き記録はそのまま残っています）。",
              false
            );
            return;
          }
        }
        KQ.sfx.click();
        const res = KQ.setHandwritingLogPrefs({ maxItems: nextMax });
        const stats = KQ.getHandwritingStorageStats();
        const protKeepTxt = stats.protectedCount > 0 ? `・保護中の ${stats.protectedCount}件は保持されています` : "";
        if (stats.maxItems === 0) {
          const extra = res.totalRemoved > 0 ? `（通常の記録 ${res.totalRemoved}件を削除しました${protKeepTxt}）` : (protKeepTxt ? `（保護中の ${stats.protectedCount}件は保持されています）` : "");
          KQ.showSettingsFeedback(
            KQ.el.hwLogSettingsMsg,
            `✅ 手書き記録を「保存しない」に設定しました${extra}`,
            false
          );
          return;
        }
        const extra = res.totalRemoved > 0 ? `（上限を超えた古い通常記録 ${res.totalRemoved}件を整理しました${protKeepTxt}）` : "";
        KQ.showSettingsFeedback(
          KQ.el.hwLogSettingsMsg,
          `✅ 最大保存件数を ${stats.maxItems.toLocaleString()}件 に変更しました${extra}`,
          false
        );
      });
    }
    if (KQ.el.hwRetentionDaysSelect) {
      KQ.el.hwRetentionDaysSelect.addEventListener("change", () => {
        const prevDays = KQ.hwLogPrefs.retentionDays;
        const days = KQ.normalizeHwRetentionDays(KQ.el.hwRetentionDaysSelect.value);
        const isShortened = days > 0 && (prevDays === 0 || days < prevDays);
        if (isShortened) {
          const preview = KQ.previewHandwritingPrune(KQ.hwLogPrefs.maxItems, days);
          if (preview.removedExpired > 0) {
            const prevLabel = prevDays > 0 ? `${prevDays}日間` : "無期限";
            const protNote = preview.protectedCount > 0 ? `（保護中の ${preview.protectedCount}件はそのまま残ります）` : "";
            const warnMsg = `保存期間を「${prevLabel}」から「${days}日間」に短くすると、期限を過ぎた通常の手書き記録 ${preview.removedExpired}件 が削除され、元に戻せません。${protNote}\nこのまま変更してよろしいですか？`;
            if (!window.confirm(warnMsg)) {
              KQ.sfx.modalClose();
              KQ.syncHandwritingPrefsUI();
              KQ.showSettingsFeedback(
                KQ.el.hwLogSettingsMsg,
                "保存期間の変更をキャンセルしました（保存済みの手書き記録はそのまま残っています）。",
                false
              );
              return;
            }
          }
        }
        KQ.sfx.click();
        const res = KQ.setHandwritingLogPrefs({ retentionDays: days });
        const periodTxt = days > 0 ? `${days}日間（期限経過で自動削除）` : "無期限（期間では削除しない）";
        const extra = res.removedExpired > 0 ? `（期限を過ぎた ${res.removedExpired}件を自動削除しました）` : "";
        KQ.showSettingsFeedback(KQ.el.hwLogSettingsMsg, `✅ 保存期間を「${periodTxt}」に変更しました${extra}`, false);
      });
    }
    if (KQ.el.hwLogPruneBtn) {
      KQ.el.hwLogPruneBtn.addEventListener("click", () => {
        KQ.sfx.click();
        const res = KQ.pruneHandwritingHistory(Date.now(), true);
        KQ.syncHandwritingPrefsUI();
        if (KQ.el.manageModal && !KQ.el.manageModal.classList.contains("hidden")) KQ.renderModal();
        KQ.showSettingsFeedback(
          KQ.el.hwLogSettingsMsg,
          res.totalRemoved > 0
            ? `🧹 古い手書き記録を ${res.totalRemoved}件 整理しました。`
            : "期限切れ・上限超過の通常記録はありませんでした。",
          false
        );
      });
    }
    if (KQ.el.hwLogClearAllBtn) {
      KQ.el.hwLogClearAllBtn.addEventListener("click", () => {
        KQ.openHwClearChoiceModal(KQ.el.hwLogSettingsMsg);
      });
    }

    // 手書き記録の一括削除3択モーダル
    if (KQ.el.hwClearChoiceCloseBtn) {
      KQ.el.hwClearChoiceCloseBtn.addEventListener("click", () => KQ.closeHwClearChoiceModal());
    }
    if (KQ.el.hwClearChoiceCancelBtn) {
      KQ.el.hwClearChoiceCancelBtn.addEventListener("click", () => KQ.closeHwClearChoiceModal());
    }
    if (KQ.el.hwClearChoiceModal) {
      KQ.el.hwClearChoiceModal.addEventListener("click", (e) => {
        if (e.target === KQ.el.hwClearChoiceModal) KQ.closeHwClearChoiceModal();
      });
    }
    if (KQ.el.hwClearKeepProtectedBtn) {
      KQ.el.hwClearKeepProtectedBtn.addEventListener("click", () => {
        const feedbackEl = KQ.state.hwClearChoiceFeedbackEl || KQ.el.hwLogSettingsMsg;
        const r = KQ.clearHandwritingHistory({ keepProtected: true });
        KQ.closeHwClearChoiceModal({ silent: true });
        KQ.sfx.click();
        if (feedbackEl) {
          KQ.showSettingsFeedback(
            feedbackEl,
            `🔒 保護中の ${r.remainingProtected}件を残し、通常の手書き記録 ${r.removedCount}件を削除しました。`,
            false
          );
        }
      });
    }
    if (KQ.el.hwClearIncludeProtectedBtn) {
      KQ.el.hwClearIncludeProtectedBtn.addEventListener("click", () => {
        const feedbackEl = KQ.state.hwClearChoiceFeedbackEl || KQ.el.hwLogSettingsMsg;
        const r = KQ.clearHandwritingHistory({ keepProtected: false });
        KQ.closeHwClearChoiceModal({ silent: true });
        KQ.sfx.click();
        if (feedbackEl) {
          KQ.showSettingsFeedback(
            feedbackEl,
            `🗑️ 保護データを含め、手書き文字データ全 ${r.removedCount}件を削除しました。`,
            false
          );
        }
      });
    }

    // バージョンクリックでアップデート履歴モーダルを開く
    if (KQ.el.appVersionTop) {
      KQ.el.appVersionTop.addEventListener("click", () => {
        KQ.closeHeaderMenu();
        KQ.openChangelogModal();
      });
    }
    if (KQ.el.appVersionSettings) {
      KQ.el.appVersionSettings.addEventListener("click", () => {
        KQ.openChangelogModal();
      });
    }
    if (KQ.el.changelogCloseBtn) {
      KQ.el.changelogCloseBtn.addEventListener("click", () => {
        KQ.closeChangelogModal();
      });
    }
    if (KQ.el.changelogModal) {
      KQ.el.changelogModal.addEventListener("click", (e) => {
        if (e.target === KQ.el.changelogModal) KQ.closeChangelogModal();
      });
    }
    if (KQ.el.changelogReloadBtn) {
      KQ.el.changelogReloadBtn.addEventListener("click", () => {
        KQ.sfx.click();
        KQ.reloadLatestApp();
      });
    }

    // 手書き結果拡大モーダル
    if (KQ.el.hwZoomCloseBtn) {
      KQ.el.hwZoomCloseBtn.addEventListener("click", () => {
        KQ.closeHwZoomModal();
      });
    }
    if (KQ.el.hwZoomModal) {
      KQ.el.hwZoomModal.addEventListener("click", (e) => {
        if (e.target === KQ.el.hwZoomModal) KQ.closeHwZoomModal();
      });
    }
    if (KQ.el.hwZoomPracticeBtn) {
      KQ.el.hwZoomPracticeBtn.addEventListener("click", () => {
        const entry = KQ.state.zoomHwEntrySnapshot;
        if (!entry) return;
        const fromManage = KQ.el.manageModal && !KQ.el.manageModal.classList.contains("hidden");
        KQ.closeHwZoomModal({ silent: true });
        if (entry.source === "tracing") {
          if (fromManage) KQ.closeManageModal({ silent: true });
          if (typeof KQ.startTracingMode === "function") KQ.startTracingMode("pick", entry.kanji);
          return;
        }
        const qId = entry.questionId;
        if (fromManage) {
          KQ.practiceSingleQuestion(qId);
        } else {
          const q = KQ.QUESTION_MAP.get(qId);
          if (q) KQ.startGame([q], KQ.formatForGrade("{漢字|かんじ}を{練習|れんしゅう}"), { isPractice: true });
        }
      });
    }
    if (KQ.el.hwZoomProtectBtn) {
      KQ.el.hwZoomProtectBtn.addEventListener("click", () => {
        if (!KQ.state.zoomHwEntryId) return;
        KQ.toggleHandwritingProtected(KQ.state.zoomHwEntryId);
      });
    }
    if (KQ.el.hwZoomDeleteBtn) {
      KQ.el.hwZoomDeleteBtn.addEventListener("click", () => {
        if (!KQ.state.zoomHwEntryId) return;
        KQ.confirmAndDeleteHandwritingEntry(KQ.state.zoomHwEntryId);
      });
    }

    // 漢字拡大モーダル
    KQ.el.zoomCloseBtn.addEventListener("click", () => {
      KQ.closeZoomModal();
    });
    KQ.el.zoomModal.addEventListener("click", (e) => {
      if (e.target === KQ.el.zoomModal) KQ.closeZoomModal();
    });
    KQ.el.zoomWeakBtn.addEventListener("click", () => {
      if (!KQ.state.zoomQuestionId) return;
      const nowWeak = KQ.toggleWeakMarkForQuestion(KQ.state.zoomQuestionId);
      if (nowWeak) KQ.sfx.retry();
      else KQ.sfx.click();
      KQ.updateZoomWeakButton();
      KQ.renderPrintHistory();
    });

    // 図鑑・管理モーダル
    KQ.el.manageBtn.addEventListener("click", () => {
      KQ.closeHeaderMenu();
      KQ.openManageModal("pokedex");
    });
    KQ.el.modalCloseBtn.addEventListener("click", () => {
      KQ.closeManageModal();
    });
    KQ.el.manageModal.addEventListener("click", (e) => {
      if (e.target === KQ.el.manageModal) KQ.closeManageModal();
    });
    KQ.el.tabButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        KQ.state.activeModalTab = btn.dataset.tab;
        KQ.sfx.click();
        KQ.renderModal();
      });
    });
    KQ.el.restoreUnlearnedAllBtn.addEventListener("click", () => {
      const activeIds = KQ.getActiveGradePack().questionIdSet;
      Array.from(KQ.progress.unlearnedIds).forEach((id) => {
        if (activeIds.has(id)) KQ.progress.unlearnedIds.delete(id);
      });
      KQ.saveProgress();
      KQ.sfx.click();
      KQ.renderModal();
      KQ.updateStartDashboard();
    });
    if (KQ.el.resetStudyTimeBtn) {
      KQ.el.resetStudyTimeBtn.addEventListener("click", () => {
        if (!window.confirm("これまでの学習時間・問題数の記録（日別・時間帯・コース別）をすべてリセットしますか？")) {
          return;
        }
        KQ.resetStudyLogData();
        KQ.sfx.click();
        KQ.syncHandwritingPrefsUI();
        if (KQ.el.manageModal && !KQ.el.manageModal.classList.contains("hidden")) KQ.renderModal();
        KQ.updateStartDashboard();
        KQ.showSettingsFeedback(KQ.el.parentResetMsg, "✅ 学習時間・問題数の記録をリセットしました。", false);
      });
    }
    if (KQ.el.resetMistakesBtn) {
      KQ.el.resetMistakesBtn.addEventListener("click", () => {
        KQ.openHwClearChoiceModal(KQ.el.parentResetMsg);
      });
    }
    if (KQ.el.resetAllBtn) {
      KQ.el.resetAllBtn.addEventListener("click", () => {
        if (!window.confirm("クリア済み・にがて（にがて度・過去履歴含む）・手書き記録・コンボ記録・まだ習っていないかもの記録をすべてリセットして、全学年の問題集を最初からやり直しますか？")) {
          return;
        }
        KQ.progress.solvedIds.clear();
        KQ.progress.reviewIds.clear();
        KQ.progress.pastReviewIds.clear();
        KQ.progress.unlearnedIds.clear();
        KQ.progress.kanjiWeakness = {};
        KQ.saveProgress();
        KQ.readingProgress.solvedIds.clear();
        KQ.readingProgress.reviewIds.clear();
        KQ.saveReadingProgress();
        KQ.resetComboStore();
        KQ.hwLog.history = [];
        KQ.saveHandwritingHistory();
        KQ.syncHandwritingPrefsUI();
        KQ.sfx.click();
        if (KQ.el.manageModal && !KQ.el.manageModal.classList.contains("hidden")) KQ.renderModal();
        KQ.updateStartDashboard();
        KQ.showSettingsFeedback(KQ.el.parentResetMsg, "✅ 図鑑・進捗・コンボの記録をすべてリセットしました。", false);
      });
    }
  }

  // 初期化
  function init() {
    KQ.loadStorage();
    KQ.applyKanjiFont();
    KQ.applyGradeTexts();
    KQ.syncSoundUI();
    KQ.syncPenStyleUI();
    KQ.syncPenColorUI();
    KQ.syncPenEffectUI();
    KQ.syncHomePenDockUI();
    KQ.syncModeUI();
    KQ.syncSheetSyncUI();
    KQ.syncHandwritingPrefsUI();
    KQ.syncParentAuthUI();
    KQ.initPwaSupport();
    bindEvents();
    if (typeof KQ.initTracing === "function") KQ.initTracing();
    KQ.setHomeTab(KQ.state.homeTab || "write", { silent: true });
    KQ.updateStartDashboard();
    // オンライン共通5書体（Klee One / Yuji Syuku / Yomogi / Yusei Magic / BIZ UDPGothic）の読み込み＆自動中央揃えキャリブレーション
    KQ.ensureKanjiFontsLoaded();
    if (document.fonts && typeof document.fonts.addEventListener === "function") {
      try {
        document.fonts.addEventListener("loadingdone", () => {
          if (KQ.calibrateAllKanjiFonts({ force: true })) {
            KQ.applyKanjiFont();
            if (KQ.el.settingsModal && !KQ.el.settingsModal.classList.contains("hidden")) {
              KQ.renderFontOptions();
            }
          }
        });
      } catch (_) {}
    }
  }

  // 学年切替＆問題集パック公開API
  window.KANJI_QUEST_GRADE_API = {
    setStudyGrade: KQ.setStudyGrade,
    formatForGrade: KQ.formatForGrade,
    getKanjiGrade: KQ.getKanjiGrade,
    getStudyGrade: () => KQ.state.studyGrade,
    getActivePack: KQ.getActiveGradePack,
    getAvailableGrades: () => KQ.getAvailableGradePacks().map((p) => p.grade),
    getGradePack: (g) => KQ.GRADE_PACKS[g] || null
  };

  // 学習時間・といた問題数記録・集計API
  window.KANJI_QUEST_STUDY_API = {
    addStudySeconds: KQ.addStudySeconds,
    recordStudySolved: KQ.recordStudySolved,
    getStudySummary: KQ.getStudySummary,
    getStudyLog: () => KQ.studyLog,
    formatStudyDuration: KQ.formatStudyDuration,
    flushStudyTime: KQ.flushStudyTime,
    tickStudyTime: KQ.tickStudyTime,
    resetStudyLogData: KQ.resetStudyLogData
  };

  // 永続連続コンボ記録＆過去30問重複抑止API
  window.KANJI_QUEST_COMBO_API = {
    getState: () => ({
      currentCombo: KQ.comboStore.currentCombo,
      bestCombo: KQ.comboStore.bestCombo,
      recentKanji: KQ.comboStore.recentKanji.slice(),
      lastComboSuppressed: KQ.state.lastComboSuppressed,
      windowSize: KQ.COMBO_RECENT_WINDOW
    }),
    isInRecentWindow: KQ.isKanjiInRecentComboWindow,
    reset: () => {
      KQ.resetComboStore();
      KQ.updateStartDashboard();
    },
    startCustomGameForTest: (qIds, label, opts) => {
      const deck = (qIds || []).map((id) => KQ.QUESTION_MAP.get(id)).filter(Boolean);
      if (deck.length > 0) KQ.startGame(deck, label, opts);
    }
  };

  // バックアップ・引き継ぎAPI
  window.KANJI_QUEST_BACKUP_API = {
    buildBackupPayload: KQ.buildBackupPayload,
    applyBackupPayload: KQ.applyBackupPayload,
    encodeTransferCode: KQ.encodeTransferCode,
    decodeTransferCode: KQ.decodeTransferCode
  };

  // Googleスプレッドシート連携API
  window.KANJI_QUEST_SYNC_API = {
    getSheetSyncConfig: () => ({ ...KQ.sheetSync }),
    setSheetSyncUrl: KQ.setSheetSyncUrl,
    setSheetAutoSend: KQ.setSheetAutoSend,
    buildSheetPayload: KQ.buildSheetPayload,
    sendStudyLogToSheet: KQ.sendStudyLogToSheet,
    GAS_TEMPLATE_CODE: KQ.GAS_TEMPLATE_CODE
  };

  // 保護者認証（4桁暗証番号・再設定用メール）公開API
  window.KANJI_QUEST_PARENT_API = {
    isUnlocked: () => KQ.state.parentUnlocked,
    unlock: () => KQ.setParentUnlocked(true),
    lock: () => KQ.setParentUnlocked(false),
    toggleSection: KQ.toggleParentAccordion,
    collapseAllSections: KQ.collapseAllParentAccordions,
    scrollToElement: KQ.scrollSettingsToElement,
    hasPin: () => Boolean(KQ.parentAuth.pinHash),
    hasRecoveryEmail: () => Boolean(KQ.parentAuth.recoveryEmailHash),
    getRecoveryEmailMask: () => KQ.parentAuth.recoveryEmailMask,
    verifyPin: (pin) => Boolean(KQ.parentAuth.pinHash && KQ.hashPin(pin) === KQ.parentAuth.pinHash),
    setPinForTest: (pin) => {
      KQ.parentAuth.pinHash = pin ? KQ.hashPin(pin) : "";
      KQ.saveParentAuth();
      KQ.syncParentAuthUI();
    },
    setRecoveryEmail: KQ.setParentRecoveryEmail,
    verifyRecoveryEmail: (email) => Boolean(KQ.parentAuth.recoveryEmailHash && KQ.hashEmail(email) === KQ.parentAuth.recoveryEmailHash),
    getPendingResetCode: () => KQ.pinFlow.pendingCode,
    clearAuthForTest: () => {
      KQ.parentAuth.pinHash = "";
      KQ.parentAuth.recoveryEmailHash = "";
      KQ.parentAuth.recoveryEmailMask = "";
      KQ.pinFlow.failCount = 0;
      KQ.pinFlow.lockUntilMs = 0;
      KQ.pinFlow.pendingCode = "";
      KQ.saveParentAuth();
      KQ.syncParentAuthUI();
    }
  };

  // 間違い・全手書き筆跡＆過去のにがて復習 公開API
  window.KANJI_QUEST_MISTAKE_API = {
    getMistakeHistory: () => KQ.hwLog.history.filter((e) => e.outcome === "retry"),
    getAllHandwritingHistory: () => KQ.hwLog.history.slice(),
    getPastReviewIds: () => Array.from(KQ.progress.pastReviewIds),
    getAvailableQuestions: KQ.getAvailableQuestions,
    compressStrokesForLog: KQ.compressStrokesForLog,
    renderCompactInkSvg: KQ.renderCompactInkSvg
  };

  window.KANJI_QUEST_HW_LOG_API = {
    getAllHistory: () => KQ.hwLog.history.slice(),
    getMistakeHistory: () => KQ.hwLog.history.filter((e) => e.outcome === "retry"),
    getCorrectHistory: () => KQ.hwLog.history.filter((e) => e.outcome === "correct"),
    getRecentForQuestion: KQ.getRecentHandwritingForQuestion,
    deleteEntry: KQ.removeHandwritingEntry,
    toggleProtected: KQ.toggleHandwritingProtected,
    setProtected: KQ.setHandwritingEntryProtected,
    getProtectedCount: KQ.getProtectedHandwritingCount,
    clearHistory: KQ.clearHandwritingHistory,
    openClearChoice: KQ.openHwClearChoiceModal,
    closeClearChoice: KQ.closeHwClearChoiceModal,
    openZoom: KQ.openHwZoomModal,
    closeZoom: KQ.closeHwZoomModal,
    getPrefs: () => ({ ...KQ.hwLogPrefs }),
    setPrefs: KQ.setHandwritingLogPrefs,
    getStorageStats: KQ.getHandwritingStorageStats,
    previewPrune: KQ.previewHandwritingPrune,
    allowedMaxItems: KQ.HW_LOG_ALLOWED_MAX.slice(),
    pruneHistory: KQ.pruneHandwritingHistory,
    recordEntryForTest: (qId, outcome, hwItems, customNowMs, strokeWarn) => {
      const q = KQ.QUESTION_MAP.get(qId);
      return q ? KQ.recordHandwritingEntry(q, "handwriting", hwItems, outcome, Boolean(strokeWarn), customNowMs) : null;
    }
  };

  // バージョン情報＆ナビゲーション保護公開API
  window.KANJI_QUEST_VERSION = {
    version: KQ.APP_VERSION,
    updatedAt: KQ.APP_UPDATED_AT,
    changelog: KQ.APP_CHANGELOG,
    openChangelog: KQ.openChangelogModal,
    closeChangelog: KQ.closeChangelogModal,
    syncMobileStickyOffsets: KQ.syncMobileStickyOffsets,
    handlePlayPopState: KQ.handlePlayPopState,
    isPlayHistoryGuardPushed: () => KQ.state.playHistoryGuardPushed
  };

  // サウンド公開API（se01〜se08＆紙の筆記音の検証・独立ON/OFF・5段階音量調整）
  window.KANJI_QUEST_SOUND_API = {
    baseGain: KQ.SFX_BASE_GAIN,
    volumeMin: KQ.VOLUME_LEVEL_MIN,
    volumeMax: KQ.VOLUME_LEVEL_MAX,
    volumeScales: KQ.VOLUME_LEVEL_SCALES.slice(),
    calcLoudnessGain: KQ.calcLoudnessGain,
    getState: () => ({
      sfxEnabled: KQ.state.soundEnabled,
      sfxVolumeLevel: KQ.state.sfxVolumeLevel,
      sfxVolumeScale: KQ.getVolumeScale(KQ.state.sfxVolumeLevel),
      pencilEnabled: KQ.state.pencilSoundEnabled,
      pencilVolumeLevel: KQ.state.pencilVolumeLevel,
      pencilVolumeScale: KQ.getVolumeScale(KQ.state.pencilVolumeLevel)
    }),
    setSfxEnabled: KQ.setSfxEnabled,
    setSfxVolume: KQ.setSfxVolumeLevel,
    setPencilEnabled: KQ.setPencilSoundEnabled,
    setPencilVolume: KQ.setPencilVolumeLevel,
    getPenStyle: () => KQ.state.penStyle,
    setPenStyle: KQ.setPenStyle,
    getPenColor: () => KQ.state.penColor,
    setPenColor: KQ.setPenColor,
    getPenEffect: () => KQ.state.penEffect,
    setPenEffect: KQ.setPenEffect,
    stopEffectPreview: () => (typeof KQ.stopEffectPreview === "function" ? KQ.stopEffectPreview() : undefined),
    playSe: (code, arg) => {
      if (typeof KQ.sfx[code] === "function") KQ.sfx[code](arg);
    },
    pencil: {
      start: KQ.pencilSfx.start,
      move: KQ.pencilSfx.move,
      preview: KQ.pencilSfx.preview,
      stop: KQ.pencilSfx.stop,
      getState: KQ.pencilSfx.getState
    },
    rules: {
      se01: "ホームなど画面全体が変わる時（ポピピ↑）",
      se02: "ボタン押下時（se03を適用：ポピ↑）",
      se03: "ウィンドウ開く・トグルON・ボタン押下時（ポピ↑）",
      se04: "ウィンドウ閉じる・トグルOFF・もどす/けすボタン（ピポ↓）",
      se05: "問題をはじめるスタート音（ポポピパ↑）",
      se06: "正解音（ピロリン）",
      se07: "不正解音（ペ↑ポポ↓）",
      se08: "問題終了音・途中終了含む（ピポパポ）"
    }
  };

  // フォント公開API（共通UIフォント・オンライン共通5書体・自動中央揃え＆同サイズキャリブレーション・旧ID移行検証用）
  window.KANJI_QUEST_FONT_API = {
    uiFont: KQ.UI_FONT_FAMILY,
    getFonts: () => KQ.KANJI_FONTS.map((f) => ({ ...f })),
    getCurrentFontId: () => KQ.state.kanjiFontId,
    normalizeKanjiFontId: KQ.normalizeKanjiFontId,
    measureKanjiFontMetrics: KQ.measureKanjiFontMetrics,
    calibrateAllKanjiFonts: KQ.calibrateAllKanjiFonts,
    ensureKanjiFontsLoaded: KQ.ensureKanjiFontsLoaded,
    getCalibratedMetrics: (id) => (KQ.fontMetricsCache.has(id) ? { ...KQ.fontMetricsCache.get(id) } : null),
    clearCalibratedMetrics: () => KQ.fontMetricsCache.clear(),
    resolveFontOffsetY: KQ.resolveFontOffsetY,
    resolveFontScale: KQ.resolveFontScale,
    resolveFontTracking: KQ.resolveFontTracking,
    applyKanjiFont: KQ.applyKanjiFont
  };

  // 手書き認識＆画数辞書公開API（単一HTMLプレビュー版・テスト互換用）
  window.KANJI_QUEST_HW_API = {
    getStrokeCount: (ch) => KQ.HW.getStandardStrokeCount(ch),
    computeBrushProfile: KQ.HW.computeBrushProfile,
    evalChar: KQ.HW.evalChar
  };

  // ホーム画面3層ダッシュボード公開API
  window.KANJI_QUEST_HOME_API = {
    getHomeTab: () => KQ.state.homeTab,
    setHomeTab: KQ.setHomeTab,
    getRankTitle: () => {
      const pack = KQ.getActiveGradePack();
      const mastered = KQ.getMasteredKanjiSet(pack);
      return KQ.getKanjiRankTitle(mastered.size, pack.kanjiList.length);
    },
    getDailyGoalProgress: () => {
      const summary = KQ.getStudySummary();
      const goal = KQ.DAILY_STAMP_GOAL || 5;
      return {
        todaySolved: summary.todaySolved,
        goal,
        streakDays: summary.streakDays,
        cleared: summary.todaySolved >= goal
      };
    }
  };

  // 読みクイズ公開API
  window.KANJI_QUEST_READING_API = {
    buildChoices: KQ.buildReadingChoices,
    start: KQ.startReadingQuiz,
    selectChoice: KQ.selectReadingChoice,
    confirmChoice: KQ.confirmReadingChoice,
    submitChoice: KQ.submitReadingChoice,
    submitKanaAnswer: KQ.submitReadingKanaAnswer,
    appendKana: KQ.appendReadingKana,
    transformKana: KQ.transformReadingKana,
    backspaceKana: KQ.backspaceReadingKana,
    clearKana: KQ.clearReadingKana,
    getKanaLayout: () => KQ.KANA_PANEL_ROWS.map((r) => r.slice()),
    next: KQ.proceedReadingNext,
    getProgress: () => ({
      solvedIds: Array.from(KQ.readingProgress.solvedIds),
      reviewIds: Array.from(KQ.readingProgress.reviewIds)
    }),
    getAvailableQuestions: KQ.getAvailableReadingQuestions,
    getInputMode: () => KQ.state.readingInputMode,
    setInputMode: KQ.setReadingInputMode,
    setCourse: (c) => {
      const nextCourse = c || "general";
      KQ.state.readingCourse = nextCourse;
      KQ.state.course = nextCourse;
      KQ.updateStartDashboard();
    },
    setCount: (n) => {
      const nextCount = Number(n) || 10;
      KQ.state.readingCount = nextCount;
      KQ.state.questionCount = nextCount;
      KQ.updateStartDashboard();
    }
  };

  // なぞり練習＆自由練習公開API
  window.KANJI_QUEST_TRACING_API = {
    getStrokeOrder: KQ.getStrokeOrderForChar,
    evaluateTracingMatch: KQ.evaluateTracingMatch,
    startTracingMode: KQ.startTracingMode,
    saveFreeArtwork: KQ.saveFreeArtwork,
    resumeGalleryArtwork: KQ.resumeGalleryArtwork,
    serializeFreeStrokes: KQ.serializeFreeStrokes,
    deserializeFreeStrokes: KQ.deserializeFreeStrokes,
    deleteGalleryArtwork: KQ.deleteGalleryArtwork,
    getGallery: () => (KQ.tracingStore ? KQ.tracingStore.gallery.slice() : []),
    getScores: () => (KQ.tracingStore ? { ...KQ.tracingStore.scores } : {})
  };

  init();

  Object.assign(KQ, {
    bindEvents,
    init
  });
})(window.KQ);
