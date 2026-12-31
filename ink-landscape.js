/**
 * Xuân Đinh Mùi 2027 — Scene 3: Ink-Wash Peach Landscape & Riverbank Chibi Stage
 * Owner: Agent 3 (Họa Sĩ Tranh Thủy Mặc & Hoạt Hình Hoa Đào)
 * Namespace: window.Tet2027.InkLandscape (classic IIFE, pure Canvas 2D + inline SVG)
 */
(function (global) {
  'use strict';

  var Tet = (global.Tet2027 = global.Tet2027 || {});

  /* ------------------------------------------------------------------------
     Constants & Choreography Timings (seconds)
     ------------------------------------------------------------------------ */
  var BANK_RATIO = 0.73; // Crisp ink riverbank line at 73% of viewport height
  var TREE_START_T = 0.6;
  var TREE_END_T = 2.3;
  var BLOSSOM_START_T = 2.0;
  var BLOSSOM_END_T = 3.5;
  var HEADLINE_REVEAL_T = 2.65;
  var CHARS_REVEAL_T = 3.0;
  var CTA_REVEAL_T = 3.32;
  var FULL_REVEAL_T = 4.6;

  /* ------------------------------------------------------------------------
     Module State
     ------------------------------------------------------------------------ */
  var initialized = false;
  var isRunning = false;
  var hasRevealedOnce = false;
  var rafId = 0;
  var lastTimestamp = 0;
  var elapsedTime = 0;
  var revealElapsed = 0;
  var resizeTimer = 0;

  // DOM references
  var sceneEl = null;
  var canvas = null;
  var ctx = null;
  var headlineEl = null;
  var charactersLayerEl = null;
  var floatingCtaEl = null;
  var clickHintEl = null;

  // Viewport geometry (CSS pixels + capped DPR)
  var width = 0;
  var height = 0;
  var dpr = 1;
  var bankY = 0;
  var trunkX = 0;
  var isMobile = false;

  // Pre-rendered offscreen caches
  var paperCache = null;
  var mountainCaches = [];
  var blossomSprites = [];
  var petalSprites = [];
  var spritesBuilt = false;

  // Procedural world data
  var bankPoints = [];
  var grassTufts = [];
  var reedClusters = [];
  var lilyPads = [];
  var waterShimmers = [];
  var mistBands = [];
  var branches = [];
  var blossoms = [];
  var leafBuds = [];
  var rootStones = [];
  var swallows = [];
  var driftingPetals = [];
  var burstPetals = [];
  var burstSparkles = [];
  var burstRipples = [];

  // Reveal DOM milestone flags
  var revealedHeadline = false;
  var revealedChars = false;
  var revealedCta = false;

  // Dedupe guard for bloomAt (prevents double burst if both app.js & canvas fire)
  var lastBloomStamp = 0;
  var lastBloomX = -999;
  var lastBloomY = -999;

  /* ------------------------------------------------------------------------
     Math & Deterministic Seeded PRNG Helpers
     ------------------------------------------------------------------------ */
  function createRng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    var k = 1 - clamp(t, 0, 1);
    return 1 - k * k * k;
  }

  function easeInOutQuad(t) {
    var x = clamp(t, 0, 1);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  function easeOutBack(t) {
    var x = clamp(t, 0, 1);
    var c1 = 1.70158;
    var c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function isReducedMotion() {
    return typeof Tet.prefersReducedMotion === 'function' && Tet.prefersReducedMotion();
  }

  function createOffscreen(w, h) {
    var c = global.document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  /* ------------------------------------------------------------------------
     1. Pre-Rendered Watercolor Blossom & Petal Sprite Atlas
     ------------------------------------------------------------------------ */
  function buildBlossomSprites() {
    if (spritesBuilt) return;
    spritesBuilt = true;

    // 4 multi-toned peach blossom palettes (deep crimson -> coral -> rose -> sunlit blush)
    var palettes = [
      { outer: '#d64438', mid: '#c8372d', core: '#921c15', edge: '#ea6c5f', stamen: '#f9d06c' },
      { outer: '#ef6b5a', mid: '#e95b4b', core: '#b82e24', edge: '#f79586', stamen: '#ffe38e' },
      { outer: '#f79b8c', mid: '#f48a7b', core: '#d24538', edge: '#fcc1b7', stamen: '#ffe79f' },
      { outer: '#fde0da', mid: '#fbd0c8', core: '#e66c5f', edge: '#fff2ee', stamen: '#ffeba8' }
    ];

    var size = 64;
    var cx = size / 2;
    var cy = size / 2;

    for (var p = 0; p < palettes.length; p++) {
      var pal = palettes[p];

      // Variant 0: Classic full 5-petal watercolor peach blossom
      blossomSprites.push(renderFivePetalSprite(size, cx, cy, pal, 0));
      // Variant 1: Slightly tousled organic 5-petal blossom
      blossomSprites.push(renderFivePetalSprite(size, cx, cy, pal, 1));
      // Variant 2: 3/4 side-profile cup blossom
      blossomSprites.push(renderSideBlossomSprite(size, cx, cy, pal));
      // Variant 3: Plump crimson-coral peach blossom bud
      blossomSprites.push(renderBudSprite(size, cx, cy, pal));
    }

    // 4 falling petal sprites
    var petalColors = [
      ['#e95b4b', '#c8372d'],
      ['#f48a7b', '#df5447'],
      ['#fbd0c8', '#ef7c6d'],
      ['#f8b3a8', '#d9483b']
    ];
    for (var k = 0; k < petalColors.length; k++) {
      petalSprites.push(renderFallingPetalSprite(32, 24, petalColors[k][0], petalColors[k][1]));
    }
  }

  function renderFivePetalSprite(size, cx, cy, pal, style) {
    var c = createOffscreen(size, size);
    var g = c.getContext('2d');
    var petals = 5;
    var baseLen = style === 0 ? 15.5 : 14.8;
    var baseWid = style === 0 ? 11.4 : 10.6;

    // Soft outer ink-watercolor glow bleed
    var aura = g.createRadialGradient(cx, cy, 2, cx, cy, 22);
    aura.addColorStop(0, pal.mid);
    aura.addColorStop(1, 'rgba(233, 91, 75, 0)');
    g.save();
    g.globalAlpha = 0.22;
    g.fillStyle = aura;
    g.beginPath();
    g.arc(cx, cy, 22, 0, Math.PI * 2);
    g.fill();
    g.restore();

    for (var i = 0; i < petals; i++) {
      var ang = (i * Math.PI * 2) / petals - Math.PI / 2 + (style === 1 ? (i % 2 === 0 ? 0.08 : -0.06) : 0);
      var pLen = baseLen * (style === 1 ? (0.92 + ((i * 37) % 10) * 0.018) : 1);
      var pWid = baseWid * (style === 1 ? (0.94 + ((i * 23) % 10) * 0.014) : 1);

      g.save();
      g.translate(cx, cy);
      g.rotate(ang);

      var grad = g.createRadialGradient(0, -3, 1.5, 0, -pLen * 0.6, pLen * 1.15);
      grad.addColorStop(0, pal.core);
      grad.addColorStop(0.32, pal.mid);
      grad.addColorStop(0.76, pal.outer);
      grad.addColorStop(1, pal.edge);

      g.fillStyle = grad;
      g.globalAlpha = 0.92;
      g.beginPath();
      g.moveTo(0, -1.5);
      g.bezierCurveTo(-pWid * 0.88, -pLen * 0.34, -pWid * 0.94, -pLen * 1.04, -1.2, -pLen * 1.08);
      // Delicate natural peach petal apex notch
      g.quadraticCurveTo(0, -pLen * 0.98, 1.2, -pLen * 1.08);
      g.bezierCurveTo(pWid * 0.94, -pLen * 1.04, pWid * 0.88, -pLen * 0.34, 0, -1.5);
      g.closePath();
      g.fill();

      // Subtle translucent petal highlight rim
      g.strokeStyle = pal.edge;
      g.globalAlpha = 0.32;
      g.lineWidth = 0.8;
      g.stroke();

      g.restore();
    }

    // Deep crimson blossom heart
    var heart = g.createRadialGradient(cx, cy, 0.5, cx, cy, 6.2);
    heart.addColorStop(0, pal.core);
    heart.addColorStop(1, 'rgba(146, 28, 21, 0)');
    g.fillStyle = heart;
    g.globalAlpha = 0.85;
    g.beginPath();
    g.arc(cx, cy, 6.2, 0, Math.PI * 2);
    g.fill();

    // Delicate filaments & golden pollen dots
    g.globalAlpha = 0.95;
    for (var s = 0; s < 7; s++) {
      var sa = (s * Math.PI * 2) / 7 + 0.3;
      var sr = 4.6 + (s % 2) * 1.9;
      var sx = cx + Math.cos(sa) * sr;
      var sy = cy + Math.sin(sa) * sr;
      g.strokeStyle = 'rgba(255, 232, 168, 0.65)';
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(sx, sy);
      g.stroke();

      g.fillStyle = pal.stamen;
      g.beginPath();
      g.arc(sx, sy, 1.25, 0, Math.PI * 2);
      g.fill();
    }

    // Center golden core dot
    g.fillStyle = '#fff2c2';
    g.beginPath();
    g.arc(cx, cy, 1.4, 0, Math.PI * 2);
    g.fill();

    return c;
  }

  function renderSideBlossomSprite(size, cx, cy, pal) {
    var c = createOffscreen(size, size);
    var g = c.getContext('2d');

    // Tiny sepia-ink calyx cup at base
    g.fillStyle = '#57362b';
    g.beginPath();
    g.ellipse(cx, cy + 7.5, 4.4, 2.8, 0, 0, Math.PI * 2);
    g.fill();

    var angles = [-0.72, -0.28, 0.28, 0.72, 0];
    var lengths = [13.5, 16.2, 16.2, 13.5, 15.0];
    for (var i = 0; i < angles.length; i++) {
      g.save();
      g.translate(cx, cy + 6);
      g.rotate(angles[i]);
      var len = lengths[i];
      var grad = g.createLinearGradient(0, 0, 0, -len);
      grad.addColorStop(0, pal.core);
      grad.addColorStop(0.55, pal.mid);
      grad.addColorStop(1, pal.outer);
      g.fillStyle = grad;
      g.globalAlpha = i === 4 ? 0.96 : 0.86;
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-7.2, -len * 0.38, -6.5, -len * 1.05, 0, -len);
      g.bezierCurveTo(6.5, -len * 1.05, 7.2, -len * 0.38, 0, 0);
      g.closePath();
      g.fill();
      g.restore();
    }

    // Peeking golden stamens
    g.fillStyle = pal.stamen;
    for (var j = -1; j <= 1; j++) {
      g.beginPath();
      g.arc(cx + j * 3.1, cy - 3.6 - (j === 0 ? 1.5 : 0), 1.2, 0, Math.PI * 2);
      g.fill();
    }

    return c;
  }

  function renderBudSprite(size, cx, cy, pal) {
    var c = createOffscreen(size, size);
    var g = c.getContext('2d');

    // Teardrop crimson-pink bud
    var grad = g.createLinearGradient(cx, cy + 7, cx, cy - 9);
    grad.addColorStop(0, pal.core);
    grad.addColorStop(0.55, pal.mid);
    grad.addColorStop(1, pal.outer);

    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(cx, cy - 9.5);
    g.bezierCurveTo(cx + 6.4, cy - 3.5, cx + 5.4, cy + 5.8, cx, cy + 7.4);
    g.bezierCurveTo(cx - 5.4, cy + 5.8, cx - 6.4, cy - 3.5, cx, cy - 9.5);
    g.closePath();
    g.fill();

    // Sepal cup in warm sumi-sepia
    g.fillStyle = '#4c342b';
    g.beginPath();
    g.moveTo(cx - 4.2, cy + 4.4);
    g.quadraticCurveTo(cx, cy + 9.4, cx + 4.2, cy + 4.4);
    g.quadraticCurveTo(cx, cy + 6.4, cx - 4.2, cy + 4.4);
    g.closePath();
    g.fill();

    return c;
  }

  function renderFallingPetalSprite(w, h, lightCol, deepCol) {
    var c = createOffscreen(w, h);
    var g = c.getContext('2d');
    var cx = w / 2;
    var cy = h / 2;

    var grad = g.createLinearGradient(cx - 9, cy, cx + 10, cy);
    grad.addColorStop(0, deepCol);
    grad.addColorStop(0.5, lightCol);
    grad.addColorStop(1, '#fff0ea');

    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(cx - 10, cy);
    g.bezierCurveTo(cx - 5, cy - 7.8, cx + 5.5, cy - 8.2, cx + 10.5, cy - 1.5);
    g.quadraticCurveTo(cx + 8.5, cy, cx + 10.5, cy + 1.5);
    g.bezierCurveTo(cx + 5.5, cy + 8.2, cx - 5, cy + 7.8, cx - 10, cy);
    g.closePath();
    g.fill();

    return c;
  }

  /* ------------------------------------------------------------------------
     2. Warm Rice-Paper Parchment Texture Cache (Zero External Images)
     ------------------------------------------------------------------------ */
  function buildPaperCache() {
    var c = createOffscreen(width * dpr, height * dpr);
    var g = c.getContext('2d');
    g.scale(dpr, dpr);

    // Base warm parchment wash
    var skyGrad = g.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, '#f9f4e8');
    skyGrad.addColorStop(0.45, '#f4ecdc');
    skyGrad.addColorStop(0.73, '#f0e7d4');
    skyGrad.addColorStop(1, '#ebe1cc');
    g.fillStyle = skyGrad;
    g.fillRect(0, 0, width, height);

    // Luminous warm center glow (framing the headline & peach crown)
    var glow = g.createRadialGradient(
      width * 0.5,
      height * 0.3,
      width * 0.04,
      width * 0.5,
      height * 0.38,
      Math.max(width, height) * 0.68
    );
    glow.addColorStop(0, 'rgba(255, 251, 242, 0.55)');
    glow.addColorStop(0.6, 'rgba(244, 236, 220, 0)');
    glow.addColorStop(1, 'rgba(206, 189, 158, 0.16)');
    g.fillStyle = glow;
    g.fillRect(0, 0, width, height);

    // Subtle organic rice-paper tea-wash clouds & fibers
    var rng = createRng(202701);
    for (var i = 0; i < 16; i++) {
      var bx = rng() * width;
      var by = rng() * height;
      var br = lerp(90, 260, rng());
      var rg = g.createRadialGradient(bx, by, 4, bx, by, br);
      if (i % 2 === 0) {
        rg.addColorStop(0, 'rgba(210, 192, 160, 0.075)');
      } else {
        rg.addColorStop(0, 'rgba(255, 251, 243, 0.11)');
      }
      rg.addColorStop(1, 'rgba(244, 236, 220, 0)');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(bx, by, br, 0, Math.PI * 2);
      g.fill();
    }

    // Fine gossamer Xuan paper fibers
    var fiberCount = isMobile ? 160 : 260;
    g.lineCap = 'round';
    for (var f = 0; f < fiberCount; f++) {
      var fx = rng() * width;
      var fy = rng() * height;
      var flen = lerp(7, 26, rng());
      var fang = (rng() - 0.5) * 0.45;
      g.strokeStyle = f % 3 === 0 ? 'rgba(155, 138, 112, 0.055)' : 'rgba(186, 168, 138, 0.065)';
      g.lineWidth = lerp(0.5, 1.1, rng());
      g.beginPath();
      g.moveTo(fx, fy);
      g.quadraticCurveTo(
        fx + Math.cos(fang) * flen * 0.5,
        fy + Math.sin(fang) * flen * 0.5 + (rng() - 0.5) * 2.5,
        fx + Math.cos(fang) * flen,
        fy + Math.sin(fang) * flen
      );
      g.stroke();
    }

    // Subtle aged mineral speckles
    var speckCount = isMobile ? 120 : 220;
    for (var s = 0; s < speckCount; s++) {
      g.fillStyle = s % 2 === 0 ? 'rgba(128, 112, 90, 0.05)' : 'rgba(92, 82, 68, 0.04)';
      g.beginPath();
      g.arc(rng() * width, rng() * height, lerp(0.4, 1.1, rng()), 0, Math.PI * 2);
      g.fill();
    }

    paperCache = c;
  }

  /* ------------------------------------------------------------------------
     3. Multi-Layered Ink-Wash Karst Mountains (Video 1 Signature Look)
     ------------------------------------------------------------------------ */
  function buildMountainCaches() {
    mountainCaches = [];

    // 3 depth layers: far ethereal spires, midground dramatic karst peaks, near misty foothills
    // Peaks frame the left and right flanks while dipping gently in top center so headline stays crisp!
    var layerSpecs = [
      {
        seed: 202711,
        baseY: bankY + 2,
        topColor: 'rgba(122, 136, 135, 0.36)',
        midColor: 'rgba(148, 160, 158, 0.19)',
        ridgeColor: 'rgba(92, 106, 107, 0.24)',
        streakAlpha: 0.07,
        streakCount: isMobile ? 36 : 64,
        mistFadeStart: 0.56,
        peaks: [
          { x: 0.05, h: 0.39, w: 0.095, skew: 0.15 },
          { x: 0.15, h: 0.45, w: 0.088, skew: -0.1 },
          { x: 0.27, h: 0.35, w: 0.09, skew: 0.12 },
          { x: 0.41, h: 0.19, w: 0.11, skew: -0.05 },
          { x: 0.57, h: 0.21, w: 0.11, skew: 0.08 },
          { x: 0.72, h: 0.37, w: 0.095, skew: -0.14 },
          { x: 0.84, h: 0.46, w: 0.09, skew: 0.1 },
          { x: 0.95, h: 0.36, w: 0.095, skew: -0.12 }
        ]
      },
      {
        seed: 202722,
        baseY: bankY + 2,
        topColor: 'rgba(74, 88, 91, 0.58)',
        midColor: 'rgba(108, 122, 123, 0.28)',
        ridgeColor: 'rgba(46, 56, 59, 0.42)',
        streakAlpha: 0.125,
        streakCount: isMobile ? 48 : 88,
        mistFadeStart: 0.62,
        peaks: [
          { x: 0.02, h: 0.31, w: 0.085, skew: 0.18 },
          { x: 0.12, h: 0.39, w: 0.078, skew: -0.12 },
          { x: 0.22, h: 0.30, w: 0.076, skew: 0.14 },
          { x: 0.33, h: 0.18, w: 0.085, skew: -0.08 },
          { x: 0.66, h: 0.24, w: 0.085, skew: 0.1 },
          { x: 0.78, h: 0.38, w: 0.082, skew: -0.16 },
          { x: 0.90, h: 0.33, w: 0.086, skew: 0.12 },
          { x: 1.00, h: 0.26, w: 0.08, skew: -0.1 }
        ]
      },
      {
        seed: 202733,
        baseY: bankY + 2,
        topColor: 'rgba(54, 64, 67, 0.52)',
        midColor: 'rgba(92, 105, 106, 0.22)',
        ridgeColor: 'rgba(34, 41, 43, 0.42)',
        streakAlpha: 0.11,
        streakCount: isMobile ? 34 : 60,
        mistFadeStart: 0.76,
        peaks: [
          { x: 0.06, h: 0.18, w: 0.11, skew: 0.1 },
          { x: 0.20, h: 0.14, w: 0.11, skew: -0.08 },
          { x: 0.36, h: 0.085, w: 0.13, skew: 0.05 },
          { x: 0.56, h: 0.095, w: 0.14, skew: -0.06 },
          { x: 0.75, h: 0.16, w: 0.11, skew: 0.12 },
          { x: 0.92, h: 0.20, w: 0.12, skew: -0.1 }
        ]
      }
    ];

    for (var l = 0; l < layerSpecs.length; l++) {
      mountainCaches.push(renderMountainLayer(layerSpecs[l]));
    }
  }

  function renderMountainLayer(spec) {
    var c = createOffscreen(width * dpr, height * dpr);
    var g = c.getContext('2d');
    g.scale(dpr, dpr);

    var rng = createRng(spec.seed);
    var steps = Math.max(96, Math.round(width / 8));
    var ridgePoints = [];
    var minY = bankY;

    // Generate organic karst silhouette using slender steep envelopes + harmonic crag noise
    var heightScale = isMobile ? 0.84 : 1.0;
    for (var i = 0; i <= steps; i++) {
      var nx = i / steps;
      var elev = 0;

      for (var p = 0; p < spec.peaks.length; p++) {
        var pk = spec.peaks[p];
        var dx = nx - pk.x;
        var asymW = dx < 0 ? pk.w * (1 - pk.skew) : pk.w * (1 + pk.skew);
        var u = dx / Math.max(0.02, asymW);
        // Steep karst spire profile (sharp crest, softly flaring valley skirt)
        var contribution = pk.h * Math.pow(1 + u * u * 1.45, -1.28);
        if (contribution > elev) {
          elev = contribution + elev * 0.16;
        } else {
          elev += contribution * 0.24;
        }
      }

      // Craggy rocky ridge modulation
      var crag =
        Math.sin(nx * 29 + spec.seed * 0.01) * 0.0085 +
        Math.sin(nx * 67 + spec.seed * 0.03) * 0.0042 +
        Math.cos(nx * 119 + spec.seed * 0.07) * 0.0022;

      var ridgeH = Math.max(0.012, (elev + crag * clamp(elev * 3.5, 0.2, 1)) * heightScale) * height;
      var py = clamp(spec.baseY - ridgeH, height * 0.19, spec.baseY - 4);
      if (py < minY) minY = py;
      ridgePoints.push({ x: nx * width, y: py });
    }

    // Build closed mountain silhouette path
    g.save();
    g.beginPath();
    g.moveTo(0, spec.baseY);
    for (var j = 0; j < ridgePoints.length; j++) {
      g.lineTo(ridgePoints[j].x, ridgePoints[j].y);
    }
    g.lineTo(width, spec.baseY);
    g.closePath();

    // Base ink-wash vertical gradient fading softly into valley mist
    var grad = g.createLinearGradient(0, minY, 0, spec.baseY);
    grad.addColorStop(0, spec.topColor);
    grad.addColorStop(0.55, spec.midColor);
    grad.addColorStop(1, 'rgba(244, 236, 220, 0)');
    g.fillStyle = grad;
    g.fill();

    // Clip inside mountain body to paint dry-brush ink-wash vertical rain/mist streaks & ridge facets
    g.clip();

    // Shadowed ink facets cascading down peak spines
    for (var k = 0; k < spec.peaks.length; k++) {
      var peak = spec.peaks[k];
      var px = peak.x * width;
      var peakIdx = clamp(Math.round(peak.x * steps), 0, steps);
      var pyTop = ridgePoints[peakIdx].y;
      var facetW = peak.w * width * 0.72;
      var facetGrad = g.createLinearGradient(px, pyTop, px + facetW * 0.65, spec.baseY);
      facetGrad.addColorStop(0, 'rgba(38, 46, 49, 0.24)');
      facetGrad.addColorStop(0.5, 'rgba(66, 78, 80, 0.08)');
      facetGrad.addColorStop(1, 'rgba(244, 236, 220, 0)');
      g.fillStyle = facetGrad;
      g.beginPath();
      g.moveTo(px, pyTop);
      g.quadraticCurveTo(px + facetW * 0.24, (pyTop + spec.baseY) * 0.52, px + facetW * 0.9, spec.baseY);
      g.lineTo(px - facetW * 0.14, spec.baseY);
      g.closePath();
      g.fill();
    }

    // Iconic Video 1 vertical ink-wash rain / dry-brush texture streaks
    for (var s = 0; s < spec.streakCount; s++) {
      var sIdx = Math.floor(rng() * (ridgePoints.length - 1));
      var rp = ridgePoints[sIdx];
      var sx = rp.x + (rng() - 0.5) * 8;
      var sy = rp.y + rng() * (spec.baseY - rp.y) * 0.35;
      var sLen = lerp(26, Math.max(48, (spec.baseY - sy) * 0.86), rng());
      var tilt = (rng() - 0.5) * 4.5;

      var sGrad = g.createLinearGradient(sx, sy, sx + tilt, sy + sLen);
      var sAlpha = spec.streakAlpha * lerp(0.45, 1.35, rng());
      sGrad.addColorStop(0, 'rgba(42, 50, 53, ' + sAlpha.toFixed(3) + ')');
      sGrad.addColorStop(0.65, 'rgba(68, 79, 82, ' + (sAlpha * 0.48).toFixed(3) + ')');
      sGrad.addColorStop(1, 'rgba(68, 79, 82, 0)');

      g.strokeStyle = sGrad;
      g.lineWidth = lerp(0.8, 3.4, rng());
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + tilt, sy + sLen);
      g.stroke();
    }

    // Soft mist erasure along valley floor so mountains float poetically in fog
    g.globalCompositeOperation = 'destination-out';
    var mistTop = lerp(minY, spec.baseY, spec.mistFadeStart);
    var mistErase = g.createLinearGradient(0, mistTop, 0, spec.baseY);
    mistErase.addColorStop(0, 'rgba(0,0,0,0)');
    mistErase.addColorStop(0.7, 'rgba(0,0,0,0.45)');
    mistErase.addColorStop(1, 'rgba(0,0,0,0.92)');
    g.fillStyle = mistErase;
    g.fillRect(0, mistTop, width, spec.baseY - mistTop + 4);
    g.restore();

    // Delicate calligraphic ink ridge contour along mountain tops
    g.save();
    g.strokeStyle = spec.ridgeColor;
    g.lineWidth = 1.35;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    for (var m = 0; m < ridgePoints.length; m++) {
      var pt = ridgePoints[m];
      if (m === 0) g.moveTo(pt.x, pt.y);
      else g.lineTo(pt.x, pt.y);
    }
    g.stroke();
    g.restore();

    return c;
  }

  /* ------------------------------------------------------------------------
     4. Riverbank, Grass Tufts, Water Pond, Reeds, Lily Pads & Mist Data
     ------------------------------------------------------------------------ */
  function buildLandscapeDetails() {
    var rng = createRng(202744);

    // Organic hand-inked riverbank shoreline polyline
    bankPoints = [];
    var segs = Math.max(40, Math.round(width / 24));
    for (var i = 0; i <= segs; i++) {
      var x = (i / segs) * width;
      var wobble =
        Math.sin(i * 0.45) * 1.4 +
        Math.cos(i * 1.15) * 0.85 +
        (rng() - 0.5) * 1.1;
      // Subtle low ink mound right beneath the peach tree trunk
      var distTrunk = Math.abs(x - trunkX);
      var mound = distTrunk < 72 ? -Math.cos((distTrunk / 72) * (Math.PI / 2)) * 4.5 : 0;
      bankPoints.push({
        x: x,
        y: bankY + wobble + mound,
        thick: lerp(1.5, 3.3, rng()) + (distTrunk < 58 ? 1.1 : 0)
      });
    }

    // Small calligraphic ink scholar stones anchoring the peach tree roots
    rootStones = [
      { x: trunkX - 24, y: bankY + 1, rx: 14, ry: 6.5, rot: -0.14 },
      { x: trunkX + 20, y: bankY + 2, rx: 11, ry: 5.2, rot: 0.12 }
    ];

    // Calligraphic ink grass tufts along the riverbank
    grassTufts = [];
    var tuftPositions = isMobile
      ? [0.04, 0.12, 0.25, 0.36, 0.44, 0.56, 0.64, 0.88, 0.96]
      : [0.03, 0.09, 0.15, 0.28, 0.35, 0.42, 0.51, 0.55, 0.72, 0.86, 0.92, 0.97];
    for (var g = 0; g < tuftPositions.length; g++) {
      var gx = tuftPositions[g] * width + (rng() - 0.5) * 14;
      var blades = [];
      var bCount = 3 + Math.floor(rng() * 4);
      for (var b = 0; b < bCount; b++) {
        blades.push({
          dx: (b - (bCount - 1) / 2) * lerp(2.2, 4.2, rng()),
          h: lerp(10, isMobile ? 20 : 27, rng()),
          lean: lerp(-12, 12, rng()),
          w: lerp(1.0, 2.0, rng()),
          alpha: lerp(0.55, 0.9, rng())
        });
      }
      grassTufts.push({
        x: gx,
        y: bankY + 1,
        phase: rng() * Math.PI * 2,
        revealAt: lerp(0.58, 1.05, rng()),
        blades: blades
      });
    }

    // Water reflection pond: mottled pale-jade & cream lotus/lily pads with fine ink speckles
    lilyPads = [];
    var pondH = Math.max(80, height - bankY);
    var padSpecs = isMobile
      ? [
          { x: 0.12, y: 0.24, r: 21 },
          { x: 0.26, y: 0.44, r: 26 },
          { x: 0.14, y: 0.68, r: 23 },
          { x: 0.42, y: 0.20, r: 19 },
          { x: 0.60, y: 0.25, r: 21 },
          { x: 0.78, y: 0.36, r: 25 },
          { x: 0.89, y: 0.56, r: 22 },
          { x: 0.73, y: 0.72, r: 24 },
          { x: 0.35, y: 0.78, r: 20 }
        ]
      : [
          { x: 0.08, y: 0.26, r: 28 },
          { x: 0.16, y: 0.48, r: 34 },
          { x: 0.10, y: 0.72, r: 30 },
          { x: 0.25, y: 0.32, r: 26 },
          { x: 0.31, y: 0.66, r: 31 },
          { x: 0.42, y: 0.22, r: 24 },
          { x: 0.56, y: 0.25, r: 25 },
          { x: 0.68, y: 0.34, r: 29 },
          { x: 0.77, y: 0.58, r: 33 },
          { x: 0.86, y: 0.30, r: 27 },
          { x: 0.92, y: 0.54, r: 30 },
          { x: 0.84, y: 0.78, r: 28 },
          { x: 0.21, y: 0.82, r: 26 }
        ];

    var padFills = ['#cbd7c8', '#d7e0d2', '#e4e2ce', '#c3d2c5', '#dce3d4'];
    for (var lp = 0; lp < padSpecs.length; lp++) {
      var ps = padSpecs[lp];
      var speckles = [];
      var spCount = 5 + Math.floor(rng() * 6);
      for (var sp = 0; sp < spCount; sp++) {
        var sa = rng() * Math.PI * 2;
        var sr = lerp(0.18, 0.78, rng());
        speckles.push({
          ox: Math.cos(sa) * sr,
          oy: Math.sin(sa) * sr,
          sz: lerp(0.7, 1.55, rng())
        });
      }
      lilyPads.push({
        x: ps.x * width + (rng() - 0.5) * 16,
        y: bankY + clamp(ps.y, 0.14, 0.86) * pondH,
        rx: ps.r * lerp(0.92, 1.16, rng()),
        ry: ps.r * lerp(0.32, 0.42, rng()),
        notchAngle: rng() * Math.PI * 2,
        fill: padFills[lp % padFills.length],
        phase: rng() * Math.PI * 2,
        speckles: speckles
      });
    }

    // Vertical dark-ink water reeds rising in the reflection pond
    reedClusters = [];
    var reedAnchors = isMobile
      ? [
          { x: 0.05, y: 0.58 },
          { x: 0.19, y: 0.36 },
          { x: 0.82, y: 0.42 },
          { x: 0.94, y: 0.62 }
        ]
      : [
          { x: 0.04, y: 0.62 },
          { x: 0.13, y: 0.38 },
          { x: 0.29, y: 0.48 },
          { x: 0.72, y: 0.46 },
          { x: 0.87, y: 0.40 },
          { x: 0.95, y: 0.64 }
        ];

    for (var rc = 0; rc < reedAnchors.length; rc++) {
      var ra = reedAnchors[rc];
      var stalks = [];
      var count = 3 + Math.floor(rng() * 4);
      for (var st = 0; st < count; st++) {
        stalks.push({
          dx: (st - (count - 1) / 2) * lerp(4.5, 8.5, rng()),
          h: lerp(pondH * 0.22, pondH * 0.46, rng()),
          lean: lerp(-8, 8, rng()),
          w: lerp(1.0, 2.0, rng()),
          hasTip: rng() > 0.35
        });
      }
      reedClusters.push({
        x: ra.x * width,
        y: bankY + ra.y * pondH,
        phase: rng() * Math.PI * 2,
        stalks: stalks
      });
    }

    // Horizontal water shimmers
    waterShimmers = [];
    var shimCount = isMobile ? 16 : 26;
    for (var sh = 0; sh < shimCount; sh++) {
      waterShimmers.push({
        x: rng() * width,
        y: bankY + lerp(10, pondH - 8, rng()),
        len: lerp(24, isMobile ? 64 : 110, rng()),
        speed: lerp(4, 13, rng()) * (sh % 2 === 0 ? 1 : -1),
        phase: rng() * Math.PI * 2,
        isLight: sh % 3 !== 0
      });
    }

    // Floating mountain valley mist bands
    mistBands = [
      { y: bankY - height * 0.14, rx: width * 0.34, ry: height * 0.055, baseX: width * 0.24, speed: 0.16, amp: width * 0.06, alpha: 0.44 },
      { y: bankY - height * 0.22, rx: width * 0.32, ry: height * 0.06, baseX: width * 0.76, speed: 0.13, amp: width * 0.055, alpha: 0.38 },
      { y: bankY - height * 0.08, rx: width * 0.42, ry: height * 0.048, baseX: width * 0.50, speed: 0.11, amp: width * 0.05, alpha: 0.32 }
    ];
  }

  /* ------------------------------------------------------------------------
     5. Procedural Organic Growing & Blooming Peach Tree (Cây Hoa Đào)
     ------------------------------------------------------------------------ */
  function buildPeachTree() {
    branches = [];
    blossoms = [];
    leafBuds = [];

    var rng = createRng(202788);
    var topSafeY = height * (isMobile ? 0.235 : 0.205);
    var lowerCanopySafeY = bankY - Math.max(isMobile ? 116 : 138, height * 0.175);
    var treeH = Math.max(180, bankY - topSafeY);
    var spreadX = isMobile ? width * 0.41 : Math.min(width * 0.275, treeH * 0.92);
    var trunkBaseW = isMobile ? clamp(width * 0.044, 15, 19) : clamp(height * 0.025, 18, 25);

    var baseX = trunkX;
    var baseY = bankY + 4;

    // Helper: add a quadratic Bezier branch segment
    function addSegment(x0, y0, cx, cy, x1, y1, w0, w1, depth, startT, endT, swayW) {
      var seg = {
        x0: x0,
        y0: y0,
        cx: cx,
        cy: cy,
        x1: x1,
        y1: y1,
        w0: w0,
        w1: w1,
        depth: depth,
        startT: startT,
        endT: endT,
        swayW: swayW,
        swayPhase: rng() * Math.PI * 2
      };
      branches.push(seg);
      return seg;
    }

    // 1. Anchoring root flares hugging the riverbank
    addSegment(
      baseX - trunkBaseW * 0.25,
      baseY - 12,
      baseX - trunkBaseW * 0.85,
      baseY - 2,
      baseX - trunkBaseW * 1.65,
      baseY + 2,
      trunkBaseW * 0.42,
      1.6,
      0,
      0.0,
      0.16,
      0
    );
    addSegment(
      baseX + trunkBaseW * 0.25,
      baseY - 10,
      baseX + trunkBaseW * 0.8,
      baseY - 1,
      baseX + trunkBaseW * 1.45,
      baseY + 2,
      trunkBaseW * 0.36,
      1.5,
      0,
      0.02,
      0.17,
      0
    );

    // 2. Gnarled calligraphic S-curved main trunk (2 connected segments)
    var midTrunkX = baseX - spreadX * 0.06;
    var midTrunkY = baseY - treeH * 0.19;
    var forkX = baseX + spreadX * 0.035;
    var forkY = baseY - treeH * 0.36;

    addSegment(
      baseX,
      baseY,
      baseX - spreadX * 0.045,
      baseY - treeH * 0.09,
      midTrunkX,
      midTrunkY,
      trunkBaseW,
      trunkBaseW * 0.78,
      0,
      0.0,
      0.22,
      0.05
    );
    addSegment(
      midTrunkX,
      midTrunkY,
      midTrunkX + spreadX * 0.025,
      baseY - treeH * 0.28,
      forkX,
      forkY,
      trunkBaseW * 0.79,
      trunkBaseW * 0.56,
      0,
      0.19,
      0.40,
      0.14
    );

    // Recursive organic fractal twig builder from any sculpted limb tip
    function growSubBranches(ox, oy, angle, len, wStart, depth, tStart) {
      if (depth > 3 || len < 14) return;

      var subCount = depth === 2 ? (isMobile ? 2 : 3) : 2;
      for (var i = 0; i < subCount; i++) {
        var spread = depth === 2 ? 0.62 : 0.78;
        var offsetIdx = subCount === 2 ? (i === 0 ? -0.55 : 0.55) : i - 1;
        var childAngle = angle + offsetIdx * spread + (rng() - 0.5) * 0.28;

        // Keep branches gently rising or arching gracefully (avoid diving into characters below)
        if (Math.sin(childAngle) > 0.26) {
          childAngle = childAngle > 0 ? 0.18 : -0.18;
        }

        var childLen = len * lerp(0.56, 0.78, rng());
        var ex = ox + Math.cos(childAngle) * childLen;
        var ey = oy + Math.sin(childAngle) * childLen;

        // Clamp delicately inside visual safe bounds (below headline, above riverbank characters)
        ey = clamp(ey, topSafeY + 12, lowerCanopySafeY);
        ex = clamp(ex, width * 0.06, width * 0.94);

        var bend = (rng() - 0.5) * childLen * 0.32;
        var perpX = -Math.sin(childAngle);
        var perpY = Math.cos(childAngle);
        var cx = (ox + ex) * 0.5 + perpX * bend;
        var cy = clamp((oy + ey) * 0.5 + perpY * bend - childLen * 0.08, topSafeY + 8, lowerCanopySafeY + 10);

        var wEnd = Math.max(1.15, wStart * lerp(0.45, 0.62, rng()));
        var dur = depth === 2 ? 0.22 : 0.19;
        var tEnd = clamp(tStart + dur, tStart + 0.08, 1.0);
        var swayW = depth === 2 ? 0.55 : 1.0;

        addSegment(ox, oy, cx, cy, ex, ey, wStart, wEnd, depth, tStart, tEnd, swayW);

        // Occasional side shoot from midpoint of depth-2 limbs for richer organic silhouette
        if (depth === 2 && rng() > 0.38) {
          var midPt = evalQuad(ox, oy, cx, cy, ex, ey, lerp(0.42, 0.66, rng()));
          var shootAng = childAngle + (rng() > 0.5 ? 0.68 : -0.68);
          var shootLen = childLen * lerp(0.42, 0.62, rng());
          var sx = clamp(midPt.x + Math.cos(shootAng) * shootLen, width * 0.06, width * 0.94);
          var sy = clamp(midPt.y + Math.sin(shootAng) * shootLen, topSafeY + 12, lowerCanopySafeY);
          addSegment(
            midPt.x,
            midPt.y,
            (midPt.x + sx) * 0.5,
            (midPt.y + sy) * 0.5 - 6,
            sx,
            sy,
            wStart * 0.56,
            1.15,
            3,
            tStart + 0.08,
            clamp(tStart + 0.27, 0.2, 1.0),
            0.9
          );
        }

        if (depth < 3) {
          growSubBranches(ex, ey, childAngle, childLen, wEnd * 0.96, depth + 1, tEnd - 0.03);
        }
      }
    }

    // 3. Sculpted Primary Boughs (5 asymmetrical poetic sumi-e boughs!)
    var primaryBoughs = [
      // Lower-left sweeping bough overarching Bé Dê Đinh Mùi
      {
        x0: midTrunkX - 2,
        y0: midTrunkY - treeH * 0.06,
        cx: baseX - spreadX * 0.44,
        cy: baseY - treeH * 0.48,
        x1: baseX - spreadX * 0.78,
        y1: Math.min(lowerCanopySafeY - 8, baseY - treeH * 0.55),
        w0: trunkBaseW * 0.54,
        w1: trunkBaseW * 0.24,
        startT: 0.28,
        endT: 0.58,
        outAngle: -Math.PI + 0.36
      },
      // Upper-left ascending crown limb
      {
        x0: forkX - 3,
        y0: forkY + 2,
        cx: baseX - spreadX * 0.22,
        cy: baseY - treeH * 0.64,
        x1: baseX - spreadX * 0.50,
        y1: Math.max(topSafeY + 28, baseY - treeH * 0.80),
        w0: trunkBaseW * 0.48,
        w1: trunkBaseW * 0.21,
        startT: 0.36,
        endT: 0.64,
        outAngle: -Math.PI * 0.68
      },
      // Central poetic apex crown
      {
        x0: forkX,
        y0: forkY,
        cx: baseX + spreadX * 0.14,
        cy: baseY - treeH * 0.63,
        x1: baseX + spreadX * 0.06,
        y1: Math.max(topSafeY + 22, baseY - treeH * 0.86),
        w0: trunkBaseW * 0.50,
        w1: trunkBaseW * 0.20,
        startT: 0.38,
        endT: 0.66,
        outAngle: -Math.PI * 0.48
      },
      // Upper-right arching crown limb
      {
        x0: forkX + 2,
        y0: forkY + 4,
        cx: baseX + spreadX * 0.36,
        cy: baseY - treeH * 0.62,
        x1: baseX + spreadX * 0.64,
        y1: Math.max(topSafeY + 34, baseY - treeH * 0.77),
        w0: trunkBaseW * 0.48,
        w1: trunkBaseW * 0.22,
        startT: 0.37,
        endT: 0.65,
        outAngle: -Math.PI * 0.28
      },
      // Lower-right dramatic sweeping bough overarching the Chibi Kids
      {
        x0: forkX + 3,
        y0: forkY + treeH * 0.06,
        cx: baseX + spreadX * 0.52,
        cy: baseY - treeH * 0.46,
        x1: baseX + spreadX * 0.90,
        y1: Math.min(lowerCanopySafeY - 6, baseY - treeH * 0.52),
        w0: trunkBaseW * 0.52,
        w1: trunkBaseW * 0.22,
        startT: 0.32,
        endT: 0.61,
        outAngle: -0.26
      }
    ];

    for (var b = 0; b < primaryBoughs.length; b++) {
      var pb = primaryBoughs[b];
      var clampedX1 = clamp(pb.x1, width * 0.08, width * 0.92);
      var clampedY1 = clamp(pb.y1, topSafeY + 18, lowerCanopySafeY);
      addSegment(pb.x0, pb.y0, pb.cx, pb.cy, clampedX1, clampedY1, pb.w0, pb.w1, 1, pb.startT, pb.endT, 0.34);

      // Mid-bough artistic secondary shoot
      var midB = evalQuad(pb.x0, pb.y0, pb.cx, pb.cy, clampedX1, clampedY1, 0.54);
      var midAng = pb.outAngle + (b % 2 === 0 ? -0.48 : 0.42);
      growSubBranches(midB.x, midB.y, midAng, treeH * lerp(0.17, 0.23, rng()), pb.w0 * 0.52, 2, pb.startT + 0.18);

      // Tip fractal spray
      growSubBranches(clampedX1, clampedY1, pb.outAngle, treeH * lerp(0.20, 0.26, rng()), pb.w1 * 0.96, 2, pb.endT - 0.04);
    }

    // 4. Populate Lush, Airy Multi-Toned 5-Petal Peach Blossoms Along Twigs & Limbs
    var scaleBase = isMobile ? 0.62 : clamp(height / 920, 0.72, 0.96);

    for (var s = 0; s < branches.length; s++) {
      var br = branches[s];
      if (br.depth === 0) continue;

      var clusterCount = br.depth === 3 ? 2 : br.depth === 2 ? 2 : 1;
      for (var cIdx = 0; cIdx < clusterCount; cIdx++) {
        var u =
          br.depth === 1
            ? lerp(0.55, 0.92, rng())
            : clusterCount === 2
              ? cIdx === 0
                ? lerp(0.38, 0.62, rng())
                : lerp(0.78, 1.0, rng())
              : lerp(0.4, 0.95, rng());
        var pt = evalQuad(br.x0, br.y0, br.cx, br.cy, br.x1, br.y1, u);

        // Create airy floral bouquet around twig point (leaving dark sumi-e branches visible!)
        var perCluster =
          br.depth === 3
            ? (rng() < (isMobile ? 0.36 : 0.48) ? 2 : 1)
            : br.depth === 2
              ? (rng() < (isMobile ? 0.42 : 0.54) ? 2 : 1)
              : 2;
        for (var m = 0; m < perCluster; m++) {
          var jitterR = lerp(3, br.depth === 3 ? 17 : 13, rng()) * scaleBase;
          var jitterA = rng() * Math.PI * 2;
          var bx = pt.x + Math.cos(jitterA) * jitterR;
          var by = clamp(pt.y + Math.sin(jitterA) * jitterR, topSafeY + 6, lowerCanopySafeY + 8);

          // Choose palette & openness organically (deeper crimson buds mixed with luminous pink open blooms)
          var palIdx = rng() < 0.2 ? 0 : rng() < 0.52 ? 1 : rng() < 0.82 ? 2 : 3;
          var openRoll = rng();
          var varType = openRoll < 0.46 ? 0 : openRoll < 0.72 ? 1 : openRoll < 0.86 ? 2 : 3;
          var spriteIdx = palIdx * 4 + varType;

          // Distance from fork controls outward blooming ripple (2.0s -> 3.25s)
          var distRatio = clamp(Math.hypot(bx - forkX, by - forkY) / Math.max(140, treeH * 0.95), 0, 1);
          var bloomAt = BLOSSOM_START_T + distRatio * 0.92 + rng() * 0.32;

          blossoms.push({
            x: bx,
            y: by,
            spriteIdx: spriteIdx,
            depthLayer: palIdx === 0 || varType === 3 ? 0 : palIdx === 3 ? 2 : 1,
            scale: lerp(0.54, 1.04, rng()) * scaleBase * (varType === 3 ? 0.84 : 1),
            angle: rng() * Math.PI * 2,
            bloomStart: bloomAt,
            bloomDur: lerp(0.28, 0.44, rng()),
            swayPhase: br.swayPhase + rng() * 0.8,
            tintPal: palIdx
          });
        }

        // Occasional fresh pale-jade spring leaf bud (lộc xuân) at twig tips
        if (br.depth === 3 && cIdx === clusterCount - 1 && rng() > 0.55) {
          leafBuds.push({
            x: pt.x + (rng() - 0.5) * 7,
            y: pt.y + (rng() - 0.5) * 7,
            angle: rng() * Math.PI * 2,
            len: lerp(7, 11.5, rng()) * scaleBase,
            bloomStart: BLOSSOM_START_T + 0.65 + rng() * 0.5,
            swayPhase: br.swayPhase
          });
        }
      }
    }

    // Sort blossoms so deep crimson buds render behind bright rose/blush sunlit foreground blossoms
    blossoms.sort(function (a, b) {
      return a.depthLayer - b.depthLayer;
    });
  }

  function evalQuad(x0, y0, cx, cy, x1, y1, t) {
    var inv = 1 - t;
    return {
      x: inv * inv * x0 + 2 * inv * t * cx + t * t * x1,
      y: inv * inv * y0 + 2 * inv * t * cy + t * t * y1
    };
  }

  /* ------------------------------------------------------------------------
     6. Drifting Peach Petals & Gliding Ink Swallows (Chim Én)
     ------------------------------------------------------------------------ */
  function buildLivingActors() {
    var rng = createRng(202799);

    // 3 graceful ink swallows gliding across the distant mountain peaks
    swallows = [
      {
        x: width * 0.14,
        y: height * 0.25,
        baseY: height * 0.25,
        vx: isMobile ? 22 : 34,
        ampY: 14,
        freqY: 0.72,
        scale: isMobile ? 0.72 : 0.95,
        phase: 0.4,
        flapSpeed: 6.8
      },
      {
        x: width * 0.22,
        y: height * 0.29,
        baseY: height * 0.29,
        vx: isMobile ? 19 : 29,
        ampY: 11,
        freqY: 0.85,
        scale: isMobile ? 0.56 : 0.74,
        phase: 2.1,
        flapSpeed: 7.4
      },
      {
        x: width * 0.78,
        y: height * 0.23,
        baseY: height * 0.23,
        vx: isMobile ? -17 : -25,
        ampY: 10,
        freqY: 0.64,
        scale: isMobile ? 0.54 : 0.68,
        phase: 4.3,
        flapSpeed: 6.2
      }
    ];

    // 28–38 continuous gently drifting peach blossom petals
    driftingPetals = [];
    var petalCount = isMobile ? 28 : 38;
    for (var i = 0; i < petalCount; i++) {
      driftingPetals.push(createDriftingPetal(rng, true));
    }
  }

  function createDriftingPetal(rng, scatterAcrossScreen) {
    var rand = rng || Math.random;
    return {
      x: scatterAcrossScreen ? rand() * width : trunkX + (rand() - 0.5) * width * 0.65,
      y: scatterAcrossScreen ? rand() * (bankY + 40) : lerp(height * 0.18, bankY * 0.65, rand()),
      vx: lerp(10, 32, rand()) * (rand() > 0.18 ? 1 : -0.5),
      vy: lerp(14, 34, rand()),
      size: lerp(0.45, 0.95, rand()) * (isMobile ? 0.85 : 1),
      rot: rand() * Math.PI * 2,
      rotSpeed: lerp(-1.8, 1.8, rand()),
      swayPhase: rand() * Math.PI * 2,
      swayFreq: lerp(1.2, 2.6, rand()),
      swayAmp: lerp(12, 32, rand()),
      flipPhase: rand() * Math.PI * 2,
      flipSpeed: lerp(1.8, 3.6, rand()),
      spriteIdx: Math.floor(rand() * 4),
      alpha: lerp(0.62, 0.95, rand())
    };
  }

  /* ------------------------------------------------------------------------
     7. Pure-SVG Animated Riverbank Characters (100% Inline Vector Markup)
     ------------------------------------------------------------------------ */
  function buildGoatSvg() {
    return (
      '<svg class="ink-char-svg" viewBox="0 0 140 136" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '  <defs>' +
      '    <linearGradient id="inkGoatWoolGrad" x1="0" y1="0" x2="0" y2="1">' +
      '      <stop offset="0%" stop-color="#fffaf0"/>' +
      '      <stop offset="72%" stop-color="#f8ebd4"/>' +
      '      <stop offset="100%" stop-color="#e9d5b4"/>' +
      '    </linearGradient>' +
      '    <linearGradient id="inkGoatHornGrad" x1="0" y1="0" x2="1" y2="1">' +
      '      <stop offset="0%" stop-color="#ffe799"/>' +
      '      <stop offset="55%" stop-color="#e4a93b"/>' +
      '      <stop offset="100%" stop-color="#b4751c"/>' +
      '    </linearGradient>' +
      '  </defs>' +
      '  <ellipse class="goat-shadow" cx="70" cy="128" rx="33" ry="6" fill="#2a2623" opacity="0.24"/>' +
      '  <g class="goat-body-group">' +
      // Cute fluffy wagging tail
      '    <path class="goat-tail" d="M34 90 C23 84 21 73 29 72 C35 72 39 80 39 87 Z" fill="#fff8ea" stroke="#2c2723" stroke-width="2.3" stroke-linejoin="round"/>' +
      // Back hooves (slightly shaded)
      '    <path d="M47 104 L44 121 C44 124 50 124 51 121 L54 104 Z" fill="#e9d8bc" stroke="#2c2723" stroke-width="2.2" stroke-linejoin="round"/>' +
      '    <path d="M44 118 L51 118 L50.5 123 C48 124.5 45 124.5 44 122.5 Z" fill="#4b3a30"/>' +
      '    <path d="M84 104 L88 120 C89 123 95 122 94 119 L90 103 Z" fill="#e9d8bc" stroke="#2c2723" stroke-width="2.2" stroke-linejoin="round"/>' +
      '    <path d="M87.5 117 L94 116 L94.5 121 C92 123 89 123 88 121 Z" fill="#4b3a30"/>' +
      // Plump fluffy cloud-like goat body
      '    <path d="M36 86 C33 74 44 65 56 67 C63 61 78 61 86 68 C98 68 106 78 103 90 C106 101 97 110 85 109 C76 113 62 113 53 108 C41 110 33 100 36 86 Z" fill="url(#inkGoatWoolGrad)" stroke="#2c2723" stroke-width="2.5" stroke-linejoin="round"/>' +
      // Front hooves (playfully prancing)
      '    <path d="M55 106 L53 123 C53 126 60 126 61 123 L62 106 Z" fill="#fff7e8" stroke="#2c2723" stroke-width="2.2" stroke-linejoin="round"/>' +
      '    <path d="M53.2 120 L60.8 120 L60.5 125 C58 126.5 55 126.5 53.3 124.5 Z" fill="#3c2d24"/>' +
      '    <path d="M76 105 L81 121 C82 124 88 123 88 119.5 L83 104 Z" fill="#fff7e8" stroke="#2c2723" stroke-width="2.2" stroke-linejoin="round"/>' +
      '    <path d="M80 118 L87.5 117 L88 122 C86 124 82 124 81 122 Z" fill="#3c2d24"/>' +
      // Festive Red & Gold Spring Collar (Xuân Đinh Mùi 2027)
      '    <path d="M54 78 Q73 91 92 78 Q94 84 91 88 Q73 99 55 88 Q52 84 54 78 Z" fill="#c8372d" stroke="#2c2723" stroke-width="2" stroke-linejoin="round"/>' +
      '    <path d="M57 82 Q73 93 89 82" fill="none" stroke="#ffe28a" stroke-width="1.6" stroke-dasharray="3 2.5" stroke-linecap="round"/>' +
      // Tiny golden 5-petal peach-flower collar charm & red tassel
      '    <g class="goat-charm">' +
      '      <path d="M74 96 L71 104 M74 96 L77 104" stroke="#c8372d" stroke-width="1.8" stroke-linecap="round"/>' +
      '      <circle cx="74" cy="91.5" r="2.2" fill="#ffe28a"/>' +
      '      <circle cx="77" cy="93.5" r="2.2" fill="#ffe28a"/>' +
      '      <circle cx="75.8" cy="96.8" r="2.2" fill="#ffe28a"/>' +
      '      <circle cx="72.2" cy="96.8" r="2.2" fill="#ffe28a"/>' +
      '      <circle cx="71" cy="93.5" r="2.2" fill="#ffe28a"/>' +
      '      <circle cx="74" cy="94.5" r="1.8" fill="#d94235"/>' +
      '    </g>' +
      // Floppy cute goat ears (animated)
      '    <g class="goat-ear-left">' +
      '      <path d="M50 51 C36 47 28 57 32 65 C36 72 47 67 51 59 Z" fill="#fff7e8" stroke="#2c2723" stroke-width="2.3" stroke-linejoin="round"/>' +
      '      <path d="M47 54 C39 53 34 58 37 63 C40 66 46 63 48 58 Z" fill="#f7b1a6"/>' +
      '    </g>' +
      '    <g class="goat-ear-right">' +
      '      <path d="M94 51 C108 47 116 57 112 65 C108 72 97 67 93 59 Z" fill="#fff7e8" stroke="#2c2723" stroke-width="2.3" stroke-linejoin="round"/>' +
      '      <path d="M97 54 C105 53 110 58 107 63 C104 66 98 63 96 58 Z" fill="#f7b1a6"/>' +
      '    </g>' +
      // Cute curved golden horns
      '    <path d="M56 38 C49 27 52 17 61 19 C57 24 58 30 63 36 Z" fill="url(#inkGoatHornGrad)" stroke="#2c2723" stroke-width="2.2" stroke-linejoin="round"/>' +
      '    <path d="M88 38 C95 27 92 17 83 19 C87 24 86 30 81 36 Z" fill="url(#inkGoatHornGrad)" stroke="#2c2723" stroke-width="2.2" stroke-linejoin="round"/>' +
      // Chibi Goat Head
      '    <ellipse cx="72" cy="57" rx="26" ry="23" fill="#fff9ee" stroke="#2c2723" stroke-width="2.5"/>' +
      // Fluffy forehead wool tuft
      '    <path d="M56 38 C59 30 67 30 70 35 C74 28 84 30 86 38 C89 42 84 46 79 44 C75 47 68 47 64 44 C58 46 54 42 56 38 Z" fill="#fffdf7" stroke="#2c2723" stroke-width="2.1" stroke-linejoin="round"/>' +
      // Sparkling eyes
      '    <circle cx="62" cy="56" r="4.1" fill="#231f1d"/>' +
      '    <circle cx="63.4" cy="54.4" r="1.5" fill="#ffffff"/>' +
      '    <circle cx="60.6" cy="57.4" r="0.7" fill="#ffffff"/>' +
      '    <circle cx="82" cy="56" r="4.1" fill="#231f1d"/>' +
      '    <circle cx="83.4" cy="54.4" r="1.5" fill="#ffffff"/>' +
      '    <circle cx="80.6" cy="57.4" r="0.7" fill="#ffffff"/>' +
      // Rosy blush cheeks
      '    <ellipse cx="53.5" cy="63" rx="5.2" ry="3.2" fill="#f38579" opacity="0.56"/>' +
      '    <ellipse cx="90.5" cy="63" rx="5.2" ry="3.2" fill="#f38579" opacity="0.56"/>' +
      // Tiny nose & cheerful smile + tiny chin beard tuft
      '    <ellipse cx="72" cy="62" rx="2.7" ry="1.8" fill="#e97972"/>' +
      '    <path d="M67 66.5 Q70 70 72 67 Q74 70 77 66.5" fill="none" stroke="#2c2723" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '    <path d="M69 78 Q72 84 75 78" fill="#fff9ee" stroke="#2c2723" stroke-width="1.8" stroke-linecap="round"/>' +
      '  </g>' +
      '</svg>'
    );
  }

  function buildChibiBoySvg() {
    return (
      '<svg class="ink-char-svg" viewBox="0 0 120 138" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '  <defs>' +
      '    <linearGradient id="inkBoyTunicGrad" x1="0" y1="0" x2="0" y2="1">' +
      '      <stop offset="0%" stop-color="#4ba090"/>' +
      '      <stop offset="100%" stop-color="#286c60"/>' +
      '    </linearGradient>' +
      '  </defs>' +
      '  <ellipse class="chibi-boy-shadow" cx="60" cy="132" rx="25" ry="5.5" fill="#2a2623" opacity="0.24"/>' +
      '  <g class="chibi-boy-mover">' +
      // Legs & ink cloth slippers
      '    <path d="M50 112 L48 126" stroke="#2a3536" stroke-width="6.5" stroke-linecap="round"/>' +
      '    <path d="M70 112 L72 126" stroke="#2a3536" stroke-width="6.5" stroke-linecap="round"/>' +
      '    <ellipse cx="46.5" cy="127.5" rx="6.2" ry="3.6" fill="#252220"/>' +
      '    <ellipse cx="73.5" cy="127.5" rx="6.2" ry="3.6" fill="#252220"/>' +
      // Expressive arms in jade-teal sleeves
      '    <g class="chibi-boy-arm-l">' +
      '      <path d="M43 87 C32 82 26 73 28 67" fill="none" stroke="#368475" stroke-width="9.5" stroke-linecap="round"/>' +
      '      <path d="M43 87 C32 82 26 73 28 67" fill="none" stroke="#252220" stroke-width="11.5" stroke-linecap="round" opacity="0.12"/>' +
      '      <circle cx="27" cy="65" r="5" fill="#ffe6d1" stroke="#2a2623" stroke-width="2"/>' +
      '    </g>' +
      '    <g class="chibi-boy-arm-r">' +
      '      <path d="M77 87 C88 82 94 73 92 67" fill="none" stroke="#368475" stroke-width="9.5" stroke-linecap="round"/>' +
      '      <circle cx="93" cy="65" r="5" fill="#ffe6d1" stroke="#2a2623" stroke-width="2"/>' +
      '    </g>' +
      // Traditional Jade-Teal Festive Tunic (Áo dài trẻ em)
      '    <path d="M43 81 L77 81 L83 116 C72 119 48 119 37 116 Z" fill="url(#inkBoyTunicGrad)" stroke="#2a2623" stroke-width="2.4" stroke-linejoin="round"/>' +
      // Golden crossover lapel & collar trim
      '    <path d="M51 81 L64 93 L75 81" fill="none" stroke="#ffe394" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '    <path d="M64 93 L64 115" stroke="#ffe394" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>' +
      // Vermilion spring waist sash
      '    <path d="M40 101 Q60 106 80 101 L81 106 Q60 111 39 106 Z" fill="#c8372d" stroke="#2a2623" stroke-width="1.7"/>' +
      '    <circle cx="60" cy="105" r="3" fill="#ffe28a" stroke="#2a2623" stroke-width="1.4"/>' +
      // Chibi Head
      '    <circle cx="60" cy="54" r="27" fill="#ffe9d6" stroke="#2a2623" stroke-width="2.5"/>' +
      // Playful ink-black chibi hair with lively cowlick tuft
      '    <path d="M33 52 C32 31 46 23 60 23 C75 23 88 31 87 52 C83 43 76 39 68 41 C63 36 56 36 51 42 C44 39 37 43 33 52 Z" fill="#252220" stroke="#1e1c1a" stroke-width="2.2" stroke-linejoin="round"/>' +
      '    <path d="M57 24 C55 15 63 13 66 20 C69 15 74 18 70 25 Z" fill="#252220" stroke="#1e1c1a" stroke-width="1.8" stroke-linejoin="round"/>' +
      // Big expressive cheerful eyes
      '    <circle cx="49.5" cy="55.5" r="4.2" fill="#221f1d"/>' +
      '    <circle cx="51" cy="53.8" r="1.6" fill="#ffffff"/>' +
      '    <circle cx="70.5" cy="55.5" r="4.2" fill="#221f1d"/>' +
      '    <circle cx="72" cy="53.8" r="1.6" fill="#ffffff"/>' +
      // Rosy blush cheeks
      '    <ellipse cx="42" cy="62" rx="4.8" ry="2.9" fill="#f38679" opacity="0.58"/>' +
      '    <ellipse cx="78" cy="62" rx="4.8" ry="2.9" fill="#f38679" opacity="0.58"/>' +
      // Joyful beaming grin
      '    <path d="M52.5 64.5 Q60 73 67.5 64.5 Z" fill="#d94e45" stroke="#2a2623" stroke-width="1.9" stroke-linejoin="round"/>' +
      '    <path d="M55.5 67.5 Q60 70.5 64.5 67.5" fill="none" stroke="#fbd0c8" stroke-width="1.5" stroke-linecap="round"/>' +
      '  </g>' +
      '</svg>'
    );
  }

  function buildChibiGirlSvg() {
    return (
      '<svg class="ink-char-svg" viewBox="0 0 120 138" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '  <defs>' +
      '    <linearGradient id="inkGirlTunicGrad" x1="0" y1="0" x2="0" y2="1">' +
      '      <stop offset="0%" stop-color="#ec6859"/>' +
      '      <stop offset="100%" stop-color="#c6392c"/>' +
      '    </linearGradient>' +
      '  </defs>' +
      '  <ellipse class="chibi-girl-shadow" cx="60" cy="132" rx="25" ry="5.5" fill="#2a2623" opacity="0.24"/>' +
      '  <g class="chibi-girl-mover">' +
      // Twin hair buns & fluttering gold-crimson ribbons (behind head)
      '    <g class="chibi-girl-ribbon-l">' +
      '      <path d="M29 36 C21 44 19 52 24 56 C27 52 30 45 33 38 Z" fill="#f3c15b" stroke="#2a2623" stroke-width="1.6" stroke-linejoin="round"/>' +
      '      <path d="M31 37 C24 41 18 46 18 50" fill="none" stroke="#c8372d" stroke-width="2" stroke-linecap="round"/>' +
      '    </g>' +
      '    <g class="chibi-girl-ribbon-r">' +
      '      <path d="M91 36 C99 44 101 52 96 56 C93 52 90 45 87 38 Z" fill="#f3c15b" stroke="#2a2623" stroke-width="1.6" stroke-linejoin="round"/>' +
      '      <path d="M89 37 C96 41 102 46 102 50" fill="none" stroke="#c8372d" stroke-width="2" stroke-linecap="round"/>' +
      '    </g>' +
      '    <circle cx="32" cy="34" r="10.5" fill="#252220" stroke="#1e1c1a" stroke-width="2.2"/>' +
      '    <circle cx="88" cy="34" r="10.5" fill="#252220" stroke="#1e1c1a" stroke-width="2.2"/>' +
      // Golden hair bun bands + tiny peach flower pins
      '    <circle cx="35.5" cy="37.5" r="3.4" fill="#fbd0c8" stroke="#c8372d" stroke-width="1.3"/>' +
      '    <circle cx="35.5" cy="37.5" r="1.2" fill="#ffe28a"/>' +
      '    <circle cx="84.5" cy="37.5" r="3.4" fill="#fbd0c8" stroke="#c8372d" stroke-width="1.3"/>' +
      '    <circle cx="84.5" cy="37.5" r="1.2" fill="#ffe28a"/>' +
      // Legs & ink slippers
      '    <path d="M52 115 L51 126" stroke="#ffe5cf" stroke-width="5.5" stroke-linecap="round"/>' +
      '    <path d="M68 115 L69 126" stroke="#ffe5cf" stroke-width="5.5" stroke-linecap="round"/>' +
      '    <ellipse cx="49.5" cy="127.5" rx="5.8" ry="3.4" fill="#b92821" stroke="#2a2623" stroke-width="1.6"/>' +
      '    <ellipse cx="70.5" cy="127.5" rx="5.8" ry="3.4" fill="#b92821" stroke="#2a2623" stroke-width="1.6"/>' +
      // Warm cream spring skirt underneath tunic
      '    <path d="M40 104 L80 104 L85 117 C72 121 48 121 35 117 Z" fill="#faf2e1" stroke="#2a2623" stroke-width="2.2" stroke-linejoin="round"/>' +
      '    <path d="M38 114 Q60 118 82 114" fill="none" stroke="#e95b4b" stroke-width="1.5" opacity="0.7"/>' +
      // Left arm tucked gently
      '    <path d="M44 87 C35 92 34 99 39 102" fill="none" stroke="#d84639" stroke-width="8.5" stroke-linecap="round"/>' +
      '    <circle cx="40" cy="102.5" r="4.6" fill="#ffe6d1" stroke="#2a2623" stroke-width="2"/>' +
      // Right waving arm (animated!)
      '    <g class="chibi-girl-wave-arm">' +
      '      <path d="M77 86 C88 80 95 70 95 62" fill="none" stroke="#d84639" stroke-width="8.8" stroke-linecap="round"/>' +
      '      <circle cx="95.5" cy="60.5" r="4.9" fill="#ffe6d1" stroke="#2a2623" stroke-width="2"/>' +
      '    </g>' +
      // Festive Coral-Crimson Tunic
      '    <path d="M44 81 L76 81 L81 107 C69 110 51 110 39 107 Z" fill="url(#inkGirlTunicGrad)" stroke="#2a2623" stroke-width="2.4" stroke-linejoin="round"/>' +
      // Golden spring collar & delicate flower button
      '    <path d="M51 81 Q60 89 69 81" fill="none" stroke="#ffe499" stroke-width="2.5" stroke-linecap="round"/>' +
      '    <circle cx="60" cy="94" r="3.4" fill="#ffe28a" opacity="0.9"/>' +
      '    <circle cx="60" cy="94" r="1.4" fill="#c8372d"/>' +
      // Chibi Head
      '    <circle cx="60" cy="54" r="26.5" fill="#ffe9d6" stroke="#2a2623" stroke-width="2.5"/>' +
      // Sweet soft bangs hair
      '    <path d="M33.5 52 C33 32 46 24 60 24 C74 24 87 32 86.5 52 C81 42 73 40 66 43 C62 39 58 39 54 43 C47 40 39 42 33.5 52 Z" fill="#252220" stroke="#1e1c1a" stroke-width="2.2" stroke-linejoin="round"/>' +
      // Happy bright eyes
      '    <circle cx="49.5" cy="55.5" r="4.1" fill="#221f1d"/>' +
      '    <circle cx="51" cy="53.8" r="1.6" fill="#ffffff"/>' +
      '    <circle cx="48.5" cy="57.2" r="0.7" fill="#ffffff"/>' +
      '    <circle cx="70.5" cy="55.5" r="4.1" fill="#221f1d"/>' +
      '    <circle cx="72" cy="53.8" r="1.6" fill="#ffffff"/>' +
      '    <circle cx="69.5" cy="57.2" r="0.7" fill="#ffffff"/>' +
      // Rosy watercolor blush
      '    <ellipse cx="42" cy="62" rx="5" ry="3" fill="#f38679" opacity="0.62"/>' +
      '    <ellipse cx="78" cy="62" rx="5" ry="3" fill="#f38679" opacity="0.62"/>' +
      // Warm cheerful smile
      '    <path d="M54 64.5 Q60 70.5 66 64.5" fill="none" stroke="#2a2623" stroke-width="2.1" stroke-linecap="round"/>' +
      '  </g>' +
      '</svg>'
    );
  }

  function buildHeartLetterSvg() {
    return (
      '<svg class="chibi-letter-svg" viewBox="0 0 72 66" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '  <defs>' +
      '    <linearGradient id="inkHeartGlowGrad" x1="0" y1="0" x2="1" y2="1">' +
      '      <stop offset="0%" stop-color="#f26758"/>' +
      '      <stop offset="52%" stop-color="#d4392e"/>' +
      '      <stop offset="100%" stop-color="#a81f18"/>' +
      '    </linearGradient>' +
      '  </defs>' +
      // Twinkling golden sparkles around the glowing heart
      '  <path class="chibi-sparkle chibi-sparkle--a" d="M11 13 L12.5 8 L14 13 L19 14.5 L14 16 L12.5 21 L11 16 L6 14.5 Z" fill="#f3c15b"/>' +
      '  <path class="chibi-sparkle chibi-sparkle--b" d="M59 10 L60.2 6.5 L61.4 10 L65 11.2 L61.4 12.4 L60.2 16 L59 12.4 L55.5 11.2 Z" fill="#ffe28a"/>' +
      '  <path class="chibi-sparkle chibi-sparkle--c" d="M61 45 L62 42 L63 45 L66 46 L63 47 L62 50 L61 47 L58 46 Z" fill="#f48a7b"/>' +
      // Luminous Crimson-Gold Heart
      '  <path d="M36 58 C36 58 11 43 11 25.5 C11 16.5 18 10.5 25.5 10.5 C30.5 10.5 34.2 13.4 36 17 C37.8 13.4 41.5 10.5 46.5 10.5 C54 10.5 61 16.5 61 25.5 C61 43 36 58 36 58 Z" fill="url(#inkHeartGlowGrad)" stroke="#ffe394" stroke-width="2.2" stroke-linejoin="round"/>' +
      // Miniature Spring Letter Envelope tucked inside the heart
      '  <rect x="23" y="25" width="26" height="17" rx="2.5" fill="#fdf6e6" stroke="#b92821" stroke-width="1.5"/>' +
      '  <path d="M23.5 26 L36 35 L48.5 26" fill="none" stroke="#c8372d" stroke-width="1.5" stroke-linejoin="round"/>' +
      '  <circle cx="36" cy="34.5" r="3.1" fill="#e95b4b" stroke="#ffe28a" stroke-width="1.1"/>' +
      '</svg>'
    );
  }

  function mountCharacters() {
    if (!charactersLayerEl) return;

    charactersLayerEl.innerHTML =
      '<div class="ink-char-anchor ink-char-anchor--goat">' +
      '  <div class="ink-char ink-char--goat" role="button" tabindex="0" aria-label="Bé Dê Đinh Mùi 2027 nhảy múa mừng xuân">' +
      buildGoatSvg() +
      '  </div>' +
      '</div>' +
      '<div class="ink-char-anchor ink-char-anchor--chibi-group">' +
      '  <div class="ink-char ink-char--boy" role="button" tabindex="0" aria-label="Bé trai vui xuân nhào lộn">' +
      buildChibiBoySvg() +
      '  </div>' +
      '  <div class="chibi-letter-wrap">' +
      '    <button type="button" id="btn-chibi-letter" class="chibi-letter-trigger" aria-label="Mở thư chúc Tết gửi tất cả mọi người">' +
      buildHeartLetterSvg() +
      '      <span class="chibi-letter-label">Mở thư</span>' +
      '    </button>' +
      '  </div>' +
      '  <div class="ink-char ink-char--girl" role="button" tabindex="0" aria-label="Bé gái vẫy tay chúc mừng năm mới">' +
      buildChibiGirlSvg() +
      '  </div>' +
      '</div>';

    // Wire glowing heart/letter button to open universal Tet greeting modal
    var heartBtn = global.document.getElementById('btn-chibi-letter');
    if (heartBtn) {
      heartBtn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var rect = heartBtn.getBoundingClientRect();
        bloomAt(rect.left + rect.width / 2, rect.top + rect.height * 0.42);
        if (typeof Tet.emit === 'function') {
          Tet.emit('letter:open-request', { source: 'chibi-heart' });
        }
      });
    }

    // Playful petal burst when clicking/tapping Bé Dê or either Chibi kid
    var interactiveChars = charactersLayerEl.querySelectorAll('.ink-char');
    for (var i = 0; i < interactiveChars.length; i++) {
      (function (el) {
        function exciteChar(ev) {
          if (ev) ev.stopPropagation();
          var rect = el.getBoundingClientRect();
          bloomAt(rect.left + rect.width / 2, rect.top + rect.height * 0.25);
          el.classList.remove('is-excited');
          void el.offsetWidth;
          el.classList.add('is-excited');
          global.setTimeout(function () {
            el.classList.remove('is-excited');
          }, 1500);
        }

        el.addEventListener('click', exciteChar);
        el.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            exciteChar(ev);
          }
        });
      })(interactiveChars[i]);
    }
  }

  /* ------------------------------------------------------------------------
     8. Canvas Rendering Subroutines (60fps High-DPI Watercolor & Sumi-e)
     ------------------------------------------------------------------------ */
  function drawMountains(t) {
    if (mountainCaches.length === 0) return;

    // 0.0s -> 1.2s: Mountains bloom upward & outward from center like wet ink on rice paper
    var starts = [0.0, 0.14, 0.28];
    var durs = [0.92, 0.94, 0.92];

    for (var i = 0; i < mountainCaches.length; i++) {
      var p = clamp((t - starts[i]) / durs[i], 0, 1);
      if (p <= 0) continue;
      var eased = easeOutCubic(p);

      ctx.save();
      if (eased < 0.999) {
        var halfW = (width * 0.56) * eased + width * 0.06;
        ctx.beginPath();
        ctx.rect(width * 0.5 - halfW, 0, halfW * 2, bankY + 4);
        ctx.clip();
      }

      var riseY = (1 - eased) * (34 - i * 6);
      ctx.globalAlpha = eased;
      ctx.drawImage(mountainCaches[i], 0, riseY, width, height);
      ctx.restore();

      // Soft drifting mist ribbon between mountain layers
      if (i < mistBands.length) {
        var mb = mistBands[i];
        var mx = mb.baseX + Math.sin(elapsedTime * mb.speed + i * 1.9) * mb.amp;
        var mistAlpha = mb.alpha * eased;
        if (mistAlpha > 0.01) {
          ctx.save();
          ctx.translate(mx, mb.y);
          ctx.scale(1, mb.ry / mb.rx);
          var mg = ctx.createRadialGradient(0, 0, mb.rx * 0.08, 0, 0, mb.rx);
          mg.addColorStop(0, 'rgba(248, 241, 228, ' + mistAlpha.toFixed(3) + ')');
          mg.addColorStop(1, 'rgba(248, 241, 228, 0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(0, 0, mb.rx, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  function drawWaterPond(t) {
    var pondReveal = easeOutCubic(clamp((t - 0.35) / 0.95, 0, 1));
    if (pondReveal <= 0) return;

    var pondH = Math.max(40, height - bankY);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, bankY, width, pondH);
    ctx.clip();

    // 1. Muted celadon-jade watercolor pond wash
    var wGrad = ctx.createLinearGradient(0, bankY, 0, height);
    wGrad.addColorStop(0, 'rgba(196, 211, 204, ' + (0.48 * pondReveal).toFixed(3) + ')');
    wGrad.addColorStop(0.45, 'rgba(214, 224, 218, ' + (0.56 * pondReveal).toFixed(3) + ')');
    wGrad.addColorStop(1, 'rgba(235, 227, 210, ' + (0.36 * pondReveal).toFixed(3) + ')');
    ctx.fillStyle = wGrad;
    ctx.fillRect(0, bankY, width, pondH);

    // 2. Faint inverted mountain shadow reflection
    if (mountainCaches.length > 1) {
      ctx.save();
      ctx.globalAlpha = 0.13 * pondReveal;
      ctx.translate(0, bankY * 1.36);
      ctx.scale(1, -0.36);
      ctx.drawImage(mountainCaches[1], 0, 0, width, height);
      ctx.restore();
    }

    // 3. Mirrored soft coral-pink peach blossom reflections rippling in the water
    var blossomRefReveal = easeOutCubic(clamp((t - BLOSSOM_START_T) / 1.4, 0, 1));
    if (blossomRefReveal > 0.01) {
      var refSpread = isMobile ? width * 0.28 : Math.min(width * 0.21, 260);
      var rows = 9;
      for (var r = 0; r < rows; r++) {
        var frac = (r + 0.5) / rows;
        var ry = bankY + 12 + frac * Math.min(pondH * 0.62, 130);
        var rippleShift = Math.sin(elapsedTime * 1.55 + r * 0.95) * (5 + frac * 7);
        var rx = trunkX + rippleShift + (r % 2 === 0 ? -12 : 14);
        var rw = refSpread * (1 - frac * 0.42) * (0.72 + 0.28 * Math.sin(r * 1.7));
        var rh = lerp(5.5, 11.5, frac);

        var rGrad = ctx.createRadialGradient(rx, ry, 2, rx, ry, rw);
        var baseA = (0.17 - frac * 0.09) * blossomRefReveal;
        rGrad.addColorStop(0, r % 2 === 0 ? 'rgba(226, 94, 82, ' + baseA.toFixed(3) + ')' : 'rgba(244, 146, 134, ' + baseA.toFixed(3) + ')');
        rGrad.addColorStop(1, 'rgba(244, 146, 134, 0)');
        ctx.save();
        ctx.translate(rx, ry);
        ctx.scale(1, rh / Math.max(10, rw));
        ctx.fillStyle = rGrad;
        ctx.beginPath();
        ctx.arc(0, 0, rw, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 4. Slow horizontal translucent water shimmers
    for (var s = 0; s < waterShimmers.length; s++) {
      var sh = waterShimmers[s];
      var shimmerAlpha = (0.28 + 0.24 * Math.sin(elapsedTime * 1.3 + sh.phase)) * pondReveal;
      ctx.strokeStyle = sh.isLight
        ? 'rgba(252, 248, 238, ' + shimmerAlpha.toFixed(3) + ')'
        : 'rgba(84, 102, 100, ' + (shimmerAlpha * 0.34).toFixed(3) + ')';
      ctx.lineWidth = sh.isLight ? 1.35 : 1.05;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sh.x - sh.len * 0.5, sh.y);
      ctx.lineTo(sh.x + sh.len * 0.5, sh.y);
      ctx.stroke();
    }

    // 5. Mottled pale-jade & cream lotus / lily pads with fine dark-ink speckles
    for (var lp = 0; lp < lilyPads.length; lp++) {
      var pad = lilyPads[lp];
      var bobX = Math.sin(elapsedTime * 0.85 + pad.phase) * 2.2;
      var bobY = Math.cos(elapsedTime * 0.65 + pad.phase) * 0.9;
      var px = pad.x + bobX;
      var py = pad.y + bobY;

      ctx.save();
      ctx.globalAlpha = pondReveal * 0.92;
      ctx.translate(px, py);

      // Soft water shadow beneath lily pad
      ctx.fillStyle = 'rgba(72, 88, 82, 0.14)';
      ctx.beginPath();
      ctx.ellipse(1.5, 3, pad.rx * 1.02, pad.ry * 1.02, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lily pad body with subtle lotus V-notch
      ctx.fillStyle = pad.fill;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.ellipse(0, 0, pad.rx, pad.ry, 0, pad.notchAngle + 0.24, pad.notchAngle + Math.PI * 2 - 0.24);
      ctx.closePath();
      ctx.fill();

      // Subtle watercolor rim & radiating veins
      ctx.strokeStyle = 'rgba(62, 74, 68, 0.34)';
      ctx.lineWidth = 1.05;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(92, 108, 98, 0.24)';
      ctx.lineWidth = 0.7;
      for (var v = 0; v < 5; v++) {
        var va = pad.notchAngle + 0.75 + v * 1.05;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(va) * pad.rx * 0.78, Math.sin(va) * pad.ry * 0.78);
        ctx.stroke();
      }

      // Fine calligraphic dark-ink speckles on each lily pad
      ctx.fillStyle = 'rgba(42, 46, 44, 0.42)';
      for (var sp = 0; sp < pad.speckles.length; sp++) {
        var sk = pad.speckles[sp];
        ctx.beginPath();
        ctx.arc(sk.ox * pad.rx, sk.oy * pad.ry, sk.sz, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    // 6. Vertical dark-ink water reeds rising in the pond
    for (var rc = 0; rc < reedClusters.length; rc++) {
      var cluster = reedClusters[rc];
      var sway = Math.sin(elapsedTime * 1.35 + cluster.phase) * 4.5;

      for (var st = 0; st < cluster.stalks.length; st++) {
        var stalk = cluster.stalks[st];
        var sx = cluster.x + stalk.dx;
        var sy = cluster.y;
        var tipX = sx + stalk.lean + sway;
        var tipY = sy - stalk.h * pondReveal;

        ctx.save();
        ctx.strokeStyle = 'rgba(38, 42, 40, ' + (0.62 * pondReveal).toFixed(3) + ')';
        ctx.lineWidth = stalk.w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + stalk.lean * 0.35 + sway * 0.45, (sy + tipY) * 0.5, tipX, tipY);
        ctx.stroke();

        // Tiny slender reed tassel tip
        if (stalk.hasTip && pondReveal > 0.6) {
          ctx.fillStyle = 'rgba(54, 58, 54, ' + (0.52 * pondReveal).toFixed(3) + ')';
          ctx.beginPath();
          ctx.ellipse(tipX, tipY + 4, 1.8, 5.2, (stalk.lean + sway) * 0.015, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    ctx.restore();
  }

  function drawRiverbankAndGrass(t) {
    // 0.32s -> 1.05s: Calligraphic black ink riverbank brushes outward from center
    var bankP = easeOutCubic(clamp((t - 0.32) / 0.72, 0, 1));
    if (bankP <= 0 || bankPoints.length < 2) return;

    var halfSpan = width * 0.56 * bankP;
    var minX = trunkX - halfSpan;
    var maxX = trunkX + halfSpan;

    ctx.save();
    ctx.beginPath();
    ctx.rect(minX, bankY - 38, maxX - minX, 56);
    ctx.clip();

    // Soft ink-wash earth shadow directly along the riverbank edge
    var bankWash = ctx.createLinearGradient(0, bankY - 5, 0, bankY + 12);
    bankWash.addColorStop(0, 'rgba(38, 36, 33, 0)');
    bankWash.addColorStop(0.45, 'rgba(38, 36, 33, 0.16)');
    bankWash.addColorStop(1, 'rgba(38, 36, 33, 0)');
    ctx.fillStyle = bankWash;
    ctx.fillRect(0, bankY - 5, width, 17);

    // Primary crisp hand-inked horizontal brush stroke
    ctx.strokeStyle = '#1f1d1b';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (var i = 0; i < bankPoints.length - 1; i++) {
      var a = bankPoints[i];
      var b = bankPoints[i + 1];
      ctx.lineWidth = a.thick;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Secondary dry-brush calligraphic echo stroke
    ctx.strokeStyle = 'rgba(42, 40, 38, 0.32)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (var j = 0; j < bankPoints.length; j++) {
      var pt = bankPoints[j];
      if (j === 0) ctx.moveTo(pt.x, pt.y + 3.2);
      else ctx.lineTo(pt.x, pt.y + 3.2);
    }
    ctx.stroke();

    // Scholar ink stones grounding the peach tree roots
    for (var st = 0; st < rootStones.length; st++) {
      var stone = rootStones[st];
      ctx.save();
      ctx.translate(stone.x, stone.y);
      ctx.rotate(stone.rot);
      ctx.fillStyle = '#3b3936';
      ctx.beginPath();
      ctx.ellipse(0, 0, stone.rx, stone.ry, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1f1d1b';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Swaying calligraphic ink grass tufts along the riverbank
    for (var g = 0; g < grassTufts.length; g++) {
      var tuft = grassTufts[g];
      var gp = easeOutCubic(clamp((t - tuft.revealAt) / 0.42, 0, 1));
      if (gp <= 0) continue;

      var breeze = Math.sin(elapsedTime * 1.7 + tuft.phase) * 3.8;
      for (var bl = 0; bl < tuft.blades.length; bl++) {
        var blade = tuft.blades[bl];
        var bx = tuft.x + blade.dx;
        var by = tuft.y + 1;
        var bh = blade.h * gp;
        var tipX = bx + (blade.lean + breeze) * gp;
        var tipY = by - bh;

        ctx.strokeStyle = 'rgba(30, 28, 26, ' + (blade.alpha * gp).toFixed(3) + ')';
        ctx.lineWidth = blade.w;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + blade.lean * 0.25 + breeze * 0.4, by - bh * 0.55, tipX, tipY);
        ctx.stroke();
      }
    }
  }

  // Continuous spatial wind field so connected trunk/bough/twig/blossom joints never separate!
  function getTreeWindX(x, y, windRamp) {
    if (windRamp <= 0 || y >= bankY) return 0;
    var treeSpan = Math.max(180, bankY - height * 0.2);
    var hNorm = clamp((bankY - y) / treeSpan, 0, 1);
    var flex = hNorm * hNorm;
    var wave =
      Math.sin(elapsedTime * 1.15 + x * 0.004) * 3.8 +
      Math.sin(elapsedTime * 2.05 + y * 0.009) * 1.2;
    return wave * flex * windRamp;
  }

  function drawTaperedBranchSegment(br, localP, windRamp) {
    // Subdivide quadratic Bezier [0, localP] via exact De Casteljau algorithm
    var x0 = br.x0 + getTreeWindX(br.x0, br.y0, windRamp);
    var y0 = br.y0;
    var cx = br.cx + getTreeWindX(br.cx, br.cy, windRamp);
    var cy = br.cy;
    var x1 = br.x1 + getTreeWindX(br.x1, br.y1, windRamp);
    var y1 = br.y1;

    var subCx = lerp(x0, cx, localP);
    var subCy = lerp(y0, cy, localP);
    var q1x = lerp(cx, x1, localP);
    var q1y = lerp(cy, y1, localP);
    var subX1 = lerp(subCx, q1x, localP);
    var subY1 = lerp(subCy, q1y, localP);

    var wEndCur = lerp(br.w0, br.w1, localP);
    var steps = br.depth <= 1 ? 8 : 5;

    var leftPts = [];
    var rightPts = [];

    for (var i = 0; i <= steps; i++) {
      var u = i / steps;
      var inv = 1 - u;
      var px = inv * inv * x0 + 2 * inv * u * subCx + u * u * subX1;
      var py = inv * inv * y0 + 2 * inv * u * subCy + u * u * subY1;

      // Tangent derivative
      var tx = 2 * inv * (subCx - x0) + 2 * u * (subX1 - subCx);
      var ty = 2 * inv * (subCy - y0) + 2 * u * (subY1 - subCy);
      var len = Math.hypot(tx, ty) || 1;
      var nx = -ty / len;
      var ny = tx / len;

      // Subtle organic gnarled trunk knot swell on trunk & main boughs
      var knot = br.depth <= 1 ? Math.sin(u * Math.PI * 2.2) * (br.depth === 0 ? 1.1 : 0.45) : 0;
      var halfW = Math.max(0.55, (lerp(br.w0, wEndCur, u) + knot) * 0.5);

      leftPts.push({ x: px + nx * halfW, y: py + ny * halfW });
      rightPts.push({ x: px - nx * halfW, y: py - ny * halfW });
    }

    ctx.fillStyle = br.depth === 3 ? '#262320' : '#1c1a18';
    ctx.beginPath();
    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    for (var l = 1; l < leftPts.length; l++) {
      ctx.lineTo(leftPts[l].x, leftPts[l].y);
    }
    for (var r = rightPts.length - 1; r >= 0; r--) {
      ctx.lineTo(rightPts[r].x, rightPts[r].y);
    }
    ctx.closePath();
    ctx.fill();

    // Smooth round ink brush joints at endpoints (separate paths to avoid chord artifacts)
    ctx.beginPath();
    ctx.arc(x0, y0, br.w0 * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(subX1, subY1, Math.max(0.6, wEndCur * 0.46), 0, Math.PI * 2);
    ctx.fill();

    // Dry-brush charcoal bark highlight along thick trunk & main boughs
    if (br.depth <= 1 && localP > 0.2) {
      ctx.strokeStyle = 'rgba(96, 89, 80, 0.28)';
      ctx.lineWidth = Math.max(1.0, br.w0 * 0.14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0 + 1.5, y0);
      ctx.quadraticCurveTo(subCx + 1.5, subCy, subX1 + 1.2, subY1);
      ctx.stroke();
    }
  }

  function drawPeachTreeAndBlossoms(t) {
    // 1. Growing organic ink peach tree (0.6s -> 2.3s)
    var treeP = clamp((t - TREE_START_T) / (TREE_END_T - TREE_START_T), 0, 1);
    if (treeP <= 0) return;

    var windRamp = clamp((t - 1.8) * 0.8, 0, 1);

    for (var i = 0; i < branches.length; i++) {
      var br = branches[i];
      if (treeP <= br.startT) continue;
      var localP = easeInOutQuad((treeP - br.startT) / Math.max(0.05, br.endT - br.startT));
      drawTaperedBranchSegment(br, localP, windRamp);
    }

    // 2. Fresh pale-jade spring leaf buds (lộc xuân)
    for (var lb = 0; lb < leafBuds.length; lb++) {
      var bud = leafBuds[lb];
      var bp = easeOutBack(clamp((t - bud.bloomStart) / 0.35, 0, 1));
      if (bp <= 0.01) continue;
      var bSway = getTreeWindX(bud.x, bud.y, windRamp);
      ctx.save();
      ctx.translate(bud.x + bSway, bud.y);
      ctx.rotate(bud.angle + bSway * 0.025);
      ctx.scale(bp, bp);
      ctx.fillStyle = '#8aa876';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(bud.len * 0.5, -bud.len * 0.36, bud.len, 0);
      ctx.quadraticCurveTo(bud.len * 0.5, bud.len * 0.36, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 3. Lush multi-toned 5-petal peach blossoms (2.0s -> 3.5s elastic bloom pop!)
    if (t < BLOSSOM_START_T) return;

    for (var j = 0; j < blossoms.length; j++) {
      var bl = blossoms[j];
      if (t <= bl.bloomStart) continue;
      var rawP = clamp((t - bl.bloomStart) / bl.bloomDur, 0, 1);
      var popScale = rawP < 1 ? easeOutBack(rawP) : 1;
      var alpha = clamp(rawP * 2.4, 0, 1);

      var swayX = getTreeWindX(bl.x, bl.y, windRamp);
      var swayY = Math.cos(elapsedTime * 1.45 + bl.swayPhase) * 0.85 * windRamp;
      var rot = bl.angle + Math.sin(elapsedTime * 1.5 + bl.swayPhase) * 0.055;

      var sprite = blossomSprites[bl.spriteIdx];
      var drawSize = 46 * bl.scale * popScale;
      var half = drawSize * 0.5;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(bl.x + swayX, bl.y + swayY);
      ctx.rotate(rot);
      ctx.drawImage(sprite, -half, -half, drawSize, drawSize);
      ctx.restore();
    }
  }

  function drawSwallows(t, dt) {
    var swAlpha = easeOutCubic(clamp((t - 1.15) / 1.0, 0, 1));
    if (swAlpha <= 0.01) return;

    for (var i = 0; i < swallows.length; i++) {
      var sw = swallows[i];

      if (dt > 0) {
        sw.x += sw.vx * dt;
        sw.y = sw.baseY + Math.sin(elapsedTime * sw.freqY + sw.phase) * sw.ampY;

        if (sw.vx > 0 && sw.x > width + 60) {
          sw.x = -60;
        } else if (sw.vx < 0 && sw.x < -60) {
          sw.x = width + 60;
        }
      }

      var dir = sw.vx >= 0 ? 1 : -1;
      // Graceful rhythmic wing flap with gentle gliding breath
      var wingCycle = Math.sin(elapsedTime * sw.flapSpeed + sw.phase);
      var flapLift = wingCycle * 7.2;

      ctx.save();
      ctx.globalAlpha = swAlpha * 0.78;
      ctx.translate(sw.x, sw.y);
      ctx.scale(dir * sw.scale, sw.scale);

      // Swept crescent ink wings
      ctx.fillStyle = '#262422';
      ctx.beginPath();
      // Body & head
      ctx.moveTo(11, 0);
      ctx.quadraticCurveTo(3, -2.6, -7, -0.5);
      // Forked swallowtail
      ctx.lineTo(-16, -4.5);
      ctx.lineTo(-11, 0.5);
      ctx.lineTo(-17, 4.2);
      ctx.lineTo(-7, 2.2);
      ctx.quadraticCurveTo(4, 3.2, 11, 0);
      ctx.closePath();
      ctx.fill();

      // Upper sweeping wing
      ctx.beginPath();
      ctx.moveTo(3, -0.5);
      ctx.quadraticCurveTo(-3, -10 - flapLift, -13, -11 - flapLift * 1.15);
      ctx.quadraticCurveTo(-4, -5 - flapLift * 0.45, -5, 0.5);
      ctx.closePath();
      ctx.fill();

      // Lower perspective wing
      ctx.globalAlpha = swAlpha * 0.58;
      ctx.beginPath();
      ctx.moveTo(2, 0.5);
      ctx.quadraticCurveTo(1, -6.5 - flapLift * 0.75, -7, -8.5 - flapLift * 0.85);
      ctx.quadraticCurveTo(-2, -3.5 - flapLift * 0.3, -3, 1.2);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  function drawDriftingPetals(t, dt) {
    var petalReveal = easeOutCubic(clamp((t - 2.25) / 1.15, 0, 1));
    if (petalReveal <= 0.01) return;

    for (var i = 0; i < driftingPetals.length; i++) {
      var p = driftingPetals[i];
      if (dt > 0) {
        p.x += (p.vx + Math.sin(elapsedTime * p.swayFreq + p.swayPhase) * p.swayAmp * 0.55) * dt;
        p.y += p.vy * dt;
        p.rot += p.rotSpeed * dt;
        p.flipPhase += p.flipSpeed * dt;

        if (p.y > height + 24 || p.x > width + 36 || p.x < -36) {
          var fresh = createDriftingPetal(null, false);
          fresh.x = Math.random() < 0.7 ? trunkX + (Math.random() - 0.5) * width * 0.68 : -16;
          fresh.y = fresh.x < 0 ? Math.random() * bankY * 0.7 : lerp(height * 0.2, bankY * 0.55, Math.random());
          driftingPetals[i] = fresh;
          p = fresh;
        }
      }

      var flipY = 0.42 + 0.58 * Math.abs(Math.cos(p.flipPhase));
      var sprite = petalSprites[p.spriteIdx];
      var pw = 21 * p.size;
      var ph = 15 * p.size;

      ctx.save();
      ctx.globalAlpha = p.alpha * petalReveal;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, flipY);
      ctx.drawImage(sprite, -pw * 0.5, -ph * 0.5, pw, ph);
      ctx.restore();
    }
  }

  function drawInteractiveBursts(dt) {
    // Expanding delicate watercolor rose-ink ripples
    for (var r = burstRipples.length - 1; r >= 0; r--) {
      var rp = burstRipples[r];
      rp.age += dt;
      if (rp.age >= rp.life) {
        burstRipples.splice(r, 1);
        continue;
      }
      var prog = rp.age / rp.life;
      var rad = lerp(6, rp.maxR, easeOutCubic(prog));
      var alpha = (1 - prog) * 0.36;

      ctx.save();
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = lerp(2.2, 0.5, prog);
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Bursting interactive peach blossom petals
    for (var i = burstPetals.length - 1; i >= 0; i--) {
      var bp = burstPetals[i];
      bp.age += dt;
      if (bp.age >= bp.life) {
        burstPetals.splice(i, 1);
        continue;
      }
      bp.vx *= Math.pow(0.28, dt);
      bp.vy = bp.vy * Math.pow(0.35, dt) + 34 * dt;
      bp.x += (bp.vx + Math.sin(bp.age * 5.2 + bp.phase) * 14) * dt;
      bp.y += bp.vy * dt;
      bp.rot += bp.rotSpeed * dt;

      var fadeOut = bp.age > bp.life * 0.65 ? 1 - (bp.age - bp.life * 0.65) / (bp.life * 0.35) : 1;
      var flip = 0.45 + 0.55 * Math.abs(Math.cos(bp.age * 4.5 + bp.phase));
      var sprite = petalSprites[bp.spriteIdx];
      var pw = 23 * bp.size;
      var ph = 16.5 * bp.size;

      ctx.save();
      ctx.globalAlpha = clamp(fadeOut, 0, 1) * 0.94;
      ctx.translate(bp.x, bp.y);
      ctx.rotate(bp.rot);
      ctx.scale(1, flip);
      ctx.drawImage(sprite, -pw * 0.5, -ph * 0.5, pw, ph);
      ctx.restore();
    }

    // Warm golden-vermilion calligraphic sparkles
    for (var s = burstSparkles.length - 1; s >= 0; s--) {
      var sp = burstSparkles[s];
      sp.age += dt;
      if (sp.age >= sp.life) {
        burstSparkles.splice(s, 1);
        continue;
      }
      sp.vx *= Math.pow(0.18, dt);
      sp.vy = sp.vy * Math.pow(0.22, dt) - 8 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;

      var p = sp.age / sp.life;
      var alpha = Math.sin(p * Math.PI);
      var sz = sp.size * (0.65 + 0.5 * Math.sin(p * Math.PI));

      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.rot + sp.age * 1.4);
      ctx.fillStyle = sp.color;
      if (sp.isStar) {
        ctx.beginPath();
        ctx.moveTo(0, -sz);
        ctx.quadraticCurveTo(0, 0, sz, 0);
        ctx.quadraticCurveTo(0, 0, 0, sz);
        ctx.quadraticCurveTo(0, 0, -sz, 0);
        ctx.quadraticCurveTo(0, 0, 0, -sz);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, sz * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     9. Choreographed UI Milestone Sync & Main Frame Renderer
     ------------------------------------------------------------------------ */
  function syncRevealMilestones(t) {
    if (!revealedHeadline && t >= HEADLINE_REVEAL_T) {
      revealedHeadline = true;
      if (headlineEl) headlineEl.classList.add('is-revealed');
    }
    if (!revealedChars && t >= CHARS_REVEAL_T) {
      revealedChars = true;
      if (charactersLayerEl) charactersLayerEl.classList.add('is-revealed');
    }
    if (!revealedCta && t >= CTA_REVEAL_T) {
      revealedCta = true;
      if (floatingCtaEl) floatingCtaEl.classList.add('is-revealed');
      if (clickHintEl) clickHintEl.classList.add('is-revealed');
    }
  }

  function setImmediateRevealedState() {
    revealedHeadline = true;
    revealedChars = true;
    revealedCta = true;
    if (sceneEl) sceneEl.classList.remove('ink-choreo-active');
    if (headlineEl) headlineEl.classList.add('is-revealed');
    if (charactersLayerEl) charactersLayerEl.classList.add('is-revealed');
    if (floatingCtaEl) floatingCtaEl.classList.add('is-revealed');
    if (clickHintEl) clickHintEl.classList.add('is-revealed');
  }

  function resetChoreoDomForReplay() {
    revealedHeadline = false;
    revealedChars = false;
    revealedCta = false;
    if (sceneEl) sceneEl.classList.add('ink-choreo-active');
    if (headlineEl) headlineEl.classList.remove('is-revealed');
    if (charactersLayerEl) charactersLayerEl.classList.remove('is-revealed');
    if (floatingCtaEl) floatingCtaEl.classList.remove('is-revealed');
    if (clickHintEl) clickHintEl.classList.remove('is-revealed');
  }

  function renderFrame(dt) {
    if (!ctx || width <= 0 || height <= 0) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Warm rice-paper parchment backdrop
    if (paperCache) {
      ctx.drawImage(paperCache, 0, 0, width, height);
    } else {
      ctx.fillStyle = '#f4ecdc';
      ctx.fillRect(0, 0, width, height);
    }

    // 2. Multi-layered misty ink-wash karst mountains
    drawMountains(revealElapsed);

    // 3. Gliding ink swallows across distant mountain mist
    drawSwallows(revealElapsed, dt);

    // 4. Water reflection pond (reeds, mottled lily pads, mirrored blossoms, shimmers)
    drawWaterPond(revealElapsed);

    // 5. Crisp ink riverbank line & swaying grass tufts
    drawRiverbankAndGrass(revealElapsed);

    // 6. Procedural growing & blooming black-ink peach tree
    drawPeachTreeAndBlossoms(revealElapsed);

    // 7. Continuous drifting peach blossom petals
    drawDriftingPetals(revealElapsed, dt);

    // 8. Interactive click/tap petal bursts & golden sparkles
    if (burstPetals.length > 0 || burstSparkles.length > 0 || burstRipples.length > 0) {
      drawInteractiveBursts(dt);
    }

    ctx.restore();
  }

  function tick(timestamp) {
    if (!isRunning) return;

    if (!lastTimestamp) lastTimestamp = timestamp;
    var dt = clamp((timestamp - lastTimestamp) / 1000, 0, 0.05);
    lastTimestamp = timestamp;

    elapsedTime += dt;
    if (revealElapsed < FULL_REVEAL_T) {
      revealElapsed = Math.min(FULL_REVEAL_T, revealElapsed + dt);
      syncRevealMilestones(revealElapsed);
    }

    // Gently advance water shimmers horizontally
    for (var s = 0; s < waterShimmers.length; s++) {
      var sh = waterShimmers[s];
      sh.x += sh.speed * dt;
      if (sh.x > width + sh.len) sh.x = -sh.len;
      else if (sh.x < -sh.len) sh.x = width + sh.len;
    }

    renderFrame(dt);

    // In reduced-motion mode, only stay alive while interactive burst particles finish dissolving
    if (isReducedMotion()) {
      if (burstPetals.length === 0 && burstSparkles.length === 0 && burstRipples.length === 0) {
        isRunning = false;
        rafId = 0;
        return;
      }
    }

    rafId = global.requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     10. Public API (window.Tet2027.InkLandscape)
     ------------------------------------------------------------------------ */
  function resize() {
    if (!canvas || !sceneEl) return;

    var rect = sceneEl.getBoundingClientRect();
    var nextW = Math.max(300, Math.round(rect.width || global.innerWidth || 1280));
    var nextH = Math.max(320, Math.round(rect.height || global.innerHeight || 720));
    var nextDpr = Math.min(global.devicePixelRatio || 1, 2);

    if (nextW === width && nextH === height && nextDpr === dpr && paperCache) {
      return;
    }

    width = nextW;
    height = nextH;
    dpr = nextDpr;
    isMobile = width < 768;
    bankY = Math.round(height * BANK_RATIO);
    trunkX = Math.round(width * (isMobile ? 0.50 : 0.46));

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';

    buildBlossomSprites();
    buildPaperCache();
    buildMountainCaches();
    buildLandscapeDetails();
    buildPeachTree();
    buildLivingActors();

    // Immediately repaint so resize never flashes blank
    renderFrame(0);
  }

  function bloomAt(clientX, clientY) {
    if (!initialized) init();
    if (!canvas) return;

    var now = Date.now();
    if (now - lastBloomStamp < 42 && Math.hypot(clientX - lastBloomX, clientY - lastBloomY) < 8) {
      return;
    }
    lastBloomStamp = now;
    lastBloomX = clientX;
    lastBloomY = clientY;

    var rect = canvas.getBoundingClientRect();
    var x = typeof clientX === 'number' ? clientX - rect.left : width * 0.5;
    var y = typeof clientY === 'number' ? clientY - rect.top : height * 0.45;

    // 18–22 extra fluttering coral/crimson/blush peach blossom petals
    var petalTotal = 18 + Math.floor(Math.random() * 5);
    for (var i = 0; i < petalTotal; i++) {
      var ang = Math.random() * Math.PI * 2;
      var spd = lerp(45, 195, Math.random());
      burstPetals.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y + (Math.random() - 0.5) * 12,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - lerp(28, 76, Math.random()),
        size: lerp(0.55, 1.05, Math.random()),
        rot: Math.random() * Math.PI * 2,
        rotSpeed: lerp(-5.5, 5.5, Math.random()),
        phase: Math.random() * Math.PI * 2,
        spriteIdx: Math.floor(Math.random() * 4),
        age: 0,
        life: lerp(1.35, 2.35, Math.random())
      });
    }

    // 14–18 warm golden-vermilion ink sparkles
    var sparkColors = ['#ffe28a', '#f3c15b', '#e95b4b', '#c8372d', '#fff4cc'];
    var sparkTotal = 14 + Math.floor(Math.random() * 5);
    for (var j = 0; j < sparkTotal; j++) {
      var sAng = Math.random() * Math.PI * 2;
      var sSpd = lerp(32, 135, Math.random());
      burstSparkles.push({
        x: x,
        y: y,
        vx: Math.cos(sAng) * sSpd,
        vy: Math.sin(sAng) * sSpd - lerp(12, 42, Math.random()),
        size: lerp(3.8, 8.2, Math.random()),
        rot: Math.random() * Math.PI,
        color: sparkColors[j % sparkColors.length],
        isStar: j % 2 === 0,
        age: 0,
        life: lerp(0.65, 1.2, Math.random())
      });
    }

    // 2 expanding soft watercolor rose-gold ink rings
    burstRipples.push(
      { x: x, y: y, maxR: 54, age: 0, life: 0.65, color: '#e95b4b' },
      { x: x, y: y, maxR: 86, age: 0, life: 0.92, color: '#f3c15b' }
    );

    // Cap particle arrays gently for rock-solid mobile 60fps
    if (burstPetals.length > 140) burstPetals.splice(0, burstPetals.length - 140);
    if (burstSparkles.length > 110) burstSparkles.splice(0, burstSparkles.length - 110);

    // Ensure loop runs momentarily if paused under reduced motion
    if (!isRunning && sceneEl && sceneEl.classList.contains('scene--active')) {
      isRunning = true;
      lastTimestamp = 0;
      rafId = global.requestAnimationFrame(tick);
    }
  }

  function start(options) {
    if (!initialized) init();
    if (!canvas) return;

    resize();

    var opts = options || {};
    var shouldReplay = Boolean(opts.replayReveal) || !hasRevealedOnce;
    hasRevealedOnce = true;

    if (isReducedMotion()) {
      pause();
      revealElapsed = FULL_REVEAL_T;
      setImmediateRevealedState();
      renderFrame(0);
      return;
    }

    if (shouldReplay) {
      revealElapsed = 0;
      resetChoreoDomForReplay();
    } else if (revealElapsed >= FULL_REVEAL_T) {
      setImmediateRevealedState();
    }

    if (!isRunning) {
      isRunning = true;
      lastTimestamp = 0;
      rafId = global.requestAnimationFrame(tick);
    }
  }

  function pause() {
    isRunning = false;
    if (rafId) {
      global.cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastTimestamp = 0;
  }

  function init() {
    if (initialized) return;

    var doc = global.document;
    sceneEl = doc.getElementById('scene-painting');
    canvas = doc.getElementById('ink-canvas');
    headlineEl = doc.getElementById('ink-headline');
    charactersLayerEl = doc.getElementById('ink-characters-layer');
    floatingCtaEl = doc.getElementById('ink-floating-cta');
    clickHintEl = doc.getElementById('ink-click-hint');

    if (!sceneEl || !canvas) return;
    ctx = canvas.getContext('2d');
    if (!ctx) return;

    initialized = true;

    buildBlossomSprites();
    mountCharacters();
    resize();

    // Interactive click/tap anywhere on the painting canvas spawns extra petals & sparkles
    canvas.addEventListener('click', function (ev) {
      bloomAt(ev.clientX, ev.clientY);
    });

    // Responsive canvas rebuild on window resize (debounced smoothly)
    global.addEventListener('resize', function () {
      if (resizeTimer) global.clearTimeout(resizeTimer);
      resizeTimer = global.setTimeout(function () {
        resize();
      }, 110);
    });

    // Automatically save CPU when browser tab is backgrounded
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) {
        pause();
      } else if (Tet.state && Tet.state.currentScene === 'painting' && !isReducedMotion()) {
        start({ replayReveal: false });
      }
    });

    // Automatically pause when navigating away from Scene 3
    if (typeof Tet.on === 'function') {
      Tet.on('scene:change', function (payload) {
        if (!payload) return;
        if (payload.to !== 'painting') {
          pause();
        }
      });
    }

    // If page somehow booted straight into Scene 3, kick off smoothly
    if (sceneEl.classList.contains('scene--active')) {
      start({ replayReveal: true });
    }
  }

  Tet.InkLandscape = {
    init: init,
    start: start,
    pause: pause,
    bloomAt: bloomAt,
    resize: resize
  };
})(window);
