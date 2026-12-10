/* Tombol musik latar — file terpisah, main.js asli tidak diubah.
   - Musik mati saat halaman dibuka (browser memblokir suara otomatis); pengunjung menekan tombol untuk menyalakan.
   - Musik berhenti sementara saat klip video diputar, lalu lanjut sendiri setelah klip dihentikan.
   - Volume naik/turun halus (fade). */
(function () {
  'use strict';
  var SRC = 'assets/audio/gaming-aura.mp3';
  var VOLUME = 0.63;   // posisi geser (0-1); suara sebenarnya = VOLUME x VOLUME, supaya geseran kecil benar-benar pelan (telinga kita tidak mendengar volume secara lurus)
  function gain() { return VOLUME * VOLUME; }
  try { var sv = parseFloat(localStorage.getItem('gcMusicVol')); if (sv >= 0 && sv <= 1) VOLUME = sv; } catch (e) {}
  var FADE_MS = 450;

  // Tombol Staff & Music berbagi satu "dock" di tepi kiri layar (lihat css/dock.css)
  function getDock() {
    var d = document.querySelector('.gc-dock');
    if (!d) { d = document.createElement('div'); d.className = 'gc-dock'; document.body.appendChild(d); }
    return d;
  }

  var audio = new Audio();
  audio.src = SRC;
  audio.loop = true;
  audio.preload = 'none';
  audio.volume = 0;

  /* Revisi 196 - volume lewat Web Audio (GainNode).
     Di iPhone/iPad (Safari), audio.volume diabaikan: lagu selalu berbunyi penuh walau penggeser sudah di bawah.
     Karena itu suara disalurkan lewat 'gain node' yang bekerja di semua browser (HP dan PC).
     Dibuat saat pengunjung menyentuh/mengeklik layar (syarat browser agar audio boleh jalan). */
  var level = 0, ctx = null, gnode = null, routed = false;
  function setLevel(v) {
    level = Math.max(0, Math.min(1, v));
    if (routed && gnode) {
      try { gnode.gain.cancelScheduledValues(0); } catch (e) {}
      gnode.gain.value = level;
    } else { audio.volume = level; }
  }
  function ensureGraph(fromGesture) {
    if (routed) { if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} } return; }
    /* dibuat hanya saat pengunjung baru saja menyentuh/mengeklik; kalau dibuat tanpa itu, browser menahannya (suara bisa hilang) */
    var active = fromGesture || (navigator.userActivation && navigator.userActivation.isActive);
    if (!active) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      var src = ctx.createMediaElementSource(audio);
      gnode = ctx.createGain();
      gnode.gain.value = level;
      src.connect(gnode); gnode.connect(ctx.destination);
      audio.volume = 1;      // volume sebenarnya diatur oleh gain node
      routed = true;
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { routed = false; ctx = null; gnode = null; }
  }
  ['click', 'touchend', 'keydown'].forEach(function (n) {
    document.addEventListener(n, function () { ensureGraph(true); }, true);
  });

  // pembungkus 'music-btn' berisi: tombol nyala/mati + pengatur volume (volume hanya terlihat saat musik menyala)
  var btn = document.createElement('div');
  btn.className = 'music-btn';
  btn.setAttribute('role', 'group');
  btn.setAttribute('aria-label', 'Background music');
  btn.setAttribute('aria-pressed', 'false');   // dipakai CSS
  var tog = document.createElement('button');
  tog.type = 'button';
  tog.className = 'music-btn__toggle';
  tog.setAttribute('aria-pressed', 'false');
  tog.setAttribute('aria-label', 'Play background music');
  tog.innerHTML =
    '<span class="music-btn__eq" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg></span>' +
    '<span class="music-btn__off" aria-hidden="true"></span>' +
    '<span class="music-btn__label">Music</span>';
  btn.appendChild(tog);
  var vol = document.createElement('div');
  vol.className = 'music-vol';
  vol.innerHTML =
    '<svg class="music-vol__ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5z"/><path class="w1" d="M15.5 9a4 4 0 0 1 0 6"/><path class="w2" d="M18.3 6.5a8 8 0 0 1 0 11"/></svg>' +
    '<input class="music-vol__range" type="range" min="0" max="100" step="1" aria-label="Music volume">';
  btn.appendChild(vol);
  getDock().appendChild(btn);
  var range = vol.querySelector('input');
  function paintVol() {
    var v = Math.round(VOLUME * 100);
    range.value = v;
    range.style.setProperty('--v', v + '%');
    vol.classList.toggle('is-muted', v === 0);
    vol.classList.toggle('is-low', v > 0 && v < 50);
  }
  paintVol();
  range.addEventListener('input', function () {
    VOLUME = range.value / 100;
    paintVol();
    clearInterval(fadeTimer);
    ensureGraph(true);
    if (wanted && !audio.paused) setLevel(gain());
    try { localStorage.setItem('gcMusicVol', String(VOLUME)); } catch (e) {}
  });

  var wanted = false;        // pengunjung ingin musik menyala
  var pausedByVideo = false; // sedang berhenti karena klip diputar
  var fadeTimer = null;

  function fadeTo(target, done) {
    clearInterval(fadeTimer);
    var start = level, t0 = Date.now();
    fadeTimer = setInterval(function () {
      var k = Math.min(1, (Date.now() - t0) / FADE_MS);
      setLevel(start + (target - start) * k);
      if (k >= 1) { clearInterval(fadeTimer); if (done) done(); }
    }, 30);
  }

  function render() {
    var on = wanted;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    tog.setAttribute('aria-pressed', on ? 'true' : 'false');
    tog.setAttribute('aria-label', on ? 'Music volume' : 'Play background music');
  }

  /* Revisi 136 - lagu lanjut dari detik terakhir saat pindah halaman (Page 1 <-> Page 2), tidak mengulang dari awal.
     Posisi disimpan selama kunjungan (sessionStorage) dan dipakai saat musik mulai di halaman berikutnya. */
  var POSKEY = 'gcMusicPos', posApplied = false, lastSave = 0;
  function savePos() {
    try { if (audio.currentTime > 0.5) sessionStorage.setItem(POSKEY, String(audio.currentTime)); } catch (e) {}
  }
  function applyPos() {
    if (posApplied) return; posApplied = true;
    var t = 0; try { t = parseFloat(sessionStorage.getItem(POSKEY)) || 0; } catch (e) {}
    if (t <= 0.5) return;
    function seek() { try { if (!audio.duration || t < audio.duration - 1) audio.currentTime = t; else audio.currentTime = 0; } catch (e) {} }
    try { audio.currentTime = t; } catch (e) {}
    audio.addEventListener('loadedmetadata', seek, { once: true });
  }
  audio.addEventListener('timeupdate', function () { var n = Date.now(); if (n - lastSave > 1000) { lastSave = n; savePos(); } });
  window.addEventListener('pagehide', savePos);
  document.addEventListener('visibilitychange', function () { if (document.hidden) savePos(); });

  function start() {
    ensureGraph();
    applyPos();
    var p = audio.play();
    if (p && p.then) {
      p.then(function () { fadeTo(gain()); }).catch(function () { wanted = false; render(); });
    } else { fadeTo(gain()); }
  }
  function stop() {
    fadeTo(0, function () { audio.pause(); });
  }

  btn.addEventListener('click', function (e) {
    ensureGraph(true);
    if (vol.contains(e.target)) return;   // menggeser volume tidak mematikan musik
    /* Revisi 182 - tidak ada fitur mute: musik yang sudah menyala tidak bisa dimatikan lewat tombol.
       Klik tombol (saat musik menyala) hanya membuka pengatur volume; untuk menyunyikan, geser volume ke 0.
       Klik pertama (musik belum menyala, mis. browser memblokir suara otomatis) tetap menyalakan musik. */
    if (wanted) { keepOpen(); return; }
    wanted = true;
    pausedByVideo = false;
    render();
    persist();
    start();
  });
  /* Revisi 197 - pengatur volume tidak menutup sendiri saat sedang digeser.
     Dulu penutupnya hitung mundur 4 detik sejak tombol disentuh, tidak peduli penggeser masih dipakai.
     Sekarang hitungan diulang setiap kali penggeser disentuh/digeser, dan tidak menutup selama jari/mouse masih menahan penggeser.
     Penanda data-busy dibaca js/dock.js supaya penutup di sana (hitung mundur dan gulir layar) juga menunggu. */
  var volTimer = 0, dragging = false;
  function keepOpen() {
    btn.classList.add('is-open');
    btn.setAttribute('data-busy', '1');
    clearTimeout(volTimer);
    if (!dragging) volTimer = setTimeout(function () { btn.classList.remove('is-open'); btn.removeAttribute('data-busy'); }, 4000);
  }
  function dragStart() { dragging = true; keepOpen(); }
  function dragEnd() { if (dragging) { dragging = false; keepOpen(); } }
  vol.addEventListener('pointerdown', dragStart);
  vol.addEventListener('touchstart', dragStart, { passive: true });
  ['pointerup', 'pointercancel', 'touchend', 'touchcancel', 'blur'].forEach(function (n) { window.addEventListener(n, dragEnd, true); });
  ['input', 'change', 'keydown', 'pointermove', 'touchmove'].forEach(function (n) {
    range.addEventListener(n, function () { if (n === 'pointermove' && !dragging) return; keepOpen(); }, { passive: true });
  });

  /* Revisi 135 - tombol HOME / SHOP di opening menyalakan musik otomatis.
     Status musik (nyala/mati) diingat selama kunjungan, jadi halaman Shop ikut memutar musik begitu dibuka.
     Kalau browser memblokir suara otomatis di halaman baru, musik menyala pada sentuhan/klik pertama. */
  function persist() { try { sessionStorage.setItem('gcMusicOn', wanted ? '1' : '0'); } catch (e) {} }
  window.__gcMusic = {
    on: function () {
      if (wanted) return;
      wanted = true; pausedByVideo = false; render(); persist(); start();
    }
  };
  (function resume() {
    var on = false;
    try { on = sessionStorage.getItem('gcMusicOn') === '1'; } catch (e) {}
    if (!on) return;
    var p;
    try { applyPos(); p = audio.play(); } catch (e) { p = null; }
    function ok() { wanted = true; render(); fadeTo(gain()); }
    function arm() {
      var evs = ['pointerdown', 'keydown', 'touchstart'];
      function go(e) {
        evs.forEach(function (n) { document.removeEventListener(n, go, true); });
        if (e && e.target && btn.contains(e.target)) return;   // pengunjung menekan tombol Music sendiri: biarkan tombol bekerja normal
        if (!wanted) { wanted = true; pausedByVideo = false; render(); start(); }
      }
      evs.forEach(function (n) { document.addEventListener(n, go, true); });
    }
    if (p && p.then) { p.then(ok).catch(arm); }
    else if (p === null) { arm(); } else { ok(); }
  })();

  // klip video diputar -> musik berhenti sementara; klip berhenti -> musik lanjut
  document.addEventListener('play', function (e) {
    if (e.target && e.target.tagName === 'VIDEO' && wanted && !audio.paused) {
      pausedByVideo = true;
      stop();
    }
  }, true);
  function videoGone(e) {
    if (e.target && e.target.tagName === 'VIDEO' && pausedByVideo && wanted) {
      pausedByVideo = false;
      start();
    }
  }
  document.addEventListener('pause', videoGone, true);
  document.addEventListener('ended', videoGone, true);

  // tab disembunyikan -> jeda; tab dibuka lagi -> lanjut
  document.addEventListener('visibilitychange', function () {
    if (!wanted || pausedByVideo) return;
    if (document.hidden) { audio.pause(); }
    else { start(); }
  });
})();
