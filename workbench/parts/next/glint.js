  // ---- water lilies on black water, with the sun breaking on it into stars ----
  // The light is all there is: a path of it comes down across the pond, and what stands beside the path takes some of it.
  const LILY = (seed, { rings, lean = [0, 0], stamens = 46 }) => {
    const m = mould(), [rnd, near] = dice(seed); let from = rnd() * TAU;
    for (const [ring, [count, long_, wide, r0, r1, o = {}]] of rings.entries()) { from += .5; for (let i = 0; i < count; i++) m.petal({ az: from + (i + near(-.14, .14)) / count * TAU, long_: long_ * near(.9, 1.07), wide: wide * near(.88, 1.1), rise: [r0 + near(-.12, .12), r1 + near(-.2, .2)], cup: .55, sharp: .82, belly: .6, turn: near(-.26, .26), wait: ring / max(1, rings.length - 1), luck: rnd(), ...o }); }
    for (let i = 0; i < stamens; i++) { const t = sqrt((i + .5) / stamens); m.petal({ az: i * 2.4, long_: near(.26, .4), wide: .026, rise: [.7 + .8 * (1 - t), 1.2], from: .02 + .1 * t, luck: rnd(), kind: 1, nu: 2, nv: 5 }); }
    return bent(m, lean);
  };
  const PAD = seed => { const m = mould(), [rnd, near] = dice(seed), a = rnd() * 9, b = rnd() * 9, up = near(.03, .09), from = near(-3, 3); m.sheet(72, 12, (u, s) => { const an = from + u * (PI - .13 * (1 - .4 * s)), r = s * (1 + .02 * sin(an * 5 + a) + .012 * sin(an * 11 + b)); return [r * cos(an), up * pow(s, 9) * (.6 + .5 * sin(an * 3 + a)) + .014 * sin(an * 4 + b) * s, r * sin(an)]; }, 2, rnd(), 1); return m; };
  // the whole flower leans: toward us, and to one side
  const bent = (m, [tx, tz]) => { m.aim(0, [-sin(tz), cos(tz) * cos(tx), cos(tz) * sin(tx)]); return m; };

  STAGES.glint = {
    film: true, sky: PRINTED, sun: [-.34, .72, -.62], soft: .2,
    blooms() {
      const L = linear, open = [[7, 1.04, .22, .16, .5], [6, .98, .2, .52, .8]], cup = [[6, 1, .22, .42, .86], [6, .96, .2, .8, 1.02], [3, .8, .16, 1.05, 1.25]], wide = [[8, 1.04, .2, .02, .3], [6, .96, .19, .34, .68]];
      const air = L('#8fb0e6'), gold = L('#ffe27a'), lily = (seed, rings, base, tip, o = {}) => ({ mould: LILY(seed, { rings, lean: o.lean }), dye: [...L(base), ...L(tip), ...gold, ...air], above: o.above || .56, opens: 3.2, blur: o.blur, zoom: .8, much: o.much || [8.5, .8] }), pad = (seed, base, tip) => ({ mould: PAD(seed), dye: [...L(base), ...L(tip), ...gold, ...air], above: .42, zoom: .8, much: [.5, .1] });
      return [lily(11, open, '#9a92dc', '#eef4ff', { lean: [.1, -.12] }), lily(12, cup, '#a68cd8', '#e8edff', { lean: [.16, .2] }), lily(13, wide, '#b9728e', '#f7d9d6', { lean: [.22, .1] }), lily(14, open, '#c79f8a', '#fff3e0', { lean: [.05, .14] }), lily(15, cup, '#a48fdc', '#e2dcff', { lean: [-.05, -.24] }), lily(16, wide, '#a9a6e8', '#eef0ff', { lean: [.3, -.2] }), pad(21, '#03170a', '#1c5a24'), pad(22, '#02140c', '#17502c'), pad(23, '#061a06', '#3a6a22')];
    },
    water: `
      uniform vec4 path_;
      float lump(vec2 u, vec2 c, vec2 r) { vec2 e = (u - c) / r; return exp(-dot(e, e)); }
      void main() {
        vec2 p = vec2(at.x * asp, 1. - at.y), u = framed(p), g = afloat(u); float came = sunlit(u), day = grown(came, 1.1), flash = 1. + 1.4 * fresh(came); vec2 s = slope(g, T) * wind(g, T) + touched(p);
        // black, with a breath of green where the light goes in
        vec3 c = vec3(.0005, .0011, .0013) + mix(.3, 1., day) * (vec3(.0014, .0055, .0056) * lump(u, vec2(.78, .5), vec2(.5, .42)) + vec3(.002, .0075, .0012) * lump(u, vec2(1.34, .62), vec2(.3, .4)));
        // the swell turns up now and then and shows a little sky: long threads of silk, all lying the same way
        float y_ = g.y * 25. + s.y * 1.7 + 1.6 * noise(vec2(u.x * 1.7, g.y * 2.) + 4.), l1 = noise(vec2(u.x * 2.3 + s.x * .22 + 3., y_)), l2 = noise(vec2(u.x * 4.6 - s.x * .3 + 9., y_ * 2.3 + 5.)), l3 = noise(vec2(u.x * 9., y_ * 5.));
        u.x += (1. - path_.w) * .3; float silk = smoothstep(.6, 1., l1 * .58 + l2 * .52) * (.55 + .75 * l3); u.x = 1.02 - (1.02 - u.x) / path_.z; float lies = lump(u, vec2(.42, .1), vec2(.36, .13)) + .55 * lump(u, vec2(.62, .37), vec2(.34, .12)) + .4 * lump(u, vec2(.12, .5), vec2(.2, .14)) + .3 * lump(u, vec2(.28, .63), vec2(.24, .03)) + .22 * lump(u, vec2(1., .2), vec2(.3, .1)) + .012;
        c += (vec3(.11, .2, .22) * mix(.45, 1., day) + vec3(.2, .13, .02) * day * lump(u, vec2(.68, .3), vec2(.2, .4))) * silk * lies * .85;
        // close to the sun the same threads burn
        float bar = smoothstep(.6, .92, noise(vec2(u.x * 4.6 + s.x * .24 + 1., g.y * 25. + s.y * 1.1 + T * .16))); c += vec3(8.5, 6.6, 3.1) * path_.w * day * flash * bar * lump(u, path_.xy, vec2(.055, .034));
        // where the wind roughens it, small dashes of light
        float dash = smoothstep(.62, .95, noise(vec2(u.x * 24. + s.x * .8, g.y * 90. + s.y * 1.6)) * .7 + .4 * noise(vec2(u.x * 62. - s.x, g.y * 190. + s.y * 2.4))), busy = lump(u, vec2(.63 + (u.y - .45) * 1.3, .455), vec2(.1, .07)) + .35 * lump(u, vec2(.16, .37), vec2(.08, .026)) + lump(u, vec2(.87, .28), vec2(.08, .02)) + .8 * lump(u, vec2(.57, .635), vec2(.08, .012)) + .7 * lump(u, vec2(1.2, .76), vec2(.06, .018)) + lump(u, vec2(.93, .875), vec2(.045, .014)) + .8 * lump(u, vec2(.64, .23), vec2(.04, .012)) + .3 * lump(u, vec2(1.03, .66), vec2(.12, .04)); c += mix(vec3(2.2, 1.7, 1.2), vec3(1.4, 1.9, 2.1), noise(u * 9.)) * dash * busy * path_.w * day * flash;
        gl_FragColor = vec4(c * hdr, 1.);
      }`,
    // the light falls off toward the edges, and the near water is black
    grade: `c *= mix(.2, 1., smoothstep(1.02, .3, length((u - (asp < 1. ? vec2(asp * .6, .36) : vec2(.72, .42))) / vec2(1.05, .78))));`,
    scene(L) {
      const { asp, cx, cy, S, slim, frame } = L, [rnd, near, bell] = dice(911), lay = frame ? [0, 0, 0, 1] : slim ? [0, 0, 0, 1] : [cx - S * 1.12 - 1.02, .035, 0, 1], sparks = [], tight = frame || slim ? 1 : min(1, max(.58, (cx - S * 1.12) / .66)), k = slim ? .74 : sqrt(tight);
      // on a phone the cat stands in the middle: the sun goes above it, and the flowers below, to the right of the menu
      const at = (x, y) => !slim ? [x > 1.02 ? x : 1.02 - (1.02 - x) * tight, y] : y < .42 ? [(x - .69) * .62 + asp * .97, y * .42 - .02] : [(x - .858) * .72 + asp * .76, .592 + (y - .505) * .6];
      // how near something comes to the cat, whose place stays empty: below 1 it would show through
      const clear = (x, y) => { if (frame) return 9; const px = (lay[0] + x * lay[3] - cx) / S, py = (lay[1] + y * lay[3] - cy) / S; return min(hypot((px + .2) / .98, (py + .46) / .9), hypot((px - .14) / 1.1, (py - .55) / .84)); };
      const warm = [1, .78, .42], white = [1, .96, .88], cool = [.62, .92, 1], rose = [1, .66, .78], green = [.7, 1, .72], mix_ = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
      const spark = (x, y, size, lit, colour, o = {}) => { [x, y] = at(x, y); const read_ = slim && y < .17 && x < asp * .76; if (clear(x, y) > .9 && !(read_ && o.disc === 2)) sparks.push({ x, y, size: size * k, lit: read_ ? lit * .1 : lit, colour, luck: rnd(), luck2: rnd(), wave: 1, lean: [near(-.5, .5), near(-.5, .5)], pace: near(.35, 1.2), disc: rnd() < .15 ? 1 : 0, ...o }); };
      // crowds of glints, where the wind roughens the water: x, y, how wide, how high, how they slant, how many, how bright, their colours
      const crowds = [[.15, .36, .075, .03, .1, 230, 1, [white, cool, warm]], [.215, .375, .03, .012, 0, 60, 2, [white, cool]], [.62, .45, .1, .034, .5, 300, 1.1, [warm, rose, white]], [.7, .53, .06, .02, .3, 160, 1.2, [warm, rose, white]], [.64, .23, .035, .012, 0, 60, 1.3, [white, green, cool]], [.86, .28, .075, .02, .1, 150, 1.4, [warm, green, white]], [.55, .632, .07, .013, .1, 90, 1.5, [warm, white]], [1.2, .76, .06, .022, .15, 120, 1.5, [rose, white, warm]], [1.02, .66, .08, .035, .2, 130, .7, [warm, rose, cool]], [.95, .22, .05, .02, 0, 40, .9, [warm, white]], [.93, .875, .05, .016, .1, 110, 1.2, [cool, white, green]], [.35, .3, .16, .06, .2, 110, .6, [warm, cool]], [.62, .42, .4, .27, .3, 330, .3, [warm, cool, white, rose]], [.12, .82, .12, .06, 0, 26, .5, [warm]]];
      for (const [x, y, w, h, an, n, lit, tones] of crowds) for (let i = 0; i < n * 2.6; i++) { const a = bell() * 2 * w, b = bell() * 2 * h, far = pow(rnd(), 7), hot = pow(rnd(), 6), tone = mix_(tones[rnd() * tones.length | 0], white, rnd() * .25); spark(x + a * cos(an) - b * sin(an), y + a * sin(an) + b, near(.001, .002) + .0042 * far + .0016 * hot, lit * (1.4 + 34 * hot), tone); }
      // a few large ones, out of focus, close to us
      for (let i = 0; i < 26; i++) spark(.62 + bell() * .8, .5 + bell() * .5, near(.004, .009), near(.05, .16), mix_(tonesOf(rnd, [warm, cool, rose]), white, .2), { wave: .4, disc: 1 });
      // the stars: the sun itself, whole, in a few places
      const star = (x, y, lit, size) => spark(x, y, size, lit, [1, .86, .64], { wave: 0, lean: [.45 + near(-.03, .03), 0], disc: 2, pace: near(.25, .6) });
      for (const [x, y, lit, size] of [[.673, .167, 1.5, .4], [.718, .351, 1.6, .36], [.561, .637, .8, .2], [.81, .29, .5, .12], [.64, .232, .3, .07], [.247, .206, .3, .06], [.91, .225, .3, .07], [.222, .376, .5, .07], [.692, .385, .45, .09], [.3, .3, .15, .05], [1.16, .755, .25, .05], [.392, .635, .2, .04], [.12, .33, .25, .1]]) star(x, y, lit, size);
      const floats = [], put = (tile, x, y, size, o = {}) => { [x, y] = at(x, y); if (clear(x, y) > (o.alone ? .95 : 1.12)) floats.push({ tile, x, y, size: size * k, luck: rnd(), ...o }); };
      const lilies = [[2, 1.178, .272, .068, { lit: .22, blur: .03 }], [4, 1.405, .29, .066, { lit: .11, blur: .05, tint: [.8, 1., 1.25] }], [5, 1.336, .43, .068, { lit: .2, blur: .02 }], [0, .752, .492, .07, { lit: .42, blur: .015 }], [0, .858, .505, .096, { lit: .6 }], [1, .878, .59, .088, { lit: .4, blur: .01 }], [4, .826, .612, .06, { lit: .16, blur: .05, flip: 1 }], [3, 1.086, .562, .088, { lit: .6 }], [2, .27, .475, .05, { lit: .12, blur: .06 }], [1, 1.035, .76, .06, { lit: .1, blur: .07, tint: [1.1, .85, 1.1] }]];
      const pads = [[6, 1.09, .325, .14, { lit: .55 }], [7, 1.17, .425, .17, { lit: .5, blur: .015 }], [8, 1.165, .6, .125, { lit: 2. }], [7, .95, .545, .11, { lit: .45 }], [6, 1.42, .72, .2, { lit: .5, blur: .04 }], [8, 1.3, .65, .13, { lit: .4, blur: .03 }], [6, .33, .35, .1, { lit: .3, blur: .04 }]];
      // on the page the far side of the pond goes on behind the cat
      if (!frame && !slim) { const R = asp - lay[0]; lilies.push([2, R - .2, .2, .072, { lit: .26, blur: .03 }], [4, R - .06, .33, .07, { lit: .2, blur: .03, tint: [.8, 1, 1.25] }], [5, R - .05, .9, .085, { lit: .3, blur: .02 }]); pads.push([6, R - .27, .25, .13, { lit: .6 }], [7, R - .06, .41, .15, { lit: .6, blur: .02 }], [8, R - .12, .95, .17, { lit: .7 }]); }
      // the rims of the leaves are wet
      for (const [, x, y, z, o] of pads) if (o.lit > .42) for (let i = 0; i < 30; i++) { const a = near(-2.9, .1), r = z * .8 * near(.95, 1.03); spark(x + r * cos(a), y + r * .42 * sin(a), near(.001, .0022), near(.6, 4) * o.lit, mix_(tonesOf(rnd, [green, white, warm]), white, .3), { wave: .7 }); }
      pads.sort((a, b) => a[2] - b[2]).forEach(([t, x, y, z, o]) => put(t, x, y, z, { alone: 1, sway: .5, ...o })); lilies.sort((a, b) => a[2] - b[2]).forEach(a => put(...a));
      return { lay, sparks, floats, set: { path_: [...at(.72, .07), tight, slim ? 0 : 1] },
        // the first star lights up, then the other, and from there the light comes down over the water
        dawn: [...at(.673, .167), 1.6, 2.3],
        rays: [[.45, .9, 4, [1, .985, .96]]],
        // how much of each width of glow, from the narrowest to the haze over everything; the wide ones are cool
        glow: [[.3, .27, .22], [.25, .215, .17], [.15, .145, .13], [.08, .095, .097], [.04, .072, .08], [.014, .04, .05], [.005, .022, .031]], develop: [1.35, .68, .5, .6], shade: [.2, .8, .9, .0008], rich: 1.35 };
    }
  };
  const tonesOf = (rnd, list) => list[rnd() * list.length | 0];
