// 漢字クエスト A4プリント問題集生成・印刷履歴・印刷出力
(function (KQ) {
  "use strict";

  // ==========================================================================
  // A4プリント問題集モード（印刷時に問題集Noを登録・一覧から解答確認/印刷）
  // ==========================================================================
  function openPrintScreen(tabName) {
    KQ.state.activePrintTab = tabName || "create";
    // 回答を見るタブを開く際は初期状態で回答を非表示にする
    KQ.state.expandedAnswerNos.clear();
    KQ.switchScreen("print");
    renderPrintTabs();
    renderPrintHistory();
  }

  function renderPrintTabs() {
    KQ.el.printTabButtons.forEach((btn) => {
      const active = btn.dataset.printTab === KQ.state.activePrintTab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    KQ.el.printPaneCreate.classList.toggle("hidden", KQ.state.activePrintTab !== "create");
    KQ.el.printPaneLookup.classList.toggle("hidden", KQ.state.activePrintTab !== "lookup");
  }

  function getPrintPool(source) {
    const pack = KQ.getActiveGradePack();
    if (source === "unseen") return KQ.getUnseenQuestions("all");
    if (source === "general") return pack.questions.filter((q) => q.category === "general");
    if (source === "prefecture" || source === "special") return pack.questions.filter((q) => KQ.isSubCourseQuestion(q, pack));
    if (source === "review") return pack.questions.filter((q) => KQ.progress.reviewIds.has(q.id));
    return pack.questions.slice();
  }

  function getPrintSourceLabel(source) {
    const pack = KQ.getActiveGradePack();
    const isLower = pack.grade <= 2;
    const map = {
      general: isLower ? "基本のことば" : "基本の熟語",
      unseen: isLower ? "まだ解いていない問題" : "まだ解いていない熟語",
      prefecture: pack.subCourse.plainLabel,
      special: pack.subCourse.plainLabel,
      review: "にがて問題",
      all: "全問題"
    };
    return map[source] || (isLower ? "基本のことば" : "基本の熟語");
  }

  function getNextSheetNoPreview() {
    return `P-${String(KQ.sheetStore.nextSeq).padStart(3, "0")}`;
  }

  // 下書き問題集を作成（この時点ではまだ問題集Noを登録しない）
  function generatePrintableSheet() {
    const source = KQ.el.printSourceSelect.value;
    const count = Number(KQ.el.printCountSelect.value);
    const pool = getPrintPool(source);

    if (pool.length === 0) {
      KQ.el.printCreateNotice.textContent = "選んだ範囲に出題できる問題がありません。別の範囲を選んでください。";
      KQ.el.printCreateNotice.classList.remove("hidden");
      return;
    }

    KQ.el.printCreateNotice.classList.add("hidden");
    const picked = KQ.shuffle(pool).slice(0, Math.min(count, pool.length));

    KQ.state.draftSheet = {
      grade: KQ.getActiveGradePack().grade,
      sourceLabel: getPrintSourceLabel(source),
      questionIds: picked.map((q) => q.id),
      registeredNo: null
    };

    KQ.sfx.click();
    renderDraftSheetPreview();
  }

  // 印刷ボタン押下時に初めて問題集Noを確定・登録する
  function registerDraftIfNeeded() {
    if (!KQ.state.draftSheet) return null;
    if (KQ.state.draftSheet.registeredNo) {
      return findSheetByNo(KQ.state.draftSheet.registeredNo);
    }

    const sheetNo = getNextSheetNoPreview();
    KQ.sheetStore.nextSeq += 1;
    const newSheet = {
      no: sheetNo,
      grade: KQ.state.draftSheet.grade || KQ.getActiveGradePack().grade,
      createdAt: KQ.formatDateTime(new Date()),
      sourceLabel: KQ.state.draftSheet.sourceLabel,
      questionIds: KQ.state.draftSheet.questionIds.slice()
    };
    KQ.sheetStore.sheets.unshift(newSheet);
    KQ.saveSheets();

    KQ.state.draftSheet.registeredNo = sheetNo;
    renderDraftSheetPreview();
    renderPrintHistory();
    return newSheet;
  }

  function getSheetQuestions(sheet) {
    return sheet.questionIds.map((id) => KQ.QUESTION_MAP.get(id)).filter(Boolean);
  }

  function renderDraftSheetPreview() {
    const draft = KQ.state.draftSheet;
    if (!draft) return;
    const qs = getSheetQuestions(draft);

    if (draft.registeredNo) {
      KQ.el.genSheetNo.textContent = `問題集No：${draft.registeredNo}（登録済み）`;
    } else {
      KQ.el.genSheetNo.textContent = `未登録（印刷すると ${getNextSheetNoPreview()} で登録されます）`;
    }
    KQ.el.genSheetMeta.textContent = `小${KQ.getSheetGrade(draft)}・${draft.sourceLabel}（${qs.length}問）`;

    const isSingle = qs.length <= 10;
    KQ.el.genSheetPreview.innerHTML = `
      <div class="preview-q-grid ${isSingle ? "is-single" : ""}">
        ${qs.map((q, idx) => {
          const boxes = Array.from(q.kanji).map(() => `<span class="preview-box-cell"></span>`).join("");
          return `
            <div class="preview-q-item">
              <div class="preview-q-text">
                <span class="preview-q-num">(${idx + 1})</span>
                ${KQ.escapeHtml(q.before)}<span class="preview-q-target">${KQ.escapeHtml(q.target)}</span>${KQ.escapeHtml(q.after)}
              </div>
              <div class="preview-boxes" aria-hidden="true">${boxes}</div>
            </div>
          `;
        }).join("")}
      </div>
    `;
    KQ.el.generatedSheetPanel.classList.remove("hidden");
  }

  function findSheetByNo(no) {
    return KQ.sheetStore.sheets.find((s) => s.no === no) || null;
  }

  // こたえを見るタブ：問題集番号の一覧を表示（初期状態ではこたえを表示しない）
  function renderPrintHistory() {
    if (KQ.sheetStore.sheets.length === 0) {
      KQ.el.printHistoryList.innerHTML = `<p class="modal-empty">まだ印刷した問題集がありません。「新しい問題集を作る」から印刷するとここに問題集Noが登録されます。</p>`;
      return;
    }

    KQ.el.printHistoryList.innerHTML = KQ.sheetStore.sheets
      .map((s) => {
        const isOpen = KQ.state.expandedAnswerNos.has(s.no);
        const qs = getSheetQuestions(s);
        const answersHtml = isOpen
          ? `
            <div class="history-answer-drawer">
              <div class="lookup-answer-list">
                ${qs.map((q, idx) => {
                  const isWeak = KQ.progress.reviewIds.has(q.id);
                  return `
                    <div class="lookup-answer-card ${isWeak ? "is-weak" : ""}">
                      <span class="lookup-num">(${idx + 1})</span>
                      <button type="button" class="lookup-kanji" data-zoom-id="${KQ.escapeHtml(q.id)}" title="クリックで漢字を拡大">
                        ${KQ.escapeHtml(q.kanji)}
                      </button>
                      <div class="lookup-info">
                        <div class="lookup-reading">${KQ.escapeHtml(q.reading)}</div>
                        <div class="lookup-sentence">${KQ.escapeHtml(q.before + q.kanji + q.after)}</div>
                      </div>
                      <button type="button" class="weak-toggle-btn ${isWeak ? "is-active" : ""}" data-weak-id="${KQ.escapeHtml(q.id)}">
                        ${isWeak ? "🔥 にがて中" : "🔥 にがて"}
                      </button>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          `
          : "";

        return `
          <div class="history-card">
            <div class="history-card-top">
              <div class="history-card-info">
                <span class="history-no-pill">問題集No：${KQ.escapeHtml(s.no)}</span>
                <span class="history-meta">${KQ.escapeHtml(s.createdAt)} ／ 小${KQ.getSheetGrade(s)}・${KQ.escapeHtml(s.sourceLabel)}（${qs.length}問）</span>
              </div>
            </div>
            <div class="history-card-actions">
              <button type="button" class="ghost-btn-inline" data-action="reprint-q" data-sheet-no="${KQ.escapeHtml(s.no)}">
                ${KQ.escapeHtml(KQ.formatForGrade("🖨️ {問題用紙|もんだいようし}を{再印刷|さいいんさつ}"))}
              </button>
              <button type="button" class="secondary-btn-sm toggle-ans-btn" data-action="toggle-ans" data-sheet-no="${KQ.escapeHtml(s.no)}" aria-expanded="${isOpen}">
                <span class="toggle-ans-label ${isOpen ? "is-hidden-keep-size" : ""}" ${isOpen ? 'aria-hidden="true"' : ""}>${KQ.escapeHtml(KQ.formatForGrade("👀 こたえを{表示|ひょうじ}・にがてチェック"))}</span>
                <span class="toggle-ans-label ${isOpen ? "" : "is-hidden-keep-size"}" ${isOpen ? "" : 'aria-hidden="true"'}>🙈 こたえをとじる</span>
              </button>
              <button type="button" class="primary-btn-sm" data-action="print-ans" data-sheet-no="${KQ.escapeHtml(s.no)}">
                ${KQ.escapeHtml(KQ.formatForGrade("🖨️ こたえを{印刷|いんさつ}"))}
              </button>
            </div>
            ${answersHtml}
          </div>
        `;
      })
      .join("");

    KQ.el.printHistoryList.querySelectorAll("[data-action]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sheet = findSheetByNo(btn.dataset.sheetNo);
        if (!sheet) return;
        const action = btn.dataset.action;
        if (action === "print-ans") {
          executePrintSheet(sheet, "answers");
        } else if (action === "toggle-ans") {
          const willOpen = !KQ.state.expandedAnswerNos.has(sheet.no);
          if (willOpen) {
            KQ.state.expandedAnswerNos.add(sheet.no);
            KQ.sfx.modalOpen();
          } else {
            KQ.state.expandedAnswerNos.delete(sheet.no);
            KQ.sfx.modalClose();
          }
          renderPrintHistory();
        } else if (action === "reprint-q") {
          executePrintSheet(sheet, "questions");
        }
      });
    });

    // 漢字クリックで拡大モーダルを表示
    KQ.el.printHistoryList.querySelectorAll("[data-zoom-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        KQ.openZoomModal(btn.dataset.zoomId);
      });
    });

    // こたえカード内の「にがて」マーク切り替え
    KQ.el.printHistoryList.querySelectorAll("[data-weak-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nowWeak = KQ.toggleWeakMarkForQuestion(btn.dataset.weakId);
        if (nowWeak) KQ.sfx.retry();
        else KQ.sfx.click();
        renderPrintHistory();
      });
    });
  }

  // A4印刷用HTMLを構築して window.print() を実行（印刷当日の日付を自動入力）
  function executePrintSheet(sheet, mode) {
    if (!sheet) return;
    const qs = getSheetQuestions(sheet);
    const isSingle = qs.length <= 10;
    const printDateText = KQ.formatJapaneseDate(new Date());
    const sheetGrade = KQ.getSheetGrade(sheet);

    if (mode === "questions") {
      KQ.el.printSheetArea.innerHTML = `
        <div class="a4-header">
          <div>
            <h1 class="a4-title">小学${sheetGrade}年生 ${sheetGrade <= 2 ? "漢字プリント" : "漢字 熟語プリント"}</h1>
            <p class="a4-sub">下線のあるひらがなを、右のマスに漢字で書きましょう。（${KQ.escapeHtml(sheet.sourceLabel)}）</p>
          </div>
          <div class="a4-sheet-no">問題集No：${KQ.escapeHtml(sheet.no)}</div>
        </div>
        <div class="a4-meta-bar">
          <span>日づけ：${KQ.escapeHtml(printDateText)}</span>
          <span class="a4-name-line">なまえ：</span>
          <span class="a4-score-box">てんすう：　　　 / ${qs.length}</span>
        </div>
        <div class="a4-q-grid ${isSingle ? "is-single" : ""}">
          ${qs.map((q, idx) => {
            const boxes = Array.from(q.kanji).map(() => `<span class="a4-box"></span>`).join("");
            return `
              <div class="a4-q-row">
                <div class="a4-q-left">
                  <span class="a4-q-num">(${idx + 1})</span>${KQ.escapeHtml(q.before)}<span class="a4-q-target">${KQ.escapeHtml(q.target)}</span>${KQ.escapeHtml(q.after)}
                </div>
                <div class="a4-write-boxes">${boxes}</div>
              </div>
            `;
          }).join("")}
        </div>
        <div class="a4-footer">
          こたえ合わせはアプリの「📋 作った問題集のこたえを見る・印刷する」から「${KQ.escapeHtml(sheet.no)}」を選んでね！ ／ 印刷日：${KQ.escapeHtml(printDateText)}
        </div>
      `;
    } else {
      KQ.el.printSheetArea.innerHTML = `
        <div class="a4-header">
          <div>
            <h1 class="a4-title">小学${sheetGrade}年生 ${sheetGrade <= 2 ? "漢字プリント【こたえ】" : "漢字 熟語プリント【こたえ】"}</h1>
            <p class="a4-sub">トメ・ハネ・形をしっかり見くらべて丸つけしよう！</p>
          </div>
          <div class="a4-sheet-no">問題集No：${KQ.escapeHtml(sheet.no)}（こたえ）</div>
        </div>
        <div class="a4-ans-grid">
          ${qs.map((q, idx) => `
            <div class="a4-ans-row">
              <span class="a4-ans-num">(${idx + 1})</span>
              <span class="a4-ans-kanji">${KQ.escapeHtml(q.kanji)}</span>
              <div class="a4-ans-detail">
                <div class="a4-ans-reading">${KQ.escapeHtml(q.reading)}</div>
                <div>${KQ.escapeHtml(q.before + q.kanji + q.after)}</div>
              </div>
            </div>
          `).join("")}
        </div>
        <div class="a4-footer">
          漢字クエスト 小${sheetGrade} ／ 問題集No：${KQ.escapeHtml(sheet.no)} ／ 印刷日：${KQ.escapeHtml(printDateText)}
        </div>
      `;
    }

    if (typeof KQ.trackEvent === "function") {
      KQ.trackEvent("print_execute", {
        print_mode: mode === "answers" ? "answers" : "questions",
        sheet_grade: sheetGrade,
        question_count: qs.length
      });
    }
    window.print();
  }

  // 図鑑・学習記録から特定の1問をピンポイントで練習し直す
  function practiceSingleQuestion(questionId) {
    const q = KQ.QUESTION_MAP.get(questionId);
    if (!q) return;
    KQ.state.practiceReturnTab = KQ.state.activeModalTab;
    KQ.state.practiceReturnChar = KQ.state.selectedPokedexChar;
    KQ.closeManageModal({ silent: true });
    KQ.startGame([q], "漢字を練習", { isPractice: true });
  }

  Object.assign(KQ, {
    openPrintScreen,
    renderPrintTabs,
    getPrintPool,
    getPrintSourceLabel,
    getNextSheetNoPreview,
    generatePrintableSheet,
    registerDraftIfNeeded,
    getSheetQuestions,
    renderDraftSheetPreview,
    findSheetByNo,
    renderPrintHistory,
    executePrintSheet,
    practiceSingleQuestion
  });
})(window.KQ);
