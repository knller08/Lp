// AniWorld Skip - Intro-Markierung. Laeuft in jedem Frame der WebView (Seite + Hoster-Player).
(function () {
  'use strict';
  if (window.__awIntro) return;
  window.__awIntro = true;

  var isTop = window.top === window;

  /* ---- Hauptseite: liefert Serie/Staffel als Schluessel an den Player-Iframe ---- */
  if (isTop) {
    if (!/(^|\.)(aniworld\.to|s\.to)$/.test(location.hostname)) return;
    window.addEventListener('message', function (e) {
      var d = e.data;
      if (!d || d.type !== 'aw-hello' || !e.source) return;
      var m = location.pathname.match(/\/(?:anime|serie)\/stream\/([^\/]+)\/(staffel-\d+|filme)/);
      if (!m) return;
      e.source.postMessage({ type: 'aw-key', key: m[1] + '/' + m[2] }, '*');
    });
    return;
  }

  /* ---- Player-Iframe ---- */
  var key = null, video = null, done = false, asks = 0, ticks = 0;

  function load() {
    try {
      var raw = window.AWStore.get(key);
      var d = raw ? JSON.parse(raw) : {};
      return { s: d.s == null ? null : d.s, e: d.e == null ? null : d.e, on: d.on !== false };
    } catch (_) {
      return { s: null, e: null, on: true };
    }
  }
  function save(d) {
    try { window.AWStore.set(key, JSON.stringify(d)); } catch (_) {}
  }
  function round(t) { return Math.round(t * 10) / 10; }
  function fmt(t) {
    if (t == null) return '-';
    var m = Math.floor(t / 60), s = Math.floor(t % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  window.addEventListener('message', function (e) {
    var d = e.data;
    if (key || e.source !== window.parent || !d || d.type !== 'aw-key') return;
    if (typeof d.key !== 'string' || !/^[\w\-\/]{1,150}$/.test(d.key)) return;
    key = d.key;
    attach();
  });

  // Warten bis ein <video> und die Bridge da sind, dann die Seite nach dem Schluessel fragen
  var poll = setInterval(function () {
    if (key || ++ticks > 1200) return clearInterval(poll);
    if (!video) video = document.querySelector('video');
    if (!video || !window.AWStore) return;
    if (++asks > 20) return clearInterval(poll);
    try { window.parent.postMessage({ type: 'aw-hello' }, '*'); } catch (_) {}
  }, 500);

  function autoSkip() {
    if (done || !key || !video) return;
    var d = load();
    if (!d.on || d.s == null || d.e == null || d.e <= d.s) return;
    var t = video.currentTime;
    if (t >= d.s - 0.3 && t < d.e - 0.5) {
      done = true;
      video.currentTime = d.e;
    }
  }

  function attach() {
    clearInterval(poll);
    video = video || document.querySelector('video');
    if (!video) return;
    buildUI();
    video.addEventListener('timeupdate', autoSkip);
    video.addEventListener('loadedmetadata', autoSkip);
    autoSkip();
  }

  function buildUI() {
    var box = document.createElement('div');
    box.style.cssText =
      'position:fixed;top:8px;right:8px;z-index:2147483647;display:flex;gap:6px;' +
      'align-items:center;font:12px sans-serif;opacity:0;pointer-events:none;transition:opacity .3s;';
    var btnCss =
      'background:rgba(0,0,0,.8);color:#fff;border:1px solid #999;border-radius:6px;' +
      'padding:8px 10px;font:12px sans-serif;';
    var info = document.createElement('span');
    info.style.cssText = 'background:rgba(0,0,0,.8);color:#fff;padding:8px;border-radius:6px;';

    var bToggle;
    function refresh() {
      var d = load();
      info.textContent = fmt(d.s) + ' \u2192 ' + fmt(d.e);
      bToggle.textContent = d.on ? 'Skip: AN' : 'Skip: AUS';
    }
    function flash(text) {
      info.textContent = text;
      setTimeout(refresh, 2000);
    }
    function mk(label, fn) {
      var b = document.createElement('button');
      b.textContent = label;
      b.style.cssText = btnCss;
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        fn();
        show();
      });
      return b;
    }

    var bStart = mk('Intro-Start', function () {
      var d = load();
      d.s = round(video.currentTime);
      if (d.e != null && d.e <= d.s) d.e = null;
      save(d);
      refresh();
    });
    var bEnd = mk('Intro-Ende', function () {
      var d = load();
      var t = round(video.currentTime);
      if (d.s == null || t <= d.s) { flash('Erst Start setzen'); return; }
      d.e = t;
      save(d);
      refresh();
    });
    bToggle = mk('', function () {
      var d = load();
      d.on = !d.on;
      save(d);
      refresh();
    });
    var bReset = mk('Reset', function () {
      save({ s: null, e: null, on: true });
      done = false;
      refresh();
    });

    box.appendChild(info);
    box.appendChild(bStart);
    box.appendChild(bEnd);
    box.appendChild(bToggle);
    box.appendChild(bReset);
    document.documentElement.appendChild(box);
    refresh();

    var hideT;
    function show() {
      box.style.opacity = '1';
      box.style.pointerEvents = 'auto';
      clearTimeout(hideT);
      hideT = setTimeout(function () {
        box.style.opacity = '0';
        box.style.pointerEvents = 'none';
      }, 4000);
    }
    ['touchstart', 'mousemove', 'click'].forEach(function (n) {
      document.addEventListener(n, show, { passive: true, capture: true });
    });

    // Im Vollbild wird nur das Vollbild-Element gezeigt -> Overlay dorthin umhaengen
    function reparent() {
      var fs = document.fullscreenElement || document.webkitFullscreenElement;
      var target = fs && fs.tagName !== 'VIDEO' ? fs : document.documentElement;
      if (box.parentNode !== target) target.appendChild(box);
    }
    document.addEventListener('fullscreenchange', reparent);
    document.addEventListener('webkitfullscreenchange', reparent);
  }
})();
