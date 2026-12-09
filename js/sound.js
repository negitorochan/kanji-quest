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
    if (KQ.el.pencilSoundToggle) {
      KQ.el.pencilSoundToggle.classList.toggle("is-on", pencilOn);
      KQ.el.pencilSoundToggle.setAttribute("aria-checked", String(pencilOn));
      KQ.el.pencilSoundToggle.setAttribute("aria-pressed", String(pencilOn));
    }
    if (KQ.el.pencilSoundIcon) KQ.el.pencilSoundIcon.textContent = pencilOn ? "✏️" : "🔇";
    if (KQ.el.pencilSoundStateTitle) {
      KQ.el.pencilSoundStateTitle.textContent = KQ.formatForGrade(pencilOn ? "{筆|ふで}のおと ON" : "{筆|ふで}のおと OFF");
    }
    if (KQ.el.pencilSoundToggleLabel) KQ.el.pencilSoundToggleLabel.textContent = pencilOn ? "ON" : "OFF";
    syncVolumeSliderUI("pencil", pencilOn, KQ.state.pencilVolumeLevel);
  }

  function setSfxEnabled(nextOn, opts) {
    KQ.state.soundEnabled = Boolean(nextOn);
    try {
      window.localStorage.setItem(KQ.SOUND_STORAGE_KEY, KQ.state.soundEnabled ? "on" : "off");
    } catch (_) {}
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

  // 手書き中の「紙に鉛筆で線を書く摩擦音」リアルタイム合成エンジン（外部ファイル不要・完全オフライン対応）
  const pencilSfx = (() => {
    let nodes = null;
    let idleTimer = null;
    let active = false;
    let lastGain = 0;
    let lastFreq = 2200;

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
        const buffer = ctx.createBuffer(1, len, sampleRate);
        const data = buffer.getChannelData(0);

        // ピンクノイズ＋紙の繊維粒状感を合成し、上質紙を黒鉛の芯が滑る質感を作成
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
          // 紙の細かな凹凸によるごく自然な微小ゆらぎ
          if ((i & 31) === 0) grain = 0.72 + Math.random() * 0.56;
          data[i] = (pink * 0.72 + white * 0.28) * grain;
        }
        // ループ継ぎ目のクリック音を防ぐため先頭・末尾をクロスフェード
        const fade = Math.min(256, Math.floor(len / 8));
        for (let i = 0; i < fade; i++) {
          const t = i / fade;
          data[len - fade + i] = data[len - fade + i] * (1 - t) + data[i] * t;
        }

        const src = ctx.createBufferSource();
        src.buffer = buffer;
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

        nodes = { ctx, src, hp, bp, gain };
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
    }

    function silenceNow(tc) {
      clearIdle();
      active = false;
      lastGain = 0;
      if (!nodes) return;
      try {
        setParamSmooth(nodes.gain.gain, 0.0001, nodes.ctx.currentTime, tc || 0.018);
      } catch (_) {}
    }

    function start() {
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
      lastFreq = 2050;
      lastGain = Math.min(0.36, 0.03 * volScale);
      setParamSmooth(n.bp.frequency, lastFreq, now, 0.015);
      setParamSmooth(n.gain.gain, lastGain, now, 0.012);
      // ペン先を着けたまま動かない場合は45ms後にすぐ無音へ落とす
      idleTimer = setTimeout(() => silenceNow(0.022), 45);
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
      const intensity = Math.min(1, Math.pow(normSpeed / 3.2, 0.72));
      const volScale = getVolumeScale(KQ.state.pencilVolumeLevel);
      const targetFreq = Math.round(1900 + intensity * 1600); // 1900Hz(ゆっくり)〜3500Hz(素早い払い)
      const targetGain = Math.min(0.36, (0.032 + intensity * 0.135) * volScale); // 上品で心地よい紙擦れ音量（5段階調整反映）
      const now = ctx.currentTime;

      lastFreq = targetFreq;
      lastGain = targetGain;
      setParamSmooth(n.bp.frequency, targetFreq, now, 0.018);
      setParamSmooth(n.gain.gain, targetGain, now, 0.016);

      // 65ms 移動が止まったら自然に消音（鳴りっぱなし防止）
      idleTimer = setTimeout(() => silenceNow(0.024), 65);
    }

    // 設定画面で筆の音量スライダーを動かした時の短い試聴音（1画さっと書いたような摩擦音）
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
      lastFreq = 2550;
      lastGain = Math.min(0.36, 0.115 * volScale);
      setParamSmooth(n.bp.frequency, lastFreq, now, 0.015);
      setParamSmooth(n.gain.gain, lastGain, now, 0.014);
      idleTimer = setTimeout(() => silenceNow(0.03), 170);
    }

    function stop() {
      silenceNow(0.018);
    }

    return {
      start,
      move,
      preview,
      stop,
      getState: () => ({ active, hasNodes: Boolean(nodes), lastGain, lastFreq })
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
