/**
 * Xuân Đinh Mùi 2027 — Shared State, Universal Wishes & Event Bus
 * Namespace: window.Tet2027 (classic deferred script; works on http:// and file://)
 */
(function (global) {
  'use strict';

  var Tet = (global.Tet2027 = global.Tet2027 || {});

  /**
   * Ordered list of valid scene identifiers matching #scene-<name> in index.html.
   * @type {ReadonlyArray<string>}
   */
  var SCENES = Object.freeze(['envelope', 'festive', 'painting']);

  /**
   * 5 rotating 4-word Tet diamond plaque sets for Scene 2 (#diamond-plaques).
   * @type {ReadonlyArray<ReadonlyArray<string>>}
   */
  var PLAQUE_SETS = Object.freeze([
    Object.freeze(['Vạn', 'Sự', 'Như', 'Ý']),
    Object.freeze(['An', 'Khang', 'Thịnh', 'Vượng']),
    Object.freeze(['Tấn', 'Tài', 'Tấn', 'Lộc']),
    Object.freeze(['Chúc', 'Mừng', 'Năm', 'Mới']),
    Object.freeze(['Bình', 'An', 'Hạnh', 'Phúc'])
  ]);

  /**
   * 3 universal Tet 2027 (Xuân Đinh Mùi) greetings addressed strictly to EVERYONE
   * (tất cả mọi người, mọi nhà, muôn nhà, gia đình & bạn bè gần xa).
   */
  var RAW_WISHES = [
    {
      id: 'binh-an',
      label: 'Bình An & Dịu Dàng',
      title: 'Bình An & Dịu Dàng',
      heading: 'Gửi Tất Cả Mọi Người!',
      paragraphs: [
        'Khép lại một năm cũ với bao nỗ lực và cố gắng, Xuân Đinh Mùi 2027 khẽ gõ cửa cùng sắc đào hồng thắm và nắng mai dịu dàng.',
        'Kính chúc tất cả mọi người, mọi nhà một năm mới dồi dào sức khỏe, tâm luôn bình an và lòng luôn nhẹ nhõm. Mong rằng mỗi ngày trôi qua đều mang đến những niềm vui giản dị, những nụ cười ấm áp và thật nhiều điều tử tế nở hoa khắp muôn nơi.',
        'Dù chặng đường phía trước có lúc nắng lúc mưa, chúc tất cả mọi người luôn vững tin, lạc quan và cảm nhận trọn vẹn yêu thương bên gia đình cùng bạn bè gần xa.'
      ],
      signature: 'Thân chúc từ trái tim · Xuân Đinh Mùi 2027'
    },
    {
      id: 'an-khang',
      label: 'An Khang & Thịnh Vượng',
      title: 'An Khang & Thịnh Vượng',
      heading: 'Chúc Mừng Năm Mới 2027!',
      paragraphs: [
        'Đón chào Xuân Đinh Mùi 2027 rạng rỡ sắc mai vàng và sắc đỏ đầu năm, xin gửi lời chúc An Khang Thịnh Vượng đến tất cả mọi người và muôn nhà.',
        'Chúc cho mọi dự định ấp ủ đều hanh thông thuận lợi, công việc thêm phần khởi sắc, học tập gặt hái thật nhiều thành quả rực rỡ và tài lộc gõ cửa đủ đầy.',
        'Chúc mỗi bước tiến trong năm 2027 đều vạn sự như ý, gặp nhiều may mắn, vững vàng vươn xa mà vẫn giữ được sự thong dong, an nhiên trong cuộc sống.'
      ],
      signature: 'Kính chúc vạn sự cát tường · Xuân Đinh Mùi 2027'
    },
    {
      id: 'doan-vien',
      label: 'Đoàn Viên & Sum Vầy',
      title: 'Đoàn Viên & Sum Vầy',
      heading: 'Xuân Sum Vầy Khắp Muôn Nhà!',
      paragraphs: [
        'Tết đẹp nhất là khoảnh khắc gia đình sum họp bên mâm cơm ấm nóng, cùng nhau sẻ chia những câu chuyện vui và gửi trao lời chúc chân thành cho năm mới.',
        'Nhân dịp đầu xuân Đinh Mùi 2027, kính chúc ông bà, cha mẹ sức khỏe dồi dào, sống vui sống thọ; chúc bạn bè, đồng nghiệp gần xa luôn gắn kết, sẻ chia và cùng nhau lưu giữ thật nhiều kỷ niệm đáng nhớ.',
        'Cầu chúc khắp muôn nhà ngập tràn tiếng cười đoàn viên, cửa nhà rộn ràng sắc xuân và một năm 2027 thật trọn vẹn, viên mãn, hạnh phúc đong đầy!'
      ],
      signature: 'Chúc mừng năm mới toàn thể mọi nhà · Xuân 2027'
    }
  ];

  var WISHES = Object.freeze(
    RAW_WISHES.map(function (item) {
      return Object.freeze({
        id: item.id,
        label: item.label,
        title: item.title,
        heading: item.heading,
        paragraphs: Object.freeze(item.paragraphs.slice()),
        text: item.paragraphs.join('\n\n'),
        signature: item.signature
      });
    })
  );

  /**
   * Shared mutable application state.
   */
  var state = {
    currentScene: 'envelope',
    letterOpen: false,
    audioEnabled: false,
    hasOpenedEnvelope: false,
    activeWishIndex: 0
  };

  /* ------------------------------------------------------------------------
     Lightweight Pub/Sub Event Bus
     Events used across modules:
       - 'scene:change'   { from, to, scene, options }
       - 'wish:change'    { index, wish }
       - 'letter:state'   { open }
       - 'audio:change'   { enabled }
       - 'envelope:open'  (emitted by festive-stage.js / app.js)
       - 'firework:burst' { x, y, intensity } (optional cross-module trigger)
     ------------------------------------------------------------------------ */
  var listeners = Object.create(null);

  function on(event, fn) {
    if (typeof event !== 'string' || typeof fn !== 'function') {
      return function noop() {};
    }
    if (!listeners[event]) {
      listeners[event] = [];
    }
    if (listeners[event].indexOf(fn) === -1) {
      listeners[event].push(fn);
    }
    return function unsubscribe() {
      off(event, fn);
    };
  }

  function once(event, fn) {
    if (typeof fn !== 'function') {
      return function noop() {};
    }
    function wrapper(payload) {
      off(event, wrapper);
      fn(payload);
    }
    return on(event, wrapper);
  }

  function off(event, fn) {
    var list = listeners[event];
    if (!list) return;
    var idx = list.indexOf(fn);
    if (idx !== -1) {
      list.splice(idx, 1);
    }
  }

  function emit(event, payload) {
    var list = listeners[event];
    if (!list || list.length === 0) return;
    var snapshot = list.slice();
    for (var i = 0; i < snapshot.length; i++) {
      try {
        snapshot[i](payload);
      } catch (err) {
        if (global.console && typeof global.console.error === 'function') {
          global.console.error('[Tet2027] Listener error on "' + event + '":', err);
        }
      }
    }
  }

  /* ------------------------------------------------------------------------
     Scene & State Sync Helpers
     ------------------------------------------------------------------------ */
  function syncSceneDom(sceneName) {
    var doc = global.document;
    if (!doc || !doc.body) return;

    doc.body.dataset.scene = sceneName;

    for (var i = 0; i < SCENES.length; i++) {
      var name = SCENES[i];
      var section = doc.getElementById('scene-' + name);
      if (!section) continue;

      if (name === sceneName) {
        section.classList.add('scene--active');
        section.removeAttribute('aria-hidden');
      } else {
        section.classList.remove('scene--active');
        section.setAttribute('aria-hidden', 'true');
      }
    }

    var dockButtons = doc.querySelectorAll('.dock-btn[data-target-scene]');
    for (var j = 0; j < dockButtons.length; j++) {
      var btn = dockButtons[j];
      var isTarget = btn.getAttribute('data-target-scene') === sceneName;
      btn.classList.toggle('is-active', isTarget);
      if (isTarget) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    }
  }

  /**
   * Switch active scene among 'envelope', 'festive', 'painting'.
   * Updates body[data-scene], section .scene--active / aria-hidden, dock highlight,
   * and emits 'scene:change'.
   *
   * @param {'envelope'|'festive'|'painting'} sceneName
   * @param {{ force?: boolean, source?: string }} [options]
   * @returns {boolean} True when scene changed (or forced).
   */
  function setScene(sceneName, options) {
    if (SCENES.indexOf(sceneName) === -1) {
      if (global.console && typeof global.console.warn === 'function') {
        global.console.warn('[Tet2027] Invalid scene name:', sceneName);
      }
      return false;
    }

    var opts = options || {};
    var prevScene = state.currentScene;
    var changed = prevScene !== sceneName;

    state.currentScene = sceneName;
    syncSceneDom(sceneName);

    if (changed || opts.force) {
      emit('scene:change', {
        from: prevScene,
        to: sceneName,
        scene: sceneName,
        options: opts
      });
      return true;
    }

    return false;
  }

  function setActiveWish(index) {
    var total = WISHES.length;
    var safeIndex = ((Number(index) || 0) % total + total) % total;
    state.activeWishIndex = safeIndex;
    var wish = WISHES[safeIndex];
    emit('wish:change', { index: safeIndex, wish: wish });
    return wish;
  }

  function getActiveWish() {
    return WISHES[state.activeWishIndex] || WISHES[0];
  }

  function setLetterOpen(isOpen) {
    var next = Boolean(isOpen);
    if (state.letterOpen === next) return;
    state.letterOpen = next;
    emit('letter:state', { open: next });
  }

  function setAudioEnabled(enabled) {
    var next = Boolean(enabled);
    state.audioEnabled = next;
    var btn = global.document && global.document.getElementById('nav-audio');
    if (btn) {
      btn.setAttribute('aria-pressed', next ? 'true' : 'false');
    }
    emit('audio:change', { enabled: next });
  }

  function prefersReducedMotion() {
    return Boolean(
      global.matchMedia &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  // Export public contracts onto window.Tet2027
  Tet.SCENES = SCENES;
  Tet.PLAQUE_SETS = PLAQUE_SETS;
  Tet.WISHES = WISHES;
  Tet.state = state;
  Tet.on = on;
  Tet.once = once;
  Tet.off = off;
  Tet.emit = emit;
  Tet.setScene = setScene;
  Tet.setActiveWish = setActiveWish;
  Tet.getActiveWish = getActiveWish;
  Tet.setLetterOpen = setLetterOpen;
  Tet.setAudioEnabled = setAudioEnabled;
  Tet.prefersReducedMotion = prefersReducedMotion;
})(window);
