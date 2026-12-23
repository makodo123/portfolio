(function () {
  var root = document.documentElement;
  var buttons = document.querySelectorAll('[data-set-lang]');
  var onLang = [];

  function setLang(lang) {
    var en = lang === 'en';
    root.lang = en ? 'en' : 'zh-Hant';
    buttons.forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.setLang === lang));
    });
    document.querySelectorAll('[data-label-en]').forEach(function (el) {
      el.setAttribute('aria-label', en ? el.dataset.labelEn : el.dataset.labelZh);
    });
    document.querySelectorAll('[data-alt-en]').forEach(function (el) {
      el.alt = en ? el.dataset.altEn : el.dataset.altZh;
    });
    var title = document.querySelector('title[data-title-en]');
    if (title) document.title = en ? title.dataset.titleEn : title.dataset.titleZh;
    onLang.forEach(function (f) { f(en); });
    try { localStorage.setItem('lang', lang); } catch (e) {}
  }

  var saved = null;
  try { saved = localStorage.getItem('lang'); } catch (e) {}
  setLang(saved === 'en' ? 'en' : 'zh');
  buttons.forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.dataset.setLang); });
  });

  // Light/dark: follow the system until the visitor picks one.
  var themeBtn = document.querySelector('.theme');
  var themeColor = document.querySelector('meta[name="theme-color"]');
  var lightMq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  var onTheme = [];
  // Kept here instead of read from the CSS: Safari can run this before the stylesheet has loaded.
  var COLORS = {
    dark: { bg: '#16181C', line: '200,210,225', dot: '220,228,240' }, // bg is --bg in style.css
    light: { bg: '#F7F8FA', line: '70,90,125', dot: '70,90,125' }
  };

  function setTheme(theme) {
    root.dataset.theme = theme;
    if (themeColor) themeColor.content = COLORS[theme].bg;
    onTheme.forEach(function (f) { f(); });
  }
  function savedTheme() {
    try {
      var t = localStorage.getItem('theme');
      return t === 'light' || t === 'dark' ? t : '';
    } catch (e) { return ''; }
  }

  setTheme(root.dataset.theme === 'light' ? 'light' : 'dark');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.dataset.theme === 'light' ? 'dark' : 'light';
      setTheme(next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }
  if (lightMq && lightMq.addEventListener) {
    lightMq.addEventListener('change', function () {
      if (!savedTheme()) setTheme(lightMq.matches ? 'light' : 'dark');
    });
  }

  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    var original = btn.innerHTML;
    var msg = btn.parentNode.querySelector('.copy-msg');
    var timer = 0;
    var state = ''; // '', 'ok' or 'fail'
    btn.hidden = false; // hidden in the HTML because it does nothing without JS
    function render() {
      var en = root.lang === 'en';
      var ok = en ? 'Copied' : '已複製';
      if (state === 'ok') btn.textContent = ok; else btn.innerHTML = original;
      if (!msg) return;
      // On success the button already shows the result; the message is for screen readers only.
      msg.classList.toggle('sr', state === 'ok');
      msg.textContent = state === 'ok' ? ok
        : state === 'fail' ? (en ? 'Email selected. Copy it manually.' : '已選取 Email，請手動複製') : '';
    }
    function show(next) {
      state = next;
      render();
      clearTimeout(timer);
      // The failure message is a full instruction, so leave more time to read it.
      timer = setTimeout(function () { state = ''; render(); }, next === 'fail' ? 6000 : 2400);
    }
    onLang.push(function () { if (state) render(); });
    btn.addEventListener('click', function () {
      var text = btn.dataset.copy;
      var done = function () { show('ok'); };
      var fallback = function () {
        selectEmail();
        show('fail');
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }
    });
  });

  function selectEmail() {
    var el = document.getElementById('email');
    var range = document.createRange();
    range.selectNodeContents(el);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  // Constellation background: drifting points, linked when close.
  var canvas = document.querySelector('.sky');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var motion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var still = !!motion && motion.matches;
  var pts = [], w = 0, h = 0, dpr = 1, raf = 0, last = 0, visible = true;
  var LINK = 130;

  function resize() {
    var r = canvas.getBoundingClientRect();
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    // Mobile browsers fire resize when the URL bar hides; keep the stars unless the canvas really changed.
    if (r.width === w && r.height === h && ratio === dpr) return;
    dpr = ratio;
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(90, Math.max(28, (w * h) / 14000)));
    pts = [];
    for (var i = 0; i < n; i++) {
      pts.push({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
        r: Math.random() * 1.2 + 0.8
      });
    }
    draw();
  }

  function draw() {
    var c = COLORS[root.dataset.theme];
    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < pts.length; i++) {
      for (var j = i + 1; j < pts.length; j++) {
        var dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
        var d = Math.sqrt(dx * dx + dy * dy);
        if (d < LINK) {
          ctx.strokeStyle = 'rgba(' + c.line + ',' + (0.32 * (1 - d / LINK)).toFixed(3) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.stroke();
        }
      }
    }
    ctx.fillStyle = 'rgba(' + c.dot + ',0.75)';
    for (var k = 0; k < pts.length; k++) {
      ctx.beginPath();
      ctx.arc(pts[k].x, pts[k].y, pts[k].r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function step(now) {
    // Scale by elapsed time so the speed is the same on 60 Hz and 144 Hz screens.
    var dt = last ? Math.min((now - last) / 16.7, 3) : 1;
    last = now;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.x < 0) p.vx = Math.abs(p.vx); else if (p.x > w) p.vx = -Math.abs(p.vx);
      if (p.y < 0) p.vy = Math.abs(p.vy); else if (p.y > h) p.vy = -Math.abs(p.vy);
    }
    draw();
    raf = visible && !still && !document.hidden ? requestAnimationFrame(step) : 0;
  }

  function start() {
    if (still || raf) return;
    last = 0;
    raf = requestAnimationFrame(step);
  }

  onTheme.push(draw);
  resize();
  start();
  window.addEventListener('resize', resize);
  // Also covers hero height changes without a window resize (language switch, late fonts).
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  if (motion && motion.addEventListener) {
    motion.addEventListener('change', function () { still = motion.matches; start(); });
  }
  document.addEventListener('visibilitychange', start);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible) start();
    }).observe(canvas);
  }
})();
