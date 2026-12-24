  // ---- plumeria blossoms adrift on dark water, under a pale sky that lies in it ----
  STAGES.drift = {
    size: STAGES.opal.size, tile: true, bake: STAGES.opal.bake, fine: SMOKE, vert: CLOTH.vert,
    frag: CLOTH.frag(`const vec3 STEM = vec3(.3, .4, .3);
      vec3 ground(vec2 p, float calm) {        // seen from above: the sky lies in it as a soft grey light with a torn edge, and the rest is dark and crinkled
        float z = 1. / (p.y + .62); vec2 g = vec2((p.x - lay.x) * z * .4, z * 1.5); vec3 w_ = skin(g * vec2(.46, 1.)), w2 = skin(g * vec2(1.05, 2.4) + .37); float lean = clamp(w_.y * .75 + w2.y * .7, -1., 1.);
        // the sky lies in it as one wide light, cut into strips by the ripples; to the right the bank keeps it off
        vec2 e = (p + vec2(w_.z * .02, lean * .12) - vec2(lay.x, lay.y)) / lay.z; float sky_ = exp(-dot(e * vec2(.62, .95), e * vec2(.62, .95))), rest = .22 * smoothstep(1.3, .2, abs(p.x / asp - .86) * 3.) * smoothstep(1., .1, p.y); sky_ = max(sky_, rest + rest * lean * .5);
        vec3 c = mix(vec3(.02, .024, .034), vec3(.43, .455, .52), sky_ * (.86 + .14 * lean)); c = mix(c, c * vec3(1.12, 1.02, .96), sky_ * smoothstep(-.3, .6, e.y)); c *= 1. + .3 * max(lean, 0.) - .42 * max(-lean, 0.); c += vec3(.52, .55, .62) * pow(smoothstep(.12, 1., lean), 1.8) * (.1 + .42 * sky_);
        // rings: now and then something touches the water
        for (int i = 0; i < 4; i++) { float n_ = float(i), t = T * .1 + n_ * .27, turn = floor(t), s = fract(t); vec2 at_ = vec2(hash(vec2(turn, n_ + 1.)) * asp, .1 + .85 * hash(vec2(turn, n_ + 7.))); float d = length((p - at_) * vec2(1., 1.5)), R = .02 + .3 * s; c += vec3(.3, .32, .36) * (exp(-abs(d - R) * 240.) + .6 * exp(-abs(d - R * .72) * 260.) - .5 * exp(-abs(d - R * .86) * 200.)) * (1. - s) * (1. - s) * (.3 + sky_) * .8; }
        return max(c, 0.) * (1. - .5 * calm);
      }`),
    uniforms: ({ asp, cx, cy, S, slim }) => ({ stir: [0, .014, .22], sun: [-.3, .5, .81], lay: [slim ? asp * .45 : (cx - S) * .46, slim ? .66 : .36, slim ? .34 : .4, 0], dye: CLOTH.dyes([['#fdf0dc', '#ffc23c'], ['#ffe69a', '#ffb01c'], ['#ffb0b8', '#ffd070'], ['#f48c9c', '#ffc870'], ['#ffdcd8', '#ffb858'], ['#ffffff', '#ffffff'], ['#eaf0ff', '#c0cce8'], ['#0c0d10', '#0c0d10']]) }),
    sky: CLOTH.sky(.3, .9, 1.2),
    plant(add, L) {
      const { asp, cx, S, slim } = L, B = CLOTH.bench(add, L, 733), { rnd, near, put, flower, glint } = B, right = slim ? asp : cx - S * .82, k = slim ? .72 : min(1.05, max(.68, right / .84));
      // a blossom, the dark it presses into the water, and the glow it leaves round itself
      const bloom = (u, y, size, dye, o = {}) => { const x = u * right, r = size * k, l = rnd(); glint(x, y, r * 2.1, { z: y - .01, dye: 0, blur: 1, lit: .07, pace: .3 }); put(y - .02, () => { add.quad((a, b) => [a, b, 10, l, x + r * .1, y + r * .34, r * 1.35, r * .95, 0, 0, 0, 7, o.blur || 0, 1, 0, 0]); }); flower('plume', x, y, r, { on: 0, dye, tx: near(1.0, 1.32), tz: near(-.4, .4), heart: .8, lit: 1.18, fine: 1, ...o }); };
      for (const [u, y, size, dye, o] of [[.2, .4, .062, 0], [.36, .33, .066, 0], [.5, .29, .056, 1], [.62, .36, .058, 0], [.61, .45, .064, 0], [.78, .28, .06, 2], [.9, .2, .05, 0], [.8, .08, .05, 3], [1.08, .1, .052, 0], [.1, .66, .06, 0], [.14, .75, .068, 1], [.56, .7, .066, 3], [.42, .85, .062, 3, { lit: .95 }], [.76, .66, .056, 1], [.87, .78, .076, 2], [1.02, .66, .07, 4], [.3, .56, .05, 0, { blur: .15 }], [.64, .92, .06, 0], [.02, .3, .05, 2], [.06, .93, .062, 4]]) bloom(u, y, size, dye, o || {});
      if (!slim) for (const [x, y, size, dye, lit] of [[cx - S * .3, .945, .066, 2, .85], [cx + S * .5, .96, .07, 0, .8], [cx + S * 1.15, .8, .066, 3, .85], [asp - .1, .62, .07, 4, .9], [asp - .06, .33, .056, 0, .75], [asp - .2, .14, .05, 2, .65], [asp - .07, .9, .064, 0, .85]]) bloom(x / right, y, size, dye, { lit });
      for (let i = 0; i < 120; i++) glint(near(0, asp), near(0, 1), near(.0014, .0036), { dye: rnd() < .7 ? 6 : 1, roam: .01, blur: .3, lit: near(.2, .8), pace: near(.4, 1.6), z: 5 });
      B.done();
    }
  };
