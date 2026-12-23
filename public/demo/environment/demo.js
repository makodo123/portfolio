// Simulated room: every number on this page comes from here, not from real sensors.
(function () {
  var KEEP = 60; // points on screen, one per simulated minute
  var W = 300, TOP = 4, BOTTOM = 92; // drawing area inside the SVG viewBox
  var SENSORS = {
    co2: {
      zh: '二氧化碳', en: 'CO₂', unit: 'ppm', lo: 400, hi: 2000, digits: 0, topic: 'room/co2',
      tipZh: '建議開窗通風。', tipEn: 'Consider opening a window.', noise: 8
    },
    temp: {
      zh: '溫度', en: 'Temperature', unit: '°C', lo: 20, hi: 36, digits: 1, topic: 'room/temperature',
      tipZh: '建議開冷氣。', tipEn: 'Consider turning on the air conditioning.', noise: 0.08
    },
    hum: {
      zh: '濕度', en: 'Humidity', unit: '%', lo: 30, hi: 90, digits: 1, topic: 'room/humidity',
      tipZh: '建議除濕。', tipEn: 'Consider dehumidifying.', noise: 0.4
    }
  };
  var keys = Object.keys(SENSORS);
  var room = { co2: 620, temp: 27.4, hum: 64 };
  var windowOpen = false, acOn = false, paused = false;
  var minute = 9 * 60; // simulated clock starts at 09:00
  var log = [];
  var timer = 0;

  var chat = document.querySelector('.chat');
  var logBox = document.querySelector('.log code');

  function text(s, v) { return v.toLocaleString('en-US', { minimumFractionDigits: s.digits, maximumFractionDigits: s.digits }); }
  function clock(m) {
    m = ((m % 1440) + 1440) % 1440;
    return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2);
  }

  // Each value drifts toward the level the current conditions lead to.
  function advance() {
    var target = {
      co2: windowOpen ? 560 : 1900,
      temp: acOn ? (windowOpen ? 27 : 25) : (windowOpen ? 28.5 : 31.5),
      hum: acOn ? (windowOpen ? 62 : 52) : (windowOpen ? 72 : 68)
    };
    var speed = { co2: windowOpen ? 0.09 : 0.022, temp: 0.03, hum: 0.04 };
    minute += 1;
    keys.forEach(function (k) {
      var s = SENSORS[k];
      room[k] += (target[k] - room[k]) * speed[k];
      var v = room[k] + (Math.random() - 0.5) * 2 * s.noise;
      s.data.push(Number(v.toFixed(s.digits)));
      if (s.data.length > KEEP) s.data.shift();
    });
  }

  function y(s, v) {
    var t = (Math.min(s.hi, Math.max(s.lo, v)) - s.lo) / (s.hi - s.lo);
    return BOTTOM - t * (BOTTOM - TOP);
  }
  function x(i) { return (i / (KEEP - 1)) * W; }

  function draw(s) {
    var now = s.data[s.data.length - 1];
    s.now.textContent = text(s, now);
    s.over.hidden = !(now > s.limit);
    s.trace.setAttribute('points', s.data.map(function (v, i) { return x(i).toFixed(1) + ',' + y(s, v).toFixed(1); }).join(' '));
    s.limitLine.setAttribute('y1', y(s, s.limit));
    s.limitLine.setAttribute('y2', y(s, s.limit));
    if (s.hover >= 0) showTip(s);
  }

  function notify(s, now) {
    var empty = chat.querySelector('.empty');
    if (empty) empty.remove();
    var li = document.createElement('li');
    var time = document.createElement('time');
    time.textContent = clock(minute);
    var zh = document.createElement('span');
    zh.setAttribute('data-zh', '');
    zh.textContent = s.zh + ' ' + text(s, now) + ' ' + s.unit + '，超過門檻 ' + text(s, s.limit) + ' ' + s.unit + '。' + s.tipZh;
    var en = document.createElement('span');
    en.setAttribute('data-en', '');
    en.textContent = s.en + ' is ' + text(s, now) + ' ' + s.unit + ', above the limit of ' + text(s, s.limit) + ' ' + s.unit + '. ' + s.tipEn;
    li.append(time, zh, en);
    chat.append(li);
    while (chat.children.length > 20) chat.firstChild.remove();
    chat.scrollTop = chat.scrollHeight;
  }

  // One alert per crossing. The value has to drop clearly below the limit before the next one,
  // otherwise noise around the limit would send a message every minute.
  function check(s) {
    var now = s.data[s.data.length - 1];
    if (!s.alerted && now > s.limit) {
      s.alerted = true;
      notify(s, now);
    } else if (s.alerted && now < s.limit - (s.hi - s.lo) * 0.02) {
      s.alerted = false;
    }
  }

  function tick() {
    advance();
    keys.forEach(function (k) {
      var s = SENSORS[k];
      draw(s);
      check(s);
      log.push(clock(minute) + '  ' + (s.topic + ' '.repeat(18)).slice(0, 18) + s.data[s.data.length - 1].toFixed(s.digits));
    });
    log = log.slice(-6);
    logBox.textContent = log.join('\n');
  }

  function run() {
    clearInterval(timer);
    timer = paused || document.hidden ? 0 : setInterval(tick, 1000);
  }

  function showTip(s) {
    var i = s.hover, v = s.data[i];
    var ago = s.data.length - 1 - i;
    s.cross.setAttribute('x1', x(i));
    s.cross.setAttribute('x2', x(i));
    s.cross.setAttribute('visibility', 'visible');
    s.tip.textContent = clock(minute - ago) + '  ' + text(s, v) + ' ' + s.unit;
    s.tip.hidden = false;
    var box = s.svg.getBoundingClientRect();
    var left = 44 + (i / (KEEP - 1)) * box.width;
    s.tip.style.left = Math.min(left + 8, 44 + box.width - s.tip.offsetWidth) + 'px';
  }

  keys.forEach(function (k) {
    var s = SENSORS[k];
    var el = document.querySelector('[data-sensor="' + k + '"]');
    var input = el.querySelector('input');
    var output = el.querySelector('output');
    s.data = [];
    s.alerted = false;
    s.hover = -1;
    s.now = el.querySelector('.now');
    s.over = el.querySelector('.over');
    s.svg = el.querySelector('svg');
    s.trace = el.querySelector('.trace');
    s.limitLine = el.querySelector('.limit');
    s.cross = el.querySelector('.cross');
    s.tip = el.querySelector('.tip');
    function readLimit() {
      s.limit = Number(input.value);
      output.textContent = text(s, s.limit) + ' ' + s.unit;
    }
    readLimit(); // the browser may restore an earlier slider position after a reload
    input.addEventListener('input', function () {
      readLimit();
      draw(s);
      check(s);
    });
    s.svg.addEventListener('pointermove', function (e) {
      var box = s.svg.getBoundingClientRect();
      var i = Math.round(((e.clientX - box.left) / box.width) * (KEEP - 1));
      s.hover = Math.min(s.data.length - 1, Math.max(0, i));
      showTip(s);
    });
    ['pointerleave', 'pointercancel'].forEach(function (type) {
      s.svg.addEventListener(type, function () {
        s.hover = -1;
        s.tip.hidden = true;
        s.cross.setAttribute('visibility', 'hidden');
      });
    });
  });

  function toggle(id, change) {
    var btn = document.getElementById(id);
    btn.addEventListener('click', function () {
      btn.setAttribute('aria-pressed', String(change()));
    });
  }
  toggle('b-window', function () { windowOpen = !windowOpen; return windowOpen; });
  toggle('b-ac', function () { acOn = !acOn; return acOn; });
  toggle('b-pause', function () { paused = !paused; run(); return paused; });
  document.addEventListener('visibilitychange', run);

  // Start with an hour of history: the window was open and has just been closed.
  windowOpen = true;
  for (var i = 0; i < KEEP - 1; i++) advance();
  windowOpen = false;
  tick();
  run();
})();
