  // ---- roses under the water, looking up: the wood comes through the surface in ripples, and the surface gives the roses back ----
  // Three things, from far to near: the wood and its light, torn into bands by the waves; the roses as the surface repeats them, upside down and torn by the same waves; the roses themselves, in dark water.
  // A rose that has been open for days, seen from the side and a little from above: a few broad petals, each a spoon. It leaves the heart lying down, stands up, and its lip rolls outward.
  // So the ones behind show us their inside, the ones in front their back, and between them there is a hollow. Seen from the front, the same petals make a wild flower, not a rose.
  // petals: where each points round the axis (in degrees, 90 is behind, -90 toward us), how long, half of its angle, and how steep it is at the root, at its middle and at its lip. From the outside in
  const ROSE = (seed, petals, { aim = [0, .8, 1], stamens = 40, heart = .24, spill = .5, rag = .06 } = {}) => {
    const m = mould(), [rnd, near] = dice(seed);
    for (const [deg, long_, half, a0, a1, a2, o = {}] of petals) {
      const az = -deg * PI / 180, ca = cos(az), sa = sin(az), from = o.from == null ? .05 : o.from, n = 30, line = [[from, 0, a0]], luck = rnd(), h = Array.from({ length: 6 }, () => rnd() * TAU), torn_ = o.rag == null ? rag : o.rag, wavy = o.wavy == null ? .055 : o.wavy, tip = o.tip || 0, ease = t => t * t * (3 - 2 * t);
      for (let i = 0; i < n * 1.3; i++) { const t = (i + .5) / n, a = t < .5 ? a0 + (a1 - a0) * ease(t / .5) : a1 + (a2 - a1) * ease(min(1, (t - .5) / .5)); line.push([line[i][0] + cos(a) / n * long_, line[i][1] + sin(a) / n * long_, a]); }
      const spine = q => { const f = min(line.length - 1.001, max(0, q * n)), i = f | 0, e = f - i; return [0, 1, 2].map(k => line[i][k] + (line[i + 1][k] - line[i][k]) * e); };
      m.sheet(26, 20, (u, s) => {
        const edge = 1 - .2 * pow(abs(u), 3.4) + tip * (1 - abs(u)) + torn_ * (sin(u * 2.4 + h[0]) + .6 * sin(u * 5.6 + h[1]) + .3 * sin(u * 12. + h[2])), [r, y, a] = spine(s * edge), lip = s * s * s, fold = long_ * (wavy * (.6 * s * sin(u * 2.6 + h[3]) + lip * (sin(u * 5.2 + h[4]) + .5 * sin(u * 10.5 + h[5] + s * 2.))) + .03 * sin(s * 5. + u * 3. + h[5]) * s), rr = r - sin(a) * fold, an = u * half * (1. - .1 * s), x = rr * sin(an), z = rr * cos(an);
        return [z * ca - x * sa, y + cos(a) * fold, z * sa + x * ca];
      }, 0, luck, o.deep ? 3 : 2, [-sa, 0, ca, .0002, ca * from, 0, sa * from, 0]);
    }
    for (let i = 0; i < stamens; i++) { const t = sqrt((i + .5) / stamens); m.petal({ az: i * 2.4 + near(-.5, .5), long_: near(.5, 1.15) * heart, wide: .02, rise: [1.45 - spill * 1.4 * t + near(-.3, .3), near(.3, 1.5)], from: .01 + .3 * t * heart, luck: rnd(), kind: 1, extra: 2, nu: 2, nv: 4 }); }
    m.aim(0, aim); return m;
  };
  // leaves of a rose, flat toward us: stalks with five or seven of them, each with a toothed edge. droop: they hang instead of standing
  const SPRAY = (seed, { stalks = 7, size = .3, wide = .34, spread = 1.3, droop = 0, room = .4 } = {}) => {
    const m = mould(), [rnd, near] = dice(seed);
    const leaf = (x, y, z, an, long_) => { const c = cos(an), q = sin(an), roll = near(-.5, .5), nod = near(-.5, .3), luck = rnd(); m.sheet(6, 14, (u, s) => { const w = wide * long_ * pow(sin(PI * min(.995, .04 + .96 * pow(s, .8))), .75) * (1. + .1 * ((s * 9) % 1 - .5) * abs(u)), a = u * w, b = s * long_; return [x + c * b - q * a, y + q * b + c * a, z + a * roll + b * nod + .12 * long_ * abs(u) - .1 * long_ * s * s]; }, 3, luck); };
    for (let i = 0; i < stalks; i++) { const an = (droop ? -PI / 2 : PI / 2) + near(-spread, spread), x = near(-room, room), y = near(-room, room * .5), z = near(-.4, .4), long_ = near(.4, .66); for (let k = 0; k < 5; k++) { const t = k === 4 ? 1 : .46 + .34 * (k >> 1), w = k === 4 ? 0 : k % 2 ? 1 : -1; leaf(x + cos(an) * long_ * t, y + sin(an) * long_ * t, z, an + w * near(.8, 1.2), size * near(.75, 1.1) * (k === 4 ? 1.25 : .85 + .15 * (k >> 1))); } }
    return m;
  };
  // a thin stem through some points
  const STEM = (seed, pts, r = .009) => { const m = mould(), at = bend(pts); m.sheet(5, 40, (u, s) => { const p = at(s), q = at(min(1, s + .01)), o = at(max(0, s - .01)), y = unit(q.map((v, i) => v - o[i])), x = unit(cross(y, [0, 0, 1])), z = cross(x, y), a = u * PI; return p.map((v, i) => v + (x[i] * cos(a) + z[i] * sin(a)) * r); }, 3, .5); return m; };

  // ---- the wood over the water, against the light: painted once, leaf upon leaf, from far to near ----
  // sun: where the leaves are thin. Near it they are lit from behind, pale and lost in haze; away from it they are dark, and only their tops catch some light
  const shown = c => c.map(v => -Math.log(1 - .985 * pow(min(max(v, 0), 254) / 255, 2.2)) / 1.12 / 1.2);      // the light that the print will show as this colour
  const GROVE = ([x0, y0, x1], [bx, by], bare) => {
    const out = [], [rnd, near, bell] = dice(4177), { exp } = Math, mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), sq = v => v * v, tall = max(1, (y0 - .04) / -.1), high = y => y < 0 ? y * tall : y;      // what is above the picture is stretched up to there
    const dab = (x, y, long_, wide, an, c, much = .9, soft = .25, kind = 1) => out.push([x, y, long_, wide, an, much, soft, kind, ...shown(c)]);
    const glow = (x, y) => exp(-sq((x - bx) / .3) - sq((y - by) / .26)), open = (x, y) => exp(-sq((x - bx + .01) / .085) - sq((y - by + .015) / .062)) + .8 * exp(-sq((x - bx - .13) / .03) - sq((y - by - .1) / .034)) * bare;
    // a leaf: how much of the light it gets, from 0 to 1
    const leaf = (x, y, size, lit, much = .85, an = near(-1.3, 1.3), slim = near(.36, .56)) => { const g = glow(x, y), far = x > bx + .2 ? .62 : 1, c = mix3(mix3([33, 40, 33], [86, 100, 76], min(1, lit * 1.6)), [170, 180, 144], sq(max(0, lit * 1.5 - .5))); dab(x, y, size, size * slim, an, mix3(c.map(v => v * far), [142, 176, 142], .5 * g), much, .3); };
    // a bough of leaves: the ones on top are in the light
    const mass = (x, y, r, n, size, lit, o = {}) => { y = high(y); if (o.body) dab(x, y + r * .3, r * 2.1, r * 1.5, near(-.4, .4), mix3([45, 53, 42], [110, 130, 102], .8 * glow(x, y)), o.body, 0, 0); for (let i = 0; i < n; i++) { const a = bell() * 1.7, b = bell() * 1.15, px = x + a * r, py = y + b * r; if (rnd() < open(px, py) * 1.02) continue; const top = .5 - b * .75 + .2 * a * (px < bx ? 1 : -1); leaf(px, py, size * near(.6, 1.3), min(1, max(0, lit * (.25 + 1.1 * top) * near(.5, 1.5))), o.much); } };
    // a trunk through some points, thinner as it climbs, with its light side toward the sun
    const trunk = (pts, w0, w1, c, much = .9) => { const at = bend(pts.map(([x, y]) => [x, high(y), 0])), n = 46 + 20 * tall | 0; for (let i = 0; i < n; i++) { const t = (i + .5) / n, p = at(t), q = at(min(1, t + .03)), an = Math.atan2(q[1] - p[1], q[0] - p[0]), w = w0 + (w1 - w0) * t, g = glow(p[0], p[1]), tone = mix3(c, [128, 152, 138], .5 * g); dab(p[0], p[1], .022, w, an, tone, much, .5, 2); dab(p[0] + w * .5 * (p[0] < bx ? 1 : -1), p[1], .02, w * .3, an, mix3(tone, [150, 164, 140], .5), .3, .8, 2); } };
    // far away: a pale crowd, hardly more than a haze; thicker under the light
    for (let i = 0; i < 60; i++) mass(bx + near(-.6, .5), near(-.06, .4), near(.03, .07), 20, .0062, near(.5, .9), { much: .4 }); for (let i = 0; i < 64; i++) mass(bx + near(-.22, .24), near(.1, .4), near(.02, .05), 24, .0056, near(.45, 1.), { much: .5 });
    // the trunks that are deeper in, and boughs
    trunk([[bx + .085, .5], [bx + .093, .24], [bx + .1, .06], [bx + .112, -.1]], .0145, .012, [46, 60, 58], .9); trunk([[bx - .36, .4], [bx - .365, .14], [bx - .34, -.1]], .017, .013, [30, 38, 33], .9);
    trunk([[bx - .62, .42], [bx - .6, .1], [bx - .63, -.1]], .015, .012, [32, 42, 34], .8); trunk([[bx + .36, .4], [bx + .345, .12], [bx + .37, -.1]], .013, .01, [28, 36, 34], .8); trunk([[bx + .66, .42], [bx + .65, .1], [bx + .68, -.1]], .02, .017, [20, 25, 24], .9);
    for (const [x, y, x2, y2, w] of [[.098, .16, .25, -.04, .005], [-.12, .15, .02, -.05, .0055], [-.09, .07, -.2, -.05, .004], [.095, .09, .02, -.03, .0035], [-.36, .16, -.24, -.04, .005], [-.37, .1, -.5, -.06, .005], [.105, .02, .17, -.08, .003], [-.05, .03, .06, -.07, .0025]]) trunk([[bx + x, y], [bx + (x + x2) / 2 + near(-.012, .012), (y + y2) / 2 - .012], [bx + x2, y2]], w, w * .4, [44, 57, 52], .8);
    // the crowns, up to the edge of the sky, and a few leaves of them against it
    for (let i = 0; i < 60 + 26 * tall; i++) mass(near(x0 - .02, bx - .1), near(-.1, .22), near(.025, .055), 44, .0068, near(.12, .66), { body: .5 }); for (let i = 0; i < 26 + 22 * tall; i++) mass(bx + near(-.2, .24), near(-.1, .03) + (rnd() < .3 ? near(.08, .2) : 0), near(.02, .045), 26, .0062, near(.15, .6));
    for (let i = 0; i < 150; i++) { const x = bx + near(-.13, .13), y = near(-.05, .13); leaf(x, y, near(.004, .008), near(.1, .5), .75); }
    // one trunk stands before all that, leaning into the light
    trunk([[bx - .215, .56], [bx - .175, .3], [bx - .125, .12], [bx - .078, -.1]], .0215, .0145, [40, 51, 48], .95);
    // to the right of the light they hang, in threads
    for (let i = 0; i < 230; i++) { const x = near(bx + .12, x1 + .02), y = high(near(-.1, .1)), long_ = near(.06, .24), n = 9 + long_ * 40 | 0, lit = near(.03, .42); for (let j = 0; j < n; j++) { const px = x + .012 * sin(j * .5 + i) + near(-.004, .004), py = y + long_ * j / n; if (rnd() < open(px, py)) continue; leaf(px, py, .0082, lit * near(.4, 1.5), .6, 1.57 + near(-.5, .5), .3); } }
    // the bushes of the bank, on the left, where the sun falls; and lower down, less and less of it
    for (let i = 0; i < 96; i++) { const y = pow(rnd(), .8) * .42 + .05; mass(near(x0 - .02, bx - .16), y, near(.025, .05), 44, .008, near(.24, .84) * (1 - 1.4 * max(0, y - .2)), { body: .55 }); }
    for (let i = 0; i < 40; i++) { const x = near(bx - .2, x1), y = near(.22, .5); mass(x, y, near(.03, .06), 26, .008, near(.08, .5) * (x > bx + .25 ? .5 : 1)); }
    // a few near ones, that shine
    for (let i = 0; i < 150; i++) { const x = near(x0, bx - .17), y = near(.0, .4); leaf(x, y, near(.006, .0125), near(.7, 1.02), .75); }
    return out;
  };

  // when a rose touches the water; and how deep it is t seconds later, if its place is `deep` under the surface: the water takes its speed away at once, it sinks past its place, and comes back slowly.
  // Those with a luck below 0 were there before we came
  const FALL = `float falls(float luck) { return luck < 0. ? -40. : 1.9 + 2.6 * luck; } float sunk(float t, float deep) { return deep * (1. - exp(-2. * t)) + .13 * (exp(-.75 * t) - exp(-2. * t)); } float sinks(float t, float deep) { return 2. * deep * exp(-2. * t) + .13 * (2. * exp(-2. * t) - .75 * exp(-.75 * t)); }`;

  STAGES.mirror = {
    film: true, sky: PRINTED, sun: [.3, .86, .12], soft: .4, low: 0,
    // it begins with the wood, the water and a few roses already in it. Then one large rose falls, and after it, each in its own time, two others.
    // We see it through the surface, blurred and broken by it, turning as it comes; the surface cuts it in two while it goes in; its petals are swept up, light plays on them, a few come off, and it drags a cloud of air down with it.
    // The water stops it, the air goes back up, small beads of it stay on the petals and leave one by one, the rings carry the whole wood away with them,
    // and the rose comes slowly up to its place, while the surface begins to give it back.
    // All of it has to be over 6.4 seconds after the edge has gone by (LAST in birth.js): from 5 on it is led back to rest
    // w.y: 0 a rose, 2 what the surface shows of it, and in both, how high in the picture it touches the water. w.x says when. Tiles 11 and 12 are loose petals: the whole part of their w.x is only luck, the rest is the rose's
    arrive: `${FALL}
    vec4 arrive(vec2 u, vec4 w) {
      if (w.w > 10.5) {
        float t0, t; vec4 h = fract(floor(w.x) * vec4(.618, .381, .733, .247) + .13); t0 = .05 + .55 * h.x; t = young < .5 ? -1. : spring.z - falls(fract(w.x)) - t0; if (t < 0. || t > 5.) return vec4(9., 0., 0., 0.);
        float deep = u.y + w.y, way = h.y > .5 ? 1. : -1., rock = 1.25 * t + h.z * 6.; slim_ = .35 + .65 * abs(cos(.75 * t + h.w * 3.)); falling = vec4(0., 0., .8 * exp(-.7 * t), smoothstep(0., .25, t) * smoothstep(5., 3., t) * smoothstep(6.3, 5., spring.z - pace.z));
        return vec4(way * (.03 + .07 * h.w) * (1. - exp(-1.3 * t)) + .022 * (sin(rock) - sin(h.z * 6.)), sunk(t0, deep) - deep - .05 * (1. - exp(-2.2 * t)) + .034 * t + .009 * cos(2. * rock), way * (.5 * t + .6 * sin(rock)) + h.x * 6., 0.);
      }
      if (young < .5 || w.w > 5.5 || w.x < 0.) return vec4(0.);
      bool back = w.y > 1.5; float at_ = back ? w.y - 2. : -w.y, t = spring.z - falls(w.x), side = fract(w.x * 7.3) - .5, last = smoothstep(6.3, 5., spring.z - pace.z);
      if (t < 0.) { float up = -t; if (back || up > 1.6) return vec4(9., 0., 0., 0.); float h = (.82 * up - .15 * up * up) / lay.w; falling = vec4(1., at_, 0., 1.); speed = (.82 - .3 * up) / lay.w; slim_ = 1. - .13 * pow(sin(min(up, 1.5) * 2.1), 2.); return vec4(side * .1 * up + .02 * sin(up * 3.6), at_ - u.y - h, side * (1.1 * up + .5) + .22 * sin(up * 3.), 0.); }
      float deep = abs(u.y - at_), off = (sunk(t, deep) - deep) * last; speed = sinks(t, deep) * last; falling = vec4(back ? 0. : step(t, .6), at_, back ? 0. : exp(-.5 * t) * smoothstep(0., .1, t) * last, 1.);
      return vec4(back ? 0. : side * .05 * exp(-1.1 * t) * sin(1.7 * t), back ? -off : off, (side * .5 * exp(-.9 * t) * cos(1.4 * t) + .1 * exp(-.6 * t) * sin(1.9 * t)) * last, 0.);
    }`,
    // what a fall sets free. The whole part of d.z says what it is:
    // 0 the air it took down: shed on the way, most of it at once, carried a little further by its own speed; then every bubble goes up, the large ones first, and is gone at the surface
    // 1 beads of air that stay on the petals, and leave them one by one   2 pollen, out of its heart   3 drops thrown up, seen through the surface   4 the small rings they make when they come back
    // own: the rose's luck, where it touches the water. For 1 and 2 luck.y is how deep its place is
    rise: `${FALL}
    vec4 rise(vec2 u, vec2 luck, vec2 own) {
      if (young < .5 || own.x < 0.) return vec4(0.); float t = spring.z - falls(own.x), what = floor(d.z), some = hash(u * 91.7), last = smoothstep(6.3, 5., spring.z - pace.z); if (t < 0.) return vec4(0.);
      if (what < .5) {
        float t0 = 1.15 * pow(luck.x, 1.5), s = t - t0; if (s < 0. || s > 3.4) return vec4(0.);
        float deep = u.y - own.y, y = own.y + sunk(t0, deep) + .08 * exp(-2. * t0) * (1. - exp(-5. * s)) - (.05 + 11. * b.z) * (s - (1. - exp(-3. * s)) / 3.); if (y < own.y) return vec4(0.);
        return vec4((luck.y - .5) * .07 * (1. - exp(-1.6 * s)) + min(b.z, .008) * .7 * sin(s * (6. + 5. * luck.y) + luck.x * 40.), y - u.y, last * smoothstep(0., .07, s) * smoothstep(3.4, 2.4, s) * smoothstep(own.y, own.y + .014, y), .75 + .35 * smoothstep(0., 2., s));
      }
      if (what < 1.5) {
        float free = .8 + 3.2 * luck.x * luck.x, s = max(t - free, 0.), y = u.y + sunk(min(t, free), luck.y) - luck.y - (.04 + 9. * b.z) * (s - (1. - exp(-3. * s)) / 3.); if (y < own.y || s > 2.2) return vec4(0.);
        return vec4(.006 * sin(s * 5. + some * 40.) * min(s * 2., 1.), y - u.y, last * smoothstep(.25, .7, t) * (.55 + .45 * sin(T * 2.3 + some * 60.)) * smoothstep(2.2, 1.2, s) * smoothstep(own.y, own.y + .02, y), 1. + .25 * min(s, 1.));
      }
      if (what < 2.5) {
        float t0 = .3 + 1.1 * luck.x, s = t - t0, an = some * 6.283; if (s < 0. || s > 3.2) return vec4(0.); float far_ = (.03 + .06 * fract(some * 17.)) * (1. - exp(-.7 * s));
        return vec4(cos(an) * far_ * 1.3 + .006 * sin(s * 1.7 + an), sin(an) * far_ - .012 * s + sunk(t, luck.y) - luck.y, last * smoothstep(0., .4, s) * smoothstep(3.2, 1.6, s) * (.7 + .3 * sin(T * 3. + some * 50.)), 1.);
      }
      if (what < 3.5) {
        float s = t - .05 * luck.x, v_ = .16 + .44 * luck.y * luck.y, high = v_ * s - .5 * s * s; if (s < 0. || high < 0.) return vec4(0.); return vec4((luck.x - .5) * .5 * s, -high, smoothstep(0., .05, s), 1.);
      }
      float s = t - .55 - .75 * luck.x; if (s < 0. || s > 1.3) return vec4(0.); return vec4(0., 0., smoothstep(0., .08, s) * pow(1. - s / 1.3, 1.6), .25 + .95 * sqrt(s / 1.3));
    }`,
    blooms() {
      const L = linear, air = L('#f3e6ec'), gold = L('#ffdf86'), rose = (seed, base, tip, fans, o = {}) => ({ mould: () => ROSE(seed, fans, o), dye: [...L(base), ...L(tip), ...(o.gold ? L(o.gold) : gold), ...air], above: .1, blur: .016, fuzz: .009, zoom: .66, much: o.much || [1.38, .3] }), leaf = (mould, tone, much, fuzz = .014) => ({ mould, dye: [...tone, ...tone, ...tone, ...air], above: .15, zoom: .8, blur: .012, fuzz, much });
      return [
        // wide open: two petals stand behind, a deep bowl, a long one folded down before it, and two that spread to the right
        rose(61, '#d9869a', '#f9d6e1', [[118, 1.16, .74, .5, 1.2, .5], [62, 1., .8, .5, 1.15, .4], [172, .98, .8, .3, .9, -.2], [4, 1.14, .8, .2, .65, -.5], [-44, 1.08, .8, .1, .5, -.9], [-104, 1.06, .95, 0, .5, -1.1], [-150, .9, .8, .1, .7, -.6], [96, .78, 1.05, .8, 1.45, 1., { from: .1 }], [170, .66, .95, .8, 1.4, .8, { from: .12, deep: 1 }], [14, .66, .95, .8, 1.4, .8, { from: .12, deep: 1 }], [84, .54, 1.2, 1., 1.5, 1.3, { from: .14, deep: 1 }], [-86, .7, 1.2, .5, 1.15, -.7, { from: .12 }]], { aim: [-.12, 1., .92], heart: .24, stamens: 46, spill: .7, gold: '#e6c79a' }),
        // tall and leaning: a crown of petals above, two long ones that hang
        rose(62, '#d67f95', '#f8d2de', [[96, 1.1, .8, .7, 1.35, .7], [40, 1.04, .8, .4, 1., 0], [150, .98, .8, .5, 1.1, .1], [-8, .98, .8, .2, .6, -.6], [-70, 1.16, .74, -.1, .2, -1.2], [-114, 1.22, .74, -.1, .2, -1.2], [-168, .92, .8, .2, .8, -.4], [110, .8, 1.05, .9, 1.5, 1.1, { from: .1 }], [20, .7, 1., .8, 1.4, .8, { from: .1, deep: 1 }], [180, .66, 1., .8, 1.4, .8, { from: .1, deep: 1 }], [-84, .78, 1.15, .4, 1., -.9, { from: .1 }]], { aim: [-.4, .95, .85], heart: .18, stamens: 26, gold: '#e2bd98' }),
        // one that looks at us, all heart
        rose(63, '#e9b7a4', '#f9e0e2', [[104, .98, .8, .4, .9, .1], [40, .96, .8, .35, .8, -.1], [-16, .98, .76, .2, .6, -.6], [-62, 1.06, .62, .1, .4, -.9], [-112, .98, .8, .1, .5, -.8], [172, 1.02, .85, .3, .7, -.4], [70, .74, 1.05, .6, 1.1, .4, { from: .1 }], [-60, .7, 1.05, .5, .9, -.2, { from: .1 }], [186, .72, 1.05, .5, 1., .1, { from: .1 }]], { aim: [.16, .42, 1], heart: .4, stamens: 120, spill: 1., gold: '#ecd08e' }),
        // one seen quite from the side: a cup, and three petals that have come down
        rose(64, '#e0a59a', '#f9e2e2', [[96, 1., .85, .7, 1.35, .9], [26, 1., .8, .6, 1.25, .5], [160, .94, .8, .6, 1.25, .6], [-34, 1.08, .8, .4, 1., -.3], [-92, 1.02, .85, .4, 1.1, 0], [-152, 1., .8, .4, 1., -.4], [4, 1.16, .66, 0, .2, -.9], [-124, 1.14, .7, 0, .1, -1.1], [-58, 1.06, .7, 0, .3, -1.1], [90, .7, 1.1, .9, 1.5, 1.2, { from: .1, deep: 1 }], [-88, .74, 1.15, .6, 1.3, .3, { from: .1 }]], { aim: [.46, .95, .5], heart: .14, stamens: 10, rag: .07 }),
        rose(65, '#d98498', '#f8d3de', [[70, .98, .8, .6, 1.2, .6], [128, .92, .8, .5, 1.1, .3], [10, 1.18, .66, .1, .5, -.5], [-60, .98, .8, 0, .3, -1.], [-120, 1.06, .8, 0, .3, -1.1], [176, .86, .8, .3, .8, -.3], [90, .62, 1.1, .9, 1.45, 1., { deep: 1 }], [-80, .68, 1.2, .5, 1., -.8]], { aim: [.36, .9, .8], heart: .2, stamens: 18, rag: .065 }),
        rose(66, '#e8c4b8', '#fbeeec', [[84, .8, .9, .6, 1.2, .5], [150, .7, .7, .3, .8, -.2], [22, .84, .7, .2, .6, -.6], [-70, 1.2, .5, -.3, -.2, -1.1], [-118, .84, .6, -.1, .2, -1.], [-40, .7, .9, .4, .8, -.6]], { aim: [.3, .85, .9], heart: .14, stamens: 8, rag: .06 }),
        leaf(() => SPRAY(71, { stalks: 14, size: .19, wide: .33, spread: 2.2, room: .72 }), L('#93a886'), [2.3, 1.7]), leaf(() => SPRAY(72, { stalks: 2, size: .56, wide: .46, spread: .7, droop: 1, room: .3 }), L('#7f976c'), [2.3, 1.3]),
        leaf(() => STEM(81, [[.5, 1.15, 0], [.46, .98, 0], [.3, .6, 0], [.02, -.1, 0], [-.15, -.9, 0]]), L('#a3aa78'), [3.4, 1.6]), leaf(() => STEM(82, [[-1.05, -.1, 0], [-.6, .18, 0], [-.1, .2, 0], [.4, .34, 0], [1.05, -.05, 0]], .007), L('#a3b070'), [3.8, 1.8]), leaf(() => STEM(83, [[.2, .7, 0], [-.2, .45, 0], [-.42, .1, 0], [-.4, -.35, 0]]), L('#a3aa78'), [3.4, 1.6]),
        // loose petals: one that shows its hollow, one that shows its back
        ...[[.42, [.2, .5, 1], '#dd8a9e'], [-.35, [-.3, .9, .5], '#e2a08f']].map(([bow, d, base]) => ({ ...rose(67, base, '#f9d9e2', []), mould: () => { const m = mould(); m.petal({ az: 0, long_: 1.3, wide: .52, rise: [bow + .3, bow - .5], cup: .42, sharp: .5, belly: .62, from: 0, luck: .4, extra: 2, turn: .25, nu: 12, nv: 16 }); m.aim(0, d, [-.6, 0, 0]); return m; } }))];
    },
    // how the waves carry what is seen in the surface: across, up or down, how much light they send on, and whether they show it at all.
    // They lie in rows, close together where the water begins, wider above; line_: where that is, how the rows bend
    torn: `uniform vec4 line_, burn_, hits_[8]; ${FALL}
      // hits_: where a rose went in, its luck, its size   calm_: where the cat is, and how large: the water is quieter there
      // the surface lies over us like a ceiling: near the line it is far away. The rings are round on it, so on the picture they are not
      uniform vec4 calm_; vec2 ceiling_(vec2 u) { return vec2(u.x - .8, 1.) / (max(line_.x - u.y, -.03) + .2); }
      // the slope of the rings, and how high they stand
      vec3 rings_(vec2 u) {
        vec3 s = vec3(0.); if (young < .5) return s;
        for (int i = 0; i < 8; i++) { if (hits_[i].w <= 0.) continue; float t = spring.z - falls(hits_[i].z); if (t < 0. || t > 5.) continue; vec2 d = (ceiling_(u) - ceiling_(hits_[i].xy)) * (line_.x - hits_[i].y + .2); float e = length(d) + 1e-4, f = e - .06 - .34 * t, back_ = .05 + .16 * t, w = (f > 0. ? exp(-f * f * 900.) : exp(-f * f / (back_ * back_))) * exp(-.72 * t) * min(t * 9., 1.) * min(5. - t, 1.) * hits_[i].w, turn_ = f * 118. / (1. + .55 * t) + 1.2; s += vec3(d / e * cos(turn_), sin(turn_)) * w; }
        vec2 c = (u - calm_.xy) / calm_.z; return s * (1. - .7 * exp(-pow(dot(c, c), 2.))) * smoothstep(6.3, 5., spring.z - pace.z);
      }
      float edge(float x) { return line_.x + .016 * sin(x * 7. + 1.) + .008 * sin(x * 23.); }
      float level(vec2 u) { return max(line_.x + line_.y * (u.x - line_.z) + .004 * sin(u.x * 9. + 2.) - u.y, 0.); }
      vec4 torn(vec2 u) {
        float up = edge(u.x) - u.y; if (up < -.03) return vec4(0., 0., 1., 1.); float came = sunlit(u), v = level(u), rows = 44. * v / (.7 * v + .3); rows += 1.3 * noise(vec2(u.x * .9, rows * .42)); float stir = 1. + (young < .5 ? 0. : 0.);
        float r1 = noise(vec2(u.x * 2.1 + T * .09, rows * 1.1 + T * .34)) - .5, r2 = noise(vec2(u.x * 5.4 - T * .11, rows * 2.6 - T * .5 + 7.)) - .5, r3 = noise(vec2(u.x * 14. + T * .1, rows * 5. + T * .4 + 3.)) - .5, low = smoothstep(.42, .06, up), amp = mix(.14, 1., low) * stir;
        float gap_ = low < .01 ? 1. : mix(1., smoothstep(.36, .56, .6 * noise(vec2(u.x * 7. + T * .06, rows * 1.9 - T * .3 + 21.)) + .4 * noise(vec2(u.x * 19. - T * .1, rows * 3.3 + T * .2))), .9 * low);
        vec3 shake = rings_(u); return vec4((r1 * .085 + r2 * .06 + r3 * .02) * amp + shake.x * .075, (r1 * .02 + r2 * .016 + r3 * .008) * amp + shake.y * .055, max(1. + .9 * shake.z + (1.5 * r2 + .9 * r1 + .8 * r3) * min(amp, 1.2) + .5 * low, .05), 1. - low + low * smoothstep(-.12, .1, r2 + .6 * r1 + .5 * r3 + .5 - .62 * low * low) * gap_);
      }`,
    back: `uniform vec4 burn_; vec3 seen(vec3 s) { return -log(1. - .985 * pow(clamp(s / 255., 0., 1.), vec3(2.2))) / 1.12 / 1.2; } float lump(vec2 u, vec2 c, vec2 r) { vec2 e = (u - c) / r; return exp(-dot(e, e)); }
      void main() {
        vec2 u = box_.xy + vec2(at.x, 1. - at.y) * (box_.zw - box_.xy), b = burn_.xy; float l = u.x - b.x, big = noise(u * 5. + 3.) * .6 + noise(u * 13.) * .4; vec3 c = mix(vec3(50., 60., 44.), vec3(142., 166., 128.), exp(-l * l * 8.) * smoothstep(.6, .05, u.y)); c = mix(c, vec3(30., 37., 36.), smoothstep(.16, .6, l)); c = mix(c * (.62 + .7 * big), vec3(26., 31., 26.), .8 * smoothstep(.2, .55, u.y)); vec3 k = seen(c);
        // the sky: burnt out, pale blue at its edges, and light in the air all round it
        k += vec3(2.1, 2.75, 3.) * lump(u, b + vec2(-.01, -.015), vec2(.095, .068)) + vec3(.22, .29, .23) * lump(u, b + vec2(-.02, .05), vec2(.22, .16)) + burn_.z * vec3(1.7, 2.1, 2.2) * (lump(u, b + vec2(.13, .1), vec2(.032, .036)) + lump(u, b + vec2(.2, -.06), vec2(.04, .036)) + .6 * lump(u, b + vec2(.4, .05), vec2(.04, .03)) + .7 * lump(u, b + vec2(.63, -.03), vec2(.03, .04)));
        gl_FragColor = vec4(k * hdr, 1.);
      }`,
    water: `
      vec3 seen(vec3 s) { return -log(1. - .985 * pow(clamp(s / 255., 0., 1.), vec3(2.2))) / 1.12 / 1.2; }
      float lump(vec2 u, vec2 c, vec2 r) { vec2 e = (u - c) / r; return exp(-dot(e, e)); }
      uniform sampler2D wood_; uniform vec4 box_;
      vec3 wood(vec2 u) { vec2 m = (u - box_.xy) / (box_.zw - box_.xy); return texture2D(wood_, vec2(m.x, 1. - m.y)).rgb / hdr; }
      void main() {
        vec2 p = vec2(at.x * asp, 1. - at.y), u = framed(p); float came = sunlit(u), day = grown(came, 1.6), up = edge(u.x) - u.y; vec3 c = vec3(0.);
        // under the water: brown, dim, never black
        float a = noise(u * 3. + T * .02), b_ = noise(u * vec2(5., 8.) + 4.); vec3 deep = seen(mix(vec3(15., 11., 13.), vec3(31., 28., 31.), smoothstep(-.1, .5, u.x)) * (.75 + .4 * a + .2 * b_)); if (up < .04) { float down_ = max(-up, 0.), bed_ = smoothstep(.45, .8, noise(u * vec2(7., 9.) + 2.) * .6 + noise(u * vec2(17., 21.) + 6.) * .4) * smoothstep(.05, .4, down_); deep += seen(vec3(64., 54., 47.)) * bed_ * .34 + seen(vec3(58., 66., 56.)) * smoothstep(.5, .85, noise(u * vec2(5., 8.) - 3.)) * .2 * smoothstep(.1, .35, down_); float ray_ = noise(vec2((u.x - burn_.x) / (down_ + .9) * 9. + T * .03, 4.)); deep += vec3(.0085, .0088, .0088) * (.35 + ray_) * exp(-down_ * 4.2);
          // where the surface breaks, light falls in
          if (young > .5) for (int i = 0; i < 8; i++) { if (hits_[i].w <= 0.) continue; float t = spring.z - falls(hits_[i].z); if (t < 0. || t > 5.) continue; vec2 q = u - hits_[i].xy + vec2(0., .2); float lean_ = q.x / max(q.y, .05); deep += vec3(.14, .185, .168) * hits_[i].w * (.25 + smoothstep(.3, .8, noise(vec2(lean_ * 11. + float(i) * 7., t * .7)))) * exp(-lean_ * lean_ * 7. - 2.4 * max(q.y - .2, 0.)) * (1. - exp(-7. * t)) * exp(-.95 * t) * min(5. - t, 1.) * smoothstep(6.3, 5., spring.z - pace.z); } }
        if (up > -.03) {
          vec4 w = torn(u + touched(p) * .01); vec2 q_ = u + w.xy; float smear_ = .0016 + .006 * smoothstep(.45, .1, up); vec3 far = (wood(q_) * 2. + wood(q_ + vec2(smear_, 0.)) + wood(q_ - vec2(smear_, 0.)) + wood(q_ + vec2(smear_ * 2.2, .001)) + wood(q_ - vec2(smear_ * 2.2, .001))) / 6. * 1.32; far += vec3(.045, .058, .052) * lump(u, burn_.xy + vec2(0., .1), vec2(.5, .3)); float low = smoothstep(.4, .06, up), rows_ = level(u) * mix(70., 118., low), row = floor(rows_), in_ = fract(rows_) - .5, x_ = u.x * mix(13., 19., hash(vec2(row, 3.))) + hash(vec2(row, 9.)) * 40. + T * .05 + .8 * in_, h_ = hash(vec2(floor(x_), row)), dash = smoothstep(.5, .1, abs(fract(x_) - .5 + .3 * (h_ - .5)) + .12) * smoothstep(.5, .12, abs(in_)) * (.55 + .45 * sin(T * (.5 + h_) + h_ * 40.)); dash *= step(mix(.35, .74, low), h_);
          // near the line the surface is seen almost from the side, and shows the dark below instead of the wood: dashes of one in the other
          float left_ = mix(1., .4, smoothstep(.1, 1., u.x)); far = mix(far * mix(1., min(w.z, 1.5), .7), deep * 1.1, clamp(low * (.5 + .55 * smoothstep(.6, .35, noise(u * vec2(5., 16.) + 3.)) + .2 * (1. - w.w)), 0., 1.) * smoothstep(.0, .12, u.y));
          far += seen(mix(vec3(96., 112., 78.), vec3(172., 180., 158.), h_ * h_)) * dash * (.35 + .65 * low) * left_ * smoothstep(-.02, .06, up) * smoothstep(.3, .44, u.y) * .9;
          // the rings: each one holds the light of the sky on one side and the dark of the water on the other
          if (young > .5) { vec3 s_ = rings_(u); float near_ = .3 + .7 * exp(-length(u - burn_.xy) * 2.2); float broken_ = .35 + 1.3 * smoothstep(.3, .75, noise(vec2(u.x * 26. + T * .8, u.y * 90. - T * 1.4))); far = mix(far, deep, clamp(-s_.z * 1.3, 0., .8)); far += vec3(.26, .34, .31) * near_ * broken_ * pow(max(s_.z, 0.), 1.7) * 2.1; for (int i = 0; i < 8; i++) { if (hits_[i].w <= 0.) continue; float t = spring.z - falls(hits_[i].z); if (t < 0. || t > 2.) continue; vec2 d = (ceiling_(u) - ceiling_(hits_[i].xy)) * (line_.x - hits_[i].y + .2); far += vec3(1., 1.2, 1.1) * hits_[i].w * mix(1., broken_, .5) * exp(-dot(d, d) * 300. / (1. + 5. * t)) * exp(-3.6 * t) * min(t * 14., 1.); } }
          far = mix(deep, far, smoothstep(-.03, .05, up)); c = far;
        } else c = deep;
        c *= mix(vec3(.2, .25, .3), vec3(1.), day) * (1. + .3 * smoothstep(0., .9, came) * exp(-1.3 * max(came, 0.))); gl_FragColor = vec4(c * hdr, 1.);
      }`,
    // while the cat sleeps the sun leaves the wood too
    grade: `c *= mix(vec3(1.), vec3(.095, .15, .265), night);`,
    scene(L) {
      const { asp, cx, cy, S, slim, frame } = L, [rnd, near, bell] = dice(551), k = frame ? 1 : slim ? S / .34 : min(1, max(.7, S / .34)), lay = frame ? [0, 0, 0, 1] : [cx - 1.088 * k, cy - .455 * k, 0, k], sparks = [], floats = [], P = 490;
      const clear = (x, y) => { if (frame) return 9; const px = (lay[0] + x * k - cx) / S, py = (lay[1] + y * k - cy) / S; return min(hypot((px + .2) / .98, (py + .46) / .9), hypot((px - .14) / 1.1, (py - .55) / .84)); };
      // a rose: which, where its middle is, how large
      const hits = [], put = (tile, x, y, r, o = {}) => { const size = r / (tile < 6 ? .594 : .72);      // the petals of the roses are long: they are painted smaller, so that none is cut by the edge of its tile
        floats.push({ tile, x, y, size, luck: rnd(), alone: 1, sway: .5, ...o }); };
      if (frame) {
        // the surface gives them back
        for (const [t, x, y, r, o] of [[1, 497, 130, .125, { lit: .86, tint: [1, .99, 1] }], [5, 212, 192, .08, { lit: .46, tint: [1, .84, .82] }], [0, 120, 252, .066, { lit: .85, tint: [1, 1.03, 1.04] }], [5, 380, 232, .07, { lit: .55, tint: [.94, .96, 1.04] }], [2, 610, 214, .1, { lit: .56, tint: [1, .97, .88] }], [3, 700, 205, .13, { lit: .56, tint: [1, .97, .92] }], [1, 12, 152, .06, { lit: .32, tint: [1, 1, 1.02] }], [5, 55, 60, .05, { lit: .34, tint: [1, .84, .7] }], [5, 345, 125, .04, { lit: .5, tint: [1, .86, .9] }], [3, 685, 66, .075, { lit: .4 }], [4, 305, 272, .06, { lit: .8 }], [5, 412, 296, .04, { lit: .6 }], [2, 560, 282, .085, { lit: .5, tint: [1, .98, .94] }]]) put(t, x / P, y / P, r, { above: 1, ...o });
        for (const [t, x, y, r, o] of [[6, 95, 455, .15, { lit: .5 }], [6, 205, 455, .11, { lit: .45, flip: 1 }], [7, 425, 455, .08, { lit: .3, tint: [.8, 1, 1.05] }], [8, 214, 345, .11, { lit: .5 }], [10, 385, 395, .11, { lit: .5 }], [9, 618, 312, .27, { lit: .55 }], [10, 300, 470, .09, { lit: .5 }]]) put(t, x / P, y / P, r, o);
        for (const [t, x, y, r, o] of [[4, 100, 343, .064], [0, 305, 299, .064, { lit: .9 }], [3, 172, 434, .1, { lit: .9 }], [5, 365, 445, .062], [1, 474, 262, .142], [5, 537, 319, .03, { lit: .7 }], [4, 412, 333, .034, { lit: .7 }], [2, 624, 329, .06, { lit: .6 }], [2, 706, 300, .1, { lit: .8 }], [0, 487, 416, .142], [2, 638, 415, .118, { lit: .85 }]]) put(t, x / P, y / P, r, o);
        for (const [t, x, y, r, o] of [[7, 625, 75, .1, { lit: .5 }], [7, 705, 98, .11, { lit: .45, flip: 1 }], [7, 603, 18, .05, { lit: .6 }]]) put(t, x / P, y / P, r, o);
      }
      // on the page: places are given as they are seen there, in window heights. Never behind the cat, nor behind a word
      let sun_ = [.68, .07];
      if (!frame) {
        const wide = asp > 1.2, line = lay[1] + .6 * k, left = cx - 1.06 * S, end = asp, at = (t, X, Y, r, o = {}) => { const x = (X - lay[0]) / k, y = (Y - lay[1]) / k; if (o.over || clear(x, y) > 1.02 + .55 * r / S) put(t, x, y, r / k, o); };
        // one rose, and the same given back by the surface: as far above the line as the rose is under it
        const pair = (t, X, Y, r, o = {}, back = {}) => { const luck = o.luck == null ? rnd() : o.luck, Yb = back.y == null ? 2 * line - Y : back.y, touch = (Y + Yb) / 2, ty = (touch - lay[1]) / k; enter(X, Y, touch, r, luck); at(t, X + (back.dx || 0), Yb, r * (back.k || .92), { above: 1, lit: .72 * (o.lit || 1), tint: [1, 1, 1.02], flip: o.flip, ...back, luck, touch: ty }); return () => at(t, X, Y, r, { ...o, luck, touch: ty }); };
        // one whose image in the surface is out of sight, or behind another
        const alone = (t, X, Y, r, o = {}) => { const luck = o.luck == null ? rnd() : o.luck, touch = min(line - (o.high || .04), Y - .1); enter(X, Y, touch, r, luck); return () => at(t, X, Y, r, { ...o, luck, touch: (touch - lay[1]) / k }); };
        sun_ = wide ? [(min(left - .1, .62) - lay[0]) / k, (.06 - lay[1]) / k] : slim ? [(asp * .9 - lay[0]) / k, (.03 - lay[1]) / k] : [(asp * .66 - lay[0]) / k, (.1 - lay[1]) / k];
        // a rose that falls: where it goes in, and all that this sets free
        const later = [], STILL = -.5, enter = (X, Y, touch, r, luck) => {
          if (luck < 0) return; const x = (X - lay[0]) / k, y = (Y - lay[1]) / k, ty = (touch - lay[1]) / k, big = r / k, much = min(1, .5 + big * 5), air = [.84, .97, .95], free = (what, n, f) => { for (let i = 0; i < n; i++) sparks.push({ luck: rnd(), luck2: rnd(), wave: 0, lean: [luck, ty], pace: what + .5, disc: 3, colour: air, ...f(i) }); }; hits.push([x, ty, luck, min(1, big / .1)]);
          free(0, 90 + 3400 * big | 0, () => { const b = pow(rnd(), 7), size = (.0012 + .0016 * rnd() + .0135 * b) * much; return { x: x + bell() * 1.5 * big, y: y + near(-1., .4) * big, size, lit: near(.35, 1.1) * (1 - .4 * b), disc: 3 + min(1, max(0, (size - .0026) / .0022)) }; });
          free(1, 20 + 560 * big | 0, () => { const an = rnd() * TAU, e = sqrt(rnd()) * .86 * big, b = pow(rnd(), 4), size = .0013 + .0012 * rnd() + .0034 * b; return { x: x + cos(an) * e, y: y + sin(an) * e * .9, size, lit: near(.45, 1.), luck2: y - ty, disc: 3 + .9 * b }; });
          free(2, 8 + 160 * big | 0, () => ({ x: x + bell() * .1 * big, y: y + near(-.05, .15) * big, size: near(.0013, .0028), lit: near(.35, .8), luck2: y - ty, colour: [1, .8, .46] }));
          free(3, 10 + 380 * big | 0, () => { const b = pow(rnd(), 4); return { x: x + bell() * 1.3 * big, y: ty, size: near(.0013, .0028) * much + .004 * b, lit: near(.5, 1.1) * (1 - .4 * b), disc: 3 + .9 * b }; });
          free(4, 3 + 50 * big | 0, () => ({ x: x + bell() * 1.6 * big, y: ty + near(-.045, .02), size: near(.012, .03) * much, lit: near(.12, .3), disc: 5 }));
          for (let i = 0, n = 2 + 34 * big | 0; i < n; i++) floats.push({ tile: 11 + i % 2, x: x + bell() * .7 * big, y: y + near(-.3, .5) * big, size: near(.42, .66) * big, luck: 1 + i + 7 * hits.length + luck, alone: 1, sway: .5, touch: ty, lit: near(.7, .92), flip: rnd() < .5 ? 1 : 0 });
        };
        // Everything is where it is in the picture that this comes from, at the same height, in the same order, each with its own image over it. The picture is only opened, to let the cat in:
        // what stands left of `mid` (small roses, one low, and the column: an image, a tall rose, a large one under it) stays left of the cat, and what is at the right edge stays there. X and Y take a point of the picture, in its own points
        const Y = y => lay[1] + y / P * k, right = x => end - (735 - x) / P * .46 * k;
        if (wide) {
          // the words of the menu end at .29. x goes from there, 0, to the column, 1
          const from = .3, to = left - .128, X = x => from + x * (to - from), z = min(.95, .56 + .42 * (to - from + .07) / .776) / P * k, R = r => r * P * z;
          // the surface gives back the ones that were there before
          for (const [t, x, y, r, o] of [[2, X(0.27), 192, .074, { lit: .46, tint: [1, .88, .86] }], [0, X(0.14), 250, .062, { lit: .74, tint: [1, 1.03, 1.04] }], [0, X(0.62), 128, .03, { lit: .34, tint: [1, .92, .95] }], [4, X(0.5), 268, .05, { lit: .7 }], [3, right(690), 66, .07, { lit: .42, over: 1 }]]) at(t, x, Y(y), R(r), { above: 1, luck: STILL, touch: .5, ...o });
          at(6, X(0.04), Y(462), R(.15), { lit: .5 }); at(6, X(0.32), Y(462), R(.115), { lit: .46, flip: 1 }); at(7, X(0.8), Y(462), R(.085), { lit: .32, tint: [.8, 1, 1.05] }); at(6, right(640), Y(476), R(.12), { lit: .4 });
          at(8, X(0.24), Y(345), R(.105), { lit: .4 }); at(10, X(0.72), Y(395), R(.1), { lit: .4 }); at(10, X(0.5), Y(466), R(.085), { lit: .4, flip: 1 });
          later.push(alone(4, X(0.13), Y(343), R(.062), { lit: .92, luck: STILL }), alone(0, X(0.5), Y(299), R(.062), { lit: .88, luck: STILL }), alone(4, X(0.78), Y(333), R(.03), { lit: .7, luck: STILL }),
            pair(2, right(708), Y(300), R(.1), { lit: .84, luck: .4 }, { y: Y(207), dx: -.01, k: 1.15, tint: [1, .97, .92], lit: .54 }),
            alone(3, X(0.12), Y(434), R(.1), { lit: .9, luck: STILL }), alone(5, X(0.55), Y(445), R(.06), { lit: .9, luck: STILL }),
            pair(1, X(1.0), Y(262), R(.142), { lit: .97, luck: .72 }, { y: Y(134), dx: .012, k: .88, lit: .8, tint: [1, .99, 1], over: 1 }),
            alone(0, X(1.02), Y(416), R(.146), { lit: .98, luck: .1, high: .15 }), alone(2, right(655), Y(415), R(.115), { lit: .86, luck: STILL }));
        } else if (slim) {
          // a phone: the menu takes the lower half, and every line of it has words almost to the edge. The column stands at the right, and the others keep to the gaps
          later.push(pair(1, asp * .95, line + .15, .052, { lit: .94, luck: .12 }, { y: line - .06, k: .95, lit: .55 }), pair(5, asp * .06, line + .05, .024, { lit: .8, luck: STILL }));
          at(6, asp * .86, .985, .09, { lit: .4 }); at(6, asp * .56, 1., .07, { lit: .38, flip: 1 });
          later.push(alone(5, asp * .985, .775, .024, { lit: .75, luck: STILL }), alone(0, asp * .85, .9, .064, { lit: .95, luck: .5, high: .1 }), alone(2, asp * .6, .957, .038, { lit: .78, luck: STILL }));
        } else {
          // upright: the cat is higher up, and what is low in the picture has all the water under it
          const c = left - .086, low = y => line + (y / P - .6) * 1.16;
          at(3, end - .085, .1, .05, { above: 1, lit: .4, luck: STILL, touch: .5 });
          at(6, .1, .985, .12, { lit: .44 }); at(6, .4, .99, .1, { lit: .4, flip: 1 }); at(6, end - .12, .99, .12, { lit: .4 }); at(8, .2, .8, .07, { lit: .38 }); at(10, .345, .9, .06, { lit: .36 });
          later.push(alone(4, .088, low(374), .04, { lit: .9, luck: STILL }), pair(2, end - .015, low(318), .064, { lit: .84, luck: .4 }, { y: line - .085, k: 1.1, tint: [1, .97, .92], lit: .5 }), alone(3, .135, low(436), .066, { lit: .88, luck: STILL }), alone(5, .455, low(448), .034, { lit: .84, luck: STILL }),
            pair(1, c, line - .012, .082, { lit: .96, luck: .72 }, { y: line - .19, dx: .012, k: .9, lit: .78, over: 1 }), alone(0, c + .02, low(410), .096, { lit: .97, luck: .1, high: .15 }), alone(2, end - .13, low(420), .078, { lit: .86, luck: STILL }));
        }
        for (const f of later) f();
      }
      const box = frame ? [-.02, -.02, 1.52, .66] : [-lay[0] / k - .03, -lay[1] / k - .03, (asp - lay[0]) / k + .03, .66];
      return { lay, sparks, floats, asp, paint: { box, dabs: GROVE(box, sun_, frame ? 1 : 0) }, mist: [.3, .28, .29], dawn: [...sun_, .1, .5], set: { line_: [.6, .03, .5, 0], burn_: [...sun_, frame ? 1 : 0, 0], hits_: Array.from({ length: 8 }, (_, i) => hits[i] || [0, 0, 0, 0]).flat(), calm_: [(cx - lay[0]) / k, (cy - lay[1]) / k, S / k, 0] },
        glow: [[.13, .13, .13], [.12, .12, .12], [.11, .11, .11], [.075, .075, .076], [.042, .042, .043], [.018, .018, .019], [.007, .0068, .007]], develop: [1.16, .8, .5, 0], shade: [1.05, .92, 1, .0055], rich: 1.1 };
    }
  };
