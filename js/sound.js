window.CoinFlipSound = (function () {
  let audioCtx = null;
  let enabled = false;

  function getContext() {
    if (!enabled) return null;
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type, volume, startDelay) {
    const ctx = getContext();
    if (!ctx) return;

    const now = ctx.currentTime + (startDelay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume || 0.08, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function tick() {
    playTone(540, 0.035, "triangle", 0.04, 0);
  }

  function chime() {
    playTone(523.25, 0.14, "sine", 0.08, 0);
    playTone(659.25, 0.16, "sine", 0.08, 0.09);
    playTone(783.99, 0.24, "sine", 0.09, 0.18);
  }

  function flip() {
    playTone(420, 0.06, "sine", 0.06, 0);
    playTone(680, 0.08, "sine", 0.06, 0.07);
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    if (enabled) getContext();
  }

  function isEnabled() {
    return enabled;
  }

  return {
    tick,
    chime,
    flip,
    setEnabled,
    isEnabled
  };
})();
