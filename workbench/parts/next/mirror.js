  // ---- roses under the water, looking up: the wood comes through the surface in ripples, and the surface gives the roses back ----
  // Three things, from far to near: the wood and its light, torn into bands by the waves; the roses as the surface repeats them, upside down and torn by the same waves; the roses themselves, in dark water.
  // A rose that has been open for days is no longer round: `lobes` says where each of its broad petals lies as we look at it (in degrees, 0 to the right, 90 up), how long and how wide.
  // Over them a second row, smaller, and in the middle a bowl that stands round the heart
  const ROSE = (seed, lobes, { aim = [0, .3, 1], bowl = 4, deep = .6, flat = .26, stamens = 60, heart = .3, inner = .72, droop = -.12 } = {}) => {
    const m = mould(), [rnd, near] = dice(seed), leaf = (deg, long_, wide, rise, wait, o) => m.petal({ az: -deg * PI / 180, long_, wide, rise, cup: near(.06, .24), sharp: .34, belly: .72, ruffle: near(.02, .08), frill: near(.07, .17), curl: near(-.15, .25), turn: near(-.22, .22), from: .04, wait, luck: rnd(), extra: 2, nu: 16, nv: 14, ...o });
    for (const [deg, long_, wide] of lobes) leaf(deg, long_, wide * .84, [flat + near(-.1, .14), droop + near(-.22, .22)], 0);
    if (inner) lobes.forEach(([deg, long_, wide], i) => { if (i % 3 < 2) leaf(deg + near(16, 34), long_ * inner * near(.86, 1.06), wide * .7, [flat + .3 + near(-.08, .12), droop + .4 + near(-.2, .3)], .4); });
    const a0 = rnd() * 360; for (let i = 0; i < bowl; i++) leaf(a0 + i / bowl * 360 + near(-14, 14), deep * near(.88, 1.1), deep * .82, [.82, 1.3 + near(-.12, .12)], .8, { cup: .6, ruffle: .02, curl: -.1 });
    for (let i = 0; i < stamens; i++) { const t = sqrt((i + .5) / stamens); m.petal({ az: i * 2.4 + near(-.3, .3), long_: near(.5, 1.15) * heart, wide: .022, rise: [.7 + .8 * (1 - t) + near(-.35, .35), near(.8, 1.6)], from: .01 + .12 * t, luck: rnd(), kind: 1, extra: 2, nu: 2, nv: 4 }); }
    m.aim(0, aim); return m;
  };
  // leaves of a rose: a stalk with five or seven of them, several stalks together
  const SPRAY = (seed, { stalks = 7, size = .34, wide = .3, spread = 1.3 } = {}) => {
    const m = mould(), [rnd, near] = dice(seed);
    for (let i = 0; i < stalks; i++) { const an = near(-spread, spread), o = [near(-.3, .3), near(-.3, .15), near(-.4, .4)], d = unit([sin(an), .35 + .6 * cos(an), near(-.1, .3)]), side = unit(cross(d, [0, .2, 1])), long_ = near(.4, .8); for (let j = 0; j < 7; j++) { const t = j === 6 ? 1 : .4 + .5 * (j >> 1) / 2, w = j === 6 ? 0 : j % 2 ? 1 : -1, from = m.mark(); m.petal({ az: near(-.6, .6), long_: 1, wide, rise: [1.5, near(.9, 1.4)], cup: near(-.1, .25), belly: .5, sharp: .7, from: 0, luck: rnd(), kind: 3, nu: 4, nv: 7 }); m.aim(from, unit(d.map((v, k) => v * .6 + side[k] * w + near(-.15, .15))), o.map((v, k) => v + d[k] * long_ * t), size * near(.7, 1.1)); } }
    return m;
  };
  // a thin stem through some points
  const STEM = (seed, pts, r = .009) => { const m = mould(), at = bend(pts); m.sheet(5, 40, (u, s) => { const p = at(s), q = at(min(1, s + .01)), o = at(max(0, s - .01)), y = unit(q.map((v, i) => v - o[i])), x = unit(cross(y, [0, 0, 1])), z = cross(x, y), a = u * PI; return p.map((v, i) => v + (x[i] * cos(a) + z[i] * sin(a)) * r); }, 3, .5); return m; };

  STAGES.mirror = {
    film: true, sky: PRINTED, sun: [-.3, .8, -.36], soft: .3, low: 0,
    blooms() {
      const L = linear, air = L('#f3e6ec'), gold = L('#ffdf86'), rose = (seed, base, tip, lobes, o = {}) => ({ mould: () => ROSE(seed, lobes, o), dye: [...L(base), ...L(tip), ...gold, ...air], above: .1, opens: 3.2, blur: .016, fuzz: .009, zoom: .8, much: o.much || [6.6, 1.1] }), leaf = (mould, tone, much, fuzz = .014) => ({ mould, dye: [...tone, ...tone, ...tone, ...air], above: .15, zoom: .8, blur: .012, fuzz, much });
      return [
        rose(61, '#e78c96', '#fddfe8', [[122, .98, .56], [78, .86, .6], [18, .82, .5], [-28, 1.12, .56], [-72, 1.1, .6], [-140, .84, .54], [172, .8, .5]], { aim: [-.12, .22, 1], deep: .56 }),
        rose(62, '#e88d9c', '#fcdae5', [[104, 1.04, .56], [58, .84, .5], [14, .84, .5], [-46, .92, .5], [-82, 1.16, .62], [-124, 1., .54], [166, .72, .5]], { aim: [-.36, .12, 1], deep: .5 }),
        rose(63, '#f6c58e', '#fbe0e0', [[96, .82, .56], [44, .8, .5], [2, .92, .54], [-34, 1.06, .42], [-84, .9, .58], [-134, .86, .54], [174, 1.02, .58]], { aim: [.08, .12, 1], bowl: 0, stamens: 120, heart: .34, inner: .74, flat: .2 }),
        rose(64, '#f0b4a2', '#fde4e2', [[202, 1., .4], [-14, 1.12, .34], [-52, 1.06, .54], [-90, 1.08, .6], [-128, 1.06, .54], [150, .5, .4], [84, .74, .26], [40, .52, .36]], { aim: [.1, -.3, 1], bowl: 3, deep: .4, inner: .7, stamens: 30, heart: .3 }),
        rose(65, '#ea99a0', '#fcdde5', [[24, 1.14, .46], [70, .92, .42], [136, .74, .44], [-118, .98, .56], [-76, .84, .5], [-24, .5, .4]], { aim: [.35, -.1, 1], bowl: 3, deep: .44 }),
        rose(66, '#f6d2be', '#fef2ea', [[62, .74, .44], [124, .72, .42], [-84, 1.12, .4], [-48, .84, .4], [-132, .62, .4], [4, .6, .36]], { aim: [.3, -.2, 1], bowl: 0, stamens: 16, heart: .2, inner: .66 }),
        leaf(() => SPRAY(71, { stalks: 13, size: .22, wide: .32, spread: 1.7 }), L('#a9bb9e'), [3.8, 2.4]), leaf(() => SPRAY(72, { stalks: 3, size: .62, wide: .42 }), L('#b2c48c'), [5.4, 2.6]),
        leaf(() => STEM(81, [[.5, 1.15, 0], [.46, .98, 0], [.3, .6, 0], [.02, -.1, 0], [-.15, -.9, 0]]), L('#b4c37c'), [7., 3.]), leaf(() => STEM(82, [[-1.05, -.1, 0], [-.6, .18, 0], [-.1, .2, 0], [.4, .34, 0], [1.05, -.05, 0]], .007), L('#b4c36c'), [7., 3.]), leaf(() => STEM(83, [[.2, .7, 0], [-.2, .45, 0], [-.42, .1, 0], [-.4, -.35, 0]]), L('#b4c37c'), [7., 3.])];
    },
    // how the waves carry what is seen in the surface: across, up or down, how much light they send on, and whether they show it at all.
    // They lie in rows, close together where the water begins, wider above; line_: where that is, how the rows bend
    torn: `uniform vec4 line_, burn_;
      float edge(float x) { return line_.x + .016 * sin(x * 7. + 1.) + .008 * sin(x * 23.); }
      vec4 torn(vec2 u) {
        float up = edge(u.x) - u.y; if (up < -.03) return vec4(0., 0., 1., 1.); float came = sunlit(u), v = max(up + line_.y * (u.x - line_.z) * (u.x - line_.z), 0.), rows = 40. * v / (.7 * v + .3), stir = 1. + (young < .5 ? 0. : 1.8 * exp(-.75 * max(came + 1.2, 0.)));
        float r1 = noise(vec2(u.x * 4.6 + T * .09, rows + T * .34)) - .5, r2 = noise(vec2(u.x * 12. - T * .13, rows * 2.3 - T * .5 + 7.)) - .5, r3 = noise(vec2(u.x * 27. + T * .1, rows * 4.6 + T * .4 + 3.)) - .5, low = smoothstep(.42, .06, up), amp = mix(.14, 1., low) * stir;
        return vec4((r1 * .085 + r2 * .06 + r3 * .02) * amp, (r1 * .03 + r2 * .02) * amp, max(1. + (1.5 * r2 + .9 * r1 + .8 * r3) * min(amp, 1.2) + .5 * low, .05), 1. - low + low * smoothstep(-.12, .1, r2 + .6 * r1 + .5 * r3 + .5 - .62 * low * low));
      }`,
    water: `
      vec3 seen(vec3 s) { return -log(1. - .985 * pow(clamp(s / 255., 0., 1.), vec3(2.2))) / 1.12 / 1.2; }
      float lump(vec2 u, vec2 c, vec2 r) { vec2 e = (u - c) / r; return exp(-dot(e, e)); }
      // leaves: one in every cell, each its own way. How much of it is here, and its luck
      vec2 leaves(vec2 q, float seed) { vec2 i = floor(q), f = fract(q) - .5; float h = hash(i + seed), a = .5 + 1.7 * (h - .5); f -= .4 * (vec2(hash(i + seed + 3.), hash(i + seed + 8.)) - .5); vec2 e = vec2(f.x * cos(a) + f.y * sin(a), f.y * cos(a) - f.x * sin(a)) * vec2(2.1, 3.6); return vec2(smoothstep(1., .35, length(e)), h); }
      vec3 wood(vec2 u) {
        vec2 b = burn_.xy; float l = u.x - b.x, left = smoothstep(.0, -.4, l), right = smoothstep(.12, .5, l);
        // near and far: how much light stands in the air there
        vec3 air = mix(vec3(74., 88., 70.), vec3(126., 148., 128.), exp(-l * l * 9.)); air = mix(air, vec3(42., 48., 43.), smoothstep(.3, .75, l)); air = mix(air, vec3(176., 204., 152.), .8 * lump(u, b + vec2(-.13, .1), vec2(.13, .11)));
        float big = noise(u * 6. + 3.), mid = noise(u * vec2(17., 13.) + 9.), fine_ = noise(u * vec2(44., 38.) + 2.), tiny = noise(u * vec2(96., 84.)); vec3 c = air * (.24 + .5 * big + .42 * mid);
        // trunks, dark against the light
        float t1 = smoothstep(.034, .018, abs(l + .11 + .27 * (u.y - .1) + .006 * sin(u.y * 30.))), t2 = smoothstep(.024, .012, abs(l - .1 + .008 * sin(u.y * 17.))), t3 = smoothstep(.026, .014, abs(l + .37 + .07 * u.y)), t4 = smoothstep(.03, .016, abs(l - .66)), t5 = smoothstep(.012, .005, abs(l + .02 + .7 * (u.y - .02))); c = mix(c, vec3(62., 76., 72.), .85 * max(max(t1, t2), max(t3 * .7, max(t4 * .8, t5 * .5))));
        // the crowns: masses of leaves, light where the sun gets to them, holes of dark between
        float crowd = smoothstep(.38, .62, .5 * mid + .32 * fine_ + .18 * tiny); c = mix(c, air * mix(vec3(.5), vec3(1.24, 1.3, 1.06), .6 * fine_ + .55 * tiny), crowd * (.5 + .3 * left) * (1. - .6 * max(t1, t2)));
        for (int i = 0; i < 3; i++) { float n = float(i); vec2 g = leaves(u * (17. + 11. * n) * vec2(1., 1.2) + n * 7.3 + .3 * mid, n * 31.); float here = step(.42 + .12 * n - .16 * left, fract(g.y * 7.3)) * smoothstep(.3, .55, big * .5 + mid * .5); c = mix(c, mix(vec3(48., 58., 42.), vec3(168., 188., 128.), pow(fract(g.y * 3.7), 1.6)), g.x * here * mix(.34, .95, left) * mix(1., .4, right)); }
        // on the right they hang down in threads
        c *= mix(1., .55 + .9 * noise(vec2(u.x * 70. + 4. * mid, u.y * 7.)), smoothstep(.1, .25, l) * smoothstep(.34, .1, u.y) * .7);
        c = seen(c * mix(1., .52, smoothstep(.24, .56, u.y)));
        // gaps in the leaves: burnt out, with a haze of light round them
        float hole = smoothstep(.4, .62, .4 * mid + .35 * fine_ + .25 * tiny + .1), gaps = 1.3 * lump(u, b, vec2(.085, .062)) + .55 * lump(u, b + vec2(-.03, -.05), vec2(.16, .04)) + .9 * lump(u, b + vec2(.145, .1), vec2(.03, .036)) + 1. * lump(u, b + vec2(.2, -.06), vec2(.03, .03)) + .6 * lump(u, b + vec2(.4, .06), vec2(.035, .03)) + .75 * lump(u, b + vec2(.63, -.02), vec2(.026, .035)) + .5 * lump(u, b + vec2(-.2, -.03), vec2(.07, .04));
        c += vec3(2.1, 2.45, 2.5) * gaps * (.12 + 1.1 * hole) * (1. - .86 * t2) * (1. - .75 * t1);
        vec2 q_ = u * vec2(46., 40.) + 1.4 * mid, i_ = floor(q_), o_ = fract(q_) - .5 - .5 * (vec2(hash(i_ + 2.), hash(i_ + 5.)) - .5); float h_ = hash(i_ + 11.), speck = exp(-dot(o_ * vec2(1.25, .8), o_ * vec2(1.25, .8)) * mix(90., 22., h_ * h_)) * step(.74, fract(h_ * 9.)) * smoothstep(.3, .04, u.y) * (exp(-l * l * 9.) + .5 * exp(-(l - .6) * (l - .6) * 30.)); c += vec3(1.2, 1.42, 1.4) * speck;
        return c + vec3(.085, .105, .1) * lump(u, b + vec2(-.02, .06), vec2(.34, .22));
      }
      void main() {
        vec2 p = vec2(at.x * asp, 1. - at.y), u = framed(p); float came = sunlit(u), day = grown(came, 1.6), up = edge(u.x) - u.y; vec3 c = vec3(0.);
        // under the water: brown, dim, never black
        float a = noise(u * 3. + T * .02), b_ = noise(u * vec2(5., 8.) + 4.); vec3 deep = seen(mix(vec3(15., 11., 13.), vec3(31., 28., 31.), smoothstep(-.1, .5, u.x)) * (.75 + .4 * a + .2 * b_)); deep += vec3(.006, .0055, .0055) * exp(-max(-up, 0.) * 7.);
        if (up > -.03) {
          vec4 w = torn(u + touched(p) * .01); vec3 far = wood(u + w.xy); float low = smoothstep(.4, .06, up), rows_ = (up + line_.y * (u.x - line_.z) * (u.x - line_.z)) * mix(70., 118., low), row = floor(rows_), in_ = fract(rows_) - .5, x_ = u.x * mix(13., 19., hash(vec2(row, 3.))) + hash(vec2(row, 9.)) * 40. + T * .05 + .8 * in_, h_ = hash(vec2(floor(x_), row)), dash = smoothstep(.5, .1, abs(fract(x_) - .5 + .3 * (h_ - .5)) + .12) * smoothstep(.5, .12, abs(in_)) * (.55 + .45 * sin(T * (.5 + h_) + h_ * 40.)); dash *= step(mix(.35, .74, low), h_);
          // near the line the surface is seen almost from the side, and shows the dark below instead of the wood: dashes of one in the other
          float left_ = mix(1., .4, smoothstep(.1, 1., u.x)); far = mix(far * mix(1., min(w.z, 1.5), .7), deep * 1.1, clamp(low * (.5 + .55 * smoothstep(.6, .35, noise(u * vec2(5., 16.) + 3.)) + .2 * (1. - w.w)), 0., 1.) * smoothstep(.0, .12, u.y));
          far += seen(mix(vec3(96., 112., 78.), vec3(172., 180., 158.), h_ * h_)) * dash * (.35 + .65 * low) * left_ * smoothstep(-.02, .06, up) * smoothstep(.16, .34, u.y) * 1.7; far = mix(deep, far, smoothstep(-.03, .05, up)); c = far;
        } else c = deep;
        c *= mix(vec3(.2, .25, .3), vec3(1.), day) * (1. + .3 * smoothstep(0., .9, came) * exp(-1.3 * max(came, 0.))); gl_FragColor = vec4(c * hdr, 1.);
      }`,
    // while the cat sleeps the sun leaves the wood too
    grade: `c *= mix(vec3(1.), vec3(.13, .17, .24), night);`,
    scene(L) {
      const { asp, cx, cy, S, slim, frame } = L, [rnd, near, bell] = dice(551), k = frame ? 1 : slim ? S / .34 : min(1, max(.7, S / .34)), lay = frame ? [0, 0, 0, 1] : [cx - 1.088 * k, cy - .455 * k, 0, k], sparks = [], floats = [], P = 490;
      const clear = (x, y) => { if (frame) return 9; const px = (lay[0] + x * k - cx) / S, py = (lay[1] + y * k - cy) / S; return min(hypot((px + .2) / .98, (py + .46) / .9), hypot((px - .14) / 1.1, (py - .55) / .84)); };
      // a rose: which, where its middle is, how large
      const put = (tile, x, y, r, o = {}) => { const size = r / .72; floats.push({ tile, x, y, size, luck: rnd(), alone: 1, sway: .5, ...o }); };
      if (frame) {
        // the surface gives them back
        for (const [t, x, y, r, o] of [[1, 497, 130, .125, { lit: .86, tint: [1, .99, 1] }], [5, 212, 192, .08, { lit: .46, tint: [1, .84, .82] }], [0, 120, 252, .066, { lit: .85, tint: [1, 1.03, 1.04] }], [5, 380, 232, .07, { lit: .55, tint: [.94, .96, 1.04] }], [2, 610, 214, .1, { lit: .56, tint: [1, .97, .88] }], [3, 700, 205, .13, { lit: .56, tint: [1, .97, .92] }], [1, 12, 152, .06, { lit: .32, tint: [1, 1, 1.02] }], [5, 55, 60, .05, { lit: .34, tint: [1, .84, .7] }], [5, 345, 125, .04, { lit: .5, tint: [1, .86, .9] }], [3, 685, 66, .075, { lit: .4 }], [4, 305, 272, .06, { lit: .8 }], [5, 412, 296, .04, { lit: .6 }], [2, 560, 282, .085, { lit: .5, tint: [1, .98, .94] }]]) put(t, x / P, y / P, r, { above: 1, ...o });
        for (const [t, x, y, r, o] of [[6, 95, 455, .15, { lit: .5 }], [6, 205, 455, .11, { lit: .45, flip: 1 }], [7, 425, 455, .08, { lit: .3, tint: [.8, 1, 1.05] }], [8, 214, 345, .11, { lit: .5 }], [10, 385, 395, .11, { lit: .5 }], [9, 618, 312, .27, { lit: .55 }], [10, 300, 470, .09, { lit: .5 }]]) put(t, x / P, y / P, r, o);
        for (const [t, x, y, r, o] of [[4, 100, 343, .064], [0, 305, 299, .064, { lit: .9 }], [3, 172, 434, .1, { lit: .9 }], [5, 365, 445, .062], [1, 474, 262, .142], [5, 537, 319, .03, { lit: .7 }], [4, 412, 333, .034, { lit: .7 }], [2, 624, 329, .06, { lit: .6 }], [2, 706, 300, .1, { lit: .8 }], [0, 487, 416, .142], [2, 638, 415, .118, { lit: .85 }]]) put(t, x / P, y / P, r, o);
        for (const [t, x, y, r, o] of [[7, 625, 75, .1, { lit: .5 }], [7, 705, 98, .11, { lit: .45, flip: 1 }], [7, 603, 18, .05, { lit: .6 }]]) put(t, x / P, y / P, r, o);
      }
      return { lay, sparks, floats, mist: [.3, .28, .29], dawn: [.68, .06, 1.6, 2.1], set: { line_: [.6, .16, .85, 0], burn_: [.68, .07, 0, 0] },
        glow: [[.13, .13, .13], [.12, .12, .12], [.11, .11, .11], [.085, .085, .086], [.055, .055, .056], [.028, .028, .029], [.013, .0125, .013]], develop: [1.16, .8, .5, 0], shade: [1.05, .92, 1, .008], rich: 1.1 };
    }
  };
