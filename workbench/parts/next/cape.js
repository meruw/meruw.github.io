  // ---- pink lilies on a headland, against the light, over a pale sea ----
  // Everything is lost in light toward the right and in the dark of the slope toward the left; the lilies stand between the two.
  // a lily that carries several trumpets on one stalk, each turned its own way
  const UMBEL = (seed, { many = 9, shut = 0, k = .52, full = 0, tilt = [0, 0] } = {}) => {
    const m = mould(), [rnd, near] = dice(seed), top = [near(-.05, .05), .42, 0], turn0 = rnd() * TAU, tube = (a, b, r0, r1, bow = 0) => { const y = unit(b.map((v, i) => v - a[i])), x = unit(cross(abs(y[1]) > .95 ? [1, 0, 0] : [0, 1, 0], y)), z = cross(x, y); m.sheet(6, 8, (u, s) => { const an = u * PI, r = r0 + (r1 - r0) * s; return [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * s + (x[i] * cos(an) + z[i] * sin(an)) * r + (i ? 0 : bow * sin(s * PI))); }, 3, rnd()); };
    tube([top[0] + tilt[0], -.9, 0], top, .026, .02, near(-.04, .04));
    for (let i = 0; i < many + shut; i++) {
      const bud = i >= many, t = (i + .5) / (many + shut), az = turn0 + i * 2.39996 + near(-.2, .2), el = bud ? near(.2, 1.1) : 1.25 - 1.45 * pow(t, .8) + near(-.12, .12), d = unit([cos(az) * cos(el) + tilt[0] * .3, sin(el), sin(az) * cos(el) + tilt[1]]), long_ = near(.12, .3) * (full ? .7 : 1), o = top.map((v, j) => v + d[j] * long_), size = k * near(.72, 1.1) * (bud ? .8 : 1);
      tube(top, o, .016, .022); const from = m.mark(), a0 = rnd() * TAU, open = near(.02, .5), wait = rnd();
      for (let j = 0; j < 6; j++) { const inner = j % 2; m.petal({ az: a0 + (j + near(-.1, .1)) / 6 * TAU, long_: near(.92, 1.06), wide: (inner ? .2 : .16) * (full ? 1.25 : .9) * near(.9, 1.1) * (bud ? .55 : 1), rise: bud ? [1.5, 1.56] : [1.36, open + near(-.15, .15)], cup: .5, sharp: full ? .6 : .7, belly: .6, from: .035, curl: bud ? 0 : near(.05, .3), extra: 1, turn: near(-.2, .2), wait, luck: rnd(), nu: 5, nv: 9 }); }
      if (!bud) for (let j = 0; j < 5; j++) m.petal({ az: a0 + j * 1.3, long_: near(.62, .8), wide: .018, rise: [1.36, 1.15], from: .02, luck: rnd(), kind: 1, nu: 2, nv: 4 });
      m.aim(from, d, o, size);
    }
    return m;
  };
  // a crowd of small leaves, thick below and thin where it meets the light
  const SHRUB = (seed, { many = 420, long_ = .17, wide = .2, up = .5, tall = .62 } = {}) => {
    const m = mould(), [rnd, near, bell] = dice(seed), a = rnd() * 9;
    for (let i = 0; i < many; i++) {
      const x = bell() * 1.9, roof = tall * sqrt(max(0, 1 - x * x * .8)) * (.78 + .22 * sin(x * 5 + a)) + .1 * rnd(), y = -.8 + (roof + .8) * pow(rnd(), .62), z = near(-.45, .45), from = m.mark(), size = long_ * near(.6, 1.3);
      m.petal({ az: 0, long_: 1, wide, rise: [.3, near(-.2, .5)], cup: .3, belly: .5, from: 0, luck: rnd(), kind: 3, nu: 2, nv: 4 }); m.aim(from, [near(-1, 1), up + near(-.4, .8), near(-1, 1)], [x, y, z], size);
    }
    return m;
  };
  // stalks without flowers, grass, and bare twigs: x is where they come out of the ground
  const STALKS = (seed, { many = 46, wide = .011, lean = .16, fork = .5 } = {}) => {
    const m = mould(), [rnd, near] = dice(seed);
    const blade = (o, d, long_, w, bend_) => { const from = m.mark(); m.petal({ az: rnd() * TAU, long_: 1, wide: w / long_, rise: [1.5, 1.5 - bend_], cup: .2, belly: .3, sharp: .4, from: 0, luck: rnd(), kind: 3, nu: 2, nv: 7 }); m.aim(from, d, o, long_); };
    for (let i = 0; i < many; i++) { const x = near(-.85, .85), long_ = near(.7, 1.75) * (1 - .35 * x * x), d = unit([x * .25 + lean + near(-.22, .22), 1, near(-.3, .3)]), o = [x, -.86, near(-.3, .3)]; blade(o, d, long_, wide * near(.6, 1.4), near(0, .5)); if (rnd() < fork) { const t = near(.45, .8), p = o.map((v, j) => v + d[j] * long_ * t); blade(p, unit([d[0] + near(-.6, .6), 1, near(-.3, .3)]), long_ * near(.2, .4), wide * .7, .2); } }
    return m;
  };

  // on the page there are few lilies, pale, a little out of focus and lost in the haze, with air between them: a dense pink bush beside the cat is too much
  STAGES.cape = {
    film: true, sky: PRINTED, sun: [.52, .58, -.62], soft: .24, dusk: [.44, .5, .6],
    // it begins before sunrise, and nothing moves but the light: it comes over the sea, very slowly, and gets to one lily after another. They only lean toward it, by a hair
    arrive: `vec4 arrive(vec2 u, vec4 w) {
      if (young < .5) return vec4(0.); float c = sunlit(u); if (c < 0.) return vec4(0.);
      float an = (w.w < 5.5 ? .035 : .012) * sin(min(.8 * c, 3.1416)) * smoothstep(6.4, 4., spring.z - pace.z), h = 1.6 * w.z; return vec4(-sin(an) * h, (1. - cos(an)) * h, an, 0.); }`,
    blooms() {
      const L = linear, air = L('#dcd2e4'), sage = L('#2a3122'), lily = (seed, base, tip, o = {}) => ({ mould: () => UMBEL(seed, o), dye: [...L(base), ...L(tip), ...(o.gold ? L('#f3dca0') : sage), ...air], above: o.above == null ? .2 : o.above, blur: .016, fuzz: o.full ? .009 : .025, zoom: .8, much: o.much || [3.4, .4] }), leaf = (mould, tone, much) => ({ mould, dye: [...tone, ...tone, ...tone, ...air], above: .25, zoom: .8, blur: .02, fuzz: .022, much });
      return [
        lily(31, '#74305f', '#e0b2cf', { many: 9 }), lily(32, '#7c3664', '#e6bdd5', { many: 11, k: .47, tilt: [.12, .25] }), lily(33, '#6c2c5a', '#d8a6c6', { many: 7, shut: 2, tilt: [-.15, .1] }),
        lily(34, '#742e5e', '#dca4c8', { many: 5, k: .74, full: 1, tilt: [.05, .4], above: .24 }), lily(35, '#702c5c', '#d89fc4', { many: 4, k: .84, full: 1, tilt: [.1, .3] }), lily(36, '#783260', '#dca8c8', { many: 3, shut: 2, k: .8, full: 1, tilt: [-.12, .3] }),
        leaf(() => SHRUB(41, { many: 520, long_: .1, up: .9 }), L('#454a2c'), [2., .2]), leaf(() => SHRUB(42, { many: 460, long_: .15, wide: .09, up: 1.3 }), L('#474c2e'), [2., .2]), leaf(() => SHRUB(43, { many: 560, long_: .078, wide: .25 }), L('#494630'), [2., .2]), leaf(() => STALKS(51, { many: 150, wide: .008 }), L('#3c3f28'), [1.8, .22]), leaf(() => STALKS(52, { many: 90, wide: .008, lean: .3, fork: .8 }), L('#3f392c'), [1.8, .22]),
];
    },
    water: `
      // bay_: where the light begins, how far it takes to fill, how fast it burns at the very end, exposure   far_: the cape across the bay (middle, half its width, height), the low hills   near_: the hill on this side (from, to, height), the horizon   fall_: where the slope begins to drop, how high, how fast; where the ground closes
      uniform vec4 bay_, far_, near_, fall_, bushes_[4]; uniform vec3 dusk_;
      // a colour as the print will show it
      vec3 seen(vec3 s) { return -log(1. - .985 * pow(clamp(s / 255., 0., 1.), vec3(2.2))) / 1.12 / bay_.w; }
      float lump(vec2 u, vec2 c, vec2 r) { vec2 e = (u - c) / r; return exp(-dot(e, e)); }
      float leafy(vec2 u) { return .55 * noise(u * 26.) + .3 * noise(u * 61. + 7.) + .15 * noise(u * 130. + 3.); }
      // a rounded bush, as soft as everything behind the flowers: 1 inside
      float bush(vec2 u, vec2 c, vec2 r, float soft_, float leaf_) { vec2 e = (u - c) / r; return smoothstep(soft_, -soft_, length(e) - 1. + .1 * (leaf_ - .5)); }
      void main() {
        vec2 p = vec2(at.x * asp, 1. - at.y), u = framed(p); float came = sunlit(u), day = grown(came, 1.6);
        // the slope: bushes one before the other, almost black; what lies behind them need not be painted
        float leaf_ = leafy(u), all_ = 0.; for (int i = 0; i < 4; i++) all_ = max(all_, bush(u, bushes_[i].xy, bushes_[i].zw, .06, leaf_)); float drop_ = max(u.x - fall_.x, 0.);
        all_ = max(all_, smoothstep(-.02, .02, u.y - (fall_.y + fall_.z * pow(drop_, 1.08)) + .03 * (leaf_ - .5)) * smoothstep(fall_.x - .16, fall_.x - .1, u.x)); all_ = max(all_, smoothstep(-.05, .05, u.y - fall_.w + .05 * (leaf_ - .5) - .32 * max(drop_ - .11, 0.)));
        // l: how far toward the light, which is all to the right
        float l = (u.x - bay_.x) / bay_.y + bay_.z * smoothstep(dusk_.z - .34, dusk_.z, u.x), hz = near_.w + .022 * smoothstep(.55, 1.5, u.x) * (u.x - .4);
        vec3 c = mix(mix(vec3(186., 202., 217.), vec3(233., 241., 245.), smoothstep(-.05, .42, l)), vec3(255., 254., 251.), smoothstep(.35, .82, l)); c = mix(c, vec3(236., 242., 245.), .5 * smoothstep(-.12, .13, u.y) * smoothstep(.5, .0, l)); vec3 dim_ = mix(vec3(1.), vec3(.3, .345, .39), dusk_.x * smoothstep(dusk_.y, .1, length(p * (asp < .76 ? vec2(.55, 1.5) : vec2(1., 2.4))))); c *= dim_;      // away from the sun the sky is still night: the name is written there
        // the hills across the bay, one behind the other, each paler than the one before it
        float x = u.x, tops = .008 * (noise(vec2(x * 21., 3.)) - .5) + .004 * (noise(vec2(x * 60., 8.)) - .5);
        float e_ = (x - far_.x) / far_.y, end_ = far_.x + far_.y, h3 = .05 * smoothstep(end_ + .3, end_ - .02, x) * step(far_.x, x) + tops * .4 * smoothstep(end_ + .3, end_ + .14, x), h2 = max((far_.w + .008 * sin(x * 17. + 1.)) * smoothstep(end_, end_ - .16, x), far_.z * (1. + .06 * sin(e_ * 8. - .7)) * pow(max(1. - pow(abs(e_), 2.5), 0.), .62)) + tops * smoothstep(end_ + .004, end_ - .02, x), h1 = near_.z * smoothstep(near_.y, near_.x, x) + tops * smoothstep(near_.y, near_.y - .06, x);
        float up = hz - u.y; c = mix(c, vec3(238., 243., 246.), .6 * smoothstep(-.012, .014, h3 - up) * step(far_.x, x));
        c = mix(c, mix(vec3(58., 77., 98.), vec3(78., 101., 124.), smoothstep(.2, .85, l)) * mix(vec3(1.), dim_, .55) + 14. * dim_ * smoothstep(.2, 1., up / far_.z), smoothstep(-.006, .006, h2 - up)); c = mix(c, mix(vec3(20., 26., 36.), vec3(46., 58., 73.), smoothstep(near_.y * .45, near_.y, x)) * mix(vec3(1.), dim_, .5) + 12. * dim_ * smoothstep(.4, 1.1, up / near_.z), smoothstep(-.005, .005, h1 - up));
        // the sea
        float d = u.y - hz, sea = smoothstep(-.0035, .0035, d);
        if (d > -.01 && all_ < .995) {
          vec3 w = mix(mix(vec3(60., 78., 96.), vec3(106., 126., 141.), smoothstep(.0, .27, l)), vec3(140., 157., 170.), smoothstep(.2, .7, l)); w = mix(w, vec3(190., 202., 212.), smoothstep(.6, 1.12, l)); w = mix(w, vec3(238., 240., 244.), smoothstep(1.1, 1.55, l)); w *= mix(vec3(1.), vec3(.93, .945, .945), smoothstep(.05, .3, d));
          // it comes in at a slant: v grows toward the shore
          float dd = max(d, 0.), v_ = dd - .19 * dd * (min(u.x, 1.5) - .9) * 2.2 + .012 * (noise(vec2(u.x * 2.1, dd * 5.)) - .5), z = 1. / (v_ + .075), near_ = smoothstep(.02, .34, v_);
          float fine_ = noise(vec2(u.x * 3.1 + T * .02, z * 15. + T * .16)) * .6 + .4 * noise(vec2(u.x * 7.3 - T * .03, z * 31. + T * .23)), l2 = noise(vec2(u.x * 1.4 + 5., z * 7. + T * .1)); w *= 1. + (fine_ - .5) * mix(.07, .24, near_) + (l2 - .5) * .14 * near_;
          // swells that rise far out, darken on the side they turn to us, and break into froth
          vec2 q = vec2(u.x + .35 * v_, v_); float churn = noise(q * vec2(5., 13.) + vec2(T * .02, -T * .06)), lace = .5 * noise(q * vec2(13., 34.) + vec2(churn * 1.6, -T * .13)) + .3 * noise(q * vec2(34., 80.) - vec2(churn * 2., T * .2)) + .2 * noise(q * vec2(90., 190.)), froth = 0., dark = 0.;
          for (int i = 0; i < 6; i++) { float n = float(i), f = fract(T * .011 + n / 6. + .03 * sin(n * 5.)), at_ = .1 + .42 * pow(f, 1.2) + .03 * (noise(vec2(u.x * 2.1 + n * 7., T * .03)) - .5) + .009 * noise(vec2(u.x * 8., n)), e = v_ - at_, size = mix(.3, 1.25, f), on_ = smoothstep(0., .22, f) * smoothstep(1., .86, f) * smoothstep(.2, .5, noise(vec2(u.x * 1.5 + n * 3.1, n * 1.7)) + .12 * f); dark += on_ * (exp(-pow(e / (.017 * size), 2.)) * step(e, 0.) + exp(-pow(e / (.005 * size), 2.)) * step(0., e)); froth += smoothstep(.42, .7, f) * on_ * smoothstep(.001, .014, e) * exp(-max(e, 0.) / .1); }
          float shore = smoothstep(.2, .38, v_ + .07 * (churn - .5)); froth = clamp(froth, 0., 1.); w = mix(w, w * vec3(.6, .645, .665), clamp(dark, 0., 1.) * mix(.4, 1., near_)); w = mix(w, vec3(206., 212., 217.), shore * (.25 + .5 * smoothstep(.3, .75, lace))); w = mix(w, vec3(236., 239., 243.), froth * smoothstep(.22, .66, lace + .3 * froth) * .85);
          c = mix(c, w, sea);
        }
        c = seen(c);
        // too bright to look at, where the sun is
        c += vec3(1.6, 1.58, 1.5) * lump(u, vec2(bay_.x + bay_.y * 1.32, .02), vec2(.62, .13)) * smoothstep(.01, -.01, d) + vec3(.9) * lump(u, vec2(bay_.x + bay_.y * 1.62, .3), vec2(.24, .3)) * sea;
        float g_ = leafy(u * 1.3); vec3 earth = mix(vec3(9., 9., 7.), vec3(35., 33., 20.), .6 * lump(u, bushes_[3].xy - vec2(0., .18), vec2(.4, .14)) + lump(u, vec2(.02, .41), vec2(.2, .1)) + .55 * lump(u, vec2(.02, .75), vec2(.09, .06)) + .5 * lump(u, vec2(1.1, .82), vec2(.5, .1))) * (.62 + .9 * g_); vec3 land = seen(earth);
        c = mix(c, land, all_);
        c *= mix(vec3(.44, .5, .6), vec3(1.), day) * (1. + .3 * smoothstep(0., .9, came) * exp(-1.3 * max(came, 0.))); gl_FragColor = vec4(c * hdr, 1.);
      }`,
    // while the cat sleeps the sun goes down here too: it would be a grey wall otherwise
    grade: `c *= mix(vec3(1.), vec3(.09, .14, .24), night);`,
    scene(L) {
      const { asp, cx, cy, S, slim, frame } = L, [rnd, near, bell] = dice(377), k = frame ? 1 : slim ? S / .34 : min(1, max(.7, S / .34)), lay = frame ? [0, 0, 0, 1] : [cx - 1.088 * k, cy - .455 * k, 0, k], sparks = [], floats = [];
      // on the page the cat sits on the slope, before the cape: its place stays empty. Below 1 a thing would show through it
      const menu = asp < 1.2 ? .17 : .28, clear = (x, y) => { if (frame) return 9; const px = (lay[0] + x * k - cx) / S, py = (lay[1] + y * k - cy) / S; return min(hypot((px + .2) / .98, (py + .46) / .9), hypot((px - .14) / 1.1, (py - .55) / .84)); };
      // a flower head: where its middle is, how large, how far off in the haze
      const few = !frame, tufts = [], heads = [], head = (x, y, r, o = {}) => { [x, y] = move(x / 495, y / 495); const px = lay[0] + x * k, py = lay[1] + y * k; if (clear(x, y) > 1.06 && (frame || slim || px > menu + r * k * .8 || py < .24 || py > .7)) heads.push([x, y, r, o]); }; let move = (x, y) => [x, y]; const shift = (x0, y0, x1, y1, kx = 1, ky = 1) => { move = frame ? (x, y) => [x, y] : (x, y) => [x1 + (x - x0) * kx, y1 + (y - y0) * ky]; };
      const soft = few ? { blur: .032, tint: [.88, .97, 1.05] } : {}, back = (x, y, r = .046, o = {}) => head(x, y, r, { lit: .72, misty: few ? .3 : .18, ...soft, ...o }), side = (x, y, r = .05, o = {}) => head(x, y, r, { lit: .52, misty: few ? .2 : .06, ...soft, ...o }), front = (x, y, r = .07, o = {}) => head(x, y, r, { lit: .64, of: [3, 4, 5], ...(few ? { lit: .6, blur: .012, misty: .12, tint: [.9, 1., 1.05] } : {}), ...o });
      shift(.85, .45, max(.565, slim ? 0 : (.3 - lay[0]) / k), .46, .86, .95); for (const a of few ? [[300, 150, .034], [309, 168, .032], [262, 193, .036], [345, 176, .036], [364, 188, .042], [388, 172, .036], [352, 208, .04], [330, 226, .034], [381, 206, .038], [402, 196, .034], [421, 184, .034], [408, 222, .032]] : [[237, 143, .036], [241, 163, .034], [207, 187, .044], [192, 193, .036], [420, 160, .04], [400, 168, .038], [338, 181], [310, 186], [366, 190], [396, 187], [430, 190], [451, 179, .036], [318, 207], [347, 213], [377, 214], [407, 214], [437, 209], [301, 226, .04], [352, 236], [386, 234], [325, 233], [470, 214, .036], [500, 230, .036], [420, 250], [446, 243], [462, 232, .038]]) back(...a);
      if (!few) for (const a of [[490, 265], [525, 269, .036], [470, 284, .04], [508, 290, .036], [447, 262]]) back(a[0], a[1], a[2], { lit: .55, misty: .3 });
      if (!few) for (let i = 0; i < 16; i++) back(322 + 58 * bell() * 2 + 60 * rnd(), 200 + 34 * bell() * 2, near(.03, .044), { misty: .34, lit: .6 });
      shift(.38, .56, max(.43, slim ? 0 : (.29 - lay[0]) / k), .67, .84, .86); for (const a of few ? [[112, 262, .034], [140, 252, .042], [163, 262, .038], [152, 283, .034], [196, 276, .036]] : [[98, 270, .036], [125, 249], [151, 245], [176, 246], [196, 252], [144, 290, .044], [190, 276], [212, 281], [236, 287], [196, 304], [181, 325, .04], [217, 301], [241, 301, .044], [265, 266, .04], [285, 263, .034]]) side(...a);
      shift(0, 0, 0, 0); for (const a of frame ? [[300, 371, .06], [342, 351, .055], [289, 402, .055], [331, 387, .062], [362, 377, .065], [394, 354, .072], [407, 366, .06], [281, 418, .04], [456, 381, .036, { lit: .6 }]] : few ? [[258, 432, .05], [286, 412, .058], [312, 426, .06], [338, 408, .046], [300, 449, .046]] : [[242, 431, .058], [262, 402, .05], [292, 393, .066], [283, 428, .066], [318, 419, .07], [337, 392, .056], [352, 418, .06], [306, 452, .056], [338, 446, .05], [218, 449, .036, { lit: .55 }], [372, 446, .036, { lit: .55 }]]) front(...a);
      shift(1.2, .75, 1.5, .72, .62, .9); for (const a of few ? [[546, 362, .036], [574, 374, .042], [600, 368, .036], [641, 388, .04], [676, 398, .036]] : [[500, 364], [521, 376], [525, 335, .036], [546, 351, .04], [574, 371], [586, 391], [571, 356, .042], [630, 350, .044], [610, 376, .044], [641, 387], [660, 376, .04], [690, 411, .044], [684, 396, .036]]) side(...a);
      // where the window is taller than the picture the slope goes on, and more of them grow there: the middle of a bunch, on the page
      const bunch = (x, y, n, w, h, r) => { shift(0, 0, 0, 0); if (few) { n = n * .6 | 0; r *= .9; w *= 1.15; } if (!frame) for (let i = 0; i < n; i++) { const [a, b] = golden(i, n); front(495 * (x + a * w - lay[0]) / k, 495 * (y + b * h - lay[1]) / k, r * near(.8, 1.15)); } };
      if (slim) { bunch(asp * .9, .6, 7, .05, .024, .06); bunch(asp * .76, .855, 8, .085, .024, .06); } else if (asp < 1.2) bunch(asp * .82, .86, 9, .1, .04, .06);
      // grass and stalks under every group: none of them hangs in the dark
      if (few) { const groups = []; for (const [x, y, r] of heads) { const g = groups.find(g => g.some(([a, b]) => hypot(a - x, b - y) < .13)); if (g) g.push([x, y, r]); else groups.push([[x, y, r]]); } for (const g of groups) { const n = g.length, x = g.reduce((s, a) => s + a[0], 0) / n, y = Math.max(...g.map(a => a[1])), w = Math.max(...g.map(a => abs(a[0] - x))); for (const [dx, t, flip] of [[-.6, 10, 0], [.1, 9, 1], [.7, 9, 0]]) tufts.push([t, x + dx * w, y - .005, .11 + .3 * w, { lit: 1.15, misty: .05, flip }]); } }
      const put = (tile, x, y, size, o) => floats.push({ tile, x, y, size, luck: rnd(), alone: 1, sway: .5, ...o });
      // what grows between them, from the farthest to the nearest; a row is painted before the flowers that stand in front of it
      const green = [[9, .5, .43, .15, { lit: .6, misty: .06 }], [8, .27, .42, .16, { lit: .5 }], [8, .46, .46, .15, { lit: .5 }], [10, .56, .47, .14, { lit: .5 }], [9, .68, .5, .15, { lit: .5 }], [10, .84, .51, .16, { lit: .5, misty: .03 }], [9, .96, .57, .16, { lit: .5, misty: .06 }], [10, 1.05, .63, .14, { lit: .5, misty: .08 }], [9, 1.12, .69, .13, { lit: .5, misty: .08 }], [9, .72, .62, .17, { lit: .8 }], [6, .7, .6, .19, { lit: .8 }], [7, .88, .62, .2, { lit: .8 }], [9, .9, .68, .17, { lit: .8, flip: 1 }], [6, 1.02, .7, .17, { lit: .8, flip: 1 }], [8, .32, .52, .2, { lit: .5 }], [8, .1, .42, .16, { lit: .5 }], [9, 1.24, .77, .12, { lit: .5, misty: .08 }], [10, 1.38, .84, .11, { lit: .5, misty: .05 }], [7, .66, .95, .2, { lit: .55 }], [8, .9, .9, .2, { lit: .7 }], [6, 1.1, .92, .2, { lit: .75, flip: 1 }], [7, 1.32, .94, .18, { lit: .8 }], [10, .8, .9, .19, { lit: 1.1 }], [9, 1.02, .9, .18, { lit: 1.1, flip: 1 }], [8, .853, .86, .034, { lit: 1.5, tint: [1.5, 1.8, .5] }], [8, .625, .975, .04, { lit: 1., tint: [1.5, 1.8, .5] }]];
      const grown_ = [[9, .4, .46, .15, { lit: .6, misty: .06 }], [10, .52, .5, .15, { lit: .5, misty: .04 }], [9, .66, .52, .16, { lit: .5, misty: .04 }], [10, 1.4, .6, .14, { lit: .5, misty: .08 }], [9, 1.5, .67, .13, { lit: .5, misty: .08 }], [10, 1.58, .73, .12, { lit: .5, misty: .08 }], [8, .1, .42, .2, { lit: .5 }], [8, .3, .5, .18, { lit: .55 }], [6, .5, .62, .19, { lit: .75 }], [7, .66, .64, .2, { lit: .8 }], [6, 1.5, .78, .18, { lit: .8 }], [8, .3, .84, .22, { lit: .5 }], [7, .52, .97, .2, { lit: .7 }], [6, .76, 1., .2, { lit: .75, flip: 1 }], [8, 1.02, 1.02, .2, { lit: .7 }], [7, 1.26, 1., .2, { lit: .75 }], [6, 1.5, .98, .2, { lit: .8, flip: 1 }], [9, .84, .99, .17, { lit: 1. }], [10, 1.38, .95, .17, { lit: 1.1 }]];
      const all = [...(frame ? green : [...grown_, ...tufts]).map(g => [g[2] - .02, g]), ...heads.map(([x, y, r, o]) => { const size = r / .5 * near(.86, 1.2); return [y + .04, [(o.of || [0, 1, 2])[rnd() * 3 | 0], x, y + .036 / .1 * size, size, { flip: rnd() < .5 ? 1 : 0, tint: (t => [t * near(1., 1.06), t * near(.97, 1.06), t * near(.9, 1.02)])(near(.72, 1.14)), ...o }]]; })].sort((a, b) => a[0] - b[0]);
      for (const [, [t, x, y, z, o]] of all) put(t, x, y, z, o);
      const white = [1, 1, 1], spark = (x, y, size, lit, colour, o = {}) => sparks.push({ x, y, size, lit, colour, luck: rnd(), luck2: rnd(), wave: 1, lean: [near(-.5, .5), near(-.5, .5)], pace: near(.35, 1.2), disc: 0, ...o });
      // the sun on the sea
      const ground = frame ? x => .565 + .43 * pow(max(x - .84, 0), 1.08) : x => .5 + .72 * pow(max(x - 1.24, 0), 1.08), edge = frame ? 1.5 : (asp - lay[0]) / k;
      for (let i = 0; i < 2200; i++) { const x = edge - (frame ? .62 : .5) * pow(rnd(), 1.5), y = .3 + .52 * rnd(); if (y > ground(x) - .03 || clear(x, y) < 1.02) continue; const hot = pow(rnd(), 6); spark(x, y, near(.0014, .0028) * (.6 + y), (1 + 12 * hot) * (1 - .7 * (edge - x) / .6), white); }
      // wet leaves
      for (let i = 0; i < 420; i++) { const x = frame ? near(.6, 1.47) : near(.3, edge), y = .56 + (frame ? .42 : .6) * rnd(); if (y < ground(x) + .04 || clear(x, y) < 1.02) continue; const hot = pow(rnd(), 5); spark(x, y, near(.0012, .0026) + .0016 * hot, .1 + 1.1 * hot, white, { wave: .25 }); }
      return { lay, sparks, floats, mist: [.5, .46, .51], dawn: [1.6, .12, .7, 1.7],
        set: frame ? { bay_: [0, 1, 0, 1.2], far_: [.655, .206, .1, .06], near_: [.025, .265, .108, .137], fall_: [.84, .565, .43, .57], dusk_: [0, 1, 1.6], bushes_: [.1, .42, .17, .135, -.06, .66, .42, .33, .32, .57, .3, .215, .83, .78, .37, .315] }
          : { bay_: [-.12, 1.75, .8, 1.2], far_: [1.08, min(.4, edge - 1.2), .185, .07], near_: [.05, .6, .2, .27], fall_: [1.24, .5, .72, .56], dusk_: [slim ? 1.06 : 1, slim ? .7 : .95, edge], bushes_: [.08, .5, .3, .17, .3, .66, .34, .24, .66, .8, .4, .3, 1.1, .76, .42, .29] },
        glow: [[.13, .13, .13], [.12, .12, .12], [.11, .11, .112], [.08, .082, .086], [.05, .052, .056], [.024, .026, .03], [.01, .011, .013]], develop: [1.2, .85, .5, 0], shade: [.5, .7, 1, .0012], rich: 1.12 };
    }
  };
