/* meruw.dev: Molly, for whoever finds her.
 *
 * A click on the small cat of the meadow (or her name, typed anywhere on the page) opens the paper in a circle, and there
 * she is: asleep on her paws, one over the other, next to the ball of yarn she goes after at the top of the page, with the butterfly
 * of the meadow on the tip of her tail. There are no outlines: flat shapes, and shade in loose dots with the grain of the
 * pond, as in a print. She breathes; when somebody comes near she smiles in her sleep and the butterfly beats its wings.
 */
(function () {
  'use strict';
  const M = window.MERUW; if (!M || !M.grain || !M.voxel) return;
  const { sin, cos, min, max, round, floor, hypot, exp, PI } = Math, { rgb, pack } = M.voxel, path = d => new Path2D(d), W = 262, H = 150;
  // the inks: each one, and what it turns into in the shade
  const C = { fur: ['#e9d8c6', '#c9b2ab'], light: ['#fbf3e8', '#dccbc6'], mark: ['#a48d80', '#8b756f'], dark: ['#6f615e', '#5b4f52'], pink: ['#e3b0a6', '#cc958f'], blush: ['#efb0aa', '#e39c99'], eye: ['#3f7aa3', '#3f7aa3'], nose: ['#c27a6c', '#c27a6c'], blue: ['#7ea6dc', '#5a80bd'], lilac: ['#c6b3e6', '#a48fcd'] }, NAMES = Object.keys(C), LIST = NAMES.map(n => rgb(C[n][0])), INKS = NAMES.map(n => C[n].map(c => pack(rgb(c))));
  const BODY = path('M96 134C78 112 88 86 116 80C142 72 186 62 206 88C218 104 217 124 207 134Z'), HAUNCH = path('M158 134C150 112 162 92 184 92C206 92 216 114 208 134Z'), FOOT = path('M148 134C142 134 141 124 150 123L176 123C184 124 184 134 178 134Z'), CHEST = path('M46 106L112 104L120 134L50 134Z');
  const HEAD = path('M34 95C33 71 50 57 78 57C106 57 123 71 122 95C121 113 103 122 78 122C53 122 35 113 34 95Z'), EARS = [path('M38 84C36 64 36 47 42 40C46 37 61 48 67 62Z'), path('M118 84C120 64 120 47 114 40C110 37 95 48 89 62Z')], TIPS = [path('M37 60C37 50 39 43 42 40C45 38 52 42 58 48C50 49 43 54 37 60Z'), path('M119 60C119 50 117 43 114 40C111 38 104 42 98 48C106 49 113 54 119 60Z')], INNER = [path('M44 71C42 62 43 55 46 53C50 53 56 57 60 62Z'), path('M112 71C114 62 113 55 110 53C106 53 100 57 96 62Z')];
  const FOREHEAD = path('M78 58L78 71M69 59L70.500 68M87 59L85.500 68'), CHEEKS = path('M35 91L45 92.500M37 101L46 100M121 91L111 92.500M119 101L110 100'), MUZZLE = path('M62 108C62 100 70 97 78 101C86 97 94 100 94 108C94 117 86 120 78 120C70 120 62 117 62 108Z'), NOSE = path('M74.500 100.500C74.500 98.500 81.500 98.500 81.500 100.500C81.500 102.500 79 104 78 104C77 104 74.500 102.500 74.500 100.500Z'), MOUTH = path('M78 104.500C78 109 72.500 110 71 107M78 104.500C78 109 83.500 110 85 107');
  const pen = () => document.createElement('canvas').getContext('2d', { willReadFrequently: true }), ink = pen(), dim = pen(); let near = 0, until = 0, now = 0, born = 0;
  const draw = box => { M.stage(box, { rate: 16, tall: w => round(w * H / W), draw(v, t, dt, still) {
    now = t; const k = v.w / W, night = document.documentElement.dataset.now === 'dark', both = [ink, dim]; near += ((t < until ? 1 : 0) - near) * (1 - exp(-dt * 3.4)); M.voxel.mood(night ? '#101b33' : '#1c3a63', '#ffffff', 0);
    for (const c of both) { if (c.canvas.width !== v.w || c.canvas.height !== v.h) { c.canvas.width = v.w; c.canvas.height = v.h; } c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round'; }
    // a shape in one ink; `from` and `to` are the ends of its shade: none at the first, all of it at the second
    const tone = (from, to, most) => { const q = dim.createLinearGradient(...from, ...to); q.addColorStop(0, '#000'); q.addColorStop(1, `rgb(${most * 255 | 0},0,0)`); return q; }, fill = (p, colour, from, to, most = .8) => { ink.fillStyle = C[colour][0]; ink.fill(p); dim.fillStyle = from ? tone(from, to, most) : '#000'; dim.fill(p); }, line = (p, colour, w, shade = 0) => { ink.lineWidth = dim.lineWidth = w; ink.strokeStyle = C[colour][0]; ink.stroke(p); dim.strokeStyle = `rgb(${shade * 255 | 0},0,0)`; dim.stroke(p); }, around = (x, y, turn, sx, sy, draw) => { for (const c of both) { c.save(); c.translate(x, y); c.rotate(turn); c.scale(sx, sy); c.translate(-x, -y); } draw(); for (const c of both) c.restore(); }, inside = (p, draw) => { for (const c of both) { c.save(); c.clip(p); } draw(); for (const c of both) c.restore(); };
    const breath = still ? 0 : sin(t * 1.3), sway = still ? 0 : sin(t * .7);
    // the tail: rings all the way up, and dark at the end
    const at = u => { const a = -.12 - u * 1.75 + (sway * .1 + near * sin(t * 2.2) * .06) * u; return a; }; let x = 202, y = 126, tail = [[x, y]]; for (let i = 0; i < 40; i++) { const u = i / 39, a = u < .62 ? at(u / .62) : at(1) + (u - .62) / .38 * 1.5; x += cos(a) * 1.9; y += sin(a) * 1.9; tail.push([x, y]); }
    const piece = (a, b) => { const p = new Path2D(); tail.slice(a, b + 1).forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); return p; }; line(piece(0, 40), 'fur', 12, .25); for (const c of both) c.lineCap = 'butt'; for (let i = 7; i < 32; i += 7) { ink.lineCap = dim.lineCap = 'butt'; line(piece(i, i + 3), 'mark', 12, .2); } for (const c of both) c.lineCap = 'round'; line(piece(35, 40), 'dark', 12, .1); const tip = tail[40];
    around(150, 134, 0, 1, 1 + breath * .017, () => {
      fill(BODY, 'fur', [140, 70], [190, 150], .75); inside(BODY, () => { for (const [a, b, h] of [[128, 122, 22], [146, 139, 24], [164, 157, 21]]) line(path(`M${a} 62C${a + 3} 74 ${b + 6} 80 ${b + 2} ${74 + h}`), 'mark', 5.4, .15); });
      fill(HAUNCH, 'fur', [172, 88], [206, 142], .85); inside(HAUNCH, () => { for (const q of [0, 1]) line(path(`M${214 - q * 5} ${102 + q * 13}C${204 - q * 4} ${101 + q * 13} ${198 - q * 3} ${104 + q * 13} ${194 - q * 2} ${108 + q * 13}`), 'mark', 5, .3); });
    });
    fill(FOOT, 'light', [150, 120], [168, 140], .6); line(path('M151 127L150 131M156.500 127L156 131'), 'mark', 1.5);
    fill(CHEST, 'fur', [90, 160], [90, 108], .95);
    // one paw over the other
    const arm = (a, b, c, bands) => { line(path(`M${a} C${b} ${c}`), 'fur', 15, .3); for (const q of bands) line(path(q), 'mark', 4, .25); };
    arm('46 121', '48 127 62 128', '96 127.5', []); line(path('M92 127.500L103 127.500'), 'light', 14, .2); line(path('M105 125L109 125M105 130L109 130'), 'mark', 1.5);
    arm('122 116', '116 128 98 126.5', '58 127', ['M84 119L82 134.500', 'M73 119.500L72 134.500']); line(path('M60 127L49 127'), 'light', 15.500, .08); line(path('M47 124.500L42.500 124.500M47 129.500L42.500 129.500'), 'mark', 1.5);
    // her head, resting on them
    around(78, 122, sway * .008 - near * .035, 1 + breath * .006, 1 - breath * .008, () => {
      for (const i of [0, 1]) { fill(EARS[i], 'fur', [78, 40], [i ? 124 : 32, 90], .3 + i * .3); fill(TIPS[i], 'dark'); fill(INNER[i], 'pink', [78, 48], [78, 74], .7); }
      fill(HEAD, 'fur', [62, 62], [112, 132], .85); inside(HEAD, () => { line(FOREHEAD, 'mark', 4.2); line(CHEEKS, 'mark', 3.4, .1); }); fill(MUZZLE, 'light', [78, 100], [84, 126], .55); for (const q of [48, 108]) { const e = new Path2D(); e.ellipse(q, 106.500, 7, 3.8, 0, 0, 7); fill(e, 'blush'); }
      const curve = 5 - near * 10; for (const q of [55, 101]) line(path(`M${q - 7.5} ${95 - curve * .3}Q${q} ${95 + curve} ${q + 7.5} ${95 - curve * .3}`), 'eye', 2.9); fill(NOSE, 'nose'); line(MOUTH, 'dark', 1.6);
    });
    // the butterfly on the tip of her tail
    const beat = still ? .95 : .78 + .22 * sin(t * (1.6 + near * 9)), up = near * (5 + sin(t * 5) * 2); around(tip[0], tip[1] - 11 - up, -.12 + sway * .06, 1, 1, () => { const cx = tip[0], cy = tip[1] - 11 - up; for (const s of [-1, 1]) { const wing = (a, b, c, d, turn, colour) => { const p = new Path2D(); p.ellipse(cx + s * a * beat, cy + b, c * beat, d, s * turn, 0, 7); fill(p, colour, [cx, cy - 8], [cx, cy + 9], .6); }; wing(6.5, 5.5, 5.4, 4.6, .5, 'lilac'); wing(10, -4.5, 9.4, 6.4, -.55, 'blue'); } line(path(`M${cx} ${cy - 4}L${cx} ${cy + 8}`), 'dark', 2.2); line(path(`M${cx} ${cy - 5}L${cx - 3} ${cy - 10}M${cx} ${cy - 5}L${cx + 3} ${cy - 10}`), 'dark', .9); });

    // from flat shapes to dots
    const d = ink.getImageData(0, 0, v.w, v.h).data, e = dim.getImageData(0, 0, v.w, v.h).data, G = M.grain, come = still ? 1 : (t - born) / 1.2, floorInk = night ? 0xff52383a : 0xffe8cfd0; let was = -1, key = 0;
    for (let y = 0, i = 0; y < v.h; y++) for (let x = 0; x < v.w; x++, i++) {
      const o = i << 2, n = G[(y & 63) << 6 | x & 63] / 255; if (d[o + 3] < 128) { const r = hypot((x / k - 126) / 112, (y / k - 135) / 8); if (r < 1 && n < (1 - r) * 1.05 * come) v.dots[i] = floorInk; continue; } if (n > come) continue;
      const q = d[o] << 16 | d[o + 1] << 8 | d[o + 2]; if (q !== was) { was = q; let best = 1e9; for (let j = 0; j < LIST.length; j++) { const l = LIST[j], s = (l[0] - d[o]) ** 2 + (l[1] - d[o + 1]) ** 2 + (l[2] - d[o + 2]) ** 2; if (s < best) { best = s; key = j; } } } const s = e[o] / 255; v.dots[i] = INKS[key][n < s * s * 1.15 ? 1 : 0];
    }
    // the yarn is the same as in the meadow, and its thread goes on under her
    const pink = pack(rgb('#e58aa6')); for (let x = 0; x < v.w; x++) { const y = (138 + sin(x / k * .05) * 1.3) * k, i = floor(y) * v.w + x; if (x > 20 * k && !(d[(i << 2) + 3] > 127) && come >= 1) { v.dots[i] = pink; if (G[(x & 63) | 640] > 90) v.dots[i + v.w] = pink; } }
    if (come > .6) v.ball(15 * k, 125 * k, 0, 13 * k, '#e58aa6', '#f5bccb', .5 + near * .5);
  } });
  const greet = () => { until = now + 3.2; }; box.addEventListener('pointerenter', greet); box.addEventListener('pointerdown', greet); };

  // ---- where she hides ----
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches; let egg = null, from = [0, 0], leaving = false;
  const circle = back => { const [x, y] = from, far = hypot(max(x, innerWidth - x), max(y, innerHeight - y)), steps = [{ clipPath: `circle(0 at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }]; return egg.animate(back ? steps.reverse() : steps, { duration: back ? 480 : 800, easing: 'cubic-bezier(.35, 0, .25, 1)', fill: back ? 'forwards' : 'none' }); };
  function leave() { if (leaving) return; if (still) return egg.close(); leaving = true; const a = circle(true); a.finished.then(() => { egg.close(); a.cancel(); leaving = false; }); }
  function open(at) {
    if (egg && egg.open) return; from = at || [innerWidth / 2, innerHeight / 2];
    if (!egg) { egg = document.createElement('dialog'); egg.className = 'egg'; egg.setAttribute('aria-label', 'Molly, a cream cat with grey stripes, asleep next to a ball of yarn with a butterfly on the tip of her tail'); egg.tabIndex = -1; egg.append(document.createElement('div')); document.body.append(egg); egg.addEventListener('click', e => { if (!e.target.closest('.egg div')) leave(); }); egg.addEventListener('cancel', e => { e.preventDefault(); leave(); }); }
    born = now; until = 0; egg.showModal(); egg.focus(); if (!egg.firstChild.firstChild) draw(egg.firstChild); if (!still) circle(false);
  }
  addEventListener('molly', e => open(e.detail)); let typed = ''; addEventListener('keydown', e => { if (e.key.length === 1) { typed = (typed + e.key.toLowerCase()).slice(-5); if (typed === 'molly') open(); } });
})();
