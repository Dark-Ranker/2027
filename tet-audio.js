/**
 * Xuân Đinh Mùi 2027 — Synthesized Vietnamese Spring Pentatonic Web Audio Engine
 * Module: window.Tet2027.Audio
 * Zero external audio files — 100% Web Audio API synthesis
 * (Plucked Đàn Tranh harmonics + warm spring chimes + soft festive phách pulse + UI SFX)
 */
(function (global) {
  'use strict';

  var Tet = (global.Tet2027 = global.Tet2027 || {});

  var initialized = false;
  var enabled = false;
  var isSchedulerRunning = false;
  var handledClickInTick = false;

  var audioBtn = null;
  var ctx = null;
  var masterGain = null;
  var musicBus = null;
  var sfxBus = null;
  var noiseBuffer = null;

  var schedulerTimerId = null;
  var currentStep = 0;
  var nextStepTime = 0;
  var lastPopTime = 0;
  var lastChimeTime = 0;
  var lastSealTime = 0;
  var gestureUnlockBound = false;

  var TARGET_MASTER_GAIN = 0.16;
  var STEP_DURATION = 60 / 108 / 2; // 108 BPM eighth-note (~0.2778s)
  var LOOKAHEAD_MS = 60;
  var SCHEDULE_AHEAD_SEC = 0.18;

  /* ------------------------------------------------------------------------
     G Major Pentatonic Scale Frequencies (Vietnamese Spring Đàn Tranh Tuning)
     ------------------------------------------------------------------------ */
  var NOTE = {
    D3: 146.83,
    E3: 164.81,
    G3: 196.0,
    A3: 220.0,
    B3: 246.94,
    D4: 293.66,
    E4: 329.63,
    G4: 392.0,
    A4: 440.0,
    B4: 493.88,
    D5: 587.33,
    E5: 659.25,
    G5: 783.99,
    A5: 880.0,
    B5: 987.77,
    D6: 1174.66,
    G6: 1567.98
  };

  /* ------------------------------------------------------------------------
     64-Step Joyful Vietnamese Spring Melody (A - A' - B - A'' Cycle)
     Each entry: null | { n: freq, d?: durationSteps, g?: graceFromFreq, v?: velocity }
     ------------------------------------------------------------------------ */
  var MELODY_STEPS = [
    // Phrase A: Xuân về rộn ràng (0..15)
    { n: NOTE.G4, d: 2, v: 0.9 },
    null,
    { n: NOTE.A4, d: 1.4, v: 0.8 },
    { n: NOTE.B4, d: 1.4, v: 0.85 },
    { n: NOTE.D5, d: 2.2, g: NOTE.B4, v: 0.95 },
    null,
    { n: NOTE.E5, d: 1.5, v: 0.88 },
    { n: NOTE.D5, d: 1.4, v: 0.82 },
    { n: NOTE.B4, d: 2.0, v: 0.86 },
    null,
    { n: NOTE.A4, d: 1.4, v: 0.78 },
    { n: NOTE.G4, d: 1.4, v: 0.82 },
    { n: NOTE.A4, d: 3.2, g: NOTE.G4, v: 0.88 },
    null,
    null,
    null,

    // Phrase A': Hoa đào khoe sắc (16..31)
    { n: NOTE.B4, d: 2, v: 0.9 },
    null,
    { n: NOTE.D5, d: 1.4, v: 0.85 },
    { n: NOTE.E5, d: 1.4, v: 0.9 },
    { n: NOTE.G5, d: 2.4, g: NOTE.E5, v: 1.0 },
    null,
    { n: NOTE.E5, d: 1.5, v: 0.86 },
    { n: NOTE.D5, d: 1.5, v: 0.84 },
    { n: NOTE.E5, d: 2.0, v: 0.9 },
    null,
    { n: NOTE.D5, d: 1.4, v: 0.82 },
    { n: NOTE.B4, d: 1.4, v: 0.8 },
    { n: NOTE.D5, d: 3.2, g: NOTE.B4, v: 0.92 },
    null,
    null,
    null,

    // Phrase B: An khang muôn nhà (32..47)
    { n: NOTE.G5, d: 2.2, g: NOTE.E5, v: 0.98 },
    null,
    { n: NOTE.A5, d: 1.4, v: 0.9 },
    { n: NOTE.G5, d: 1.5, v: 0.88 },
    { n: NOTE.E5, d: 2.2, v: 0.9 },
    null,
    { n: NOTE.D5, d: 1.4, v: 0.82 },
    { n: NOTE.E5, d: 1.5, v: 0.88 },
    { n: NOTE.G5, d: 2.0, v: 0.94 },
    null,
    { n: NOTE.E5, d: 1.4, v: 0.84 },
    { n: NOTE.D5, d: 1.4, v: 0.82 },
    { n: NOTE.B4, d: 2.0, v: 0.85 },
    null,
    { n: NOTE.A4, d: 1.8, v: 0.78 },
    null,

    // Phrase A'': Sum vầy bình an (48..63)
    { n: NOTE.G4, d: 2.0, v: 0.88 },
    null,
    { n: NOTE.A4, d: 1.4, v: 0.82 },
    { n: NOTE.B4, d: 1.4, v: 0.86 },
    { n: NOTE.D5, d: 2.0, g: NOTE.B4, v: 0.94 },
    null,
    { n: NOTE.E5, d: 1.4, v: 0.9 },
    { n: NOTE.G5, d: 1.8, v: 0.95 },
    { n: NOTE.E5, d: 2.0, v: 0.86 },
    null,
    { n: NOTE.D5, d: 1.4, v: 0.82 },
    { n: NOTE.B4, d: 1.4, v: 0.8 },
    { n: NOTE.G4, d: 3.6, g: NOTE.A4, v: 0.94 },
    null,
    null,
    null
  ];

  // Warm bass / fifth accompaniment pluck map indexed by step (0..63)
  var BASS_MAP = {
    0: [NOTE.G3, NOTE.D4],
    8: [NOTE.E3, NOTE.B3],
    12: [NOTE.D3, NOTE.A3],
    16: [NOTE.G3, NOTE.D4],
    24: [NOTE.E3, NOTE.B3],
    28: [NOTE.D3, NOTE.A3],
    32: [NOTE.G3, NOTE.D4],
    36: [NOTE.E3, NOTE.B3],
    40: [NOTE.A3, NOTE.E4],
    44: [NOTE.D3, NOTE.A3],
    48: [NOTE.G3, NOTE.D4],
    56: [NOTE.E3, NOTE.B3],
    60: [NOTE.G3, NOTE.D4]
  };

  // Sparkling spring temple bell accents on phrase landmarks
  var CHIME_MAP = {
    0: NOTE.G5,
    16: NOTE.D6,
    32: NOTE.G5,
    48: NOTE.B5,
    60: NOTE.G6
  };

  /* ------------------------------------------------------------------------
     Pure Inline SVG Speaker Icons for #nav-audio
     ------------------------------------------------------------------------ */
  function renderAudioButtonUi() {
    if (!audioBtn) {
      audioBtn = global.document && global.document.getElementById('nav-audio');
    }
    if (!audioBtn) return;

    var labelText = enabled ? 'Tắt nhạc Xuân' : 'Bật nhạc Xuân';
    audioBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    audioBtn.setAttribute('aria-label', labelText);
    audioBtn.setAttribute('title', labelText);

    var srSpan =
      '<span style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;">' +
      labelText +
      '</span>';

    if (enabled) {
      audioBtn.innerHTML =
        '<svg class="dock-audio-svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
        '  <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>' +
        '  <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>' +
        '</svg>' +
        srSpan;
    } else {
      audioBtn.innerHTML =
        '<svg class="dock-audio-svg" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
        '  <line x1="23" y1="9" x2="17" y2="15"></line>' +
        '  <line x1="17" y1="9" x2="23" y2="15"></line>' +
        '</svg>' +
        srSpan;
    }
  }

  /* ------------------------------------------------------------------------
     Web Audio Context & Warm Courtyard Signal Graph
     ------------------------------------------------------------------------ */
  function ensureContext() {
    if (ctx) return ctx;
    var AudioCtx = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      ctx = new AudioCtx();
    } catch (_err) {
      return null;
    }

    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.connect(ctx.destination);

    // Music bus -> warm analog-style lowpass -> master + subtle courtyard echo
    musicBus = ctx.createGain();
    musicBus.gain.setValueAtTime(1.0, ctx.currentTime);

    var warmFilter = ctx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.setValueAtTime(3200, ctx.currentTime);
    warmFilter.Q.setValueAtTime(0.65, ctx.currentTime);

    musicBus.connect(warmFilter);
    warmFilter.connect(masterGain);

    // Gentle filtered spring courtyard echo for lush đàn tranh sustain
    var delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.setValueAtTime(0.285, ctx.currentTime);

    var delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(1750, ctx.currentTime);

    var delayFeedback = ctx.createGain();
    delayFeedback.gain.setValueAtTime(0.25, ctx.currentTime);

    var delayWet = ctx.createGain();
    delayWet.gain.setValueAtTime(0.2, ctx.currentTime);

    warmFilter.connect(delayNode);
    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(delayWet);
    delayWet.connect(masterGain);

    // Dedicated SFX bus routed cleanly through masterGain
    sfxBus = ctx.createGain();
    sfxBus.gain.setValueAtTime(1.15, ctx.currentTime);
    sfxBus.connect(masterGain);

    // Pre-generate short filtered-noise buffer for soft muffled firework pops
    var sampleCount = Math.floor(ctx.sampleRate * 0.22);
    noiseBuffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    var data = noiseBuffer.getChannelData(0);
    for (var i = 0; i < sampleCount; i++) {
      var decay = Math.pow(1 - i / sampleCount, 1.8);
      data[i] = (Math.random() * 2 - 1) * decay;
    }

    return ctx;
  }

  function rampMasterGain(target, durationSec) {
    if (!ctx || !masterGain) return;
    var now = ctx.currentTime;
    var dur = Math.max(durationSec || 0.08, 0.015);
    try {
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
      masterGain.gain.exponentialRampToValueAtTime(Math.max(target, 0.0001), now + dur);
    } catch (_err) {
      masterGain.gain.setValueAtTime(target, now);
    }
  }

  /* ------------------------------------------------------------------------
     Synthesized Acoustic Instruments (Zero Harsh Clicks / Zero Buzz)
     ------------------------------------------------------------------------ */
  function triggerDanTranhPluck(freq, startTime, durationSec, velocity, graceFrom, destination) {
    if (!ctx) return;
    var dest = destination || musicBus;
    var vel = velocity || 0.85;
    var dur = Math.max(durationSec || 0.75, 0.35);

    var voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.0001, startTime);
    voiceGain.gain.linearRampToValueAtTime(0.32 * vel, startTime + 0.011);
    voiceGain.gain.exponentialRampToValueAtTime(0.07 * vel, startTime + dur * 0.42);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    // Subtle brightness decay filter mimicking a plucked silk/steel zither string
    var pluckFilter = ctx.createBiquadFilter();
    pluckFilter.type = 'lowpass';
    pluckFilter.frequency.setValueAtTime(Math.min(freq * 6.5, 4200), startTime);
    pluckFilter.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.9, 620), startTime + dur * 0.85);

    voiceGain.connect(pluckFilter);
    pluckFilter.connect(dest);

    // Warm fundamental triangle oscillator
    var osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    if (graceFrom) {
      osc1.frequency.setValueAtTime(graceFrom, startTime);
      osc1.frequency.exponentialRampToValueAtTime(freq, startTime + 0.032);
    } else {
      osc1.frequency.setValueAtTime(freq, startTime);
    }
    osc1.connect(voiceGain);

    // Soft 2nd harmonic sine shimmer
    var osc2 = ctx.createOscillator();
    var h2Gain = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, startTime);
    h2Gain.gain.setValueAtTime(0.0001, startTime);
    h2Gain.gain.linearRampToValueAtTime(0.095 * vel, startTime + 0.009);
    h2Gain.gain.exponentialRampToValueAtTime(0.0001, startTime + dur * 0.58);
    osc2.connect(h2Gain);
    h2Gain.connect(pluckFilter);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + dur + 0.04);
    osc2.stop(startTime + dur + 0.04);
  }

  function triggerWarmAccompaniment(freqs, startTime) {
    if (!ctx || !freqs) return;
    for (var i = 0; i < freqs.length; i++) {
      var f = freqs[i];
      var offset = i * 0.032;
      var t = startTime + offset;
      var dur = 1.35;

      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.16 : 0.11, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      var osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);

      osc.connect(g);
      g.connect(musicBus);

      osc.start(t);
      osc.stop(t + dur + 0.04);
    }
  }

  function triggerSpringBell(freq, startTime, gainScale, destination) {
    if (!ctx) return;
    var dest = destination || musicBus;
    var scale = gainScale || 0.12;
    var dur = 1.45;

    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(scale, startTime + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    osc.connect(g);
    g.connect(dest);

    // Subtle crystalline octave harmonic
    var over = ctx.createOscillator();
    var og = ctx.createGain();
    over.type = 'sine';
    over.frequency.setValueAtTime(freq * 2, startTime);
    og.gain.setValueAtTime(0.0001, startTime);
    og.gain.linearRampToValueAtTime(scale * 0.28, startTime + 0.006);
    og.gain.exponentialRampToValueAtTime(0.0001, startTime + dur * 0.45);

    over.connect(og);
    og.connect(dest);

    osc.start(startTime);
    over.start(startTime);
    osc.stop(startTime + dur + 0.04);
    over.stop(startTime + dur + 0.04);
  }

  function triggerFestiveClapper(startTime, accent) {
    if (!ctx) return;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    var bp = ctx.createBiquadFilter();

    osc.type = 'triangle';
    var baseFreq = accent ? 680 : 540;
    osc.frequency.setValueAtTime(baseFreq, startTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.56, startTime + 0.036);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(baseFreq * 1.1, startTime);
    bp.Q.setValueAtTime(2.4, startTime);

    var vol = accent ? 0.065 : 0.042;
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(vol, startTime + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.055);

    osc.connect(bp);
    bp.connect(g);
    g.connect(musicBus);

    osc.start(startTime);
    osc.stop(startTime + 0.065);
  }

  /* ------------------------------------------------------------------------
     Precision Lookahead Melody Scheduler
     ------------------------------------------------------------------------ */
  function scheduleStep(stepIndex, stepTime) {
    var note = MELODY_STEPS[stepIndex];
    if (note) {
      var durSec = Math.max((note.d || 1.5) * STEP_DURATION * 1.45, 0.45);
      triggerDanTranhPluck(note.n, stepTime, durSec, note.v || 0.85, note.g || null, musicBus);
    }

    var bassChord = BASS_MAP[stepIndex];
    if (bassChord) {
      triggerWarmAccompaniment(bassChord, stepTime);
    }

    var chimeFreq = CHIME_MAP[stepIndex];
    if (chimeFreq) {
      triggerSpringBell(chimeFreq, stepTime + 0.015, 0.085, musicBus);
    }

    // Soft festive Vietnamese phách rhythm pulse
    if (stepIndex % 8 === 4) {
      triggerFestiveClapper(stepTime, true);
    } else if (stepIndex % 16 === 14) {
      triggerFestiveClapper(stepTime, false);
    }
  }

  function runSchedulerTick() {
    if (!isSchedulerRunning || !ctx || ctx.state !== 'running') return;

    while (nextStepTime < ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      scheduleStep(currentStep, nextStepTime);
      nextStepTime += STEP_DURATION;
      currentStep = (currentStep + 1) % MELODY_STEPS.length;
    }
  }

  function startScheduler() {
    if (isSchedulerRunning || !ctx) return;
    isSchedulerRunning = true;
    nextStepTime = ctx.currentTime + 0.06;
    if (schedulerTimerId !== null) {
      global.clearInterval(schedulerTimerId);
    }
    schedulerTimerId = global.setInterval(runSchedulerTick, LOOKAHEAD_MS);
    runSchedulerTick();
  }

  function stopScheduler() {
    isSchedulerRunning = false;
    if (schedulerTimerId !== null) {
      global.clearInterval(schedulerTimerId);
      schedulerTimerId = null;
    }
  }

  /* ------------------------------------------------------------------------
     Browser Autoplay Policy & Visibility Lifecycle Handling
     ------------------------------------------------------------------------ */
  function unbindGestureUnlock() {
    if (!gestureUnlockBound) return;
    gestureUnlockBound = false;
    global.removeEventListener('pointerdown', handleGestureUnlock, true);
    global.removeEventListener('keydown', handleGestureUnlock, true);
    global.removeEventListener('touchstart', handleGestureUnlock, true);
  }

  function handleGestureUnlock() {
    unbindGestureUnlock();
    if (!enabled || global.document.hidden) return;
    var c = ensureContext();
    if (!c) return;
    c.resume().then(function () {
      if (!enabled || global.document.hidden) return;
      rampMasterGain(TARGET_MASTER_GAIN, 0.25);
      startScheduler();
    }).catch(function () {
      // Wait for next explicit interaction
    });
  }

  function bindGestureUnlock() {
    if (gestureUnlockBound) return;
    gestureUnlockBound = true;
    global.addEventListener('pointerdown', handleGestureUnlock, true);
    global.addEventListener('keydown', handleGestureUnlock, true);
    global.addEventListener('touchstart', handleGestureUnlock, true);
  }

  function handleVisibilityChange() {
    if (!ctx) return;
    if (global.document.hidden) {
      stopScheduler();
      rampMasterGain(0.0001, 0.12);
    } else if (enabled) {
      ctx.resume().then(function () {
        if (!enabled || global.document.hidden) return;
        rampMasterGain(TARGET_MASTER_GAIN, 0.28);
        startScheduler();
      }).catch(function () {
        bindGestureUnlock();
      });
    }
  }

  function markClickHandledInTick() {
    handledClickInTick = true;
    global.setTimeout(function () {
      handledClickInTick = false;
    }, 0);
  }

  // Fallback bubble-phase listener on window so #nav-audio always works
  // without ever double-toggling if app.js also binds #nav-audio directly.
  function handleWindowClickFallback(e) {
    var target = e.target && e.target.closest ? e.target.closest('#nav-audio') : null;
    if (!target) return;
    if (handledClickInTick) return;
    toggle();
  }

  /* ------------------------------------------------------------------------
     Gentle UI & Celebration Sound Effects (Active Only When Audio Enabled)
     ------------------------------------------------------------------------ */
  function canPlaySfx() {
    if (!enabled || global.document.hidden) return false;
    var c = ensureContext();
    if (!c) return false;
    if (c.state === 'suspended') {
      c.resume().catch(function () {});
      return false;
    }
    return c.state === 'running';
  }

  function scheduleSealArpeggio() {
    if (!ctx || !enabled || global.document.hidden || ctx.state !== 'running') return;
    var now = ctx.currentTime;
    if (now - lastSealTime < 0.08) return;
    lastSealTime = now;
    var start = now + 0.01;
    var arp = [NOTE.G4, NOTE.A4, NOTE.B4, NOTE.D5, NOTE.G5];
    for (var i = 0; i < arp.length; i++) {
      triggerDanTranhPluck(arp[i], start + i * 0.062, 0.95, 0.72 + i * 0.05, null, sfxBus);
    }
    triggerSpringBell(NOTE.D6, start + 0.34, 0.16, sfxBus);
  }

  function playSealOpen() {
    if (!enabled || global.document.hidden) return;
    var c = ensureContext();
    if (!c) return;
    if (c.state === 'running') {
      scheduleSealArpeggio();
    } else if (c.state === 'suspended' && typeof c.resume === 'function') {
      c.resume().then(function () {
        scheduleSealArpeggio();
      }).catch(function () {});
    }
  }

  function playFireworkPop(intensity) {
    if (!canPlaySfx()) return;
    var now = ctx.currentTime;
    // Gentle throttle so 5-rocket salvos sound lush and musical, never clipping
    if (now - lastPopTime < 0.085) return;
    lastPopTime = now;

    var level = typeof intensity === 'number' ? Math.max(0.18, Math.min(intensity, 1)) : 0.75;

    // 1. Soft muffled festive burst thump/crackle
    if (noiseBuffer) {
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer;

      var lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.setValueAtTime(620 + Math.random() * 420, now);
      lp.Q.setValueAtTime(0.9, now);

      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.24 * level, now + 0.009);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

      src.connect(lp);
      lp.connect(g);
      g.connect(sfxBus);

      src.start(now);
      src.stop(now + 0.18);
    }

    // 2. Delicate soft low thump
    var boom = ctx.createOscillator();
    var boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(165, now);
    boom.frequency.exponentialRampToValueAtTime(52, now + 0.12);

    boomGain.gain.setValueAtTime(0.0001, now);
    boomGain.gain.linearRampToValueAtTime(0.22 * level, now + 0.008);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    boom.connect(boomGain);
    boomGain.connect(sfxBus);
    boom.start(now);
    boom.stop(now + 0.16);

    // 3. Tiny pentatonic sparkle twinkle after the bloom
    var sparkleNotes = [NOTE.G5, NOTE.A5, NOTE.B5, NOTE.D6, NOTE.G6];
    var pickNote = sparkleNotes[Math.floor(Math.random() * sparkleNotes.length)];
    triggerSpringBell(pickNote, now + 0.045, 0.065 * level, sfxBus);
  }

  function playChime() {
    if (!canPlaySfx()) return;
    var now = ctx.currentTime;
    if (now - lastChimeTime < 0.08) return;
    lastChimeTime = now;
    var start = now + 0.005;
    triggerSpringBell(NOTE.D5, start, 0.16, sfxBus);
    triggerSpringBell(NOTE.A5, start + 0.055, 0.08, sfxBus);
  }

  /* ------------------------------------------------------------------------
     Public API
     ------------------------------------------------------------------------ */
  function enable() {
    if (!initialized) {
      init();
    }
    markClickHandledInTick();
    enabled = true;

    if (typeof Tet.setAudioEnabled === 'function') {
      Tet.setAudioEnabled(true);
    } else if (Tet.state) {
      Tet.state.audioEnabled = true;
    }
    renderAudioButtonUi();

    var c = ensureContext();
    if (!c) return true;

    var startPlayback = function () {
      if (!enabled || global.document.hidden) return;
      rampMasterGain(TARGET_MASTER_GAIN, 0.24);
      startScheduler();
    };

    if (c.state === 'running') {
      startPlayback();
    } else if (typeof c.resume === 'function') {
      c.resume().then(function () {
        if (c.state === 'running') {
          startPlayback();
        } else {
          bindGestureUnlock();
        }
      }).catch(function () {
        bindGestureUnlock();
      });
    } else {
      bindGestureUnlock();
    }

    return true;
  }

  function disable() {
    if (!initialized) {
      init();
    }
    markClickHandledInTick();
    enabled = false;
    unbindGestureUnlock();
    stopScheduler();

    if (ctx && masterGain) {
      rampMasterGain(0.0001, 0.14);
    }

    if (typeof Tet.setAudioEnabled === 'function') {
      Tet.setAudioEnabled(false);
    } else if (Tet.state) {
      Tet.state.audioEnabled = false;
    }
    renderAudioButtonUi();

    return false;
  }

  function toggle() {
    if (enabled) {
      return disable();
    }
    return enable();
  }

  function isEnabled() {
    return enabled;
  }

  function init() {
    if (initialized) return api;
    var doc = global.document;
    if (!doc) return api;

    initialized = true;
    audioBtn = doc.getElementById('nav-audio');
    enabled = Boolean(Tet.state && Tet.state.audioEnabled);

    renderAudioButtonUi();

    doc.addEventListener('visibilitychange', handleVisibilityChange);
    global.addEventListener('click', handleWindowClickFallback, false);

    return api;
  }

  var api = {
    init: init,
    toggle: toggle,
    enable: enable,
    disable: disable,
    isEnabled: isEnabled,
    playSealOpen: playSealOpen,
    playFireworkPop: playFireworkPop,
    playChime: playChime
  };

  Tet.Audio = api;
})(window);
