/* meruw.dev: a small press.
 *
 * MERUW.print(box, { w, h, inks, draw }) keeps a drawing in `box` that is printed again and again: flat shapes without
 * outlines, in a few inks, with their shade in loose dots that have the grain of the pond. A drawing is w by h units; draw(p)
 * describes one moment of it with p.fill, p.line, p.around and p.inside, and may answer with a function that adds single
 * dots at the end. p.near goes from 0 to 1 while somebody is close. molly.js uses it.
 */
(function () {
  'use strict';
  const M = window.MERUW; if (!M || !M.grain || !M.voxel) return; const { min, max, round, exp } = Math, { rgb, pack } = M.voxel;
  // every ink, and what it turns into in the shade
  const INKS = {
    fur: ['#e9d8c6', '#c9b2ab'], light: ['#fbf3e8', '#dccbc6'], mark: ['#a48d80', '#8b756f'], dark: ['#6f615e', '#5b4f52'], pink: ['#e3b0a6', '#cc958f'], blush: ['#efb0aa', '#e39c99'], eye: ['#3f7aa3', '#3f7aa3'], nose: ['#c27a6c', '#c27a6c'],
    blue: ['#7ea6dc', '#5a80bd'], lilac: ['#c6b3e6', '#a48fcd'], sky: ['#d3e0f6', '#a3b9e3'], deep: ['#567eb0', '#3f689b'], navy: ['#2c4a70', '#1f3554'], rose: ['#e58aa6', '#cf6d8e'], petal: ['#f5bccb', '#e79db3'], leaf: ['#7fb0a8', '#5b8f8c'], sun: ['#f4dfa6', '#e6c48a'], white: ['#fbfcff', '#d5dff4'],
  };
  M.print = (box, { w: W, h: H, inks, draw, rate = 16, hand = box }) => {
    const LIST = inks.map(n => rgb(INKS[n][0])), DOTS = inks.map(n => INKS[n].map(c => pack(rgb(c)))), pen = () => document.createElement('canvas').getContext('2d', { willReadFrequently: true }), ink = pen(), dim = pen(), both = [ink, dim]; let near = 0, until = 0, now = 0, born = 0, lost = 0;
    const tint = most => `rgb(${most * 255 | 0},${lost * 255 | 0},0)`, tone = (from, to, most) => { const q = dim.createLinearGradient(...from, ...to); q.addColorStop(0, tint(0)); q.addColorStop(1, tint(most)); return q; };
    const p = {
      path: d => new Path2D(d), ball: (x, y, a, b = a, turn = 0) => { const q = new Path2D(); q.ellipse(x, y, max(.1, a), max(.1, b), turn, 0, 7); return q; }, slab: (x, y, w, h, r) => { const q = new Path2D(); q.roundRect(x, y, w, h, r); return q; },
      // `from` and `to` are the ends of the shade: none at the first, `most` at the second
      fill(q, colour, from, to, most = .8) { ink.fillStyle = INKS[colour][0]; ink.fill(q); dim.fillStyle = from ? tone(from, to, most) : tint(0); dim.fill(q); },
      line(q, colour, w, shade = 0) { ink.lineWidth = dim.lineWidth = w; ink.strokeStyle = INKS[colour][0]; ink.stroke(q); dim.strokeStyle = tint(shade); dim.stroke(q); },
      around(x, y, turn, sx, sy, then) { for (const c of both) { c.save(); c.translate(x, y); c.rotate(turn); c.scale(sx, sy); c.translate(-x, -y); } then(); for (const c of both) c.restore(); },
      at(x, y, size, then) { for (const c of both) { c.save(); c.translate(x, y); c.scale(size, size); } then(); for (const c of both) c.restore(); },
      inside(q, then) { for (const c of both) { c.save(); c.clip(q); } then(); for (const c of both) c.restore(); },
      butt(on) { for (const c of both) c.lineCap = on ? 'butt' : 'round'; },
      // what is drawn from here on has lost this much of its dots
      fade(k) { lost = max(0, min(1, k)); },
    };
    const stage = M.stage(box, { rate, tall: w => round(w * H / W), draw(v, t, dt, still) {
      now = t; const k = v.w / W, night = document.documentElement.dataset.now === 'dark'; near += ((t < until ? 1 : 0) - near) * (1 - exp(-dt * 3.4)); M.voxel.mood(night ? '#101b33' : '#1c3a63', '#ffffff', 0); lost = 0;
      for (const c of both) { if (c.canvas.width !== v.w || c.canvas.height !== v.h) { c.canvas.width = v.w; c.canvas.height = v.h; } c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round'; }
      Object.assign(p, { t, dt, near, still, night, k, v }); const over = draw(p);
      const d = ink.getImageData(0, 0, v.w, v.h).data, e = dim.getImageData(0, 0, v.w, v.h).data, G = M.grain, come = still ? 1 : (t - born) / 1.1; let was = -1, key = 0;
      for (let y = 0, i = 0; y < v.h; y++) for (let x = 0; x < v.w; x++, i++) {
        const o = i << 2; if (d[o + 3] < 128) continue; const n = G[(y & 63) << 6 | x & 63] / 255; if (n > come || n < e[o + 1] / 255 * 1.02 - .01) continue;
        const q = d[o] << 16 | d[o + 1] << 8 | d[o + 2]; if (q !== was) { was = q; let best = 1e9; for (let j = 0; j < LIST.length; j++) { const l = LIST[j], s = (l[0] - d[o]) ** 2 + (l[1] - d[o + 1]) ** 2 + (l[2] - d[o + 2]) ** 2; if (s < best) { best = s; key = j; } } } const s = e[o] / 255; v.dots[i] = DOTS[key][n < s * s * 1.15 ? 1 : 0];
      }
      if (over) over(v, k, come);
    } });
    const greet = () => { until = now + 3.2; }; for (const kind of ['pointerenter', 'pointerdown']) hand.addEventListener(kind, greet);
    return { stage, again() { born = now; until = 0; }, unit: e => stage.at(e).map(q => q / (stage.v.w / W)) };
  };
})();
