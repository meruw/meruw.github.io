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

