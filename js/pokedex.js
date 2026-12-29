// 漢字クエスト 漢字図鑑・学習分析グラフ・拡大/削除/アップデート履歴モーダル
(function (KQ) {
  "use strict";

  // ---------- 漢字拡大モーダル ----------
  function openZoomModal(questionId, opts) {
    const q = KQ.QUESTION_MAP.get(questionId);
    if (!q) return;
    const wasOpen = KQ.el.zoomModal && !KQ.el.zoomModal.classList.contains("hidden");
    KQ.state.zoomQuestionId = q.id;

    KQ.el.zoomReading.textContent = `読み：${q.reading}`;
    const chars = Array.from(q.kanji);
    KQ.el.zoomKanjiGrid.classList.toggle("is-long", chars.length >= 3);
    KQ.el.zoomKanjiGrid.innerHTML = chars
      .map((ch) => `<div class="kanji-cell"><span class="kanji-char">${KQ.escapeHtml(ch)}</span></div>`)
      .join("");
    KQ.el.zoomSentence.innerHTML = `${KQ.escapeHtml(q.before)}<span class="answer-highlight">${KQ.escapeHtml(q.kanji)}</span>${KQ.escapeHtml(q.after)}`;
    KQ.el.zoomNote.textContent = q.note;

    updateZoomWeakButton();
    KQ.el.zoomModal.classList.remove("hidden");
    if (!wasOpen && !(opts && opts.silent)) KQ.sfx.modalOpen();
  }

  function updateZoomWeakButton() {
    if (!KQ.state.zoomQuestionId) return;
    const isWeak = KQ.progress.reviewIds.has(KQ.state.zoomQuestionId);
    KQ.el.zoomWeakBtn.classList.toggle("is-active", isWeak);
    KQ.el.zoomWeakBtn.textContent = isWeak ? "🔥 にがてマーク中（外す）" : "🔥 にがてマークをつける";
  }

  function closeZoomModal(opts) {
    const wasOpen = KQ.el.zoomModal && !KQ.el.zoomModal.classList.contains("hidden");
    KQ.el.zoomModal.classList.add("hidden");
    KQ.state.zoomQuestionId = null;
    if (wasOpen && !(opts && opts.silent)) KQ.sfx.modalClose();
  }

  function updateHwZoomProtectAndDeleteUI(entry) {
    const existsInStore = Boolean(entry && entry.id && KQ.hwLog.history.some((m) => m.id === entry.id));
    const isProt = Boolean(entry && entry.protected);
    if (KQ.el.hwZoomProtectBtn) {
      KQ.el.hwZoomProtectBtn.classList.toggle("hidden", !existsInStore);
      KQ.el.hwZoomProtectBtn.classList.toggle("is-protected", isProt);
      KQ.el.hwZoomProtectBtn.setAttribute("aria-pressed", String(isProt));
      KQ.el.hwZoomProtectBtn.textContent = isProt
        ? KQ.formatForGrade("🔒 {保護中|ほごちゅう}")
        : KQ.formatForGrade("📌 {保護|ほご}する");
    }
    if (KQ.el.hwZoomDeleteBtn) {
      KQ.el.hwZoomDeleteBtn.classList.toggle("hidden", !existsInStore);
      KQ.el.hwZoomDeleteBtn.classList.toggle("is-locked", isProt);
      KQ.el.hwZoomDeleteBtn.title = isProt
        ? KQ.formatForGrade("{保護中|ほごちゅう}のためけせません")
        : "";
    }
  }

  // ---------- 手書き結果拡大モーダル ----------
  function openHwZoomModal(entryOrId, opts) {
    if (!KQ.el.hwZoomModal) return;
    const entry = typeof entryOrId === "string" ? KQ.findHandwritingEntryById(entryOrId) : entryOrId;
    if (!entry || entry.mode !== "handwriting" || !Array.isArray(entry.chars) || entry.chars.length === 0) return;

    const wasOpen = !KQ.el.hwZoomModal.classList.contains("hidden");
    const isTracing = entry.source === "tracing";
    const isLegacy = entry.source === "legacy";
    const q = (isTracing || isLegacy) ? null : KQ.QUESTION_MAP.get(entry.questionId);
    const meta = KQ.getOutcomeBadgeMeta(entry);
    KQ.state.zoomHwEntryId = entry.id || null;
    KQ.state.zoomHwEntrySnapshot = entry;

    if (KQ.el.hwZoomOutcome) {
      KQ.el.hwZoomOutcome.className = `mistake-outcome-pill ${meta.cls}`;
      KQ.el.hwZoomOutcome.textContent = meta.label;
    }
    if (KQ.el.hwZoomDate) {
      KQ.el.hwZoomDate.textContent = entry.createdAt || "";
    }
    if (KQ.el.hwZoomReading) {
      KQ.el.hwZoomReading.textContent = isTracing
        ? `「${entry.kanji}」${entry.reading ? `（${entry.reading}）` : ""}`
        : isLegacy
          ? `${entry.kanji}${entry.reading ? `（${entry.reading}）` : ""}`
          : (q ? q.reading : (entry.reading || ""));
    }
    if (KQ.el.hwZoomSentence) {
      KQ.el.hwZoomSentence.innerHTML = isTracing
        ? KQ.escapeHtml(KQ.formatForGrade(`✨ 「${entry.kanji}」の なぞり{練習|れんしゅう}（{一致率|いっちりつ} ${entry.tracingScore}%・${entry.tracingRank}ランク）`))
        : isLegacy
          ? KQ.escapeHtml(KQ.formatForGrade(`「${entry.kanji}」の きろく（まえの{問題|もんだい}）`))
          : (q
              ? `${KQ.escapeHtml(q.before)}<span class="answer-highlight">${KQ.escapeHtml(q.kanji)}</span>${KQ.escapeHtml(q.after)}`
              : "");
    }
    if (KQ.el.hwZoomCompare) {
      KQ.el.hwZoomCompare.innerHTML = KQ.buildMistakeCompareHtml(entry, true, { zoomable: false });
    }
    if (KQ.el.hwZoomNote) {
      KQ.el.hwZoomNote.textContent = q && q.note ? q.note : "";
      KQ.el.hwZoomNote.classList.toggle("hidden", !(q && q.note));
    }
    if (KQ.el.hwZoomPracticeBtn) {
      KQ.el.hwZoomPracticeBtn.classList.toggle("hidden", !(q || isTracing));
      KQ.el.hwZoomPracticeBtn.textContent = isTracing
        ? KQ.formatForGrade("✨ この{字|じ}をなぞり{練習|れんしゅう}する")
        : KQ.formatForGrade("✍️ この{問題|もんだい}を{練習|れんしゅう}する");
    }
    updateHwZoomProtectAndDeleteUI(entry);

    KQ.el.hwZoomModal.classList.remove("hidden");
    if (!wasOpen && !(opts && opts.silent)) KQ.sfx.modalOpen();
  }

  function closeHwZoomModal(opts) {
    if (!KQ.el.hwZoomModal) return;
    const wasOpen = !KQ.el.hwZoomModal.classList.contains("hidden");
    KQ.el.hwZoomModal.classList.add("hidden");
    KQ.state.zoomHwEntryId = null;
    KQ.state.zoomHwEntrySnapshot = null;
    if (wasOpen && !(opts && opts.silent)) KQ.sfx.modalClose();
  }

  // ---------- 手書き記録一括削除3択モーダル（保護データあり時） ----------
  function openHwClearChoiceModal(feedbackEl) {
    const totalCnt = KQ.hwLog.history.length;
    const protCnt = KQ.getProtectedHandwritingCount();
    const normalCnt = Math.max(0, totalCnt - protCnt);
    if (totalCnt === 0) {
      if (feedbackEl) KQ.showSettingsFeedback(feedbackEl, "削除する手書き記録はありません。", false);
      return false;
    }
    // 保護データが0件のときは従来通りの確認ダイアログで即時削除
    if (protCnt === 0 || !KQ.el.hwClearChoiceModal) {
      if (!window.confirm("保存されている手書き文字データをすべて削除しますか？（学習進捗やクリア状況は残ります）")) {
        return false;
      }
      KQ.clearHandwritingHistory({ keepProtected: false });
      KQ.sfx.click();
      if (feedbackEl) KQ.showSettingsFeedback(feedbackEl, "🗑️ 手書き文字データをすべて削除しました。", false);
      return true;
    }

    KQ.state.hwClearChoiceFeedbackEl = feedbackEl || KQ.el.hwLogSettingsMsg;
    if (KQ.el.hwClearChoiceDesc) {
      KQ.el.hwClearChoiceDesc.textContent =
        `現在、手書き記録が全 ${totalCnt}件（保護中 ${protCnt}件・通常 ${normalCnt}件）あります。保護中のデータを残して削除するか、保護データも含めてすべて削除するか選んでください。（学習進捗やクリア状況は残ります）`;
    }
    if (KQ.el.hwClearKeepProtectedBtn) {
      KQ.el.hwClearKeepProtectedBtn.disabled = normalCnt === 0;
      KQ.el.hwClearKeepProtectedBtn.textContent = normalCnt > 0
        ? `🔒 保護データを残して削除（通常 ${normalCnt}件のみ削除・保護 ${protCnt}件は残す）`
        : `🔒 通常記録はありません（${protCnt}件すべて保護中です）`;
    }
    if (KQ.el.hwClearIncludeProtectedBtn) {
      KQ.el.hwClearIncludeProtectedBtn.textContent = `🗑️ 保護データも含めてすべて削除（全 ${totalCnt}件を削除）`;
    }
    KQ.el.hwClearChoiceModal.classList.remove("hidden");
    KQ.sfx.modalOpen();
    return true;
  }

  function closeHwClearChoiceModal(opts) {
    if (!KQ.el.hwClearChoiceModal) return;
    const wasOpen = !KQ.el.hwClearChoiceModal.classList.contains("hidden");
    KQ.el.hwClearChoiceModal.classList.add("hidden");
    KQ.state.hwClearChoiceFeedbackEl = null;
    if (wasOpen && !(opts && opts.silent)) KQ.sfx.modalClose();
  }

  // ---------- アップデート履歴モーダル（保護者向け一般漢字表記） ----------
  function renderChangelogList() {
    if (!KQ.el.changelogList) return;
    KQ.el.changelogList.innerHTML = KQ.APP_CHANGELOG.map((item, idx) => {
      const isLatest = idx === 0;
      const lis = (item.items || []).map((txt) => `<li>${KQ.escapeHtml(txt)}</li>`).join("");
      return `
        <article class="changelog-card ${isLatest ? "is-latest" : ""}">
          <div class="changelog-card-head">
            <span class="changelog-ver-badge">${KQ.escapeHtml(item.version)}</span>
            ${isLatest ? `<span class="changelog-latest-tag">✨ 最新</span>` : ""}
            <span class="changelog-date">${KQ.escapeHtml(item.date)}</span>
          </div>
          <h3 class="changelog-title">${KQ.escapeHtml(item.title || "")}</h3>
          <ul class="changelog-items">${lis}</ul>
        </article>
      `;
    }).join("");
  }

  function openChangelogModal(opts) {
    if (!KQ.el.changelogModal) return;
    const wasOpen = !KQ.el.changelogModal.classList.contains("hidden");
    KQ.flushStudyTime();
    renderChangelogList();
    KQ.el.changelogModal.classList.remove("hidden");
    if (!wasOpen && !(opts && opts.silent)) KQ.sfx.modalOpen();
  }

  function closeChangelogModal(opts) {
    if (!KQ.el.changelogModal) return;
    const wasOpen = !KQ.el.changelogModal.classList.contains("hidden");
    KQ.el.changelogModal.classList.add("hidden");
    if (wasOpen && !(opts && opts.silent)) KQ.sfx.modalClose();
    KQ.resumeStudyClockAnchor();
  }

  // ---------- 図鑑・学習記録・学習分析モーダル ----------
  function resolveActivePokedexMode() {
    if (KQ.el.screenTracing && !KQ.el.screenTracing.classList.contains("hidden")) {
      return "tracing";
    }
    const inPlayOrResult =
      (KQ.el.screenPlay && !KQ.el.screenPlay.classList.contains("hidden")) ||
      (KQ.el.screenResult && !KQ.el.screenResult.classList.contains("hidden"));
    if (inPlayOrResult) {
      return KQ.state.quizMode === "reading" ? "reading" : "write";
    }
    return ["write", "reading", "tracing"].includes(KQ.state.homeTab) ? KQ.state.homeTab : "write";
  }

  function openManageModal(tabName, keepChar, opts) {
    const wasOpen = KQ.el.manageModal && !KQ.el.manageModal.classList.contains("hidden");
    KQ.flushStudyTime();
    KQ.state.activeModalTab = tabName || "pokedex";
    KQ.state.selectedPokedexChar = keepChar || null;
    if (!wasOpen) {
      KQ.state.expandedHwHistoryKeys.clear();
      if (!(opts && opts.keepPokedexMode)) {
        const nextMode = resolveActivePokedexMode();
        KQ.state.pokedexMode = nextMode;
        if (nextMode !== "tracing" && KQ.state.pokedexSort === "score") {
          KQ.state.pokedexSort = "order";
        } else if (nextMode === "tracing" && KQ.state.pokedexSort === "weak") {
          KQ.state.pokedexSort = "order";
        }
      }
      if (typeof KQ.trackScreen === "function") {
        KQ.trackScreen(KQ.state.activeModalTab === "analytics" ? "study_log" : "pokedex");
      }
      if (typeof KQ.trackEvent === "function") {
        KQ.trackEvent("pokedex_open", {
          tab: KQ.state.activeModalTab || "pokedex",
          pokedex_mode: KQ.state.pokedexMode || "write"
        });
      }
    }
    KQ.el.manageModal.classList.remove("hidden");
    renderModal();
    if (!wasOpen && !(opts && opts.silent)) KQ.sfx.modalOpen();
  }

  function closeManageModal(opts) {
    const wasOpen = KQ.el.manageModal && !KQ.el.manageModal.classList.contains("hidden");
    KQ.el.manageModal.classList.add("hidden");
    if (wasOpen && !(opts && opts.silent)) KQ.sfx.modalClose();
    KQ.updateStartDashboard();
    KQ.resumeStudyClockAnchor();
  }

  function getStudyCourseMeta(courseKey) {
    const base = KQ.STUDY_COURSE_META.find((c) => c.key === courseKey) || KQ.STUDY_COURSE_META[0];
    if (courseKey === "special") {
      const pack = KQ.getActiveGradePack();
      if (pack && pack.subCourse && pack.subCourse.key === "special" && pack.subCourse.labelTpl) {
        return { ...base, labelTpl: pack.subCourse.labelTpl };
      }
    }
    return base;
  }

  function getHourPeriodClass(hour) {
    if (hour >= 6 && hour <= 11) return "is-morning";
    if (hour >= 12 && hour <= 15) return "is-day";
    if (hour >= 16 && hour <= 18) return "is-evening";
    return "is-night";
  }

  function getHourPeriodLabel(hour) {
    if (hour >= 6 && hour <= 11) return KQ.formatForGrade("{朝|あさ}");
    if (hour >= 12 && hour <= 15) return KQ.formatForGrade("{昼|ひる}");
    if (hour >= 16 && hour <= 18) return KQ.formatForGrade("{夕方|ゆうがた}");
    return KQ.formatForGrade("{夜|よる}");
  }

  // 学習分析タブ（日別縦棒グラフ・時間帯別24時間グラフ・コース別ドーナツ＆横棒・最近の履歴）を描画
  function renderAnalyticsView() {
    const now = new Date();
    const summary = KQ.getStudySummary(now);
    const todayKey = KQ.getLocalDateKey(now);
    const isSolvedMetric = KQ.state.analyticsMetric === "solved";
    const qUnit = KQ.formatForGrade("{問|もん}");
    const weekdays = KQ.state.studyGrade <= 1
      ? ["にち", "げつ", "か", "すい", "もく", "きん", "ど"]
      : ["日", "月", "火", "水", "木", "金", "土"];

    // 1. 日別グラフのデータ列生成（7日 / 14日 / 今月）
    const dailyPoints = [];
    if (KQ.state.analyticsRange === "month") {
      const year = now.getFullYear();
      const month = now.getMonth();
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(year, month, day);
        const key = KQ.getLocalDateKey(d);
        dailyPoints.push({
          key,
          label: `${day}`,
          fullLabel: `${month + 1}/${day}(${weekdays[d.getDay()]})`,
          sec: KQ.studyLog.daily[key] || 0,
          solved: KQ.studyLog.dailySolved[key] || 0,
          isToday: key === todayKey
        });
      }
    } else {
      const span = KQ.state.analyticsRange === "14d" ? 14 : 7;
      for (let offset = span - 1; offset >= 0; offset--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
        const key = KQ.getLocalDateKey(d);
        dailyPoints.push({
          key,
          label: span <= 7 ? `${d.getMonth() + 1}/${d.getDate()}(${weekdays[d.getDay()]})` : `${d.getMonth() + 1}/${d.getDate()}`,
          fullLabel: `${d.getMonth() + 1}/${d.getDate()}(${weekdays[d.getDay()]})`,
          sec: KQ.studyLog.daily[key] || 0,
          solved: KQ.studyLog.dailySolved[key] || 0,
          isToday: key === todayKey
        });
      }
    }

    const maxDailyVal = isSolvedMetric
      ? Math.max(5, ...dailyPoints.map((p) => p.solved))
      : Math.max(60, ...dailyPoints.map((p) => p.sec));
    const dailyBarsHtml = dailyPoints
      .map((p) => {
        const val = isSolvedMetric ? p.solved : p.sec;
        const pct = val > 0 ? Math.max(6, Math.round((val / maxDailyVal) * 100)) : 0;
        const valText = val === 0
          ? ""
          : isSolvedMetric
            ? `${p.solved}${qUnit}`
            : KQ.formatStudyDuration(p.sec, true);
        const tip = `${p.fullLabel}：${KQ.formatStudyDuration(p.sec, true)}（${p.solved}${qUnit}）`;
        const showLabel = KQ.state.analyticsRange !== "month" || p.isToday || Number(p.label) === 1 || Number(p.label) % 5 === 0;
        const hideCompactVal = val === 0;
        return `
          <div class="daily-bar-col ${p.isToday ? "is-today" : ""} ${val === 0 ? "is-empty" : ""}" title="${KQ.escapeHtml(tip)}">
            <span class="daily-bar-val">${hideCompactVal ? "" : KQ.escapeHtml(valText)}</span>
            <div class="daily-bar-track">
              <div class="daily-bar-fill ${isSolvedMetric ? "is-solved-bar" : ""}" style="height:${pct}%"></div>
            </div>
            <span class="daily-bar-label">${showLabel ? KQ.escapeHtml(p.label) : ""}</span>
          </div>
        `;
      })
      .join("");

    // 2. 時間帯別（0時〜23時）データ（時間 or 解いた問題数）
    const hourSeries = isSolvedMetric ? KQ.studyLog.byHourSolved : KQ.studyLog.byHour;
    const maxHourVal = Math.max(1, ...hourSeries);
    let peakHour = -1;
    let peakVal = 0;
    for (let h = 0; h < 24; h++) {
      if (hourSeries[h] > peakVal) {
        peakVal = hourSeries[h];
        peakHour = h;
      }
    }
    const peakBadge = peakHour >= 0
      ? KQ.formatForGrade(`⭐ ${peakHour}{時|じ}だい（${getHourPeriodLabel(peakHour)}）がいちばん{多|おお}いよ！`)
      : KQ.formatForGrade("まだきろくがありません");

    const hourBarsHtml = hourSeries
      .map((val, h) => {
        const pct = val > 0 ? Math.max(8, Math.round((val / maxHourVal) * 100)) : 0;
        const cls = val > 0 ? getHourPeriodClass(h) : "";
        const tip = KQ.formatForGrade(`${h}{時|じ}〜${h + 1}{時|じ}：`)
          + `${KQ.formatStudyDuration(KQ.studyLog.byHour[h] || 0, true)}（${KQ.studyLog.byHourSolved[h] || 0}${qUnit}）`;
        return `
          <div class="hour-bar-col" title="${KQ.escapeHtml(tip)}">
            <div class="hour-bar-fill ${cls}" style="height:${pct}%"></div>
          </div>
        `;
      })
      .join("");

    // 3. コース別ドーナツ＆横棒グラフ（時間と問題数を両方表示・割合は選択中メトリクス基準）
    const activeSubKey = KQ.getActiveGradePack().subCourse.key;
    const visibleCourseMeta = KQ.STUDY_COURSE_META.filter((c) => {
      if (c.key === "prefecture" || c.key === "special") {
        return c.key === activeSubKey || (KQ.studyLog.byCourse[c.key] || 0) > 0 || (KQ.studyLog.byCourseSolved[c.key] || 0) > 0;
      }
      return true;
    });
    const courseTotalSec = KQ.STUDY_COURSE_META.reduce((acc, c) => acc + (KQ.studyLog.byCourse[c.key] || 0), 0);
    const courseTotalSolved = KQ.STUDY_COURSE_META.reduce((acc, c) => acc + (KQ.studyLog.byCourseSolved[c.key] || 0), 0);
    const courseTotalMetric = isSolvedMetric ? courseTotalSolved : courseTotalSec;
    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    let offsetAcc = 0;
    const donutSegments = courseTotalMetric > 0
      ? visibleCourseMeta.map((c) => {
          const val = isSolvedMetric ? (KQ.studyLog.byCourseSolved[c.key] || 0) : (KQ.studyLog.byCourse[c.key] || 0);
          if (val <= 0) return "";
          const ratio = val / courseTotalMetric;
          const dash = ratio * circumference;
          const seg = `<circle cx="64" cy="64" r="${radius}" fill="none" stroke="${c.color}" stroke-width="18" stroke-dasharray="${dash.toFixed(2)} ${circumference.toFixed(2)}" stroke-dashoffset="${(-offsetAcc).toFixed(2)}" />`;
          offsetAcc += dash;
          return seg;
        }).join("")
      : "";

    const courseRowsHtml = visibleCourseMeta.map((c) => {
      const sec = KQ.studyLog.byCourse[c.key] || 0;
      const solved = KQ.studyLog.byCourseSolved[c.key] || 0;
      const metricVal = isSolvedMetric ? solved : sec;
      const pct = courseTotalMetric > 0 ? Math.round((metricVal / courseTotalMetric) * 100) : 0;
      const detailText = isSolvedMetric
        ? `${solved}${qUnit}・${KQ.formatStudyDuration(sec, true)}（${pct}%）`
        : `${KQ.formatStudyDuration(sec, true)}・${solved}${qUnit}（${pct}%）`;
      return `
        <div class="course-bar-item">
          <div class="course-bar-top">
            <span class="course-bar-name">
              <span class="course-color-dot" style="background:${c.color};"></span>
              <span>${KQ.escapeHtml(KQ.formatForGrade(getStudyCourseMeta(c.key).labelTpl))}</span>
            </span>
            <span>${KQ.escapeHtml(detailText)}</span>
          </div>
          <div class="course-bar-track">
            <div class="course-bar-fill" style="width:${pct}%;background:${c.color};"></div>
          </div>
        </div>
      `;
    }).join("");

    // 4. 最近の学習セッション履歴（最大20件・問題数と時間の両方を表示）
    const recentHtml = KQ.studyLog.sessions.length > 0
      ? `<ul class="session-log-list">${KQ.studyLog.sessions.slice(0, 20).map((s) => {
          const meta = getStudyCourseMeta(s.course);
          const period = getHourPeriodLabel(s.hour);
          const solvedNum = Math.max(0, Math.floor(Number(s.solved) || 0));
          return `
            <li class="session-log-item">
              <div class="session-log-left">
                <span class="session-log-date">${KQ.escapeHtml(s.startAt)}（${KQ.escapeHtml(period)}）</span>
                <span class="session-log-course" style="border-color:${meta.color};">${KQ.escapeHtml(KQ.formatForGrade(meta.labelTpl))}</span>
              </div>
              <div class="session-log-metrics">
                <span class="session-log-solved">📝 ${solvedNum}${KQ.escapeHtml(qUnit)}</span>
                <span class="session-log-dur">⏱️ ${KQ.escapeHtml(KQ.formatStudyDuration(s.sec, true))}</span>
              </div>
            </li>
          `;
        }).join("")}</ul>`
      : `<p class="modal-empty">${KQ.escapeHtml(KQ.formatForGrade("{問題|もんだい}をとくと、ここに{学習|がくしゅう}きろくがたまっていくよ！"))}</p>`;

    KQ.el.modalBody.innerHTML = `
      <div class="analytics-wrap">
        <div class="analytics-kpi-grid">
          <div class="analytics-kpi is-today">
            <span class="analytics-kpi-label">${KQ.escapeHtml(KQ.formatForGrade("⏱️ {今日|きょう}の{学習|がくしゅう}"))}</span>
            <strong class="analytics-kpi-val">${KQ.escapeHtml(KQ.formatStudyDuration(summary.todaySec, true))}</strong>
            <span class="analytics-kpi-sub">${KQ.escapeHtml(`📝 ${summary.todaySolved}${qUnit}`)}</span>
          </div>
          <div class="analytics-kpi is-month">
            <span class="analytics-kpi-label">${KQ.escapeHtml(KQ.formatForGrade("📅 {今月|こんげつ}の{学習|がくしゅう}"))}</span>
            <strong class="analytics-kpi-val">${KQ.escapeHtml(KQ.formatStudyDuration(summary.monthSec, true))}</strong>
            <span class="analytics-kpi-sub">${KQ.escapeHtml(`📝 ${summary.monthSolved}${qUnit}`)}</span>
          </div>
          <div class="analytics-kpi is-total">
            <span class="analytics-kpi-label">${KQ.escapeHtml(KQ.formatForGrade("🏆 トータル{学習|がくしゅう}"))}</span>
            <strong class="analytics-kpi-val">${KQ.escapeHtml(KQ.formatStudyDuration(summary.totalSec, true))}</strong>
            <span class="analytics-kpi-sub">${KQ.escapeHtml(`📝 ${summary.totalSolved}${qUnit}`)}</span>
          </div>
          <div class="analytics-kpi is-streak">
            <span class="analytics-kpi-label">${KQ.escapeHtml(KQ.formatForGrade("🔥 {連続|れんぞく}{学習|がくしゅう}"))}</span>
            <strong class="analytics-kpi-val">${KQ.escapeHtml(KQ.formatForGrade(`${summary.streakDays}{日|にち}`))}</strong>
            <span class="analytics-kpi-sub">${KQ.escapeHtml(KQ.formatForGrade(`{合計|ごうけい} ${summary.totalDays}{日|にち}`))}</span>
          </div>
        </div>

        <section class="analytics-section">
          <div class="analytics-section-head">
            <h3 class="analytics-section-title">${KQ.escapeHtml(KQ.formatForGrade(isSolvedMetric ? "📈 {日|ひ}ごとの といた{問題数|もんだいすう}" : "📈 {日|ひ}ごとの{学習|がくしゅう}{時間|じかん}"))}</h3>
            <div class="analytics-controls-row">
              <div class="pokedex-sort-group" role="group" aria-label="グラフ項目">
                <button type="button" class="sort-pill-btn ${!isSolvedMetric ? "is-active" : ""}" data-analytics-metric="time">${KQ.escapeHtml(KQ.formatForGrade("⏱️ {時間|じかん}"))}</button>
                <button type="button" class="sort-pill-btn ${isSolvedMetric ? "is-active" : ""}" data-analytics-metric="solved">${KQ.escapeHtml(KQ.formatForGrade("📝 {問題数|もんだいすう}"))}</button>
              </div>
              <div class="pokedex-sort-group" role="group" aria-label="グラフ期間">
                <button type="button" class="sort-pill-btn ${KQ.state.analyticsRange === "7d" ? "is-active" : ""}" data-analytics-range="7d">${KQ.escapeHtml(KQ.formatForGrade("{最近|さいきん}7{日|にち}"))}</button>
                <button type="button" class="sort-pill-btn ${KQ.state.analyticsRange === "14d" ? "is-active" : ""}" data-analytics-range="14d">${KQ.escapeHtml(KQ.formatForGrade("{最近|さいきん}14{日|にち}"))}</button>
                <button type="button" class="sort-pill-btn ${KQ.state.analyticsRange === "month" ? "is-active" : ""}" data-analytics-range="month">${KQ.escapeHtml(KQ.formatForGrade("{今月|こんげつ}"))}</button>
              </div>
            </div>
          </div>
          <div class="daily-chart-scroll">
            <div class="daily-chart-bars ${KQ.state.analyticsRange === "month" ? "is-month" : ""}">
              ${dailyBarsHtml}
            </div>
          </div>
        </section>

        <section class="analytics-section">
          <div class="analytics-section-head">
            <h3 class="analytics-section-title">${KQ.escapeHtml(KQ.formatForGrade("🕒 {学習|がくしゅう}した{時間帯|じかんたい}"))}</h3>
            <span class="analytics-section-note">${KQ.escapeHtml(peakBadge)}</span>
          </div>
          <div>
            <div class="hour-chart-bars">${hourBarsHtml}</div>
            <div class="hour-chart-axis">
              <span>${KQ.escapeHtml(KQ.formatForGrade("0{時|じ}"))}</span>
              <span>${KQ.escapeHtml(KQ.formatForGrade("4{時|じ}"))}</span>
              <span>${KQ.escapeHtml(KQ.formatForGrade("8{時|じ}"))}</span>
              <span>${KQ.escapeHtml(KQ.formatForGrade("12{時|じ}"))}</span>
              <span>${KQ.escapeHtml(KQ.formatForGrade("16{時|じ}"))}</span>
              <span>${KQ.escapeHtml(KQ.formatForGrade("20{時|じ}"))}</span>
            </div>
          </div>
          <div class="hour-legend">
            <span><i class="hour-dot is-morning"></i>${KQ.escapeHtml(KQ.formatForGrade("{朝|あさ}（6〜11{時|じ}）"))}</span>
            <span><i class="hour-dot is-day"></i>${KQ.escapeHtml(KQ.formatForGrade("{昼|ひる}（12〜15{時|じ}）"))}</span>
            <span><i class="hour-dot is-evening"></i>${KQ.escapeHtml(KQ.formatForGrade("{夕方|ゆうがた}（16〜18{時|じ}）"))}</span>
            <span><i class="hour-dot is-night"></i>${KQ.escapeHtml(KQ.formatForGrade("{夜|よる}（19〜5{時|じ}）"))}</span>
          </div>
        </section>

        <section class="analytics-section">
          <div class="analytics-section-head">
            <h3 class="analytics-section-title">${KQ.escapeHtml(KQ.formatForGrade("🎯 コースべつ{学習|がくしゅう}{時間|じかん}・{問題数|もんだいすう}"))}</h3>
          </div>
          <div class="course-analytics-layout">
            <div class="course-donut-wrap">
              <svg class="course-donut-svg" viewBox="0 0 128 128" aria-hidden="true">
                <circle cx="64" cy="64" r="${radius}" fill="none" stroke="#ede9da" stroke-width="18" />
                ${donutSegments}
              </svg>
              <div class="course-donut-center">
                <strong>${KQ.escapeHtml(isSolvedMetric ? `${courseTotalSolved}${qUnit}` : KQ.formatStudyDuration(courseTotalSec, true))}</strong>
                <span>${KQ.escapeHtml(isSolvedMetric ? KQ.formatStudyDuration(courseTotalSec, true) : KQ.formatForGrade(`{合計|ごうけい} ${courseTotalSolved}{問|もん}`))}</span>
              </div>
            </div>
            <div class="course-bars-list">${courseRowsHtml}</div>
          </div>
        </section>

        <section class="analytics-section">
          <div class="analytics-section-head">
            <h3 class="analytics-section-title">${KQ.escapeHtml(KQ.formatForGrade("📝 {最近|さいきん}の{学習|がくしゅう}{記録|きろく}"))}</h3>
          </div>
          ${recentHtml}
        </section>
      </div>
    `;

    KQ.el.modalBody.querySelectorAll("[data-analytics-metric]").forEach((btn) => {
      btn.addEventListener("click", () => {
        KQ.state.analyticsMetric = btn.dataset.analyticsMetric === "solved" ? "solved" : "time";
        KQ.sfx.click();
        renderModal();
      });
    });
    KQ.el.modalBody.querySelectorAll("[data-analytics-range]").forEach((btn) => {
      btn.addEventListener("click", () => {
        KQ.state.analyticsRange = btn.dataset.analyticsRange;
        KQ.sfx.click();
        renderModal();
      });
    });
  }

  function renderModal() {
    const pack = KQ.getActiveGradePack();
    const activeIds = pack.questionIdSet;
    const activeUnlearnedCount = KQ.getActiveIdCount(KQ.progress.unlearnedIds);
    const activeReviewCount = KQ.getActiveIdCount(KQ.progress.reviewIds);
    const activeSolvedCount = KQ.getActiveIdCount(KQ.progress.solvedIds);
    const activeHwHistory = KQ.getActiveHandwritingHistory();

    KQ.el.tabCountUnlearned.textContent = String(activeUnlearnedCount);
    KQ.el.tabCountReview.textContent = String(activeReviewCount);
    if (KQ.el.tabCountMistakes) KQ.el.tabCountMistakes.textContent = String(activeHwHistory.length);
    KQ.el.tabCountSolved.textContent = String(activeSolvedCount);

    KQ.el.tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === KQ.state.activeModalTab;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    const isAnalytics = KQ.state.activeModalTab === "analytics";
    const isMistakes = KQ.state.activeModalTab === "mistakes";
    KQ.el.restoreUnlearnedAllBtn.classList.toggle(
      "hidden",
      !(KQ.state.activeModalTab === "unlearned" && activeUnlearnedCount > 0)
    );

    if (isAnalytics) {
      renderAnalyticsView();
      return;
    }

    if (isMistakes) {
      const totalCnt = activeHwHistory.length;
      const retryCnt = activeHwHistory.filter((e) => e.outcome === "retry").length;
      const correctCnt = activeHwHistory.filter((e) => e.outcome === "correct").length;
      const strokeCnt = activeHwHistory.filter((e) => e.strokeWarn).length;
      const protectedCnt = activeHwHistory.filter((e) => e.protected).length;
      const filtered = activeHwHistory.filter((e) => {
        if (KQ.state.hwLogFilter === "retry") return e.outcome === "retry";
        if (KQ.state.hwLogFilter === "correct") return e.outcome === "correct";
        if (KQ.state.hwLogFilter === "stroke") return Boolean(e.strokeWarn);
        if (KQ.state.hwLogFilter === "protected") return Boolean(e.protected);
        return true;
      });
      const stats = KQ.getHandwritingStorageStats();
      const capHintText = stats.maxItems === 0
        ? (protectedCnt > 0
            ? KQ.formatForGrade(`{保存|ほぞん}しない（{保護中|ほごちゅう} ${protectedCnt}{件|けん}）`)
            : KQ.formatForGrade("{保存|ほぞん}しない{設定中|せっていちゅう}"))
        : `${totalCnt} / ${stats.maxItems}件（${KQ.formatByteSize(stats.hwBytes)}）`;
      const filterBarHtml = `
        <div class="hw-log-filter-bar">
          <div class="hw-log-filter-group" role="group" aria-label="記録の絞り込み">
            <button type="button" class="hw-log-filter-btn ${KQ.state.hwLogFilter === "all" ? "is-active" : ""}" data-hw-filter="all">${KQ.escapeHtml(`すべて (${totalCnt})`)}</button>
            <button type="button" class="hw-log-filter-btn ${KQ.state.hwLogFilter === "protected" ? "is-active" : ""}" data-hw-filter="protected">${KQ.escapeHtml(KQ.formatForGrade(`🔒 {保護中|ほごちゅう} (${protectedCnt})`))}</button>
            <button type="button" class="hw-log-filter-btn ${KQ.state.hwLogFilter === "retry" ? "is-active" : ""}" data-hw-filter="retry">${KQ.escapeHtml(`🔁 まちがい (${retryCnt})`)}</button>
            <button type="button" class="hw-log-filter-btn ${KQ.state.hwLogFilter === "correct" ? "is-active" : ""}" data-hw-filter="correct">${KQ.escapeHtml(KQ.formatForGrade(`⭕ {正解|せいかい} (${correctCnt})`))}</button>
            ${strokeCnt > 0 ? `<button type="button" class="hw-log-filter-btn ${KQ.state.hwLogFilter === "stroke" ? "is-active" : ""}" data-hw-filter="stroke">${KQ.escapeHtml(KQ.formatForGrade(`⚠️ {画数|かくすう}ちがい (${strokeCnt})`))}</button>` : ""}
          </div>
          <span class="hw-log-cap-hint">${KQ.escapeHtml(capHintText)}</span>
        </div>
      `;

      if (totalCnt === 0) {
        const emptyText = stats.maxItems === 0
          ? KQ.formatForGrade("いまは{手書|てが}き{記録|きろく}を「ほぞんしない」{設定|せってい}になっています。（⚙️ {設定|せってい} のほごしゃむけきのうからかえられます）")
          : KQ.formatForGrade("まだ{手書|てが}きの{記録|きろく}はありません。{問題|もんだい}をとくと、{書|か}いた{字|じ}がここにのこるよ！");
        KQ.el.modalBody.innerHTML = `${filterBarHtml}<p class="modal-empty">${KQ.escapeHtml(emptyText)}</p>`;
        return;
      }
      if (filtered.length === 0) {
        KQ.el.modalBody.innerHTML = `${filterBarHtml}<p class="modal-empty">${KQ.escapeHtml(KQ.formatForGrade("このしぼりこみにあう{記録|きろく}はありません。"))}</p>`;
        KQ.el.modalBody.querySelectorAll("[data-hw-filter]").forEach((btn) => {
          btn.addEventListener("click", () => {
            KQ.state.hwLogFilter = btn.dataset.hwFilter || "all";
            KQ.sfx.click();
            renderModal();
          });
        });
        return;
      }

      const ul = document.createElement("ul");
      ul.className = "mistake-list";
      filtered.forEach((entry) => {
        const isTracing = entry.source === "tracing";
        const isLegacy = entry.source === "legacy";
        const q = (isTracing || isLegacy) ? null : KQ.QUESTION_MAP.get(entry.questionId);
        if (!isTracing && !isLegacy && !q) return;
        const li = document.createElement("li");
        const isProt = Boolean(entry.protected);
        li.className = `mistake-card ${isProt ? "is-protected" : ""}${isTracing ? " is-tracing" : ""}`;
        const modeLabel = isTracing
          ? KQ.formatForGrade("✨ なぞり{練習|れんしゅう}")
          : (entry.mode === "handwriting" ? KQ.formatForGrade("✍️ {手書|てが}き") : KQ.formatForGrade("✏️ {紙|かみ}"));
        const meta = KQ.getOutcomeBadgeMeta(entry);
        const protBadgeHtml = isProt ? `<span class="hw-protected-badge">${KQ.escapeHtml(KQ.formatForGrade("🔒 {保護中|ほごちゅう}"))}</span>` : "";
        const protBtnLabel = isProt ? KQ.formatForGrade("🔒 {保護中|ほごちゅう}") : KQ.formatForGrade("📌 {保護|ほご}する");
        const sentenceHtml = isTracing
          ? KQ.escapeHtml(KQ.formatForGrade(`「${entry.kanji}」の なぞり{練習|れんしゅう}（{一致率|いっちりつ} ${entry.tracingScore}%・${entry.tracingRank}ランク）`))
          : isLegacy
            ? KQ.escapeHtml(KQ.formatForGrade(`「${entry.kanji}」の きろく（まえの{問題|もんだい}）`))
            : `${KQ.escapeHtml(q.before)}<span class="masked-target-inline">${KQ.escapeHtml(q.target)}</span>${KQ.escapeHtml(q.after)}`;
        const headReading = isTracing
          ? (entry.reading || entry.kanji)
          : isLegacy
            ? (entry.reading ? `${entry.kanji}（${entry.reading}）` : entry.kanji)
            : q.reading;
        const actionBtnHtml = isTracing
          ? `<button type="button" class="practice-btn" data-trace-char="${KQ.escapeHtml(entry.kanji)}">${KQ.escapeHtml(KQ.formatForGrade("✨ もういちど なぞる"))}</button>`
          : isLegacy
            ? ""
            : `<button type="button" class="practice-btn" data-practice-id="${q.id}">${KQ.escapeHtml(KQ.formatForGrade("✍️ {漢字|かんじ}を{練習|れんしゅう}する"))}</button>`;
        const fallbackKanji = q ? q.kanji : (entry.kanji || "");
        const compareHtml = entry.mode === "handwriting" && entry.chars.length > 0
          ? KQ.buildMistakeCompareHtml(entry, true, { zoomable: true })
          : `
            <div class="mistake-compare-grid is-single-pane ${Array.from(fallbackKanji).length >= 3 ? "is-long" : ""}">
              <div class="mistake-pane is-ref">
                <span class="mistake-pane-title">${KQ.escapeHtml(KQ.formatForGrade("お{手本|てほん}（{正解|せいかい}）"))}</span>
                <div class="mistake-pane-cells">
                  ${Array.from(fallbackKanji).map((ch) => {
                    const stNum = KQ.HW && KQ.HW.getStandardStrokeCount ? KQ.HW.getStandardStrokeCount(ch) : null;
                    return `
                      <div class="mistake-char-col">
                        <div class="mistake-ref-box"><span class="mistake-ref-char">${KQ.escapeHtml(ch)}</span></div>
                        ${stNum !== null ? `<span class="mistake-sub-badge is-stroke">${stNum}${KQ.formatForGrade("{画|かく}")}</span>` : `<span class="mistake-sub-badge is-spacer" aria-hidden="true">-</span>`}
                      </div>
                    `;
                  }).join("")}
                </div>
              </div>
            </div>
          `;
        li.innerHTML = `
          <div class="mistake-card-head">
            <div class="mistake-card-meta">
              <span class="mistake-date-pill">${KQ.escapeHtml(entry.createdAt || "")}</span>
              <span class="mistake-outcome-pill ${meta.cls}">${KQ.escapeHtml(meta.label)}</span>
              <span class="mistake-mode-pill">${KQ.escapeHtml(modeLabel)}</span>
              ${protBadgeHtml}
              <strong>${KQ.escapeHtml(headReading)}</strong>
            </div>
            <div class="mistake-card-actions">
              ${actionBtnHtml}
              <button type="button" class="hw-protect-btn ${isProt ? "is-protected" : ""}" data-protect-hw-id="${KQ.escapeHtml(entry.id)}" aria-pressed="${isProt}">${KQ.escapeHtml(protBtnLabel)}</button>
              <button type="button" class="hw-delete-btn ${isProt ? "is-locked" : ""}" data-delete-hw-id="${KQ.escapeHtml(entry.id)}">${KQ.escapeHtml("🗑️ けす")}</button>
            </div>
          </div>
          <p class="mistake-sentence">${sentenceHtml}</p>
          ${compareHtml}
        `;
        ul.appendChild(li);
      });
      KQ.el.modalBody.innerHTML = filterBarHtml;
      KQ.el.modalBody.appendChild(ul);
      KQ.el.modalBody.querySelectorAll("[data-hw-filter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          KQ.state.hwLogFilter = btn.dataset.hwFilter || "all";
          KQ.sfx.click();
          renderModal();
        });
      });
      KQ.el.modalBody.querySelectorAll("[data-practice-id]").forEach((btn) => {
        btn.addEventListener("click", () => KQ.practiceSingleQuestion(btn.dataset.practiceId));
      });
      KQ.el.modalBody.querySelectorAll("[data-trace-char]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ch = btn.dataset.traceChar;
          closeManageModal({ silent: true });
          if (ch && typeof KQ.startTracingMode === "function") KQ.startTracingMode("pick", ch);
        });
      });
      KQ.el.modalBody.querySelectorAll("[data-protect-hw-id]").forEach((btn) => {
        btn.addEventListener("click", () => KQ.toggleHandwritingProtected(btn.dataset.protectHwId));
      });
      KQ.el.modalBody.querySelectorAll("[data-delete-hw-id]").forEach((btn) => {
        btn.addEventListener("click", () => KQ.confirmAndDeleteHandwritingEntry(btn.dataset.deleteHwId));
      });
      KQ.el.modalBody.querySelectorAll("[data-zoom-hw-id]").forEach((btn) => {
        btn.addEventListener("click", () => openHwZoomModal(btn.dataset.zoomHwId));
      });
      return;
    }

    if (KQ.state.activeModalTab === "pokedex") {
      const pMode = ["all", "write", "reading", "tracing"].includes(KQ.state.pokedexMode) ? KQ.state.pokedexMode : "all";
      KQ.state.pokedexMode = pMode;
      const mastered = KQ.getMasteredKanjiSet(pack);
      const readingMastered = typeof KQ.getReadingMasteredKanjiSet === "function" ? KQ.getReadingMasteredKanjiSet(pack) : new Set();
      const tracingMastered = typeof KQ.getTracingMasteredKanjiSet === "function" ? KQ.getTracingMasteredKanjiSet(pack) : new Set();
      const tracingScores = (KQ.tracingStore && KQ.tracingStore.scores) || {};

      // よみクイズのにがて漢字件数を算出
      const readingWeakCountByChar = {};
      if (KQ.readingProgress && KQ.readingProgress.reviewIds) {
        KQ.readingProgress.reviewIds.forEach((id) => {
          if (!pack.questionIdSet.has(id)) return;
          const rq = KQ.QUESTION_MAP.get(id);
          if (!rq) return;
          const seen = new Set();
          for (const c of rq.kanji) {
            if (pack.kanjiSet.has(c) && !seen.has(c)) {
              seen.add(c);
              readingWeakCountByChar[c] = (readingWeakCountByChar[c] || 0) + 1;
            }
          }
        });
      }

      const list = pack.kanjiList.map((ch, idx) => ({
        ch,
        idx,
        mastered: mastered.has(ch),
        readMastered: readingMastered.has(ch),
        readWeak: readingWeakCountByChar[ch] || 0,
        traceMastered: tracingMastered.has(ch),
        traceBest: Math.max(0, Math.round(Number(tracingScores[ch]) || 0)),
        weakness: KQ.getKanjiWeaknessScore(ch)
      }));

      // モード別ソート
      if (pMode === "tracing" && KQ.state.pokedexSort === "score") {
        list.sort((a, b) => b.traceBest - a.traceBest || a.idx - b.idx);
      } else if (KQ.state.pokedexSort === "weak") {
        if (pMode === "reading") {
          list.sort((a, b) => b.readWeak - a.readWeak || a.idx - b.idx);
        } else {
          list.sort((a, b) => b.weakness - a.weakness || a.idx - b.idx);
        }
      }

      const cells = list
        .map(({ ch, mastered: isM, readMastered: isR, readWeak: rw, traceMastered: isT, traceBest: tb, weakness: w }) => {
          let cls = "";
          let innerExtra = "";
          let title = ch;
          if (pMode === "all") {
            if (w >= 3) cls = "is-weak-3";
            else if (w === 2) cls = "is-weak-2";
            else if (w === 1) cls = "is-weak-1";
            else if (isM && isR && isT) cls = "is-mastered";
            else if (isM || isR || isT) cls = "is-partial-clear";
            const badge = w > 0 ? `<span class="weak-badge">🔥${w}</span>` : "";
            const modeDots = `<span class="pokedex-mode-dots" aria-hidden="true">`
              + `<span class="pm-dot is-write${isM ? " is-done" : ""}"></span>`
              + `<span class="pm-dot is-read${isR ? " is-done" : ""}"></span>`
              + `<span class="pm-dot is-trace${isT ? " is-done" : ""}"></span>`
              + `</span>`;
            innerExtra = `${modeDots}${badge}`;
            const statusParts = [
              `書く:${isM ? "クリア" : "未"}`,
              `よみ:${isR ? "クリア" : "未"}`,
              `なぞり:${isT ? "クリア" : "未"}`
            ].join(" / ");
            title = w > 0 ? `${ch}（にがて度 ${w}・${statusParts}）` : `${ch}（${statusParts}）`;
          } else if (pMode === "write") {
            cls = "is-single-mode";
            if (w >= 3) cls += " is-weak-3";
            else if (w === 2) cls += " is-weak-2";
            else if (w === 1) cls += " is-weak-1";
            else if (isM) cls += " is-mastered";
            if (w > 0) innerExtra = `<span class="weak-badge">🔥${w}</span>`;
            title = w > 0 ? `${ch}（書くにがて度 ${w}）` : `${ch}（書く：${isM ? "クリア" : "未クリア"}）`;
          } else if (pMode === "reading") {
            cls = "is-single-mode";
            if (rw > 0) {
              cls += " is-read-weak";
              innerExtra = `<span class="weak-badge">🔥${rw}</span>`;
              title = `${ch}（よみにがて ${rw}問）`;
            } else if (isR) {
              cls += " is-read-mastered";
              title = `${ch}（よみ：クリア）`;
            } else {
              title = `${ch}（よみ：未クリア）`;
            }
          } else {
            // tracing
            cls = tb > 0 ? "is-trace-cell" : "is-single-mode";
            if (tb >= 90) cls += " is-trace-s";
            else if (tb >= 75) cls += " is-trace-a";
            else if (tb > 0) cls += " is-trace-try";
            if (tb > 0) innerExtra = `<span class="pokedex-trace-pct">${tb}%</span>`;
            title = tb > 0 ? `${ch}（なぞりベスト ${tb}%）` : `${ch}（なぞり：未挑戦）`;
          }
          if (KQ.state.selectedPokedexChar === ch) cls += " is-selected";
          return `<button type="button" class="pokedex-cell ${cls}" data-pokedex-char="${KQ.escapeHtml(ch)}" title="${KQ.escapeHtml(title)}"><span class="pokedex-cell-char">${KQ.escapeHtml(ch)}</span>${innerExtra}</button>`;
        })
        .join("");

      // モード別詳細パネル
      let detailHtml = "";
      if (KQ.state.selectedPokedexChar) {
        const ch = KQ.state.selectedPokedexChar;
        const related = pack.questions.filter((q) => q.kanji.includes(ch));
        const w = KQ.getKanjiWeaknessScore(ch);
        const rw = readingWeakCountByChar[ch] || 0;
        const isM = mastered.has(ch);
        const isR = readingMastered.has(ch);
        const isT = tracingMastered.has(ch);
        const readSolvedCnt = related.filter((q) => KQ.readingProgress && KQ.readingProgress.solvedIds.has(q.id)).length;
        const traceBest = Math.max(0, Math.round(Number(tracingScores[ch]) || 0));
        const writeChip = isM ? "⭕ クリア済み" : "未クリア";
        const readChip = isR ? `⭕ クリア済み（${readSolvedCnt}/${related.length}問）` : "未クリア";
        const traceChip = isT ? `⭕ クリア済み（ベスト ${traceBest}%）` : (traceBest > 0 ? `挑戦中（ベスト ${traceBest}%）` : "未挑戦");
        const stdStroke = KQ.HW && typeof KQ.HW.getStandardStrokeCount === "function" ? KQ.HW.getStandardStrokeCount(ch) : null;

        let statusDesc = "";
        let headActionsHtml = "";
        let chipsHtml = "";
        let bodySectionHtml = "";
        let titleText = `「${ch}」のクリア記録`;

        if (pMode === "all") {
          titleText = `「${ch}」のクリア記録・単語の例（${related.length}問）`;
          statusDesc = w > 0 ? `🔥 にがて度 ${w}` : isM ? "⭕ 書くクリア済み" : "クリックした漢字の記録";
          headActionsHtml = `<button type="button" class="practice-btn is-trace" data-trace-char="${KQ.escapeHtml(ch)}">✨ なぞり練習する</button>`;
          chipsHtml = `
            <div class="pokedex-detail-modes">
              <span class="pokedex-mode-chip is-write ${isM ? "is-done" : ""}">✍️ 書く：${KQ.escapeHtml(writeChip)}</span>
              <span class="pokedex-mode-chip is-read ${isR ? "is-done" : ""}">📖 よみ：${KQ.escapeHtml(readChip)}</span>
              <span class="pokedex-mode-chip is-trace ${isT ? "is-done" : ""}">✨ なぞり：${KQ.escapeHtml(traceChip)}</span>
            </div>
          `;
          const wordRows = related
            .map((q) => {
              const solved = KQ.progress.solvedIds.has(q.id);
              const readSolved = Boolean(KQ.readingProgress && KQ.readingProgress.solvedIds.has(q.id));
              const maskStr = "？".repeat(Array.from(q.kanji).length);
              const kanjiBox = solved
                ? `<span class="pokedex-word-kanji">${KQ.escapeHtml(q.kanji)}</span>`
                : `<span class="pokedex-word-kanji is-masked" title="クリアすると漢字が表示されます">${maskStr}</span>`;
              const readBadge = readSolved ? `<span class="pokedex-word-read-badge">📖 よみ⭕</span>` : "";
              const sentenceHtml = solved
                ? KQ.escapeHtml(q.before + q.kanji + q.after)
                : `${KQ.escapeHtml(q.before)}<span class="masked-target-inline">${KQ.escapeHtml(q.target)}</span>${KQ.escapeHtml(q.after)}`;
              return `
                <li class="pokedex-word-item">
                  <div class="pokedex-word-main">
                    ${kanjiBox}
                    <div class="pokedex-word-text">
                      <div class="pokedex-word-reading">${KQ.escapeHtml(q.reading)}${solved ? "" : "（未クリア）"}${readBadge}</div>
                      <div class="pokedex-word-sentence">${sentenceHtml}</div>
                    </div>
                  </div>
                  <button type="button" class="practice-btn" data-practice-id="${q.id}">✍️ 漢字を練習する</button>
                </li>
              `;
            })
            .join("");
          bodySectionHtml = `<ul class="pokedex-word-list">${wordRows}</ul>`;
        } else if (pMode === "write") {
          titleText = `「${ch}」の書く記録・単語の例（${related.length}問）`;
          statusDesc = w > 0 ? `🔥 にがて度 ${w}` : isM ? "⭕ 書くクリア済み" : "まだクリアしていないよ";
          chipsHtml = `
            <div class="pokedex-detail-modes">
              <span class="pokedex-mode-chip is-write ${isM ? "is-done" : ""}">✍️ 書く：${KQ.escapeHtml(writeChip)}</span>
            </div>
          `;
          const wordRows = related
            .map((q) => {
              const solved = KQ.progress.solvedIds.has(q.id);
              const maskStr = "？".repeat(Array.from(q.kanji).length);
              const kanjiBox = solved
                ? `<span class="pokedex-word-kanji">${KQ.escapeHtml(q.kanji)}</span>`
                : `<span class="pokedex-word-kanji is-masked" title="クリアすると漢字が表示されます">${maskStr}</span>`;
              const sentenceHtml = solved
                ? KQ.escapeHtml(q.before + q.kanji + q.after)
                : `${KQ.escapeHtml(q.before)}<span class="masked-target-inline">${KQ.escapeHtml(q.target)}</span>${KQ.escapeHtml(q.after)}`;
              return `
                <li class="pokedex-word-item">
                  <div class="pokedex-word-main">
                    ${kanjiBox}
                    <div class="pokedex-word-text">
                      <div class="pokedex-word-reading">${KQ.escapeHtml(q.reading)}${solved ? "" : "（未クリア）"}</div>
                      <div class="pokedex-word-sentence">${sentenceHtml}</div>
                    </div>
                  </div>
                  <button type="button" class="practice-btn" data-practice-id="${q.id}">✍️ 漢字を練習する</button>
                </li>
              `;
            })
            .join("");
          bodySectionHtml = `<ul class="pokedex-word-list">${wordRows}</ul>`;
        } else if (pMode === "reading") {
          titleText = `「${ch}」のよみ記録（${related.length}問）`;
          statusDesc = rw > 0 ? `🔥 よみにがて ${rw}問` : isR ? "⭕ よみクリア済み" : "まだクリアしていないよ";
          chipsHtml = `
            <div class="pokedex-detail-modes">
              <span class="pokedex-mode-chip is-read ${isR ? "is-done" : ""}">📖 よみ：${KQ.escapeHtml(readChip)}</span>
            </div>
          `;
          const wordRows = related
            .map((q) => {
              const readSolved = Boolean(KQ.readingProgress && KQ.readingProgress.solvedIds.has(q.id));
              const readWeak = Boolean(KQ.readingProgress && KQ.readingProgress.reviewIds.has(q.id));
              const statusTxt = readSolved
                ? `${KQ.escapeHtml(q.reading)} <span class="pokedex-word-read-badge">⭕ クリア</span>`
                : readWeak
                  ? `<span class="pokedex-word-read-weak">🔥 にがて</span>`
                  : KQ.escapeHtml(KQ.formatForGrade("まだクリアしていないよ"));
              const sentenceHtml = `${KQ.escapeHtml(q.before)}<span class="masked-target-inline">${KQ.escapeHtml(q.kanji)}</span>${KQ.escapeHtml(q.after)}`;
              return `
                <li class="pokedex-word-item">
                  <div class="pokedex-word-main">
                    <span class="pokedex-word-kanji is-read-box">${KQ.escapeHtml(q.kanji)}</span>
                    <div class="pokedex-word-text">
                      <div class="pokedex-word-reading">${statusTxt}</div>
                      <div class="pokedex-word-sentence">${sentenceHtml}</div>
                    </div>
                  </div>
                  <button type="button" class="practice-btn is-read" data-practice-reading-id="${q.id}">📖 よみを練習する</button>
                </li>
              `;
            })
            .join("");
          bodySectionHtml = `<ul class="pokedex-word-list">${wordRows}</ul>`;
        } else {
          // tracing
          const stTxt = stdStroke !== null ? KQ.formatForGrade(`・${stdStroke}{画|かく}`) : "";
          titleText = `「${ch}」のなぞり記録${stTxt}`;
          statusDesc = isT ? `⭕ ベスト ${traceBest}%（クリア！）` : (traceBest > 0 ? `ベスト ${traceBest}%（75%以上でクリア）` : "まだなぞっていないよ");
          headActionsHtml = `<button type="button" class="practice-btn is-trace" data-trace-char="${KQ.escapeHtml(ch)}">✨ なぞり練習する</button>`;
          chipsHtml = `
            <div class="pokedex-detail-modes">
              <span class="pokedex-mode-chip is-trace ${isT ? "is-done" : ""}">✨ なぞり：${KQ.escapeHtml(traceChip)}</span>
            </div>
          `;
          const recentTraces = KQ.hwLog.history
            .filter((e) => e && e.source === "tracing" && e.kanji === ch && Array.isArray(e.chars) && e.chars.length > 0)
            .slice(0, 2);
          if (recentTraces.length > 0) {
            bodySectionHtml = `
              <div class="pokedex-trace-history">
                <p class="hw-expand-note">${KQ.escapeHtml(KQ.formatForGrade("さいきんなぞった{字|じ}（クリックで{拡大|かくだい}）"))}</p>
                <div class="hw-expand-grid">
                  ${recentTraces.map((entry) => {
                    const meta = KQ.getOutcomeBadgeMeta(entry);
                    return `
                      <div class="hw-history-mini-card">
                        <div class="hw-history-mini-head">
                          <div class="hw-history-mini-meta">
                            <span class="mistake-date-pill">${KQ.escapeHtml(entry.createdAt || "")}</span>
                            <span class="mistake-outcome-pill ${meta.cls}">${KQ.escapeHtml(meta.label)}</span>
                          </div>
                        </div>
                        ${KQ.buildMistakeCompareHtml(entry, false, { zoomable: true })}
                      </div>
                    `;
                  }).join("")}
                </div>
              </div>
            `;
          } else {
            bodySectionHtml = `<p class="pokedex-trace-empty">${KQ.escapeHtml(KQ.formatForGrade("まだ なぞった{記録|きろく}はありません。「なぞり練習する」からかいてみてね！"))}</p>`;
          }
        }

        detailHtml = `
          <div class="pokedex-detail is-mode-${pMode}">
            <div class="pokedex-detail-head">
              <div class="pokedex-detail-hero">
                <div class="pokedex-detail-box"><span class="pokedex-detail-char">${KQ.escapeHtml(ch)}</span></div>
                <div class="pokedex-detail-meta">
                  <div class="pokedex-detail-title">${KQ.escapeHtml(titleText)}</div>
                  <div class="pokedex-detail-sub">${KQ.escapeHtml(statusDesc)}</div>
                </div>
              </div>
              <div class="pokedex-detail-head-actions">
                ${headActionsHtml}
                <button type="button" class="icon-btn pokedex-detail-close-btn">✕ とじる</button>
              </div>
            </div>
            ${chipsHtml}
            ${bodySectionHtml}
          </div>
        `;
      }

      // モード別サマリー・ソート・凡例
      let summaryPillsHtml = "";
      let legendHtml = "";
      let sortGroupHtml = "";
      if (pMode === "all") {
        summaryPillsHtml = `
          <span class="pokedex-sum-pill is-write">✍️ 書く <strong>${mastered.size}</strong>/${pack.kanjiList.length}</span>
          <span class="pokedex-sum-pill is-read">📖 よみ <strong>${readingMastered.size}</strong>/${pack.kanjiList.length}</span>
          <span class="pokedex-sum-pill is-trace">✨ なぞり <strong>${tracingMastered.size}</strong>/${pack.kanjiList.length}</span>
        `;
        legendHtml = `
          <span class="legend-chip is-mastered">3つクリア</span>
          <span class="legend-chip is-weak-1">🔥1 注意</span>
          <span class="legend-chip is-weak-2">🔥2 にがて</span>
          <span class="legend-chip is-weak-3">🔥3+ 超にがて</span>
          <span class="legend-dot-key"><i class="pm-dot is-write is-done"></i>書く <i class="pm-dot is-read is-done"></i>よみ <i class="pm-dot is-trace is-done"></i>なぞり</span>
        `;
        sortGroupHtml = `
          <button type="button" class="sort-pill-btn ${KQ.state.pokedexSort === "order" ? "is-active" : ""}" data-pokedex-sort="order">あいうえお順</button>
          <button type="button" class="sort-pill-btn ${KQ.state.pokedexSort === "weak" ? "is-active" : ""}" data-pokedex-sort="weak">🔥 にがて順</button>
        `;
      } else if (pMode === "write") {
        summaryPillsHtml = `<span class="pokedex-sum-pill is-write">✍️ 書く <strong>${mastered.size}</strong>/${pack.kanjiList.length}</span>`;
        legendHtml = `
          <span class="legend-chip is-mastered">書くクリア</span>
          <span class="legend-chip is-weak-1">🔥1 注意</span>
          <span class="legend-chip is-weak-2">🔥2 にがて</span>
          <span class="legend-chip is-weak-3">🔥3+ 超にがて</span>
        `;
        sortGroupHtml = `
          <button type="button" class="sort-pill-btn ${KQ.state.pokedexSort === "order" ? "is-active" : ""}" data-pokedex-sort="order">あいうえお順</button>
          <button type="button" class="sort-pill-btn ${KQ.state.pokedexSort === "weak" ? "is-active" : ""}" data-pokedex-sort="weak">🔥 にがて順</button>
        `;
      } else if (pMode === "reading") {
        summaryPillsHtml = `<span class="pokedex-sum-pill is-read">📖 よみ <strong>${readingMastered.size}</strong>/${pack.kanjiList.length}</span>`;
        legendHtml = `
          <span class="legend-chip is-read-mastered">よみクリア</span>
          <span class="legend-chip is-read-weak">🔥 よみにがて</span>
        `;
        sortGroupHtml = `
          <button type="button" class="sort-pill-btn ${KQ.state.pokedexSort === "order" ? "is-active" : ""}" data-pokedex-sort="order">あいうえお順</button>
          <button type="button" class="sort-pill-btn ${KQ.state.pokedexSort === "weak" ? "is-active" : ""}" data-pokedex-sort="weak">🔥 にがて順</button>
        `;
      } else {
        summaryPillsHtml = `<span class="pokedex-sum-pill is-trace">✨ なぞり <strong>${tracingMastered.size}</strong>/${pack.kanjiList.length}</span>`;
        legendHtml = `
          <span class="legend-chip is-trace-s">S（90%+）</span>
          <span class="legend-chip is-trace-a">A（75%+）</span>
          <span class="legend-chip is-trace-try">ちょうせん中（1〜74%）</span>
        `;
        sortGroupHtml = `
          <button type="button" class="sort-pill-btn ${KQ.state.pokedexSort === "order" ? "is-active" : ""}" data-pokedex-sort="order">あいうえお順</button>
          <button type="button" class="sort-pill-btn ${KQ.state.pokedexSort === "score" ? "is-active" : ""}" data-pokedex-sort="score">🏆 スコア順</button>
        `;
      }

      const modeTabsHtml = `
        <div class="pokedex-mode-tabs" role="tablist" aria-label="図鑑のモード切替">
          <button type="button" class="pokedex-mode-tab is-write ${pMode === "write" ? "is-active" : ""}" data-pokedex-mode="write" role="tab" aria-selected="${pMode === "write"}">${KQ.escapeHtml(KQ.formatForGrade("✍️ {書|か}く"))}</button>
          <button type="button" class="pokedex-mode-tab is-read ${pMode === "reading" ? "is-active" : ""}" data-pokedex-mode="reading" role="tab" aria-selected="${pMode === "reading"}">${KQ.escapeHtml(KQ.formatForGrade("📖 よみ"))}</button>
          <button type="button" class="pokedex-mode-tab is-trace ${pMode === "tracing" ? "is-active" : ""}" data-pokedex-mode="tracing" role="tab" aria-selected="${pMode === "tracing"}">${KQ.escapeHtml(KQ.formatForGrade("✨ なぞり"))}</button>
          <button type="button" class="pokedex-mode-tab is-all ${pMode === "all" ? "is-active" : ""}" data-pokedex-mode="all" role="tab" aria-selected="${pMode === "all"}">${KQ.escapeHtml(KQ.formatForGrade("📚 すべて"))}</button>
        </div>
      `;

      KQ.el.modalBody.innerHTML = `
        ${modeTabsHtml}
        <div class="pokedex-toolbar">
          <div class="pokedex-summary-pills">${summaryPillsHtml}</div>
          <div class="pokedex-sort-group" role="group" aria-label="並べ替え">${sortGroupHtml}</div>
        </div>
        <div class="pokedex-legend">${legendHtml}</div>
        ${detailHtml}
        <div class="pokedex-grid">${cells}</div>
      `;

      KQ.el.modalBody.querySelectorAll("[data-pokedex-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const nextMode = btn.dataset.pokedexMode || "all";
          if (KQ.state.pokedexMode === nextMode) return;
          KQ.state.pokedexMode = nextMode;
          if (nextMode !== "tracing" && KQ.state.pokedexSort === "score") {
            KQ.state.pokedexSort = "order";
          } else if (nextMode === "tracing" && KQ.state.pokedexSort === "weak") {
            KQ.state.pokedexSort = "score";
          }
          KQ.sfx.click();
          renderModal();
        });
      });

      KQ.el.modalBody.querySelectorAll("[data-pokedex-sort]").forEach((btn) => {
        btn.addEventListener("click", () => {
          KQ.state.pokedexSort = btn.dataset.pokedexSort;
          KQ.sfx.click();
          renderModal();
        });
      });

      KQ.el.modalBody.querySelectorAll("[data-pokedex-char]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ch = btn.dataset.pokedexChar;
          const willOpen = KQ.state.selectedPokedexChar !== ch;
          KQ.state.selectedPokedexChar = willOpen ? ch : null;
          if (willOpen) KQ.sfx.modalOpen();
          else KQ.sfx.modalClose();
          renderModal();
          if (KQ.state.selectedPokedexChar) {
            KQ.el.modalBody.scrollTo({ top: 0, behavior: "smooth" });
          }
        });
      });

      const closeDetailBtn = KQ.el.modalBody.querySelector(".pokedex-detail-close-btn");
      if (closeDetailBtn) {
        closeDetailBtn.addEventListener("click", () => {
          KQ.state.selectedPokedexChar = null;
          KQ.sfx.modalClose();
          renderModal();
        });
      }

      KQ.el.modalBody.querySelectorAll("[data-practice-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          KQ.practiceSingleQuestion(btn.dataset.practiceId);
        });
      });

      KQ.el.modalBody.querySelectorAll("[data-practice-reading-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const q = KQ.QUESTION_MAP.get(btn.dataset.practiceReadingId);
          if (!q) return;
          closeManageModal({ silent: true });
          if (typeof KQ.startReadingQuiz === "function") {
            KQ.startReadingQuiz([q], KQ.formatForGrade("📖 ピンポイント{練習|れんしゅう}"), { isPractice: true });
          }
        });
      });

      KQ.el.modalBody.querySelectorAll("[data-trace-char]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const ch = btn.dataset.traceChar;
          closeManageModal({ silent: true });
          if (ch && typeof KQ.startTracingMode === "function") KQ.startTracingMode("pick", ch);
        });
      });

      KQ.el.modalBody.querySelectorAll("[data-zoom-hw-id]").forEach((btn) => {
        btn.addEventListener("click", () => openHwZoomModal(btn.dataset.zoomHwId));
      });
      return;
    }

    const idSet =
      KQ.state.activeModalTab === "unlearned"
        ? KQ.progress.unlearnedIds
        : KQ.state.activeModalTab === "review"
          ? KQ.progress.reviewIds
          : KQ.progress.solvedIds;

    const items = Array.from(idSet)
      .filter((id) => activeIds.has(id))
      .map((id) => KQ.QUESTION_MAP.get(id))
      .filter(Boolean);

    // 「にがて」タブはにがて度が高い順に並べる
    if (KQ.state.activeModalTab === "review") {
      items.sort((a, b) => KQ.getQuestionWeaknessScore(b) - KQ.getQuestionWeaknessScore(a));
    }

    if (items.length === 0) {
      const emptyMsg =
        KQ.state.activeModalTab === "unlearned"
          ? "「まだ習っていないかも」に登録された問題はありません。"
          : KQ.state.activeModalTab === "review"
            ? "「にがて」に登録された問題はありません。"
            : "まだクリア済みの問題はありません。さっそく挑戦してみよう！";
      KQ.el.modalBody.innerHTML = `<p class="modal-empty">${emptyMsg}</p>`;
      return;
    }

    const ul = document.createElement("ul");
    ul.className = "manage-list";

    items.forEach((q) => {
      const li = document.createElement("li");
      li.className = "manage-item";
      const solved = KQ.progress.solvedIds.has(q.id);
      const weakScore = KQ.state.activeModalTab === "review" ? KQ.getQuestionWeaknessScore(q) : 0;
      const weakPill = weakScore > 0 ? `<span class="weak-level-pill">🔥 にがて度 ${weakScore}</span>` : "";
      const maskStr = "？".repeat(Array.from(q.kanji).length);
      const pillHtml = solved
        ? `<span class="result-kanji-pill">${KQ.escapeHtml(q.kanji)}</span>`
        : `<span class="result-kanji-pill is-masked" title="クリアすると漢字が表示されます">${maskStr}</span>`;
      const sentenceHtml = solved
        ? KQ.escapeHtml(q.before + q.kanji + q.after)
        : `${KQ.escapeHtml(q.before)}<span class="masked-target-inline">${KQ.escapeHtml(q.target)}</span>${KQ.escapeHtml(q.after)}`;
      // クリアずみ・にがてタブでは直近4件の手書き履歴を「クリック時のみ展開」表示＆クリックで拡大・1件削除可能
      const recentHwList =
        KQ.state.activeModalTab === "review" || KQ.state.activeModalTab === "solved"
          ? KQ.getRecentHandwritingForQuestion(q.id, KQ.HW_INLINE_HISTORY_LIMIT)
          : [];
      const toggleKey = `${KQ.state.activeModalTab}:${q.id}`;
      const isExpanded = recentHwList.length > 0 && KQ.state.expandedHwHistoryKeys.has(toggleKey);
      const toggleBtnHtml =
        recentHwList.length > 0
          ? `<button type="button" class="hw-expand-toggle-btn ${isExpanded ? "is-open" : ""}" data-toggle-hw-key="${KQ.escapeHtml(toggleKey)}" aria-expanded="${isExpanded}">${KQ.escapeHtml(
              isExpanded
                ? KQ.formatForGrade("✍️ {書|か}いた{字|じ}をとじる ▲")
                : KQ.formatForGrade(`✍️ {書|か}いた{字|じ}を{見|み}る（${recentHwList.length}{件|けん}）▼`)
            )}</button>`
          : "";
      const expandedHistoryHtml = isExpanded
        ? `
          <div class="hw-expand-panel">
            <p class="hw-expand-note">${KQ.escapeHtml(KQ.formatForGrade(`さいきん{書|か}いた{字|じ}（{直近|ちょっきん}${recentHwList.length}{件|けん}・{画像|がぞう}をクリックで{拡大|かくだい}）`))}</p>
            <div class="hw-expand-grid">
              ${recentHwList.map((entry) => {
                const meta = KQ.getOutcomeBadgeMeta(entry);
                const isProt = Boolean(entry.protected);
                const protMiniLabel = isProt ? KQ.formatForGrade("🔒 {保護中|ほごちゅう}") : KQ.formatForGrade("📌 {保護|ほご}");
                return `
                  <div class="hw-history-mini-card${isProt ? " is-protected" : ""}">
                    <div class="hw-history-mini-head">
                      <div class="hw-history-mini-meta">
                        <span class="mistake-date-pill">${KQ.escapeHtml(entry.createdAt || "")}</span>
                        <span class="mistake-outcome-pill ${meta.cls}">${KQ.escapeHtml(meta.label)}</span>
                      </div>
                      <div class="hw-history-mini-actions">
                        <button type="button" class="hw-protect-btn is-mini ${isProt ? "is-protected" : ""}" data-protect-hw-id="${KQ.escapeHtml(entry.id)}" aria-pressed="${isProt}">${KQ.escapeHtml(protMiniLabel)}</button>
                        <button type="button" class="hw-delete-btn is-mini ${isProt ? "is-locked" : ""}" data-delete-hw-id="${KQ.escapeHtml(entry.id)}">🗑️ けす</button>
                      </div>
                    </div>
                    ${KQ.buildMistakeCompareHtml(entry, false, { zoomable: true })}
                  </div>
                `;
              }).join("")}
            </div>
          </div>
        `
        : "";
      li.innerHTML = `
        <div class="result-item-left">
          ${pillHtml}
          <div class="result-item-text">
            <div class="result-item-reading">${KQ.escapeHtml(q.reading)}${weakPill}</div>
            <div class="result-item-sentence">${sentenceHtml}</div>
          </div>
        </div>
        <div class="manage-item-actions">
          ${toggleBtnHtml}
          <button type="button" class="practice-btn" data-practice-id="${q.id}">✍️ 漢字を練習する</button>
          <button type="button" class="restore-btn" data-restore-id="${q.id}">出題に戻す</button>
        </div>
        ${expandedHistoryHtml}
      `;
      ul.appendChild(li);
    });

    KQ.el.modalBody.innerHTML = "";
    KQ.el.modalBody.appendChild(ul);

    KQ.el.modalBody.querySelectorAll("[data-toggle-hw-key]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.toggleHwKey;
        if (!key) return;
        const willOpen = !KQ.state.expandedHwHistoryKeys.has(key);
        if (willOpen) {
          KQ.state.expandedHwHistoryKeys.add(key);
          KQ.sfx.modalOpen();
        } else {
          KQ.state.expandedHwHistoryKeys.delete(key);
          KQ.sfx.modalClose();
        }
        renderModal();
      });
    });

    KQ.el.modalBody.querySelectorAll("[data-zoom-hw-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openHwZoomModal(btn.dataset.zoomHwId);
      });
    });

    KQ.el.modalBody.querySelectorAll("[data-protect-hw-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        KQ.toggleHandwritingProtected(btn.dataset.protectHwId);
      });
    });

    KQ.el.modalBody.querySelectorAll("[data-delete-hw-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        KQ.confirmAndDeleteHandwritingEntry(btn.dataset.deleteHwId);
      });
    });

    KQ.el.modalBody.querySelectorAll("[data-practice-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        KQ.practiceSingleQuestion(btn.dataset.practiceId);
      });
    });

    KQ.el.modalBody.querySelectorAll("[data-restore-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        KQ.setQuestionStatus(btn.dataset.restoreId, "unseen");
        KQ.sfx.click();
        renderModal();
        KQ.updateStartDashboard();
      });
    });
  }

  Object.assign(KQ, {
    openZoomModal,
    updateZoomWeakButton,
    closeZoomModal,
    updateHwZoomProtectAndDeleteUI,
    openHwZoomModal,
    closeHwZoomModal,
    openHwClearChoiceModal,
    closeHwClearChoiceModal,
    renderChangelogList,
    openChangelogModal,
    closeChangelogModal,
    openManageModal,
    closeManageModal,
    getStudyCourseMeta,
    getHourPeriodClass,
    getHourPeriodLabel,
    renderAnalyticsView,
    renderModal
  });
})(window.KQ);
