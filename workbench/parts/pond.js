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

