/**
 * Xuân Đinh Mùi 2027 — Red Envelope & Imperial Festive Stage Module
 * Owned by Agent 2 (js/festive-stage.js)
 * Registers on window.Tet2027.FestiveStage (classic IIFE, zero ES imports, pure inline SVG)
 */
(function (global) {
  'use strict';

  var Tet = (global.Tet2027 = global.Tet2027 || {});

  var FALLBACK_PLAQUE_SETS = [
    ['Vạn', 'Sự', 'Như', 'Ý'],
    ['An', 'Khang', 'Thịnh', 'Vượng'],
    ['Tấn', 'Tài', 'Tấn', 'Lộc'],
    ['Chúc', 'Mừng', 'Năm', 'Mới'],
    ['Bình', 'An', 'Hạnh', 'Phúc']
  ];

  var PLAQUE_CYCLE_MS = 3600;
  var PLAQUE_STAGGER_MS = 90;
  var PLAQUE_FLIP_HALF_MS = 220;
  var PLAQUE_FLIP_TOTAL_MS = 580;
  var ENVELOPE_OPEN_MS = 1050;
  var ENVELOPE_OPEN_REDUCED_MS = 420;

  var initialized = false;
  var opening = false;
  var openTimerId = null;

  var plaqueIndex = 0;
  var plaqueIntervalId = null;
  var plaqueStepTimers = [];
  var plaqueFlippers = [];
  var plaqueWords = [];

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function getPlaqueSets() {
    if (Tet.PLAQUE_SETS && Tet.PLAQUE_SETS.length > 0) {
      return Tet.PLAQUE_SETS;
    }
    return FALLBACK_PLAQUE_SETS;
  }

  function isReducedMotion() {
    if (typeof Tet.prefersReducedMotion === 'function') {
      return Tet.prefersReducedMotion();
    }
    return Boolean(
      global.matchMedia &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function clearPlaqueStepTimers() {
    for (var i = 0; i < plaqueStepTimers.length; i++) {
      global.clearTimeout(plaqueStepTimers[i]);
    }
    plaqueStepTimers = [];
  }

  function resetPlaqueClasses() {
    for (var i = 0; i < plaqueFlippers.length; i++) {
      if (!plaqueFlippers[i]) continue;
      plaqueFlippers[i].classList.remove('is-flip-out', 'is-flip-in', 'is-fade-swap');
    }
  }

  function fmt(n) {
    return Math.round(n * 10) / 10;
  }

  /* ------------------------------------------------------------------------
     Reusable Botanical SVG Helper — Crisp 5-Petal Blossom (Hoa Đào / Hoa Mai)
     ------------------------------------------------------------------------ */
  function buildFivePetalBlossom(cx, cy, r, opts) {
    var petalFill = opts.petalFill;
    var petalStroke = opts.petalStroke || 'none';
    var innerFill = opts.innerFill || 'rgba(255,255,255,0.28)';
    var centerFill = opts.centerFill || '#ffe28a';
    var stamenColor = opts.stamenColor || '#fff4cc';
    var tipColor = opts.tipColor || '#ffd24c';
    var rot = opts.rot || 0;

    var petals = '';
    var stamens = '';
    var i;

    var x1 = fmt(cx - r * 0.44);
    var y1 = fmt(cy - r * 0.24);
    var x2 = fmt(cx - r * 0.56);
    var y2 = fmt(cy - r * 0.88);
    var x3 = fmt(cx - r * 0.14);
    var y3 = fmt(cy - r * 1.02);
    var x4 = fmt(cx - r * 0.04);
    var y4 = fmt(cy - r * 1.05);
    var y5 = fmt(cy - r * 0.94);
    var y6 = fmt(cy - r * 0.92);
    var x5 = fmt(cx + r * 0.04);
    var x6 = fmt(cx + r * 0.14);
    var x7 = fmt(cx + r * 0.56);
    var x8 = fmt(cx + r * 0.44);
    var pPath =
      'M ' + cx + ' ' + cy +
      ' C ' + x1 + ' ' + y1 + ' ' + x2 + ' ' + y2 + ' ' + x3 + ' ' + y3 +
      ' C ' + x4 + ' ' + y4 + ' ' + cx + ' ' + y5 + ' ' + cx + ' ' + y6 +
      ' C ' + cx + ' ' + y5 + ' ' + x5 + ' ' + y4 + ' ' + x6 + ' ' + y3 +
      ' C ' + x7 + ' ' + y2 + ' ' + x8 + ' ' + y1 + ' ' + cx + ' ' + cy + ' Z';

    var ellY = fmt(cy - r * 0.52);
    var ellRx = fmt(r * 0.12);
    var ellRy = fmt(r * 0.26);

    for (i = 0; i < 5; i++) {
      var deg = rot + i * 72;
      petals +=
        '<g transform="rotate(' + deg + ' ' + cx + ' ' + cy + ')">' +
          '<path d="' + pPath + '" fill="' + petalFill + '"' +
          (petalStroke !== 'none' ? ' stroke="' + petalStroke + '" stroke-width="0.8"' : '') +
          '/>' +
          '<ellipse cx="' + cx + '" cy="' + ellY + '" rx="' + ellRx + '" ry="' + ellRy + '" fill="' + innerFill + '"/>' +
        '</g>';
    }

    var stW = fmt(Math.max(0.7, r * 0.045));
    var stR = fmt(Math.max(1.1, r * 0.075));

    for (i = 0; i < 8; i++) {
      var ang = ((rot + i * 45) * Math.PI) / 180;
      var sx = fmt(cx + Math.cos(ang) * r * 0.34);
      var sy = fmt(cy + Math.sin(ang) * r * 0.34);
      stamens +=
        '<line x1="' + cx + '" y1="' + cy + '" x2="' + sx + '" y2="' + sy + '" stroke="' + stamenColor + '" stroke-width="' + stW + '" stroke-linecap="round"/>' +
        '<circle cx="' + sx + '" cy="' + sy + '" r="' + stR + '" fill="' + tipColor + '"/>';
    }

    return (
      '<g>' +
        petals +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + fmt(r * 0.22) + '" fill="' + centerFill + '"/>' +
        stamens +
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + fmt(r * 0.11) + '" fill="' + tipColor + '"/>' +
      '</g>'
    );
  }

  /* ------------------------------------------------------------------------
     1. Traditional Crimson Brocade Background, Waves, Clouds, Lanterns,
        Swallows, Corner Hoa Đào / Hoa Mai, Potted Kumquat & Bánh Chưng
     ------------------------------------------------------------------------ */
  function buildBrocadePatternSvg(p) {
    return (
      '<svg class="bg-pattern-svg" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
        '<defs>' +
          '<pattern id="' + p + '-seigaiha" width="64" height="36" patternUnits="userSpaceOnUse">' +
            '<g fill="none" stroke="#ffe28a" stroke-width="0.85" opacity="0.11">' +
              '<path d="M 0 36 A 32 32 0 0 1 64 36"/>' +
              '<path d="M 8 36 A 24 24 0 0 1 56 36"/>' +
              '<path d="M 16 36 A 16 16 0 0 1 48 36"/>' +
              '<path d="M 24 36 A 8 8 0 0 1 40 36"/>' +
              '<path d="M -32 18 A 32 32 0 0 1 32 18"/>' +
              '<path d="M -24 18 A 24 24 0 0 1 24 18"/>' +
              '<path d="M -16 18 A 16 16 0 0 1 16 18"/>' +
              '<path d="M 32 18 A 32 32 0 0 1 96 18"/>' +
              '<path d="M 40 18 A 24 24 0 0 1 88 18"/>' +
              '<path d="M 48 18 A 16 16 0 0 1 80 18"/>' +
            '</g>' +
          '</pattern>' +
          '<radialGradient id="' + p + '-pattern-mask-grad" cx="50%" cy="46%" r="58%">' +
            '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.45"/>' +
            '<stop offset="56%" stop-color="#ffffff" stop-opacity="0.85"/>' +
            '<stop offset="100%" stop-color="#ffffff" stop-opacity="0.32"/>' +
          '</radialGradient>' +
          '<mask id="' + p + '-pattern-mask">' +
            '<rect width="1440" height="900" fill="url(#' + p + '-pattern-mask-grad)"/>' +
          '</mask>' +
          '<linearGradient id="' + p + '-cloud-grad" x1="0%" y1="0%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="#ffe28a" stop-opacity="0.03"/>' +
            '<stop offset="45%" stop-color="#ffe28a" stop-opacity="0.16"/>' +
            '<stop offset="100%" stop-color="#ffe28a" stop-opacity="0.03"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<rect width="1440" height="900" fill="url(#' + p + '-seigaiha)" mask="url(#' + p + '-pattern-mask)"/>' +
        // Auspicious traditional ruyi clouds (mây lành) floating softly in upper & mid margins
        '<g fill="url(#' + p + '-cloud-grad)" stroke="#ffe28a" stroke-opacity="0.14" stroke-width="1">' +
          '<path d="M 76 235 C 94 235 104 218 124 218 C 138 218 148 225 154 232 C 164 212 192 204 214 216 C 228 224 236 236 254 236 C 272 236 286 226 302 234 C 314 240 310 254 294 254 L 84 254 C 66 254 60 235 76 235 Z"/>' +
          '<path d="M 1118 205 C 1136 205 1148 188 1170 190 C 1184 191 1194 199 1200 207 C 1214 184 1244 179 1268 193 C 1282 201 1290 212 1308 212 C 1324 212 1338 204 1352 212 C 1362 218 1358 230 1340 230 L 1126 230 C 1106 230 1102 205 1118 205 Z"/>' +
          '<path d="M 122 570 C 142 570 156 554 180 558 C 192 560 200 568 206 575 C 222 558 248 558 264 574 C 276 586 266 594 248 594 L 130 594 C 112 594 106 570 122 570 Z" opacity="0.65"/>' +
          '<path d="M 1164 548 C 1182 548 1194 532 1218 536 C 1230 538 1238 545 1244 552 C 1260 534 1288 536 1302 552 C 1312 564 1304 572 1286 572 L 1172 572 C 1154 572 1148 548 1164 548 Z" opacity="0.65"/>' +
        '</g>' +
      '</svg>'
    );
  }

  function buildCornerFiligreesHtml() {
    var cornerSvg =
      '<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">' +
        '<path d="M 4 56 L 4 12 C 4 7.5 7.5 4 12 4 L 56 4" stroke="#ffe28a" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M 12 44 L 12 16 C 12 13.8 13.8 12 16 12 L 44 12" stroke="#f3c15b" stroke-width="1.2" stroke-linecap="round"/>' +
        '<path d="M 12 24 L 24 24 L 24 12" stroke="#ffe28a" stroke-width="1.2"/>' +
        '<circle cx="18" cy="18" r="2.2" fill="#ffe28a"/>' +
        '<circle cx="56" cy="4" r="2" fill="#ffe28a"/>' +
        '<circle cx="4" cy="56" r="2" fill="#ffe28a"/>' +
      '</svg>';

    return (
      '<div class="bg-corner-filigree">' +
        '<div class="bg-corner-svg bg-corner-svg--tl">' + cornerSvg + '</div>' +
        '<div class="bg-corner-svg bg-corner-svg--tr">' + cornerSvg + '</div>' +
        '<div class="bg-corner-svg bg-corner-svg--bl">' + cornerSvg + '</div>' +
        '<div class="bg-corner-svg bg-corner-svg--br">' + cornerSvg + '</div>' +
      '</div>'
    );
  }

  function buildGoldMotesHtml() {
    var specs = [
      { l: '8%', t: '26%', s: 6, d: 8.5, dl: -1.2, dx: '14px', a: 0.65 },
      { l: '16%', t: '46%', s: 4, d: 10.2, dl: -4.1, dx: '-10px', a: 0.5 },
      { l: '22%', t: '18%', s: 5, d: 9.4, dl: -2.8, dx: '18px', a: 0.58 },
      { l: '12%', t: '68%', s: 5, d: 11.0, dl: -6.5, dx: '12px', a: 0.52 },
      { l: '28%', t: '76%', s: 4, d: 8.8, dl: -3.4, dx: '-14px', a: 0.48 },
      { l: '88%', t: '24%', s: 6, d: 9.1, dl: -0.9, dx: '-16px', a: 0.64 },
      { l: '82%', t: '44%', s: 4, d: 10.8, dl: -5.3, dx: '12px', a: 0.52 },
      { l: '76%', t: '16%', s: 5, d: 8.6, dl: -3.9, dx: '-12px', a: 0.55 },
      { l: '91%', t: '64%', s: 5, d: 11.4, dl: -7.1, dx: '-14px', a: 0.54 },
      { l: '72%', t: '78%', s: 4, d: 9.8, dl: -2.1, dx: '16px', a: 0.46 },
      { l: '36%', t: '14%', s: 4, d: 10.4, dl: -6.0, dx: '10px', a: 0.44 },
      { l: '64%', t: '14%', s: 4, d: 9.6, dl: -1.7, dx: '-10px', a: 0.44 }
    ];

    var html = '<div class="bg-gold-motes">';
    for (var i = 0; i < specs.length; i++) {
      var m = specs[i];
      html +=
        '<span class="gold-mote" style="left:' + m.l + ';top:' + m.t +
        ';width:' + m.s + 'px;height:' + m.s + 'px;--mote-dur:' + m.d +
        's;--mote-delay:' + m.dl + 's;--mote-dx:' + m.dx + ';--mote-alpha:' + m.a + ';"></span>';
    }
    html += '</div>';
    return html;
  }

  function buildLanternSvg(p, key, charLabel) {
    var id = p + '-lan-' + key;
    return (
      '<svg viewBox="0 0 120 226" aria-hidden="true">' +
        '<defs>' +
          '<radialGradient id="' + id + '-body" cx="50%" cy="46%" r="54%">' +
            '<stop offset="0%" stop-color="#ff9933"/>' +
            '<stop offset="28%" stop-color="#eb3428"/>' +
            '<stop offset="72%" stop-color="#b8141d"/>' +
            '<stop offset="100%" stop-color="#6b070c"/>' +
          '</radialGradient>' +
          '<radialGradient id="' + id + '-glow" cx="50%" cy="48%" r="52%">' +
            '<stop offset="0%" stop-color="#fff4b8" stop-opacity="0.72"/>' +
            '<stop offset="55%" stop-color="#ffae42" stop-opacity="0.22"/>' +
            '<stop offset="100%" stop-color="#ffae42" stop-opacity="0"/>' +
          '</radialGradient>' +
          '<linearGradient id="' + id + '-gold" x1="0%" y1="0%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="#a86d18"/>' +
            '<stop offset="28%" stop-color="#ffe699"/>' +
            '<stop offset="55%" stop-color="#f3c15b"/>' +
            '<stop offset="82%" stop-color="#fff2c2"/>' +
            '<stop offset="100%" stop-color="#9e6414"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + id + '-tassel" x1="0%" y1="0%" x2="0%" y2="100%">' +
            '<stop offset="0%" stop-color="#ffe28a"/>' +
            '<stop offset="35%" stop-color="#e39d2c"/>' +
            '<stop offset="100%" stop-color="#d42b2b"/>' +
          '</linearGradient>' +
        '</defs>' +
        // Hanging gold cord & auspicious knot
        '<line x1="60" y1="0" x2="60" y2="34" stroke="url(#' + id + '-gold)" stroke-width="2.4"/>' +
        '<path d="M 60 14 L 67 21 L 60 28 L 53 21 Z" fill="#c91d26" stroke="#ffe28a" stroke-width="1.5"/>' +
        '<circle cx="60" cy="21" r="2.2" fill="#ffe28a"/>' +
        // Soft ambient candlelight aura behind body
        '<ellipse class="lantern-core-glow" cx="60" cy="92" rx="54" ry="54" fill="url(#' + id + '-glow)"/>' +
        // Lantern silk body
        '<ellipse cx="60" cy="92" rx="44" ry="47" fill="url(#' + id + '-body)" stroke="#ffe28a" stroke-opacity="0.45" stroke-width="1.2"/>' +
        // Inner curved meridian silk ribs
        '<g fill="none" stroke="#ffd97a" stroke-opacity="0.52" stroke-width="1.15">' +
          '<ellipse cx="60" cy="92" rx="31" ry="46.5"/>' +
          '<ellipse cx="60" cy="92" rx="16" ry="46.5"/>' +
          '<line x1="60" y1="45" x2="60" y2="139"/>' +
        '</g>' +
        // Warm luminous inner heart
        '<ellipse class="lantern-core-glow" cx="60" cy="90" rx="22" ry="26" fill="url(#' + id + '-glow)"/>' +
        // Decorative diamond crest on front
        '<g transform="translate(60 92)">' +
          '<rect x="-15" y="-15" width="30" height="30" rx="3" transform="rotate(45)" fill="#7d0a11" fill-opacity="0.88" stroke="#ffe28a" stroke-width="1.4"/>' +
          '<rect x="-11.5" y="-11.5" width="23" height="23" rx="2" transform="rotate(45)" fill="none" stroke="#f3c15b" stroke-width="0.7" stroke-opacity="0.75"/>' +
          '<text x="0" y="5" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-size="11.5" font-weight="700" fill="#fff4cc">' + charLabel + '</text>' +
        '</g>' +
        // Sculpted golden top & bottom caps
        '<path d="M 38 45 C 44 37 76 37 82 45 L 85 50 L 35 50 Z" fill="url(#' + id + '-gold)" stroke="#6e4409" stroke-width="0.8"/>' +
        '<rect x="33" y="47" width="54" height="5" rx="2.5" fill="url(#' + id + '-gold)"/>' +
        '<path d="M 35 134 L 85 134 L 81 142 C 74 146 46 146 39 142 Z" fill="url(#' + id + '-gold)" stroke="#6e4409" stroke-width="0.8"/>' +
        '<rect x="33" y="133" width="54" height="5" rx="2.5" fill="url(#' + id + '-gold)"/>' +
        // Swaying silk tassel assembly
        '<g class="lantern-tassel-group">' +
          '<line x1="60" y1="143" x2="60" y2="155" stroke="#ffe28a" stroke-width="2"/>' +
          '<circle cx="60" cy="154" r="5" fill="url(#' + id + '-gold)" stroke="#85510e" stroke-width="0.8"/>' +
          '<path d="M 55 159 L 65 159 L 67 167 L 53 167 Z" fill="url(#' + id + '-gold)"/>' +
          '<g stroke="url(#' + id + '-tassel)" stroke-linecap="round">' +
            '<line x1="54" y1="167" x2="50" y2="208" stroke-width="1.8"/>' +
            '<line x1="56.5" y1="167" x2="54.5" y2="214" stroke-width="1.8"/>' +
            '<line x1="58.8" y1="167" x2="58" y2="218" stroke-width="1.9"/>' +
            '<line x1="61.2" y1="167" x2="62" y2="218" stroke-width="1.9"/>' +
            '<line x1="63.5" y1="167" x2="65.5" y2="214" stroke-width="1.8"/>' +
            '<line x1="66" y1="167" x2="70" y2="208" stroke-width="1.8"/>' +
          '</g>' +
        '</g>' +
      '</svg>'
    );
  }

  function buildSwallowSvg(p, idx) {
    var id = p + '-sw-' + idx;
    return (
      '<svg viewBox="0 0 96 54" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="' + id + '-wing" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#fff4cc"/>' +
            '<stop offset="48%" stop-color="#f3c15b"/>' +
            '<stop offset="100%" stop-color="#c48322"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<g class="swallow-wing-anim">' +
          // Far upper wing
          '<path d="M 48 25 C 38 11 26 4 14 4 C 24 14 32 22 42 29 Z" fill="#e5ab42" opacity="0.88"/>' +
          // Swept sleek body & characteristic forked swallow tail
          '<path d="M 2 35 L 27 29 L 6 44 L 31 35 C 43 37 58 35 72 28 C 78 25 83 22 88 21 C 83 20 79 18 74 18 C 66 18 59 22 50 25 C 39 27 26 28 2 35 Z" fill="url(#' + id + '-wing)"/>' +
          // Delicate ivory breast highlight
          '<path d="M 45 33 C 56 34 66 31 73 27 C 66 28 56 29 45 31 Z" fill="#fff9e2" opacity="0.8"/>' +
          // Near sickle wing sweeping forward
          '<path d="M 52 27 C 44 16 32 9 18 11 C 28 19 36 27 46 32 Z" fill="#ffe699"/>' +
        '</g>' +
      '</svg>'
    );
  }

  function buildHoaDaoBranchSvg(p) {
    var id = p + '-dao';
    var pinkPalette = {
      petalFill: 'url(#' + id + '-petal)',
      petalStroke: 'rgba(185, 36, 48, 0.25)',
      innerFill: 'rgba(255, 245, 244, 0.36)',
      centerFill: '#c92a38',
      stamenColor: '#fff4cc',
      tipColor: '#ffe28a'
    };
    var rosePalette = {
      petalFill: 'url(#' + id + '-petal-deep)',
      petalStroke: 'rgba(148, 22, 36, 0.25)',
      innerFill: 'rgba(255, 228, 226, 0.34)',
      centerFill: '#9e1925',
      stamenColor: '#ffe699',
      tipColor: '#fff4cc'
    };

    return (
      '<svg viewBox="0 0 320 280" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="' + id + '-bark" x1="0%" y1="100%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="#2b1210"/>' +
            '<stop offset="55%" stop-color="#4e231c"/>' +
            '<stop offset="100%" stop-color="#70352a"/>' +
          '</linearGradient>' +
          '<radialGradient id="' + id + '-petal" cx="50%" cy="78%" r="72%">' +
            '<stop offset="0%" stop-color="#e34d5b"/>' +
            '<stop offset="52%" stop-color="#f796a0"/>' +
            '<stop offset="100%" stop-color="#ffe1e4"/>' +
          '</radialGradient>' +
          '<radialGradient id="' + id + '-petal-deep" cx="50%" cy="78%" r="72%">' +
            '<stop offset="0%" stop-color="#c92d3e"/>' +
            '<stop offset="55%" stop-color="#ed6f7d"/>' +
            '<stop offset="100%" stop-color="#ffc9cf"/>' +
          '</radialGradient>' +
          '<linearGradient id="' + id + '-leaf" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#65b36d"/>' +
            '<stop offset="100%" stop-color="#245c39"/>' +
          '</linearGradient>' +
        '</defs>' +
        // Gnarled peach bough & twigs
        '<path d="M -10 278 C 36 244 74 214 118 182 C 154 156 196 130 258 106 C 232 126 194 148 158 175 C 122 202 80 236 18 282 Z" fill="url(#' + id + '-bark)"/>' +
        '<path d="M 86 206 C 98 164 118 118 154 74 C 166 58 182 44 198 34 C 180 56 164 78 148 104 C 128 136 112 172 104 202 Z" fill="url(#' + id + '-bark)"/>' +
        '<path d="M 148 166 C 188 162 232 164 276 178 C 242 172 206 170 162 176 Z" fill="url(#' + id + '-bark)"/>' +
        '<path d="M 118 144 C 90 124 64 102 42 74 C 66 96 94 116 124 134 Z" fill="url(#' + id + '-bark)"/>' +
        // Tender spring green leaves
        '<g fill="url(#' + id + '-leaf)">' +
          '<path d="M 150 96 C 164 82 184 82 192 92 C 178 104 160 104 150 96 Z"/>' +
          '<path d="M 218 124 C 234 110 254 114 260 126 C 244 136 226 134 218 124 Z"/>' +
          '<path d="M 74 116 C 58 106 46 112 44 124 C 58 130 68 126 74 116 Z"/>' +
          '<path d="M 192 172 C 208 180 220 194 212 204 C 198 198 188 184 192 172 Z"/>' +
          '<path d="M 102 222 C 120 220 134 228 134 240 C 118 242 106 234 102 222 Z"/>' +
        '</g>' +
        // Unopened pink peach buds
        '<g>' +
          '<ellipse cx="198" cy="34" rx="5.5" ry="9" transform="rotate(36 198 34)" fill="#f27482" stroke="#ffd8dc" stroke-width="0.8"/>' +
          '<ellipse cx="264" cy="102" rx="5" ry="8.5" transform="rotate(62 264 102)" fill="#f58996"/>' +
          '<ellipse cx="278" cy="178" rx="5" ry="8.5" transform="rotate(94 278 178)" fill="#f27482"/>' +
          '<ellipse cx="42" cy="74" rx="5" ry="8" transform="rotate(-38 42 74)" fill="#f58996"/>' +
        '</g>' +
        // Layered blooming pink Hoa Đào clusters
        buildFivePetalBlossom(84, 198, 28, Object.assign({ rot: 14 }, pinkPalette)) +
        buildFivePetalBlossom(152, 166, 32, Object.assign({ rot: -12 }, rosePalette)) +
        buildFivePetalBlossom(126, 114, 26, Object.assign({ rot: 28 }, pinkPalette)) +
        buildFivePetalBlossom(166, 70, 22, Object.assign({ rot: 8 }, rosePalette)) +
        buildFivePetalBlossom(218, 128, 25, Object.assign({ rot: 40 }, pinkPalette)) +
        buildFivePetalBlossom(234, 174, 21, Object.assign({ rot: 18 }, rosePalette)) +
        buildFivePetalBlossom(64, 134, 19, Object.assign({ rot: -24 }, pinkPalette)) +
        buildFivePetalBlossom(36, 232, 24, Object.assign({ rot: 22 }, rosePalette)) +
      '</svg>'
    );
  }

  function buildHoaMaiBranchSvg(p) {
    var id = p + '-mai';
    var brightGoldPalette = {
      petalFill: 'url(#' + id + '-petal)',
      petalStroke: 'rgba(186, 118, 14, 0.3)',
      innerFill: 'rgba(255, 252, 230, 0.42)',
      centerFill: '#c9720e',
      stamenColor: '#fff6d1',
      tipColor: '#ffad29'
    };
    var amberGoldPalette = {
      petalFill: 'url(#' + id + '-petal-warm)',
      petalStroke: 'rgba(162, 92, 10, 0.3)',
      innerFill: 'rgba(255, 245, 200, 0.36)',
      centerFill: '#a85408',
      stamenColor: '#ffe999',
      tipColor: '#fff6d1'
    };

    return (
      '<svg viewBox="0 0 320 280" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="' + id + '-bark" x1="100%" y1="100%" x2="0%" y2="0%">' +
            '<stop offset="0%" stop-color="#2e160d"/>' +
            '<stop offset="55%" stop-color="#572c18"/>' +
            '<stop offset="100%" stop-color="#7d4323"/>' +
          '</linearGradient>' +
          '<radialGradient id="' + id + '-petal" cx="50%" cy="78%" r="72%">' +
            '<stop offset="0%" stop-color="#e89417"/>' +
            '<stop offset="50%" stop-color="#ffd24c"/>' +
            '<stop offset="100%" stop-color="#fff4bf"/>' +
          '</radialGradient>' +
          '<radialGradient id="' + id + '-petal-warm" cx="50%" cy="78%" r="72%">' +
            '<stop offset="0%" stop-color="#d4780d"/>' +
            '<stop offset="54%" stop-color="#f7ba32"/>' +
            '<stop offset="100%" stop-color="#ffe794"/>' +
          '</radialGradient>' +
          '<linearGradient id="' + id + '-leaf" x1="100%" y1="0%" x2="0%" y2="100%">' +
            '<stop offset="0%" stop-color="#79ba68"/>' +
            '<stop offset="100%" stop-color="#27633b"/>' +
          '</linearGradient>' +
        '</defs>' +
        // Mirror-balanced golden apricot bough curving from bottom-right
        '<g transform="translate(320 0) scale(-1 1)">' +
          '<path d="M -10 278 C 36 244 74 214 118 182 C 154 156 196 130 258 106 C 232 126 194 148 158 175 C 122 202 80 236 18 282 Z" fill="url(#' + id + '-bark)"/>' +
          '<path d="M 86 206 C 98 164 118 118 154 74 C 166 58 182 44 198 34 C 180 56 164 78 148 104 C 128 136 112 172 104 202 Z" fill="url(#' + id + '-bark)"/>' +
          '<path d="M 148 166 C 188 162 232 164 276 178 C 242 172 206 170 162 176 Z" fill="url(#' + id + '-bark)"/>' +
          '<path d="M 118 144 C 90 124 64 102 42 74 C 66 96 94 116 124 134 Z" fill="url(#' + id + '-bark)"/>' +
          '<g fill="url(#' + id + '-leaf)">' +
            '<path d="M 150 96 C 164 82 184 82 192 92 C 178 104 160 104 150 96 Z"/>' +
            '<path d="M 218 124 C 234 110 254 114 260 126 C 244 136 226 134 218 124 Z"/>' +
            '<path d="M 74 116 C 58 106 46 112 44 124 C 58 130 68 126 74 116 Z"/>' +
            '<path d="M 192 172 C 208 180 220 194 212 204 C 198 198 188 184 192 172 Z"/>' +
            '<path d="M 102 222 C 120 220 134 228 134 240 C 118 242 106 234 102 222 Z"/>' +
          '</g>' +
          '<g>' +
            '<ellipse cx="198" cy="34" rx="5.5" ry="9" transform="rotate(36 198 34)" fill="#ffd24c" stroke="#fff4cc" stroke-width="0.8"/>' +
            '<ellipse cx="264" cy="102" rx="5" ry="8.5" transform="rotate(62 264 102)" fill="#f7ba32"/>' +
            '<ellipse cx="278" cy="178" rx="5" ry="8.5" transform="rotate(94 278 178)" fill="#ffd24c"/>' +
            '<ellipse cx="42" cy="74" rx="5" ry="8" transform="rotate(-38 42 74)" fill="#ffe07a"/>' +
          '</g>' +
          buildFivePetalBlossom(84, 198, 28, Object.assign({ rot: 20 }, brightGoldPalette)) +
          buildFivePetalBlossom(152, 166, 32, Object.assign({ rot: -6 }, amberGoldPalette)) +
          buildFivePetalBlossom(126, 114, 26, Object.assign({ rot: 34 }, brightGoldPalette)) +
          buildFivePetalBlossom(166, 70, 22, Object.assign({ rot: 12 }, amberGoldPalette)) +
          buildFivePetalBlossom(218, 128, 25, Object.assign({ rot: 46 }, brightGoldPalette)) +
          buildFivePetalBlossom(234, 174, 21, Object.assign({ rot: 15 }, amberGoldPalette)) +
          buildFivePetalBlossom(64, 134, 19, Object.assign({ rot: -18 }, brightGoldPalette)) +
          buildFivePetalBlossom(36, 232, 24, Object.assign({ rot: 28 }, amberGoldPalette)) +
        '</g>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     Scene 2 Exclusive Props — Potted Kumquat Tree & Stacked Bánh Chưng
     ------------------------------------------------------------------------ */
  function buildKumquatTreeSvg(p) {
    var id = p + '-kumquat';
    var fruits = [
      { x: 90, y: 34, r: 8.5 },
      { x: 64, y: 48, r: 8.5 },
      { x: 114, y: 49, r: 8.2 },
      { x: 46, y: 74, r: 8.8 },
      { x: 78, y: 72, r: 9.2 },
      { x: 108, y: 74, r: 8.8 },
      { x: 134, y: 76, r: 8.2 },
      { x: 38, y: 102, r: 8.5 },
      { x: 66, y: 100, r: 9.0 },
      { x: 94, y: 98, r: 9.2 },
      { x: 124, y: 102, r: 8.8 },
      { x: 144, y: 106, r: 8.0 },
      { x: 54, y: 122, r: 8.2 },
      { x: 84, y: 122, r: 8.6 },
      { x: 114, y: 124, r: 8.2 }
    ];

    var fruitMarkup = '';
    for (var i = 0; i < fruits.length; i++) {
      var f = fruits[i];
      fruitMarkup +=
        '<g>' +
          '<circle cx="' + f.x + '" cy="' + f.y + '" r="' + f.r + '" fill="url(#' + id + '-fruit)"/>' +
          '<ellipse cx="' + (f.x - f.r * 0.3) + '" cy="' + (f.y - f.r * 0.32) + '" rx="' + (f.r * 0.28).toFixed(1) + '" ry="' + (f.r * 0.18).toFixed(1) + '" transform="rotate(-25 ' + f.x + ' ' + f.y + ')" fill="#fff6cc" opacity="0.82"/>' +
          '<path d="M ' + (f.x - 2) + ' ' + (f.y - f.r + 0.5) + ' Q ' + f.x + ' ' + (f.y - f.r - 3) + ' ' + (f.x + 2) + ' ' + (f.y - f.r + 0.5) + '" fill="none" stroke="#1e4b31" stroke-width="1.4" stroke-linecap="round"/>' +
        '</g>';
    }

    return (
      '<svg viewBox="0 0 180 226" aria-hidden="true">' +
        '<defs>' +
          '<radialGradient id="' + id + '-fruit" cx="36%" cy="32%" r="68%">' +
            '<stop offset="0%" stop-color="#ffe066"/>' +
            '<stop offset="46%" stop-color="#f79624"/>' +
            '<stop offset="100%" stop-color="#c9500a"/>' +
          '</radialGradient>' +
          '<linearGradient id="' + id + '-pot" x1="0%" y1="0%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="#8a2c14"/>' +
            '<stop offset="32%" stop-color="#cf542a"/>' +
            '<stop offset="68%" stop-color="#b83f1c"/>' +
            '<stop offset="100%" stop-color="#691d0c"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + id + '-gold" x1="0%" y1="0%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="#b87e22"/>' +
            '<stop offset="50%" stop-color="#ffe28a"/>' +
            '<stop offset="100%" stop-color="#b87e22"/>' +
          '</linearGradient>' +
        '</defs>' +
        // Subtle base shadow
        '<ellipse cx="90" cy="214" rx="52" ry="8" fill="#2b0306" opacity="0.5"/>' +
        // Woody trunk & branches
        '<path d="M 85 162 L 85 124 L 95 124 L 95 162 Z" fill="#59321b"/>' +
        '<path d="M 90 132 L 64 102 M 90 128 L 118 100 M 90 124 L 90 76" stroke="#59321b" stroke-width="4" stroke-linecap="round"/>' +
        // Lush layered emerald foliage canopy
        '<g>' +
          '<ellipse cx="90" cy="84" rx="64" ry="52" fill="#1b472c"/>' +
          '<circle cx="52" cy="96" r="34" fill="#235938"/>' +
          '<circle cx="128" cy="96" r="34" fill="#235938"/>' +
          '<circle cx="90" cy="54" r="38" fill="#286540"/>' +
          '<circle cx="64" cy="70" r="30" fill="#2e7348"/>' +
          '<circle cx="116" cy="72" r="29" fill="#2b6b43"/>' +
          '<circle cx="90" cy="92" r="36" fill="#327c4e"/>' +
          '<circle cx="48" cy="112" r="22" fill="#2a6842"/>' +
          '<circle cx="132" cy="112" r="22" fill="#28633e"/>' +
          // Glossy leaf clusters for botanical texture
          '<g fill="#4ca366" opacity="0.72">' +
            '<ellipse cx="72" cy="44" rx="9" ry="4.5" transform="rotate(-28 72 44)"/>' +
            '<ellipse cx="108" cy="40" rx="9" ry="4.5" transform="rotate(26 108 40)"/>' +
            '<ellipse cx="42" cy="86" rx="10" ry="4.5" transform="rotate(-40 42 86)"/>' +
            '<ellipse cx="138" cy="88" rx="10" ry="4.5" transform="rotate(38 138 88)"/>' +
            '<ellipse cx="90" cy="64" rx="10" ry="4.5" transform="rotate(-12 90 64)"/>' +
            '<ellipse cx="76" cy="112" rx="10" ry="4.5" transform="rotate(18 76 112)"/>' +
            '<ellipse cx="110" cy="114" rx="10" ry="4.5" transform="rotate(-20 110 114)"/>' +
          '</g>' +
        '</g>' +
        // Glowing golden-orange kumquat fruits
        fruitMarkup +
        // Tiny hanging red lucky envelopes (lì xì) & white blossoms
        '<g>' +
          '<line x1="56" y1="84" x2="56" y2="92" stroke="#ffe28a" stroke-width="1"/>' +
          '<rect x="51" y="92" width="10" height="14" rx="1.5" fill="#d4212a" stroke="#ffe28a" stroke-width="0.9"/>' +
          '<line x1="126" y1="82" x2="126" y2="90" stroke="#ffe28a" stroke-width="1"/>' +
          '<rect x="121" y="90" width="10" height="14" rx="1.5" fill="#d4212a" stroke="#ffe28a" stroke-width="0.9"/>' +
          '<circle cx="96" cy="54" r="3.4" fill="#fffaf0"/>' +
          '<circle cx="56" cy="64" r="3" fill="#fffaf0"/>' +
          '<circle cx="122" cy="64" r="3" fill="#fffaf0"/>' +
        '</g>' +
        // Terracotta glazed planter pot with gold trim & red "Lộc" diamond
        '<path d="M 48 156 L 132 156 L 122 208 C 120 212 114 214 90 214 C 66 214 60 212 58 208 Z" fill="url(#' + id + '-pot)" stroke="#ffe28a" stroke-opacity="0.55" stroke-width="1.2"/>' +
        '<rect x="42" y="148" width="96" height="11" rx="5" fill="url(#' + id + '-pot)" stroke="url(#' + id + '-gold)" stroke-width="1.5"/>' +
        '<path d="M 52 167 L 128 167" stroke="#ffe28a" stroke-width="1.4" stroke-dasharray="5 3" opacity="0.72"/>' +
        '<g transform="translate(90 186)">' +
          '<rect x="-13" y="-13" width="26" height="26" rx="2.5" transform="rotate(45)" fill="#9e1018" stroke="#ffe28a" stroke-width="1.4"/>' +
          '<text x="0" y="4.5" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-size="11" font-weight="700" fill="#fff4cc">Lộc</text>' +
        '</g>' +
      '</svg>'
    );
  }

  function buildBanhChungSvg(p) {
    var id = p + '-bc';
    return (
      '<svg viewBox="0 0 200 176" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="' + id + '-leaf-top" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#489962"/>' +
            '<stop offset="55%" stop-color="#2e6f46"/>' +
            '<stop offset="100%" stop-color="#1d4d30"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + id + '-leaf-face" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#3c8754"/>' +
            '<stop offset="60%" stop-color="#27633d"/>' +
            '<stop offset="100%" stop-color="#19452a"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + id + '-leaf-side" x1="0%" y1="0%" x2="0%" y2="100%">' +
            '<stop offset="0%" stop-color="#215434"/>' +
            '<stop offset="100%" stop-color="#143822"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + id + '-plate" x1="0%" y1="0%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="#6e090f"/>' +
            '<stop offset="32%" stop-color="#bd1d26"/>' +
            '<stop offset="68%" stop-color="#9e121a"/>' +
            '<stop offset="100%" stop-color="#57060b"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + id + '-tie" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#ff5e52"/>' +
            '<stop offset="50%" stop-color="#d61f26"/>' +
            '<stop offset="100%" stop-color="#991016"/>' +
          '</linearGradient>' +
        '</defs>' +
        // Serving platter (đĩa gấm đỏ viền vàng)
        '<ellipse cx="100" cy="154" rx="86" ry="18" fill="#2c0306" opacity="0.52"/>' +
        '<ellipse cx="100" cy="146" rx="84" ry="20" fill="url(#' + id + '-plate)" stroke="#ffe28a" stroke-width="2.2"/>' +
        '<ellipse cx="100" cy="144" rx="72" ry="14" fill="none" stroke="#f3c15b" stroke-width="0.9" opacity="0.65"/>' +
        // Back upright Bánh Chưng leaning slightly right
        '<g transform="translate(80 28) rotate(8)">' +
          // 3D edge thickness
          '<path d="M 78 6 L 92 14 L 92 94 L 78 86 Z" fill="url(#' + id + '-leaf-side)" stroke="#13331f" stroke-width="1"/>' +
          '<path d="M 6 0 L 80 0 L 92 14 L 18 14 Z" fill="#499962" opacity="0.9"/>' +
          // Main square face wrapped in lá dong
          '<rect x="0" y="6" width="80" height="80" rx="5" fill="url(#' + id + '-leaf-face)" stroke="#62b579" stroke-opacity="0.45" stroke-width="1.2"/>' +
          // Realistic diagonal lá dong leaf folds & subtle veins
          '<path d="M 2 8 L 78 84 M 78 8 L 2 84" stroke="#163b24" stroke-opacity="0.42" stroke-width="1.2"/>' +
          '<path d="M 10 20 L 28 38 M 52 18 L 70 36 M 12 64 L 30 46 M 54 68 L 72 50" stroke="#78cc8e" stroke-opacity="0.22" stroke-width="1"/>' +
          // Bright red bamboo strips (lạt đỏ) tied crisply around cake
          '<rect x="24" y="5" width="4.5" height="82" rx="1" fill="url(#' + id + '-tie)" stroke="#ffe28a" stroke-opacity="0.42" stroke-width="0.5"/>' +
          '<rect x="52" y="5" width="4.5" height="82" rx="1" fill="url(#' + id + '-tie)" stroke="#ffe28a" stroke-opacity="0.42" stroke-width="0.5"/>' +
          '<rect x="-1" y="30" width="82" height="4.5" rx="1" fill="url(#' + id + '-tie)" stroke="#ffe28a" stroke-opacity="0.42" stroke-width="0.5"/>' +
          '<rect x="-1" y="58" width="82" height="4.5" rx="1" fill="url(#' + id + '-tie)" stroke="#ffe28a" stroke-opacity="0.42" stroke-width="0.5"/>' +
          // Festive red-gold diamond "Tết" paper stamp at center
          '<g transform="translate(40 46)">' +
            '<rect x="-13.5" y="-13.5" width="27" height="27" rx="2" transform="rotate(45)" fill="#b8161f" stroke="#ffe28a" stroke-width="1.5"/>' +
            '<text x="0" y="4.5" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-size="11.5" font-weight="700" fill="#fff4cc">Tết</text>' +
          '</g>' +
        '</g>' +
        // Front lying isometric Bánh Chưng stacked on platter
        '<g transform="translate(18 88)">' +
          // Front-left & front-right vertical sides
          '<path d="M 4 28 L 58 50 L 58 70 L 4 48 Z" fill="url(#' + id + '-leaf-side)"/>' +
          '<path d="M 58 50 L 114 28 L 114 48 L 58 70 Z" fill="#1b492c"/>' +
          // Top square diamond face
          '<path d="M 58 6 L 114 28 L 58 50 L 4 28 Z" fill="url(#' + id + '-leaf-top)" stroke="#70c487" stroke-opacity="0.45" stroke-width="1.1"/>' +
          // Leaf crease fold lines
          '<path d="M 58 6 L 58 50 M 4 28 L 114 28" stroke="#184228" stroke-opacity="0.34" stroke-width="1"/>' +
          // Red bamboo strips wrapped across top and down sides
          '<path d="M 38 14 L 94 36 L 94 56" fill="none" stroke="url(#' + id + '-tie)" stroke-width="3.6" stroke-linejoin="round"/>' +
          '<path d="M 22 21 L 78 43 L 78 63" fill="none" stroke="url(#' + id + '-tie)" stroke-width="3.6" stroke-linejoin="round"/>' +
          '<path d="M 78 14 L 22 36 L 22 56" fill="none" stroke="url(#' + id + '-tie)" stroke-width="3.6" stroke-linejoin="round"/>' +
          '<path d="M 94 21 L 38 43 L 38 63" fill="none" stroke="url(#' + id + '-tie)" stroke-width="3.6" stroke-linejoin="round"/>' +
          // Tiny gold tie knot on top center
          '<circle cx="58" cy="28" r="3.4" fill="#ffe28a" stroke="#b8161f" stroke-width="1.1"/>' +
        '</g>' +
        // Two petite golden Hoa Mai blooms resting beside the bánh chưng
        buildFivePetalBlossom(162, 142, 10, {
          petalFill: '#ffd24c',
          centerFill: '#c9720e',
          stamenColor: '#fff6d1',
          tipColor: '#ffe28a',
          rot: 15
        }) +
        buildFivePetalBlossom(34, 146, 8.5, {
          petalFill: '#ffe28a',
          centerFill: '#c9720e',
          stamenColor: '#fff6d1',
          tipColor: '#ffd24c',
          rot: 42
        }) +
      '</svg>'
    );
  }

  function buildBgDecorHtml(prefix, includeStageProps) {
    var html =
      '<div class="festive-bg-scene">' +
        buildBrocadePatternSvg(prefix) +
        buildCornerFiligreesHtml() +
        buildGoldMotesHtml() +
        // Top-left & top-right swaying red silk lanterns
        '<div class="decor-lantern decor-lantern--left-main">' + buildLanternSvg(prefix, 'lm', 'Phúc') + '</div>' +
        '<div class="decor-lantern decor-lantern--left-sub">' + buildLanternSvg(prefix, 'ls', 'An') + '</div>' +
        '<div class="decor-lantern decor-lantern--right-main">' + buildLanternSvg(prefix, 'rm', 'Lộc') + '</div>' +
        '<div class="decor-lantern decor-lantern--right-sub">' + buildLanternSvg(prefix, 'rs', 'Thọ') + '</div>' +
        // Gliding spring swallows (chim én)
        '<div class="decor-swallows">' +
          '<div class="swallow-bird swallow-bird--1">' + buildSwallowSvg(prefix, 1) + '</div>' +
          '<div class="swallow-bird swallow-bird--2">' + buildSwallowSvg(prefix, 2) + '</div>' +
          '<div class="swallow-bird swallow-bird--3">' + buildSwallowSvg(prefix, 3) + '</div>' +
        '</div>' +
        // Bottom-left pink Hoa Đào & bottom-right golden Hoa Mai branches
        '<div class="decor-branch decor-branch--dao">' + buildHoaDaoBranchSvg(prefix) + '</div>' +
        '<div class="decor-branch decor-branch--mai">' + buildHoaMaiBranchSvg(prefix) + '</div>';

    if (includeStageProps) {
      html +=
        '<div class="decor-stage-prop decor-prop--kumquat">' + buildKumquatTreeSvg(prefix) + '</div>' +
        '<div class="decor-stage-prop decor-prop--banhchung">' + buildBanhChungSvg(prefix) + '</div>';
    }

    html += '</div>';
    return html;
  }

  /* ------------------------------------------------------------------------
     2. Stylized Golden Goat (Dê Vàng Đinh Mùi 2027) Shared Vector Path Builder
        Used in both Scene 2 Medallion (full detail) and Envelope Card Crest
     ------------------------------------------------------------------------ */
  function buildGoldenGoatSvgPaths(idPrefix, includeCloudBase) {
    var cloudMarkup = includeCloudBase
      ? '<g opacity="0.88">' +
          '<path d="M 74 182 C 84 176 96 178 104 183 C 114 174 134 173 146 181 C 156 176 170 177 178 184 C 170 189 156 190 144 188 C 130 193 110 192 98 187 C 88 189 79 187 74 182 Z" fill="url(#' + idPrefix + '-gold-soft)" stroke="#fff6d4" stroke-opacity="0.55" stroke-width="0.9"/>' +
          '<path d="M 92 184 C 108 180 124 180 142 184" fill="none" stroke="#8f1119" stroke-opacity="0.45" stroke-width="1" stroke-linecap="round"/>' +
        '</g>'
      : '';

    return (
      cloudMarkup +
      // Far hind leg (trailing gracefully) & far front leg
      '<path d="M 94 134 C 86 146 80 156 83 174 L 89 175 C 89 161 93 151 102 140 Z" fill="url(#' + idPrefix + '-gold-deep)"/>' +
      '<path d="M 140 135 C 142 150 145 164 148 178 L 154 177 C 152 162 150 148 148 135 Z" fill="url(#' + idPrefix + '-gold-deep)"/>' +
      // Secondary back curved horn (depth shadow behind front horn)
      '<path d="M 157 86 C 151 67 132 61 116 70 C 112 73 109 77 109 80 C 116 72 132 68 144 76 C 149 80 151 84 152 88 Z" fill="url(#' + idPrefix + '-gold-deep)"/>' +
      // Perky upturned tufted tail
      '<path d="M 88 122 C 79 117 75 110 73 104 C 80 106 87 111 93 117 Z" fill="url(#' + idPrefix + '-gold-main)" stroke="#fff4cc" stroke-opacity="0.5" stroke-width="0.7"/>' +
      // Main sculpted Golden Goat torso, arched neck, proud head & pointed ear
      '<path d="M 152 86' +
        ' C 160 85 168 89 177 95' +
        ' C 181 97.5 182 101 178 103.5' +
        ' C 173 106 167 105.5 161 104' +
        ' C 157 107 156 114 159 122' +
        ' C 162 130 158 138 150 143' +
        ' C 138 149 118 149 102 142' +
        ' C 94 139 87 134 86 125' +
        ' C 85 116 93 111 104 114' +
        ' C 115 117 126 116 134 110' +
        ' C 140 105 143 97 146 90' +
        ' C 148 87 150 86 152 86 Z"' +
        ' fill="url(#' + idPrefix + '-gold-main)" stroke="#fff7d6" stroke-opacity="0.7" stroke-width="1"/>' +
      // Graceful near hind leg (stepping forward)
      '<path d="M 103 136 C 95 149 91 157 98 178 L 105 178 C 102 162 103 153 113 142 Z" fill="url(#' + idPrefix + '-gold-main)" stroke="#fff4cc" stroke-opacity="0.55" stroke-width="0.8"/>' +
      // Prancing raised front right foreleg (joyful spring step!)
      '<path d="M 149 132 C 158 136 168 141 171 146 C 173 150 167 158 160 165 L 154 161 C 159 156 163 151 162 148 C 159 145 151 143 144 139 Z" fill="url(#' + idPrefix + '-gold-main)" stroke="#fff4cc" stroke-opacity="0.6" stroke-width="0.8"/>' +
      // Distinct dark-bronze cloven hooves
      '<g fill="#703d0c">' +
        '<path d="M 82 173 L 89 174 L 88 179 L 81 178 Z"/>' +
        '<path d="M 98 177 L 105 177 L 107 182 L 99 182 Z"/>' +
        '<path d="M 147 177 L 154 176 L 157 181 L 149 182 Z"/>' +
        '<path d="M 154 160 L 160 164 L 156 169 L 151 165 Z"/>' +
      '</g>' +
      // Flowing stylized auspicious goat beard
      '<path d="M 171 104 C 172 111 169 117 164 120 C 165 114 164 110 162 105 Z" fill="url(#' + idPrefix + '-gold-bright)"/>' +
      '<path d="M 167 105 C 166 111 162 115 159 116 C 161 112 161 108 160 104 Z" fill="#fff4cc" opacity="0.85"/>' +
      // Slender pointed ear swept elegantly back
      '<path d="M 148 90 C 142 86 135 85 132 88 C 136 93 142 95 147 94 Z" fill="url(#' + idPrefix + '-gold-bright)" stroke="#a86814" stroke-width="0.7"/>' +
      // Primary sweeping curved ridged golden horn
      '<path d="M 153 87 C 147 68 126 60 109 70 C 102 74 98 81 100 86 C 104 82 109 77 116 75 C 128 71 140 76 146 88 Z" fill="url(#' + idPrefix + '-gold-bright)" stroke="#fff7d6" stroke-width="0.9"/>' +
      // Carved metallic horn ridges
      '<g fill="none" stroke="#9e5e10" stroke-width="1.15" stroke-linecap="round" opacity="0.75">' +
        '<path d="M 143 76 C 145 73 148 73 150 75"/>' +
        '<path d="M 135 71 C 137 67 140 67 142 70"/>' +
        '<path d="M 126 69 C 127 65 130 65 132 68"/>' +
        '<path d="M 116 71 C 116 67 119 66 121 69"/>' +
      '</g>' +
      // Noble eye & smiling muzzle contour
      '<ellipse cx="164.5" cy="93.5" rx="2.3" ry="1.8" transform="rotate(-10 164.5 93.5)" fill="#5c090e"/>' +
      '<circle cx="165.3" cy="92.9" r="0.75" fill="#fff9e2"/>' +
      '<path d="M 174 101.5 C 176 101.8 178 101 179.5 99.8" fill="none" stroke="#8a4d0c" stroke-width="0.9" stroke-linecap="round"/>' +
      // Sculpted bas-relief highlight lines on neck, back & chest
      '<path d="M 148 96 C 144 105 138 112 126 116 C 114 119 102 117 94 118" fill="none" stroke="#fff9de" stroke-opacity="0.78" stroke-width="1.3" stroke-linecap="round"/>' +
      '<path d="M 148 128 C 142 136 130 142 114 141" fill="none" stroke="#b36c12" stroke-opacity="0.48" stroke-width="1.1" stroke-linecap="round"/>' +
      // Festive crimson-and-gold imperial collar + hanging golden bell
      '<path d="M 138 108 C 145 113 153 115 159 114 L 160 119 C 152 121 143 118 135 113 Z" fill="#c91d26" stroke="#ffe28a" stroke-width="1"/>' +
      '<circle cx="155" cy="121.5" r="3.4" fill="url(#' + idPrefix + '-gold-bright)" stroke="#8f1119" stroke-width="0.8"/>' +
      '<circle cx="154" cy="120.6" r="1" fill="#ffffff" opacity="0.85"/>' +
      // Delicate red 5-petal peach blossom motif on goat flank + gold filigree swirls
      buildFivePetalBlossom(116, 130, 9.2, {
        petalFill: '#d42029',
        petalStroke: '#ffe28a',
        innerFill: 'rgba(255, 226, 138, 0.22)',
        centerFill: '#ffe28a',
        stamenColor: '#fff6d1',
        tipColor: '#fff6d1',
        rot: 18
      }) +
      '<path d="M 129 128 C 134 126 137 129 135 133 C 133 135 130 134 131 131" fill="none" stroke="#c91d26" stroke-width="1.1" stroke-linecap="round" opacity="0.85"/>' +
      '<path d="M 103 128 C 98 126 95 129 97 133 C 99 135 102 134 101 131" fill="none" stroke="#c91d26" stroke-width="1.1" stroke-linecap="round" opacity="0.85"/>'
    );
  }

  /* ------------------------------------------------------------------------
     3. Scene 1 — Interactive 3D Red Envelope & Video 1/2 Hybrid Wax Seal
     ------------------------------------------------------------------------ */
  function buildEnvelopeCardCrestSvg() {
    var p = 'envCard';
    return (
      '<svg viewBox="0 0 260 260" aria-hidden="true">' +
        '<defs>' +
          '<radialGradient id="' + p + '-bg" cx="50%" cy="45%" r="55%">' +
            '<stop offset="0%" stop-color="#c41e28"/>' +
            '<stop offset="100%" stop-color="#780a11"/>' +
          '</radialGradient>' +
          '<linearGradient id="' + p + '-gold-main" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#fff8d6"/>' +
            '<stop offset="45%" stop-color="#f7c85c"/>' +
            '<stop offset="100%" stop-color="#b87616"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + p + '-gold-bright" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#fffbe6"/>' +
            '<stop offset="60%" stop-color="#ffe28a"/>' +
            '<stop offset="100%" stop-color="#d89b32"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + p + '-gold-deep" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#d99b30"/>' +
            '<stop offset="100%" stop-color="#8c540b"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + p + '-gold-soft" x1="0%" y1="0%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="#f3c15b"/>' +
            '<stop offset="50%" stop-color="#fff4cc"/>' +
            '<stop offset="100%" stop-color="#d89b32"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<circle cx="130" cy="130" r="118" fill="url(#' + p + '-bg)" stroke="url(#' + p + '-gold-main)" stroke-width="6"/>' +
        '<circle cx="130" cy="130" r="106" fill="none" stroke="#ffe28a" stroke-width="1.6" stroke-dasharray="6 4" opacity="0.72"/>' +
        '<g transform="translate(4 4) scale(0.97)">' +
          buildGoldenGoatSvgPaths(p, true) +
        '</g>' +
      '</svg>'
    );
  }

  function buildEnvelopeFrontSvg() {
    return (
      '<svg viewBox="0 0 420 270" preserveAspectRatio="none" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="env-fold-left" x1="0%" y1="0%" x2="100%" y2="50%">' +
            '<stop offset="0%" stop-color="#b81822"/>' +
            '<stop offset="100%" stop-color="#870e15"/>' +
          '</linearGradient>' +
          '<linearGradient id="env-fold-right" x1="100%" y1="0%" x2="0%" y2="50%">' +
            '<stop offset="0%" stop-color="#b31620"/>' +
            '<stop offset="100%" stop-color="#820d14"/>' +
          '</linearGradient>' +
          '<linearGradient id="env-fold-bottom" x1="50%" y1="0%" x2="50%" y2="100%">' +
            '<stop offset="0%" stop-color="#c41d27"/>' +
            '<stop offset="42%" stop-color="#9e121b"/>' +
            '<stop offset="100%" stop-color="#6e090f"/>' +
          '</linearGradient>' +
          '<linearGradient id="env-gold-trim" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#fff4cc"/>' +
            '<stop offset="35%" stop-color="#f3c15b"/>' +
            '<stop offset="70%" stop-color="#ffe28a"/>' +
            '<stop offset="100%" stop-color="#c28320"/>' +
          '</linearGradient>' +
          '<pattern id="env-silk-dots" width="24" height="24" patternUnits="userSpaceOnUse">' +
            '<circle cx="12" cy="12" r="0.9" fill="#ffe28a" opacity="0.12"/>' +
          '</pattern>' +
        '</defs>' +
        // Left and right inner angled envelope flaps
        '<polygon points="0,0 214,142 0,270" fill="url(#env-fold-left)"/>' +
        '<polygon points="420,0 206,142 420,270" fill="url(#env-fold-right)"/>' +
        // Subtle silk sparkle dot pattern
        '<polygon points="0,0 214,142 0,270" fill="url(#env-silk-dots)"/>' +
        '<polygon points="420,0 206,142 420,270" fill="url(#env-silk-dots)"/>' +
        // Soft depth shadow under bottom trapezoid fold
        '<polygon points="0,270 162,130 258,130 420,270" fill="#3a0307" opacity="0.45" transform="translate(0 -3)"/>' +
        // Bottom overlapping trapezoid pocket
        '<polygon points="0,270 166,133 254,133 420,270" fill="url(#env-fold-bottom)"/>' +
        '<polygon points="0,270 166,133 254,133 420,270" fill="url(#env-silk-dots)"/>' +
        // Crisp double gold trim lines along bottom & diagonal fold edges
        '<polyline points="4,267 167,135 253,135 416,267" fill="none" stroke="url(#env-gold-trim)" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<polyline points="15,263 170,141 250,141 405,263" fill="none" stroke="#ffe28a" stroke-opacity="0.48" stroke-width="1"/>' +
        // Outer double gold frame border around left, bottom & right edges (keeps top slit clear for card emergence)
        '<path d="M 6 6 L 6 252 Q 6 264 18 264 L 402 264 Q 414 264 414 252 L 414 6" fill="none" stroke="url(#env-gold-trim)" stroke-width="1.6" stroke-opacity="0.88" stroke-linecap="round"/>' +
        '<path d="M 12 12 L 12 249 Q 12 258 21 258 L 399 258 Q 408 258 408 249 L 408 12" fill="none" stroke="#ffe28a" stroke-width="0.8" stroke-opacity="0.44" stroke-linecap="round"/>' +
        // Decorative embossed golden-red floral postage stamp on the right edge
        '<g transform="translate(344 106) rotate(-5)">' +
          '<rect x="0" y="0" width="54" height="66" rx="4" fill="#7c0a11" stroke="url(#env-gold-trim)" stroke-width="1.6"/>' +
          '<rect x="4" y="4" width="46" height="58" rx="2" fill="none" stroke="#ffe28a" stroke-width="0.85" stroke-dasharray="3 2.5" opacity="0.8"/>' +
          buildFivePetalBlossom(27, 26, 12.5, {
            petalFill: '#f3c15b',
            petalStroke: '#fff4cc',
            innerFill: 'rgba(255,248,220,0.35)',
            centerFill: '#9e111a',
            stamenColor: '#fff6d1',
            tipColor: '#ffe28a',
            rot: 10
          }) +
          '<text x="27" y="51" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="6.4" font-weight="700" letter-spacing="0.8" fill="#ffe28a">XUÂN</text>' +
          '<text x="27" y="59" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-size="8.4" font-weight="800" fill="#fff4cc">2027</text>' +
        '</g>' +
        // Small embossed golden cloud ornament on bottom-left corner
        '<g transform="translate(24 226)" fill="none" stroke="#ffe28a" stroke-opacity="0.62" stroke-width="1.2" stroke-linecap="round">' +
          '<path d="M 0 18 C 6 10 16 10 21 15 C 26 8 38 9 43 16 C 48 13 54 14 56 18"/>' +
          '<circle cx="62" cy="16" r="1.5" fill="#ffe28a"/>' +
        '</g>' +
      '</svg>'
    );
  }

  function buildEnvelopeFlapFrontSvg() {
    return (
      '<svg viewBox="0 0 420 162" preserveAspectRatio="none" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="env-flap-red" x1="50%" y1="0%" x2="50%" y2="100%">' +
            '<stop offset="0%" stop-color="#c91f29"/>' +
            '<stop offset="58%" stop-color="#9e121b"/>' +
            '<stop offset="100%" stop-color="#7c0a11"/>' +
          '</linearGradient>' +
          '<linearGradient id="env-flap-gold" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#fff4cc"/>' +
            '<stop offset="50%" stop-color="#f3c15b"/>' +
            '<stop offset="100%" stop-color="#ffe28a"/>' +
          '</linearGradient>' +
        '</defs>' +
        // Top triangular flap with soft curved tip
        '<path d="M 10 0 L 410 0 C 416 0 420 4 420 10 L 222 146 C 215 151 205 151 198 146 L 0 10 C 0 4 4 0 10 0 Z" fill="url(#env-flap-red)"/>' +
        // Double gold V-trim along flap edges
        '<path d="M 6 6 L 201 140 C 206 144 214 144 219 140 L 414 6" fill="none" stroke="url(#env-flap-gold)" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M 18 11 L 203 133 C 207 136 213 136 217 133 L 402 11" fill="none" stroke="#ffe28a" stroke-opacity="0.52" stroke-width="1" stroke-linecap="round"/>' +
        // Top edge golden highlight line
        '<line x1="12" y1="6" x2="408" y2="6" stroke="#ffe28a" stroke-opacity="0.65" stroke-width="1.2"/>' +
      '</svg>'
    );
  }

  function buildEnvelopeFlapBackSvg() {
    return (
      '<svg viewBox="0 0 420 162" preserveAspectRatio="none" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="env-flap-inner" x1="50%" y1="0%" x2="50%" y2="100%">' +
            '<stop offset="0%" stop-color="#61070d"/>' +
            '<stop offset="55%" stop-color="#871018"/>' +
            '<stop offset="100%" stop-color="#a81a23"/>' +
          '</linearGradient>' +
        '</defs>' +
        '<path d="M 10 0 L 410 0 C 416 0 420 4 420 10 L 222 146 C 215 151 205 151 198 146 L 0 10 C 0 4 4 0 10 0 Z" fill="url(#env-flap-inner)" stroke="#f3c15b" stroke-width="1.6"/>' +
        '<path d="M 24 12 L 204 134 C 208 137 212 137 216 134 L 396 12" fill="none" stroke="#ffe28a" stroke-opacity="0.38" stroke-width="1" stroke-dasharray="5 4"/>' +
      '</svg>'
    );
  }

  function buildHybridWaxSealSvg() {
    return (
      '<svg viewBox="0 0 140 140" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="env-seal-brush-gold" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#fff6d4"/>' +
            '<stop offset="45%" stop-color="#f3c15b"/>' +
            '<stop offset="100%" stop-color="#c4811c"/>' +
          '</linearGradient>' +
          '<radialGradient id="env-seal-wax" cx="38%" cy="34%" r="68%">' +
            '<stop offset="0%" stop-color="#eb4b44"/>' +
            '<stop offset="52%" stop-color="#bd1f26"/>' +
            '<stop offset="100%" stop-color="#6e090f"/>' +
          '</radialGradient>' +
          '<radialGradient id="env-seal-petal" cx="50%" cy="76%" r="72%">' +
            '<stop offset="0%" stop-color="#d62828"/>' +
            '<stop offset="54%" stop-color="#f2695c"/>' +
            '<stop offset="100%" stop-color="#ffc2b8"/>' +
          '</radialGradient>' +
          '<radialGradient id="env-seal-heart" cx="50%" cy="50%" r="50%">' +
            '<stop offset="0%" stop-color="#ffffff"/>' +
            '<stop offset="40%" stop-color="#ffe68a"/>' +
            '<stop offset="100%" stop-color="#f0a824"/>' +
          '</radialGradient>' +
        '</defs>' +
        // Video 1 Homage: Continuously rotating dark-ink & brushed-gold brushstroke enso circle
        '<g class="seal-brush-ring">' +
          // Dark sumi-ink calligraphy brushstroke outer arc
          '<path d="M 70 11 C 103 11 129 37 129 70 C 129 103 103 129 70 129 C 38 129 13 105 11 74 C 10 58 16 42 26 30" fill="none" stroke="#1f1716" stroke-width="6.4" stroke-linecap="round" opacity="0.82"/>' +
          '<path d="M 24 34 C 35 20 51 12 69 12" fill="none" stroke="#241a18" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="14 6 6 5" opacity="0.72"/>' +
          // Intertwined liquid-gold dry-brush calligraphy stroke
          '<path d="M 74 13 C 105 15 127 40 127 70 C 127 101 102 126 71 127 C 42 127 17 105 14 76" fill="none" stroke="url(#env-seal-brush-gold)" stroke-width="3.2" stroke-linecap="round"/>' +
          '<path d="M 16 62 C 19 42 32 25 50 17" fill="none" stroke="#ffe28a" stroke-width="1.9" stroke-linecap="round" stroke-dasharray="18 5 7 5" opacity="0.9"/>' +
          // Tiny ink & gold brush-splatter accents
          '<circle cx="19" cy="39" r="2.2" fill="#1f1716" opacity="0.75"/>' +
          '<circle cx="122" cy="34" r="2.1" fill="#ffe28a"/>' +
          '<circle cx="116" cy="112" r="1.8" fill="#1f1716" opacity="0.7"/>' +
          '<circle cx="30" cy="116" r="2.3" fill="#ffe28a"/>' +
        '</g>' +
        // Delicate counter-rotating golden orbit
        '<circle class="seal-gold-orbit" cx="70" cy="70" r="46" fill="none" stroke="#ffe28a" stroke-width="1" stroke-dasharray="4 6" opacity="0.62"/>' +
        // Center embossed wax medallion & glowing 5-petal coral-red peach blossom
        '<g class="seal-blossom-core">' +
          '<circle cx="70" cy="70" r="36" fill="url(#env-seal-wax)" stroke="url(#env-seal-brush-gold)" stroke-width="2.4"/>' +
          '<circle cx="70" cy="70" r="31" fill="none" stroke="#ffe28a" stroke-opacity="0.58" stroke-width="1"/>' +
          buildFivePetalBlossom(70, 70, 23.5, {
            petalFill: 'url(#env-seal-petal)',
            petalStroke: 'rgba(255, 240, 224, 0.55)',
            innerFill: 'rgba(255, 244, 236, 0.3)',
            centerFill: 'url(#env-seal-heart)',
            stamenColor: '#fff6d1',
            tipColor: '#ffe28a',
            rot: -18
          }) +
          '<circle class="seal-blossom-heart" cx="70" cy="70" r="6.4" fill="url(#env-seal-heart)"/>' +
        '</g>' +
      '</svg>'
    );
  }

  function buildEnvelopeSparklesHtml() {
    var sparks = [
      { x: '-128px', y: '-94px', s: 14, rot: '180deg', d: '160ms', star: true },
      { x: '-72px', y: '-136px', s: 11, rot: '-140deg', d: '190ms', star: false },
      { x: '-12px', y: '-154px', s: 15, rot: '120deg', d: '150ms', star: true },
      { x: '62px', y: '-140px', s: 12, rot: '200deg', d: '210ms', star: false },
      { x: '122px', y: '-98px', s: 14, rot: '-170deg', d: '170ms', star: true },
      { x: '150px', y: '-26px', s: 11, rot: '140deg', d: '230ms', star: false },
      { x: '124px', y: '56px', s: 13, rot: '-120deg', d: '200ms', star: true },
      { x: '-148px', y: '-20px', s: 12, rot: '150deg', d: '220ms', star: false },
      { x: '-118px', y: '62px', s: 12, rot: '190deg', d: '180ms', star: true },
      { x: '-44px', y: '-104px', s: 9, rot: '90deg', d: '260ms', star: true },
      { x: '44px', y: '-108px', s: 9, rot: '-100deg', d: '250ms', star: true },
      { x: '92px', y: '-54px', s: 10, rot: '130deg', d: '270ms', star: false }
    ];

    var starSvg =
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M 12 1 L 14.8 9.2 L 23 12 L 14.8 14.8 L 12 23 L 9.2 14.8 L 1 12 L 9.2 9.2 Z" fill="#ffe699"/>' +
      '</svg>';

    var petalSvg =
      '<svg viewBox="0 0 20 20" aria-hidden="true">' +
        '<path d="M 10 2 C 15 4 17 11 10 18 C 3 11 5 4 10 2 Z" fill="#f796a0"/>' +
      '</svg>';

    var html = '<div class="tet-envelope__sparkles">';
    for (var i = 0; i < sparks.length; i++) {
      var sp = sparks[i];
      html +=
        '<span class="envelope-spark" style="--sp-x:' + sp.x + ';--sp-y:' + sp.y +
        ';--sp-size:' + sp.s + 'px;--sp-rot:' + sp.rot + ';--sp-delay:' + sp.d + ';">' +
          (sp.star ? starSvg : petalSvg) +
        '</span>';
    }
    html += '</div>';
    return html;
  }

  function buildEnvelopeHtml() {
    return (
      '<div class="tet-envelope" id="tet-envelope-el">' +
        '<div class="tet-envelope__halo"></div>' +
        '<div class="tet-envelope__shadow"></div>' +
        '<div class="tet-envelope__back"></div>' +
        '<div class="tet-envelope__card-track">' +
          '<div class="tet-envelope__card">' +
            '<div class="tet-envelope__card-crest">' + buildEnvelopeCardCrestSvg() + '</div>' +
            '<span class="tet-envelope__card-eyebrow">Xuân Đinh Mùi</span>' +
            '<span class="tet-envelope__card-title">Chúc Mừng Năm Mới</span>' +
            '<span class="tet-envelope__card-year">2027</span>' +
            '<span class="tet-envelope__card-sub">An Khang · Thịnh Vượng</span>' +
          '</div>' +
        '</div>' +
        '<div class="tet-envelope__front">' + buildEnvelopeFrontSvg() + '</div>' +
        '<div class="tet-envelope__flap">' +
          '<div class="tet-envelope__flap-face tet-envelope__flap-face--front">' + buildEnvelopeFlapFrontSvg() + '</div>' +
          '<div class="tet-envelope__flap-face tet-envelope__flap-face--back">' + buildEnvelopeFlapBackSvg() + '</div>' +
        '</div>' +
        '<div class="tet-envelope__seal">' + buildHybridWaxSealSvg() + '</div>' +
        buildEnvelopeSparklesHtml() +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------
     4. Scene 2 — 4 Rotating 3D Diamond Plaques (#diamond-plaques)
     ------------------------------------------------------------------------ */
  function mountDiamondPlaques() {
    var container = global.document.getElementById('diamond-plaques');
    if (!container) return;

    var sets = getPlaqueSets();
    var initialWords = sets[0];
    plaqueIndex = 0;

    var html = '';
    for (var i = 0; i < 4; i++) {
      html +=
        '<div class="plaque-slot">' +
          '<div class="plaque-flipper">' +
            '<div class="plaque-diamond" aria-hidden="true"></div>' +
            '<span class="plaque-word">' + (initialWords[i] || '') + '</span>' +
          '</div>' +
        '</div>';
    }

    container.innerHTML = html;
    container.setAttribute('aria-label', initialWords.join(' '));

    plaqueFlippers = Array.prototype.slice.call(container.querySelectorAll('.plaque-flipper'));
    plaqueWords = Array.prototype.slice.call(container.querySelectorAll('.plaque-word'));
  }

  function advancePlaqueSet() {
    if (plaqueFlippers.length === 0) return;

    var sets = getPlaqueSets();
    plaqueIndex = (plaqueIndex + 1) % sets.length;
    var nextWords = sets[plaqueIndex];
    var container = global.document.getElementById('diamond-plaques');
    var reduced = isReducedMotion();

    clearPlaqueStepTimers();
    resetPlaqueClasses();

    for (var i = 0; i < plaqueFlippers.length; i++) {
      (function (idx) {
        var flipper = plaqueFlippers[idx];
        var wordEl = plaqueWords[idx];
        var newWord = nextWords[idx] || '';

        if (reduced) {
          var tFadeStart = global.setTimeout(function () {
            flipper.classList.add('is-fade-swap');
          }, idx * 45);
          var tFadeSwap = global.setTimeout(function () {
            wordEl.textContent = newWord;
            flipper.classList.remove('is-fade-swap');
          }, idx * 45 + 180);
          plaqueStepTimers.push(tFadeStart, tFadeSwap);
          return;
        }

        var delay = idx * PLAQUE_STAGGER_MS;

        // Phase 1: Turn outward to 90deg edge-on
        var tOut = global.setTimeout(function () {
          flipper.classList.remove('is-flip-in');
          flipper.classList.add('is-flip-out');
        }, delay);

        // Phase 2: Mid-flip text swap + smooth turn in from -90deg -> 0deg
        var tSwap = global.setTimeout(function () {
          wordEl.textContent = newWord;
          flipper.classList.remove('is-flip-out');
          flipper.classList.add('is-flip-in');
        }, delay + PLAQUE_FLIP_HALF_MS);

        // Phase 3: Clean up animation class after settle
        var tEnd = global.setTimeout(function () {
          flipper.classList.remove('is-flip-in');
        }, delay + PLAQUE_FLIP_TOTAL_MS);

        plaqueStepTimers.push(tOut, tSwap, tEnd);
      })(i);
    }

    if (container) {
      var tAria = global.setTimeout(function () {
        container.setAttribute('aria-label', nextWords.join(' '));
      }, 3 * PLAQUE_STAGGER_MS + PLAQUE_FLIP_HALF_MS);
      plaqueStepTimers.push(tAria);
    }
  }

  /* ------------------------------------------------------------------------
     5. Scene 2 — Ornate Golden Đinh Mùi 2027 Medallion
     ------------------------------------------------------------------------ */
  function buildMedallionRaysSvg() {
    var rays = '';
    for (var i = 0; i < 24; i++) {
      var angle = i * 15;
      var len = i % 2 === 0 ? 126 : 112;
      rays +=
        '<line x1="130" y1="130" x2="130" y2="' + (130 - len) +
        '" transform="rotate(' + angle + ' 130 130)" stroke="url(#med-ray-grad)" stroke-width="' +
        (i % 2 === 0 ? '2.2' : '1.1') + '" stroke-linecap="round"/>';
    }
    return (
      '<svg viewBox="0 0 260 260" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="med-ray-grad" x1="0%" y1="100%" x2="0%" y2="0%">' +
            '<stop offset="0%" stop-color="#ffe28a" stop-opacity="0"/>' +
            '<stop offset="48%" stop-color="#ffe28a" stop-opacity="0.55"/>' +
            '<stop offset="100%" stop-color="#fff4cc" stop-opacity="0"/>' +
          '</linearGradient>' +
        '</defs>' +
        rays +
      '</svg>'
    );
  }

  function buildMedallionKeyFretRingSvg() {
    var frets = '';
    var pearls = '';
    var i;

    // 24 precision geometric key-fret (hoa văn hồi văn) meander segments around perimeter
    for (i = 0; i < 24; i++) {
      frets +=
        '<path d="M 118 27 L 118 15 L 141 15 L 141 25 L 123 25 L 123 19 L 136 19 L 136 22 L 128 22"' +
        ' transform="rotate(' + (i * 15) + ' 130 130)"/>';
    }

    // 48 golden pearl beads (hạt châu) lining the inner track
    for (i = 0; i < 48; i++) {
      var rad = (i * 7.5 * Math.PI) / 180;
      var px = 130 + Math.cos(rad) * 95.5;
      var py = 130 + Math.sin(rad) * 95.5;
      pearls += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="1.9" fill="#fff2bf"/>';
    }

    return (
      '<svg viewBox="0 0 260 260" aria-hidden="true">' +
        '<defs>' +
          '<linearGradient id="med-ring-gold" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#fff7d4"/>' +
            '<stop offset="30%" stop-color="#f5c55a"/>' +
            '<stop offset="65%" stop-color="#ffe492"/>' +
            '<stop offset="100%" stop-color="#b57416"/>' +
          '</linearGradient>' +
        '</defs>' +
        // Outer metallic gold bevel & deep crimson enamel key-fret track
        '<circle cx="130" cy="130" r="124" fill="#6b080e" stroke="url(#med-ring-gold)" stroke-width="5.5"/>' +
        '<circle cx="130" cy="130" r="118.5" fill="none" stroke="#fff4cc" stroke-width="1" opacity="0.72"/>' +
        '<circle cx="130" cy="130" r="101" fill="none" stroke="url(#med-ring-gold)" stroke-width="2.4"/>' +
        '<g fill="none" stroke="url(#med-ring-gold)" stroke-width="1.9" stroke-linecap="square" stroke-linejoin="miter">' +
          frets +
        '</g>' +
        '<g opacity="0.9">' + pearls + '</g>' +
      '</svg>'
    );
  }

  function buildMedallionCoreSvg() {
    var p = 'med';
    return (
      '<svg viewBox="0 0 260 260" aria-hidden="true">' +
        '<defs>' +
          '<radialGradient id="' + p + '-disc-bg" cx="46%" cy="38%" r="62%">' +
            '<stop offset="0%" stop-color="#d4222c"/>' +
            '<stop offset="52%" stop-color="#961019"/>' +
            '<stop offset="100%" stop-color="#52050a"/>' +
          '</radialGradient>' +
          '<linearGradient id="' + p + '-gold-main" x1="12%" y1="0%" x2="88%" y2="100%">' +
            '<stop offset="0%" stop-color="#fff9db"/>' +
            '<stop offset="32%" stop-color="#ffe184"/>' +
            '<stop offset="68%" stop-color="#eba934"/>' +
            '<stop offset="100%" stop-color="#b56c12"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + p + '-gold-bright" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#ffffff"/>' +
            '<stop offset="45%" stop-color="#ffe699"/>' +
            '<stop offset="100%" stop-color="#db9422"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + p + '-gold-deep" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#d69124"/>' +
            '<stop offset="100%" stop-color="#7c4609"/>' +
          '</linearGradient>' +
          '<linearGradient id="' + p + '-gold-soft" x1="0%" y1="0%" x2="100%" y2="0%">' +
            '<stop offset="0%" stop-color="#e39d2e"/>' +
            '<stop offset="50%" stop-color="#fff2c2"/>' +
            '<stop offset="100%" stop-color="#d1871d"/>' +
          '</linearGradient>' +
        '</defs>' +
        // Inner lacquer crimson disc
        '<circle cx="130" cy="130" r="90" fill="url(#' + p + '-disc-bg)" stroke="url(#' + p + '-gold-main)" stroke-width="3"/>' +
        '<circle cx="130" cy="130" r="84" fill="none" stroke="#ffe28a" stroke-opacity="0.38" stroke-width="1"/>' +
        // Subtle auspicious cloud halo behind the Golden Goat
        '<g fill="none" stroke="#ffe28a" stroke-opacity="0.22" stroke-width="1.3" stroke-linecap="round">' +
          '<path d="M 62 110 C 72 102 84 104 92 110 C 102 101 118 102 126 110"/>' +
          '<path d="M 148 164 C 158 158 172 158 184 166"/>' +
          '<circle cx="84" cy="84" r="2.2" fill="#ffe28a"/>' +
          '<circle cx="182" cy="96" r="1.8" fill="#ffe28a"/>' +
          '<circle cx="72" cy="152" r="1.6" fill="#ffe28a"/>' +
        '</g>' +
        // Stylized Prancing Golden Goat (Dê Vàng Đinh Mùi 2027)
        buildGoldenGoatSvgPaths(p, true) +
      '</svg>'
    );
  }

  function buildMedallionRimFloralsSvg() {
    var redClusterBloom = function (cx, cy, r, rot) {
      return (
        buildFivePetalBlossom(cx, cy, r, {
          petalFill: 'url(#med-fl-crimson)',
          petalStroke: '#ffe28a',
          innerFill: 'rgba(255, 226, 138, 0.24)',
          centerFill: '#ffe28a',
          stamenColor: '#fff6d1',
          tipColor: '#ffe28a',
          rot: rot
        }) +
        buildFivePetalBlossom(cx, cy, r * 0.56, {
          petalFill: 'url(#med-fl-coral)',
          petalStroke: 'rgba(255, 244, 204, 0.65)',
          innerFill: 'rgba(255, 250, 224, 0.3)',
          centerFill: '#ffd24c',
          stamenColor: '#fff8db',
          tipColor: '#fff4cc',
          rot: rot + 36
        })
      );
    };

    var goldMaiBloom = function (cx, cy, r, rot) {
      return buildFivePetalBlossom(cx, cy, r, {
        petalFill: 'url(#med-fl-gold)',
        petalStroke: '#fff6d1',
        innerFill: 'rgba(255, 255, 240, 0.35)',
        centerFill: '#b81d25',
        stamenColor: '#fff6d1',
        tipColor: '#ffe28a',
        rot: rot
      });
    };

    return (
      '<svg viewBox="-20 -20 300 300" aria-hidden="true">' +
        '<defs>' +
          '<radialGradient id="med-fl-crimson" cx="50%" cy="76%" r="72%">' +
            '<stop offset="0%" stop-color="#870b13"/>' +
            '<stop offset="56%" stop-color="#d4222c"/>' +
            '<stop offset="100%" stop-color="#ff6b6b"/>' +
          '</radialGradient>' +
          '<radialGradient id="med-fl-coral" cx="50%" cy="76%" r="72%">' +
            '<stop offset="0%" stop-color="#bf1d26"/>' +
            '<stop offset="58%" stop-color="#f2574e"/>' +
            '<stop offset="100%" stop-color="#ffb8ad"/>' +
          '</radialGradient>' +
          '<radialGradient id="med-fl-gold" cx="50%" cy="76%" r="72%">' +
            '<stop offset="0%" stop-color="#c97a10"/>' +
            '<stop offset="54%" stop-color="#f7c852"/>' +
            '<stop offset="100%" stop-color="#fff4c4"/>' +
          '</radialGradient>' +
          '<linearGradient id="med-fl-leaf" x1="0%" y1="0%" x2="100%" y2="100%">' +
            '<stop offset="0%" stop-color="#ffe28a"/>' +
            '<stop offset="55%" stop-color="#c98d24"/>' +
            '<stop offset="100%" stop-color="#7a4c0b"/>' +
          '</linearGradient>' +
        '</defs>' +
        // Top-Left Rim Floral Cluster (10–11 o'clock)
        '<g>' +
          '<path d="M 60 22 C 74 2 98 -2 110 8 C 94 22 76 28 60 22 Z" fill="url(#med-fl-leaf)" stroke="#fff4cc" stroke-width="0.7"/>' +
          '<path d="M 16 74 C 0 88 -4 112 6 122 C 20 108 24 90 16 74 Z" fill="url(#med-fl-leaf)" stroke="#fff4cc" stroke-width="0.7"/>' +
          '<path d="M 28 32 C 12 18 2 22 0 34 C 14 42 24 40 28 32 Z" fill="#2d6e47" stroke="#ffe28a" stroke-width="0.8"/>' +
          redClusterBloom(42, 46, 26, -16) +
          goldMaiBloom(80, 20, 16, 12) +
          goldMaiBloom(18, 84, 14, 34) +
          '<circle cx="102" cy="14" r="3.6" fill="#ffe28a"/>' +
          '<circle cx="10" cy="108" r="3.2" fill="#ff9e8e"/>' +
        '</g>' +
        // Bottom-Right Rim Floral Cluster (4–5 o'clock)
        '<g>' +
          '<path d="M 200 238 C 186 258 162 262 150 252 C 166 238 184 232 200 238 Z" fill="url(#med-fl-leaf)" stroke="#fff4cc" stroke-width="0.7"/>' +
          '<path d="M 244 186 C 260 172 264 148 254 138 C 240 152 236 170 244 186 Z" fill="url(#med-fl-leaf)" stroke="#fff4cc" stroke-width="0.7"/>' +
          '<path d="M 232 228 C 248 242 258 238 260 226 C 246 218 236 220 232 228 Z" fill="#2d6e47" stroke="#ffe28a" stroke-width="0.8"/>' +
          redClusterBloom(218, 214, 26, 24) +
          goldMaiBloom(180, 240, 16, -20) +
          goldMaiBloom(242, 176, 14, 10) +
          '<circle cx="158" cy="246" r="3.6" fill="#ffe28a"/>' +
          '<circle cx="250" cy="152" r="3.2" fill="#ff9e8e"/>' +
        '</g>' +
      '</svg>'
    );
  }

  function buildMedallionHtml() {
    return (
      '<div class="tet-medallion" role="img" aria-label="Huy hiệu Dê Vàng Xuân Đinh Mùi 2027">' +
        '<div class="tet-medallion__aura"></div>' +
        '<div class="tet-medallion__rays">' + buildMedallionRaysSvg() + '</div>' +
        '<div class="tet-medallion__ring">' + buildMedallionKeyFretRingSvg() + '</div>' +
        '<div class="tet-medallion__core">' + buildMedallionCoreSvg() + '</div>' +
        '<div class="tet-medallion__sheen"></div>' +
        '<div class="tet-medallion__florals">' + buildMedallionRimFloralsSvg() + '</div>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------
     6. CTA Button Inline SVG Icon Enhancements (Pure SVG, Text Preserved)
     ------------------------------------------------------------------------ */
  function enhanceFestiveButtons() {
    var doc = global.document;
    var btnPainting = doc.getElementById('btn-enter-painting');
    var btnLetter = doc.getElementById('btn-open-letter-festive');

    if (btnPainting && !btnPainting.querySelector('.festive-btn-icon')) {
      var blossomIcon = doc.createElement('span');
      blossomIcon.className = 'festive-btn-icon';
      blossomIcon.setAttribute('aria-hidden', 'true');
      blossomIcon.innerHTML =
        '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">' +
          buildFivePetalBlossom(12, 12, 9.2, {
            petalFill: '#c9242d',
            innerFill: 'rgba(255, 226, 220, 0.36)',
            centerFill: '#ffe28a',
            stamenColor: '#fff6d1',
            tipColor: '#ffe28a',
            rot: 0
          }) +
        '</svg>';
      btnPainting.insertBefore(blossomIcon, btnPainting.firstChild);
    }

    if (btnLetter && !btnLetter.querySelector('.festive-btn-icon')) {
      var envIcon = doc.createElement('span');
      envIcon.className = 'festive-btn-icon';
      envIcon.setAttribute('aria-hidden', 'true');
      envIcon.innerHTML =
        '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<rect x="2.5" y="5" width="19" height="14" rx="2.5"></rect>' +
          '<path d="M 3.5 6.5 L 12 13 L 20.5 6.5"></path>' +
          '<circle cx="12" cy="12.6" r="1.4" fill="currentColor" stroke="none"></circle>' +
        '</svg>';
      btnLetter.insertBefore(envIcon, btnLetter.firstChild);
    }
  }

  /* ------------------------------------------------------------------------
     Public API Implementation
     ------------------------------------------------------------------------ */
  function init() {
    if (initialized) return;
    initialized = true;

    var doc = global.document;
    if (!doc) return;

    // 1. Mount rich crimson brocade & SVG ornaments into Scene 1 & Scene 2
    var envDecor = doc.getElementById('envelope-bg-decor');
    if (envDecor) {
      envDecor.innerHTML = buildBgDecorHtml('env', false);
    }

    var festDecor = doc.getElementById('festive-bg-decor');
    if (festDecor) {
      festDecor.innerHTML = buildBgDecorHtml('fest', true);
    }

    // 2. Mount Scene 1 Interactive 3D Red Envelope with Hybrid Wax Seal
    var envMount = doc.getElementById('envelope-mount');
    if (envMount) {
      envMount.innerHTML = buildEnvelopeHtml();
    }

    // 3. Mount Scene 2 Rotating 3D Diamond Plaques
    mountDiamondPlaques();

    // 4. Mount Scene 2 Golden Đinh Mùi 2027 Medallion
    var medMount = doc.getElementById('golden-medallion-mount');
    if (medMount) {
      medMount.innerHTML = buildMedallionHtml();
    }

    // 5. Enhance Scene 2 CTA pills with crisp inline SVG icons
    enhanceFestiveButtons();

    // 6. Sync plaque cycle & envelope state cleanly on scene changes
    if (typeof Tet.on === 'function') {
      Tet.on('scene:change', function (payload) {
        if (!payload) return;
        if (payload.to === 'festive') {
          startPlaqueCycle();
        } else {
          stopPlaqueCycle();
        }

        if (payload.to === 'envelope' && !opening) {
          resetEnvelope();
        }
      });
    }

    // Pause plaque timer cleanly when browser tab is hidden to avoid burst flips
    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) {
        stopPlaqueCycle();
      } else if (Tet.state && Tet.state.currentScene === 'festive') {
        startPlaqueCycle();
      }
    });

    // If booted directly onto Scene 2, start plaque rotation immediately
    if (Tet.state && Tet.state.currentScene === 'festive') {
      startPlaqueCycle();
    }
  }

  function openEnvelope(onComplete) {
    if (!initialized) {
      init();
    }
    if (opening) {
      return false;
    }

    var doc = global.document;
    var envEl = doc && doc.getElementById('tet-envelope-el');
    var envMount = doc && doc.getElementById('envelope-mount');
    var sceneEnv = doc && doc.getElementById('scene-envelope');

    opening = true;

    if (Tet.state) {
      Tet.state.hasOpenedEnvelope = true;
    }
    if (typeof Tet.emit === 'function') {
      Tet.emit('envelope:open', { source: 'festive-stage' });
    }

    if (envEl) {
      envEl.classList.remove('is-opened');
      envEl.classList.add('is-opening');
    }
    if (envMount) {
      envMount.classList.add('is-opening');
      envMount.setAttribute('aria-busy', 'true');
    }
    if (sceneEnv) {
      sceneEnv.classList.add('is-envelope-opening');
    }

    if (openTimerId !== null) {
      global.clearTimeout(openTimerId);
    }

    var duration = isReducedMotion() ? ENVELOPE_OPEN_REDUCED_MS : ENVELOPE_OPEN_MS;

    openTimerId = global.setTimeout(function () {
      openTimerId = null;
      opening = false;

      if (envEl) {
        envEl.classList.add('is-opened');
      }
      if (envMount) {
        envMount.removeAttribute('aria-busy');
      }

      if (typeof onComplete === 'function') {
        onComplete();
      }
    }, duration);

    return true;
  }

  function resetEnvelope() {
    if (openTimerId !== null) {
      global.clearTimeout(openTimerId);
      openTimerId = null;
    }
    opening = false;

    var doc = global.document;
    if (!doc) return;

    var envEl = doc.getElementById('tet-envelope-el');
    var envMount = doc.getElementById('envelope-mount');
    var sceneEnv = doc.getElementById('scene-envelope');

    if (envEl) {
      envEl.classList.remove('is-opening', 'is-opened');
    }
    if (envMount) {
      envMount.classList.remove('is-opening');
      envMount.removeAttribute('aria-busy');
    }
    if (sceneEnv) {
      sceneEnv.classList.remove('is-envelope-opening');
    }
  }

  function startPlaqueCycle() {
    if (!initialized) {
      init();
    }
    if (plaqueFlippers.length === 0) {
      mountDiamondPlaques();
    }
    if (plaqueIntervalId !== null) {
      return;
    }

    plaqueIntervalId = global.setInterval(advancePlaqueSet, PLAQUE_CYCLE_MS);
  }

  function stopPlaqueCycle() {
    if (plaqueIntervalId !== null) {
      global.clearInterval(plaqueIntervalId);
      plaqueIntervalId = null;
    }
    clearPlaqueStepTimers();
    resetPlaqueClasses();
  }

  function isOpening() {
    return Boolean(opening);
  }

  // Register public module cleanly on window.Tet2027.FestiveStage
  Tet.FestiveStage = {
    init: init,
    openEnvelope: openEnvelope,
    resetEnvelope: resetEnvelope,
    startPlaqueCycle: startPlaqueCycle,
    stopPlaqueCycle: stopPlaqueCycle,
    isOpening: isOpening
  };
})(window);
