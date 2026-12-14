/* Revisi 200 - adegan isi Page 1 di opening: layar stik terbelah dua, lalu tampilan berganti saat di-scroll maju/mundur.
   Posisi scroll (p) dari js/gate3d.js: 0..1 = kamera masuk layar dan layar terbelah, adegan ke-i berpusat di p = 2 + i.
   Satu kotak kaca pada satu waktu (seperti anas.codes): yang berikutnya datang dari jauh sambil berputar menghadap depan,
   yang sudah lewat berputar, membesar, terbang melewati kamera dan hilang. */
(function () {
  'use strict';
  var gate = document.querySelector('.gc-gate'); if (!gate) return;
  var FORM = 'https://docs.google.com/forms/d/e/1FAIpQLScwtspIp4-EGSRzdDNWn163uytkiciXBWcdVxS6nHu5uU5eJA/viewform';
  var DONORS = [['1', 'Ara', 'Rp 15.000.000'], ['2', 'Excel', 'Rp 5.000.000'], ['3', 'Mubaz', 'Rp 500.000'], ['4', 'Dopen skuy', 'Rp 200.000'], ['5', 'Olaf', 'Rp 75.000']];
  function vid(n, ar) { return { vid: 'assets/video/gate-' + n + '.mp4', poster: 'assets/img/gate-' + n + '-poster.jpg', ar: ar || '16/9' }; }
  var SC = [
    { k: 'Est. 27 July 2025 · Discord community', h: 'Gaming Corner', p: 'Your ultimate hangout spot to play, chill, and connect. Squad up, make friends, join tournaments and win prizes in giveaways.', cards: [{ img: 'assets/img/logo-512.webp', cls: 'logo', ar: '1/1' }], cols: 1, btn: ['Join Discord', 'https://discord.gg/dUuStQt33Z'], tint: [1.05, .95, .82] },
    { k: '01 — About us', h: 'Started by friends. Built for everyone.', p: 'Gaming Corner was founded on 27 July 2025 as a Discord server by a group of gamer friends.', chips: [{ t: 'Play together' }, { t: 'Make friends' }, { t: 'Join events' }, { t: 'Win giveaways' }], cards: [vid('gamer')], cols: 1, cls: 'about', tint: [.86, .9, 1.16] },
    { k: '02 — Tournaments & events', h: 'Compete. Win. Repeat.', chips: [{ t: 'Register for VD Tournament', href: FORM }, { t: 'Register for CS2 Quiz · Coming soon', go: '#contact' }], btn: ['See tournaments', '#tournaments'], cards: [vid('vd', '3/2')], cols: 1, cls: 'tour', tint: [1.12, .86, 1.06] },
    { k: '03 — Roblox Items', h: 'Dress your avatar', cards: [{ img: 'assets/img/shirt-bw.png', cls: 'fit', ar: '1/1' }, { img: 'assets/img/pants-bw.png', cls: 'fit', ar: '1/1' }, { img: 'assets/img/shirt-gray.png', cls: 'fit', ar: '1/1' }, { img: 'assets/img/pants-gray.png', cls: 'fit', ar: '1/1' }], cols: 2, cls: 'roblox', btn: ['Open Shop', 'shop.html'], tint: [1.1, 1.0, .8] },
    { k: '04 — Official Merch', h: 'Wear the corner', cards: [{ img: 'assets/img/tshirt.jpg', ar: '1/1' }, { img: 'assets/img/mousepad.jpg', ar: '1/1' }], cols: 2, cls: 'merch', btn: ['See merch', '#shop'], tint: [.9, 1.05, 1.12] },
    { k: '05 — Games', h: 'Multiple games. One server.', p: "From ranked tactical shooters to laid-back social worlds, there's always a lobby to jump into.", cards: [vid('cs2'), vid('csgo'), vid('ml'), vid('roblox')], cols: 2, cls: 'games', btn: ['Play mini games', 'games.html'], tint: [1.0, .9, 1.2] },
    { k: '06 — Support us', h: 'Hall of supporters', p: 'Thank you to everyone who has backed our journey. Your donations keep the server running and the events alive.', cards: [{ donors: 1, ar: 'auto' }], cols: 1, cls: 'support', btn: ['Donate here', '#support'], tint: [1.1, .95, .85] },
    { k: '07 — Partnership', h: 'Touch Gang Indo', p: 'Our partner community: a Discord-based group built around Touch 4games.', cards: [{ img: 'assets/img/partnership-tgi.jpg', cls: 'small tgi', ar: '1/1' }], cols: 1, tint: [.9, .96, 1.15] },
    { k: '08 — Contact', h: 'Talk to us', p: 'Scan to chat with us on WhatsApp for tournament registration, merch orders, partnerships, donations or any other question.', cards: [{ img: 'assets/img/whatsapp-qr.png', cls: 'qr small', ar: '1/1' }], cols: 1, tint: [1.05, 1.0, .92] }
  ];
  var N = SC.length;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function pill(tag, cls, attrs, label) { return '<' + tag + ' class="gc-pill ' + cls + '"' + attrs + '><span class="gc-pill__fill"></span><span class="gc-pill__tx">' + label + '</span></' + tag + '>'; }
  function chipHtml(c) {
    var base = 'gc-pill--ghost gc-sc__chip';
    if (c.href) return pill('a', base + ' gc-sc__chip--act', ' href="' + c.href + '" target="_blank" rel="noopener"', esc(c.t));
    if (c.go) return pill('button', base + ' gc-sc__chip--act', ' type="button" data-go="' + c.go + '"', esc(c.t));
    return pill('span', base, '', esc(c.t));
  }
  function cardHtml(c) {
    var inner;
    if (c.vid) inner = '<video muted loop playsinline preload="none" poster="' + c.poster + '" data-src="' + c.vid + '"></video>';
    else if (c.donors) inner = '<p class="gc-sc__dk">Top supporters</p><ol class="gc-sc__dl">' + DONORS.map(function (d) { return '<li><span class="gc-sc__dr">' + d[0] + '</span><span class="gc-sc__dn">' + esc(d[1]) + '</span><span class="gc-sc__da">' + esc(d[2]) + '</span></li>'; }).join('') + '</ol>';
    else inner = '<img src="' + c.img + '" alt="" loading="lazy" decoding="async">';
    var cls = c.cls ? c.cls.split(' ').map(function (x) { return ' gc-sc__card--' + x; }).join('') : '';
    return '<div class="gc-sc__card' + (c.vid ? ' gc-sc__card--vid' : '') + (c.donors ? ' gc-sc__card--donors' : '') + cls + '"' + (c.ar && c.ar !== 'auto' ? ' style="--ar:' + c.ar + '"' : '') + '>' + inner + '</div>';
  }
  var root = document.createElement('div'); root.className = 'gc-sc'; root.setAttribute('aria-hidden', 'true');
  var html = '', ci = 0;
  SC.forEach(function (s) {
    if (s.cards) { s.rev = ci % 2 === 1; ci++; }
    html += '<section class="gc-sc__s' + (s.cls ? ' gc-sc__s--' + s.cls : '') + (s.rev ? ' gc-sc__s--rev' : '') + '"><div class="gc-sc__head"><p class="gc-sc__k">' + esc(s.k) + '</p><h2 class="gc-sc__h">' + esc(s.h) + '</h2>' + (s.p ? '<p class="gc-sc__p">' + esc(s.p) + '</p>' : '') +
      (s.chips ? '<div class="gc-sc__chips">' + s.chips.map(chipHtml).join('') + '</div>' : '') +
      (s.btn ? (s.btn[1].charAt(0) === '#' ? pill('button', 'gc-pill--solid gc-sc__btn', ' type="button" data-go="' + s.btn[1] + '"', esc(s.btn[0])) : pill('a', 'gc-pill--solid gc-sc__btn', ' href="' + s.btn[1] + '"' + (/^https?:/.test(s.btn[1]) ? ' target="_blank" rel="noopener"' : ''), esc(s.btn[0]))) : '') + '</div>' +
      (s.cards ? '<div class="gc-sc__cards' + (s.cards.some(function (c) { return /qr/.test(c.cls || ''); }) ? ' is-flat' : '') + '" style="--cols:' + s.cols + '">' + s.cards.map(cardHtml).join('') + '</div>' : '') + '</section>';
  });
  html += '<div class="gc-sc__dots">' + SC.map(function () { return '<i></i>'; }).join('') + '</div>' + pill('button', 'gc-pill--ghost gc-sc__skip', ' type="button"', 'Skip to Home &rarr;') + '<div class="gc-sc__hint">Scroll</div>';
  root.innerHTML = html; gate.appendChild(root);
  var scenes = [].slice.call(root.querySelectorAll('.gc-sc__s')).map(function (el, i) { return { solo: !!SC[i].solo, rev: !!SC[i].rev, el: el, head: el.querySelector('.gc-sc__head'), cards: [].slice.call(el.querySelectorAll('.gc-sc__card')), vids: [].slice.call(el.querySelectorAll('video')), vis: false }; });
  var dots = [].slice.call(root.querySelectorAll('.gc-sc__dots i')), hint = root.querySelector('.gc-sc__hint');
  function cl(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function sst(a, b, x) { var t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  var mqPhone = window.matchMedia ? matchMedia('(max-width:720px),(max-aspect-ratio:1/1)') : { matches: false };
  var mqRM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  function vplay(sc, want) {
    sc.vids.forEach(function (v) {
      if (want && !v.getAttribute('src')) v.setAttribute('src', v.getAttribute('data-src'));
      if (want && !sc.playing) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
      else if (!want && sc.playing) v.pause();
    });
    sc.playing = want;
  }
  var ptr = { x: 0, y: 0, on: false };
  window.addEventListener('pointermove', function (e) { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; }, { passive: true });
  window.addEventListener('pointerdown', function (e) { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function (e) { if (e.pointerType === 'touch') ptr.on = false; }, { passive: true }); });
  document.documentElement.addEventListener('pointerleave', function () { ptr.on = false; });
  window.addEventListener('touchmove', function (e) { var t0 = e.touches[0]; if (t0) { ptr.x = t0.clientX; ptr.y = t0.clientY; ptr.on = true; } }, { passive: true });
  window.addEventListener('touchend', function () { ptr.on = false; }, { passive: true });
  var L3 = { a: 0, x: 0, y: 0, h: 1, rx: 0, ry: 0 };
  function update(p, S) {
    L3.a = 0;
    root.classList.toggle('is-on', p > 0.93);
    root.classList.toggle('is-scn', p > 1.4);
    var ph = mqPhone.matches, rm = mqRM.matches, t = S.t || 0;
    var A_IN = ph ? 45 : 62, A_OUT = ph ? 38 : 48, BOB = ph ? 14 : 18, act = -1;
    scenes.forEach(function (sc, i) {
      var d = p - (2 + i), ad = Math.abs(d), on = d > -1.02 && d < 1;
      if (sc.vids.length && d > -2.2 && d < 1.3) sc.vids.forEach(function (v) { if (!v.getAttribute('src')) v.setAttribute('src', v.getAttribute('data-src')); });
      if (on !== sc.vis) { sc.vis = on; sc.el.classList.toggle('is-vis', on); if (!on) { sc.el.classList.remove('is-act'); sc.head.style.opacity = 0; sc.cards.forEach(function (c) { c.parentNode.style.opacity = 0; }); } }
      if (!on) { if (sc.playing) vplay(sc, false); return; }
      var isAct = ad < 0.35; sc.el.classList.toggle('is-act', isAct); if (ad < 0.5) act = i;
      var hs = d < 0 ? 1 + d * 0.12 : 1 + d * 0.55;
      sc.head.style.opacity = cl(1 - (d > 0 ? d * 6.5 : ad * 3.2), 0, 1).toFixed(3);
      sc.head.style.transform = 'translate3d(0,' + (d * 30).toFixed(1) + 'px,0) scale(' + hs.toFixed(3) + ')';
      if (!sc.cards.length) return;
      var w = sc.cards[0].parentNode, flat = w.classList.contains('is-flat');
      var z, ty, op, rv = sc.rev ? 1 : -1, yaw;
      if (d < 0) { var a = -d; z = -a * 2600; ty = a * 24; op = 1 - sst(.3, .75, a); yaw = rv * A_IN * sst(0, 1, a); }
      else { z = d * 1500; ty = ph ? d * 240 : -d * 20; op = 1 - sst(.3, .55, d); yaw = -rv * A_OUT * sst(0, .55, d); }
      /* diam = lurus menghadap kamera, hanya melayang naik turun; miring hanya saat kursor/jari berada di atas kotak */
      var bob = rm ? 0 : Math.sin(t * 1.5 + i * 1.7) * BOB;
      var dt = Math.min(.1, Math.max(0, t - (sc.lt == null ? t : sc.lt))); sc.lt = t;
      var tgx = 0, tgy = 0, hov = false;
      if (!rm && !flat && isAct && ptr.on) {
        var r = w.getBoundingClientRect();
        if (ptr.x >= r.left && ptr.x <= r.right && ptr.y >= r.top && ptr.y <= r.bottom && r.width > 0) { tgx = cl((ptr.x - (r.left + r.right) / 2) / (r.width / 2), -1, 1); tgy = cl((ptr.y - (r.top + r.bottom) / 2) / (r.height / 2), -1, 1); hov = true; }
      }
      var k = 1 - Math.exp(-dt * (hov ? 12 : 8));
      sc.hx = (sc.hx || 0) + (tgx - (sc.hx || 0)) * k; sc.hy = (sc.hy || 0) + (tgy - (sc.hy || 0)) * k;
      var HT = ph ? 7 : 9;
      var rx = flat ? 0 : -sc.hy * HT, ry = flat ? yaw * .5 : sc.hx * HT + yaw;
      w.style.opacity = op.toFixed(3);
      w.style.transform = 'translate3d(0,' + (ty + bob).toFixed(1) + 'px,' + z.toFixed(1) + 'px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
      w.style.zIndex = '1';
      if (sc.is3d == null) sc.is3d = !!w.querySelector('.gc-sc__card--logo');
      if (sc.is3d) { var lc = w.querySelector('.gc-sc__card--logo'), lr = lc.getBoundingClientRect(), VH = window.innerHeight || 1; if (lr.height > 1) { L3.a = cl(op, 0, 1); L3.x = ((lr.left + lr.right) / 2 - (window.innerWidth || 1) / 2) / VH; L3.y = (VH / 2 - (lr.top + lr.bottom) / 2) / VH; L3.h = lr.height / VH; L3.rx = rx * Math.PI / 180; L3.ry = ry * Math.PI / 180; } }
      w.style.setProperty('--sh', (50 + sc.hx * 38 + (hov ? 0 : Math.sin(t * .9 + i) * 34) + yaw * 1.2).toFixed(0) + '%');
      if (sc.vids.length) vplay(sc, !rm && op > 0.05);
    });
    dots.forEach(function (d, i) { d.classList.toggle('on', i === Math.round(cl(p - 2, 0, N - 1))); });
    hint.textContent = p > 2 + N - 1 - 0.3 ? 'Scroll to enter Home' : 'Scroll';
  }
  function tint(p) {
    var x = cl(p - 2, 0, N - 1), i = Math.floor(x), j = Math.min(N - 1, i + 1), f = x - i, a = SC[i].tint, b = SC[j].tint;
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  }
  root.querySelector('.gc-sc__skip').addEventListener('click', function () { if (window.__gate && window.__gate.enterHome) window.__gate.enterHome(); });
  root.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-go]'); if (!b) return;
    var id = b.getAttribute('data-go');
    if (window.__gate && window.__gate.enterHome) window.__gate.enterHome(function () { setTimeout(function () { var t = document.querySelector(id); if (t) t.scrollIntoView({ behavior: 'smooth' }); }, 200); });
  });
  window.__gScn = { logo: L3, N: N, update: update, tint: tint, setPtr: function (x, y, on) { ptr.x = x; ptr.y = y; ptr.on = on !== false; } };
})();
