/**
 * Xuân Đinh Mùi 2027 — Master Application Orchestrator
 * Module: window.Tet2027.App (classic deferred script; zero ES modules)
 *
 * Coordinates Act 1 (Envelope Gate) -> Act 2 (Festive Stage) -> Act 3 (Ink Peach Landscape),
 * Combined Typewriter Letter Modal, Adaptive Fireworks, Synthesized Spring Audio, and Dock.
 */
(function (global) {
  'use strict';

  var Tet = (global.Tet2027 = global.Tet2027 || {});

  var initialized = false;
  var userToggledAudio = false;

  var welcomeBurstTimers = [];
  var letterCueTimerId = null;

  /* ------------------------------------------------------------------------
     Safe Module Accessors
     ------------------------------------------------------------------------ */
  function getAudio() {
    return Tet.Audio || null;
  }

  function getFireworks() {
    return Tet.Fireworks || null;
  }

  function getFestiveStage() {
    return Tet.FestiveStage || null;
  }

  function getInkLandscape() {
    return Tet.InkLandscape || null;
  }

  function getLetterModal() {
    return Tet.LetterModal || null;
  }

  function isReducedMotion() {
    return typeof Tet.prefersReducedMotion === 'function' && Tet.prefersReducedMotion();
  }

  /* ------------------------------------------------------------------------
     Timer & Visual Cue Helpers
     ------------------------------------------------------------------------ */
  function clearWelcomeBursts() {
    for (var i = 0; i < welcomeBurstTimers.length; i++) {
      global.clearTimeout(welcomeBurstTimers[i]);
    }
    welcomeBurstTimers.length = 0;
  }

  function clearPaintingLetterCue() {
    if (letterCueTimerId !== null) {
      global.clearTimeout(letterCueTimerId);
      letterCueTimerId = null;
    }
    var btn = global.document && global.document.getElementById('btn-open-letter-painting');
    if (btn) {
      btn.classList.remove('is-inviting-pulse');
    }
  }

  function schedulePaintingLetterCue(shouldReplay) {
    clearPaintingLetterCue();
    if (isReducedMotion()) return;

    // Gentle non-blocking pulse after the peach tree finishes blooming (~3.85s)
    var delayMs = shouldReplay ? 3900 : 1200;
    letterCueTimerId = global.setTimeout(function () {
      letterCueTimerId = null;
      if (!Tet.state || Tet.state.currentScene !== 'painting' || Tet.state.letterOpen) {
        return;
      }
      var btn = global.document && global.document.getElementById('btn-open-letter-painting');
      if (btn) {
        btn.classList.add('is-inviting-pulse');
      }
    }, delayMs);
  }

  function closeLetterIfOpen() {
    var modal = getLetterModal();
    if (modal && typeof modal.isOpen === 'function' && modal.isOpen()) {
      modal.close();
    }
  }

  function openLetterModalFlow() {
    clearPaintingLetterCue();
    var audio = getAudio();
    if (audio && typeof audio.playChime === 'function') {
      audio.playChime();
    }
    var modal = getLetterModal();
    if (modal && typeof modal.open === 'function') {
      modal.open();
    }
  }

  function scheduleFestiveWelcomeBursts() {
    clearWelcomeBursts();
    var fw = getFireworks();
    if (!fw || typeof fw.burstAt !== 'function') return;

    var w = Math.max(global.innerWidth || 390, 320);
    var h = Math.max(global.innerHeight || 640, 320);

    var t1 = global.setTimeout(function () {
      if (!Tet.state || Tet.state.currentScene !== 'festive' || Tet.state.letterOpen) return;
      fw.burstAt(w * 0.24, h * 0.23);
    }, 280);

    var t2 = global.setTimeout(function () {
      if (!Tet.state || Tet.state.currentScene !== 'festive' || Tet.state.letterOpen) return;
      fw.burstAt(w * 0.76, h * 0.21);
    }, 540);

    welcomeBurstTimers.push(t1, t2);
  }

  /* ------------------------------------------------------------------------
     Act 1 (Envelope Gate) -> Act 2 (Festive Stage) Flow
     ------------------------------------------------------------------------ */
  function openEnvelopeFlow(ev) {
    if (ev && typeof ev.stopPropagation === 'function') {
      ev.stopPropagation();
    }

    if (!Tet.state || Tet.state.currentScene !== 'envelope') return;

    var stage = getFestiveStage();
    if (!stage || typeof stage.openEnvelope !== 'function') {
      Tet.state.hasOpenedEnvelope = true;
      Tet.setScene('festive', { source: 'envelope', fromEnvelope: true });
      return;
    }

    if (typeof stage.isOpening === 'function' && stage.isOpening()) {
      return;
    }

    // Gracefully enable Tet melody on first user gesture unless user manually muted it
    var audio = getAudio();
    if (audio) {
      if (!userToggledAudio && typeof audio.isEnabled === 'function' && !audio.isEnabled()) {
        audio.enable();
      }
      if (typeof audio.playSealOpen === 'function') {
        audio.playSealOpen();
      }
    }

    // Joyful 5-rocket celebration salvo as the wax seal opens & card slides up
    var fw = getFireworks();
    if (fw && typeof fw.celebrationSalvo === 'function') {
      fw.celebrationSalvo();
    }

    stage.openEnvelope(function () {
      if (Tet.state) {
        Tet.state.hasOpenedEnvelope = true;
      }
      // Guard against stale redirect if user switched scenes via dock mid-animation
      if (Tet.state && Tet.state.currentScene === 'envelope') {
        Tet.setScene('festive', { source: 'envelope', fromEnvelope: true });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Centralized Scene Synchronization ('scene:change')
     ------------------------------------------------------------------------ */
  function handleSceneChange(payload) {
    if (!payload) return;

    var fromScene = payload.from;
    var toScene = payload.to || payload.scene;
    var opts = payload.options || {};

    var stage = getFestiveStage();
    var ink = getInkLandscape();
    var fw = getFireworks();

    clearWelcomeBursts();
    clearPaintingLetterCue();

    // Cancel any mid-flight envelope animation if user navigated away directly
    if (
      fromScene === 'envelope' &&
      toScene !== 'envelope' &&
      stage &&
      typeof stage.isOpening === 'function' &&
      stage.isOpening()
    ) {
      stage.resetEnvelope();
    }

    if (toScene === 'envelope') {
      if (stage) {
        stage.resetEnvelope();
        stage.stopPlaqueCycle();
      }
      if (ink) {
        ink.pause();
      }
      if (fw) {
        fw.setMode('festive');
      }
      return;
    }

    if (toScene === 'festive') {
      if (ink) {
        ink.pause();
      }
      if (fw) {
        fw.setMode('festive');
      }
      if (stage) {
        stage.startPlaqueCycle();
      }
      if (fromScene === 'envelope') {
        scheduleFestiveWelcomeBursts();
      }
      return;
    }

    if (toScene === 'painting') {
      if (stage) {
        stage.stopPlaqueCycle();
      }
      if (fw) {
        fw.setMode('ink');
      }
      var shouldReplay = opts.replayReveal !== false;
      if (ink) {
        ink.start({ replayReveal: shouldReplay });
      }
      schedulePaintingLetterCue(shouldReplay);
    }
  }

  /* ------------------------------------------------------------------------
     Scene 3 Background Click Coordination (1 Petal Bloom + 1 Firework Burst)
     ------------------------------------------------------------------------ */
  function isPaintingInteractiveTarget(target) {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(
      target.closest(
        'button, a, input, textarea, select, [role="button"], [role="tab"], #ink-floating-cta, #btn-chibi-letter, .ink-char, #floating-dock, #letter-modal'
      )
    );
  }

  function handlePaintingSceneClick(ev) {
    if (!Tet.state || Tet.state.currentScene !== 'painting' || Tet.state.letterOpen) {
      return;
    }
    if (isPaintingInteractiveTarget(ev.target)) {
      return;
    }

    // Both InkLandscape.bloomAt (42ms dedupe) and Fireworks.burstAt (60ms dedupe)
    // guard against duplicate firing so a single tap yields exactly 1 petal bloom + 1 firework burst.
    var ink = getInkLandscape();
    if (ink && typeof ink.bloomAt === 'function') {
      ink.bloomAt(ev.clientX, ev.clientY);
    }

    var fw = getFireworks();
    if (fw && typeof fw.burstAt === 'function') {
      fw.burstAt(ev.clientX, ev.clientY);
    }
  }

  /* ------------------------------------------------------------------------
     DOM Event Wiring
     ------------------------------------------------------------------------ */
  function bindEnvelopeControls(doc) {
    var envMount = doc.getElementById('envelope-mount');
    var envPrompt = doc.getElementById('envelope-prompt');

    function handleEnvelopeKeydown(ev) {
      if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
        ev.preventDefault();
        openEnvelopeFlow(ev);
      }
    }

    if (envMount) {
      envMount.addEventListener('click', openEnvelopeFlow);
      envMount.addEventListener('keydown', handleEnvelopeKeydown);
    }

    if (envPrompt) {
      envPrompt.addEventListener('click', openEnvelopeFlow);
      envPrompt.addEventListener('keydown', handleEnvelopeKeydown);
    }
  }

  function bindFestiveStageControls(doc) {
    var btnEnterPainting = doc.getElementById('btn-enter-painting');
    var btnOpenLetterFestive = doc.getElementById('btn-open-letter-festive');

    if (btnEnterPainting) {
      btnEnterPainting.addEventListener('click', function () {
        var audio = getAudio();
        if (audio && typeof audio.playChime === 'function') {
          audio.playChime();
        }
        Tet.setScene('painting', { source: 'festive-cta', replayReveal: true });
      });
    }

    if (btnOpenLetterFestive) {
      btnOpenLetterFestive.addEventListener('click', function () {
        openLetterModalFlow();
      });
    }
  }

  function bindPaintingControls(doc) {
    var scenePainting = doc.getElementById('scene-painting');
    var btnOpenLetterPainting = doc.getElementById('btn-open-letter-painting');

    if (btnOpenLetterPainting) {
      btnOpenLetterPainting.addEventListener('click', function () {
        openLetterModalFlow();
      });
    }

    if (scenePainting) {
      scenePainting.addEventListener('click', handlePaintingSceneClick);
    }
  }

  function bindFloatingDock(doc) {
    var navEnvelope = doc.getElementById('nav-envelope');
    var navFestive = doc.getElementById('nav-festive');
    var navPainting = doc.getElementById('nav-painting');
    var navLetter = doc.getElementById('nav-letter');
    var navFirework = doc.getElementById('nav-firework');
    var navAudio = doc.getElementById('nav-audio');

    if (navEnvelope) {
      navEnvelope.addEventListener('click', function () {
        closeLetterIfOpen();
        var audio = getAudio();
        if (audio && typeof audio.playChime === 'function') {
          audio.playChime();
        }
        Tet.setScene('envelope', { source: 'dock' });
      });
    }

    if (navFestive) {
      navFestive.addEventListener('click', function () {
        closeLetterIfOpen();
        var audio = getAudio();
        if (audio && typeof audio.playChime === 'function') {
          audio.playChime();
        }
        Tet.setScene('festive', { source: 'dock' });
      });
    }

    if (navPainting) {
      navPainting.addEventListener('click', function () {
        closeLetterIfOpen();
        var audio = getAudio();
        if (audio && typeof audio.playChime === 'function') {
          audio.playChime();
        }
        Tet.setScene('painting', { source: 'dock', replayReveal: true });
      });
    }

    if (navLetter) {
      navLetter.addEventListener('click', function () {
        openLetterModalFlow();
      });
    }

    if (navFirework) {
      navFirework.addEventListener('click', function () {
        var fw = getFireworks();
        if (fw && typeof fw.celebrationSalvo === 'function') {
          fw.celebrationSalvo();
        }
        var audio = getAudio();
        if (audio && typeof audio.playFireworkPop === 'function') {
          audio.playFireworkPop(0.85);
        }
      });
    }

    if (navAudio) {
      navAudio.addEventListener('click', function (ev) {
        // Prevent bubbling to tet-audio.js fallback & fireworks click listener (zero double-toggle)
        ev.stopPropagation();
        userToggledAudio = true;
        var audio = getAudio();
        if (audio && typeof audio.toggle === 'function') {
          audio.toggle();
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     Master Bootstrap
     ------------------------------------------------------------------------ */
  function init() {
    if (initialized) return api;
    var doc = global.document;
    if (!doc) return api;

    initialized = true;

    // 1. Initialize all feature modules in deterministic dependency order
    var audio = getAudio();
    var fw = getFireworks();
    var stage = getFestiveStage();
    var ink = getInkLandscape();
    var modal = getLetterModal();

    if (audio && typeof audio.init === 'function') {
      audio.init();
    }
    if (fw && typeof fw.init === 'function') {
      fw.init();
    }
    if (stage && typeof stage.init === 'function') {
      stage.init();
    }
    if (ink && typeof ink.init === 'function') {
      ink.init();
    }
    if (modal && typeof modal.init === 'function') {
      modal.init();
    }

    // Ensure fireworks engine starts smoothly in festive mode on Act 1
    if (fw) {
      if (typeof fw.setMode === 'function') {
        fw.setMode(Tet.state && Tet.state.currentScene === 'painting' ? 'ink' : 'festive');
      }
      if (typeof fw.start === 'function') {
        fw.start();
      }
    }

    // 2. Wire centralized pub/sub bus listeners
    if (typeof Tet.on === 'function') {
      Tet.on('scene:change', handleSceneChange);
      Tet.on('letter:open-request', function () {
        openLetterModalFlow();
      });
      Tet.on('letter:state', function (payload) {
        if (payload && payload.open) {
          clearPaintingLetterCue();
        }
      });
    }

    // 3. Bind all interactive scene & dock controls
    bindEnvelopeControls(doc);
    bindFestiveStageControls(doc);
    bindPaintingControls(doc);
    bindFloatingDock(doc);

    return api;
  }

  function goToScene(sceneName, options) {
    closeLetterIfOpen();
    return Tet.setScene(sceneName, options || { source: 'api' });
  }

  function isUserAudioToggled() {
    return userToggledAudio;
  }

  var api = {
    init: init,
    openEnvelopeFlow: openEnvelopeFlow,
    goToScene: goToScene,
    isUserAudioToggled: isUserAudioToggled
  };

  Tet.App = api;

  // Boot automatically once DOM is ready
  if (global.document && global.document.readyState === 'loading') {
    global.document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
