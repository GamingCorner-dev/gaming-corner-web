/* Game Snake (halaman Games). Berjalan di pop-up #snake-modal. Skor tertinggi disimpan di browser pemain. */
(function () {
  'use strict';
  var modal = document.getElementById('snake-modal'); if (!modal) return;
  var cv = document.getElementById('sn-canvas'), ctx = cv.getContext('2d');
  var board = document.getElementById('sn-board'), overlay = document.getElementById('sn-overlay');
  var msg = document.getElementById('sn-msg'), sub = document.getElementById('sn-sub'), playBtn = document.getElementById('sn-play');
  var scoreEl = document.getElementById('sn-score'), bestEl = document.getElementById('sn-best');
  var N = 20, BEST_KEY = 'gcSnakeBest';
  var cell = 20, dpr = 1;
  var snake, prev, dir, queue, food, score, best = 0, tickMs, acc, last, running = false, over = false, sparks = [], raf = 0, demo = false, pulse = 0;
  var GOLD1 = [140, 100, 30], GOLD2 = [250, 218, 140];
  try { best = parseInt(localStorage.getItem(BEST_KEY), 10) || 0; } catch (e) {}
  bestEl.textContent = best;

  function resize() {
    var w = board.clientWidth || 360; dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * dpr); cv.height = Math.round(w * dpr); cell = cv.width / N;
  }
  function reset() {
    var m = Math.floor(N / 2);
    snake = [{ x: m, y: m }, { x: m - 1, y: m }, { x: m - 2, y: m }]; prev = snake.map(function (p) { return { x: p.x, y: p.y }; });
    dir = { x: 1, y: 0 }; queue = []; score = 0; tickMs = 125; acc = 0; sparks = []; over = false;
    scoreEl.textContent = 0; placeFood();
  }
  function placeFood() {
    var free = [];
    for (var x = 0; x < N; x++) for (var y = 0; y < N; y++) if (!snake.some(function (p) { return p.x === x && p.y === y; })) free.push({ x: x, y: y });
    food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }
  function start() { reset(); running = true; overlay.hidden = true; last = 0; }
  function end() {
    running = false; over = true;
    if (score > best) { best = score; bestEl.textContent = best; try { localStorage.setItem(BEST_KEY, best); } catch (e) {} }
    msg.textContent = 'Game over'; sub.textContent = 'Score: ' + score + (score && score >= best ? '  —  new best!' : '');
    playBtn.firstChild.nodeValue = 'Play again '; overlay.hidden = false;
  }
  function turn(dx, dy) {
    var ref = queue.length ? queue[queue.length - 1] : dir;
    if (ref.x === -dx && ref.y === -dy) return; if (ref.x === dx && ref.y === dy) return;
    if (queue.length < 2) queue.push({ x: dx, y: dy });
  }
  function bfsStep() {
    var head = snake[0], blocked = {}, i;
    for (i = 0; i < snake.length - 1; i++) blocked[snake[i].x + ',' + snake[i].y] = 1;
    var dirs = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
    function ok(x, y) { return x >= 0 && y >= 0 && x < N && y < N && !blocked[x + ',' + y]; }
    var q = [{ x: head.x, y: head.y, first: null }], seen = {}; seen[head.x + ',' + head.y] = 1;
    while (q.length && food) {
      var c = q.shift();
      if (c.x === food.x && c.y === food.y && c.first) return c.first;
      for (i = 0; i < 4; i++) {
        var nx = c.x + dirs[i].x, ny = c.y + dirs[i].y, k = nx + ',' + ny;
        if (ok(nx, ny) && !seen[k]) { seen[k] = 1; q.push({ x: nx, y: ny, first: c.first || dirs[i] }); }
      }
    }
    for (i = 0; i < 4; i++) { if (ok(head.x + dirs[i].x, head.y + dirs[i].y) && !(dirs[i].x === -dir.x && dirs[i].y === -dir.y)) return dirs[i]; }
    return null;
  }
  function tick() {
    if (demo) { var d = bfsStep(); if (d) { queue = [d]; } }
    if (queue.length) dir = queue.shift();
    prev = snake.map(function (p) { return { x: p.x, y: p.y }; });
    var h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N) return end();
    var eat = food && h.x === food.x && h.y === food.y;
    var body = eat ? snake : snake.slice(0, -1);
    if (body.some(function (p) { return p.x === h.x && p.y === h.y; })) return end();
    snake.unshift(h); if (!eat) snake.pop();
    if (eat) {
      score++; scoreEl.textContent = score; tickMs = Math.max(70, 125 - score * 3);
      for (var i = 0; i < 14; i++) { var a = Math.random() * 6.283, sp = .4 + Math.random() * 1.6; sparks.push({ x: food.x + .5, y: food.y + .5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 }); }
      placeFood();
    }
  }
  function mix(t) { return 'rgb(' + Math.round(GOLD1[0] + (GOLD2[0] - GOLD1[0]) * t) + ',' + Math.round(GOLD1[1] + (GOLD2[1] - GOLD1[1]) * t) + ',' + Math.round(GOLD1[2] + (GOLD2[2] - GOLD1[2]) * t) + ')'; }
  function draw(t, dt) {
    var W = cv.width; ctx.clearRect(0, 0, W, W);
    for (var x = 0; x < N; x++) for (var y = 0; y < N; y++) { if ((x + y) % 2) { ctx.fillStyle = 'rgba(255,220,160,.035)'; ctx.fillRect(x * cell, y * cell, cell, cell); } }
    pulse += dt || 16;
    if (food) {
      var fx = (food.x + .5) * cell, fy = (food.y + .5) * cell, r = cell * (.3 + .04 * Math.sin(pulse / 160));
      var g = ctx.createRadialGradient(fx, fy, 0, fx, fy, cell * 1.1); g.addColorStop(0, 'rgba(255,120,90,.55)'); g.addColorStop(1, 'rgba(255,120,90,0)');
      ctx.fillStyle = g; ctx.fillRect(fx - cell * 1.2, fy - cell * 1.2, cell * 2.4, cell * 2.4);
      ctx.fillStyle = '#ff6b4a'; ctx.beginPath(); ctx.arc(fx, fy, r, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(fx - r * .3, fy - r * .3, r * .28, 0, 6.283); ctx.fill();
    }
    var pts = snake.map(function (p, i) { var q = prev[Math.min(i, prev.length - 1)]; return { x: (q.x + (p.x - q.x) * t + .5) * cell, y: (q.y + (p.y - q.y) * t + .5) * cell }; });
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(240,197,94,.55)'; ctx.shadowBlur = cell * .45;
    for (var i = pts.length - 1; i > 0; i--) {
      var k = 1 - i / pts.length; ctx.strokeStyle = mix(k); ctx.lineWidth = cell * (.62 + .26 * k);
      ctx.beginPath(); ctx.moveTo(pts[i].x, pts[i].y); ctx.lineTo(pts[i - 1].x, pts[i - 1].y); ctx.stroke();
    }
    ctx.shadowBlur = 0;
    var hd = pts[0]; ctx.fillStyle = mix(1); ctx.beginPath(); ctx.arc(hd.x, hd.y, cell * .42, 0, 6.283); ctx.fill();
    var ex = -dir.y, ey = dir.x; ctx.fillStyle = '#1a1206';
    [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.arc(hd.x + dir.x * cell * .14 + ex * s * cell * .17, hd.y + dir.y * cell * .14 + ey * s * cell * .17, cell * .075, 0, 6.283); ctx.fill(); });
    sparks.forEach(function (s) { ctx.fillStyle = 'rgba(255,215,120,' + Math.max(0, s.life) + ')'; ctx.beginPath(); ctx.arc(s.x * cell, s.y * cell, cell * .07 * (.4 + s.life), 0, 6.283); ctx.fill(); });
  }
  function frame(ts) {
    raf = requestAnimationFrame(frame);
    var dt = last ? Math.min(ts - last, 60) : 0; last = ts;
    if (running) { acc += dt; while (acc >= tickMs && running) { acc -= tickMs; tick(); } }
    sparks.forEach(function (s) { s.x += s.vx * dt / 120; s.y += s.vy * dt / 120; s.life -= dt / 450; }); sparks = sparks.filter(function (s) { return s.life > 0; });
    draw(running ? Math.min(acc / tickMs, 1) : 1, dt);
  }
  function openUi() {
    resize(); reset(); running = false; over = false; msg.textContent = 'Ready?'; sub.textContent = 'Use the arrow keys or swipe to steer.'; playBtn.firstChild.nodeValue = 'Play '; overlay.hidden = false;
    cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(frame);
  }
  function closeUi() { running = false; cancelAnimationFrame(raf); }
  new MutationObserver(function () { if (modal.hidden) closeUi(); else openUi(); }).observe(modal, { attributes: true, attributeFilter: ['hidden'] });
  window.addEventListener('resize', function () { if (!modal.hidden) resize(); });
  playBtn.addEventListener('click', start);
  document.addEventListener('keydown', function (e) {
    if (modal.hidden) return;
    var k = e.key, m = { ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0] }[k];
    if (m) { e.preventDefault(); if (running) turn(m[0], m[1]); else if (!over && overlay.hidden === false) { start(); turn(m[0], m[1]); } return; }
    if ((k === ' ' || k === 'Enter') && !running && document.activeElement !== playBtn) { e.preventDefault(); start(); }
  });
  Array.prototype.forEach.call(modal.querySelectorAll('.sn__pad button'), function (b) {
    b.addEventListener('click', function () { var d = b.getAttribute('data-d'); var m = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[d]; if (running) turn(m[0], m[1]); });
  });
  var tx = 0, ty = 0;
  board.addEventListener('touchstart', function (e) { var t = e.touches[0]; tx = t.clientX; ty = t.clientY; }, { passive: true });
  board.addEventListener('touchend', function (e) {
    var t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; if (Math.max(Math.abs(dx), Math.abs(dy)) < 24 || !running) return;
    if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1, 0); else turn(0, dy > 0 ? 1 : -1);
  }, { passive: true });
})();
