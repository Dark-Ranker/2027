/**
 * Xuân Đinh Mùi 2027 — Combined Typewriter Greeting Letter Modal
 * Module: window.Tet2027.LetterModal
 * Fuses Imperial Crimson-Gold Header Banner (Video 2) with
 * Serene Cream Parchment Typewriter Card (Video 1)
 * Zero external images — 100% inline SVG + Universal Wishes for Everyone
 */
(function (global) {
  'use strict';

  var Tet = (global.Tet2027 = global.Tet2027 || {});

  var initialized = false;
  var modalOpen = false;
  var currentWishIndex = 0;

  var modalEl = null;
  var backdropEl = null;
  var cardEl = null;
  var headerDecorEl = null;
  var closeXBtn = null;
  var bodyEmblemEl = null;
  var headingEl = null;
  var tabsEl = null;
  var textBoxEl = null;
  var typewriterEl = null;
  var typedSpanEl = null;
  var caretEl = null;
  var signatureEl = null;
  var replayBtn = null;
  var closeBtn = null;

  var typingTimerId = null;
  var closeHideTimerId = null;
  var typingSessionId = 0;
  var isTyping = false;
  var activeFullText = '';
  var lastFocusedEl = null;

  var BASE_CHAR_DELAY = 26;

  /* ------------------------------------------------------------------------
     Pure Inline SVG Art — Video 2 Imperial Crimson-Gold Header Banner
     Contains: wave pattern, swaying red lantern, stacked green bánh chưng,
     center ornate golden circular seal ("Chúc Mừng Năm Mới · 2027 · XUÂN ĐINH MÙI"),
     and festive apricot/peach blossoms + golden coin flourish.
     ------------------------------------------------------------------------ */
  function buildHeaderBannerSvg() {
    return (
      '<svg class="letter-header-svg" viewBox="0 0 560 156" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Biểu trưng Chúc Mừng Năm Mới 2027 Xuân Đinh Mùi">' +
      '  <defs>' +
      '    <pattern id="letterWavePat" width="44" height="24" patternUnits="userSpaceOnUse">' +
      '      <path d="M0 24 A22 22 0 0 1 44 24 M6 24 A16 16 0 0 1 38 24 M12 24 A10 10 0 0 1 32 24" fill="none" stroke="#ffe28a" stroke-opacity="0.12" stroke-width="1"/>' +
      '      <path d="M-22 12 A22 22 0 0 1 22 12 M22 12 A22 22 0 0 1 66 12" fill="none" stroke="#ffe28a" stroke-opacity="0.09" stroke-width="0.9"/>' +
      '    </pattern>' +
      '    <linearGradient id="letterGoldBright" x1="0" y1="0" x2="0" y2="1">' +
      '      <stop offset="0%" stop-color="#fff8d6"/>' +
      '      <stop offset="42%" stop-color="#ffe28a"/>' +
      '      <stop offset="78%" stop-color="#e5aa3d"/>' +
      '      <stop offset="100%" stop-color="#b57a1c"/>' +
      '    </linearGradient>' +
      '    <linearGradient id="letterSealFill" x1="0" y1="0" x2="1" y2="1">' +
      '      <stop offset="0%" stop-color="#a8131d"/>' +
      '      <stop offset="52%" stop-color="#7c0a11"/>' +
      '      <stop offset="100%" stop-color="#520408"/>' +
      '    </linearGradient>' +
      '    <radialGradient id="letterCenterGlow" cx="50%" cy="50%" r="50%">' +
      '      <stop offset="0%" stop-color="#ffe28a" stop-opacity="0.34"/>' +
      '      <stop offset="60%" stop-color="#db3036" stop-opacity="0.16"/>' +
      '      <stop offset="100%" stop-color="#5c070c" stop-opacity="0"/>' +
      '    </radialGradient>' +
      '    <linearGradient id="letterLanternGrad" x1="0" y1="0" x2="1" y2="0">' +
      '      <stop offset="0%" stop-color="#a31018"/>' +
      '      <stop offset="45%" stop-color="#ef3a3a"/>' +
      '      <stop offset="100%" stop-color="#8c0d14"/>' +
      '    </linearGradient>' +
      '    <linearGradient id="letterLeafGrad" x1="0" y1="0" x2="1" y2="1">' +
      '      <stop offset="0%" stop-color="#3c8659"/>' +
      '      <stop offset="100%" stop-color="#1f5134"/>' +
      '    </linearGradient>' +
      '    <path id="letterSealTopArc" d="M 239 78 A 41 41 0 1 1 321 78" fill="none"/>' +
      '  </defs>' +

      // Subtle traditional wave pattern & golden spotlight
      '  <rect width="560" height="156" fill="url(#letterWavePat)"/>' +
      '  <circle cx="280" cy="78" r="102" fill="url(#letterCenterGlow)"/>' +

      // Delicate upper festive gold garlands
      '  <path d="M 18 14 Q 140 34 212 18 M 348 18 Q 420 34 510 16" fill="none" stroke="#ffe28a" stroke-opacity="0.28" stroke-width="1" stroke-dasharray="3 4"/>' +

      // Top-left swaying miniature red lantern (x=76)
      '  <g class="letter-lantern-group">' +
      '    <line x1="76" y1="0" x2="76" y2="23" stroke="url(#letterGoldBright)" stroke-width="1.8"/>' +
      '    <circle cx="76" cy="21" r="2.6" fill="#ffe28a"/>' +
      '    <rect x="65" y="23" width="22" height="5" rx="2" fill="url(#letterGoldBright)"/>' +
      '    <ellipse cx="76" cy="49" rx="21" ry="23" fill="url(#letterLanternGrad)" stroke="#f3c15b" stroke-width="1.2"/>' +
      '    <path d="M 76 26 C 65 36, 65 62, 76 72 M 76 26 C 87 36, 87 62, 76 72" fill="none" stroke="#ffe28a" stroke-opacity="0.55" stroke-width="1"/>' +
      '    <polygon points="76,41 83,49 76,57 69,49" fill="#ffe28a" fill-opacity="0.88" stroke="#8f1119" stroke-width="0.8"/>' +
      '    <rect x="67" y="70" width="18" height="4.5" rx="1.8" fill="url(#letterGoldBright)"/>' +
      '    <line x1="76" y1="74.5" x2="76" y2="96" stroke="#f3c15b" stroke-width="1.6"/>' +
      '    <line x1="72.5" y1="76" x2="71" y2="93" stroke="#ff5a6e" stroke-width="1.3"/>' +
      '    <line x1="79.5" y1="76" x2="81" y2="93" stroke="#ff5a6e" stroke-width="1.3"/>' +
      '    <circle cx="76" cy="80" r="2.5" fill="#ffe28a"/>' +
      '  </g>' +

      // Left-flanking stacked traditional green Bánh Chưng & blossoms (x=122..188)
      '  <g transform="translate(124, 96)">' +
      '    <g transform="translate(22, 4) rotate(-8)">' +
      '      <rect x="0" y="0" width="32" height="32" rx="4" fill="#1e4b31" stroke="#5aa173" stroke-width="1"/>' +
      '      <line x1="11" y1="0" x2="11" y2="32" stroke="#f3c15b" stroke-width="1.4" stroke-opacity="0.85"/>' +
      '      <line x1="21" y1="0" x2="21" y2="32" stroke="#f3c15b" stroke-width="1.4" stroke-opacity="0.85"/>' +
      '      <line x1="0" y1="11" x2="32" y2="11" stroke="#f3c15b" stroke-width="1.4" stroke-opacity="0.85"/>' +
      '      <line x1="0" y1="21" x2="32" y2="21" stroke="#f3c15b" stroke-width="1.4" stroke-opacity="0.85"/>' +
      '    </g>' +
      '    <g transform="translate(0, 11) rotate(5)">' +
      '      <rect x="0" y="0" width="34" height="34" rx="4.5" fill="url(#letterLeafGrad)" stroke="#7ac091" stroke-width="1.1"/>' +
      '      <line x1="11.5" y1="0" x2="11.5" y2="34" stroke="#ffe28a" stroke-width="1.6"/>' +
      '      <line x1="22.5" y1="0" x2="22.5" y2="34" stroke="#ffe28a" stroke-width="1.6"/>' +
      '      <line x1="0" y1="11.5" x2="34" y2="11.5" stroke="#ffe28a" stroke-width="1.6"/>' +
      '      <line x1="0" y1="22.5" x2="34" y2="22.5" stroke="#ffe28a" stroke-width="1.6"/>' +
      '      <rect x="11.5" y="11.5" width="11" height="11" fill="#c51f29" fill-opacity="0.86" rx="1"/>' +
      '      <circle cx="17" cy="17" r="2.2" fill="#ffe28a"/>' +
      '    </g>' +
      // Small yellow hoa mai & pink hoa đào beside bánh chưng
      '    <g transform="translate(56, 32)">' +
      '      <circle cx="0" cy="-5" r="3.4" fill="#ffd24c"/>' +
      '      <circle cx="4.8" cy="-1.5" r="3.4" fill="#ffd24c"/>' +
      '      <circle cx="3" cy="4.2" r="3.4" fill="#ffd24c"/>' +
      '      <circle cx="-3" cy="4.2" r="3.4" fill="#ffd24c"/>' +
      '      <circle cx="-4.8" cy="-1.5" r="3.4" fill="#ffd24c"/>' +
      '      <circle cx="0" cy="0" r="2" fill="#c51f29"/>' +
      '    </g>' +
      '    <g transform="translate(-10, 38) scale(0.82)">' +
      '      <circle cx="0" cy="-5" r="3.6" fill="#ffb3c6"/>' +
      '      <circle cx="4.8" cy="-1.5" r="3.6" fill="#ffb3c6"/>' +
      '      <circle cx="3" cy="4.2" r="3.6" fill="#ffb3c6"/>' +
      '      <circle cx="-3" cy="4.2" r="3.6" fill="#ffb3c6"/>' +
      '      <circle cx="-4.8" cy="-1.5" r="3.6" fill="#ffb3c6"/>' +
      '      <circle cx="0" cy="0" r="2" fill="#ffe28a"/>' +
      '    </g>' +
      '  </g>' +

      // Center Ornate Circular Golden Seal (cx=280, cy=78)
      '  <g>' +
      '    <g class="letter-seal-halo">' +
      '      <circle cx="280" cy="78" r="65" fill="none" stroke="#ffe28a" stroke-opacity="0.45" stroke-width="1.2" stroke-dasharray="3 5"/>' +
      '      <circle cx="280" cy="13" r="2.2" fill="#ffe28a"/>' +
      '      <circle cx="345" cy="78" r="2.2" fill="#ffe28a"/>' +
      '      <circle cx="280" cy="143" r="2.2" fill="#ffe28a"/>' +
      '      <circle cx="215" cy="78" r="2.2" fill="#ffe28a"/>' +
      '      <circle cx="326" cy="32" r="1.7" fill="#fff4cc"/>' +
      '      <circle cx="326" cy="124" r="1.7" fill="#fff4cc"/>' +
      '      <circle cx="234" cy="32" r="1.7" fill="#fff4cc"/>' +
      '      <circle cx="234" cy="124" r="1.7" fill="#fff4cc"/>' +
      '    </g>' +
      '    <circle cx="280" cy="78" r="59" fill="url(#letterSealFill)" stroke="url(#letterGoldBright)" stroke-width="2.8"/>' +
      '    <circle cx="280" cy="78" r="53.5" fill="none" stroke="#ffe28a" stroke-opacity="0.7" stroke-width="1"/>' +
      '    <circle cx="280" cy="78" r="49.5" fill="none" stroke="#f3c15b" stroke-opacity="0.35" stroke-width="0.8" stroke-dasharray="2 3"/>' +
      '    <text font-family="Be Vietnam Pro, sans-serif" font-size="8.4" font-weight="700" fill="#fff4cc" letter-spacing="1.45">' +
      '      <textPath href="#letterSealTopArc" startOffset="50%" text-anchor="middle">CHÚC MỪNG NĂM MỚI</textPath>' +
      '    </text>' +
      '    <text x="280" y="88" text-anchor="middle" font-family="Playfair Display, Georgia, serif" font-size="33" font-weight="800" letter-spacing="1.5" fill="url(#letterGoldBright)">2027</text>' +
      '    <line x1="244" y1="96" x2="316" y2="96" stroke="#ffe28a" stroke-opacity="0.52" stroke-width="0.9"/>' +
      '    <text x="280" y="110" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="8.2" font-weight="700" letter-spacing="1.6" fill="#ffe28a">XUÂN ĐINH MÙI</text>' +
      '    <circle cx="237" cy="79" r="1.8" fill="#ffe28a"/>' +
      '    <circle cx="323" cy="79" r="1.8" fill="#ffe28a"/>' +
      '  </g>' +

      // Right-flanking spring blossom sprig, lucky coin & floral gold-crimson motif
      '  <g transform="translate(362, 24)">' +
      // Flowing apricot/peach branch from top-right down toward seal
      '    <path d="M 134 26 C 102 36, 82 64, 44 82 C 26 90, 14 96, 6 106" fill="none" stroke="#d89b32" stroke-width="2.4" stroke-linecap="round"/>' +
      '    <path d="M 88 54 C 76 42, 66 36, 52 34" fill="none" stroke="#d89b32" stroke-width="1.6" stroke-linecap="round"/>' +
      '    <path d="M 52 78 C 66 90, 82 96, 100 98" fill="none" stroke="#d89b32" stroke-width="1.5" stroke-linecap="round"/>' +
      // Jade spring leaves
      '    <ellipse cx="69" cy="43" rx="6" ry="2.6" transform="rotate(-32 69 43)" fill="#3b8457"/>' +
      '    <ellipse cx="32" cy="87" rx="5.5" ry="2.4" transform="rotate(24 32 87)" fill="#3b8457"/>' +
      '    <ellipse cx="86" cy="95" rx="6" ry="2.5" transform="rotate(12 86 95)" fill="#3b8457"/>' +
      // Lucky antique gold coin hanging gently
      '    <line x1="94" y1="62" x2="94" y2="83" stroke="#ffe28a" stroke-width="1.2"/>' +
      '    <circle cx="94" cy="95" r="12" fill="url(#letterGoldBright)" stroke="#8f1119" stroke-width="1.2"/>' +
      '    <circle cx="94" cy="95" r="9" fill="none" stroke="#8f1119" stroke-opacity="0.5" stroke-width="0.9"/>' +
      '    <rect x="90.2" y="91.2" width="7.6" height="7.6" fill="#7c0a11"/>' +
      // Golden Hoa Mai cluster
      '    <g transform="translate(52, 34)">' +
      '      <circle cx="0" cy="-6" r="4.2" fill="#ffd24c"/>' +
      '      <circle cx="5.7" cy="-1.9" r="4.2" fill="#ffd24c"/>' +
      '      <circle cx="3.5" cy="5" r="4.2" fill="#ffd24c"/>' +
      '      <circle cx="-3.5" cy="5" r="4.2" fill="#ffd24c"/>' +
      '      <circle cx="-5.7" cy="-1.9" r="4.2" fill="#ffd24c"/>' +
      '      <circle cx="0" cy="0" r="2.2" fill="#b92821"/>' +
      '    </g>' +
      // Pink Hoa Đào blossom
      '    <g transform="translate(26, 94) scale(1.06)">' +
      '      <circle cx="0" cy="-5.6" r="4.1" fill="#ffb3c6"/>' +
      '      <circle cx="5.3" cy="-1.7" r="4.1" fill="#ffb3c6"/>' +
      '      <circle cx="3.3" cy="4.6" r="4.1" fill="#ffb3c6"/>' +
      '      <circle cx="-3.3" cy="4.6" r="4.1" fill="#ffb3c6"/>' +
      '      <circle cx="-5.3" cy="-1.7" r="4.1" fill="#ffb3c6"/>' +
      '      <circle cx="0" cy="0" r="2.2" fill="#ffe28a"/>' +
      '    </g>' +
      // Second smaller gold-crimson blossom near top-right floral motif (clear of close-x)
      '    <g transform="translate(106, 40) scale(0.86)">' +
      '      <circle cx="0" cy="-5.6" r="4" fill="#ffe28a"/>' +
      '      <circle cx="5.3" cy="-1.7" r="4" fill="#ffe28a"/>' +
      '      <circle cx="3.3" cy="4.6" r="4" fill="#ffe28a"/>' +
      '      <circle cx="-3.3" cy="4.6" r="4" fill="#ffe28a"/>' +
      '      <circle cx="-5.3" cy="-1.7" r="4" fill="#ffe28a"/>' +
      '      <circle cx="0" cy="0" r="2.2" fill="#c51f29"/>' +
      '    </g>' +
      '  </g>' +

      // Twinkling four-point golden sparkles
      '  <path class="letter-sparkle-twinkle" d="M 184 32 L 186 38 L 192 40 L 186 42 L 184 48 L 182 42 L 176 40 L 182 38 Z" fill="#fff4cc"/>' +
      '  <path class="letter-sparkle-twinkle letter-sparkle-twinkle--delay" d="M 378 24 L 379.5 29 L 384.5 30.5 L 379.5 32 L 378 37 L 376.5 32 L 371.5 30.5 L 376.5 29 Z" fill="#ffe28a"/>' +
      '  <path class="letter-sparkle-twinkle letter-sparkle-twinkle--delay" d="M 196 122 L 197.4 126 L 201.4 127.4 L 197.4 128.8 L 196 132.8 L 194.6 128.8 L 190.6 127.4 L 194.6 126 Z" fill="#ffe28a"/>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     Pure Inline SVG Art — Video 1 Swallow + Cute Golden Đinh Mùi Goat Crest
     ------------------------------------------------------------------------ */
  function buildBodyEmblemSvg() {
    return (
      '<svg class="letter-emblem-svg" viewBox="0 0 280 54" role="img" aria-label="Chim én mùa xuân và linh vật Dê Vàng Đinh Mùi 2027">' +
      '  <defs>' +
      '    <linearGradient id="goatGoldRing" x1="0" y1="0" x2="1" y2="1">' +
      '      <stop offset="0%" stop-color="#fff1b8"/>' +
      '      <stop offset="50%" stop-color="#f3c15b"/>' +
      '      <stop offset="100%" stop-color="#c98722"/>' +
      '    </linearGradient>' +
      '    <linearGradient id="goatHornGrad" x1="0" y1="0" x2="0" y2="1">' +
      '      <stop offset="0%" stop-color="#e5a336"/>' +
      '      <stop offset="100%" stop-color="#a86814"/>' +
      '    </linearGradient>' +
      '  </defs>' +

      // Decorative crimson-gold flanking hairlines
      '  <path d="M 18 28 Q 62 28 106 28" stroke="#c6392c" stroke-opacity="0.24" stroke-width="1" fill="none"/>' +
      '  <path d="M 174 28 Q 218 28 262 28" stroke="#c6392c" stroke-opacity="0.24" stroke-width="1" fill="none"/>' +

      // Left: Graceful Flying Spring Swallow (Chim én) + tiny drifting petals
      '  <g class="letter-swallow-glide" transform="translate(56, 25)">' +
      '    <path d="M -20 6 C -10 1, -4 -1, 4 -3 C 10 -5, 16 -4, 21 -2 C 14 2, 7 5, -2 5 C -7 8, -14 11, -21 12 C -16 9, -14 7, -11 6 C -15 6, -18 6, -20 6 Z" fill="#2c2422"/>' +
      '    <path d="M 0 -2 C -4 -10, -10 -15, -16 -17 C -7 -13, -1 -8, 6 -4 Z" fill="#3a2e2a"/>' +
      '    <path d="M 3 -2 C 8 -10, 15 -14, 22 -14 C 15 -10, 10 -6, 8 -2 Z" fill="#261f1d"/>' +
      '    <path d="M 6 -2 C 10 -1, 13 0, 15 1 C 12 2, 9 2, 6 1 Z" fill="#c6392c"/>' +
      '    <circle cx="15.5" cy="-2.2" r="0.9" fill="#fdf7ea"/>' +
      '  </g>' +
      '  <ellipse cx="26" cy="20" rx="3.2" ry="1.8" transform="rotate(-24 26 20)" fill="#f4998e"/>' +
      '  <ellipse cx="89" cy="18" rx="2.6" ry="1.5" transform="rotate(18 89 18)" fill="#f4998e"/>' +

      // Center: Cute Golden Đinh Mùi Goat Medallion (cx=140, cy=27)
      '  <g transform="translate(140, 27)">' +
      '    <circle cx="0" cy="0" r="23.5" fill="#fffaf0" stroke="url(#goatGoldRing)" stroke-width="2.4"/>' +
      '    <circle cx="0" cy="0" r="19.5" fill="#fdf2d6" stroke="#c6392c" stroke-opacity="0.34" stroke-width="1"/>' +
      // Curved twin golden horns
      '    <path d="M -6 -8 C -10 -16, -16 -15, -14 -9 C -13 -11, -10 -11, -8 -6 Z" fill="url(#goatHornGrad)"/>' +
      '    <path d="M 6 -8 C 10 -16, 16 -15, 14 -9 C 13 -11, 10 -11, 8 -6 Z" fill="url(#goatHornGrad)"/>' +
      // Cute side ears
      '    <ellipse cx="-12.5" cy="-2.5" rx="4.2" ry="2.2" transform="rotate(-24 -12.5 -2.5)" fill="#f7e3b7" stroke="#c98722" stroke-width="0.9"/>' +
      '    <ellipse cx="12.5" cy="-2.5" rx="4.2" ry="2.2" transform="rotate(24 12.5 -2.5)" fill="#f7e3b7" stroke="#c98722" stroke-width="0.9"/>' +
      // Soft cream-gold goat face & fluffy forehead curl
      '    <path d="M -10 -3 C -10 -10, -4 -12.5, 0 -12.5 C 4 -12.5, 10 -10, 10 -3 C 10 5, 6 11, 0 11.5 C -6 11, -10 5, -10 -3 Z" fill="#fff9eb" stroke="#c98722" stroke-width="1.15"/>' +
      '    <path d="M -4 -10 C -2 -13.5, 2 -13.5, 4 -10 C 2 -11, -2 -11, -4 -10 Z" fill="#f3c15b"/>' +
      // Friendly smiling eyes & rosy cheeks
      '    <path d="M -5.8 -1.8 Q -3.8 -3.8 -1.8 -1.8" fill="none" stroke="#47281d" stroke-width="1.35" stroke-linecap="round"/>' +
      '    <path d="M 1.8 -1.8 Q 3.8 -3.8 5.8 -1.8" fill="none" stroke="#47281d" stroke-width="1.35" stroke-linecap="round"/>' +
      '    <circle cx="-6.4" cy="1.8" r="2.1" fill="#f4998e" fill-opacity="0.62"/>' +
      '    <circle cx="6.4" cy="1.8" r="2.1" fill="#f4998e" fill-opacity="0.62"/>' +
      // Cute nose, warm smile & tiny beard tuft
      '    <path d="M -1.5 2.4 L 0 3.9 L 1.5 2.4" fill="none" stroke="#a64b3b" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>' +
      '    <path d="M -2.6 5.6 Q 0 7.6 2.6 5.6" fill="none" stroke="#6e3628" stroke-width="1.1" stroke-linecap="round"/>' +
      '    <path d="M -2.5 11 L 0 14.2 L 2.5 11" fill="#f7e3b7" stroke="#c98722" stroke-width="0.9" stroke-linejoin="round"/>' +
      // Festive vermilion collar & gold bell
      '    <path d="M -7 10.6 Q 0 13.8 7 10.6" fill="none" stroke="#c6392c" stroke-width="2.4" stroke-linecap="round"/>' +
      '    <circle cx="0" cy="13.5" r="2.1" fill="#ffd24c" stroke="#b57a1c" stroke-width="0.7"/>' +
      '  </g>' +

      // Right: Delicate Peach Blossom Sprig (Cành hoa đào)
      '  <g transform="translate(194, 14)">' +
      '    <path d="M 62 20 C 44 17, 28 15, 8 10" fill="none" stroke="#7c4738" stroke-width="1.7" stroke-linecap="round"/>' +
      '    <path d="M 38 16 C 32 9, 26 6, 18 5" fill="none" stroke="#7c4738" stroke-width="1.2" stroke-linecap="round"/>' +
      '    <ellipse cx="48" cy="12" rx="4.8" ry="2.1" transform="rotate(-22 48 12)" fill="#4d8b63"/>' +
      '    <ellipse cx="26" cy="21" rx="4.2" ry="1.9" transform="rotate(18 26 21)" fill="#4d8b63"/>' +
      '    <g transform="translate(15, 9)">' +
      '      <circle cx="0" cy="-4.2" r="3.1" fill="#f28379"/>' +
      '      <circle cx="4" cy="-1.3" r="3.1" fill="#f28379"/>' +
      '      <circle cx="2.5" cy="3.4" r="3.1" fill="#f28379"/>' +
      '      <circle cx="-2.5" cy="3.4" r="3.1" fill="#f28379"/>' +
      '      <circle cx="-4" cy="-1.3" r="3.1" fill="#f28379"/>' +
      '      <circle cx="0" cy="0" r="1.6" fill="#ffd24c"/>' +
      '    </g>' +
      '    <g transform="translate(36, 16) scale(0.84)">' +
      '      <circle cx="0" cy="-4.2" r="3.1" fill="#f8b3a8"/>' +
      '      <circle cx="4" cy="-1.3" r="3.1" fill="#f8b3a8"/>' +
      '      <circle cx="2.5" cy="3.4" r="3.1" fill="#f8b3a8"/>' +
      '      <circle cx="-2.5" cy="3.4" r="3.1" fill="#f8b3a8"/>' +
      '      <circle cx="-4" cy="-1.3" r="3.1" fill="#f8b3a8"/>' +
      '      <circle cx="0" cy="0" r="1.6" fill="#c6392c"/>' +
      '    </g>' +
      '    <circle cx="56" cy="18" r="2.7" fill="#ee6f5d"/>' +
      '  </g>' +
      '</svg>'
    );
  }

  function buildReplayIconSvg() {
    return (
      '<svg class="letter-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '  <path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path>' +
      '  <polyline points="3 3 3 8 8 8"></polyline>' +
      '</svg>'
    );
  }

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function getWishes() {
    if (Array.isArray(Tet.WISHES) && Tet.WISHES.length > 0) {
      return Tet.WISHES;
    }
    return [
      {
        id: 'binh-an',
        label: 'Bình An & Dịu Dàng',
        heading: 'Gửi Tất Cả Mọi Người!',
        text: 'Kính chúc toàn thể mọi người, mọi gia đình một năm mới Xuân Đinh Mùi 2027 dồi dào sức khỏe, bình an, an khang thịnh vượng và tràn ngập niềm vui!',
        signature: 'Thân chúc từ trái tim · Xuân Đinh Mùi 2027'
      }
    ];
  }

  function playUiChime() {
    if (Tet.Audio && typeof Tet.Audio.playChime === 'function') {
      Tet.Audio.playChime();
    }
  }

  function isReducedMotion() {
    return typeof Tet.prefersReducedMotion === 'function' && Tet.prefersReducedMotion();
  }

  function ensureTypewriterNodes() {
    if (!typewriterEl) return;
    if (!typedSpanEl || !caretEl || !typewriterEl.contains(typedSpanEl)) {
      typewriterEl.textContent = '';
      typedSpanEl = global.document.createElement('span');
      typedSpanEl.className = 'letter-typed-content';
      caretEl = global.document.createElement('span');
      caretEl.className = 'letter-caret is-hidden';
      caretEl.setAttribute('aria-hidden', 'true');
      typewriterEl.appendChild(typedSpanEl);
      typewriterEl.appendChild(caretEl);
    }
  }

  /* ------------------------------------------------------------------------
     Typewriter Engine (Session-Guarded — Zero Garbled / Overlapping Text)
     ------------------------------------------------------------------------ */
  function cancelTypewriter() {
    typingSessionId += 1;
    if (typingTimerId !== null) {
      global.clearTimeout(typingTimerId);
      typingTimerId = null;
    }
    isTyping = false;
  }

  function finishTyping(fullText, signatureText) {
    ensureTypewriterNodes();
    isTyping = false;
    typingTimerId = null;
    if (typedSpanEl) {
      typedSpanEl.textContent = fullText;
    }
    if (caretEl) {
      caretEl.classList.add('is-hidden');
    }
    if (signatureEl) {
      signatureEl.textContent = signatureText || '';
      signatureEl.classList.add('is-visible');
    }
  }

  function computeCharDelay(ch) {
    if (ch === '\n') return BASE_CHAR_DELAY + 135;
    if (ch === '.' || ch === '!' || ch === '?') return BASE_CHAR_DELAY + 195;
    if (ch === ',' || ch === ';' || ch === ':') return BASE_CHAR_DELAY + 105;
    return BASE_CHAR_DELAY;
  }

  function startTypewriterForWish(wish) {
    cancelTypewriter();
    ensureTypewriterNodes();

    var text = wish && typeof wish.text === 'string'
      ? wish.text
      : (wish && Array.isArray(wish.paragraphs) ? wish.paragraphs.join('\n\n') : '');
    var sig = (wish && wish.signature) || 'Thân chúc từ trái tim · Xuân Đinh Mùi 2027';

    activeFullText = text;

    if (headingEl) {
      headingEl.textContent = (wish && wish.heading) || 'Gửi Tất Cả Mọi Người!';
    }
    if (signatureEl) {
      signatureEl.classList.remove('is-visible');
      signatureEl.textContent = sig;
    }

    // Immediate clean reveal if reduced motion is enabled
    if (isReducedMotion()) {
      finishTyping(text, sig);
      return;
    }

    var chars = Array.from(text);
    var cursor = 0;
    var session = typingSessionId;
    var rendered = '';

    isTyping = true;
    if (typedSpanEl) {
      typedSpanEl.textContent = '';
    }
    if (caretEl) {
      caretEl.classList.remove('is-hidden');
    }

    function step() {
      if (session !== typingSessionId) return;

      if (cursor >= chars.length) {
        finishTyping(text, sig);
        return;
      }

      var ch = chars[cursor];
      rendered += ch;
      cursor += 1;

      if (typedSpanEl) {
        typedSpanEl.textContent = rendered;
      }

      if (cursor >= chars.length) {
        typingTimerId = global.setTimeout(function () {
          if (session !== typingSessionId) return;
          finishTyping(text, sig);
        }, 160);
        return;
      }

      typingTimerId = global.setTimeout(step, computeCharDelay(ch));
    }

    typingTimerId = global.setTimeout(step, 90);
  }

  function revealImmediately() {
    if (!isTyping) return;
    var wishes = getWishes();
    var wish = wishes[currentWishIndex] || wishes[0];
    cancelTypewriter();
    finishTyping(activeFullText || wish.text, wish.signature);
  }

  /* ------------------------------------------------------------------------
     Wish Tabs Rendering & Sync
     ------------------------------------------------------------------------ */
  function renderWishTabs() {
    if (!tabsEl) return;
    var wishes = getWishes();
    tabsEl.innerHTML = '';

    for (var i = 0; i < wishes.length; i++) {
      var wish = wishes[i];
      var btn = global.document.createElement('button');
      btn.type = 'button';
      btn.className = 'letter-wish-tab';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('data-wish-index', String(i));
      btn.setAttribute('aria-selected', i === currentWishIndex ? 'true' : 'false');
      btn.setAttribute('tabindex', i === currentWishIndex ? '0' : '-1');
      btn.textContent = wish.label || wish.title || ('Lời chúc ' + (i + 1));

      if (i === currentWishIndex) {
        btn.classList.add('is-active');
      }

      tabsEl.appendChild(btn);
    }
  }

  function syncTabSelection(index) {
    if (!tabsEl) return;
    var buttons = tabsEl.querySelectorAll('.letter-wish-tab');
    for (var i = 0; i < buttons.length; i++) {
      var isSelected = i === index;
      buttons[i].classList.toggle('is-active', isSelected);
      buttons[i].setAttribute('aria-selected', isSelected ? 'true' : 'false');
      buttons[i].setAttribute('tabindex', isSelected ? '0' : '-1');
    }
  }

  /* ------------------------------------------------------------------------
     Event Handlers
     ------------------------------------------------------------------------ */
  function handleTabsClick(e) {
    var target = e.target && e.target.closest ? e.target.closest('.letter-wish-tab') : null;
    if (!target) return;
    var idx = Number(target.getAttribute('data-wish-index'));
    if (!isNaN(idx)) {
      playUiChime();
      selectWish(idx);
    }
  }

  function handleTabsKeydown(e) {
    if (!tabsEl) return;
    var wishes = getWishes();
    var total = wishes.length;
    if (total <= 1) return;

    var nextIdx = null;
    if (e.key === 'ArrowRight') {
      nextIdx = (currentWishIndex + 1) % total;
    } else if (e.key === 'ArrowLeft') {
      nextIdx = (currentWishIndex - 1 + total) % total;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = total - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      playUiChime();
      selectWish(nextIdx);
      var activeBtn = tabsEl.querySelector('[data-wish-index="' + nextIdx + '"]');
      if (activeBtn && typeof activeBtn.focus === 'function') {
        activeBtn.focus();
      }
    }
  }

  function handleDocumentKeydown(e) {
    if (!modalOpen) return;
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      close();
    }
  }

  /* ------------------------------------------------------------------------
     Public API
     ------------------------------------------------------------------------ */
  function selectWish(index) {
    if (!initialized) {
      init();
    }
    var wishes = getWishes();
    var total = wishes.length;
    var safeIndex = ((Number(index) || 0) % total + total) % total;
    currentWishIndex = safeIndex;

    if (typeof Tet.setActiveWish === 'function') {
      Tet.setActiveWish(safeIndex);
    } else if (Tet.state) {
      Tet.state.activeWishIndex = safeIndex;
    }

    syncTabSelection(safeIndex);
    startTypewriterForWish(wishes[safeIndex]);
    return wishes[safeIndex];
  }

  function replay() {
    if (!initialized) {
      init();
    }
    var wishes = getWishes();
    var wish = wishes[currentWishIndex] || wishes[0];
    startTypewriterForWish(wish);
  }

  function open(wishIndex) {
    if (!initialized) {
      init();
    }
    if (!modalEl) return;

    if (closeHideTimerId !== null) {
      global.clearTimeout(closeHideTimerId);
      closeHideTimerId = null;
    }

    var doc = global.document;
    if (!modalOpen && doc && doc.activeElement && !modalEl.contains(doc.activeElement)) {
      lastFocusedEl = doc.activeElement;
    }

    var targetIndex =
      typeof wishIndex === 'number' && !isNaN(wishIndex)
        ? wishIndex
        : (Tet.state && typeof Tet.state.activeWishIndex === 'number' ? Tet.state.activeWishIndex : currentWishIndex);

    modalOpen = true;
    modalEl.hidden = false;

    selectWish(targetIndex);

    if (typeof Tet.setLetterOpen === 'function') {
      Tet.setLetterOpen(true);
    }

    playUiChime();

    global.requestAnimationFrame(function () {
      if (!modalOpen || !modalEl) return;
      modalEl.classList.add('is-open');
      if (cardEl && typeof cardEl.focus === 'function') {
        cardEl.focus({ preventScroll: true });
      }
    });
  }

  function close() {
    if (!modalOpen || !modalEl) return;

    modalOpen = false;
    cancelTypewriter();
    modalEl.classList.remove('is-open');

    if (typeof Tet.setLetterOpen === 'function') {
      Tet.setLetterOpen(false);
    }

    var hideDelay = isReducedMotion() ? 20 : 320;
    if (closeHideTimerId !== null) {
      global.clearTimeout(closeHideTimerId);
    }
    closeHideTimerId = global.setTimeout(function () {
      closeHideTimerId = null;
      if (!modalOpen && modalEl) {
        modalEl.hidden = true;
      }
    }, hideDelay);

    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function' && global.document.contains(lastFocusedEl)) {
      try {
        lastFocusedEl.focus({ preventScroll: true });
      } catch (_err) {
        lastFocusedEl.focus();
      }
    }
    lastFocusedEl = null;
  }

  function isOpen() {
    return modalOpen;
  }

  function init() {
    if (initialized) return api;
    var doc = global.document;
    if (!doc) return api;

    modalEl = doc.getElementById('letter-modal');
    if (!modalEl) return api;

    backdropEl = doc.getElementById('letter-modal-backdrop');
    cardEl = doc.getElementById('letter-card');
    headerDecorEl = doc.getElementById('letter-header-decor');
    closeXBtn = doc.getElementById('letter-close-x');
    bodyEmblemEl = doc.getElementById('letter-body-emblem');
    headingEl = doc.getElementById('letter-modal-heading');
    tabsEl = doc.getElementById('letter-wish-tabs');
    textBoxEl = modalEl.querySelector('.letter-text-box');
    typewriterEl = doc.getElementById('letter-typewriter-text');
    signatureEl = doc.getElementById('letter-signature');
    replayBtn = doc.getElementById('btn-letter-replay');
    closeBtn = doc.getElementById('btn-letter-close');

    initialized = true;

    if (Tet.state && typeof Tet.state.activeWishIndex === 'number') {
      currentWishIndex = Tet.state.activeWishIndex;
    }

    if (cardEl && !cardEl.hasAttribute('tabindex')) {
      cardEl.setAttribute('tabindex', '-1');
    }

    // Inject pure inline SVG decorations (zero bitmap images)
    if (headerDecorEl) {
      headerDecorEl.innerHTML = buildHeaderBannerSvg();
    }
    if (bodyEmblemEl) {
      bodyEmblemEl.innerHTML = buildBodyEmblemSvg();
    }

    // Enrich Replay button with delicate inline SVG icon while keeping label
    if (replayBtn) {
      replayBtn.innerHTML = buildReplayIconSvg() + '<span>Đọc lại</span>';
    }

    // Render 3 universal wish tabs from window.Tet2027.WISHES
    renderWishTabs();
    ensureTypewriterNodes();

    if (textBoxEl) {
      textBoxEl.setAttribute('title', 'Chạm để hiện trọn lời chúc');
      textBoxEl.addEventListener('click', function () {
        if (isTyping) {
          revealImmediately();
        }
      });
    }

    if (tabsEl) {
      tabsEl.addEventListener('click', handleTabsClick);
      tabsEl.addEventListener('keydown', handleTabsKeydown);
    }

    if (replayBtn) {
      replayBtn.addEventListener('click', function () {
        playUiChime();
        replay();
      });
    }

    if (closeXBtn) {
      closeXBtn.addEventListener('click', function () {
        close();
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        close();
      });
    }

    if (backdropEl) {
      backdropEl.addEventListener('click', function () {
        close();
      });
    }

    doc.addEventListener('keydown', handleDocumentKeydown);

    return api;
  }

  var api = {
    init: init,
    open: open,
    close: close,
    selectWish: selectWish,
    replay: replay,
    isOpen: isOpen
  };

  Tet.LetterModal = api;
})(window);
