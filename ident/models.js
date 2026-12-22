/* meruw.dev home page: the 3D models.
 *
 * Signed distance functions, sampled once into COUNT surface points each. It is heavy work, so
 * magic.js runs this file as a worker and the intro never waits for it: post a model's name and
 * the points come back. Loaded as a plain script (no worker), it leaves MERUW.sample instead.
 */
(function () {
  'use strict';
  const COUNT = 27000, SKIN = 0, HOLE = 1, TINT = 2, EYE = 3, CHEEK = 4;      // the same numbers as in magic.js
  const { min, max, abs, hypot, sin, cos, random } = Math;
  const clamp = (v, a, b) => max(a, min(b, v));

  // ---- distance functions ----
  const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; };
  const ball = (x, y, z, cx, cy, cz, r) => hypot(x - cx, y - cy, z - cz) - r;
  const egg = (x, y, z, cx, cy, cz, rx, ry, rz) => {
    x -= cx; y -= cy; z -= cz;
    const k = hypot(x / rx, y / ry, z / rz);
    return k * (k - 1) / (hypot(x / rx / rx, y / ry / ry, z / rz / rz) || 1e-6);
  };
  const taper = (x, y, z, ax, ay, az, bx, by, bz, r1, r2) => {     // a capsule that changes width
    const dx = bx - ax, dy = by - ay, dz = bz - az;
    const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
    return hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - (r1 + (r2 - r1) * t);
  };
  const box = (x, y, z, cx, cy, cz, bx, by, bz) => {
    const a = abs(x - cx) - bx, b = abs(y - cy) - by, c = abs(z - cz) - bz;
    return min(max(a, b, c), 0) + hypot(max(a, 0), max(b, 0), max(c, 0));
  };
  const drum = (x, y, z, cy, r, h) => {
    const a = hypot(x, z) - r, b = abs(y - cy) - h;
    return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0));
  };

  // ---- the saves ----
  const headOf = (x, y, z) => {
    const s = abs(x);
    let d = egg(x, y, z, 0, .32, .56, .7, .54, .52);
    d = smin(d, taper(s, y, z, .4, .62, .52, .55, 1.0, .5, .2, .03), .1);
    return smin(d, egg(x, y, z, 0, .14, 1.0, .2, .13, .12), .08);
  };
  const bodyOf = (x, y, z) => {
    const s = abs(x);
    let d = egg(x, y, z, 0, -.34, -.3, .76, .6, .98);
    d = smin(d, egg(s, y, z, .26, -.82, .62, .17, .12, .26), .14);
    const tail = min(
      taper(x, y, z, .25, -.8, -1.2, .82, -.82, -.7, .12, .12),
      taper(x, y, z, .82, -.82, -.7, .92, -.82, .05, .12, .11),
      taper(x, y, z, .92, -.82, .05, .66, -.82, .62, .11, .08));
    return smin(d, tail, .05);
  };
  const EX = .31, EY = .37;                       // where the cat's eyes are
  const MODELS = {
    cat: {
      size: 1, sdf: (x, y, z) => smin(headOf(x, y, z), bodyOf(x, y, z), .12),
      head: (x, y, z) => headOf(x, y, z) < bodyOf(x, y, z),
      kind: (x, y, z) => z > .6 && hypot((abs(x) - EX) / .115, (y - EY) / .135) < 1 ? EYE
        : z > .6 && hypot((abs(x) - .47) / .1, (y - .17) / .05) < 1 ? CHEEK
        : z > 1.0 && abs(x) < .09 && abs(y - .2) < .055 ? TINT : SKIN
    },
    pencil: {
      size: 1.12, tilt: .5,
      sdf: (x, y, z) => min(drum(x, y, z, .12, .23, .72), taper(x, y, z, 0, -.62, 0, 0, -1.2, 0, .22, .015), drum(x, y, z, .92, .26, .07), drum(x, y, z, 1.08, .21, .1)),
      kind: (x, y) => y > 1 || y < -1.02 ? TINT : SKIN
    },
    orb: {
      size: 1.02,
      sdf: (x, y, z) => min(ball(x, y, z, 0, .28, 0, .82), smin(drum(x, y, z, -.92, .56, .08), taper(x, y, z, 0, -.85, 0, 0, -.5, 0, .4, .3), .12)),
      kind: (x, y, z) => y > -.42 && sin(5 * x + 4 * y + 2 * sin(3 * z)) * cos(4 * z - 3 * y + x) > .42 ? TINT : SKIN
    },
    disk: {
      size: 1.05,
      sdf: (x, y, z) => min(max(box(x, y, z, 0, 0, 0, .86, .9, .07), (x + y - 1.6) * .7), box(x, y, z, -.02, .62, 0, .44, .27, .11)),
      kind: (x, y, z) => z > 0 && abs(x) < .62 && y < .05 && y > -.8 ? (abs((y + .78) % .24 - .12) < .045 && abs(x) < .5 ? HOLE : TINT) : x > .1 && x < .28 && y > .42 && y < .82 ? HOLE : SKIN
    },
    branch: {
      size: 1,
      sdf: (x, y, z) => min(ball(x, y, z, -.42, .88, 0, .27), ball(x, y, z, -.42, -.88, 0, .27), ball(x, y, z, .55, .42, 0, .27),
        taper(x, y, z, -.42, -.88, 0, -.42, .88, 0, .09, .09),
        smin(taper(x, y, z, -.42, -.45, 0, .3, -.12, 0, .09, .09), taper(x, y, z, .3, -.12, 0, .55, .42, 0, .09, .09), .1)),
      kind: (x, y) => x > .3 && y > .14 ? TINT : SKIN
    }
  };

  // Put every model's points in the same order: slices from the bottom up, and around the axis
  // inside each slice. Point i of one model then sits near point i of any other, so going from
  // one to the next looks like clay being reshaped instead of a crowd changing seats.
  function match(m) {
    const ids = Array.from({ length: COUNT }, (_, i) => i).sort((a, b) => m.P[a * 3 + 1] - m.P[b * 3 + 1]);
    const slice = Math.ceil(COUNT / 90), order = [];
    for (let i = 0; i < COUNT; i += slice) order.push(...ids.slice(i, i + slice).sort((a, b) => Math.atan2(m.P[a * 3], m.P[a * 3 + 2]) - Math.atan2(m.P[b * 3], m.P[b * 3 + 2])));
    const out = { P: new Float32Array(COUNT * 3), N: new Float32Array(COUNT * 3), K: new Uint8Array(COUNT), Q: new Uint8Array(COUNT) };
    order.forEach((o, i) => {
      out.K[i] = m.K[o]; out.Q[i] = m.Q[o];
      for (let k = 0; k < 3; k++) { out.P[i * 3 + k] = m.P[o * 3 + k]; out.N[i * 3 + k] = m.N[o * 3 + k]; }
    });
    return out;
  }

  // Keep random points that fall in a thin shell around the surface, which spreads them evenly,
  // then slide them along the gradient onto it.
  function sample(name) {
    const { sdf, kind, head, tilt = 0, size } = MODELS[name], e = .004;
    const P = new Float32Array(COUNT * 3), N = new Float32Array(COUNT * 3), K = new Uint8Array(COUNT), Q = new Uint8Array(COUNT);
    const ct = cos(tilt), st = sin(tilt);
    for (let i = 0, tries = 0; i < COUNT && tries < COUNT * 80; tries++) {
      let x = random() * 2.6 - 1.3, y = random() * 2.6 - 1.3, z = random() * 2.8 - 1.4, nx = 0, ny = 0, nz = 0, d = 0;
      if (abs(sdf(x, y, z)) > .05) continue;
      for (let k = 0; k < 5; k++) {
        d = sdf(x, y, z);
        nx = sdf(x + e, y, z) - d; ny = sdf(x, y + e, z) - d; nz = sdf(x, y, z + e) - d;
        const l = hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        if (abs(d) < .004) break;
        x -= nx * d; y -= ny * d; z -= nz * d;
      }
      if (!(abs(d) < .012)) continue;
      K[i] = kind(x, y, z); Q[i] = head && head(x, y, z) ? 1 : 0;
      const j = i * 3;
      P[j] = (x * ct - y * st) * size; P[j + 1] = (x * st + y * ct) * size; P[j + 2] = z * size;
      N[j] = nx * ct - ny * st; N[j + 1] = nx * st + ny * ct; N[j + 2] = nz;
      i++;
    }
    return match({ P, N, K, Q });
  }
  if (typeof document === 'undefined') {
    self.onmessage = e => { const m = sample(e.data); self.postMessage({ name: e.data, model: m }, [m.P.buffer, m.N.buffer, m.K.buffer, m.Q.buffer]); };
  } else window.MERUW.sample = sample;
})();
