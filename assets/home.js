/* =========================================================
   电力机车模拟器 · 首页交互
   雨丝 / 视差 / 键盘 / 启动转场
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

  /* ---------------- 光晕视差 ---------------- */
  var glow = document.getElementById('glow');
  if (glow && !reduce && window.matchMedia('(pointer:fine)').matches) {
    var gx = 0, gy = 0, tx = 0, ty = 0, ticking = false;
    document.addEventListener('mousemove', function (e) {
      tx = (e.clientX / window.innerWidth - 0.5) * 42;
      ty = (e.clientY / window.innerHeight - 0.5) * 26;
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(function () {
          gx += (tx - gx) * 0.12;
          gy += (ty - gy) * 0.12;
          glow.style.transform = 'translate(-50%,-50%) translate(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px)';
          ticking = false;
        });
      }
    }, { passive: true });
  }

  /* ---------------- 启动转场 ---------------- */
  var fx = document.getElementById('fx');
  var launching = false;

  function launch(href) {
    if (launching) return;
    launching = true;
    if (fx) fx.classList.add('on');
    try { sessionStorage.setItem('loco_boot', '1'); } catch (e) {}
    setTimeout(function () { location.href = href || 'game/'; }, 1450);
  }

  var play = document.getElementById('playBtn');
  if (play) {
    play.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; /* 允许新标签打开 */
      e.preventDefault();
      launch(play.getAttribute('href'));
    });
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
    var k = e.key;
    if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      e.preventDefault();
      launch('game/');
    } else if (k === 'i' || k === 'I') {
      location.href = 'introduction/';
    } else if (k === 's' || k === 'S') {
      location.href = 'settings/';
    }
  });

  /* ---------------- 入场 ---------------- */
  if (!reduce) {
    document.documentElement.style.setProperty('--noop', '0');
    requestAnimationFrame(function () {
      document.body.classList.add('ready');
    });
  } else {
    document.body.classList.add('ready');
  }
})();
