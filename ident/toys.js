/* meruw.dev home page: the cat's toys, one for each project.
 *
 * Small solids made of distance functions, looked at cell by cell: a ray through every character of a small grid, four
 * of them so that the edges are clean, for a row of poses from one side to the other. It is slow work, so it runs as
 * a worker, once: post { names, cols } and each toy comes back as a stack of pictures of its surface (which way it
 * faces, what it is made of, how much of the cell it fills, how deep in a corner it is). works-toys.js gives them light.
 *
 * To add one: a function that says how far a point is from the surface, and one that says what it is made of there.
 * They live in a ball of radius 1.2, y up, looking at us. A name that is not here gets a cardboard box.
 */
(function () {
  'use strict';
  const { min, max, abs, hypot, sin, cos, atan2, sqrt, round, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
  const SKIN = 1, TINT = 2, DARK = 3, GLASS = 4, GLOW = 5, LINE = 6;      // fur, accent, a hole, glass (only its rim shows), a light, a line drawn on it
  const VIEW = 1.3, POSES = 25, TALL = 11 / 7.5;

  // ---- pieces ----
  const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k / 4; };
  const egg = (x, y, z, a, b, c) => { const k = hypot(x / a, y / b, z / c); return k * (k - 1) / (hypot(x / a / a, y / b / b, z / c / c) || 1e-6); };
  const oval = (x, y, a, b) => { const k = hypot(x / a, y / b); return k * (k - 1) / (hypot(x / a / a, y / b / b) || 1e-6); };
  const rod = (x, y, z, ax, ay, az, bx, by, bz, r1, r2 = r1) => { const dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - r1 - (r2 - r1) * t; };
  const line = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1); return hypot(x - ax - dx * t, y - ay - dy * t); };
  const slab = (x, y, z, a, b, c, r) => { const u = abs(x) - a + r, v = abs(y) - b + r, w = abs(z) - c + r; return min(max(u, v, w), 0) + hypot(max(u, 0), max(v, 0), max(w, 0)) - r; };
  const pane = (x, y, a, b, r) => { const u = abs(x) - a + r, v = abs(y) - b + r; return min(max(u, v), 0) + hypot(max(u, 0), max(v, 0)) - r; };
  const drum = (x, y, z, r, h, e = .03) => { const a = hypot(x, z) - r + e, b = abs(y) - h + e; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - e; };
  const cut = (d, z, h, r = .02) => { const a = d + r, b = abs(z) - h + r; return min(max(a, b), 0) + hypot(max(a, 0), max(b, 0)) - r; };      // a flat shape with some thickness
  const spin = (x, y, a) => [x * cos(a) + y * sin(a), y * cos(a) - x * sin(a)];
  const fan = (x, y, n, from = 0) => { const w = 2 * PI / n, a = atan2(x, y) - from, f = a - w * round(a / w), r = hypot(x, y); return [r * sin(f), r * cos(f), round(a / w)]; };
  const spark = (x, y, r) => abs(x / r) ** .6 + abs(y / r) ** .6 < 1;      // a star of four points
  const paw = (x, y) => { const u = abs(x); return min(oval(x, y + .1, .17, .13), oval(u - .22, y - .06, .07, .095), oval(u - .085, y - .2, .072, .1)); };

  // wings: how far a point of the plane is from the edge of the upper and of the lower one
  const upper = (s, y) => { const [a, b] = spin(s - .53, y - .4, .62); return smin(oval(a, b, .56, .33), hypot(s - .84, y - .7) - .23, .14); };
  const lower = (s, y) => { const [a, b] = spin(s - .4, y + .38, -.72); return smin(oval(a, b, .42, .3), hypot(s - .5, y + .72) - .13, .16); };
  const trend = [[-.42, -.24], [-.18, .04], [.02, -.1], [.32, .26]];

  const TOYS = {
    // oniria: headphones with ears
    ears: {
      yaw: [-.42, .42], tilt: .06,
      sdf: (x, y, z) => {
        const s = abs(x), Y = y + .16, a = atan2(s, Y), band = cut(a < 1.75 ? abs(hypot(s, Y) - .78) - .1 : hypot(s - .768, Y + .14) - .1, z, .15, .07), [u, w] = spin(s - .8, z - .02, .72), shell = drum(y + .5, u - .08, w, .44, .12, .09), pad = drum(y + .5, u + .16, w, .39, .14, .1), knob = drum(y + .5, u - .22, w, .25, .05, .04), [c, d] = spin(s - .47, y - .5, .36), ear = max(rod(c, d, z, 0, -.04, 0, 0, .62, 0, .3, .03), abs(z) - .11);
        return min(smin(band, ear, .05), shell, pad, knob);
      },
      kind: (x, y, z) => { const s = abs(x), [c, d] = spin(s - .47, y - .5, .36), [u, w] = spin(s - .8, z - .02, .72); if (y > .5 && z > .06 && d > .12 && abs(c) < .17 * (1 - d / .58)) return TINT; if (y < -.05) return u > .17 && hypot(y + .5, w) < .26 ? TINT : u < .02 ? LINE : SKIN; return SKIN; }
    },
    // butterfly effect
    butterfly: {
      flap: [.12, .8], yaw: [-.1, -.1], tilt: -.08,
      sdf: (x, y, z, f) => {
        const s0 = abs(x), c = cos(f), n = sin(f), s = s0 * c + z * n, w = z * c - s0 * n - .05 * sin(s * 2.6), wing = min(cut(upper(s, y), w, .035, .025), cut(lower(s, y), w + .02, .033, .025));
        return min(wing, smin(rod(x, y, z, 0, -.42, .05, 0, .22, .08, .07, .1), hypot(x, y - .38, z - .09) - .13, .05), rod(s0, y, z, .03, .46, .1, .22, .9, .14, .028), hypot(s0 - .23, y - .93, z - .14) - .06);
      },
      kind: (x, y, z, f) => {
        const s0 = abs(x); if (s0 < .14 && y < .54 && y > -.52 && z > .02) return SKIN; const s = s0 * cos(f) + z * sin(f), up_ = upper(s, y), low = lower(s, y), d = min(up_, low); if (d > -.02) return SKIN;
        if (up_ < low) return hypot(s - .86, y - .74) < .1 || hypot(s - .98, y - .5) < .075 ? GLOW : d < -.1 && abs(atan2(y - .05, s) - .62) * hypot(s, y) > .035 && s > .2 ? TINT : SKIN; return hypot(s - .5, y + .62) < .085 ? GLOW : d < -.09 && s > .18 ? TINT : SKIN;
      }
    },
    // flowers4u: a daisy
    flower: {
      yaw: [-.42, .3], tilt: .02,
      sdf: (x, y, z) => {
        const Y = y - .34, Z = z - .12, [a, b] = fan(x, Y, 7), heart = egg(x, Y, Z - .1, .3, .3, .2), [l, m] = spin(x - .34, y + .82, .55), [n, o] = spin(x + .32, y + .74, -.6);
        return min(egg(a, b - .54, Z - .1 * b, .205, .33, .085), heart, rod(x, y, z, 0, .2, 0, .02, -1.16, 0, .065), egg(l, m, z - .04 - .2 * m, .36, .125, .05), egg(n, o, z - .04, .33, .115, .05));
      },
      kind: (x, y, z) => { const Y = y - .34; if (hypot(x, Y) < .305 && z > .12) return TINT; const [a, b] = fan(x, Y, 7); return y > -.5 && z > .1 && abs(a) < .028 && b > .34 && b < .62 ? LINE : SKIN; }
    },
    // lookback: an hourglass
    hourglass: {
      yaw: [-.32, .32], tilt: .13, falls: [0, .02, -.36],
      sdf: (x, y, z) => { const s = abs(y), t = abs(x); return min(smin(egg(x, y - .43, z, .5, .42, .5), egg(x, y + .43, z, .5, .42, .5), .07), drum(x, s - .97, z, .74, .1, .06), drum(x, s - .84, z, .6, .05, .02), rod(t, y, z, .64, -.84, 0, .64, .84, 0, .055), hypot(t - .64, y, z) - .1); },
      kind: (x, y, z) => { const r = hypot(x, z), s = abs(y); if (s > .79) return SKIN; if (r > .53) return s < .1 ? TINT : SKIN; return y < 0 ? y < -.4 - 1.1 * abs(x) ** 1.4 || y < -.7 ? GLOW : GLASS : y < .42 + .5 * x * x && y > .05 ? GLOW : GLASS; }
    },
    // oracle: a crystal ball
    orb: {
      yaw: [-.4, .4], tilt: .14,
      sdf: (x, y, z) => { const [a, , n] = fan(x, z, 3, .5), b = hypot(x, z), foot = egg(b * sin(atan2(x, z) - .5 - n * 2 * PI / 3), y + 1.02, b * cos(atan2(x, z) - .5 - n * 2 * PI / 3) - .5, .13, .1, .15); return min(hypot(x, y - .24, z) - .78, smin(drum(x, y + .9, z, .54, .08, .05), rod(x, y, z, 0, -.86, 0, 0, -.5, 0, .4, .3), .16), drum(x, y + .53, z, .46, .06, .05), foot); },
      kind: (x, y, z) => { if (y < -.46) return y > -.6 && hypot(x, z) > .42 ? TINT : abs(y + .8) < .025 ? LINE : SKIN; if (z < 0) return GLASS; const v = y - .24; if (spark(x + .04, v - .02, .42)) return GLOW; if (spark(x - .36, v - .32, .17) || spark(x + .36, v + .3, .14)) return GLOW; const swirl = v + .5 - .12 * sin(x * 5 + 1); return swirl < 0 && abs(((v * 7 + sin(x * 5) * .6) % 1 + 1) % 1 - .5) < .2 ? TINT : GLASS; }
    },
    // publisher: a television
    tv: {
      yaw: [-.65, .2], tilt: .12,
      sdf: (x, y, z) => { const s = abs(x), Y = y + .16, body = slab(x, Y, z, .94, .64, .42, .2), hollow = cut(pane(x + .17, Y, .6, .43, .2), z - .46, .1, .03); return min(max(body, -hollow), cut(pane(x + .17, Y, .56, .39, .18), z - .3, .05, .03), drum(x - .66, z - .44, Y - .24, .1, .05, .02), drum(x - .66, z - .44, Y + .02, .1, .05, .02), rod(s, y, z, .06, .46, 0, .5, 1.02, -.05, .035), hypot(s - .52, y - 1.05, z + .05) - .085, egg(x, y - .47, z, .22, .08, .16), rod(s, y, z, .52, -.74, .1, .64, -1.06, .16, .07, .045)); },
      kind: (x, y, z) => { const Y = y + .16; if (y > .96) return TINT; if (z < .3) return SKIN; const u = x + .17; if (z < .41 && pane(u, Y, .57, .4, .18) < 0) { const p = max(-u - .15, (u - .27) * .55 + abs(Y) * .86 - .02); return p < 0 ? GLOW : DARK; } if (hypot(x - .66, Y - .24) < .11 || hypot(x - .66, Y + .02) < .11) return abs(x - .66) < .022 ? LINE : TINT; return x > .53 && x < .8 && Y < -.18 && Y > -.46 && (Y * 12 % 1 + 1) % 1 < .45 ? LINE : SKIN; }
    },
    // trends: a magnifying glass on a line that goes up
    lens: {
      yaw: [-.45, .45], tilt: .06,
      sdf: (x, y, z) => { const a = x + .2, b = y - .26, r = hypot(a, b); return min(hypot(r - .66, z) - .1, egg(a, b, z, .62, .62, .07), rod(x, y, z, .3, -.24, 0, .42, -.36, 0, .085), rod(x, y, z, .43, -.37, 0, .88, -.84, 0, .115, .15), hypot(x - .9, y + .86, z) - .15); },
      kind: (x, y) => { const a = x + .2, b = y - .26, r = hypot(a, b); if (r > .6) { const t = (x - y - .54) / 1.414; return t > .17 && t < .3 || t > .94 && t < 1.02 ? TINT : t > .3 && abs((t * 9) % 1 - .5) < .13 ? LINE : SKIN; } let d = 9; for (let i = 1; i < trend.length; i++) d = min(d, line(a, b, ...trend[i - 1], ...trend[i])); d = min(d, line(a, b, .34, .28, .1, .28), line(a, b, .34, .28, .34, .04)); return d < .058 ? GLOW : GLASS; }
    },
    // eggs on rails: an egg in a mine cart
    egg: {
      yaw: [-.72, -.12], tilt: .2,
      sdf: (x, y, z) => {
        const Y = y + .4, k = 1 + .2 * Y, cart = max(slab(x / k, Y, z / k, .7, .3, .46, .06) * .9, -slab(x / k, Y - .3, z / k, .6, .3, .36, .03)), rim = slab(x, y + .15, z, .8, .055, .54, .03), hole = slab(x, y + .15, z, .66, .2, .4, .03), t = (y - .3) / .78, wide = 1 - .16 * t, e = egg(x / wide, y - .3, z / wide, .53, .76, .53) * .85, X = abs(x) - .43, Z = abs(z) - .52, wheel = drum(X, Z, y + .87, .245, .07, .03), hub = drum(X, Z - .06, y + .87, .1, .05, .02);
        return min(cart, max(rim, -hole), e, wheel, hub, rod(x, y, abs(z), -1.2, -1.15, .5, 1.2, -1.15, .5, .055), slab(((x + 1.35) % .45 + .45) % .45 - .225, y + 1.18, z, .07, .03, .66, .02) + max(0, abs(x) - 1.12));
      },
      kind: (x, y, z) => { if (y > -.12 && hypot(x, z) < .56) { const a = atan2(x, z); for (const [b, v, r] of [[.1, .42, .15], [-.75, .12, .13], [.85, .1, .12], [-.45, .72, .1], [.6, .68, .11], [1.6, .4, .14], [-1.6, .45, .14]]) if (hypot((a - b) * .5, y - v) < r) return TINT; return SKIN; } if (y < -.6 && abs(z) > .5) { const w = hypot(abs(x) - .43, y + .87); if (w < .105) return TINT; if (w < .16) return LINE; if (w < .26) return SKIN; } if (y > -.76 && y < -.22 && abs(z) > .4 && abs(x) < .6) return paw(x, y + .5) < 0 ? GLOW : SKIN; return SKIN; }
    },
    // any other: a cardboard box, which is what a cat likes best
    box: {
      yaw: [-.6, 0], tilt: .22,
      sdf: (x, y, z) => { const Y = y + .6, shell = max(slab(x, Y, z, .82, .46, .56, .03), -slab(x, Y - .3, z, .76, .66, .5, .02)), s = abs(x), [a, b] = spin(s - .82, y + .15, -1.3), [c, d] = spin(s - .39, y - .5, .3); return min(shell, slab(a, b - .17, z, .035, .19, .53, .02), smin(egg(x, y - .12, z - .04, .64, .5, .44), rod(c, d, z, 0, -.05, 0, 0, .46, -.02, .23, .035), .06)); },
      kind: (x, y, z) => { if (y > -.12 && abs(x) < .72) { if (hypot((abs(x) - .27) / .105, (y - .19) / .135) < 1 && z > .1) return hypot(abs(x) - .24, y - .24) < .045 ? SKIN : DARK; const [c, d] = spin(abs(x) - .39, y - .5, .3); return z > .1 && (hypot(x / .1, (y - .06) / .065) < 1 || d > .08 && abs(c) < .13 * (1 - d / .44)) ? TINT : SKIN; } return z > .53 && paw(x * .8, (y + .6) * .8) < 0 ? GLOW : SKIN; }
    }
  };

  // ---- a picture of every pose ----
  function look(name, cols) {
    const { sdf, kind, yaw = [-.4, .4], tilt = .14, flap = false, falls = null } = TOYS[name] || TOYS.box, rows = Math.ceil(cols / TALL), n = cols * rows, N = new Int8Array(n * POSES * 3), K = new Uint8Array(n * POSES), C = new Uint8Array(n * POSES), O = new Uint8Array(n * POSES), sp = sin(tilt), cp = cos(tilt), w = 2 * VIEW / cols, e = .006;
    for (let p = 0; p < POSES; p++) {
      const u = p / (POSES - 1), turn = yaw[0] + (yaw[1] - yaw[0]) * u, f = flap ? flap[0] + (flap[1] - flap[0]) * u : 0, sy = sin(turn), cy = cos(turn), at = (X, Y, Z) => { const y = Y * cp + Z * sp, z = Z * cp - Y * sp; return [X * cy - z * sy, y, z * cy + X * sy]; };
      for (let v = 0; v < rows; v++) for (let c = 0; c < cols; c++) {
        let nx = 0, ny = 0, nz = 0, hits = 0, deep = 0; const votes = [0, 0, 0, 0, 0, 0, 0];
        for (let q = 0; q < 4; q++) {
          const X = -VIEW + (c + .25 + .5 * (q & 1)) * w, Y = VIEW - (v + .25 + .5 * (q >> 1)) * w * TALL, R = VIEW * VIEW - X * X - Y * Y; if (R < 0) continue; let z = sqrt(R), low = -z, d = 1, P;
          for (let k = 0; k < 48 && z > low; k++) { P = at(X, Y, z); d = sdf(P[0], P[1], P[2], f); if (d < .004) break; z -= max(.004, d * .85); } if (!(d < .012)) continue;
          const [x, y, r] = P, g = sdf(x, y, r, f), a = sdf(x + e, y, r, f) - g, b = sdf(x, y + e, r, f) - g, h = sdf(x, y, r + e, f) - g, l = hypot(a, b, h) || 1, A = a / l, B = b / l, H = h / l; let o = 0; for (const s of [.06, .14, .26]) o += max(0, s - sdf(x + A * s, y + B * s, r + H * s, f)) / s;
          const x1 = A * cy + H * sy, z1 = H * cy - A * sy; nx += x1; ny += B * cp - z1 * sp; nz += z1 * cp + B * sp; deep += o / 3; hits++; votes[kind(x, y, r, f)]++;
        }
        if (!hits) continue; const i = p * n + v * cols + c, l = hypot(nx, ny, nz) || 1; N[i * 3] = nx / l * 127; N[i * 3 + 1] = ny / l * 127; N[i * 3 + 2] = nz / l * 127; C[i] = hits; O[i] = clamp(1 - deep / hits, 0, 1) * 255; let best = 1; for (let k = 2; k < 7; k++) if (votes[k] > votes[best]) best = k; K[i] = best;
      }
    }
    return { name, cols, rows, poses: POSES, view: VIEW, flap: !!flap, falls, N, K, C, O };
  }
  self.onmessage = e => { for (const name of e.data.names) { const t = look(name, e.data.cols); self.postMessage(t, [t.N.buffer, t.K.buffer, t.C.buffer, t.O.buffer]); } };
})();
