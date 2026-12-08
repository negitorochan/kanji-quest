// 漢字クエスト 読みクイズモード（4択スピードクイズ・全1,200問対応）
(function (KQ) {
  "use strict";

  /**
   * 指定問題とプールから、重複・同音異義語のない4つの読み選択肢（正解1 + 誤答3）を生成する
   */
  function buildReadingChoices(question, gradePool) {
    const answer = String(question && question.reading ? question.reading : "").trim();
    if (!answer) return [];

    const used = new Set([answer]);
    const primaryPool = Array.isArray(gradePool) && gradePool.length > 0 ? gradePool : KQ.ALL_QUESTIONS;

    const extractCandidates = (sourceList) => {
      const tier1 = []; // 同じ文字数＋先頭または末尾1文字一致
      const tier2 = []; // 文字数差 ±1 以内
      const tier3 = []; // その他すべて
      const seenPool = new Set();

      const shuffled = KQ.shuffle(sourceList);
      for (let i = 0; i < shuffled.length; i++) {
        const item = shuffled[i];
        const cand = item && typeof item.reading === "string" ? item.reading.trim() : "";
        if (!cand || used.has(cand) || seenPool.has(cand)) continue;
        seenPool.add(cand);

        const lenDiff = Math.abs(cand.length - answer.length);
        const sameEdge = cand[0] === answer[0] || cand[cand.length - 1] === answer[answer.length - 1];
        if (lenDiff === 0 && sameEdge) {
          tier1.push(cand);
        } else if (lenDiff <= 1) {
          tier2.push(cand);
        } else {
          tier3.push(cand);
        }
      }
      return { tier1, tier2, tier3 };
    };

    const picked = [];
    const pickFromList = (list) => {
      for (let i = 0; i < list.length && picked.length < 3; i++) {
        const cand = list[i];
        if (!used.has(cand)) {
          used.add(cand);
          picked.push(cand);
        }
      }
    };

    // 1. まずは同学年プールから優先して誤答候補を3つ選ぶ
    const gradeCands = extractCandidates(primaryPool);
    pickFromList(gradeCands.tier1);
    pickFromList(gradeCands.tier2);
    pickFromList(gradeCands.tier3);

    // 2. 万が一足りない場合（にがて復習など小規模プール含む）は全1,200問から補完
    if (picked.length < 3) {
      const allCands = extractCandidates(KQ.ALL_QUESTIONS);
      pickFromList(allCands.tier1);
      pickFromList(allCands.tier2);
      pickFromList(allCands.tier3);
    }

    // 3. 安全フォールバック（極端なテストデータ時用）
    const fallbackReadings = ["かんじ", "がくしゅう", "もんだい", "ことば"];
    for (let i = 0; i < fallbackReadings.length && picked.length < 3; i++) {
      if (!used.has(fallbackReadings[i])) {
        used.add(fallbackReadings[i]);
        picked.push(fallbackReadings[i]);
      }
    }

    return KQ.shuffle([answer, picked[0], picked[1], picked[2]]);
  }

  function getReadingCourseLabel(course) {
    if (course === "general") return KQ.formatForGrade("📖 {基本|きほん}の{読み|よみ}");
    if (course === "prefecture" || course === "special") {
      const subTpl = KQ.getActiveGradePack().subCourse.labelTpl.replace(/^[^\s]+\s+/, "");
      return KQ.formatForGrade(`📖 ${subTpl}`);
    }
    if (course === "review") return KQ.formatForGrade("📖 よみにがて{復習|ふくしゅう}");
    return KQ.formatForGrade("📖 {読|よ}みクイズ");
  }

  /**
   * ホーム画面「読みクイズ」タブ内のコース件数・選択状態・開始ボタンを最新化する
   */
  function updateReadingStartUI() {
    const pack = KQ.getActiveGradePack();
    const qUnit = KQ.formatForGrade("{問|もん}");
    const subPrefix = KQ.formatForGrade("{全|ぜん}");

    const availAll = KQ.getAvailableReadingQuestions("all").length;
    const availGeneral = KQ.getAvailableReadingQuestions("general").length;
    const availSub = KQ.getAvailableReadingQuestions("prefecture").length;
    const availReview = KQ.getAvailableReadingQuestions("review").length;

    if (KQ.el.readingCourseTitleSub) {
      KQ.el.readingCourseTitleSub.textContent = KQ.formatForGrade(pack.subCourse.labelTpl);
    }
    if (KQ.el.readingMetaAll) KQ.el.readingMetaAll.textContent = `${subPrefix} ${availAll}${qUnit}`;
    if (KQ.el.readingMetaGeneral) KQ.el.readingMetaGeneral.textContent = `${subPrefix} ${availGeneral}${qUnit}`;
    if (KQ.el.readingMetaSub) KQ.el.readingMetaSub.textContent = `${subPrefix} ${availSub}${qUnit}`;
    if (KQ.el.readingMetaReview) KQ.el.readingMetaReview.textContent = `${availReview}${qUnit}`;

    if (KQ.el.readingCourseButtons) {
      KQ.el.readingCourseButtons.forEach((btn) => {
        const active = btn.dataset.readingCourse === KQ.state.readingCourse;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-checked", String(active));
      });
    }
    if (KQ.el.readingCountButtons) {
      KQ.el.readingCountButtons.forEach((btn) => {
        const active = Number(btn.dataset.readingCount) === KQ.state.readingCount;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-checked", String(active));
      });
    }

    const selectedAvailable = KQ.getAvailableReadingQuestions(KQ.state.readingCourse).length;
    if (KQ.el.readingStartBtn && KQ.el.readingEmptyNotice) {
      if (selectedAvailable === 0) {
        KQ.el.readingStartBtn.disabled = true;
        KQ.el.readingEmptyNotice.classList.remove("hidden");
        KQ.el.readingEmptyNotice.textContent = KQ.state.readingCourse === "review"
          ? KQ.formatForGrade("いま「読みクイズ」のにがて{問題|もんだい}はありません！ほかのコースをえらんでね。")
          : KQ.formatForGrade("このコースでだせる{問題|もんだい}がありません。");
      } else {
        KQ.el.readingStartBtn.disabled = false;
        KQ.el.readingEmptyNotice.classList.add("hidden");
      }
    }
  }

  function updateReadingHud() {
    const total = KQ.state.targetCount;
    const stepIndex = Math.min(total, KQ.state.completedCount + (KQ.state.answered ? 0 : 1));
    const pct = total > 0 ? Math.round((KQ.state.completedCount / total) * 100) : 0;

    if (KQ.el.hudProgressText) {
      KQ.el.hudProgressText.textContent = `第 ${stepIndex} / ${total} 問`;
    }
    if (KQ.el.progressFill) {
      KQ.el.progressFill.style.width = `${pct}%`;
    }
    if (KQ.el.progressWrap) {
      KQ.el.progressWrap.setAttribute("aria-valuenow", String(pct));
    }
    if (KQ.el.hudStars) {
      KQ.el.hudStars.textContent = `⭐ ${KQ.state.stars}`;
    }
    KQ.updateComboBadge();
  }

  /**
   * 読みクイズのセッションを開始する
   */
  function startReadingQuiz(customDeck, customLabel, options) {
    let deck = [];
    if (Array.isArray(customDeck) && customDeck.length > 0) {
      deck = options && options.noShuffle ? customDeck.slice() : KQ.shuffle(customDeck);
    } else {
      const pool = KQ.getAvailableReadingQuestions(KQ.state.readingCourse);
      if (pool.length === 0) {
        updateReadingStartUI();
        return;
      }
      // 未クリア問題を優先して先頭に並べ、不足分をクリア済み問題で補う
      const unseen = pool.filter((q) => !KQ.readingProgress.solvedIds.has(q.id));
      const solved = pool.filter((q) => KQ.readingProgress.solvedIds.has(q.id));
      deck = [...KQ.shuffle(unseen), ...KQ.shuffle(solved)];
    }

    KQ.state.quizMode = "reading";
    KQ.state.isPracticeMode = Boolean(options && options.isPractice);
    KQ.state.targetCount = Array.isArray(customDeck) && customDeck.length > 0
      ? deck.length
      : Math.min(KQ.state.readingCount, deck.length);
    KQ.state.completedCount = 0;
    KQ.state.currentQuestion = deck.shift();
    KQ.state.reserveQueue = deck;
    KQ.state.stars = 0;
    KQ.state.combo = KQ.comboStore.currentCombo;
    KQ.state.maxCombo = 0;
    KQ.state.lastComboSuppressed = false;
    KQ.state.results = [];
    KQ.state.history = [];
    KQ.state.answered = false;
    KQ.state.unlearnedPreview = false;
    KQ.state.transitioning = false;
    KQ.state.readingChoices = [];
    KQ.state.readingSelectedIndex = -1;

    if (KQ.el.hudCourseBadge) {
      KQ.el.hudCourseBadge.textContent = customLabel || getReadingCourseLabel(KQ.state.readingCourse);
    }

    KQ.clearAllConfirmBubbles();
    KQ.clearHintNudge();
    KQ.destroyHandwritingPads();
    KQ.switchScreen("play");
    KQ.startStudySession("reading");
    KQ.sfx.start();
    renderReadingQuestion();
  }

  /**
   * 現在の読みクイズ問題と4択ボタンを描画する
   */
  function renderReadingQuestion() {
    const q = KQ.state.currentQuestion;
    if (!q) return;

    KQ.state.answered = false;
    KQ.state.readingSelectedIndex = -1;

    // 書き用の要素を隠し、読みクイズ専用エリアを表示する
    if (KQ.el.stageCard) KQ.el.stageCard.classList.remove("is-revealed");
    if (KQ.el.questionBox) KQ.el.questionBox.classList.add("hidden");
    if (KQ.el.handwritingArea) KQ.el.handwritingArea.classList.add("hidden");
    if (KQ.el.beforeAnswerActions) KQ.el.beforeAnswerActions.classList.add("hidden");
    if (KQ.el.answerPanel) KQ.el.answerPanel.classList.add("hidden");
    if (KQ.el.hintBox) KQ.el.hintBox.classList.add("hidden");
    if (KQ.el.readingStageArea) KQ.el.readingStageArea.classList.remove("hidden");

    const pack = KQ.getActiveGradePack();
    KQ.state.readingChoices = buildReadingChoices(q, pack.questions);

    if (KQ.el.readingSentence) {
      KQ.el.readingSentence.innerHTML =
        `${KQ.escapeHtml(q.before)}<mark class="reading-target-kanji">${KQ.escapeHtml(q.kanji)}</mark>${KQ.escapeHtml(q.after)}`;
    }

    if (KQ.el.readingChoicesGrid) {
      KQ.el.readingChoicesGrid.innerHTML = KQ.state.readingChoices
        .map((choice, idx) => `
          <button type="button" class="reading-choice-btn" data-choice-index="${idx}">
            <kbd class="reading-choice-key">${idx + 1}</kbd>
            <span class="reading-choice-text">${KQ.escapeHtml(choice)}</span>
          </button>
        `)
        .join("");
    }

    if (KQ.el.readingFeedbackBox) {
      KQ.el.readingFeedbackBox.classList.add("hidden");
      KQ.el.readingFeedbackBox.classList.remove("is-correct", "is-wrong");
      KQ.el.readingFeedbackBox.innerHTML = "";
    }
    if (KQ.el.readingNextBtn) {
      KQ.el.readingNextBtn.classList.add("hidden");
    }

    updateReadingHud();
    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(KQ.syncMobileStickyOffsets);
    }
  }

  /**
   * 4択のいずれかが選ばれた時の正誤判定と記録更新
   */
  function submitReadingChoice(index) {
    if (KQ.state.quizMode !== "reading" || KQ.state.answered || !KQ.state.currentQuestion) return;
    const idx = Number(index);
    if (!Number.isInteger(idx) || idx < 0 || idx >= KQ.state.readingChoices.length) return;

    const q = KQ.state.currentQuestion;
    const chosen = KQ.state.readingChoices[idx];
    const isCorrect = chosen === q.reading;

    KQ.state.answered = true;
    KQ.state.readingSelectedIndex = idx;
    KQ.state.completedCount += 1;

    if (isCorrect) {
      KQ.state.stars += 1;
      KQ.setReadingQuestionStatus(q.id, "solved");
      KQ.applyComboOutcome(q, "correct");
      KQ.sfx.correct(KQ.state.combo);
    } else {
      KQ.sfx.retry();
      KQ.setReadingQuestionStatus(q.id, "review");
      KQ.applyComboOutcome(q, "retry");
    }
    KQ.recordStudySolved(1, "reading", null, true);

    KQ.state.results.push({
      question: q,
      outcome: isCorrect ? "correct" : "retry",
      chosenReading: chosen
    });

    // 4択ボタンの見た目を確定し、再押下を防ぐ
    if (KQ.el.readingChoicesGrid) {
      const btns = KQ.el.readingChoicesGrid.querySelectorAll(".reading-choice-btn");
      btns.forEach((btn, bIdx) => {
        btn.disabled = true;
        const val = KQ.state.readingChoices[bIdx];
        if (val === q.reading) {
          btn.classList.add(isCorrect ? "is-correct" : "is-correct-reveal");
        } else if (bIdx === idx && !isCorrect) {
          btn.classList.add("is-wrong");
        }
      });
    }

    // フィードバック（正解読み＆解説）を表示
    if (KQ.el.readingFeedbackBox) {
      KQ.el.readingFeedbackBox.classList.remove("hidden", "is-correct", "is-wrong");
      KQ.el.readingFeedbackBox.classList.add(isCorrect ? "is-correct" : "is-wrong");
      const titleText = isCorrect
        ? KQ.formatForGrade("⭕ せいかい！")
        : KQ.formatForGrade(`🔁 おしい！ ただしくは「${KQ.escapeHtml(q.reading)}」`);
      const comboSuppressedHtml = isCorrect && KQ.state.lastComboSuppressed
        ? `<div class="reading-feedback-sub">${KQ.formatForGrade(`※ おなじ{漢字|かんじ}がつづいたため、コンボはそのままです`)}</div>`
        : "";
      const noteText = q.note ? `<div class="reading-feedback-note">${KQ.escapeHtml(q.note)}</div>` : "";
      KQ.el.readingFeedbackBox.innerHTML = `
        <div class="reading-feedback-head">${titleText}</div>
        <div class="reading-feedback-answer"><strong>${KQ.escapeHtml(q.kanji)}</strong>（${KQ.escapeHtml(q.reading)}）</div>
        ${comboSuppressedHtml}
        ${noteText}
      `;
    }

    // 最終問かどうかに応じて次ボタンのラベルを変更して表示
    const isFinal = KQ.state.completedCount >= KQ.state.targetCount || KQ.state.reserveQueue.length === 0;
    if (KQ.el.readingNextBtnLabel) {
      KQ.el.readingNextBtnLabel.textContent = isFinal
        ? KQ.formatForGrade("{結果|けっか}を{見|み}る")
        : KQ.formatForGrade("つぎの{問題|もんだい}へ すすむ");
    }
    if (KQ.el.readingNextBtn) {
      KQ.el.readingNextBtn.classList.remove("hidden");
    }

    updateReadingHud();
    if (typeof window.requestAnimationFrame === "function") {
      window.requestAnimationFrame(KQ.syncMobileStickyOffsets);
    }
  }

  /**
   * 読みクイズで次の問題またはリザルトへ進む
   */
  function proceedReadingNext() {
    if (KQ.state.quizMode !== "reading" || !KQ.state.answered) return;
    if (KQ.state.completedCount >= KQ.state.targetCount || KQ.state.reserveQueue.length === 0) {
      KQ.showResult(false);
      return;
    }
    KQ.state.currentQuestion = KQ.state.reserveQueue.shift();
    KQ.sfx.click();
    renderReadingQuestion();
  }

  Object.assign(KQ, {
    buildReadingChoices,
    getReadingCourseLabel,
    updateReadingStartUI,
    startReadingQuiz,
    renderReadingQuestion,
    submitReadingChoice,
    proceedReadingNext
  });
})(window.KQ);
