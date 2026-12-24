  // ---- water lilies on black water, with the sun breaking on it into stars ----
  STAGES.glint = {
    size: STAGES.opal.size, tile: true, bake: STAGES.opal.bake, fine: SMOKE, vert: CLOTH.vert,
    frag: CLOTH.frag(`const vec3 STEM = vec3(.2, .34, .24);
      vec3 ground(vec2 p, float calm) {        // water seen at a slant: black, green where the light goes in, and silk where a ripple turns to it
        float z = 1. / (p.y + .42); vec2 g = vec2((p.x - lay.x) * z * .34, z * 1.15); vec3 w_ = skin(g * vec2(.42, 1.)), w2 = skin(g * vec2(.95, 2.3) + .37); float lean = clamp(w_.y * .8 + w2.y * .6, -1., 1.); vec2 e = (p - vec2(lay.x, lay.y)) / lay.z; float light = exp(-dot(e * vec2(1., 1.25), e * vec2(1., 1.25))), long_ = exp(-pow((e.x - .75 * e.y) / .55, 2.)) * exp(-abs(e.y) * .5);
        vec3 c = mix(vec3(.004, .011, .013), vec3(.012, .062, .056), light * .8 + .2 * w_.x); c += vec3(.05, .12, .13) * smoothstep(-.2, .9, lean) * (.12 + .9 * light); c += mix(vec3(.32, .5, .56), vec3(1., .9, .68), long_) * pow(smoothstep(.15, 1., lean), 2.2) * (.06 + .75 * max(light * .8, long_ * .8));
        // where it is steep, sparks: each keeps to its ripple, and comes and goes with it
        for (int i = 0; i < 2; i++) { float n_ = float(i); vec2 s = g * vec2(46., 60.) * (1. + .7 * n_) + n_ * 7.3 + vec2(T * .1, -T * .26), id = floor(s), f = fract(s) - .5 - .5 * (vec2(hash(id + 3.), hash(id + 5.)) - .5); float h = hash(id + 9. + n_), tw = pow(.5 + .5 * sin(T * (1. + 2.6 * h) + h * 90.), 5.); c += mix(vec3(1., .86, .6), vec3(.8, .95, 1.), step(.62, fract(h * 13.))) * exp(-dot(f, f) * 26.) * step(.52, h) * tw * smoothstep(.0, .6, lean + .35 * long_) * (long_ + .35 * light) * 2.4 * smoothstep(1., .55, p.y); }
        return c * (1. - .6 * calm);
      }`, `vec3 veil(vec3 c, vec2 p) { vec2 e = (p - vec2(lay.x, lay.y)) / lay.z; return c * mix(.42, 1.12, exp(-dot(e, e) * .55)); }`),
    uniforms: ({ asp, cx, cy, S, slim }) => ({ stir: [0, .006, .1], sun: [-.36, .66, .66], lay: [slim ? asp * .4 : (cx - S) * .56, slim ? .62 : .36, slim ? .4 : .46, 0], dye: CLOTH.dyes([['#ece2ff', '#a486ee'], ['#ffd6ea', '#d878b4'], ['#c4b8ff', '#6a54d0'], ['#2c5c48', '#0a1c18'], ['#ffeec0', '#ffc850'], ['#c8f0e4', '#3c7c70'], ['#ffdca0', '#ffb85c'], ['#e4f4ff', '#90b8e0']]) }),
    sky: CLOTH.sky(.07, .7, .8),
    plant(add, L) {
      const { asp, cx, S, slim, foot } = L, { lay: [lx, ly] } = STAGES.glint.uniforms(L), B = CLOTH.bench(add, L, 641), { rnd, near, put, flower, stem, leaf, glint } = B, right = slim ? asp : cx - S * .8, k = slim ? .7 : min(1, max(.76, right / .86));
      // the pads: they lie flat, with one cut in each, and hold a little of the light on their rim
      const pad = (x, y, r, o = {}) => { const l = rnd(); const way = near(-3, 3); put(o.z == null ? y - .02 : o.z, () => add.quad((u, v) => [u, v, 9, l, x, y, r, o.flat || .34, way, 0, 0, 3, o.blur || 0, o.lit || 1, 0, 0])); };
      const u = v => v * right;
      for (const [x, y, r, o] of [[.98, .33, .1, { lit: .6 }], [.86, .42, .085, { lit: .8 }], [1.06, .52, .1, { lit: .55 }], [.7, .6, .1, { lit: 1.1 }], [.5, .69, .09, { lit: 1. }], [.9, .72, .12, { lit: .8 }], [.28, .8, .1, { lit: .7 }], [.68, .9, .13, { lit: .7 }], [.08, .62, .06, { lit: .5 }], [.06, .95, .12, { lit: .45 }]]) pad(u(x), y, r * k, o);
      if (!slim) { pad(cx + .02, foot + .03, S * .95, { lit: .5, flat: .26 }); pad(asp - .06, .58, .1, { lit: .5 }); pad(asp - .14, .9, .13, { lit: .5 }); }
      const lily = (x, y, size, o = {}) => { flower('nymph', x, y, size * k, { on: 0, tx: near(.42, .75), tz: near(-.35, .35), ...o }); };
      for (const [x, y, size, o] of [[.64, .5, .1, { dye: 0, lit: 1.25, heart: 1.6 }], [.7, .6, .088, { dye: 2, lit: 1.15 }], [.52, .5, .05, { dye: 0, lit: 1.1, blur: .15 }], [.9, .57, .074, { dye: 1, lit: 1.05, heart: 1.4 }], [.8, .8, .056, { dye: 2, lit: .9 }], [.42, .72, .05, { dye: 1, lit: .95 }], [.95, .24, .05, { dye: 1, lit: .75, blur: .1 }], [1.04, .4, .055, { dye: 0, lit: .75 }], [.14, .5, .034, { dye: 2, lit: .55, blur: .5 }], [.2, .88, .06, { dye: 0, lit: .7 }], [1.12, .27, .04, { dye: 7, lit: .55, blur: .3 }]]) lily(u(x), y, size, o);
      if (!slim) { lily(asp - .1, .5, .055, { dye: 1, lit: .7 }); lily(asp - .2, .87, .062, { dye: 2, lit: .7 }); }
      // the sun: a few great stars down the slant of the light, and a crowd of small ones round them
      const slant = -.62, star = (x, y, size, o = {}) => glint(x, y, size, { kind: 1, way: o.way == null ? slant + near(-.03, .03) : o.way, dye: o.dye == null ? 6 : o.dye, roam: .006, lit: o.lit || 1, pace: near(.25, .6), z: 8 });
      for (const [x, y, size, lit] of [[.44, .155, .5, 1.7], [.5, .335, .44, 1.6], [.33, .63, .24, 1.2], [.61, .27, .2, 1.1], [.38, .055, .16, 1.], [.12, .37, .11, .7], [.74, .43, .09, .7], [.86, .74, .09, .65], [.24, .2, .07, .6], [.57, .8, .07, .6]]) star(u(x), y, size * k, { lit });
      for (let i = 0; i < 260; i++) { const t = rnd(), x = u(.1 + .72 * t + near(-.16, .16)), y = .06 + .66 * t + near(-.14, .14); glint(x, y, near(.0025, .008) * (rnd() < .12 ? 2 : 1), { dye: rnd() < .6 ? 6 : rnd() < .5 ? 7 : 4, roam: .006, blur: rnd() < .3 ? .8 : .1, lit: near(.4, 1.3), pace: near(.5, 2.2), z: 7 }); }
      B.done();
    }
  };
