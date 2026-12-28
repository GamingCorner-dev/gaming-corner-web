/* Revisi 83 - kartu ala Shopee (gambar inisial, nama, harga, tombol + Add).
   Revisi 79 - daftar item Revinz Store, stok otomatis dari Google Sheet.
   - Daftar langsung tampil dari data cadangan (js/store-data.js), lalu diperbarui dari Google Sheet yang diterbitkan ke web (CSV).
   - Stok 0 di sheet = item "Habis". Sel stok kosong = stok tidak dibatasi. Baris yang dihapus dari sheet = item hilang dari website.
   - Kalau Google tidak bisa dibuka atau isi sheet tidak sesuai, daftar cadangan tetap dipakai (toko tidak kosong).
   Keranjang, IGN, QR, dan WhatsApp ditangani js/revin-cart.js (file ini dimuat SEBELUM revin-cart.js). */
(function () {
  'use strict';
  var SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSSh9eFpSDyEKJBw_OXj8FGwM4Zp84lH63HX3fVr8RuZmD1moeFSb7LzUNPXiMu0PLl5HAm8DfRJBYE/pub?gid=1308764700&single=true&output=csv';
  var root = document.getElementById('st-root');
  if (!root) return;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }

  /* data cadangan -> bentuk umum: [{title, items:[{n, s, p, r}]}]  (s: null = tanpa batas, 0 = habis) */
  function fromBackup() {
    var d = window.GC_STORE; if (!d) return [];
    return d.map(function (c) { return { title: c.title, items: c.items.map(function (it) { return { n: it[0], s: it[1] > 0 ? it[1] : null, p: it[2], r: it[3] }; }) }; });
  }

  /* pembaca CSV (mendukung tanda kutip dan koma di dalam sel) */
  function parseCSV(text) {
    var rows = [], row = [], f = '', q = false, i, c;
    text = text.replace(/^﻿/, '');
    for (i = 0; i < text.length; i++) {
      c = text.charAt(i);
      if (q) {
        if (c === '"') { if (text.charAt(i + 1) === '"') { f += '"'; i++; } else q = false; } else f += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
      else if (c !== '\r') f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  /* kolom Foto: link Google Drive (dibagikan "Anyone with the link") diubah jadi alamat gambar; link gambar biasa dipakai apa adanya */
  function photoUrl(v) {
    v = String(v || '').trim(); if (!/^https?:\/\//i.test(v)) return '';
    var m = v.match(/drive\.google\.com\/file\/d\/([\w-]+)/) || v.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?[^#]*\bid=([\w-]+)/) || v.match(/docs\.google\.com\/uc\?[^#]*\bid=([\w-]+)/);
    return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w500' : v;
  }
  function digits(s) { var d = String(s || '').replace(/[^0-9]/g, ''); return d === '' ? null : parseInt(d, 10); }

  function fromCSV(text) {
    var rows = parseCSV(text); if (rows.length < 2) return null;
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    function col() { for (var a = 0; a < arguments.length; a++) { var x = head.indexOf(arguments[a]); if (x >= 0) return x; } return -1; }
    /* judul kolom sheet boleh bahasa Indonesia atau Inggris */
    var iK = col('kategori', 'category'), iN = col('nama item', 'item name', 'item'), iS = col('stok', 'stock'), iP = col('harga php', 'price php', 'php'), iR = col('harga idr', 'price idr', 'idr'), iF = col('foto', 'photo', 'gambar', 'image', 'picture');
    if (iK < 0 || iN < 0 || iS < 0 || iR < 0) return null;
    var cats = [], map = {};
    for (var r = 1; r < rows.length; r++) {
      var row = rows[r], name = (row[iN] || '').trim(), idr = digits(row[iR]);
      if (!name || idr === null) continue;            // baris kosong / tanpa harga dilewati
      var title = (row[iK] || '').trim() || 'Lainnya';
      var st = (row[iS] || '').trim().toLowerCase(), s;
      if (st === '') s = null; else if (/^habis|^sold|^kosong/.test(st)) s = 0; else { s = digits(st); if (s === null) s = null; }
      if (!map[title]) { map[title] = { title: title, items: [] }; cats.push(map[title]); }
      map[title].items.push({ n: name, s: s, p: iP >= 0 ? (digits(row[iP]) || 0) : 0, r: idr, f: iF >= 0 ? photoUrl(row[iF]) : '' });
    }
    var total = cats.reduce(function (a, c) { return a + c.items.length; }, 0);
    return total >= 10 ? cats : null;                 // terlalu sedikit = dianggap salah baca, pakai cadangan
  }

  var HUES = [38, 200, 280, 150, 340, 20, 220, 90, 310, 170, 55, 250, 10];
  function ini(n) { var w = String(n).replace(/[^A-Za-z0-9 ]/g, '').split(' ').filter(Boolean); return (w[0] || '?').slice(0, 1) + (w[1] ? w[1].slice(0, 1) : ''); }
  var cat = 'all', term = '';

  function build(data) {
    var used = {}, html = '<div class="st-tools">' +
      '<input id="st-q" class="rc-input st-search" type="search" placeholder="Search items..." autocomplete="off" aria-label="Search items" value="' + esc(term) + '">' +
      '<div class="st-chips" role="group" aria-label="Category"><button type="button" class="st-chip' + (cat === 'all' ? ' is-on' : '') + '" data-cat="all">All</button>';
    data.forEach(function (c, i) { html += '<button type="button" class="st-chip' + (String(i) === cat ? ' is-on' : '') + '" data-cat="' + i + '">' + esc(c.title) + '</button>'; });
    html += '</div></div><div id="st-list">';
    data.forEach(function (c, ci) {
      html += '<section class="st-cat" data-cat="' + ci + '"><h3 class="info__head st-cat__head">' + esc(c.title) + ' <span>' + c.items.length + (c.items.length === 1 ? ' item' : ' items') + '</span></h3><ul class="info__list rc-list">';
      c.items.forEach(function (it) {
        var id = 's-' + slug(c.title + '-' + it.n), k = 1, base = id; while (used[id]) { k++; id = base + '-' + k; } used[id] = 1;
        var out = it.s === 0, max = out ? 0 : (it.s > 0 ? it.s : 99);
        var low = (!out && it.s > 0 && it.s <= 2) ? '<i class="st-low">Only ' + it.s + ' left</i>' : '';
        html += '<li class="rc-row st-row' + (out ? ' is-out' : '') + '" data-id="' + id + '" data-name="' + esc(it.n) + '" data-price="' + it.r + '" data-php="' + it.p + '" data-max="' + max + '" data-search="' + esc(it.n.toLowerCase()) + '"' + (it.f ? ' data-img="' + esc(it.f) + '"' : '') + '>' +
          '<span class="st-art" style="--h:' + HUES[ci % HUES.length] + '" aria-hidden="true">' + (it.f ? '<img class="st-img" src="' + esc(it.f) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '') + '<b>' + esc(ini(it.n)) + '</b>' + low + '<small>' + esc(c.title.split(' ').slice(0, 3).join(' ')) + '</small></span>' +
          '<span class="rc-row__name">' + esc(it.n) + (out ? '<small class="st-stock st-stock--out">Sold out</small>' : (it.s > 0 ? '<small class="st-stock">Stock ' + it.s + '</small>' : '')) + '</span>' +
          '<span class="rc-row__price"></span>' +
          '<div class="rc-step"><button type="button" class="rc-step__btn" data-act="minus" aria-label="Decrease ' + esc(it.n) + '">&minus;</button><output class="rc-step__qty">0</output><button type="button" class="rc-step__btn" data-act="plus" aria-label="Increase ' + esc(it.n) + '"' + (out ? ' disabled' : '') + '>+</button></div></li>';
      });
      html += '</ul></section>';
    });
    html += '</div><p class="st-empty" id="st-empty" hidden>No items found. Try another word.</p>';
    root.innerHTML = html;
    if (cat !== 'all' && !data[parseInt(cat, 10)]) cat = 'all';
    apply();
  }

  function apply() {
    var qEl = document.getElementById('st-q'), empty = document.getElementById('st-empty'), any = false;
    var t = (qEl ? qEl.value : '').trim().toLowerCase();
    Array.prototype.forEach.call(root.querySelectorAll('.st-cat'), function (s) {
      var inCat = cat === 'all' || s.getAttribute('data-cat') === cat, shown = 0;
      Array.prototype.forEach.call(s.querySelectorAll('.st-row'), function (r) {
        var ok = inCat && (!t || r.getAttribute('data-search').indexOf(t) !== -1);
        r.hidden = !ok; if (ok) shown++;
      });
      s.hidden = shown === 0; if (shown) any = true;
    });
    if (empty) empty.hidden = any;
  }

  root.addEventListener('input', function (e) { if (e.target && e.target.id === 'st-q') { term = e.target.value; apply(); } });
  root.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('.st-chip') : null; if (!b) return;
    cat = b.getAttribute('data-cat');
    Array.prototype.forEach.call(root.querySelectorAll('.st-chip'), function (c) { c.classList.toggle('is-on', c === b); });
    apply();
  });

  /* gambar yang berhasil dimuat menutupi huruf inisial; kalau gagal, gambar dibuang dan huruf tetap tampil */
  root.addEventListener('load', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('st-img') && t.parentNode) { t.parentNode.classList.add('has-img'); if (window.gcCartRescan) window.gcCartRescan(); } }, true);
  root.addEventListener('error', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('st-img') && t.parentNode) t.parentNode.removeChild(t); }, true);

  /* Revisi 125 - klik foto item: pop-up foto utuh (tidak terpotong, tanpa zoom) + nama, harga, tombol Add.
     Foto yang lebih besar baru dimuat saat diklik (versi kecil tampil dulu), jadi halaman tetap ringan. */
  var lb = null, lbRow = null;
  function bigUrl(u) { return String(u).replace(/([?&]sz=)w\d+/, '$1w1000'); }
  function rowById(id) { return root.querySelector('.st-row[data-id="' + id + '"]'); }
  function lbSync() {
    var row = lbRow && rowById(lbRow); if (!row) return;
    var q = parseInt((row.querySelector('.rc-step__qty') || {}).textContent, 10) || 0, plus = row.querySelector('[data-act="plus"]');
    lb.qty.textContent = q; lb.stepper.classList.toggle('has-q', q > 0);
    lb.plus.disabled = !plus || plus.disabled; lb.add.disabled = !plus || plus.disabled;
  }
  function lbClose() {
    if (!lb || lb.el.hidden) return;
    lb.el.hidden = true; document.documentElement.classList.remove('lb-open'); lb.img.removeAttribute('src'); lbRow = null;
  }
  function lbBuild() {
    var el = document.createElement('div'); el.className = 'st-lb'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Item photo');
    el.innerHTML = '<div class="st-lb__bg" data-lb-close></div><div class="st-lb__box">' +
      '<button type="button" class="st-lb__x" data-lb-close aria-label="Close photo">&times;</button>' +
      '<div class="st-lb__stage"><img class="st-lb__img" alt="" draggable="false"></div>' +
      '<div class="st-lb__bar"><div class="st-lb__info"><b class="st-lb__name"></b><span class="st-lb__price"></span></div>' +
      '<div class="st-lb__stepper"><button type="button" class="st-lb__add">+ Add</button><span class="st-lb__ctl"><button type="button" class="st-lb__minus" aria-label="Decrease">&minus;</button><output class="st-lb__qty">0</output><button type="button" class="st-lb__plus" aria-label="Increase">+</button></span></div></div></div>';
    document.body.appendChild(el);
    lb = { el: el, stage: el.querySelector('.st-lb__stage'), img: el.querySelector('.st-lb__img'), name: el.querySelector('.st-lb__name'), price: el.querySelector('.st-lb__price'),
           stepper: el.querySelector('.st-lb__stepper'), add: el.querySelector('.st-lb__add'), plus: el.querySelector('.st-lb__plus'), minus: el.querySelector('.st-lb__minus'), qty: el.querySelector('.st-lb__qty') };
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t.closest) return;
      if (t.closest('[data-lb-close]') || t === lb.stage) { lbClose(); return; }
      var row = lbRow && rowById(lbRow); if (!row) return;
      var act = t.closest('.st-lb__add, .st-lb__plus') ? 'plus' : (t.closest('.st-lb__minus') ? 'minus' : '');
      if (act) { var b = row.querySelector('[data-act="' + act + '"]'); if (b && !b.disabled) b.click(); setTimeout(lbSync, 30); }
    });
    document.addEventListener('keydown', function (e) { if (lb && !lb.el.hidden && e.key === 'Escape') lbClose(); });
  }
  function lbOpen(row) {
    if (!lb) lbBuild();
    var small = row.getAttribute('data-img'); if (!small) return;
    lbRow = row.getAttribute('data-id');
    lb.name.textContent = row.getAttribute('data-name') || '';
    var rp = parseInt(row.getAttribute('data-price'), 10) || 0, ph = parseInt(row.getAttribute('data-php'), 10) || 0;
    lb.price.textContent = 'Rp ' + rp.toLocaleString('id-ID') + (ph ? '  ·  PHP ' + ph.toLocaleString('en-US') : '');
    lb.img.src = small; lb.stage.classList.remove('is-loading');
    var big = bigUrl(small);
    if (big !== small) {
      lb.stage.classList.add('is-loading'); var im = new Image(), id = lbRow;
      im.onload = function () { if (lbRow === id) { lb.img.src = big; lb.stage.classList.remove('is-loading'); } };
      im.onerror = function () { lb.stage.classList.remove('is-loading'); };
      im.src = big;
    }
    lb.el.hidden = false; document.documentElement.classList.add('lb-open'); lbSync();
    try { lb.el.querySelector('.st-lb__x').focus({ preventScroll: true }); } catch (e) {}
  }
  root.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('.st-art.has-img') : null; if (!a) return;
    var row = a.closest('.st-row'); if (row) lbOpen(row);
  });

  build(fromBackup());                                  // langsung tampil

  if (window.fetch && SHEET_URL) {                      // lalu perbarui dari Google Sheet
    fetch(SHEET_URL, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then(function (t) {
        var data = fromCSV(t); if (!data) return;
        build(data);
        if (window.gcCartRescan) window.gcCartRescan();
      })
      .catch(function () { /* tetap pakai data cadangan */ });
  }
})();

/* Rev 226: blokir menu simpan gambar (klik kanan / tahan lama) dan drag pada foto item + foto besar (lightbox). */
(function () {
  function inPhoto(t) { return t && t.closest && t.closest('#st-root .st-art, .st-lb__stage, .st-lb__img'); }
  document.addEventListener('contextmenu', function (e) { if (inPhoto(e.target)) e.preventDefault(); }, true);
  document.addEventListener('dragstart', function (e) { if (inPhoto(e.target)) e.preventDefault(); }, true);
})();
