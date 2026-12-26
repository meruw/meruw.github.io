/* meruw.dev home page: eight wonders.
 *
 * Places that are neither a sky nor a bed of flowers: lace adrift in deep water, bougainvillea in the
 * last sun, snow crystals in bubbles, a cut stone hung from a golden bow, an axis of light, a lotus in
 * the rain, a wave of cut glass, and a wave made of clouds. Each one is drawn on a sheet of its own; the
 * sheet then loses light into the air, as it would through a misted lens, and air.js lays both behind the
 * cat.
 *
 * Everything is measured in window heights, y pointing down; z grows toward the viewer.
 */
(function () {
  'use strict';
  const { PI, sin, cos, min, max, abs, hypot, sqrt, round, pow } = Math, TAU = PI * 2, FLOATS = 16;
  const dice = seed => { let s = seed; const rnd = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; return [rnd, (a, b) => a + (b - a) * rnd(), () => (rnd() + rnd() + rnd() - 1.5) / 1.5]; };

  const { GLSL, since, grown } = window.MERUW.birth;
  const TOOLS = `
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
    float cloud(vec2 p) { return .52 * noise(p) + .26 * noise(p * 2.1 + 5.) + .14 * noise(p * 4.3 + 9.) + .08 * noise(p * 8.7 + 2.); }
    vec3 prism(float p) { return .5 + .5 * cos(6.28318 * (p + vec3(0., .33, .67))); }
    vec3 hueOf(vec3 c) { return c / max(max(c.r, c.g), max(c.b, .001)); }
    // how near the cat: 1 behind its head and its body, 0 further off, with a soft edge. Nothing loud goes there
    float close_by(vec2 p, vec3 seat) { vec2 q = (p - seat.xy) / seat.z; float head = length((q - vec2(-.2, -.46)) / vec2(.98, .9)), body = length((q - vec2(.14, .55)) / vec2(1.1, .84)); return 1. - smoothstep(.86, 1.42, head) * smoothstep(.86, 1.38, body); }`;
  const FULL = 'attribute vec2 a; varying vec2 at; void main() { at = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
  const SOFTEN = `precision mediump float; uniform sampler2D from; uniform vec2 way; varying vec2 at;
    void main() { gl_FragColor = texture2D(from, at) * .1964 + (texture2D(from, at + way * 1.4118) + texture2D(from, at - way * 1.4118)) * .2969 + (texture2D(from, at + way * 3.2941) + texture2D(from, at - way * 3.2941)) * .0945 + (texture2D(from, at + way * 5.1765) + texture2D(from, at - way * 5.1765)) * .0104; }`;
  const JOIN = 'precision mediump float; uniform sampler2D from, wide_; varying vec2 at; void main() { gl_FragColor = texture2D(from, at) * .5 + texture2D(wide_, at) * .5; }';

  const STAGES = {};

  // ---- lace, adrift in deep water: ribbons of it that keep their place while the frill streams along them ----
  // The frill is painted once on a strip: red is the lace, green the skin under it, blue the vein.
  STAGES.lace = {
    size: [2048, 512],
    bake: `precision highp float; varying vec2 at; ${TOOLS}
      float bump(vec2 p, float per, float k) { vec2 i = floor(p), f = p - i; float m = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)), id = vec2(mod(i.x + g.x, per), i.y + g.y + k * 53.); vec2 o = g + .5 + .8 * (vec2(hash(id), hash(id + 31.7)) - .5) - f; float r = .6 + .34 * hash(id + 11.3); m = max(m, 1. - dot(o, o) / (r * r)); } return m; }
      float along(float x, float per, float k) { float i = floor(x), f = x - i; f = f * f * (3. - 2. * f); return mix(hash(vec2(mod(i, per), k)), hash(vec2(mod(i + 1., per), k)), f); }
      void main() {
        vec2 q = vec2(at.x * 8., at.y * 2. - 1.); float b3 = bump(q * 8., 64., 3.), b4 = bump(q * 21., 168., 4.), b5 = bump(q * 48., 384., 5.), lace = 0., skin = 0., all = 0., ruffle = .085 * b3 + .05 * b4 + .016 * b5 - .06;
        // round frills lying one over another: clear in the middle, white and grainy at the hem
        for (int n_ = 0; n_ < 3; n_++) {
          float n = float(n_), per = 7. + 2. * n, X = q.x / 8. * per + hash(vec2(n, 3.)), i0 = floor(X);
          for (int m = -2; m < 3; m++) for (int g = 0; g < 2; g++) {
            float i = i0 + float(m), id = mod(i, per), side = float(g) * 2. - 1.; vec2 r2 = vec2(hash(vec2(id, n * 9. + side)), hash(vec2(id + 40., n * 9. + side * 3.))); float knot = smoothstep(.12, .62, along((i + .5) * 8. / per * .75, 6., 7.) + .25 * r2.y), R = (.5 - .09 * n) * (.72 + .42 * r2.x) * mix(.34, 1., knot);
            vec2 o = q - vec2((i + .5 + .5 * (r2.y - .5) - hash(vec2(n, 3.))) * 8. / per, side * (.43 - .1 * n) * (.72 + .36 * r2.y) * mix(.4, 1., knot)); float an = atan(o.y, o.x), len = length(o), e = R * (1. + .1 * sin(an * 3. + r2.x * 9.) + .06 * sin(an * 7. + r2.y * 20.)) + ruffle - len; e = min(e, .9 + ruffle * 1.3 - abs(q.y)); float a = smoothstep(0., .016, e); if (e < -.14) continue;
            float out_ = smoothstep(-.45, .5, o.y * side / max(len, .01) + .22 * sin(an * 5. + r2.x * 30.)), hem = exp(-pow(max(e, 0.) / (.2 - .03 * n), 1.6)) * out_, wash = exp(-max(e, 0.) / .3), under = smoothstep(-.1, 0., e) * (1. - a) * .42 * out_, pleat = .8 + .2 * sin(an * 31. + sin(len * 20. + r2.x * 6.) * 1.3);
            lace = mix(lace * (1. - under), clamp(hem * 1.15, 0., 1.), a * (.3 + .68 * hem)); skin = mix(skin * (1. - under), (.36 + .5 * wash) * pleat, a * (.62 + .3 * hem)); all = max(all, a * mix(.4, 1., max(hem, wash * out_ * .6)));
          }
        }
        float grain = clamp(.32 + .5 * b4 + .22 * b5 + .24 * b3 * b3, 0., 1.25), hole = smoothstep(.3, .05, b4) * smoothstep(.35, .8, lace);
        float mid = .07 * sin(q.x * .7854 * 2.) + .035 * sin(q.x * .7854 * 5. + 1.), vein = exp(-pow((q.y - mid) / .024, 2.)) + .45 * exp(-pow((q.y - mid) / .1, 2.)); float s_ = q.x * 2.5 + abs(q.y - mid) * 1.7, twig = pow(1. - abs(fract(s_) * 2. - 1.), 30.) * smoothstep(.6, .05, abs(q.y - mid)) * .4;
        gl_FragColor = vec4(clamp(lace * grain * 1.25, 0., 1.), clamp(skin * (.8 + .3 * b3), 0., 1.), clamp(vein + twig, 0., 1.), clamp(all, 0., 1.) * (1. - .7 * hole));
      }`,
    vert: `precision highp float; attribute vec4 a, b, c, d; uniform float T, asp; varying vec4 q, k; varying vec2 uv, P_;
      float lean(float s) { float w = c.z * 6.28318 * s, g = c.y * (.3 + .9 * s); return b.z + g * sin(w + d.y - T * d.x) + .55 * g * sin(w * 2.1 + d.y * 1.7 + T * d.x * .63) + .2 * g * sin(w * 4.7 + d.y * 3.1 - T * d.x * 1.4); }
      void main() {
        q = a; k = vec4(c.w, d.z, 0., 1.); vec2 P = b.xy;
        float ds = a.x / 26.; for (int i = 0; i < 26; i++) { float h = lean((float(i) + .5) * ds); P += vec2(cos(h), sin(h)) * ds * b.w; }
        float h = lean(a.x), fold = .76 + .24 * cos(a.x * 7. + d.y * 2. - T * .3); P += vec2(-sin(h), cos(h)) * a.y * c.x * fold * (1. - .35 * a.x); k.z = fold; k.w = h;
        uv = vec2(a.x * b.w / c.x / 8. + d.w - T * (.019 - .009 * c.w), a.y * .5 + .5);
        P_ = P; gl_Position = vec4(P.x / asp * 2. - 1., 1. - P.y * 2., 0., 1.);
      }`,
    frag: `precision highp float; uniform sampler2D baked; uniform vec3 ink[6], seat; uniform vec2 lamp; uniform float T, open; varying vec4 q, k; varying vec2 uv, P_; ${TOOLS}
      void main() {
        vec3 own = hueOf(ink[1]), deep = mix(vec3(.02, .1, .5), own * .4, .4), pale = mix(vec3(.5, .62, 1.), own, .3), white = vec3(.93, .94, 1.); float near = exp(-dot(P_ - lamp, P_ - lamp) * 14.);
        vec4 t = texture2D(baked, uv + vec2(0., .012 * sin(uv.x * 40. - T * 1.1)), k.x * 5. - .4); float ends = smoothstep(0., .05, q.x) * smoothstep(1., .82, q.x + .12 * noise(uv * vec2(30., 6.)));
        float light = k.y * (.8 + .3 * sin(k.w + q.y * 1.4 + .6)) * (.9 + .5 * near), hem = clamp(t.r * 1.5 - .06, 0., 1.), al = t.a * ends * mix(.55, .98, hem);
        vec3 c = mix(deep * .8, pale * .9, clamp(t.g * 1.15 - .08, 0., 1.)); c = mix(c, white * 1.12, hem); c = mix(c, mix(pale, white, .6), t.b * (1. - hem) * .8); al = max(al, t.b * ends * .75 * (1. - hem) * k.y); al *= mix(1., smoothstep(1., .55, abs(q.y)), min(k.x * 2., 1.));
        c = mix(c * mix(vec3(.3, .52, 1.1), vec3(1.), clamp(light, 0., 1.)) * max(light, 1.), deep * .75, k.x * .5); al *= (1. - .4 * k.x) * (1. - .45 * close_by(P_, seat)); gl_FragColor = vec4(c * al, al) * open;
      }`,
    sky: `floor_ = 0.; starry = 0.; grain *= .35; dust = .1; v = 0.; vec2 at = vec2(p.x / asp, 1. - p.y); vec4 t = texture2D(flora, at), g_ = texture2D(bed, at); vec3 own = ink[1] / max(max(ink[1].r, ink[1].g), max(ink[1].b, .001));
      float rays_ = pow(noise(vec2((p.x - p.y * .4) * 5. + seed, T * .06)), 2.) * smoothstep(.9, -.1, p.y); vec3 water = mix(vec3(.002, .03, .15), vec3(.01, .125, .56), clamp(.95 - .75 * p.y + .35 * (cloud(p * 1.3 + seed + T * .008) - .5) + .3 * rays_, 0., 1.)); water = mix(water, own * dot(water, vec3(.2, .4, .8)) * 1.4, .35);
      over = vec4(water * (1. - t.a) + t.rgb * .96 + g_.rgb * g_.rgb * .55 + g_.rgb * .22, 1.); open_ = 1. - t.a;`,
    plant(add, { asp, cx, cy, S, slim }) {
      const [rnd, near] = dice(29), arm = (x, y, dir, len, wid, curl, freq, far, shade, o = {}) => { const luck = rnd(), sp = near(.16, .3), ph = o.ph ?? rnd() * TAU, off = rnd(), n = 84; add.strip(n, (s, v) => [s, v, 0, luck, x, y, dir, len, wid, curl, freq, far, sp, ph, shade, off]); };
      const D = PI / 180, k = slim ? .72 : 1, bx = asp - .05, by = -.06;
      // far away, out of focus
      arm(-.1, .02, 20 * D, 1.0, .17 * k, .5, .7, .6, .5); arm(cx - S * 2.1, 1.15, -75 * D, 1.0, .15 * k, .6, .7, .55, .55); arm(asp + .12, .95, -165 * D, 1.0, .19 * k, .55, .8, .5, .6); for (let i = 0; i < 54; i++) rnd();      // the dice as they were thrown when this was laid out
      if (slim) {
        arm(asp * .62, -.1, 128 * D, 1.05, .14 * k, .9, .9, .1, .9, { ph: 4.1 }); arm(bx, by + .1, 88 * D, 1.15, .17 * k, .85, .9, 0, 1, { ph: 1.2 }); arm(asp * 1.12, .7, 165 * D, 1.0, .17 * k, .8, .9, 0, 1, { ph: 2.6 }); arm(-.12, 1.02, -20 * D, .9, .15 * k, .8, .8, .05, .9, { ph: .4 });
      } else {
        // one drifts in the open water beside the cat; the others come in from the corner
        arm(cx - S * .55, -.14, 128 * D, 1.5, .165, .95, .85, 0, 1, { ph: 2.7 }); arm(bx - .16, by + .04, 176 * D, .95, .14, .7, .8, .08, .85, { ph: 4.4 });
        arm(bx + .1, by + .08, 96 * D, 1.2, .19, .9, .8, .1, .85, { ph: .6 }); arm(bx + .02, by + .12, 78 * D, 1.2, .16, .95, .9, 0, 1, { ph: 1.6 }); arm(asp + .12, max(.9, cy + S * 1.5), 176 * D, .8, .15, .7, .9, 0, .95, { ph: 5.2 });
        arm(cx - S * 2, 1.1, -22 * D, 1.2, .17, .75, .8, .04, .95, { ph: 2.2 }); arm(cx + S * .3, 1.12, -14 * D, 1., .17, .7, .9, 0, 1, { ph: .2 });
      }
    }
  };

  // ---- a bougainvillea bush in the last sun, in a garden already dark ----
  STAGES.blossom = {
    vert: `precision highp float; attribute vec4 a, b, c, d; uniform vec2 size, sun; uniform vec3 seat; uniform float T, asp; varying vec4 q, k; varying vec3 n; varying vec2 lit, P_, mood; ${TOOLS} ${GLSL}
      // a bract unfolds: slowly, then all at once, a little too far, and back
      float unfold(float t) { float r = max(t - 1.25, 0.); return grown(t, 1.6) + .13 * sin(r * 5.4) * exp(-r * 2.3); }
      void main() {
        // the bush is there with its leaves and its buds. The flowering runs through it like a wave, from over the cat's head out to the tips
        // in the sun, and brings the light along. wave: since it went by, here; mood: how much of a bud it still is, and the light it opens with
        float r_ = b.w, wave = 9., mine = 9., here = 1.; mood = vec2(0.); vec2 C = b.xy;
        if (young > .5) {
          vec2 w = (C - vec2(seat.x + .45 * seat.z, seat.y - 1.4 * seat.z)) / seat.z; wave = min(since(C), spring.z - pace.z * .4 - 2.7 * clamp(length(w * vec2(1., .8)) / 2.9 + .2 * (noise(C * 7.) - .5), 0., 1.)); mine = wave - .35 * hash(C * 91.7) - .22 * a.w;
          here = mix(.5, 1., grown(wave, 1.6)); if (a.z < .5) { r_ *= mix(.5, 1., grown(mine + .2, 1.5)); mood = vec2(1. - grown(mine, 1.1), exp(-pow((mine - 1.2) / .65, 2.))); } else if (a.z > 1.5 && a.z < 2.5) r_ *= pop(mine - .9);
        }
        float id = a.w * 40., gust = noise(vec2(C.x * 1.6 - T * .34, C.y * .8 + T * .07)), stir_ = exp(-pow((wave - .7) / .55, 2.)), sw = .3 + gust * gust * 2.3 + 2.2 * stir_; float gone = 0., spin = 0., show = 1.;
        if (d.w > .5) { float t = fract(T * (.028 + .02 * a.w) + a.w * 7.3); gone = t; C += vec2(-.28 * t + .05 * sin(t * 19. + id), t * 1.25 + .02 * sin(t * 31. + id)); spin = t * 17. + id; show = smoothstep(0., .04, t); if (young > .5) r_ = b.w * grown(wave - 1.6, .6); }      // some let go
        if (d.w > 1.5) {      // and more of them in the gust that opens the flowers
          float t = max(wave - .8 - .7 * a.w, 0.); gone = min(t * .4, 1.); C = b.xy + vec2(-.2 * t - .035 * t * t + .03 * sin(t * 3.1 + id), -.09 * t + .07 * t * t + .018 * sin(t * 4.3 + id * 1.7)); spin = t * (2.4 + 2. * a.w) + id; show = smoothstep(0., .25, t) * smoothstep(3.4, 2.2, t); r_ = young > .5 && t > 0. && t < 3.4 ? b.w : 0.;
        } else if (wave < 5.) C += vec2(-.007, .013) * sin(wave * 6.4) * exp(-1.7 * wave) * step(0., wave);      // the branch gives under the weight
        C += vec2(.0075 * sin(T * .8 + C.y * 4. + C.x * 2.) + .0028 * sin(T * 2.1 + id), .0045 * sin(T * .95 + C.x * 5.)) * sw;
        float turn = c.x + .1 * sin(T * 1.7 + id) * sw + spin, tilt = c.y + .22 * sin(T * 1.3 + id * 1.7) * sw + spin * .7, roll = c.z + .2 * sin(T * 1.1 + id * 2.3) * sw + spin * .4;
        vec3 dir = vec3(cos(turn) * cos(tilt), sin(turn) * cos(tilt), sin(tilt)), aside = vec3(-sin(turn), cos(turn), 0.); aside = aside * cos(roll) + cross(dir, aside) * sin(roll); vec3 up = cross(dir, aside); if (up.z < 0.) up = -up;
        q = a; k = vec4(b.w * size.y, c.w, d.y, show); vec2 P;
        if (a.z > 2.5 && a.z < 3.5) { vec2 w = normalize(c.xy - b.xy + .0001); P = mix(b.xy, c.xy, a.y) + (C - b.xy) + vec2(-w.y, w.x) * a.x * r_; n = vec3(0., 0., 1.); }
        else if (a.z > 4.5) {      // a blade: it leans, bends over and gives way to the wind
          float t = a.y, h = c.x + c.z * t * t + (.05 + .1 * gust * gust) * sin(T * .9 + id) * t; vec2 w = vec2(cos(h), sin(h)); P = b.xy + w * t * c.y + vec2(-w.y, w.x) * a.x * r_ * (1. - t * t) * (.55 + .45 * sin(3.14159 * min(1., t + .25))); n = vec3(-w.y * a.x * .7, w.x * a.x * .7, .7); }
        else if (a.z > 3.5) { P = C + a.xy * r_; n = vec3(0., 0., 1.); }
        else if (a.z < .5 && mine < 4. && d.w < .5) {      // the three bracts of a flower lie folded over one another; the base lets go first and the tip follows
          float h = hash(b.xy * 37.) - .5; vec3 shut = normalize(vec3(-.75 + h, .5 + .9 * (hash(b.xy * 53.) - .5), .62) + .3 * vec3(dir.xy, 0.)), d3 = dir, a3 = aside; P = C;
          for (int i = 0; i < 5; i++) { float v = (float(i) + .5) / 5., o = unfold(mine - .42 * v); vec3 way = normalize(mix(shut, dir, o) + vec3(0., 0., .55 * sin(3.14159 * clamp(o, 0., 1.)))); float part_ = clamp(a.y * 5. - float(i), 0., 1.); P += way.xy * part_ * .2 * r_; if (part_ > 0. || i == 0) { d3 = way; a3 = normalize(aside - way * dot(aside, way) + .0001); } }
          float wide_ = .44 * mix(.5, 1., grown(mine, 1.2)); P += a3.xy * a.x * wide_ * r_; up = cross(d3, a3); if (up.z < 0.) up = -up; n = up + a3 * a.x * mix(.75, 1.5, mood.x) + d3 * (a.y - .45) * .9; }
        else { float w = a.z > 1.5 ? 1. : a.z > .5 ? .34 : .44; P = a.z > 1.5 ? C + (dir.xy * a.y + aside.xy * a.x) * r_ : C + (dir.xy * a.y * r_ + aside.xy * a.x * w * r_); n = up + aside * a.x * .75 + dir * (a.y - .45) * .9; }
        // the sun comes low from the left and falls through leaves, so it lies in pools
        vec2 to = C - sun; float pool = smoothstep(.34, .56, noise(C * 5.2 + vec2(T * .035, -T * .02)) * .62 + .38 * noise(C * 13. + 4. - T * .05)); lit = vec2(d.x * mix(.35, 1.1, pool) * (1. - .5 * gone) * here, exp(-dot(to, to) * 1.5)); P_ = P;
        gl_Position = vec4(P.x / asp * 2. - 1., 1. - P.y * 2., 0., 1.);
      }`,
    frag: `precision highp float; uniform vec3 ink[6], seat; uniform float T, open; varying vec4 q, k; varying vec3 n; varying vec2 lit, P_, mood; ${TOOLS}
      void main() {
        float calm = close_by(P_, seat), px = 1.3 / k.x + k.z * .5, al = 1., sun = lit.x * (1. - .55 * calm), luck = q.w; vec3 N = normalize(n), L = normalize(vec3(-.68, -.42, .6)), c; float fall_ = max(dot(N, L), 0.), back = pow(1. - abs(N.z), 1.5); vec3 warm = vec3(1.5, .98, .55), shade = mix(vec3(.13, .085, .3), hueOf(ink[1]) * .2, .3);
        if (q.z < .5) {                          // a bract: paper thin, pointed, with its veins showing
          float v = q.y, w = pow(max(sin(3.14159 * pow(clamp(v, 0., 1.), .7)), 0.), .72) * (1. - .22 * v) * .96 + .025 * sin(v * 23. + luck * 50.), e = w - abs(q.x); if (e < -px) discard; al = smoothstep(-px, px, e);
          vec3 body = mix(mix(vec3(1., .24, .5), vec3(.78, .2, .72), smoothstep(.4, .95, k.y)), vec3(1., .4, .34), smoothstep(.26, .0, k.y)); body = mix(body, body * mix(vec3(1.), hueOf(ink[1]), .5), .15); body = mix(body, mix(vec3(.62, .3, .3), vec3(.4, .5, .18), smoothstep(.75, .1, v)), .8 * mood.x);      // a bud is green at the foot
          float mid = exp(-abs(q.x) * 26.), side = pow(.5 + .5 * sin((v * 1.1 - abs(q.x) * .62) * 34.), 6.) * .35 * (1. - mid), fold = .8 + .2 * sin(q.x * 5. + luck * 9.), glow_ = sun * (.42 + .85 * fall_ + .5 * back);
          // shade first, violet; then the sun, which turns the paper to peach and then to cream
          vec3 dusk_ = body * vec3(.36, .17, .3) * (.35 + .85 * N.z) * (.55 + .7 * luck) * (.45 + .55 * min(1., sun * 2.5 + .3)), day_ = mix(body * vec3(1.05, .9, .85), vec3(1., .55, .36), smoothstep(.16, .62, glow_)); day_ = mix(day_, vec3(1., .86, .56), smoothstep(.5, 1.05, glow_));
          c = dusk_ + day_ * glow_ * fold * 1.06; c = mix(c, c * 1.35 + body * .02, mid * .5 + side * .6); c *= .42 + .74 * v; c += vec3(1., .8, .6) * smoothstep(.12, .0, e) * glow_ * .22; c += (body * .5 + vec3(.5, .24, .16)) * mood.y * (.22 + .5 * sun) * (.35 + .65 * v);      // the light goes through it as it opens
        } else if (q.z < 1.5) {                  // a leaf
          float v = q.y, w = pow(max(sin(3.14159 * pow(clamp(v, 0., 1.), .8)), 0.), .9) * .95, e = w - abs(q.x); if (e < -px) discard; al = smoothstep(-px, px, e); float mid = exp(-abs(q.x) * 30.);
          vec3 body = mix(vec3(.06, .24, .1), vec3(.26, .42, .08), k.y); c = body * vec3(.2, .3, .3) * (.6 + .5 * N.z) + body * warm * sun * (fall_ * .8 + .55 * back) * 1.1; c += vec3(.9, 1., .5) * pow(fall_, 12.) * sun * .22; c *= 1. + mid * .5; al *= .96;
        } else if (q.z < 2.5) {                  // the true flower, tiny and white, in the middle of three bracts
          float r = length(q.xy), an = atan(q.y, q.x), e = .62 + .3 * cos(an * 5.) - r; if (e < -px) discard; al = smoothstep(-px, px, e); c = mix(vec3(1., .93, .72), vec3(.95, .8, .3), smoothstep(.35, .1, r)) * (.16 + sun * 1.1);
        } else if (q.z > 4.5) { al = smoothstep(1., .7, abs(q.x)); c = mix(vec3(.008, .014, .01), vec3(.03, .055, .022), luck) + warm * vec3(.5, .55, .2) * pow(max(fall_, 0.), 2.) * sun * smoothstep(.1, .8, q.y) * .8; }
        else if (q.z < 3.5) { al = smoothstep(1., .5, abs(q.x)); c = mix(vec3(.05, .035, .04), vec3(.34, .2, .1), sun * smoothstep(.6, -.8, q.x)); }
        else { float r = length(q.xy); if (r > 1.) discard; al = smoothstep(1., .82, r) * (.5 + .5 * smoothstep(.2, .95, r)) * k.y; c = mix(vec3(.12, .4, .1), vec3(.9, .7, .25), luck) * (.55 + .45 * sin(T * .6 + luck * 60.)); gl_FragColor = vec4(c * al, al * .4) * open; return; }
        al *= k.w * (1. - .3 * k.z); c *= 1. - .5 * calm; gl_FragColor = vec4(c * al, al) * open;
      }`,
    uniforms: l => ({ sun: [l.cx - l.S * 1.5, l.cy - l.S * .35] }),
    sky: `floor_ = 0.; starry = 0.; grain *= .5; dust = .05; v = 0.; vec2 at = vec2(p.x / asp, 1. - p.y); vec4 t = texture2D(flora, at), g_ = texture2D(bed, at); vec3 own = ink[1] / max(max(ink[1].r, ink[1].g), max(ink[1].b, .001));
      // posts of an old wooden wall, the sun in the gaps between them; a pane that still has the light; leaves, far and dim
      vec3 wall = mix(vec3(.007, .012, .015), vec3(.02, .036, .034), cloud(p * vec2(2.2, 1.4) + seed)); float gap = 0., U = (p.x - seat.x) / seat.z; for (int i = 0; i < 6; i++) { float n = float(i), h_ = hash(vec2(n, 8.)), x0 = -2.95 + .46 * n + .12 * sin(n * 5.) + (n > 3.5 ? 2.35 : 0.), w_ = .018 + .03 * h_, e = abs(U - x0); wall *= 1. - .55 * smoothstep(w_ * 5., w_ * 3., abs(U - x0 - w_ * 4.)); gap += smoothstep(w_ * 1.5, w_ * .5, e) * smoothstep(.42, .7, noise(vec2(n * 7., p.y * 5.6 + T * .03)) * .62 + .38 * noise(vec2(n * 3. + p.x * 60., p.y * 26.))) * (.35 + .65 * h_) * smoothstep(1.02, .2 + .4 * h_, p.y); }
      wall += vec3(1., .7, .3) * gap * .5; float plank = smoothstep(.03, 0., abs(p.x - asp + .075) - .032), slats = .72 + .28 * smoothstep(-.2, .6, sin(p.y * 90. + noise(p * 9.) * 2.)); wall = mix(wall, vec3(.95, .56, .22) * (.12 + .75 * smoothstep(.12, .55, p.y) * smoothstep(1.05, .7, p.y)) * (.7 + .5 * noise(vec2(p.x * 160., p.y * 5.))) * (.45 + .55 * smoothstep(.36, .6, noise(vec2(3. + p.x * 12., p.y * 7. + T * .02)) + .1)), plank * wide);
      float leafy = smoothstep(.5, .74, cloud(p * vec2(9., 12.) + 3. + .12 * vec2(sin(T * .6 + p.y * 7.), cos(T * .5 + p.x * 6.)))) * smoothstep(.42, .7, cloud(p * 2.3 + seed * 1.7)); wall += vec3(.055, .15, .06) * leafy * (.5 + 1.2 * noise(p * 30.)); vec2 g2 = (p - vec2(asp - .24 * wide - .02, .87)) / vec2(.2, .17); float glass = exp(-dot(g2, g2) * 1.5) * (.6 + .3 * noise(p * vec2(26., 34.)) + .35 * noise(p * 9. + T * .06)) * mix(.6, 1., smoothstep(1., 1.5, asp)); wall += vec3(1., .7, .28) * glass * .5;
      float haze_ = pow(noise(vec2((p.y + p.x * .5) * 4.4 + seed, T * .06)), 2.); wall += vec3(.7, .4, .17) * haze_ * .34 * exp(-abs(U + 1.5) * .9) * smoothstep(1., .1, p.y);
      wall = mix(wall, own * dot(wall, vec3(.4)), .04); vec3 mist = (g_.rgb * 1.1 + g_.rgb * g_.rgb * 2.6) * vec3(1.16, .98, .78); vec3 c1 = wall * (1. - t.a) + t.rgb * .84; over = vec4(1. - (1. - min(c1, 1.)) * (1. - min(mist, 1.)), 1.); open_ = (1. - t.a); dust += .5 * dot(g_.rgb, vec3(.3));`,
    plant(add, { asp, cx, cy, S, foot, slim }) {
      const [rnd, near, bell] = dice(11), all = [], put = (z, f) => all.push([z, f]), k = slim ? .8 : 1;
      const bract = (x, y, z, r, turn, tilt, roll, hue, lit, blur, falls) => { const l = rnd(); put(z, () => add.strip(3, (t, u) => [u, t, 0, l, x, y, z, r, turn, tilt, roll, hue, lit, blur, 0, falls || 0])); };
      const leaf = (x, y, z, r, lit, blur) => { const l = rnd(), t = rnd() * TAU, i = near(-.5, .7), o = near(-.9, .9), h = rnd(); put(z, () => add.quad((u, v) => [u, v * .5 + .5, 1, l, x, y, z, r, t, i, o, h, lit, blur, 0, 0])); };
      const flower = (x, y, z, r, hue, lit, blur) => {
        const from = rnd() * TAU, open = near(.1, .85), lean = near(0, .5), aim = rnd() * TAU; for (let i = 0; i < 3; i++) { const a = from + i / 3 * TAU + near(-.2, .2); bract(x, y, z + i * 1e-4, r * near(.85, 1.12), a, open + lean * cos(a - aim), near(-.55, .55), hue + near(-.08, .08), lit * near(.75, 1.1), blur); }
        if (rnd() < .4) { const l = rnd(), g = rnd() * TAU; put(z + 5e-4, () => add.quad((u, v) => [u, v, 2, l, x, y, z, r * .17, g, open * .4, 0, 0, lit, blur, 0, 0])); }
      };
      const twig = (p, q, z, w, lit) => { const l = rnd(); put(z, () => add.quad((u, v) => [u, v * .5 + .5, 3, l, p[0], p[1], z, w, q[0], q[1], 0, 0, lit, 0, 0, 0])); }, blade = (x, y, w, dir, len, bend, z, lit) => { const l = rnd(); put(z, () => add.strip(12, (t, v) => [v, t, 5, l, x, y, z, w, dir, len, bend, 0, lit, 0, 0, 0])); };
      // The bush, in units of the cat: a dome that hangs over it like a porch and pours down on the side of the sun.
      const kx = min(1, (cx - (slim ? 0 : asp < 1.25 ? .245 : .16)) / (2.02 * S)), ky = max(1, min(1.3, cy / S / 1.5)), X = u => cx + u * S * (u < 0 ? kx : 1), Y = v => cy + v * S * (v < 0 ? ky : 1), bumps = v => .09 * sin(v * 5.1 + 1.) + .06 * sin(v * 11.3), west = v => v < .2 ? .35 - 2.12 * sqrt(max(0, 1 - ((v - .2) / 1.78) ** 2)) + bumps(v) : -1.78 - .5 * (v - .2) + bumps(v), under = u => u < -1.55 ? .78 + .3 * (u + 1.55) : u < -.7 ? .78 - 1.05 * (u + 1.55) : u < 1. ? -.1 : u < 1.9 ? -.1 + 1.2 * (u - 1) : 1.;
      const within = (u, v) => v < under(u) && u > west(v), right = (asp - cx) / S + .1, spot = () => { for (let i = 0; i < 400; i++) { const u = near(-2.2, right), v = near(-1.75, 1.05); if (within(u, v)) return [u, v]; } return [0, -1]; }, sunny = (u, v) => max(.06, min(1, 1.1 - (u - west(v)) * .92)), n = q => round(q * (slim ? .6 : 1));
      for (let i = 0; i < n(1250); i++) { const [u, v] = spot(), e = sunny(u, v); leaf(X(u + near(-.05, .05)), Y(v), near(-.9, -.35), near(.02, .037) * k, e * near(.25, 1.1), 0); }
      for (let i = 0; i < 26; i++) { const [u, v] = spot(); twig([X(u), Y(v)], [X(u + near(-.5, .3)), Y(v + near(-.1, .45))], -.4, .0022, .3); }
      // the blossom comes in heads, crowded at the edge, with dark leaves showing between them further in
      const heads = []; for (let i = 0; i < 1600 && heads.length < n(96); i++) { const [u, v] = spot(), e = sunny(u, v); if (rnd() > .22 + .9 * e || heads.some(h => hypot(h[0] - u, h[1] - v) < .19 + .05 * (1 - e))) continue; heads.push([u, v, e]); }
      const head = (u, v, e, w, many, z0) => { for (let i = 0; i < many; i++) { const a = rnd() * TAU, d = sqrt(rnd()), dx = cos(a) * d, dy = sin(a) * d, face = min(1, max(0, .56 - dx * .5 - dy * .34)), up = sqrt(max(0, 1 - d * d)); flower(X(u) + dx * w * S, Y(v) + dy * w * S * .9, z0 + up * .12, near(.0165, .0225) * k, min(1, max(0, .16 + .42 * (1 - e) + .24 * (1 - face) + near(-.1, .1))), e * (.12 + 1.85 * face ** 1.3) * (.5 + .5 * up), 0); if (rnd() < .4) leaf(X(u) + dx * w * S * 1.4, Y(v) + dy * w * S * 1.35, z0 + up * .08 - .02, near(.018, .032) * k, e * face * .9, 0); } };
      heads.forEach(([u, v, e]) => { const w = near(.095, .15) * (.85 + .3 * e); head(u, v, e, w, round((9 + 17 * e) * (slim ? .75 : 1)), near(-.15, .15)); });
      // a spray that stands clear of it on the other side and has the sun to itself, and a few loose ends
      for (const [u, v, w, e] of [[1.42, -1.02, .16, .95], [1.6, -.84, .12, .85], [1.3, -1.2, .1, .9], [-1.98, .82, .09, 1], [-1.9, .95, .05, 1], [-1.72, -.92, .09, 1]]) head(u, v, e, w, round(150 * w), .3); twig([X(.95), Y(-.7)], [X(1.4), Y(-1.05)], .1, .003, .7);
      // the grass in front of the bright pane, the ground, and what has fallen on it
      for (let i = 0; i < n(74); i++) { const x = near(slim ? asp * .7 : cx + S * .85, asp + .14), h = near(.16, .5) * (slim ? .55 : 1) * (.55 + .5 * (x - cx) / (asp - cx)); blade(x, 1.03, near(.0024, .0055), -PI / 2 + near(-.55, .5), h, near(-.7, .7), .8 + rnd() * .2, near(.3, 1)); } for (let i = 0; i < n(30); i++) blade(near(cx - S * 2.1, cx + S * .6), 1.02, near(.0018, .0036), -PI / 2 + near(-.6, .6), near(.05, .15), near(-.8, .8), .8, near(.2, .8));
      for (let i = 0; i < n(64); i++) { const x = near(cx - S * 2.1, cx + S * 1.3), y = near(foot + S * .16, 1.); bract(x, y, .5, near(.009, .016) * k, near(-.5, .5) + (rnd() < .5 ? PI : 0), near(1., 1.35), near(-.4, .4), near(.1, .6), near(.15, .8) * (1.2 - (y - foot) * 1.5), .02); }
      for (let i = 0; i < 26; i++) { const l = rnd(), x = near(0, asp * .62), y = near(.02, .75), r = near(.006, .02), al = near(.05, .22); put(-2, () => add.quad((u, v) => [u, v, 4, l, x, y, -2, r, 0, 0, 0, al, 1, 0, 0, 0])); }
      for (let i = 0; i < (slim ? 9 : 20); i++) bract(near(cx - S * 1.9, asp), near(-.1, .3), 3, .017 * k * near(.8, 1.2), rnd() * TAU, 0, 0, near(.1, .7), near(.5, 1.1), 0, 1);
      heads.forEach(([u, v, e], i) => { if (!slim || i % 2) bract(X(u) + near(-.03, .03), Y(v) + near(-.03, .03), 3, .017 * k * near(.7, 1.15), rnd() * TAU, 0, 0, near(.1, .7), .5 + .6 * e, 0, 2); });      // only seen while it flowers
      all.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
    }
  };

  // ---- snow crystals, some of them kept in bubbles ----
  // Eight crystals are cut once: red and green lean of the surface, blue its engraving, and where there is ice.
  STAGES.frost = {
    size: [2048, 1024],
    bake: `precision highp float; varying vec2 at; ${TOOLS}
      float rod(vec2 p, vec2 a, vec2 b, float r0, float r1) { vec2 e = b - a, w = p - a; float t = clamp(dot(w, e) / dot(e, e), 0., 1.); return length(w - e * t) - mix(r0, r1, t); }
      float hexa(vec2 p, float r) { p = abs(p); return max(p.x * .866 + p.y * .5, p.y) - r; }
      // one sixth of it, folded: an arm along x with its branches, plates and a heart
      vec2 ice(vec2 p, float k) {
        float an = atan(p.y, p.x), r = length(p); an = abs(mod(an + .5236, 1.0472) - .5236); vec2 q = r * vec2(cos(an), sin(an)); float kind = mod(k, 4.), R = .86, d = rod(q, vec2(0.), vec2(R, 0.), .036, .018), line_ = abs(q.y) - .004;
        for (int i = 0; i < 6; i++) { float n = float(i), x = .2 + n * .125 + .03 * (hash(vec2(k, n)) - .5), l = (kind < .5 ? .3 * sin(3.14 * (.15 + x * .85)) : kind < 1.5 ? .36 * (1. - x) + .05 : kind < 2.5 ? .24 * x + .04 : .12 + .2 * hash(vec2(k, n + 9.))) * (.75 + .5 * hash(vec2(k + 3., n))), w = .021 - .001 * n; vec2 a = vec2(x, 0.), b = a + l * vec2(.5, .866); d = min(d, rod(q, a, b, w, w * .55)); line_ = min(line_, abs(dot(q - a, vec2(-.866, .5))) - .003 + step(l, dot(q - a, vec2(.5, .866))) + step(dot(q - a, vec2(.5, .866)), 0.)); if (kind > 1.5) { vec2 c = q - b; d = min(d, hexa(vec2(c.y, c.x), .034 + .02 * hash(vec2(k, n + 5.)))); } }
        float heart = kind < .5 ? .16 : kind < 1.5 ? .24 : kind < 2.5 ? .3 : .2, plate = hexa(q.yx, heart); d = min(d, plate); if (kind > .5 && kind < 2.5) { vec2 c = q - vec2(R - .1, 0.); d = min(d, hexa(c.yx, .1 + .03 * kind)); line_ = min(line_, abs(hexa(c.yx, .06)) - .003); }
        if (kind > 2.5) { float fan = max(q.x - .74, max(abs(q.y) - .1 - .34 * (q.x - .3), .3 - q.x)); d = min(d, fan); line_ = min(line_, abs(fan + .035) - .003); }
        line_ = min(line_, min(abs(plate + .05), abs(plate + .1)) - .003); return vec2(d, line_);
      }
      float relief(vec2 p, float k) { vec2 e = ice(p, k); float d = -e.x, h = smoothstep(0., .034, d) * .034 + .3 * smoothstep(0., .012, d) * .012; return h - .009 * smoothstep(.007, 0., e.y) + .0035 * (noise(p * 46. + k * 9.) - .5) + .002 * noise(p * 120.); }
      void main() {
        vec2 g = at * vec2(4., 2.), i = floor(g), p = (fract(g) - .5) * 2.12; float k = i.x + i.y * 4., s = .006; vec2 e = ice(p, k); float h = relief(p, k), hx = relief(p + vec2(s, 0.), k) - h, hy = relief(p + vec2(0., s), k) - h;
        gl_FragColor = vec4(clamp(vec2(hx, hy) / s * .42 + .5, 0., 1.), clamp(.3 + 8. * h + .5 * smoothstep(.006, 0., e.y), 0., 1.), smoothstep(.006, -.006, e.x));
      }`,
    vert: `precision highp float; attribute vec4 a, b, c, d; uniform vec2 size, lamp; uniform float T, asp; varying vec4 q, k; varying vec3 X, Y; varying vec2 P_; ${TOOLS}
      void main() {
        q = a; vec2 C = b.xy; float id = a.w * 40., rise = c.z; k = vec4(b.w * size.y, c.w, d.x, d.y);
        if (rise > 0.) { float t = mod(T * rise + a.w * 1.5, 1.5) / 1.5; C.y = 1.22 - 1.46 * t; C.x += .022 * sin(T * .43 + id) + .012 * sin(T * 1.1 + id * 2.) + .03 * sin(C.y * 5. + id); }
        else C += .004 * vec2(sin(T * .4 + id), cos(T * .33 + id));
        float turn = c.x + T * d.z, t1 = d.w * sin(T * .31 + id) + c.y, t2 = d.w * cos(T * .27 + id * 1.7) + c.y * .6; X = vec3(cos(turn), sin(turn), 0.); Y = vec3(-sin(turn), cos(turn), 0.);
        X = vec3(X.x * cos(t1), X.y * cos(t2), X.x * sin(t1) + X.y * sin(t2)); Y = vec3(Y.x * cos(t1), Y.y * cos(t2), Y.x * sin(t1) + Y.y * sin(t2)); vec2 P = C + (a.z < .5 ? X.xy * a.x + Y.xy * a.y : a.xy) * b.w;
        P_ = P; gl_Position = vec4(P.x / asp * 2. - 1., 1. - P.y * 2., 0., 1.);
      }`,
    frag: `precision highp float; uniform sampler2D baked; uniform vec3 ink[6]; uniform vec2 lamp, gold; uniform float T, open; varying vec4 q, k; varying vec3 X, Y; varying vec2 P_; ${TOOLS}
      void main() {
        vec3 own = hueOf(ink[1]), ice_ = mix(vec3(.5, .74, 1.), own, .25), deep = mix(vec3(.05, .16, .36), own * .3, .35), amber = mix(ink[3], vec3(1., .72, .42), .75); float warm = exp(-dot((P_ - gold) * vec2(.8, 1.2), (P_ - gold) * vec2(.8, 1.2)) * 9.), near = exp(-dot(P_ - lamp, P_ - lamp) * 12.); vec3 c; float al;
        if (q.z < .5) {                          // a crystal
          float n = floor(k.y); vec2 uv = (q.xy / 1.06 * .5 + .5 + vec2(mod(n, 4.), floor(n / 4.))) * vec2(.25, .5); vec4 t = texture2D(baked, uv, k.z * 5.); if (t.a < .01) discard; vec2 g = (t.rg - .5) * 2.6 * (1. - .5 * k.z); vec3 N = normalize(cross(X, Y) * sign(cross(X, Y).z + .0001) - X * g.x - Y * g.y), L = normalize(vec3(-.45, -.72, .5)), H_ = normalize(L + vec3(0., 0., 1.));
          float dif = max(dot(N, L), 0.), spec = pow(max(dot(N, H_), 0.), 26.), rim = pow(1. - abs(N.z), 2.), low_ = max(dot(N, normalize(vec3(.35, .75, .4))), 0.);
          c = deep * (.5 + .8 * t.b) + ice_ * (dif * dif * .85 + .3 * rim) * (.55 + .75 * t.b) + vec3(.92, .97, 1.) * spec * 1.1 + amber * low_ * low_ * low_ * (.12 + 1.5 * warm) + prism(dot(N.xy, vec2(1.3, .9)) + n * .2) * rim * .16; c *= k.w * (1. + .7 * near); al = t.a * (.9 - .25 * t.b * (1. - dif)) * (1. - .45 * k.z);
        } else if (q.z < 1.5) {                  // a bubble: nothing but its rim, and what it mirrors
          vec2 e = q.xy; float an = atan(e.y, e.x), wob = 1. + .02 * sin(an * 2. + T * .9 + q.w * 40.) + .012 * sin(an * 3. - T * 1.3 + q.w * 90.), r = length(e) * 1.04 / wob, px = 2.4 / k.x + k.z * .3; if (r > 1.) discard; float body = smoothstep(1., 1. - px, r), limb = pow(r, 6.); vec3 N = vec3(e, sqrt(max(1. - r * r, 0.)));
          float sky_ = smoothstep(.72, .9, r) * smoothstep(.985, .93, r) * smoothstep(.2, 1., dot(normalize(e + .0001), normalize(vec2(-.55, -.85)))), under = smoothstep(.76, .92, r) * smoothstep(.98, .94, r) * smoothstep(.45, 1., dot(normalize(e + .0001), normalize(vec2(.5, .86)))), dot_ = smoothstep(.13, .06, length((e - vec2(-.42, -.5)) * vec2(1., 1.5))), dot2 = smoothstep(.05, .02, length(e - vec2(-.2, -.7)));
          float ring = exp(-pow((r - .95) / .02, 2.)); al = body * (.1 + .62 * limb); c = vec3(.004, .012, .035) * al * 1.4 + ice_ * (ring * .42 + sky_ * .75 + .05 * (1. - r)) * body + amber * under * (.35 + 1.4 * warm) * body + vec3(1.) * (dot_ * .85 + dot2 * .8) * body + prism(an * .3 + r * 2. + q.w) * limb * .12 * body; c *= k.w * (1. + .6 * near); gl_FragColor = vec4(c, al) * open * (1. - .4 * k.z); return;
        } else {                                 // a fleck of gold, or its blurred disc
          float r = length(q.xy); if (r > 1.) discard; float tw = .5 + .5 * sin(T * (.7 + q.w * 2.) + q.w * 90.); al = k.z > .3 ? smoothstep(1., .85, r) * (.35 + .4 * smoothstep(.3, .95, r)) : exp(-r * r * 5.) + .8 * exp(-abs(q.x) * 14.) * exp(-abs(q.y) * 3.) + .8 * exp(-abs(q.y) * 14.) * exp(-abs(q.x) * 3.); c = mix(amber, vec3(1., .93, .82), step(.7, q.w)) * al * k.w * (.35 + .65 * tw); gl_FragColor = vec4(c, 0.) * open * smoothstep(1., .8, r); return;
        }
        gl_FragColor = vec4(c * al, al) * open;
      }`,
    uniforms: l => ({ gold: [l.cx - l.S * .9, l.foot - l.S * .1] }),
    sky: `floor_ = 0.; starry = 0.; grain *= .35; dust = .16 + .2 * smoothstep(.2, 1., p.y); v = 0.; vec2 at = vec2(p.x / asp, 1. - p.y); vec4 t = texture2D(flora, at), g_ = texture2D(bed, at); vec3 own = ink[1] / max(max(ink[1].r, ink[1].g), max(ink[1].b, .001));
      float shaft = pow(noise(vec2((p.x + p.y * .16) * 6. + seed, T * .05)), 2.); vec3 deep_ = mix(vec3(.05, .135, .28), vec3(.014, .04, .1), smoothstep(-.05, .9, p.y)) * (.8 + .4 * cloud(p * 1.6 + seed)) + vec3(.05, .11, .2) * shaft * smoothstep(.8, -.1, p.y); deep_ = mix(deep_, own * dot(deep_, vec3(.3, .4, .5)) * 1.25, .4);
      vec2 w_ = p - vec2(seat.x - seat.z * .9, seat.y + seat.z * 1.05); deep_ += mix(ink[3], vec3(1., .6, .3), .6) * exp(-dot(w_, w_) * 14.) * .1; over = vec4(1. - (1. - min(deep_ * (1. - t.a) + t.rgb, 1.)) * (1. - min(g_.rgb * .45 + g_.rgb * g_.rgb * .8, 1.)), 1.); open_ = 1. - t.a;`,
    plant(add, { asp, cx, cy, S, foot, slim }) {
      const [rnd, near, bell] = dice(41), all = [], put = (z, f) => all.push([z, f]), k = slim ? .72 : 1;
      const crystal = (x, y, z, r, o = {}) => { const l = o.l ?? rnd(), n = Math.floor(rnd() * 8) + .5, t = rnd() * TAU, i = near(-.5, .5) * (o.flat ?? 1), sp = near(-.22, .22) * (o.spin ?? 1); put(z, () => add.quad((u, v) => [u * 1.06, v * 1.06, 0, l, x, y, z, r, t, i, o.rise || 0, n, o.blur || 0, o.lit ?? 1, sp, o.sway ?? .5])); };
      const bubble = (x, y, z, r, o = {}) => { const l = o.l ?? rnd(); put(z, () => add.quad((u, v) => [u, v, 1, l, x, y, z, r, 0, 0, o.rise || 0, 0, o.blur || 0, o.lit ?? 1, 0, 0])); };
      const gem = (x, y, z, r, o = {}) => { const l = rnd(), rise = o.rise || 0; crystal(x, y, z, r * near(.5, .66), { ...o, l, rise, spin: 1.4 }); bubble(x, y, z + .001, r, { ...o, l, rise }); };      // the same luck, so they travel together
      const fleck = (x, y, z, r, o = {}) => { const l = rnd(); put(z, () => add.quad((u, v) => [u, v, 2, l, x, y, z, r, 0, 0, o.rise || 0, 0, o.blur || 0, o.lit ?? 1, 0, 0])); };
      const L = slim ? 0 : cx - S * 2.1, n = q => round(q * (slim ? .6 : 1));
      for (let i = 0; i < n(60); i++) crystal(near(0, asp), 0, -2 + rnd() * .5, near(.007, .02) * k, { rise: near(.008, .02), blur: near(0, .5), lit: near(.35, .8) });
      for (let i = 0; i < n(34); i++) bubble(near(L, asp), 0, -1 + rnd() * .5, near(.006, .022) * k, { rise: near(.02, .045), lit: near(.5, 1) });
      for (let i = 0; i < n(26); i++) crystal(near(L, asp), 0, -.5 + rnd() * .4, near(.02, .05) * k, { rise: near(.01, .022), blur: rnd() < .3 ? .25 : 0, lit: near(.75, 1.1) });
      // the ones that carry a crystal
      const lanes = slim ? [.08, .2, .84, .95, .7] : [(cx - S * 1.95) / asp, (cx - S * 1.55) / asp, (cx - S * 1.3) / asp, (cx + S * 1.35) / asp, (cx + S * 1.7) / asp, (cx - S * 1.75) / asp, .97];
      lanes.forEach((x, i) => gem(x * asp, 0, .1 + i * .01, near(.05, .085) * k, { rise: near(.012, .02) })); for (let i = 0; i < n(9); i++) gem(near(L, asp), 0, 0, near(.022, .038) * k, { rise: near(.018, .03) });
      // the drift they gather in: brighter in the middle, dark and blurred close to us
      for (let i = 0; i < n(128); i++) { const u = near(-.1, 1.1), x = u * asp, heap = .045 * sin(u * 7 + 1) + .03 * sin(u * 17), y = .9 + heap + near(-.05, .16), d = abs(x - (cx - S * .9)); crystal(x, y, 1 + (y - .8) * 3, near(.034, .1) * k * (y > .98 ? 1.3 : 1), { blur: y > 1 ? .3 : rnd() < .2 ? .15 : 0, lit: max(.24, 1.12 - d * .55) * (rnd() < .4 ? near(.26, .5) : near(.6, 1.12)), sway: .16, spin: .15, flat: 1.6 }); }
      for (let i = 0; i < n(16); i++) bubble(near(0, asp), near(.86, 1.02), 1.4 + rnd(), near(.012, .045) * k, { lit: near(.7, 1.1) });
      for (let i = 0; i < n(110); i++) { const x = cx - S * .9 + bell() * asp * .34, y = near(.8, .98) - abs(bell()) * .16; fleck(x, y, 1.2 + rnd(), near(.004, .013) * k, { lit: near(.4, 1.1) }); } for (let i = 0; i < n(26); i++) fleck(near(L, asp), near(.72, .98), 1.8, near(.008, .02) * k, { blur: .6, lit: near(.15, .4) }); for (let i = 0; i < n(46); i++) fleck(near(L, asp), 0, 1.3, near(.003, .007) * k, { rise: near(.02, .05), lit: near(.4, .9) });
      // very close, out of focus
      if (!slim) { crystal(asp - .06, .9, 5, .24, { blur: .62, lit: .5, sway: .2, spin: .2 }); crystal(cx - S * 2.3, 1.02, 5, .2, { blur: .6, lit: .45, sway: .2, spin: .2 }); gem(asp - .03, .3, 5.1, .15, { blur: .12, lit: .9, spin: .5 }); } else { crystal(asp * .95, .98, 5, .15, { blur: .6, lit: .5, sway: .2, spin: .2 }); gem(asp * .98, .2, 5.1, .08, { blur: .1 }); }
      all.sort((a, b) => a[0] - b[0]).forEach(q => q[1]());
    }
  };

  const CAST = (() => { const [rnd] = dice(12); return Array.from({ length: 26 }, () => [rnd(), rnd()]); })();

  // ---- a great cut stone hung from a golden bow, turning behind the cat, with amethyst growing inside; the light
  // that goes through it lands on the wall in small rainbows. Left of a line that never moves the picture is only as
  // fine as a mosaic: the stone turns through that line, out of small squares of colour and into focus ----
  STAGES.jewel = {
    frag: `precision highp float; varying vec2 at; uniform vec2 size, lamp, ends; uniform vec3 ink[6], seat; uniform vec4 gem, bow, dish, thrown[26], shape[26]; uniform vec2 hung; uniform float T, asp, open, heart, line; uniform vec3 stir; ${TOOLS} ${GLSL}
      // twenty triangles, with the twelve corners cut flat
      const float H = .7947, K = .9; float tN, tF, m1, m2, coarse; vec3 n1, n2;
      void slab(vec3 n, float h, vec3 o, vec3 d) { float a = dot(n, o), b = dot(n, d); b = abs(b) < 1e-4 ? 1e-4 : b; float u = (-h - a) / b, v = (h - a) / b, lo = min(u, v), hi = max(u, v), s = sign(b); if (lo > tN) { tN = lo; n1 = -s * n; } if (hi < tF) { tF = hi; n2 = s * n; } }
      void close_(vec3 n, float h, vec3 x) { float d = h - abs(dot(n, x)); if (d < m1) { m2 = m1; m1 = d; } else if (d < m2) m2 = d; }
      void cross_(vec3 o, vec3 d) { tN = -9.; tF = 99.; slab(vec3(.57735, .57735, .57735), H, o, d); slab(vec3(-.57735, .57735, .57735), H, o, d); slab(vec3(.57735, -.57735, .57735), H, o, d); slab(vec3(.57735, .57735, -.57735), H, o, d); slab(vec3(0., .35682, .93417), H, o, d); slab(vec3(0., -.35682, .93417), H, o, d); slab(vec3(.35682, .93417, 0.), H, o, d); slab(vec3(-.35682, .93417, 0.), H, o, d); slab(vec3(.93417, 0., .35682), H, o, d); slab(vec3(.93417, 0., -.35682), H, o, d); slab(vec3(0., .52573, .85065), K, o, d); slab(vec3(0., -.52573, .85065), K, o, d); slab(vec3(.52573, .85065, 0.), K, o, d); slab(vec3(-.52573, .85065, 0.), K, o, d); slab(vec3(.85065, 0., .52573), K, o, d); slab(vec3(.85065, 0., -.52573), K, o, d); }
      void edges(vec3 x) { m1 = m2 = 9.; close_(vec3(.57735, .57735, .57735), H, x); close_(vec3(-.57735, .57735, .57735), H, x); close_(vec3(.57735, -.57735, .57735), H, x); close_(vec3(.57735, .57735, -.57735), H, x); close_(vec3(0., .35682, .93417), H, x); close_(vec3(0., -.35682, .93417), H, x); close_(vec3(.35682, .93417, 0.), H, x); close_(vec3(-.35682, .93417, 0.), H, x); close_(vec3(.93417, 0., .35682), H, x); close_(vec3(.93417, 0., -.35682), H, x); close_(vec3(0., .52573, .85065), K, x); close_(vec3(0., -.52573, .85065), K, x); close_(vec3(.52573, .85065, 0.), K, x); close_(vec3(-.52573, .85065, 0.), K, x); close_(vec3(.85065, 0., .52573), K, x); close_(vec3(.85065, 0., -.52573), K, x); }
      // it hangs by one corner (ct, st bring that corner up) and turns on its thread
      const float ct = .8507, st = .5257;
      vec3 turn(vec3 v) { float a = T * .3 - stir.x, c = cos(a), s = sin(a); v = vec3(v.x * c + v.z * s, v.y, v.z * c - v.x * s); return vec3(v.x, v.y * ct - v.z * st, v.y * st + v.z * ct); }
      vec3 back_(vec3 v) { v = vec3(v.x, v.y * ct + v.z * st, v.z * ct - v.y * st); float a = T * .3 - stir.x, c = cos(a), s = sin(a); return vec3(v.x * c - v.z * s, v.y, v.z * c + v.x * s); }
      vec3 gild(float l) { return mix(vec3(.13, .07, .02), mix(vec3(.86, .56, .2), hueOf(ink[3]) * .8, .25), smoothstep(0., .6, l)) + vec3(1., .86, .56) * smoothstep(.55, 1., l) * .75; }
      vec3 band(float t) { vec3 c = clamp(1.12 - abs(vec3(t) - vec3(.2, .48, .8)) * 2.7, 0., 1.); c = c * c * (3. - 2. * c); return c + vec3(.4, 0., .1) * smoothstep(.8, .97, t) * smoothstep(1.06, .97, t); }      // red to violet
      // the room as the stone sees it: tall windows, a small blue one, gold below, violet all around
      float pane(vec3 d, vec3 n, float w) { return smoothstep(w, w + .03, dot(d, n)); }
      vec3 room(vec3 d) { return mix(vec3(.03, .012, .07), vec3(.16, .08, .3), .5 + .5 * d.y) * .75 + vec3(1., .96, .9) * (pane(d, vec3(-.48, .6, .64), .86) * 1.5 + pane(d, vec3(.55, .74, -.39), .9) * 1.3 + pane(d, vec3(-.1, .35, -.93), .93)) + vec3(.35, .62, 1.) * pane(d, vec3(.82, .22, .53), .9) * 1.3 + vec3(1., .5, .72) * pane(d, vec3(-.75, .1, -.65), .9) + vec3(.95, .55, .16) * pane(d, vec3(.1, -.94, .33), .74) * .6 + vec3(.55, .3, 1.) * pane(d, vec3(.6, -.5, -.62), .84) * .9 + vec3(.3, .9, .85) * pane(d, vec3(-.35, -.62, -.7), .93) * .6; }
      // light on its way through: it bounces inside until a face lets it out, each colour a little further aside. Gold where it meets a rib
      vec3 inside(vec3 x, vec3 d, out float rib) {
        float left = 1.; vec3 sum = vec3(0.); rib = 0.;
        for (int i = 0; i < 3; i++) { cross_(x + d * .002, d); x += d * (tF + .002); vec3 m = n2; edges(x); float w = smoothstep(.019, .009, m2) * left * (i < 1 ? .75 : .35); rib += w; left -= w; vec3 o = refract(d, -m, 1.49); if (dot(o, o) > .1) { float f = .05 + .95 * pow(1. - abs(dot(o, m)), 4.); vec3 r_ = refract(d, -m, 1.45), b_ = refract(d, -m, 1.54); sum += left * (1. - f) * vec3(room(back_(r_)).r, room(back_(o)).g, dot(b_, b_) > .1 ? room(back_(b_)).b : 0.); left *= f; } d = reflect(d, -m); left *= .92; }
        return sum + left * .05;
      }
      // amethyst, growing from the bottom of the stone: a fan of pointed prisms, three faces to each
      vec4 spikes(vec2 p) {
        vec4 o = vec4(0.);
        for (int i = 0; i < 17; i++) {
          float n = float(i), side = mod(n, 2.) * 2. - 1., f = floor((n + 1.) / 2.) / 8., h1 = hash(vec2(n, 5.)), h2 = hash(vec2(n, 10.)), a = side * 1.28 * (1. - f) + .14 * (h1 - .5), l = (.44 + .42 * h2) * (.72 + .5 * f), w = .052 + .05 * h1; if (young > .5) { float g_ = mix(.3, 1., pop(stir.y - .4 * h2 - .3 * (1. - f))); l *= g_; w *= .4 + .6 * min(1., g_); } vec2 b = vec2(side * .2 * (1. - f), 0.), d = vec2(sin(a), cos(a)), q = p - b; q = vec2(q.x * d.y - q.y * d.x, dot(q, d));
          float tip = l - abs(q.x) * 1.6, in_ = min(min(w - abs(q.x), (tip - q.y) * .53), q.y + .1), al = smoothstep(0., .005, in_); if (al <= 0.) continue; float bend = .32 * w, face = q.x < -bend ? .55 : q.x < bend ? 1. : .28, top_ = smoothstep(-.004, .004, q.y - (l - w * 1.6 - .015)), v = clamp(q.y / l, 0., 1.);
          face = mix(face, q.x < 0. ? 1.3 : .55, top_); float ridge = exp(-abs(abs(q.x) - bend) / .004) * (1. - top_) + exp(-in_ / .005), tw = .7 + .3 * sin(T * (.5 + h1) + n * 2.);
          vec3 c = mix(vec3(.1, .02, .22), mix(vec3(.66, .28, 1.), hueOf(ink[1]) * .9, .2), v * .9 + .3 * noise(q * vec2(26., 9.) + n * 5.) * v) * face * (.6 + .6 * v) + vec3(.92, .74, 1.) * ridge * (.16 + .5 * v) * tw; o = vec4(mix(o.rgb, c, al), max(o.a, al));
        } return o;
      }
      vec4 stone(vec2 q, float px) {
        vec2 z = vec2(q.x, -q.y); vec3 o = turn(vec3(0., 0., 5.)), e = normalize(vec3(z, -5.)), r = turn(e); cross_(o, r); if (tN > tF) return vec4(0.);
        vec3 X = o + r * tN, f1 = n1, w1 = back_(f1); edges(X); float e1 = m2, al = smoothstep(0., .012, tF - tN), a; vec3 mir = room(reflect(e, w1)), g = inside(X, refract(r, f1, 1. / 1.49), a);
        g = g * vec3(.66, .58, .78) + vec3(.4, .36, .8) * .035 * (1.2 + z.y);
        // the amethyst: every face shows it from a place of its own
        vec2 h_ = z * .96 + w1.xy * .13 + vec2(heart, .62); float beat = .84 + .16 * sin(T * .9); vec4 k = spikes(h_); g = mix(g, k.rgb * 1.35 * beat, k.a * .9); g += vec3(.5, .2, 1.) * exp(-dot(h_ - vec2(0., .2), h_ - vec2(0., .2)) * 3.) * .2 * beat;
        vec2 dr = h_ * 40. + w1.xy * 9., di = floor(dr), df = abs(fract(dr) - .5); float dh = hash(di), dk = smoothstep(1.05, .35, length((h_ - vec2(-.05, .34)) * vec2(.85, .9)) + .5 * noise(h_ * 6. + 3.)), lit_ = pow(.5 + .5 * sin(T * (1. + 2.4 * dh) + dh * 90. + dot(w1.xy, vec2(20., 14.))), 9.); vec3 dc = prism(hash(di + 7.)); g += (dc * dc * 1.1 + step(.8, hash(di + 3.)) * .9) * dk * lit_ * grown(stir.z - dh, .5) * (coarse > .5 ? 1. + 1.4 * dh : (2.4 * smoothstep(.2, .03, df.x + df.y) + exp(-df.x * 40.) * exp(-df.y * 9.) + exp(-df.y * 40.) * exp(-df.x * 9.)) * (.7 + 1.2 * dh));      // the druse: tiny faces of every colour, stars where the picture is sharp and whole tiles where it is not
        float fres = .05 + .95 * pow(1. - max(w1.z, 0.), 4.), lean = max(dot(w1, vec3(-.42, .62, .66)), 0.), rib1 = smoothstep(.0085 + px, .0085 - px, e1); g += vec3(.75, .5, .17) * a * .7 + (.012 + .2 * lean * lean * lean) * vec3(.74, .72, 1.) * (.6 + .7 * dot(X, vec3(-.3, .7, .2))); g = mix(g, mir, fres * .85) + band(fract(e1 * 2.6 + w1.x * .7 + w1.y)) * smoothstep(.11, .008, e1) * (.05 + .34 * lean * lean);
        float shine = .3 + .3 * dot(mir, vec3(.33)) + .42 * noise(X.xy * 4. + X.z * 3. + T * .2) + .3 * smoothstep(.007, .0, e1) + .8 * pow(.5 + .5 * sin(dot(w1, vec3(9., 5., 3.)) + 1.), 14.); return vec4(mix(g, gild(clamp(shine, 0., 1.)), rib1), al);
      }
      void main() {
        vec2 p = vec2(at.x * asp, 1. - at.y); float px = 1.2 / size.y, gr = gem.w, cell = gr / 30.; vec2 tip = gem.xy, C = hung, tile = (floor(p / cell) + .5) * cell; coarse = step(tile.x, line); p = mix(p, tile, coarse);
        // the wall: dark, with the light of the stone on it
        float away = length(p - C); vec3 c = mix(vec3(.022, .015, .034), vec3(.05, .03, .075), smoothstep(.9, .1, length((p - seat.xy) * vec2(.8, 1.)))) + vec3(.16, .09, .26) * exp(-away * 3.) * .34; c *= .9 + .2 * cloud(p * 3. + 4.);
        // small rainbows, thrown out by its faces: they sweep over the wall as it turns
        vec3 l = vec3(0.);
        for (int i = 0; i < 26; i++) {
          vec4 k = thrown[i], h = shape[i]; if (h.z <= 0.) continue; vec2 dir = k.zw, q = p - k.xy; q = vec2(dot(q, dir), q.x * dir.y - q.y * dir.x); q.y += q.x * (h.w - .5) * .9; float len = h.x, wid = h.y, on = h.z, t = q.x / len + .5, d = length(k.xy - C);
          if (abs(q.y) < wid * 2.4 && t > -.1 && t < 1.1) { float soft_ = .55 + .3 * d, box = smoothstep(wid * (1. + soft_), wid * (1. - soft_), abs(q.y) * (1. + 1.2 * pow(abs(t - .5), 2.))) * smoothstep(-.1, .2, t) * smoothstep(1.1, .8, t); vec3 hue_ = band(clamp(t, 0., 1.)); l += mix(hue_, vec3(dot(hue_, vec3(.4))), .26) * box * on * .74; }
          vec2 o = p - C; float al = dot(o, dir), ac = abs(o.x * dir.y - o.y * dir.x); if (al > gr * .8 && al < d + len * .5) l += mix(vec3(1.), band(h.w), .3) * smoothstep(1., .0, ac / (gr * .1 + al * wid / d)) * smoothstep(d + len * .5, d * .4, al) * smoothstep(gr * .8, gr * 1.5, al) * on * .035;
        } c += l;
        if (away < gr * 1.3) { vec4 s = stone((p - C) / gr, px / gr); float still_ = close_by(p, seat); s.rgb = mix(      // around the cat the glass is dark and smooth, with no ribs and no bright faces
         s.rgb, vec3(.034, .018, .07) + s.rgb * .07, still_ * .94); c = mix(c + vec3(.6, .4, 1.) * exp(-max(away / gr - .9, 0.) * 7.) * .05, s.rgb, s.a); }
        // the dish it all stands on, brushed gold with a thick lip
        vec2 f = (p - dish.xy) / dish.zw; float fr = length(f), fa = atan(f.y, f.x), dpx = px / dish.w, disc_ = smoothstep(1. + dpx, 1. - dpx, fr), brush = noise(vec2(fa * 12., fr * 70.)); c += vec3(.5, .3, .1) * exp(-max(fr - 1., 0.) * 3.6) * .13;
        vec2 f2 = f - vec2(0., .14); c = mix(c, gild(.36 - .3 * f.x + .3 * exp(-pow((f.x + .45) / .12, 2.))) * .62, smoothstep(1. + dpx, 1. - dpx, length(f2)) * (1. - disc_));
        vec3 top_ = gild(.2 + .34 * (.5 - .5 * f.x) + .16 * smoothstep(.5, -.9, f.y) + .07 * brush + .2 * pow(.5 + .5 * cos(2. * (fa - 2.5 + .1 * sin(T * .2))), 5.)) * .8; top_ += vec3(1., .82, .5) * smoothstep(.94, .97, fr) * .28 + band(clamp((f.x + .62 + .3 * f.y) * 2.6 + .5, 0., 1.)) * smoothstep(.5, .1, abs(f.y - .1)) * smoothstep(.3, .1, abs(f.x + .62 + .3 * f.y)) * .3; c = mix(c, top_, disc_);
        // the bow: up from the dish, over the cat and down to where the thread hangs
        if (bow.z > 0.) {
          vec2 q = (p - bow.xy) / bow.zw; float rr = length(q), a = atan(-q.y, q.x), d = (rr - 1.) * rr / max(length(q / bow.zw), 1e-4), w = .0088 * mix(1., .62, smoothstep(ends.x, ends.y, a)), on = smoothstep(ends.x - .008, ends.x, a) * smoothstep(ends.y + .008, ends.y, a); c += vec3(1., .66, .26) * exp(-abs(d) / .02) * on * .1;
          c = mix(c, gild(clamp(.42 + .5 * d / w * (cos(a) * -.6 + sin(a) * .8) + .2 * sin(a * 3. + 1. + T * .13), 0., 1.)), smoothstep(w + px, w - px, abs(d)) * on);
        }
        vec2 e = p - tip; float ball = length(e); c = mix(c, gild(.62 - (e.x + e.y) * 55.), smoothstep(.0115 + px, .0115 - px, ball));
        // the thread, its small beads, and the cap it holds the stone by
        vec2 v = (C - tip) / gem.z; float al = dot(e, v), ac = e.x * v.y - e.y * v.x, long_ = gem.z - gr * .95, bead = length(vec2(ac, (fract(al / .0125) - .5) * .0125)); if (al > .01 && al < long_) c = mix(c, gild(.62 - ac * 120.), max(smoothstep(.0038 + px, .0038 - px, bead), smoothstep(.0011 + px, .0011, abs(ac)) * .7)); vec2 cap = p - (tip + v * (long_ + .006)); c = mix(c, gild(.62 - cap.x * 40.), smoothstep(.013 + px, .013 - px, length(cap * vec2(1., .8))));
        gl_FragColor = vec4(c * open, 1.);
      }`,
    // where the stone hangs right now, and where each of its rainbows lands: middle and direction, then length, width, strength and slant
    // while it is young the stone hangs there dark, still turning a little; its crystals grow, and then the light comes out
    each(s, { gem }) {
      const { T } = s, t = since(s, gem[0], gem[1] + gem[2]), calm = grown(t, 2.6), stir = [1.2 * (1 - calm), t, t - .5], swing = (.045 + .05 * (1 - calm)) * sin(T * .62) + .02 * sin(T * 1.13), x = gem[0] + sin(swing) * gem[2], y = gem[1] + cos(swing) * gem[2], thrown = new Float32Array(104), shape = new Float32Array(104), step = (a, b, v) => { v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
      for (let i = 0; i < 26; i++) {
        const [h1, h2] = CAST[i], an = i * 2.39996 - T * .3, el = -.62 + 1.2 * (i * .618 + .13 - Math.floor(i * .618 + .13)), dz = cos(an) * sqrt(1 - el * el * .8); if (dz < .1) continue;
        const far = (.4 + .65 * h1 * h1) / dz, w = sin(an) * far, h = el * far, d = hypot(w, h); if (d > 2.2 || d < .01) continue; thrown.set([x + w, y + h, w / d, h / d], i * 4); shape.set([.05 + .062 * d + .03 * h1, .0075 + .01 * h2 + .005 * d, step(.1, .34, dz) * (.65 + .35 * sin(T * .5 + i * 2)) / (.8 + .7 * d * d) * grown(t - .6 - h2 * .8, .9), h2], i * 4);
      } return { hung: [x, y], thrown, shape, stir };
    },
    uniforms: l => {
      const { cx, cy, S, foot, asp, slim } = l, tall = asp < 1.25, dish = [cx, foot + S * .05, S * 1.24, S * .3], r = slim ? min(S * 1.42, asp * .47) : tall ? min(S * 1.62, asp * .37) : .4, x = slim ? cx : tall ? cx - S * .5 : cx - S * 1., y = slim ? cy - S * .02 : tall ? foot - r * .93 : .478, top = y - r * .95, thread = slim ? .012 : tall ? .045 : .024;
      const a0 = -.62, a1 = 2, right = min(max(S * 1.36, x + r * 1.16 - cx), asp - cx - .02), xr = cx + right, rx = (xr - x) / (1 - cos(a1)) , xc = xr - rx, tip = top - thread, ry = (foot + S * .02 - tip) / (sin(-a0) + sin(a1)), yc = tip + ry * sin(a1); return { gem: [x, tip, r * .95 + thread, r], bow: slim ? [0, 0, 0, 0] : [xc, yc, rx, ry], ends: [a0, a1], dish, heart: slim ? .5 : tall ? .2 : .1, line: slim ? cx - S * .62 : tall ? x - r * .47 : x - r * .4 };
    },
    sky: `floor_ = 0.; starry = 0.; grain *= .4; dust = .05; v = 0.; vec2 at = vec2(p.x / asp, 1. - p.y); vec4 t = texture2D(flora, at), g_ = texture2D(bed, at); vec3 mist = max(g_.rgb - .05, 0.); over = vec4(1. - (1. - min(t.rgb, 1.)) * (1. - min(mist * .6 + mist * mist * 1.5, 1.)), 1.); open_ = .5;`
  };

  // ---- an axis of light: bubble, sun, dish, lens and a spiral, hung on one ray over an old painted sky ----
  // The clouds are painted once: red for their heaps, green for where they gather, blue for the strokes of the brush.
  STAGES.halo = {
    size: [2048, 1024],
    bake: `precision highp float; varying vec2 at; ${TOOLS}
      float soft(vec2 p, float per) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); vec4 x = vec4(mod(i.x, per), mod(i.x + 1., per), i.y, i.y + 1.); return mix(mix(hash(x.xz), hash(x.yz), f.x), mix(hash(x.xw), hash(x.yw), f.x), f.y); }
      float heap(vec2 p, float per) { vec2 i = floor(p), f = p - i; float m = 1.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)), id = vec2(mod(i.x + g.x, per), i.y + g.y), o = g + .5 + .8 * (vec2(hash(id + 3.), hash(id + 71.)) - .5) - f; m = min(m, dot(o, o)); } return 1. - min(m, 1.); }
      void main() {
        vec2 p = at * vec2(8., 4.); vec2 w = p + .11 * vec2(soft(p * 2. + 9., 16.) - .5, soft(p * 2. + 31., 16.) - .5); float low = .5 * soft(w, 8.) + .27 * soft(w * 2. + 5., 16.) + .14 * soft(w * 4. + 9., 32.) + .09 * soft(w * 8. + 2., 64.);
        float h = .4 * heap(w * 1.5, 12.) + .28 * heap(w * 3. + 7., 24.) + .17 * heap(w * 6. + 3., 48.) + .1 * heap(w * 12. + 1., 96.) + .05 * heap(w * 24., 192.), stroke = .5 * soft(vec2(p.x * 9. + p.y * 5., p.y * 64.), 72.) + .5 * soft(vec2(p.x * 22. - p.y * 9., p.y * 150.), 176.); gl_FragColor = vec4(h, low, stroke, 1.);
      }`,
    frag: `precision highp float; varying vec2 at; uniform vec2 size; uniform vec3 ink[6], seat, axis; uniform vec4 ys; uniform float T, asp, open, hor; uniform sampler2D baked; ${TOOLS} ${GLSL}
      // how large each piece of the axis is by now, from the sea up
      float size_of(float y, float wait) { return young < .5 ? 1. : max(pop(since(vec2(axis.x, y)) - wait), .004); }
      vec3 amber, lilac, cream; float beat;
      // one bank of clouds: how thick it is there, and how much of the axis' light it catches. thr: how much of the sky it leaves free
      vec2 bank(vec2 p, vec2 drift, float zoom, float thr) {
        vec2 k = vec2(.2, .46) * zoom, q = p * k + drift; vec4 t = texture2D(baked, q); float h = t.r * .8 + t.g * .46; vec2 to = vec2(axis.x, ys.y - .1) - p; float far = length(to); to = normalize(to + vec2(0., -.35)); float h2 = dot(texture2D(baked, q + to * k * .03).rg, vec2(.8, .46)), h3 = dot(texture2D(baked, q + to * k * .09).rg, vec2(.8, .46));
        float edge = h - thr, lit = clamp(.3 + (h - h2) * 3.4 + (h - h3) * 2.2 + .5 * smoothstep(.12, .0, edge) - 1.1 * smoothstep(.05, .5, edge), 0., 1.); lit *= .52 + .95 * exp(-far * .8) + .95 * exp(-pow((far - beat) / .13, 2.)) * exp(-beat * .9); return vec2(smoothstep(0., .035, edge), lit * (.82 + .36 * t.b));
      }
      vec3 paint(float lit) { return mix(mix(mix(vec3(.052, .044, .056), vec3(.19, .125, .12), smoothstep(0., .26, lit)), vec3(.55, .345, .265), smoothstep(.2, .58, lit)), vec3(.98, .8, .62), smoothstep(.5, 1.05, lit)); }
      vec3 heaven(vec2 p) {
        float low_ = smoothstep(.15, .8, p.y), stroke = texture2D(baked, p * vec2(.42, .8) + .3).b, side = smoothstep(seat.x - .1, asp + .1, p.x), d = length((p - vec2(axis.x, ys.y)) * vec2(1., .9)); vec3 c = mix(vec3(.034, .03, .04), vec3(.16, .092, .068), low_ * .9) + mix(amber, cream, .3) * exp(-d * 3.4) * .13; c *= .72 + .56 * stroke;
        // little stars, scratched into the dark
        vec2 g = p * 46., i = floor(g), f_ = fract(g) - .2 - .6 * vec2(hash(i + 3.), hash(i + 5.)); float a = hash(i + 9.); c += cream * step(a, .13) * exp(-dot(f_, f_) * 260.) * (.5 + .5 * sin(T * (.6 + 5. * a) + a * 300.)) * (1. - low_) * .8;
        // a tower of cloud far behind on the right, then the long low bank over the sea
        vec2 b = bank(p, vec2(T * .002 + .13, .37), .72, 1. - .32 * side * smoothstep(.0, .45, p.y) + .3 * smoothstep(.45, .0, p.y)); c = mix(c, paint(b.y * .86) * .92, b.x * .9);
        b = bank(p, vec2(T * .0042 + .41, .09), 1.05, mix(1.5, .72, smoothstep(.36, .74, p.y)) - .05 * side); c = mix(c, paint(b.y), b.x); c *= .5 + .5 * smoothstep(.02, .3, abs(p.x - axis.x)); return c * (.84 + .32 * stroke);
      }
      // the chart of the heavens, engraved in gold around the sun: rings, ticks, and small moons that go round
      vec3 chart(vec2 p, float px) {
        vec2 v = p - vec2(axis.x, ys.y); float r = length(v), an = atan(v.y, v.x); vec3 l = vec3(0.);
        for (int i = 0; i < 5; i++) {
          float n = float(i), R = .36 + .175 * n + .02 * sin(n * 7.), way = mod(n, 2.) * 2. - 1., tr = an + T * .03 * way / (1. + .3 * n), e = abs(r - R), fade = .34 + .12 * sin(n * 3.); l += amber * smoothstep(px * 1.5, 0., e) * fade; if (n < .5 || n > 2.5 && n < 3.5) { float m = n < .5 ? 72. : 144., t = abs(fract(tr / 6.28318 * m) - .5) / m * 6.28318 * R, big_ = step(abs(fract(tr / 6.28318 * m / 6.) - .5), .5 / 6.); l += amber * smoothstep(px * 1.4, 0., t) * smoothstep(.009 + .009 * big_, .006 + .009 * big_, abs(r - R - .012)) * fade * .9; }
          if (n > .5 && n < 1.5) l += amber * smoothstep(px * 1.6, 0., abs(r - R - .012)) * step(.5, fract(tr / 6.28318 * 90.)) * fade;
          for (int j = 0; j < 2; j++) { float m = float(j), t = T * .06 * way / (1. + .4 * n) + n * 2.1 + m * 3.6, s_ = .008 + .007 * hash(vec2(n, m)); vec2 c = v - R * vec2(cos(t), sin(t)); float d = length(c); if (d < s_ * 5.) { float phase = length(c + s_ * .75 * vec2(cos(n + m * 2.), .3)) / s_; l += mix(cream, lilac, hash(vec2(m, n))) * (smoothstep(s_ + px, s_ - px, d) * (.22 + .9 * smoothstep(.8, 1.25, phase)) + exp(-d / s_ * 1.6) * .16); } }
        }
        for (int i = 0; i < 12; i++) { float a = float(i) * .5236 + T * .006, k = abs(sin(an - a)) * r; l += amber * smoothstep(px * 1.2, 0., k) * step(0., cos(an - a)) * smoothstep(.36, .5, r) * smoothstep(1.2, .5, r) * .1; }
        return l;
      }
      float star(vec2 p, float r) { return exp(-abs(p.x) / (r * .05)) * exp(-abs(p.y) / (r * .5)) + exp(-abs(p.y) / (r * .05)) * exp(-abs(p.x) / (r * .5)) + exp(-dot(p, p) / (r * r * .02)); }
      void main() {
        vec2 p = vec2(at.x * asp, 1. - at.y); float k = axis.y, dx = p.x - axis.x, px = 1.4 / size.y; amber = mix(vec3(1., .66, .4), ink[3], .3); lilac = mix(vec3(.6, .68, 1.), ink[4], .25); cream = vec3(1., .92, .84); beat = fract(T / 9.) * 2.4;      // every nine seconds the sun gives a beat, which travels out through the clouds
        // the painting: a sky, a far shore, and the sky again in the water
        float shore_ = hor + .1 + .012 * noise(vec2(p.x * 7., 2.)) + .004 * noise(vec2(p.x * 40., 5.)), wet = p.y - shore_, land = smoothstep(-.002, .003, wet), near_ = close_by(p, seat); vec3 c;
        if (wet < .003) { c = heaven(p) + chart(p, px) * smoothstep(0., -.12, wet) * (1. - .9 * near_) * 1.25; float hill = shore_ - .012 - .035 * noise(vec2(p.x * 3.1 + 4., 7.)) * smoothstep(.1, .5, abs(p.x - axis.x)) - .008 * noise(vec2(p.x * 26., 1.)); c = mix(c, vec3(.05, .032, .032) + amber * .1 * exp(-abs(dx) * 3.), smoothstep(-.002, .003, p.y - hill)); }
        else { float z = .05 / (wet + .03), wave = noise(vec2(p.x * 7. * z + T * .1, z * 34. - T * .8)) - .5, fine = noise(vec2(p.x * 22. * z, z * 90. - T * 1.7)) - .5; c = heaven(vec2(p.x + wave * .05, shore_ - wet * 1.5 - .02 + wave * .05 + fine * .02)) * vec3(.5, .47, .5) * (.75 + .8 * smoothstep(-.1, .4, wave + fine * .6)); c = mix(c, vec3(.02, .016, .02), smoothstep(.0, .3, wet) * .55); c += amber * smoothstep(.32, .5, fine + wave * .4) * exp(-abs(dx) * 2.) * .16; }
        // others like it, far off, standing along the horizon
        for (int i = 0; i < 6; i++) { float n = float(i), h1 = hash(vec2(n, 4.)), x = p.x - (n < 2.5 ? axis.x - .16 - .19 * n : axis.x + .2 + (n - 3.) * (asp - axis.x) * .37 + .05 * h1), tall = .05 + .1 * h1, up = shore_ - .008 - p.y, u = clamp(up / tall, 0., 1.); float glow_ = exp(-abs(x) / .0011) * step(0., up) * smoothstep(1., .8, up / tall) + exp(-dot(vec2(x, up - tall), vec2(x, up - tall)) * 9e4) * 1.4 + .35 * exp(-length(vec2(x, up - tall * .62)) / .004) + .5 * exp(-abs(length(vec2(x, up - tall)) - .009 - .006 * h1) / .0012); c += mix(amber, lilac, h1) * glow_ * (.4 + .25 * sin(T * (.5 + h1) + n * 2.)) * (1. - .8 * near_) + amber * step(up, 0.) * exp(-abs(x + .004 * sin(p.y * 160. - T * 2.)) / .003) * exp(up * 16.) * .22; }
        c *= 1. - .35 * near_;
        vec3 l = vec3(0.); float glassy = 0.; float ray = smoothstep(ys.x - .06 * k, ys.x + .02, p.y) * smoothstep(1.05, .9, p.y), flow = .55 + .7 * noise(vec2(p.y * 9. + T * .6, 1.)); if (young > .5) { float top_ = mix(1.1, ys.x - .25, grown(since(vec2(axis.x, 1.)) - .1, 1.1)); ray *= smoothstep(top_ - .01, top_ + .12, p.y) * (1. + 3. * exp(-abs(p.y - top_) * 9.) * (1. - grown(spring.z - 2., 1.5))); } l += (cream * exp(-abs(dx) / (.0017 * k)) * .95 + mix(amber, lilac, .5 + .5 * sin(p.y * 7. - T * .4)) * exp(-abs(dx) / (.013 * k)) * .3 + amber * exp(-abs(dx) / (.07 * k)) * .06) * ray * flow;
        // the bubble, dented by what lives in it
        vec2 e = (p - vec2(axis.x + .004 * sin(T * .5), ys.x + .006 * sin(T * .7))) / (.112 * k * size_of(ys.x, .7)); float an = atan(e.x, e.y), dent = .2 * pow(.5 + .5 * sin(T * .23), 2.) * exp(-an * an * 5.), r = length(e) / (1. + .03 * sin(an * 2. + T * .8) + .02 * sin(an * 3. - T * 1.1) - dent);
        if (r < 1.) { float limb = pow(r, 5.); c *= mix(.66, .92, limb); l *= .75; l += (mix(amber, lilac, .5 + .5 * sin(an * 2. + T * .3)) * .5 + prism(an * .28 + r * 1.6 + T * .02) * .3) * limb * .62 + cream * (exp(-pow((r - .975) / .016, 2.)) * .5) + vec3(1.) * (smoothstep(.15, .05, length((e - vec2(-.5, -.52)) * mat2(.8, -.6, .6, .8) * vec2(1., 2.))) * .85 + smoothstep(.09, .03, length((e - vec2(.56, .5)) * vec2(1., 1.5))) * .55); float arch = abs(length((e - vec2(0., .95)) * vec2(1., 1.15)) - .5); l += amber * exp(-arch / .02) * step(e.y, .92) * .45 + cream * star(e - vec2(0., -.02), .55 + .08 * sin(T * 1.7)) * .95; }
        // the sun: a core, hair-thin rays, a ring of dots
        e = (p - vec2(axis.x, ys.y)) / (.082 * k * size_of(ys.y, .5)); r = length(e); an = atan(e.y, e.x); float id = floor((an + 3.14159 + T * .05) / 6.28318 * 72.), f_ = fract((an + 3.14159 + T * .05) / 6.28318 * 72.) - .5, long_ = .62 + .3 * hash(vec2(mod(id, 72.), 2.)) + .1 * sin(T * .9 + id * 1.9), hair_ = exp(-pow(f_ * r * 6.28 / 72. / .011, 2.)) * smoothstep(long_ + .08, long_ - .1, r) * smoothstep(.3, .42, r);
        l += mix(cream, lilac, .35) * (exp(-r * r * 11.) * 1.05 + exp(-r * 3.4) * .3) + mix(amber, cream, .55) * hair_ * .8; float g2 = fract((an - T * .035) / 6.28318 * 60.) - .5; l += amber * smoothstep(.02, .008, length(vec2(g2 * r * 6.28 / 60., r - 1.16))) * .8 + cream * exp(-abs(e.y) / .012) * exp(-abs(e.x) / .8) * .42 + amber * exp(-pow((r - .36) / .02, 2.)) * .3;
        // the dish: a fluted rim of glass, milk turning in it, and the splash of the ray
        float tilt = .3 + .05 * sin(T * .31); e = (p - vec2(axis.x, ys.z + .004 * sin(T * .6))) / (.17 * k * size_of(ys.z, .35)); e.x += .05 * sin(T * .27) * e.y; vec2 q = vec2(e.x, e.y / tilt); an = atan(q.y, q.x); r = length(q); float flute = .5 + .5 * cos(an * 44. + T * .35), R = 1. + .035 * flute * smoothstep(-.4, .6, .3 + .5 * sin(T * .19)) + .03 * sin(an * 3. + T * .5), front = .5 + .5 * sin(an), wall = smoothstep(1.02, .98, r / R);
        float bowl = smoothstep(1., .96, length(vec2(e.x, (e.y - .06) / (e.y > .06 ? tilt * 1.55 : tilt))) / R); if (bowl > .01) { glassy = bowl; c *= 1. - .3 * bowl; float under_ = bowl * (1. - wall); l += mix(amber, lilac, .5 + .5 * e.x) * under_ * (.1 + .3 * pow(abs(e.x), 3.) + .12 * flute); }
        if (r < 1.2) { float milk = cloud(vec2(an * 1.4 + 1.6 * r - T * .22, r * 3.2) + 4.) * .6 + cloud(q * 2.2 + vec2(sin(T * .2), cos(T * .17)) * .8) * .7, in_ = smoothstep(.93, .8, r / R); l += mix(lilac, cream, smoothstep(.5, .0, r)) * in_ * (smoothstep(.45, .95, milk) * .5 + exp(-r * r * 9.) * .85 + .05); float rim = exp(-pow((r / R - .965) / .042, 2.)); l += mix(amber, cream, .35 + .4 * flute) * rim * (.3 + .55 * flute) * (.5 + .6 * front) + cream * exp(-pow((r / R - 1.) / .012, 2.)) * .5; l += prism(an * .5 + r) * rim * .12; }
        // the lens: a ring that keeps turning over, with smoke curled inside
        float over_ = T * .21, thin_ = .24 + .7 * abs(cos(over_)), lean = -.75 + .3 * sin(T * .17); e = (p - vec2(axis.x + .006 * k * sin(T * .4), ys.w)) / (.098 * k * size_of(ys.w, .2)); e = mat2(cos(lean), sin(lean), -sin(lean), cos(lean)) * e; q = vec2(e.x, e.y / thin_); r = length(q); an = atan(q.y, q.x);
        if (r < 1.12) { float in_ = smoothstep(1., .95, r), curl = .5 + .5 * sin(an * 2. + 7. * log(r + .12) + T * .7), smoke = pow(curl, 2.) * smoothstep(.98, .3, r) * (.5 + .7 * noise(q * 4. + T * .1)); c *= 1. - .35 * in_; l += mix(lilac, cream, curl * .6) * smoke * .62 * in_ + cream * exp(-r * r * 26.) * .8 + mix(amber, lilac, .5 + .5 * sin(an + T * .3)) * exp(-pow((r - .93) / .05, 2.)) * .62 + cream * (exp(-pow((r - .985) / .014, 2.)) + .6 * exp(-pow((r - .87) / .01, 2.))) * .55 * (.5 + .5 * sin(an * 1. - .8)); }
        // the spiral: a tail of glass with fine ribs, winding out of the shore
        float y0 = ys.w + .06 * k, y1 = 1.04, u = clamp((p.y - y0) / (y1 - y0), 0., 1.), grow = smoothstep(0., .25, u) * (.5 + .6 * u), A = .058 * k * grow, ph = u * 7.6 * (y1 - y0) / (.36 * k) - T * .55, x0 = A * sin(ph), slope = A * cos(ph) * 7.6 / (.36 * k), d = abs(dx - x0) / sqrt(1. + slope * slope), tube = (.0065 + .0085 * u) * k * step(y0, p.y), side = (dx - x0) / sqrt(1. + slope * slope) / max(tube, 1e-4), arc = (p.y * sqrt(1. + slope * slope)) * 330. / k, depth_ = .55 + .45 * cos(ph);
        float ribs = pow(.5 + .5 * sin(arc), 3.), spine_ = smoothstep(2.1, .9, abs(side)) * step(.9, abs(side)) * ribs; if (tube > 0.) l += ((mix(amber, lilac, .5 + .5 * side) * smoothstep(1., .85, abs(side)) * (.14 + .55 * pow(abs(side), 3.) + .22 * ribs) + cream * exp(-pow((side + .4) / .2, 2.)) * .5) + cream * spine_ * .3) * depth_ * smoothstep(0., .05, u) * (young < .5 ? 1. : smoothstep(0., .12, u - 1.1 * (1. - grown(since(vec2(axis.x, 1.)) - .1, 1.3))));
        // embers around it, and the ray again in the water
        for (int i = 0; i < 2; i++) { float n = float(i), cell = .045 + .03 * n; vec2 g = vec2(p.x, p.y + T * (.012 + .01 * n)) / cell, id_ = floor(g), f = fract(g) - .5; float h_ = hash(id_ + n * 31.); vec2 o = (vec2(hash(id_ + 3.), hash(id_ + 7.)) - .5) * .7; l += mix(amber, cream, h_) * exp(-dot(f - o, f - o) * cell * cell * 9e5 / (1. + 2. * h_)) * step(.72, h_) * exp(-abs(dx) / (.16 * k)) * (.5 + .5 * sin(T * (1. + h_) + h_ * 60.)) * .8; }
        l += mix(cream, amber, .5) * land * exp(-abs(dx + .012 * sin(p.y * 120. - T * 2.)) / (.012 + .06 * max(wet, 0.))) * (.35 + .5 * noise(vec2(p.x * 20., p.y * 90. - T * 1.4))) * .5;
        c = c * open + l * 1.22 * open; gl_FragColor = vec4(1. - exp(-c * 1.25), 1.);
      }`,
    uniforms: l => l.slim ? { axis: [l.asp * .8, .62, 0], ys: [.5, .605, .7, .79] } : l.asp < 1.25 ? { axis: [l.cx - l.S * 1.52, .68, 0], ys: [.215, .345, .46, .572] } : { axis: [l.cx - l.S * 1.62, 1, 0], ys: [.155, .33, .49, .655] },
    sky: `floor_ = 0.; starry = 0.; grain *= .55; dust = .03; v = 0.; vec2 at = vec2(p.x / asp, 1. - p.y); vec4 t = texture2D(flora, at), g_ = texture2D(bed, at); vec3 mist = max(g_.rgb - .08, 0.); over = vec4(1. - (1. - min(t.rgb, 1.)) * (1. - min(mist * .7 + mist * mist * 1.4, 1.)), 1.); open_ = .45;`
  };

/*NEW*/
  function stage(gl, program, name) {
    if (STAGES[name].film) return film(gl, program, STAGES[name]);
    const spec = STAGES[name], paint = program(spec.vert || FULL, spec.frag), soften = program(FULL, SOFTEN), join = program(FULL, JOIN), bake = spec.bake ? program(FULL, spec.bake) : null, bake2 = spec.fine ? program(FULL, spec.fine) : null, own = [paint, soften, join].concat(bake || [], bake2 || []);
    const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const cloth = (w, h) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    const drop = c => { gl.deleteTexture(c.t); gl.deleteFramebuffer(c.f); }; let sheets = null, sheet = null, fine = null, batches = [], more = {};
    function plant(layout) {
      batches.forEach(b => { gl.deleteBuffer(b.verts); gl.deleteBuffer(b.order); }); batches = []; more = spec.uniforms ? spec.uniforms(layout) : {}; if (!spec.plant) return; let v = new Float32Array(65536 * FLOATS), ix = new Uint16Array(196608), n = 0, m = 0;
      const close = () => { if (!m) return; const b = { verts: gl.createBuffer(), order: gl.createBuffer(), n: m }; gl.bindBuffer(gl.ARRAY_BUFFER, b.verts); gl.bufferData(gl.ARRAY_BUFFER, v.subarray(0, n * FLOATS), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.order); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix.subarray(0, m), gl.STATIC_DRAW); batches.push(b); n = m = 0; };
      const room = q => { if (n + q > 65500) close(); return n; }, face = (a, b, c) => { ix[m++] = a; ix[m++] = b; ix[m++] = c; };
      spec.plant({
        quad(f) { const o = room(4); for (let i = 0; i < 4; i++) v.set(f(i % 2 * 2 - 1, i > 1 ? 1 : -1), n++ * FLOATS); face(o, o + 1, o + 2); face(o + 1, o + 3, o + 2); },
        strip(q, f) { const o = room(q * 2 + 2); for (let i = 0; i <= q; i++) { v.set(f(i / q, -1), n++ * FLOATS); v.set(f(i / q, 1), n++ * FLOATS); if (i < q) { const a = o + i * 2; face(a, a + 1, a + 2); face(a + 1, a + 3, a + 2); } } }
      }, layout); close();
    }
    const flat = (q, to, from, set) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.useProgram(q.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); const at = gl.getAttribLocation(q.p, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); if (from) { gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform1i(q.u.from, 0); } if (set) set(q.u); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(at); };
    function draw(s) {
      if (!own.every(program.ready)) return; const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; gl.activeTexture(gl.TEXTURE0); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      // what is painted once, before anything else: the plain sheet, and for some a second one with the finest things
      const painted = (q, sharp) => { const to = cloth(...spec.size); flat(q, to); gl.bindTexture(gl.TEXTURE_2D, to.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); const ani = gl.getExtension('EXT_texture_filter_anisotropic'); if (ani) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, sharp); return to; };
      if (bake && !sheet) sheet = painted(bake, 4); if (bake2 && !fine) fine = painted(bake2, 2);
      if (!sheets || sheets[0].w !== w || sheets[0].h !== h) { if (sheets) sheets.forEach(drop); const a = Math.ceil(w / 4), b = Math.ceil(h / 4), c = Math.ceil(w / 12), d = Math.ceil(h / 12); sheets = [cloth(w, h), cloth(a, b), cloth(a, b), cloth(c, d), cloth(c, d), cloth(a, b)]; }
      const [full, m1, m2, l1, l2, out] = sheets; if (fine) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, fine.t); gl.activeTexture(gl.TEXTURE0); } gl.bindTexture(gl.TEXTURE_2D, sheet ? sheet.t : null); gl.bindFramebuffer(gl.FRAMEBUFFER, full.f); gl.viewport(0, 0, w, h); gl.useProgram(paint.p);
      const u = paint.u, all = Object.assign({}, s, more, spec.each ? spec.each(s, more) : null, { size: [w, h] }); for (const k in u) { const v = all[k]; if (k === 'baked') gl.uniform1i(u[k], 0); else if (k === 'fine') gl.uniform1i(u[k], 3); else if (v == null) continue; else if (k === 'ink' || k === 'rings') gl.uniform3fv(u[k], v); else if (v.length > 4) gl.uniform4fv(u[k], v); else if (v.length) gl['uniform' + v.length + 'f'](u[k], ...v); else gl.uniform1f(u[k], v); }
      if (!spec.vert) flat(paint, full, null); else {
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const names = ['a', 'b', 'c', 'd'].map(n => gl.getAttribLocation(paint.p, n));
        for (const b of batches) { gl.bindBuffer(gl.ARRAY_BUFFER, b.verts); names.forEach((at, i) => { if (at >= 0) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, FLOATS * 4, i * 16); } }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.order); gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_SHORT, 0); }
        names.forEach(at => { if (at >= 0) gl.disableVertexAttribArray(at); }); gl.disable(gl.BLEND);
      }
      // the light it loses: once close by, once far
      const blur = (from, by, to, x, y) => { flat(soften, by, from, u => gl.uniform2f(u.way, x / by.w, 0)); flat(soften, to, by, u => gl.uniform2f(u.way, 0, y / to.h)); };
      blur(full, m1, m2, 1, 1); blur(m2, l1, l2, 1, 1); blur(l2, l1, l2, 1.6, 1.6);
      gl.activeTexture(gl.TEXTURE1); const kept = gl.getParameter(gl.TEXTURE_BINDING_2D); gl.bindTexture(gl.TEXTURE_2D, l2.t); gl.activeTexture(gl.TEXTURE0); flat(join, out, m2, u => gl.uniform1i(u.wide_, 1)); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, kept);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, full.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, out.t);
    }
    return { plant, draw, more: () => more, awake: () => own.every(q => program.ready(q) || q.dead) };
  }
  window.MERUW = window.MERUW || {}; window.MERUW.wonders = { stage, STAGES };
})();
