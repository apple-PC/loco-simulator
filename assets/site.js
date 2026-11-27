(function () {
  var btn = document.querySelector('.menu-btn');
  var links = document.querySelector('.links');
  if (btn && links) btn.addEventListener('click', function () { links.classList.toggle('open'); });

  var page = document.body.dataset.page || '';
  document.querySelectorAll('.links a[data-nav]').forEach(function (a) {
    if (a.dataset.nav === page) a.classList.add('active');
  });

  function saved(msg) {
    var el = document.querySelector('.saved');
    if (!el) { el = document.createElement('div'); el.className = 'saved'; document.body.appendChild(el); }
    el.textContent = msg || '设置已保存';
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }

  var KEY = 'loco-sim-settings';
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(patch) {
    var s = load();
    for (var k in patch) s[k] = patch[k];
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    saved();
  }
  window.LOCO_SETTINGS = { load: load, save: save, saved: saved };

  if (page === 'settings') initSettings();
  function initSettings() {
    var s = load();
    var def = { vvvfStrategy: 'alstom', volume: 70, quality: 'high', language: 'zh', showFps: false };
    for (var k in def) if (s[k] === undefined) s[k] = def[k];

    document.querySelectorAll('.segmented[data-key]').forEach(function (seg) {
      var key = seg.dataset.key;
      function apply() {
        seg.querySelectorAll('button').forEach(function (b) {
          b.classList.toggle('on', b.dataset.value === String(s[key]));
        });
      }
      seg.querySelectorAll('button').forEach(function (b) {
        b.addEventListener('click', function () {
          s[key] = b.dataset.value; save(s); apply();
        });
      });
      apply();
    });

    var vol = document.querySelector('#volume');
    if (vol) {
      vol.value = s.volume;
      var out = document.querySelector('#volumeVal');
      vol.addEventListener('input', function () {
        if (out) out.textContent = vol.value + '%';
        s.volume = +vol.value; save(s);
      });
      if (out) out.textContent = s.volume + '%';
    }
    document.querySelector('#resetBtn') && document.querySelector('#resetBtn').addEventListener('click', function () {
      localStorage.removeItem(KEY); location.reload();
    });
  }
})();
