/* meruw.dev intro.
 *
 * A comet draws three orbits of flowers and small stars, they spiral into a line-drawn cat
 * with the site name, and the cat opens as an iris onto the page itself. About five seconds;
 * any click, key press or scroll skips it, and the page opens in a ripple from there (ripple.js). theme.js has already picked the colours and decided
 * whether the intro runs at all (it does not with prefers-reduced-motion).
 *
 * The whole film is one function of time, render(seconds), drawn on a full-viewport canvas in
 * a 1280 x 720 logical frame that is scaled and centred to fit. The big line is picked at random
 * from PHRASES below; the signature under it comes from the script tag:
 *   <script src="/ident/intro.js" defer data-tagline="MERUW · DEVELOPER"></script>
 * A data-name attribute pins the big line to one text. On localhost, ?name= and ?tagline=
 * override both for trying wordings.
 */
(function () {
  'use strict';
  const root = document.documentElement, M = window.MERUW;
  if (!M || !root.classList.contains('intro')) return;
  M.introStarted = true;

  const P = M.theme;   // { paper, ink, ink2, star, sat, shapes, glint }
  const tag = document.currentScript, query = new URLSearchParams(location.search);
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  // The big line is a different joke on every view; the small line under it is the signature.
  const PHRASES = [
    'meow, world',
    'curiosity built this',
    'works on my machine',
    'cat /dev/meow',
    'purr request approved',
    'git commit -m "meow"',
    '404: nap not found',
    'not a bug, a cat',
    'while (true) nap()',
    'paws before deploy',
    'attention is all i knead',
    'trained on tuna',
    'fine-tuned on naps',
    'tabs, spaces, naps',
    'sudo pet the cat',
    'nine lives of code',
    'ship it, gently',
    'console.log("meow")',
    'claws and effect',
    'zero-shot napper'
  ];
  const NAME = (local && query.get('name')) || (tag && tag.dataset.name) || PHRASES[Math.floor(Math.random() * PHRASES.length)];
  const TAGLINE = local && query.get('tagline') != null ? query.get('tagline')
    : tag && tag.dataset.tagline != null ? tag.dataset.tagline : 'MERUW · DEVELOPER';

  const CX = 640, CY = 360, TAU = Math.PI * 2;
  const DISPLAY = '"M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Arial Rounded MT Bold",system-ui,sans-serif';
  const BODY = '"DM Sans",system-ui,-apple-system,"Segoe UI",sans-serif';

  // Two clocks. The orrery runs on its own, faster clock (w = seconds * WS); everything from
  // the burst on runs on t = seconds - SHIFT, so the burst lands at t = 2.08.
  const WIND0 = 2.12, IM0 = 2.3, IM1 = 2.55, BURST = 2.48, WS = 1.45;
  const SHIFT = BURST / WS - 2.08, END = 5.62;

  // ---- helpers ----
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, p) => a + (b - a) * p;
  const smooth = p => p * p * (3 - 2 * p);
  const eOut = p => 1 - Math.pow(1 - p, 3);
  const eIn = p => p * p * p;
  const eInOut = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const eBack = (p, c = 1.70158) => 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2);
  const spring = p => p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-7 * p) * Math.cos(11 * p);
  const bump = (t, c, w) => Math.max(0, 1 - Math.abs(t - c) / w);
  function rng(seed) {
    return () => {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const rgba = (h, a) => { const c = rgb(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };

  // ---- canvas: full viewport, logical frame centred and scaled to fit ----
  const cv = document.createElement('canvas');
  cv.className = 'intro-canvas';
  cv.setAttribute('aria-hidden', 'true');
  const ctx = cv.getContext('2d');
  const view = { k: 1, ox: 0, oy: 0, irisMax: 980 };
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1), vw = window.innerWidth, vh = window.innerHeight;
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    const fit = Math.min(vw / 760, vh / 620, 1.5);
    view.k = fit * dpr;
    view.ox = cv.width / 2 - CX * view.k;
    view.oy = cv.height / 2 - CY * view.k;
    view.irisMax = (Math.hypot(vw, vh) / 2 / fit + 90) / .78;   // the cat's narrowest radius is 0.78 of R
  }

  // ---- shapes: flat, soft, one colour each ----
  function starPath(r, pinch) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 - Math.PI / 2, b = a + Math.PI / 2, m = a + Math.PI / 4;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.quadraticCurveTo(Math.cos(m) * r * pinch, Math.sin(m) * r * pinch, Math.cos(b) * r, Math.sin(b) * r);
    }
    ctx.closePath();
  }
  function softStar(r, color) {   // a plump four-point sparkle with rounded tips
    if (r <= 0) return;
    starPath(r * .87, .4);
    ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineJoin = 'round'; ctx.lineWidth = r * .26;
    ctx.fill(); ctx.stroke();
  }
  function blossom(d, pr, mid) {   // five overlapping round petals as one silhouette
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + i * TAU / 5;
      ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, pr, 0, TAU); ctx.fill();
    }
    ctx.beginPath(); ctx.arc(0, 0, mid, 0, TAU); ctx.fill();
  }
  function flower(r, color, bloom) {   // a scalloped outline with a dot, the same weight as the rings
    ctx.fillStyle = color; blossom(r * .5 * bloom, r * .44, r * .34);
    ctx.fillStyle = P.paper; blossom(r * .5 * bloom, r * .31, r * .32);
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, r * .11, 0, TAU); ctx.fill();
  }
  function paw(r, color) {   // one pad and four toes, toes pointing up
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(0, r * .3, r * .56, r * .46, 0, 0, TAU); ctx.fill();
    for (const [x, y] of [[-.62, -.22], [-.22, -.62], [.22, -.62], [.62, -.22]]) {
      ctx.beginPath(); ctx.ellipse(x * r, y * r, r * .2, r * .24, x * .5, 0, TAU); ctx.fill();
    }
  }

  // ---- beat 1: the orrery. Three bands, every shape in its own slot, bands never touch. ----
  const BANDS = [
    { R: 106, w: -.5, v: -2.4, delay: .07 },
    { R: 180, w: .26, v: 1.9, delay: 0 },
    { R: 262, w: .38, v: 1.5, delay: .12 }
  ];
  const COMET_R = 180;
  const cometU = t => t < .95 ? smooth(prog(t, .15, .95)) : 1 + .45 * eOut(prog(t, .95, 1.4));
  function cometPos(u) {
    if (u <= 1) { const a = -Math.PI / 2 + TAU * u; return [Math.cos(a) * COMET_R, Math.sin(a) * COMET_R]; }
    const v = (u - 1) / .45, a = -Math.PI / 2 + 2.8 * v, r = COMET_R * Math.pow(1 - v, 1.4);
    return [Math.cos(a) * r, Math.sin(a) * r];
  }
  const wreath = (() => {
    const R = rng(11), out = [];
    function add(band, a0, spec) {
      const b = BANDS[band];
      let best = .15, bd = 9;
      for (let tt = .15; tt <= .95; tt += .004) {   // when does the comet pass this slot?
        const ca = -Math.PI / 2 + TAU * smooth(prog(tt, .15, .95)), sa = a0 + b.w * tt;
        const d = Math.abs((((ca - sa) % TAU) + TAU + Math.PI) % TAU - Math.PI);
        if (d < bd) { bd = d; best = tt; }
      }
      out.push({ ...spec, band, a0, d: best + b.delay, ph: R() * TAU, tilt: (R() - .5) * .4, ci: out.length });
    }
    const bloom = r => ({ k: 'flower', r, big: true });
    const ring = r => ({ k: 'ring', r, big: true });
    const star = r => ({ k: 'star', r });
    const dot = r => ({ k: 'dot', r });
    const plus = r => ({ k: 'plus', r });
    const pawS = r => ({ k: 'paw', r });
    // middle band: flowers and rings as anchors, small fillers between them
    [bloom(32), ring(26), bloom(29), ring(22), bloom(31), ring(25), bloom(28), ring(23)]
      .forEach((s, i) => add(1, .2 + i * TAU / 8, s));
    [dot(8), pawS(12), dot(7), plus(9), dot(9), pawS(12), dot(7), plus(9)]
      .forEach((s, i) => add(1, .2 + (i + .5) * TAU / 8, s));
    [star(14), dot(7), plus(8), star(13), dot(6), star(15), dot(8), plus(8), star(13), dot(6)]
      .forEach((s, i) => add(0, .1 + i * TAU / 10, s));
    [{ k: 'flower', r: 20 }, dot(8), pawS(14), ring(11), star(17), dot(6), plus(9), { k: 'flower', r: 21 }, dot(8), ring(10), pawS(14), star(18), dot(7), plus(9)]
      .forEach((s, i) => add(2, i * TAU / 14, s));
    return out;
  })();
  const dust = (() => {
    const R = rng(31), out = [];
    for (let i = 0; i < 48; i++) {
      const tb = .17 + i / 48 * 1.2;
      out.push({ tb, life: Math.min(.6 + R() * .6, 2.2 - tb), ox: (R() - .5) * 12, oy: (R() - .5) * 12, vx: (R() - .5) * 52, vy: (R() - .5) * 52 + 16, r: 1.8 + R() * 2.8, star: R() < .5, ci: i, ph: R() * TAU });
    }
    return out;
  })();

  function shapeState(o, t, lag) {
    const b = BANDS[o.band];
    const p = prog(t, o.d, o.d + .34);
    if (p <= 0) return null;
    const tl = t - lag;
    const im = eIn(prog(tl, IM0 + o.band * .04, IM1));
    if (im >= 1) return null;
    const settled = smooth(prog(t, o.d + .3, o.d + .75));
    const ang = o.a0 + b.w * t + b.v * eIn(prog(tl, WIND0 - .1, IM1)) - .14 * (1 - eOut(p));
    let rad = lerp(b.R + (COMET_R - b.R) * .45, b.R, eBack(p, 1.4));
    rad *= 1 + .045 * (1 - eInOut(prog(t, 1.15, 1.5)));                 // the ring tightens once it is full
    rad *= 1 + .08 * Math.sin(Math.PI * prog(t, WIND0, IM0 + .02));     // breathes out before the collapse
    rad += 3.5 * Math.sin(3 * ang - t * 5 + o.band * 2) * settled;      // a wave runs through each band
    rad *= 1 - im;
    const twinkle = 1 + settled * .07 * Math.sin(t * 5.2 + o.ph);
    const own = o.k === 'plus' ? 1.4 * (t - o.d) : o.k === 'flower' ? .5 * (t - o.d) : settled * Math.sin(t * 2.2 + o.ph) * .22;
    return {
      x: CX + Math.cos(ang) * rad, y: CY + Math.sin(ang) * rad,
      sc: eBack(p, 2.6) * twinkle * (1 - .82 * im),
      rot: (o.k === 'paw' ? ang + Math.PI : o.tilt) - 1.8 * (1 - eOut(p)) + own + Math.sign(b.v) * 2.4 * im,   // paws walk along their orbit
      a: clamp(p * 4), p, im
    };
  }
  function drawShape(o, color, bloom) {
    switch (o.k) {
      case 'star': softStar(o.r * 1.12, color); break;
      case 'flower': flower(o.r * 1.06, color, bloom); break;
      case 'paw': paw(o.r, color); break;
      case 'ring':
        ctx.beginPath(); ctx.arc(0, 0, o.r, 0, TAU);
        ctx.strokeStyle = color; ctx.lineWidth = 4.5; ctx.stroke(); break;
      case 'dot':
        ctx.beginPath(); ctx.arc(0, 0, o.r, 0, TAU);
        ctx.fillStyle = color; ctx.fill(); break;
      case 'plus':
        ctx.beginPath(); ctx.moveTo(-o.r, 0); ctx.lineTo(o.r, 0); ctx.moveTo(0, -o.r); ctx.lineTo(0, o.r);
        ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke(); break;
    }
  }
  const seedRot = t => -1.3 + 2.2 * (t - BURST);
  const seedR = t => 10 * eBack(prog(t, 1.32, 1.62), 2.5) * (1 + .12 * Math.sin(t * 9)) + 6 * eIn(prog(t, IM0, BURST));
  function drawWreath(t) {
    const cols = P.shapes, nC = cols.length, bright = nC > 1 ? cols.filter(c => c !== P.ink) : cols;
    const collapse = eIn(prog(t, IM0, IM1));

    // light gathering in the centre
    const ga = (.34 * eOut(prog(t, 1.0, 1.7)) + .05 * Math.sin(t * 7) * prog(t, 1.2, 1.6) + .4 * collapse) * (1 - prog(t, IM1, IM1 + .3));
    if (ga > 0) {
      const gr = lerp(78, 140, collapse) + 6 * Math.sin(t * 7);
      const g = ctx.createRadialGradient(CX, CY, 0, CX, CY, gr);
      g.addColorStop(0, rgba(P.star, clamp(ga))); g.addColorStop(1, rgba(P.star, 0));
      ctx.fillStyle = g; ctx.fillRect(CX - gr, CY - gr, gr * 2, gr * 2);
    }
    if (t >= IM1) return;

    // dotted orbits, drawn on by the comet and turning with their bands
    const u = cometU(t);
    const guideA = .2 * (1 - prog(t, WIND0, IM0 + .12));
    if (u > 0 && guideA > 0) {
      const scale = (1 + .045 * (1 - eInOut(prog(t, 1.15, 1.5)))) * (1 + .08 * Math.sin(Math.PI * prog(t, WIND0, IM0 + .02)));
      ctx.save();
      ctx.strokeStyle = P.ink; ctx.globalAlpha = guideA; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.setLineDash([1, 9]);
      for (const b of BANDS) {
        ctx.lineDashOffset = -b.w * t * b.R;
        ctx.beginPath(); ctx.arc(CX, CY, b.R * scale, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, u));
        ctx.stroke();
      }
      ctx.restore();
    }

    // stardust shed by the comet
    for (const d of dust) {
      const age = (t - d.tb) / d.life;
      if (age <= 0 || age >= 1) continue;
      const [bx, by] = cometPos(cometU(d.tb)), e = eOut(age);
      ctx.save();
      ctx.translate(CX + bx + d.ox + d.vx * e, CY + by + d.oy + d.vy * e);
      ctx.globalAlpha = Math.sin(Math.PI * age) * (.6 + .4 * Math.sin(t * 18 + d.ph));
      const r = d.r * (1 - .4 * age), c = cols[d.ci % nC];
      if (d.star) { ctx.rotate(t * 3 + d.ph); softStar(r * 1.7, c); }
      else { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = c; ctx.fill(); }
      ctx.restore();
    }

    // the shapes, with ghost trails once they start to fall inward
    for (const o of wreath) {
      const color = o.k === 'flower' ? bright[o.ci % bright.length] : cols[o.ci % nC];
      const s = shapeState(o, t, 0);
      if (!s) continue;
      if (s.im > .01) {
        for (const [lag, a] of [[.045, .1], [.03, .18], [.015, .3]]) {
          const g = shapeState(o, t, lag);
          if (!g) continue;
          ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.rot); ctx.scale(g.sc, g.sc);
          ctx.globalAlpha = a; drawShape(o, color, 1); ctx.restore();
        }
      }
      if (o.big) {   // a soft ring blooms off each anchor as it lands
        const q = prog(t, o.d + .12, o.d + .55);
        if (q > 0 && q < 1) {
          ctx.save(); ctx.translate(s.x, s.y);
          ctx.globalAlpha = .5 * (1 - q);
          ctx.beginPath(); ctx.arc(0, 0, o.r * 1.15 + 6 + 20 * eOut(q), 0, TAU);
          ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
          ctx.restore();
        }
      }
      ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.rot); ctx.scale(s.sc, s.sc);
      ctx.globalAlpha = s.a; drawShape(o, color, lerp(.4, 1, eOut(s.p))); ctx.restore();
    }

    // streaks pulled into the centre during the collapse
    for (let i = 0; i < 16; i++) {
      const q = prog(t, IM0 - .1 + (i % 4) * .03, IM1);
      if (q <= 0 || q >= 1) continue;
      const a = i * TAU / 16 + .2 + 1.2 * eIn(q);
      const r1 = lerp(330, 24, eIn(q)), r2 = lerp(330, 24, eIn(clamp(q + .14)));
      ctx.save();
      ctx.globalAlpha = .55 * Math.sin(Math.PI * q);
      ctx.strokeStyle = cols[i % nC]; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(CX + Math.cos(a) * r1, CY + Math.sin(a) * r1); ctx.lineTo(CX + Math.cos(a + .1) * r2, CY + Math.sin(a + .1) * r2); ctx.stroke();
      ctx.restore();
    }

    // the comet: a tapering tail and a spinning head, then it settles as the seed star
    if (t >= .15 && t < 1.4) {
      ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = P.star;
      for (let k = 16; k >= 1; k--) {
        const u1 = Math.max(0, u - k * .011), u0 = Math.max(0, u - (k - 1) * .011);
        if (u1 === u0) continue;
        const [x1, y1] = cometPos(u1), [x0, y0] = cometPos(u0);
        ctx.globalAlpha = .85 * (1 - k / 17);
        ctx.lineWidth = lerp(7, .8, k / 16);
        ctx.beginPath(); ctx.moveTo(CX + x1, CY + y1); ctx.lineTo(CX + x0, CY + y0); ctx.stroke();
      }
      const [hx, hy] = cometPos(u), hs = eBack(prog(t, .15, .32), 2.4) * (1 - prog(t, 1.28, 1.4));
      ctx.globalAlpha = 1;
      ctx.translate(CX + hx, CY + hy); ctx.rotate(t * 9); ctx.scale(hs, hs);
      ctx.shadowColor = rgba(P.star, .9); ctx.shadowBlur = 18;
      softStar(13, P.star);
      ctx.restore();
    }
    const sr = seedR(t);
    if (sr > .3 && t < BURST) {
      ctx.save(); ctx.translate(CX, CY); ctx.rotate(seedRot(t));
      ctx.shadowColor = rgba(P.star, .9); ctx.shadowBlur = 14;
      softStar(sr, P.star);
      ctx.restore();
    }
  }

  // ---- beat 2: burst and lockup ----
  const EM_Y = 286, WORD_Y = 432, TAG_Y = 522, SEED_R = 16, CAT_R = 64;
  const layout = { fs: 104, letters: [], left: 0, right: 0, tag: [] };
  function computeLayout() {
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.font = `800 104px ${DISPLAY}`;
    layout.fs = Math.min(104, 104 * 660 / Math.max(1, ctx.measureText(NAME).width));   // long lines shrink to fit
    ctx.font = `800 ${layout.fs}px ${DISPLAY}`;
    const total = ctx.measureText(NAME).width;
    layout.left = CX - total / 2; layout.right = layout.left + total; layout.letters = [];
    for (let i = 0; i < NAME.length; i++) {
      if (NAME[i] === ' ') continue;
      const pre = ctx.measureText(NAME.slice(0, i)).width, w = ctx.measureText(NAME[i]).width;
      layout.letters.push({ ch: NAME[i], x: layout.left + pre + w / 2 });
    }
    ctx.font = `600 15px ${BODY}`;
    const ws = [...TAGLINE].map(ch => ctx.measureText(ch).width);
    let x = CX - (ws.reduce((a, b) => a + b, 0) + 6 * Math.max(0, TAGLINE.length - 1)) / 2;
    layout.tag = [...TAGLINE].map((ch, i) => { const o = { ch, x: x + ws[i] / 2 }; x += ws[i] + 6; return o; });
    ctx.restore();
  }

  function drawBurst(t) {
    const p = prog(t, 2.08, 2.6);
    if (p <= 0 || p >= 1) return;
    ctx.save();
    ctx.translate(CX, CY);
    ctx.globalAlpha = (1 - p) * .85;
    ctx.beginPath(); ctx.arc(0, 0, lerp(36, 215, eOut(p)), 0, TAU);
    ctx.strokeStyle = P.star; ctx.lineWidth = lerp(9, .5, p); ctx.stroke();
    ctx.globalAlpha = (1 - p) * .5;
    ctx.beginPath(); ctx.arc(0, 0, lerp(20, 150, eOut(prog(t, 2.14, 2.6))), 0, TAU);
    ctx.strokeStyle = P.sat; ctx.lineWidth = lerp(5, .5, p); ctx.stroke();
    const p2 = prog(t, 2.08, 2.75), cols = P.shapes;
    for (let i = 0; i < 12; i++) {
      const a = i * TAU / 12 + .31 + .5 * eOut(p2), d = lerp(48, 170 + (i % 2) * 52, eOut(p2)), r = (9 - (i % 3) * 2) * (1 - eIn(p2));
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.translate(Math.cos(a) * d, Math.sin(a) * d); ctx.rotate(a + p2 * 3);
      if (i % 2) softStar(r * 1.3, cols[i % cols.length]);
      else { ctx.beginPath(); ctx.arc(0, 0, Math.max(0, r * .7), 0, TAU); ctx.fillStyle = cols[i % cols.length]; ctx.fill(); }
      ctx.restore();
    }
    ctx.restore();
  }

  // the cat: head in unit coordinates (half-width 1); ek 0 = ears folded flat, 1 = ears up
  function catPath(tw, ek) {
    const L = (a, b) => a + (b - a) * ek;
    const tx = L(.7, .86), ty = L(-.72, -1.04), ox = L(.97, 1.03), oy = L(-.5, -.72), ix = L(.5, .58), iy = L(-.78, -.96);
    ctx.beginPath();
    ctx.moveTo(-.95, -.18);
    ctx.quadraticCurveTo(-ox, oy, -tx, ty);
    ctx.quadraticCurveTo(-ix, iy, -.34, -.74);
    ctx.quadraticCurveTo(0, -.88, .34, -.74);
    ctx.quadraticCurveTo(ix + tw * .4, iy - tw * .3, tx + tw, ty - tw * .4);
    ctx.quadraticCurveTo(ox + tw * .5, oy, .95, -.18);
    ctx.bezierCurveTo(1.1, .3, .78, .8, 0, .8);
    ctx.bezierCurveTo(-.78, .8, -1.1, .3, -.95, -.18);
    ctx.closePath();
  }
  function catFlat(R, color) {   // the silhouette, used for the iris
    if (R <= .5) return;
    ctx.save(); ctx.scale(R, R); catPath(0, 1); ctx.restore();
    ctx.fillStyle = color; ctx.fill();
  }
  const eyeOpen = t => prog(t, 2.4, 2.6) * (1 - .92 * bump(t, 3.3, .13));
  const happy = t => smooth(prog(t, 4.2, 4.34));            // the pleased squint just before the iris
  // One calm glance for both eyes together: they drift toward the lead flower only while it
  // passes in front, and ease back to centre when it goes behind.
  function gaze(t) {
    const f = 2.2 + (t - 2.8) * 1.5;
    const front = smooth(clamp(Math.sin(f) * 2.2)) * smooth(prog(t, 2.95, 3.25)) * (1 - happy(t));
    return [.045 * Math.cos(f) * front, .022 * front];
  }
  function catFace(R, t, aux) {
    const g = gaze(t), h = happy(t);
    const breathe = 1 + .012 * Math.sin(t * 2.6) + .06 * Math.sin(Math.PI * prog(t, 4.22, 4.5));
    ctx.save(); ctx.scale(R, R);
    ctx.translate(0, .8); ctx.rotate(g[0] * 1.5); ctx.scale(1, breathe); ctx.translate(0, -.8);   // sway and breathe from the chin
    catPath(.09 * bump(t, 3.82, .13), spring(prog(t, 2.14, 2.78)));                                  // one ear twitches; ears spring up after the head
    ctx.strokeStyle = P.star; ctx.lineJoin = 'round'; ctx.lineWidth = .12; ctx.stroke();
    ctx.globalAlpha *= aux;
    if (h > 0) {   // a blush comes with the squint
      ctx.save(); ctx.globalAlpha *= .5 * h; ctx.fillStyle = P.sat;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * .58, .2, .13, .075, 0, 0, TAU); ctx.fill(); }
      ctx.restore();
    }
    if (h > .5) {  // eyes: two little arches
      ctx.save();
      ctx.strokeStyle = P.ink; ctx.lineWidth = .05; ctx.lineCap = 'round'; ctx.globalAlpha *= (h - .5) * 2;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * .36, .056, .1125, Math.PI * 1.14, Math.PI * 1.86); ctx.stroke(); }
      ctx.restore();
    } else {       // eyes: two dots that blink
      const open = eyeOpen(t) * (1 - h * 2);
      ctx.fillStyle = P.ink;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * .36 + g[0], g[1], .09, Math.max(.018, .108 * open), 0, 0, TAU); ctx.fill(); }
    }
    ctx.fillStyle = P.sat;   // nose
    ctx.beginPath(); ctx.moveTo(-.068, .25); ctx.lineTo(.068, .25); ctx.lineTo(0, .335); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  // the emblem: springs out of the seed star, sits in the lockup, then becomes the iris
  const irisRot = t => .16 * eInOut(prog(t, 4.72, 5.6));
  const irisY = t => lerp(EM_Y, CY, eInOut(prog(t, 4.6, 5.2)));
  function emblem(t) {
    const aux = eOut(prog(t, 2.1, 2.25)) * (1 - prog(t, 4.55, 4.8));
    if (t < 4.55) {
      const k = spring(prog(t, 2.08, 2.85));
      return { y: lerp(CY, EM_Y, eInOut(prog(t, 2.32, 2.82))), r: lerp(SEED_R, CAT_R, k), k, aux, solid: 0, rot: -.234 * (1 - eOut(prog(t, 2.08, 2.6))) };
    }
    const dip = eOut(prog(t, 4.55, 4.72)), g = eIn(prog(t, 4.72, 5.38));
    return { y: irisY(t), r: lerp(CAT_R * (1 - .2 * dip), view.irisMax, g), k: 1, aux, solid: prog(t, 4.55, 4.75), rot: irisRot(t) - .045 * dip * (1 - prog(t, 4.72, 4.9)) };
  }

  // A swirl of petals circles the head: a small flower leads, petals trail behind and thin out.
  // It passes behind the head at the back and in front under the chin; there is no drawn ring.
  const SWIRL = { rx: 112, ry: 34, tilt: -.28, cy: 14, n: 10, gap: .23 };
  function swirlPass(t, front, em) {
    const gone = eIn(prog(t, 4.45, 4.7));
    if (t < 2.4 || gone >= 1) return;
    const k = em.k * (1 - gone), cols = P.shapes.filter(c => c !== P.ink);
    const lead = 2.2 + (t - 2.8) * 1.5;
    ctx.save();
    ctx.translate(CX, em.y); ctx.scale(k, k); ctx.translate(0, SWIRL.cy); ctx.rotate(SWIRL.tilt);
    for (let i = SWIRL.n - 1; i >= 0; i--) {
      const f = lead - i * SWIRL.gap;
      if ((Math.sin(f) > 0) !== front) continue;
      const born = eBack(prog(t, 2.45 + i * .05, 2.78 + i * .05), 2.2);
      if (born <= 0) continue;
      const depth = 1 + .16 * Math.sin(f), u = i / (SWIRL.n - 1);
      ctx.save();
      ctx.translate(Math.cos(f) * SWIRL.rx, Math.sin(f) * SWIRL.ry + Math.sin(t * 3 + i * 1.7) * 2.2 * u);
      ctx.scale(born * depth, born * depth);
      if (i === 0) { ctx.rotate(t * 1.3); flower(13, P.sat, 1); }
      else {
        const r = lerp(8.5, 3, u), c = cols[i % cols.length] || P.star;
        ctx.globalAlpha *= lerp(1, .4, u);
        ctx.rotate(f * 1.5 + i);
        if (i % 3 === 2) softStar(r * 1.2, c);
        else { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, r * .58, r, 0, 0, TAU); ctx.fill(); }
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function drawMark(t, em) {
    swirlPass(t, false, em);
    ctx.save();
    ctx.translate(CX, em.y); ctx.rotate(em.rot);
    if (em.solid < 1) catFace(em.r, t, em.aux);
    if (em.solid > 0) { ctx.globalAlpha = em.solid; catFlat(em.r, P.star); }
    ctx.restore();
    swirlPass(t, true, em);
  }

  const DRIFT = (() => {   // a few petals tumble down behind the lockup
    const R = rng(77), out = [];
    for (let i = 0; i < 8; i++) out.push({ x: -340 + R() * 640, y: -230 + R() * 130, t0: 2.75 + R() * 1.0, r: 6 + R() * 4.5, ph: R() * TAU, vx: 30 + R() * 50, ci: i });
    return out;
  })();
  function drawPetals(t) {
    const gone = 1 - prog(t, 4.35, 4.55), cols = P.shapes.filter(c => c !== P.ink);
    if (gone <= 0) return;
    for (const d of DRIFT) {
      const a = t - d.t0, life = prog(a, 0, 1.7);
      if (a <= 0 || life >= 1) continue;
      ctx.save();
      ctx.translate(CX + d.x + d.vx * a + Math.sin(a * 3 + d.ph) * 16, CY + d.y + 150 * a * (.6 + .35 * a));
      ctx.rotate(a * 2.4 + d.ph); ctx.scale(1, .5 + .5 * Math.sin(a * 5 + d.ph));
      ctx.globalAlpha = Math.pow(Math.sin(Math.PI * life), .6) * .8 * gone;
      ctx.fillStyle = cols[d.ci % cols.length] || P.star;
      ctx.beginPath(); ctx.ellipse(0, 0, d.r * .55, d.r, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  // letters: a sparkle spins up on each slot, then the glyph pops out of it and cools to ink
  function drawWordmark(t) {
    const n = layout.letters.length, mid = (n - 1) / 2, cols = P.shapes, pivot = layout.fs * .36;
    const step = Math.min(.045, .85 / Math.max(1, n));   // long lines pop faster so they finish on time
    ctx.save();
    ctx.font = `800 ${layout.fs}px ${DISPLAY}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    layout.letters.forEach((L, i) => {
      const t0 = 2.5 + i * step, seedCol = cols[i % cols.length];
      const sp = prog(t, t0 - .2, t0 + .12);
      if (sp > 0 && sp < 1) {
        ctx.save();
        ctx.translate(L.x, WORD_Y); ctx.rotate(sp * 2.6);
        const s = Math.sin(Math.PI * sp); ctx.scale(s, s);
        softStar(11, seedCol);
        ctx.restore();
      }
      const p = prog(t, t0, t0 + .46);
      if (p <= 0) return;
      const edge = mid ? Math.abs(i - mid) / mid : 0, o0 = 4.4 + (1 - edge) * .1;
      const q = eIn(prog(t, o0, o0 + .2));   // on the way out the letters shrink toward the cat
      if (q >= 1) return;
      const hop = -18 * Math.sin(Math.PI * clamp(p * 1.3)) * (1 - p);
      ctx.save();
      ctx.translate(lerp(L.x, CX, .25 * q), lerp(WORD_Y, EM_Y + 70, .35 * q) + pivot + hop);
      ctx.rotate((1 - eOut(p)) * (i % 2 ? .26 : -.26));
      const s = eBack(p, 3) * (1 - q);
      ctx.scale(s, s);
      // the line runs from ink to an accent-tinted ink, left to right, as one gradient
      const grad = ctx.createLinearGradient(layout.left - L.x, -pivot - layout.fs * .3, layout.right - L.x, -pivot + layout.fs * .3);
      grad.addColorStop(0, P.ink); grad.addColorStop(1, P.ink2 || P.ink);
      const cool = eOut(clamp(p * 1.5 - .15)), a = clamp(p * 4);
      ctx.globalAlpha = a; ctx.fillStyle = grad;
      ctx.fillText(L.ch, 0, -pivot);
      if (cool < 1) { ctx.globalAlpha = a * (1 - cool); ctx.fillStyle = seedCol; ctx.fillText(L.ch, 0, -pivot); }
      ctx.restore();
    });
    // glint: a slanted highlight that only shows on the letters
    const g = prog(t, 3.55, 4.2);
    if (g > 0 && g < 1) {
      const x = lerp(layout.left - 110, layout.right + 40, eInOut(g)), gh = layout.fs * .74;
      ctx.beginPath();
      for (const [o, w] of [[0, 28], [42, 8]]) {
        ctx.moveTo(x + o + 34, WORD_Y - gh); ctx.lineTo(x + o + 34 + w, WORD_Y - gh);
        ctx.lineTo(x + o + w, WORD_Y + gh); ctx.lineTo(x + o, WORD_Y + gh);
        ctx.closePath();
      }
      ctx.clip();
      ctx.globalAlpha = .55 + .45 * Math.sin(Math.PI * g); ctx.fillStyle = P.glint;
      for (const L of layout.letters) ctx.fillText(L.ch, L.x, WORD_Y);
    }
    ctx.restore();

    const tp = prog(t, 3.1, 3.6), tout = prog(t, 4.4, 4.6);
    if (layout.tag.length && tp > 0 && tout < 1) {   // tagline: tracks in, fades with the name
      ctx.save();
      ctx.font = `600 15px ${BODY}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = P.ink; ctx.globalAlpha = .76 * tp * (1 - tout);
      const widen = 1 + .35 * (1 - eOut(tp));
      for (const c of layout.tag) ctx.fillText(c.ch, CX + (c.x - CX) * widen, TAG_Y);
      ctx.restore();
    }
  }
  const TWINKLES = [{ x: -170, y: -120, t: 3.0, r: 12 }, { x: 186, y: -50, t: 3.5, r: 10 }];
  function drawTwinkles(t) {
    TWINKLES.forEach((k, i) => {
      const p = prog(t, k.t, k.t + .6);
      if (p <= 0 || p >= 1) return;
      ctx.save();
      ctx.translate(CX + k.x, CY + k.y);
      ctx.rotate(p * 1.2);
      const s = Math.sin(Math.PI * p);
      ctx.scale(s, s);
      softStar(k.r, P.shapes[(i + 1) % P.shapes.length]);
      ctx.restore();
    });
  }

  // ---- the film as a function of time ----
  let opened = false;
  function open(at) { if (!opened) { opened = true; window.dispatchEvent(new CustomEvent('intro:open', { detail: at })); } }   // the page can start moving
  function render(seconds) {
    const w = seconds * WS, t = seconds - SHIFT;
    if (t >= 4.7) open();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = P.paper;
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(view.k, 0, 0, view.k, view.ox, view.oy);

    if (w < IM1 + .3) drawWreath(w);
    if (t < 2.08) return;
    if (t < 4.95) { drawPetals(t); drawWordmark(t); drawTwinkles(t); }
    drawBurst(t);
    drawMark(t, emblem(t));

    if (t >= 4.82) {   // iris: a second colour follows the cat, then a cat-shaped hole opens onto the page
      const y = irisY(t), rot = irisRot(t);
      ctx.save(); ctx.translate(CX, y); ctx.rotate(rot);
      catFlat(view.irisMax * eIn(prog(t, 4.82, 5.48)), M.room || P.sat);   // the colour of the page behind it
      ctx.globalCompositeOperation = 'destination-out';
      catFlat(view.irisMax * eIn(prog(t, 4.94, 5.6)), '#000');
      ctx.restore();
    }
  }

  // ---- player ----
  let time = 0, last = null, playing = true, raf = 0, done = false;
  const SKIP_ON = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
  function finish() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    cv.remove();
    root.classList.remove('intro', 'intro-live');
    window.removeEventListener('resize', onResize);
    SKIP_ON.forEach(e => window.removeEventListener(e, skip));
  }
  // A touch opens the page like a drop on water, right where it lands; a key, from the middle.
  let drop = null, since = 0;
  function skip(e) {
    if (done || !playing || drop || time - SHIFT > 4.6) return;      // too late: the cat is opening already
    const p = e && (e.touches && e.touches[0] || e), at = p && p.clientX != null ? [p.clientX, p.clientY] : [window.innerWidth / 2, window.innerHeight * .45];
    open(at); drop = M.ripple && M.ripple(cv, at[0], at[1]);
    if (drop) { since = performance.now(); drop(0); cv.style.visibility = 'hidden'; return; }
    playing = false; cv.style.transition = 'opacity .5s ease'; cv.style.opacity = '0'; setTimeout(finish, 520);
  }
  function onResize() { if (drop) return; resize(); if (!done) render(time); }
  function frame(now) {
    if (done) return;
    if (playing) {
      if (last != null) time += Math.min(.1, (now - last) / 1000);
      last = now;
      if (drop) time = Math.min(time, SHIFT + 4.55);      // under the water the film plays on, short of its own ending
      if (time - SHIFT >= END) return finish();
      render(time);
      if (drop && !drop((now - since) / 1000)) return finish();
    }
    raf = requestAnimationFrame(frame);
  }

  resize();
  computeLayout();
  document.body.appendChild(cv);
  render(0);
  root.classList.add('intro-live');   // the canvas is painted: the CSS cover can go
  window.addEventListener('resize', onResize);
  SKIP_ON.forEach(e => window.addEventListener(e, skip, { passive: true }));
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load(`800 104px "M PLUS Rounded 1c"`, NAME), document.fonts.load('600 15px "DM Sans"', TAGLINE || 'A')])
      .then(computeLayout).catch(() => {});
  }
  raf = requestAnimationFrame(frame);

  // for scripting and tests: MERUW.intro.seek(3.2) draws that frame
  M.intro = {
    duration: END + SHIFT,
    seek(s) { time = s; render(time); },
    pause() { playing = false; },
    play() { playing = true; last = null; },
    skip
  };
})();
