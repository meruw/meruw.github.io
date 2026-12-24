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
