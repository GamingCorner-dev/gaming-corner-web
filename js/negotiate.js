/* Price Negotiation: formulir kecil, lalu pesan WhatsApp terisi otomatis ke Revinz Store */
(function () {
  'use strict';
  var WA_NUMBER = '6281255424543';   /* nomor WhatsApp Revinz Store, format 62..., tanpa + dan spasi */
  var IGN_KEY = 'gcRevinIGN';
  var root = document.getElementById('v-negotiate');
  if (!root) return;
  var cat = root.querySelector('[data-neg-cat]'), item = root.querySelector('[data-neg-item]'),
      offer = root.querySelector('[data-neg-offer]'), ign = root.querySelector('[data-neg-ign]'), srv = root.querySelector('[data-neg-srv]'),
      note = root.querySelector('[data-neg-note]'), send = root.querySelector('[data-neg-send]'),
      sel = root.querySelector('[data-neg-sel]');
  var SOURCES = { 'Sell Items': '#st-root' };   /* hanya Sell Items yang bisa dinegosiasi */
  function money(n) { return 'Rp ' + Number(n).toLocaleString('id-ID'); }
  function el(tag, text, attrs) { var e = document.createElement(tag); if (text) e.textContent = text; Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); return e; }
  function rowOpt(r) {
    var name = r.getAttribute('data-name') || '', price = r.getAttribute('data-price');
    return el('option', name + (price && +price ? '  \u2014  ' + money(price) : '') + (r.classList.contains('is-out') ? '  (out of stock)' : ''), { value: name, 'data-price': price || '' });
  }
  /* isi pilihan item dari daftar yang sudah ada di halaman (selalu ikut data terbaru) */
  function fillItems() {
    sel.innerHTML = '';
    var c = v(cat), src = SOURCES[c] && document.querySelector(SOURCES[c]);
    if (!c || !src) { sel.appendChild(el('option', 'Choose one', { value: '' })); sel.disabled = true; item.hidden = true; syncDD(); return; }
    sel.appendChild(el('option', 'Choose one', { value: '' }));
    var cats = src.querySelectorAll('.st-cat');
    if (cats.length) {
      Array.prototype.forEach.call(cats, function (s) {
        var h = s.querySelector('.st-cat__head'), title = h ? (h.firstChild ? h.firstChild.textContent : h.textContent).trim() : 'Items';
        var g = el('optgroup', '', { label: title });
        Array.prototype.forEach.call(s.querySelectorAll('.rc-row'), function (r) { g.appendChild(rowOpt(r)); });
        if (g.children.length) sel.appendChild(g);
      });
    } else {
      Array.prototype.forEach.call(src.querySelectorAll('.rc-row'), function (r) { sel.appendChild(rowOpt(r)); });
    }
    sel.appendChild(el('option', 'Other (type it)', { value: '__other' }));
    sel.disabled = false; item.hidden = true; item.value = ''; syncDD();
  }

  /* Pilihan item sebagai daftar buatan sendiri (bukan daftar bawaan browser), supaya selalu terbuka tepat di bawah kolomnya,
     tinggi daftar dibatasi, bisa digulir, dan bisa dicari. <select> asli tetap dipakai di belakang layar. */
  var dd = { btn: null, val: null, panel: null, search: null, list: null };
  function buildDD() {
    var wrap = sel.parentNode; wrap.classList.add('neg-dd');
    sel.classList.add('neg-dd__native'); sel.setAttribute('tabindex', '-1'); sel.setAttribute('aria-hidden', 'true');
    dd.btn = el('button', '', { type: 'button', 'class': 'rc-input neg-dd__btn', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', 'aria-labelledby': 'neg-item-lab' });
    dd.val = el('span', 'Choose one', { 'class': 'neg-dd__val' }); dd.btn.appendChild(dd.val);
    dd.panel = el('div', '', { 'class': 'neg-dd__panel', hidden: '' });
    dd.search = el('input', '', { type: 'search', 'class': 'neg-dd__search', placeholder: 'Search items...', autocomplete: 'off', 'aria-label': 'Search items' });
    dd.list = el('ul', '', { 'class': 'neg-dd__list', role: 'listbox' });
    dd.panel.appendChild(dd.search); dd.panel.appendChild(dd.list);
    sel.insertAdjacentElement('afterend', dd.btn); dd.btn.insertAdjacentElement('afterend', dd.panel);
    var lab = wrap.querySelector('label'); if (lab) { lab.id = 'neg-item-lab'; lab.addEventListener('click', function () { dd.btn.focus(); }); }
    dd.btn.addEventListener('click', function () { if (dd.panel.hidden) openDD(); else closeDD(); });
    dd.search.addEventListener('input', function () { renderDD(); });
    dd.list.addEventListener('click', function (e) {
      var li = e.target.closest ? e.target.closest('li[data-v]') : null; if (!li) return;
      sel.value = li.getAttribute('data-v'); sel.dispatchEvent(new Event('change', { bubbles: true })); closeDD(); syncDD(); dd.btn.focus();
    });
    document.addEventListener('click', function (e) { if (!dd.panel.hidden && !wrap.contains(e.target)) closeDD(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !dd.panel.hidden) { closeDD(); dd.btn.focus(); } });
  }
  function renderDD() {
    var q = (dd.search.value || '').toLowerCase().trim(), out = [], pendingGroup = null, other = null;
    function addOpt(o, indent) {
      var t = o.textContent; if (q && o.value !== '__other' && t.toLowerCase().indexOf(q) < 0) return false;
      if (o.value === '__other') { other = o; return false; }
      if (pendingGroup) { out.push(pendingGroup); pendingGroup = null; }
      var li = el('li', t, { role: 'option', 'data-v': o.value, 'class': 'neg-dd__opt' + (indent ? ' is-in' : '') + (o.value === sel.value && sel.value ? ' is-sel' : '') });
      out.push(li); return true;
    }
    Array.prototype.forEach.call(sel.children, function (c) {
      if (c.tagName === 'OPTGROUP') { pendingGroup = el('li', c.label, { 'class': 'neg-dd__group', role: 'presentation' }); Array.prototype.forEach.call(c.children, function (o) { addOpt(o, true); }); pendingGroup = null; }
      else if (c.value === '') { if (!q) out.push(el('li', c.textContent, { role: 'option', 'data-v': '', 'class': 'neg-dd__opt neg-dd__ph' })); }
      else addOpt(c, false);
    });
    if (other) out.push(el('li', other.textContent, { role: 'option', 'data-v': '__other', 'class': 'neg-dd__opt' + (sel.value === '__other' ? ' is-sel' : '') }));
    if (!out.length || (q && out.length === 1 && other)) out.splice(out.length - (other ? 1 : 0), 0, el('li', 'No items found', { 'class': 'neg-dd__none', role: 'presentation' }));
    dd.list.innerHTML = ''; out.forEach(function (n) { dd.list.appendChild(n); });
  }
  function openDD() {
    if (sel.disabled) return;
    /* bawa kolom ini ke dekat bagian atas layar supaya daftar punya ruang luas ke bawah */
    try { var r = dd.btn.getBoundingClientRect(); if (r.top > 140 || r.top < 60) window.scrollBy({ top: r.top - 120, left: 0, behavior: 'instant' }); } catch (e) {}
    dd.search.value = ''; renderDD(); dd.panel.hidden = false; dd.btn.setAttribute('aria-expanded', 'true');
    var sl = dd.list.querySelector('.is-sel'); if (sl) dd.list.scrollTop = Math.max(0, sl.offsetTop - 60);
    dd.list.style.maxHeight = Math.max(170, Math.min(380, window.innerHeight - 330)) + 'px';   /* kolom ada di sekitar 120px dari atas; sisakan ruang untuk kotak cari dan bar bawah di HP */
    if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) { try { dd.search.focus({ preventScroll: true }); } catch (e) {} }
  }
  function closeDD() { dd.panel.hidden = true; dd.btn.setAttribute('aria-expanded', 'false'); }
  function syncDD() {
    if (!dd.btn) return;
    var o = sel.options[sel.selectedIndex];
    dd.val.textContent = (o && sel.value) ? (sel.value === '__other' ? 'Other (type it)' : o.textContent) : 'Choose one';
    dd.btn.disabled = sel.disabled;
  }
  buildDD();
  function itemText() {
    if (sel.value === '__other') return v(item);
    if (!sel.value) return '';
    var o = sel.options[sel.selectedIndex], p = o && o.getAttribute('data-price');
    return sel.value + (p && +p ? ' (listed price: ' + money(p) + ')' : '');
  }
  try { var saved = localStorage.getItem(IGN_KEY); if (saved && !ign.value) ign.value = saved.slice(0, 40); } catch (e) {}
  try { var savedSrv = localStorage.getItem('gcRevinSrv'); if (savedSrv && !srv.value) srv.value = savedSrv.slice(0, 40); } catch (e) {}
  function v(el) { return (el.value || '').replace(/\s+/g, ' ').trim(); }
  function update() {
    var ok = v(cat) && itemText() && v(offer) && v(ign) && v(srv);
    send.classList.toggle('is-disabled', !ok);
    send.setAttribute('aria-disabled', ok ? 'false' : 'true');
    if (!ok) { send.setAttribute('href', '#'); return; }
    var msg = 'Hello Revinz Store, I would like to negotiate a price.\n\nCategory: ' + v(cat) +
      '\nItem: ' + itemText() + '\nMy offer: ' + v(offer) + '\nTouch 4Games IGN: ' + v(ign) + '\nServer Touch 4Games: ' + v(srv) +
      (v(note) ? '\nNote: ' + v(note) : '') + '\n\nPlease let me know if this works. Thank you!';
    send.setAttribute('href', 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg));
  }
  cat.addEventListener('change', function () { fillItems(); update(); });
  sel.addEventListener('change', function () { item.hidden = sel.value !== '__other'; if (!item.hidden) item.focus(); update(); });
  srv.addEventListener('input', function () { try { localStorage.setItem('gcRevinSrv', v(srv)); } catch (e) {} });
  [cat, item, offer, ign, srv, note].forEach(function (el) { el.addEventListener('input', update); el.addEventListener('change', update); });
  send.addEventListener('click', function (e) { if (send.classList.contains('is-disabled')) e.preventDefault(); });
  root.querySelector('[data-neg]').addEventListener('submit', function (e) { e.preventDefault(); });
  /* daftar item diisi ulang setiap kali halaman Price Negotiation dibuka, supaya selalu sama dengan daftar toko terbaru */
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-go="v-negotiate"]')) { setTimeout(function () { fillItems(); update(); }, 0); } });
  fillItems(); update();
})();
