/* =========================================================
   电力机车模拟器 · 首页交互
   雨丝 / 主视觉视差 / 光晕焦点菜单 / 菜单音效 / 启动转场
   ========================================================= */
(function () {
  'use strict';

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- 雨丝 ---------------- */
  var cv = document.getElementById('rain');
  if (cv && !reduce) {
    var ctx = cv.getContext('2d');
    var W = 0, H = 0, dpr = 1, drops = [], raf = 0, running = true;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }

    function build() {
      var n = Math.min(170, Math.round(W / 8));
      drops = [];
      for (var i = 0; i < n; i++) {
        drops.push({
          x: Math.random() * W,
          y: Math.random() * H,
          len: 7 + Math.random() * 22,
          spd: 340 + Math.random() * 520,
          a: 0.06 + Math.random() * 0.22,
          w: Math.random() < 0.2 ? 1.2 : 0.7
        });
      }
    }

    var last = 0;
    function frame(t) {
      if (!last) last = t;
      var dt = Math.min((t - last) / 1000, 0.05);
      last = t;

      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round';
      for (var i = 0; i < drops.length; i++) {
        var d = drops[i];
        d.y += d.spd * dt;
        d.x += d.spd * dt * 0.085;          /* 斜雨 */
        if (d.y > H + d.len) { d.y = -d.len; d.x = Math.random() * W; }
        if (d.x > W + 20) d.x = -20;

        ctx.strokeStyle = 'rgba(178,214,240,' + d.a + ')';
        ctx.lineWidth = d.w;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * 0.085, d.y - d.len);
        ctx.stroke();
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (running) return;
      running = true; last = 0;
      raf = requestAnimationFrame(frame);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
    }

    resize();
    raf = requestAnimationFrame(frame);

    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(resize, 160);
    });
    document.addEventListener('visibilitychange', function () {
      document.hidden ? stop() : start();
    });
  }

  /* ---------------- 主视觉视差 ---------------- */
  var art = document.getElementById('art');
  if (art && !reduce && window.matchMedia('(pointer:fine)').matches) {
    var ax = 0, ay = 0, atx = 0, aty = 0, atick = false;
    document.addEventListener('mousemove', function (e) {
      atx = (e.clientX / window.innerWidth - 0.5) * 26;
      aty = (e.clientY / window.innerHeight - 0.5) * 16;
      if (!atick) {
        atick = true;
        requestAnimationFrame(function () {
          ax += (atx - ax) * 0.1;
          ay += (aty - ay) * 0.1;
          art.style.translate = ax.toFixed(1) + 'px ' + ay.toFixed(1) + 'px';
          atick = false;
        });
      }
    }, { passive: true });
  }

  /* ---------------- 菜单音效 ---------------- */
  var SFX = (function () {
    var ac = null, master = null, vol = 0.7, lastMove = 0;

    try {
      var cfg = JSON.parse(localStorage.getItem('loco-sim-settings') || '{}');
      if (cfg.volume !== undefined && Number(cfg.volume) > 0) {
        vol = Math.max(0.08, Math.min(1, Number(cfg.volume) / 100));
      }
    } catch (e) {}

    function ensure() {
      if (ac) {
        if (ac.state === 'suspended') ac.resume();
        return true;
      }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        ac = new AC();
        master = ac.createGain();
        master.gain.value = vol * 0.5;
        master.connect(ac.destination);
        if (ac.state === 'suspended') ac.resume();
        return true;
      } catch (e) { ac = null; return false; }
    }

    function tone(freq, to, dur, gain, type, delay) {
      var t0 = ac.currentTime + (delay || 0);
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(master);
      o.start(t0); o.stop(t0 + dur + 0.02);
    }

    function noise(dur, gain, freq, delay) {
      var t0 = ac.currentTime + (delay || 0);
      var n = Math.max(1, Math.floor(ac.sampleRate * dur));
      var buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var src = ac.createBufferSource(); src.buffer = buf;
      var f = ac.createBiquadFilter(); f.type = 'bandpass';
      f.frequency.value = freq || 2400; f.Q.value = 0.9;
      var g = ac.createGain(); g.gain.value = gain;
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t0);
    }

    return {
      unlock: ensure,
      move: function () {
        var now = performance.now();
        if (now - lastMove < 40) return;      /* 防止鼠标扫过连响 */
        lastMove = now;
        if (!ensure()) return;
        try { tone(1180, 820, 0.07, 0.16, 'sine'); noise(0.04, 0.05, 5200); } catch (e) {}
      },
      confirm: function () {
        if (!ensure()) return;
        try {
          tone(196, 98, 0.34, 0.42, 'triangle');
          tone(392, 588, 0.22, 0.14, 'sine', 0.02);
          noise(0.22, 0.09, 1800);
        } catch (e) {}
      }
    };
  })();

  /* ---------------- 光晕焦点菜单 ---------------- */
  var menu = document.getElementById('menu');
  var halo = document.getElementById('halo');
  var items = menu ? Array.prototype.slice.call(menu.querySelectorAll('.mi')) : [];
  var idx = 0, launching = false;

  try {
    var savedIdx = parseInt(sessionStorage.getItem('loco_menu_idx'), 10);
    if (savedIdx >= 0 && savedIdx < items.length) idx = savedIdx;
  } catch (e) {}

  function shiftPx() {
    var v = parseFloat(getComputedStyle(menu).getPropertyValue('--shift'));
    return isNaN(v) ? 0 : v;
  }

  function place(instant) {
    if (!menu || !halo || !items.length) return;
    var it = items[idx];
    var lb = it.querySelector('.lb') || it;
    var x = it.offsetLeft + lb.offsetLeft + shiftPx();
    var y = it.offsetTop + it.offsetHeight - 11;
    var w = lb.offsetWidth;
    if (instant) {
      halo.style.transition = 'none';
      halo.style.opacity = '0';
    }
    halo.style.width = Math.max(40, w) + 'px';
    halo.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    if (instant) {
      void halo.offsetWidth;                 /* 强制回流后再恢复过渡 */
      halo.style.transition = '';
      halo.style.opacity = '';
    }
  }

  function setFocus(i, opts) {
    if (!items.length) return;
    opts = opts || {};
    i = (i + items.length) % items.length;
    var changed = i !== idx;
    idx = i;
    items.forEach(function (el, k) { el.classList.toggle('on', k === idx); });
    if (halo) halo.classList.add('on');
    place(opts.instant);
    try { sessionStorage.setItem('loco_menu_idx', String(idx)); } catch (e) {}
    if (changed && !opts.silent) SFX.move();
  }

  /* ---------------- 启动转场 ---------------- */
  var fx = document.getElementById('fx');

  function launch(href, fast) {
    if (launching) return;
    launching = true;
    SFX.confirm();
    if (fx) {
      var t = fx.querySelector('.t'), s = fx.querySelector('.s');
      if (fast) {
        if (t) t.textContent = '正在进入';
        if (s) s.textContent = '加载页面…';
      }
      fx.classList.add('on');
    }
    try { sessionStorage.setItem('loco_boot', '1'); } catch (e) {}
    setTimeout(function () { location.href = href; }, fast ? 620 : 1450);
  }

  function activate(i) {
    var it = items[i];
    if (!it) return;
    setFocus(i, { silent: true });
    launch(it.getAttribute('href'), !/game\//.test(it.getAttribute('href') || ''));
  }

  if (items.length) {
    items.forEach(function (el, k) {
      el.addEventListener('mouseenter', function () { if (!launching) setFocus(k); });
      el.addEventListener('focus', function () { if (!launching) setFocus(k, { silent: true }); });
      el.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; /* 允许新标签打开 */
        e.preventDefault();
        activate(k);
      });
    });

    setFocus(idx, { instant: true, silent: true });
    window.addEventListener('load', function () { place(true); });
    window.addEventListener('resize', function () { place(true); });
    if (window.ResizeObserver) {
      try { new ResizeObserver(function () { place(true); }).observe(menu); } catch (e) {}
    }
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { place(true); });
    }
  }

  /* 从游戏返回（bfcache）时复位，避免停在全黑 */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) {
      launching = false;
      if (fx) fx.classList.remove('on');
    }
  });

  /* ---------------- 键盘 ---------------- */
  document.addEventListener('keydown', function (e) {
    if (launching) return;
    var k = e.key;
    var tag = e.target && e.target.tagName;
    if (tag && /^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;

    SFX.unlock();

    if (k === 'ArrowDown' || k === 's' || k === 'S') {
      e.preventDefault(); setFocus(idx + 1);
    } else if (k === 'ArrowUp' || k === 'w' || k === 'W') {
      e.preventDefault(); setFocus(idx - 1);
    } else if (k === 'Home') {
      e.preventDefault(); setFocus(0);
    } else if (k === 'End') {
      e.preventDefault(); setFocus(items.length - 1);
    } else if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
      e.preventDefault(); activate(idx);
    } else if (/^[1-9]$/.test(k) && +k <= items.length) {
      e.preventDefault(); activate(+k - 1);
    }
  });

  /* 首次任意交互解锁音频（浏览器自动播放策略） */
  ['pointerdown', 'touchstart'].forEach(function (ev) {
    document.addEventListener(ev, function () { SFX.unlock(); }, { passive: true });
  });

  /* ---------------- 入场 ---------------- */
  if (!reduce) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { document.body.classList.add('ready'); });
    });
  } else {
    document.body.classList.add('ready');
  }
})();
