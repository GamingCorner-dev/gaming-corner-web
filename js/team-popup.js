/* Revisi 12 - Tombol "Staff" di atas tombol Music; membuka pop-up berisi susunan tim.
   Tutup dengan tombol X, klik di luar jendela, atau tombol Esc. */
(function () {
  'use strict';
  var modal = document.getElementById('team-modal');
  if (!modal) return;
  var panel = modal.querySelector('.team-modal__panel');
  var closeBtn = modal.querySelector('.team-modal__close');

  var fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'team-fab';
  fab.setAttribute('aria-haspopup', 'dialog');
  fab.setAttribute('aria-label', 'Open staff list');
  fab.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.6c2.6.1 4.5 1.9 4.5 4.4"/></svg>' +
    '<span class="team-fab__label">Staff</span>';
  var dock = document.querySelector('.gc-dock');
  if (!dock) { dock = document.createElement('div'); dock.className = 'gc-dock'; document.body.appendChild(dock); }
  dock.insertBefore(fab, dock.firstChild);   // Staff di atas Music

  var opener = null;
  function open() {
    opener = document.activeElement;
    modal.hidden = false;
    document.documentElement.classList.add('team-open');
    panel.scrollTop = 0;
    closeBtn.focus();
    watchAvatars();
  }
  function close() {
    modal.hidden = true;
    document.documentElement.classList.remove('team-open');
    stillAll();
    if (opener && opener.blur && opener.closest && opener.closest(".gc-dock")) opener.blur();   // dock menyelip lagi setelah pop-up ditutup
    else if (opener && opener.focus) opener.focus();
  }
  /* Revisi 186 - daftar staff di HP/tablet sentuh (terutama Android) lancar:
     Avatar kartun adalah SVG beranimasi. Kalau dipasang sebagai <img>, Android menjalankan animasinya lewat pewaktu sendiri
     yang sering tersendat / berhenti (sebagian bergerak, sebagian diam). Di layar sentuh, avatar dipasang LANGSUNG di halaman
     (inline SVG) sehingga animasinya dijalankan oleh mesin animasi halaman yang sama dengan animasi lain, dan hanya avatar yang
     sedang terlihat yang dijalankan (sisanya dijeda). Gerakan tiap avatar tetap sama persis. PC tidak berubah. */
  var touchLite = !!(window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches);
  var avatars = [], inlined = false, io = null;
  function still(src) { return src.replace(/\.svg$/, '-still.svg'); }
  if (touchLite) {
    Array.prototype.forEach.call(modal.querySelectorAll('.team__avatar-base'), function (img) {
      var anim = img.getAttribute('src');
      if (!/avatar-\d+\.svg$/.test(anim)) return;
      img.removeAttribute('loading');
      img.src = still(anim);            // gambar diam dulu (ringan), diganti SVG hidup saat pop-up dibuka
      img._anim = anim;
      avatars.push(img);
    });
  }
  /* ubah teks SVG supaya aman dipasang inline: id, nama animasi, dan selektor diberi awalan unik per avatar */
  function scopeSvg(txt, n, alt) {
    var pre = 'av' + n, ids = [], m, re = /\bid="([^"]+)"/g;
    while ((m = re.exec(txt))) ids.push(m[1]);
    var st = /<style>([\s\S]*?)<\/style>/.exec(txt), css = st ? st[1] : '';
    var rest = txt.replace(/<style>[\s\S]*?<\/style>/, '');
    ids.forEach(function (id) {
      var e = id.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      rest = rest.replace(new RegExp('\\bid="' + e + '"', 'g'), 'id="' + pre + '-' + id + '"')
                 .replace(new RegExp('url\\(#' + e + '\\)', 'g'), 'url(#' + pre + '-' + id + ')')
                 .replace(new RegExp('href="#' + e + '"', 'g'), 'href="#' + pre + '-' + id + '"');
      css = css.replace(new RegExp('#' + e + '(?![\\w-])', 'g'), '#' + pre + '-' + id);
    });
    var names = [], kre = /@keyframes\s+([\w-]+)/g;
    while ((m = kre.exec(css))) names.push(m[1]);
    names.forEach(function (k) {
      css = css.replace(new RegExp('(@keyframes\\s+)' + k + '(?![\\w-])', 'g'), '$1' + pre + '-' + k)
               .replace(new RegExp('(animation:\\s*)' + k + '(?![\\w-])', 'g'), '$1' + pre + '-' + k);
    });
    css = css.replace(/\.ring(?![\w-])/g, '#' + pre + ' .ring').replace(/\.sp(?![\w-])/g, '#' + pre + ' .sp')
             .replace(/\*\{/g, '#' + pre + ' *{');
    rest = rest.replace(/<svg\b([^>]*)>/, function (all, attrs) {
      attrs = attrs.replace(/\s(width|height)="[^"]*"/g, '');
      return '<svg' + attrs + ' id="' + pre + '" class="team__avatar-base av-inline av-off" role="img" aria-label="' + alt + '"><style>' + css + '</style>';
    });
    return rest;
  }
  function inlineAll() {
    if (inlined || !touchLite || !window.fetch) return;
    inlined = true;
    avatars.forEach(function (img, i) {
      fetch(img._anim).then(function (r) { return r.ok ? r.text() : Promise.reject(); }).then(function (txt) {
        if (!img.parentNode) return;
        var holder = document.createElement('span');
        holder.innerHTML = scopeSvg(txt, i + 1, img.getAttribute('alt') || '');
        var svg = holder.firstElementChild;
        if (!svg || svg.tagName.toLowerCase() !== 'svg') return;
        img.parentNode.replaceChild(svg, img);
        img._svg = svg;
        if (io) io.observe(svg);
      }).catch(function () {});
    });
  }
  function watchAvatars() {
    if (!touchLite) return;
    inlineAll();
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(modal.querySelectorAll('.av-inline'), function (v) { v.classList.remove('av-off'); });
      return;
    }
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { e.target.classList.toggle('av-off', !e.isIntersecting); });
      }, { root: panel, threshold: 0.2 });
    }
    Array.prototype.forEach.call(modal.querySelectorAll('.av-inline'), function (v) { io.observe(v); });
  }
  function stillAll() {
    if (io) io.disconnect();
    Array.prototype.forEach.call(modal.querySelectorAll('.av-inline'), function (v) { v.classList.add('av-off'); });
  }
  fab.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  document.addEventListener('keydown', function (e) {
    if (modal.hidden) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') {                          // fokus tetap di dalam jendela
      var f = panel.querySelectorAll('button, a[href]');
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();

/* Revisi 195 - tombol "Support me": tahan tampilan "tertekan" sekitar 0,17 detik sebelum tautan dibuka di tab baru.
   Tanpa ini, tab baru langsung terbuka dan efek tertekan nyaris tidak sempat terlihat.
   Klik dengan Ctrl/Shift/Cmd atau tombol tengah tetap bekerja seperti biasa. */
(function () {
  'use strict';
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a.team__link') : null;
    if (!a || a.__gcGo || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    a.classList.add('is-pressed');
    setTimeout(function () {
      a.classList.remove('is-pressed');
      a.__gcGo = true;
      try { a.click(); } finally { a.__gcGo = false; }
    }, 170);
  }, true);
})();
