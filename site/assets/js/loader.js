/* ==========================================================================
   Loading screen — "becoming": five stages of a metamorphosis appear one by
   one inside a framed window, rendered as an ASCII / dot-matrix picture on a
   retro CRT (fish-eye bulge, scanlines, flicker, rolling band, power-off).
   No text. Shown once per session; skipped with prefers-reduced-motion.
   ========================================================================== */
(function () {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try { seen = sessionStorage.getItem('prieseity:loaded') === '1'; } catch (e) { /* ignore */ }
  if (reduce || seen) return;
  try { sessionStorage.setItem('prieseity:loaded', '1'); } catch (e) { /* ignore */ }

  const root = document.createElement('div');
  root.className = 'loader';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '<div class="loader__tv"><canvas></canvas><span class="loader__glass"></span></div>';
  document.documentElement.appendChild(root);
  document.documentElement.classList.add('is-loading');

  const tv = root.firstChild;
  const cv = tv.firstChild;
  const ctx = cv.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = tv.clientWidth || Math.min(700, window.innerWidth * .9);
  const H = tv.clientHeight || Math.round(W / 2.2);
  const DW = Math.round(W * dpr), DH = Math.round(H * dpr);
  cv.width = DW; cv.height = DH;

  // flat (un-warped) picture is drawn here, then bent onto the visible canvas
  const flat = document.createElement('canvas'); flat.width = DW; flat.height = DH;
  const fx = flat.getContext('2d'); fx.scale(dpr, dpr);
  const mid = document.createElement('canvas'); mid.width = DW; mid.height = DH;
  const mx = mid.getContext('2d');

  // ---- grid inside the frame ----
  const PAD_X = W * .045, PAD_Y = H * .08;                 // frame position inside the screen
  const FW = W - PAD_X * 2, FH = H - PAD_Y * 2;
  const CELL = Math.max(3, Math.round(FW / 150));
  const COLS = Math.floor(FW / CELL), ROWS = Math.floor(FH / CELL);
  const GX = PAD_X + (FW - COLS * CELL) / 2, GY = PAD_Y + (FH - ROWS * CELL) / 2;

  // glyph atlas (density ramp)
  const RAMP = ['·', ':', '-', '=', '+', '*', '#', '%', '@'];
  const G = Math.ceil(CELL * dpr * 1.25);
  const atlas = document.createElement('canvas'); atlas.width = G * RAMP.length; atlas.height = G;
  const a = atlas.getContext('2d');
  a.fillStyle = '#fff'; a.textAlign = 'center'; a.textBaseline = 'middle';
  a.font = `bold ${G}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
  RAMP.forEach((ch, i) => a.fillText(ch, i * G + G / 2, G / 2 + G * .06));

  // ---- the five stages, drawn in a unit box (0..1) and sampled onto the grid ----
  const off = document.createElement('canvas'); off.width = COLS; off.height = ROWS;
  const o = off.getContext('2d');
  const SLOTS = 5;
  const slotW = COLS / SLOTS;
  const ink = (c, alpha = 1) => { c.fillStyle = c.strokeStyle = `rgba(255,255,255,${alpha})`; };
  const stripes = (c, path, width, dash) => { // cut segment bands across a thick stroke
    c.save(); c.globalCompositeOperation = 'destination-out'; c.lineCap = 'butt'; c.lineWidth = width * 1.1; c.setLineDash(dash); c.stroke(path); c.restore();
  };
  // each stage is drawn in a box 1 unit tall and A units wide (A ≈ .5), uniform scale,
  // so the forms are tall and fill the frame height like the reference
  const STAGES = [
    // 1 · caterpillar standing in an L — tall segmented column, foot turning right, small tail
    (c, A) => {
      const body = new Path2D(`M ${.3 * A} .02 L ${.3 * A} .74 Q ${.3 * A} .84 ${.46 * A} .84 L ${.78 * A} .84`);
      ink(c); c.lineWidth = .15; c.lineCap = 'butt'; c.lineJoin = 'round'; c.stroke(body);
      stripes(c, body, .15, [.014, .022]);
      ink(c, .9); c.lineWidth = .03; c.lineCap = 'round';
      c.beginPath(); c.moveTo(.8 * A, .82); c.quadraticCurveTo(.86 * A, .9, .84 * A, .98); c.stroke();
      ink(c, .55); c.lineWidth = .02; c.beginPath(); c.moveTo(.3 * A, .02); c.lineTo(.3 * A, 0); c.stroke();
    },
    // 2 · hanging straight down, heavier at the bottom — thread on top
    (c, A) => {
      const x = .52 * A;
      ink(c, .85); c.lineWidth = .02; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, .16); c.stroke();
      const body = new Path2D(`M ${x} .14 C ${x + .1} .15 ${x + .1} .32 ${x + .095} .55 C ${x + .09} .8 ${x + .08} .96 ${x - .01} .96 C ${x - .13} .96 ${x - .16} .78 ${x - .13} .62 C ${x - .1} .46 ${x - .1} .24 ${x} .14 Z`);
      ink(c); c.fill(body);
      stripes(c, new Path2D(`M ${x} .14 L ${x} .98`), .34, [.014, .024]);
    },
    // 3 · chrysalis — long pointed spindle on a thread
    (c, A) => {
      const x = .5 * A;
      ink(c, .85); c.lineWidth = .02; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, .22); c.stroke();
      const shell = new Path2D(`M ${x} .2 C ${x + .15} .36 ${x + .15} .72 ${x} .98 C ${x - .15} .72 ${x - .15} .36 ${x} .2 Z`);
      ink(c); c.fill(shell);
      stripes(c, new Path2D(`M ${x} .2 L ${x} .98`), .34, [.008, .03]);
    },
    // 4 · emerging — empty shell on the thread, the new body hanging out diagonally down-left
    (c, A) => {
      const x = .66 * A;
      ink(c, .85); c.lineWidth = .02; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, .14); c.stroke();
      const shell = new Path2D(`M ${x} .12 C ${x + .08} .2 ${x + .08} .5 ${x + .05} .62 L ${x - .05} .62 C ${x - .08} .5 ${x - .08} .2 ${x} .12 Z`);
      ink(c, .45); c.fill(shell); ink(c); c.lineWidth = .026; c.stroke(shell);
      const body = new Path2D(`M ${x} .6 C ${x - .1} .72 ${.3 * A} .84 ${.08 * A} .94`);
      ink(c); c.lineWidth = .1; c.lineCap = 'round'; c.stroke(body);
      const wing = new Path2D(`M ${x - .02} .64 C ${.5 * A} .8 ${.2 * A} .98 ${.1 * A} .98 C ${.24 * A} .86 ${.4 * A} .76 ${x - .02} .64 Z`);
      c.fill(wing);
      stripes(c, body, .14, [.01, .028]);
    },
    // 5 · butterfly — wings open in an X: tall upper wing, wide right wing, lower wing
    (c, A) => {
      const bx = .56 * A, by = .62;
      const up = new Path2D(`M ${bx} ${by} C ${.34 * A} .5 ${.04 * A} .3 ${.12 * A} .2 C ${.32 * A} .22 ${.5 * A} .42 ${bx} ${by} Z`);
      const right = new Path2D(`M ${bx} ${by - .02} C ${.72 * A} .5 ${.94 * A} .46 ${1.0 * A} .54 C ${.94 * A} .66 ${.74 * A} .68 ${bx} ${by} Z`);
      const low = new Path2D(`M ${bx} ${by + .02} C ${.38 * A} .7 ${.1 * A} .78 ${.04 * A} .88 C ${.2 * A} .96 ${.46 * A} .9 ${bx} ${by + .02} Z`);
      ink(c, .9); [up, right, low].forEach((p) => c.fill(p));
      ink(c); c.lineWidth = .018; [up, right, low].forEach((p) => c.stroke(p));
      c.save(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = .012;   // vein gaps
      [[.16 * A, .24], [.06 * A, .86], [.96 * A, .54]].forEach(([vx, vy]) => { c.beginPath(); c.moveTo(bx, by); c.lineTo(vx, vy); c.stroke(); });
      c.restore();
      ink(c); c.lineWidth = .045; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx - .01, by + .06); c.lineTo(bx + .02, by - .08); c.stroke();
      ink(c, .85); c.lineWidth = .012; c.beginPath(); c.moveTo(bx + .02, by - .08); c.quadraticCurveTo(bx + .04, .4, bx + .02, .32); c.stroke(); // antenna
    }
  ];
  const fields = STAGES.map((draw, s) => {
    o.clearRect(0, 0, COLS, ROWS);
    const sw = slotW * .9, sh = ROWS * .92;
    o.save(); o.translate(s * slotW + (slotW - sw) / 2, (ROWS - sh) / 2); o.scale(sh, sh);
    draw(o, sw / sh);
    o.restore();
    const d = o.getImageData(0, 0, COLS, ROWS).data, f = new Float32Array(COLS * ROWS);
    for (let i = 0; i < f.length; i++) f[i] = d[i * 4 + 3] / 255;
    return f;
  });
  const field = new Float32Array(COLS * ROWS);
  const slotOf = (x) => Math.min(SLOTS - 1, Math.floor(x / slotW));

  // timeline (ms)
  const T_FRAME = 120, FRAME_DUR = 420, T_FIRST = 560, GAP = 430, GROW = 520, T_OFF = 3600, T_END = 4150;
  const cur = new Float32Array(COLS * ROWS);
  const seed = new Float32Array(COLS * ROWS).map(() => Math.random());
  const t0 = performance.now();
  let off2 = false, done = false;
  const sm = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

  // fish-eye: bend rows, then columns (barrel distortion)
  const K = .085;
  const warp = () => {
    mx.clearRect(0, 0, DW, DH);
    for (let y = 0; y < DH; y += 2) {
      const v = (y / DH) * 2 - 1, s = 1 - K * v * v * 1.4;
      mx.drawImage(flat, 0, y, DW, 2, (DW - DW * s) / 2, y, DW * s, 2);
    }
    ctx.clearRect(0, 0, DW, DH);
    for (let x = 0; x < DW; x += 2) {
      const u = (x / DW) * 2 - 1, s = 1 - K * u * u;
      ctx.drawImage(mid, x, 0, 2, DH, x, (DH - DH * s) / 2, 2, DH * s);
    }
    // faint chromatic fringe
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .1;
    ctx.drawImage(cv, -2 * dpr, 0); ctx.drawImage(cv, 2 * dpr, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  };

  const frameAt = (t) => {
    fx.clearRect(0, 0, W, H);
    // frame lines draw clockwise from the top-left
    const p = sm((t - T_FRAME) / FRAME_DUR), per = 2 * (FW + FH);
    let len = p * per;
    fx.strokeStyle = 'rgba(255,255,255,.95)'; fx.lineWidth = 2; fx.beginPath(); fx.moveTo(PAD_X, PAD_Y);
    const seg = (dx, dy, l) => { const k = Math.min(1, len / l); fx.lineTo(fx._x += dx * k, fx._y += dy * k); len -= l; return len > 0; };
    fx._x = PAD_X; fx._y = PAD_Y;
    if (len > 0 && seg(FW, 0, FW) && seg(0, FH, FH) && seg(-FW, 0, FW)) seg(0, -FH, FH);
    fx.stroke();

    // stages grow in one by one
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const i = y * COLS + x, s = slotOf(x);
        const k = (t - (T_FIRST + s * GAP)) / GROW;         // 0 → 1 for this slot
        let target = 0;
        if (k > 0) {
          const f = fields[s][i];
          const grow = sm(k * 1.4 - (1 - y / ROWS) * .4);    // forms rise from the bottom like growth
          target = k < .35 ? (seed[i] > .7 && f > .05 ? Math.random() * .8 : 0) : f * grow;
          if (k < 1 && Math.random() < .08 * (1 - k)) target = Math.random() * .6; // static
        }
        cur[i] += (target - cur[i]) * .3;
        const v = cur[i] * (.85 + Math.random() * .15);
        if (v < .05) continue;
        fx.globalAlpha = Math.min(1, .3 + v * 1.5);
        const g = Math.min(RAMP.length - 1, Math.floor(v * RAMP.length));
        fx.drawImage(atlas, g * G, 0, G, G, GX + x * CELL, GY + y * CELL, CELL, CELL);
      }
    }
    fx.globalAlpha = 1;
  };

  const tick = (now) => {
    const t = now - t0;
    frameAt(t);
    warp();
    if (!off2 && t > T_OFF) { off2 = true; root.classList.add('is-off'); }
    if (t > T_END && !done) {
      done = true;
      root.classList.add('is-done');
      document.documentElement.classList.remove('is-loading');
      setTimeout(() => root.remove(), 700);
    }
    if (root.isConnected) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
