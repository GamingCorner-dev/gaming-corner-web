/* Game Catur (halaman Games): lawan komputer. Semua berjalan di browser, tanpa server. */
(function () {
  'use strict';
  var modal = document.getElementById('chess-modal'); if (!modal) return;

  /* ================= MESIN CATUR ================= */
  var P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  var VAL = [0, 100, 320, 330, 500, 900, 0];
  var KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  var KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  var DB = [[-1, -1], [-1, 1], [1, -1], [1, 1]], DR = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  var CMASK = []; for (var z = 0; z < 64; z++) CMASK.push(15);
  CMASK[60] = 12; CMASK[63] = 14; CMASK[56] = 13; CMASK[4] = 3; CMASK[7] = 11; CMASK[0] = 7;
  var MATE = 100000;

  var PST = [null,
    [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
  ];
  var KING_EG = [-50,-40,-30,-20,-20,-30,-40,-50, -30,-20,-10,0,0,-10,-20,-30, -30,-10,20,30,30,20,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,30,40,40,30,-10,-30, -30,-10,20,30,30,20,-10,-30, -30,-30,0,0,0,0,-30,-30, -50,-30,-30,-30,-30,-30,-30,-50];

  function ci(t) { return t === 1 ? 0 : 1; }
  function newGame() {
    var g = { b: new Int8Array(64), turn: 1, cast: 15, ep: -1, half: 0, kp: [60, 4] };
    var back = [R, N, B, Q, K, B, N, R];
    for (var c = 0; c < 8; c++) { g.b[c] = -back[c]; g.b[8 + c] = -P; g.b[48 + c] = P; g.b[56 + c] = back[c]; }
    return g;
  }
  function attacked(g, sq, by) {
    var b = g.b, r = sq >> 3, c = sq & 7, i, nr, nc, p;
    var pr = by === 1 ? r + 1 : r - 1;
    if (pr >= 0 && pr < 8) { if (c > 0 && b[pr * 8 + c - 1] === by * P) return true; if (c < 7 && b[pr * 8 + c + 1] === by * P) return true; }
    for (i = 0; i < 8; i++) { nr = r + KN[i][0]; nc = c + KN[i][1]; if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr * 8 + nc] === by * N) return true; }
    for (i = 0; i < 8; i++) { nr = r + KG[i][0]; nc = c + KG[i][1]; if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && b[nr * 8 + nc] === by * K) return true; }
    for (i = 0; i < 4; i++) { nr = r + DB[i][0]; nc = c + DB[i][1]; while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) { p = b[nr * 8 + nc]; if (p !== 0) { if (p === by * B || p === by * Q) return true; break; } nr += DB[i][0]; nc += DB[i][1]; } }
    for (i = 0; i < 4; i++) { nr = r + DR[i][0]; nc = c + DR[i][1]; while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) { p = b[nr * 8 + nc]; if (p !== 0) { if (p === by * R || p === by * Q) return true; break; } nr += DR[i][0]; nc += DR[i][1]; } }
    return false;
  }
  function inCheck(g) { return attacked(g, g.kp[ci(g.turn)], -g.turn); }

  function genMoves(g, caps) {
    var out = [], b = g.b, t = g.turn, sq, p, a, r, c, i, to, tp, nr, nc;
    function push(f, to, cp, pr, fl) { out.push({ f: f, t: to, p: b[f], c: cp, pr: pr, fl: fl, s: 0 }); }
    function promos(f, to, cp) { push(f, to, cp, Q, 0); if (!caps) { push(f, to, cp, R, 0); push(f, to, cp, B, 0); push(f, to, cp, N, 0); } }
    for (sq = 0; sq < 64; sq++) {
      p = b[sq]; if (p * t <= 0) continue; a = p > 0 ? p : -p; r = sq >> 3; c = sq & 7;
      if (a === P) {
        var dr = t === 1 ? -1 : 1, last = t === 1 ? 0 : 7, start = t === 1 ? 6 : 1; nr = r + dr;
        to = nr * 8 + c;
        if (b[to] === 0) {
          if (nr === last) promos(sq, to, 0);
          else if (!caps) { push(sq, to, 0, 0, 0); if (r === start && b[to + dr * 8] === 0) push(sq, to + dr * 8, 0, 0, 1); }
        }
        for (i = -1; i <= 1; i += 2) {
          nc = c + i; if (nc < 0 || nc > 7) continue; to = nr * 8 + nc; tp = b[to];
          if (tp * t < 0) { if (nr === last) promos(sq, to, tp); else push(sq, to, tp, 0, 0); }
          else if (tp === 0 && to === g.ep) push(sq, to, -t * P, 0, 2);
        }
      } else if (a === N || a === K) {
        var offs = a === N ? KN : KG;
        for (i = 0; i < 8; i++) {
          nr = r + offs[i][0]; nc = c + offs[i][1]; if (nr < 0 || nr > 7 || nc < 0 || nc > 7) continue;
          to = nr * 8 + nc; tp = b[to]; if (tp * t > 0) continue; if (caps && tp === 0) continue; push(sq, to, tp, 0, 0);
        }
        if (a === K && !caps) {
          if (t === 1 && sq === 60) {
            if ((g.cast & 1) && b[61] === 0 && b[62] === 0 && b[63] === R && !attacked(g, 60, -1) && !attacked(g, 61, -1) && !attacked(g, 62, -1)) push(60, 62, 0, 0, 4);
            if ((g.cast & 2) && b[59] === 0 && b[58] === 0 && b[57] === 0 && b[56] === R && !attacked(g, 60, -1) && !attacked(g, 59, -1) && !attacked(g, 58, -1)) push(60, 58, 0, 0, 8);
          } else if (t === -1 && sq === 4) {
            if ((g.cast & 4) && b[5] === 0 && b[6] === 0 && b[7] === -R && !attacked(g, 4, 1) && !attacked(g, 5, 1) && !attacked(g, 6, 1)) push(4, 6, 0, 0, 4);
            if ((g.cast & 8) && b[3] === 0 && b[2] === 0 && b[1] === 0 && b[0] === -R && !attacked(g, 4, 1) && !attacked(g, 3, 1) && !attacked(g, 2, 1)) push(4, 2, 0, 0, 8);
          }
        }
      } else {
        var dirs = a === B ? DB : a === R ? DR : DB.concat(DR);
        for (i = 0; i < dirs.length; i++) {
          nr = r + dirs[i][0]; nc = c + dirs[i][1];
          while (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            to = nr * 8 + nc; tp = b[to];
            if (tp * t > 0) break;
            if (tp === 0) { if (!caps) push(sq, to, 0, 0, 0); } else { push(sq, to, tp, 0, 0); break; }
            nr += dirs[i][0]; nc += dirs[i][1];
          }
        }
      }
    }
    return out;
  }
  function make(g, m) {
    var b = g.b, t = g.turn, u = { cast: g.cast, ep: g.ep, half: g.half, kw: g.kp[0], kb: g.kp[1] };
    var ap = m.p > 0 ? m.p : -m.p;
    b[m.f] = 0;
    if (m.fl & 2) b[m.t + (t === 1 ? 8 : -8)] = 0;
    b[m.t] = m.pr ? t * m.pr : m.p;
    if (m.fl & 4) { b[m.f + 3] = 0; b[m.f + 1] = t * R; }
    if (m.fl & 8) { b[m.f - 4] = 0; b[m.f - 1] = t * R; }
    if (ap === K) g.kp[ci(t)] = m.t;
    g.cast &= CMASK[m.f] & CMASK[m.t];
    g.ep = (m.fl & 1) ? (m.f + m.t) >> 1 : -1;
    g.half = (ap === P || m.c) ? 0 : g.half + 1;
    g.turn = -t;
    return u;
  }
  function unmake(g, m, u) {
    var b = g.b, t = -g.turn;
    g.turn = t; g.cast = u.cast; g.ep = u.ep; g.half = u.half; g.kp[0] = u.kw; g.kp[1] = u.kb;
    b[m.f] = m.p;
    if (m.fl & 2) { b[m.t] = 0; b[m.t + (t === 1 ? 8 : -8)] = -t * P; }
    else b[m.t] = m.c;
    if (m.fl & 4) { b[m.f + 3] = t * R; b[m.f + 1] = 0; }
    if (m.fl & 8) { b[m.f - 4] = t * R; b[m.f - 1] = 0; }
  }
  function legal(g) {
    var ms = genMoves(g, false), out = [], t = g.turn;
    for (var i = 0; i < ms.length; i++) { var u = make(g, ms[i]); var ok = !attacked(g, g.kp[ci(t)], -t); unmake(g, ms[i], u); if (ok) out.push(ms[i]); }
    return out;
  }
  function evaluate(g) {
    var b = g.b, s = 0, mat = 0, sq, p, a, i;
    for (sq = 0; sq < 64; sq++) { p = b[sq]; if (p && (p > 0 ? p : -p) > 1 && (p > 0 ? p : -p) < 6) mat += VAL[p > 0 ? p : -p]; }
    var eg = mat <= 2600;
    for (sq = 0; sq < 64; sq++) {
      p = b[sq]; if (!p) continue; a = p > 0 ? p : -p;
      var tbl = (a === K && eg) ? KING_EG : PST[a];
      if (p > 0) s += VAL[a] + tbl[sq]; else s -= VAL[a] + tbl[sq ^ 56];
    }
    return s * g.turn;
  }
  function order(ms) {
    for (var i = 0; i < ms.length; i++) { var m = ms[i], ap = m.p > 0 ? m.p : -m.p, ac = m.c > 0 ? m.c : -m.c; m.s = (ac ? 10 * VAL[ac] - VAL[ap] + 1000 : 0) + (m.pr ? VAL[m.pr] + 900 : 0); }
    ms.sort(function (x, y) { return y.s - x.s; });
  }
  function qs(g, alpha, beta, d) {
    var stand = evaluate(g); if (stand >= beta) return stand; if (stand > alpha) alpha = stand; if (d <= 0) return stand;
    var ms = genMoves(g, true), t = g.turn; order(ms);
    for (var i = 0; i < ms.length; i++) {
      var u = make(g, ms[i]);
      if (attacked(g, g.kp[ci(t)], -t)) { unmake(g, ms[i], u); continue; }
      var sc = -qs(g, -beta, -alpha, d - 1); unmake(g, ms[i], u);
      if (sc >= beta) return sc; if (sc > alpha) alpha = sc;
    }
    return alpha;
  }
  function search(g, depth, alpha, beta, ply) {
    if (depth <= 0) return qs(g, alpha, beta, 4);
    var ms = genMoves(g, false), t = g.turn, any = false; order(ms);
    for (var i = 0; i < ms.length; i++) {
      var u = make(g, ms[i]);
      if (attacked(g, g.kp[ci(t)], -t)) { unmake(g, ms[i], u); continue; }
      any = true; var sc = -search(g, depth - 1, -beta, -alpha, ply + 1); unmake(g, ms[i], u);
      if (sc >= beta) return sc; if (sc > alpha) alpha = sc;
    }
    if (!any) return inCheck(g) ? -MATE + ply : 0;
    return alpha;
  }
  /* level: 1 = Easy, 2 = Medium, 3 = Hard */
  function bestMove(g, level) {
    var ms = legal(g); if (!ms.length) return null;
    if (level === 1 && Math.random() < 0.35) return ms[Math.floor(Math.random() * ms.length)];
    var depth = level === 1 ? 1 : level === 2 ? 2 : 3, t = g.turn, best = null, bs = -Infinity;
    order(ms);
    for (var i = 0; i < ms.length; i++) {
      var u = make(g, ms[i]); var sc = -search(g, depth - 1, -Infinity, Infinity, 1); unmake(g, ms[i], u);
      sc += Math.random() * (level === 1 ? 70 : 3);
      if (sc > bs) { bs = sc; best = ms[i]; }
    }
    return best;
  }
  function key(g) { return Array.prototype.join.call(g.b, ',') + '|' + g.turn + g.cast + g.ep; }
  function insufficient(g) {
    var minors = 0;
    for (var i = 0; i < 64; i++) { var a = Math.abs(g.b[i]); if (a === P || a === R || a === Q) return false; if (a === N || a === B) minors++; }
    return minors <= 1;
  }

  /* ================= TAMPILAN ================= */
  var boardEl = document.getElementById('ch-board'), grid = document.getElementById('ch-grid'), overlay = document.getElementById('ch-overlay');
  var statusEl = document.getElementById('ch-status'), promoEl = document.getElementById('ch-promo');
  var undoBtn = document.getElementById('ch-undo'), newBtn = document.getElementById('ch-new'), startBtn = document.getElementById('ch-start');
  var GLYPH = ['', '♟', '♞', '♝', '♜', '♛', '♚'];
  var g, player = 1, level = 2, selected = -1, cand = [], last = null, thinking = false, over = false, hist = [], keys = [], tok = 0, playing = false;
  try { var sl = parseInt(localStorage.getItem('gcChessLevel'), 10); if (sl >= 1 && sl <= 3) level = sl; } catch (e) {}

  function setChoice(group, val) {
    Array.prototype.forEach.call(modal.querySelectorAll('[data-' + group + ']'), function (b) { b.classList.toggle('is-on', b.getAttribute('data-' + group) === String(val)); b.setAttribute('aria-pressed', b.getAttribute('data-' + group) === String(val) ? 'true' : 'false'); });
  }
  function fresh() { g = newGame(); hist = []; keys = [key(g)]; selected = -1; cand = []; last = null; thinking = false; over = false; promoEl.hidden = true; tok++; }
  function render() {
    var flipped = player === -1, w = boardEl.clientWidth || 360, html = '', k, sq, p, cls, chk = inCheck(g) ? g.kp[ci(g.turn)] : -1;
    boardEl.style.setProperty('--cs', Math.round(w / 8 * 0.82) + 'px');
    for (k = 0; k < 64; k++) {
      sq = flipped ? 63 - k : k; p = g.b[sq];
      cls = 'ch__sq ' + (((sq >> 3) + (sq & 7)) % 2 ? 'is-dark' : 'is-light');
      if (last && (sq === last.f || sq === last.t)) cls += ' is-last';
      if (sq === selected) cls += ' is-sel';
      if (sq === chk) cls += ' is-check';
      if (selected >= 0 && cand.some(function (m) { return m.f === selected && m.t === sq; })) cls += p ? ' is-cap' : ' is-target';
      var co = ((k >> 3) === 7 ? '<i class="ch__co ch__co--f">' + 'abcdefgh'.charAt(sq & 7) + '</i>' : '') + ((k & 7) === 0 ? '<i class="ch__co ch__co--r">' + (8 - (sq >> 3)) + '</i>' : '');
      html += '<div class="' + cls + '" data-sq="' + sq + '">' + co + (p ? '<span class="ch__pc ' + (p > 0 ? 'is-w' : 'is-b') + '">' + GLYPH[p > 0 ? p : -p] + '︎</span>' : '') + '</div>';
    }
    grid.innerHTML = html;
    undoBtn.disabled = !playing || thinking || hist.length === 0;
  }
  function say(t, kind) { statusEl.textContent = t; statusEl.setAttribute('data-kind', kind || ''); }
  function finishCheck() {
    var ms = legal(g), mine = g.turn === player;
    if (!ms.length) {
      over = true;
      if (inCheck(g)) say(mine ? 'Checkmate — you lost. Good game!' : 'Checkmate — you win! 🎉', mine ? 'lose' : 'win'); else say('Stalemate — it’s a draw.', 'draw');
    } else if (g.half >= 100) { over = true; say('Draw (50-move rule).', 'draw'); }
    else if (insufficient(g)) { over = true; say('Draw (not enough pieces to checkmate).', 'draw'); }
    else {
      var kk = key(g), n = 0; keys.forEach(function (x) { if (x === kk) n++; });
      if (n >= 3) { over = true; say('Draw (same position three times).', 'draw'); }
      else if (mine) say(inCheck(g) ? 'Check! Your move.' : 'Your move.', inCheck(g) ? 'check' : '');
    }
    return over;
  }
  function apply(m) {
    var u = make(g, m); hist.push({ m: m, u: u }); keys.push(key(g)); last = m; selected = -1; cand = [];
  }
  function afterMove() {
    render();
    if (finishCheck()) { render(); return; }
    if (g.turn !== player) { thinking = true; say('Computer is thinking…', 'think'); render(); var my = tok; setTimeout(function () { comp(my); }, 450); }
  }
  function comp(my) {
    if (my !== tok || over) return;
    var m = bestMove(g, level); thinking = false;
    if (!m) { finishCheck(); render(); return; }
    apply(m); render(); finishCheck();
    if (m.fl === 2 && !over && !inCheck(g)) say('Computer captured en passant (a special pawn rule). Your move.', '');
    render();
  }
  function onSquare(sq) {
    if (!playing || thinking || over || g.turn !== player || !promoEl.hidden) return;
    var ms = cand.filter(function (m) { return m.f === selected && m.t === sq; });
    if (ms.length) {
      if (ms.length > 1) { showPromo(ms); return; }
      apply(ms[0]); afterMove(); return;
    }
    var p = g.b[sq];
    if (p * player > 0) { selected = sq; cand = legal(g); } else { selected = -1; cand = []; }
    render();
  }
  function showPromo(ms) {
    promoEl.innerHTML = '<p>Promote to:</p>' + ms.map(function (m, i) { return '<button type="button" data-pi="' + i + '"><span class="ch__pc ' + (player > 0 ? 'is-w' : 'is-b') + '">' + GLYPH[m.pr] + '︎</span></button>'; }).join('');
    promoEl.hidden = false;
    Array.prototype.forEach.call(promoEl.querySelectorAll('button'), function (b) { b.addEventListener('click', function () { var m = ms[parseInt(b.getAttribute('data-pi'), 10)]; promoEl.hidden = true; apply(m); afterMove(); }); });
  }
  function undo() {
    if (thinking || !hist.length) return;
    tok++; over = false; promoEl.hidden = true;
    do { var h = hist.pop(); keys.pop(); unmake(g, h.m, h.u); } while (hist.length && g.turn !== player);
    last = hist.length ? hist[hist.length - 1].m : null; selected = -1; cand = [];
    say('Your move.', '');
    if (g.turn !== player) afterMove(); else render();
  }
  function begin() {
    fresh(); playing = true; overlay.hidden = true;
    try { localStorage.setItem('gcChessLevel', level); } catch (e) {}
    say(player === 1 ? 'You are White. Your move.' : 'You are Black. Computer moves first.', '');
    render();
    if (g.turn !== player) afterMove();
  }
  function toSetup() { tok++; playing = false; thinking = false; fresh(); overlay.hidden = false; say('Choose your side and level, then press Play.', ''); render(); }

  grid.addEventListener('click', function (e) { var s = e.target.closest('.ch__sq'); if (s) onSquare(parseInt(s.getAttribute('data-sq'), 10)); });
  Array.prototype.forEach.call(modal.querySelectorAll('[data-side]'), function (b) { b.addEventListener('click', function () { player = b.getAttribute('data-side') === 'w' ? 1 : -1; setChoice('side', b.getAttribute('data-side')); render(); }); });
  Array.prototype.forEach.call(modal.querySelectorAll('[data-lvl]'), function (b) { b.addEventListener('click', function () { level = parseInt(b.getAttribute('data-lvl'), 10); setChoice('lvl', level); }); });
  startBtn.addEventListener('click', begin);
  newBtn.addEventListener('click', toSetup);
  undoBtn.addEventListener('click', undo);
  new MutationObserver(function () { if (modal.hidden) { tok++; thinking = false; } else { setChoice('side', player === 1 ? 'w' : 'b'); setChoice('lvl', level); if (!playing) { fresh(); say('Choose your side and level, then press Play.', ''); } else if (g.turn !== player && !over) { afterMove(); } render(); } }).observe(modal, { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('resize', function () { if (!modal.hidden) render(); });
  /* Tema papan */
  var boardEl = document.getElementById('ch-board'), themeBtns = modal.querySelectorAll('.ch__theme');
  function setTheme(t, save) {
    if (!/^[1-4]$/.test(t)) t = '4';
    boardEl.setAttribute('data-theme', t);
    Array.prototype.forEach.call(themeBtns, function (b) { b.classList.toggle('is-on', b.getAttribute('data-theme') === t); });
    if (save) { try { localStorage.setItem('gcChessTheme', t); } catch (e) {} }
  }
  var savedTheme = '4'; try { savedTheme = localStorage.getItem('gcChessTheme') || '4'; } catch (e) {}
  setTheme(savedTheme, false);
  Array.prototype.forEach.call(themeBtns, function (b) { b.addEventListener('click', function () { setTheme(b.getAttribute('data-theme'), true); }); });
  fresh();
})();
