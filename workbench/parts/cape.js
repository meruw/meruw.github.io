  // ---- lilies on a headland, over a sea of silver ----
  STAGES.cape = {
    size: STAGES.opal.size, tile: true, bake: STAGES.opal.bake, fine: SMOKE, vert: CLOTH.vert,
    frag: CLOTH.frag(`const vec3 STEM = vec3(.34, .42, .24);
      // the slope the lilies stand on, and the hills across the bay: how high they reach, at x
      float slope_(float x) { float u = x / lay.y; return lay.x + .17 - .1 * exp(-pow((u - .5) / .2, 2.)) + .02 * sin(u * 9.) + .012 * sin(u * 23. + 1.) + .5 * smoothstep(.72, 1.35, u) * (.4 + u * .3) - .045 * smoothstep(.2, 0., u); }
      vec3 ground(vec2 p, float calm) {
        float hz = lay.x, under = p.y - hz, side = exp(-pow((p.x - lay.y * .93) / .34, 2.)); vec3 air = mix(vec3(.4, .46, .53), vec3(.17, .225, .29), smoothstep(.0, .34, -under)); air += vec3(.3, .28, .27) * exp(-abs(under) * 8.) * (.35 + .85 * side); float dusk_ = mix(1., .5, smoothstep(seat.x - 2.1 * seat.z, seat.x - .7 * seat.z, p.x) * (1. - .5 * smoothstep(seat.x + .8 * seat.z, seat.x + 1.9 * seat.z, p.x))); air *= dusk_; vec3 c = air * (.94 + .12 * texture2D(fine, vec2(p.x * .22 + T * .0007, p.y * .7)).a);
        // land across the water, one behind the other, each paler than the one before it
        float x = p.x / lay.y, far2 = .062 * smoothstep(.98, .7, x) * smoothstep(-.1, .5, x) * (1. + .22 * sin(x * 7. + 1.)) * smoothstep(1., .84, x) + .008 * noise(vec2(x * 22., 2.)), far1 = .105 * smoothstep(.34, .0, x) * (1. + .1 * sin(x * 21.)) + .008 * noise(vec2(x * 30., 5.));
        c = mix(c, vec3(.155, .2, .245), smoothstep(-.002, .003, under + far2) * step(under, .002)); c = mix(c, vec3(.075, .1, .125), smoothstep(-.002, .003, under + far1) * step(under, .004));
        if (under > 0.) {                        // the sea: long swells that come in, and the light lying on it in thousands of sparks
          float z = 1. / (under + .05); vec3 w_ = skin(vec2((p.x - lay.y) * z * .08, z * .3)); float lean = clamp(w_.y, -1., 1.), path = exp(-pow((p.x - lay.y * .95 + .1 * w_.z) / (.16 + under * .9), 2.)); vec3 w = mix(vec3(.17, .235, .295), vec3(.105, .155, .2), smoothstep(0., .4, under)); w *= .88 + .3 * smoothstep(-.7, .9, lean); w = mix(w, vec3(.42, .5, .57), smoothstep(.2, 1., lean) * .4 * exp(-under * 3.)); w += vec3(.44, .46, .47) * path * (.26 + .6 * smoothstep(-.1, .7, lean)) * exp(-under * 1.6);
          vec2 g = vec2((p.x - lay.y) * z * 9., z * 26.), id = floor(g), f = fract(g) - .5; float h = hash(id), tw = pow(.5 + .5 * sin(T * (1.5 + 3. * h) + h * 90.), 6.); w += vec3(1., .98, .95) * exp(-dot(f, f) * 16.) * step(.6, h) * tw * path * 1.1 * smoothstep(.42, .2, under);
          // surf: each line of it rises, breaks into white, and runs up toward the rocks
          float bend_ = noise(vec2(x * 2.6, 4.)) - .5, in_ = under - .12 * smoothstep(1.6, .6, x) + .07 * bend_ + .02 * noise(vec2(x * 9., 8.)), roll = pow(max(in_, 0.), .7) * 9. - T * .07, n_ = floor(roll), s = fract(roll), much = smoothstep(.02, .16, in_) * smoothstep(.55, .8, x + .5 * under) * (.35 + .65 * smoothstep(.35, .65, noise(vec2(x * 3.1 + n_ * 7., n_ * 1.7)))); vec4 fo = texture2D(fine, vec2(p.x * 1.1 + n_ * .37, under * 5.)); float crest_ = smoothstep(.26, .04, s) * smoothstep(.0, .05, s) * smoothstep(.38, .66, fo.a + .2 * noise(vec2(p.x * 7. + n_ * 5., n_))), wash = smoothstep(.8, .05, s) * smoothstep(.0, .06, s) * smoothstep(.46, .78, fo.a * .75 + .25 * fo.r);
          w *= 1. - .34 * much * smoothstep(.8, 1., s); w = mix(w, vec3(.78, .82, .85), much * clamp(crest_ * .85 + wash * .4, 0., 1.)); c = mix(c, w * mix(1., dusk_, .6), smoothstep(0., .003, under));
        }
        // the slope itself: dark scrub, with a rim of light along its back
        float hill = p.y - slope_(p.x) - .02 * (noise(vec2(p.x * 26., 3.)) - .5) - .012 * noise(vec2(p.x * 80., 7.)), scrub = texture2D(fine, vec2(p.x * 1.1, p.y * 2.) + .2).g, tiny = noise(p * vec2(120., 95.)); vec3 land = mix(vec3(.026, .034, .03), vec3(.012, .016, .017), smoothstep(0., .3, hill)); land *= .6 + .9 * smoothstep(.6, .95, scrub) * (.6 + .8 * tiny); land += vec3(.12, .14, .13) * exp(-max(hill, 0.) * 46.) * (.3 + tiny); c = mix(c, land, smoothstep(-.004, .006, hill));
        c += vec3(.07, .085, .1) * exp(-abs(p.y - hz) * 5.) * .5 * (1. - smoothstep(0., .02, hill) * .7); return c * (1. - .3 * calm);
      }`),
    uniforms: ({ asp, cx, cy, S, slim }) => ({ stir: [.9, 0, 0], sun: [.52, .66, .54], lay: [slim ? .2 : cy - S * .42, slim ? asp * .9 : cx - S * .72, 0, 0], dye: CLOTH.dyes([['#ffc4e2', '#d8669c'], ['#f59cca', '#a8487c'], ['#ffdcec', '#e890b8'], ['#6c7c50', '#161e16'], ['#4c5c44', '#0e1412'], ['#fff0c0', '#e8b860'], ['#ffffff', '#c8d8e8'], ['#c87ca4', '#50243c']]) }),
    sky: CLOTH.sky(.12, .7, .9),
    plant(add, L) {
      const { asp, cx, S, slim } = L, { lay: [hz, w] } = STAGES.cape.uniforms(L), B = CLOTH.bench(add, L, 877), { rnd, near, flower, stem, leaf, blade, glint } = B, k = slim ? .7 : min(1, max(.82, w / .92));
      const lean = (u, v) => [u * w, hz + v];
      // a head of lilies: a dozen on one stalk, each turned its own way
      const head = (u, v, many, wide, tall, size, o = {}) => {
        const [X, Y] = lean(u, v); for (let i = 0; i < many; i++) { const t = (i + rnd()) / many * 2 - 1, x = X + t * wide * w * near(.8, 1.1), y = Y - tall * (1 - t * t * .8) * near(.35, 1.1), z = o.z + .05 * rnd(), foot = Y + .16 * k, r = size * near(.75, 1.15) * k; stem(X + (x - X) * .55 + near(-.02, .02), foot, x, y + r * .2, .0014, [near(-.01, .01), 0], z - .06, { lit: (o.lit || 1) * .8, blur: o.blur });
          const heads = 2 + (rnd() * 3 | 0); for (let j = 0; j < heads; j++) { const an = j / heads * TAU + rnd() * 2, far = heads > 1 ? r * .62 : 0; flower('lily', x + cos(an) * far, y + sin(an) * far * .7, r, { z: z + j * .004, dye: rnd() < .45 ? 0 : rnd() < .6 ? 1 : 2, tx: near(.05, 1.15), tz: near(-1.1, 1.1), lit: (o.lit || 1) * near(.72, 1.08), blur: o.blur || 0, heart: rnd() < .5 ? 1 : 0, wait: .5 * rnd(), fine: .5 }); } }
      };
      // the scrub they grow in: spears of leaf, and behind them stalks gone to seed
      const bush = (u0, u1, v, n, tall, z, lit) => { for (let i = 0; i < n; i++) { const u = near(u0, u1), [x, y] = lean(u, v + near(-.02, .1)), an = -PI / 2 + near(-.55, .55), len = tall * near(.5, 1.15) * k; blade(x, y + .05, x + cos(an) * len, y + sin(an) * len, near(.0014, .003), [near(-.015, .015), 0], { z: z + near(-.03, .03), dye: rnd() < .5 ? 3 : 4, lit: lit * near(.4, 1.1), dew: .06, n: 8 }); } };
      bush(.28, .8, .2, 260, .12, .4, .9); bush(-.05, .5, .28, 260, .13, .5, .7); bush(.3, 1.25, .42, 420, .15, .75, .6); bush(-.05, 1.4, .56, 300, .16, .9, .4);
      head(.3, .06, 4, .035, .06, .034, { z: .3, lit: .85, blur: .1 }); head(.235, .13, 5, .06, .05, .036, { z: .34, lit: .85, blur: .1 });
      head(.52, .135, 17, .17, .115, .044, { z: .42, lit: 1.05 }); head(.68, .16, 8, .09, .06, .04, { z: .45, lit: .95 });
      head(.2, .27, 14, .15, .08, .046, { z: .55, lit: .98 }); head(.5, .43, 11, .1, .07, .054, { z: .8, lit: 1. }); head(.85, .46, 12, .15, .07, .048, { z: .78, lit: .9 }); head(1.12, .52, 6, .09, .05, .044, { z: .8, lit: .75 });
      if (!slim) head((asp - .06) / w, .36, 9, .12, .07, .048, { z: .8, lit: .7 }); if (!slim) { const u0 = (cx + S * 1.05) / w; bush(u0, asp / w + .05, .44, 260, .16, .82, .5); }
      // salt in the air, over the slope
      for (let i = 0; i < 90; i++) glint(near(0, 1.1) * w, hz + near(.1, .6), near(.0012, .003), { dye: 6, on: 1, lit: near(.2, .8), pace: near(.5, 2) });
      B.done();
    }
  };
