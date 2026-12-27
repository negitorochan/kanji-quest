// 漢字クエスト 効果音（se01〜se08）・紙の筆記音・5段階音量調整・紙吹雪エフェクト
(function (KQ) {
  "use strict";

  function clampVolumeLevel(val) {
    const n = Math.round(Number(val));
    if (!Number.isFinite(n)) return KQ.VOLUME_LEVEL_DEFAULT;
    return Math.max(KQ.VOLUME_LEVEL_MIN, Math.min(KQ.VOLUME_LEVEL_MAX, n));
  }

  function getVolumeScale(level) {
    const lv = clampVolumeLevel(level);
    return KQ.VOLUME_LEVEL_SCALES[lv - 1] || 1.0;
  }

  function syncVolumeSliderUI(target, enabled, level) {
    const lv = clampVolumeLevel(level);
    const pct = ((lv - KQ.VOLUME_LEVEL_MIN) / (KQ.VOLUME_LEVEL_MAX - KQ.VOLUME_LEVEL_MIN)) * 100;
    const row = target === "sfx" ? KQ.el.sfxVolumeRow : KQ.el.pencilVolumeRow;
    const slider = target === "sfx" ? KQ.el.sfxVolumeSlider : KQ.el.pencilVolumeSlider;
    const fill = target === "sfx" ? KQ.el.sfxVolumeFill : KQ.el.pencilVolumeFill;
    const thumb = target === "sfx" ? KQ.el.sfxVolumeThumb : KQ.el.pencilVolumeThumb;
    const label = target === "sfx" ? KQ.el.sfxVolumeLabel : KQ.el.pencilVolumeLabel;
    if (row) row.classList.toggle("is-disabled", !enabled);
    if (slider) {
      slider.setAttribute("aria-valuenow", String(lv));
      slider.setAttribute("aria-disabled", String(!enabled));
      slider.setAttribute("tabindex", enabled ? "0" : "-1");
    }
    if (fill) fill.style.width = `${pct}%`;
    if (thumb) thumb.style.left = `${pct}%`;
    if (label) label.textContent = `${lv} / ${KQ.VOLUME_LEVEL_MAX}`;
    if (KQ.el.volumeStepDots) {
      KQ.el.volumeStepDots.forEach((dot) => {
        if (dot.dataset.volTarget === target) {
          const step = Number(dot.dataset.step);
          dot.classList.toggle("is-passed", step <= lv);
          dot.classList.toggle("is-current", step === lv);
          dot.disabled = !enabled;
        }
      });
    }
  }

  // 設定画面内の効果音・筆（筆記音）スイッチおよび5段階ボリュームスライダー表示を同期
  function syncSoundUI() {
    const sfxOn = Boolean(KQ.state.soundEnabled);
    if (KQ.el.soundToggle) {
      KQ.el.soundToggle.classList.toggle("is-on", sfxOn);
      KQ.el.soundToggle.setAttribute("aria-checked", String(sfxOn));
      KQ.el.soundToggle.setAttribute("aria-pressed", String(sfxOn));
    }
    if (KQ.el.soundIcon) KQ.el.soundIcon.textContent = sfxOn ? "🔊" : "🔇";
    if (KQ.el.soundStateTitle) {
      KQ.el.soundStateTitle.textContent = KQ.formatForGrade(sfxOn ? "{効果音|こうかおん} ON" : "{効果音|こうかおん} OFF");
    }
    if (KQ.el.soundToggleLabel) KQ.el.soundToggleLabel.textContent = sfxOn ? "ON" : "OFF";
    syncVolumeSliderUI("sfx", sfxOn, KQ.state.sfxVolumeLevel);

    const pencilOn = Boolean(KQ.state.pencilSoundEnabled);
    const isBrush = KQ.state.penStyle === "brush";
    const eff = KQ.state.penEffect || "none";
    if (KQ.el.pencilSoundToggle) {
      KQ.el.pencilSoundToggle.classList.toggle("is-on", pencilOn);
      KQ.el.pencilSoundToggle.setAttribute("aria-checked", String(pencilOn));
      KQ.el.pencilSoundToggle.setAttribute("aria-pressed", String(pencilOn));
    }
    let iconChar = "✏️";
    let titleTpl = pencilOn ? "ペンの{音|おと} ON" : "ペンの{音|おと} OFF";
    if (eff === "spark") {
      iconChar = "⚡";
      titleTpl = pencilOn ? "{火花|ひばな}の{音|おと} ON" : "{火花|ひばな}の{音|おと} OFF";
    } else if (eff === "sparkle") {
      iconChar = "✨";
      titleTpl = pencilOn ? "キラキラの{音|おと} ON" : "キラキラの{音|おと} OFF";
    } else if (eff === "fire") {
      iconChar = "🔥";
      titleTpl = pencilOn ? "{燃|も}える{音|おと} ON" : "{燃|も}える{音|おと} OFF";
    } else if (eff === "ice") {
      iconChar = "❄️";
      titleTpl = pencilOn ? "{氷|こおり}の{音|おと} ON" : "{氷|こおり}の{音|おと} OFF";
    } else if (eff === "butterfly") {
      iconChar = "🦋";
      titleTpl = pencilOn ? "{蝶|ちょう}の{音|おと} ON" : "{蝶|ちょう}の{音|おと} OFF";
    } else if (eff === "gun") {
      iconChar = "🔫";
      titleTpl = pencilOn ? "マシンガンの{音|おと} ON" : "マシンガンの{音|おと} OFF";
    } else if (eff === "smoke") {
      iconChar = "💨";
      titleTpl = pencilOn ? "{煙|けむり}の{音|おと} ON" : "{煙|けむり}の{音|おと} OFF";
    } else if (isBrush) {
      iconChar = "🖌️";
      titleTpl = pencilOn ? "{筆|ふで}の{音|おと} ON" : "{筆|ふで}の{音|おと} OFF";
    }
    if (KQ.el.pencilSoundIcon) KQ.el.pencilSoundIcon.textContent = pencilOn ? iconChar : "🔇";
    if (KQ.el.pencilSoundStateTitle) {
      KQ.el.pencilSoundStateTitle.textContent = KQ.formatForGrade(titleTpl);
    }
    if (KQ.el.pencilSoundToggleLabel) KQ.el.pencilSoundToggleLabel.textContent = pencilOn ? "ON" : "OFF";
    syncVolumeSliderUI("pencil", pencilOn, KQ.state.pencilVolumeLevel);
    syncHomePenDockUI();
  }

  // ホーム画面下部の「筆設定メニュー（4項目）」現在値バッジを同期
  function syncHomePenDockUI() {
    if (KQ.el.dockMetaFont && Array.isArray(KQ.KANJI_FONTS)) {
      const f = KQ.KANJI_FONTS.find((item) => item.id === KQ.state.kanjiFontId) || KQ.KANJI_FONTS[0];
      const rawName = String(f.name || "").replace(/^[^\s]+\s+/, "").replace(/（.*）$/, "");
      KQ.el.dockMetaFont.textContent = KQ.formatForGrade(rawName);
    }
    if (KQ.el.dockMetaPen) {
      const styleTpl = KQ.state.penStyle === "brush" ? "{筆|ふで}" : "ペン";
      const colorOpt = (KQ.PEN_COLOR_OPTIONS || []).find((o) => o.id === KQ.state.penColor);
      const colorTpl = colorOpt ? `・${colorOpt.shortTpl}` : "";
      KQ.el.dockMetaPen.textContent = KQ.formatForGrade(`${styleTpl}${colorTpl}`);
    }
    if (KQ.el.dockMetaEffect && Array.isArray(KQ.PEN_EFFECT_OPTIONS)) {
      const ef = KQ.PEN_EFFECT_OPTIONS.find((item) => item.id === KQ.state.penEffect) || KQ.PEN_EFFECT_OPTIONS[0];
      KQ.el.dockMetaEffect.textContent = KQ.formatForGrade(ef.shortTpl);
    }
    if (KQ.el.dockMetaSound) {
      const anyOn = Boolean(KQ.state.soundEnabled || KQ.state.pencilSoundEnabled);
      KQ.el.dockMetaSound.textContent = anyOn ? "ON" : "OFF";
    }
  }

  // 設定画面内の「ペン／筆」選択カードと音声カード見出しを同期
  function syncPenStyleUI() {
    const style = KQ.state.penStyle === "brush" ? "brush" : "pen";
    if (KQ.el.penStyleButtons) {
      KQ.el.penStyleButtons.forEach((btn) => {
        const active = btn.dataset.penStyle === style;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-checked", String(active));
      });
    }
    syncSoundUI();
  }

  function setPenStyle(nextStyle, opts) {
    const normalized = nextStyle === "brush" ? "brush" : "pen";
    KQ.state.penStyle = normalized;
    try {
      window.localStorage.setItem(KQ.PEN_STYLE_STORAGE_KEY, normalized);
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
    pencilSfx.stop();
    if (Array.isArray(KQ.state.hwPads)) {
      KQ.state.hwPads.forEach((p) => {
        if (p && typeof p.setPenStyle === "function") p.setPenStyle(normalized);
      });
    }
    if (typeof KQ.syncTracingPadBrushSettings === "function") KQ.syncTracingPadBrushSettings();
    syncPenStyleUI();
    if (!(opts && opts.silent)) {
      if (KQ.state.pencilSoundEnabled && KQ.state.penEffect === "none") pencilSfx.preview();
      else if (KQ.state.soundEnabled) sfx.click();
    }
  }

  // 設定画面内の「筆の色（基本7色＋虹色）」スウォッチと筆タイプSVGプレビュー色を同期
  function syncPenColorUI() {
    const colorId = typeof KQ.normalizePenColor === "function" ? KQ.normalizePenColor(KQ.state.penColor) : (KQ.state.penColor || "ink");
    const colorOpt = (KQ.PEN_COLOR_OPTIONS || []).find((o) => o.id === colorId) || null;
    if (KQ.el.penColorButtons) {
      KQ.el.penColorButtons.forEach((btn) => {
        const active = btn.dataset.penColor === colorId;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-checked", String(active));
      });
    }
    const isRainbow = Boolean(colorOpt && colorOpt.isRainbow);
    const penStroke = isRainbow ? "url(#pen-preview-rainbow-grad)" : ((colorOpt && colorOpt.penColor) || "#182032");
    const brushFill = isRainbow ? "url(#brush-preview-rainbow-grad)" : ((colorOpt && colorOpt.brushColor) || "#141821");
    if (typeof document !== "undefined" && typeof document.querySelectorAll === "function") {
      document.querySelectorAll(".pen-preview-stroke").forEach((node) => {
        node.setAttribute("stroke", penStroke);
      });
      document.querySelectorAll(".brush-preview-fill").forEach((node) => {
        node.setAttribute("fill", brushFill);
      });
    }
    syncHomePenDockUI();
  }

  function setPenColor(nextColor, opts) {
    const normalized = typeof KQ.normalizePenColor === "function" ? KQ.normalizePenColor(nextColor) : "ink";
    KQ.state.penColor = normalized;
    try {
      window.localStorage.setItem(KQ.PEN_COLOR_STORAGE_KEY, normalized);
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
    if (Array.isArray(KQ.state.hwPads)) {
      KQ.state.hwPads.forEach((p) => {
        if (p && typeof p.setPenColor === "function") p.setPenColor(normalized);
      });
    }
    if (typeof KQ.syncTracingPadBrushSettings === "function") KQ.syncTracingPadBrushSettings();
    syncPenColorUI();
    if (!(opts && opts.silent) && KQ.state.soundEnabled) {
      sfx.click();
    }
  }

  // 設定画面内の「筆エフェクト（8択）」選択カードと優先音源表示を同期
  function syncPenEffectUI() {
    const effect = typeof KQ.normalizePenEffect === "function" ? KQ.normalizePenEffect(KQ.state.penEffect) : "none";
    if (KQ.el.penEffectButtons) {
      KQ.el.penEffectButtons.forEach((btn) => {
        const active = btn.dataset.penEffect === effect;
        btn.classList.toggle("is-selected", active);
        btn.setAttribute("aria-checked", String(active));
      });
    }
    syncSoundUI();
  }

  function setPenEffect(nextEffect, opts) {
    const normalized = typeof KQ.normalizePenEffect === "function" ? KQ.normalizePenEffect(nextEffect) : "none";
    KQ.state.penEffect = normalized;
    try {
      window.localStorage.setItem(KQ.PEN_EFFECT_STORAGE_KEY, normalized);
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
    pencilSfx.stop();
    if (Array.isArray(KQ.state.hwPads)) {
      KQ.state.hwPads.forEach((p) => {
        if (p && typeof p.setPenEffect === "function") p.setPenEffect(normalized);
      });
    }
    if (typeof KQ.syncTracingPadBrushSettings === "function") KQ.syncTracingPadBrushSettings();
    syncPenEffectUI();
    if (!(opts && opts.silent)) {
      if (KQ.state.pencilSoundEnabled) pencilSfx.preview();
      else if (KQ.state.soundEnabled) sfx.click();
    }
  }

  function setSfxEnabled(nextOn, opts) {
    KQ.state.soundEnabled = Boolean(nextOn);
    try {
      window.localStorage.setItem(KQ.SOUND_STORAGE_KEY, KQ.state.soundEnabled ? "on" : "off");
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
    syncSoundUI();
    if (!(opts && opts.silent) && KQ.state.soundEnabled) {
      sfx.modalOpen();
    }
  }

  function setSfxVolumeLevel(nextLevel, opts) {
    const lv = clampVolumeLevel(nextLevel);
    KQ.state.sfxVolumeLevel = lv;
    try {
      window.localStorage.setItem(KQ.SFX_VOLUME_STORAGE_KEY, String(lv));
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
    syncSoundUI();
    if (!(opts && opts.silent) && KQ.state.soundEnabled) {
      sfx.click();
    }
  }

  function setPencilSoundEnabled(nextOn, opts) {
    KQ.state.pencilSoundEnabled = Boolean(nextOn);
    try {
      window.localStorage.setItem(KQ.PENCIL_SOUND_STORAGE_KEY, KQ.state.pencilSoundEnabled ? "on" : "off");
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
    if (!KQ.state.pencilSoundEnabled) {
      pencilSfx.stop();
    }
    syncSoundUI();
    if (!(opts && opts.silent)) {
      if (KQ.state.soundEnabled) {
        if (KQ.state.pencilSoundEnabled) sfx.modalOpen();
        else sfx.modalClose();
      } else if (KQ.state.pencilSoundEnabled) {
        pencilSfx.preview();
      }
    }
  }

  function setPencilVolumeLevel(nextLevel, opts) {
    const lv = clampVolumeLevel(nextLevel);
    KQ.state.pencilVolumeLevel = lv;
    try {
      window.localStorage.setItem(KQ.PENCIL_VOLUME_STORAGE_KEY, String(lv));
    } catch (_) {}
    if (typeof KQ.notifyCloudDirty === "function") KQ.notifyCloudDirty("progress");
    syncSoundUI();
    if (!(opts && opts.silent) && KQ.state.pencilSoundEnabled) {
      pencilSfx.preview();
    }
  }

  // ---------- 効果音（Web Audio API・優しい音色の均一ラウドネス設計 se01〜se08 ＋ 紙の筆記音） ----------
  let audioCtx = null;

  const SFX_BASE_GAIN = 0.19; // 柔らかい sine 波基準のピーク音量（triangle 波は倍音ぶん自動で抑制して聴感音量を揃える）

  function getAudioContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    return audioCtx;
  }

  // 波形と周波数ごとの聴感補正（前の丸く優しい音色を保ちつつ、全効果音の体感音量を均一化＋5段階ボリューム反映）
  function calcLoudnessGain(freq, relVolume, type, volumeLevelOverride) {
    const f = Math.max(180, Number(freq) || 520);
    const waveComp = type === "triangle" ? 0.72 : 1.0;
    const freqComp = f < 420 ? 1.15 : f > 880 ? 0.90 : 1.0;
    const rel = typeof relVolume === "number" && relVolume > 0 ? relVolume : 1.0;
    const volScale = getVolumeScale(volumeLevelOverride !== undefined ? volumeLevelOverride : KQ.state.sfxVolumeLevel);
    return Math.min(0.42, SFX_BASE_GAIN * waveComp * freqComp * rel * volScale);
  }

  function scheduleTone(ctx, freq, duration, type, startOffset, relVolume) {
    const lead = 0.008; // 最初の1音目の頭切れを防ぐ微小リードタイム
    const now = ctx.currentTime + lead + (startOffset || 0);
    const dur = Math.max(0.06, duration || 0.09);
    const waveType = type || "sine";
    const peak = calcLoudnessGain(freq, relVolume, waveType);
    const attack = Math.min(0.015, dur * 0.22);
    const endTime = now + dur;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = waveType;
    osc.frequency.setValueAtTime(freq, now);

    // アタック直後から自然に減衰する丸いカーブ（8ビット風にならない柔らかい響き）
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, endTime);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(endTime + 0.02);
  }

  function playTone(freq, duration, type, startOffset, relVolume) {
    if (!KQ.state.soundEnabled) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      try {
        const p = ctx.resume();
        if (p && typeof p.then === "function") {
          p.then(() => scheduleTone(ctx, freq, duration, type, startOffset, relVolume)).catch(() => {});
          return;
        }
      } catch (_) {}
    }
    scheduleTone(ctx, freq, duration, type, startOffset, relVolume);
  }

  // 手書き中の筆記音・エフェクト音リアルタイム合成エンジン（エフェクト選択時はエフェクト音を優先）
  const pencilSfx = (() => {
    let nodes = null;
    let idleTimer = null;
    let flickTimer = null;
    let active = false;
    let lastGain = 0;
    let lastFreq = 2200;
    let lastSparkleAt = 0;
    let lastIceAt = 0;
    let lastGunAt = 0;
    let sparkleNoteIdx = 0;
    const SPARKLE_NOTES = [1047, 1319, 1568, 1976, 2093, 2349, 2637];
    const ICE_NOTES = [2960, 3322, 3729, 4186, 4699];

    function getActiveMode(overrideEffect, overrideStyle) {
      const eff = overrideEffect !== undefined ? overrideEffect : KQ.state.penEffect;
      if (
        eff === "spark" ||
        eff === "sparkle" ||
        eff === "fire" ||
        eff === "ice" ||
        eff === "butterfly" ||
        eff === "gun" ||
        eff === "smoke" ||
        eff === "chalk"
      ) {
        return eff;
      }
      const st = overrideStyle !== undefined ? overrideStyle : KQ.state.penStyle;
      if (st === "chalk" || st === "crayon") return "chalk";
      return st === "brush" ? "brush" : "pen";
    }

    function playIceCrystal(volScale, delaySec) {
      const ctx = getAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        try { ctx.resume(); } catch (_) {}
      }
      try {
        const now = ctx.currentTime + 0.004 + (delaySec || 0);
        const freq = ICE_NOTES[Math.floor(Math.random() * ICE_NOTES.length)];
        const peak = Math.min(0.18, 0.068 * volScale);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0008, now);
        if (typeof gain.gain.exponentialRampToValueAtTime === "function") {
          gain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
        } else if (typeof gain.gain.setValueAtTime === "function") {
          gain.gain.setValueAtTime(peak, now);
        }
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.09);
      } catch (_) {}
    }

    function playGunShot(volScale, delaySec) {
      const ctx = getAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        try { ctx.resume(); } catch (_) {}
      }
      try {
        const now = ctx.currentTime + 0.002 + (delaySec || 0);
        // 低音パンチ（195Hz -> 52Hz）
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(195, now);
        if (typeof osc.frequency.exponentialRampToValueAtTime === "function") {
          osc.frequency.exponentialRampToValueAtTime(52, now + 0.048);
        }
        oscGain.gain.setValueAtTime(0.001, now);
        if (typeof oscGain.exponentialRampToValueAtTime === "function") {
          oscGain.gain.exponentialRampToValueAtTime(Math.min(0.32, 0.22 * volScale), now + 0.004);
          oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.056);
        } else if (typeof oscGain.setValueAtTime === "function") {
          oscGain.gain.setValueAtTime(Math.min(0.32, 0.22 * volScale), now);
        }
        osc.connect(oscGain);
        oscGain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.068);

        // 破裂ノイズ層（ダッ）
        if (typeof ctx.createBuffer === "function" && typeof ctx.createBufferSource === "function" && typeof ctx.createBiquadFilter === "function") {
          const sr = Math.max(22050, Number(ctx.sampleRate) || 44100);
          const nLen = Math.round(sr * 0.055);
          const nBuf = ctx.createBuffer(1, nLen, sr);
          const nData = nBuf.getChannelData(0);
          for (let i = 0; i < nLen; i++) {
            const env = Math.pow(1 - i / nLen, 1.8);
            nData[i] = (Math.random() * 2 - 1) * env;
          }
          const nSrc = ctx.createBufferSource();
          nSrc.buffer = nBuf;
          const nBp = ctx.createBiquadFilter();
          nBp.type = "bandpass";
          nBp.frequency.setValueAtTime(1600, now);
          if (nBp.Q && typeof nBp.Q.setValueAtTime === "function") nBp.Q.setValueAtTime(0.9, now);
          const nGain = ctx.createGain();
          nGain.gain.setValueAtTime(Math.min(0.32, 0.19 * volScale), now);
          nSrc.connect(nBp);
          nBp.connect(nGain);
          nGain.connect(ctx.destination);
          nSrc.start(now);
          if (typeof nSrc.stop === "function") nSrc.stop(now + 0.06);
        }
      } catch (_) {}
    }

    function playSparkleChime(volScale, noteFreq, duration, delaySec) {
      const ctx = getAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        try { ctx.resume(); } catch (_) {}
      }
      try {
        const now = ctx.currentTime + 0.005 + (delaySec || 0);
        const dur = Math.max(0.10, duration || 0.20);
        const peak = Math.min(0.24, 0.095 * volScale);
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(noteFreq, now);
        gain.gain.setValueAtTime(0.0008, now);
        gain.gain.exponentialRampToValueAtTime(peak, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (_) {}
    }

    function setParamSmooth(param, val, now, tc) {
      if (!param) return;
      if (typeof param.setTargetAtTime === "function") {
        param.setTargetAtTime(val, now, tc);
      } else if (typeof param.setValueAtTime === "function") {
        param.setValueAtTime(val, now);
      }
    }

    function ensureNodes(ctx) {
      if (nodes && nodes.ctx === ctx) return nodes;
      if (
        !ctx ||
        typeof ctx.createBuffer !== "function" ||
        typeof ctx.createBufferSource !== "function" ||
        typeof ctx.createBiquadFilter !== "function" ||
        typeof ctx.createGain !== "function"
      ) {
        return null;
      }
      try {
        const sampleRate = Math.max(22050, Number(ctx.sampleRate) || 44100);
        const len = Math.round(sampleRate * 1.8); // 周期感が出ない1.8秒バッファ

        // 1. ペン用バッファ：ピンクノイズ＋紙の繊維粒状感を合成し、上質紙を黒鉛の芯が滑る質感を作成
        const penBuffer = ctx.createBuffer(1, len, sampleRate);
        const penData = penBuffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        let grain = 0.85;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
          b6 = white * 0.115926;
          if ((i & 31) === 0) grain = 0.72 + Math.random() * 0.56;
          penData[i] = (pink * 0.72 + white * 0.28) * grain;
        }

        // 2. 筆用バッファ：ブラウニアン＋ピンクノイズに和紙の柔らかなうねりを加えた毛筆摩擦質感
        const brushBuffer = ctx.createBuffer(1, len, sampleRate);
        const brushData = brushBuffer.getChannelData(0);
        let br = 0;
        let bb0 = 0, bb1 = 0, bb2 = 0;
        let washiWave = 0.9;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          br = (br + 0.032 * white) / 1.032;
          bb0 = 0.997 * bb0 + white * 0.06;
          bb1 = 0.975 * bb1 + white * 0.12;
          bb2 = 0.900 * bb2 + white * 0.22;
          const softPink = (bb0 + bb1 + bb2) * 0.38;
          if ((i & 127) === 0) washiWave = 0.78 + Math.random() * 0.44;
          brushData[i] = Math.max(-1, Math.min(1, (br * 2.4 + softPink * 0.55) * washiWave));
        }

        // ループ継ぎ目のクリック音を防ぐため両バッファをクロスフェード
        const fade = Math.min(256, Math.floor(len / 8));
        for (let i = 0; i < fade; i++) {
          const t = i / fade;
          penData[len - fade + i] = penData[len - fade + i] * (1 - t) + penData[i] * t;
          brushData[len - fade + i] = brushData[len - fade + i] * (1 - t) + brushData[i] * t;
        }

        // 3. 火花（spark：ジジジッ）用バッファ：ホワイトノイズ＋ランダム短スパークパルス
        const sparkBuffer = ctx.createBuffer(1, len, sampleRate);
        const sparkData = sparkBuffer.getChannelData(0);
        let pulseLeft = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          if (pulseLeft <= 0 && Math.random() < 0.0032) {
            pulseLeft = 18 + Math.floor(Math.random() * 44);
          }
          const env = pulseLeft > 0 ? 1.0 : 0.22;
          if (pulseLeft > 0) pulseLeft--;
          sparkData[i] = w * env;
        }

        // 4. 炎（fire：ボボボ）用バッファ：ブラウニアンノイズ＋約14Hzの燃焼脈動うねり＋微細なパチパチ
        const fireBuffer = ctx.createBuffer(1, len, sampleRate);
        const fireData = fireBuffer.getChannelData(0);
        let fr = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          fr = (fr + 0.055 * w) / 1.055;
          const throb = 0.68 + 0.32 * Math.sin((2 * Math.PI * 14 * i) / sampleRate);
          const crackle = Math.random() < 0.0009 ? (Math.random() * 0.55 - 0.275) : 0;
          fireData[i] = Math.max(-1, Math.min(1, fr * 3.1 * throb + crackle));
        }

        // ペン用オーディオグラフ
        const src = ctx.createBufferSource();
        src.buffer = penBuffer;
        src.loop = true;

        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.setValueAtTime(950, ctx.currentTime);
        if (hp.Q && typeof hp.Q.setValueAtTime === "function") hp.Q.setValueAtTime(0.7, ctx.currentTime);

        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(2200, ctx.currentTime);
        if (bp.Q && typeof bp.Q.setValueAtTime === "function") bp.Q.setValueAtTime(1.35, ctx.currentTime);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, ctx.currentTime);

        src.connect(hp);
        hp.connect(bp);
        bp.connect(gain);
        gain.connect(ctx.destination);
        src.start(ctx.currentTime);

        // 筆用オーディオグラフ（低中域ボディ層＋高速払い時の穂先層）
        const brushSrc = ctx.createBufferSource();
        brushSrc.buffer = brushBuffer;
        brushSrc.loop = true;

        const brushBodyLp = ctx.createBiquadFilter();
        brushBodyLp.type = "lowpass";
        brushBodyLp.frequency.setValueAtTime(1350, ctx.currentTime);

        const brushBodyBp = ctx.createBiquadFilter();
        brushBodyBp.type = "bandpass";
        brushBodyBp.frequency.setValueAtTime(460, ctx.currentTime);
        if (brushBodyBp.Q && typeof brushBodyBp.Q.setValueAtTime === "function") brushBodyBp.Q.setValueAtTime(0.8, ctx.currentTime);

        const brushBodyGain = ctx.createGain();
        brushBodyGain.gain.setValueAtTime(0.0001, ctx.currentTime);

        brushSrc.connect(brushBodyLp);
        brushBodyLp.connect(brushBodyBp);
        brushBodyBp.connect(brushBodyGain);
        brushBodyGain.connect(ctx.destination);

        const brushTipHp = ctx.createBiquadFilter();
        brushTipHp.type = "highpass";
        brushTipHp.frequency.setValueAtTime(500, ctx.currentTime);

        const brushTipBp = ctx.createBiquadFilter();
        brushTipBp.type = "bandpass";
        brushTipBp.frequency.setValueAtTime(1350, ctx.currentTime);
        if (brushTipBp.Q && typeof brushTipBp.Q.setValueAtTime === "function") brushTipBp.Q.setValueAtTime(1.05, ctx.currentTime);

        const brushTipGain = ctx.createGain();
        brushTipGain.gain.setValueAtTime(0.0001, ctx.currentTime);

        brushSrc.connect(brushTipHp);
        brushTipHp.connect(brushTipBp);
        brushTipBp.connect(brushTipGain);
        brushTipGain.connect(ctx.destination);
        brushSrc.start(ctx.currentTime);

        // 火花（ジジジッ）用オーディオグラフ
        const sparkSrc = ctx.createBufferSource();
        sparkSrc.buffer = sparkBuffer;
        sparkSrc.loop = true;

        const sparkHp = ctx.createBiquadFilter();
        sparkHp.type = "highpass";
        sparkHp.frequency.setValueAtTime(2600, ctx.currentTime);

        const sparkBp = ctx.createBiquadFilter();
        sparkBp.type = "bandpass";
        sparkBp.frequency.setValueAtTime(4200, ctx.currentTime);
        if (sparkBp.Q && typeof sparkBp.Q.setValueAtTime === "function") sparkBp.Q.setValueAtTime(1.4, ctx.currentTime);

        const sparkGain = ctx.createGain();
        sparkGain.gain.setValueAtTime(0.0001, ctx.currentTime);

        sparkSrc.connect(sparkHp);
        sparkHp.connect(sparkBp);
        sparkBp.connect(sparkGain);
        sparkGain.connect(ctx.destination);
        sparkSrc.start(ctx.currentTime);

        // 燃える（ボボボ）用オーディオグラフ
        const fireSrc = ctx.createBufferSource();
        fireSrc.buffer = fireBuffer;
        fireSrc.loop = true;

        const fireLp = ctx.createBiquadFilter();
        fireLp.type = "lowpass";
        fireLp.frequency.setValueAtTime(360, ctx.currentTime);

        const fireGain = ctx.createGain();
        fireGain.gain.setValueAtTime(0.0001, ctx.currentTime);

        fireSrc.connect(fireLp);
        fireLp.connect(fireGain);
        fireGain.connect(ctx.destination);
        fireSrc.start(ctx.currentTime);

        // 5. 氷（ice：シャリシャリ）用バッファ：高域細粒ホワイトノイズ＋シャリシャリ粒状変調
        const iceBuffer = ctx.createBuffer(1, len, sampleRate);
        const iceData = iceBuffer.getChannelData(0);
        let iceGrain = 0.5;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          if ((i & 127) === 0) iceGrain = 0.25 + Math.random() * 0.75;
          const shari = 0.55 + 0.45 * Math.abs(Math.sin((2 * Math.PI * 18 * i) / sampleRate));
          iceData[i] = Math.max(-1, Math.min(1, w * iceGrain * shari));
        }

        // 6. 蝶（butterfly：ヒラヒラ）用バッファ：柔らかピンクノイズ＋約11.5Hzの羽ばたきAM変調
        const butterflyBuffer = ctx.createBuffer(1, len, sampleRate);
        const bfData = butterflyBuffer.getChannelData(0);
        let f0 = 0, f1 = 0, f2 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          f0 = 0.996 * f0 + w * 0.08;
          f1 = 0.970 * f1 + w * 0.16;
          f2 = 0.890 * f2 + w * 0.28;
          const soft = (f0 + f1 + f2) * 0.42;
          const flapEnv = Math.pow(0.5 + 0.5 * Math.sin((2 * Math.PI * 11.5 * i) / sampleRate), 1.8);
          bfData[i] = Math.max(-1, Math.min(1, soft * (0.18 + 0.82 * flapEnv)));
        }

        // 7. 煙（smoke：ジュー）用バッファ：高密度シズル蒸気ノイズ（ホワイト＋微細な弾け）
        const smokeBuffer = ctx.createBuffer(1, len, sampleRate);
        const smData = smokeBuffer.getChannelData(0);
        let s0 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          s0 = 0.85 * s0 + 0.15 * w;
          const sizzle = Math.random() < 0.0022 ? (Math.random() * 0.7 - 0.35) : 0;
          smData[i] = Math.max(-1, Math.min(1, w * 0.55 + s0 * 0.65 + sizzle));
        }

        // 氷（シャリシャリ）用オーディオグラフ
        const iceSrc = ctx.createBufferSource();
        iceSrc.buffer = iceBuffer;
        iceSrc.loop = true;
        const iceHp = ctx.createBiquadFilter();
        iceHp.type = "highpass";
        iceHp.frequency.setValueAtTime(2900, ctx.currentTime);
        const iceBp = ctx.createBiquadFilter();
        iceBp.type = "bandpass";
        iceBp.frequency.setValueAtTime(5600, ctx.currentTime);
        if (iceBp.Q && typeof iceBp.Q.setValueAtTime === "function") iceBp.Q.setValueAtTime(1.8, ctx.currentTime);
        const iceGain = ctx.createGain();
        iceGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        iceSrc.connect(iceHp);
        iceHp.connect(iceBp);
        iceBp.connect(iceGain);
        iceGain.connect(ctx.destination);
        iceSrc.start(ctx.currentTime);

        // 蝶（ヒラヒラ）用オーディオグラフ
        const butterflySrc = ctx.createBufferSource();
        butterflySrc.buffer = butterflyBuffer;
        butterflySrc.loop = true;
        const butterflyBp = ctx.createBiquadFilter();
        butterflyBp.type = "bandpass";
        butterflyBp.frequency.setValueAtTime(1150, ctx.currentTime);
        if (butterflyBp.Q && typeof butterflyBp.Q.setValueAtTime === "function") butterflyBp.Q.setValueAtTime(1.1, ctx.currentTime);
        const butterflyGain = ctx.createGain();
        butterflyGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        butterflySrc.connect(butterflyBp);
        butterflyBp.connect(butterflyGain);
        butterflyGain.connect(ctx.destination);
        butterflySrc.start(ctx.currentTime);

        // 煙（ジュー）用オーディオグラフ
        const smokeSrc = ctx.createBufferSource();
        smokeSrc.buffer = smokeBuffer;
        smokeSrc.loop = true;
        const smokeHp = ctx.createBiquadFilter();
        smokeHp.type = "highpass";
        smokeHp.frequency.setValueAtTime(1300, ctx.currentTime);
        const smokeBp = ctx.createBiquadFilter();
        smokeBp.type = "bandpass";
        smokeBp.frequency.setValueAtTime(3200, ctx.currentTime);
        if (smokeBp.Q && typeof smokeBp.Q.setValueAtTime === "function") smokeBp.Q.setValueAtTime(0.85, ctx.currentTime);
        const smokeGain = ctx.createGain();
        smokeGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        smokeSrc.connect(smokeHp);
        smokeHp.connect(smokeBp);
        smokeBp.connect(smokeGain);
        smokeGain.connect(ctx.destination);
        smokeSrc.start(ctx.currentTime);

        // 8. チョーク（chalk：カサカサ）用バッファ：乾いた粒状感のあるホワイトノイズ＋細かな凹凸変調
        const chalkBuffer = ctx.createBuffer(1, len, sampleRate);
        const ckData = chalkBuffer.getChannelData(0);
        let ckGrain = 0.7;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          if ((i & 47) === 0) ckGrain = 0.42 + Math.random() * 0.68;
          const tooth = 0.65 + 0.35 * Math.sin((2 * Math.PI * 26 * i) / sampleRate);
          ckData[i] = Math.max(-1, Math.min(1, w * ckGrain * tooth));
        }
        const chalkSrc = ctx.createBufferSource();
        chalkSrc.buffer = chalkBuffer;
        chalkSrc.loop = true;
        const chalkHp = ctx.createBiquadFilter();
        chalkHp.type = "highpass";
        chalkHp.frequency.setValueAtTime(1100, ctx.currentTime);
        const chalkBp = ctx.createBiquadFilter();
        chalkBp.type = "bandpass";
        chalkBp.frequency.setValueAtTime(2100, ctx.currentTime);
        if (chalkBp.Q && typeof chalkBp.Q.setValueAtTime === "function") chalkBp.Q.setValueAtTime(1.5, ctx.currentTime);
        const chalkGain = ctx.createGain();
        chalkGain.gain.setValueAtTime(0.0001, ctx.currentTime);
        chalkSrc.connect(chalkHp);
        chalkHp.connect(chalkBp);
        chalkBp.connect(chalkGain);
        chalkGain.connect(ctx.destination);
        chalkSrc.start(ctx.currentTime);

        nodes = {
          ctx,
          src,
          hp,
          bp,
          gain,
          brushSrc,
          brushBodyLp,
          brushBodyBp,
          brushBodyGain,
          brushTipHp,
          brushTipBp,
          brushTipGain,
          sparkSrc,
          sparkHp,
          sparkBp,
          sparkGain,
          fireSrc,
          fireLp,
          fireGain,
          iceSrc,
          iceHp,
          iceBp,
          iceGain,
          butterflySrc,
          butterflyBp,
          butterflyGain,
          smokeSrc,
          smokeHp,
          smokeBp,
          smokeGain,
          chalkSrc,
          chalkHp,
          chalkBp,
          chalkGain
        };
        return nodes;
      } catch (_) {
        return null;
      }
    }

    function clearIdle() {
      if (idleTimer) {
        clearTimeout(idleTimer);
        idleTimer = null;
      }
      if (flickTimer) {
        clearTimeout(flickTimer);
        flickTimer = null;
      }
    }

    function muteAllExcept(n, keepKey, now, tc) {
      const c = tc || 0.008;
      if (keepKey !== "pen") setParamSmooth(n.gain.gain, 0.0001, now, c);
      if (keepKey !== "brush") {
        setParamSmooth(n.brushBodyGain.gain, 0.0001, now, c);
        setParamSmooth(n.brushTipGain.gain, 0.0001, now, c);
      }
      if (keepKey !== "spark" && n.sparkGain) setParamSmooth(n.sparkGain.gain, 0.0001, now, c);
      if (keepKey !== "fire" && n.fireGain) setParamSmooth(n.fireGain.gain, 0.0001, now, c);
      if (keepKey !== "ice" && n.iceGain) setParamSmooth(n.iceGain.gain, 0.0001, now, c);
      if (keepKey !== "butterfly" && n.butterflyGain) setParamSmooth(n.butterflyGain.gain, 0.0001, now, c);
      if (keepKey !== "smoke" && n.smokeGain) setParamSmooth(n.smokeGain.gain, 0.0001, now, c);
      if (keepKey !== "chalk" && n.chalkGain) setParamSmooth(n.chalkGain.gain, 0.0001, now, c);
    }

    function silenceNow(tc) {
      clearIdle();
      active = false;
      lastGain = 0;
      if (!nodes) return;
      const now = nodes.ctx.currentTime;
      const c = tc || 0.018;
      try {
        muteAllExcept(nodes, "none", now, c);
      } catch (_) {}
    }

    function start(info) {
      if (!KQ.state.pencilSoundEnabled) return;
      const ctx = getAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        try { ctx.resume(); } catch (_) {}
      }
      const n = ensureNodes(ctx);
      if (!n) return;
      active = true;
      clearIdle();
      const now = ctx.currentTime;
      const volScale = getVolumeScale(KQ.state.pencilVolumeLevel);
      const mode = getActiveMode(info && info.effectOverride, info && info.penStyle);

      if (mode === "spark") {
        muteAllExcept(n, "spark", now, 0.008);
        lastFreq = 4400;
        lastGain = Math.min(0.32, 0.11 * volScale);
        setParamSmooth(n.sparkBp.frequency, lastFreq, now, 0.010);
        setParamSmooth(n.sparkGain.gain, lastGain, now, 0.008);
        idleTimer = setTimeout(() => silenceNow(0.022), 65);
      } else if (mode === "sparkle") {
        muteAllExcept(n, "none", now, 0.008);
        lastFreq = 2093;
        lastGain = Math.min(0.24, 0.095 * volScale);
        lastSparkleAt = Date.now();
        sparkleNoteIdx = 2;
        playSparkleChime(volScale, 1568, 0.18, 0);
        playSparkleChime(volScale, 2093, 0.22, 0.045);
        idleTimer = setTimeout(() => silenceNow(0.02), 80);
      } else if (mode === "fire") {
        muteAllExcept(n, "fire", now, 0.008);
        lastFreq = 280;
        lastGain = Math.min(0.36, 0.17 * volScale);
        setParamSmooth(n.fireLp.frequency, lastFreq, now, 0.014);
        setParamSmooth(n.fireGain.gain, lastGain, now, 0.012);
        idleTimer = setTimeout(() => silenceNow(0.032), 80);
      } else if (mode === "ice") {
        muteAllExcept(n, "ice", now, 0.008);
        lastFreq = 5400;
        lastGain = Math.min(0.30, 0.12 * volScale);
        setParamSmooth(n.iceBp.frequency, lastFreq, now, 0.012);
        setParamSmooth(n.iceGain.gain, lastGain, now, 0.010);
        lastIceAt = Date.now();
        playIceCrystal(volScale, 0);
        idleTimer = setTimeout(() => silenceNow(0.025), 75);
      } else if (mode === "butterfly") {
        muteAllExcept(n, "butterfly", now, 0.008);
        lastFreq = 1150;
        lastGain = Math.min(0.34, 0.18 * volScale);
        setParamSmooth(n.butterflyBp.frequency, lastFreq, now, 0.015);
        setParamSmooth(n.butterflyGain.gain, lastGain, now, 0.012);
        idleTimer = setTimeout(() => silenceNow(0.035), 95);
      } else if (mode === "gun") {
        muteAllExcept(n, "none", now, 0.008);
        lastFreq = 1600;
        lastGain = Math.min(0.32, 0.22 * volScale);
        lastGunAt = Date.now();
        playGunShot(volScale, 0);
        idleTimer = setTimeout(() => silenceNow(0.02), 85);
      } else if (mode === "smoke") {
        muteAllExcept(n, "smoke", now, 0.008);
        lastFreq = 3200;
        lastGain = Math.min(0.30, 0.12 * volScale);
        setParamSmooth(n.smokeBp.frequency, lastFreq, now, 0.014);
        setParamSmooth(n.smokeGain.gain, lastGain, now, 0.012);
        idleTimer = setTimeout(() => silenceNow(0.035), 90);
      } else if (mode === "chalk") {
        // 黒板にチョークが当たる軽い「コツッ」
        muteAllExcept(n, "chalk", now, 0.006);
        lastFreq = 2200;
        lastGain = Math.min(0.32, 0.085 * volScale);
        setParamSmooth(n.chalkBp.frequency, lastFreq, now, 0.010);
        setParamSmooth(n.chalkGain.gain, lastGain, now, 0.008);
        idleTimer = setTimeout(() => silenceNow(0.022), 55);
      } else if (mode === "brush") {
        // 入筆の「トン・スッ」：ペン側を即ミュートし、筆ボディ層を柔らかく立ち上げ
        muteAllExcept(n, "brush", now, 0.008);
        lastFreq = 380;
        lastGain = Math.min(0.38, 0.068 * volScale);
        setParamSmooth(n.brushBodyBp.frequency, 380, now, 0.012);
        setParamSmooth(n.brushBodyGain.gain, lastGain, now, 0.010);
        setParamSmooth(n.brushTipBp.frequency, 1150, now, 0.014);
        setParamSmooth(n.brushTipGain.gain, Math.min(0.32, 0.024 * volScale), now, 0.012);
        idleTimer = setTimeout(() => silenceNow(0.028), 55);
      } else {
        muteAllExcept(n, "pen", now, 0.008);
        lastFreq = 2050;
        lastGain = Math.min(0.36, 0.03 * volScale);
        setParamSmooth(n.bp.frequency, lastFreq, now, 0.015);
        setParamSmooth(n.gain.gain, lastGain, now, 0.012);
        // ペン先を着けたまま動かない場合は45ms後にすぐ無音へ落とす
        idleTimer = setTimeout(() => silenceNow(0.022), 45);
      }
    }

    function move(info) {
      if (!KQ.state.pencilSoundEnabled) {
        if (active) silenceNow(0.012);
        return;
      }
      const ctx = getAudioContext();
      if (!ctx) return;
      const n = ensureNodes(ctx);
      if (!n) return;
      active = true;
      clearIdle();

      const normSpeed = Math.max(0, Number(info && info.normSpeed) || 0);
      const volScale = getVolumeScale(KQ.state.pencilVolumeLevel);
      const now = ctx.currentTime;
      const mode = getActiveMode(info && info.effectOverride, info && info.penStyle);

      if (mode === "spark") {
        const intensity = Math.min(1, Math.pow(normSpeed / 3.0, 0.72));
        const freq = Math.round(3400 + intensity * 2400); // 3400〜5800Hz
        const g = Math.min(0.34, (0.055 + intensity * 0.145) * volScale);
        muteAllExcept(n, "spark", now, 0.008);
        setParamSmooth(n.sparkBp.frequency, freq, now, 0.012);
        setParamSmooth(n.sparkGain.gain, g, now, 0.010);
        lastFreq = freq;
        lastGain = g;
        idleTimer = setTimeout(() => silenceNow(0.022), 65);
      } else if (mode === "sparkle") {
        muteAllExcept(n, "none", now, 0.008);
        const nowMs = Date.now();
        if (nowMs - lastSparkleAt >= 70) {
          lastSparkleAt = nowMs;
          const note1 = SPARKLE_NOTES[sparkleNoteIdx % SPARKLE_NOTES.length];
          sparkleNoteIdx++;
          playSparkleChime(volScale, note1, 0.22, 0);
          if (normSpeed > 1.8) {
            const note2 = SPARKLE_NOTES[sparkleNoteIdx % SPARKLE_NOTES.length];
            sparkleNoteIdx++;
            playSparkleChime(volScale * 0.85, note2, 0.24, 0.04);
          }
          lastFreq = note1;
          lastGain = Math.min(0.24, 0.095 * volScale);
        }
        idleTimer = setTimeout(() => silenceNow(0.02), 80);
      } else if (mode === "fire") {
        const intensity = Math.min(1, Math.pow(normSpeed / 3.0, 0.72));
        const freq = Math.round(240 + intensity * 240); // 240〜480Hz
        const g = Math.min(0.38, (0.085 + intensity * 0.18) * volScale);
        muteAllExcept(n, "fire", now, 0.008);
        setParamSmooth(n.fireLp.frequency, freq, now, 0.018);
        setParamSmooth(n.fireGain.gain, g, now, 0.016);
        lastFreq = freq;
        lastGain = g;
        idleTimer = setTimeout(() => silenceNow(0.036), 85);
      } else if (mode === "ice") {
        const intensity = Math.min(1, Math.pow(normSpeed / 3.0, 0.7));
        const freq = Math.round(4800 + intensity * 1800); // 4800〜6600Hz
        const g = Math.min(0.32, (0.07 + intensity * 0.12) * volScale);
        muteAllExcept(n, "ice", now, 0.008);
        setParamSmooth(n.iceBp.frequency, freq, now, 0.014);
        setParamSmooth(n.iceGain.gain, g, now, 0.012);
        const nowMs = Date.now();
        if (nowMs - lastIceAt >= 85) {
          lastIceAt = nowMs;
          playIceCrystal(volScale, 0);
        }
        lastFreq = freq;
        lastGain = g;
        idleTimer = setTimeout(() => silenceNow(0.028), 80);
      } else if (mode === "butterfly") {
        const intensity = Math.min(1, Math.pow(normSpeed / 3.0, 0.65));
        const freq = Math.round(980 + intensity * 460); // 980〜1440Hz
        const g = Math.min(0.34, (0.11 + intensity * 0.13) * volScale);
        muteAllExcept(n, "butterfly", now, 0.008);
        setParamSmooth(n.butterflyBp.frequency, freq, now, 0.018);
        setParamSmooth(n.butterflyGain.gain, g, now, 0.016);
        lastFreq = freq;
        lastGain = g;
        idleTimer = setTimeout(() => silenceNow(0.040), 100);
      } else if (mode === "gun") {
        muteAllExcept(n, "none", now, 0.008);
        const nowMs = Date.now();
        if (nowMs - lastGunAt >= 85) {
          lastGunAt = nowMs;
          playGunShot(volScale, 0);
          lastFreq = 1600;
          lastGain = Math.min(0.32, 0.22 * volScale);
        }
        idleTimer = setTimeout(() => silenceNow(0.02), 95);
      } else if (mode === "smoke") {
        const intensity = Math.min(1, Math.pow(normSpeed / 3.0, 0.7));
        const freq = Math.round(2500 + intensity * 1400); // 2500〜3900Hz
        const g = Math.min(0.32, (0.07 + intensity * 0.13) * volScale);
        muteAllExcept(n, "smoke", now, 0.008);
        setParamSmooth(n.smokeBp.frequency, freq, now, 0.016);
        setParamSmooth(n.smokeGain.gain, g, now, 0.014);
        lastFreq = freq;
        lastGain = g;
        idleTimer = setTimeout(() => silenceNow(0.036), 95);
      } else if (mode === "chalk") {
        const intensity = Math.min(1, Math.pow(normSpeed / 3.0, 0.72));
        const freq = Math.round(1700 + intensity * 1200); // 1700〜2900Hz（乾いたカサカサ感）
        const g = Math.min(0.34, (0.052 + intensity * 0.145) * volScale);
        muteAllExcept(n, "chalk", now, 0.008);
        setParamSmooth(n.chalkBp.frequency, freq, now, 0.014);
        setParamSmooth(n.chalkGain.gain, g, now, 0.012);
        lastFreq = freq;
        lastGain = g;
        idleTimer = setTimeout(() => silenceNow(0.028), 70);
      } else if (mode === "brush") {
        const intensity = Math.min(1, Math.pow(normSpeed / 3.0, 0.7));
        const bodyFreq = Math.round(400 + intensity * 460); // 400Hz(ゆっくり止め)〜860Hz(運筆)
        const bodyGain = Math.min(0.38, (0.048 + intensity * 0.145) * volScale);
        const tipFreq = Math.round(1150 + intensity * 1150); // 1150Hz〜2300Hz（速い払いでシュッ）
        const tipGain = Math.min(0.30, (0.012 + Math.pow(intensity, 1.45) * 0.095) * volScale);

        muteAllExcept(n, "brush", now, 0.008);
        setParamSmooth(n.brushBodyBp.frequency, bodyFreq, now, 0.020);
        setParamSmooth(n.brushBodyGain.gain, bodyGain, now, 0.018);
        setParamSmooth(n.brushTipBp.frequency, tipFreq, now, 0.018);
        setParamSmooth(n.brushTipGain.gain, tipGain, now, 0.016);

        lastFreq = bodyFreq;
        lastGain = bodyGain;
        // 75ms 移動が止まったら自然に消音（毛筆の余韻）
        idleTimer = setTimeout(() => silenceNow(0.030), 75);
      } else {
        const intensity = Math.min(1, Math.pow(normSpeed / 3.2, 0.72));
        const targetFreq = Math.round(1900 + intensity * 1600); // 1900Hz(ゆっくり)〜3500Hz(素早い払い)
        const targetGain = Math.min(0.36, (0.032 + intensity * 0.135) * volScale);

        muteAllExcept(n, "pen", now, 0.008);
        setParamSmooth(n.bp.frequency, targetFreq, now, 0.018);
        setParamSmooth(n.gain.gain, targetGain, now, 0.016);

        lastFreq = targetFreq;
        lastGain = targetGain;
        // 65ms 移動が止まったら自然に消音（鳴りっぱなし防止）
        idleTimer = setTimeout(() => silenceNow(0.024), 65);
      }
    }

    // 設定画面で音量スライダー・ペン/筆・エフェクト切替を操作した時の短い試聴音
    function preview() {
      if (!KQ.state.pencilSoundEnabled) return;
      const ctx = getAudioContext();
      if (!ctx) return;
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        try { ctx.resume(); } catch (_) {}
      }
      const n = ensureNodes(ctx);
      if (!n) return;
      active = true;
      clearIdle();
      const now = ctx.currentTime;
      const volScale = getVolumeScale(KQ.state.pencilVolumeLevel);
      const mode = getActiveMode();

      if (mode === "spark") {
        // 火花：ジジジッ（220msバースト）
        muteAllExcept(n, "spark", now, 0.008);
        lastFreq = 4600;
        lastGain = Math.min(0.34, 0.16 * volScale);
        setParamSmooth(n.sparkBp.frequency, 4600, now, 0.012);
        setParamSmooth(n.sparkGain.gain, lastGain, now, 0.010);
        idleTimer = setTimeout(() => silenceNow(0.028), 220);
      } else if (mode === "sparkle") {
        // キラキラ：シャララン♪（5音の上行ベルアルペジオ）
        muteAllExcept(n, "none", now, 0.008);
        const arp = [1319, 1568, 1976, 2349, 2637];
        arp.forEach((f, idx) => playSparkleChime(volScale, f, 0.28, idx * 0.042));
        lastFreq = 2637;
        lastGain = Math.min(0.24, 0.095 * volScale);
        idleTimer = setTimeout(() => silenceNow(0.02), 260);
      } else if (mode === "fire") {
        // 燃える：ボボボッ（260msローパス燃焼スイープ）
        muteAllExcept(n, "fire", now, 0.008);
        lastFreq = 320;
        lastGain = Math.min(0.38, 0.22 * volScale);
        setParamSmooth(n.fireLp.frequency, 280, now, 0.015);
        setParamSmooth(n.fireGain.gain, lastGain, now, 0.015);
        flickTimer = setTimeout(() => {
          if (!nodes) return;
          setParamSmooth(nodes.fireLp.frequency, 460, nodes.ctx.currentTime, 0.035);
          lastFreq = 460;
        }, 110);
        idleTimer = setTimeout(() => silenceNow(0.045), 260);
      } else if (mode === "ice") {
        // 氷：シャリシャリ（220ms＋氷晶粒音）
        muteAllExcept(n, "ice", now, 0.008);
        lastFreq = 5600;
        lastGain = Math.min(0.32, 0.15 * volScale);
        setParamSmooth(n.iceBp.frequency, 5600, now, 0.012);
        setParamSmooth(n.iceGain.gain, lastGain, now, 0.010);
        playIceCrystal(volScale, 0);
        playIceCrystal(volScale, 0.08);
        idleTimer = setTimeout(() => silenceNow(0.03), 220);
      } else if (mode === "butterfly") {
        // 蝶：ヒラヒラ（260ms羽ばたき変調音）
        muteAllExcept(n, "butterfly", now, 0.008);
        lastFreq = 1180;
        lastGain = Math.min(0.34, 0.22 * volScale);
        setParamSmooth(n.butterflyBp.frequency, 1180, now, 0.015);
        setParamSmooth(n.butterflyGain.gain, lastGain, now, 0.014);
        idleTimer = setTimeout(() => silenceNow(0.04), 260);
      } else if (mode === "gun") {
        // 銃：ダダダ！（3連射バースト）
        muteAllExcept(n, "none", now, 0.008);
        lastFreq = 1600;
        lastGain = Math.min(0.32, 0.22 * volScale);
        playGunShot(volScale, 0);
        playGunShot(volScale, 0.09);
        playGunShot(volScale, 0.18);
        idleTimer = setTimeout(() => silenceNow(0.02), 270);
      } else if (mode === "smoke") {
        // 煙：ジュー（260msシズル蒸気音）
        muteAllExcept(n, "smoke", now, 0.008);
        lastFreq = 3200;
        lastGain = Math.min(0.32, 0.17 * volScale);
        setParamSmooth(n.smokeBp.frequency, 3200, now, 0.015);
        setParamSmooth(n.smokeGain.gain, lastGain, now, 0.014);
        idleTimer = setTimeout(() => silenceNow(0.04), 260);
      } else if (mode === "brush") {
        // 入筆 450Hz → 中盤 680Hz → 払い抜き 1950Hz の1画スイープ
        muteAllExcept(n, "brush", now, 0.008);
        setParamSmooth(n.brushBodyBp.frequency, 450, now, 0.012);
        setParamSmooth(n.brushBodyGain.gain, Math.min(0.38, 0.12 * volScale), now, 0.014);
        setParamSmooth(n.brushTipBp.frequency, 1200, now, 0.015);
        setParamSmooth(n.brushTipGain.gain, Math.min(0.30, 0.03 * volScale), now, 0.014);
        lastFreq = 450;
        lastGain = Math.min(0.38, 0.12 * volScale);

        flickTimer = setTimeout(() => {
          if (!nodes) return;
          const t1 = nodes.ctx.currentTime;
          setParamSmooth(nodes.brushBodyBp.frequency, 680, t1, 0.025);
          setParamSmooth(nodes.brushTipBp.frequency, 1950, t1, 0.022);
          setParamSmooth(nodes.brushTipGain.gain, Math.min(0.30, 0.088 * volScale), t1, 0.016);
          lastFreq = 680;
        }, 90);
        idleTimer = setTimeout(() => silenceNow(0.038), 230);
      } else {
        muteAllExcept(n, "pen", now, 0.008);
        lastFreq = 2550;
        lastGain = Math.min(0.36, 0.115 * volScale);
        setParamSmooth(n.bp.frequency, lastFreq, now, 0.015);
        setParamSmooth(n.gain.gain, lastGain, now, 0.014);
        idleTimer = setTimeout(() => silenceNow(0.03), 170);
      }
    }

    function stop(info) {
      const endSpeed = Number(info && info.endNormSpeed) || 0;
      const mode = getActiveMode(info && info.effectOverride, info && info.penStyle);
      if (mode === "brush" && KQ.state.pencilSoundEnabled && endSpeed >= 1.35 && nodes) {
        // 払って離した瞬間の「シュッ！」という穂先の抜け音
        clearIdle();
        const now = nodes.ctx.currentTime;
        const volScale = getVolumeScale(KQ.state.pencilVolumeLevel);
        const flickFreq = Math.min(2450, Math.round(1850 + Math.min(1, (endSpeed - 1.35) / 2.2) * 600));
        setParamSmooth(nodes.brushBodyGain.gain, 0.0001, now, 0.016);
        setParamSmooth(nodes.brushTipBp.frequency, flickFreq, now, 0.010);
        setParamSmooth(nodes.brushTipGain.gain, Math.min(0.30, 0.082 * volScale), now, 0.008);
        lastFreq = flickFreq;
        flickTimer = setTimeout(() => silenceNow(0.022), 48);
        return;
      }
      silenceNow(0.018);
    }

    // 押下中ライブプレビュー用のパルス再生（指定エフェクト音を継続出力）
    function previewPulse(effectId) {
      move({ normSpeed: 2.3, effectOverride: effectId });
    }

    return {
      start,
      move,
      preview,
      previewPulse,
      stop,
      getState: () => ({
        active,
        penStyle: KQ.state.penStyle,
        penEffect: KQ.state.penEffect,
        activeAudioMode: getActiveMode(),
        hasNodes: Boolean(nodes),
        hasBrushNodes: Boolean(nodes && nodes.brushSrc),
        hasChalkNodes: Boolean(nodes && nodes.chalkSrc),
        hasEffectNodes: Boolean(nodes && nodes.sparkGain && nodes.fireGain && nodes.iceGain && nodes.butterflyGain && nodes.smokeGain),
        lastGain,
        lastFreq
      })
    };
  })();

  // se01〜se08 統一サウンドルール（前の優しい音色を維持＋音量バランスを均一化）
  function playSe01() {
    // （se01）ホームなど画面全体が変わる時：「ポピピ↑」
    playTone(523, 0.07, "sine", 0, 1.0);
    playTone(659, 0.07, "sine", 0.058, 1.0);
    playTone(784, 0.14, "sine", 0.116, 1.0);
  }

  function playSe03() {
    // （se03 / se02）ウィンドウ開く・トグルON・ボタン押下時：「ポピ↑」
    playTone(520, 0.07, "sine", 0, 1.0);
    playTone(740, 0.105, "sine", 0.055, 1.0);
  }

  function playSe04() {
    // （se04）ウィンドウ閉じる・トグルOFF・もどす/けすボタン：「ピポ↓」
    playTone(740, 0.07, "sine", 0, 1.0);
    playTone(520, 0.105, "sine", 0.055, 1.0);
  }

  function playSe05() {
    // （se05）問題をはじめるスタート音：「ポポピパ↑」（階段状に音程を上げる優しい4音）
    playTone(523, 0.075, "sine", 0, 1.0);
    playTone(587, 0.075, "sine", 0.06, 1.0);
    playTone(784, 0.09, "sine", 0.12, 1.0);
    playTone(1046, 0.18, "sine", 0.185, 1.0);
  }

  function playSe06(combo) {
    // （se06）正解音：「ピロリン」（従来の澄んだ triangle 波＋自然な減衰）
    const boost = Math.min(Number(combo) || 0, 6) * 26;
    playTone(523 + boost, 0.11, "triangle", 0, 1.0);
    playTone(659 + boost, 0.11, "triangle", 0.07, 1.0);
    playTone(784 + boost, 0.20, "triangle", 0.14, 1.0);
  }

  function playSe07() {
    // （se07）不正解音：「ペ↑ポポ↓」（柔らかく少し残念な音）
    playTone(370, 0.06, "sine", 0, 1.0);
    playTone(440, 0.085, "sine", 0.038, 1.0);
    playTone(330, 0.11, "sine", 0.12, 1.0);
    playTone(262, 0.21, "sine", 0.22, 1.0);
  }

  function playSe08() {
    // （se08）問題終了音（通常クリア・途中終了共通）：「ピポパポ」（従来の軽やかな triangle 波＋自然な減衰）
    [523, 659, 784, 1046].forEach((n, idx) => playTone(n, 0.22, "triangle", idx * 0.1, 1.0));
  }

  const sfx = {
    se01: playSe01,
    se02: playSe03, // （se02）ボタン押下は聞こえやすさのため se03 を適用
    se03: playSe03,
    se04: playSe04,
    se05: playSe05,
    se06: playSe06,
    se07: playSe07,
    se08: playSe08,
    home: playSe01,
    click: playSe03,
    modalOpen: playSe03,
    modalClose: playSe04,
    start: playSe05,
    reveal: playSe03,
    correct: playSe06,
    retry: playSe07,
    unlearned: playSe03,
    clear: playSe08,
    pencilStart: pencilSfx.start,
    pencilMove: pencilSfx.move,
    pencilStop: pencilSfx.stop
  };

  // ---------- 紙吹雪＆正解⭕️ビッグオーバーレイエフェクト ----------
  const confetti = {
    particles: [],
    rafId: null,
    launch(count) {
      const canvas = KQ.el.confettiCanvas;
      const ctx = canvas && typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
      if (!ctx) return;

      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const colors = ["#1f8a70", "#f59e0b", "#fb923c", "#60a5fa", "#fb7185", "#a78bfa", "#34d399"];

      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: canvas.width * (0.12 + Math.random() * 0.76),
          y: canvas.height * (0.18 + Math.random() * 0.25),
          vx: (Math.random() - 0.5) * 10,
          vy: -Math.random() * 9.5 - 3,
          size: Math.random() * 8 + 6,
          color: colors[i % colors.length],
          rotation: Math.random() * 360,
          vRot: (Math.random() - 0.5) * 11,
          life: 1
        });
      }

      if (!this.rafId) {
        const tick = () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          this.particles.forEach((p) => {
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.992;
            p.vy = Math.min(p.vy + 0.16, 5.2);
            p.rotation += p.vRot;
            p.life -= 0.0075;
            ctx.save();
            ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.4));
            ctx.translate(p.x, p.y);
            ctx.rotate((p.rotation * Math.PI) / 180);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
            ctx.restore();
          });
          this.particles = this.particles.filter((p) => p.life > 0 && p.y < canvas.height + 40);
          if (this.particles.length > 0) {
            this.rafId = requestAnimationFrame(tick);
          } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            this.rafId = null;
          }
        };
        this.rafId = requestAnimationFrame(tick);
      }
    }
  };

  let correctBurstTimerId = null;

  /**
   * 画面中央に大きな⭕️を一瞬表示する（連続正解時も確実に最初から再生）
   */
  function showCorrectBurst() {
    const overlay = KQ.el.correctBurstOverlay;
    if (!overlay) return;
    if (correctBurstTimerId) {
      clearTimeout(correctBurstTimerId);
      correctBurstTimerId = null;
    }
    overlay.classList.remove("is-active");
    // 強制リフローでCSSアニメーションを先頭から再再生（テストMock環境でも安全）
    void overlay.offsetWidth;
    overlay.classList.add("is-active");
    correctBurstTimerId = setTimeout(() => {
      overlay.classList.remove("is-active");
      correctBurstTimerId = null;
    }, 760);
  }

  /**
   * 書く・読み共通の正解お祝い演出（画面中央の大きな⭕️＋長めの花吹雪）
   */
  function celebrateCorrect(confettiCount) {
    showCorrectBurst();
    confetti.launch(Number(confettiCount) || 36);
  }

  Object.assign(KQ, {
    clampVolumeLevel,
    getVolumeScale,
    syncVolumeSliderUI,
    syncSoundUI,
    syncHomePenDockUI,
    syncPenStyleUI,
    setPenStyle,
    syncPenColorUI,
    setPenColor,
    syncPenEffectUI,
    setPenEffect,
    setSfxEnabled,
    setSfxVolumeLevel,
    setPencilSoundEnabled,
    setPencilVolumeLevel,
    SFX_BASE_GAIN,
    getAudioContext,
    calcLoudnessGain,
    scheduleTone,
    playTone,
    pencilSfx,
    playSe01,
    playSe03,
    playSe04,
    playSe05,
    playSe06,
    playSe07,
    playSe08,
    sfx,
    confetti,
    showCorrectBurst,
    celebrateCorrect
  });
})(window.KQ);
