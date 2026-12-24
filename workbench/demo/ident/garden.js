/* meruw.dev home page: the night garden.
 *
 * Painted once per visit, petal by petal, in the palette's colours, then handed to air.js, which lights
 * it, makes it sway and lets streaks of light fall through it. Stems climb on both sides of the cat and a
 * bed of small flowers closes the bottom, so whatever stands in the middle keeps the dark for itself.
 */
(function () {
  'use strict';
  const { PI, sin, cos, min, max, hypot, abs } = Math, TAU = PI * 2;
  const mix = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p);
  const css = (c, a = 1) => `rgba(${c.map(v => Math.round(min(1, max(0, v)) * 255))},${a})`;
  const prism = p => [0, .33, .67].map(q => .5 + .5 * cos(TAU * (p + q)));

  // room, one, two: the colour of the place and its two lights, as 0..1 triplets.
  function garden(W, H, { room, one, two, cx, cy, S, left }) {
    // the nearest flowers are left to flora.js, which grows them petal by petal: here only where they go
    const spots = [], real = (kind, px, py, r, front) => { if (x.globalAlpha < .9) return false; spots.push({ kind, x: px / H, y: py / H, r: r / H, near: front }); return true; };
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'); x.lineCap = x.lineJoin = 'round';
    let s = 77; const rnd = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const near = (a, b) => a + (b - a) * rnd(), peak = max(...room), vivid = room.map(v => (v / peak) ** 1.7);
    const leafy = mix(mix(room, [.13, .5, .2], .66), [0, 0, 0], .24), U = H / 800;

    function leaf(px, py, a, l, lit) {
      x.save(); x.translate(px, py); x.rotate(a); const w = l * .3, g = x.createLinearGradient(0, -w, 0, w), c = mix(leafy, mix(one, [.5, .9, .5], .5), lit * .4);
      g.addColorStop(0, css(mix(c, [1, 1, 1], .1), .95)); g.addColorStop(.5, css(mix(c, [0, 0, 0], .35), .95)); g.addColorStop(1, css(mix(c, [0, 0, 0], .6), .95));
      x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * .25, -w * 1.2, l * .7, -w, l, 0); x.bezierCurveTo(l * .7, w, l * .25, w * 1.2, 0, 0); x.fill();
      x.strokeStyle = css(mix(c, [1, 1, 1], .35), .5); x.lineWidth = .7 * U; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .5, -w * .15, l * .96, 0);
      for (let i = 1; i < 5; i++) { const t = i / 5.5 * l; x.moveTo(t, 0); x.lineTo(t + l * .13, -w * .6 * sin(PI * i / 5.5)); x.moveTo(t, 0); x.lineTo(t + l * .13, w * .6 * sin(PI * i / 5.5)); }
      x.stroke(); x.restore();
    }
    // a rose like foil: whorls of petals, each with a bright lip, and flecks of every colour on top
    function rose(px, py, r, k) {
      if (real('rose', px, py, r * 1.12)) return;
      const warm = mix(one, two, k * .55), a0 = rnd() * TAU, sq = near(.84, .97), tilt = near(-.5, .5);
      x.save(); x.translate(px, py); let g = x.createRadialGradient(0, 0, r * .4, 0, 0, r * 2.1); const amber = mix(warm, [1, .5, .15], .45); [[0, .42], [.2, .26], [.45, .1], [.7, .03], [1, 0]].forEach(([p, a]) => g.addColorStop(p, css(amber, a))); x.fillStyle = g; x.fillRect(-r * 2.2, -r * 2.2, r * 4.4, r * 4.4);
      x.rotate(tilt); x.scale(1, sq);
      const rings = [[6, .6, .47], [5, .45, .41], [5, .31, .34], [4, .19, .26], [3, .08, .18]];
      rings.forEach(([n, out, size], ring) => {
        for (let i = 0; i < n; i++) {
          const a = a0 + ring * .63 + i / n * TAU + near(-.12, .12), q = r * size * near(.92, 1.1), c = mix(mix(warm, prism(k + ring * .15 + i * .09), .2), [1, 1, 1], .1), deep = mix(mix(warm, room, .45), [0, 0, 0], .52);
          x.save(); x.rotate(a); x.translate(r * out, 0); g = x.createRadialGradient(-q * .75, 0, q * .1, -q * .1, 0, q * 1.15); g.addColorStop(0, css(deep, 1)); g.addColorStop(.5, css(mix(deep, c, .5), 1)); g.addColorStop(.86, css(c, 1)); g.addColorStop(1, css(mix(c, [1, 1, 1], .4), 1));
          x.fillStyle = g; x.beginPath(); x.moveTo(-q * .9, 0); x.bezierCurveTo(-q * .7, -q * 1.15, q * .55, -q * 1.25, q * .8, -q * .3); x.quadraticCurveTo(q * near(.82, 1.02), 0, q * .8, q * .34); x.bezierCurveTo(q * .5, q * 1.25, -q * .7, q * 1.1, -q * .9, 0); x.fill();
          x.strokeStyle = css(mix(c, [1, 1, 1], .65), .8); x.lineWidth = max(.6, r * .022); x.beginPath(); x.moveTo(q * .3, -q * .9); x.quadraticCurveTo(q * .78, -q * .62, q * .84, -q * .2); x.quadraticCurveTo(q * .98, 0, q * .8, q * .34); x.stroke(); x.restore();
        }
      });
      x.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 240; i++) { const a = rnd() * TAU, d = r * .98 * rnd() ** .5, z = near(.35, 1.05) * U; x.fillStyle = css(prism(rnd()), near(.2, .8)); x.fillRect(cos(a) * d, sin(a) * d, z, z); }
      x.restore();
    }
    // a bindweed: five soft lobes, a pale star inside, veins running out to the edge
    function bell(px, py, r, k) {
      if (real('bell', px, py, r * 1.05)) return;
      const c = mix(mix(vivid, two, .18 + .3 * k), [1, 1, 1], .06); x.save(); x.translate(px, py); x.rotate(rnd() * TAU); const q = near(.62, 1); x.scale(1, q);
      let g = x.createRadialGradient(0, 0, 0, 0, 0, r * 1.9); g.addColorStop(0, css(c, .34)); g.addColorStop(1, css(c, 0)); x.fillStyle = g; x.fillRect(-r * 2, -r * 2, r * 4, r * 4);
      g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, css([1, 1, .92], 1)); g.addColorStop(.16, css(mix(c, [1, 1, 1], .6), 1)); g.addColorStop(.42, css(mix(c, [0, 0, 0], .28), 1)); g.addColorStop(.86, css(c, 1)); g.addColorStop(1, css(mix(c, [1, 1, 1], .4), 1));
      x.fillStyle = g; x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, d = r * (.82 + .16 * abs(cos(a * 2.5)) + .02 * sin(a * 13)); i ? x.lineTo(cos(a) * d, sin(a) * d) : x.moveTo(d, 0); } x.fill();
      x.strokeStyle = css(mix(c, [1, 1, 1], .6), .55); x.lineWidth = max(.5, r * .035); x.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; x.moveTo(cos(a) * r * .12, sin(a) * r * .12); x.lineTo(cos(a) * r * .9, sin(a) * r * .9); } x.stroke();
      x.strokeStyle = css(mix(c, [1, 1, 1], .3), .28); x.lineWidth *= .6; x.beginPath(); for (let i = 0; i < 25; i++) { const a = (i + .5) / 25 * TAU; x.moveTo(cos(a) * r * .34, sin(a) * r * .34); x.lineTo(cos(a) * r * .8, sin(a) * r * .8); } x.stroke(); x.restore();
    }
    function bud(px, py, a, r) {
      const c = mix(one, two, rnd()); x.save(); x.translate(px, py); x.rotate(a); const g = x.createLinearGradient(0, 0, r * 2, 0); g.addColorStop(0, css(mix(c, [0, 0, 0], .45))); g.addColorStop(1, css(mix(c, [1, 1, 1], .3)));
      x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(r * .4, -r * .9, r * 1.5, -r * .7, r * 2, 0); x.bezierCurveTo(r * 1.5, r * .7, r * .4, r * .9, 0, 0); x.fill(); x.strokeStyle = css([1, 1, 1], .4); x.lineWidth = .6 * U; x.beginPath(); x.moveTo(r * .5, r * .1); x.quadraticCurveTo(r * 1.2, -r * .4, r * 1.9, 0); x.stroke(); x.restore(); leaf(px, py, a + .7, r * 1.6, .3); leaf(px, py, a - .7, r * 1.5, .3);
    }
    function spray(px, py, h, lean) {              // a wand of tiny white flowers
      x.strokeStyle = css(leafy, .9); x.lineWidth = .9 * U; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + lean * .2, py - h * .6, px + lean, py - h); x.stroke();
      for (let i = 0; i < 34; i++) { const t = near(.35, 1), w = (1.15 - t) * h * .24, qx = px + lean * t * t + near(-w, w), qy = py - h * t + near(-3, 3) * U, r = near(.8, 2.1) * U * (1.25 - t * .5); x.fillStyle = css(mix([1, 1, 1], prism(rnd()), .22), near(.45, .95)); for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(qx + cos(k * PI / 2 + i) * r * .8, qy + sin(k * PI / 2 + i) * r * .8, r * .62, 0, TAU); x.fill(); } x.fillStyle = css(one, .9); x.fillRect(qx - r * .25, qy - r * .25, r * .5, r * .5); }
    }
    // a stem from a to b, bowed; what grows on it comes from `kinds`, bottom to top
    function vine(ax, ay, bx, by, bow, kinds, z) {
      const nx = by - ay, ny = ax - bx, l = hypot(nx, ny), mx = (ax + bx) / 2 + nx / l * bow, my = (ay + by) / 2 + ny / l * bow, at = t => [(1 - t) ** 2 * ax + 2 * t * (1 - t) * mx + t * t * bx + sin(t * 17) * 3 * U, (1 - t) ** 2 * ay + 2 * t * (1 - t) * my + t * t * by], N = 46;
      for (let i = 0; i < N; i++) { const [x0, y0] = at(i / N), [x1, y1] = at((i + 1) / N); x.strokeStyle = css(mix(leafy, mix(one, [.6, .8, .4], .5), .34 * i / N), .95); x.lineWidth = (2.6 - 1.9 * i / N) * z * U; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); }
      const n = Math.round(l / (24 * U * z)); for (let i = 0; i < n; i++) { const t = (i + .5) / n, [px, py] = at(t), [qx, qy] = at(min(1, t + .02)), dir = Math.atan2(qy - py, qx - px); leaf(px, py, dir + (i % 2 ? 1 : -1) * near(.6, 1.25), near(15, 27) * U * z * (1.1 - .5 * t), rnd()); }
      if (z > .45) for (let i = 0; i < l / (105 * U * z); i++) {                      // side shoots, each with something at its end
        const t = near(.18, .86), [px, py] = at(t), d = i % 2 ? 1 : -1, len = near(34, 72) * U * z * (1.15 - .5 * t), ex = px + d * len, ey = py - len * near(.35, .95); x.strokeStyle = css(mix(leafy, one, .1), .9); x.lineWidth = 1.1 * U * z; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + d * len * .75, py - len * .1, ex, ey); x.stroke();
        for (let k = 1; k < 5; k++) { const u = k / 5, qx = px + d * len * (1.5 * u * (1 - u) + u * u), qy = py + (ey - py) * u * u - len * .2 * u * (1 - u); leaf(qx, qy, -PI / 2 + d * (k % 2 ? 1.3 : .1) + near(-.2, .2), near(11, 19) * U * z, rnd()); }
        const k = rnd(); if (k < .5) bell(ex, ey, near(8, 13) * U * z, rnd()); else if (k < .62) rose(ex, ey, near(9, 13) * U * z, rnd()); else bud(ex, ey, -PI / 2 + d * near(.1, .8), near(3.4, 5) * U * z);
      }
      kinds.forEach((kind, i) => {
        const t = .1 + .9 * (i + .5) / kinds.length, [px, py] = at(t), dir = near(-1, 1) > 0 ? 1 : -1, ox = dir * near(9, 24) * U * z, oy = -near(4, 16) * U * z; x.strokeStyle = css(leafy, .95); x.lineWidth = 1.1 * U * z; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + ox * .3, py + oy, px + ox, py + oy); x.stroke();
        if (kind === 'R') rose(px + ox, py + oy, near(23, 31) * U * z, rnd()); else if (kind === 'r') rose(px + ox, py + oy, near(12, 17) * U * z, rnd()); else if (kind === 'b') bell(px + ox, py + oy, near(12, 18) * U * z, rnd()); else bud(px + ox, py + oy, -PI / 2 + near(-.8, .8), near(4, 6) * U * z);
      });
    }

    // ---- the composition: two thickets lean away from the cat, open at the top, and a bed joins them ----
    const L = max(left + S * .3, cx - S * 1.72), R = min(W - 26 * U, cx + S * 1.6), foot = cy + S * 1.16, slim = W < H * .75, z = slim ? .62 : W / H < 1.2 ? .86 : 1, ground = slim ? cy + S * 1.75 : H + 12;
    const thick = (px, dir, room_) => {
      x.globalAlpha = .42; for (let i = 0; i < 5; i++) { const o = near(-.55, .75) * S; vine(px - dir * o, ground, px + dir * near(-.2, .7) * S, ground - S * near(.9, 2.3), dir * S * near(-.3, .3), [...'bub'].slice(0, 1 + i % 3), z * .55); }
      x.globalAlpha = .75; vine(px - dir * S * .34, ground, px + dir * S * .02, cy - S * .2, -dir * S * .3, [...'brbbu'], z * .72); vine(px + dir * S * .45, ground, px + dir * min(room_, S * .62), cy - S * .62, dir * S * .22, [...'rbbrbu'], z * .72);
      x.globalAlpha = 1; vine(px - dir * S * .12, ground, px + dir * min(room_, S * .2), cy - S * 1.2, -dir * S * .5, [...'RbrRbbrbu'], z); vine(px + dir * S * .16, ground, px + dir * min(room_, S * .5), cy + S * .12, dir * S * .16, [...'RbRb'], z * .92);
    };
    thick(L, -1, max(8, L - left - S * .1)); thick(R, 1, W - R);
    if (W - R > S * .9) thick(R + S * .95, 1, S);
    // the bed is low in the middle, where the paws are, and climbs to the sides
    const from = slim ? 0 : left * .25, span = W - from, rise = px => (.42 + .85 * min(1, abs(px - cx) / S / 1.9) ** 1.6) * (slim ? S * .6 : max(H - foot, S * .42)), many = span / U;
    for (let row = 0; row < 3; row++) {              // three depths of leaves: stalks of them, dim behind and lit in front
      x.globalAlpha = [.42, .72, 1][row];
      for (let i = 0; i < many / 21; i++) {
        const px = from + near(0, span), h = rise(px) * [1.12, .8, .52][row] * near(.5, 1), lean = near(-.22, .22) * h, n = Math.ceil(h / (17 * U)), k = rnd();
        if (k < .26) { spray(px, ground, h * near(1, 1.3), lean); continue; }
        x.strokeStyle = css(leafy, .9); x.lineWidth = 1.2 * U; x.beginPath(); x.moveTo(px, ground); x.quadraticCurveTo(px + lean * .2, ground - h * .6, px + lean, ground - h); x.stroke();
        for (let q = 0; q <= n; q++) { const t = q / n, d = q % 2 ? 1 : -1; leaf(px + lean * t * t, ground - h * t, -PI / 2 + d * (q === n ? .1 : near(.5, 1.15)), near(24, 44) * U * z * (1.15 - .55 * t), rnd() * [.3, .7, 1][row]); }
      }
    }
    x.globalAlpha = 1;
    for (let i = 0; i < many / 15; i++) { const px = near(from, W), py = ground - rise(px) * near(0, .92), k = rnd(), q = near(.75, 1.1) * z; leaf(px, py, rnd() * TAU, near(14, 28) * U, rnd()); if (k < .15) rose(px, py, near(17, 29) * U * q, rnd()); else if (k < .62) bell(px, py, near(9, 17) * U * q, rnd()); else if (k < .76) bud(px, py, -PI / 2 + near(-.7, .7), near(4, 6) * U * q); }
    if (slim) { const g = x.createLinearGradient(0, ground - S * .75, 0, ground - S * .12); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, ground - S * .75, W, H); }      // on a phone it dissolves before the menu
    cv.spots = spots; return cv;
  }
  window.MERUW = window.MERUW || {}; window.MERUW.garden = garden;
})();
