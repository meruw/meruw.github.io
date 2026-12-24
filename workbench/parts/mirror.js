  // ---- roses under the water, seen from below: the wood above comes through the surface in pieces, and the surface gives the roses back, broken ----
  STAGES.mirror = {
    size: STAGES.opal.size, tile: true, bake: STAGES.opal.bake, fine: SMOKE, vert: CLOTH.vert,
    // GROUND_ALPHA_0: the ground leaves the alpha empty, so that the surface knows where there is a flower to give back
    frag: CLOTH.frag(`const vec3 STEM = vec3(.42, .56, .22);
      vec3 ground(vec2 p, float calm) {        // brown and nearly black, with a little of the light from above hanging in it
        float under = p.y - lay.x, soft_ = texture2D(fine, vec2(p.x * .3, p.y * .5) + vec2(T * .0012, 0.)).a; vec3 c = mix(vec3(.05, .056, .034), vec3(.018, .014, .013), smoothstep(-.02, .34, under)); c += vec3(.1, .13, .085) * exp(-max(under, 0.) * 7.) * (.3 + .9 * soft_); c += vec3(.05, .042, .04) * soft_ * exp(-pow((p.x - lay.y) / .5, 2.)) * smoothstep(.0, .3, under);
        float far_ = smoothstep(.55, .8, grain_(vec2(p.x * .7 + .3, p.y * 1.6))) * smoothstep(.45, .75, p.y); c += vec3(.028, .024, .016) * far_; return c * (1. - .5 * calm);
      }`, `vec3 veil(vec3 c, vec2 p) { float under = p.y - lay.x; return mix(c * vec3(.94, .97, .95), vec3(.2, .24, .19), .22 * exp(-max(under, 0.) * 6.)) * mix(1.05, .82, smoothstep(.1, .6, under)); }`),
    uniforms: ({ asp, cx, S, slim }) => ({ stir: [.7, 0, 0], sun: [-.12, .82, .56], lay: [slim ? .3 : .35, slim ? asp * .3 : (cx - S) * .5, 0, 0], dye: CLOTH.dyes([['#ffc6d2', '#ee7f9c'], ['#ffe6e0', '#f8b4a4'], ['#fba8c0', '#cc5c80'], ['#8aa858', '#26361c'], ['#ffeeb0', '#f0b838'], ['#5f7a48', '#141e12'], ['#f0ffe0', '#a0c088'], ['#ffffff', '#ffe0d0']]) }),
    // above the line lies the surface. What is seen through it is a wood in the sun; what is seen in it are the roses, upside down, cut in strips by the ripples
    sky: `floor_ = 0.; starry = 0.; grain *= .22; dust = .015; v = 0.; float line_ = wide > .5 ? .35 : .3, close_ = 1. - smoothstep(.8, 1.7, length((p - seat.xy + vec2(.1, .3) * seat.z) / seat.z)), up_ = line_ - p.y, near_ = clamp(up_ / line_, 0., 1.); vec2 w_ = p * vec2(3.2, 24.) * mix(1.5, .7, near_) + vec2(T * .06, -T * .3); float r1 = noise(w_) - .5, r2 = noise(w_ * vec2(2.1, 2.2) + 7. + T * .17) - .5, r3 = noise(vec2(p.x * 1.6 - T * .06, p.y * 8. + T * .12) + 3.) - .5, slope = (r1 * .62 + r2 * .3) + .5 * r3, on_ = smoothstep(-.012, .016, up_ + .02 * r3 + .006 * r1);
      vec2 at = vec2(p.x / asp, 1. - p.y); vec4 t = texture2D(flora, at), g_ = texture2D(bed, at); vec2 px_ = .6 / size; vec3 e1 = texture2D(flora, at + px_).rgb, e2 = texture2D(flora, at - px_).rgb; t.rgb = mix(t.rgb, (e1 + e2) * .5, smoothstep(.04, .2, abs(e1.g - e2.g)));
      if (on_ > 0.) {
        vec2 q_ = vec2(p.x + slope * .05 * (.4 + near_), p.y + slope * .07); float leaf1 = cloud(q_ * vec2(5., 4.) + 3.), leaf2 = noise(q_ * vec2(17., 15.) + 9.), leaf3 = noise(q_ * vec2(41., 34.)), trunk = smoothstep(.055, .03, abs(q_.x - asp * .2 - .05 * (q_.y - .1))) + smoothstep(.034, .016, abs(q_.x - asp * .34 + .07 * q_.y)) + smoothstep(.045, .02, abs(q_.x - asp * .86)), sunny_ = exp(-pow((q_.x - asp * .29) / (.17 * asp), 2.) - pow((q_.y + .02) / .17, 2.));
        vec3 wood = mix(vec3(.026, .05, .032), vec3(.2, .31, .16), smoothstep(.36, .7, leaf1 * .6 + leaf2 * .4)); wood = mix(wood, vec3(.55, .7, .4), smoothstep(.6, .84, leaf2 * .5 + leaf3 * .5) * smoothstep(.4, .65, leaf1) * .6); wood *= 1. - .62 * min(trunk, 1.); wood += vec3(.95, 1., .9) * sunny_ * (.42 + .9 * smoothstep(.4, .7, leaf1 * .5 + leaf2 * .5)) * (1. - .5 * min(trunk, 1.)); wood *= mix(.7, 1.25, near_) * (1. - .5 * close_);
        // the roses in it: each strip of a ripple shows another height
        vec2 m_ = vec2(p.x + slope * .045 + .016 * r2, 2. * line_ - p.y + .012 + slope * .13); vec4 back = texture2D(flora, vec2(m_.x / asp, 1. - clamp(m_.y, line_ + .004, 1.))); vec3 glow_ = texture2D(bed, vec2(m_.x / asp, 1. - clamp(m_.y, line_ + .03, 1.))).rgb; float strip = smoothstep(-.3, .02, slope + .12 - .3 * near_ * near_); wood = mix(wood, back.rgb * 1.06 + .03, clamp(back.a, 0., 1.) * strip * .94); wood += glow_ * .3;
        // and the light that runs along the ripples
        float shine = smoothstep(.16, .42, r1 * .7 + r2 * .55 + .12 * sunny_) * smoothstep(1., .1, near_); wood += mix(vec3(.5, .62, .46), vec3(1.), sunny_) * shine * (.1 + .55 * exp(-pow((p.x - asp * .33) / (.2 * asp), 2.))); wood = mix(wood, vec3(.02, .022, .017), .5 * smoothstep(-.04, -.4, slope) * (1. - .6 * near_));
        t.rgb = mix(t.rgb, wood, on_); g_.rgb = mix(g_.rgb, max(g_.rgb * .4, wood * .5), on_ * .7);
      }
      vec3 mist = max(g_.rgb - .06, 0.); over = vec4(1. - (1. - min(t.rgb, 1.)) * (1. - min(mist * .7 + mist * mist * .8, 1.)), 1.); open_ = .3 * smoothstep(hor - .2, hor - .5, p.y);`,
    plant(add, L) {
      const { asp, cx, S, slim } = L, B = CLOTH.bench(add, L, 523), { rnd, near, flower, stem, leaf, glint } = B, line = slim ? .3 : .35, right = slim ? asp : cx - S * .86, k = slim ? .62 : min(1, max(.74, right / .8));
      const rose = (u, y, size, o = {}) => flower('rose', u, y, size * k, { tx: near(.5, 1.25), tz: near(-.6, .6), ...o });
      // far down, small and out of focus
      for (const [u, y, size] of [[.12, .5, .03], [.42, .58, .036], [.66, .47, .026], [.88, .6, .032]]) rose(u * right, y, size, { z: .1, blur: .7, lit: .5, dye: 2, heart: 0 });
      // the great ones, in a column that goes on above the line as its own reflection
      const X = right * .56; rose(X - .01, .455, .13, { z: .5, dye: 0, tx: .62, tz: .25, lit: 1.02 }); rose(X + .075 * k, .56, .118, { z: .55, dye: 0, tx: .8, tz: -.3, lit: 1. }); rose(X - .02, .83, .165, { z: .9, dye: 0, tx: 1.18, tz: .12, lit: 1.1, heart: 1.5 });
      rose(right * .2, .8, .13, { z: .8, dye: 1, tx: 1.28, tz: -.1, lit: 1.08, heart: 1.6 }); rose(right * .04, .55, .108, { z: .6, dye: 1, tx: .9, tz: .4, lit: 1. }); rose(right * .16, .5, .066, { z: .45, dye: 1, tx: .5, lit: .92 }); rose(right * .9, .5, .062, { z: .45, dye: 2, tx: .6, lit: .95 }); rose(right * .82, .92, .086, { z: .92, dye: 1, tx: .45, tz: -.5, lit: .95 });
      if (!slim) { rose(cx + S * 1.32, .52, .07, { z: .5, dye: 0, lit: .75, blur: .1 }); rose(asp - .07, .7, .1, { z: .7, dye: 1, tx: 1.1, lit: .75, heart: 1.2 }); rose(cx + S * .95, .95, .075, { z: .93, dye: 2, lit: .7 }); } else { rose(asp * .86, .66, .12, { z: .7, dye: 0, tx: 1.1 }); rose(asp * .3, .6, .1, { z: .62, dye: 2, tx: .7 }); }
      // stalks that wander from one to another, and the leaves on them
      const run = (x0, y0, x1, y1, bow, z) => { stem(x0, y0, x1, y1, .0024, bow, z, { lit: 1.1 }); for (let i = 0; i < 5; i++) { const t = near(.12, .92), x = x0 + (x1 - x0) * t + bow[0] * 2 * t * (1 - t), y = y0 + (y1 - y0) * t + bow[1] * 2 * t * (1 - t); leaf(x, y, near(.014, .03) * k, near(.5, .72), near(-PI, PI), { z: z + .001, dye: rnd() < .6 ? 3 : 5, turn: near(0, .8), lit: near(.7, 1.2) }); } };
      run(right * .2, 1.04, right * .2, .8, [.03, 0], .78); run(X - .06, 1.04, X - .02, .84, [-.03, 0], .88); run(right * .04, .56, right * .5, .6, [0, .07], .52); run(right * .16, 1.05, right * .16, .52, [.09, 0], .44); run(right * .9, .5, right * .74, .78, [.05, .03], .44); run(right * .74, .78, X + .1, .98, [0, .06], .7); run(X + .1, .58, X + .16, .9, [.06, 0], .54);
      for (let i = 0; i < 46; i++) { const u = rnd(), y = near(.9, 1.05); leaf(u * right * 1.04, y, near(.02, .05) * k, near(.5, .75), near(-PI, PI), { z: .84 + .1 * rnd(), dye: rnd() < .4 ? 3 : 5, turn: near(0, 1), lit: near(.25, .8), blur: rnd() < .4 ? .5 : 0 }); }
      for (let i = 0; i < 34; i++) { const u = near(-.05, 1), y = near(.36, .5); leaf(u * right, y, near(.012, .03) * k, near(.5, .8), near(-PI, PI), { z: .3, dye: 5, turn: near(0, 1), lit: near(.4, 1), blur: near(.2, .8) }); }
      // specks adrift in the water
      for (let i = 0; i < 90; i++) glint(near(0, asp), near(line + .03, 1), near(.0016, .0045), { dye: 6, roam: .02, on: .4, blur: rnd() < .5 ? .9 : .2, lit: near(.15, .7), pace: near(.2, .8) });
      B.done();
    }
  };
