/* meruw.dev home page: the wonders.
 *
 * Places that are neither a sky nor a bed of flowers: lace adrift in deep water, bougainvillea in the
 * last sun, snow crystals in bubbles, a cut stone, an axis of light, a lotus in the rain, a wave of cut
 * glass; and five painted as through a misted lens: peonies in wet grass, roses under water, lilies over
 * a pale sea, water lilies against the sun, plumerias adrift. Each one is drawn on a sheet of its own,
 * and air.js lays it behind the cat.
 *
 * Everything is measured in window heights, y pointing down; z grows toward the viewer.
 * This file is put together from its parts: workbench/parts, on the branch home-places-wip.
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

  // a smooth line through some points, walked at an even pace: where it is at t, from 0 to 1
  const bend = P => t => { const m = P.length - 1, f = min(m - 1e-6, max(0, t * m)), i = f | 0, e = f - i, A = P[max(0, i - 1)], B = P[i], C = P[i + 1], D = P[min(m, i + 2)]; return B.map((b, j) => .5 * (2 * b + (C[j] - A[j]) * e + (2 * A[j] - 5 * b + 4 * C[j] - D[j]) * e * e + (3 * b - A[j] - 3 * C[j] + D[j]) * e * e * e)); };
  const through = pts => { const at = bend(pts), n = 240, P = [at(0)], far = [0]; for (let i = 1; i <= n; i++) { P.push(at(i / n)); far.push(far[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); } return t => { const d = min(1, max(0, t)) * far[n]; let i = 1; while (i < n && far[i] < d) i++; const e = (d - far[i - 1]) / (far[i] - far[i - 1] || 1); return P[i].map((v, j) => P[i - 1][j] + (v - P[i - 1][j]) * e); }; };
  // a cloth stretched over several such lines: s goes along them, r from the first to the last
  const loom = lines => { const L = lines.map(through), kept = new Map(); return (s, r) => { let row = kept.get(s); if (!row) kept.set(s, row = L.map(l => l(s))); return row.length > 2 ? bend(row)(r) : row[0].map((v, j) => v + (row[1][j] - v) * r); }; };
  const spread = (add, n, m, f) => { for (let j = 0; j < m; j++) add.strip(n, (s, v) => f(s, (j + (v + 1) / 2) / m)); };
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

  // ---- a wave of cut glass that breaks into stars ----
  // Froth is painted once and tiles both ways: red the web between the bubbles, green their heaps, blue loose drops, alpha a plain grain.
  STAGES.opal = {
    size: [2048, 1024], tile: true,
    bake: `precision highp float; varying vec2 at; ${TOOLS}
      float soft(vec2 p, vec2 per) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(mod(i, per)), hash(mod(i + vec2(1., 0.), per)), f.x), mix(hash(mod(i + vec2(0., 1.), per)), hash(mod(i + 1., per)), f.x), f.y); }
      vec3 cells(vec2 p, vec2 per) { vec2 i = floor(p), f = p - i; float a = 9., b = 9., id = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)), c = mod(i + g, per), o = g + .5 + .84 * (vec2(hash(c + 3.), hash(c + 71.)) - .5) - f; float d = dot(o, o); if (d < a) { b = a; a = d; id = hash(c + 19.); } else if (d < b) b = d; } return vec3(sqrt(a), sqrt(b), id); }
      float heap(vec2 p, vec2 per) { float a = cells(p, per).x; return 1. - min(a * a, 1.); }
      void main() {
        vec2 p = at * vec2(8., 4.), P = vec2(8., 4.), w = p + .2 * vec2(soft(p * 2. + 9., P * 2.) - .5, soft(p * 2. + 31., P * 2.) - .5) + .05 * vec2(soft(p * 8. + 3., P * 8.) - .5, soft(p * 8. + 17., P * 8.) - .5);
        float n = .46 * soft(w * 2., P * 2.) + .27 * soft(w * 4. + 5., P * 4.) + .16 * soft(w * 8. + 9., P * 8.) + .11 * soft(w * 16. + 2., P * 16.), h = .42 * heap(w * 1.5, P * 1.5) + .3 * heap(w * 3. + 7., P * 3.) + .18 * heap(w * 6. + 3., P * 6.) + .1 * heap(w * 12. + 1., P * 12.);
        vec3 b = cells(w * 21. + 4., P * 21.), c = cells(p * 30., P * 30.), d = cells(p * 11. + 2., P * 11.); vec2 z = w + .035 * vec2(soft(p * 14. + 3., P * 14.) - .5, soft(p * 14. + 27., P * 14.) - .5);
        float r1 = pow(1. - abs(2. * soft(z * 13. + 1., P * 13.) - 1.), 7.), r2 = pow(1. - abs(2. * soft(z * 27. + 5., P * 27.) - 1.), 5.), r3 = pow(1. - abs(2. * soft(w * 52. + 8., P * 52.) - 1.), 3.), web = clamp(r1 * .55 + r2 * .5 + r3 * .32 + smoothstep(.26, .04, b.y - b.x) * b.z * .4 - .12, 0., 1.);
        float drop_ = max(smoothstep(.2, .06, c.x) * step(.62, c.z), smoothstep(.1, .03, d.x) * step(.5, d.z)); gl_FragColor = vec4(web, h, drop_, n);
      }`,
    // what the froth is made of, close to: red specks of light, in drifts; green curls of film, broken off; blue pits and cracks; alpha how thick it is
    fine: `precision highp float; varying vec2 at; ${TOOLS}
      const vec2 P = vec2(8., 4.);
      float soft(vec2 p, vec2 per) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(mod(i, per)), hash(mod(i + vec2(1., 0.), per)), f.x), mix(hash(mod(i + vec2(0., 1.), per)), hash(mod(i + 1., per)), f.x), f.y); }
      float specks(vec2 p, float f, float no, float some, vec2 wide) { vec2 per = P * f, g = p * f, i = floor(g); float m = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 n = vec2(float(x), float(y)), c = mod(i + n, per); if (hash(c + no) < some) { float z = hash(c + no + 17.); vec2 o = g - i - n - .5 - .84 * (vec2(hash(c + no + 3.), hash(c + no + 71.)) - .5); m = max(m, smoothstep(1., .3, length(o) / mix(wide.x, wide.y, z * z)) * (.42 + .58 * z)); } } return m; }
      // short strokes, all combed the same way where they lie together
      float strokes(vec2 p, float f, float no, float some) { vec2 per = P * f, g = p * f, i = floor(g); float m = 0., an = 5. * soft(p * 1. + 3., P); vec2 w = vec2(cos(an), sin(an)); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 n = vec2(float(x), float(y)), c = mod(i + n, per); if (hash(c + no) < some) { vec2 o = g - i - n - .5 - .8 * (vec2(hash(c + no + 3.), hash(c + no + 71.)) - .5); o = vec2(dot(o, w), dot(o, vec2(-w.y, w.x))); m = max(m, exp(-o.x * o.x * 26. - o.y * o.y * 420.) * (.5 + .5 * hash(c + no + 17.))); } } return m; }
      float curl(vec2 z, float f, float no, float level, float thin) { return pow(max(1. - abs(soft(z * f + no, P * f) - level) * 1.7, 0.), thin); }
      void main() {
        vec2 p = at * P, z = p + .07 * vec2(soft(p * 7. + 3., P * 7.) - .5, soft(p * 7. + 27., P * 7.) - .5) + .028 * vec2(soft(p * 19. + 5., P * 19.) - .5, soft(p * 19. + 41., P * 19.) - .5); float drift = .55 * soft(p * 3., P * 3.) + .45 * soft(z * 8. + 3., P * 8.), shoal = smoothstep(.42, .66, drift);
        float lights = max(max(specks(p, 84., 0., .26 + .4 * shoal, vec2(.2, .5)) * (.3 + .45 * shoal), specks(p, 44., 5., .05 + .6 * shoal, vec2(.16, .42))), max(strokes(p, 22., 9., .03 + .8 * shoal), specks(p, 21., 15., .02 + .34 * shoal, vec2(.1, .24))));
        float gone = smoothstep(.42, .62, soft(p * 9. + 1., P * 9.)), gone2 = smoothstep(.4, .6, soft(p * 11. + 6., P * 11.)), film = max(max(curl(z, 16., 1., .6, 16.) * gone, curl(z, 25., 5., .56, 12.) * gone2), curl(z, 38., 9., .55, 9.) * (1. - gone) * .8);
        float pits = max(specks(p, 74., 11., .42, vec2(.14, .42)), specks(p, 40., 13., .1 + .3 * gone, vec2(.1, .3)));
        float thick = .3 * soft(z * 5. + 2., P * 5.) + .27 * soft(z * 11. + 7., P * 11.) + .23 * soft(z * 23. + 4., P * 23.) + .2 * soft(z * 47. + 8., P * 47.);
        gl_FragColor = vec4(lights, clamp(film, 0., 1.), clamp(pits, 0., 1.), clamp((thick - .5) * 1.7 + .5, 0., 1.));
      }`,
    vert: `precision highp float; attribute vec4 a, b, c, d; uniform vec4 tide; uniform vec3 seat; uniform float T, asp; varying vec4 q, k; varying vec3 C_; varying vec2 P_, L_; ${TOOLS} ${GLSL}
      // the wave is there from the start and only swells a little more; what sets out is the light in it
      vec2 heave(vec2 P) { float up = clamp((tide.x - P.y) / tide.y, 0., 1.3), g = young > .5 ? grown(spring.z - .7, 3.4) : 1.; P.y = tide.x - (tide.x - P.y) * (mix(.94, 1., g) + step(P.y, tide.x) * .011 * sin(T * .42)); P.x += up * up * tide.y * (.03 * (g - 1.) + .014 * sin(T * .42 - .9)) + up * tide.y * .004 * sin(T * 1.1 + P.y * 9.); return P; }
      void main() {
        q = a; L_ = a.xy; C_ = c.xyz; float run = young > .5 ? (spring.z - .75) / 2.5 : 9.; k = vec4(run, d.xy, 1.); vec2 P;
        if (a.z < .5) P = vec2(a.x * asp, a.y);
        else if (a.z < 2.5) P = heave(b.xy);
        else if (a.z < 3.5) {                    // a star caught in the froth
          float tw = pow(.5 + .5 * sin(T * (.5 + 1.9 * a.w) + a.w * 80.), 2.), lit_ = young > .5 ? smoothstep(-.05, .12, run - c.x) * (1. + 1.6 * exp(-pow((run - c.x - .1) / .1, 2.))) : 1.; k.w = (.22 + .95 * tw) * mix(.25, 1., min(lit_, 1.)) * max(lit_, 1.); P = heave(b.xy + .004 * vec2(sin(T * .5 + a.w * 40.), cos(T * .43 + a.w * 70.))) + a.xy * b.z * (.75 + .4 * tw);
        } else {                                 // spray: it leaves the crest, slows down, and stays up there among the stars
          float t = fract(T * (.018 + .02 * a.w) + a.w * 13.7), out_ = 1. - pow(1. - t, 2.2); P = heave(b.xy) + c.xy * out_ + vec2(.01 * sin(t * 9. + a.w * 50.), .03 * t * t); k.w = smoothstep(0., .06, t) * smoothstep(1., .35, t) * (.5 + .5 * sin(T * (1. + 3. * a.w) + a.w * 60.)) * (young > .5 ? smoothstep(.55, .95, run) : 1.); P += a.xy * b.z;
        }
        P_ = P; gl_Position = vec4(P.x / asp * 2. - 1., 1. - P.y * 2., 0., 1.);
      }`,
    frag: `precision highp float; uniform vec3 ink[6], seat; uniform vec4 tide; uniform vec2 size; uniform sampler2D baked, fine; uniform float T, open, asp; varying vec4 q, k; varying vec3 C_; varying vec2 P_, L_; ${TOOLS}
      const vec3 coral = vec3(.96, .4, .24), snow = vec3(.86, .92, 1.), sand = vec3(.62, .56, .52), slate = vec3(.33, .4, .5);
      float grain_(vec2 p) { return texture2D(baked, p).a; }
      float heaps(vec2 p, float soft_) { return texture2D(baked, p, soft_).g; }
      // light broken by the glass: the same dashes seen three times, a little apart
      vec3 broken(vec2 p, vec2 way) { return vec3(texture2D(baked, p).b, texture2D(baked, p + way).b, texture2D(baked, p + way * 2.).b); }
      vec3 fire(vec3 d, float warm) { float all = min(d.r, min(d.g, d.b)); return (d - all) * mix(vec3(.35, .75, 1.), vec3(1.25, .5, .42), warm) + all * vec3(1., .96, .92) + d.r * vec3(1.7, .24, .05) * warm; }
      // the skin of the water: x its height, y how much it leans towards the light, z how much it leans sideways
      vec3 skin(vec2 w) { vec2 a_ = w + vec2(T * .0021, -T * .0046), b_ = w * 2.3 + vec2(-T * .0052, T * .0031) + .37; float a = grain_(a_), b = grain_(b_); return vec3(a * .62 + b * .38, (grain_(a_ + vec2(0., .012)) - a) * 5. + (grain_(b_ + vec2(0., .012)) - b) * 2.6, (grain_(a_ + vec2(.008, 0.)) - a) * 5. + (grain_(b_ + vec2(.008, 0.)) - b) * 2.6); }
      void main() {
        vec2 p = P_; float calm = close_by(p, seat), hz = tide.x; vec3 warm = mix(vec3(1., .42, .2), ink[4], .25), cold = mix(vec3(.72, .82, 1.), ink[3], .25);
        // the light that runs up through it once, as it opens, and afterwards comes by every so often
        float run = k.x < 8. ? k.x : fract(T / 11.) * 3.2; vec2 R = (p - vec2(tide.w, hz)) / tide.z * 2000. + vec2(950., 1197.);      // where we are in the picture it was drawn from
        if (q.z < .5) {
          float under = p.y - hz, gr = grain_(p * vec2(.5, .9) + .2); vec3 c = mix(vec3(.075, .076, .084), vec3(.105, .1, .09), smoothstep(-.1, hz, p.y)) * (.85 + .3 * gr);
          if (under < .004) {                    // more stars than sky
            float river = dot(p - vec2(tide.w - .1, .16), vec2(.5, .86)); river = exp(-river * river * 16.); c += vec3(.05, .056, .08) * river * gr * 1.6;
            for (int i = 0; i < 4; i++) { float n = float(i); vec2 g = p * mat2(.94, .34, -.34, .94) * (30. + 42. * n) + n * 7.3, id = floor(g), f = fract(g) - .15 - .7 * vec2(hash(id + 3. + n), hash(id + 5. + n)); float h = hash(id + 9. + n * 7.), z = hash(id + 1.7 * n), much = z * z * z; c += mix(mix(cold, vec3(1.), much), warm, step(.9, fract(z * 13.))) * step(h, .1 + .07 * n + (.1 + .16 * n) * river) * exp(-dot(f, f) * mix(520., 60., n / 3.)) * (.1 + 1.2 * much) * (.6 + .4 * sin(T * (.5 + 4. * h) + h * 300.)); }
          }
          if (under > -.004) {                   // the sea at night: it holds a little of the sky, and the light of the wave in pieces
            float z = 1. / (under + .055), flat_ = smoothstep(0., .12, under); vec3 w_ = skin(vec2((p.x - tide.w) * z * .1, z * .24)); float lean = clamp(w_.y * mix(.5, 1.25, flat_), -1., 1.), lies = exp(-pow((p.x - tide.w - .16 + w_.z * .2) * 2.2, 2.));
            vec3 w = mix(vec3(.075, .08, .1), vec3(.2, .245, .35), smoothstep(-.2, .8, lean)); w = mix(w, vec3(.4, .45, .56), smoothstep(.55, 1.1, lean) * .4); w += mix(sand, coral, .35) * lies * smoothstep(.1, .9, lean) * .5 * exp(-under * 3.);
            vec3 d = broken(vec2((p.x - tide.w) * z * .035, z * .1 + T * .0006), vec2(.0005, .0011)); float shoal = smoothstep(.46, .64, grain_(vec2((p.x - tide.w) * .7 + .2, under * 1.1 + .15 - T * .002))); w += fire(d, step(.5, grain_(vec2(p.x * 1.7, under * 5.)))) * shoal * exp(-abs(p.x - tide.w - .1) * 2.6) * smoothstep(.36, .02, under) * 1.6;
            // everything near by runs out from the foot of the wave: away: how far; ray: which way
            vec2 V = p - vec2(tide.w - .3 * tide.z, hz - .045 * tide.z); float away = length(V) / tide.z, sway_ = .14 * sin(V.x * 5. + V.y * 3. + T * .07) + .08 * sin(V.x * 8. - V.y * 9. + 1. - T * .05), ray = atan(V.y, V.x) + .3 * sway_, l_ = log(away + .02) + .3 * sway_, way_ = smoothstep(.12, .26, away), far_off = smoothstep(.45, .95, away);
            float m1 = grain_(vec2(l_ * .16 - T * .0011, ray * .8 + .1)), m2 = grain_(vec2(l_ * .24 - T * .0017, ray * 2.3 + .4)), m3 = grain_(vec2(l_ * .3 - T * .003, ray * 6.5 + .7)), fan = way_ * exp(-pow((ray - .74 + .5 * (m1 - .5)) / .42, 2.)), rip_ = smoothstep(-.5, .9, lean + .5 * (w_.x - .5));
            // strands of the wave, grey and sand, drawn out over the dark water
            float strand = smoothstep(.5, .66, m2 * .45 + m3 * .55 + .1 * (1. - smoothstep(.2, .8, away))) * fan; w = mix(w, mix(slate, sand, smoothstep(.42, .6, m1 + .3 * (m3 - .5))) * (.5 + .8 * m3) * (.6 + .6 * rip_), strand * .6);
            // the light of the wave lies on it in thousands of pieces: red most of all, and round it every colour that breaks out of it
            float pool = smoothstep(.47, .68, m1 * .35 + m2 * .65 + .05 * exp(-pow((ray - .66) / .22, 2.)) - .03 * far_off) * (k.x < 8. ? smoothstep(.1, 1.1, k.x) : 1.), lit_ = pool * fan; vec2 G = vec2(ray * 1.05 + .1, l_ * .32 - T * .0022); vec4 g1 = texture2D(fine, G), g2 = texture2D(fine, G * .62 + .3), g3 = texture2D(fine, G * vec2(1.5, 1.9) + .6), g4 = texture2D(fine, (R + vec2(w_.z, w_.y) * 6. + T * vec2(1.6, .7)) * vec2(1., 2.) / 1500. + .15); float foot_ = exp(-pow((ray - .82) / .4, 2.)) * smoothstep(.1, .2, away) * smoothstep(.62, .25, away) * (k.x < 8. ? smoothstep(.1, 1.1, k.x) : 1.);
            w = mix(w, mix(vec3(.42, .12, .1), vec3(.86, .3, .17), rip_ * (.4 + .9 * m3)), lit_ * (.16 + .6 * rip_) * mix(.9, .5, far_off)); w = mix(w, mix(vec3(.62, .14, .08), vec3(1., .36, .17), g4.a) , foot_ * smoothstep(.5, .72, m2 * .45 + g4.a * .55) * .72);
            float glint = clamp(g1.r + g2.r * .9 + g3.r * .7, 0., 1.) * smoothstep(.02, .35, lit_ + .22 * fan * smoothstep(.47, .6, m2) + .14 * fan) * (.35 + .75 * rip_) + g4.r * foot_ * smoothstep(.4, .56, m2 * .6 + g4.a * .4), tint = fract(m2 * 1.7 + g2.a * .8 + g3.a * .5 + .2); vec3 spark_ = tint < .46 ? vec3(1., .3, .12) : tint < .6 ? vec3(1., .76, .36) : tint < .7 ? vec3(.5, .95, .62) : tint < .82 ? vec3(.42, .74, 1.) : vec3(1., .95, .88); w = mix(w, spark_, min(glint * 1.1, .95)) + spark_ * glint * glint * .3;
            // what the wave has let go of: its froth, flat now, a clear film with the same grain, that covers the water from the left and lets it through here and there
            float sheet_ = (R.y - 1330. - max(R.x - 560., 0.) * .72) / 260. - 1.2 * smoothstep(.06, .0, under); if (sheet_ > -1.) {
              float px = tide.z * size.y / 2000., grid = 1. / (2048. * max(.8, .95 / px)); vec2 way = vec2(1., -.5) * T, F = vec2(1., 2.) * grid, sl = vec2(w_.z, w_.y) * 5.; vec4 u1 = texture2D(fine, (R + sl + way * 1.6) * F), u2 = texture2D(fine, (R.yx + way * 1.2) * F * .8 + .4), u3 = texture2D(fine, (R + sl * 2. + way * 1.4) * vec2(1., 2.4) / 4200. + .2);
              float t1 = grain_((R + way) * vec2(1., 2.) / 1500. + .3), patch_ = grain_(vec2(dot(R, vec2(.00075, -.0012)), dot(R, vec2(.00026, .00015))) + .3), cool_ = smoothstep(.36, .62, grain_(vec2(dot(R, vec2(.0003, -.0004)), dot(R, vec2(.0003, .0002))) + .2)), hole_ = smoothstep(.54, .72, patch_ + .4 * (t1 - .5) + .4 * (u1.a - .5) + .2 * (u3.a - .5));
              float film = smoothstep(-.7, .5, sheet_ - 1.1 * (patch_ - .5) + (m3 - .5) * 1.2 + (u1.a - .5) * 1.1 + (u2.a - .5) * .6) * (1. - .75 * hole_), wee = noise(R * .56 + way * .9) - .5; vec3 clear_ = mix(vec3(.5, .465, .435), vec3(.45, .5, .56), cool_) * (.96 + .5 * (t1 - .5) + .5 * (u3.a - .5) + .16 * wee + .12 * lean); clear_ = mix(clear_, vec3(.62, .4, .32), smoothstep(.56, .7, grain_(R * vec2(1., 2.) / 2600. + .66)) * .4);
              w = mix(w, vec3(.15, .195, .28) * (.8 + .5 * u1.a), smoothstep(-.9, .3, sheet_) * .55 * (1. - .6 * lit_)); w = mix(w, clear_, film * .92 * (1. - .55 * lit_));
              // its folds catch the light in short hooks, each with a little colour at its rim; between them, crystals
              float some = smoothstep(.48, .62, grain_(R * vec2(1., 2.) / 900. + .5) * .7 + .3 * u2.a), on_ = smoothstep(-.7, .2, sheet_); vec2 off = vec2(.0005, .0003); vec3 hook = vec3(texture2D(fine, (R + sl * 2. + way * 1.4) * vec2(1., 2.4) / 4200. + .2 + off).g, u3.g, texture2D(fine, (R + sl * 2. + way * 1.4) * vec2(1., 2.4) / 4200. + .2 - off).g); hook = smoothstep(.25, 1., hook); w = mix(w, vec3(.86, .94, 1.), clamp(hook, 0., 1.) * some * on_ * .85); w = mix(w, mix(vec3(.84, .93, 1.05), vec3(1., .38, .18), step(.68, u2.a)), clamp(u1.r * (.25 + .6 * some) + u2.r * u2.r * .5 * some, 0., 1.) * on_ * .85 * film);
            }
            c = mix(c, w, smoothstep(-.002, .003, under));
          }
          c *= 1. - .5 * calm; gl_FragColor = vec4(c * open, 1.); return;
        }
        if (q.z < 1.5) {                         // the wall: dark water drawn up from the sea, smooth, with the light sliding on it
          float s = q.x, r = q.y, flow = T * .009, x = r + .03 * sin(s * 9. + r * 4.); vec2 u1 = vec2(x * .62, s * .1 - flow), u2 = vec2(x * 1.45 + .3, s * .2 - flow * 1.7); float a1 = grain_(u1), a2 = grain_(u2), a3 = grain_(vec2(x * 5.2 + .7, s * .3 - flow * 2.6)), fold_ = clamp((a1 - grain_(u1 + vec2(.018, .004))) * 6. + (a2 - grain_(u2 + vec2(.02, .004))) * 2., -1., 1.), wall = smoothstep(.4, .56, s), met = k.x < 8. ? smoothstep(s - .06, s + .08, run) : 1.;
          vec3 c = C_ * (1. + .2 * fold_ + .16 * (a2 - .5)); float hang = smoothstep(.0, .3, (s - .8) + (a2 - .5) * .75 + (a3 - .5) * .5); c = mix(c, vec3(.4, .47, .57) * (.7 + .6 * a3), hang * .55 * smoothstep(1., .9, s)); c += vec3(.5, .6, .8) * pow(max(fold_, 0.), 4.) * .22 * wall;
          float thread = texture2D(baked, vec2(x * .5 + .2, s * .06 - flow * .5)).r; c += vec3(.66, .72, .84) * thread * thread * smoothstep(.45, .7, a1) * .4;
          c = mix(c, coral * (.55 + .8 * a2), smoothstep(.8, .92, s) * smoothstep(.34, .02, r + .1 * (a2 - .5)) * smoothstep(1., .96, s) * (.55 + .5 * a3));      // under the lip all of it glows
          // dashes of broken light, in shoals: low on the wall, and again under the lip
          float lane = smoothstep(.46, .58, grain_(vec2(x * .9 + .13, s * .12 - T * .003))), low_ = exp(-pow((s - .56 - .05 * sin(r * 5.)) / .095, 2.)), shoal = lane * low_ * 1.25 + .9 * smoothstep(.42, .56, a1 * .5 + a2 * .5) * exp(-pow((s - .88) / .045, 2.)) * smoothstep(.75, .3, r), pulse = exp(-pow((s - run) / (k.x < 8. ? .11 : .07), 2.)); vec3 d = broken(vec2(r * .23, s * .4 - T * .012), vec2(.00035, .0009)) + .8 * broken(vec2(r * .47 + .4, s * .62 - T * .019), vec2(.0005, .0009)) + .5 * broken(vec2(r * .9 + .2, s * .9 - T * .027), vec2(.0008, .001));
          c = mix(c, coral * (.35 + .7 * a3), lane * low_ * smoothstep(.45, .62, a2 * .6 + a3 * .4) * .7 * mix(.22, 1., met)); float hit = clamp(max(d.r, max(d.g, d.b)) * shoal * mix(.22, 1., met) * 1.8, 0., 1.); c *= 1. - .8 * hit; c += fire(d, smoothstep(.3, .5, a1 + .16 * sin(r * 30. + s * 9.))) * (shoal * mix(.22, 1., met) * 2.6 + pulse * (k.x < 8. ? 2.2 : .4) * (.2 + shoal)); c += mix(cold, warm, .3) * pulse * pow(a3, 3.) * (k.x < 8. ? 1.2 : .3);
          // the same light in thicker shoals of short strokes, every colour side by side
          vec4 w1 = texture2D(fine, vec2(r * .2 + .1, s * .52 - T * .011)), w2 = texture2D(fine, vec2(r * .37 + .4, s * .8 - T * .017)); float much = clamp(lane * low_ * 1.15 + 1.1 * smoothstep(.4, .56, a1 * .6 + a2 * .4) * exp(-pow((s - .87) / .05, 2.)) * smoothstep(.9, .5, r), 0., 1.) * mix(.22, 1., met), strokes_ = clamp(w1.r + w2.r * .8, 0., 1.) * much, tint = fract(a1 * 2.1 + w1.a * .7 + s * 3.); c = mix(c, tint < .5 ? vec3(1., .27, .1) : tint < .62 ? vec3(1., .78, .36) : tint < .74 ? vec3(.5, .9, .6) : tint < .88 ? vec3(.42, .72, 1.) : vec3(1., .95, .9), strokes_ * .92);
          // a few strands of it are all light, and run out over the sea
          float l1 = exp(-pow((r - .075 - .012 * a1) / .0045, 2.)), l2 = exp(-pow((r - .17 - .02 * a1) / .006, 2.)), on_ = smoothstep(.2, .4, s) * smoothstep(.8, .6, s), glint = .25 + 1.3 * smoothstep(.45, .7, grain_(vec2(r * 2., s * 1.6 - T * .012))); c += mix(coral * 1.1, vec3(1., .9, .82), smoothstep(.45, .7, a3)) * (l1 + .8 * l2) * on_ * glint * mix(.3, 1., met);
          // past its foot only its lines are left, long and thin, lying on the sea
          float rib = grain_(vec2(r * 3.6 + .11, s * 1.05 - T * .0016)), thr = mix(.7, .61, smoothstep(.1, 1., r)), isle = smoothstep(thr - .03, thr + .09, rib + .2 * (a3 - .5)), brim = isle * smoothstep(thr + .13, thr + .04, rib + .2 * (a3 - .5)); vec3 lying = mix(sand, slate, smoothstep(.5, .7, a1)) * (.4 + .4 * a2 + .5 * a3); lying = mix(lying, coral, smoothstep(.46, .66, a3 * .6 + a1 * .4) * .6) + mix(coral * 1.1, prism(s * 9. + r * 7.), .3) * brim * (.4 + .6 * a3); float al = mix(isle * smoothstep(.0, .06, s) * mix(.95, .7, r) * (.6 + .5 * a3) + (l1 + l2) * on_, 1., wall); c = mix(lying + mix(coral, snow, a3) * (l1 + .8 * l2) * on_ * glint, c, wall);
          al *= smoothstep(0., .006, r) * mix(smoothstep(1., .9, r), 1., wall) * smoothstep(1., .94, s + .06 * (a2 - .4)); c *= 1. - .66 * calm; gl_FragColor = vec4(c * al, al) * open; return;
        }
        if (q.z < 2.5) {                         // the froth: a thin veil, nearly flat, made of bubbles too small to see, and of what glints in it. It never swells into heaps
          float s = q.x, r = q.y, px = tide.z * size.y / 2000., grid = 1. / (2048. * max(.8, .95 / px)); const mat2 turn = mat2(.8, .6, -.6, .8); vec2 way = vec2(1., -.74) * T, F = vec2(1., 2.) * grid, U = vec2(1., 2.) / 1400.;
          vec4 f1 = texture2D(fine, (R + way * 2.1) * F), f2 = texture2D(fine, (turn * R - way * 1.4) * F + .37); vec2 lie = vec2(s * 1.1 - T * .0011, r * .32); float t1 = grain_(lie + .1), t2 = grain_(vec2(s * 3.1 - T * .0016, r * .9) + .55), t3 = grain_(R * U * 2.2 + way * .0011), h1 = heaps((R + way * 1.2) * U, 0.);
          // how far in, in the pixels of the picture, from its outer edge and from the wall. Low down it spreads over the sea; everywhere it ends grain by grain
          float low_ = smoothstep(.46, .16, s), wee = noise(R * .56 + way * 2.1 * .56) - .5, wee2 = noise(R * .27 + way * .8) - .5, in_ = (1. - r) * k.y + (h1 - .79) * 250. + (t3 - .5) * 50. + 16., up_ = r * k.y + (t2 - .5) * 90. + (h1 - .79) * 60. + 34. + 120. * low_, bite = (f1.a - .5) * .9 + (f2.a - .5) * .6 + wee * .75 + wee2 * .6, cover = smoothstep(-.3, .5, in_ / 64. + bite * .62) * smoothstep(-.3, .66, up_ / mix(58., 210., low_) + bite * .6 + (f2.a - .5) * .3);
          float cool_ = smoothstep(.38, .62, t1 * .6 + t2 * .4 + .12 * (r - .5)), rosy = smoothstep(.5, .74, t2 * .5 + t3 * .3 + t1 * .2 + .06 * (1. - r)) * smoothstep(.9, .1, r); vec3 c = C_ * mix(vec3(1.03, .985, .94), vec3(.95, 1.01, 1.07), cool_) * (.95 + .24 * (t3 - .5) + .22 * (t2 - .5) + .16 * (f2.a - .5)); c = mix(c, vec3(.74, .5, .39) * (.9 + .2 * t3), rosy * .42);
          // its grain, the small dark places, and the crystals: a few everywhere, and drifts where they lie thick
          float drift = smoothstep(.45, .64, grain_(vec2(s * 2.3 - T * .0014, r * .62 + .8 * s) + .23) * .65 + t3 * .35), tw = .55 + .45 * sin(T * 1.7 + f2.a * 40.), ice = f1.r * (.26 + 1.1 * drift) * (.66 + .34 * tw) + f2.r * f2.r * (.16 + .9 * drift);
          c *= 1. + .26 * wee - .2 * f1.b - .16 * f2.b; c = mix(c, mix(vec3(.98, .95, .9), vec3(.8, .92, 1.08), .3 + .7 * drift), clamp(ice * 1.15, 0., 1.)); c = mix(c, vec3(.98, .36, .2), smoothstep(.35, .8, f2.r) * smoothstep(.6, .7, grain_(R * U * 5.3 + .7)) * .6); c += vec3(.8, .8, .78) * f1.g * .09;
          c += mix(cold, warm, .35) * exp(-pow((s - run + .1) / .09, 2.)) * (k.x < 8. ? .5 : .06) * (.3 + f1.r);
          // the edge: it thins into curls of film, one inside the other, and past them only drops are left
          float brink = smoothstep(-58., 0., in_) * smoothstep(96., 24., in_) * step(.0, up_), curls = clamp(f1.g + f2.g * .8, 0., 1.) * brink, off = smoothstep(-230., 20., min(in_, up_ * 1.6 + 6.)), lone = max(f1.r, f2.r), spray_ = smoothstep(.0, .5, lone - 1.04 * (1. - off * off * .86)) * (.35 + .65 * off);
          vec3 thin_ = mix(vec3(.76, .72, .67), vec3(.7, .8, .9), cool_); float ends = smoothstep(1640., 1400., R.y + (t3 - .5) * 260. + (f1.a - .5) * 60.) * smoothstep(1., .94, s + .05 * (t3 - .5)), veil_ = smoothstep(-26., 54., in_ + wee * 34. + (f1.a - .5) * 50.) * smoothstep(-24., 60., up_ + wee * 40. + (f2.a - .5) * 60.), body = max(cover * .96, veil_ * .74), al = max(body, max(curls * .85, spray_)); c = mix(thin_ * (.5 + .5 * max(curls, spray_)), c, clamp(body / max(al, .001), 0., 1.)); c *= 1.1 * mix(.8, 1., cover); c += thin_ * curls * .34 * max(cover, veil_); al *= ends;
          c *= 1. - .5 * calm; gl_FragColor = vec4(c * al, al) * open; return;
        }
        float hue = fract(q.w * 7.31); vec3 col = hue < .42 ? vec3(.62, .78, 1.) : hue < .84 ? vec3(1., .3, .1) : hue < .9 ? vec3(.4, 1., .85) : vec3(1., .95, .88);
        if (q.z < 3.5) { vec2 e = abs(L_); vec2 e2 = abs(vec2(L_.x + L_.y, L_.x - L_.y)) * .7071; float cross_ = exp(-e.x * 36.) * exp(-e.y * e.y * 7.) + exp(-e.y * 36.) * exp(-e.x * e.x * 7.) + .45 * (exp(-e2.x * 40.) * exp(-e2.y * e2.y * 20.) + exp(-e2.y * 40.) * exp(-e2.x * e2.x * 20.)), core = exp(-dot(L_, L_) * 110.), halo_ = exp(-length(L_) * 6.) * .3, end_ = smoothstep(1., .7, max(e.x, e.y)); vec3 l = (col * (cross_ * .6 + halo_) + mix(col, vec3(1.), .75) * core) * end_ * k.w; gl_FragColor = vec4(l * (1. - .85 * calm) * open, 0.); return; }
        float g = exp(-dot(L_, L_) * 5.) * smoothstep(1., .6, length(L_)); gl_FragColor = vec4(mix(col, vec3(1.), .4) * g * k.w * .8 * (1. - .8 * calm) * open, 0.);
      }`,
    // tide: where the water lies, how high the wave stands, how large it is drawn, and where its lip ends
    uniforms: ({ asp, cx, cy, S, slim }) => { const sea = cy + S * .71, top = slim ? .05 : asp < 1.25 ? .15 : .14, big = (sea - top) / .371; return { tide: [sea, sea - top, big, slim ? cx + S * .5 : cx - S * 1.02] }; },
    sky: `floor_ = 0.; starry = 0.; grain *= .32; dust = .03; v = 0.; vec2 at = vec2(p.x / asp, 1. - p.y); vec4 t = texture2D(flora, at), g_ = texture2D(bed, at); vec3 mist = max(g_.rgb - .5, 0.); over = vec4(1. - (1. - min(t.rgb, 1.)) * (1. - min(mist * .5 + mist * mist, 1.)), 1.); open_ = .35 * smoothstep(hor + .05, hor - .2, p.y);`,
    plant(add, L) {
      const [rnd, near] = dice(71), [sea, , big, lip] = STAGES.opal.uniforms(L).tide, k = big / 2000, at = pts => pts.map(([x, y, h]) => [lip + (x - 950) * k, sea + (y - 1197) * k, ...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)]);
      add.quad((u, v) => [u * .5 + .5, v * .5 + .5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
      // each point: where it is, and the light there
      const face = loom([
        [[1500, 1204, '#26282c'], [1250, 1202, '#26282c'], [1050, 1198, '#282a2e'], [930, 1184, '#2b2d33'], [800, 1126, '#2a2d38'], [710, 1015, '#262b38'], [664, 890, '#262d3c'], [668, 800, '#343c4c'], [712, 742, '#a5553c'], [786, 724, '#a57860']],
        [[1600, 1300, '#2a2d33'], [1250, 1284, '#2a2d33'], [1050, 1262, '#2c3038'], [880, 1215, '#343842'], [730, 1120, '#343a47'], [630, 1000, '#343b4b'], [586, 870, '#3d4a60'], [604, 770, '#5f6a7a'], [670, 706, '#8f7a72'], [770, 700, '#94847c']],
        [[1600, 1500, '#2c2f36'], [1250, 1440, '#2e3239'], [1000, 1370, '#343942'], [800, 1275, '#3f444d'], [640, 1160, '#3f4754'], [530, 1010, '#3c4456'], [486, 870, '#46566a'], [520, 760, '#63707c'], [610, 690, '#a08070'], [740, 676, '#a08c80']],
        [[1600, 1900, '#33353a'], [1250, 1710, '#363a40'], [960, 1540, '#363a42'], [720, 1390, '#42464f'], [540, 1220, '#4c5260'], [430, 1050, '#465062'], [400, 890, '#4d5a6e'], [440, 770, '#5c6472'], [540, 690, '#8c7c74'], [700, 660, '#94847c']]].map(at));
      spread(add, 120, 26, (s, r) => { const [x, y, ...light] = face(s, r); return [s, r, 1, 0, x, y, 0, 0, ...light, 0, 0, 0, 0, 0]; });
      const froth = loom([
        [[540, 1640, '#6c7078'], [500, 1480, '#8a7f80'], [492, 1310, '#97a1b2'], [446, 1140, '#8c8e99'], [424, 990, '#8a8480'], [434, 860, '#8f867c'], [464, 765, '#988c84'], [562, 690, '#a98f7d'], [690, 660, '#a88e7c'], [780, 706, '#a58c7c'], [846, 752, '#b0968a'], [876, 790, '#8c7668']],
        [[210, 1610, '#84888c'], [215, 1370, '#9e9ea2'], [215, 1160, '#a09e9f'], [235, 1030, '#968e8c'], [275, 930, '#988c84'], [340, 820, '#9f8c80'], [402, 712, '#a08f80'], [522, 616, '#a7978d'], [672, 566, '#9b9896'], [792, 584, '#9aa0a7'], [882, 646, '#949a9e'], [912, 756, '#86807c']],
        [[-120, 1580, '#7a8385'], [-60, 1290, '#919a9d'], [-10, 1010, '#959ca2'], [90, 930, '#8c969c'], [190, 890, '#958c86'], [270, 790, '#94837a'], [350, 660, '#958a80'], [480, 540, '#9a877c'], [650, 470, '#98999a'], [800, 455, '#96a2ac'], [920, 530, '#8d989e'], [950, 720, '#868486']]].map(at));
      // the froth goes on past its edge, so that it can come apart there; loom stops at the last line, so what lies beyond is drawn out from it
      const beyond = (s, r) => { const a = froth(s, min(r, 1)); if (r < 0) { const b = froth(s, .2); return [a[0] + (a[0] - b[0]) * -r * 5, a[1] + (a[1] - b[1]) * -r * 5, a[2], a[3], a[4]]; } if (r <= 1) return a; const b = froth(s, .8); return [a[0] + (a[0] - b[0]) * (r - 1) * 5, a[1] + (a[1] - b[1]) * (r - 1) * 5, a[2], a[3], a[4]]; };
      spread(add, 120, 18, (s, r_) => { const r = -.36 + 1.81 * r_, [x, y, ...light] = beyond(s, r), [x0, y0] = froth(s, 0), [x1, y1] = froth(s, 1); return [s, r, 2, 0, x, y, 0, 0, ...light, 0, hypot(x1 - x0, y1 - y0) / k, 0, 0, 0]; });
      const many = L.slim ? .5 : 1;
      for (let i = 0; i < 900 * many; i++) { const l = rnd(), s = .1 + .88 * rnd() ** .8, r = .85 + .75 * rnd() ** 2, [x, y] = beyond(s, r), [x0, y0] = froth(s, .2), f = near(.05, .5), z = near(.0014, .0032); add.quad((u, v) => [u, v, 4, l, x, y, z, 0, (x - x0) * f, (y - y0) * f, 0, 0, 0, 0, 0, 0]); }
      for (let i = 0; i < 150 * many; i++) { const l = rnd(), wet = i % 5 === 0, s = wet ? .2 + .4 * rnd() : .06 + .92 * rnd(), [x, y] = wet ? face(s, near(.05, .8)) : beyond(s, near(.05, 1.12)), z = near(.009, .017) * (rnd() < .14 ? 2.1 : 1) * (L.slim ? .7 : 1); add.quad((u, v) => [u, v, 3, l, x, y, z, 0, wet ? s : .35 + .65 * s, 0, 0, 0, 0, 0, 0, 0]); }
    }
  };

  // ---- a lotus made of light, on a dark pond, in the rain: threads run through its petals and carry the glow of its heart to their tips ----
  // A leaf is painted once, seen from above, in the left half: red its light, green its veins, blue the water that beads on it, alpha how
  // far it reaches. The right half is the skin of the pond: red ripples, green wide swells, blue specks, alpha a plain grain.
  STAGES.pond = {
    size: [2048, 1024],
    bake: `precision highp float; varying vec2 at; ${TOOLS}
      float tiled(vec2 p, float per) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(mod(i, per)), hash(mod(i + vec2(1., 0.), per)), f.x), mix(hash(mod(i + vec2(0., 1.), per)), hash(mod(i + 1., per)), f.x), f.y); }
      void main() {
        if (at.x < .5) {
          vec2 v = (vec2(at.x * 2., at.y) * 2. - 1.) * 1.04; float r = length(v), an = atan(v.y, v.x), rim = .93 + .022 * sin(an * 5. + 1.) + .016 * sin(an * 9. + 2.) + .008 * sin(an * 23.), cut = smoothstep(.17, .1, abs(an - 1.45) * (.35 + r) * 1.2 + .1 * (1. - r)) * smoothstep(.05, .2, r);
          float n = 21., s_ = fract(an / 6.28318 * n) - .5, arc = abs(s_) / n * 6.28318 * r, vein = exp(-arc / (.0035 + .011 * (1. - r))) * smoothstep(.02, .1, r) * smoothstep(1., .75, r); for (int i = 0; i < 2; i++) { float k = float(i), w = abs(s_) - .16 * smoothstep(.45 + .22 * k, 1., r) - .06 * k; vein += exp(-abs(w) / n * 6.28318 * r / .0032) * smoothstep(.46 + .22 * k, .56 + .22 * k, r) * .6; }
          float net = pow(1. - abs(2. * noise(vec2(r * 26., s_ * 9.)) - 1.), 6.) * .3, dish = .5 + .26 * cos(an * n + 3.14159) * smoothstep(.1, .5, r) * .5 + .3 * (cloud(v * 3.) - .5) + .22 * smoothstep(.75, .95, r), heart = exp(-r * r * 90.);
          float bead = 0.; for (int k = 0; k < 3; k++) { float K = float(k), z = 9. + 9. * K; vec2 q = v * z + K * 7., i = floor(q); for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 c = i + vec2(float(x), float(y)); float h = hash(c + K * 13.), R = (.13 + .24 * hash(c + 5.)) * step(.8 - .07 * K - .3 * (noise(v * 2.6 + 4.) - .5), h); vec2 o = q - c - .5 - .5 * (vec2(hash(c + 3.), hash(c + 8.)) - .5); float d = length(o) / max(R, .001); if (d < 1.) { float shine = .22 + .38 * pow(d, 3.) + .9 * smoothstep(.42, .1, length(o / R - vec2(-.3, .38))) + .45 * smoothstep(.5, .1, length(o / R - vec2(.35, -.45))); bead = max(bead, shine * smoothstep(1., .86, d)); } } }
          gl_FragColor = vec4(clamp(dish, 0., 1.), clamp(max(vein + net * smoothstep(1., .5, r), heart), 0., 1.), clamp(bead, 0., 1.), smoothstep(-.006, .006, rim - r) * (1. - cut));
        } else {
          vec2 p = vec2(at.x * 2. - 1., at.y) * 8., w = p + .3 * vec2(tiled(p + 3., 8.) - .5, tiled(p + 11., 8.) - .5); float n = .5 * tiled(w * 2., 16.) + .27 * tiled(w * 4. + 5., 32.) + .15 * tiled(w * 8. + 9., 64.) + .08 * tiled(w * 16. + 2., 128.), rip = pow(1. - abs(2. * tiled(w * 3. + 1., 24.) - 1.), 3.) * .6 + pow(1. - abs(2. * tiled(w * 7. + 5., 56.) - 1.), 4.) * .5; vec2 c = floor(p * 20.); float h = hash(mod(c, 160.)), d = length(fract(p * 20.) - .5 - .5 * (vec2(hash(mod(c, 160.) + 3.), hash(mod(c, 160.) + 7.)) - .5));
          gl_FragColor = vec4(clamp(rip, 0., 1.), .6 * tiled(w, 8.) + .4 * tiled(w * 2. + 7., 16.), smoothstep(.22, .05, d) * step(.8, h), n);
        }
      }`,
    vert: `precision highp float; attribute vec4 a, b, c, d; uniform vec4 bloom; uniform vec3 seat; uniform vec2 far; uniform float T, asp; varying vec4 q, k; varying vec3 n; varying vec2 P_, L_; ${TOOLS} ${GLSL}
      vec2 spin(vec2 v, float an) { return vec2(v.x * cos(an) - v.y * sin(an), v.x * sin(an) + v.y * cos(an)); }
      // the wind, one for everything: slow, with a gust now and then that reaches the flower first
      float wind(float x) { return .62 * sin(T * .74 + x * 1.3) + .38 * sin(T * 1.31 + x * 2.1 + 1.) + .5 * (noise(vec2(T * .19 - x * .5, 3.)) - .5); }
      // where a flower is by now: on its stem the wind moves it (1), on the water it only rocks (0)
      vec2 carried(vec2 v, float s) { float w = wind(v.x); return v + vec2(.02 * w, .005 * w) * s + (1. - s) * vec2(.004 * sin(T * .5 + v.x * 9.), .0032 * sin(T * .72 + v.x * 13.)); }
      // a petal is a piece of cloth that bends away from the axis: how it stands, for each ring of them, from the ghosts outside to the heart
      vec4 stand, cut_; float ph;
      void ring(float i) { stand = i < .5 ? vec4(1.52, 1.16, .6, .3) : i < 1.5 ? vec4(1.34, 1., .54, .55) : i < 2.5 ? vec4(.98, .94, .52, .62) : i < 3.5 ? vec4(.62, .8, .5, .66) : vec4(.32, .58, .46, .7); cut_ = i < .5 ? vec4(.2, .8, .02, 50.) : i < 1.5 ? vec4(.5, .55, .06, 44.) : i < 2.5 ? vec4(.65, .45, .14, 38.) : i < 3.5 ? vec4(.8, .4, .26, 30.) : vec4(1., .4, .42, 22.); }      // pitch, length, spread, bend; cup, ruffle, milk, threads
      vec3 form(float u, float v, float shut) {
        float edge = pow(max(cos(u * 1.5708), 0.), .6 + .3 * step(.01, d.w)) * (1. + cut_.y * (.06 * sin(u * 6. + ph * 3.) + .025 * sin(u * 16. + ph * 7.))), r = v * edge, th = u * stand.z * (.45 + .55 * v), x = r * sin(th), y = r * cos(th), b = mix(stand.w, .9, shut) + .05 * sin(T * .5 + ph), an = y * b;
        float z = mix(cut_.x, 1.5, shut) * x * x + cut_.y * edge * v * v * (.085 * sin(u * 4. + ph + T * .55) + .04 * sin(u * 9. + ph * 2. - T * .4)); return vec3(x, sin(an) / b - z * sin(an), (1. - cos(an)) / b + z * cos(an));
      }
      void main() {
        q = a; k = d; L_ = a.xy; n = vec3(0., 0., 1.); vec2 P;
        if (a.z < .5) P = vec2(a.x * asp, a.y);
        else if (a.z < 1.5) {                    // a leaf that floats: it lies on the water and rocks with it
          float w = wind(b.x), id = a.w * 40.; vec2 v = spin(a.xy, c.x + .05 * sin(T * .3 + id)) * b.z; float dip = .05 * sin(T * .8 + id) + .04 * w; P = b.xy + vec2(v.x * (1. + .01 * w), v.y * (b.w + dip * (v.x / b.z) * .6) + .004 * sin(T * .9 + id + v.x * 6.)) + vec2(.004 * w, .003 * sin(T * .7 + id)); L_ = a.xy;
        } else if (a.z < 2.5) {                  // a leaf that stands: seen from the side, it bends its edge and nods
          float w = wind(b.x), id = a.w * 40.; vec2 v = a.xy; float r2 = dot(v, v); vec3 V = vec3(v, .32 * r2 + .07 * sin(atan(v.y, v.x) * 5. + id) * r2 - .1 * r2 * r2); float yaw = c.x, tilt = c.y + .07 * w; V.xy = spin(V.xy, yaw); V = vec3(V.x, V.y * cos(tilt) - V.z * sin(tilt), V.y * sin(tilt) + V.z * cos(tilt)); V.xy = spin(V.xy, c.z + .05 * w); P = b.xy + V.xy * b.z + vec2(.014 * w, .004 * w) * b.w; n = normalize(vec3(V.x * .5, V.y * .5, 1.)); L_ = a.xy;
        } else if (a.z < 3.5) {                  // a petal
          // b: which flower, its size, which way it points; c: its ring, how far the flower leans to us and to the side, how long it waits; d: how far out of focus
          ring(c.x); ph = a.w * 6.28318; if (d.w > .01) { cut_.y *= .5; stand.z *= 1.1; if (c.x < .5) stand.y = .94; }      // the great one: calmer petals, that come to a point
          float g = young > .5 ? grown(spring.z - .7 - c.w - .5 * a.w, 3.) : 1., w = wind(b.x), pitch = stand.x * (.93 + .14 * fract(a.w * 7.3)) * mix(.5, 1., g), sa = sin(b.w), ca = cos(b.w), sp = sin(pitch), cp = cos(pitch), tx = c.y + .045 * sin(T * .41 + b.x * 4.), tz = c.z + .05 * sin(T * .52 + b.x * 6.) + .07 * w * d.z, sx = sin(tx), cx = cos(tx), sz = sin(tz), cz = cos(tz);
          mat3 turn = mat3(cz, -sz, 0., sz * cx, cz * cx, sx, -sz * sx, -cz * sx, cx) * mat3(vec3(-sa, 0., ca), vec3(ca * sp, cp, sa * sp), vec3(-ca * cp, sp, -sa * cp)); float shut = .45 * (1. - g), u = a.x, v = a.y;
          vec3 p = turn * form(u, v, shut), du = turn * (form(u + .02, v, shut) - form(u - .02, v, shut)), dv = turn * (form(u, v + .02, shut) - form(u, v - .02, shut)); n = normalize(cross(du, dv) + vec3(0., 0., .00001)); p *= b.z * stand.y * (.93 + .14 * fract(a.w * 13.1)) * mix(.88, 1., g); P = carried(b.xy, d.z) + vec2(p.x, -p.y) / (1. - p.z * .4);
          k = vec4(cut_.z, d.x - 2. * d.w, cut_.w, c.x); L_ = vec2(p.z / b.z, d.y * (young > .5 ? .3 + .7 * g : 1.));
        } else if (a.z < 4.5) {                  // the heart: grains of light, and the glow around them
          float t = young > .5 ? .3 + .7 * grown(spring.z - .7 - c.w, 3.) : 1.; P = carried(b.xy, d.z) + vec2(b.z + .05 * d.y * sin(T * 1.1 + a.w * 40.), b.w) + a.xy * c.xy; k = vec4(d.x, t, 0., 0.);
        } else if (a.z < 5.5) {                  // a stem, from the water to what it holds up
          float s = a.x, w = wind(b.z); vec2 A = b.xy, B = b.zw + vec2(.02 * w, .005 * w) * c.w, M = mix(A, B, .5) + c.xy, C = A * (1. - s) * (1. - s) + 2. * s * (1. - s) * M + B * s * s, D = normalize(2. * (1. - s) * (M - A) + 2. * s * (B - M) + .00001); P = C + vec2(-D.y, D.x) * a.y * c.z * (1. - .3 * s); n = vec3(-D.y * a.y, D.x * a.y, sqrt(max(1. - a.y * a.y, 0.)));
        } else if (a.z > 8.5) {                  // the light a flower leaves on the water
          float t = young > .5 ? .3 + .7 * grown(spring.z - .7 - c.w, 3.) : 1.; P = carried(b.xy, d.z) + vec2(0., b.w) + a.xy * c.xy; k = vec4(d.x, t, 0., 0.);
        } else if (a.z > 7.5) {                  // grains of light: they leave the heart one by one and go up
          float t = fract(T * (.045 + .035 * a.w) + a.w * 17.3); P = carried(b.xy, c.z) + vec2(b.z * (1. + .9 * t) + .16 * c.x * sin(t * 6. + a.w * 40.) * t, -c.x * (.15 + 1.9 * t * (.55 + .6 * c.y))) + a.xy * b.w; k = vec4(smoothstep(.0, .1, t) * smoothstep(1., .35, t) * (.55 + .45 * sin(T * (1.5 + 2. * a.w) + a.w * 50.)), 0., 0., 0.);
        } else {                                 // rain: a thread of it, now and then
          float t = fract(T * (.8 + .5 * a.w) + a.w * 17.), id = floor(T * (.8 + .5 * a.w) + a.w * 17.); vec2 at_ = vec2(hash(vec2(id, a.w * 91.)) * asp * 1.1, mix(-.15, 1.05, t)); at_.x -= .06 * at_.y; P = at_ + vec2(a.x * .0008 - .06 * a.y * b.x, a.y * b.x); k = vec4(smoothstep(.0, .1, t), 0., 0., 0.);
        }
        P_ = P; gl_Position = vec4(P.x / asp * 2. - 1., 1. - P.y * 2., 0., 1.);
      }`,
    frag: `#extension GL_OES_standard_derivatives : enable
      precision highp float; uniform vec3 ink[6], seat; uniform vec4 bloom; uniform vec2 far, size; uniform sampler2D baked; uniform float T, open, asp, hor; varying vec4 q, k; varying vec3 n; varying vec2 P_, L_; ${TOOLS}
      vec4 leaf_(vec2 v, float soft_) { return texture2D(baked, vec2((clamp(v / 1.04, -.995, .995) * .5 + .5) * vec2(.5, 1.)), soft_); }
      vec4 skin(vec2 p) { vec2 m = abs(fract(p * .5) * 2. - 1.); return texture2D(baked, vec2(.504 + .49 * m.x, m.y)); }      // it goes there and back, so that it has no seam
      // threads of light running out from the heart, as fine as the screen allows
      float veins(float kk, float thin, float luck) { float w = fwidth(kk) + .0001, g = abs(fract(kk) - .5) * 2.; return (1. - smoothstep(thin, thin + max(.3, w * 1.8), g)) * (1. - smoothstep(.45, 1., w)) * (.45 + .55 * hash(vec2(floor(kk), luck * 91.))) + .3 * smoothstep(.45, 1., w); }
      // rain on the water: rings that open and are gone. rgb is not needed: only how much each lifts the light
      float rings(vec2 g, float k_) { float l = 0.; for (int i = 0; i < 3; i++) { float n_ = float(i), z = 1. + .55 * n_; vec2 u = g * z + n_ * 3.7, c = floor(u); float h = hash(c + n_ * 11. + k_), t = fract(T * (.22 + .12 * h) + h * 9.), turn = floor(T * (.22 + .12 * h) + h * 9.); vec2 o = fract(u) - .5 - .34 * (vec2(hash(c + turn * 1.3), hash(c + turn * 2.1 + 4.)) - .5); float d = length(o), R = .33 * pow(t, .7); l += (exp(-abs(d - R) / .012) + .5 * exp(-abs(d - R * .62) / .01)) * (1. - t) * smoothstep(0., .04, t) * smoothstep(.5, .42, d) * step(.35, h); } return l; }
      void main() {
        vec2 p = P_; float calm = close_by(p, seat); vec3 rosy = mix(vec3(1., .5, .72), ink[3], .35); vec2 lamp_ = bloom.xy;
        if (q.z < .5) {
          float hz = far.x, under = p.y - hz; vec3 deep = vec3(.004, .026, .045), mist = vec3(.018, .115, .145);
          if (under < 0.) {                      // the far bank is only a breath of light over the water
            float hi = -under; vec3 c = mix(mist, mix(deep, vec3(.03, .012, .05), .6), smoothstep(.0, .3, hi)); c += vec3(.12, .05, .13) * exp(-hi * 9.) * exp(-abs(p.x - lamp_.x) * 1.8) * .5; c *= 1. - .4 * calm; gl_FragColor = vec4(c * open, 1.); return;
          }
          float z = 1. / (under + .1); vec2 g = vec2((p.x - far.y) * z, z * 1.5); vec4 s1 = skin(g * vec2(.2, .5) + vec2(T * .004, T * .006)), s2 = skin(g * vec2(.47, 1.15) + vec2(-T * .007, T * .004) + .3); float wide_ = s1.g * .6 + s2.g * .4, line_ = pow(smoothstep(.45, 1., s1.r * .62 + s2.r * .5), 2.) * smoothstep(.0, .1, under);
          vec3 c = mix(mix(mist, deep, smoothstep(.0, .42, under)), mist * .62, smoothstep(.45, .8, wide_) * .4 * smoothstep(.0, .2, under)); c += vec3(.16, .5, .56) * line_ * .3 + vec3(.12, .05, .13) * exp(-under * 14.) * exp(-abs(p.x - lamp_.x) * 1.8) * .5;
          // the flower lies in the water too, drawn out in threads
          vec2 o = vec2(p.x - lamp_.x + (s2.a - .5) * .06, p.y - lamp_.y - bloom.z * 1.05); float glow_ = exp(-dot(o * vec2(1.1, .6), o * vec2(1.1, .6)) / (bloom.z * bloom.z * .55)); c += rosy * glow_ * .03; float rain = rings(g * vec2(1.15, 1.5), 0.); c += mix(vec3(.35, .85, .9), vec3(1., .6, .85), glow_) * rain * .42 * smoothstep(.0, .12, under);
          c *= 1. - .4 * calm; gl_FragColor = vec4(c * open, 1.); return;
        }
        if (q.z < 2.5) {                         // leaves, with the rain standing on them
          float up_ = step(1.5, q.z), soft_ = k.x; vec4 t = leaf_(L_, soft_ * 5.); float r = length(L_), an = atan(L_.y, L_.x), id = q.w * 40., al = t.a; if (al < .01) discard; float edge = clamp((1. - leaf_(L_, 4.).a) * 2.2, 0., 1.);
          vec3 jade = mix(vec3(.2, .95, .78), vec3(.35, .75, 1.), .5 * fract(q.w * 5.7)); float hairs = pow(.5 + .5 * cos(an * 84.), 5.) * smoothstep(.22, .62, r) * (1. - soft_), rays = t.g * (.55 + .45 * sin(r * 7. - T * .7 + id + an * 2.));      // light goes out along its ribs
          vec3 c = jade * (.03 + .045 * t.r + .3 * rays * (1. - .6 * soft_) + .07 * hairs + .17 * edge) * k.y; c += vec3(1., .5, .78) * exp(-length(p - lamp_) / (bloom.z * .75)) * .13 * (.3 + t.r);
          float tw = pow(.5 + .5 * sin(T * 1.1 + L_.x * 21. + L_.y * 17. + id), 2.); c += mix(vec3(.75, 1., .97), vec3(1.), tw) * smoothstep(.5, .95, t.b) * (.16 + .8 * tw) * (1. - soft_);      // the rain that stands on it, catching the light in turn
          vec2 run_ = .5 * vec2(sin(T * .31 + id) + .3 * sin(T * .83 + id * 2.), cos(T * .27 + id * 1.6)), e = (L_ - run_) / .045; float d = length(e); if (d < 1.3) c += vec3(.8, 1., .97) * (exp(-d * d * 9.) * .9 + exp(-d * d * 1.8) * .22) * smoothstep(1.3, .9, d) * (1. - soft_);      // one drop still runs
          c *= 1. - .62 * calm; float cover = mix(.72, .5, soft_); gl_FragColor = vec4(c * al, al * cover) * open; return;
        }
        if (q.z < 3.5) {                         // a petal: a veil with threads in it
          float u = q.x, v = q.y, luck = q.w, milk = k.x, blur = max(k.y, 0.), body = max(-k.y * .5, 0.), ghost = 1. - min(k.w, 1.); vec3 N = normalize(n), L = normalize(vec3(-.45, -.62, .62)), white = vec3(1.);
          float torn = .02 * noise(vec2(u * 30. + luck * 9., 1.)) + .012 * noise(vec2(u * 90., luck * 30.)), fv = fwidth(v) + .00001, e = 1. - v - torn, px = e / fv, lean = 1. - abs(N.z), edge = smoothstep(0., 1.4, px) * smoothstep(0., .02 + .42 * blur, e + .025 * (1. - blur));
          float bend_ = u * k.z + .22 * sin(v * 6. + luck * 17.) * (1. + u), thread = veins(bend_, .06, luck) * (1. - blur) + .16 * blur, fine_ = veins(bend_ * 2. + .5, .04, luck + .3) * smoothstep(.45, .85, v) * (1. - blur), pulse = pow(.5 + .5 * sin(v * 5.5 - T * .85 + luck * 25. + u * .8), 9.); thread *= 1. + 1.5 * pulse; fine_ *= 1. + 1.2 * pulse;
          float silk = pow(noise(vec2(u * 5. + luck * 40., v * 1.1 + luck * 9. + T * .03)), 3.), cells = .82 + .18 * noise(vec2(bend_, v * 60.)), gloss = pow(max(dot(reflect(-L, N * sign(N.z + .0001)), vec3(0., 0., 1.)), 0.), 18.), hot = exp(-v * v / .085) * smoothstep(.5, 3., k.w);
          float light = .03 + .1 * milk + lean * lean * (.14 + .2 * milk) + (thread * (.2 + .22 * milk) + fine_ * .12) * cells * (.45 + .55 * v + milk * .3) + silk * (.12 + .2 * milk) + gloss * (.14 + .16 * milk), lip = (exp(-px * .55) * .55 + .16 * exp(-px * .1)) * (1. - blur) + .28 * exp(-e / .09) * blur;
          vec3 cool = mix(rosy, vec3(.66, .5, 1.), .5 * ghost), tint = mix(cool, white, .06 + .62 * milk), c = tint * (light + lip * (.6 + .6 * silk)) * (1.18 + .3 * smoothstep(-.4, .8, L_.x)) + vec3(1., .74, .56) * hot * (.1 + .34 * thread) + (prism(px * .1 + .1) - .4) * exp(-px * .4) * .16 * (1. - blur);
          if (body > .01) {                      // the great one keeps the colours of the picture: rose at the tips, pale inside, gold at the heart
            float tip = smoothstep(.45, 1.02, v + .12 * u * u); vec3 own = mix(mix(vec3(1., .84, .78), vec3(1., .78, .87), smoothstep(.05, .5, v)), vec3(1., .5, .7), tip); c = mix(c, c * mix(vec3(1.), own * 1.18, .55), min(body * 1.3, 1.)); c += own * body * (.05 + .14 * milk + .12 * silk + .1 * lean) * (1. - .6 * ghost); }
          c *= .86 * L_.y * (1. - .5 * calm); gl_FragColor = vec4(c, .12 + .7 * milk + .16 * lean + .3 * body * (1. - ghost)) * edge * open; return;
        }
        if (q.z < 4.5) {                         // the grains of the heart, some of gold, and the glow around them
          float r = length(L_), tw = .6 + .4 * sin(T * (1. + 2. * q.w) + q.w * 60.); vec3 c = k.x > 1.5 ? mix(vec3(1., .66, .16), vec3(1., .9, .55), smoothstep(.7, -.4, L_.y)) * exp(-r * r * 3.2) * (.7 + .3 * tw) : k.x > .5 ? vec3(1., .74, .56) * exp(-r * r * 3.) * smoothstep(1., .6, r) * .24 : vec3(1., .93, .78) * exp(-r * r * 6.) * tw; gl_FragColor = vec4(c * k.y * (1. - .5 * calm) * open, k.x > 1.5 ? exp(-r * r * 2.4) * smoothstep(1., .7, r) * .92 * open : 0.); return;
        }
        if (q.z < 5.5) { float x = q.y, lit = exp(-pow((x + .72) / .2, 2.)); vec3 c = vec3(.004, .03, .035) + vec3(.2, .85, .75) * lit * (.12 + .3 * pow(max(1. - abs(fract(q.x * .8 - T * .09 + q.w) - .5) * 5., 0.), 2.)) * k.y; float al = smoothstep(1., mix(.75, .1, k.x), abs(x)) * smoothstep(0., .04, q.x); c *= 1. - .6 * calm; gl_FragColor = vec4(c * al, al * .9) * open; return; }
        if (q.z > 8.5) {                         // its light on the water, broken by the rain
          float under = max(p.y - far.x, 0.), z = 1. / (under + .1); vec2 g = vec2((p.x - far.y) * z, z * 1.5); vec4 s1 = skin(g * vec2(.2, .5) + vec2(T * .004, T * .006)), s2 = skin(g * vec2(.47, 1.15) + vec2(-T * .007, T * .004) + .3); float fall_ = exp(-dot(L_, L_) * 3.2) * smoothstep(1., .75, length(L_)), line_ = pow(smoothstep(.4, 1., s1.r * .6 + s2.r * .55), 1.6);
          gl_FragColor = vec4(mix(rosy, vec3(.7, .45, 1.), .3 * s2.g + .3 * smoothstep(-.2, .9, L_.y)) * fall_ * (.13 + 1.1 * line_ + .12 * smoothstep(.45, .7, s1.a)) * k.x * k.y * (1. - .6 * calm) * open, 0.); return;
        }
        if (q.z > 7.5) { float r = length(L_); gl_FragColor = vec4(mix(vec3(1., .62, .82), vec3(1., .88, .6), q.w) * (exp(-r * r * 14.) + .22 * exp(-r * r * 3.)) * smoothstep(1., .7, r) * k.x * (1. - .7 * calm) * open, 0.); return; }      // what rises from the heart
        float al = smoothstep(1., .2, abs(q.x)) * smoothstep(-1., .6, q.y) * k.x * .3 * (1. - .7 * calm); gl_FragColor = vec4(vec3(.45, .85, .95) * al * open, 0.);
      }`,
    // bloom: where the great flower lies, its size, and whether it stands on a stem (on a phone, beside the cat) or floats; far: where the pond ends, and the middle of it
    uniforms: ({ asp, cx, cy, S, slim }) => ({ bloom: slim ? [asp * .8, cy - S * .22, .115, 1] : asp <= 1.25 ? [asp * .5, .885, Math.min(.226, asp * .27), 0] : [cx - S * 1.76, .785, min(.3, S * .88), 0], far: [cy - S * (slim ? .75 : .82), asp * .5] }),
    sky: `floor_ = 0.; starry = 0.; grain *= .1; dust = .01; v = 0.; vec2 at = vec2(p.x / asp, 1. - p.y); vec4 t = texture2D(flora, at), g_ = texture2D(bed, at); vec2 px_ = .6 / size; vec3 e1 = texture2D(flora, at + px_).rgb, e2 = texture2D(flora, at - px_).rgb, e3 = texture2D(flora, at + px_ * vec2(1., -1.)).rgb, e4 = texture2D(flora, at + px_ * vec2(-1., 1.)).rgb; t.rgb = mix(t.rgb, (e1 + e2 + e3 + e4) * .25, smoothstep(.04, .2, max(abs(e1.g - e2.g), abs(e3.g - e4.g)))); vec3 mist = max(g_.rgb - .1, 0.); over = vec4(1. - (1. - min(t.rgb, 1.)) * (1. - min(mist * .6 + mist * mist * 1.1, 1.)), 1.); open_ = .3 * smoothstep(hor - .2, hor - .5, p.y);`,
    plant(add, L) {
      const { asp, cx, cy, S, foot, slim } = L, [rnd, near] = dice(97), { bloom: [bx, by, bs], far: [hz] } = STAGES.pond.uniforms(L), all = [], put = (z, f) => all.push([z, f]);
      put(-9, () => add.quad((u, v) => [u * .5 + .5, v * .5 + .5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
      const sheet = (f, m = 10) => spread(add, m, m, (s, r) => f(s * 2 - 1, r * 2 - 1));
      // leaves that lie on the water: the further, the smaller and the flatter. soft: how far out of focus
      const pad = (x, y, r, o = {}) => { const l = rnd(), turn = rnd() * TAU, flat_ = .2 + .34 * min(1, max(0, (y - hz) / .75)); put(y, () => sheet((u, v) => [u, v, 1, l, x, y, r, flat_, turn, 0, 0, 0, o.soft || 0, o.lit || near(.99, 1), 0, 0])); };
      const stand = (x, y, r, yaw, tilt, roll, z, o = {}) => { const l = rnd(); put(z, () => sheet((u, v) => [u, v, 2, l, x, y, r, 1, yaw, tilt, roll, 0, o.soft || 0, o.lit || 1, 0, 0], 16)); };
      const stem = (x0, y0, x1, y1, w, bow, z, o = {}) => { const l = rnd(); put(z, () => add.strip(24, (s, v) => [s, v, 5, l, x0, y0, x1, y1, bow, o.sag || 0, w, 1, o.soft || 0, o.lit || 1, 0, 0])); };
      const k = slim ? .5 : 1, roomy = asp > 1.25;
      if (slim) { for (const [u, y, r] of [[.08, .3, .05], [.95, .46, .07], [.05, .52, .075], [.78, .62, .09], [.12, .74, .11], [.92, .84, .12], [.4, .93, .13]]) pad(u * asp, y, r); pad(cx, foot + .012, S * 1.25, { lit: .8 }); }
      else {
        for (const [x, y, r, soft] of [[.1, hz + .03, .05, .5], [.36, hz + .022, .04, .55], [.62, hz + .05, .06, .4], [asp - .5, hz + .02, .04, .55], [asp - .16, hz + .045, .07, .45], [.22, hz + .115, .1, .22], [asp - .05, hz + .17, .12, .16], [.5, hz + .19, .085, .1]]) pad(x, y, r, { soft });
        for (const [x, y, r] of roomy ? [[.09, .68, .11], [.42, .5, .085], [.27, 1.0, .15], [.05, .93, .16], [asp - .06, .93, .2], [.62, 1.03, .13]] : [[.05, .74, .1], [.07, .93, .16], [asp - .05, .9, .16], [bx - .1, 1.03, .13]]) pad(x, y, r); pad(cx + .01, foot + .015, S * 1.32, { lit: .72 });
        // those that stand out of it, near and far
        if (roomy) { stem(.33, hz + .2, .41, hz - .09, .0045, -.03, hz + .1, { soft: .5 }); stand(.41, hz - .1, .085, .4, 1.15, -.2, hz + .11, { soft: .4, lit: .8 }); stem(asp - .2, hz + .24, asp - .28, hz - .1, .005, .03, hz + .12, { soft: .4 }); stand(asp - .28, hz - .11, .1, 2.2, 1.2, .25, hz + .13, { soft: .34, lit: .85 }); }
        stem(asp - .05, 1.05, asp - .12, .52, .008, .03, 1.2); stand(asp - .13, .5, .16, 1., 1.02, .3, 1.21, { lit: .9 });
      }
      // the stem that carries the flower, and the flower: three whorls, painted from the back to the front
      // a flower afloat: rings of cloth, from the ghosts outside to the heart; its light on the water, the grains in it and those that leave
      const lotus = (x, y, size, tx, tz, o = {}) => { const z = o.z == null ? y : o.z, lit = o.lit || (slim ? y > .48 ? .55 : .85 : x < .34 ? .62 : 1), blur = o.blur || 0,      // dimmer where the words are
          wait = o.wait || 0, fine = size > .12 ? 1 : size > .05 ? .6 : .4, body = o.body || 0, rings = o.rings || (fine > .5 ? [[6, 0], [8, 1], [7, 2], [5, 3], [4, 4]] : [[6, 1], [5, 2], [4, 4]]), from = o.from == null ? rnd() * TAU : o.from, reach = size * 1.35, on = o.stem || 0;
        if (!on) put(z - .001, () => add.quad((u, v) => [u, v, 9, 0, x, y, 0, size * .42, reach * 1.25, reach * .9, 0, wait, (1 - .35 * blur) * lit, 0, 0, 0]));
        put(z, () => { rings.forEach(([many, ring]) => { for (let i = 0; i < many; i++) { const l = rnd(), az = from + ring * .41 + (i + near(-.12, .12)) / many * TAU; spread(add, round(13 * fine), round(20 * fine), (s, r) => [r * 2 - 1, s, 3, l, x, y, size, az, ring, tx, tz, wait, blur, lit, on, body]); } }); if (on && !body) return;
          const up = size * cos(tx); add.quad((u, v) => [u, v, 4, 0, x, y, 0, -up * .24, size * .62 * lit, size * .5 * lit, 0, wait, 1, 0, on, 0]); if (blur < .3) for (let i = 0; i < 34 * fine; i++) { const l = rnd(), an = rnd() * TAU, r = size * .2 * Math.sqrt(rnd()), dot_ = size * near(.013, .024); add.quad((u, v) => [u, v, 4, l, x, y, r * cos(an), -up * near(.16, .36) + r * sin(an) * sin(tx), dot_, dot_, 0, wait, body && i % 3 ? 2 : 0, size, on, 0]); } });
        if (!on) rise(x, y, size, 16 * fine, z); };
      const rise = (x, y, size, many, z, on = 0) => { for (let i = 0; i < many * k; i++) { const l = rnd(), ox = near(-.3, .3) * size, h = rnd(), dot_ = near(.0018, .0044) * (rnd() < .15 ? 1.7 : 1); put(z + .001, () => add.quad((u, v) => [u, v, 8, l, x, y, ox, dot_, size, h, on, 0, 0, 0, 0, 0])); } };
      // the great one: made like the small ones, with the pink and the gold of the picture
      if (slim) stem(asp * .95, cy + S * 1.1, bx, by, bs * .034, bs * .2, by + .19); lotus(bx, by, bs, .56, -.06, { z: slim ? by + .2 : by, lit: 1, stem: slim ? 1 : 0, body: .25, from: .2, rings: [[6, 0], [8, 1], [7, 2], [6, 3], [4, 4]] }); rise(bx, by, bs * .9, 46, by + .2, slim ? 1 : 0);
      // the small ones, adrift around it
      for (const [x, y, size, tz, o] of slim ? [[asp * .2, foot + .075, .05, -.08, { wait: .3 }], [asp * .07, .36, .022, 0, { blur: .4, wait: .7 }], [asp * .8, .74, .046, .1, { wait: .4 }], [asp * .62, .6, .026, 0, { wait: .8 }]]
          : roomy ? [[.13, .455, .04, .1, { blur: .1, wait: .6 }], [.5, .37, .036, 0, { blur: .15, wait: .9 }], [.24, .335, .022, 0, { blur: .4, wait: 1.1 }], [.64, .3, .017, 0, { blur: .5, wait: 1.2 }], [asp - .05, .31, .018, 0, { blur: .5, wait: 1.15 }], [asp - .075, .69, .06, .1, { wait: .45 }], [.1, .93, .08, .12, { wait: .3 }], [.66, .95, .046, -.1, { wait: .6 }]]
          : [[asp - .1, .8, .062, .1, { wait: .4 }], [.09, .745, .05, .1, { wait: .5 }], [cx - S * 1.35, .56, .034, 0, { blur: .2, wait: .8 }], [asp - .07, .42, .026, 0, { blur: .4, wait: .9 }], [.1, .36, .02, 0, { blur: .5, wait: 1.1 }], [.1, .945, .062, -.1, { wait: .3 }]]) lotus(x, y, size, near(.46, .6), tz, o);
      for (let i = 0; i < 46 * k; i++) { const l = rnd(), t = near(.02, .05); put(9, () => add.quad((u, v) => [u, v, 7, l, t, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])); }
      all.sort((p, q) => p[0] - q[0]).forEach(q => q[1]());
    }
  };

  // a second painted sheet, for the places made of flowers: red combed out, green curds, blue drops, alpha smoke
  const SMOKE = `precision highp float; varying vec2 at; ${TOOLS}
      const vec2 P = vec2(8., 4.);
      float soft(vec2 p, vec2 per) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hash(mod(i, per)), hash(mod(i + vec2(1., 0.), per)), f.x), mix(hash(mod(i + vec2(0., 1.), per)), hash(mod(i + 1., per)), f.x), f.y); }
      float curd(vec2 p, float f, float no) { vec2 per = P * f, g = p * f + no, i = floor(g); float m = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 n = vec2(float(x), float(y)), c = mod(i + n, per), o = g - i - n - .5 - .8 * (vec2(hash(c + no), hash(c + no + 71.)) - .5); m = min(m, dot(o, o)); } return 1. - min(m, 1.); }
      float combed(vec2 p, float f, float no) { return soft(vec2(p.x * f, p.y * f * .25) + no, vec2(P.x * f, P.y * f * .25)); }
      void main() {
        vec2 p = at * P, w = p + .16 * vec2(soft(p * 2. + 3., P * 2.) - .5, soft(p * 2. + 17., P * 2.) - .5) + .07 * vec2(soft(p * 5. + 5., P * 5.) - .5, soft(p * 5. + 41., P * 5.) - .5);
        float strands = .34 * combed(w, 8., 1.) + .28 * combed(w, 16., 5.) + .22 * combed(w, 36., 9.) + .16 * combed(w, 72., 2.), smoke = .36 * soft(w * 2. + 2., P * 2.) + .27 * soft(w * 4. + 7., P * 4.) + .18 * soft(w * 9. + 4., P * 9.) + .11 * soft(w * 19. + 8., P * 19.) + .08 * soft(w * 40. + 1., P * 40.);
        float curds = .5 * curd(w, 3., 0.) + .29 * curd(w, 7., 3.) + .14 * curd(w, 15., 7.) + .07 * curd(p, 31., 1.), shoal = smoothstep(.45, .68, .6 * soft(p * 2. + 9., P * 2.) + .4 * soft(p * 6. + 1., P * 6.)); vec2 g = p * 34., i = floor(g); float drop_ = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 n = vec2(float(x), float(y)), c = mod(i + n, P * 34.); float h = hash(c + 5.), z = hash(c + 17.); if (h < .04 + .5 * shoal) drop_ = max(drop_, smoothstep(1., .3, length(g - i - n - .5 - .8 * (vec2(hash(c + 3.), hash(c + 71.)) - .5)) / mix(.09, .32, z * z * z)) * (.4 + .6 * z)); }
        gl_FragColor = vec4(clamp((strands - .5) * 1.9 + .5, 0., 1.), curds, drop_, clamp((smoke - .5) * 1.8 + .5, 0., 1.));
      }`;
  // ---- flowers made of cloth, for the places that are all flowers ----
  // Every petal is a piece of silk that bends away from the axis of its flower. What kind of flower it is, and which ring of
  // it, says how it stands; two colours, from the heart to the tip, are taken from the place's own dyes. A place adds its
  // ground (what lies behind everything) and says where things are; the rest is the same for all of them:
  // 3 petals, 4 hearts, 5 stems, 6 leaves, 7 blades of grass, 8 glints, 9 pads that float, 10 the dark under what floats.
  const PETALS = { peony: [0, [8, 9, 9, 8, 6], [1.72, 1.4, 1.05, .7, .32]], rose: [10, [6, 6, 5], [1.36, 1., .6]], lily: [20, [3, 3], [1.02, .9]], nymph: [30, [11, 10, 8], [1.3, .96, .58]], plume: [40, [5], [1.24]] };      // which kind, how many petals in each ring, and how far each ring opens
  const CLOTH = {
    vert: `precision highp float; attribute vec4 a, b, c, d; uniform vec4 dye[16]; uniform vec3 seat, stir; uniform float T, asp; varying vec4 q, k; varying vec3 n, tip_, base_; varying vec2 P_, L_; ${TOOLS} ${GLSL}
      vec2 spin(vec2 v, float an) { return vec2(v.x * cos(an) - v.y * sin(an), v.x * sin(an) + v.y * cos(an)); }
      // the wind, one for everything: slow, with a gust now and then
      float wind(float x) { return .62 * sin(T * .74 + x * 1.3) + .38 * sin(T * 1.31 + x * 2.1 + 1.) + .5 * (noise(vec2(T * .19 - x * .5, 3.)) - .5); }
      // stir: how far the wind carries what stands, how far the water carries what floats, and how fast what floats turns
      vec2 carried(vec2 v, float s, float luck) { float w = wind(v.x); return v + stir.x * vec2(.02 * w, .005 * w) * s + (1. - s) * stir.y * vec2(sin(T * .21 + luck * 40.) + .3 * sin(T * .5 + v.x * 9.), .7 * cos(T * .17 + luck * 27.) + .3 * sin(T * .72 + v.x * 13.)); }
      vec4 stand, cut_; float outline, ph, i_;      // pitch, length, spread, bend; cup, ruffle, thickness, threads
      void cloth_(float i) {
        i_ = i;
        if (i < 4.5) { stand = i < .5 ? vec4(1.72, .88, .74, .5) : i < 1.5 ? vec4(1.4, .98, .7, .7) : i < 2.5 ? vec4(1.05, 1., .66, .8) : i < 3.5 ? vec4(.7, .98, .6, .84) : vec4(.32, .94, .56, .8); cut_ = i < .5 ? vec4(.5, 1.25, .74, 24.) : i < 1.5 ? vec4(.66, 1.4, .8, 22.) : i < 2.5 ? vec4(.8, 1.5, .86, 20.) : i < 3.5 ? vec4(.95, 1.6, .9, 18.) : vec4(1.05, 1.6, .94, 16.); outline = .42; }
        else if (i < 14.5) { stand = i < 10.5 ? vec4(1.36, 1., .84, .3) : i < 11.5 ? vec4(1., .86, .8, .52) : vec4(.6, .64, .74, .74); cut_ = i < 10.5 ? vec4(.36, .55, .8, 22.) : i < 11.5 ? vec4(.7, .62, .86, 20.) : vec4(1., .7, .9, 16.); outline = .46; }
        else if (i < 24.5) { stand = i < 20.5 ? vec4(1.02, 1., .3, 1.05) : vec4(.9, .97, .4, .95); cut_ = vec4(.55, .3, .84, 9.); outline = .92; }
        else if (i < 34.5) { stand = i < 30.5 ? vec4(1.3, 1., .36, .3) : i < 31.5 ? vec4(.96, .94, .34, .36) : vec4(.58, .82, .32, .42); cut_ = vec4(.9, .16, .82, 8.); outline = .8; }
        else { stand = vec4(1.22, 1., .74, .34); cut_ = vec4(.3, .1, .95, 12.); outline = .78; }
      }
      float pin;
      vec3 form(float u, float v, float shut) {
        float edge = (outline > .55 ? pow(max(cos(u * 1.5708), 0.), outline) : pow(max(1. - pow(abs(u), 2.6), 0.), outline)) * (1. + cut_.y * (.06 * sin(u * 6. + ph * 3.) + .035 * sin(u * 17. + ph * 7.))), r = v * edge, th = u * stand.z * (.45 + .55 * v), x = r * sin(th), y = r * cos(th), b_ = mix(stand.w, .9, shut) + .05 * sin(T * .5 + ph), an = y * b_;
        float z = mix(cut_.x, 1.5, shut) * x * x + cut_.y * edge * v * v * (.085 * sin(u * 4. + ph + T * .55) + .045 * sin(u * 9. + ph * 2. - T * .4) + (i_ < 4.5 ? .03 * sin(u * 21. + ph * 5.) * v * v : 0.)) + pin * x * v; return vec3(x, sin(an) / b_ - z * sin(an), (1. - cos(an)) / b_ + z * cos(an));
      }
      void main() {
        q = a; k = d; L_ = a.xy; n = vec3(0., 0., 1.); tip_ = base_ = vec3(1.); vec2 P;
        if (a.z < .5) P = vec2(a.x * asp, a.y);
        else if (a.z < 3.5) {                    // a petal. b: which flower, its size, which way it points; c: which ring of which kind, how it leans to us and aside, how long it waits; d: its dye, out of focus, on a stem, its light
          cloth_(c.x); ph = a.w * 6.28318; pin = c.x > 39.5 ? .42 : 0.; float luck = fract(b.x * 7.3 + b.y * 3.1), g = young > .5 ? grown(spring.z - .5 - c.w - .5 * a.w, 3.) : 1., w = wind(b.x) * stir.x * d.z, pitch = stand.x * (.93 + .14 * fract(a.w * 7.3)) * mix(.78, 1., g), az = b.w + (1. - d.z) * stir.z * sin(T * .13 + luck * 50.), sa = sin(az), ca = cos(az), sp = sin(pitch), cp = cos(pitch), tx = c.y + .045 * sin(T * .41 + b.x * 4.), tz = c.z + .05 * sin(T * .52 + b.x * 6.) + .07 * w, sx = sin(tx), cx = cos(tx), sz = sin(tz), cz = cos(tz);
          mat3 turn = mat3(cz, -sz, 0., sz * cx, cz * cx, sx, -sz * sx, -cz * sx, cx) * mat3(vec3(-sa, 0., ca), vec3(ca * sp, cp, sa * sp), vec3(-ca * cp, sp, -sa * cp)); float shut = .2 * (1. - g), u = a.x, v = a.y;
          vec3 p = turn * form(u, v, shut), du = turn * (form(u + .02, v, shut) - form(u - .02, v, shut)), dv = turn * (form(u, v + .02, shut) - form(u, v - .02, shut)); n = normalize(cross(du, dv) + vec3(0., 0., .00001)); p *= b.z * stand.y * (.9 + .2 * fract(a.w * 13.1)) * mix(.9, 1., g); P = carried(b.xy, d.z, luck) + vec2(p.x, -p.y) / (1. - p.z * .4);
          int i = int(d.x + .5); for (int j = 0; j < 8; j++) if (j == i) { tip_ = dye[j * 2].rgb; base_ = dye[j * 2 + 1].rgb; } k = vec4(cut_.z, d.y, cut_.w, mod(c.x, 10.)); L_ = vec2(p.z / b.z, d.w * (young > .5 ? .85 + .15 * g : 1.));
        } else if (a.z < 4.5) {                  // the heart: grains of gold, and the glow round them. c: how large; what it is (0 a grain, 1 a glow), its dye
          float luck = fract(b.x * 7.3 + b.y * 3.1); int i = int(c.w + .5); for (int j = 0; j < 8; j++) if (j == i) tip_ = dye[j * 2 + 1].rgb; P = carried(b.xy, d.z, luck) + b.zw + a.xy * c.xy; k = vec4(c.z, d.y, d.w, 0.);
        } else if (a.z < 5.5) {                  // a stem, from one point to another. c: how it bows, how thick; d: out of focus, its light
          float s = a.x, w = wind(b.z) * stir.x; vec2 A = b.xy, B = b.zw + vec2(.02 * w, .005 * w) * c.w, M = mix(A, B, .5) + c.xy, C = A * (1. - s) * (1. - s) + 2. * s * (1. - s) * M + B * s * s, D = normalize(2. * (1. - s) * (M - A) + 2. * s * (B - M) + .00001); P = C + vec2(-D.y, D.x) * a.y * c.z * (1. - .3 * s); n = vec3(-D.y * a.y, D.x * a.y, sqrt(max(1. - a.y * a.y, 0.)));
        } else if (a.z < 6.5) {                  // a leaf. b: where, its size, how narrow; c: which way, how it turns to us, on a stem, its dye
          float w = wind(b.x) * stir.x * c.z, luck = a.w; vec2 v = spin(a.xy * vec2(1., b.w) * vec2(1., cos(c.y + .25 * w)), c.x + .08 * w); int i = int(c.w + .5); for (int j = 0; j < 8; j++) if (j == i) { tip_ = dye[j * 2].rgb; base_ = dye[j * 2 + 1].rgb; } P = carried(b.xy, c.z, luck) + v * b.z;
        } else if (a.z < 7.5) {                  // a blade of grass, or a hair of it. b: from where, to where; c: how it bows, how thick, how much dew; d: its dye, out of focus, its light
          float s = a.x, w = wind(b.x + b.z) * stir.x * (.6 + .8 * a.w); vec2 A = b.xy, B = b.zw + vec2(.045 * w, .012 * w), M = mix(A, B, .55) + c.xy + vec2(.014 * w, 0.), C = A * (1. - s) * (1. - s) + 2. * s * (1. - s) * M + B * s * s, D = normalize(2. * (1. - s) * (M - A) + 2. * s * (B - M) + .00001); P = C + vec2(-D.y, D.x) * a.y * c.z * (1. - .85 * s * s) * (1. + 2. * d.y); int i = int(d.x + .5); for (int j = 0; j < 8; j++) if (j == i) { tip_ = dye[j * 2].rgb; base_ = dye[j * 2 + 1].rgb; } L_ = vec2(s * length(b.zw - b.xy), a.y); k = vec4(c.w, d.y, d.z, D.x);
        } else if (a.z > 8.5) {                  // what lies flat on the water: 9 a pad, 10 the dark under a blossom. b: where, its size, how flat; c: which way it is turned, its dye; d: out of focus, its light
          float luck = a.z > 9.5 ? fract(b.x * 7.3 + b.y * 3.1) : a.w; int i = int(c.w + .5); for (int j = 0; j < 8; j++) if (j == i) { tip_ = dye[j * 2].rgb; base_ = dye[j * 2 + 1].rgb; } vec2 v = a.z > 9.5 ? a.xy * b.zw : a.xy * b.z * vec2(1., b.w); P = carried(b.xy, 0., luck) + v; L_ = a.xy; k = vec4(c.x, d.x, d.y, 0.);
        } else {                                 // a glint: light caught by water. b: where, its size, which way its rays go; c: what it is (0 a drop, 1 a star, 2 a hook of light), how fast it comes and goes, its dye, how it is carried
          float t = T * c.y + a.w * 60., tw = pow(.5 + .5 * sin(t), 2.) * (.6 + .4 * sin(t * 2.7 + 1.)); if (c.x > .5 && c.x < 1.5) tw = .5 + .5 * tw; int i = int(c.z + .5); for (int j = 0; j < 8; j++) if (j == i) tip_ = dye[j * 2].rgb; k = vec4(c.x, tw, d.w * (young > .5 ? smoothstep(0., .5, spring.z - .6 - 1.8 * a.w) : 1.), d.y); L_ = a.xy; float w = wind(b.x) * stir.x * c.w; P = b.xy + vec2(.03 * w, .008 * w) + d.x * vec2(sin(T * .4 + a.w * 30.), .3 * cos(T * .33 + a.w * 20.)) + spin(a.xy, b.w) * b.z * (c.x > .5 ? .75 + .35 * tw : 1.);
        }
        P_ = P; gl_Position = vec4(P.x / asp * 2. - 1., 1. - P.y * 2., 0., 1.);
      }`,
    // ground: `vec3 ground(vec2 p, float calm)`, and STEM, the green of its stalks; veil: how what lies before it is seen, `vec3 veil(vec3 c, vec2 p)`
    frag: (ground, veil = 'vec3 veil(vec3 c, vec2 p) { return c; }') => `#extension GL_OES_standard_derivatives : enable
      precision highp float; uniform vec3 ink[6], seat, sun; uniform vec4 lay; uniform vec2 size; uniform sampler2D baked, fine; uniform float T, open, asp, hor; varying vec4 q, k; varying vec3 n, tip_, base_; varying vec2 P_, L_; ${TOOLS} ${GLSL}
      float grain_(vec2 p) { return texture2D(baked, p).a; }
      vec3 skin(vec2 w) { vec2 a_ = w + vec2(T * .0021, -T * .0046), b_ = w * 2.3 + vec2(-T * .0052, T * .0031) + .37; float a = grain_(a_), b = grain_(b_); return vec3(a * .62 + b * .38, (grain_(a_ + vec2(0., .012)) - a) * 5. + (grain_(b_ + vec2(0., .012)) - b) * 2.6, (grain_(a_ + vec2(.008, 0.)) - a) * 5. + (grain_(b_ + vec2(.008, 0.)) - b) * 2.6); }
      ${ground}
      ${veil}
      vec2 spin_(vec2 v, float an) { return vec2(v.x * cos(an) - v.y * sin(an), v.x * sin(an) + v.y * cos(an)); }
      float veins(float kk, float thin, float luck) { float w = fwidth(kk) + .0001, g = abs(fract(kk) - .5) * 2.; return (1. - smoothstep(thin, thin + max(.3, w * 1.8), g)) * (1. - smoothstep(.45, 1., w)) * (.45 + .55 * hash(vec2(floor(kk), luck * 91.))) + .3 * smoothstep(.45, 1., w); }
      void main() {
        vec2 p = P_; float calm = close_by(p, seat);
        if (q.z < .5) { gl_FragColor = vec4(ground(p, calm) * open, GROUND); return; }
        if (q.z < 3.5) {                         // a petal: silk, lit from one side, with the light going through it and threads that carry it to the edge
          float u = q.x, v = q.y, luck = q.w, blur = k.y; vec3 N = normalize(n); N *= sign(N.z + .0001); float torn = .022 * noise(vec2(u * 26. + luck * 9., 1.)) + .016 * noise(vec2(u * 80., luck * 30.)), fv = fwidth(v) + .00001, e = 1. - v - torn, px = e / fv, edge = smoothstep(0., 1.6, px) * smoothstep(0., .02 + .5 * blur, e + .025 * (1. - blur));
          float lit = smoothstep(-.35, .95, dot(N, sun)), lean = 1. - N.z, bend_ = u * k.z + .22 * sin(v * 6. + luck * 17.) * (1. + u), thread = veins(bend_, .06, luck) * (1. - blur) + .16 * blur, pulse = pow(.5 + .5 * sin(v * 5.5 - T * .85 + luck * 25. + u * .8), 9.), silk = noise(vec2(u * 5. + luck * 40., v * 1.4 + luck * 9. + T * .03)), deep = smoothstep(.12, .95, v);
          vec3 c = mix(base_, tip_, smoothstep(.12, .92, v + .1 * u * u + .16 * (silk - .5))); c *= (.26 + .86 * lit) * mix(.34, 1., deep) * (.86 + .28 * silk); c += tip_ * lean * lean * .24 * (.4 + lit); c += mix(tip_, vec3(1.), .5) * thread * (.05 + .1 * v) * (.4 + lit) * (1. + 1.4 * pulse);
          float lip = (exp(-px * .5) * .42 + .13 * exp(-px * .1)) * (1. - blur) + .16 * exp(-e / .1) * blur; c += mix(tip_, vec3(1.), .55) * lip * (.25 + .9 * lit); c += mix(tip_, vec3(1.), .7) * pow(max(dot(reflect(-sun, N), vec3(0., 0., 1.)), 0.), 14.) * .16;
          c = veil(c * L_.y, p); c = (1. - exp(-1.35 * c)) * (1. - .42 * calm); float al = edge * mix(.62, .98, k.x) * (1. - .25 * blur) * open; gl_FragColor = vec4(c * al, al); return;
        }
        if (q.z < 4.5) { float r = length(L_), tw = .75 + .25 * sin(T * (1. + 2. * q.w) + q.w * 60.); vec3 c = tip_ * (k.x < .5 ? exp(-r * r * 3.2) * tw * (.8 + .5 * smoothstep(.6, -.6, L_.y)) : exp(-r * r * 3.) * smoothstep(1., .6, r) * .5) * k.z; c = veil(c, p) * (1. - .55 * calm); gl_FragColor = vec4(c * open, k.x < .5 ? exp(-r * r * 2.6) * smoothstep(1., .7, r) * .85 * open : 0.); return; }
        if (q.z < 5.5) { float x = q.y, side = smoothstep(-1., 1., dot(n.xy, sun.xy) + .3); vec3 c = mix(vec3(.02, .045, .03), STEM, side * side) * k.y; float al = smoothstep(1., mix(.7, .1, k.x), abs(x)) * smoothstep(0., .04, q.x); c = veil(c, p) * (1. - .6 * calm); gl_FragColor = vec4(c * al, al * .96) * open; return; }
        if (q.z < 6.5) {                         // a leaf: two halves, one in the light, and its veins
          float x = L_.x * .5 + .5, wide_ = pow(sin(3.14159 * pow(x, .72)), .8) * (1. - .12 * pow(abs(sin(x * 26. + q.w * 9.)), 2.) * k.z), y = L_.y / max(wide_, .001), al = smoothstep(1., 1. - 2.4 * fwidth(L_.y) / max(wide_, .05) - .7 * k.x, abs(y)) * smoothstep(0., .02, x) * smoothstep(1., .97, x), vein = exp(-abs(L_.y) * 60.) + .5 * pow(max(cos((x * 9. - abs(L_.y) * 5.) * 6.28318), 0.), 14.) * smoothstep(1., .4, abs(y)); vec3 c = mix(base_, tip_, smoothstep(-.4, .7, L_.y * 1.6 + (x - .5) * .5 + .4 * (noise(L_ * 5. + q.w * 30.) - .5))); c += tip_ * vein * .3 * (1. - k.x); c = veil(c * k.y, p) * (1. - .6 * calm); gl_FragColor = vec4(c * al, al) * open; return;
        }
        if (q.z < 7.5) {                         // grass: a thin line of light, and the dew that sits on it, each drop flashing in its turn
          float s = q.x, x = abs(q.y), al = smoothstep(1., mix(.35, 0., k.y), x) * smoothstep(0., .08, s) * smoothstep(1., .8, s) * (1. - .55 * k.y); vec3 c = mix(base_, tip_, smoothstep(.1, .8, s) * (.4 + .6 * noise(vec2(L_.x * 14. + q.w * 60., q.w * 9.)))) * k.z; float g = L_.x * 62. + q.w * 31., id = floor(g), h = hash(vec2(id, q.w * 77.)), at_ = fract(g) - .5, flash = pow(.5 + .5 * sin(T * (.7 + 1.8 * h) + h * 60.), 3.); c += vec3(.82, .92, 1.) * exp(-at_ * at_ * 42.) * step(1. - k.x, h) * (.25 + 1.6 * flash) * (.4 + k.z); c = veil(c, p) * (1. - .75 * calm); gl_FragColor = vec4(c * al, al * .85) * open; return;
        }
        if (q.z > 9.5) { float r = length(L_), al = exp(-r * r * 3.2) * smoothstep(1., .6, r) * .74 * open; gl_FragColor = vec4(tip_ * al, al); return; }
        if (q.z > 8.5) {                         // a pad: ribs from the middle, a cut in it, its rim turned up into the light
          vec2 v = spin_(L_, k.x) ; float r = length(v), an = atan(v.y, v.x), rim = .95 + .012 * sin(an * 7. + q.w * 9.) + .01 * sin(an * 17.), cut = smoothstep(.02, .06, abs(an) - .16 * smoothstep(.0, .5, r)), al = smoothstep(rim, rim - .03 - .3 * k.y, r) * cut, rib = pow(max(cos(an * 11.), 0.), 26.) * smoothstep(.05, .3, r) * smoothstep(1., .7, r), wet = texture2D(fine, v * .13 + q.w).a; vec3 c = mix(base_, tip_, smoothstep(.3, .75, wet) * .55 + .25 * smoothstep(.5, 1., r)) * (.55 + .4 * dot(normalize(L_ + .001), sun.xy * vec2(1., -1.)) * r + .3); c += tip_ * rib * .28 + mix(tip_, vec3(.8, 1., .9), .4) * exp(-pow((r - rim + .02) / .02, 2.)) * (.25 + .7 * smoothstep(-.2, .8, dot(L_, sun.xy * vec2(1., -1.)))); c += vec3(.9, 1., .95) * pow(texture2D(fine, v * .3 + q.w * 3.).b, 3.) * .5 * (.5 + .5 * sin(T + r * 30. + an * 9.)); c = veil(c * k.z, p) * (1. - .6 * calm); gl_FragColor = vec4(c * al, al * .94) * open; return;
        }
        // a glint
        float r = length(L_), kind = k.x; vec3 l = vec3(0.); if (kind < .5) l = tip_ * (exp(-r * r * mix(16., 3.5, k.w)) + .2 * exp(-r * r * 2.6)); else if (kind < 1.5) { vec2 e = abs(L_); float ray = exp(-e.y * 90.) * pow(max(1. - e.x, 0.), 3.), ray2 = exp(-e.x * 120.) * pow(max(1. - e.y * 1.7, 0.), 3.); vec2 g_ = abs(vec2(L_.x + L_.y, L_.x - L_.y)) * .7071; float ray3 = (exp(-g_.x * 130.) * pow(max(1. - g_.y * 2.4, 0.), 3.) + exp(-g_.y * 130.) * pow(max(1. - g_.x * 2.4, 0.), 3.)) * .5; l = tip_ * (ray * .9 + ray2 * .55 + ray3 * .5 + exp(-r * 13.) * .34) + vec3(1., .98, .94) * exp(-r * r * 900.) * 1.8 + (prism(r * 2.4 + .1) - .35) * ray * .5; } else { float an = atan(L_.y, L_.x), arc = exp(-pow((r - .62) / .1, 2.)) * smoothstep(1.5, .9, abs(an)); l = tip_ * arc * (.5 + .7 * pow(.5 + .5 * sin(an * 9. + q.w * 40.), 2.)); }
        gl_FragColor = vec4(l * smoothstep(1., .75, r) * k.y * k.z * (1. - .85 * calm) * open, 0.);
      }`.replace('GROUND', /GROUND_ALPHA_0/.test(ground) ? '0.' : 'open'),
    // light laid over light, and what it loses into the air around it: from: how bright it has to be for that; much: how much of it
    sky: (from, much, wide = 1) => `floor_ = 0.; starry = 0.; grain *= .22; dust = .02; v = 0.; vec2 at = vec2(p.x / asp, 1. - p.y); vec4 t = texture2D(flora, at), g_ = texture2D(bed, at); vec2 px_ = .6 / size; vec3 e1 = texture2D(flora, at + px_).rgb, e2 = texture2D(flora, at - px_).rgb, e3 = texture2D(flora, at + px_ * vec2(1., -1.)).rgb, e4 = texture2D(flora, at + px_ * vec2(-1., 1.)).rgb; t.rgb = mix(t.rgb, (e1 + e2 + e3 + e4) * .25, smoothstep(.04, .2, max(abs(e1.g - e2.g), abs(e3.g - e4.g)))); vec3 mist = max(g_.rgb - ${from.toFixed(3)}, 0.); over = vec4(1. - (1. - min(t.rgb, 1.)) * (1. - min(mist * ${much.toFixed(3)} + mist * mist * ${(much * wide).toFixed(3)}, 1.)), 1.); open_ = .3 * smoothstep(hor - .2, hor - .5, p.y);`,
    // how things are laid down: everything goes in a list with its depth, and is painted from the back to the front
    bench(add, L, seed) {
      const [rnd, near] = dice(seed), all = [], put = (z, f) => all.push([z, f]);
      add.quad((u, v) => [u * .5 + .5, v * .5 + .5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
      const flower = (kind, x, y, size, o = {}) => {
        const [code, rings, opens] = PETALS[kind], z = o.z == null ? y : o.z, dyed = o.dye || 0, blur = o.blur || 0, on = o.on == null ? 1 : o.on, lit = o.lit || 1, tx = o.tx == null ? .7 : o.tx, tz = o.tz || 0, wait = o.wait || 0, from = o.from == null ? rnd() * TAU : o.from, fine_ = o.fine || (size > .11 ? 1 : size > .06 ? .7 : size > .03 ? .5 : .36), many = o.many || 1;
        put(z, () => {
          // each petal in its turn, from the one that points away from us to the one that comes to meet us
          const petals = []; rings.forEach((count, ring) => { const n_ = max(3, round(count * many)); for (let i = 0; i < n_; i++) { const az = from + ring * .43 + (i + (code < 15 ? near(-.16, .16) : near(-.05, .05))) / n_ * TAU, open_ = opens[ring]; petals.push([cos(open_) * sin(tx) + sin(open_) * sin(az) * cos(tx), ring, az, rnd()]); } });
          petals.sort((p, q) => p[0] - q[0]); for (const [, ring, az, l] of petals) spread(add, max(3, round(10 * fine_)), max(4, round((code < 15 ? 14 : 8) * fine_)), (s, r) => [r * 2 - 1, s, 3, l, x, y, size, az, code + ring, tx, tz, wait, dyed, blur, on, lit]);
          const up = size * cos(tx), ax = size * sin(tz) * cos(tx), heart = o.heart == null ? (code === 0 ? 0 : 1) : o.heart; if (!heart) return;
          const glow = (gx, gy, w, h, kind_) => { const l = rnd(); add.quad((u, v) => [u, v, 4, l, x, y, gx, gy, w, h, kind_, dyed, 0, blur, on, lit]); };
          glow(ax * .12, -up * .12, size * .42, size * .36, 1); if (blur < .4 && size > .022) for (let i = 0; i < 26 * fine_ * heart; i++) { const an = rnd() * TAU, r = size * (code === 40 ? .07 : .17) * sqrt(rnd()), w = size * near(.014, .026); glow(ax * .2 + r * cos(an), -up * near(.1, code === 40 ? .16 : .34) + r * sin(an) * sin(tx), w, w, 0); }
        });
      };
      const stem = (x0, y0, x1, y1, thick, bow = [0, 0], z = y1, o = {}) => { const l = rnd(); put(z, () => add.strip(24, (s, v) => [s, v, 5, l, x0, y0, x1, y1, bow[0], bow[1], thick, o.on == null ? 1 : o.on, o.blur || 0, o.lit || 1, 0, 0])); };
      const leaf = (x, y, size, narrow, way, o = {}) => { const l = rnd(); put(o.z == null ? y : o.z, () => add.quad((u, v) => [u, v, 6, l, x, y, size, narrow, way, o.turn || 0, o.on == null ? 1 : o.on, o.dye || 0, o.blur || 0, o.lit || 1, o.saw || 0, 0])); };
      const blade = (x0, y0, x1, y1, thick, bow, o = {}) => { const l = rnd(); put(o.z == null ? y0 : o.z, () => add.strip(o.n || 18, (s, v) => [s, v, 7, l, x0, y0, x1, y1, bow[0], bow[1], thick, o.dew || 0, o.dye || 0, o.blur || 0, o.lit || 1, 0])); };
      const glint = (x, y, size, o = {}) => { const l = rnd(); put(o.z == null ? 9 : o.z, () => add.quad((u, v) => [u, v, 8, l, x, y, size, o.way || 0, o.kind || 0, o.pace || near(.4, 1.6), o.dye || 0, o.on || 0, o.roam || 0, o.blur || 0, 0, o.lit || 1])); };
      return { rnd, near, put, flower, stem, leaf, blade, glint, done: () => all.sort((p, q) => p[0] - q[0]).forEach(q => q[1]()) };
    },
    // two colours for each dye: at the tip, at the heart
    dyes: list => { const out = new Array(64).fill(0); list.forEach(([tip, base], i) => [tip, base].forEach((h, j) => { [1, 3, 5].forEach((c, m) => { out[i * 8 + j * 4 + m] = parseInt(h.slice(c, c + 2), 16) / 255; }); out[i * 8 + j * 4 + 3] = 1; })); return out; }
  };
  // ---- soft focus: five places painted from the light down ----
  // First the light, as a few wide glows and what hangs in the air; then thousands of soft dabs, each a leaf, a drop or the edge
  // of a petal; then the flowers, petals of silk that turn to the light and burn out where it hits them. At the end all of it is
  // seen through a lens that is a little out of focus and loses light into the air. Everything is placed in the frame of the
  // scene, whose height is 1, and the frame is laid on the page: `lay` says where, `turn.x` whether it is seen in a mirror.
  // 3 petals, 4 hearts, 5 stems, 6 leaves, 7 blades of grass, 8 glints, 9 pads that float, 10 the dark under what floats, 11 dabs.
  const BLOOMS = { peony: [0, [8, 9, 9, 8, 6], [1.72, 1.4, 1.05, .7, .32]], rose: [10, [6, 6, 5], [1.36, 1., .6]], lily: [20, [3, 3], [1.02, .9]], nymph: [30, [11, 10, 8], [1.3, .96, .58]], plume: [40, [5], [1.24]] };      // which kind, how many petals in each ring, and how far each ring opens
  const SOFT = {
    // red combed out by its fall, green its curds, blue drops, alpha smoke
    fine: `precision highp float; varying vec2 at; ${TOOLS}
      const vec2 P = vec2(8., 4.);
      float soft(vec2 p, vec2 per) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hash(mod(i, per)), hash(mod(i + vec2(1., 0.), per)), f.x), mix(hash(mod(i + vec2(0., 1.), per)), hash(mod(i + 1., per)), f.x), f.y); }
      float curd(vec2 p, float f, float no) { vec2 per = P * f, g = p * f + no, i = floor(g); float m = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 n = vec2(float(x), float(y)), c = mod(i + n, per), o = g - i - n - .5 - .8 * (vec2(hash(c + no), hash(c + no + 71.)) - .5); m = min(m, dot(o, o)); } return 1. - min(m, 1.); }
      float combed(vec2 p, float f, float no) { return soft(vec2(p.x * f, p.y * f * .25) + no, vec2(P.x * f, P.y * f * .25)); }
      void main() {
        vec2 p = at * P, w = p + .16 * vec2(soft(p * 2. + 3., P * 2.) - .5, soft(p * 2. + 17., P * 2.) - .5) + .07 * vec2(soft(p * 5. + 5., P * 5.) - .5, soft(p * 5. + 41., P * 5.) - .5);
        float strands = .34 * combed(w, 8., 1.) + .28 * combed(w, 16., 5.) + .22 * combed(w, 36., 9.) + .16 * combed(w, 72., 2.), smoke = .36 * soft(w * 2. + 2., P * 2.) + .27 * soft(w * 4. + 7., P * 4.) + .18 * soft(w * 9. + 4., P * 9.) + .11 * soft(w * 19. + 8., P * 19.) + .08 * soft(w * 40. + 1., P * 40.);
        float curds = .5 * curd(w, 3., 0.) + .29 * curd(w, 7., 3.) + .14 * curd(w, 15., 7.) + .07 * curd(p, 31., 1.), shoal = smoothstep(.45, .68, .6 * soft(p * 2. + 9., P * 2.) + .4 * soft(p * 6. + 1., P * 6.)); vec2 g = p * 34., i = floor(g); float drop_ = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 n = vec2(float(x), float(y)), c = mod(i + n, P * 34.); float h = hash(c + 5.), z = hash(c + 17.); if (h < .04 + .5 * shoal) drop_ = max(drop_, smoothstep(1., .3, length(g - i - n - .5 - .8 * (vec2(hash(c + 3.), hash(c + 71.)) - .5)) / mix(.09, .32, z * z * z)) * (.4 + .6 * z)); }
        gl_FragColor = vec4(clamp((strands - .5) * 1.9 + .5, 0., 1.), curds, drop_, clamp((smoke - .5) * 1.8 + .5, 0., 1.));
      }`,
    vert: `precision highp float; attribute vec4 a, b, c, d; uniform vec4 dye[20], lay; uniform vec3 seat, stir; uniform float T, asp; varying vec4 q, k; varying vec3 n, tip_, base_; varying vec2 P_, L_; ${TOOLS} ${GLSL}
      vec2 spin(vec2 v, float an) { return vec2(v.x * cos(an) - v.y * sin(an), v.x * sin(an) + v.y * cos(an)); }
      // the wind, one for everything: slow, with a gust now and then
      float wind(float x) { return .62 * sin(T * .74 + x * 1.3) + .38 * sin(T * 1.31 + x * 2.1 + 1.) + .5 * (noise(vec2(T * .19 - x * .5, 3.)) - .5); }
      // stir: how far the wind carries what stands, how far the water carries what floats, and how fast what floats turns
      vec2 carried(vec2 v, float s, float luck) { float w = wind(v.x); return v + lay.w * stir.x * vec2(.02 * w, .005 * w) * s + lay.w * (1. - s) * stir.y * vec2(sin(T * .21 + luck * 40.) + .3 * sin(T * .5 + v.x * 9.), .7 * cos(T * .17 + luck * 27.) + .3 * sin(T * .72 + v.x * 13.)); }
      vec4 stand, cut_; float outline, ph, i_;      // pitch, length, spread, bend; cup, ruffle, thickness, threads
      void cloth_(float i) {
        i_ = i;
        if (i < 4.5) { stand = i < .5 ? vec4(1.72, .88, .74, .5) : i < 1.5 ? vec4(1.4, .98, .7, .7) : i < 2.5 ? vec4(1.05, 1., .66, .8) : i < 3.5 ? vec4(.7, .98, .6, .84) : vec4(.32, .94, .56, .8); cut_ = i < .5 ? vec4(.5, 1.25, .74, 24.) : i < 1.5 ? vec4(.66, 1.4, .8, 22.) : i < 2.5 ? vec4(.8, 1.5, .86, 20.) : i < 3.5 ? vec4(.95, 1.6, .9, 18.) : vec4(1.05, 1.6, .94, 16.); outline = .42; }
        else if (i < 14.5) { stand = i < 10.5 ? vec4(1.36, 1., .84, .3) : i < 11.5 ? vec4(1., .86, .8, .52) : vec4(.6, .64, .74, .74); cut_ = i < 10.5 ? vec4(.36, .55, .8, 22.) : i < 11.5 ? vec4(.7, .62, .86, 20.) : vec4(1., .7, .9, 16.); outline = .46; }
        else if (i < 24.5) { stand = i < 20.5 ? vec4(1.02, 1., .3, 1.05) : vec4(.9, .97, .4, .95); cut_ = vec4(.55, .3, .84, 9.); outline = .92; }
        else if (i < 34.5) { stand = i < 30.5 ? vec4(1.3, 1., .36, .3) : i < 31.5 ? vec4(.96, .94, .34, .36) : vec4(.58, .82, .32, .42); cut_ = vec4(.9, .16, .82, 8.); outline = .8; }
        else { stand = vec4(1.22, 1., .74, .34); cut_ = vec4(.3, .1, .95, 12.); outline = .78; }
      }
      float pin;
      vec3 form(float u, float v, float shut) {
        float edge = (outline > .55 ? pow(max(cos(u * 1.5708), 0.), outline) : pow(max(1. - pow(abs(u), 2.6), 0.), outline)) * (1. + cut_.y * (.06 * sin(u * 6. + ph * 3.) + .035 * sin(u * 17. + ph * 7.))), r = v * edge, th = u * stand.z * (.45 + .55 * v), x = r * sin(th), y = r * cos(th), b_ = mix(stand.w, .9, shut) + .05 * sin(T * .5 + ph), an = y * b_;
        float z = mix(cut_.x, 1.5, shut) * x * x + cut_.y * edge * v * v * (.085 * sin(u * 4. + ph + T * .55) + .045 * sin(u * 9. + ph * 2. - T * .4) + (i_ < 4.5 ? .03 * sin(u * 21. + ph * 5.) * v * v : 0.)) + pin * x * v; return vec3(x, sin(an) / b_ - z * sin(an), (1. - cos(an)) / b_ + z * cos(an));
      }
      void main() {
        q = a; k = d; L_ = a.xy; n = vec3(0., 0., 1.); tip_ = base_ = vec3(1.); vec2 P;
        if (a.z < .5) P = vec2(a.x * asp, a.y);
        else if (a.z < 3.5) {                    // a petal. b: which flower, its size, which way it points; c: which ring of which kind, how it leans to us and aside, how long it waits; d: its dye, out of focus, on a stem, its light
          cloth_(c.x); ph = a.w * 6.28318; pin = c.x > 39.5 ? .42 : 0.; float luck = fract(b.x * 7.3 + b.y * 3.1), g = young > .5 ? grown(spring.z - .5 - c.w - .5 * a.w, 3.) : 1., w = wind(b.x) * stir.x * d.z, pitch = stand.x * (.93 + .14 * fract(a.w * 7.3)) * mix(.78, 1., g), az = b.w + (1. - d.z) * stir.z * sin(T * .13 + luck * 50.), sa = sin(az), ca = cos(az), sp = sin(pitch), cp = cos(pitch), tx = c.y + .045 * sin(T * .41 + b.x * 4.), tz = c.z + .05 * sin(T * .52 + b.x * 6.) + .07 * w, sx = sin(tx), cx = cos(tx), sz = sin(tz), cz = cos(tz);
          mat3 turn = mat3(cz, -sz, 0., sz * cx, cz * cx, sx, -sz * sx, -cz * sx, cx) * mat3(vec3(-sa, 0., ca), vec3(ca * sp, cp, sa * sp), vec3(-ca * cp, sp, -sa * cp)); float shut = .2 * (1. - g), u = a.x, v = a.y;
          vec3 p = turn * form(u, v, shut), du = turn * (form(u + .02, v, shut) - form(u - .02, v, shut)), dv = turn * (form(u, v + .02, shut) - form(u, v - .02, shut)); n = normalize(cross(du, dv) + vec3(0., 0., .00001)); p *= b.z * stand.y * (.9 + .2 * fract(a.w * 13.1)) * mix(.9, 1., g); P = carried(b.xy, d.z, luck) + vec2(p.x, -p.y) / (1. - p.z * .4);
          int i = int(d.x + .5); for (int j = 0; j < 10; j++) if (j == i) { tip_ = dye[j * 2].rgb; base_ = dye[j * 2 + 1].rgb; } k = vec4(cut_.z, d.y, cut_.w, mod(c.x, 10.)); L_ = vec2(p.z / b.z, d.w * (young > .5 ? .85 + .15 * g : 1.));
        } else if (a.z < 4.5) {                  // the heart: grains of gold, and the glow round them. c: how large; what it is (0 a grain, 1 a glow), its dye
          float luck = fract(b.x * 7.3 + b.y * 3.1); int i = int(c.w + .5); for (int j = 0; j < 10; j++) if (j == i) tip_ = dye[j * 2 + 1].rgb; P = carried(b.xy, d.z, luck) + b.zw + a.xy * c.xy; k = vec4(c.z, d.y, d.w, 0.);
        } else if (a.z < 5.5) {                  // a stem, from one point to another. c: how it bows, how thick; d: out of focus, its light
          float s = a.x, w = wind(b.z) * stir.x; vec2 A = b.xy, B = b.zw + vec2(.02 * w, .005 * w) * c.w, M = mix(A, B, .5) + c.xy, C = A * (1. - s) * (1. - s) + 2. * s * (1. - s) * M + B * s * s, D = normalize(2. * (1. - s) * (M - A) + 2. * s * (B - M) + .00001); P = C + vec2(-D.y, D.x) * a.y * c.z * (1. - .3 * s); n = vec3(-D.y * a.y, D.x * a.y, sqrt(max(1. - a.y * a.y, 0.)));
        } else if (a.z < 6.5) {                  // a leaf. b: where, its size, how narrow; c: which way, how it turns to us, on a stem, its dye
          float w = wind(b.x) * stir.x * c.z, luck = a.w; vec2 v = spin(a.xy * vec2(1., b.w) * vec2(1., cos(c.y + .25 * w)), c.x + .08 * w); int i = int(c.w + .5); for (int j = 0; j < 10; j++) if (j == i) { tip_ = dye[j * 2].rgb; base_ = dye[j * 2 + 1].rgb; } P = carried(b.xy, c.z, luck) + v * b.z;
        } else if (a.z < 7.5) {                  // a blade of grass, or a hair of it. b: from where, to where; c: how it bows, how thick, how much dew; d: its dye, out of focus, its light
          float s = a.x, w = wind(b.x + b.z) * stir.x * (.6 + .8 * a.w); vec2 A = b.xy, B = b.zw + vec2(.045 * w, .012 * w), M = mix(A, B, .55) + c.xy + vec2(.014 * w, 0.), C = A * (1. - s) * (1. - s) + 2. * s * (1. - s) * M + B * s * s, D = normalize(2. * (1. - s) * (M - A) + 2. * s * (B - M) + .00001); P = C + vec2(-D.y, D.x) * a.y * c.z * (1. - .85 * s * s) * (1. + 2. * d.y); int i = int(d.x + .5); for (int j = 0; j < 10; j++) if (j == i) { tip_ = dye[j * 2].rgb; base_ = dye[j * 2 + 1].rgb; } L_ = vec2(s * length(b.zw - b.xy), a.y); k = vec4(c.w, d.y, d.z, D.x);
        } else if (a.z > 8.5) {                  // what lies flat on the water: 9 a pad, 10 the dark under a blossom. b: where, its size, how flat; c: which way it is turned, its dye; d: out of focus, its light
          float luck = a.z > 9.5 ? fract(b.x * 7.3 + b.y * 3.1) : a.w; int i = int(c.w + .5); for (int j = 0; j < 10; j++) if (j == i) { tip_ = dye[j * 2].rgb; base_ = dye[j * 2 + 1].rgb; } vec2 v = a.z > 9.5 ? a.xy * b.zw : a.xy * b.z * vec2(1., b.w); P = carried(b.xy, 0., luck) + v; L_ = a.xy; k = vec4(c.x, d.x, d.y, 0.);
        } else if (a.z > 10.5) {                 // a dab of a soft brush. b: where, how long, how wide; c: which way, how it bends, how hard its edge, on a stem; d: its colour and how much of it (over 1: it is light)
          float w = wind(b.x) * stir.x * c.w; vec2 v = spin(a.xy * b.zw * 1.15, c.x + .1 * w); P = b.xy + lay.w * vec2(.02 * w, .005 * w) + v; L_ = a.xy * 1.15; tip_ = d.rgb; k = vec4(d.w, c.y, c.z, young > .5 ? .8 + .2 * grown(spring.z - .4, 2.) : 1.);
        } else {                                 // a glint: light caught by water. b: where, its size, which way its rays go; c: what it is (0 a drop, 1 a star, 2 a hook of light), how fast it comes and goes, its dye, how it is carried
          float t = T * c.y + a.w * 60., tw = pow(.5 + .5 * sin(t), 2.) * (.6 + .4 * sin(t * 2.7 + 1.)); if (c.x > .5 && c.x < 1.5) tw = .5 + .5 * tw; int i = int(c.z + .5); for (int j = 0; j < 10; j++) if (j == i) tip_ = dye[j * 2].rgb; k = vec4(c.x, tw, d.w * (young > .5 ? smoothstep(0., .5, spring.z - .6 - 1.8 * a.w) : 1.), d.y); L_ = a.xy; float w = wind(b.x) * stir.x * c.w; P = b.xy + vec2(.03 * w, .008 * w) + d.x * vec2(sin(T * .4 + a.w * 30.), .3 * cos(T * .33 + a.w * 20.)) + spin(a.xy, b.w) * b.z * (c.x > .5 ? .75 + .35 * tw : 1.);
        }
        P_ = P; gl_Position = vec4(P.x / asp * 2. - 1., 1. - P.y * 2., 0., 1.);
      }`,
    // ground: `vec3 ground(vec2 p, float calm)`, and STEM, the green of its stalks; veil: how what lies before it is seen, `vec3 veil(vec3 c, vec2 p)`
    frag: (ground, veil = 'vec3 veil(vec3 c, vec2 p) { return c; }') => `#extension GL_OES_standard_derivatives : enable
      precision highp float; uniform vec3 ink[6], seat, sun; uniform vec4 lay, turn; uniform vec2 size; uniform sampler2D baked, fine; uniform float T, open, asp, hor; varying vec4 q, k; varying vec3 n, tip_, base_; varying vec2 P_, L_; ${TOOLS} ${GLSL}
      float grain_(vec2 p) { return texture2D(baked, p).a; }
      vec3 skin(vec2 w) { vec2 a_ = w + vec2(T * .0021, -T * .0046), b_ = w * 2.3 + vec2(-T * .0052, T * .0031) + .37; float a = grain_(a_), b = grain_(b_); return vec3(a * .62 + b * .38, (grain_(a_ + vec2(0., .012)) - a) * 5. + (grain_(b_ + vec2(0., .012)) - b) * 2.6, (grain_(a_ + vec2(.008, 0.)) - a) * 5. + (grain_(b_ + vec2(.008, 0.)) - b) * 2.6); }
      // where a point of the page lies in the frame of the scene; and one wide, soft light
      vec2 framed(vec2 p) { vec2 u = (p - lay.xy) / lay.w; if (turn.x < 0.) u.x = lay.z / lay.w - u.x; return u; }
      float glow_(vec2 u, float x, float y, float a, float b) { vec2 d = (u - vec2(x, y)) / vec2(a, b); return exp(-dot(d, d)); }
      float smoke(vec2 q) { return texture2D(fine, q).a; }
      ${ground}
      ${veil}
      vec2 spin_(vec2 v, float an) { return vec2(v.x * cos(an) - v.y * sin(an), v.x * sin(an) + v.y * cos(an)); }
      float veins(float kk, float thin, float luck) { float w = fwidth(kk) + .0001, g = abs(fract(kk) - .5) * 2.; return (1. - smoothstep(thin, thin + max(.3, w * 1.8), g)) * (1. - smoothstep(.45, 1., w)) * (.45 + .55 * hash(vec2(floor(kk), luck * 91.))) + .3 * smoothstep(.45, 1., w); }
      void main() {
        vec2 p = P_; float calm = close_by(p, seat);
        if (q.z < .5) { gl_FragColor = vec4(ground(p, calm) * open, GROUND); return; }
        if (q.z < 3.5) {                         // a petal: silk, lit from one side, with the light going through it and threads that carry it to the edge
          float u = q.x, v = q.y, luck = q.w, blur = k.y; vec3 N = normalize(n); N *= sign(N.z + .0001); float torn = .022 * noise(vec2(u * 26. + luck * 9., 1.)) + .016 * noise(vec2(u * 80., luck * 30.)), fv = fwidth(v) + .00001, e = 1. - v - torn, px = e / fv, edge = smoothstep(0., 2.2, px) * smoothstep(0., .03 + .55 * blur, e + .02 * (1. - blur));
          float d_ = dot(N, sun), lit = smoothstep(-.3, .95, d_), through = smoothstep(.1, 1., -d_) * .5, lean = 1. - N.z, bend_ = u * k.z + .22 * sin(v * 6. + luck * 17.) * (1. + u), thread = veins(bend_, .06, luck) * (1. - blur), silk = noise(vec2(u * 5. + luck * 40., v * 1.4 + luck * 9.)), crease = noise(vec2(u * 11. + luck * 70., v * 4.5)), deep = smoothstep(.02, .7, v + .06 * k.w);
          float tone_ = clamp(max(lit, through) * .82 + .34 * v - .12 + .2 * (silk - .5) + .26 * (crease - .5), 0., 1.) * mix(.45, 1., deep); vec3 c = mix(base_, tip_, smoothstep(.05, .85, tone_)); c *= .42 + .8 * tone_; c += mix(tip_, vec3(1.), .6) * (pow(tone_, 4.) * .5 + thread * .05 * tone_ + lean * lean * .1 * lit);
          c += mix(tip_, vec3(1.), .5) * (exp(-px * .35) * .2 * (1. - blur)) * (.2 + lit);
          c = veil(c * L_.y, p); c = (1. - exp(-1.5 * c)) * 1.06 * (1. - turn.y * calm); float al = edge * mix(.7, .99, k.x) * (1. - .2 * blur) * open; gl_FragColor = vec4(c * al, al); return;
        }
        if (q.z < 4.5) { float r = length(L_), tw = .75 + .25 * sin(T * (1. + 2. * q.w) + q.w * 60.); vec3 c = tip_ * (k.x < .5 ? exp(-r * r * 3.2) * tw * (.8 + .5 * smoothstep(.6, -.6, L_.y)) : exp(-r * r * 3.) * smoothstep(1., .6, r) * .5) * k.z; c = veil(c, p) * (1. - turn.y * calm); gl_FragColor = vec4(c * open, k.x < .5 ? exp(-r * r * 2.6) * smoothstep(1., .7, r) * .85 * open : 0.); return; }
        if (q.z < 5.5) { float x = q.y, side = smoothstep(-1., 1., dot(n.xy, sun.xy) + .3); vec3 c = mix(vec3(.02, .045, .03), STEM, side * side) * k.y; float al = smoothstep(1., mix(.7, .1, k.x), abs(x)) * smoothstep(0., .04, q.x); c = veil(c, p) * (1. - turn.y * calm); gl_FragColor = vec4(c * al, al * .96) * open; return; }
        if (q.z < 6.5) {                         // a leaf: two halves, one in the light, and its veins
          float x = L_.x * .5 + .5, wide_ = pow(sin(3.14159 * pow(x, .72)), .8) * (1. - .12 * pow(abs(sin(x * 26. + q.w * 9.)), 2.) * k.z), y = L_.y / max(wide_, .001), al = smoothstep(1., 1. - 2.4 * fwidth(L_.y) / max(wide_, .05) - .7 * k.x, abs(y)) * smoothstep(0., .02, x) * smoothstep(1., .97, x), vein = exp(-abs(L_.y) * 60.) + .5 * pow(max(cos((x * 9. - abs(L_.y) * 5.) * 6.28318), 0.), 14.) * smoothstep(1., .4, abs(y)); vec3 c = mix(base_, tip_, smoothstep(-.4, .7, L_.y * 1.6 + (x - .5) * .5 + .4 * (noise(L_ * 5. + q.w * 30.) - .5))); c += tip_ * vein * .3 * (1. - k.x); c = veil(c * k.y, p) * (1. - turn.y * calm); gl_FragColor = vec4(c * al, al) * open; return;
        }
        if (q.z < 7.5) {                         // grass: a thin line of light, and the dew that sits on it, each drop flashing in its turn
          float s = q.x, x = abs(q.y), al = smoothstep(1., mix(.35, 0., k.y), x) * smoothstep(0., .08, s) * smoothstep(1., .8, s) * (1. - .55 * k.y); vec3 c = mix(base_, tip_, smoothstep(.1, .8, s) * (.4 + .6 * noise(vec2(L_.x * 14. + q.w * 60., q.w * 9.)))) * k.z; float g = L_.x * 62. + q.w * 31., id = floor(g), h = hash(vec2(id, q.w * 77.)), at_ = fract(g) - .5, flash = pow(.5 + .5 * sin(T * (.7 + 1.8 * h) + h * 60.), 3.); c += vec3(.82, .92, 1.) * exp(-at_ * at_ * 42.) * step(1. - k.x, h) * (.25 + 1.6 * flash) * (.4 + k.z); c = veil(c, p) * (1. - turn.y * calm); gl_FragColor = vec4(c * al, al * .85) * open; return;
        }
        if (q.z > 10.5) { vec2 v = vec2(L_.x, L_.y + k.y * (L_.x * L_.x - .35)); float r = length(v), al = smoothstep(1., mix(.0, .72, k.z), r + .16 * (noise(v * 2.6 + q.w * 60.) - .5) * (1. - .5 * k.z)), much = min(k.x, 1.), light = step(1.001, k.x) * (k.x - 1.); vec3 c = veil(tip_ * k.w * (1. + .22 * (noise(v * vec2(1.6, 4.) + q.w * 30.) - .5)), p) * (1. - turn.y * calm); if (light > 0.) { gl_FragColor = vec4(c * al * al * light * (.72 + .28 * sin(T * (.4 + q.w) + q.w * 70.)) * open, 0.); return; } al *= much * open; gl_FragColor = vec4(c * al, al); return; }
        if (q.z > 9.5) { float r = length(L_), al = exp(-r * r * 3.2) * smoothstep(1., .6, r) * .74 * open; gl_FragColor = vec4(tip_ * al, al); return; }
        if (q.z > 8.5) {                         // a pad: ribs from the middle, a cut in it, its rim turned up into the light
          vec2 v = spin_(L_, k.x) ; float r = length(v), an = atan(v.y, v.x), rim = .95 + .012 * sin(an * 7. + q.w * 9.) + .01 * sin(an * 17.), cut = smoothstep(.02, .06, abs(an) - .16 * smoothstep(.0, .5, r)), al = smoothstep(rim, rim - .03 - .3 * k.y, r) * cut, rib = pow(max(cos(an * 11.), 0.), 26.) * smoothstep(.05, .3, r) * smoothstep(1., .7, r), wet = texture2D(fine, v * .13 + q.w).a; vec3 c = mix(base_, tip_, smoothstep(.3, .75, wet) * .55 + .25 * smoothstep(.5, 1., r)) * (.55 + .4 * dot(normalize(L_ + .001), sun.xy * vec2(1., -1.)) * r + .3); c += tip_ * rib * .28 + mix(tip_, vec3(.8, 1., .9), .4) * exp(-pow((r - rim + .02) / .02, 2.)) * (.25 + .7 * smoothstep(-.2, .8, dot(L_, sun.xy * vec2(1., -1.)))); c += vec3(.9, 1., .95) * pow(texture2D(fine, v * .3 + q.w * 3.).b, 3.) * .5 * (.5 + .5 * sin(T + r * 30. + an * 9.)); c = veil(c * k.z, p) * (1. - turn.y * calm); gl_FragColor = vec4(c * al, al * .94) * open; return;
        }
        // a glint
        float r = length(L_), kind = k.x; vec3 l = vec3(0.); if (kind < .5) l = tip_ * (exp(-r * r * mix(16., 3.5, k.w)) + .2 * exp(-r * r * 2.6)); else if (kind < 1.5) { vec2 e = abs(L_); float ray = exp(-e.y * 90.) * pow(max(1. - e.x, 0.), 3.), ray2 = exp(-e.x * 120.) * pow(max(1. - e.y * 1.7, 0.), 3.); vec2 g_ = abs(vec2(L_.x + L_.y, L_.x - L_.y)) * .7071; float ray3 = (exp(-g_.x * 130.) * pow(max(1. - g_.y * 2.4, 0.), 3.) + exp(-g_.y * 130.) * pow(max(1. - g_.x * 2.4, 0.), 3.)) * .5; l = tip_ * (ray * .9 + ray2 * .55 + ray3 * .5 + exp(-r * 13.) * .34) + vec3(1., .98, .94) * exp(-r * r * 900.) * 1.8 + (prism(r * 2.4 + .1) - .35) * ray * .5; } else { float an = atan(L_.y, L_.x), arc = exp(-pow((r - .62) / .1, 2.)) * smoothstep(1.5, .9, abs(an)); l = tip_ * arc * (.5 + .7 * pow(.5 + .5 * sin(an * 9. + q.w * 40.), 2.)); }
        gl_FragColor = vec4(l * smoothstep(1., .75, r) * k.y * k.z * (1. - turn.y * calm) * open, 0.);
      }`.replace('GROUND', /GROUND_ALPHA_0/.test(ground) ? '0.' : 'open'),
    // the lens. soft: how far out of focus; from, much: how bright something has to be to lose light into the air, and how much; haze: how much of that light lifts the dark. water: what the surface of the water does to it, if there is one
    lens: ({ soft, from, much, haze, grain = .2, water = '', after = '' }) => `floor_ = 0.; starry = 0.; grain *= ${grain.toFixed(3)}; dust = .01; v = 0.; vec2 at = vec2(p.x / asp, 1. - p.y); ${water || 'vec4 t = vec4(0.), g_ = texture2D(bed, at);'} { vec2 R_ = vec2(${soft.toFixed(5)} / asp, ${soft.toFixed(5)}) * lay.w; for (int i = 0; i < 8; i++) { float n_ = float(i), an_ = n_ * 2.4, rr_ = sqrt((n_ + .5) / 8.); t += texture2D(flora, at + R_ * rr_ * vec2(cos(an_), sin(an_))) * .125; } } ${after}
      vec3 mist = max(g_.rgb - ${from.toFixed(3)}, 0.) * ${much.toFixed(3)}; vec3 seen_ = 1. - (1. - min(t.rgb, 1.)) * (1. - min(mist, 1.)); seen_ += g_.rgb * ${haze.toFixed(3)} * (1. - seen_); over = vec4(seen_, 1.); open_ = .3 * smoothstep(hor - .2, hor - .5, p.y);`,
    // how things are laid down: everything goes in a list with its depth, and is painted from the back to the front
    // x and y are in the frame of the scene; a mirror turns everything round
    bench(add, L, seed, { lay, turn }) {
      const [rnd, near] = dice(seed), all = [], put = (z, f) => all.push([z, f]), h = lay[3], flip = turn[0] < 0, X = x => lay[0] + (flip ? lay[2] / h - x : x) * h, Y = y => lay[1] + y * h, way = an => flip ? PI - an : an, side = v => flip ? -v : v;
      add.quad((u, v) => [u * .5 + .5, v * .5 + .5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
      const flower = (kind, x_, y_, size_, o = {}) => { const x = X(x_), y = Y(y_), size = size_ * h;
        const [code, rings, opens] = BLOOMS[kind], z = o.z == null ? y_ : o.z, dyed = o.dye || 0, blur = o.blur || 0, on = o.on == null ? 1 : o.on, lit = o.lit || 1, tx = o.tx == null ? .7 : o.tx, tz = side(o.tz || 0), wait = o.wait || 0, from = o.from == null ? rnd() * TAU : o.from, fine_ = o.fine || (size > .11 ? 1 : size > .06 ? .7 : size > .03 ? .5 : .36), many = o.many || 1;
        put(z, () => {
          // each petal in its turn, from the one that points away from us to the one that comes to meet us
          const petals = []; rings.forEach((count, ring) => { const n_ = max(3, round(count * many)); for (let i = 0; i < n_; i++) { const az = from + ring * .43 + (i + (code < 15 ? near(-.16, .16) : near(-.05, .05))) / n_ * TAU, open_ = opens[ring]; petals.push([cos(open_) * sin(tx) + sin(open_) * sin(az) * cos(tx), ring, az, rnd()]); } });
          petals.sort((p, q) => p[0] - q[0]); for (const [, ring, az, l] of petals) spread(add, max(3, round(10 * fine_)), max(4, round((code < 15 ? 14 : 8) * fine_)), (s, r) => [r * 2 - 1, s, 3, l, x, y, size, az, code + ring, tx, tz, wait, dyed, blur, on, lit]);
          const up = size * cos(tx), ax = size * sin(tz) * cos(tx), heart = o.heart == null ? (code === 0 ? 0 : 1) : o.heart; if (!heart) return;
          const glow = (gx, gy, w, h, kind_) => { const l = rnd(); add.quad((u, v) => [u, v, 4, l, x, y, gx, gy, w, h, kind_, o.hue == null ? dyed : o.hue, 0, blur, on, lit]); };
          glow(ax * .12, -up * .12, size * .42, size * .36, 1); if (blur < .4 && size > .022) for (let i = 0; i < 26 * fine_ * heart; i++) { const an = rnd() * TAU, r = size * (code === 40 ? .07 : .17) * sqrt(rnd()), w = size * near(.014, .026); glow(ax * .2 + r * cos(an), -up * near(.1, code === 40 ? .16 : .34) + r * sin(an) * sin(tx), w, w, 0); }
        });
      };
      const stem = (x0, y0, x1, y1, thick, bow = [0, 0], z = y1, o = {}) => { const l = rnd(); put(z, () => add.strip(24, (s, v) => [s, v, 5, l, X(x0), Y(y0), X(x1), Y(y1), side(bow[0]) * h, bow[1] * h, thick * h, o.on == null ? 1 : o.on, o.blur || 0, o.lit || 1, 0, 0])); };
      const leaf = (x, y, size, narrow, an, o = {}) => { const l = rnd(); put(o.z == null ? y : o.z, () => add.quad((u, v) => [u, v, 6, l, X(x), Y(y), size * h, narrow, way(an), o.turn || 0, o.on == null ? 1 : o.on, o.dye || 0, o.blur || 0, o.lit || 1, o.saw || 0, 0])); };
      const blade = (x0, y0, x1, y1, thick, bow, o = {}) => { const l = rnd(); put(o.z == null ? y0 : o.z, () => add.strip(o.n || 14, (s, v) => [s, v, 7, l, X(x0), Y(y0), X(x1), Y(y1), side(bow[0]) * h, bow[1] * h, thick * h, o.dew || 0, o.dye || 0, o.blur || 0, o.lit || 1, 0])); };
      const glint = (x, y, size, o = {}) => { const l = rnd(); put(o.z == null ? 9 : o.z, () => add.quad((u, v) => [u, v, 8, l, X(x), Y(y), size * h, flip ? PI - (o.way || 0) : o.way || 0, o.kind || 0, o.pace || near(.4, 1.6), o.dye || 0, o.on || 0, o.roam || 0, o.blur || 0, 0, o.lit || 1])); };
      // colour: '#rrggbb', or the three of it; much over 1 is light, laid over what is there
      const rgb = c => typeof c === 'string' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) : c, dab = (x, y, long_, wide, an, colour, much, o = {}) => { const l = rnd(), [r, g, b] = rgb(colour), m = o.vary ? 1 + near(-o.vary, o.vary) : 1; put(o.z == null ? y : o.z, () => add.quad((u, v) => [u, v, 11, l, X(x), Y(y), long_ * h, wide * h, way(an), side(o.bend || 0), o.hard == null ? .3 : o.hard, o.on || 0, r * m, g * m, b * m, much])); };
      const pad = (x, y, r, flat_, o = {}) => { const l = rnd(), an = near(-3, 3); put(o.z == null ? y - .02 : o.z, () => add.quad((u, v) => [u, v, 9, l, X(x), Y(y), r * h, flat_, an, 0, 0, o.dye || 0, o.blur || 0, o.lit || 1, 0, 0])); }, shade = (x, y, a, b, o = {}) => { const l = rnd(); put(o.z, () => add.quad((u, v) => [u, v, 10, l, X(x), Y(y), a * h, b * h, 0, 0, 0, o.dye || 0, 0, 1, 0, 0])); };
      return { rnd, near, put, flower, stem, leaf, blade, glint, dab, pad, shade, done: () => all.sort((p, q) => p[0] - q[0]).forEach(q => q[1]()) };
    },
    // two colours for each dye: at the tip, at the heart
    dyes: list => { const out = new Array(80).fill(0); list.forEach(([tip, base], i) => [tip, base].forEach((h, j) => { [1, 3, 5].forEach((c, m) => { out[i * 8 + j * 4 + m] = parseInt(h.slice(c, c + 2), 16) / 255; }); out[i * 8 + j * 4 + 3] = 1; })); return out; }
  };
  const framed = lie => L => L.frame ? { lay: [0, 0, L.asp, 1], turn: [1, .3, 0, 0] } : lie(L);
  // ---- film: places seen through a misted lens ----
  // The light is kept as it is, however strong, until the very end: only then is it developed, as on film. That is what lets a
  // white petal or a glint burn out and spill over the dark around it. In order:
  // 1. The flowers are painted slowly, and once they are open never again: each is a mesh of thin petals, seen many times from a slightly different point of the
  //    lens and lit each time from a slightly different point of the sun and of the sky. The mean of all those views has soft
  //    shadows, light that goes through the petals, and a true depth of focus. It is kept on a sheet (`atlas`), one tile each.
  // 2. In every frame the water, then the flowers with their reflections, then the glints are laid on one sheet of light.
  // 3. The lens: long rays along `rays`, and a glow made of many widths, from a halo to a haze over everything.
  // 4. The print: a little out of focus, blacks lifted into mist, whites that burn, grain.
  // A place says what is in it with `scene`; everything there is measured in its own frame, whose height is 1, y pointing down.
  const MESH = 20, SEEN = 1.2e6, PASSES = 48;
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };
  const linear = h => [1, 3, 5].map(i => pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
  // looking along -d: the rows are right, up, and toward the eye
  const facing = d => { const z = unit(d), x = unit(cross(abs(z[1]) > .98 ? [0, 0, -1] : [0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; };
  // points spread evenly over a disc, however many there are
  const golden = (i, n) => { const r = sqrt((i + .5) / n), a = i * 2.39996; return [r * cos(a), r * sin(a)]; };

  // ---- the flowers, as meshes: y up along the stem, z toward us ----
  const SHUT = 1.36;      // how steep a petal stands in a bud
  const mould = () => {
    const v = [], ix = [];
    const sheet = (nu, nv, at, kind, luck, extra = 0, hinge = [0, 0, 0, 0, 0, 0, 0, 0]) => {      // a surface at(u, s): u across from -1 to 1, s along from 0 to 1
      const o = v.length / MESH, e = 1e-3;      // a fourth number in what `at` returns is how light it is there, for petals that are painted (extra 4 to 7)
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu * 2 - 1, s = j / nv, p = at(u, s), s_ = min(max(s, .004), .996), a = at(u + e, s_), b = at(u - e, s_), c = at(u, s_ + e), d = at(u, s_ - e), n = unit(cross(a.map((x, k) => x - b[k]), c.map((x, k) => x - d[k])));
        v.push(p[0], p[1], p[2], u, ...n, s, kind, luck, extra, p[3] || 0, ...hinge); if (i < nu && j < nv) { const q = o + j * (nu + 1) + i; ix.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); }
      }
    };
    // a petal leaves the axis at `az`; `rise` is its angle to the ground at the base and at the tip; `wait`, from 0 to 1, how late it opens
    const petal = ({ az, long_, wide, rise: [r0, r1], cup = .2, sharp = .75, belly = .55, from = .06, curl = 0, ruffle = 0, frill = 0, turn = 0, wait = 0, luck, extra = 0, nu = 8, nv = 14, kind = 0 }) => {
      const n = 32, line = [[from, 0]]; for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = r0 + (r1 - r0) * pow(t, 1.3) - curl * max(0, t - .72) * 3.5; line.push([line[i][0] + cos(a) / n * long_, line[i][1] + sin(a) / n * long_]); }
      const spine = s => { const f = min(n - 1e-6, max(0, s * n)), i = f | 0, e = f - i; return [line[i][0] + (line[i + 1][0] - line[i][0]) * e, line[i][1] + (line[i + 1][1] - line[i][1]) * e, atan2(line[i + 1][1] - line[i][1], line[i + 1][0] - line[i][0])]; };
      const ca = cos(az), sa = sin(az), peak = pow(belly, 1), shape = s => { const t = s < peak ? s / peak * .5 : .5 + (s - peak) / (1 - peak) * .5; return pow(max(0, sin(PI * min(.999, .1 + .9 * t))), sharp); };
      sheet(nu, nv, (u, s) => {
        const [r, y, a] = spine(s), w = wide * shape(s), lift = cup * w * u * u + ruffle * wide * sin(s * 11 + luck * 30 + u * 2) * abs(u) * s + (frill ? frill * wide * sin(u * 5.5 + luck * 40) * s * s * s : 0), x = u * w * cos(turn * u) , rr = r - sin(a) * lift, yy = y + cos(a) * lift + turn * u * w * .3;
        return [rr * ca - x * sa, yy, rr * sa + x * ca];
      }, kind, luck, extra, [-sa, 0, ca, max(.0002, SHUT - r0 - .45 * (r1 - r0)), ...(kind === 1 ? [ca * from * .2, .16, sa * from * .2] : [ca * from, 0, sa * from]), .75 * wait + .25 * (luck * 13 % 1)]);
    };
    // everything made since `mark` is turned so that its stem points along d, made k times as large, and carried to o
    const mark = () => v.length, aim = (from, d, o = [0, 0, 0], k = 1) => { const y = unit(d), x = unit(cross(abs(y[1]) > .98 ? [1, 0, 0] : [0, 1, 0], y)), z = cross(x, y), to = (i, s, p) => { const [a, b, c] = [v[i], v[i + 1], v[i + 2]]; for (let j = 0; j < 3; j++) v[i + j] = (x[j] * a + y[j] * b + z[j] * c) * s + p[j]; }; for (let i = from; i < v.length; i += MESH) { to(i, k, o); to(i + 4, 1, [0, 0, 0]); to(i + 12, 1, [0, 0, 0]); to(i + 16, k, o); } };
    return { v, ix, sheet, petal, mark, aim };
  };
  const { atan2 } = Math;

  const WAVES = `
    // the slope of the water at g: long swells that cross at small angles, and the wind in patches over them
    vec2 slope(vec2 g, float t) {
      vec2 s = vec2(0.); float f = 7., a = .30; vec2 w = vec2(noise(g * 3.1 + t * .11), noise(g * 2.3 + 9. - t * .09)); g += .05 * w;
      for (int i = 0; i < 9; i++) { float n = float(i), an = 1.5708 + .62 * sin(n * 2.4 + 1.); vec2 d = vec2(cos(an), sin(an)); s += d * a * cos(dot(d, g) * f + t * (.55 + .16 * sqrt(f)) * (mod(n, 2.) < .5 ? 1. : -.8) + n * 1.7 + 2.6 * mix(w.x, w.y, fract(n * .618))); f *= 1.42; a *= .86; }
      return s;
    }
    float wind(vec2 g, float t) { return .35 + 1.1 * smoothstep(.25, .8, noise(g * vec2(1.5, 3.4) + vec2(t * .05, -t * .07)) * .65 + .35 * noise(g * vec2(4., 9.) + 5. - t * .08)); }
    // where a point of the frame lies on the water, seen at a slant
    vec2 afloat(vec2 u) { float z = 1. / (u.y * .5 + .62); return vec2((u.x - .75) * z, 2.1 * z); }
    // a touch: rings that go out over the water, each with its own slope
    vec2 touched(vec2 p) { vec2 s = vec2(0.); for (int i = 0; i < 4; i++) if (rings[i].z >= 0.) { vec2 d = (p - rings[i].xy) * vec2(1., 1.7); float e = length(d) + 1e-4, f = e - rings[i].z * .3; s += d / e * sin(f * 95.) * exp(-f * f * 220.) * exp(-rings[i].z * 1.1); } return s; }
  `;

  // what every program of a place knows: T time, asp, lay: where its frame lies on the page (x, y, -, height), hdr: how light is stored
  const HEAD = `precision highp float; uniform float T, asp, hdr; uniform vec4 lay, dawn; uniform vec3 rings[4]; ${TOOLS} ${GLSL}
    vec2 framed(vec2 p) { return (p - lay.xy) / lay.w; } vec2 paged(vec2 u) { return lay.xy + u * lay.w; }
    vec4 onto(vec2 p) { return vec4(p.x / asp * 2. - 1., 1. - p.y * 2., 0., 1.); }
    // when a place begins all of it is there, without its sun. dawn: where the sun lights up, when, and how long its light takes to go one height. This is how long ago it got to u
    float sunlit(vec2 u) { return young < .5 ? 99. : min(passed(paged(u)) - .15, spring.z - dawn.z - (length(u - dawn.xy) + .16 * (noise(u * 6.) - .5)) * dawn.w); }`;
  const PACK = `vec4 pack(float d) { vec4 e = fract(clamp(d, 0., .9999) * vec4(1., 255., 65025., 16581375.)); return e - e.yzww * vec4(1. / 255., 1. / 255., 1. / 255., 0.); } float unpack(vec4 e) { return dot(e, vec4(1., 1. / 255., 1. / 65025., 1. / 16581375.)); }`;

  // one view of a flower. turn: how the world stands before the eye; sunny, airy: the same for this moment's sun and sky
  const PETAL_V = `precision highp float; attribute vec4 a, b, c, d, e; uniform mat3 turn, sunny, airy; uniform vec4 lens; uniform float zoom, low, ajar; varying vec3 N, S_, A_, P_; varying vec4 k; varying vec2 uv; varying float tone_;
    // where a petal is hinged. d: along which line, how much it has to rise to close   e: a point of it, how late it opens
    vec3 about(vec3 v, vec3 t, float f) { return v * cos(f) + cross(t, v) * sin(f) + t * dot(t, v) * (1. - cos(f)); }
    // shut, a petal also bends inward, so that the bud is a drop; the stamens are drawn in at its heart
    void main() { float shut = (1. - smoothstep(0., 1., ajar * 1.6 - .6 * e.w)) * step(.0001, d.w), heart = step(.5, c.x) * step(c.x, 1.5), f = shut * (d.w + (1. - heart) * .5 * (b.w - .5)); vec3 q_ = a.xyz - e.xyz; q_ -= d.xyz * dot(q_, d.xyz) * .6 * shut * step(1.5, c.z);      // the broad petals of a rose are also folded round it
      vec3 p = e.xyz + about(q_, d.xyz, f) * (1. - .55 * heart * shut), o = turn * p; P_ = p; N = about(b.xyz, d.xyz, f); uv = vec2(a.w, b.w); k = vec4(c.xyz, shut); tone_ = c.w; S_ = sunny * p; A_ = airy * p; gl_Position = vec4(o.xy * zoom + vec2(0., low) + lens.xy + lens.zw * o.z, -o.z * .3, 1.); }`;
  const DEPTH_F = `precision highp float; varying vec3 N, S_, A_, P_; varying vec4 k; varying vec2 uv; ${PACK} void main() { gl_FragColor = pack(gl_FragCoord.z); }`;
  const PETAL_F = `precision highp float; uniform sampler2D sunmap, skymap; uniform mat3 turn, sunny, airy; uniform vec3 dye[4], sun, sky; uniform vec2 much; uniform float zoom, seed, hdr; varying vec3 N, S_, A_, P_; varying vec4 k; varying vec2 uv; varying float tone_; ${TOOLS} ${PACK}
    // how much light gets here past the other petals: they are thin, and let some of it through
    float reach(sampler2D m, vec3 q, float thin) { vec2 at = q.xy * zoom * .5 + .5; float d = (.5 - unpack(texture2D(m, at)) ) / .15, deep = d - q.z; return mix(1., thin * exp(-max(deep, 0.) * 1.6), smoothstep(.012, .04, deep)); }
    void main() {
      // petals that are painted, not lit: 4 a petal, whose light is given point by point; 5 a spot of ochre, for a heart; 6 the shade a petal leaves on what is behind it; 7 a stamen, 8 the dark it leaves on the water, 9 its heart, where the petals meet, 10 the mist around it
      // dye: its colour in the deepest fold, in the shade, in the light, and where it is almost burnt
      if (k.z > 3.5) {
        float s = uv.y, u = uv.x, dice_ = hash(gl_FragCoord.xy + seed * 7.3), much_, t = tone_; vec3 c;
        if (k.z > 9.5) { vec2 e = vec2(u, s * 2. - 1.); float r = dot(e, e), a = t * exp(-r * 2.6) * smoothstep(1., .35, r); gl_FragColor = vec4(mix(dye[2], dye[3], .4) * .62 * hdr * a, a); return; }      // 10: the mist of its own light a flower stands in
        else if (k.z > 8.5) { vec2 e = vec2(u, s * 2. - 1.); much_ = .95 * exp(-dot(e, e) * 2.4) * smoothstep(1., .6, length(e)); c = mix(dye[0], dye[1], t); }      // 9: what shows between the roots of the petals
        else if (k.z > 7.5) { vec2 e = vec2(u, s * 2. - 1.); float r = length(e), rag_ = noise(e * 3.1 + k.y * 30.) * .5 + noise(e * 7.3 + k.y * 70.) * .25; much_ = t * smoothstep(1., .35, r + .45 * (rag_ - .4)); much_ = min(much_ * 1.25, 1.); c = vec3(.0055, .0038, .003); }      // 8: the dark a flower leaves on the water under it
        else if (k.z > 6.5) { much_ = smoothstep(1., .4, abs(u)); c = mix(vec3(.3, .14, .05), vec3(1.15, .74, .26), t); }      // 7: a stamen
else if (k.z < 4.5) { float thread = noise(vec2(u * 9. + k.y * 90., s * 2.2 + k.y * 7.)), cloud_ = noise(vec2(u * 2.6 + k.y * 40., s * 3.4 + k.y * 20.)), crease = noise(vec2(u * 4.5 - k.y * 60., s * 6.)); float traced = step(4.1, k.z); t += mix(1., .6, traced) * (.06 * (thread - .5) + .2 * (cloud_ - .5) + .1 * (crease - .5) * s) + traced * s * (.17 * (noise(vec2(u * 7. + k.y * 50., s * 1.3 + k.y * 11.)) - .5) + .11 * (noise(vec2(u * 17. + k.y * 80., s * 1.7 + k.y * 23.)) - .5)); float round_ = mix(5., 9., traced); much_ = smoothstep(1., .88 - .2 * traced * smoothstep(.85, .2, t), pow(pow(abs(u), round_) + pow(max(s * 1.6 - .6, 0.), round_), 1. / round_)) * smoothstep(0., mix(.22, .09, traced), s) * (1. - 2.2 * traced * (k.z - 4.2));
          if (traced > .5) { c = mix(mix(dye[0], dye[1], clamp(t / .3, 0., 1.)), mix(dye[2], dye[3], clamp((t - .64) / .34, 0., 1.)), clamp((t - .3) / .34, 0., 1.)); c *= 1. + 1.9 * smoothstep(.9, 1.4, t); }
          else { c = mix(dye[0], dye[1], smoothstep(-.05, .3, t)); c = mix(c, dye[2], smoothstep(.25, .64, t)); c = mix(c, dye[3], smoothstep(.58, .92, t)); c *= 1. + .6 * smoothstep(.95, 1.35, t); } }
        else { vec2 e = vec2(u, s * 2. - 1.); float r = dot(e, e); much_ = k.z < 5.5 ? mix(.92 * exp(-r * r * 3.), .62 * exp(-r * 2.6), smoothstep(.02, .2, t)) * smoothstep(1., .7, r) : (k.z > 6.1 ? .85 : .5) * smoothstep(1., .4, abs(u)) * smoothstep(1., .5, s) * smoothstep(0., .3, s); c = k.z < 5.5 ? mix(mix(dye[0] * vec3(1.62, 1.36, 1.4), vec3(.74, .48, .3), smoothstep(0., .4, t)), vec3(.98, .7, .3), smoothstep(.4, 1., t)) : dye[0] * .85; }
        if (dice_ > much_) discard; gl_FragColor = vec4(c * hdr, 1.); return;
      }
      vec3 n = normalize(N), eye = vec3(turn[0][2], turn[1][2], turn[2][2]), base = dye[0], tip = dye[1], warm = dye[2]; float side = dot(n, eye) < 0. ? -1. : 1.; n *= side; float s = uv.y, u = uv.x, luck = k.y, thin = .5, through = .62, gloss = .1; vec3 c;
      if (k.x < .5 && hash(gl_FragCoord.xy + seed * 7.3) * (k.z > 1.5 ? 2.4 : 1.) < .5 * smoothstep(.5, 1., abs(u)) * smoothstep(.1, .5, s) + .42 * smoothstep(.55, 1., s)) discard;      // toward its edge and its tip a petal is so thin that what is behind it shows: some of the views go through
      if (k.x < .5) {                          // a petal: darker threads along it, deeper colour where it starts
        float thread = .5 + .5 * noise(vec2(u * 15. + luck * 90., s * 1.6)), fine_ = noise(vec2(u * 46. + luck * 31., s * 3.)); c = mix(base, tip, smoothstep(.02, .72, s + .12 * (thread - .5))); c *= .74 + .22 * thread + .16 * fine_ - .12 * u * u; c = mix(c, base * 1.15, .55 * fract(luck * 7.3) * (1. - .5 * s)); c = mix(c, c * c * 1.1, .35 * (1. - smoothstep(0., .5, s))); c = mix(c, vec3(.035, .085, .04) * (.5 + thread), k.w * .92 * smoothstep(.95, .35, s + .3 * (thread - .5)));      // a bud is still green, but for its tip
        if (k.z > .5) { c = mix(base, tip, smoothstep(.1, .95, s + .2 * (thread - .5))) * (.78 + .3 * thread); c = mix(c, base * .8, .4 * exp(-u * u * 50.) * (1. - s)); c = mix(c, vec3(.94, .85, .92), .55 * smoothstep(.42, 1., abs(u)) * smoothstep(.15, .7, s) + .45 * smoothstep(.7, 1., s)); c = mix(c, vec3(.12, .13, .06), k.w * .7 * smoothstep(.6, .1, s)); through = .7; gloss = .05; }      // a lily of the land: deep at its heart, and almost white along its edges
        if (k.z > 1.5) { float cloud_ = noise(vec2(u * 2.4 + luck * 40., s * 2.6)); c = mix(base, tip, smoothstep(.02, .7, s + .3 * (cloud_ - .5))) * (.97 + .05 * thread); c = mix(c, vec3(1., .96, .95), .5 * smoothstep(.82, 1., s)); c = mix(c, vec3(.12, .15, .06), k.w * .6 * smoothstep(.5, .1, s)); if (k.z > 2.5) c = mix(c, base * vec3(1.02, .96, .94), .62 - .4 * s); through = .8; gloss = .04; }
      } else if (k.x > 2.5) { c = dye[2] * mix(.5, 1., uv.y) * (.7 + .6 * noise(vec2(u * 3. + luck * 9., s * 30.))); through = .16; gloss = .015; thin = .1; if (hash(gl_FragCoord.xy + seed * 3.7) > smoothstep(-1.04, -.42, P_.y)) discard; }      // a stalk, a twig or a small leaf: toward the ground it is lost in the dark
      else if (k.x < 1.5) { c = mix(warm * (k.z > 1.5 ? vec3(1., .8, .62) : vec3(.9, .55, .3)), warm, smoothstep(.0, .8, s)); through = .7; gloss = .0; }      // a stamen
      else {                                    // a leaf that floats: ribs, and a paler rim that turns up
        float an = atan(P_.z, P_.x), r = length(P_.xz) / max(k.z, .001), rib = pow(abs(cos(an * 9. + .4 * sin(r * 5.))), 40.) * smoothstep(.04, .3, r) * smoothstep(1., .75, r), cell_ = noise(P_.xz * 26.) * .5 + noise(P_.xz * 60.) * .5; c = mix(base, tip, .25 + .5 * cell_ * r + .35 * smoothstep(.86, 1., r)); c = mix(c, tip * 1.5, rib * .4); through = .3; gloss = .1; thin = .06;
      }
      float ds = dot(n, sun), da = dot(n, sky), ls = reach(sunmap, S_, thin), la = reach(skymap, A_, thin);
      vec3 deep_ = c * mix(c, vec3(1.), .35);      // what comes through a petal has been coloured twice
      vec3 l = (ds > 0. ? c * ds * (1. - through * .4) : deep_ * -ds * through * 1.5) * ls * much.x * vec3(1.06, 1., .9) + (da > 0. ? c * da : deep_ * -da * through) * la * much.y * dye[3];
      // the rose: so thin and so wet that light wanders inside it. Its folds do not go dark, they go pink
      if (k.x < .5 && k.z > 1.5) { float w_ = .5 + .5 * ds, in_ = (.16 + .84 * ls) * (.14 + .86 * w_); l = mix(c * c * mix(c, vec3(1.), .4) * 1.5, c, smoothstep(.12, .72, in_)) * (.24 + 1.05 * in_) * (1. + .24 * pow(in_, 3.)) * much.x * vec3(1.01, .99, 1.) + c * mix(c, vec3(1.), .4) * la * (.35 + .65 * max(da, 0.)) * much.y * dye[3]; } else if (k.x < 1.5 && k.z > 1.5) l = c * (.5 + .7 * ls + .5 * la) * vec3(1.02, .84, .7);
      vec3 half_ = normalize(sun + eye); l += gloss * pow(max(dot(n, half_), 0.), k.x > 1.5 ? 26. : 18.) * ls * much.x * vec3(1., .98, .92); l += gloss * .5 * pow(1. - max(dot(n, eye), 0.), 4.) * dye[3] * much.y;
      gl_FragColor = vec4(l * hdr, 1.);
    }`;
  // the petals of a place with `ruffled`, and nothing else: all of them are painted. 11: a ruffle of a peony; 12 the same, softer, with finer folds and no burnt edge.
  // Their light is given as it is going to be seen (tone_), and N is their colour: folds that run together at the foot, and an edge torn by the rain
  const RUFFLE_F = `precision highp float; uniform float seed, hdr; varying vec3 N, S_, A_, P_; varying vec4 k; varying vec2 uv; varying float tone_; ${TOOLS}
    void main() {
      float s = uv.y, u = uv.x, dice_ = hash(gl_FragCoord.xy + seed * 7.3), much_, t = tone_;
      float thin_ = fract(k.z), soft2_ = step(11.99, k.z), fold = noise(vec2(u * 5. + k.y * 90., s * 1.3 + k.y * 9.)), fine_ = noise(vec2(u * 13. + k.y * 50., s * 2.4 + k.y * 31.)), rag = noise(vec2(u * 6. + k.y * 70., 3.)) * .6 + noise(vec2(u * 15. + k.y * 40., 9.)) * .4, side_ = noise(vec2(s * 7. + k.y * 60., u > 0. ? 1. : 5.)); vec2 q = P_.xy * 13. + k.y * 40.; q += .9 * vec2(noise(q * .7 + 3.), noise(q * .7 + 17.));
      float crest = 1. - abs(2. * noise(q) - 1.), small_ = 1. - abs(2. * noise(q * 2.1 + 9.) - 1.), out_ = s + .16 * rag, soft_ = min(s * 1.8, 1.) * (1. - .8 * step(.02, thin_)); crest *= crest; small_ *= small_;      // thin cloth, crumpled: every crease is a line of light with a shade beside it, and its very edge is a brighter line
      t *= 1. + soft_ * (.46 * (fold - .5) + mix(.2, .7, soft2_) * (fine_ - .5) + .24 * (crest * crest - .4) + .16 * (small_ - .4) + .03); t += mix(.24, .1, soft2_) * min(t, .8) * smoothstep(.36, .8, t) * smoothstep(.88, .99, out_) * soft_ * smoothstep(.25, .75, noise(vec2(u * 2.6 + k.y * 30., 7.)));
      much_ = smoothstep(1., .86, abs(u) + .3 * side_ * s) * smoothstep(1.08, 1.02, out_) * smoothstep(0., .22, s) * (1. - thin_) * mix(1., .86, soft_ * (1. - crest)); if (dice_ > much_) discard;
      vec3 h = mix(N, vec3(1.), .6 * smoothstep(.8, 1.15, t)); gl_FragColor = vec4((-log(1. - .985 * pow(clamp(h * t, 0., .996), vec3(2.2))) / 1.12 + h * max(t - 1., 0.) * 6.) * hdr, 1.);
    }`;
  const COPY = 'precision highp float; uniform sampler2D from; varying vec2 at; void main() { gl_FragColor = texture2D(from, at); }';

  // a flower as it floats: a picture from the atlas, or the same upside down in the water and broken by it
  // a: corner, luck, 0 or 1 when it is a reflection   b: where, how large, how lit   c: its tile, how far it is carried, how blurred   d: tint, how misty
  // arrive: how a flower gets to its place when the place begins, each place in its own way. u: where it is going to be   w: its luck, whether it is a reflection, its size, its tile   returns how far from there it still is, how turned, and how deep in the dark
  // it may also say how fast the flower goes down (speed, in heights a second: its picture is drawn out along the way, and its petals are swept up), how wide it is as it turns over (slim_), and about its way into the water (falling):
  // whether it is going through the surface, how high in the picture that is, how much of the light that comes in with it still plays on its petals, and how much of it is left to see
  // spin_: how far it has turned where it floats, seen at a slant; grow_: how much larger or smaller it is than at its place; veil_: how blurred it is while it is deep in the dark; lit_: how long ago its light came, where the place knows better than `sunlit`. way_ is whatever the place says about the way of each (from)
  const SPRITE_V = arrive => `attribute vec4 a, b, c, d, way_; varying vec2 v; varying vec4 at_, tint; varying vec3 k; varying float size_, deep_; varying vec2 rush_; varying vec4 fall_; float speed = 0., slim_ = 1., spin_ = 0., grow_ = 1., veil_ = .07, lit_ = -1.; vec4 falling = vec4(0., 0., 0., 1.); ${HEAD} ${WAVES} ${arrive || 'vec4 arrive(vec2 u, vec4 w) { return vec4(0.); }'}
    void main() { vec2 g = afloat(b.xy), s = slope(g, T) * c.z; vec4 far_ = arrive(b.xy, vec4(a.z, a.w, b.z, c.x + c.y * TILES)); float up = a.w > .5 ? -1. : 1., r = .07 * s.x + far_.z * up; deep_ = far_.w; v = a.xy; size_ = b.z; vec2 e = vec2(a.x * slim_, (a.y + LOW) * up) * b.z * grow_; if (spin_ != 0.) { float cs = cos(spin_), sn = sin(spin_); e = vec2(e.x * cs - e.y * sn * 1.35, e.x * sn * .74 + e.y * cs); } e = vec2(e.x * cos(r) - e.y * sin(r), e.x * sin(r) + e.y * cos(r)); vec2 u = b.xy + far_.xy + vec2(s.x * .006, s.y * .007) + vec2(e.x, -e.y); at_ = vec4(c.xy, c.w + veil_ * deep_, max(a.w, 0.)); fall_ = falling; rush_ = vec2(speed / b.z, clamp(speed * .34, -.05, .42)); tint = d; k = vec3(b.w, a.z, lit_ < 0. ? sunlit(b.xy) : lit_); gl_Position = onto(paged(u)); }`;
  const SPRITE_F = torn => `${HEAD} ${WAVES} ${torn || ''} uniform sampler2D atlas; uniform vec2 size; uniform vec3 mist; varying vec2 v; varying vec4 at_, tint; varying vec3 k; varying float size_, deep_; varying vec2 rush_; varying vec4 fall_;
    vec4 tile(vec2 e) { vec2 f = clamp(e * .5 + .5, .004, .996); return texture2D(atlas, (at_.xy + f) / TILES); }
    void main() {
      vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size.y, u = framed(p); vec4 t = vec4(0.); vec2 e = v; float r = at_.z, fade = 1., hold = 1.;
${torn ? 'bool through = fall_.x > 0. && u.y < fall_.y; if (through || at_.w > 1.5) { vec4 w = torn(u); float far_ = through ? min((fall_.y - u.y) * 3. + .08, 1.) : 0.; e += vec2(w.x, -w.y) / max(size_, .01) * (through ? mix(.35, .7, far_) : 1.); if (through) { fade = mix(1., w.z, .5) * mix(1., .7, far_); r = max(r, .13 * far_); } else { fade = w.z; hold = w.w; } } else' : ''} if (at_.w > .5) { vec2 s = slope(afloat(u), T) + touched(p); e += vec2(s.x * .5 + .1 * sin(u.y * 260. + s.y * 9.), s.y * .3) * (.2 + v.y + LOW); fade = .26 * smoothstep(1.1, .0, v.y + LOW) * (.55 + .9 * noise(vec2(u.x * 12., u.y * 90. + s.y * 3.))); r = max(r, .05); }
      ${torn ? 'e += .009 * vec2(sin(u.y * 26. + T * 1.4 + k.y * 9.), cos(u.x * 21. - T * 1.1 + k.y * 7.));      // seen through moving water' : ''}
      e.y -= rush_.y * e.x * e.x; e.x *= 1. + rush_.y * .35 * (e.y + .4); float run = rush_.x * .022; ${torn ? 'if (rush_.y > .01) e *= 1. + dot(e, e) * rush_.y * .16 * sin(atan(e.y, e.x) * 6. - T * 11. + k.y * 30.);      // its petals tremble while it goes fast' : ''}
      if (r > .001 || abs(run) > .004) { for (int i = 0; i < 12; i++) { float n = float(i), an = n * 2.39996, q = sqrt((n + .5) / 12.) * r; t += tile(e + q * vec2(cos(an), sin(an)) + vec2(0., run * ((n + .5) / 12. - .5))); } t /= 12.; } else t = tile(e);
      ${torn ? `float wet = max(fall_.z, at_.w > .5 ? 0. : .8); if (wet > .01) {      // light broken by the surface runs over the petals, always, and more after a fall; then a film of air shines along their edges too
        float net = net_(mod(u * vec2(11., 12.5) + vec2(0., .5 * sin(u.x * 7. + T * .3)), 6.2832) - 250.); t.rgb *= mix(1., .58 + 1.7 * net, wet); if (at_.w < .5) t.rgb *= mix(vec3(1.), vec3(.84, .82, .93), smoothstep(.42, 1.08, u.y)) * mix(vec3(.76, .74, .84), vec3(1.12, 1.06, 1.07), smoothstep(-.7, .42, v.y));      // the deeper it is, the more of its warmth the water has taken
        t.rgb += vec3(.55, .68, .66) * hdr * 4. * t.a * (1. - t.a) * fall_.z * fall_.z * (.35 + smoothstep(.45, .8, noise(u * 90. + T * 1.3))) * .28; }
      if (fall_.x > 0.) { float line = (u.y - fall_.y) / .0045; t.rgb += vec3(.8, .95, .9) * hdr * t.a * exp(-line * line) * .55; } t *= fall_.w;      // where the surface cuts it` : ''}
      float glim = .82 + .36 * noise(u * 9. + vec2(T * .33, -T * .27) + k.y * 9.); t.rgb *= tint.rgb * k.x * glim * fade * (mix(DUSK, vec3(1.), grown(k.z, 1.3) * (1. - deep_)) + .35 * fresh(k.z)); t *= ${torn ? 'at_.w > 1.5 ? hold : ' : ''}mix(1., fade * 1.4, min(at_.w, 1.)); t.rgb = mix(t.rgb, mist * t.a * hdr * mix(DUSK.r * .7, 1., grown(k.z, 1.6) * (1. - deep_)), tint.w * smoothstep(.02, .2, max(t.r, t.g) / max(t.a * hdr, .001))); gl_FragColor = t;
    }`;

  // a glint: a small mirror on the water, which shows the sun only while its wave leans the right way
  // a: corner, luck, luck   b: where, how large, how bright   c: colour, how much it depends on its wave   d: the lean it waits for, how fast, how soft
  // rise: for those that only live while a place begins (a light below 0: this is not one of them, only carry it so far, and leave it that much of its own light). Where they are from their place, how much of their light they have, and how large they are; it says so with a light of 0 when they are not there
  const GLINT_V = rise => `attribute vec4 a, b, c, d; varying vec2 v, own_; varying vec4 k; uniform vec3 spot_; ${HEAD} ${WAVES} ${rise || ''}
    void main() {
      vec2 g = afloat(b.xy), p0 = paged(b.xy), s = slope(g, T) + touched(p0) * 1.6; float w = wind(g, T), own = T * d.z + a.z * 40.; s = s * w + .42 * vec2(sin(own * 1.3 + a.w * 50.), cos(own)); vec2 e = s - d.xy; float seen = exp(-dot(e, e) * mix(0., 9., c.w)), beat = mix(.75 + .25 * sin(own * .9), 1., c.w);
      float came = sunlit(b.xy), big_ = d.w > 1.5 && d.w < 2.5 ? pop(came * 1.1) : 1.; float near_ = exp(-dot(p0 - spot_.xy, p0 - spot_.xy) * 34.) * spot_.z; float l = b.w * (seen * beat + near_ * .5 * exp(-dot(e, e) * 2.5)); l *= d.w > 1.5 ? grown(came, .4) * (1. + .9 * fresh(came)) : mix(.08, 1., grown(came, .45)) * (1. + 2.4 * fresh(came)); v = a.xy; own_ = vec2(d.x, a.z); float grow_ = 1.; vec2 wide_ = vec2(1.), u = b.xy + vec2(s.x * .004, s.y * .004); ${rise ? 'vec4 rise_ = rise(b.xy, a.zw, d.xy); if (rise_.z >= 0.) { u = b.xy + rise_.xy; l = b.w * rise_.z; } else { u += rise_.xy; l *= -rise_.z; } grow_ = rise_.w; if (d.w > 4.5) wide_ = vec2(1., .3); else if (d.w > 2.5) { float wob_ = .2 * smoothstep(.004, .011, b.z) * (.6 + .4 * sin(T * 8. + a.z * 40.)); wide_ = vec2(1. + wob_, 1. - wob_); }' : ''} k = vec4(c.rgb * l, d.w); gl_Position = l < ${rise ? '.002' : '.004'} ? vec4(3., 3., 0., 1.) : onto(paged(u) + a.xy * b.z * lay.w * (.75 + .4 * min(seen, 1.)) * big_ * grow_ * wide_);
    }`;
  // disc: 0 a soft point, drawn out along the water, 1 a small round window out of focus, from 3 to 4 a bubble of air: a point of light when it is tiny; larger, it is dark inside, with all its light along the rim and in one crescent, 5 a small ring lying on the surface, 2 the sun itself: a core, needles all round, and a long beam that breaks into colours
  const GLINT_F = `precision highp float; uniform float hdr; varying vec2 v, own_; varying vec4 k; ${TOOLS}
    void main() {
      float r = length(v); if (k.w < 1.5) { vec2 e = vec2(v.x, (v.y + v.x * (fract(own_.y * 31.) - .5) * .5) * (1. + 1.7 * fract(own_.y * 17.))); float l = mix((exp(-dot(e, e) * 5.) * 1.3 + .5 * exp(-abs(e.y) * 16. - abs(e.x) * 2.5)) * smoothstep(1., .8, r), smoothstep(1., .72, r) * (.5 + .5 * r * r), k.w); gl_FragColor = vec4(k.rgb * l * hdr, 0.); return; }
      if (k.w > 4.5) { float a_ = (r - .8) * 11., b_ = (r - .45) * 11.; gl_FragColor = vec4(k.rgb * hdr * (exp(-a_ * a_) + .5 * exp(-b_ * b_)), 0.); return; }
      if (k.w > 2.5) { float z = sqrt(max(1. - r * r, 0.)), rim = smoothstep(.62, .9, r) * smoothstep(1., .9, r), top = .5 + .5 * v.y / max(r, .01); vec2 h = v - vec2(-.3, .42), low_ = v - vec2(.16, -.34); gl_FragColor = vec4(k.rgb * hdr * (rim * (.22 + 1.5 * top * top) + 2.6 * exp(-dot(h, h) * 26.) + .5 * exp(-dot(low_, low_) * 9.) * z + .1 * z * top) * smoothstep(0., 1., k.w - 3.) + k.rgb * hdr * 1.5 * exp(-r * r * 4.) * smoothstep(1., 0., k.w - 3.), 0.); return; }
      float ca = cos(own_.x), sa = sin(own_.x); vec2 q = vec2(v.x * ca + v.y * sa, v.y * ca - v.x * sa); float an = atan(q.y, q.x), edge = smoothstep(1., .6, r), needle = pow(noise(vec2(an * 7. + own_.y * 60., 2.)), 4.) * .8 + pow(noise(vec2(an * 12. + own_.y * 90., 5.)), 6.) * .9;
      vec3 l = k.rgb * (exp(-r * r * 2200.) * 46. + exp(-r * 24.) * 1.5 + needle * exp(-r * 13.) * .62);
      for (int i = 0; i < 6; i++) { float n = float(i) - 2.5, lean = n * .016 + .01 * sin(own_.y * 90. + n * 5.), far = abs(q.x - n * .03), d = abs(q.y - q.x * lean - n * .0045); l += mix(n < 0. ? vec3(1., .78, .5) : vec3(.5, .92, 1.), vec3(1., .97, .9), abs(n) < 1. ? .75 - .5 * far : .12) * exp(-d * 380.) * pow(max(1. - far * (1. + .22 * abs(n)), 0.), 2.4) * (1.1 - .24 * abs(n)); }
      gl_FragColor = vec4(l * edge * max(k.r, max(k.g, k.b)) * hdr, 0.);
    }`;

  // ---- the lens ----
  // what never changes is painted only once, dab upon dab, on a sheet of its own: `paint` in what `scene` returns, with its box (from, to), `back` as its ground, and its dabs
  // a dab: x, y, half its length, half its width, its angle, how much it covers, how soft its edge is, 0 a cloud 1 a leaf 2 a stroke, and its light
  const DAB_V = `attribute vec4 a, b, c; uniform vec4 box_; varying vec2 v; varying vec4 k; varying vec3 light; void main() { float an = b.w, ca = cos(an), sa = sin(an); vec2 e = a.xy * vec2(a.z, a.w), u = b.xy + vec2(e.x * ca - e.y * sa, e.x * sa + e.y * ca), q = (u - box_.xy) / (box_.zw - box_.xy); v = a.xy; k = vec4(fract(b.z), floor(b.z * .1), fract(c.w), floor(c.w)); light = c.rgb; gl_Position = vec4(q.x * 2. - 1., 1. - q.y * 2., 0., 1.); }`;
  const DAB_F = `precision highp float; uniform float hdr; varying vec2 v; varying vec4 k; varying vec3 light; void main() { float r = dot(v, v), m = k.w < .5 ? exp(-r * 3.) * smoothstep(1., .6, r) : k.w < 1.5 ? smoothstep(0., .08 + k.z, (1. - v.x * v.x) * (.9 - .25 * v.x) - abs(v.y)) : smoothstep(0., .08 + k.z, 1. - abs(v.y)) * smoothstep(1., .8, abs(v.x)); float shade = k.w > .5 && k.w < 1.5 ? .84 + .3 * smoothstep(-.4, .5, v.y) : 1.; m *= k.x; gl_FragColor = vec4(light * shade * hdr * m, m); }`;

  // half the size: thirteen looks, so that a glint that moves does not flicker; the first time what is far too bright counts for less
  const DOWN = `precision highp float; uniform sampler2D from; uniform vec2 px; uniform float first, hdr; varying vec2 at; vec3 s_(vec2 o) { return texture2D(from, at + o * px).rgb; } vec4 w_(vec3 a, vec3 b, vec3 c, vec3 d, float w) { vec3 m = (a + b + c + d) * .25; float k = w / (1. + first * max(m.r, max(m.g, m.b)) / hdr * .06); return vec4(m * k, k); }
    void main() { vec3 a = s_(vec2(-2., -2.)), b = s_(vec2(0., -2.)), c = s_(vec2(2., -2.)), d = s_(vec2(-2., 0.)), e = s_(vec2(0.)), f = s_(vec2(2., 0.)), g = s_(vec2(-2., 2.)), h = s_(vec2(0., 2.)), i = s_(vec2(2., 2.)), j = s_(vec2(-1., -1.)), k = s_(vec2(1., -1.)), l = s_(vec2(-1., 1.)), m = s_(vec2(1., 1.)); vec4 t = w_(j, k, l, m, .5) + w_(a, b, d, e, .125) + w_(b, c, e, f, .125) + w_(d, e, g, h, .125) + w_(e, f, h, i, .125); gl_FragColor = vec4(t.rgb / t.a, 1.); }`;
  const UP = `precision highp float; uniform sampler2D from, same; uniform vec2 px; uniform vec3 much, rest; varying vec2 at; vec3 s_(float x, float y) { return texture2D(from, at + vec2(x, y) * px).rgb; }
    void main() { vec3 t = s_(0., 0.) * 4. + (s_(1., 0.) + s_(-1., 0.) + s_(0., 1.) + s_(0., -1.)) * 2. + s_(1., 1.) + s_(-1., 1.) + s_(1., -1.) + s_(-1., -1.); gl_FragColor = vec4(texture2D(same, at).rgb * much + t / 16. * rest, 1.); }`;
  // rays: light smeared along a line, further each time
  const RAY = `precision highp float; uniform sampler2D from; uniform vec2 way; uniform vec3 fall; uniform float over_, hdr; varying vec2 at;
    void main() { vec3 t = vec3(0.), w = vec3(0.); for (int i = -3; i <= 3; i++) { float n = float(i); vec3 k = pow(fall, vec3(abs(n))); vec3 c = texture2D(from, at + way * n).rgb; if (over_ > 0.) { float m = max(c.r, max(c.g, c.b)) / hdr; c *= max(m - over_, 0.) / max(m, 1e-4); } t += c * k; w += k; } gl_FragColor = vec4(t / w, 1.); }`;
  // the print. develop: exposure, how misty, how soft, how much of the rays   shade: the colour of the mist that lifts the black, and how much of it
  const PRINT = grade => `${HEAD} uniform sampler2D full, soft, glow, ray1, ray2; uniform vec4 develop, shade; uniform float open, rich, night; uniform vec2 size; varying vec2 at;
    void main() {
      vec2 p = vec2(at.x * asp, 1. - at.y), u = framed(p); vec3 a = texture2D(full, at).rgb, b = texture2D(soft, at).rgb, g = texture2D(glow, at).rgb, r = texture2D(ray1, at).rgb + texture2D(ray2, at).rgb; vec3 c = (mix(a, b, develop.z) * (1. - develop.y * .5) + g * develop.y + r * develop.w) / hdr;
      ${grade || ''}
      c *= develop.x; float m = max(c.r, max(c.g, c.b)); c += (m - c) * smoothstep(1., 6., m) * .6;      // what is far too bright turns white
      c = 1. - exp(-c * 1.12); c = max(mix(vec3(dot(c, vec3(.3, .55, .15))), c, rich), 0.); c = shade.rgb * shade.a * (1. - c) * (1. - c) + c; c = pow(max(c, 0.), vec3(.4545)); c = mix(c, c * c * (3. - 2. * c), .18);
      float n = hash(gl_FragCoord.xy + fract(T) * 61.) - .5; c += n * .022; gl_FragColor = vec4(c * open, 1.);
    }`;

  function film(gl, program, spec) {
    const [TILES, TILE] = spec.grid || [4, 512];      // how many flowers fit on the sheet, across and down, and how large each is
    const half = gl.getExtension('OES_texture_half_float'), smooth = half && gl.getExtension('OES_texture_half_float_linear'), into = half && (gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float')), num = x => x.toFixed(4);
    const LOW = spec.low == null ? .3 : spec.low, fixed = s => s.replace(/\bLOW\b/g, num(LOW)).replace(/\bTILES\b/g, TILES + '.');
    const make = { petal: [PETAL_V, spec.ruffled ? RUFFLE_F : PETAL_F], depth: [PETAL_V, DEPTH_F], copy: [FULL, COPY], water: [FULL, `${HEAD} ${WAVES} uniform vec2 size; uniform vec3 spot_; varying vec2 at; ${spec.torn || ''} ${spec.water}`], sprite: [fixed(SPRITE_V(spec.arrive)), fixed(SPRITE_F(spec.torn)).replace(/\bDUSK\b/g, `vec3(${(spec.dusk || [.2, .26, .33]).map(num)})`)], glint: [GLINT_V(spec.rise), GLINT_F], down: [FULL, DOWN], up: [FULL, UP], ray: [FULL, RAY], print: [FULL, PRINT(spec.grade)], ...(spec.back ? { dab: [DAB_V, DAB_F], back: [FULL, `${HEAD} varying vec2 at; uniform vec4 box_; ${spec.back}`] } : {}) }, own = {}; for (const k in make) own[k] = program(...make[k]); const all = Object.values(own);
    const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    let kind = half && into && smooth ? half.HALF_FLOAT_OES : gl.UNSIGNED_BYTE, hdr = 1;
    const cloth = (w, h, type = kind, deep = false) => {
      const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, type, null); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let d = null; if (deep) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); } return { t, f, d, w, h };
    };
    const drop = c => { gl.deleteTexture(c.t); gl.deleteFramebuffer(c.f); if (c.d) gl.deleteRenderbuffer(c.d); };
    // some machines offer sheets of light and then cannot paint on them: ask, and keep it all in a quarter of the range if so
    if (kind !== gl.UNSIGNED_BYTE) { const t = cloth(4, 4); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) kind = gl.UNSIGNED_BYTE; drop(t); } if (kind === gl.UNSIGNED_BYTE) hdr = .25;

    let blooms = null, atlas = null, bench = null, busy = true, laid = null, floats = null, sparks = null, sheets = null, painted = null, wet = false;
    // numbers go in by how many they are: 9 are a matrix, 12 are four vec3, more than 12 are vec4. So a list of vec4 needs at least four of them
    const vary = (u, all_) => { for (const k in u) { const v = all_[k]; if (v == null) continue; if (typeof v === 'number') gl.uniform1f(u[k], v); else if (v.t) { gl.activeTexture(gl.TEXTURE0 + v.on); gl.bindTexture(gl.TEXTURE_2D, v.t); gl.uniform1i(u[k], v.on); } else if (v.length === 9) gl.uniformMatrix3fv(u[k], false, v); else if (v.length === 12) gl.uniform3fv(u[k], v); else if (v.length > 12) gl.uniform4fv(u[k], v); else gl['uniform' + v.length + 'fv'](u[k], v); } };
    const on = (c, n) => ({ t: c.t, on: n });
    const flat = (q, to, what) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.useProgram(q.p); vary(q.u, what); gl.bindBuffer(gl.ARRAY_BUFFER, quad); const at = gl.getAttribLocation(q.p, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(at); };
    const lots = (q, b, stride, names) => { gl.bindBuffer(gl.ARRAY_BUFFER, b.v); const at = names.map(n => gl.getAttribLocation(q.p, n)); at.forEach((l, i) => { if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, stride * 4, i * 16); } }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_SHORT, 0); at.forEach(l => { if (l >= 0) gl.disableVertexAttribArray(l); }); };
    const keep = (v, ix) => { const b = { v: gl.createBuffer(), i: gl.createBuffer(), n: ix.length }; gl.bindBuffer(gl.ARRAY_BUFFER, b.v); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); return b; }, lose = b => { gl.deleteBuffer(b.v); gl.deleteBuffer(b.i); };
    const quads = list => { const v = [], ix = []; list.forEach((f, i) => { for (let j = 0; j < 4; j++) v.push(...f(j % 2 * 2 - 1, j > 1 ? 1 : -1)); const o = i * 4; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }); return keep(v, ix); };

    // where everything is, for a window of this shape
    function plant(L) {
      laid = Object.assign({ rays: [[.45, 1]], glow: [], develop: [1, .5, .5, 1], shade: [0, 0, 0, 0], dawn: [.5, .5, 0, 0], mist: [0, 0, 0] }, spec.scene(L)); busy = wet = true; if (floats) { lose(floats); lose(sparks); }
      const at = i => [i % TILES, i / TILES | 0];
      floats = quads(laid.floats.flatMap(o => { const l = o.luck, [tx, ty] = at(o.tile), t = o.tint || [1, 1, 1], one = up => (u, v) => [u * (o.flip ? -1 : 1), v, l, up, o.x, o.y, o.size, o.lit == null ? 1 : o.lit, tx, ty, o.sway == null ? 1 : o.sway, o.blur || 0, ...t, o.misty || 0, ...(o.from || [0, 0, 0, 0])]; return o.mirrored ? [one(1)] : o.above ? [one(2 + (o.touch || 0))] : o.alone ? [one(-(o.touch || 0))] : [one(1), one(0)]; }));
      sparks = quads(laid.sparks.map(o => (u, v) => [u, v, o.luck, o.luck2, o.x, o.y, o.size, o.lit, ...o.colour, o.wave, o.lean[0], o.lean[1], o.pace, o.disc]));
    }
    // how open the flowers of a tile are: they wait, shut, for the light to get to the largest of them
    const opened = (b, tile, s) => { if (!b.opens || !s.young) return 1; const [x, y] = laid.floats.filter(f => f.tile === tile).sort((f, g) => g.size - f.size).map(f => [f.x, f.y])[0] || [9, 9], [dx, dy, from, slow] = laid.dawn, [lx, ly, , lh] = laid.lay; return grown(min(since({ ...s, nest: null }, lx + x * lh, ly + y * lh), s.spring[2] - from - hypot(x - dx, y - dy) * slow) - .1, b.opens); };
    // the shapes are made one at a time, while the place waits to be shown: all of them at once would hold the page for an instant. True when there are none left
    const shaped = () => { if (!blooms) blooms = spec.blooms().map(b => ({ ...b, mesh: null, n: 0, i: 0, ajar: -1 })); const b = blooms.find(b => !b.mesh); if (b) { const m = typeof b.mould === 'function' ? b.mould() : b.mould; b.mesh = keep(m.v, m.ix); b.mould = null; } return blooms.every(b => b.mesh); };
    // a few more looks at every flower. The first time there are enough of them for a picture; the rest only make it smoother.
    // While one opens the old looks are slowly forgotten, and when it is done the picture settles
    function look(s) {
      while (!shaped());
      if (!atlas) { atlas = cloth(TILES * TILE, TILES * TILE); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
      if (!bench) bench = [cloth(TILE, TILE, kind, true), cloth(TILE, TILE, gl.UNSIGNED_BYTE, true), cloth(TILE, TILE, gl.UNSIGNED_BYTE, true)];
      const [one, m1, m2] = bench, parts_ = ['a', 'b', 'c', 'd', 'e'], sun = unit(spec.sun); busy = !!s.young;
      blooms.forEach((b, tile) => {
        const ajar = opened(b, tile, s), far = abs(ajar - b.ajar); if (far > .25) b.n = 0; else if (far > 1e-4) b.n = min(b.n, 7); if (far > 1e-4) b.ajar = ajar; const n = b.n ? 2 : b.i ? 6 : s.young ? 8 : 16;
        for (let r = 0; r < n && b.n < PASSES + 8; r++, b.n++, b.i++) {
          const j = (b.i * 29) % PASSES, [lx, ly] = golden((b.i * 19) % PASSES, PASSES), [sx, sy] = golden(j, PASSES), [ax, ay] = golden((b.i * 35) % PASSES, PASSES), wide = spec.soft == null ? .16 : spec.soft, S = unit([sun[0] + sx * wide, sun[1] + sy * wide * .6, sun[2] + sy * wide]), A = unit([ax, sqrt(max(.02, 1 - ax * ax - ay * ay)), ay]), eye = [0, sin(b.above), cos(b.above)];
          const V = facing(eye), Ms = facing(S), Ma = facing(A), zoom = b.zoom || .8, px = [(j / PASSES - .5) * 2.4 / TILE, ((b.i * 31 % PASSES) / PASSES - .5) * 2.4 / TILE], open_ = b.blur || .012, what = { turn: V, sunny: Ms, airy: Ma, zoom, hdr, dye: b.dye, sun: S, sky: A, much: b.much || [5, .8], seed: b.i % PASSES, ajar: b.ajar };
          gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.clearColor(1, 1, 1, 1);
          if (!b.painted) for (const [to, M] of [[m1, Ms], [m2, Ma]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, TILE, TILE); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(own.depth.p); vary(own.depth.u, { ...what, turn: M, low: 0, lens: [0, 0, 0, 0] }); lots(own.depth, b.mesh, MESH, parts_); }
          gl.bindFramebuffer(gl.FRAMEBUFFER, one.f); gl.viewport(0, 0, TILE, TILE); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(own.petal.p); vary(own.petal.u, { ...what, low: -LOW, lens: [px[0] + lx * (b.fuzz || 0), px[1] + ly * (b.fuzz || 0), lx * open_, ly * open_], sunmap: on(m1, 3), skymap: on(m2, 4) }); lots(own.petal, b.mesh, MESH, parts_);
          // the mean of all the looks so far
          gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / (b.n + 1)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.bindFramebuffer(gl.FRAMEBUFFER, atlas.f); gl.viewport(tile % TILES * TILE, (tile / TILES | 0) * TILE, TILE, TILE); gl.useProgram(own.copy.p); vary(own.copy.u, { from: on(one, 0) }); gl.bindBuffer(gl.ARRAY_BUFFER, quad); const at = gl.getAttribLocation(own.copy.p, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); gl.enable(gl.SCISSOR_TEST); gl.scissor(tile % TILES * TILE, (tile / TILES | 0) * TILE, TILE, TILE); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.disableVertexAttribArray(at); gl.disable(gl.BLEND);
        }
        if (b.n < PASSES + 8) busy = true;
      });
      if (!busy) { bench.forEach(drop); bench = null; }
    }
    function paint() {
      const { box, dabs, set = {} } = laid.paint, tall = 900, w = round(tall * (box[2] - box[0])), h = round(tall * (box[3] - box[1])), LOT = 8000; wet = false;
      if (!painted || painted.w !== w || painted.h !== h) { if (painted) drop(painted); painted = cloth(w, h); }
      flat(own.back, painted, { T: 0, asp: laid.asp, hdr, box_: box, lay: laid.lay, ...laid.set, ...set }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(own.dab.p); vary(own.dab.u, { box_: box, hdr });
      for (let from = 0; from < dabs.length; from += LOT) {      // so many at a time: a list of triangles can only name 65536 corners
        const n = min(LOT, dabs.length - from), v = new Float32Array(n * 48), ix = new Uint16Array(n * 6), b = { v: gl.createBuffer(), i: gl.createBuffer(), n: ix.length };
        for (let i = 0; i < n; i++) { const [x, y, long_, wide, an, much, soft, kind, r, g, l] = dabs[from + i], o = i * 4; for (let j = 0; j < 4; j++) v.set([j % 2 * 2 - 1, j > 1 ? 1 : -1, long_, wide, x, y, min(.999, much), an, r, g, l, kind + min(.95, soft)], (o + j) * 12); ix.set([o, o + 1, o + 2, o + 1, o + 3, o + 2], i * 6); }
        gl.bindBuffer(gl.ARRAY_BUFFER, b.v); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); lots(own.dab, b, 12, ['a', 'b', 'c']); lose(b);
      }
      gl.disable(gl.BLEND); laid.paint.dabs = [];
    }
    const LEVELS = 7;
    function draw(s) {
      if (!all.every(program.ready)) return; const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, less = min(1, sqrt(SEEN / (W * H))), w = round(W * less), h = round(H * less); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);      // the lens is soft: with more points than SEEN nobody would see the difference
      if (wet && laid.paint) paint();
      if (busy || s.young) look(s);
      if (!sheets || sheets.w !== w || sheets.h !== h) { if (sheets) [sheets.full, sheets.out, ...sheets.down, ...sheets.up, ...sheets.ray].forEach(drop); const a = i => Math.max(2, Math.ceil(w / 2 ** (i + 1))), b = i => Math.max(2, Math.ceil(h / 2 ** (i + 1))), row = Array.from({ length: LEVELS }, (_, i) => i); sheets = { w, h, full: cloth(w, h), out: cloth(W, H, gl.UNSIGNED_BYTE), down: row.map(i => cloth(a(i), b(i))), up: row.slice(1).map(i => cloth(a(i - 1), b(i - 1))), ray: [0, 1, 2].map(() => cloth(a(0), b(0))) }; }
      const { full, out, down, up, ray } = sheets, what = { T: s.T, asp: s.asp, hdr, lay: laid.lay, rings: s.rings || [0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1], size: [w, h], spot_: s.lamp && s.lamp[0] ? [...s.lamp, 1] : [0, 0, 0], open: s.open == null ? 1 : s.open, spring: s.spring, pace: s.pace, nest: s.nest, young: s.young || 0, dawn: laid.dawn, night: s.night || 0 };
      flat(own.water, full, { ...what, ...laid.set, ...(painted ? { wood_: on(painted, 5), box_: laid.paint.box } : {}) });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(own.sprite.p); vary(own.sprite.u, { ...what, ...(spec.torn ? laid.set : {}), mist: laid.mist, atlas: on(atlas, 3) }); lots(own.sprite, floats, 20, ['a', 'b', 'c', 'd', 'way_']);
      gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(own.glint.p); vary(own.glint.u, { ...what, ...(spec.rise ? laid.set : {}) }); lots(own.glint, sparks, 16, ['a', 'b', 'c', 'd']); gl.disable(gl.BLEND);
      down.forEach((d, i) => { const f = i ? down[i - 1] : full; flat(own.down, d, { from: on(f, 0), px: [1 / f.w, 1 / f.h], first: i ? 0 : 1, hdr }); });
      const g = laid.glow, w_ = i => g[i] || [0, 0, 0]; for (let i = LEVELS - 2; i >= 0; i--) { const f = i === LEVELS - 2 ? down[LEVELS - 1] : up[i + 1]; flat(own.up, up[i], { from: on(f, 0), same: on(down[i], 3), px: [1 / f.w, 1 / f.h], much: w_(i), rest: i === LEVELS - 2 ? w_(LEVELS - 1) : [1, 1, 1] }); }
      // two lines of rays, each on its own sheet; the third sheet is only for passing
      const [r1, r2, r3] = ray; if (laid.develop[3]) laid.rays.forEach(([an, fall, over, tone = [1, 1, 1]], k) => { const to = k ? r2 : r1; let from = down[0]; for (let i = 0; i < 4; i++) { const step = 4 ** i * .72, into_ = i % 2 ? to : r3; flat(own.ray, into_, { from: on(from, 0), way: [cos(an) * step / r1.w, -sin(an) * step / r1.h], fall: tone.map(t => pow(fall * t, 4 ** i * .72)), over_: i ? 0 : over, hdr }); from = into_; } });
      flat(own.print, out, { ...what, full: on(full, 0), soft: on(down[0], 3), glow: on(up[0], 4), ray1: on(r1, 5), ray2: on(laid.rays[1] ? r2 : r1, 6), develop: laid.develop, shade: laid.shade, rich: laid.rich || 1 });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, out.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, down[1].t);
    }
    return { plant, draw, more: () => ({ lay: laid.lay, turn: [1, 0, 0, 0] }), awake: () => all.every(q => program.ready(q) || q.dead) && shaped() };
  }
  // the page shows the print as it is
  const PRINTED = 'floor_ = 0.; starry = 0.; grain = 0.; dust = 0.; v = 0.; over = vec4(texture2D(flora, vec2(p.x / asp, 1. - p.y)).rgb, 1.); open_ = 0.;';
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
  // ---- a wild garden at night, just after the rain ----
  // Three things: the mist, with a shaft of cold light coming down into it; the tangle, thousands of blades, leaves and threads hung with drops; and the peonies.
  // A peony is not a rosette of petals: it is a heap of small ruffles, each with a torn edge that burns in the light and a foot that is lost in the shade of the next. So it is painted ruffle by ruffle, those behind first.
  // Coordinates are points of the picture, 735x490. The light is written as it is going to be seen: 0 black, 1 white, over 1 burnt.
  const RAG = { snow: [.94, .94, 1], ice: [.82, .85, 1], lav: [.8, .73, 1], peri: [.62, .64, 1], pale: [.97, .8, 1], orchid: [.87, .6, .99], mag: [.86, .46, .82], rose: [1, .72, .86], coral: [1, .56, .74], shade: [.86, .58, .98], grey: [.86, .78, .98], violet: [.62, .5, 1], deep: [.62, .42, .92], purple: [.78, .52, 1], red: [.88, .36, .64], wine: [.82, .46, .6], teal: [.6, .82, .96], gold: [1, .9, .7], salmon: [1, .76, .78], blush: [1, .82, .9], night: [.56, .48, .9] };
  const PEONY = (seed, [cx, cy, R], draw, dim = 1, lamps = null, soft = 1) => {
    const m = mould(), [rnd, near, bell] = dice(seed), X = x => (x - cx) / R, Y = y => (cy - y) / R, { sin, cos, exp } = Math, lamp = (x, y) => lamps ? lamps.reduce((t, [a, b, c, d, g]) => t + g * exp(-(((x - a) / c) ** 2) - ((y - b) / d) ** 2), lamps.base) : 1; let z = 0;
    // one ruffle, from its foot to its tip. w: half its width there; t0, t1: its light at the foot and at the tip; torn: how ragged its edge is; bow: how far it bends to a side; lip: how much its edge burns; foot: how wide it begins; thin: how much shows through it
    const ruff = (x0, y0, x1, y1, w, t0, t1, hue, o = {}) => {
      const luck = rnd(), dx = x1 - x0, dy = y1 - y0, l = hypot(dx, dy) || 1, ex = dx / l, ey = dy / l, torn = (o.torn == null ? .3 : o.torn) * (soft ? 1 : .72), a = near(0, 9), b = near(0, 9), f1 = near(2.2, 3.6), f2 = near(5.5, 8.5), bow = (o.bow == null ? near(-.12, .12) : o.bow) * l, foot = o.foot == null ? .4 : o.foot, lip = (o.lip == null ? .22 : o.lip) * (soft ? .45 : 1), tone = RAG[hue] || hue, vary_ = near(.94, 1.06); z += .0028; const z_ = z;
      const edge = u => 1 - .3 * u * u + torn * (.6 * abs(sin(u * f1 + a)) + .5 * abs(sin(u * f2 + b)) - .84);
      // laid down here and not with `sheet`: that one looks at every point five times to know how it is turned, and this cloth is painted, not lit
      const nu = o.nu || 14, nv = o.nv || 6, first = m.v.length / MESH, kind_ = 11 + soft + (o.thin || 0), at = (u, s) => { const e = edge(u), wide_ = w * (foot + (1 - foot) * pow(s, .75)) * (1 + .1 * sin(u * 7 + a) * s), k = l * s * (1 + (e - 1) * s * s), side = u * wide_ + bow * s * s + .07 * w * s * sin(s * 7 + u * 5 + b); const px_ = x0 + ex * k - ey * side, py_ = y0 + ey * k + ex * side; return [X(px_), Y(py_), z_, .82 * dim * vary_ * lamp(px_, py_) * (t0 + (t1 - t0) * pow(s, o.late || 1) + lip * pow(s, 7) * (.35 + .9 * abs(sin(u * f1 * 1.3 + b))) * min(1, t1 * 1.3))]; };
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, s = j / nv, p = at(u, s); m.v.push(p[0], p[1], p[2], u, tone[0], tone[1], tone[2], s, 0, luck, kind_, p[3], 0, 0, 0, 0, 0, 0, 0, 0); if (i < nu && j < nv) { const q = first + j * (nu + 1) + i; m.ix.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); } }
    };
    // many of them: where their feet are (middle, half width, half height), how many, how long, how wide, which way they point (degrees, 0 right, 90 down) and how much that varies, their light and how much that varies
    const crowd = (x, y, rx, ry, n, long_, w, way, wild, t0, t1, dt, hues, o = {}) => Array.from({ length: Math.ceil(n * (o.many || .72)) }, () => { const a = near(0, TAU), r = sqrt(rnd()); return [x + r * rx * cos(a), y + r * ry * sin(a), near(-4, 4)]; }).sort((p, q) => p[1] + p[2] - q[1] - q[2]).forEach(([X_, Y_]) => { const an = (way + wild * bell() * 1.9 + (o.fan || 0) * (X_ - x) / rx) * PI / 180, l = long_ * (.5 + 1.1 * rnd() ** 1.6), k = 1 + dt * bell() * 1.4; ruff(X_, Y_, X_ + l * cos(an), Y_ + l * sin(an), w * (o.broad || 1.5) * near(.7, 1.3), t0 * k, t1 * k, hues[rnd() * hues.length | 0], { nu: 9, nv: 5, ...o }); });
    draw({ ruff, crowd, near, rnd, bell }); return m;
  };

  // name: the middle and half the size of its tile, how much it is out of focus, and how it is painted
  const PEONIES = {
    pink: [[409, 233, 64], 0, ({ ruff, crowd }) => {
      // the large petals on the far side, thin, and deep in colour
       ruff(446, 226, 464, 211, 7, .36, .42, 'mag', { torn: .12 }); ruff(447, 229, 465, 217, 5, .4, .62, 'mag', { lip: .4 });
      ruff(452, 212, 455, 198, 4, .7, 1.1, 'pale'); ruff(455, 211, 463, 199, 4.4, .7, 1.12, 'pale'); ruff(444, 233, 469, 233, 8, .42, .66, 'rose', { torn: .12, lip: .3, foot: .7 }); ruff(446, 238, 463, 240, 5, .4, .55, 'mag', { torn: .1 });
      ruff(404, 240, 404, 206, 24, .5, .6, 'orchid', { foot: .7, nu: 18 }); ruff(430, 240, 434, 208, 20, .46, .56, 'orchid', { foot: .7, nu: 18 }); ruff(388, 244, 374, 226, 14, .5, .6, 'rose', { foot: .7 });
      // the crest, which takes the light
      ruff(408, 226, 393, 199, 8, .6, 1., 'pale'); ruff(418, 230, 412, 186, 11, .74, 1.1, 'pale', { torn: .24, foot: .6 }); ruff(424, 230, 426, 191, 10, .84, 1.24, 'snow', { torn: .22, foot: .6 }); ruff(445, 224, 442, 183, 13, .5, .7, 'mag', { torn: .1, lip: .16, foot: .8, nu: 18, nv: 10 }); ruff(455, 212, 450, 187, 2.2, .7, .95, 'pale', { bow: -.22, torn: .2 }); ruff(414, 230, 405, 197, 8, .72, 1.12, 'pale', { torn: .36 }); ruff(430, 230, 433, 206, 7, .7, 1.05, 'pale'); ruff(420, 228, 419, 196, 6, .7, .98, 'orchid');
      crowd(411, 214, 22, 9, 24, 14, 6, -100, 30, .72, .98, .1, ['pale', 'orchid', 'snow'], { fan: 24 }); crowd(392, 219, 15, 8, 18, 13, 5.6, -125, 26, .7, .96, .1, ['pale', 'pale', 'orchid']); ruff(386, 226, 368, 219, 6, .6, .92, 'pale'); ruff(384, 230, 371, 224, 5, .62, .95, 'blush');
      // the dark underneath: broad smooth petals that the light only goes through
      ruff(414, 236, 448, 258, 19, .5, .38, 'shade', { torn: .08, lip: .05, foot: .8, nu: 18 }); ruff(410, 238, 437, 272, 18, .42, .24, 'shade', { torn: .08, lip: 0, foot: .8 }); ruff(405, 240, 412, 280, 19, .38, .2, 'shade', { torn: .08, lip: 0, foot: .8 }); ruff(396, 242, 391, 280, 16, .36, .22, 'deep', { torn: .06, lip: .05, foot: .7 }); ruff(384, 244, 365, 274, 14, .4, .24, 'mag', { torn: .08, lip: .04, foot: .7 }); ruff(376, 246, 353, 264, 9, .42, .28, 'mag', { torn: .1, lip: .04 });
      // on the left it is still coral
      ruff(384, 236, 372, 221, 8, .6, .86, 'coral', { lip: .4 }); ruff(384, 238, 360, 231, 8, .62, .84, 'coral', { lip: .3 }); ruff(382, 242, 354, 239, 7.5, .6, .86, 'coral', { lip: .4 }); ruff(382, 246, 352, 248, 7, .56, .84, 'coral', { lip: .5, torn: .4 }); ruff(376, 244, 356, 242, 5, .6, .8, 'rose', { lip: .5 }); ruff(368, 246, 353, 256, 4, .6, .95, 'pale', { torn: .4 }); crowd(368, 238, 10, 7, 12, 9, 3.2, 190, 24, .55, .8, .12, ['coral', 'rose', 'coral'], { lip: .4 });
      // the middle: lavender ruffles, one over another
      crowd(424, 226, 25, 10, 34, 13, 5.4, -80, 44, .66, .86, .1, ['lav', 'orchid', 'pale', 'orchid'], { fan: 50, lip: .2 }); crowd(395, 233, 17, 9, 24, 13, 5.4, -120, 34, .7, .88, .1, ['orchid', 'lav', 'pale'], { lip: .2 }); crowd(441, 226, 9, 9, 12, 10, 4, -30, 60, .62, .9, .12, ['lav', 'pale', 'orchid'], { lip: .3 });
      ruff(414, 234, 419, 227, 3, .7, 1.05, 'snow'); ruff(434, 240, 436, 230, 4, .8, 1.15, 'snow', { torn: .5 }); ruff(414, 238, 424, 232, 3, .6, .98, 'pale', { bow: .3 });
      // and the burnt ruffle that turns down in front
      crowd(392, 239, 13, 5, 24, 10, 3.6, 110, 34, .74, 1.02, .12, ['pale', 'snow', 'pale'], { fan: -40, lip: .4 }); crowd(396, 243, 9, 3, 12, 8, 3, 100, 36, .9, 1.2, .1, ['snow', 'pale'], { fan: -40 }); ruff(398, 246, 409, 252, 3, .8, .95, 'rose'); ruff(380, 250, 377, 262, 1.3, .7, .9, 'coral', { torn: .1 }); ruff(377, 261, 373, 273, 1.6, .7, .9, 'coral', { torn: .1, bow: .1 });
    }],
    white: [[496, 268, 54], 0, ({ ruff, crowd }) => {
      // skirts behind and below: thin, pleated, going out into the dark
      ruff(480, 262, 449, 268, 14, .56, .4, 'grey', { torn: .16, lip: .04, foot: .6 }); ruff(484, 264, 455, 291, 16, .56, .3, 'grey', { torn: .12, lip: .03, foot: .5 }); ruff(488, 266, 472, 306, 16, .52, .22, 'grey', { torn: .12, lip: .02, foot: .5 }); ruff(494, 268, 490, 312, 13, .46, .2, 'lav', { torn: .12, lip: .02, foot: .6 });
      ruff(472, 256, 451, 251, 6, .8, .98, 'ice'); ruff(470, 260, 447, 259, 6, .62, .7, 'grey'); ruff(524, 280, 541, 284, 7, .3, .5, 'peri', { lip: .5 }); ruff(526, 276, 542, 278, 4.5, .4, .72, 'ice', { lip: .5 }); ruff(528, 274, 538, 274, 3, .5, .8, 'ice'); ruff(524, 270, 531, 264, 3, .5, .8, 'ice', { torn: .5 });
      // the crown: its torn edge stands against the night
      for (const [x, y, w, t, h] of [[467, 243, 5, .98, 'ice'], [471, 238, 5, 1.05, 'snow'], [477, 233, 5, 1.12, 'snow'], [482, 229, 5, 1.12, 'snow'], [486, 223, 4, 1.05, 'snow'], [491, 230, 5, 1.12, 'snow'], [496, 231, 4.5, 1.02, 'snow'], [501, 228, 5, 1.05, 'ice'], [505, 233, 5, .98, 'snow'], [510, 238, 5, 1., 'ice'], [515, 241, 5, 1., 'snow'], [523, 240, 5, .98, 'ice'], [528, 247, 5, 1.05, 'snow'], [526, 254, 4, 1., 'snow'], [527, 262, 4, .92, 'ice']]) { const l = .52; ruff(x + (494 - x) * l, y + (262 - y) * l, x, y, w * 1.25, t * .8, t, h, { torn: .5 }); }
      crowd(478, 247, 13, 9, 30, 13, 5.6, -110, 40, .94, 1.14, .07, ['snow', 'snow', 'pale'], { fan: 30 }); crowd(500, 244, 12, 6, 18, 12, 5.4, -80, 40, .84, 1.02, .08, ['snow', 'ice'], { fan: 30 }); ruff(500, 264, 516, 240, 18, .8, .84, 'ice', { torn: .14, lip: .06, foot: .8, nu: 18 }); crowd(511, 252, 13, 10, 28, 13, 5.4, -30, 50, .78, .95, .08, ['lav', 'ice', 'ice'], { fan: 20, lip: .26 }); crowd(476, 256, 11, 8, 24, 12, 5.4, -150, 46, .96, 1.16, .07, ['snow', 'snow', 'ice']);
      for (const [x0, y0, x1, y1] of [[512, 258, 526, 254], [510, 262, 522, 258], [508, 252, 515, 246]]) ruff(x0, y0, x1, y1, 2.6, .8, 1.1, 'snow');
      crowd(494, 257, 20, 5, 24, 12, 5., 160, 60, .86, 1.04, .08, ['snow', 'ice', 'lav'], { fan: -60 });
      // the ruffles that fall forward on the left, pleated like cloth
      for (const [x0, y0, x1, y1, w, t0, t1, h] of [[490, 264, 459, 277, 9, .94, .8, 'ice'], [492, 265, 461, 286, 9, .92, .72, 'lav'], [494, 266, 469, 293, 9, .88, .62, 'lav'], [496, 267, 480, 293, 8, .86, .6, 'lav'], [494, 266, 466, 274, 6, .95, .95, 'snow'], [496, 267, 474, 283, 5, .9, .8, 'ice'], [500, 268, 492, 287, 7, .74, .5, 'lav']]) ruff(x0, y0, x1, y1, w, t0, t1, h, { torn: .22, lip: .18 }); ruff(486, 280, 492, 284, 2.4, .8, 1.02, 'snow');
      // the one large petal below, burnt on one side and blue on the other
      ruff(514, 266, 525, 302, 15, .84, .62, 'peri', { torn: .12, lip: .06, foot: .7, nu: 18 }); ruff(508, 266, 505, 299, 9, .98, .92, 'ice', { torn: .16, lip: .3, foot: .7 }); ruff(512, 267, 516, 291, 9, 1.12, .84, 'snow', { torn: .2, lip: .1, foot: .8 }); ruff(516, 272, 526, 284, 4, .9, 1., 'ice'); ruff(509, 289, 506, 300, 3, .8, 1.02, 'ice');
      crowd(492, 265, 20, 3.4, 26, 7, 3.4, 90, 50, .92, 1.16, .1, ['snow', 'snow', 'ice'], { fan: -40 }); crowd(510, 266, 9, 3, 10, 7, 3, 60, 50, .8, 1.05, .1, ['snow', 'ice']);
      // a few shreds that hang under it
      ruff(484, 304, 484, 313, 3.4, .7, .98, 'ice', { torn: .5 }); ruff(486, 306, 489, 316, 1.6, .5, .8, 'ice'); ruff(482, 316, 480, 322, 1., .3, .6, 'grey');
    }],
    star: [[158, 67, 46], 0, ({ ruff, crowd, near }) => {
      // the first to take the light: all of it burnt, but where one ruffle shades another
      ruff(158, 82, 158, 48, 26, .74, .84, 'lav', { foot: .7, nu: 18 }); ruff(156, 62, 160, 92, 14, .74, .66, 'pale', { foot: .8 });
      ruff(158, 70, 134, 92, 14, .84, .6, 'orchid', { torn: .16, lip: .05, foot: .7 }); ruff(160, 72, 158, 100, 13, .84, .62, 'orchid', { torn: .16, lip: .05, foot: .7 }); ruff(154, 70, 126, 76, 9, .8, .62, 'pale', { torn: .2, lip: .1, foot: .6 }); ruff(160, 66, 189, 80, 12, .9, .8, 'lav', { torn: .16, lip: .08, foot: .8 }); ruff(166, 82, 178, 102, 8, .7, .56, 'lav', { torn: .2 });
      for (const [x, y, w] of [[122, 66, 3.4], [127, 60, 4], [130, 54, 4.4], [137, 49, 5], [146, 48, 5], [152, 41, 4.4], [156, 39, 3.6], [161, 42, 4], [167, 44, 5], [173, 44, 5], [178, 50, 4.4], [186, 55, 4], [192, 60, 3.4], [189, 65, 3.4], [186, 70, 4], [180, 66, 5]]) { const l = .5; ruff(x + (157 - x) * l, y + (66 - y) * l, x, y, w * 1.35, 1.05, 1.16, 'snow', { torn: .6 }); }
      crowd(149, 63, 15, 7, 34, 9, 4, -140, 60, .98, 1.22, .08, ['snow', 'snow', 'ice']); crowd(169, 61, 11, 8, 32, 9, 4, -50, 70, 1., 1.25, .08, ['snow', 'snow', 'ice']); crowd(163, 69, 8, 4, 12, 9, 4, 120, 90, .9, 1.04, .08, ['snow', 'lav', 'ice']); crowd(144, 68, 14, 5, 20, 10, 4, 170, 50, .84, 1.1, .12, ['snow', 'pale', 'lav']);
      ruff(152, 68, 147, 80, 6, .9, 1.1, 'snow', { torn: .5 }); ruff(157, 70, 156, 80, 5, .8, .7, 'orchid'); ruff(140, 76, 143, 82, 2.4, .6, .8, 'pale', { bow: .3 }); ruff(137, 74, 134, 80, 2.4, .6, .85, 'pale'); ruff(135, 80, 125, 83, 3, .8, 1.12, 'snow', { torn: .5 }); ruff(155, 82, 146, 93, 2., .8, 1.12, 'snow', { bow: .2 });
      // the petal that hangs, as bright as the rest
      ruff(166, 74, 168, 103, 6, 1.12, 1.16, 'snow', { torn: .6 }); ruff(168, 74, 177, 96, 9, 1.15, 1.1, 'snow', { torn: .5, foot: .6 }); ruff(172, 76, 187, 95, 4, 1.05, 1.1, 'snow', { torn: .4 }); ruff(164, 76, 163, 92, 4.4, 1.05, 1.1, 'snow', { torn: .4 }); ruff(178, 90, 182, 99, 2, .8, 1., 'ice');
      // threads that have come loose, each with its drop
      for (const [x0, y0, x1, y1, w] of [[161, 36, 168, 31, .9], [165, 36, 170, 33, .7], [158, 40, 174, 38, .8], [172, 38, 184, 40, .9], [176, 37, 183, 37, .8], [178, 41, 182, 46, 1.3], [182, 40, 190, 42, .8], [189, 42, 194, 45, 1], [185, 44, 190, 49, 1.3], [192, 52, 199, 49, 1.1], [185, 76, 191, 80, 1.5], [174, 39, 179, 44, .8]]) ruff(x0, y0, x1, y1, w, .8, 1.1, 'snow', { torn: .4, foot: .7, nu: 5, nv: 5 });
    }],
    blue: [[569, 357, 60], 0, ({ ruff, crowd }) => {
      // lit from behind: only its rim, and the dome under it as dark as the night
      ruff(552, 350, 545, 318, 7, .3, .42, 'peri', { torn: .14, lip: .12, foot: .7 }); ruff(556, 348, 552, 325, 6, .3, .5, 'peri', { torn: .2 }); ruff(545, 352, 531, 344, 9, .24, .34, 'violet', { torn: .2 });
      ruff(566, 350, 560, 398, 34, .3, .06, 'night', { torn: .06, lip: 0, foot: .9, nu: 18, nv: 10 }); ruff(574, 352, 588, 396, 26, .26, .06, 'night', { torn: .06, lip: 0, foot: .8, nu: 18, nv: 10 }); ruff(548, 356, 536, 388, 17, .3, .1, 'night', { torn: .08, lip: 0, foot: .8 }); ruff(592, 360, 604, 384, 12, .26, .1, 'night', { torn: .1, lip: 0 });
      for (const [x, y, w, t, h] of [[553, 328, 4, .66, 'peri'], [558, 329, 4.4, .8, 'peri'], [563, 332, 5, .86, 'ice'], [570, 331, 5, .84, 'peri'], [576, 334, 4.4, .78, 'peri'], [581, 337, 4, .74, 'peri'], [587, 333, 3.6, .8, 'ice'], [590, 341, 4.4, .74, 'peri'], [597, 347, 4.6, .84, 'ice'], [604, 348, 5, .86, 'ice'], [609, 354, 4.4, .8, 'ice'], [611, 362, 3.6, .6, 'peri']]) ruff(x + (566 - x) * .36, y + (358 - y) * .44, x, y, w * 1.2, .5, t, h, { torn: .55, lip: .24 });
      crowd(572, 342, 15, 5, 64, 9, 2., -80, 44, .5, .84, .18, ['peri', 'violet', 'peri', 'peri'], { fan: 40, many: 1, broad: 1.1 }); crowd(593, 351, 9, 5, 34, 8, 1.9, -40, 44, .5, .84, .18, ['peri', 'violet', 'ice'], { fan: 30, many: 1, broad: 1.1 }); crowd(562, 347, 12, 3, 12, 7, 2.8, -100, 40, .4, .62, .18, ['peri', 'violet']);
      ruff(558, 352, 541, 341, 4.4, .66, .86, 'lav', { torn: .4 }); ruff(556, 353, 543, 347, 4, .6, .84, 'ice', { torn: .4 }); ruff(550, 356, 541, 354, 2.4, .6, .8, 'lav'); ruff(560, 350, 568, 345, 2.4, .5, .72, 'peri', { bow: .2 });
      crowd(527, 362, 4.6, 9, 44, 7, 1.7, 200, 60, .5, .84, .2, ['peri', 'peri', 'violet'], { many: 1, broad: 1.1 }); ruff(528, 372, 527, 383, 3, .6, .62, 'peri'); ruff(528, 366, 520, 367, 3, .6, .86, 'ice', { torn: .5 });
      crowd(597, 363, 6, 5, 10, 6, 2., -60, 90, .3, .66, .24, ['ice', 'peri']); ruff(601, 370, 605, 367, 2, .6, .86, 'ice'); ruff(600, 372, 619, 383, 3.4, .2, .42, 'peri', { torn: .3 });
    }],
    violet: [[380, 428, 46], .008, ({ ruff, crowd }) => {
      // thin florets that go out from a dark red heart
      crowd(384, 442, 26, 8, 16, 14, 7, 80, 40, .16, .1, .2, ['deep', 'purple'], { lip: 0, torn: .1 }); crowd(368, 424, 16, 7, 24, 9, 3, 200, 70, .3, .36, .2, ['wine', 'purple', 'red']); crowd(384, 420, 8, 5, 12, 8, 2, 40, 90, .3, .4, .2, ['gold', 'wine']);
      const petal = (x0, y0, x1, y1, w, t, h = 'violet') => { for (const [a, b, c] of [[-1.7, .82, .8], [1.8, .9, .72], [0, 1, 1]]) { const l = hypot(x1 - x0, y1 - y0), ex = -(y1 - y0) / l * a * w / 3, ey = (x1 - x0) / l * a * w / 3; ruff(x0 + ex * .3, y0 + ey * .3, x0 + (x1 - x0) * b + ex * 1.5, y0 + (y1 - y0) * b + ey * 1.5, w * .52, t * .6 * c, t * c, h, { torn: .14, foot: .3, lip: .3, nu: 6, nv: 8 }); } };
      for (const [x0, y0, x1, y1, w, t, h] of [[378, 418, 376, 402, 4, .74, 'purple'], [378, 417, 382, 404, 3, .68], [376, 416, 372, 406, 3, .66, 'purple'], [366, 420, 370, 415, 2, .82, 'lav'], [364, 422, 350, 413, 3, .42, 'purple'], [362, 424, 346, 420, 3, .5, 'purple'], [358, 418, 361, 411, 2.4, .4, 'purple'], [360, 430, 343, 436, 4, .6], [354, 428, 340, 430, 3, .5], [364, 430, 348, 435, 2.6, .8, 'lav'], [368, 432, 358, 438, 3, .6], [368, 426, 356, 426, 2, .5, 'purple'],
        [386, 420, 397, 415, 2.4, .72], [386, 423, 398, 424, 3, .74, 'lav'], [390, 420, 406, 417, 3.4, .74], [394, 424, 410, 423, 3, .7], [396, 420, 415, 421, 2.2, .52], [390, 426, 404, 429, 3.4, .78], [388, 428, 398, 436, 4, .8, 'lav'], [394, 428, 408, 427, 2.4, .72], [398, 432, 412, 427, 2, .5], [400, 432, 420, 435, 2.2, .66], [402, 436, 419, 438, 1.8, .56], [384, 430, 386, 440, 3, .84, 'lav'], [386, 434, 389, 445, 3, .82], [382, 430, 390, 436, 2.4, .76], [374, 426, 366, 430, 2.4, .5, 'purple'], [376, 424, 372, 432, 2.4, .5, 'purple'], [402, 420, 408, 413, 2, .5], [396, 438, 402, 446, 2, .3], [408, 440, 422, 442, 2.4, .26]]) petal(x0, y0, x1, y1, w, t, h);
      ruff(372, 442, 378, 451, 1.4, .3, .62, 'blush'); ruff(378, 446, 383, 453, .8, .2, .4, 'gold');
      // and a bud beside it
      ruff(340, 450, 336, 439, 4.4, .3, .5, 'mag', { torn: .06, foot: .8 }); ruff(330, 452, 335, 440, 5.6, .5, .74, 'ice', { torn: .1, foot: .8, lip: .1 }); ruff(334, 452, 338, 441, 2.2, .44, .66, 'grey', { torn: .1 });
    }],
    salmon: [[250, 206, 62], .006, ({ ruff, crowd }) => {
      crowd(262, 222, 14, 6, 10, 14, 7, 90, 40, .48, .42, .14, ['salmon', 'wine'], { torn: .12, lip: .04 });
      ruff(266, 208, 266, 182, 12, .56, .7, 'rose', { torn: .16, foot: .5, lip: .12, nu: 18, nv: 10 }); ruff(270, 208, 275, 192, 5, .5, .66, 'rose', { lip: .24 }); ruff(262, 206, 260, 188, 3, .62, .78, 'orchid', { torn: .2 });
      ruff(246, 204, 228, 184, 7, .66, .7, 'salmon', { lip: .2 }); ruff(250, 204, 242, 188, 6, .6, .7, 'rose'); ruff(244, 208, 219, 204, 10, .84, .96, 'blush', { torn: .3, foot: .5 }); ruff(242, 206, 226, 194, 7, .86, 1., 'pale', { torn: .3 }); ruff(240, 210, 224, 212, 5, .74, .8, 'lav', { torn: .3 });
      crowd(217, 184, 9, 7, 24, 8, 3.2, -90, 90, .56, .84, .16, ['rose', 'blush', 'pale', 'rose']); crowd(222, 189, 6, 4, 8, 6, 1.6, 40, 60, .7, .9, .12, ['gold', 'blush']); crowd(203, 183, 4, 6, 8, 6, 2.6, 200, 60, .4, .6, .2, ['rose', 'coral']);
      crowd(258, 210, 16, 6, 44, 12, 2., 170, 60, .7, .92, .12, ['salmon', 'blush', 'pale', 'rose'], { many: 1, broad: 1.2 }); crowd(248, 212, 10, 5, 14, 10, 2.8, 150, 50, .9, 1.08, .1, ['pale', 'gold', 'blush']);
      for (const [x0, y0, x1, y1, w] of [[254, 204, 246, 196, 1.2], [256, 206, 252, 193, 1.1], [258, 208, 250, 202, 1.2], [250, 208, 244, 202, 1]]) ruff(x0, y0, x1, y1, w, .8, .98, 'gold', { torn: .1 });
      crowd(270, 216, 9, 6, 16, 9, 3., 40, 70, .6, .82, .14, ['rose', 'blush', 'salmon']); crowd(288, 209, 8, 6, 34, 9, 2, -10, 60, .74, .98, .12, ['blush', 'pale', 'rose'], { many: 1, broad: 1.2 }); crowd(285, 224, 9, 6, 26, 8, 2., 60, 60, .74, 1.02, .12, ['pale', 'gold', 'blush']); crowd(297, 212, 4, 5, 8, 6, 2.6, -10, 60, .8, 1., .1, ['pale', 'blush']);
      // what has already come loose from it
      crowd(240, 160, 9, 7, 22, 7, 2.8, -90, 90, .52, .76, .16, ['orchid', 'rose', 'lav', 'pale']); crowd(252, 168, 6, 5, 9, 5, 2, 60, 90, .52, .7, .16, ['rose', 'gold']); crowd(197, 169, 3, 4, 5, 5, 2.4, -60, 90, .5, .64, .1, ['rose']);
      crowd(199, 203, 4, 7, 10, 7, 2., -90, 90, .48, .72, .16, ['rose', 'gold', 'blush']); crowd(212, 218, 6, 5, 12, 7, 2.4, 60, 90, .46, .68, .16, ['rose', 'mag', 'gold']);
    }],
    lilac: [[232, 106, 34], .05, ({ crowd }) => { crowd(233, 103, 17, 13, 70, 7, 3.6, -90, 90, .66, .92, .16, ['lav', 'pale', 'orchid', 'lav']); crowd(238, 98, 10, 7, 20, 6, 3.4, -90, 90, .9, 1.04, .1, ['pale', 'snow']); crowd(222, 118, 8, 5, 16, 6, 3, 120, 90, .56, .74, .14, ['lav', 'violet']); crowd(217, 95, 4, 3, 5, 4, 2, -90, 90, .6, .8, .1, ['ice']); }],
    high: [[391, 32, 31], .03, ({ crowd }) => { crowd(389, 26, 14, 10, 60, 6, 2.6, -90, 90, .42, .68, .2, ['violet', 'lav', 'peri', 'violet']); crowd(392, 22, 8, 6, 16, 6, 2.6, -90, 90, .6, .78, .14, ['lav', 'peri']); crowd(387, 43, 4, 6, 12, 6, 2, 100, 40, .4, .6, .16, ['violet', 'peri']); crowd(376, 38, 3, 3, 5, 4, 2, 90, 90, .6, .84, .12, ['ice', 'lav']); crowd(407, 28, 4, 4, 7, 5, 2, -20, 90, .3, .5, .16, ['violet']); crowd(413, 44, 1.6, 2, 3, 4, 2, 90, 90, .3, .46, .1, ['violet']); crowd(376, 50, 1.6, 2, 3, 4, 2, 90, 90, .36, .5, .1, ['violet']); }],
    dim: [[258, 60, 26], .08, ({ crowd }) => { crowd(256, 60, 10, 9, 30, 6, 3.4, -90, 90, .34, .54, .18, ['violet', 'peri', 'violet']); crowd(261, 48, 4, 4, 8, 5, 3, -90, 90, .4, .6, .14, ['peri', 'lav']); crowd(254, 74, 4, 5, 8, 6, 2.6, 90, 60, .32, .46, .14, ['peri', 'violet']); }],
    red: [[97, 39, 38], .03, ({ ruff, crowd }) => { ruff(100, 38, 80, 24, 5, .34, .5, 'wine', { torn: .1 }); ruff(98, 36, 90, 25, 5, .36, .52, 'wine', { torn: .12 }); ruff(92, 42, 70, 36, 6, .3, .4, 'red', { torn: .2 }); ruff(96, 42, 86, 31, 6, .36, .46, 'wine', { torn: .1 }); crowd(80, 36, 9, 7, 18, 8, 3.4, 190, 60, .24, .42, .24, ['red', 'mag', 'purple']); ruff(82, 40, 75, 32, 3, .4, .54, 'purple'); ruff(98, 40, 105, 47, 4, .5, .74, 'purple', { torn: .2 }); ruff(104, 40, 124, 54, 4.6, .46, .62, 'mag', { torn: .1 }); ruff(100, 46, 112, 54, 3, .36, .5, 'red'); ruff(100, 56, 109, 62, 2, .3, .5, 'violet'); ruff(104, 38, 108, 32, 2.4, .5, .74, 'lav'); }],
    wine: [[73, 153, 34], .04, ({ ruff, crowd }) => { ruff(92, 144, 52, 165, 5, .24, .36, 'red', { torn: .14 }); ruff(90, 142, 68, 154, 6, .26, .34, 'red', { torn: .14 }); crowd(80, 150, 13, 6, 16, 11, 4, 155, 30, .2, .32, .2, ['red', 'mag', 'wine']); ruff(80, 150, 73, 154, 2.4, .34, .46, 'purple'); ruff(94, 146, 96, 134, 4, .2, .27, 'red'); ruff(62, 166, 46, 166, 2.4, .24, .4, 'red'); }],
    fuzz: [[234, 338, 30], .012, ({ crowd }) => { crowd(232, 338, 17, 14, 90, 9, 3.4, -90, 100, .3, .44, .2, ['purple', 'deep'], { nu: 5, nv: 4, lip: 0 }); crowd(233, 338, 18, 15, 420, 5.5, .62, -90, 100, .4, .62, .3, ['purple', 'violet', 'purple', 'orchid'], { nu: 3, nv: 4, lip: .1, many: 1, broad: 1 }); crowd(244, 325, 6, 6, 50, 6, .6, -60, 60, .4, .6, .2, ['purple', 'orchid'], { nu: 3, nv: 4, many: 1, broad: 1 }); }],
    iris: [[351, 312, 30], .04, ({ crowd, ruff }) => { crowd(346, 312, 12, 8, 26, 8, 3.2, -120, 80, .36, .56, .2, ['peri', 'violet', 'violet']); crowd(355, 298, 8, 5, 14, 6, 2.6, -90, 90, .36, .6, .2, ['peri', 'violet']); crowd(365, 316, 6, 3, 8, 7, 2.6, 10, 40, .36, .54, .16, ['violet']); ruff(342, 322, 345, 334, 3, .4, .56, 'peri'); ruff(336, 328, 334, 318, 2.4, .34, .5, 'violet'); }],
    lace: [[613, 290, 32], .04, ({ crowd }) => { crowd(610, 290, 18, 13, 90, 6, 1.6, -90, 100, .24, .46, .3, ['violet', 'violet', 'purple'], { many: 1, broad: 1.2 }); crowd(622, 294, 7, 5, 14, 6, 2.2, 60, 60, .3, .48, .2, ['violet', 'peri']); crowd(639, 277, 2.6, 5, 6, 6, 2.6, -80, 40, .2, .3, .2, ['violet']); }],
    lace2: [[660, 319, 32], .02, ({ crowd }) => { crowd(662, 310, 12, 12, 90, 6, 1.4, -90, 100, .26, .5, .3, ['violet', 'deep', 'violet', 'peri']); crowd(658, 326, 13, 6, 26, 6, 1.8, 30, 60, .26, .48, .3, ['violet', 'deep']); crowd(644, 328, 5, 5, 10, 6, 2.2, 100, 60, .26, .44, .2, ['purple', 'violet']); crowd(656, 338, 1.4, 1.4, 3, 3, 1.6, 90, 90, .5, .66, .1, ['lav']); crowd(648, 344, 1.6, 4, 6, 4, 1.4, 90, 60, .4, .64, .2, ['lav']); }],
    moth: [[708, 290, 24], .03, ({ crowd, ruff }) => { crowd(711, 289, 11, 6, 26, 7, 2.6, -40, 60, .26, .44, .2, ['teal', 'grey', 'teal']); ruff(704, 288, 716, 286, 3.4, .4, .56, 'teal'); ruff(716, 288, 722, 283, 2.4, .36, .5, 'teal'); crowd(710, 298, 7, 3, 8, 5, 2, 60, 60, .18, .28, .2, ['shade', 'grey']); }],
    garnet: [[528, 428, 40], .012, ({ crowd, ruff }) => {
      crowd(534, 404, 5, 7, 18, 6, 2.2, -90, 60, .26, .42, .24, ['shade', 'grey', 'mag']); ruff(536, 428, 534, 408, 6, .3, .34, 'shade', { torn: .2 });
      ruff(530, 424, 528, 452, 17, .38, .18, 'wine', { torn: .08, lip: 0, foot: .8, nu: 16, nv: 8 }); ruff(536, 424, 548, 446, 12, .34, .14, 'wine', { torn: .1, lip: 0, foot: .7 }); ruff(520, 426, 514, 446, 9, .4, .22, 'wine', { torn: .14, lip: .04, foot: .7 });
      crowd(511, 434, 4, 8, 14, 6, 2.4, 190, 50, .4, .62, .2, ['blush', 'salmon', 'grey']); crowd(522, 434, 9, 6, 16, 6, 1.6, 200, 60, .36, .48, .2, ['salmon', 'wine']); ruff(530, 422, 514, 425, 4, .8, .84, 'lav', { torn: .3 }); ruff(528, 422, 521, 418, 3, .84, .98, 'pale', { torn: .4 }); ruff(518, 424, 506, 427, 3.4, .6, .78, 'lav', { torn: .3 }); ruff(520, 428, 514, 432, 2, .7, .84, 'blush');
      ruff(534, 442, 529, 449, 1.2, .3, .6, 'grey', { torn: .1 }); ruff(510, 442, 506, 446, 2, .4, .6, 'blush'); }],
    ash: [[570, 424, 34], .012, ({ crowd, ruff }) => {
      crowd(574, 438, 14, 5, 10, 11, 5, 80, 40, .12, .06, .2, ['shade'], { lip: 0, torn: .1 }); crowd(566, 412, 7, 6, 34, 9, 1.4, -100, 40, .44, .66, .2, ['grey', 'grey', 'lav'], { fan: 30, many: 1, broad: 1.2 }); crowd(550, 415, 6, 5, 14, 8, 2.8, 190, 60, .38, .54, .2, ['grey', 'grey', 'lav']); crowd(560, 424, 9, 8, 50, 8, 1.8, 120, 80, .5, .74, .18, ['lav', 'grey', 'lav'], { many: 1, broad: 1.2 }); crowd(565, 434, 6, 5, 14, 8, 2.6, 80, 40, .42, .6, .18, ['grey', 'blush']);
      ruff(576, 422, 582, 412, 5, .4, .6, 'teal', { torn: .3 }); ruff(580, 422, 590, 414, 4.4, .4, .6, 'teal', { torn: .3 }); ruff(574, 424, 588, 420, 4, .4, .5, 'grey'); ruff(572, 427, 584, 428, 1.2, .5, .78, 'pale', { torn: .1 }); ruff(588, 430, 596, 424, 1.6, .5, .7, 'teal', { torn: .2 }); ruff(584, 426, 586, 420, 1.6, .6, .8, 'teal'); ruff(556, 434, 546, 438, 1.4, .5, .68, 'pale', { bow: -.2 }); ruff(562, 432, 556, 436, 2.4, .6, .74, 'ice'); }],
    frost: [[612, 466, 34], .03, ({ crowd, ruff }) => { crowd(612, 446, 6, 4, 9, 7, 3.4, 0, 60, .22, .34, .2, ['teal']); crowd(608, 458, 4, 8, 12, 10, 2.4, -90, 24, .22, .36, .2, ['teal', 'grey']); ruff(606, 470, 614, 464, 6, .4, .56, 'teal', { torn: .3 }); ruff(614, 468, 634, 464, 4, .4, .5, 'grey', { torn: .3 }); crowd(612, 472, 8, 4, 12, 8, 2.6, 60, 60, .3, .5, .2, ['teal', 'ice']); crowd(622, 484, 13, 6, 26, 8, 2.8, 90, 60, .24, .42, .2, ['teal', 'grey']); crowd(592, 474, 5, 6, 10, 7, 3, 90, 90, .1, .18, .2, ['teal']); }],
    chip: [[499, 463, 16], .03, ({ crowd, ruff }) => { ruff(500, 464, 499, 450, 5, .6, .78, 'peri', { torn: .2, foot: .7 }); crowd(501, 467, 4, 4, 12, 5, 2, 60, 60, .4, .64, .2, ['lav', 'blush', 'peri']); ruff(505, 468, 505, 474, 1.4, .5, .66, 'pale'); }],
    bead: [[312, 380, 13], .02, ({ crowd, ruff }) => { crowd(312, 380, 6, 4, 18, 6, 2.4, 10, 80, .46, .74, .18, ['rose', 'blush', 'salmon']); ruff(310, 382, 318, 387, 2.4, .6, .84, 'blush'); }],
    buds: [[386, 170, 18], .09, ({ crowd }) => { crowd(378, 163, 5, 4, 14, 5, 2.8, -90, 90, .46, .66, .14, ['orchid', 'purple', 'pale']); crowd(393, 177, 4, 3, 10, 5, 2.6, -40, 90, .36, .54, .14, ['purple', 'orchid']); }],
    behind: [[366, 208, 30], .08, ({ crowd }) => { crowd(370, 203, 13, 9, 30, 8, 4, -90, 90, .26, .42, .2, ['purple', 'violet', 'deep']); crowd(352, 212, 8, 8, 14, 7, 3, -90, 90, .24, .38, .2, ['wine', 'mag', 'purple']); crowd(362, 216, 5, 3, 6, 6, 2.6, 20, 40, .36, .5, .12, ['lav', 'orchid']); }]
  };
  // where the light falls on each, in masses: middle, half width and height, how much more (or less) there. Without them the ruffles are all alike
  const lit_ = (base, ...list) => Object.assign(list, { base });
  const LAMPS = { pink: lit_(.92, [419, 199, 15, 12, .42], [393, 213, 15, 10, .26], [395, 247, 13, 7, .32], [458, 203, 8, 7, .3], [356, 244, 9, 12, .22], [434, 234, 5, 5, .3], [430, 228, 16, 6, -.08], [404, 220, 8, 6, -.1]), white: lit_(.84, [476, 248, 17, 20, .42], [494, 268, 22, 6, .26], [508, 283, 9, 13, .28], [526, 250, 6, 14, .22], [496, 232, 20, 8, .2], [510, 252, 13, 11, .1]), star: lit_(.98, [165, 56, 24, 16, .16], [170, 88, 9, 14, .2], [140, 80, 14, 11, -.12], [156, 82, 6, 10, -.08]), blue: lit_(.94, [568, 336, 14, 8, .2], [602, 352, 9, 7, .2], [548, 348, 10, 7, .2], [526, 362, 6, 10, .16], [580, 348, 12, 5, -.14]), salmon: lit_(.9, [250, 208, 20, 9, .24], [291, 212, 12, 10, .18], [224, 204, 10, 9, .16], [284, 229, 10, 6, .2]) };
  const PATCH = Object.keys(PEONIES), DIMMED = { star: .94, white: .94, pink: .95, lace: .72, lace2: .78, moth: .56, garnet: .76, ash: .88, frost: .66, wine: .84, red: .84, lilac: .84, iris: 1.2, fuzz: 1.16, violet: 1.12, blue: 1.06, high: 1.1, salmon: 1.06 };      // how much of its light each takes, as measured

  // ---- the tangle ----
  // Every blade, leaf and drop is a dab of its own colour, from far to near. `field` is how much light gets to each place: the shaft comes down from the top, left of the middle, and the ground is lost in the dark.
  // shade: how much of it is left at each point, which is little behind the cat   more: other tufts, for windows where the flowers stand apart from it
  const TANGLE = (shade = () => 1, more = []) => {
    const out = [], [rnd, near, bell] = dice(4417), P = 490, { exp } = Math, seen = v => -Math.log(1 - .985 * pow(min(max(v, 0), .996), 2.2)) / 1.12;
    const lump = (x, y, cx, cy, rx, ry) => exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2), field = (x, y) => min(1.15, .1 + .95 * lump(x, y, 235, 160, 130, 110) + .86 * lump(x, y, 262, 305, 140, 84) + .4 * lump(x, y, 110, 130, 100, 50) + .3 * lump(x, y, 120, 300, 70, 60) + .34 * lump(x, y, 400, 315, 80, 60) + .12 * lump(x, y, 250, 400, 120, 50));
    const TONE = { olive: [.6, .62, .5], green: [.42, .5, .44], grey: [.6, .65, .66], cold: [.68, .73, .8], gold: [.68, .58, .44], brown: [.38, .33, .29], pale: [.86, .86, .82], lime: [.6, .65, .46], pink: [.72, .58, .62], lilac: [.72, .69, .84], moss: [.3, .34, .26], white: [1, 1, 1] };
    const dab = (x, y, long_, wide, an, much, soft, kind, tone, lit) => { const c = TONE[tone] || tone, left_ = shade(x, y); if (left_ < .04) return; lit *= left_; out.push([x / P, y / P, long_ / P, wide / P, an, much, soft, kind, ...c.map(v => seen(v * lit))]); };
    // a blade goes from its foot to its tip, bending; it is lit where the light is, and shines a little here and there where it is wet
    const blade = (x0, y0, x1, y1, bow, w, tone, lit, o = {}) => { const l = hypot(x1 - x0, y1 - y0), n = Math.max(3, Math.ceil(l / 6)), nx = -(y1 - y0) / l, ny = (x1 - x0) / l, wet = o.wet || 0, at = t => [x0 + (x1 - x0) * t + nx * bow * l * 4 * t * (1 - t), y0 + (y1 - y0) * t + ny * bow * l * 4 * t * (1 - t)], ph = rnd() * 9; for (let i = 0; i < n; i++) { const [ax, ay] = at(i / n), [bx, by] = at((i + 1) / n), t = (i + .5) / n, x = (ax + bx) / 2, y = (ay + by) / 2, f = o.own ? 1 : field(x, y), shine = 1 + wet * max(0, Math.sin(t * 9 + ph)) ** 6; dab(x, y, hypot(bx - ax, by - ay) * .66, w * (o.even ? .8 : (1 - .6 * t) * min(1, .35 + 3 * t)), atan2(by - ay, bx - ax), (o.much || .7) * min(1, 4 * (1 - t) + .2), o.soft == null ? .8 : o.soft, 2, tone, lit * f * shine); } };
    // many of them: where (middle, half width and height), how many, how long, which way (degrees, 0 right, -90 up) and how much that varies, how they bend, how thick, their tones and light
    const tuft = (x, y, rx, ry, n, long_, way, wild, bow, w, tones, lit, o = {}) => { for (let i = 0; i < n; i++) { const X = x + bell() * rx * 1.7, Y = y + bell() * ry * 1.7, an = (way + wild * bell() * 1.6) * PI / 180, l = long_ * near(.55, 1.3); blade(X - Math.cos(an) * l / 2, Y - Math.sin(an) * l / 2, X + Math.cos(an) * l / 2, Y + Math.sin(an) * l / 2, bow * near(.3, 1.5) * (o.both && rnd() < .5 ? -1 : 1), w * near(.6, 1.4), tones[rnd() * tones.length | 0], lit * near(.6, 1.35), o); } };
    const leaves = (x, y, rx, ry, n, size, tones, lit, o = {}) => { for (let i = 0; i < n; i++) { const X = x + bell() * rx * 1.7, Y = y + bell() * ry * 1.7, s = size * near(.5, 1.5); dab(X, Y, s, s * near(.25, .6), near(0, TAU), o.much || .7, o.soft == null ? .6 : o.soft, o.kind == null ? 1 : o.kind, tones[rnd() * tones.length | 0], lit * near(.45, 1.4) * (o.own ? 1 : field(X, Y))); } };

    // far off: leaves and small flowers that are only blots of light
    leaves(180, 250, 110, 60, 300, 7, ['moss', 'green', 'grey'], .74, { kind: 0, much: .5 }); leaves(320, 280, 80, 50, 180, 6, ['green', 'moss', 'grey', 'lilac'], .7, { kind: 0, much: .5 }); leaves(60, 250, 60, 60, 120, 7, ['brown', 'moss', 'green'], .44, { kind: 0, much: .5, own: 1 }); leaves(440, 350, 60, 60, 60, 9, ['moss', 'green'], .22, { kind: 0, much: .4, own: 1 });
    // the grass on the right of the shaft, out of focus and thrown toward the dark, with its seeds
    tuft(318, 100, 26, 26, 40, 110, -50, 10, -.1, 2.6, ['cold', 'grey', 'green'], .34, { own: 1, much: .24, soft: .95 }); tuft(300, 120, 34, 22, 26, 80, -52, 14, -.08, 1.6, ['cold', 'olive', 'grey'], .4, { own: 1, much: .34, soft: .95 });
    for (let i = 0; i < 520; i++) { const X = 258 + bell() * 96, Y = 134 + bell() * 62, r = near(1.4, 4.8), an = -.9 + bell() * .5; dab(X, Y, r * near(1, 2), r, an, near(.4, .85), .6, 0, ['lilac', 'cold', 'lilac', 'grey', 'pink'][rnd() * 5 | 0], (.4 + .7 * rnd() ** 1.6) * (.55 + .62 * lump(X, Y, 250, 128, 60, 50))); }
    // the rest was thrown every way by the rain, but in tufts: neighbours lie together. A blade is seen only here and there along its way, and between one tuft and the next there are hollows
    const { sin } = Math, clump = (x, y) => { const v = .5 + .5 * sin(x * .061 + 1.7 * sin(y * .037 + 1.2)) * sin(y * .083 + 1.9 * sin(x * .031 + 2.6)) + .22 * sin(x * .16 + y * .11) * sin(y * .19 - x * .07); return min(1.3, max(.12, 1.5 * v)); };
    const hollow = (x, y) => 1 - .8 * lump(x, y, 262, 256, 26, 14) - .75 * lump(x, y, 100, 232, 30, 20) - .7 * lump(x, y, 258, 302, 22, 14) - .6 * lump(x, y, 76, 212, 26, 14) - .5 * lump(x, y, 228, 380, 26, 20);
    const way = (x, y) => x < 110 && y < 230 ? .04 + .3 * sin(y * .05) : x < 205 && y < 275 ? .5 + .7 * sin(y * .021 - .6) : -.42 + .34 * sin(x * .027 + y * .019);
    const grass = (n, long_, w, lit, much, soft, tones) => { for (let i = 0; i < n; i++) { const X = 210 + bell() * 215, Y = 235 + bell() * 175; if (X > 455 || Y < 74 || X > 330 && Y < 236 || X > 196 && Y < 150 || X > 236 && Y < 236) continue; const f = min(1.1, field(X, Y) * clump(X, Y) * hollow(X, Y)); if (f < .06) continue; let x = X, y = Y, an = way(X, Y) + bell() * .5 + (rnd() < .2 ? 1.5 : 0); const bend = bell() * .5, tone = Y > 235 + 40 * bell() && rnd() < .62 ? ['gold', 'olive', 'lime', 'olive', 'gold'][rnd() * 5 | 0] : tones[rnd() * tones.length | 0], l = long_ * near(.4, 1.6), k = lit * near(.5, 1.35), thick = w * near(.6, 1.5), m = Math.max(1, Math.round(l / 9)), ph = rnd() * 9, beat = near(.5, 1.6); for (let j = 0; j < m; j++) { const s = l / m; x += Math.cos(an) * s; y += sin(an) * s; an += bend; const g = max(0, .6 + .55 * sin(ph + j * beat)); if (g > .1) dab(x, y, s * .95, thick * (1.5 - .7 * j / m), an, much * min(1, g), soft, 1, tone, min(.86, k * f * (.5 + .6 * g))); } } };
    const veil = (list, much) => { for (const [x, y, rx, ry, c] of list) dab(x, y, rx * 1.7, ry * 1.7, 0, much, .5, 0, c, 1); };
    const specks = (n, r0, r1, lit, much) => { for (let i = 0; i < n; i++) { const X = 215 + bell() * 215, Y = 235 + bell() * 185; if (X > 450 || Y < 80 || X > 330 && Y < 236) continue; const r = near(r0, r1), f = field(X, Y) * clump(X + 20, Y) * hollow(X, Y); dab(X, Y, r * near(1, 1.8), r * near(.5, 1), way(X, Y) + bell(), much * near(.5, 1), .6, 0, ['olive', 'grey', 'grey', 'cold', 'gold', 'moss', 'lilac', 'green'][rnd() * 8 | 0], min(.92, lit * (.5 + 1.1 * rnd() ** 2) * f)); } };
    grass(1600, 22, 1.2, .66, .4, .95, ['grey', 'green', 'moss', 'olive']); specks(1500, 1.2, 3.4, .66, .5); veil([[225, 125, 60, 50, [.38, .38, .46]], [185, 225, 70, 46, [.2, .225, .22]], [260, 300, 90, 40, [.21, .23, .22]], [310, 205, 50, 40, [.27, .29, .34]]], .36);
    grass(3000, 17, .62, .68, .5, .85, ['grey', 'green', 'olive', 'cold']); specks(3000, .6, 1.7, .86, .65); veil([[232, 140, 46, 40, [.42, .42, .5]], [240, 184, 60, 26, [.38, .36, .4]]], .26);
    // the long grass on the left, laid down by the rain
    tuft(86, 118, 50, 14, 20, 150, 2, 8, -.03, .7, ['green', 'grey', 'olive', 'moss'], .6, { much: .5 }); tuft(60, 95, 40, 10, 14, 120, -8, 7, -.04, 1.1, ['green', 'moss'], .42, { much: .45, soft: .95 }); tuft(150, 128, 30, 8, 12, 60, 4, 16, -.06, .5, ['pale', 'grey', 'olive'], .8, { wet: .4 }); tuft(178, 145, 12, 12, 8, 44, 52, 14, -.1, .5, ['olive', 'pale'], .74);
    // and nearer, a few that one could follow
    grass(1300, 18, .4, 1.02, .7, .7, ['pale', 'grey', 'olive', 'cold']); specks(1500, .45, 1., 1.3, .85); tuft(400, 320, 30, 24, 30, 30, -40, 30, .06, .6, ['olive', 'moss', 'green'], .7, { both: 1 }); tuft(440, 370, 50, 26, 16, 40, -20, 30, .05, .7, ['moss', 'green'], .8, { both: 1 }); tuft(300, 440, 50, 14, 18, 90, -30, 10, -.04, .8, ['green', 'moss'], .22, { own: 1 }); tuft(230, 440, 24, 24, 6, 90, -46, 8, .04, 1.4, ['green'], .2, { own: 1, soft: .95 });
    // small leaves: gold where the light goes through them, brown and dark red lower down
    leaves(135, 143, 14, 9, 90, 2.6, ['gold', 'gold', 'olive'], .8); leaves(48, 199, 14, 10, 110, 3.2, ['gold', 'olive', 'brown'], .5, { own: 1 }); leaves(148, 315, 18, 8, 80, 2.2, ['gold', 'brown', 'olive'], .84); leaves(190, 305, 40, 12, 120, 2.4, ['gold', 'olive', 'brown'], .84); leaves(300, 280, 20, 16, 200, 2.2, ['gold', 'pink', 'olive', 'pale', 'lime'], .84); leaves(330, 262, 16, 10, 90, 2.6, ['pink', 'gold', 'pale'], .84); leaves(265, 240, 30, 14, 90, 2.6, ['olive', 'gold', 'lime'], .8); leaves(105, 270, 18, 14, 60, 2.6, ['olive', 'gold', 'moss'], .9); leaves(30, 240, 30, 30, 80, 5, ['brown', 'brown', 'moss'], .5, { own: 1 }); leaves(402, 300, 26, 18, 110, 1.6, ['olive', 'grey', 'green', 'olive'], .95); leaves(235, 300, 80, 60, 260, 2.2, ['olive', 'green', 'pale', 'grey'], .8); leaves(120, 250, 60, 60, 160, 2.4, ['green', 'moss', 'olive', 'grey'], .8); leaves(215, 385, 40, 20, 90, 2.6, ['olive', 'brown', 'moss'], .8);
    for (const [x, y, s, tone, lit] of [[322, 364, 6, 'gold', .9], [264, 366, 9, 'gold', .55], [377, 302, 7, 'lime', .7], [360, 344, 7, 'pale', .56], [378, 346, 5, 'gold', .7], [291, 260, 5, 'lime', .66], [246, 246, 7, 'pink', .56], [340, 276, 6, 'pink', .62], [306, 278, 5, 'gold', .74]]) for (let i = 0; i < 12; i++) dab(x + bell() * s, y + bell() * s * .7, s * near(.25, .6), s * near(.1, .24), near(0, TAU), .8, .5, 1, tone, lit * near(.6, 1.2));
    // one broad leaf, green and cold
    for (let i = 0; i < 22; i++) dab(284 + bell() * 12, 392 + bell() * 12, near(8, 17), near(4, 9), near(-1.4, -.2), .3, .9, 1, [.24, .4, .36], near(.4, .72));
    for (const [x, y, rx, ry, n, lit, an] of more) { tuft(x, y, rx, ry, n * .5 | 0, 70, an, 16, .05, .9, ['green', 'olive', 'moss', 'grey'], lit * .7, { own: 1, much: .5, both: 1 }); tuft(x, y, rx, ry, n, 40, an + 10, 26, .06, .6, ['olive', 'grey', 'green', 'gold'], lit, { own: 1, both: 1 }); leaves(x, y, rx, ry, n * 2, 1.7, ['olive', 'gold', 'grey', 'cold', 'lime'], lit * 1.15, { own: 1 }); }
    // the blades one notices
    blade(310, 77, 370, 36, -.05, 1.9, 'lime', .84, { own: 1, soft: .92, even: 1, much: .9 }); blade(311, 77, 336, 59, -.02, 1.1, 'lime', 1.12, { own: 1, soft: .92, even: 1, much: .7 }); blade(252, 118, 310, 27, .1, 1.7, 'olive', .74, { own: 1, soft: .9, even: 1, much: .8 }); for (const [l, w, k] of [[17, 4.4, .6], [11, 3.4, 1]]) dab(295, 46, l, w, -1.02, .95, .9, 1, 'white', k); blade(276, 122, 304, 72, .06, 2, 'cold', .7, { own: 1, soft: .95, even: 1 });
    for (const [x, y, l, w, an, lit] of [[294, 91, 5.4, 2.6, -1., 1.05], [299, 81, 6, 2.6, -1., .86], [289, 100, 4, 2.6, -1., .82], [321, 94, 9, 3, -1.05, .74], [327, 84, 5, 2.4, -.95, .74], [285, 68, 6, 2.2, -1.2, .6], [310, 99, 4, 2, -1.3, .6], [273, 100, 4, 3, -1.4, .56], [317, 126, 5, 4, -1.1, .56], [325, 113, 3, 2.4, -1.1, .56], [263, 122, 6, 5, 0, .66], [284, 128, 5, 4.4, 0, .66], [298, 122, 4, 3.4, 0, .56], [294, 154, 6, 2, -1.1, .66], [325, 150, 6, 2, -.9, .56], [287, 161, 2.4, 2.4, 0, .6]]) dab(x, y, l * 1.5, w * 1.5, an, .85, .5, 0, 'cold', lit); for (const [x, y, l, w, lit] of [[308, 113, 7, 4, .62], [286, 93, 4, 3, .52], [348, 58, 4, 4, .4], [268, 112, 6, 4, .56], [352, 30, 7, 9, .36]]) dab(x, y, l * 1.4, w * 1.4, -1.2, .7, .5, 0, 'lilac', lit);
    blade(400, 397, 524, 372, -.03, .8, 'pale', .66, { own: 1, soft: .5, even: 1, much: .95 }); blade(381, 402, 470, 389, -.06, .7, 'olive', .66, { own: 1, even: 1 }); blade(36, 98, 124, 69, .04, 1, 'olive', .7, { own: 1, even: 1 }); blade(112, 219, 152, 235, .01, .7, 'pale', .98, { own: 1, even: 1, much: .9 }); blade(195, 252, 216, 260, .04, .6, 'pale', .8, { own: 1, even: 1 });
    blade(160, 300, 282, 278, -.11, .7, 'pale', .84, { own: 1, even: 1, wet: .3 }); blade(200, 292, 266, 288, -.05, .6, 'pale', .76, { own: 1, even: 1, wet: .3 }); blade(200, 361, 254, 355, .0, .7, 'pale', .78, { own: 1, even: 1 }); blade(231, 373, 257, 369, -.04, .9, 'cold', .98, { own: 1, even: 1 }); blade(236, 416, 312, 414, -.02, .5, 'pale', .6, { own: 1, even: 1 }); blade(255, 461, 302, 445, -.02, .8, 'pale', .6, { own: 1, even: 1 }); blade(304, 460, 332, 452, -.02, .8, 'gold', .7, { own: 1, even: 1 }); blade(262, 322, 354, 265, -.03, .9, 'gold', .74, { own: 1, even: 1, much: .9 }); blade(202, 334, 238, 308, .02, .7, 'pale', .86, { own: 1, even: 1, wet: .4 }); blade(204, 346, 216, 332, .02, .8, 'pale', .9, { own: 1, even: 1 }); blade(116, 260, 152, 256, .01, .6, 'pale', .6, { own: 1, even: 1 }); blade(142, 263, 158, 265, 0, .6, 'pale', .66, { own: 1, even: 1 }); blade(325, 308, 372, 284, .03, .6, 'pale', .66, { own: 1, even: 1 }); blade(326, 358, 372, 346, -.08, .6, 'gold', .66, { own: 1, even: 1 }); blade(324, 366, 356, 362, -.05, .5, 'gold', .56, { own: 1, even: 1 }); blade(216, 470, 280, 410, .06, 1.5, 'green', .56, { own: 1, even: 1, soft: .9 }); blade(334, 432, 364, 384, .07, 1.2, 'pale', .74, { own: 1, even: 1, soft: .9 }); blade(320, 438, 350, 396, .05, .8, 'olive', .6, { own: 1, even: 1 }); blade(388, 398, 396, 378, 0, .5, 'gold', .56, { own: 1, even: 1 }); blade(684, 311, 704, 296, 0, 1.5, 'lime', .46, { own: 1, even: 1, soft: .7 });
    for (let i = 0; i < 5; i++) { const y = near(112, 136); blade(near(-10, 40), y, near(130, 192), y + near(-10, 8), near(-.08, -.01), near(.5, .9), 'pale', near(.4, .66), { own: 1, even: 1, wet: .5 }); } for (const [x0, y0, x1, y1, bow] of [[142, 127, 189, 160, -.14], [150, 128, 172, 152, -.1], [158, 134, 192, 152, -.08], [160, 138, 178, 164, -.05]]) blade(x0, y0, x1, y1, bow, .5, 'pale', near(.56, .8), { own: 1, even: 1, wet: .3 });
    return out;
  };

  // the drops one sees: x, y, half their size, how bright, and 1 for those out of focus, which are small round windows
  const DROPS = [[18, 312, 2.7, 1, 1], [18, 318, 2.8, 1, 1], [30, 315, 2.4, .4, 1], [41, 303, 2.2, .8, 1], [43, 309, 2.5, 1, 1], [45, 314, 2.4, 1, 1], [48, 318, 2.7, 1.2, 1], [46, 325, 2.8, 1.2, 1], [42, 326, 2.4, 1, 1], [35, 326, 2.8, 1.2, 1], [28, 326, 2.9, 1.1, 1], [14, 295, 2.4, .3, 1], [8, 303, 2.6, .4, 1], [27, 293, 2, .2, 1], [29, 351, 2.4, .8, 1], [33, 353, 2.6, 1, 1], [38, 358, 2.9, 1.2, 1], [43, 362, 2.6, 1.1, 1], [12, 364, 2, .4, 1],
    [4, 150, 1.6, .5], [8, 151, 1.6, 1.4], [12, 150, 1.6, 1.4], [15, 154, 2, 1.6], [20, 153, 2, 1.4], [13, 160, 1.6, 1], [2, 203, 2, .7], [6, 208, 1.8, .7], [16, 213, 2, 1.1], [21, 228, 2, .5], [2, 236, 2.4, .4, 1], [14, 243, 3.4, .16, 1], [25, 243, 3, .16, 1], [33, 256, 3.4, .16, 1], [44, 244, 3, .1, 1], [12, 250, 3.6, .12, 1],
    [118, 178, 1.9, 2], [119, 183, 1.8, 1.6], [124, 184, 2, 2], [127, 181, 2.1, 2.2], [133, 182, 2.2, 2.2], [135, 179, 1.8, 1.8], [146, 181, 1.4, 1], [150, 181, 1.6, 1.4], [147, 186, 1.5, 1], [76, 179, 1.8, .9], [97, 177, 1.2, .7], [60, 185, 1.4, .6], [72, 123, 1.6, .9], [75, 126, 1.6, .9], [80, 125, 1.4, .7], [86, 122, 1.4, .7], [93, 126, 2, 1.7], [97, 126, 1.6, 1.1], [104, 126, 1.9, 1.5], [106, 128, 1.4, 1], [120, 121, 1.8, 1.4], [124, 122, 1.8, 1.4], [129, 126, 1.7, 1.2], [116, 132, 1.4, 1.2], [119, 134, 1.4, 1.2], [123, 137, 1.4, 1.2], [153, 126, 1.4, .9], [158, 127, 1.6, 1.1], [163, 128, 1.4, .9], [174, 125, 1.8, 1.4], [178, 122, 1.8, 1.4], [181, 118, 2, 1.7], [185, 122, 1.8, 1.4], [190, 122, 1.6, 1.2], [195, 124, 1.4, .8], [175, 133, 1.9, 1.3], [171, 136, 1.4, .8], [173, 153, 1.8, 1.4], [177, 151, 1.5, 1.1], [180, 149, 1.5, 1.1], [190, 140, 1.8, 1], [198, 135, 1.7, 1], [206, 140, 2, 1.3], [201, 141, 1.4, .8], [135, 142, 1.5, 1], [140, 143, 1.6, 1.1], [147, 142, 1.3, .7], [58, 144, 1.4, .8], [33, 141, 1.6, .8], [83, 135, 1.3, .8], [38, 103, 1.4, .8], [95, 96, 1.2, .8], [95, 109, 1.2, .8], [96, 102, 1, .6], [98, 90, 1.5, .7], [139, 99, 1.4, 1.1], [162, 111, 1.3, 1.1], [157, 115, 1.4, .7], [62, 80, 1.6, 1], [66, 83, 1.4, .9], [71, 86, 1.7, 1], [76, 86, 1.6, .9], [125, 42, 1.5, .8], [170, 189, 2, 1], [120, 204, 2.4, .5, 1], [129, 208, 1.4, .8], [141, 206, 1.4, .8], [155, 218, 1.4, .7], [94, 240, 1.4, .9], [90, 242, 1.2, .7], [105, 256, 1.4, .8], [105, 275, 1.4, .8], [129, 289, 1.5, .8], [83, 262, 2.6, .24, 1],
    [84, 299, 1.8, 1.2], [88, 297, 2, 1.8], [89, 301, 1.8, 1.5], [92, 303, 1.6, 1.3], [108, 312, 1.6, 1.2], [113, 310, 2, 1.7], [118, 311, 2.2, 2], [123, 312, 1.5, 1.1], [103, 318, 2, 1.1], [110, 325, 1.6, .8], [118, 329, 1.8, 1.5], [122, 326, 1.8, 1.6], [127, 327, 1.7, 1.4], [133, 327, 1.3, .8], [161, 328, 1.7, 1.5], [157, 326, 1.3, .8], [174, 333, 1.6, 1.2], [178, 334, 1.8, 1.5], [184, 334, 1.8, 1.5], [170, 335, 1.4, .9], [164, 298, 2, 1.7], [168, 299, 1.8, 1.6], [185, 291, 1.7, 1.5], [189, 290, 1.5, 1.2], [193, 288, 1.8, 1.6], [196, 293, 1.8, 1.7], [198, 297, 1.7, 1.5], [203, 293, 1.7, 1.6], [201, 297, 1.4, 1.2], [207, 286, 1.4, 1.2], [215, 284, 1.5, 1.4], [226, 281, 1.4, 1.2], [234, 280, 1.4, 1.1], [253, 275, 1.7, 1.5], [259, 277, 1.4, 1], [265, 275, 1.8, 1.5], [227, 293, 1.8, 1.1], [222, 296, 1.5, 1], [239, 303, 2, 1.5], [237, 308, 1.8, 1.4], [240, 309, 1.6, 1.2], [219, 316, 1.5, 1.1], [214, 285, 1.3, .9],
    [185, 309, 1.6, .9], [189, 307, 1.5, .8], [182, 358, 1.6, 1.2], [189, 359, 1.6, 1.2], [173, 392, 2.2, 1.7], [177, 394, 1.8, 1.4], [183, 388, 2, 1.7], [186, 427, 1.9, 1.3], [189, 424, 1.6, .9], [240, 425, 1.5, 1.1], [242, 447, 1.4, .8], [246, 445, 1.2, .7], [258, 472, 1.8, .9], [262, 418, 1.5, .8], [301, 414, 1.4, .8], [300, 446, 1.4, .7], [268, 458, 1.5, .7], [241, 348, 2.2, 1.6], [238, 346, 1.6, 1.2], [262, 351, 1.8, 1.3], [265, 338, 1.7, 1.3], [257, 327, 1.4, .9], [263, 326, 1.4, .8], [277, 335, 1.5, 1.1], [282, 335, 1.7, 1.3], [286, 334, 1.7, 1.4], [291, 332, 1.7, 1.3], [278, 340, 1.6, 1.1], [300, 339, 1.8, 1.3], [287, 345, 1.4, .9], [299, 360, 1.9, 1.1], [332, 335, 1.8, 1.4], [335, 334, 1.6, 1.2], [321, 353, 1.5, 1.1], [326, 404, 1.6, 1.1], [296, 384, 1.5, .8], [283, 323, 2, .7, 1], [296, 317, 2, .7, 1], [316, 325, 2.2, .5, 1], [315, 307, 2, .7, 1],
    [301, 260, 2.6, 1.1, 1], [308, 259, 2.8, .9, 1], [316, 276, 2.6, 1.3, 1], [275, 247, 1.8, 1.2], [279, 250, 1.6, 1.1], [292, 270, 2, .9, 1], [303, 280, 1.4, .8], [342, 295, 2.4, 1.2, 1], [353, 302, 1.8, 1.5], [358, 303, 1.9, 1.6], [357, 297, 1.4, 1], [369, 301, 1.5, 1.3], [363, 288, 2.2, 1, 1], [351, 274, 3.4, .5, 1], [390, 290, 2.8, .3, 1], [333, 303, 1.6, 1.1], [325, 294, 1.8, .8], [320, 245, 1.6, .8], [324, 246, 1.6, .8], [277, 310, 1.6, .8], [289, 307, 1.7, .9], [345, 247, 2.4, .3, 1], [347, 230, 2.6, .3, 1], [334, 202, 3, .4, 1], [348, 190, 3, .2, 1], [336, 208, 2.8, .4, 1], [336, 220, 2.8, .22, 1], [342, 242, 2.4, .3, 1], [414, 295, 1.8, .4], [402, 300, 2, .4], [412, 300, 2, .5], [404, 305, 2, .3], [402, 365, 2.6, .24, 1], [420, 371, 2.6, .16, 1], [396, 361, 2, .3],
    [208, 105, 1.8, 1.8], [212, 110, 1.9, 1.8], [204, 113, 2, 1.6], [201, 118, 1.9, 1.4], [216, 101, 1.6, 1.2], [350, 399, 1.9, 1.7], [349, 402, 1.9, 1.7], [350, 407, 1.6, 1.4], [345, 412, 1.7, 1.7], [343, 416, 1.8, 1.8], [340, 420, 1.7, 1.6], [357, 394, 1.8, 1.7], [361, 387, 1.8, 1.5], [362, 389, 1.6, 1.2], [336, 427, 1.4, 1], [331, 423, 1.4, .9], [361, 408, 1.4, .8], [367, 416, 1.5, .6], [333, 435, 1.6, .7], [352, 439, 1.6, .9], [354, 439, 1.4, .8], [362, 439, 1.3, .8], [340, 453, 1.5, .5], [413, 454, 1.7, .4], [486, 315, 1.4, .9],
    [507, 405, 1.8, .5], [511, 407, 1.4, .4], [506, 451, 1.8, 1], [518, 467, 1.7, .6], [533, 467, 1.7, .5], [474, 459, 1.6, .9], [636, 385, 1.8, .4], [634, 390, 1.6, .3], [646, 343, 1.6, .4], [649, 348, 1.6, .4], [710, 363, 2.4, .14, 1], [103, 412, 4, .14, 1], [114, 434, 4.6, .2, 1], [108, 408, 3.4, .1, 1], [138, 442, 4, .12, 1], [145, 484, 2.8, .4, 1], [130, 449, 1.8, .4], [38, 404, 3.6, .1, 1], [46, 402, 3, .1, 1], [351, 483, 1.4, .5], [316, 476, 1.2, .3], [62, 354, 2.4, .2, 1], [262, 454, 1.4, .5]];

  // ---- how it begins ----
  // It is dark, and a fog lies over the garden; all of it is there inside, soft. One drop lights up, and then another, like the first stars, each with a halo in the fog; then there are many. The fog thins and drifts off, first round the cat, last down in the grass, and where it has gone the drops are sharp, and by their light one sees the grass and the flowers.
  // The garden itself keeps still: its flowers are painted with their light on them, and turned or carried they look like cut-outs.
  // day_: how much light there is   rise: when each drop lights up, the large ones first, and more and more of them; while there is fog they burn brighter, or it would swallow them
  const LIGHTS = {
    more: `float day_(vec2 u) { return young < .5 ? 1. : mix(.16, 1., smoothstep(0., 1., (spring.z - 1.9 + 1.4 * (noise(u * 7. + 1.5 * noise(u * 5.)) - .5) * smoothstep(.22, .5, u.y)) / 3.3)); }`,
    arrive: `vec4 arrive(vec2 u, vec4 w) {
        float turn_ = .022 * sin(T * .41 + w.x * 50.) + .012 * sin(T * .93 + w.x * 90.), l = young < .5 ? 1. : smoothstep(0., 1., (spring.z - 1.7 - 1.3 * w.x) / 2.5); veil_ = 0.; lit_ = 99.; return vec4(0., 0., turn_, .9 * (1. - l) * (1. - .5 * l));
      }`,
    rise: `vec4 rise(vec2 u, vec2 luck, vec2 lean) {
        float came_ = sunlit(u), calm = max(mix(.08, 1., grown(came_, .45)) * (1. + 2.4 * fresh(came_)), .08);      // without the flash the ring leaves on every glint
        float t_ = spring.z - 1.35 - 3.5 * pow(luck.x, .4) + .8 * smoothstep(1., 7., b.w), on_ = young < .5 ? 1. : smoothstep(0., .9, t_) * (1. + (1.1 * exp(-2.4 * max(t_ - .5, 0.)) + 2.4 * (1. - smoothstep(2., 4.4, spring.z))) * smoothstep(.1, .7, t_) * smoothstep(6.3, 5., spring.z - pace.z));
        if (d.w > .1 || d.w < .005) return vec4(0., 0., -on_ / calm, 1.);
        // and every now and then a drop that has been growing under a petal falls
        float whole_ = 9. + 7. * luck.y, t = mod(T + luck.x * whole_, whole_), big_ = smoothstep(2.5, whole_ - .2, t + 1.); if (t > whole_ - 1.) { t -= whole_ - 1.; return vec4(0., 1.15 * t * t, 1. - smoothstep(.3, .62, t), 1.); } return vec4(0., 0., .7 * big_ * min(on_, 1.), .35 + .65 * big_);
      }`,
    // the fog is laid over the light, before the print: what is behind it loses its edges, and gives some of its light to the air around it
    grade: `if (young > .5) {
        float t = spring.z - pace.z * .5, left_ = smoothstep(6.1, 4.6, spring.z - pace.z), far_ = length((p - nest.xy) / vec2(1.25, 1.)), dawn_ = smoothstep(1.3, 4.6, spring.z);
        vec2 q = u * vec2(1.25, 1.9) + vec2(.075, -.02) * T, w_ = vec2(noise(q * 1.7 + vec2(T * .05, 3.)), noise(q * 1.9 + vec2(8., -T * .06))) - .5; q += .7 * w_; w_ = vec2(noise(q * 3.7 + 21.), noise(q * 3.3 + vec2(4., T * .07))) - .5; q += .32 * w_;      // carried twice, and each layer turned another way: otherwise it curls into rings
        mat2 turned = mat2(.8, .6, -.6, .8); vec2 q2 = turned * q * 2.1 + 5., q3 = turned * q2 * 2.03 + 9., q4 = turned * q3 * 2.07 + 3.; float body = .42 * noise(q * 1.5 + 2.) + .29 * noise(q2 + vec2(T * .06, 0.)) + .18 * noise(q3 - vec2(T * .08, 0.)) + .11 * noise(q4 + T * .1);
        float gone = smoothstep(-.3, 5.2, t) * 1.24 - .2 + .26 * smoothstep(.7, .1, far_) - .14 * smoothstep(.4, 1., u.y) + .16 * smoothstep(.9, 1.7, u.x), thick = smoothstep(gone - .2, gone + .3, body) * left_;
        vec3 lit = g / hdr, air_ = mix(vec3(.008, .010, .020), vec3(.05, .066, .115), exp(-dot((u - vec2(.6, .05)) / vec2(.5, .55), (u - vec2(.6, .05)) / vec2(.5, .55)))) * (.75 + .6 * body) * mix(.34, 1., dawn_);
        c = mix(c, lit * 1.25, thick * mix(.72, .85, dawn_)) * (1. - .45 * thick) + (air_ + .24 * lit) * thick; }`
  };

  STAGES.dew = {
    film: true, sky: PRINTED, sun: [-.3, .8, .3], ruffled: true, low: 0, grid: [6, 340], dusk: [.05, .05, .07],
    arrive: LIGHTS.arrive, rise: LIGHTS.rise,
    blooms: () => PATCH.map((n, i) => ({ painted: 1, mould: () => PEONY(700 + i, PEONIES[n][0], PEONIES[n][2], DIMMED[n], LAMPS[n], n === 'pink' || n === 'white' || n === 'star' ? 0 : 1), dye: new Array(12).fill(1), above: 0, blur: .002, fuzz: .0045, zoom: .8 })),
    // the night behind everything: a shaft of cold light comes down into it, and the mist stands where it lands
    back: `vec3 seen(vec3 s) { return -log(1. - .985 * pow(clamp(s / 255., 0., .996), vec3(2.2))) / 1.12; } float lump(vec2 u, vec2 c, vec2 r) { vec2 e = (u - c) / r; return exp(-dot(e, e)); }
      void main() {
        vec2 u = box_.xy + vec2(at.x, 1. - at.y) * (box_.zw - box_.xy), q = u * 490.; q += 26. * (vec2(noise(u * 4.), noise(u * 4. + 9.)) - .5); float big = noise(u * 5. + 3.), small_ = noise(u * 13. + 7.);
        vec3 c = vec3(.4, .8, 2.) + vec3(24., 34., 50.) * lump(q, vec2(310., -10.), vec2(170., 130.)) + vec3(24., 33., 42.) * lump(q, vec2(340., 100.), vec2(110., 90.)) * (.7 + .5 * big) + vec3(62., 62., 76.) * lump(q, vec2(228., 110.), vec2(70., 74.)) * (.75 + .4 * big) + vec3(40., 38., 42.) * lump(q, vec2(240., 195.), vec2(100., 60.)) + vec3(36., 43., 39.) * lump(q, vec2(205., 268.), vec2(130., 74.)) * (.6 + .7 * small_) + vec3(18., 20., 22.) * lump(q, vec2(360., 300.), vec2(120., 60.)) + vec3(8., 12., 22.) * lump(q, vec2(470., 200.), vec2(90., 100.)) + vec3(16., 18., 22.) * lump(q, vec2(80., 125.), vec2(80., 50.)) + vec3(4., 5., 18.) * lump(q, vec2(30., 335.), vec2(44., 40.));
        gl_FragColor = vec4(seen(c) * hdr, 1.);
      }`,
    water: `
      uniform sampler2D wood_; uniform vec4 box_, calm_; ${LIGHTS.more} float lump(vec2 u, vec2 c, vec2 r) { vec2 e = (u - c) / r; return exp(-dot(e, e)); }
      void main() {
        vec2 p = vec2(at.x * asp, 1. - at.y), u = framed(p);
        // a breath of air: the tangle leans and comes back, a little, never all of it at once
        vec2 lean = vec2(noise(u * 2.6 + vec2(T * .13, 3.)) - .5, noise(u * 3.1 + vec2(8., -T * .11)) - .5), hair = vec2(noise(u * 11. + T * .3) - .5, noise(u * 12. - T * .26 + 5.) - .5); vec2 m = clamp((u + lean * .009 + hair * .0022 - box_.xy) / (box_.zw - box_.xy), .002, .998);
        vec3 c = texture2D(wood_, vec2(m.x, 1. - m.y)).rgb / hdr;
        // the mist drifts through the shaft
        float drift_ = noise(u * vec2(3., 4.) + vec2(-T * .03, T * .017)) * .6 + noise(u * vec2(7., 9.) + vec2(T * .04, T * .02) + 4.) * .4; c *= .84 + .34 * drift_; c += vec3(.012, .017, .028) * lump(u, vec2(.56, .16), vec2(.3, .3)) * smoothstep(.4, .75, drift_); float lit_now = day_(u); c *= mix(vec3(.7, .8, 1.), vec3(1.), lit_now) * lit_now;      // the mist too: lit while the rest was dark, it left a black hole where it was thin
        vec2 cat = (u - calm_.xy - vec2(.02, .04) * calm_.z) / calm_.z / vec2(1., 1.04); c *= 1. - .8 * calm_.w * exp(-pow(dot(cat, cat), 2.2));      // it keeps away from the cat
        gl_FragColor = vec4(c * hdr, 1.);
      }`,
    // while the cat sleeps the shaft is weaker, and colder
    grade: `${LIGHTS.grade} c *= mix(vec3(1.), vec3(.5, .5, .62), night);`,
    scene(L) {
      const { asp, cx, cy, S, slim, frame } = L, [rnd, near, bell] = dice(919), P = 490, floats = [], sparks = [], left = cx - 1.06 * S, wide = asp > 1.15, held = (v, a, b) => max(a, min(b, v));
      // the frame of the picture, and where it lies on the page: its corner, and how large it is. In a wide window it is all on the left of the cat, whole, as far as there is room; what is on the right of it there stays on the right here
      const k = frame ? 1 : wide ? held((left + .23) / 1.108, .6, .9) : slim ? held(1.3 * asp, .5, .7) : held(.87 * asp, .56, .8), lay = frame ? [0, 0, 0, 1] : wide ? [left - .006 + .076 * held((k - .64) / .2, 0, 1) - 1.108 * k, .1, 0, k] : slim ? [.05 - .32 * k, .06, 0, k] : [.09 - .32 * k, .095, 0, k], X_ = v => (v - lay[0]) / k * P, Y_ = v => (v - lay[1]) / k * P;
      const put = (name, x, y, big = 1, o = {}) => { const i = PATCH.indexOf(name), [[, , r], blur] = PEONIES[name]; floats.push({ tile: i, x: x / P, y: y / P, size: r / .8 / P * big, lit: 1, blur, luck: rnd(), alone: 1, sway: .5, ...o }); };
      const ORDER = ['dim', 'behind', 'wine', 'red', 'lace', 'moth', 'lace2', 'high', 'lilac', 'buds', 'iris', 'fuzz', 'frost', 'bead', 'chip', 'ash', 'garnet', 'violet', 'salmon', 'star', 'blue', 'white', 'pink'], moved = {}, more = [];
      // some of them together: which point of the picture goes to which of the page, and how large. They keep their distances
      const group = (names, x0, y0, X, Y, g = 1) => names.forEach(n => { const [x, y] = PEONIES[n][0]; moved[n] = [X_(X) + (x - x0) * g, Y_(Y) + (y - y0) * g, g]; }), LOW_ = ['blue', 'chip', 'garnet', 'ash', 'frost'], EAST_ = ['lace', 'lace2', 'moth'], floor_ = cy + 1.16 * S;
      if (!frame && wide) { group(EAST_, 728, 290, asp, held(cy - .3 * S, .2, .5)); group(LOW_, 617, 357, left + .03, .1 + 391 / P * k); }
      else if (!frame && !slim) {
        // an upright window: the picture goes down past the cat. The first flowers and the tangle are on its left, the pair stands before its paws, and what comes after it goes on to the right
        const y = min(floor_ + .1, .88), g = held((.985 - y) / .1 * .8, .7, 1); group(EAST_, 728, 290, asp - .01, .1); group(['pink', 'white'], 450, 250, asp * .44, y, g); group(LOW_, 569, 357, asp * .8, y - .02, g * .9); group(['violet'], 380, 428, asp * .15, y - .01, g * .9); group(['bead'], 312, 380, asp * .24, y - .07);
        more.push([X_(asp * .42), Y_(y + .03), 150, 24, 60, .5, -24], [X_(asp * .74), Y_(y + .05), 90, 26, 30, .34, -30], [X_(asp * .12), Y_(y - .02), 60, 40, 30, .4, -40]);
      } else if (!frame) {
        const [r1, r4] = L.list || [.594, .87], x = asp - .1; group(EAST_, 728, 290, asp, .16, .8); group(['pink', 'white'], 450, 250, x, r1 + .035, .95); group(['blue', 'garnet', 'ash'], 569, 357, x + .015, r1 + .15, .8); group(['violet'], 380, 428, x - .05, r4 - .01, .9); group(['frost', 'chip'], 560, 466, x + .02, r4 + .05, .8); const top = L.head ? L.head[1] : .148; group(['bead'], 312, 380, asp - .03, r1 + .105); group(['star', 'red'], 158, 67, .036, max(top + .055, cy - .82 * S), .9); group(['salmon'], 250, 206, .085, (floor_ + r1) / 2 - .012, .62); group(['lilac'], 232, 106, cx - .03, cy - 1.12 * S, .8); group(['fuzz'], 234, 338, asp - .03, cy + .02 * S, .7); group(['iris'], 350, 312, .03, cy + .75 * S, .8);
        more.push([X_(x), Y_(r1 + .06), 90, 40, 44, .5, -40], [X_(x), Y_(r4 - .02), 90, 50, 40, .42, -34]);
      }
      const shade = (x, y) => { if (frame) return 1; const px = (lay[0] + x / P * k - cx) / S, py = (lay[1] + y / P * k - cy) / S, r = min(hypot((px + .2) / .98, (py + .46) / .9), hypot((px - .14) / 1.1, (py - .55) / .84)); return .1 + .9 * smooth01((r - .84) / .3); }, smooth01 = t => { t = held(t, 0, 1); return t * t * (3 - 2 * t); };
      for (const n of ORDER) { const [x, y, g] = moved[n] || [...PEONIES[n][0].slice(0, 2), 1]; if (shade(x, y) > .2 || moved[n]) put(n, x, y, g); }
      const drop = (x, y, r, lit, out, o = {}) => { const s_ = shade(x, y); if (s_ > .5) sparks.push({ x: x / P, y: y / P, size: r * (out ? 1.05 : 1.15) / P, lit: s_ * lit * (out ? lit < .7 ? .5 : 5 : lit < .8 ? 1.7 : 8), colour: out ? [.52, .5, 1] : [.68, .73, 1], luck: rnd(), luck2: rnd(), wave: out ? .1 : .3, lean: [near(-.3, .3), near(-.3, .3)], pace: near(.3, .9), disc: out ? .4 : 0, ...o }); };
      for (const [x, y, r, lit, out] of DROPS) { drop(x, y, r * (out ? near(.6, 1.1) : near(.5, 1.05)), lit * near(.7, 1.9), out); if (lit > .9 && !out) for (let i = 0; i < 9; i++) drop(x + bell() * 11, y + bell() * 6, near(.4, .95), lit * near(.1, .8), 0); }
      // and the dust of the rain, everywhere the light goes
      const dust = (n, x, y, rx, ry, lit = 1) => { for (let i = 0; i < n; i++) { const X = x + bell() * rx * 1.5, Y = y + bell() * ry * 1.5; drop(X, Y, near(.6, 1.1), lit * (.06 + .5 * rnd() ** 4), 0, { colour: rnd() < .3 ? [1, .92, .74] : [.86, .92, 1] }); } };
      for (const a of [[220, 200, 130, 90], [280, 300, 110, 60], [110, 150, 90, 60], [130, 310, 90, 50]]) dust(220, ...a); for (const [x, y, rx, ry, n] of more) { dust(n * 2, x, y, rx, ry); for (let i = 0; i < n / 5; i++) { const X = x + bell() * rx * 1.4, Y = y + bell() * ry * 1.4; for (let j = 0; j < 5; j++) drop(X + bell() * 8, Y + bell() * 5, near(.5, 1.3), near(.3, 1.4), 0); } }
      // under some of the flowers a drop that grows, and falls now and then
      if (!frame) for (const f of floats) { const n = PATCH[f.tile], r = f.size * .8; if (['white', 'blue', 'violet', 'star'].includes(n)) sparks.push({ x: f.x + near(-.35, .35) * r, y: f.y + (n === 'white' ? .86 : .5) * r, size: 2.1 / P, lit: 5, colour: [.78, .83, 1], luck: rnd(), luck2: rnd(), wave: 0, lean: [0, 0], pace: .3, disc: .03 }); }
      const box = frame ? [-.02, -.02, 1.52, 1.02] : [X_(-.02) / P, Y_(-.02) / P, X_(asp + .02) / P, Y_(1.02) / P];
      return { lay, sparks, floats, asp, paint: { box, dabs: TANGLE(shade, more) }, set: { calm_: [X_(cx) / P, Y_(cy) / P, frame ? .001 : S / k, frame ? 0 : 1] }, dawn: [0, 0, -9, 0],
        glow: [[.2, .18, .21], [.19, .175, .22], [.17, .165, .23], [.12, .12, .185], [.045, .048, .08], [.007, .008, .014], [.001, .001, .002]], develop: [.92, .5, .46, 0], shade: [0, 0, 0, 0], rich: 1.02 };
    }
  };
  // ---- plumerias adrift on dark water that holds a pale sky ----
  // Three things: the sky and the trees that lie in the water, as one soft sheet; the wind, which breaks that sheet into facets, some of which see the sky and some the trees; and the flowers, each with the dark it leaves under itself.
  // From afar plumerias look alike, and rules make them so: paddles round a dot. In the picture no petal is a paddle. They begin wide, in a funnel; those behind stand up and end almost straight, with a lip that turns over and catches the light; those at the sides are thin arcs that fall at the end, lit from above and dim below; those in front are short. So each is traced: one edge, the other edge, and its light.
  // A petal: the points of one edge and of the other, from its root to its end, and its light on the way (0 the warm heart, .3 shade, .6 its colour, .9 pale, over 1 burnt), in rows, each a number or [one edge, middle, other edge]. o.thin: how much shows through it, o.tip: how round its end is. Coordinates are points of the picture, 736x421
  // under: the wet dark that clings to it below: x, y, half its width and height, how dark, how it leans
  const PLUME = (seed, [cx, cy, R, mist = .14], petals, under, heart, dim_ = 1) => {
    const m = mould(), [rnd] = dice(seed), X = x => (x - cx) / R, Y = y => (cy - y) / R, lerp = (a, b, f) => a + (b - a) * f, ease = t => t * t * (3 - 2 * t);
    const along = (p, s) => { const n = p.length / 2, f = min(n - 1.0001, max(0, s * (n - 1))), i = f | 0, e = f - i, g = (j, k) => p[2 * min(n - 1, max(0, j)) + k]; return [0, 1].map(k => { const a = g(i - 1, k), b = g(i, k), c = g(i + 1, k), d = g(i + 2, k); return b + .5 * e * (c - a + e * (2 * a - 5 * b + 4 * c - d + e * (3 * (b - c) + d - a))); }); };
    m.sheet(4, 4, (u, s) => [u * 1.2, (s * 2 - 1) * 1.05 + .06, -.08, mist], 0, .5, 10);
    under.forEach(([x, y, rx, ry, much, lean = 0]) => { const ca = Math.cos(lean), sa = Math.sin(lean); m.sheet(6, 6, (u, s) => { const v = s * 2 - 1; return [X(x + (cx - x) * .12 + 1.2 * (u * rx * ca - v * ry * sa)), Y(y - 2.4 + 1.3 * (u * rx * sa + v * ry * ca)), -.06, much]; }, 0, rnd(), 8); });
    m.sheet(6, 6, (u, s) => [u * .74, -.36 + (s * 2 - 1) * .24, -.065, .62], 0, rnd(), 8);
    const [hx, hy, hr = 5.5, hl = .3] = heart; m.sheet(6, 6, (u, s) => [X(hx + u * hr), Y(hy + (s * 2 - 1) * hr * .8), -.012, hl], 0, .3, 9);      // what shows between the roots is the heart, never the dark water
    // a lip that catches the light is thin: where an edge is much lighter than the middle, its light stays close to it
    petals.forEach(([L_, R_, rows, o = {}], i) => {
      const luck = rnd(), T_ = rows.map(r => Array.isArray(r) ? r : [r, r, r]), z = i * .016, n = L_.length, end = [(L_[n - 2] + R_[n - 2] - L_[n - 4] - R_[n - 4]) / 2, (L_[n - 1] + R_[n - 1] - L_[n - 3] - R_[n - 3]) / 2], el = hypot(...end) || 1, broad = hypot(L_[n - 2] - R_[n - 2], L_[n - 1] - R_[n - 1]), tip = (o.tip == null ? .16 : o.tip) * broad, full = o.full == null ? .34 : o.full, fold = luck * 2 - 1, exp_ = Math.exp;
      const at = (u, s) => { const a = along(L_, s), b = along(R_, s), f = u * .5 * ((1 + .42 * full * exp_(-pow((s - .36) / .25, 2))) * (1 - .3 * pow(max(0, (s - .62) / .38), 2) * full)) + .5, push = tip * (1 - u * u) * s * s * s; return [lerp(a[0], b[0], f) + end[0] / el * push, lerp(a[1], b[1], f) + end[1] / el * push]; };
      const light = (u, s) => { const f = s * (T_.length - 1), j = min(T_.length - 2, f | 0), e = f - j, row = r => { const to = u < 0 ? r[0] : r[2], a = min(1, abs(u) * 1.2); return to > r[1] + .16 ? lerp(r[1], to + .1, a * a) : lerp(r[1], to, ease(a)); }; const t = lerp(row(T_[j]), row(T_[j + 1]), e), a = along(L_, s), b = along(R_, s), down = (b[1] - a[1]) / (hypot(b[0] - a[0], b[1] - a[1]) || 1) * u; const fade = ease(min(1, s * 2.2)) * (1 - .6 * s), line = (u - fold * .22) / .17, roll = (u * (fold < 0 ? -1 : 1) - .66) / .18; const p = [lerp(a[0], b[0], u * .5 + .5), lerp(a[1], b[1], u * .5 + .5)], high = (cy - p[1]) / R; return dim_ * (t + (high > 0 ? .3 * ease(min(1, high * 1.15)) * min(1, t * 1.4) : .1 * high) - .1 * t * (1 + down * .9) - .04 * (1 - ease(min(1, s * 1.5))) * t + fade * t * (.12 * exp_(-roll * roll) - .17 * exp_(-line * line))); };      // the light comes from above: what hangs is dimmer
      if (i) m.sheet(8, 10, (u, s) => { const p = at(u * 1.25, s * .97); return [X(p[0] + .3), Y(p[1] + .9), z - .009]; }, 0, luck, 6.2);
      m.sheet(16, 20, (u, s) => { const p = at(u * 1.12, s); return [X(p[0]), Y(p[1]), z, light(u, s)]; }, 0, luck, 4.2 + .2 * (o.thin || 0));
    });
    return m;
  };

  // name: the middle of the flower in the picture and half its size, its colours, its petals from back to front, the dark under it, and its heart
  const PLUMES = {
    skirt: [[164, 176, 34], 'white', [[[170.8, 171.3, 175.5, 165, 182.2, 161, 191.6, 163.7], [171.7, 173, 177.1, 167.8, 183.6, 165.5, 191.6, 164.6], [0.46, 0.92, 1.06, 1.01]], [[161.5, 175.3, 160.6, 168.5, 157, 164.6, 156.6, 161.1], [166.5, 174.5, 165.6, 166.8, 166.6, 160.4, 167.5, 154], [0.31, [0.94, 0.73, 0.62], [1.04, 0.94, 0.83], 1.09]], [[159.6, 176, 154.3, 173.9, 147.2, 174.7, 139.9, 181], [159.6, 178.3, 153.6, 177.6, 147.2, 179.1, 140.7, 182.9], [0.32, [0.92, 0.74, 0.37], [1.01, 0.78, 0.46], 0.74]], [[166.5, 177.3, 172.9, 175.4, 180.6, 175.6, 186.1, 178.4], [167.1, 179.2, 172.2, 181.6, 178.7, 182.7, 185.4, 181.7], [0.37, 0.74, 0.87, 0.74]]], [[164, 193.2, 36.6, 7.8, 0.95], [167.3, 201, 13.3, 6.7, 0.95], [162.9, 185.5, 24.4, 8.9, 0.85]], [164, 176.6, 5, 0.2]],
    first: [[244, 141, 33], 'white', [[[252.2, 137.4, 255, 131.7, 261.8, 128.7, 272.8, 132], [250.4, 141.6, 257.8, 136.3, 263.6, 133.8, 272.8, 133.3], [0.79, 1.1, 1.21, 1.16]], [[246.8, 144.3, 254.1, 140.1, 262.4, 137.4, 271.8, 140.2], [246.8, 148, 256.2, 146.9, 264.6, 145.3, 271.8, 142.3], [0.47, [0.89, 0.44, 0.76], [0.95, 0.42, 0.63], 0.53]], [[241, 146.4, 241, 137.7, 236.6, 130, 229.4, 124.5], [250.5, 146.4, 248.2, 134.1, 243.7, 125.2, 237.1, 117.9], [0.42, [0.59, 0.74, 0.89], [1.13, 1.21, 1.16], 1.36]], [[242.4, 144.3, 236.2, 139.5, 228.9, 137.4, 217.4, 141.2], [241.3, 148.5, 233, 145.8, 224.7, 145.3, 217.4, 145.2], [0.59, [1.15, 1.11, 0.76], [1.16, 1.11, 0.81], 1]], [[238.9, 145.3, 238.7, 151.8, 238, 156, 237.9, 159], [248.1, 145.3, 247.9, 151.8, 246.3, 156, 244.3, 159], [0.64, 0.98, 0.74, 0.32]]], [[225.7, 149.2, 20, 5.6, 0.9, 0.1], [263.5, 149.2, 23.3, 6.7, 0.9, -0.06], [242.4, 163.1, 12.2, 5.6, 0.55]], [245.7, 144.2, 5, 0.4]],
    yellow: [[322, 125, 31], 'cream', [[[320, 128.8, 318.5, 119.3, 318.5, 112.6, 320.9, 107.4], [325.9, 128.8, 325.9, 119.3, 328.8, 113.6, 331.2, 109.8], [0.11, [0.53, 0.56, 0.35], [0.84, 0.99, 0.66], [0.95, 1.21, 0.95]]], [[317, 129.8, 312.3, 127.1, 309.9, 123.2, 310.5, 120.3], [322.2, 127.8, 318.4, 121.9, 316.6, 120.1, 313.6, 119.3], [0.15, 0.6, 0.85, 0.9]], [[328.7, 128.9, 332.5, 123.8, 339.1, 122.3, 347.6, 127], [329.5, 130.1, 333.3, 125.6, 339.1, 124.1, 346.8, 127.8], [0.26, 0.74, 0.89, 0.83]], [[325.8, 130.7, 330.6, 127, 335.3, 125.6, 341, 127.9], [326.7, 132.6, 332.4, 130.6, 336.2, 129.7, 341, 128.8], [0.2, [0.9, 0.75, 0.5], [1, 0.8, 0.5], 0.7]], [[320.1, 128.9, 311.6, 127.2, 303.9, 126.4, 296.4, 127.4], [320.1, 131.6, 311.6, 129.9, 303.9, 128.9, 296.4, 128.6], [0.26, 0.78, 0.91, 0.91]], [[318.4, 130.7, 315.6, 132.6, 313.7, 136.4, 315.5, 139.3], [328.4, 128.8, 327.5, 132.6, 325.6, 136.4, 322.8, 139.7], [0.12, [0.85, 0.62, 0.8], [1, 0.85, 0.85], 0.6]]], [[325.8, 142.1, 13.3, 4.8, 0.5], [318.2, 144, 7.6, 3.8, 0.4], [337.2, 132.6, 11.4, 2.8, 0.3]], [322, 127.8, 5.5, 0.12]],
    twin: [[361, 151, 32], 'white', [[[356, 153.8, 351.3, 147.2, 347.3, 142.6, 345, 138.9], [361.5, 152.9, 360.3, 147.2, 360.8, 142.6, 361.7, 137.5], [0.4, [0.95, 0.7, 0.75], [1.12, 1.05, 1.05], 1.25]], [[361.6, 151, 366.9, 145.4, 374.9, 142, 387.3, 146], [362.6, 152.9, 368.6, 149.2, 375.6, 146.9, 386.7, 147.3], [0.5, 1.08, 1.25, 1.15]], [[353.4, 156.6, 348.7, 160.4, 346.2, 163.1, 347, 166.4], [357.4, 155.8, 354.2, 160.4, 351, 163.9, 349.4, 166.4], [0.45, 0.85, 1, 0.85]], [[360.7, 153, 366.8, 151.7, 374.8, 153.8, 381.7, 160.1], [361.6, 155.7, 366.8, 160.2, 373, 164.1, 379.9, 163.7], [0.54, [1.13, 0.97, 0.78], [1.19, 1.05, 0.82], 1.03]], [[356.8, 154.1, 350, 152.3, 342.5, 152.5, 334.1, 158.1], [356, 156.9, 348.5, 160.7, 341.7, 162.8, 334.1, 162.9], [0.52, [1.18, 1, 0.8], [1.14, 1.02, 0.8], 0.91]]], [[366.4, 162.4, 13.3, 3.8, 0.35, 0.2], [379.7, 167.2, 9.5, 2.8, 0.3], [341.7, 166.2, 10.4, 2.8, 0.25]], [358.8, 152.9, 4.5, 0.35]],
    burnt: [[355, 188, 34], 'white', [[[358.9, 190.6, 365.9, 188.8, 371, 189.7, 376, 191.4], [358.1, 196.4, 365.1, 196.7, 371, 196.8, 376, 196.1], [0.96, [0.89, 1, 1.17], [0.8, 0.92, 1.13], 0.94]], [[362, 189.2, 369.2, 181.6, 376.2, 178.3, 384, 179], [362, 191.8, 370.8, 187.9, 377.8, 186.2, 384, 184.5], [0.83, [1.19, 1.14, 0.95], 1.3, 1.25]], [[352.7, 191, 352.6, 181, 354.2, 173.1, 359.8, 168.6], [360.3, 191, 362.2, 181, 366.4, 173.1, 364.8, 167.4], [0.8, [1.23, 1.07, 0.98], 1.34, 1.34]], [[353, 188.5, 344, 184.9, 334, 184.6, 325.9, 188.7], [353, 194, 344, 193.3, 334, 193.7, 325.9, 192.4], [0.96, [1.28, 1.16, 0.9], [1.34, 1.2, 0.92], 1.22]], [[346.5, 194, 343.5, 197.5, 344.2, 203, 348.1, 208.6], [356.5, 194, 355.2, 199.1, 353.7, 204.4, 350.5, 208.9], [0.82, [0.91, 1.1, 0.87], [0.77, 0.94, 0.75], 0.48]]], [[370, 201, 20, 6, 0.75], [350, 211, 12, 4, 0.4], [330, 197, 12, 4, 0.4]], [356, 191, 5, 0.7]],
    double: [[427, 134, 36], 'pink', [[[420.9, 133.8, 420.9, 126.2, 422, 121.4, 423, 118.6], [426.5, 133.8, 426.5, 126.2, 425.9, 121.4, 425.3, 118.6], [0.15, 0.3, 0.45, 0.5], { thin: 1 }], [[426.5, 131.4, 431.6, 119.1, 438.9, 115.4, 458.2, 116.2], [429.4, 134.2, 436.3, 126.2, 444.7, 124, 458.2, 119.1], [0.21, [0.68, 0.62, 0.56], [0.83, 0.63, 0.44], [0.59, 0.5, 0.37]]], [[418.3, 133.8, 414.7, 125.7, 411.9, 121.4, 413.1, 118], [424.3, 132.8, 421.6, 123.7, 420.8, 119.4, 419, 116.6], [0.2, 0.65, 0.98, 1.05]], [[428.9, 132.8, 436, 126.9, 443.9, 124.6, 452.8, 124.7], [429.9, 134.7, 437.9, 131.4, 444.9, 130, 452.8, 129.1], [0.25, 0.85, 1, 0.9]], [[417.5, 132, 408.9, 127.9, 402.3, 127.5, 394.7, 131.1], [417.5, 134.6, 408.9, 134.4, 402.3, 135.2, 395.6, 134.5], [0.3, 0.75, 0.95, 0.95]], [[418.2, 134.7, 415, 141.4, 414.5, 147, 417.5, 152.7], [430.1, 133.7, 433.8, 140.4, 433.3, 147, 426.4, 152.7], [0.35, 0.56, 0.52, 0.4], { thin: 1.2 }], [[425.1, 133.7, 431.8, 133.2, 436.5, 134.6, 440.3, 136.6], [425.1, 136.7, 431.8, 137.2, 436.5, 138.1, 440.3, 138.1], [0.3, 0.8, 0.85, 0.6]], [[418, 133.7, 411, 135.4, 410.1, 140.2, 413.4, 144.2], [424.6, 134.8, 422.1, 138.7, 420.1, 142.5, 417.8, 144.7], [0.35, 0.92, 1.05, 0.8]]], [[406.1, 139.5, 12.3, 3.8, 0.35], [439.4, 141.4, 11.4, 3.8, 0.3]], [424.1, 132.8, 6, 0.15]],
    reed: [[463, 115, 29], 'peach', [[[468.4, 113.9, 471.4, 108.1, 478.4, 105.6, 487.4, 111], [469.2, 115.7, 473.2, 111.5, 479.2, 110, 488.2, 113.6], [0.42, 0.8, 0.85, 0.59]], [[463.4, 116.8, 463.9, 109.1, 462.5, 103.4, 462.9, 100.2], [468.2, 116.8, 468.2, 109.1, 469.1, 103.4, 468.7, 100.2], [0.32, 0.68, 0.87, 0.81]], [[462.3, 115.7, 454.3, 113.9, 445.3, 112.9, 436.3, 113.9], [462.3, 117.7, 454.3, 116.7, 445.3, 116.2, 436.3, 116.7], [0.65, 1.13, 1, 0.69]], [[462.3, 116.4, 469.3, 113, 478.3, 109.5, 488.3, 115.9], [463.3, 118.7, 470.3, 118.6, 479.3, 118.6, 488.3, 118.7], [0.55, 0.92, 1.1, 0.97]], [[459.4, 116.8, 453.6, 120, 451.1, 124.4, 452.8, 129], [462.2, 118.8, 460.3, 123.8, 457.8, 128.2, 454.7, 130.9], [0.55, 0.93, 0.86, 0.52]]], [[471.3, 122.8, 19, 5, 0.55]], [464.3, 116.3, 3.5, 0.4]],
    peach: [[493, 151, 32], 'peach', [[[488.7, 156.2, 491.1, 146.2, 492.6, 137.3, 496.1, 130.4], [497.3, 156.2, 499.9, 145.2, 505.4, 139.1, 507.9, 132], [0.05, 0.25, 0.59, 1.31, 1.5]], [[489, 153.3, 484.2, 144.5, 478.4, 142.1, 467.8, 147.5], [490, 155.6, 482.3, 152.1, 474.6, 150.6, 467.8, 149.8], [0.45, [1.43, 1.23, 1.16], 1.41, 1.2]], [[495, 156.5, 501.3, 147.6, 508.5, 142.8, 517.1, 149.4], [495, 158.4, 503.7, 156.8, 511.5, 157.1, 517.9, 157], [[0.14, 0.17, 0.14], 0.82, [1.19, 1.32, 1.06], [1.28, 1.63, 1.28]]], [[489.1, 155.3, 482.5, 156.8, 478.4, 162, 474.1, 166.9], [493.9, 158.1, 491, 161.6, 486, 165.8, 479.8, 166.9], [0.33, [0.94, 0.77, 0.7], [0.94, 0.85, 0.8], 0.75]], [[494.6, 158.1, 497.3, 163.3, 499.8, 166.6, 503, 168.7], [500.4, 157.3, 504.8, 160.8, 506.9, 164.1, 506.3, 168.2], [0.44, 0.97, 0.89, 0.59]]], [[478, 171.2, 14, 4, 0.35], [506, 173.2, 12, 4, 0.35], [480, 155.2, 12, 3, 0.3]], [493, 155.2, 5, 0.1]],
    far: [[461, 56, 23], 'white', [[[457.9, 52.2, 455.3, 48.9, 451.8, 46.7, 448.7, 47.6], [455.8, 54.8, 452.2, 52.6, 449.7, 49.8, 449.2, 49.3], [0.75, 1.19, 1.38, 1.38]], [[456, 53.3, 459.5, 48.3, 466, 46, 471.2, 45.9], [466, 52.1, 467.2, 50.5, 468.9, 48.9, 471.7, 47.6], [[0.47, 0.6, 0.47], [0.85, 1.08, 0.85], [1.08, 1.38, 1.08], [1.08, 1.38, 1.08]]], [[455.4, 50, 451.3, 54.7, 450.8, 61.4, 453.6, 65.9], [468.7, 49.2, 471.6, 54.7, 471.9, 60.2, 464.8, 65.3], [0.53, 0.58, 0.6, 0.48], { thin: 0.6 }], [[454.7, 56.5, 449.5, 54.5, 445.3, 55.5, 440.7, 58.5], [452.8, 60.3, 448.6, 59.2, 444.4, 58.3, 441.2, 59.4], [0.64, 1.07, 1.18, 0.96]], [[469.3, 54.7, 473, 51.2, 476.2, 52, 481.2, 56.4], [469.3, 56.2, 473.5, 55.4, 477.5, 55.6, 480.8, 56.9], [0.75, 1.12, 1.23, 1.07]]], [[461, 66.7, 16.6, 4.2, 0.3]], [461, 56.3, 6, 0.4]],
    tuft: [[535, 49, 29], 'pink', [[[528.9, 55, 529.7, 45, 529.3, 36, 530.8, 31], [539.1, 55, 538.8, 45, 539.2, 36, 537.7, 31], [0.05, 0.2, 0.39, 0.93, 1.63], { tip: 0.1 }], [[528.1, 52, 522.1, 46.1, 517.6, 41.5, 514.8, 39.6], [531.9, 51, 527.6, 44.2, 524.1, 40.1, 519.4, 38.2], [0.27, 0.86, 1.07, 1.12]], [[531, 52.9, 523, 50.9, 517, 52.4, 512, 55.9], [531, 55.6, 523, 55.1, 518, 56.1, 513, 57.6], [0.21, 0.49, 0.59, 0.49]], [[539, 51.1, 545.5, 44.3, 550, 41.9, 556.5, 48.3], [540, 52.9, 546.5, 49.9, 551, 49.4, 556.5, 49.7], [[0.34, 0.3, 0.26], [1.24, 1.09, 0.94], [1.52, 1.33, 1.14], [1.38, 1.21, 1.04]]], [[536, 52.8, 543.5, 50.7, 550, 54, 557.4, 58.5], [536, 58.2, 543.5, 59.3, 550, 59.4, 557.4, 60.1], [0.18, [0.58, 0.68, 0.79], [0.65, 0.79, 0.87], 0.66]], [[526.7, 54, 524.1, 56.9, 523.5, 60.9, 526.8, 66], [536.3, 55, 537.4, 60.1, 537.5, 64.1, 533.2, 67], [0.37, [1.12, 0.75, 0.8], [1.12, 0.94, 0.91], 0.91]]], [[541, 65, 14, 4, 0.35], [517, 61, 9, 4, 0.25]], [534, 53, 5.5, 0.08]],
    blush: [[584, 34, 28], 'blush', [[[575.7, 29.1, 571.5, 25.5, 568.4, 23.4, 566.3, 22.9], [576.7, 30.7, 572.6, 27.1, 569.4, 25, 566.8, 24.1], [0.2, 0.45, 0.97, 1.37]], [[577.8, 32.3, 575.7, 28.1, 576.7, 23.9, 578.8, 20.8], [583, 32.3, 581.9, 27.1, 582.4, 22.9, 583, 20.8], [0.13, 0.21, 0.32, 0.74]], [[581.3, 32.2, 582, 26.6, 580.6, 22.1, 579.3, 19], [586.7, 31.3, 589.5, 26.6, 589.3, 23.1, 586.3, 20.7], [0.1, [0.31, 0.73, 0.63], [1.02, 1.44, 1.07], [1.28, 1.63, 1.28]]], [[586.1, 31.2, 591.3, 27.2, 597.5, 27.9, 606.2, 35.2], [586.1, 33.3, 592.3, 31.3, 598.5, 32.6, 606.2, 36.7], [[0.27, 0.35, 0.27], [1.03, 0.83, 0.6], [1.14, 1.11, 0.76], [1.09, 1.38, 1.09]]], [[586.1, 34.3, 592.3, 33.5, 599.6, 35.4, 606.9, 38], [586.1, 36.4, 592.3, 35.7, 599.6, 37.5, 605.8, 39.5], [0.32, 0.74, 0.69, 0.42]], [[578.8, 31.2, 571.5, 29.1, 566.3, 29.7, 561.6, 34.3], [578.8, 33.3, 572.6, 32.3, 567.4, 32.6, 563.2, 34.9], [[0.29, 0.37, 0.29], [1.04, 1.33, 1.04], [1.22, 1.55, 1.22], [1.1, 1.39, 1.1]]], [[577.8, 33.3, 569.4, 33.8, 566, 37.3, 569.8, 42.7], [579.8, 34.3, 579.8, 38.4, 577.5, 42.5, 573.4, 43.8], [0.29, 0.83, 0.93, 0.59]], [[579.8, 34.9, 580.4, 39.5, 581.9, 44.7, 586.1, 47.9], [588.2, 34.3, 590.8, 38.5, 590.2, 43.7, 589.2, 47.3], [0.22, 0.75, 0.75, 0.39]]], [[592.3, 45.8, 17.7, 5.2, 0.4], [573.6, 46.8, 10.4, 3.1, 0.25]], [583, 32.8, 4, 0.1]],
    cream: [[592, 74, 29], 'peach', [[[589.1, 74.4, 587.3, 67.7, 584.4, 63.9, 582.1, 61.1], [593.5, 74.4, 592.7, 67.7, 590.9, 63.2, 588.2, 60.1], [0.23, 0.62, 1.13, 1.3]], [[593.1, 74.7, 599, 70, 606.4, 68.5, 616.5, 72], [593.7, 75.9, 600.2, 73, 607, 72.6, 615.9, 73.4], [[0.22, 0.26, 0.3], [0.75, 0.87, 0.99], [0.82, 0.96, 1.09], [0.71, 0.83, 0.94]]], [[593, 76.5, 599.8, 75.9, 607.3, 77.8, 615.6, 82.2], [593, 78.3, 601.3, 79.5, 608, 81.4, 614.9, 83.6], [0.36, 1.07, 0.98, 0.68]], [[590.1, 74.6, 580.6, 71.4, 573, 71, 566.4, 74.1], [590.1, 76.9, 580.6, 74.9, 573, 74.8, 566.4, 75.6], [0.3, 1.05, 1.15, 1.1]], [[590.8, 78.2, 592, 82.8, 592.9, 84.8, 594.3, 86.7], [594.2, 78.2, 596.7, 82.1, 597.3, 84.8, 596.3, 86.7], [0.4, 1.02, 1, 0.8]], [[588.2, 76.3, 582.9, 79.3, 580.5, 82.8, 581.7, 86.4], [592.9, 76.3, 590.3, 80.6, 587.9, 84.2, 585, 86.4], [0.4, 1.15, 1.19, 0.9]]], [[602.5, 85.8, 13.3, 3.8, 0.4], [574.9, 79.1, 9.5, 2.8, 0.25]], [592, 75.8, 4.5, 0.2]],
    white: [[558, 101, 30], 'white', [[[554.3, 104.8, 553.9, 96.3, 552.5, 89.6, 554.8, 83.4], [560.3, 104.8, 560.7, 96.3, 563.5, 89.6, 562.6, 83.4], [0.25, 0.6, 1.1, 1.22]], [[558.1, 104, 565.8, 97.5, 573.3, 95.2, 582.7, 98.7], [558.9, 105.6, 567.3, 100.3, 574.1, 98.7, 582.7, 99.9], [0.4, 1.05, 1.12, 1]], [[558, 104.9, 567.5, 101.1, 575.1, 101.6, 582.7, 105.8], [558.9, 107.6, 567.5, 105.7, 575.1, 105.7, 581.8, 107.1], [0.4, [0.8, 1, 0.95], 1.02, 0.9]], [[557.1, 104.7, 552.4, 99.4, 545.8, 98, 534.2, 101.9], [556.1, 108.3, 549.3, 103.5, 542.7, 102.6, 535.2, 103.4], [0.4, 1.05, 1.15, 1.05]], [[556.9, 106.7, 562.6, 114.4, 568.5, 118, 575.5, 118.9], [561, 106.2, 568.7, 109.3, 573.6, 113.9, 576.6, 118.4], [0.51, 1.22, 1.36, 1.19]], [[555.2, 107.7, 549.8, 109.8, 545.5, 115.8, 547.1, 122], [559.8, 107.7, 558.9, 114.3, 555.6, 119.4, 550.8, 122.4], [[0.4, 0.5, 0.4], [0.95, 1.21, 0.95], [1.06, 1.34, 1.06], [0.92, 1.18, 0.92]]]], [[559.9, 121, 14.3, 2.8, 0.25], [542.8, 105.8, 10.4, 2.8, 0.3]], [558, 105.3, 4.5, 0.3]],
    star: [[584, 145, 29], 'pink', [[[584.5, 145.8, 580, 139.8, 576.7, 134.8, 577.4, 131], [588.2, 145.1, 585.9, 138.3, 584.2, 133.4, 580.4, 130.6], [0.14, 0.6, 0.87, 0.87]], [[586.3, 145.9, 587.7, 139.5, 589.1, 134.9, 591.9, 132.7], [589.3, 145.9, 593.6, 141, 597.9, 137.1, 600.8, 133.1], [0.12, 0.56, 0.78, 0.76]], [[586.9, 145.6, 577.3, 142.6, 569.7, 141.2, 562.3, 145.4], [586.9, 148.2, 577.3, 147.1, 569.7, 146.3, 562.9, 146.4], [0.14, [0.74, 0.66, 0.83], [0.87, 0.74, 0.85], 0.74]], [[586.2, 147.6, 592.2, 152.5, 598.2, 155.7, 604.9, 156.4], [588.4, 146.2, 595.9, 146.6, 601.9, 149.1, 605.6, 153.4], [0.17, 0.74, 0.89, 0.68]]], [[578.3, 152.1, 17.1, 3.8, 0.35], [595.4, 160.2, 11.4, 2.8, 0.25]], [586.9, 146.4, 5, 0.1]],
    crowd: [[675, 118, 32], 'blush', [[[682.8, 120.4, 689.5, 120.5, 696.1, 122.4, 701.8, 125.9], [682.8, 127, 689.5, 129.7, 696.1, 131.6, 701.8, 131], [0.45, 0.56, 0.52, 0.4], { thin: 0.6 }], [[666.7, 116.2, 658.1, 112.5, 652.4, 110.6, 648.7, 111.5], [666.7, 117.9, 658.1, 115, 652.4, 113.5, 649.5, 113.1], [0.3, 0.7, 1, 0.95]], [[668.9, 118.9, 666.1, 110.3, 662.5, 106.5, 662.2, 104.1], [674, 118.1, 672, 109.5, 670, 105.7, 666.4, 102.9], [0.17, 0.73, 1.13, 1.3]], [[672.4, 118.9, 672.4, 110.4, 672.4, 105.7, 675.3, 102.8], [680, 118, 682.8, 111.3, 684.7, 107.5, 682.8, 102.8], [0.17, 0.79, 1.24, 1.41]], [[669.5, 121.1, 661, 121.1, 654.4, 121.4, 650.5, 122.2], [669.5, 125.3, 661.9, 126.9, 656.1, 126.4, 652.2, 124.7], [0.3, 0.42, 0.42, 0.35], { thin: 0.5 }], [[677.1, 119.2, 684.8, 117.9, 691.4, 117.1, 695.2, 118.6], [677.1, 123.4, 684.8, 123.3, 691.4, 124.2, 695.2, 126.9], [0.35, 0.86, 0.87, 0.67]], [[674.3, 120.2, 680.9, 122.1, 686.5, 124.5, 690.4, 127.6], [674.3, 123.9, 680.1, 127.2, 684.9, 129.5, 689.6, 129.7], [0.35, [0.8, 1, 1], 1.1, 0.95]], [[670.5, 118.9, 661.9, 117, 655.3, 116.6, 647.8, 120.6], [670.5, 121.4, 661.9, 119.9, 655.3, 119.9, 648.5, 122.1], [0.26, 0.87, 0.96, 0.83]], [[666.2, 121.7, 664.5, 125.7, 666.3, 130.3, 669.8, 133.6], [672.9, 120.9, 673.7, 126.5, 674.7, 130.3, 674, 133.2], [0.3, 0.87, 0.91, 0.7]]], [[658.1, 131.3, 17.1, 4.8, 0.65], [684.8, 133.2, 13.3, 3.8, 0.45], [701.8, 132.3, 8.5, 2.5, 0.6, 0.2]], [673.3, 118.5, 5.5, 0.15]],
    lone: [[632, 188, 29], 'blush', [[[627, 180.3, 626.3, 184.1, 626.1, 187.9, 626.8, 190.7], [633.3, 181, 634, 184.8, 633.2, 188.6, 632.5, 191.4], [0.46, 0.46, 0.51, 0.55]], [[630.2, 185.8, 631.2, 179.6, 631.4, 176.4, 632.9, 173.9], [635.8, 185, 639.2, 179.6, 642.5, 177.2, 641.6, 174.3], [0.36, 0.81, 1.14, 1.25]], [[629.9, 184.3, 622.2, 177.9, 615.4, 176.2, 608.8, 176.5], [631.3, 186.4, 622.9, 181.4, 615.4, 178.4, 608.8, 177.2], [0.46, 0.95, 0.92, 0.68]], [[631.7, 187.2, 640.2, 182.7, 646.9, 182.6, 657.1, 188.8], [632.4, 189.3, 640.9, 186.2, 647.6, 185.8, 656.4, 189.1], [0.32, 0.92, 1.03, 0.92]], [[634.4, 188, 642.9, 188.8, 648.8, 191.2, 654, 194.8], [634.4, 190.4, 642.2, 192, 647.2, 194.3, 653.2, 196], [0.32, 0.83, 0.92, 0.78]], [[633.3, 189.9, 640, 193, 644.6, 195.8, 648.5, 199.3], [632.6, 191.3, 639.3, 195.8, 643.2, 198.7, 647.8, 200.4], [0.32, 0.83, 0.88, 0.74]], [[630.4, 187.8, 625.4, 190, 624.3, 194.7, 628.2, 199.2], [636.5, 188.6, 636.8, 193.1, 635, 197, 632, 200], [0.43, 0.87, 0.87, 0.62]]], [[640.1, 202, 15.2, 3.8, 0.3], [618.3, 186.8, 9.5, 4.8, 0.35]], [632.5, 187.3, 4, 0.3]],
    fan: [[583, 276, 38], 'peach', [[[576, 281.5, 574.6, 271.2, 573.1, 261.6, 570.3, 253.4], [586, 280.4, 588, 268.9, 589.9, 260.4, 592.1, 253.4], [0.06, 0.2, 0.37, 0.73, 1.46], { tip: 0.04 }], [[577.6, 280.5, 571.9, 272, 565.2, 266.9, 557.7, 271.1], [577.6, 283.3, 568.2, 279.5, 560.6, 278.5, 556.8, 276.6], [0.32, 0.97, 1.19, 1.08]], [[583.5, 278.2, 592.7, 266.9, 600.6, 262.5, 614.9, 273], [582.3, 281.8, 595.9, 275.3, 605.2, 273.2, 614.9, 273.7], [0.16, [0.86, 0.76, 1.03], [1.19, 1.08, 1.08], 1.13]], [[579.5, 279.5, 568.3, 277.7, 559.9, 277.8, 553, 281], [581.5, 282.4, 573.6, 285.8, 566.5, 289.3, 556.8, 290], [[0.44, 0.55, 0.44], [1.07, 1.37, 1.07], [1.17, 1.49, 1.17], [0.95, 1.21, 0.95]]], [[580.3, 280.5, 582.3, 285.2, 587.6, 292.5, 594.2, 297.7], [588.3, 278.6, 596.1, 283.2, 599.4, 289.6, 599.2, 296.7], [[0.29, 0.34, 0.29], [0.94, 1.11, 0.94], [1.08, 1.27, 1.08], [0.83, 0.98, 0.83]]]], [[565.3, 294.8, 17.1, 4.8, 0.65, 0.1], [595.7, 301.4, 11.4, 3.8, 0.55], [602.4, 278.6, 13.3, 3.8, 0.3]], [581.4, 279.6, 5, 0.1]],
    bright: [[642, 264, 38], 'white', [[[639.2, 268.4, 636.6, 256.1, 636.2, 246.6, 638.4, 238], [644.5, 268.4, 647.6, 256.1, 647.6, 246.6, 644.9, 238], [0.5, 1.02, 1.25, 1.3]], [[641.4, 267.4, 652.3, 259.9, 663.2, 259, 675.9, 269.1], [642.4, 270.8, 654.2, 266.9, 664.2, 270.4, 676.9, 278], [0.5, [1.14, 1.04, 0.8], [1.32, 1.26, 1.11], 1.33]], [[642.4, 270.4, 652.2, 269.2, 661.1, 272.4, 672, 280.3], [642.4, 272.6, 653.1, 275.7, 662, 280.2, 671.1, 283.8], [0.55, [0.9, 1.05, 1.05], 1.2, 1.1]], [[642.3, 267.6, 632.9, 258, 624.5, 254.1, 608.7, 256.4], [641.4, 270.2, 632, 262.8, 623.6, 259.8, 609.5, 258.6], [0.68, 1.36, 1.41, 1.24]], [[639.8, 269.4, 632.7, 273.3, 628.9, 281.8, 633.2, 290.3], [647.7, 269.4, 650.1, 276.8, 648.2, 284.4, 642, 291.2], [0.83, [1.04, 1.28, 1.13], [0.73, 1, 0.86], [0.43, 0.53, 0.5]]]], [[645.2, 292.2, 19, 3.8, 0.3], [618.6, 263.7, 12.3, 2.8, 0.3]], [642.4, 268.4, 4, 0.5]],
    tall: [[681, 338, 41], 'rose', [[[680, 340.1, 686.2, 330.9, 697.1, 329.5, 711, 338.3], [681, 342.9, 689.8, 338.6, 699.9, 338.5, 711, 343.2], [0.04, [0.58, 0.22, 0.24], [0.74, 0.32, 0.32], [0.64, 0.44, 0.4]]], [[674.2, 341, 667.2, 325, 659.1, 314.1, 659, 305.3], [680.8, 340, 680, 325, 678.6, 313.1, 674.6, 304.8], [0.05, [0.26, 0.23, 0.2], [0.57, 0.5, 0.43], [1.19, 1.04, 0.89], [1.4, 1.23, 1.05]]], [[679, 341.3, 667.5, 339.6, 658.1, 338.9, 649.5, 344.4], [679, 344.7, 667.5, 346.3, 658.9, 349.8, 649.5, 351.1], [0.05, [0.57, 0.44, 0.39], [0.75, 0.6, 0.51], 0.7]], [[680, 342.3, 692.1, 339.9, 702.9, 341.5, 712.8, 347.3], [680, 345.2, 692.9, 344.6, 702.1, 347, 711.2, 350.7], [0.05, [0.64, 0.58, 0.48], [0.75, 0.63, 0.52], 0.66]], [[676.9, 343, 676.6, 350.4, 677.4, 359.8, 683.6, 368.6], [686.1, 343, 692.5, 349.5, 697.1, 358.9, 696.2, 368.1], [[0.24, 0.3, 0.24], [0.7, 0.89, 0.7], [0.83, 1.06, 0.83], [0.79, 1, 0.79], [0.56, 0.71, 0.56]]]], [[692, 375, 11, 5, 1], [657, 355, 16, 4, 0.55], [706, 354, 11, 4, 0.4]], [679, 341.5, 5, 0.04]],
    last: [[637, 375, 41], 'rose', [[[634.8, 388.2, 641.9, 375.3, 653.3, 368.6, 669.9, 375.3], [635.4, 389.4, 645.5, 386.7, 656.7, 387.5, 667.1, 387.5], [0.07, [0.41, 0.31, 0.67], [0.58, 0.35, 0.83], [0.58, 0.43, 0.77]]], [[630.4, 387.7, 623.8, 369.4, 616.1, 358, 615.5, 350.4], [636.8, 386.9, 635.5, 370.2, 633.9, 358.8, 628.8, 348.8], [0.08, [0.32, 0.41, 0.32], [0.72, 0.92, 0.72], [1.05, 1.33, 1.05], [1.14, 1.46, 1.14]]], [[634.6, 385.9, 624.1, 378.3, 613.6, 376, 603.1, 383.2], [634.6, 389.7, 623.1, 392.3, 614.6, 397, 604.1, 395.3], [0.1, [0.63, 0.37, 0.63], [0.75, 0.47, 0.57], 0.63]]], [[614.6, 399.8, 20, 5, 0.65, -0.06], [654.6, 392.8, 20, 5, 0.6], [637.6, 396.8, 9, 6, 0.4]], [635.6, 387.8, 5, 0.04]],
    great: [[483, 331, 42], 'shell', [[[479.2, 339, 479.1, 323.7, 477.5, 310.6, 482.4, 299.4], [485.8, 339, 488.9, 324.7, 495.7, 311.5, 495.4, 299.4], [0.02, 0.15, 0.33, 0.68, 1.06]], [[483, 334.9, 469.7, 325.1, 459.3, 320.7, 445, 325.9], [483, 338, 469.7, 336.8, 457.5, 336.4, 445, 333.3], [0.11, [0.64, 0.42, 0.61], [0.7, 0.53, 0.69], 0.69]], [[481, 334.8, 496.8, 325.5, 508.4, 320.8, 523.2, 326.8], [481, 338.1, 494.5, 332.7, 506.2, 335.8, 519.8, 341.3], [0.12, [0.45, 0.43, 0.87], [0.54, 0.54, 0.73], [0.5, 0.52, 0.47]]], [[481.2, 335, 467.7, 341.7, 458, 346.9, 449.8, 353.6], [483.8, 336.8, 474, 347.1, 466, 354, 456.1, 358.9], [0.12, [0.66, 0.55, 0.6], [0.79, 0.73, 0.69], 0.76]]], [[499.3, 344.1, 25.5, 9.2, 0.6, 0.1], [461.6, 363.5, 16.3, 5.1, 0.4], [461.6, 340, 14.3, 3.1, 0.3]], [482, 335.9, 4.5, 0.08]],
    lemon: [[450, 290, 32], 'cream', [[[451, 289.9, 451.6, 281.5, 453.3, 274.2, 456.3, 268.3], [457.4, 289.9, 459.5, 281.5, 461.5, 275.1, 462.7, 269.7], [0.04, 0.24, 0.42, 0.84]], [[449.7, 287, 444.5, 278.1, 435.5, 270.3, 421.7, 276.2], [448.7, 289.8, 440.9, 282.7, 431.9, 280.5, 421.7, 282.6], [[0.29, 0.23, 0.18], [1.21, 1.05, 0.87], [1.5, 1.17, 0.87], [1.21, 0.99, 0.78]]], [[450.7, 290.5, 460.7, 288.1, 468.7, 286.3, 479.7, 292], [450.7, 292.3, 459.7, 292.7, 467.7, 295.5, 479.7, 295.3], [0.22, 0.94, 0.98, 0.62]], [[447, 288.5, 442.7, 293.6, 441.7, 300, 444.8, 307.1], [455.4, 291.8, 452.1, 297.9, 450, 303.2, 447.3, 307.4], [0.27, [0.85, 0.81, 0.72], 0.68, 0.36]]], [[430.7, 288.9, 17, 5, 0.6], [462.7, 300.9, 18, 5, 0.5]], [451.7, 289.4, 5, 0.08]],
    curl: [[382, 288, 31], 'dusk', [[[376.2, 292.6, 371.3, 285.4, 366.8, 279.6, 364.2, 273.3], [379.3, 292.1, 376.2, 283.7, 375.7, 277.5, 375.7, 271.6], [0, [0.35, 0.25, 0.19], [0.54, 0.47, 0.42], 0.57]], [[381.9, 291.9, 384.1, 281.1, 389.2, 275.8, 398, 272.6], [383.3, 291.9, 385.7, 282.2, 390.4, 277.5, 398, 274.2], [0.02, 0.29, 0.54, 0.58]], [[375.1, 293.8, 376.1, 298.7, 377.1, 300.9, 378.7, 302.8], [380.4, 293.8, 379.8, 298.7, 380.1, 300.7, 380.3, 302.6], [0.04, 0.5, 0.58, 0.38]], [[377.3, 295.3, 386.4, 297.8, 392.9, 299.8, 399.5, 302.7], [377.3, 298.1, 385.7, 301, 392.2, 302.6, 398.8, 304.1], [0.03, [0.35, 0.59, 0.38], [0.38, 0.64, 0.42], 0.49]]], [[386, 305.5, 18.4, 4.8, 0.5], [370.5, 300.6, 8.7, 3.9, 0.4]], [379.2, 290.9, 6.5, 0.02]],
    dusk: [[344, 305, 33], 'dusk', [[[337.5, 301.2, 334.5, 293.7, 335.7, 288.1, 339.8, 283.7], [342, 301.2, 340, 293.7, 342, 287.2, 346.2, 282.8], [0.09, 0.32, 0.36, 0.27], { thin: 0.8 }], [[341.8, 300.2, 343.7, 293.1, 346.6, 288, 349.4, 284.9], [343.8, 300.2, 346.9, 293.1, 350.2, 288.9, 352.5, 285.9], [0.05, 0.27, 0.32, 0.23], { thin: 0.9 }], [[341.4, 300.3, 351.6, 291.5, 361.8, 287.2, 375.6, 291.7], [343.2, 302.2, 353.3, 296.4, 363.3, 293.3, 375.6, 292.9], [0.07, [0.54, 0.46, 0.82], [0.77, 0.68, 0.95], [0.73, 0.57, 0.73]]], [[340.2, 301.6, 333.1, 298.7, 326.9, 300.2, 320.6, 305.2], [340.2, 305, 333.1, 306, 326.9, 306.2, 320.6, 306.4], [0.09, 0.5, 0.68, 0.45]], [[343.7, 305.1, 349.5, 313.6, 355, 321.8, 360.5, 327.8], [346, 304, 356.5, 308.2, 364.2, 316.4, 365.9, 325.1], [[0.3, 0.24, 0.3], [0.85, 0.59, 0.71], [0.78, 0.58, 0.7], [0.48, 0.38, 0.48]]]], [[331.1, 312.5, 20.4, 6.1, 0.55], [361.7, 302.3, 14.3, 5.1, 0.4], [365.7, 330.8, 10.2, 4.1, 0.3]], [341.8, 302.3, 5, 0.02]],
    ember: [[293, 350, 33], 'dusk', [[[291.4, 355.3, 294.3, 343.6, 296, 335.7, 297.6, 330.8], [302.1, 357, 305, 345.2, 304.3, 337.4, 301.7, 332.5], [0.08, 0.16, 0.18, 0.1], { thin: 1.4 }], [[289.2, 353.5, 283.1, 344.4, 282.6, 336.6, 287, 330.6], [294.4, 354.9, 293.4, 344.4, 293, 336.6, 292.6, 329.9], [[0.13, 0.09, 0.13], [0.49, 0.3, 0.45], [0.67, 0.51, 0.81], [0.67, 0.45, 0.67]]], [[303.1, 356.9, 309, 354.4, 315.8, 353.6, 323.5, 355.5], [303.1, 357.9, 309, 357.5, 315.8, 357.7, 322.8, 357.3], [0, 0.22, 0.34, 0.3]], [[295.1, 354.3, 284.7, 354.4, 276, 357.3, 269.1, 362.1], [300.3, 361, 289.9, 365.1, 279.8, 365, 269.8, 364], [[0.09, 0.08, 0.11], [0.37, 0.28, 0.33], [0.31, 0.25, 0.28], [0.18, 0.16, 0.24]]]], [[293.3, 368.9, 29.4, 6.9, 0.65]], [297.2, 356.2, 5, 0.02]],
    pale: [[92, 288, 34], 'mist', [[[87.8, 292.3, 80.9, 292.4, 73.8, 294.1, 66.6, 297.5], [87.8, 294.3, 80.9, 294.8, 73.8, 297.1, 67.6, 299.4], [0.4, 0.42, 0.42, 0.35], { thin: 1 }], [[89.3, 291.2, 86.3, 281.7, 81.4, 275.2, 77.4, 270.6], [95.5, 290.3, 94.2, 280.8, 92.8, 273.5, 91.5, 265.3], [0.32, [0.69, 0.52, 0.46], [0.83, 0.74, 0.64], 0.9], { tip: 0.04 }], [[91, 289.5, 82.4, 286.1, 74, 285.7, 60.5, 294.6], [91.8, 291, 82.4, 288.5, 74, 288.3, 61.3, 295.8], [0.37, 0.74, 0.88, 0.79]], [[94.9, 289.2, 103.2, 280.2, 112.3, 275.5, 123.3, 278.7], [96, 291.3, 105, 285.3, 113.1, 282.9, 123.3, 280.8], [[0.57, 0.5, 0.43], [1.02, 0.89, 0.77], [1.09, 0.96, 0.82], [0.73, 0.64, 0.55]]], [[87.7, 290.2, 87.7, 295, 88.6, 298.8, 90.5, 302.6], [96.1, 290.2, 95.6, 295, 94.7, 298.8, 93.3, 302.6], [0.7, 1.02, 0.87, 0.51]], [[95.4, 288.1, 98.7, 297.1, 100.8, 305.3, 104.6, 315.6], [100.7, 287.2, 106.6, 293.6, 109.5, 302.7, 110.8, 314.8], [0.58, [1, 0.9, 0.79], [0.9, 0.8, 0.71], 0.59]]], [[79.7, 299.4, 15.3, 5.1, 0.35], [116.4, 289.2, 13.3, 4.1, 0.3]], [92.9, 289.7, 5, 0.35]],
    sun: [[107, 317, 36], 'honey', [[[104.7, 324.6, 102.9, 309.1, 100.1, 297.4, 100.4, 290.3], [109.3, 324.6, 110.9, 309.1, 110.5, 298.2, 107.3, 288.8], [0.02, 0.32, 0.67, 0.77]], [[107.7, 323.8, 113.6, 309.2, 122.3, 301.7, 134.1, 304], [109.2, 325.4, 118.7, 317.5, 126.8, 314, 136.1, 311.4], [0.02, [0.37, 0.37, 0.53], [0.64, 0.64, 0.61], 0.69]], [[108.5, 323, 98, 314.1, 89.3, 312.6, 77.9, 320], [108.5, 325.7, 98, 321.1, 88.5, 320.4, 77.9, 321.6], [0.06, [0.64, 0.63, 0.53], [0.59, 0.62, 0.58], [0.46, 0.53, 0.61]]], [[107.7, 325.1, 117.8, 323.5, 126.2, 324.1, 137.5, 329.6], [108.3, 327, 117.1, 331.3, 125.6, 334.2, 136.8, 335.3], [0.05, [0.43, 0.56, 0.54], [0.49, 0.59, 0.57], [0.37, 0.44, 0.5]]], [[104.9, 324.6, 99.5, 329, 96.6, 335.9, 94.1, 341.7], [111, 325.5, 110, 331.6, 106.2, 337.7, 98.5, 340.8], [0.08, [0.75, 0.63, 0.56], [0.78, 0.67, 0.58], 0.62]]], [[116, 340.8, 20.9, 5.7, 0.4], [89.5, 325.6, 13.3, 4.8, 0.35], [121.8, 318.9, 9.5, 2.8, 0.3]], [107.5, 324.1, 5, 0.02]] };
  // the trees that lie in the water: boughs of small leaves, dark, with holes the sky comes through. They are painted on the same sheet as the sky: no light, and hardly any wind, so that they keep their shape
  const TREES = whole => {
    const out = [], [rnd, near, bell] = dice(6120), P = 421, leaf = (x, y, long_, an, k = 0, much = .8, rough = .5) => out.push([x / P, y / P, long_ / P, long_ * near(.3, .5) / P, an, much, .8, 1, k, rough, 0]);
    // from here to there: a twig with leaves on both sides, thicker where it starts
    const bough = (x0, y0, x1, y1, n, wide, size = 4) => { const an = atan2(y1 - y0, x1 - x0); for (let i = 0; i < n; i++) { const t = pow(rnd(), .8), w = wide * (1 - .75 * t); leaf(x0 + (x1 - x0) * t + bell() * w * 1.5, y0 + (y1 - y0) * t + bell() * w * 1.5, size * near(.5, 1.2), an * .5 + near(-.8, .8)); } };
    for (const [x, y, rx, ry, m_] of [[200, 288, 36, 26, .8], [178, 300, 38, 24, .7], [216, 266, 26, 14, .6], [246, 314, 50, 16, .75], [208, 334, 70, 24, .8], [300, 330, 50, 18, .7]]) out.push([x / P, y / P, rx * 1.5 / P, ry * 1.5 / P, 0, whole ? m_ : m_ * .6, .5, 0, 0, .5, 0]); if (!whole) return out;      // squeezed into what the page has left of the cat, boughs looked like a bush stuck on the water: there only their dark is left
    for (const [x, y, rx, ry, n] of [[200, 286, 32, 24, 460], [178, 298, 34, 24, 340], [216, 268, 28, 15, 260], [240, 312, 44, 16, 360], [205, 332, 50, 20, 260], [300, 332, 44, 15, 200], [120, 350, 50, 26, 120]]) for (let i = 0; i < n; i++) leaf(x + bell() * rx * 1.6, y + bell() * ry * 1.6, near(1.6, 3.8), near(-1.1, 1.1), 0, .7);
    for (const b of [[200, 275, 212, 233, 46, 7], [195, 268, 194, 244, 14, 4], [188, 268, 158, 240, 44, 8], [170, 252, 146, 238, 18, 5], [215, 268, 256, 254, 46, 6], [222, 274, 250, 272, 20, 4], [232, 284, 262, 285, 12, 2, 3], [230, 300, 312, 312, 70, 6], [262, 305, 284, 290, 20, 4], [285, 312, 296, 284, 30, 5], [290, 306, 312, 280, 24, 5], [176, 262, 184, 246, 26, 6], [238, 290, 268, 300, 40, 7], [310, 300, 330, 284, 20, 6]]) bough(b[0], b[1], b[2], b[3], b[4] * 2.6 | 0, b[5] * .9, (b[6] || 4) * .62);
    // holes
    for (let i = 0; i < 60; i++) leaf(195 + bell() * 60, 305 + bell() * 40, near(2.4, 7), near(-.35, .35), near(.35, .8), .7, .5);
    // and two twigs that float
    for (const [x, y, an, l] of [[547, 384, 1.9, 8], [549, 380, 1.7, 7], [563, 371, 2.6, 4], [602, 403, .95, 9], [606, 408, .95, 5]]) leaf(x, y, l, an, 0, .95, 0);
    return out;
  };
  // when each comes to rest, from 0 to 1: the large one first; those that end side by side also travel side by side
  const LATE = { great: .02, twin: .3, burnt: .3, blush: .36, cream: .43, first: .46, crowd: .43, lone: .5, yellow: .5, tuft: .4, curl: .58, dusk: .6, ember: .7, tall: .74, last: .76, sun: .9 }, WARD = { twin: 1, burnt: 1, curl: -1, dusk: -1, tall: 1, last: 1 };      // and which way each turns, where it matters
  const NAMES = Object.keys(PLUMES);

  // out of focus, as in the picture
  const HAZY = { twin: 0.01, burnt: 0.012, double: 0.05, reed: 0.022, far: 0.022, white: 0.012, star: 0.012, bright: 0.012, great: 0.046, lemon: 0.034, curl: 0.044, dusk: 0.05, ember: 0.04, pale: 0.038, sun: 0.05 };

  // how much of its way a flower still has before it, and where that is
  const COURSE = `
      float left_(float luck) { float t = 1. - spring.z / (4.5 + 1.5 * luck); return t <= 0. ? 0. : t * t * (.6 + .4 * t); }
      vec2 off_(vec4 w, float g) { return w.xy * g * (2. * g - 1.) + w.zw * 4. * g * (1. - g); }`;

  STAGES.drift = {
    film: true, sky: PRINTED, sun: [.3, .86, .12], low: 0, grid: [6, 340], dusk: [1, 1, 1],
    // They come with the water. When the place begins every flower is further up the stream, all of them on their way; the stream parts around the cat, slows down, and leaves each one where it belongs, the large one first. They turn as they come.
    // way_: how far from its place it begins (x, y), and where it is halfway. w.x: how late it comes to rest   w.y: how much it still has to turn
    arrive: `${COURSE}
      vec4 arrive(vec2 u, vec4 w) {
        float luck = fract(w.x); vec2 idle = .0034 * vec2(sin(T * .31 + luck * 40.), .7 * cos(T * .26 + luck * 70.)); float turn_ = .035 * sin(T * .23 + luck * 50.);      // afloat, nothing is ever quite still
        if (young < .5) return vec4(idle, turn_, 0.); float g = left_(luck), rock = passed(paged(u)), rocks = rock > 0. ? exp(-1.1 * rock) * smoothstep(6.3, 5., rock) : 0.; vec2 o = off_(way_, g);
        spin_ = w.y > .5 ? 0. : (-w.y - 4.) * g; turn_ += .16 * sin(rock * 6.) * rocks; grow_ = ((u.y + o.y) * .5 + .62) / (u.y * .5 + .62);      // the ring rocks them as it goes by
        return vec4(idle + o + vec2(0., .008 * sin(rock * 7.)) * rocks, turn_, 0.);
      }`,
    blooms() {
      const tones = l => l.flatMap(h => shown([1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))), DYE = { white: tones(['#d0bb8e', '#d0c8b0', '#dfdcd0', '#fdfdfb']), cream: tones(['#c4a668', '#ccbc92', '#e8dfc3', '#fdfaee']), honey: tones(['#b89a60', '#c3b792', '#d7d4be', '#efeee3']), peach: tones(['#bf9a84', '#c7ab9a', '#ddcfc3', '#fcf7f2']), pink: tones(['#ad8081', '#c8a2a5', '#e6d0d3', '#faf3f4']), shell: tones(['#ad8081', '#c8a5a4', '#e2d2ce', '#faf5f3']), blush: tones(['#ba9593', '#c1a7a8', '#dccfd2', '#fcf7f8']), rose: tones(['#946761', '#ac8c88', '#d2bab7', '#f6f0ee']), dusk: tones(['#9a6968', '#bb9799', '#dcc6c7', '#f7eeec']), mist: tones(['#8e9186', '#9da09a', '#c6c9c2', '#eef0ea']) };
      return [...NAMES.map((n, i) => ({ painted: 1, mould: () => PLUME(300 + i, PLUMES[n][0], PLUMES[n][2], PLUMES[n][3], PLUMES[n][4], PLUMES[n][1] === 'white' ? .98 : PLUMES[n][1] === 'dusk' ? 1.14 : 1), dye: DYE[PLUMES[n][1]], above: 0, blur: .003, fuzz: .023, zoom: .8 }))];
    },
    // what lies in the water, in the frame of the picture: r how much of it is sky, g how much the wind roughens it there, b the warm light
    back: `uniform vec4 bank_; uniform float lean_; float lump(vec2 u, vec2 c, vec2 r) { vec2 e = (u - c) / r; return exp(-dot(e, e)); } float soft_(float x) { return 1. / (1. + exp(-x)); }
      void main() {
        vec2 u = box_.xy + vec2(at.x, 1. - at.y) * (box_.zw - box_.xy), q = u * 421., e = (q - vec2(248., 140.)) / vec2(180., 165.); float big = noise(u * 6. + 3.) - .5, r2 = dot(e, e) * (1. + .5 * big) / .95;
        float left = 1. / (1. + r2 * r2 * r2), right = soft_((q.x - 555. + 26. * big) / 34.) * soft_((q.y - 16. + 20. * big) / 13.), k = 1. - (1. - left) * (1. - right);
        k = max(k, (.37 + .2 * big) * smoothstep(40., 190., q.x + .3 * q.y)); k = max(k, .15 * smoothstep(40., 130., q.x) * smoothstep(60., 20., q.y));
        // the bank: black, with an edge
        float bank = q.y + lean_ * q.x - bank_.x + 14. * (noise(u * vec2(9., 5.)) - .5); bank += 22. * (noise(u * vec2(21., 34.)) - .5) + 12. * (noise(u * vec2(47., 80.)) - .5); k *= min(smoothstep(-22., 30., bank + 9. * big) + .55 * smoothstep(20., 150., q.x + 30. * big) * smoothstep(86., 14., q.y + 30. * big), 1.);
        k *= mix(1., .42 + .58 * soft_((q.y - 36. - 20. * big) / 14.), smoothstep(80., 170., q.x)); k *= 1. - .85 * lump(q, vec2(476., 30.), vec2(34., 66.)); k *= mix(1., .62, smoothstep(250., 400., q.y) * smoothstep(190., 60., q.x));
        float calm = max(lump(q, vec2(238., 150.), vec2(96., 82.)), max(.8 * lump(q, vec2(285., 215.), vec2(70., 60.)), smoothstep(590., 690., q.x + .1 * q.y) * smoothstep(40., 150., q.y)));
        float warm = bank_.z * (.72 + .56 * noise(u * 9. + 5.)) * (.5 * bank_.w * lump(q + vec2(0., .24) * (q.x - 432.), vec2(432., 262.), vec2(48., 20.)) + lump(q, vec2(bank_.y, 240.), mix(vec2(74., 58.), vec2(44., 38.), bank_.w))) + .3 * bank_.w * lump(q, vec2(394., 186.), vec2(20., 22.)) + .16 * lump(q, vec2(250., 212.), vec2(46., 34.)) + .1 * bank_.w * lump(q, vec2(646., 406.), vec2(20., 22.));
        gl_FragColor = vec4(vec3(k, 1. - min(calm * 1.12, 1.), warm) * hdr, 1.);
      }`,
    water: `
      vec3 seen(vec3 s) { return -log(1. - .985 * pow(clamp(s / 255., 0., 1.), vec3(2.2))) / 1.12 / 1.2; }
      uniform sampler2D wood_; uniform float night; uniform vec4 box_, from_, to_, calm_, boats_[6], ways_[6], drops_[4]; ${COURSE}
      // a ring that has gone on for t seconds: which way it leans, and how high it stands
      vec3 ring_(vec2 d, float t, float fast) { float e = length(d) + 1e-4, f = e - fast * t, wide_ = 1. + .3 * t; return vec3(d / e, 1.) * cos(f * 330. / wide_) * exp(-f * f * 2100. / wide_ / wide_); }
      // a flower goes with the water, so it cuts no wake: it rocks, and each time it leaves a ring where it was then. The rings stay behind, one after another along its way, and the last one goes out from where it stops.
      // boats_: where it belongs, how late it comes, how large   ways_: its way
      vec3 wakes(vec2 u) {
        vec3 s = vec3(0.); if (young < .5) return s;
        for (int i = 0; i < 6; i++) {
          vec4 b = boats_[i]; if (b.w <= 0.) continue; float beat = .95 + .3 * b.z, now_ = spring.z / beat + b.z * 3.;
          for (int j = 0; j < 3; j++) { float k_ = floor(now_) - float(j), at_ = (k_ - b.z * 3.) * beat, t = spring.z - at_, late = 4.5 + 1.5 * b.z; if (at_ > late) continue; float x_ = max(1. - at_ / late, 0.), g = x_ * x_ * (.6 + .4 * x_); vec2 q = (u - b.xy - off_(ways_[i], g)) * vec2(1., 1.35); s += ring_(q, t + .25, .085) * exp(-1.05 * t) * min(t * 2.5, 1.) * min(max(3. * beat - t, 0.), 1.) * (.8 + 8. * b.w); }
        }
        return s * smoothstep(6.3, 5.2, spring.z - pace.z);
      }
      // now and then something touches the still water: one ring, and then nothing for a while
      vec3 touches(vec2 u) { vec3 s = vec3(0.); for (int i = 0; i < 2; i++) { float n = float(i), t = T / 11. + n * .5, turn = floor(t), at_ = hash(vec2(turn, n + 3.)); t = fract(t) * 11.; if (t > 5.) continue; vec4 d = at_ < .25 ? drops_[0] : at_ < .5 ? drops_[1] : at_ < .75 ? drops_[2] : drops_[3]; vec2 q = (u - d.xy - (vec2(hash(vec2(turn, 7. + n)), hash(vec2(turn, 9. + n))) - .5) * d.zw) * vec2(1., 1.35); s += ring_(q, t, .09) * exp(-.9 * t) * min(t * 4., 1.) * min(5. - t, 1.) * .8; } return s; }
      // the page is not as wide as the picture, and has a cat in it: from where to where each stretch of it goes
float across(float x) { return x < from_.x ? to_.x - (from_.x - x) * .8 : x < from_.y ? mix(to_.x, to_.y, (x - from_.x) / (from_.y - from_.x)) : x < from_.z ? mix(to_.y, to_.z, (x - from_.y) / (from_.z - from_.y)) : mix(to_.z, to_.w, (x - from_.z) / (from_.w - from_.z)); }
      vec3 lies(vec2 u) { vec2 m = clamp((u - box_.xy) / (box_.zw - box_.xy), .004, .996); return texture2D(wood_, vec2(m.x, 1. - m.y)).rgb / hdr; }
      void main() {
        vec2 p = vec2(at.x * asp, 1. - at.y), u = framed(p); float past = passed(p), stir = young < .5 ? 0. : exp(-.5 * max(past, 0.)) * smoothstep(6.3, 4.4, spring.z - pace.z); vec3 wave = wakes(u) + touches(u);      // the wind that brought them dies down, and the sky comes together in the water
        vec2 sw = vec2(noise(u * vec2(2.6, 6.) + T * .07) - .5, noise(u * vec2(3.1, 7.) - T * .06 + 9.) - .5), touch_ = touched(p) + wave.xy * .5;
        // the wind: small waves that cross at small angles, each broken into short crests, and quicker the smaller they are. What leans toward us shows the sky, what leans away shows the trees
        vec2 g = (u + sw * .02 + wave.xy * .006 + (young < .5 ? vec2(0.) : vec2(-.12, .5) * left_(.5))); { float z_ = 1. / (g.y * .26 + .78); g = vec2((g.x - .8) * z_ * 1.08, 4.6 * z_); g += .022 * vec2(noise(g * vec2(3., 5.) + 11.), noise(g * vec2(4.2, 3.4) + 27.)); } vec2 b1 = vec2(noise(g * vec2(15., 25.) + T * .1), noise(g * vec2(21., 19.) - T * .12 + 31.)), b2 = vec2(noise(g * vec2(41., 65.) - T * .16 + 7.), noise(g * vec2(53., 46.) + T * .14 + 63.)); float n = 0., fq = 240., am = 1.;
        for (int i = 0; i < 5; i++) { float i_ = float(i), an = 1.5708 + 1. * sin(i_ * 2.4 + 1.); vec2 mix_ = mix(b1, b2, .45 + .4 * fract(i_ * .37)); n += am * cos(dot(vec2(cos(an), sin(an)), g) * fq + 14. * mix(mix_.x, mix_.y, fract(i_ * .618)) + i_ * 1.7 - T * (.5 + .045 * sqrt(fq)) * (mod(i_, 3.) < 1.5 ? 1. : -.7)); fq *= 1.29; am *= .9; }
        // over them the skin of the water, which no rule makes: small dents, longer than they are high, that come and go where they are
        vec2 q1 = g * vec2(60., 190.) + 2. * b1, q2 = mat2(.995, -.1, .1, .995) * g * vec2(104., 330.) + 1.2 * b2; float fine_ = .5 * noise(q2 - vec2(T * .7, T * .5)) + .5 * noise(q2 * 1.7 + vec2(T * .8, -T * .6) + 37.), skin = .24 * noise(q1 + vec2(T * .5, T * .3)) + .2 * noise(q1 * 1.31 - vec2(T * .45, -T * .35) + 19.) + .56 * fine_;
        n = clamp(.5 + .1 * n + 2.1 * (skin - .5) + .4 * touch_.y, 0., 1.); float n1 = b2.y, n3 = b2.x;
        float hush_ = .25 + .75 * lies(vec2(across(u.x), u.y)).g; vec3 m = lies(vec2(across(u.x), u.y) + sw * vec2(.03, .012) + touch_ * .02 + vec2(n3 - .5, n1 - .5) * vec2(.018, .01) * hush_); vec2 cat = (u - calm_.xy - vec2(.02, .04) * calm_.z) / calm_.z / vec2(.98, 1.02); float hold = exp(-pow(dot(cat, cat), 2.4)); float k = m.r * (1. - .74 * hold), rough = m.g * (1. - .5 * hold); rough = mix(rough, 1., .8 * stir); k *= 1. - .3 * stir; m.b *= 1. - .92 * hold;
        // where there is sky each wave is a little lighter or darker; where there are trees only the steepest see any of it, in flocks
        float dash_ = .5 * noise(g * vec2(62., 350.) + vec2(T * .3, 2. * b1.y - T * .12)) + .5 * noise(mat2(.999, -.045, .045, .999) * g * vec2(104., 430.) + vec2(9. - T * .34, 2. * b1.x + T * .15)) + .3 * (n - .5), flock = smoothstep(.36, .7, .5 * noise(g * vec2(2.7, 5.2) + vec2(T * .03, 5.)) + .3 * noise(g * vec2(7., 12.) - T * .04) + .2 * b2.y), dim_ = smoothstep(.62, .2, k), sky_ = k * mix(1. + rough * (n - .5) * .8 * (.5 + flock), mix(.8, .3 + 1.5 * smoothstep(.36, .72, dash_), .25 + .75 * flock), dim_ * rough), shore_ = 4. * k * (1. - k) * rough, spark = rough * dim_ * (1. - .9 * hold) * smoothstep(.03, .22, k) * smoothstep(.61, .8, dash_) * flock * (.4 + 1.1 * b2.x); sky_ = clamp(sky_ - .7 * k * max(-wave.z, 0.) + .42 * (1. - k) * smoothstep(.04, .34, k) * max(wave.z, 0.), 0., 1.);      // where nothing shines there is nothing for a ring to show
        sky_ = mix(sky_, smoothstep(.22, .78, k + 1.3 * (dash_ - .5) + .5 * (n - .5)), .58 * clamp(shore_, 0., 1.));      // where the sky ends it does not fade: the waves tear it into strips
        float down_ = smoothstep(.33, .95, u.y), warm_side = smoothstep(1.15, .6, across(u.x));
        vec3 sky = mix(vec3(184., 190., 197.), vec3(67., 71., 81.), down_) * (.95 + .1 * noise(u * vec2(3.4, 4.6) + 20.)) * mix(vec3(.9, .885, .9), vec3(.94, .925, .915) * mix(vec3(1.), vec3(1.03, 1., .95), smoothstep(.36, .56, u.y)), warm_side), wood = mix(vec3(17., 12., 7.), vec3(34., 29., 25.), smoothstep(.2, .9, across(u.x)));
        vec3 c = mix(seen(wood), seen(sky) * mix(.34, 1., smoothstep(.12, .85, k)), sky_); c = mix(c, seen(vec3(152., 153., 154.) * mix(1.1, .9, down_)), .46 * spark); c = mix(c, seen(mix(vec3(178., 160., 130.), vec3(206., 190., 164.), calm_.w)), m.b * mix(.72 + .24 * n, .5 + .5 * smoothstep(.3, .8, n), calm_.w));
        c *= (1. + .5 * k * max(wave.z, 0.)) * mix(vec3(1.), vec3(.26, .37, .56), night); gl_FragColor = vec4(c * hdr, 1.);
      }`,
    // while the cat sleeps the sky in the water is the sky of the night. The water loses more than the flowers, which keep some light of their own: all of it dimmed alike, they went grey
    grade: `c *= mix(vec3(1.), vec3(.42, .375, .46), night);`,
    scene(L) {
      const { asp, cx, cy, S, slim, frame } = L, [rnd, near, bell] = dice(733), P = 421, floats = [], sparks = [], boats = [], lay = [0, 0, 0, 1], left = cx - 1.06 * S, wide = asp > .92;
      const put = (name, x, y, k = 1, o = {}) => { const i = NAMES.indexOf(name), [[, , r]] = PLUMES[name], luck = LATE[name] == null ? near(.15, .95) : LATE[name], turn = near(.35, .75) * (WARD[name] || (rnd() < .5 ? -1 : 1)) * (WARD[name] ? .8 : 1), way = { luck, touch: 4 + turn, from: o.from || [.1, -.4, .06, -.2] };
        boats.push([x, y, luck, r / P * k, way.from, o.ring || 0]);
        if (!frame) floats.push({ ...way, tile: i, x, y: y + r / P * k * .54, size: r / .8 / P * k, lit: .62, blur: .06, mirrored: 1, sway: .5 });
        floats.push({ ...way, tile: i, x, y, size: r / .8 / P * k, lit: 1, blur: HAZY[name] || 0, alone: 1, sway: .5, ...o }); };
      if (frame) for (const n of NAMES) put(n, PLUMES[n][0][0] / P, PLUMES[n][0][1] / P);
      // On the page the stream parts around the cat.
      // where a flower comes from: up the stream, which flows down the page and goes round the cat as round a stone. How far it is from its place at the beginning, and halfway
      const stream = (x, y, long_) => { const p = [x, y], out = [], c = [cx + .06 * S, cy + .1 * S], a = 1.08 * S; for (let i = 0; i < 40; i++) { const dx = p[0] - c[0], dy = p[1] - c[1], r2 = max(dx * dx + dy * dy, a * a * 1.02), f = a * a / r2, w = [-.26, .966], dot_ = (w[0] * dx + w[1] * dy) / r2; const vx = w[0] - f * (2 * dot_ * dx - w[0]), vy = w[1] - f * (2 * dot_ * dy - w[1]); p[0] -= vx * long_ / 40; p[1] -= vy * long_ / 40; out.push([p[0] - x, p[1] - y]); } return [...out[39], ...out[19]]; };
      const at = (name, X, Y, k = 1, o = {}) => put(name, X, Y, k, { from: stream(X, Y, { twin: .74, burnt: .74, curl: .7, dusk: .7, tall: .7, last: .72, cream: .8, crowd: .64, lone: .58, blush: .8 }[name] || near(.62, .88)), ...o });
      // Every flower of the picture is on the page. The cat sits where the middle of it was, so the picture is smaller, and cut in groups: in each the flowers keep the distances they have there, and each group goes where the page has room for it, on the side of the cat where it was.
      // names, where a point of the page is, which point of the picture belongs there, how large the distances, how large the flowers
      const group = (names, X, Y, x0, y0, k, big = k * 1.1, o = {}) => names.forEach(n => at(n, X + (PLUMES[n][0][0] - x0) / P * k, Y + (PLUMES[n][0][1] - y0) / P * k, big, o[n]));
      const WEST = ['far', 'skirt', 'first', 'yellow', 'twin', 'burnt', 'double', 'reed', 'peach'], EAST = ['tuft', 'blush', 'cream', 'white', 'star', 'crowd', 'lone'], SOUTH = ['pale', 'sun', 'ember', 'dusk', 'curl', 'lemon'], NEAR = ['tall', 'last'], floor_ = cy + 1.13 * S, held = (v, a, b) => max(a, min(b, v));
      if (!frame && wide) {
        const paw = cx - .865 * S - .06, side = held((asp - cx - .9 * S) / .345, .3, .72);
        group(WEST, left - .056, .203, 493, 151, held(.9 * left, .3, .72), undefined, { first: { ring: 3 }, yellow: { ring: 3 }, burnt: { ring: 3 } }); group(EAST, asp - .04, .04, 707, 14, held((asp - .04 - cx - .493 * S) / .4774, .3, .72));
        group(SOUTH, paw, floor_ - .056, 450, 290, held((paw - .04) / .92, .3, .68), undefined, { dusk: { ring: 2 }, ember: { ring: 3 } }); at('great', paw + .07, floor_ + .036, .72, { ring: 4 });
        group(['fan', 'bright'], asp - .006, .442, 678, 264, side, side); group(NEAR, asp - .01, floor_ - .04, 713, 338, .66);
      } else if (!frame && !slim) {
        // an upright page: the upper half of the picture over the cat, the lower half before it, both whole
        const low = floor_ + .045; group([...WEST, ...EAST], asp - .034, .03, 707, 14, held(min((asp - .07) / 1.3515, (cy - 1.1 * S + .03) / .4537), .3, .7), undefined, { yellow: { ring: 3 }, burnt: { ring: 3 } });
        group([...SOUTH, 'great', 'fan', 'bright', ...NEAR], asp / 2, low, 387, 240, held(min((asp - .06) / 1.546, (.985 - low) / .4), .3, .7), undefined, { great: { ring: 4 }, ember: { ring: 3 } });
      } else if (!frame) {
        const k = .42, top = L.list ? L.list[0] : .594, [r1, r4] = L.list ? [L.list[0], L.list[1] - .045] : [.594, .87], r = asp;
        for (const [n, x, y, o] of [['tuft', r - .087, .038], ['blush', r - .034, .048], ['cream', r - .038, .108], ['white', r - .09, .183], ['crowd', r - .034, .205], ['star', r - .078, .245], ['lone', r - .033, .288], ['far', r - .036, .345], ['yellow', .04, .176], ['first', .028, .238], ['skirt', .036, .298], ['pale', .034, .366], ['sun', .056, .4],
          ...(top - floor_ > .06 ? [['twin', .04, floor_ - .03], ['burnt', .046, floor_ + .02], ['double', .108, floor_ + .046], ['reed', .147, floor_ + .03], ['peach', .182, floor_ + .064], ['great', .26, floor_ + .07, { ring: 4 }], ['fan', r - .112, floor_ + .034], ['bright', r - .042, floor_ + .03]] : []),
          ['tall', r - .036, r1 + .072], ['last', r - .072, r1 + .1], ['ember', .2, r4 + .02], ['dusk', .258, r4 - .006], ['curl', .3, r4 - .02], ['lemon', .37, r4 - .015], ...(top - floor_ > .06 ? [] : [['great', .41, r4 + .025]])]) at(n, x, y, k, o);
      }
      const knots = frame ? [[0, .5, 1, 1.748], [0, .5, 1, 1.748]] : [wide ? [.2, left - .03, cx + .82 * S, asp] : slim ? [.0, .12, .4, asp] : [.1, left - .01, cx + .7 * S, asp], wide ? [.2, .93, 1.3, 1.748] : slim ? [.4, .8, 1.35, 1.72] : [.2, .93, 1.3, 1.748]], box = [-.06, -.04, 1.8, 1.04], dabs = TREES(frame);
      const known = boats.sort((a, b) => b[5] - a[5]).slice(0, 6), of = (f, none) => Array.from({ length: 6 }, (_, i) => known[i] ? f(known[i]) : none).flat(), still = wide ? [[.42, .22, .14, .1], [.5, .5, .1, .08], [asp - .1, .5, .08, .16], [.4, .36, .1, .1]] : slim ? [[.4, .3, .06, .1], [.43, .48, .04, .06], [.4, .3, .06, .1], [.43, .5, .04, .06]] : [[.3, .2, .1, .08], [asp - .08, .5, .06, .12], [.25, .5, .06, .08], [asp - .08, .5, .06, .12]];
      return { lay, sparks, floats, asp, paint: { box, dabs }, set: { from_: knots[0], to_: knots[1], calm_: [cx, cy, frame ? .001 : S, frame ? 0 : 1], bank_: frame ? [152, 491, .9, 1] : [wide ? 128 : slim ? 122 : 120, 378, .1, 0], lean_: wide || frame ? .75 : slim ? .12 : .444, boats_: of(b => b.slice(0, 4), [0, 0, 0, 0]), ways_: of(b => b[4], [0, 0, 0, 0]), drops_: still.flat() }, dawn: [0, 0, -9, 0],
        glow: [[.15, .15, .15], [.2, .2, .2], [.25, .25, .248], [.22, .22, .218], [.1, .1, .1], [.03, .03, .03], [.01, .01, .01]], develop: [1.06, .5, .34, 0], shade: [0, 0, 0, 0], rich: 1.05 };
    }
  };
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
  // ---- roses under the water, looking up: the wood comes through the surface in ripples, and the surface gives the roses back ----
  // Three things, from far to near: the wood and its light, torn into bands by the waves; the roses as the surface repeats them, upside down and torn by the same waves; the roses themselves, in dark water.
  // A rose painted petal by petal, from the ones behind to the ones in front. Each petal goes from its root to its tip between two lines, and says how light it is there:
  // rows from root to tip, each with its left, middle and right; 0 the deepest fold, .3 shade, .6 pink, .9 pale, over 1 burnt by the sun. The light comes from above: what looks up is almost white, what looks down is a dull mauve.
  // Rules make regular flowers; these are the ones of the picture, so each has its own outline and looks its own way. at: the middle of the rose there, and half its size
  const PAINTED = (seed, [cx, cy, R], petals) => {
    const m = mould(), [rnd] = dice(seed), X = x => (x - cx) / R, Y = y => (cy - y) / R, ease = t => t * t * (3 - 2 * t), pick = (l, f) => { const i = min(l.length - 2, max(0, f | 0)); return [l[i], l[i + 1], ease(min(1, max(0, f - i)))]; };
    const wave = Array.from({ length: 64 }, () => rnd() * 2 - 1), curl = x => { const i = Math.floor(x), f = ease(x - i); return wave[(i % 64 + 64) % 64] * (1 - f) + wave[((i + 1) % 64 + 64) % 64] * f; };
    petals.forEach(([l, r, t, o = {}], i) => {
      const z = i * .016, luck = rnd(), h = rnd() * 60;
      if (!l.length) { const [x, y, rx, ry] = o.spot; m.sheet(8, 8, (u, s) => [X(x + u * rx), Y(y + (s * 2 - 1) * ry), z, t], 0, luck, 5); return; }
      // the last point of both lines is the tip. Unless it is `sharp`, the petal ends in a broad edge that swells out to it
      const tip = l[l.length - 1], blunt = !o.sharp && l.length > 2, A = blunt ? l.slice(0, -1) : l, B = blunt ? r.slice(0, -1) : r, a = bend(A), b = bend(B), p1 = A[A.length - 1], p2 = B[B.length - 1], out = blunt ? [tip[0] - (p1[0] + p2[0]) / 2, tip[1] - (p1[1] + p2[1]) / 2] : [0, 0], way = unit([...out, 1e-6]), rag = o.rag == null ? 2.3 : o.rag;
      const at = (u, s, grow = 1, h_ = h) => {
        const p = a(s), q = b(s), f = (u * grow + 1) / 2, n = unit([q[0] - p[0], q[1] - p[1], 1e-6]), sd = u > 0 ? 9 : 0, side = rag * pow(abs(u), 3) * sin(PI * min(1, s * .8 + .1)) * (curl(s * 5 + h_ + sd) + .7 * curl(s * 11 + h_ + sd * 3)) * sign(u), top = blunt ? 1.4 * rag * s * s * s * (curl(u * 2.6 + h_ + 20) + .7 * curl(u * 6 + h_ + 31)) : 0, g = (1 - u * u) * s * s * (blunt ? 1 + (grow - 1) * 1.6 : 0);
        return [p[0] + (q[0] - p[0]) * f + n[0] * side + out[0] * g + way[0] * top, p[1] + (q[1] - p[1]) * f + n[1] * side + out[1] * g + way[1] * top]; };
      const light = (u, s) => { const [p, q, e] = pick(t, s * (t.length - 1)), side = c => { const [x, y, f] = pick(c, u + 1); return x + (y - x) * f; }; return side(p) + (side(q) - side(p)) * e; }, frill = (u, s, h_) => .2 * rag * .5 * (pow(abs(u), 2) * curl(s * 9 + h_ + (u > 0 ? 9 : 0)) + s * s * curl(u * 5 + h_ + 40));      // where an edge waves, it turns toward the light and away from it
      if (o.cast) m.sheet(10, 12, (u, s) => { const p = at(u, s, 1.2); return [X(p[0] + o.cast[0]), Y(p[1] + o.cast[1]), z - .009]; }, 0, luck, 6);
      // another petal just behind it, a little in the shade: they are never alone
      if (blunt && !o.lone) { const dx = 3.2 * curl(h + 3.3), dy = 2.4 * curl(h + 7.7) - .8; m.sheet(14, 18, (u, s) => { const p = at(u, s, 1.09, h + 17); return [X(p[0] + dx), Y(p[1] + dy), z - .005, light(u, s) - .2 + frill(u, s, h + 17)]; }, 0, luck * .7 + .1, 4); }
      m.sheet(18, 24, (u, s) => { const p = at(u, s); return [X(p[0]), Y(p[1]), z, light(u, s) + frill(u, s, h)]; }, 0, luck, 4);
    });
    return m;
  }, { sign } = Math;
  const SPOT = (x, y, rx, ry, t) => [[], [], t, { spot: [x, y, rx, ry] }], ROSES = {
    // the large one at the foot of the column: a bowl that looks up to the left, its near lip burnt, its outside in the shade, and the others spread to the right
    foot: [[488, 417, 76], [      [[[458, 470], [436, 440], [430, 410], [440, 380], [476, 358]], [[520, 478], [540, 450], [530, 420], [506, 384], [476, 358]], [[.2, .16, .3], [.4, .2, .4], [.4, .3, .4], [.5, .4, .4]], { lone: 1 }],

      [[[455, 404], [440, 386], [441, 365], [452, 350], [472, 344]], [[505, 402], [508, 386], [509, 366], [500, 350], [472, 344]], [[.42, .42, .6], [.44, .34, .42], [.62, .36, .46], [.95, .8, .62]]],
      [[[444, 403], [421, 399], [416, 391], [420, 380], [417, 367], [425, 353], [438, 346]], [[464, 396], [457, 376], [455, 360], [448, 350], [438, 346]], [[.5, .7, .6], [.28, .6, .5], [.4, .95, .6], [1.1, 1.1, .8], [1.15, 1.2, .95]], { cast: [3, 3] }],
      [[[498, 407], [502, 389], [509, 383]], [[519, 405], [518, 391], [509, 383]], [[.7, .7, .7], [.8, .75, .7], [.85, .8, .8]]],
      [[[510, 436], [535, 430], [555, 434], [563, 443]], [[512, 478], [548, 483], [557, 470], [563, 443]], [[.4, .4, .5], [.6, .4, .6], [.7, .45, .7], [.8, .7, .8]]],
      [[[505, 409], [520, 403], [538, 408], [549, 412], [556, 423]], [[508, 455], [525, 463], [541, 456], [553, 441], [556, 423]], [[.72, .5, .5], [1., .72, .66], [1.12, .86, .8], [1.15, 1.05, .95]], { cast: [2, 5] }],
      [[[500, 452], [522, 452], [545, 460], [553, 470]], [[500, 488], [520, 487], [534, 479], [548, 482], [553, 470]], [[.4, .3, .4], [1., .6, .45], [1.15, 1.02, .8], [1.05, 1.1, 1.]], { cast: [0, 3] }],
      [[[442, 426], [423, 426], [424, 441], [431, 455], [442, 463]], [[478, 446], [472, 458], [466, 465], [456, 467], [442, 463]], [[.4, .26, .2], [.42, .2, .14], [.5, .28, .22], [.45, .4, .34]]],
      [[[464, 444], [467, 462], [474, 480], [483, 488], [498, 490]], [[516, 440], [516, 456], [513, 467], [519, 480], [511, 489], [498, 490]], [[.22, .18, .36], [.16, .14, .3], [.24, .26, .34], [.75, .62, .55]]],
      [[[511, 438], [512, 452], [508, 461], [516, 467]], [[532, 440], [529, 455], [523, 465], [516, 467]], [[.6, .62, .62], [.74, .76, .7], [.86, .84, .8]], { cast: [-3, 3] }],
      [[[444, 434], [450, 410], [462, 386], [487, 372]], [[520, 438], [518, 410], [511, 386], [487, 372]], [[.3, .05, .1], [.5, .06, .2], [.9, .62, .82], [1.05, 1.12, 1.05]], { cast: [0, -5] }],
      SPOT(484, 419, 38, 26, .0), SPOT(470, 422, 24, 17, .42), SPOT(499, 423, 24, 17, .42), SPOT(484, 430, 34, 12, .5),
      [[[458, 446], [433, 436], [424, 420], [419, 406], [421, 398], [434, 394]], [[472, 436], [455, 424], [452, 411], [457, 400], [450, 395], [434, 394]], [[.8, .9, .7], [.95, 1.15, .8], [1.05, 1.3, .92], [.95, 1.1, .9]], { cast: [3, 4] }],
      [[[424, 417], [450, 427], [470, 434], [490, 437], [514, 442]], [[428, 431], [445, 441], [470, 450], [492, 449], [514, 442]], [[1.05, 1.05, .95], [1.1, 1.2, .95], [1.15, 1.3, 1.02], [1.15, 1.2, 1.05]], { cast: [0, 5], sharp: 1 }]], { stamens: [[484, 425], 26, 40, 13, -1.57, .5, 2] }],
    // the tall one over it, turned to the left: a dusky hollow, one petal burnt white on the right, and a long one that hangs in the shade
    tall: [[472, 262, 86], [      [[[444, 330], [432, 290], [428, 250], [440, 215], [472, 190]], [[496, 330], [502, 290], [512, 255], [498, 215], [472, 190]], [[.2, .14, .2], [.3, .14, .3], [.4, .2, .5], [.6, .5, .6]], { lone: 1 }],

      [[[466, 252], [471, 216], [475, 193], [488, 181]], [[501, 248], [501, 216], [500, 192], [488, 181]], [[.6, .56, .66], [.72, .66, .74], [.86, .8, .84]]],
      [[[478, 236], [496, 222], [510, 218], [521, 228], [525, 245], [535, 256]], [[486, 282], [508, 279], [527, 276], [534, 269], [535, 256]], [[.8, .8, .6], [1.15, 1.25, 1.], [1.1, 1.3, 1.1], [1.12, 1.25, 1.1]]],
      [[[442, 236], [430, 222], [432, 205], [436, 192]], [[462, 232], [457, 215], [450, 200], [436, 192]], [[.4, .42, .55], [.66, .52, .6], [.74, .42, .5]]],
      [[[454, 252], [446, 228], [447, 207], [456, 189], [469, 180]], [[480, 250], [481, 220], [483, 196], [469, 180]], [[.5, .46, .6], [.92, .8, .86], [.9, .82, .88], [.9, .86, .86]], { cast: [3, 3] }],
      [[[454, 230], [441, 221], [428, 219], [418, 228], [414, 243]], [[452, 280], [436, 281], [425, 272], [418, 262], [414, 243]], [[.3, .2, .3], [.5, .36, .46], [.88, .6, .74], [.95, .9, .86]], { cast: [2, 4], rag: 2 }],
      [[[444, 284], [447, 298], [462, 308]], [[502, 274], [500, 296], [482, 308], [462, 308]], [[.1, .06, .16], [.44, .3, .26], [.4, .3, .3]]],
      SPOT(468, 263, 38, 30, .0), SPOT(463, 266, 28, 20, .13),
      // its walls, which close round the heart
      [[[455, 288], [441, 272], [438, 252], [448, 234]], [[470, 288], [460, 270], [458, 250], [448, 234]], [[.24, .1, .04], [.5, .26, .06], [.62, .4, .16], [.6, .5, .4]], { lone: 1, rag: 1 }],
      [[[474, 288], [482, 270], [484, 250], [492, 236]], [[492, 286], [502, 270], [502, 252], [492, 236]], [[.04, .1, .3], [.08, .28, .6], [.18, .44, .72], [.4, .5, .6]], { lone: 1, rag: 1 }],
      SPOT(470, 270, 25, 17, .34), SPOT(470, 278, 22, 11, .56),
      // its near lip
      [[[438, 268], [452, 281], [474, 287], [500, 272]], [[440, 284], [456, 298], [478, 300], [500, 272]], [[.7, .6, .4], [.8, .62, .4], [.74, .52, .34], [.7, .6, .5]], { cast: [0, -4], sharp: 1 }],
      [[[458, 204], [450, 222], [455, 236], [470, 245]], [[494, 204], [496, 222], [488, 238], [470, 245]], [[.84, .8, .84], [.95, .88, .92], [1., .96, .9], [1., .96, .9]], { cast: [0, 6], lone: 1 }],
      [[[456, 274], [443, 267], [434, 274], [430, 286]], [[464, 298], [450, 298], [438, 296], [430, 286]], [[.35, .32, .3], [.75, .72, .62], [.95, .92, .84]], { cast: [2, 3] }],
      [[[441, 301], [432, 312], [434, 324], [450, 332], [465, 340], [476, 346]], [[498, 299], [501, 312], [505, 326], [502, 338], [490, 345], [476, 346]], [[.6, .3, .26], [.4, .15, .16], [.32, .18, .28], [.42, .34, .4]], { cast: [0, -4] }],
      [[[450, 302], [438, 303], [431, 312], [433, 322]], [[450, 306], [443, 309], [438, 316], [433, 322]], [[.8, .86, .7], [1.02, 1.02, .8], [.95, .92, .8]], { sharp: 1 }]], { stamens: [[470, 270], 30, 30, 15, -1.5, .55, 5] }],
    // wide open, looking at us and up; its stamens lie in it as they fell
    open: [[637, 417, 63], [      [[[612, 450], [592, 430], [594, 404], [612, 388], [638, 376]], [[664, 456], [682, 430], [678, 404], [660, 388], [638, 376]], [[.2, .14, .2], [.3, .18, .28], [.4, .24, .4], [.6, .5, .6]], { lone: 1 }],

      [[[650, 397], [658, 385], [667, 382]], [[669, 404], [675, 396], [673, 386], [667, 382]], [[.5, .5, .5], [.7, .66, .6], [.86, .82, .8]]],
      [[[610, 404], [613, 386], [620, 374], [634, 370], [650, 364]], [[658, 400], [660, 384], [665, 374], [660, 366], [650, 364]], [[.55, .5, .55], [1., .98, .95], [1.18, 1.12, 1.], [1.18, 1.08, 1.1]]],
      [[[648, 388], [668, 393], [684, 401], [694, 413]], [[648, 442], [670, 441], [684, 435], [692, 426], [694, 413]], [[.5, .24, .22], [.86, .36, .3], [.95, .5, .46], [.96, .84, .8]], { cast: [-2, -3] }],
      [[[614, 428], [611, 446], [616, 456], [630, 464], [648, 472]], [[668, 428], [665, 450], [661, 464], [656, 471], [648, 472]], [[.12, .06, .12], [.34, .16, .16], [.5, .26, .26], [.62, .46, .5]]],
      [[[630, 390], [606, 389], [588, 391], [580, 400], [576, 418]], [[630, 442], [610, 447], [596, 444], [583, 433], [576, 418]], [[.5, .24, .24], [.96, .46, .36], [1.15, .62, .5], [.96, .8, .78]], { cast: [3, 2] }],
      [[[652, 432], [672, 433], [685, 439], [699, 446]], [[658, 460], [672, 463], [681, 465], [690, 456], [699, 446]], [[.2, .22, .34], [.5, .56, .66], [1., .8, .82], [1.05, 1., .95]], { cast: [-3, 0], sharp: 1 }],
      [[[674, 433], [687, 438], [698, 446]], [[674, 438], [686, 445], [698, 446]], [[.0, .0, .0], [-.1, -.1, .1], [.3, .3, .4]], { rag: 0, sharp: 1 }],
      SPOT(638, 420, 50, 36, .1), SPOT(624, 412, 24, 20, .6), SPOT(650, 416, 26, 18, .66)], { stamens: [[636, 414], 44, 30, 16, 1, .75] }],
    // one seen from behind, hanging: its petals are a skirt
    skirt: [[173, 431, 56], [      [[[150, 470], [138, 446], [142, 424], [156, 408], [172, 398]], [[204, 470], [204, 446], [200, 426], [186, 408], [172, 398]], [[.24, .14, .24], [.34, .22, .34], [.5, .34, .5], [.6, .5, .6]], { lone: 1 }],

      [[[148, 442], [142, 462], [141, 476], [155, 481], [176, 482]], [[206, 440], [210, 460], [209, 471], [199, 481], [176, 482]], [[.3, .16, .26], [.26, .1, .22], [.28, .16, .3], [.4, .3, .4]]],
      [[[164, 424], [140, 429], [125, 441], [125, 456], [134, 466]], [[168, 440], [161, 452], [151, 462], [143, 466], [134, 466]], [[.5, .3, .24], [.84, .4, .28], [.76, .5, .4], [.74, .62, .52]]],
      [[[180, 420], [181, 440], [192, 456], [206, 470]], [[194, 424], [206, 438], [210, 455], [206, 470]], [[.6, .5, .5], [.34, .46, .8], [.3, .4, .9], [.7, .8, 1.05]]],
      [[[180, 419], [200, 424], [212, 425], [223, 421]], [[184, 430], [200, 440], [212, 437], [223, 421]], [[.6, .5, .5], [1.02, .86, .7], [1.1, 1., .8], [1.1, 1.05, 1.]], { cast: [0, 4], sharp: 1 }],
      [[[179, 420], [170, 436], [164, 450], [163, 454]], [[183, 422], [188, 440], [191, 451], [163, 454]], [[.7, .8, .6], [.95, 1.15, .7], [1.05, 1.1, .8]], { cast: [0, 5], sharp: 1 }],
      [[[180, 401], [156, 405], [137, 413], [122, 423]], [[182, 425], [160, 428], [140, 431], [122, 423]], [[.7, .6, .6], [1.1, 1.05, .86], [1.2, 1.3, 1.], [1.15, 1.2, 1.1]], { cast: [0, 5], sharp: 1 }],
      [[[155, 402], [159, 390], [159, 378]], [[178, 404], [178, 393], [173, 385], [159, 378]], [[.34, .36, .44], [.56, .42, .66], [.92, .88, 1.]]],
      [[[145, 405], [148, 398], [153, 394]], [[157, 408], [157, 400], [153, 394]], [[.8, .8, .8], [.96, .92, .8], [1., 1., .9]]],
      [[[162, 410], [165, 400], [177, 396]], [[184, 422], [189, 412], [188, 402], [177, 396]], [[.6, .44, .6], [.86, .46, .7], [1., .8, .8]], { cast: [0, 3] }], SPOT(187, 404, 9, 9, .75)]],
    // a small one that looks to the right, half in the sun
    small: [[98, 343, 36], [      [[[80, 362], [78, 346], [84, 330], [96, 322]], [[104, 356], [114, 344], [110, 330], [96, 322]], [[.2, .14, .2], [.3, .16, .3], [.6, .4, .6]], { lone: 1 }],

      [[[94, 321], [105, 316], [115, 313]], [[98, 326], [108, 323], [115, 313]], [[.95, .95, .9], [1.15, 1.15, 1.05], [1.15, 1.15, 1.1]], { sharp: 1 }],
      [[[88, 344], [84, 330], [79, 319], [91, 316]], [[104, 344], [102, 330], [99, 320], [91, 316]], [[.16, .06, .3], [.42, .3, .74], [.76, .72, .96]]],
      [[[96, 341], [112, 342], [125, 338]], [[99, 354], [110, 357], [119, 349], [125, 338]], [[.24, .2, .24], [.36, .26, .3], [.6, .5, .5]]],
      [[[96, 322], [108, 322], [118, 329], [132, 334]], [[97, 346], [110, 346], [122, 341], [132, 334]], [[.7, .7, .6], [1.15, 1.2, .9], [1.2, 1.3, 1.], [1.2, 1.2, 1.1]], { cast: [-2, 2], sharp: 1 }], SPOT(92, 340, 11, 9, .28),
      [[[94, 350], [98, 360], [106, 368]], [[106, 350], [107, 359], [106, 368]], [[.2, .2, .24], [.26, .24, .3], [.4, .4, .4]]],
      [[[80, 338], [71, 348], [67, 360], [74, 370], [86, 373]], [[101, 350], [104, 358], [99, 366], [93, 371], [86, 373]], [[.7, .26, .34], [.6, .14, .14], [.55, .2, .16], [.44, .36, .34]], { cast: [2, -3] }],
      [[[79, 337], [90, 342], [101, 351]], [[80, 344], [89, 348], [101, 351]], [[.85, .85, .7], [.98, .98, .7], [.9, .9, .8]], { rag: 0, sharp: 1 }]]],
    // a white one with a single petal hanging
    white: [[366, 445, 34], [
      [[[346, 444], [344, 452], [348, 464]], [[353, 444], [352, 455], [348, 464]], [[.7, .7, .7], [.95, .95, .8], [1., 1., .95]]],
      [[[353, 438], [351, 455], [351, 469], [357, 477]], [[368, 446], [374, 458], [375, 467], [366, 475], [357, 477]], [[.4, .5, .8], [.46, .44, .66], [.6, .42, .64], [.95, .8, .8]]],
      [[[343, 426], [349, 416], [362, 418], [378, 425], [391, 440]], [[349, 442], [362, 446], [372, 448], [384, 448], [391, 440]], [[.5, .5, .34], [1., 1.1, .7], [1.2, 1.3, .96], [1.2, 1.3, 1.1], [1.15, 1.2, 1.1]], { cast: [0, 3] }], SPOT(347, 438, 9, 9, .06)]],
    // a small bowl, burnt all round
    bowl: [[305, 299, 37], [      [[[290, 322], [280, 306], [282, 290], [302, 278]], [[314, 318], [324, 304], [322, 288], [302, 278]], [[.3, .2, .3], [.5, .3, .4], [.9, .8, .8]], { lone: 1 }],

      [[[273, 281], [285, 272], [300, 272], [318, 276], [339, 283]], [[273, 283], [290, 293], [305, 304], [326, 301], [339, 283]], [[1.1, 1.1, 1.], [1.1, 1.05, .8], [1.05, .92, .66], [1.1, 1.05, .9], [1.15, 1.15, 1.1]], { rag: 1.6, sharp: 1 }],
      [[[316, 300], [328, 305], [336, 311]], [[314, 315], [326, 320], [336, 311]], [[.8, .8, .7], [1.1, 1.15, .95], [1.1, 1.1, 1.]]],
      [[[300, 293], [285, 293], [274, 299], [270, 307]], [[298, 317], [283, 317], [275, 314], [270, 307]], [[.7, .7, .6], [1.05, 1.1, .9], [1.15, 1.2, 1.], [1.1, 1.1, 1.05]]],
      [[[288, 298], [283, 310], [285, 322], [297, 331]], [[322, 300], [319, 315], [312, 325], [297, 331]], [[.6, .5, .4], [.46, .3, .16], [.5, .3, .26], [.84, .5, .4]], { cast: [0, -4] }], SPOT(312, 308, 8, 9, .24)]],
    // one the edge of the picture cuts, with a warm heart
    edge: [[708, 300, 58], [      [[[690, 336], [676, 312], [680, 288], [694, 270], [716, 258]], [[750, 340], [756, 312], [752, 286], [738, 268], [716, 258]], [[.24, .16, .24], [.4, .24, .3], [.6, .44, .5], [.8, .7, .7]], { lone: 1 }],

      [[[688, 302], [683, 285], [688, 268], [704, 258], [713, 250]], [[752, 302], [750, 272], [736, 262], [723, 256], [713, 250]], [[.55, .44, .5], [.98, .86, .74], [1.02, .86, .8], [1.02, .92, .84]]],
      [[[722, 284], [742, 280], [762, 292]], [[722, 328], [744, 330], [762, 292]], [[.5, .4, .3], [.84, .6, .4], [.9, .84, .7]]],
      [[[694, 303], [674, 315], [672, 325], [690, 337], [708, 344], [724, 348]], [[752, 303], [752, 325], [748, 338], [738, 346], [732, 348], [724, 348]], [[.3, .16, .24], [.44, .18, .18], [.44, .2, .24], [.55, .42, .42]]],
      [[[704, 277], [683, 278], [668, 283], [655, 292]], [[704, 312], [685, 309], [668, 304], [655, 292]], [[.46, .34, .24], [.92, .55, .4], [.96, .66, .46], [.84, .76, .66]], { cast: [2, 3], sharp: 1 }], SPOT(712, 306, 34, 26, .16), SPOT(715, 303, 20, 14, .85)], { stamens: [[715, 304], 28, 24, 14, .9, .8] }] };
  // a rose by its name, with its stamens
  const rose_ = (seed, name) => { const [at, petals, o = {}] = ROSES[name], m = PAINTED(seed, at, petals); if (o.stamens) { const [[x, y], n, w, h, lean, stray, from = 0] = o.stamens,      // where, how many, over what width and height, which way they lean, how much they stray from it, and how many of the last petals stand before them
     [cx, cy, R] = at, [rnd, near] = dice(seed + 9); for (let i = 0; i < n; i++) { const an = rnd() * TAU, e = sqrt(rnd()), px = x + cos(an) * e * w * .5, py = y + sin(an) * e * h * .5, a = lean + near(-stray, stray), long_ = near(5, 11), thick = near(.45, .8), qx = px + cos(a) * long_, qy = py + sin(a) * long_, t = near(.3, 1); m.sheet(2, 5, (u, s) => { const f = u * thick * (1 + .9 * s * s); return [(px + (qx - px) * s - sin(a) * f - cx) / R, (cy - (py + (qy - py) * s + 1.6 * sin(s * PI) + cos(a) * f)) / R, (petals.length - (from ? from + .5 : 0)) * .016 + i * 1e-4, t * (.35 + .65 * s)]; }, 0, rnd(), 7); } } return m; };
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
    // the light falls on some of it and leaves hollows between: 0 to 1
    const clump = (x, y) => .5 + .5 * sin(x * 15.3 + 2.3 * sin(y * 11.1 + .6)) * sin(y * 21.7 + 1.9 * sin(x * 8.3 + 2.));
    // a leaf: how much of the light it gets, from 0 to 1
    const leaf = (x, y, size, lit, much = .85, an = near(-1.3, 1.3), slim = near(.36, .56)) => { const g = glow(x, y), far = x > bx + .2 ? .62 : 1, c = mix3(mix3([33, 40, 33], [86, 100, 76], min(1, lit * 1.6)), [202, 212, 158], sq(max(0, lit * 1.5 - .5))); dab(x, y, size, size * slim, an, mix3(c.map(v => v * far), [142, 176, 142], .5 * g), much, .3); };
    // a bough of leaves: the ones on top are in the light
    const mass = (x, y, r, n, size, lit, o = {}) => { y = high(y); if (o.body) dab(x, y + r * .3, r * 2.1, r * 1.5, near(-.4, .4), mix3([45, 53, 42], [110, 130, 102], .8 * glow(x, y)), o.body, 0, 0); for (let i = 0; i < n; i++) { const a = bell() * 1.7, b = bell() * 1.15, px = x + a * r, py = y + b * r; if (rnd() < open(px, py) * 1.02) continue; const top = .5 - b * .75 + .2 * a * (px < bx ? 1 : -1); leaf(px, py, size * near(.6, 1.3), min(1, max(0, lit * (.25 + 1.1 * top) * near(.5, 1.5) * (o.patchy ? .36 + 1.4 * sq(clump(px, py)) : 1))), o.much); } };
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
    for (let i = 0; i < 330; i++) { const x = near(bx + .12, x1 + .02), c = .5 + .5 * sin(x * 41 + 2.6 * sin(x * 17 + 1)), y = high(near(-.1, .1)), long_ = near(.05, .16) + .14 * c * rnd(), n = 9 + long_ * 40 | 0, lit = near(.05, .4) * (.25 + 1.5 * c * c); if (rnd() > .2 + .8 * c) continue;      // in curtains, with the dark between them
      for (let j = 0; j < n; j++) { const px = x + .005 * sin(j * .3 + i) + near(-.006, .006), py = y + long_ * j / n; if (rnd() < open(px, py)) continue; leaf(px, py, .0082, lit * near(.4, 1.5), .6, 1.57 + near(-.85, .85), near(.26, .5)); } }
    // the bushes of the bank, on the left, where the sun falls; and lower down, less and less of it
    for (let i = 0; i < 96; i++) { const y = pow(rnd(), .8) * .42 + .05; mass(near(x0 - .02, bx - .16), y, near(.025, .05), 44, .0076, near(.3, .8) * (1 - 1.2 * max(0, y - .2)), { body: .55, patchy: 1 }); }
    for (let i = 0; i < 40; i++) { const x = near(bx - .2, x1), y = near(.22, .5); mass(x, y, near(.03, .06), 26, .008, near(.08, .5) * (x > bx + .25 ? .5 : 1)); }
    // a few near ones, that shine
    for (let i = 0; i < 640; i++) { const x = near(x0, bx - .15), y = high(near(-.1, .42)), c = clump(x, y); if (rnd() > c * c * 1.3) continue; leaf(x, y, near(.0055, .0115), near(.66, 1.02), .75); }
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
      if (w.w > 10.5 && w.w < 12.5) {
        float t0, t; vec4 h = fract(floor(w.x) * vec4(.618, .381, .733, .247) + .13); t0 = .05 + .55 * h.x; t = young < .5 ? -1. : spring.z - falls(fract(w.x)) - t0; if (t < 0. || t > 5.) return vec4(9., 0., 0., 0.);
        float deep = u.y + w.y, way = h.y > .5 ? 1. : -1., rock = 1.25 * t + h.z * 6.; slim_ = .35 + .65 * abs(cos(.75 * t + h.w * 3.)); falling = vec4(0., 0., .8 * exp(-.7 * t), smoothstep(0., .25, t) * smoothstep(5., 3., t) * smoothstep(6.3, 5., spring.z - pace.z));
        return vec4(way * (.03 + .07 * h.w) * (1. - exp(-1.3 * t)) + .022 * (sin(rock) - sin(h.z * 6.)), sunk(t0, deep) - deep - .05 * (1. - exp(-2.2 * t)) + .034 * t + .009 * cos(2. * rock), way * (.5 * t + .6 * sin(rock)) + h.x * 6., 0.);
      }
      if (young < .5 || (w.w > 5.5 && w.w < 12.5) || w.x < 0.) return vec4(0.);
      bool back = w.y > 1.5; float at_ = back ? w.y - 2. : -w.y, t = spring.z - falls(w.x), side = fract(w.x * 7.3) - .5, last = smoothstep(6.3, 5., spring.z - pace.z);
      if (t < 0.) { float up = -t; if (back || up > 1.6) return vec4(9., 0., 0., 0.); float h = (.82 * up - .15 * up * up) / lay.w; falling = vec4(1., at_, 0., 1.); speed = (.82 - .3 * up) / lay.w; slim_ = 1. - .13 * pow(sin(min(up, 1.5) * 2.1), 2.); return vec4(side * .1 * up + .02 * sin(up * 3.6), at_ - u.y - h, side * (1.1 * up + .5) + .22 * sin(up * 3.), 0.); }
      float deep = abs(u.y - at_), off = (sunk(t, deep) - deep) * last; speed = sinks(t, deep) * last; falling = vec4(back ? 0. : step(t, .6), at_, back ? 0. : exp(-.5 * t) * smoothstep(0., .1, t) * last, 1.);
      return vec4(back ? 0. : side * .05 * exp(-1.1 * t) * sin(1.7 * t), back ? -off : off, (side * .5 * exp(-.9 * t) * cos(1.4 * t) + .1 * exp(-.6 * t) * sin(1.9 * t)) * last, 0.);
    }`,
    // what a fall sets free. The whole part of d.z says what it is:
    // 0 the air it took down: shed on the way, most of it at once, carried a little further by its own speed; then every bubble goes up, the large ones first, and is gone at the surface
    // 1 beads of air that stay on the petals, and leave them one by one   2 pollen, out of its heart   3 drops thrown up, seen through the surface   4 the small rings they make when they come back
    // 5 specks that hang in the water, always   6 a bubble that comes up from below, again and again, and   7 the ring it makes at the surface
    // own: the rose's luck, where it touches the water. For 1 and 2 luck.y is how deep its place is. For 5 to 7 own.y is where the surface is
    rise: `${FALL}
    vec4 rise(vec2 u, vec2 luck, vec2 own) {
      if (d.z > 5.) {
        float seen_ = mix(.25, 1., grown(sunlit(u), 1.6)), t = T * mix(.6, 1.2, luck.y) + luck.x * 60.; if (d.z < 6.) return vec4(.022 * sin(t * .21 + luck.y * 9.) + .008 * sin(t * .63), .016 * sin(t * .17 + luck.x * 30.) - .006 * cos(t * .5), seen_ * (.35 + .65 * pow(.5 + .5 * sin(t * .8), 2.)), 1.);
        float turn_ = 9. + 6. * luck.y, p = fract(T / turn_ + luck.x), deep = u.y - own.y, up_ = p * turn_ * (.045 + 7. * b.z), s = (up_ - deep) / (.045 + 7. * b.z);
        if (d.z < 7.) return up_ > deep ? vec4(0.) : vec4(.007 * sin(p * turn_ * 3.1 + luck.y * 30.) + .02 * sin(p * turn_ * .7), -up_, seen_ * smoothstep(0., .6, p * turn_) * smoothstep(0., .012, deep - up_), .8 + .3 * up_ / deep);
        return s < 0. || s > 1.4 ? vec4(0.) : vec4(.02 * sin(deep / (.045 + 7. * b.z) * .7), own.y - u.y, seen_ * smoothstep(0., .08, s) * pow(1. - s / 1.4, 1.6), .2 + .9 * sqrt(s / 1.4));
      }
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
      const L = linear, air = L('#f3e6ec'), gold = L('#ffdf86'), leaf = (mould, tone, much, fuzz = .014) => ({ mould, dye: [...tone, ...tone, ...tone, ...air], above: .15, zoom: .8, blur: .012, fuzz, much });
      const tones = l => l.flatMap(h => shown([1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))), PINK = tones(['#8c5e64', '#b48d96', '#e9ccd8', '#f9eaf2']), CREAM = tones(['#84645f', '#b59c99', '#e8d5d4', '#faeff3']), WHITE = tones(['#7d7468', '#b3a9a8', '#e6dcdc', '#fbf8fa']);
      const one = (seed, name, dye = PINK) => ({ mould: () => rose_(seed, name), dye, above: 0, blur: .003, fuzz: .004, zoom: .8 });
      return [
        // the colours are the ones the print will show: pink ones, and two that are closer to cream
        one(61, 'foot'), one(62, 'tall'), one(63, 'open', CREAM), one(64, 'skirt', CREAM), one(65, 'small'), one(66, 'white', WHITE),
        leaf(() => SPRAY(71, { stalks: 14, size: .19, wide: .33, spread: 2.2, room: .72 }), L('#93a886'), [2.3, 1.7]), leaf(() => SPRAY(72, { stalks: 2, size: .56, wide: .46, spread: .7, droop: 1, room: .3 }), L('#7f976c'), [2.3, 1.3]),
        leaf(() => STEM(81, [[.5, 1.15, 0], [.46, .98, 0], [.3, .6, 0], [.02, -.1, 0], [-.15, -.9, 0]]), L('#a3aa78'), [3.4, 1.6]), leaf(() => STEM(82, [[-1.05, -.1, 0], [-.6, .18, 0], [-.1, .2, 0], [.4, .34, 0], [1.05, -.05, 0]], .007), L('#a3b070'), [3.8, 1.8]), leaf(() => STEM(83, [[.2, .7, 0], [-.2, .45, 0], [-.42, .1, 0], [-.4, -.35, 0]]), L('#a3aa78'), [3.4, 1.6]),
        // loose petals: one that shows its hollow, one that shows its back
        ...[[.42, [.2, .5, 1], '#dd8a9e'], [-.35, [-.3, .9, .5], '#e2a08f']].map(([bow, d, base]) => ({ dye: [...L(base), ...L('#f9d9e2'), ...gold, ...air], above: .1, blur: .016, fuzz: .009, zoom: .66, much: [1.38, .3], mould: () => { const m = mould(); m.petal({ az: 0, long_: 1.3, wide: .52, rise: [bow + .3, bow - .5], cup: .42, sharp: .5, belly: .62, from: 0, luck: .4, extra: 2, turn: .25, nu: 12, nv: 16 }); m.aim(0, d, [-.6, 0, 0]); return m; } })), one(68, 'bowl'), one(69, 'edge', CREAM)];
    },
    // how the waves carry what is seen in the surface: across, up or down, how much light they send on, and whether they show it at all.
    // They lie in rows, close together where the water begins, wider above; line_: where that is, how the rows bend
    torn: `uniform vec4 line_, burn_, hits_[4]; ${FALL}
      // hits_: where a rose went in, its luck, its size   calm_: where the cat is, and how large: the water is quieter there
      // the surface lies over us like a ceiling: near the line it is far away. The rings are round on it, so on the picture they are not
      uniform vec4 calm_; vec2 ceiling_(vec2 u) { return vec2(u.x - .8, 1.) / (max(line_.x - u.y, -.03) + .2); }
      // the slope of the rings, and how high they stand
      vec3 ring_ = vec3(0.); float flash_ = 0., wash_ = 0.;      // as found the last time; how much light comes in where a rose has just hit the water; how much its rings have smoothed what they went over
      vec3 rings_(vec2 u) {
        vec3 s = vec3(0.); ring_ = s; flash_ = wash_ = 0.; if (young < .5) return s;
        for (int i = 0; i < 3; i++) { if (hits_[i].w <= 0.) continue; float t = spring.z - falls(hits_[i].z); if (t < 0. || t > 5.) continue; vec2 d = (ceiling_(u) - ceiling_(hits_[i].xy)) * (line_.x - hits_[i].y + .2); flash_ += hits_[i].w * exp(-dot(d, d) * 300. / (1. + 5. * t)) * exp(-3.6 * t) * min(t * 14., 1.); float e = length(d) + 1e-4, f = e - .06 - .34 * t, back_ = .05 + .16 * t; wash_ = max(wash_, hits_[i].w * smoothstep(.05, -.05, f) * exp(-.55 * t) * min(t * 6., 1.) * smoothstep(7.9 - 1.6, 5., spring.z - pace.z)); float w = (f > 0. ? exp(-f * f * 900.) : exp(-f * f / (back_ * back_))) * exp(-.72 * t) * min(t * 9., 1.) * min(5. - t, 1.) * hits_[i].w, turn_ = f * 118. / (1. + .55 * t) + 1.2; s += vec3(d / e * cos(turn_), sin(turn_)) * w; }
        vec2 c = (u - calm_.xy) / calm_.z; ring_ = s * (1. - .7 * exp(-pow(dot(c, c), 2.))) * smoothstep(6.3, 5., spring.z - pace.z); return ring_;
      }
      float net_(vec2 p) {
        vec2 q = p; float c = 1.; for (int n = 0; n < 4; n++) { float t = T * .62 * (1. - 3.5 / float(n + 1)) + 23.; q = p + vec2(cos(t - q.x) + sin(t + q.y), sin(t - q.y) + cos(t + q.x)); c += 1. / length(vec2(p.x / (sin(q.x + t) * 200.), p.y / (cos(q.y + t) * 200.))); }
        return min(pow(abs(1.17 - pow(c / 4., 1.4)), 10.) * 1.25, 1.6);
      }
      float edge(float x) { return line_.x + .016 * sin(x * 7. + 1.) + .008 * sin(x * 23.); }
      // The ripples lie side by side, all as thick, and they slant: down to the right on the left of the picture, flat in the middle (line_.z), up to the right on its right
      float level_(vec2 u) { return line_.x - u.y; }
      float slant(float x) { return clamp(.4 * (line_.z - x), -.216, .216); }
      float bowed(float x) { float d = abs(line_.z - x); return d < .54 ? -.2 * d * d : -.05832 - .216 * (d - .54); }
float ripple(vec2 u) { float far_ = max(line_.x - u.y, -.05) + .6; return 34. / far_ - (bowed(u.x) + .05) * 34. / (far_ * far_) + 1.9 * (noise(vec2(u.x * 2.6 + 4., u.y * 7.)) - .5) + .8 * (noise(vec2(u.x * 8. - 3., u.y * 17.)) - .5) - T * .7; }
      // the swell over us: x, y how far it moves what is seen through it, z how much light it gathers there
      vec3 swell_(vec2 u) {
        vec2 g = vec2(u.x - .8, 1.) / (max(line_.x - u.y, -.05) + .25); float h1 = noise(g * vec2(1.7, 3.1) + T * vec2(.12, .42)), h2 = noise(g * vec2(3.9, 6.7) - T * vec2(.16, .6) + 9.), h3 = noise(g * vec2(2.6, 4.4) + T * vec2(-.2, .25) + 23.), h4 = noise(g * vec2(.7, 4.6) + vec2(h2 * .5, T * .5 + h3 * .9) + 41.), away = length((u - calm_.xy) / calm_.z * vec2(.8, .78));      // h4: the crests, long and lying across, broken here and there, and none over the cat
        return vec3(vec2(h3 - .5, h1 - .5) * .084 / g.y + vec2(h2 - .5, h3 - .5) * .04 / g.y, pow(1. - abs(2. * h4 - 1.), 9.) * smoothstep(.32, .62, h2) * smoothstep(1., 1.5, away)); }
      float cut(float n) { return smoothstep(.3, .7, n) - .5; }
      float quiet(vec2 u) { vec2 c = (u - calm_.xy) / calm_.z; return 1. - .6 * exp(-pow(dot(c, c), 2.)); }
      // Each one carries what it shows a little to a side, so an image keeps its shape and only its edges come out in teeth. Dark water shows between them, more and more toward the line, until what is left of an image is a row of strokes
      float row_ = 0.;      // which ripple it was, the last time
      vec4 torn(vec2 u) {
        float up = edge(u.x) - u.y; if (up < -.03) return vec4(0., 0., 1., 1.); vec3 shake = rings_(u); float b = ripple(u); row_ = b; float much = (1. - .8 * wash_) * (.03 + .97 * smoothstep(.46, .24, up)) * quiet(u), turn_ = b * 6.2832 + 4. * noise(vec2(u.x * 3.1, b * .21)), tooth = sin(turn_) * (.25 + 1.5 * noise(vec2(u.x * 4.3 + 9., b * .37 + 3.)));
        // sharp: a ripple goes to its side at once, stays there, and the next one goes to the other
        float n1 = cut(noise(vec2(u.x * 3.7 + T * .11, b * 1.55))), n2 = cut(noise(vec2(u.x * 10. - T * .2, b * 2.9 + 11.))), n3 = noise(vec2(u.x * 2.1, b * .28 - T * .22)) - .5, gap_ = .2 * tooth + 1.2 * (noise(vec2(u.x * 7.5 + 3., b * 1.35 + 23.)) - .5) + .3 * n2, need = mix(-.6, .08, smoothstep(.32, .03, up));
        return vec4((n1 * .048 + n2 * .03 + n3 * .034 + tooth * .01) * much + shake.x * .075, (cos(turn_) * .005 + n2 * .008) * much + shake.y * .055, max(1. + .9 * shake.z + (.22 + .34 * tooth + .5 * n2 + .4 * n1) * much + .5 * smoothstep(.3, .05, up), .05), mix(1., smoothstep(-.15, .13, gap_ - need), smoothstep(.62, .4, up)));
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
      // we look up through it: the trunks stand almost as they do, a little closer together the higher they go
      vec2 top_() { return vec2(burn_.x, -.34); }
      vec3 wood(vec2 u) { u.x = burn_.x + (u.x - burn_.x) / max(.86 + .36 * u.y, .84); vec2 m = clamp((u - box_.xy) / (box_.zw - box_.xy), .004, .996); return texture2D(wood_, vec2(m.x, 1. - m.y)).rgb / hdr; }
      // the water has a body: whatever is far away is lost in it. It is lighter toward the surface and under the sun, and dark below
      vec3 haze(vec2 u) { float x_ = (u.x - burn_.x) * .95; vec3 c = mix(seen(vec3(84., 102., 91.)), seen(vec3(51., 63., 58.)), smoothstep(.2, .62, u.y)); c = mix(c, seen(vec3(28., 35., 35.)), smoothstep(.54, .98, u.y)); c *= mix(.7, 1., exp(-x_ * x_)); return c; }
      void main() {
        vec2 p = vec2(at.x * asp, 1. - at.y), u = framed(p); float came = sunlit(u), day = grown(came, 1.6), up = edge(u.x) - u.y; vec3 c = vec3(0.);
        // under the water: brown, dim, never black
        float a = noise(u * 3. + T * .02), b_ = noise(u * vec2(5., 8.) + 4.); vec3 body = haze(u), deep = body * (.95 + .08 * a + .02 * b_); if (up < .14) { float down_ = max(-up, 0.), bed_ = smoothstep(.45, .8, noise(u * vec2(7., 9.) + 2.) * .6 + noise(u * vec2(17., 21.) + 6.) * .4) * smoothstep(.05, .4, down_); deep *= 1. - .3 * bed_; float ray_ = noise(vec2((u.x - burn_.x) / (down_ + .9) * 9. + T * .03, 4.)); deep += vec3(.0085, .0088, .0088) * (.35 + ray_) * exp(-down_ * 4.2) * smoothstep(.14, .0, up);
          // where the surface breaks, light falls in
          if (young > .5) for (int i = 0; i < 3; i++) { if (hits_[i].w <= 0.) continue; float t = spring.z - falls(hits_[i].z); if (t < 0. || t > 5.) continue; vec2 q = u - hits_[i].xy + vec2(0., .2); float lean_ = q.x / max(q.y, .05); deep += vec3(.14, .185, .168) * hits_[i].w * (.25 + smoothstep(.3, .8, noise(vec2(lean_ * 11. + float(i) * 7., t * .7)))) * exp(-lean_ * lean_ * 7. - 2.4 * max(q.y - .2, 0.)) * (1. - exp(-7. * t)) * exp(-.95 * t) * min(5. - t, 1.) * smoothstep(6.3, 5., spring.z - pace.z); } }
        if (up > -.03) {
          vec2 v_ = u + touched(p) * .01; vec4 w = torn(v_); float calm = quiet(u); vec3 sw = swell_(v_) * vec3(1., 1., 1. - .7 * wash_); sw.xy *= mix(.2, .8, smoothstep(.5, .2, up)); sw.z *= smoothstep(.5, .25, up); vec2 q_ = u + w.xy + sw.xy, way = vec2(1., slant(u.x)); float cut_ = smoothstep(.42, .22, up), smear_ = .0006 + .007 * cut_;
          vec3 far = (wood(q_) * 2. + wood(q_ + way * smear_) + wood(q_ - way * smear_) + wood(q_ + way * smear_ * 2.2) + wood(q_ - way * smear_ * 2.2)) / 6. * 1.32 * mix(vec3(1.34, 1.34, 1.42), vec3(1.), cut_ * .6); far += vec3(.03, .04, .042) * lump(u, burn_.xy + vec2(0., .08), vec2(.42, .26)); 
          far *= 1. + .8 * sw.z; float inside = 0.;
          // toward the line there is only the dark of the water, given back
          far *= mix(1., min(w.z, 1.5), .8 * cut_) * mix(1., 1.12, cut_); far = mix(far, deep * 1.1, clamp(.92 * smoothstep(.27, .03, up) + .5 * cut_ * (1. - w.w), 0., 1.) * smoothstep(.0, .12, u.y) * (1. - .7 * inside));
          // what is left of it: leaves cut off by the ripples, short, sharp, slanted, many where the wood is and few near the line
          float b = row_; for (int i = 0; i < 3; i++) {
            float n = float(i), r_ = b * (i == 0 ? .9 : i == 1 ? 1.5 : 2.2) + n * 17.3, row = floor(r_), y_ = fract(r_) - .5, x_ = u.x * (i == 0 ? 6.5 : i == 1 ? 11. : 18.) + hash(vec2(row, n + 3.)) * 40. + T * .02, h1 = hash(vec2(floor(x_), row + n * 9.)), h2 = hash(vec2(row, floor(x_) + 7.)), h3 = fract(h1 * 57.3 + h2 * 13.1), half_ = mix(.14, .5, h2 * h2), e = (fract(x_) - .5 - (h3 - .5) * (1. - 2. * half_)) / half_, bend_ = y_ + .2 * e * (h2 - .5) + .09 * sin(e * 3.1 + h1 * 6.), thin = max(1. - e * e, 0.) * mix(.09, i == 0 ? .15 : .22, h3);
            float there = step(mix(.8, .36, smoothstep(.05, .38, up)), h1) * step(abs(e), 1.) * exp(-bend_ * bend_ / (thin * thin + 1e-4)) * smoothstep(1., .5, abs(e)) * cut_ * calm * (1. - .85 * wash_) * (.7 + .3 * sin(T * (.6 + h2) + h1 * 40.));
            vec3 leaf_ = min(wood(vec2(u.x + (h2 - .5) * .05, u.y - .04 - .12 * h3)) * (1.7 + 1.4 * h2), seen(vec3(208., 222., 190.))); float sky_ = step(.95, h1) * step(.5, n) * smoothstep(.44, .24, up) * exp(-abs(u.x - burn_.x) * .6); far = mix(far, leaf_ * vec3(1.04, 1., .9) + seen(vec3(104., 118., 92.)) * (.3 + h3) + seen(vec3(232., 236., 230.)) * sky_, there * mix(1., .7, smoothstep(.2, .45, up))); }      // a few of them show the sky
          // the rings: each one holds the light of the sky on one side and the dark of the water on the other
          if (young > .5) { vec3 s_ = ring_; float near_ = .3 + .7 * exp(-length(u - burn_.xy) * 2.2); float broken_ = .45 + 1.1 * smoothstep(.25, .8, noise(vec2(u.x * 9. + T * .8, row_ * .7))); far = mix(far, deep, clamp(-s_.z * 1.9, 0., .9)); far += vec3(.26, .34, .31) * near_ * broken_ * pow(max(s_.z, 0.), 1.5) * 4.2; far += vec3(1., 1.2, 1.1) * flash_ * mix(1., broken_, .5); }
          far = mix(far, body * 1.08, 1. - exp(-.12 * max(1. / (max(level_(u), 0.) + .2) - 2.2, 0.))); c = mix(deep, far, smoothstep(-.04, .13, up));
        } else c = deep;
        c *= mix(vec3(.2, .25, .3), vec3(1.), day) * (1. + .3 * smoothstep(0., .9, came) * exp(-1.3 * max(came, 0.))); gl_FragColor = vec4(c * hdr, 1.);
      }`,
    // while the cat sleeps the sun leaves the wood too
grade: `vec2 b_ = u - vec2(dawn.x, -.34); float a_ = b_.x / b_.y, beam = noise(vec2(a_ * 21. + T * .06, T * .1)) * .6 + noise(vec2(a_ * 47. - T * .08, T * .16 + 5.)) * .4; beam = smoothstep(.56, .86, beam) * exp(-a_ * a_ * 1.5) * smoothstep(.02, .4, u.y) * exp(-max(u.y - .35, 0.) * 1.6);
      c = c * vec3(.94, 1.015, 1.) + vec3(.03, .044, .034) * beam * grown(sunlit(u), 2.2); c *= mix(vec3(1.), vec3(.095, .15, .265), night);`,
    scene(L) {
      const { asp, cx, cy, S, slim, frame } = L, [rnd, near, bell] = dice(551), k = frame ? 1 : slim ? S / .34 : min(1, max(.7, S / .34)), lay = frame ? [0, 0, 0, 1] : [cx - 1.088 * k, cy - .455 * k, 0, k], sparks = [], floats = [], P = 490;
      const clear = (x, y) => { if (frame) return 9; const px = (lay[0] + x * k - cx) / S, py = (lay[1] + y * k - cy) / S; return min(hypot((px + .2) / .98, (py + .46) / .9), hypot((px - .14) / 1.1, (py - .55) / .84)); };
      // a rose: which, where its middle is, how large
      const hits = [], put = (tile, x, y, r, o = {}) => { const size = r / (tile < 6 || tile > 12 ? .8 : .72);
        floats.push({ tile, x, y, size, luck: rnd(), alone: 1, sway: .5, ...o }); };
      if (frame) {
        // the surface gives them back
        for (const [t, x, y, r, o] of [[1, 497, 128, .165, { lit: 1.2 }], [3, 212, 192, .09, { lit: .6, tint: [1, .88, .86] }], [4, 120, 252, .075, { lit: .9 }], [5, 380, 232, .085, { lit: .8 }], [14, 612, 214, .1, { lit: .66, tint: [1, .97, .9] }], [2, 700, 204, .15, { lit: .68, tint: [1, .97, .92] }], [4, 14, 152, .06, { lit: .5 }], [3, 55, 60, .05, { lit: .4, tint: [1, .84, .7] }], [13, 345, 125, .035, { lit: .5 }], [3, 685, 66, .085, { lit: .5 }], [13, 305, 264, .07, { lit: .8 }], [5, 412, 296, .04, { lit: .6 }], [14, 560, 282, .085, { lit: .6, tint: [1, .98, .94] }]]) put(t, x / P, y / P, r, { above: 1, ...o });
        for (const [t, x, y, r, o] of [[6, 95, 455, .15, { lit: .5 }], [6, 205, 455, .11, { lit: .45, flip: 1 }], [7, 425, 455, .08, { lit: .3, tint: [.8, 1, 1.05] }], [8, 214, 345, .11, { lit: .5 }], [10, 385, 395, .11, { lit: .5 }], [9, 618, 312, .27, { lit: .55 }], [10, 300, 470, .09, { lit: .5 }]]) put(t, x / P, y / P, r, o);
        // the middle of each and half its size, as in ROSES
        for (const [t, x, y, r, o] of [[4, 98, 343, 36], [13, 305, 299, 37], [3, 173, 431, 56], [5, 366, 445, 34], [1, 472, 262, 86], [5, 537, 318, 14, { lit: .8 }], [4, 412, 333, 17, { lit: .8 }], [14, 624, 329, 27, { lit: .75 }], [14, 708, 300, 58, { lit: .92 }], [0, 488, 417, 76], [2, 637, 417, 63]]) put(t, x / P, y / P, r / P, o);
        for (const [t, x, y, r, o] of [[7, 625, 75, .1, { lit: .5 }], [7, 705, 98, .11, { lit: .45, flip: 1 }], [7, 603, 18, .05, { lit: .6 }]]) put(t, x / P, y / P, r, o);
      }
      // on the page: places are given as they are seen there, in window heights. Never behind the cat, nor behind a word
      let sun_ = [.68, .07]; const left = cx - 1.06 * S;
      if (!frame) {
        const wide = asp > 1.2, line = lay[1] + .6 * k, end = asp, at = (t, X, Y, r, o = {}) => { const x = (X - lay[0]) / k, y = (Y - lay[1]) / k; if (o.over || clear(x, y) > 1.02 + .55 * r / S) put(t, x, y, r / k, { misty: o.above ? .1 : r < .05 ? .08 : .02, ...o }); };
        // stalks that come up from below, out of our sight, and sway
        const weeds = list => { for (const [X_, long_] of list) for (let i = 0; i < 3; i++) at(rnd() < .5 ? 8 : 10, X_ + near(-.035, .035), 1.02 - long_ * near(.1, .32), long_ * near(.5, .8), { lit: near(.16, .3), misty: .3, tint: [.62, 1.05, .85], sway: 3.4, flip: rnd() < .5 ? 1 : 0, over: 1 }); };
        // one rose, and the same given back by the surface: as far above the line as the rose is under it
        const pair = (t, X, Y, r, o = {}, back = {}) => { const luck = o.luck == null ? rnd() : o.luck, Yb = back.y == null ? 2 * line - Y : back.y, touch = (Y + Yb) / 2, ty = (touch - lay[1]) / k; enter(X, Y, touch, r, luck); at(t, X + (back.dx || 0), Yb, r * (back.k || .92), { above: 1, lit: .72 * (o.lit || 1), tint: [1, 1, 1.02], flip: o.flip, over: o.over, ...back, luck, touch: ty }); return () => at(t, X, Y, r, { ...o, luck, touch: ty }); };
        // one whose image in the surface is out of sight, or behind another
        const alone = (t, X, Y, r, o = {}) => { const luck = o.luck == null ? rnd() : o.luck, touch = min(line - (o.high || .04), Y - .1); enter(X, Y, touch, r, luck); return () => at(t, X, Y, r, { ...o, luck, touch: (touch - lay[1]) / k }); };
        sun_ = wide ? [(left - .175 - lay[0]) / k, (.05 - lay[1]) / k] : slim ? [(asp * .9 - lay[0]) / k, (.03 - lay[1]) / k] : [(asp * .66 - lay[0]) / k, (.1 - lay[1]) / k];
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
        // Everything stands as in the picture that this comes from: the column at its middle (an image, a tall rose, a large one at its foot, without a gap) and the others as far from it as they are there, with all that dark water between them.
        // What would fall behind the cat or behind a word is left out, or moved as little as it can be. What is at the right edge there is at the right edge here. Numbers are points of the picture; z is how large one of them is here
        if (wide) {
          const menu = .3, z = min(1, (left - menu) / .46) / P, foot = left - 63 * z - .022 + 16 * z, X = x => foot + (x - 488) * z, Y = y => lay[1] + y / P * k, right = x => end - (735 - x) / P;
          for (const [t, x, y, r, o] of [[5, X(384), 250, 46, { lit: .85 }], [13, max(menu + 38 * z, X(305)) + .014, 262, 36, { lit: 1.05 }]]) at(t, x, Y(y), r * z, { above: 1, luck: STILL, touch: .5, ...o });
weeds([[menu + .02, .3], [menu - .05, .22], [.05, .26], [X(425), .24], [X(560), .2], [right(690), .3], [right(610), .22]]);
          at(8, .2 + 41 * z, Y(414 - 86), 52 * z, { lit: .4 }); at(10, X(392), Y(395), 50 * z, { lit: .42 }); at(10, X(302), Y(466), 42 * z, { lit: .4, flip: 1 });
          later.push(alone(13, max(menu + 38 * z, X(305)), Y(299), 37 * z, { lit: .92, luck: STILL }), alone(4, X(412), Y(333), 17 * z, { lit: .78, luck: STILL }),
            pair(14, right(706), Y(300), 58 * z, { lit: .88, luck: .4, over: 1 }, { y: Y(218), dx: -.015, k: 1.15, lit: 1., tint: [1, .98, .97] }),
            alone(3, .2, Y(414), 52 * z, { lit: .92, luck: STILL }), alone(5, X(366), Y(445), 34 * z, { lit: .92, luck: STILL }),
            pair(1, X(472), Y(262), 86 * z, { lit: .98, luck: .72, over: 1 }, { y: Y(128), dx: .012, k: .96, lit: 1.12 }),
            alone(0, X(488), Y(417), 76 * z, { lit: 1, luck: .1, high: .15, over: 1 }), alone(2, right(690), Y(417), 63 * z, { lit: .92, luck: STILL, over: 1 }));
        } else if (slim) {
          // a phone: the menu takes the lower half, and every line of it has words almost to the edge. The column stands at the right, and the others keep to the gaps
          later.push(pair(1, asp * .95, line + .15, .062, { lit: .96, luck: .12 }, { y: line - .06, k: .95, lit: .9 }), pair(5, asp * .06, line + .05, .024, { lit: .8, luck: STILL }));
          weeds([[asp * .97, .14], [asp * .7, .1], [asp * .4, .1]]);
          later.push(alone(5, asp * .985, .775, .026, { lit: .8, luck: STILL }), alone(0, asp * .84, .9, .076, { lit: .98, luck: .5, high: .1 }), alone(2, asp * .57, .955, .044, { lit: .85, luck: STILL }));
        } else {
          // upright: the column stands between the menu and the cat, and what is low in the picture has all the water under it
          const z = .75 / P, tall = left - .078, low = line - 32 * z, foot = low + 84 * z + .122;
          weeds([[.04, .2], [.2, .16], [.5, .15], [.62, .22], [end - .03, .24]]); at(8, .15, foot - .02, .07, { lit: .36 });
          later.push(alone(4, .07, foot - .035, .042, { lit: .9, luck: STILL }), pair(14, end - .012, line + .115, .078, { lit: .86, luck: .4, over: 1 }, { y: line - .06, k: 1.3, dx: -.012, tint: [1, .97, .93], lit: .56 }), alone(3, .115, foot + .085, .074, { lit: .9, luck: STILL }), alone(5, .44, foot + .15, .042, { lit: .88, luck: STILL }),
            pair(1, tall, low, 86 * z, { lit: .98, luck: .72, over: 1 }, { y: low - 134 * z, dx: .006, k: .96, lit: 1.08 }), alone(0, tall + .035, foot, .132, { lit: 1, luck: .1, high: .15, over: 1 }), alone(2, end - .2, foot + .12, .1, { lit: .92, luck: STILL }));
        }
        // specks, and the bubbles that keep coming up on both sides of the cat
        const wx = X_ => (X_ - lay[0]) / k, wy = Y_ => (Y_ - lay[1]) / k, water_ = [.84, .97, .92];
        for (let i = 0; i < 16; i++) { const X_ = near(0, asp), Y_ = near(line - .16, 1), b = pow(rnd(), 5); if (clear(wx(X_), wy(Y_)) < 1.02) continue; sparks.push({ x: wx(X_), y: wy(Y_), size: (.0009 + .0012 * rnd() + .0034 * b) / k, lit: near(.12, .5) * (1 - .6 * b), colour: water_, luck: rnd(), luck2: rnd(), wave: 0, lean: [0, .6], pace: 5.5, disc: b > .3 ? 1 : 0 }); }
for (const [X_, Y_, n] of wide ? [[left - .3, 1.02, 14], [left - .1, .86, 16], [left - .02, 1.03, 9], [end - .1, .9, 15]] : slim ? [[asp * .9, .9, 12], [asp * .05, .98, 8]] : [[left - .02, .86, 14], [.13, .88, 10], [end - .2, .9, 14]]) {
          const way = rnd(), from = rnd(); for (let i = 0; i < n; i++) { const big = pow(rnd(), 3), o = { x: wx(X_ + near(-.004, .004)), y: wy(Y_ + near(0, .012)), size: (.0022 + .0052 * big) / sqrt(k), lit: near(.45, .8), colour: water_, luck: (from + (i + near(-.25, .25)) / n * .62) % 1, luck2: way, wave: 0, lean: [0, .6 - near(.02, .08)] }; sparks.push({ ...o, pace: 6.5, disc: big > .25 ? 3.95 : 3.5 }, { ...o, pace: 7.5, disc: 5, lit: .2, size: .012 / sqrt(k) + o.size * 1.6 }); }
        }
        for (const f of later) f();
      }
      const wide_ = (x, d) => sun_[0] + (x - sun_[0]) * 1.2 + d, box = frame ? [wide_(0, -.02), -.02, wide_(1.5, .02), .66] : [wide_(-lay[0] / k, -.03), -lay[1] / k - .03, wide_((asp - lay[0]) / k, .03), .66];
      return { lay, sparks, floats, asp, paint: { box, dabs: GROVE(box, sun_, frame ? 1 : 0) }, mist: [.07, .17, .145], dawn: [...sun_, .1, .5], set: { line_: [.6, 0, frame ? 1.03 : ((asp > 1.2 ? left - .05 : slim ? asp * .9 : left - .03) - lay[0]) / k, 0], burn_: [...sun_, frame ? 1 : 0, 0], hits_: Array.from({ length: 4 }, (_, i) => hits[i] || [0, 0, 0, 0]).flat(), calm_: [(cx - lay[0]) / k, (cy - lay[1]) / k, S / k, 0] },
        glow: [[.13, .13, .13], [.12, .12, .12], [.11, .11, .11], [.075, .075, .076], [.042, .042, .043], [.018, .018, .019], [.007, .0068, .007]], develop: [1.24, .3, 0, 0], shade: [0, 0, 0, 0], rich: 1.1 };
    }
  };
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
      const painted = (q, sharp) => { const to = cloth(...spec.size); flat(q, to); gl.bindTexture(gl.TEXTURE_2D, to.t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); if (spec.tile) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT); const ani = gl.getExtension('EXT_texture_filter_anisotropic'); if (ani) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, sharp); return to; };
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
