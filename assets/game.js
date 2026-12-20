/* Lantern Cut: a 45-second mini-game hidden in the portfolio.
   Paper lanterns drift up; drag to cut them before they float away. Gold ones are worth 5,
   ink costs 3. Loaded only when someone opens it (quick menu, the "g" key or the footer link). */
(() => {
  const ROUND = 45, BEST_KEY = 'lanternBest';
  const css = `
.lc{position:fixed;inset:0;z-index:176;background:color-mix(in srgb,var(--paper) 95%,transparent);color:var(--ink);overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
.lc[hidden],.lc [hidden]{display:none}
.lc::before{content:"";position:absolute;right:8vw;top:13vh;width:min(34vw,300px);aspect-ratio:1;border-radius:50%;background:var(--red);opacity:.13}
.dark .lc::before{background:#ece6d6;opacity:.09}
.lc-cv{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
.cc .lc,.cc .lc button{cursor:none}
.lc-hud{position:absolute;left:0;right:0;top:0;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:16px;padding:18px 4.5vw;font:500 12px "IBM Plex Mono",monospace;letter-spacing:.2em;text-transform:uppercase;color:var(--ink2);pointer-events:none}
.lc-hud b{font:800 24px "Shippori Mincho B1",serif;letter-spacing:0;margin-left:8px;color:var(--ink)}
.lc-time{font:800 36px/1 "Shippori Mincho B1",serif;letter-spacing:0;color:var(--ink);text-align:center;min-width:2ch}
.lc-time.low{color:var(--red)}
.lc-right{display:flex;justify-content:flex-end;align-items:center;gap:18px}
.lc-x{pointer-events:auto;width:38px;height:38px;border-radius:50%;border:1px solid rgba(var(--ink-rgb),.35);color:var(--ink);background:none;font:400 22px/1 system-ui,sans-serif;display:grid;place-items:center}
.lc-x:hover{border-color:var(--ink)}
.lc-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,88vw);text-align:center;padding:30px 26px 26px;background:var(--paper);border:1px solid rgba(var(--ink-rgb),.2);border-radius:10px;box-shadow:0 30px 80px rgba(0,0,0,.18)}
.lc-kick{font:500 11px "IBM Plex Mono",monospace;letter-spacing:.3em;text-transform:uppercase;color:var(--red)}
.lc-title{font:800 clamp(36px,6vw,54px)/1 "Shippori Mincho B1",serif;margin:10px 0 12px}
.lc-msg{color:var(--ink2);line-height:1.55;font-size:15px}
.lc-btns{display:flex;justify-content:center;flex-wrap:wrap;gap:12px;margin-top:22px}
.lc-btns button{font:500 12px "IBM Plex Mono",monospace;letter-spacing:.2em;text-transform:uppercase;padding:12px 22px;border-radius:6px;border:1px solid rgba(var(--ink-rgb),.3);color:var(--ink);background:none}
.lc-btns .lc-go{background:var(--red);border-color:var(--red);color:#f6f2ea}
.lc button:focus-visible{outline:2px solid var(--ink);outline-offset:3px}`;

  let root, cv, ctx, W = 0, H = 0, raf = 0, last = 0, state = 'idle', t0 = 0, spawnAt = 0, back = null;
  let score = 0, cut = 0, missed = 0, best = 0, stroke = 0, down = false, shake = 0;
  let objs = [], halves = [], parts = [], texts = [], trail = [], lastPt = null; /* lastPt is for cutting; trail is only the fading blade you see */
  const q = s => root.querySelector(s);
  const dark = () => document.documentElement.classList.contains('dark');

  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.append(st);
    root = document.createElement('div');
    root.className = 'lc'; root.hidden = true;
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Lantern Cut, a mini-game');
    root.innerHTML = `<canvas class="lc-cv" aria-hidden="true"></canvas>
      <div class="lc-hud"><span>Score<b class="lc-score">0</b></span><span class="lc-time" aria-live="off">45</span><span class="lc-right"><span>Best<b class="lc-best">0</b></span><button class="lc-x" type="button" aria-label="Close the game">×</button></span></div>
      <div class="lc-card"><p class="lc-kick">Mini-game</p><h2 class="lc-title">Lantern Cut</h2>
        <p class="lc-msg" aria-live="polite"></p>
        <div class="lc-btns"><button class="lc-go" type="button">Start</button><button class="lc-close" type="button">Back to the site</button></div></div>`;
    document.body.append(root);
    cv = q('.lc-cv'); ctx = cv.getContext('2d');
    q('.lc-go').addEventListener('click', start);
    q('.lc-close').addEventListener('click', close);
    q('.lc-x').addEventListener('click', close);
    cv.addEventListener('pointerdown', e => {
      if (state !== 'play') return;
      down = true; stroke = 0; lastPt = { x: e.clientX, y: e.clientY, t: performance.now() }; trail = [lastPt];
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    });
    cv.addEventListener('pointermove', e => {
      if (!down || state !== 'play' || !lastPt) return;
      const p = { x: e.clientX, y: e.clientY, t: performance.now() };
      cutAlong(lastPt, p); lastPt = p; trail.push(p);
    });
    const up = () => { if (!down) return; down = false; lastPt = null; if (stroke >= 3) combo(stroke); stroke = 0; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    document.addEventListener('keydown', e => {
      if (root.hidden) return;
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      else if (e.key === 'Tab') { /* keep focus inside the game */
        const f = [...root.querySelectorAll('button')].filter(b => b.offsetParent !== null);
        const i = f.indexOf(document.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    }, true);
    addEventListener('resize', size);
  }

  function size() {
    if (!root || root.hidden) return;
    const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  }

  function card(title, msg, go) {
    q('.lc-title').textContent = title; q('.lc-msg').textContent = msg; q('.lc-go').textContent = go;
    q('.lc-card').hidden = false; q('.lc-go').focus();
  }
  function hud() {
    q('.lc-score').textContent = score; q('.lc-best').textContent = best;
  }

  function open() {
    if (!root) build();
    back = document.activeElement; root.hidden = false;
    document.documentElement.classList.add('game-on');
    try { best = +localStorage.getItem(BEST_KEY) || 0; } catch (_) { best = 0; }
    size(); objs = []; halves = []; parts = []; texts = []; trail = [];
    state = 'idle'; score = 0; hud(); q('.lc-time').textContent = ROUND; q('.lc-time').classList.remove('low');
    card('Lantern Cut', 'Drag across the lanterns to cut them before they float away. Gold ones are worth 5. Leave the ink alone, it costs you 3.', 'Start');
    last = performance.now(); spawnAt = last + 300;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function close() {
    if (!root || root.hidden) return;
    cancelAnimationFrame(raf); root.hidden = true; state = 'idle'; down = false;
    document.documentElement.classList.remove('game-on');
    if (back && back.focus) back.focus({ preventScroll: true });
  }
  function start() {
    state = 'play'; score = 0; cut = 0; missed = 0; stroke = 0; shake = 0;
    objs = objs.filter(o => o.y > H * .2); texts = []; hud();
    q('.lc-card').hidden = true; t0 = performance.now(); spawnAt = t0 + 200;
    cv.focus && cv.focus();
  }
  function end() {
    state = 'over'; down = false; trail = []; lastPt = null;
    const isBest = score > best;
    if (isBest) { best = score; try { localStorage.setItem(BEST_KEY, best); } catch (_) {} }
    hud();
    const lines = `You cut ${cut} lantern${cut === 1 ? '' : 's'} and let ${missed} float away. Score ${score}.`;
    card(isBest && score > 0 ? 'New best' : 'Time', isBest && score > 0 ? lines : `${lines} Your best is ${best}.`, 'Play again');
  }

  function spawn(now) {
    const k = state === 'play' ? Math.min(1, (now - t0) / 1000 / ROUND) : 0;
    const r = Math.max(24, Math.min(W, H) * (.036 + Math.random() * .014)); /* at least 24px so fingers can hit them on phones */
    const roll = Math.random(), kind = state !== 'play' ? 'lantern' : roll < .15 ? 'ink' : roll < .22 ? 'gold' : 'lantern';
    objs.push({ kind, r, x: r * 1.5 + Math.random() * (W - r * 3), y: H + r * 1.6, vy: -H * (.17 + .17 * k) * (.8 + Math.random() * .45), sw: 12 + Math.random() * 26, ph: Math.random() * 6.28, cx: 0, cy: 0 });
    spawnAt = now + (state === 'play' ? (820 - 430 * k) : 1300) * (.65 + Math.random() * .7);
  }

  function cutAlong(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
    if (L2 < 9) return;
    for (let i = objs.length - 1; i >= 0; i--) {
      const o = objs[i];
      const t = Math.max(0, Math.min(1, ((o.cx - a.x) * dx + (o.cy - a.y) * dy) / L2));
      const px = a.x + t * dx - o.cx, py = a.y + t * dy - o.cy;
      if (px * px + py * py < (o.r * 1.08) ** 2) { objs.splice(i, 1); hit(o, Math.atan2(dy, dx)); }
    }
  }
  function hit(o, ang) {
    const red = getComputedStyle(document.documentElement).getPropertyValue('--red').trim() || '#c41e1e';
    if (o.kind === 'ink') {
      score = Math.max(0, score - 3); stroke = 0; shake = 12;
      float(o.cx, o.cy, '−3', red);
      for (let i = 0; i < 18; i++) parts.push({ x: o.cx, y: o.cy, vx: (Math.random() - .5) * 520, vy: (Math.random() - .7) * 420, life: 1, s: 2 + Math.random() * 5, col: dark() ? '#05070a' : '#111' });
    } else {
      const pts = o.kind === 'gold' ? 5 : 1; score += pts; cut++; stroke++;
      float(o.cx, o.cy - o.r, '+' + pts, o.kind === 'gold' ? '#d99a2b' : red);
      const nx = -Math.sin(ang), ny = Math.cos(ang);
      for (const s of [1, -1]) halves.push({ kind: o.kind, r: o.r, x: o.cx, y: o.cy, vx: nx * 120 * s, vy: ny * 120 * s - 60, rot: 0, vr: (Math.random() * 3 + 2) * s, ang, side: s, life: 1 });
      for (let i = 0; i < 14; i++) parts.push({ x: o.cx, y: o.cy, vx: (Math.random() - .5) * 460, vy: (Math.random() - .8) * 380, life: 1, s: 1.5 + Math.random() * 3, col: Math.random() < .6 ? '#f3b75c' : red });
    }
    hud();
  }
  function combo(n) {
    const extra = (n - 2) * 2; score += extra; hud();
    float(W / 2, H * .3, `${n} in one cut  +${extra}`, getComputedStyle(document.documentElement).getPropertyValue('--ink').trim(), 1.6);
  }
  function float(x, y, txt, col, big = 1) { texts.push({ x, y, txt, col, life: 1, big }); }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (state === 'play') {
      const left = ROUND - (now - t0) / 1000, el = q('.lc-time');
      el.textContent = Math.max(0, Math.ceil(left)); el.classList.toggle('low', left <= 5);
      if (left <= 0) end();
    }
    if (now >= spawnAt) spawn(now);
    const tt = now / 1000;
    for (let i = objs.length - 1; i >= 0; i--) {
      const o = objs[i]; o.y += o.vy * dt; o.cx = o.x + Math.sin(o.ph + tt * 1.3) * o.sw; o.cy = o.y;
      if (o.y < -o.r * 2.5) { objs.splice(i, 1); if (state === 'play' && o.kind !== 'ink') missed++; }
    }
    for (let i = halves.length - 1; i >= 0; i--) { const h = halves[i]; h.vy += 900 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt; h.life -= dt * .7; if (h.y > H + 80 || h.life <= 0) halves.splice(i, 1); }
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.4; if (p.life <= 0) parts.splice(i, 1); }
    for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; t.y -= 40 * dt; t.life -= dt * .9; if (t.life <= 0) texts.splice(i, 1); }
    while (trail.length && now - trail[0].t > 140) trail.shift();
    shake *= .86;
    draw(tt);
  }

  function lantern(c, r, kind) {
    const night = dark(), body = kind === 'gold' ? '#e8a93a' : '#c41e1e', cap = night ? '#07090c' : '#151515';
    if (night || kind === 'gold') {
      const g = c.createRadialGradient(0, 0, r * .3, 0, 0, r * 2.3);
      g.addColorStop(0, kind === 'gold' ? 'rgba(243,183,92,.45)' : 'rgba(255,110,70,.32)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 2.3, 0, 6.283); c.fill();
    }
    c.fillStyle = body; c.beginPath(); c.ellipse(0, 0, r * .8, r, 0, 0, 6.283); c.fill();
    c.fillStyle = 'rgba(255,240,200,.16)'; c.beginPath(); c.ellipse(-r * .22, -r * .1, r * .26, r * .7, 0, 0, 6.283); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.2;
    for (const k of [-.6, -.3, 0, .3, .6]) { const w = Math.sqrt(1 - k * k) * r * .8; c.beginPath(); c.moveTo(-w, k * r); c.quadraticCurveTo(0, k * r + r * .06, w, k * r); c.stroke(); }
    c.fillStyle = cap; c.fillRect(-r * .4, -r * 1.1, r * .8, r * .2); c.fillRect(-r * .4, r * .9, r * .8, r * .2);
    c.strokeStyle = cap; c.lineWidth = 2; c.beginPath(); c.moveTo(0, r * 1.1); c.lineTo(0, r * 1.45); c.stroke();
  }
  function ink(c, r, tt) {
    const night = dark();
    c.fillStyle = night ? '#030405' : '#111';
    c.beginPath();
    for (let i = 0; i <= 24; i++) { const a = i / 24 * 6.283, rr = r * (.92 + .1 * Math.sin(a * 5 + tt * 3)); i ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    c.fill();
    c.beginPath(); c.ellipse(r * .1, r * 1.02, r * .12, r * .3, 0, 0, 6.283); c.fill();
    c.strokeStyle = night ? 'rgba(236,230,214,.5)' : 'rgba(196,30,30,.55)'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(0, 0, r * 1.12, 0, 6.283); c.stroke();
  }

  function draw(tt) {
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    if (shake > .5) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    for (const o of objs) { ctx.save(); ctx.translate(o.cx, o.cy); ctx.rotate(Math.sin(o.ph + tt * 1.3) * .08); o.kind === 'ink' ? ink(ctx, o.r, tt) : lantern(ctx, o.r, o.kind); ctx.restore(); }
    for (const h of halves) {
      ctx.save(); ctx.globalAlpha = Math.max(0, h.life); ctx.translate(h.x, h.y); ctx.rotate(h.ang + h.rot);
      ctx.beginPath(); h.side > 0 ? ctx.rect(-h.r * 2, 0, h.r * 4, h.r * 2) : ctx.rect(-h.r * 2, -h.r * 2, h.r * 4, h.r * 2); ctx.clip();
      ctx.rotate(-h.ang); lantern(ctx, h.r, h.kind); ctx.restore();
    }
    for (const p of parts) { ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.283); ctx.fill(); }
    ctx.globalAlpha = 1;
    if (trail.length > 1) { /* the blade: ink stroke with a red edge, thinning towards the tail */
      const n = trail.length, inkCol = dark() ? '235,231,223' : '18,18,18';
      for (let i = 1; i < n; i++) {
        const a = trail[i - 1], b = trail[i], w = 2 + 9 * (i / n);
        ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(${inkCol},${.85 * i / n})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.strokeStyle = `rgba(196,30,30,${.8 * i / n})`; ctx.lineWidth = w * .35; ctx.beginPath(); ctx.moveTo(a.x, a.y - w * .4); ctx.lineTo(b.x, b.y - w * .4); ctx.stroke();
      }
    }
    for (const t of texts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, t.life * 1.5)); ctx.fillStyle = t.col;
      ctx.font = `800 ${Math.round(26 * t.big)}px "Shippori Mincho B1", serif`; ctx.textAlign = 'center'; ctx.fillText(t.txt, t.x, t.y);
    }
    ctx.restore(); ctx.globalAlpha = 1;
  }

  window.LanternCut = { open, close };
})();
