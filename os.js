(function () {
  var root = document.documentElement;
  var desktop = document.querySelector('.desktop');
  var wins = Array.prototype.slice.call(document.querySelectorAll('.win'));
  var wide = window.matchMedia('(min-width: 900px)');
  var z = 10, opened = 0, scale = 1;

  /* Scale the whole desktop up on big screens so it fills them (designed at 1280 x 780). */
  function fit() {
    scale = wide.matches ? Math.min(1.8, Math.max(1, Math.min(window.innerWidth / 1280, window.innerHeight / 780))) : 1;
    root.style.setProperty('--z', scale.toFixed(3));
  }
  fit();

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---- clock (India time) ---- */
  var clock = document.getElementById('os-clock');
  function tick() {
    try {
      clock.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date()) + ' IST';
    } catch (e) { clock.textContent = ''; }
  }
  if (clock) { tick(); setInterval(tick, 30000); }

  /* ---- dark mode ---- */
  var modeBtn = document.getElementById('mode-btn');
  function syncMode() { if (modeBtn) modeBtn.setAttribute('aria-pressed', root.getAttribute('data-mode') === 'dark'); }
  if (modeBtn) {
    syncMode();
    modeBtn.addEventListener('click', function () {
      var dark = root.getAttribute('data-mode') !== 'dark';
      if (dark) root.setAttribute('data-mode', 'dark'); else root.removeAttribute('data-mode');
      try { localStorage.setItem('isnaevy-mode', dark ? 'dark' : 'light'); } catch (e) {}
      syncMode();
    });
  }

  /* ---- windows ---- */
  function focusWin(w) {
    wins.forEach(function (o) { o.classList.remove('is-top'); });
    w.classList.add('is-top');
    w.style.zIndex = ++z;
  }
  function place(w, x, y) {
    var maxX = Math.max(8, desktop.clientWidth - w.offsetWidth - 8);
    var maxY = Math.max(8, desktop.clientHeight - 60);
    w.style.left = Math.min(Math.max(8, x), maxX) + 'px';
    w.style.top = Math.min(Math.max(8, y), maxY) + 'px';
  }
  function layout(w) {
    if (!wide.matches) { w.style.left = w.style.top = w.style.width = ''; return; }
    w.style.width = w.getAttribute('data-w') + 'px';
    if (w.dataset.placed) { place(w, parseFloat(w.style.left) || 0, parseFloat(w.style.top) || 0); return; }
    var x = w.getAttribute('data-x'), y = w.getAttribute('data-y');
    if (x === null) {
      x = 250 + (opened % 5) * 34; y = 48 + (opened % 5) * 30; opened++;
      x += Math.max(0, (desktop.clientWidth - 1100) / 3);
    } else {
      x = parseFloat(x); y = parseFloat(y);
      y += Math.max(0, (desktop.clientHeight - 700) * 0.45);
      if (x < 0) x = desktop.clientWidth - w.offsetWidth + x;
      else x += Math.max(0, (desktop.clientWidth - 1180) / 3);
    }
    place(w, x, y);
    w.dataset.placed = '1';
  }
  function openWin(id) {
    var w = document.getElementById('win-' + id);
    if (!w) return;
    var wasHidden = w.hidden;
    w.hidden = false;
    layout(w);
    focusWin(w);
    if (wasHidden) { w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop'); }
    if (!wide.matches) w.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (id === 'guestbook') loadGuestbook();
  }

  document.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-open]');
    if (opener) { e.preventDefault(); openWin(opener.getAttribute('data-open')); return; }
    var closer = e.target.closest('.win-close');
    if (closer) closer.closest('.win').hidden = true;
  });

  wins.forEach(function (w) {
    w.addEventListener('pointerdown', function () { focusWin(w); });
    var bar = w.querySelector('.win-bar'), drag = null;
    bar.addEventListener('pointerdown', function (e) {
      if (!wide.matches || e.target.closest('.win-close')) return;
      drag = { px: e.clientX, py: e.clientY, x: w.offsetLeft, y: w.offsetTop };
      w.classList.add('dragging');
      bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener('pointermove', function (e) {
      if (drag) place(w, drag.x + (e.clientX - drag.px) / scale, drag.y + (e.clientY - drag.py) / scale);
    });
    function end() { drag = null; w.classList.remove('dragging'); }
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
  });

  function layoutAll() { wins.forEach(function (w) { if (!w.hidden) layout(w); }); }
  var nowWin = document.getElementById('win-now');
  if (nowWin && wide.matches && desktop.clientWidth < 1200) nowWin.hidden = true;
  layoutAll();
  window.addEventListener('resize', function () { fit(); layoutAll(); });
  var hello = document.getElementById('win-hello');
  if (hello) focusWin(hello);

  /* index.html#projects (or any window name) opens that window */
  function fromHash() { var id = location.hash.slice(1); if (id && document.getElementById('win-' + id)) openWin(id); }
  fromHash();
  window.addEventListener('hashchange', fromHash);

  /* ---- CV icon appears only when the file exists ---- */
  var cv = document.getElementById('cv-icon');
  if (cv && window.fetch) {
    fetch(cv.getAttribute('href'), { method: 'HEAD' }).then(function (r) {
      if (r.ok && /pdf/.test(r.headers.get('content-type') || '')) cv.hidden = false;
    }).catch(function () {});
  }

  /* ---- guestbook: open GitHub issues whose title starts with "Guestbook" ---- */
  var gbLoaded = false;
  function gbMessage(list, text) {
    list.textContent = '';
    var li = document.createElement('li');
    li.className = 'gb-empty';
    li.textContent = text;
    list.appendChild(li);
  }
  function loadGuestbook() {
    var list = document.getElementById('gb-list');
    if (!list || gbLoaded || !window.fetch) return;
    gbLoaded = true;
    gbMessage(list, 'Loading notes…');
    fetch('https://api.github.com/repos/Ishani018/isnaevy-site/issues?state=open&per_page=100')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (items) {
        var notes = items.filter(function (i) { return !i.pull_request && /^guestbook/i.test(i.title || ''); });
        if (!notes.length) { gbMessage(list, 'No notes yet. Be the first.'); return; }
        list.textContent = '';
        notes.slice(0, 30).forEach(function (n) {
          var li = document.createElement('li');
          var who = document.createElement('div');
          who.className = 'gb-who';
          who.textContent = '@' + n.user.login + ' · ' + new Date(n.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
          var msg = document.createElement('div');
          var text = (n.body || n.title.replace(/^guestbook:?\s*/i, '')).trim();
          msg.textContent = text.length > 280 ? text.slice(0, 277) + '…' : text;
          li.appendChild(who); li.appendChild(msg); list.appendChild(li);
        });
      })
      .catch(function () { gbLoaded = false; gbMessage(list, "Couldn't load notes right now. Try again in a bit."); });
  }
})();
