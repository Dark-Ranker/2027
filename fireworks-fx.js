/**
 * Xuân Đinh Mùi 2027 — Interactive Adaptive Canvas Fireworks Engine
 * Module: window.Tet2027.Fireworks
 * Zero external images — 100% High-DPI Canvas 2D physics & festive artistry
 */
(function (global) {
  'use strict';

  var Tet = (global.Tet2027 = global.Tet2027 || {});

  var canvas = null;
  var ctx = null;
  var viewWidth = 0;
  var viewHeight = 0;
  var dpr = 1;

  var initialized = false;
  var isRunning = false;
  var rafId = null;
  var lastFrameTime = 0;
  var autoLaunchTimer = 0;
  var mode = 'festive'; // 'festive' | 'ink'

  var rockets = [];
  var particles = [];
  var flashes = [];
  var salvoTimeouts = [];

  var MAX_PARTICLES = 900;
  var lastBurstMeta = { time: 0, x: -999, y: -999 };

  /* ------------------------------------------------------------------------
     Dual-Scene Color Palettes
     - 'festive': vivid imperial gold, crimson-rose, sakura pink, ivory, jade
     - 'ink': refined vermilion, antique gold, coral blossom, soft jade (crisp on light paper)
     ------------------------------------------------------------------------ */
  var PALETTES = {
    festive: {
      gold: ['#fff4cc', '#ffe28a', '#f5b83d', '#ffd24c'],
      crimson: ['#ff5a6e', '#ff3b54', '#ffb3c6', '#ffe28a'],
      sakura: ['#ffb3c6', '#ffd6e2', '#fffdf4', '#ff7b93'],
      emerald: ['#5be5a8', '#ffe28a', '#fff4cc', '#9af3cb'],
      ivory: ['#fffdf4', '#ffe28a', '#ffb3c6', '#f5b83d']
    },
    ink: {
      vermilion: ['#c8372d', '#b92821', '#ea6b59', '#d69324'],
      gold: ['#d69324', '#b87616', '#e0a93b', '#c8372d'],
      coral: ['#ea6b59', '#d94e43', '#d69324', '#b92821'],
      jade: ['#397a58', '#4f916c', '#d69324', '#c8372d'],
      blossom: ['#d94b57', '#ea6b59', '#c8372d', '#d69324']
    }
  };

  var PATTERNS = ['chrysanthemum', 'willow', 'double-ring', 'blossom-ring', 'heart-ring'];

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function isReducedMotion() {
    return typeof Tet.prefersReducedMotion === 'function' && Tet.prefersReducedMotion();
  }

  function pickPaletteColors(preferredTheme) {
    var bank = PALETTES[mode] || PALETTES.festive;
    if (preferredTheme && bank[preferredTheme]) {
      return bank[preferredTheme];
    }
    var keys = Object.keys(bank);
    return bank[pick(keys)];
  }

  function pickPattern() {
    var r = Math.random();
    if (r < 0.34) return 'chrysanthemum';
    if (r < 0.56) return 'double-ring';
    if (r < 0.78) return 'blossom-ring';
    if (r < 0.92) return 'willow';
    return 'heart-ring';
  }

  function getNextAutoDelay() {
    var reduced = isReducedMotion();
    if (mode === 'ink') {
      return reduced ? rand(10.0, 14.0) : rand(4.5, 6.5);
    }
    return reduced ? rand(7.0, 10.0) : rand(1.6, 2.5);
  }

  /* ------------------------------------------------------------------------
     Canvas Sizing (High-DPI capped at 2)
     ------------------------------------------------------------------------ */
  function resizeCanvas() {
    if (!canvas) return;
    dpr = Math.min(global.devicePixelRatio || 1, 2);
    viewWidth = Math.max(global.innerWidth || 320, 1);
    viewHeight = Math.max(global.innerHeight || 320, 1);

    canvas.width = Math.round(viewWidth * dpr);
    canvas.height = Math.round(viewHeight * dpr);
    canvas.style.width = viewWidth + 'px';
    canvas.style.height = viewHeight + 'px';

    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  /* ------------------------------------------------------------------------
     Particle & Flash Creation Helpers
     ------------------------------------------------------------------------ */
  function trimParticlesIfNeeded(incomingCount) {
    var overflow = particles.length + incomingCount - MAX_PARTICLES;
    if (overflow > 0) {
      particles.splice(0, Math.min(overflow, particles.length));
    }
  }

  function createParticle(opts) {
    return {
      x: opts.x,
      y: opts.y,
      vx: opts.vx,
      vy: opts.vy,
      color: opts.color,
      size: opts.size || 2.1,
      alpha: opts.alpha !== undefined ? opts.alpha : 1,
      life: 0,
      maxLife: opts.maxLife || 1.25,
      drag: opts.drag !== undefined ? opts.drag : 0.968,
      gravity: opts.gravity !== undefined ? opts.gravity : 92,
      twinkle: Boolean(opts.twinkle),
      twinklePhase: rand(0, Math.PI * 2),
      trailMax: opts.trailMax !== undefined ? opts.trailMax : 6,
      trail: [{ x: opts.x, y: opts.y }],
      kind: opts.kind || 'spark',
      modeAtBirth: mode
    };
  }

  function spawnBloomFlash(x, y, color, radius) {
    flashes.push({
      x: x,
      y: y,
      color: color,
      radius: radius || (mode === 'ink' ? 54 : 76),
      ringRadius: 8,
      maxRingRadius: (radius || 64) * 1.35,
      life: 0,
      maxLife: mode === 'ink' ? 0.42 : 0.38,
      modeAtBirth: mode
    });
  }

  function notifyPopAudio(intensity) {
    if (Tet.Audio && typeof Tet.Audio.playFireworkPop === 'function') {
      Tet.Audio.playFireworkPop(intensity);
    }
  }

  /* ------------------------------------------------------------------------
     Shell Burst Patterns
     ------------------------------------------------------------------------ */
  function explodeShell(x, y, options) {
    var opts = options || {};
    var pattern = opts.pattern || pickPattern();
    var reduced = isReducedMotion();
    var isInk = mode === 'ink';
    var scale = (opts.scale || 1) * (viewWidth < 520 ? 0.8 : 1);
    var densityFactor = (reduced ? 0.62 : 1) * (isInk ? 0.78 : 1);
    var colors = opts.colors || pickPaletteColors(pattern === 'willow' ? 'gold' : null);
    var primaryColor = colors[0];

    spawnBloomFlash(x, y, primaryColor, (isInk ? 48 : 74) * scale);

    if (opts.soundIntensity !== 0) {
      notifyPopAudio(opts.soundIntensity || (opts.manual ? 0.85 : 0.4));
    }

    var count;
    var i;
    var angle;
    var speed;

    if (pattern === 'willow') {
      count = Math.round(58 * densityFactor);
      trimParticlesIfNeeded(count + 14);
      var willowPalette = PALETTES[mode].gold;
      for (i = 0; i < count; i++) {
        angle = (Math.PI * 2 * i) / count + rand(-0.08, 0.08);
        speed = rand(72, 185) * scale;
        particles.push(
          createParticle({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - rand(15, 42),
            color: pick(willowPalette),
            size: rand(1.6, 2.5),
            maxLife: rand(1.55, 2.25),
            drag: 0.962,
            gravity: isInk ? 118 : 138,
            twinkle: true,
            trailMax: 9,
            kind: 'willow'
          })
        );
      }
    } else if (pattern === 'double-ring') {
      var outerCount = Math.round(44 * densityFactor);
      var innerCount = Math.round(24 * densityFactor);
      trimParticlesIfNeeded(outerCount + innerCount + 12);
      var outerColor = colors[0];
      var innerColor = colors[1] || colors[0];

      for (i = 0; i < outerCount; i++) {
        angle = (Math.PI * 2 * i) / outerCount + rand(-0.04, 0.04);
        speed = rand(155, 198) * scale;
        particles.push(
          createParticle({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: i % 3 === 0 ? colors[2] || outerColor : outerColor,
            size: rand(1.9, 2.8),
            maxLife: rand(1.05, 1.48),
            drag: 0.958,
            gravity: 78,
            twinkle: i % 2 === 0,
            trailMax: 7
          })
        );
      }

      for (i = 0; i < innerCount; i++) {
        angle = (Math.PI * 2 * i) / innerCount + Math.PI / innerCount;
        speed = rand(76, 108) * scale;
        particles.push(
          createParticle({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: innerColor,
            size: rand(1.6, 2.4),
            maxLife: rand(0.92, 1.32),
            drag: 0.955,
            gravity: 68,
            twinkle: true,
            trailMax: 5
          })
        );
      }
    } else if (pattern === 'blossom-ring') {
      // 5-petal peach / apricot blossom geometry
      count = Math.round(60 * densityFactor);
      var pistilCount = Math.round(14 * densityFactor);
      trimParticlesIfNeeded(count + pistilCount);
      var rotOffset = rand(0, Math.PI * 2);
      var petalColor = colors[0];
      var edgeColor = colors[2] || colors[1] || petalColor;

      for (i = 0; i < count; i++) {
        angle = (Math.PI * 2 * i) / count;
        var petalRadius = 0.72 + 0.34 * Math.cos(5 * angle + rotOffset);
        speed = (152 * petalRadius + rand(-10, 10)) * scale;
        particles.push(
          createParticle({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: petalRadius > 0.88 ? petalColor : edgeColor,
            size: rand(1.8, 2.7),
            maxLife: rand(1.12, 1.56),
            drag: 0.956,
            gravity: 66,
            twinkle: true,
            trailMax: 6
          })
        );
      }

      // Shimmering golden flower center
      var centerPalette = PALETTES[mode].gold;
      for (i = 0; i < pistilCount; i++) {
        angle = rand(0, Math.PI * 2);
        speed = rand(26, 68) * scale;
        particles.push(
          createParticle({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: pick(centerPalette),
            size: rand(1.5, 2.2),
            maxLife: rand(0.85, 1.25),
            drag: 0.95,
            gravity: 56,
            twinkle: true,
            trailMax: 4
          })
        );
      }
    } else if (pattern === 'heart-ring') {
      count = Math.round(50 * densityFactor);
      trimParticlesIfNeeded(count + 12);
      var heartColors = mode === 'ink' ? PALETTES.ink.coral : PALETTES.festive.sakura;
      for (i = 0; i < count; i++) {
        var t = (Math.PI * 2 * i) / count;
        var hx = 16 * Math.pow(Math.sin(t), 3);
        var hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        var mult = 9.4 * scale;
        particles.push(
          createParticle({
            x: x,
            y: y,
            vx: hx * mult + rand(-8, 8),
            vy: hy * mult + rand(-8, 8),
            color: i % 4 === 0 ? heartColors[2] : heartColors[0],
            size: rand(1.9, 2.7),
            maxLife: rand(1.15, 1.62),
            drag: 0.956,
            gravity: 64,
            twinkle: true,
            trailMax: 6
          })
        );
      }
    } else {
      // Classic radiant chrysanthemum starburst
      count = Math.round(64 * densityFactor);
      trimParticlesIfNeeded(count + 14);
      for (i = 0; i < count; i++) {
        angle = (Math.PI * 2 * i) / count + rand(-0.07, 0.07);
        var layerSpeed = i % 3 === 0 ? rand(75, 130) : rand(140, 215);
        speed = layerSpeed * scale;
        particles.push(
          createParticle({
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: pick(colors),
            size: rand(1.7, 2.8),
            maxLife: rand(1.05, 1.58),
            drag: 0.96,
            gravity: 88,
            twinkle: i % 2 === 0,
            trailMax: 7
          })
        );
      }
    }

    // Add a handful of delicate lingering golden embers for atmosphere
    var emberCount = Math.round((isInk ? 12 : 10) * (reduced ? 0.5 : 1));
    var emberColors = PALETTES[mode].gold;
    for (i = 0; i < emberCount; i++) {
      angle = rand(0, Math.PI * 2);
      speed = rand(18, 72) * scale;
      particles.push(
        createParticle({
          x: x,
          y: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - rand(8, 28),
          color: pick(emberColors),
          size: rand(1.2, 2.0),
          maxLife: rand(1.5, 2.4),
          drag: 0.975,
          gravity: 34,
          twinkle: true,
          trailMax: 3,
          kind: 'ember'
        })
      );
    }
  }

  /* ------------------------------------------------------------------------
     Rising Rockets
     ------------------------------------------------------------------------ */
  function launchRocket(targetX, targetY, options) {
    var opts = options || {};
    var safeW = Math.max(viewWidth, 320);
    var safeH = Math.max(viewHeight, 320);

    var tx = targetX !== undefined ? targetX : rand(safeW * 0.14, safeW * 0.86);
    var ty = targetY !== undefined ? targetY : rand(safeH * 0.14, safeH * 0.44);
    var startX = opts.startX !== undefined ? opts.startX : tx + rand(-safeW * 0.08, safeW * 0.08);
    var startY = safeH + 14;

    var flightTime = rand(0.68, 0.96);
    var gravity = 320;
    var vx = (tx - startX) / flightTime;
    var vy = (ty - startY - 0.5 * gravity * flightTime * flightTime) / flightTime;

    var palette = opts.colors || pickPaletteColors();

    rockets.push({
      x: startX,
      y: startY,
      vx: vx,
      vy: vy,
      gravity: gravity,
      elapsed: 0,
      flightTime: flightTime,
      color: mode === 'ink' ? '#c8372d' : '#ffe28a',
      sparkColor: palette[0],
      trail: [{ x: startX, y: startY }],
      pattern: opts.pattern || pickPattern(),
      colors: palette,
      scale: opts.scale || rand(0.92, 1.14),
      manual: Boolean(opts.manual),
      soundIntensity: opts.soundIntensity
    });
  }

  /* ------------------------------------------------------------------------
     Physics Update Step
     ------------------------------------------------------------------------ */
  function update(dt) {
    var i;
    var j;

    // Auto-launch rockets smoothly when visible
    if (!global.document.hidden) {
      autoLaunchTimer -= dt;
      if (autoLaunchTimer <= 0) {
        launchRocket(undefined, undefined, {
          soundIntensity: mode === 'ink' ? 0.25 : 0.35
        });
        autoLaunchTimer = getNextAutoDelay();
      }
    }

    // Update rising rockets
    for (i = rockets.length - 1; i >= 0; i--) {
      var rk = rockets[i];
      rk.elapsed += dt;
      rk.vy += rk.gravity * dt;
      rk.x += rk.vx * dt;
      rk.y += rk.vy * dt;

      rk.trail.push({ x: rk.x, y: rk.y });
      if (rk.trail.length > 10) {
        rk.trail.shift();
      }

      // Emit subtle falling rocket tail sparks
      if (Math.random() < (mode === 'ink' ? 0.45 : 0.72) && particles.length < MAX_PARTICLES) {
        particles.push(
          createParticle({
            x: rk.x + rand(-1.5, 1.5),
            y: rk.y + rand(-1.5, 1.5),
            vx: rand(-18, 18) - rk.vx * 0.08,
            vy: rand(12, 48),
            color: rk.color,
            size: rand(1.0, 1.7),
            maxLife: rand(0.24, 0.44),
            drag: 0.94,
            gravity: 60,
            twinkle: false,
            trailMax: 2,
            kind: 'tail'
          })
        );
      }

      if (rk.elapsed >= rk.flightTime || rk.vy >= 24) {
        explodeShell(rk.x, rk.y, {
          pattern: rk.pattern,
          colors: rk.colors,
          scale: rk.scale,
          manual: rk.manual,
          soundIntensity: rk.soundIntensity
        });
        rockets.splice(i, 1);
      }
    }

    // Update particles
    var frameScale = dt * 60;
    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }

      var dragStep = Math.pow(p.drag, frameScale);
      p.vx *= dragStep;
      p.vy *= dragStep;
      p.vy += p.gravity * dt;

      if (p.kind === 'ember') {
        p.vx += Math.sin(p.life * 4.5 + p.twinklePhase) * 14 * dt;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.trailMax > 0) {
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > p.trailMax) {
          p.trail.shift();
        }
      }
    }

    // Update burst flashes & shockwave rings
    for (j = flashes.length - 1; j >= 0; j--) {
      var fl = flashes[j];
      fl.life += dt;
      if (fl.life >= fl.maxLife) {
        flashes.splice(j, 1);
        continue;
      }
      var prog = fl.life / fl.maxLife;
      fl.ringRadius = fl.maxRingRadius * (1 - Math.pow(1 - prog, 3));
    }
  }

  /* ------------------------------------------------------------------------
     Canvas Rendering (Transparent Overlay — Crisp on Dark Red & Light Paper!)
     ------------------------------------------------------------------------ */
  function render() {
    if (!ctx) return;

    ctx.clearRect(0, 0, viewWidth, viewHeight);

    var isFestive = mode === 'festive';
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Burst flashes & delicate bloom rings
    for (var f = 0; f < flashes.length; f++) {
      var fl = flashes[f];
      var fProg = fl.life / fl.maxLife;
      var fade = 1 - fProg;
      var useAdditive = isFestive && fl.modeAtBirth === 'festive';

      ctx.globalCompositeOperation = useAdditive ? 'lighter' : 'source-over';

      // Soft radial core glow
      var grad = ctx.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, fl.radius * (0.65 + fProg * 0.55));
      if (useAdditive) {
        ctx.globalAlpha = fade * 0.42;
        grad.addColorStop(0, '#fffdf4');
        grad.addColorStop(0.35, fl.color);
        grad.addColorStop(1, 'rgba(255, 226, 138, 0)');
      } else {
        ctx.globalAlpha = fade * 0.24;
        grad.addColorStop(0, fl.color);
        grad.addColorStop(0.55, fl.color);
        grad.addColorStop(1, 'rgba(200, 55, 45, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, fl.radius * (0.65 + fProg * 0.55), 0, Math.PI * 2);
      ctx.fill();

      // Delicate expanding shockwave ring
      ctx.globalAlpha = fade * (useAdditive ? 0.36 : 0.28);
      ctx.strokeStyle = fl.color;
      ctx.lineWidth = Math.max(0.8, (useAdditive ? 2.0 : 1.5) * fade);
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, fl.ringRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Rising Rockets
    ctx.globalCompositeOperation = isFestive ? 'lighter' : 'source-over';
    for (var r = 0; r < rockets.length; r++) {
      var rk = rockets[r];
      var tLen = rk.trail.length;
      if (tLen > 1) {
        for (var k = 1; k < tLen; k++) {
          var ratio = k / tLen;
          ctx.globalAlpha = ratio * (isFestive ? 0.85 : 0.72);
          ctx.strokeStyle = rk.color;
          ctx.lineWidth = Math.max(1, ratio * 2.6);
          ctx.beginPath();
          ctx.moveTo(rk.trail[k - 1].x, rk.trail[k - 1].y);
          ctx.lineTo(rk.trail[k].x, rk.trail[k].y);
          ctx.stroke();
        }
      }

      // Luminous rocket head
      ctx.globalAlpha = isFestive ? 0.95 : 0.88;
      ctx.fillStyle = isFestive ? '#fffdf4' : rk.color;
      ctx.beginPath();
      ctx.arc(rk.x, rk.y, isFestive ? 2.6 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Burst Particles & Trailing Sparkles
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var lifeRatio = 1 - p.life / p.maxLife;
      if (lifeRatio <= 0) continue;

      var alpha = Math.pow(lifeRatio, 1.35) * p.alpha;
      if (p.twinkle && p.life > p.maxLife * 0.28) {
        var flicker = 0.58 + 0.42 * Math.sin(p.life * 26 + p.twinklePhase);
        alpha *= flicker;
      }

      var additiveParticle = isFestive && p.modeAtBirth === 'festive';
      ctx.globalCompositeOperation = additiveParticle ? 'lighter' : 'source-over';

      // Smooth curved trail segments
      var trailLen = p.trail.length;
      if (trailLen > 1) {
        ctx.strokeStyle = p.color;
        for (var s = 1; s < trailLen; s++) {
          var segRatio = s / trailLen;
          ctx.globalAlpha = alpha * segRatio * (additiveParticle ? 0.78 : 0.68);
          ctx.lineWidth = Math.max(0.65, p.size * segRatio * (p.kind === 'willow' ? 0.92 : 0.85));
          ctx.beginPath();
          ctx.moveTo(p.trail[s - 1].x, p.trail[s - 1].y);
          ctx.lineTo(p.trail[s].x, p.trail[s].y);
          ctx.stroke();
        }
      }

      // Crisp luminous spark head
      var headRadius = Math.max(0.7, p.size * (0.45 + 0.55 * lifeRatio));
      ctx.globalAlpha = Math.min(1, alpha * (additiveParticle ? 0.96 : 0.92));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, headRadius, 0, Math.PI * 2);
      ctx.fill();

      // Tiny crisp hot-white core in festive mode for realistic sparkle brilliance
      if (additiveParticle && p.kind !== 'tail' && lifeRatio > 0.32) {
        ctx.globalAlpha = alpha * 0.62;
        ctx.fillStyle = '#fffef8';
        ctx.beginPath();
        ctx.arc(p.x, p.y, headRadius * 0.46, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     Animation Loop
     ------------------------------------------------------------------------ */
  function tick(now) {
    if (!isRunning) {
      rafId = null;
      return;
    }

    if (!lastFrameTime) {
      lastFrameTime = now;
    }
    var dt = Math.min((now - lastFrameTime) / 1000, 0.05);
    lastFrameTime = now;

    if (dt > 0) {
      update(dt);
      render();
    }

    rafId = global.requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     Click-Anywhere Interactive Handler (Skips Buttons, Dock, Modal & Duplicates)
     ------------------------------------------------------------------------ */
  function isInteractiveTarget(target) {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(
      target.closest(
        'button, a, input, textarea, select, [role="button"], [role="tab"], #floating-dock, #letter-modal'
      )
    );
  }

  function handleWindowClick(e) {
    if (!isRunning) return;
    if (Tet.state && Tet.state.letterOpen) return;
    if (isInteractiveTarget(e.target)) return;

    var now = global.performance ? global.performance.now() : Date.now();
    var dist = Math.hypot(e.clientX - lastBurstMeta.x, e.clientY - lastBurstMeta.y);
    // Avoid double explosion if another scene handler already called burstAt() for this exact click
    if (now - lastBurstMeta.time < 60 && dist < 16) {
      return;
    }

    burstAt(e.clientX, e.clientY);
  }

  function handleVisibilityChange() {
    if (!global.document.hidden) {
      lastFrameTime = 0;
    }
  }

  /* ------------------------------------------------------------------------
     Public API
     ------------------------------------------------------------------------ */
  function setMode(nextMode) {
    var normalized = nextMode === 'ink' ? 'ink' : 'festive';
    if (mode === normalized) return;
    mode = normalized;
    autoLaunchTimer = Math.min(autoLaunchTimer, getNextAutoDelay());
  }

  function burstAt(clientX, clientY) {
    if (!initialized) {
      init();
    }
    if (!isRunning) {
      start();
    }

    var safeW = Math.max(viewWidth, 320);
    var safeH = Math.max(viewHeight, 320);
    var x = typeof clientX === 'number' && !isNaN(clientX) ? clientX : rand(safeW * 0.2, safeW * 0.8);
    var y = typeof clientY === 'number' && !isNaN(clientY) ? clientY : rand(safeH * 0.16, safeH * 0.45);

    var now = global.performance ? global.performance.now() : Date.now();
    lastBurstMeta = { time: now, x: x, y: y };

    // Immediate crisp burst at clicked coordinates with lively pattern
    explodeShell(x, y, {
      pattern: pickPattern(),
      scale: rand(0.95, 1.15),
      manual: true,
      soundIntensity: 0.82
    });
  }

  function celebrationSalvo() {
    if (!initialized) {
      init();
    }
    if (!isRunning) {
      start();
    }

    var safeW = Math.max(viewWidth, 320);
    var safeH = Math.max(viewHeight, 320);

    // 5 staggered joyful rockets sweeping across the upper sky
    var salvoPlan = [
      { xPct: 0.18, yPct: 0.28, delay: 0, pattern: 'chrysanthemum', theme: 'gold' },
      { xPct: 0.82, yPct: 0.26, delay: 170, pattern: 'double-ring', theme: mode === 'ink' ? 'vermilion' : 'crimson' },
      { xPct: 0.36, yPct: 0.2, delay: 360, pattern: 'blossom-ring', theme: mode === 'ink' ? 'coral' : 'sakura' },
      { xPct: 0.65, yPct: 0.21, delay: 540, pattern: 'willow', theme: 'gold' },
      { xPct: 0.5, yPct: 0.17, delay: 760, pattern: 'double-ring', theme: mode === 'ink' ? 'blossom' : 'gold' }
    ];

    for (var i = 0; i < salvoPlan.length; i++) {
      (function (item, idx) {
        var tid = global.setTimeout(function () {
          var pos = salvoTimeouts.indexOf(tid);
          if (pos !== -1) salvoTimeouts.splice(pos, 1);
          if (!isRunning) return;
          var tx = safeW * item.xPct + rand(-safeW * 0.03, safeW * 0.03);
          var ty = safeH * item.yPct + rand(-safeH * 0.025, safeH * 0.025);
          launchRocket(tx, ty, {
            pattern: item.pattern,
            colors: pickPaletteColors(item.theme),
            scale: idx === 4 ? 1.2 : rand(0.98, 1.12),
            manual: true,
            soundIntensity: idx === 4 ? 0.95 : 0.72
          });
        }, item.delay);
        salvoTimeouts.push(tid);
      })(salvoPlan[i], i);
    }
  }

  function start() {
    if (!initialized) {
      init();
    }
    if (isRunning) return;
    isRunning = true;
    lastFrameTime = 0;
    autoLaunchTimer = mode === 'ink' ? rand(2.2, 3.6) : rand(0.65, 1.2);
    rafId = global.requestAnimationFrame(tick);
  }

  function stop() {
    isRunning = false;
    if (rafId !== null) {
      global.cancelAnimationFrame(rafId);
      rafId = null;
    }
    for (var i = 0; i < salvoTimeouts.length; i++) {
      global.clearTimeout(salvoTimeouts[i]);
    }
    salvoTimeouts.length = 0;
    rockets.length = 0;
    particles.length = 0;
    flashes.length = 0;
    if (ctx) {
      ctx.clearRect(0, 0, viewWidth, viewHeight);
    }
  }

  function init() {
    if (initialized) return api;
    var doc = global.document;
    if (!doc) return api;

    canvas = doc.getElementById('fireworks-canvas');
    if (!canvas || typeof canvas.getContext !== 'function') {
      return api;
    }

    ctx = canvas.getContext('2d');
    if (!ctx) return api;

    initialized = true;
    resizeCanvas();

    // Sync initial mode from active scene
    if (Tet.state && Tet.state.currentScene === 'painting') {
      mode = 'ink';
    } else {
      mode = 'festive';
    }

    global.addEventListener('resize', resizeCanvas, { passive: true });
    global.addEventListener('click', handleWindowClick, false);
    doc.addEventListener('visibilitychange', handleVisibilityChange);

    if (typeof Tet.on === 'function') {
      Tet.on('scene:change', function (payload) {
        var nextScene = (payload && (payload.to || payload.scene)) || 'festive';
        setMode(nextScene === 'painting' ? 'ink' : 'festive');
      });

      Tet.on('firework:burst', function (payload) {
        if (!payload) {
          celebrationSalvo();
          return;
        }
        burstAt(payload.x, payload.y);
      });
    }

    start();
    return api;
  }

  var api = {
    init: init,
    start: start,
    stop: stop,
    setMode: setMode,
    burstAt: burstAt,
    celebrationSalvo: celebrationSalvo
  };

  Tet.Fireworks = api;
})(window);
