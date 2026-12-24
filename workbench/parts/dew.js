  // ---- a wild garden at night, just after the rain: peonies in one shaft of light, and every blade of grass hung with drops ----
  STAGES.dew = {
    size: STAGES.opal.size, tile: true, bake: STAGES.opal.bake, fine: SMOKE, vert: CLOTH.vert,
    frag: CLOTH.frag(`const vec3 STEM = vec3(.3, .4, .22);
      vec3 ground(vec2 p, float calm) {        // the dark, the light that comes down into it, and the breath of the undergrowth
        vec2 u = vec2(p.x / lay.z, p.y * 1.32); float fall_ = exp(-pow((u.x - .56 + .2 * u.y) / (.2 + .3 * u.y), 2.)) * exp(-u.y * 1.7), smoke_ = texture2D(fine, vec2(u.x * .5, u.y) * .55 + vec2(T * .0011, -T * .0006)).a, near_ = exp(-pow((u.x - .36) / .42, 2.) - pow((u.y - .52) / .4, 2.));
        vec3 c = vec3(.0035, .0045, .011) + vec3(.085, .12, .24) * fall_ * (.5 + .9 * smoke_) + mix(vec3(.05, .058, .036), vec3(.085, .055, .045), smoke_) * near_ * (.25 + 1.2 * smoke_ * smoke_); return c * (1. - .55 * calm);
      }`, `vec3 veil(vec3 c, vec2 p) { vec2 u = vec2(p.x / lay.z, p.y * 1.32); float far_ = exp(-pow((u.x - .5 - .22 * (u.y - .4)) / .46, 2.) - pow((u.y - .42) / .42, 2.)); return c * (.3 + .95 * far_); }`),
    uniforms: ({ asp, cx, S, slim }) => ({ stir: [1, 0, 0], sun: [-.42, -.0, .9].map((v, i) => [-.38, .62, .68][i]), lay: [0, 0, slim ? asp * .98 : min(.76, (cx - S * 1.1) / 1.08), 0], dye: CLOTH.dyes([['#eadcff', '#9474f2'], ['#ff94d4', '#a02a86'], ['#a98cff', '#4a22b0'], ['#ffb9b2', '#a83c70'], ['#b4beff', '#4450d8'], ['#949c62', '#1e2616'], ['#d4e2ff', '#46607c'], ['#a8325e', '#3c0c30']]) }),
    sky: CLOTH.sky(.04, .95, 1.2),
    plant(add, L) {
      const { asp, slim } = L, { lay: [, , w] } = STAGES.dew.uniforms(L), B = CLOTH.bench(add, L, 311), { rnd, near, flower, stem, leaf, blade, glint } = B, grow = (w / .72) ** .32, y_ = y => slim ? .4 + y * .6 : y, at = (x, y) => [x / 490 * w, y_(y / 490)], r = v => v / 490 * grow;
      // the undergrowth: hair-thin grass thrown every way by the rain, small leaves, and further back a blur of both
      for (let i = 0; i < 520; i++) { const deep = rnd(), x = near(-.12, 1.12) * w, y = y_(near(.18, 1.08)), an = -PI / 2 + near(-.5, 1.35), len = near(.08, .34) * grow * (.6 + .6 * deep), droop = near(.02, .13) * grow; blade(x, y, x + cos(an) * len, y + sin(an) * len + droop * .7, near(.0006, .0013) * (deep > .85 ? 1.5 : 1), [near(-.03, .03), -droop], { z: deep * .9, dew: near(.04, .4), dye: rnd() < .55 ? 5 : 6, blur: deep < .3 ? .7 : deep > .93 ? .5 : 0, lit: .25 + .75 * deep, n: 12 }); }
      for (let i = 0; i < 700; i++) { const deep = rnd(), x = near(-.08, 1.05) * w, y = y_(near(.22, 1.05)); leaf(x, y, near(.006, .02) * grow, near(.2, .5), near(-PI, PI), { z: deep * .9, dye: rnd() < .8 ? 5 : 7, turn: near(0, 1.2), blur: deep < .4 ? .8 : .1, lit: .3 + .8 * deep * rnd() }); }
      for (let i = 0; i < 150; i++) { const x = near(.02, .86), y = near(.2, .82), keep = Math.exp(-(((x - .36) / .3) ** 2) - ((y - .48) / .26) ** 2); if (rnd() > keep) continue; glint(x * w, y_(y), near(.008, .022) * grow, { z: .25, dye: rnd() < .7 ? 5 : 3, blur: 1, on: 1, lit: near(.1, .34), pace: near(.1, .4) }); }
      // the flowers, down the diagonal, from the one that takes the whole light to those already in the dark
      for (const [x, y, size, dye, lit, blur, tx, z] of [[95, 42, 30, 7, .8, .3, .6, .1], [258, 62, 22, 2, .55, .5, .7, .1], [390, 28, 27, 2, .85, .12, .5, .4], [235, 106, 27, 2, 1.05, .3, .6, .2], [160, 70, 43, 0, 1.45, 0, .5, .7], [118, 158, 22, 7, .6, .4, .6, .2], [305, 128, 16, 1, .8, .4, .7, .2], [378, 166, 14, 1, .8, .2, .7, .5], [228, 196, 36, 3, .9, .1, .5, .55], [262, 214, 38, 3, 1., 0, .6, .62], [352, 312, 22, 2, .8, .3, .7, .4], [232, 336, 28, 2, .85, .15, .7, .6], [410, 230, 60, 1, 1.2, 0, .5, .92], [492, 270, 55, 0, 1.4, 0, .55, .98], [312, 380, 12, 1, 1., 0, .7, .9], [568, 358, 52, 4, 1.9, 0, .45, 1.02], [378, 430, 48, 2, 1.5, 0, .4, 1.04], [612, 290, 28, 2, .62, .4, .7, .5], [660, 318, 28, 2, .55, .4, .6, .5], [548, 434, 40, 3, .75, .1, .7, 1.06], [610, 470, 34, 4, .5, .3, .7, 1.07]]) {
        const [X, Y] = at(x, y), tz = near(-.35, .35); flower('peony', X, Y, r(size) * .92, { dye, lit, blur, tx, tz, z, wait: .4 * rnd() }); if (size > 24) stem(X - near(.05, .16) * grow, Y + near(.18, .34) * grow, X, Y + r(size) * .1, .0016, [near(-.03, .03), near(-.02, .02)], z - .01, { blur, lit: lit * .8 });
      }
      { const [x0, y0] = at(390, 402), [x1, y1] = at(528, 372); stem(x0, y0, x1, y1, .0014, [0, -.008], 1.01, { lit: 1.4 }); }
      // drops: a dusting of them everywhere, a few that burn, and hooks of light where one runs along a stalk
      for (let i = 0; i < (slim ? 260 : 520); i++) { const x = near(-.06, 1.05), y = rnd() ** .8, keep = Math.exp(-(((x - .4 - .2 * (y - .4)) / .5) ** 2) - ((y - .45) / .5) ** 2); if (rnd() > keep) continue; const big = rnd() < .1; glint(x * w, y_(y), near(.0022, .006) * grow * (big ? 2.6 : 1), { dye: 6, on: 1, blur: rnd() < .3 ? .9 : .1, lit: big ? 1.1 : near(.4, 1.3), pace: near(.3, 1.4) }); }
      for (const [x, y, size] of [[34, 318, 17], [38, 356, 12], [300, 44, 14], [128, 182, 9], [190, 292, 13], [96, 212, 9], [350, 402, 15], [118, 318, 9], [272, 118, 10]]) { const [X, Y] = at(x, y); glint(X, Y, r(size), { kind: 2, way: near(-.6, 1.8), dye: 6, on: 1, lit: 1.5, pace: near(.3, .8) }); }
      B.done();
    }
  };
