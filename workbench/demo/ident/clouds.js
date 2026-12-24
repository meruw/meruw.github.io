/* meruw.dev home page: banks of cumulus around a burst of light, painted like the sky of an anime.
 *
 * A cloud is a heap of tufts, one in front of the other, and a tuft is a cluster of round lobes that sprout
 * smaller ones: that is what makes the edges curl. Its shade is its own outline slid away from the light, so the
 * shade curls too. The paint is flat, four tones and no black, and which four depends on how far the place is
 * from the light: white, then pink, violet and blue, with a tuft here and there that disagrees.
 * There are two sheets, one above the other in the picture: the banks behind, and the rafts that float in
 * front of them, so that air.js can let each drift at its own pace. It takes a second or two of arithmetic,
 * so it runs in a worker, once.
 */
(function () {
  'use strict';
  const { min, max, sin, cos, sqrt, PI, floor, abs, exp } = Math, TAU = PI * 2, clamp = (v, a, b) => max(a, min(b, v)), soft = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const mix = (a, b, p) => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p];

  // Other skies for the same clouds. tones: four of them, from the deepest shade to the edge of light, at four distances
  // from the burst, the farthest first. The rest is for air.js: the glow, the night far from it and near it, its
  // mist, the flash inside a heap, two kinds of star, and what dimmed light turns into behind the words, near the
  // glow, behind the cat, and wherever it is still too bright.
  const MOODS = {
    violet: { tones: null, gap: [.8, .66, .88], hot: [1, .26, .55], deep: [.018, .012, .05], near: [.34, .05, .3], mist: [.07, .03, .24], flash: [.75, .7, 1], stars: [[.16, .42, 1], [1, .32, .7]], hush: [[.66, .44, 1.04], [1.16, .5, .84], [.86, .5, 1.3], [1.12, .5, .92]] },
    dawn: {
      tones: [[[.09, .15, .35], [.19, .3, .57], [.38, .52, .82], [.72, .83, 1]], [[.24, .24, .48], [.46, .42, .7], [.74, .63, .84], [.99, .85, .9]], [[.62, .3, .37], [.94, .51, .47], [1, .73, .6], [1, .91, .8]], [[1, .62, .45], [1, .8, .61], [1, .94, .8], [1, .99, .94]]],
      gap: [.84, .8, .9], hot: [1, .6, .38], deep: [.014, .026, .075], near: [.27, .13, .17], mist: [.05, .1, .26], flash: [.8, .86, 1], stars: [[.3, .58, 1], [1, .7, .5]], hush: [[.5, .64, 1.02], [1.02, .66, .72], [.62, .66, 1.12], [1.04, .72, .72]]
    }
  };

  // W, H: size of the picture; X, Y: where the light is; colours as 0..1 triplets; mood: one of those above
  function paint({ W, H, X, Y, room, one, two, mood }) {
    const sky = MOODS[mood] || MOODS.violet;
    let s = 1673964989; const rnd = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, near = (a, b) => a + (b - a) * rnd(), N = W * H, U = H / 800, SLOPE = .27, line = px => Y - (px - X) * SLOPE;

    // a small seamless texture of plain smooth noise
    const T = 256, drift = new Float32Array(T * T);
    for (let o = 0, n = 4, a = .55; o < 4; o++, n *= 2, a *= .5) { const g = Array.from({ length: n * n }, rnd), c = T / n; for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const u = x / c, v = y / c, i = floor(u), j = floor(v), p = u - i, q = v - j, e = p * p * (3 - 2 * p), f = q * q * (3 - 2 * q), at = (a, b) => g[(b % n) * n + a % n]; drift[y * T + x] += a * ((at(i, j) * (1 - e) + at(i + 1, j) * e) * (1 - f) + (at(i, j + 1) * (1 - e) + at(i + 1, j + 1) * e) * f); } }
    const tex = (t, x, y) => t[((floor(y) % T + T) % T) * T + (floor(x) % T + T) % T];

    // ---- growing: a cloud is great heads, a head is a heap of tufts, and a tuft is a cluster of round lobes ----
    // a tuft: where it is, how big, how much the head it belongs to turns it to the light, its leaning in colour, its ragged floor
    function tuft(list, x, y, R, lit, lean, flat = 1, base = 1e9, rough = 0, calm = near(.3, 1)) {
      const dots = [0, 0, R * .66], n = 6 + floor(rnd() * 4), turn = near(-.2, .2); for (let i = 0; i < n; i++) {
        const a = -PI * 1.18 + PI * 1.36 * (i + near(.1, .9)) / n + turn, r = R * near(.24, .46), k = R * near(.52, .7), px = cos(a) * k, py = sin(a) * k * flat; dots.push(px, py, r); const m = r > 7 * U ? 6 : r > 3 * U ? 4 : 0;
        for (let j = 0; j < m; j++) { const b = a + (j / (m - 1) - .5) * 2.9 + near(-.2, .2), q = r * near(.24, .46), l = r * near(.78, .92), qx = px + cos(b) * l, qy = py + sin(b) * l * flat; dots.push(qx, qy, q); if (q > 5 * U) for (let e = 0; e < 4; e++) { const c = b + (e / 3 - .5) * 2.5 + near(-.2, .2); dots.push(qx + cos(c) * q * .85, qy + sin(c) * q * .85, q * near(.28, .46)); } }
      }
      list.push({ x, y, R, dots, lit, lean, base, rough, calm });
    }
    const toward = (x, y) => { const dx = X - x, dy = Y - y, d = sqrt(dx * dx + dy * dy) + .1 * H, bx = dx / d * .95, by = dy / d * .95 - .5, l = sqrt(bx * bx + by * by) + .001; return [bx / l, by / l]; };
    function great(list, x, y, R, lean) {
      const [lx, ly] = toward(x, y), all = []; for (const [k, n, from, to, big] of [[.72, 5, -1.1, .1, .56], [.3, 3, -1.1, .3, .62]]) for (let i = 0; i < n; i++) { const a = (from + (to - from) * (i + near(.1, .9)) / n) * PI, d = k * near(.8, 1.15); all.push([cos(a) * d, sin(a) * d, big * near(.72, 1.2)]); }
      for (let i = 0; i < 3; i++) all.push([near(-.8, .8), near(.3, .8), near(.36, .6)]); const tilt = Math.atan2(ly, lx); for (let i = 0; i < 4; i++) { const a = tilt + near(-1.1, 1.1); all.push([cos(a) * near(.55, 1), sin(a) * near(.55, 1), near(.16, .3)]); }
      all.sort((a, b) => a[1] + a[2] * .5 - b[1] - b[2] * .5); for (const [u, v, q] of all) tuft(list, x + u * R, y + v * R, R * q, u * lx + v * ly, lean + near(-.16, .16) + (rnd() < .16 ? near(-.7, -.4) : 0));
    }

    const back = [], front = [];
    // two walls that rise away from the light, row in front of row
    for (const [tall, wide] of [[1, .2], [.66, .15], [.34, .1]]) {
      const heads = [], wall = side => { const room_ = side > 0 ? max(W - X, H * .4) : max(X, H * .4), step = wide * 1.02 * H; for (let d = H * (.05 + .13 * tall); side > 0 ? X + d < W + step : X - d > -step; d += step * near(.75, 1.15)) {
        const k = clamp(d / room_, 0, 1.1), px = X + side * d, top = H * tall * (side > 0 ? .06 + 1.02 * k ** 1.35 : .05 + .62 * k ** 1.1) * near(.66, 1.12), n = max(1, Math.round(top / (step * .78))), sway = near(-.35, .35) * step;
        for (let i = 0; i <= n; i++) { const t = i / n; heads.push([px + sway * t + near(-.25, .25) * step, line(px) + H * .015 - top * t, step * near(.5, .85) * (1 - .3 * t), near(-.55, .5)]); } } };
      wall(1); wall(-1); heads.sort((a, b) => a[1] + (a[0] - X) * SLOPE - b[1] - (b[0] - X) * SLOPE); for (const [x, y, R, lean] of heads) if (y + R > -10 && x + R * 1.4 > 0 && x - R * 1.4 < W) great(back, x, y, R, lean);
    }
    // rafts: low cloud drawn out along the light, curly on top, torn off below
    function raft(px, py, l, thick, lean) {
      const all = [], heaps = Array.from({ length: 2 + floor(rnd() * 2) }, () => [near(-.5, .5), near(.14, .3), near(.45, .8)]), tall = u => (.34 + .2 * tex(drift, u * 60 + px, 9) + max(...heaps.map(([c, w, h]) => h * exp(-(((u - c) / w) ** 2))))) * max(0, 1 - u * u) ** .7;
      for (let u = -.98; u < .98;) { const q = thick * tall(u); u += max(q * .34, 2.5 * U) / l; if (q < 5.5 * U) continue; const x = px + (u + near(-.01, .01)) * l; all.push([x, q * near(.62, .85), q * near(.42, .6), 0]); if (rnd() < .8) all.push([x + near(-.2, .2) * q, q * near(.3, .45), q * near(.45, .62), 1]); if (rnd() < .6) all.push([x + near(-.3, .3) * q, q * near(.0, .12), q * near(.4, .6), 2]); }
      all.sort((a, b) => b[1] - a[1]); for (const [x, up, R, j] of all) { const y = py - (x - px) * SLOPE; tuft(front, x, y - up, R, .75 - .62 * j, lean + near(-.12, .12) - .16 * j, .86, y, thick, near(.35, .8)); }
    }
    for (let i = 0, n = 5 + W / H * 3; i < n; i++) { const px = (i + near(.05, .95)) / n * 1.15 * W - .08 * W, d = near(.045, .1) + (i % 3) * near(.13, .19), w = H * near(.13, .25); if (line(px) + d * H < H * 1.12) { const lean = near(-.35, .3); raft(px, line(px) + d * H, w, H * near(.045, .075), lean); if (rnd() < .5) raft(px + near(-.7, .7) * w, line(px) + d * H + H * near(.02, .04), w * near(.45, .8), H * near(.018, .028), lean); } }

    // the winds that bend every outline a little
    const wx = new Float32Array(N), wy = new Float32Array(N), f1 = .5 / U, f2 = 2.1 / U; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { wx[i] = ((tex(drift, x * f1, y * f1) - .5) * 14 + (tex(drift, x * f2 + 40, y * f2) - .5) * 8) * U; wy[i] = ((tex(drift, x * f1 + 90, y * f1 + 30) - .5) * 14 + (tex(drift, x * f2 + 7, y * f2 + 160) - .5) * 8) * U; }

    // ---- four tones, deepest shade to edge of light, at four distances from the burst; the place lends some of its own colour ----
    const own = (c, t, p) => { const m = max(...t); return mix(c, t.map((v, i) => v / m * max(...c)), p); }, TONES = sky.tones || [
      [own([.08, .09, .4], room, .15), own([.16, .19, .68], room, .15), own([.33, .34, .92], room, .12), own([.66, .58, 1], two, .15)],
      [own([.2, .12, .55], two, .06), own([.37, .2, .76], two, .08), own([.62, .38, .93], two, .15), own([.94, .66, .98], one, .15)],
      [own([.5, .13, .6], one, .05), own([.9, .24, .6], one, .08), own([1, .53, .77], one, .18), own([1, .8, .9], one, .25)],
      [own([1, .42, .66], one, .15), own([1, .7, .82], one, .22), own([1, .92, .94], one, .18), [1, .99, .97]]], out = new Uint8ClampedArray(N * 8);
    const shades = v => { v = clamp(v, 0, 2.9999); const i = floor(v), f = v - i; return TONES[i].map((c, k) => mix(c, TONES[i + 1][k], f)); };

    // painted front to back, so that what is hidden costs nothing
    function sheet(list, base, near_) {
      const C = new Float32Array(N * 3), A = new Float32Array(N), slack = 12 * U; let D = new Float32Array(0), S = D, Q = D;
      for (let n = list.length - 1; n >= 0; n--) {
        const t = list[n], R = t.R, e = R * 1.5 + slack, x0 = max(0, floor(t.x - e)), x1 = min(W, Math.ceil(t.x + e)), y0 = max(0, floor(t.y - e)), y1 = min(H, Math.ceil(t.y + e)), w = x1 - x0, h = y1 - y0; if (w < 1 || h < 1) continue;
        let seen = false; for (let y = y0; y < y1 && !seen; y += 3) for (let x = x0 + (y % 2); x < x1; x += 3) if (A[y * W + x] < .99) { seen = true; break; } if (!seen) continue;
        const size = w * h; if (D.length < size) { D = new Float32Array(size); S = new Float32Array(size); Q = new Float32Array(size); } D.fill(-1, 0, size); S.fill(-1, 0, size); Q.fill(-1, 0, size); const [lx, ly] = toward(t.x, t.y);
        // the outline, and the same outline twice more, slid away from the light: that is the edge of its shade
        for (let i = 0; i < t.dots.length; i += 3) for (const [B, off, k] of [[D, 0, 1], [S, R * .2, 1], [Q, R * .52, .98]]) {
          const cx = t.x + t.dots[i] - lx * off, cy = t.y + t.dots[i + 1] - ly * off, r = t.dots[i + 2] * k, rr = r * r, a0 = max(x0, floor(cx - r - slack)), a1 = min(x1, Math.ceil(cx + r + slack)), b0 = max(y0, floor(cy - r - slack)), b1 = min(y1, Math.ceil(cy + r + slack));
          for (let y = b0; y < b1; y++) for (let x = a0, g = y * W + a0, o = (y - y0) * w + a0 - x0; x < a1; x++, g++, o++) { const dx = x + wx[g] - cx, dy = y + wy[g] - cy, d = dx * dx + dy * dy; if (d < rr) { const v = r - sqrt(d); if (v > B[o]) B[o] = v; } }
        }
        for (let y = y0, o = 0; y < y1; y++) for (let x = x0, g = y * W + x0; x < x1; x++, g++, o++) {
          if (D[o] <= 0 || A[g] > .996) continue; let a = min(1, D[o] / (1.2 * max(U, .8))); const dx = X - x, dy = Y - y, along = (dx - dy * SLOPE) / H, across = (dy + dx * SLOPE) / H;
          if (near_) { const u = y - t.base - (tex(drift, along * 420 + 9, across * 5200) - .3) * t.rough * .9; a *= 1 - soft(-1, 1.2, u); } else a *= 1 - soft(.0, .06, -across - .015 - (tex(drift, along * 900, across * 3600) - .5) * .07); if (a <= 0) continue;
          const far = sqrt((along * .8) ** 2 + (across * 1.2) ** 2), glow = 3.9 * exp(-far * 2.75), loose = min(1, far * 3.2), s1 = min(1, max(0, S[o]) / (1.6 * U)), s2 = min(1, max(0, Q[o]) / (2.4 * U)), slope = -((x - t.x) * lx + (y - t.y) * ly) / R * -1;
          const where = glow + (t.lean + t.lit * .42) * loose - near_ * .85 * soft(.35, .02, far) - near_ * .35, rim = (1 - s1) * soft(.1 * R, .02 * R, D[o]) * .55; let tone = 2.1 + t.lit * .5 - (s1 * .92 + s2 * .62) * t.calm + slope * .34 + rim * t.calm - (1 - t.calm) * .5; tone = clamp(tone, 0, 2.999);
          const four = shades(where), k = floor(tone), f = tone - k, l = a * (1 - A[g]); for (let q = 0; q < 3; q++) C[g * 3 + q] += (four[k][q] + (four[k + 1][q] - four[k][q]) * f) * l; A[g] += l;
        }
      }
      // a gap between two heaps would read as something flying there, so small gaps are painted over with the shade around them
      const seenAt = new Uint8Array(N), room_ = (.075 * H) ** 2, close = (hole, solid) => { seenAt.fill(0); for (let g = 0; g < N; g++) {
        if (seenAt[g] || !hole(g)) continue; const cells = [g], c = [0, 0, 0]; let m = 0, edge = false; seenAt[g] = 1;
        for (let i = 0; i < cells.length; i++) { const q = cells[i], x = q % W; if (x < 1 || x > W - 2 || q < W || q >= N - W) { edge = true; continue; } for (const n of [q - 1, q + 1, q - W, q + W]) if (hole(n)) { if (!seenAt[n]) { seenAt[n] = 1; cells.push(n); } } else if (A[n] > .5) { for (let k = 0; k < 3; k++) c[k] += C[n * 3 + k] / A[n]; m++; } }
        solid(cells, c, m, edge); } };
      if (!near_) close(g => A[g] < .5, (cells, c, m, edge) => { if (!edge && m && cells.length < room_) for (const q of cells) { for (let k = 0; k < 3; k++) C[q * 3 + k] = c[k] / m * sky.gap[k]; A[q] = 1; } });
      // and crumbs that belong to no cloud are swept away
      close(g => A[g] >= .02, (cells, c, m) => { if (cells.length < (near_ ? .016 * H : .09 * H) ** 2) for (const q of cells) A[q] = 0; });
      for (let g = 0; g < N; g++) if (A[g] > 0) { const o = (base + g) * 4; for (let q = 0; q < 3; q++) out[o + q] = 255 * C[g * 3 + q] / A[g]; out[o + 3] = 255 * A[g]; }
    }
    sheet(back, 0, 0); sheet(front, N, 1);

    // torn strips lying along the light, white at its heart; and faint veils, high up in the dark
    const lay = (o, c, a) => { const b = out[o + 3] / 255, t = a + b * (1 - a); if (t <= 0) return; for (let k = 0; k < 3; k++) out[o + k] = (c[k] * 255 * a + out[o + k] * b * (1 - a)) / t; out[o + 3] = 255 * t; };
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const dx = x - X, dy = y - Y, along = (dx - dy * SLOPE) / U, across = (dy + dx * SLOPE) / U, off = across / 800, bend = (tex(drift, along * .22 + 50, 77) - .5) * 26, n = .5 * tex(drift, along * .17 + 20, (across + bend) * 3.1 + 90) + .32 * tex(drift, along * .5, (across + bend) * 8.3 + 31) + .18 * tex(drift, along * 1.7 + 8, across * 15 + 3), far = sqrt((along / 800 * .7) ** 2 + (off * 1.6) ** 2);
      const band = exp(-(((off - .014) / (.036 + .05 * soft(0, 1.1, abs(along) / 800))) ** 2)), below = exp(-(((off - .12) / .09) ** 2)) * .8, a = soft(.0, .03, n - .73 + .37 * band + .17 * below - .5 * soft(-.05, -.16, off));
      if (a > 0) { const heart = exp(-far * 3), w = 3.7 * exp(-far * 2.5) + (n - .5) * 1.8 - .5 * soft(.05, .2, off), t = shades(w), q = clamp((n - .47) * 8 + heart * 2.1 - soft(.05, .2, off) * .8, 0, 2.999), k = floor(q); lay(i * 4, mix(t[k], t[k + 1], soft(.35, .65, q - k)), a * (band > below ? 1 : .55 + .4 * heart)); }
      const low = off > 0 ? 1 : 0, high = tex(drift, along * (.7 - .42 * low) + 70, across * (1.5 + 1.1 * low) + 10) * .5 + tex(drift, along * (1.9 - 1.1 * low) + 5, across * (4.2 + 2.6 * low) + 44) * .32 + tex(drift, along * (5 - 2.6 * low), across * 9) * .18, veil = soft(.52, .66, high) * (soft(.05, .3, -off) * .4 + soft(.05, .14, off) * soft(.5, .16, off) * .8) * (1 - out[i * 4 + 3] / 255); if (veil > .01) lay(i * 4, shades(1.7 - abs(off) * 2.4 + (high - .6) * 4)[0], veil * .5);
    }
    return { W, H: H * 2, data: out };
  }

  if (typeof document === 'undefined') { self.onmessage = e => { const r = paint(e.data); self.postMessage(r, [r.data.buffer]); }; return; }
  const here = document.currentScript.src; window.MERUW = window.MERUW || {};
  // calls back with a picture, sooner or later
  window.MERUW.clouds = (o, done) => {
    const got = r => done(new ImageData(r.data, r.W, r.H)), alone = () => setTimeout(() => got(paint(o)), 60);
    try { const w = new Worker(here); w.onmessage = e => { w.terminate(); got(e.data); }; w.onerror = () => { w.terminate(); alone(); }; w.postMessage(o); return () => w.terminate(); } catch (e) { alone(); }
  };
  window.MERUW.clouds.paint = paint; window.MERUW.clouds.MOODS = MOODS;
})();
