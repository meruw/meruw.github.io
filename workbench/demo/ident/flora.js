/* meruw.dev home page: flowers of light.
 *
 * Every petal is a real surface: a fan that is cupped, bent and ruffled, turned around the axis of its
 * flower and seen through a lens. Glass petals let the light through and show their veins; foil petals,
 * for the roses of the garden, are solid and catch it. Stems, stamens, dew and bubbles travel through the
 * same program. The whole planting is one buffer, so drawing it costs two calls: the surfaces, then the
 * points. air.js lays the result into the sky.
 *
 * Everything is measured in window heights, y pointing down; z grows toward the viewer.
 */
(function () {
  'use strict';
  const { PI, sin, cos, min, max, hypot, abs, round, sqrt } = Math, TAU = PI * 2, FLOATS = 24;
  const GLASS = 0, GILT = .25, STEM = 1, FOIL = 2, WRAP = 2.25, HAIR = 3, DEW = 4, ANTHER = 5, BUBBLE = 6, BOKEH = 7, BLUR = 9, FOILSTAR = 10, FLARE = 11;

  // a0: u across, v outward, what it is, its own chance      a1: where the flower is, its depth, the petal's length
  // a2: tilt to us, tilt aside, turn around the axis, pitch   a3: spread, roundness, cup, bend
  // a4: ruffle, its frequency, milk (or size), blur (or hue)  a5: warmth of the heart, veins, delay, which light
  const { GLSL } = window.MERUW.birth || {};      // the nursery's worker only lays things out
  const VERT = `precision highp float; attribute vec4 a0, a1, a2, a3, a4, a5; uniform vec2 size, lamp; uniform float T, open, asp; ${GLSL}
    varying vec4 q, look; varying vec3 n; varying vec4 more; float tight = 0.;      // how folded up the petals are
    float hash(vec2 p) { vec3 k = fract(vec3(p.xyx) * .1031); k += dot(k, k.yzx + 33.33); return fract((k.x + k.y) * k.z); }
    vec3 form(float u, float v) {
      float ph = a0.w * 6.28318, edge = pow(max(cos(u * 1.5708), 0.), a3.y) * (1. + a4.x * (.06 * sin(u * a4.y * 1.4 + ph * 3.) + .025 * sin(u * a4.y * 3.7 + ph * 7.)));
      float r = max(v, 0.) * edge, th = u * a3.x * (a3.x > 2.6 ? 1. : .45 + .55 * v), x = r * sin(th), y = r * cos(th), b = mix(a3.w, .9, tight) + .05 * sin(T * .5 + ph), a = y * b;
      float z = mix(a3.z, 1.6, tight) * x * x + a4.x * edge * v * v * (.085 * sin(u * a4.y + ph + T * .55) + .04 * sin(u * a4.y * 2.3 + ph * 2. - T * .4)) + .01 * sin(u * 15. + ph * 5.) * r;
      return abs(b) < .02 ? vec3(x, y, z) : vec3(x, sin(a) / b - z * sin(a), (1. - cos(a)) / b + z * cos(a));
    }
    // a petal of a rose: part of a bowl around the axis, its lip rolled outward. pitch is its height, cup its radius, bend the roll
    float up; vec3 wrap(float u, float v) {
      float ph = a0.w * 6.28318, t = max(v * pow(max(cos(u * 1.5708), 0.), a3.y), .0001), roll = a3.w * (.2 + .8 * up), R = a3.z * mix(.4, 1., up), an = a2.z + u * a3.x;
      float rr = R * (.1 + .9 * pow(t, .62)) * (1. - .08 * u) * (1. + roll * t * t * t) + a4.x * .06 * t * t * sin(u * a4.y + ph + T * .4), y = a2.w * (t - roll * .32 * t * t * t * t) + a4.x * .03 * t * t * sin(u * a4.y * 2. + ph * 2.); return vec3(cos(an) * rr, y, sin(an) * rr);
    }
    mat3 turn; vec3 at(float u, float v) { return turn * (a0.z > 2.1 && a0.z < 2.4 ? wrap(u, v) : form(u, v)); }
    void main() {
      // once the edge has passed each flower opens petal by petal; where the whole place grows it comes from nothing, after its stem. Leaves on the water do not open
      float mine = since(a1.xy) - .5 * a5.z, big_ = 1., shut = 0.; if (whole()) { big_ = pop(mine - .45); shut = 1. - grown(mine - .5 - .45 * a0.w, 1.3); }
      float part = fract(young), bud = 0., seen; if (young > 1.5 && a3.y > .05) { if (part > .6) shut = 1. - grown(mine - .2 - .9 * hash(a1.xy) - .5 * a0.w, 2.8); else if (part > .3) shut = 1. - grown(mine - .1 - .4 * a0.w, 1.7); else { shut = 1. - grown(mine - .75 - .9 * (1. - min(a2.w / 1.4, 1.)) - .25 * a0.w, 2.2); bud = 1. - grown(mine - .6, 2.7); } }      // a bud lets go of its outer petals first
      q = a0; look = vec4(a4.z, a4.w, a5.x, a5.y); up = clamp(open * (whole() ? 1. - shut : 1.) * 1.6 - a5.z * .6, 0., 1.); up = up * up * (3. - 2. * up); seen = up; if (young > 1.5) up = mix(up, part, shut); if (part > .3 && part < .6) seen = up; tight = part < .3 ? shut * step(1.5, young) : 0.; vec2 P; float deep = a1.z, s, far = -a1.z;
      if (a0.z > .5 && a0.z < 1.5) {                                  // a stem: from a1, by a2.zw, to a2.xy
        if (whole()) { mine = since(mix(a1.xy, a2.xy, .5)) - .4 * a5.z; up = grown(mine, .3); }
        float v = a0.y * (whole() ? grown(mine, 1.1) : 1.), w = 1. - v; vec2 c = a1.xy * w * w + 2. * v * w * a2.zw + a2.xy * v * v, d = normalize(2. * w * (a2.zw - a1.xy) + 2. * v * (a2.xy - a2.zw) + .00001), side = vec2(-d.y, d.x);
        P = c + side * a0.x * mix(a3.x, a3.y, v); n = vec3(side * a0.x, sqrt(max(1. - a0.x * a0.x, 0.))); s = 1.;
      } else if (a0.z > 5.5 && a0.z < 7.5 || a0.z > 9.5) {                          // loose: bubbles rise, bokeh hangs
        P = vec2(a1.x + .012 * sin(T * a2.y + a0.w * 40.), mod(a1.y + .1 - T * a2.x, 1.2) - .1); n = vec3(0., 0., 1.); s = 1.; up = 1.; if (whole()) big_ = pop(since(P) - .3 - 1.5 * a0.w);
      } else {
        float pitch = a2.w * mix(.24, 1., up), tx = a2.x * (1. - .55 * bud) + .045 * sin(T * .41 + a1.x * 4. + 1.), tz = a2.y + .05 * sin(T * .52 + a1.x * 6.) + .014 * sin(T * 1.3 + a1.x * 17.), turned = a2.z - (whole() || part > .3 && part < .6 ? .8 : part > .6 ? .1 : .6) * shut, sa = sin(turned), ca = cos(turned), sp = sin(pitch), cp = cos(pitch), sx = sin(tx), cx = cos(tx), sz = sin(tz), cz = cos(tz);
        vec3 X = vec3(-sa, 0., ca), Y = vec3(ca * sp, cp, sa * sp), Z = vec3(-ca * cp, sp, -sa * cp);
        mat3 lean = mat3(cz, -sz, 0., sz * cx, cz * cx, sx, -sz * sx, -cz * sx, cx); turn = a0.z > 2.1 && a0.z < 2.4 ? lean : lean * mat3(X, Y, Z);
        vec3 p = at(a0.x, a0.y), du = at(a0.x + .02, a0.y) - at(a0.x - .02, a0.y), dv = at(a0.x, a0.y + .02) - at(a0.x, a0.y - .02); n = normalize(cross(du, dv) + vec3(0., 0., .00001)); if (a0.z > 4.5 && a3.x > .09 && a3.y > .9) p = vec3(0.);
        p *= a1.w * (whole() ? mix(.5, 1., up) : mix(.5, 1., seen) * mix(1., a0.z > 2.9 && a0.z < 3.1 ? .3 : .82, tight)) * big_; far = -(deep + p.z); s = 1. / (1. - (deep + p.z) * .4); P = a1.xy + vec2(p.x, -p.y) * s;
      }
      P -= (lamp - vec2(asp * .5, .5)) * .02 * deep; vec2 l = P - lamp; more = vec4(a5.w, whole() ? up : seen, exp(-dot(l, l) * 9.), 0.);
      gl_Position = vec4(P.x / asp * 2. - 1., 1. - P.y * 2., clamp(far * .6, -.99, .99), 1.); gl_PointSize = max(1.5, a4.z * size.y * s * big_); more.w = gl_PointSize; if (big_ < .03) gl_Position = vec4(3., 3., 3., 1.);
    }`;

  const FRAG = `precision highp float; uniform vec3 ink[6]; uniform float T; varying vec4 q, look; varying vec3 n; varying vec4 more;
    float hash(vec2 p) { vec3 k = fract(vec3(p.xyx) * .1031); k += dot(k, k.yzx + 33.33); return fract((k.x + k.y) * k.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
    vec3 prism(float p) { return .5 + .5 * cos(6.28318 * (p + vec3(0., .33, .67))); }
    vec3 dye(float k) {
      if (k < .5) return vec3(.84, .82, 1.); if (k < 1.5) return vec3(1., .56, .82); if (k < 2.5) return vec3(1., .2, .56); if (k < 3.5) return vec3(1., .1, .14); if (k < 4.5) return vec3(1., .4, .36); if (k < 5.5) return vec3(1., .48, .04); if (k < 6.5) return vec3(1., .85, .12);
      if (k < 7.5) return vec3(.62, .9, .16); if (k < 8.5) return vec3(.12, .56, .14); if (k < 9.5) return vec3(.02, .2, .06); if (k < 10.5) return vec3(.12, .34, 1.); if (k < 11.5) return vec3(.5, .7, 1.); if (k < 12.5) return vec3(.56, .32, 1.); return k < 13.5 ? vec3(.93, .36, .17) : vec3(.5, .1, .05);
    }
    // threads of light running out from the heart, as fine as the screen allows
    float veins(float k, float thin, float luck) { float w = fwidth(k) + .0001, g = abs(fract(k) - .5) * 2.; return (1. - smoothstep(thin, thin + max(.3, w * 1.8), g)) * (1. - smoothstep(.45, 1., w)) * (.45 + .55 * hash(vec2(floor(k), luck * 91.))) + .3 * smoothstep(.45, 1., w); }
    void main() {
      float u = q.x, v = q.y, kind = q.z, luck = q.w, up = more.y, near = more.z; vec3 N = normalize(n), L = normalize(vec3(-.45, -.62, .62)), white = vec3(1.), cool = mix(ink[4], ink[3], more.x), warm = mix(ink[3], vec3(1., .56, .34), .55);
      if (kind > 3.5) {                                               // points
        vec2 p = gl_PointCoord * 2. - 1.; float r = length(p), px = 2. / more.w; if (r > 1.) discard; float rim = smoothstep(1., 1. - px * 1.6, r); vec3 S = vec3(p, sqrt(max(1. - r * r, 0.)));
#if defined(FLARE)
        if (kind > 10.5) {                                            // a flare: a burnt-out heart and long rays that split into colours; it comes and goes
          float on = .12 + .88 * pow(.5 + .5 * sin(T * (.35 + .5 * luck) + luck * 60.), 2.5), a = .62 + look.y * .3; vec3 c = vec3(0.); for (int i = 0; i < 3; i++) { float k = a + float(i) * (i > 1 ? .8 : 1.5708), far = i > 1 ? 7.5 : 3.6; vec2 e = abs(vec2(p.x * cos(k) + p.y * sin(k), p.y * cos(k) - p.x * sin(k))); c += mix(white, prism(e.x * 1.7 + .02 + luck), smoothstep(.05, .32, e.x)) * exp(-e.y * (55. + 130. * e.x)) * exp(-e.x * far) * smoothstep(1., .75, e.x) * (i > 1 ? .5 : 1.); }
          if (look.y < -.5) c = c * mix(white, vec3(.3, .55, 1.25), smoothstep(.0, .22, r)) + vec3(.1, .3, 1.) * exp(-r * r * 14.) * .3;      // out in space they burn blue
          c += white * exp(-r * r * 420.) * 1.3 + mix(white, prism(r * 2.4 + luck), .6) * exp(-r * r * 26.) * .16; gl_FragColor = vec4(c * on * look.z * smoothstep(1., .8, r), 0.); return;
        }
#endif
#if defined(FOILSTAR)
        if (kind > 9.5) {                                             // a confetti star lying at its own slant
          float k = look.y * 6.28 + .1 * sin(T * .3 + luck * 9.); p = vec2(p.x * cos(k) + p.y * sin(k), p.y * cos(k) - p.x * sin(k)); p.y /= .5 + .5 * luck; r = length(p); float an = 1.256637, a = atan(p.x, p.y), id = floor(a / an + .5), b = a - id * an; vec2 e = r * vec2(cos(b), abs(sin(b))); float d = .552 * (e.y) + .834 * e.x - .834 * .42; 
          b = mod(a, an) - an * .5; e = r * vec2(cos(b), abs(sin(b))); d = .834 * (e.x - .42) - .552 * e.y; float in_ = smoothstep(px * 1.2 + look.z * .2, -px * 1.2 - look.z * .2, d), side = step(0., b), flash = pow(.5 + .5 * sin(T * (.4 + luck) + luck * 50. + id * .7), 6.);
          vec3 c = mix(mix(cool, white, .35), prism(luck + r * .3 + side * .12), .22) * (.24 + .2 * side + .22 * hash(vec2(id, luck)) + .7 * flash) + white * smoothstep(.05, 0., abs(d + .03)) * .5; gl_FragColor = vec4(c, .94) * in_ * (1. - .5 * look.z); return;
        }
#endif
#if defined(BLUR)
        if (kind > 8.5) { float d_ = smoothstep(1., .7, r) * (.6 + .4 * smoothstep(.3, .95, r)); gl_FragColor = vec4(mix(white, warm, look.y) * d_ * .4 * up, .1 * d_); return; }
#endif
#if defined(BOKEH)
        if (kind > 6.5) { float d = smoothstep(1., .84, r) * (.5 + .5 * smoothstep(.35, .95, r)), on = .62 + .38 * sin(T * (.3 + luck) + luck * 70.); gl_FragColor = vec4(mix(mix(white, mix(cool, warm, look.y), .5), prism(luck * 3. + r * .25), more.x) * d * look.z * on, 0.); return; }
#endif
#if defined(ANTHER)
        if (kind > 4.5 && kind < 5.5 && look.z > 1.5) {               // the button of a daisy: a low golden dome, stippled
          float soft_ = smoothstep(1., 1. - px * 1.6 - look.w, r), d = .5 + .5 * dot(S, vec3(-.3, -.75, .58)); vec3 c = mix(vec3(.5, .27, .05), vec3(1., .78, .26), smoothstep(.3, .95, d)); c *= .82 + .34 * noise(p * 11. + luck * 30.) * (1. - look.w); gl_FragColor = vec4(c, 1.) * soft_ * up; return;
        }
#endif
#if defined(ANTHER)
        if (kind > 4.5 && kind < 5.5 && more.x > 1.5) { float d = max(dot(S, vec3(-.4, -.6, .69)), 0.); gl_FragColor = vec4(dye(more.x - floor(more.x / 16.) * 16.) * (.42 + .75 * d) + white * pow(d, 12.) * .5, 1.) * rim * up; return; }
#endif
#if defined(ANTHER)
        if (kind > 4.5 && kind < 5.5) { float d = max(dot(S, vec3(-.45, -.62, .64)), 0.); gl_FragColor = vec4(mix(mix(warm, white, .55), warm, look.y) * (.22 + .95 * d), 1.) * rim * up; return; }
#endif
#if defined(BALL)
        float edge = pow(1. - S.z, 1.6), spark = pow(max(dot(S, normalize(vec3(-.5, -.6, .62))), 0.), 34.), pool = smoothstep(.1, .95, dot(p, vec2(.58, .8))) * smoothstep(1., .7, r); vec3 film = mix(white, prism(r * .7 + look.y + T * .03), kind > 5.5 ? .6 : .3);
        gl_FragColor = vec4(film * (.1 + edge * .55 + pool * .6) + spark * 1.5, .06) * rim * (.3 + .7 * up) * (.8 + near); return;
#endif
      }
#if defined(STEM)
      if (kind > .5 && kind < 1.5) {                                  // a stem: nearly black, with a thread of light down one side
        float side = dot(N, normalize(vec3(-.8, -.1, .45))), e = 1. - smoothstep(.55, 1., abs(u) + look.y * .4); vec3 green = mix(ink[1], vec3(.16, .32, .2), .5) * .35;
        vec3 c = green * (.25 + .75 * max(side, 0.)) + mix(white, warm, .5) * pow(max(dot(N, normalize(vec3(-.93, 0., .37))), 0.), 14.) * .45 * (1. - look.y * .7); gl_FragColor = vec4(c, 1.) * e * smoothstep(0., .02 + .3 * look.y, 1. - v) * up; return;
      }
#endif
#if defined(GILT)
      if (kind > .1 && kind < .5) {                                   // a petal of silk under water, with leaf of gold laid on it. look: milk, blur, gold, veins; more.x: how far into the mist
        float milk = look.x, blur = look.y, gilt = look.z, mist = more.x, fv = fwidth(v) + .00001, near_ = smoothstep(.02, .006, fv);
        float fray = .03 * noise(vec2(u * 7. + luck * 50., 2.)) + .012 * noise(vec2(u * 46. + luck * 30., 5.)) + .05 * pow(noise(vec2(u * 170. + luck * 70., v * 2.)), 2.) * near_, d = 1. - v - fray * (1. - .55 * milk), px = d / fv, edge = smoothstep(0., 1.6, px) * smoothstep(0., .02 + .42 * blur, d + .02 * (1. - blur)); if (edge < .004) discard;
        vec3 M = N * sign(N.z + .0001); float lit = .5 + .5 * dot(M, L), back = pow(clamp(1. - M.z, 0., 1.), 1.5), k_ = u * look.w + .2 * sin(v * 5. + luck * 17.) * (1. + u), hair = veins(k_, .1, luck) * (1. - blur), down = veins(k_ * 2.3 + .4, .12, luck + .3) * smoothstep(.3, .75, v) * (1. - blur), wave = noise(vec2(u * 2.2 + luck * 30., v * 2.6 + luck * 11.));
        // the silk: water shows through it, less so toward the heart
        vec3 deep_ = ink[1] / max(max(ink[1].r, ink[1].g), ink[1].b), pale = mix(vec3(.8, .84, .74), vec3(1., .91, .74), smoothstep(.1, .8, milk)), silk_ = mix(pale, deep_ * .9, .34 * (1. - milk) * (1. - milk));
        float body = (.17 + .5 * milk) * (.42 + .68 * lit) * (.6 + .7 * wave) * mix(.4, 1., smoothstep(.02, .55, v)), thread = hair * (.26 + .1 * milk) + down * .16; vec3 c = silk_ * (body + thread * (.4 + .7 * v)) + silk_ * back * .3; float a = clamp(.2 + .66 * milk + .3 * thread + .16 * smoothstep(.55, 1., v), 0., .97);
        // the leaf: torn patches, crumpled, each crumple with a glint of its own
        vec2 w = vec2(u * 1.7 * (.35 + .65 * v) + luck * 60., v * 2.1 + luck * 23.); float n1 = noise(w * 1.25), n2 = noise(w * 4.7 + 3.), n3 = noise(w * vec2(19., 23.)), n4 = noise(w * vec2(43., 57.) + 7.), there = n1 * .66 + n2 * .24 + n3 * .1 * near_ + .05 * (1. - near_) + .24 * smoothstep(.45, 1., v) * n1 - .12 * smoothstep(.4, .0, v) + .4 * exp(-d / (.02 + .07 * n1)) * smoothstep(.42, .66, noise(vec2(u * 2.1 + luck * 80., 9.))), leaf = smoothstep(0., .035 + .05 * blur, there - (1.06 - .62 * gilt)) * step(.01, gilt);
        float fold_ = noise(w * vec2(8., 10.)) - noise(w * vec2(8., 10.) + vec2(.4, .35)), crush = clamp(.54 + 1.25 * fold_ + .3 * (n3 - .5) + .2 * (n4 - .5) * near_, 0., 1.), turn_ = .5 + .5 * sin(T * .55 + luck * 40. + (n2 + n3 * .6) * 9. + u * 3.); vec3 gold = mix(mix(vec3(.56, .3, .04), vec3(.96, .62, .13), smoothstep(.05, .55, crush)), vec3(1., .86, .46), smoothstep(.55, .95, crush)) * (.45 + .72 * lit) + vec3(1., .9, .62) * pow(crush, 5.) * pow(turn_, 3.) * 1.5;
        c = mix(c, gold, leaf * .94); a = mix(a, .97, leaf);
        // the rim: light caught in frayed threads, and grains that flash as the flower rocks
        vec2 cell = floor(vec2(u * 74., v * 96.)), at_ = fract(vec2(u * 74., v * 96.)) - .5; float pick = hash(cell + luck * 97.), blink_ = pow(.5 + .5 * sin(T * (.7 + 1.6 * hash(cell + 3.)) + pick * 90.), 4.), rim = exp(-d / .045) + .3 * exp(-d / .16), grain = step(1. - .62 * rim - .02 * gilt, pick) * smoothstep(.5, .15, length(at_)) * mix(.35, 1., near_);
        vec3 shine = mix(vec3(1., .93, .74), vec3(1., .78, .32), .25 + .75 * gilt * step(.4, hash(cell + 9.))); c += shine * (rim * (.12 + .3 * hair + .34 * lit) * (1. - .7 * blur) + grain * (.16 + 1.3 * blink_)) * (1. - .6 * leaf); a = min(a + rim * .16 + grain * .3, 1.);
        c *= mix(.62, 1., smoothstep(0., .42, v)) * (1. + .5 * near); c = mix(c, deep_ * (.1 + .62 * dot(c, vec3(.33))) + c * .22, mist); a *= 1. - .35 * mist; gl_FragColor = vec4(c * a, a) * edge * up; return;
      }
#endif
#if defined(GLASS) || defined(SOLID) || defined(HAIR)
      bool solid = kind > 1.5 && kind < 2.5; float torn = solid ? .012 * noise(vec2(u * 20. + luck * 9., 1.)) : .02 * noise(vec2(u * 38. + luck * 9., 1.)) + .012 * noise(vec2(u * 110., luck * 30.)), fv = fwidth(v) + .00001, d = 1. - v - torn, px = d / fv, milk = look.x, blur = look.y, face = abs(N.z), lean = 1. - face, edge = smoothstep(0., 1.4, px) * smoothstep(0., .02 + .42 * blur, d + .025 * (1. - blur));
      if (kind > 2.5 && more.x > 1.5) { float w = 1. - abs(u), b_ = floor(more.x / 16.); gl_FragColor = vec4(mix(dye(b_), dye(more.x - b_ * 16.), v) * (.5 + .6 * w) * (1. + .3 * near), 1.) * smoothstep(0., .5, w) * up; return; }
      if (kind > 2.5) { float w = 1. - abs(u); gl_FragColor = vec4(mix(warm, white, .1 + .55 * v) * (.3 + .5 * w), .7) * smoothstep(0., .6, w) * up; return; }
#if defined(GLASS) || defined(SOLID)
      float hot = look.z * exp(-v * v / .085);
      // glass
      float bend_ = u * look.w + .22 * sin(v * 6. + luck * 17.) * (1. + u), thread = veins(bend_, .06, luck) * (1. - blur) + .16 * blur, fine_ = veins(bend_ * 2. + .5, .04, luck + .3) * smoothstep(.45, .85, v) * (1. - blur);
      float pulse = pow(.5 + .5 * sin(v * 5.5 - T * .85 + luck * 25. + u * .8), 9.); thread *= 1. + 1.5 * pulse; fine_ *= 1. + 1.2 * pulse;
      float silk = pow(noise(vec2(u * 5. + luck * 40., v * 1.1 + luck * 9. + T * .03)), 3.), cells = .82 + .18 * noise(vec2(bend_, v * 60.));
      float gloss = pow(max(dot(reflect(-L, N * sign(N.z + .0001)), vec3(0., 0., 1.)), 0.), 18.), spark = pow(max(dot(reflect(-L, N * sign(N.z + .0001)), vec3(.1, .05, .99)), 0.), 140.);
      float light = .03 + .1 * milk + lean * lean * (.14 + .2 * milk) + (thread * (.2 + .22 * milk) + fine_ * .12) * cells * (.45 + .55 * v + milk * .3) + silk * (.12 + .2 * milk) + gloss * (.14 + .16 * milk);
      float lip = (exp(-px * .55) * .55 + .16 * exp(-px * .1)) * (1. - blur) + .28 * exp(-d / .09) * blur; vec3 tint = mix(mix(cool, vec3(dot(cool, vec3(.33))), .25), white, .16 + .55 * milk);
      vec3 c = tint * (light + lip * (.6 + .6 * silk)) * (1. + .9 * near) + warm * hot * (.35 + .5 * thread) + white * spark * 1.1 * (1. - .4 * blur) + (prism(px * .1 + .1) - .4) * exp(-px * .4) * .16 * (1. - blur);
#if defined(GEL)
      if (solid && milk > 1.9) {
        float b_ = floor(more.x / 16.), a_ = more.x - b_ * 16.; vec3 A = dye(a_), B = dye(b_); float lit = .5 + .5 * dot(N * sign(N.z + .0001), L), wet = pow(noise(vec2(u * 4. + luck * 30., v * 1.6 + luck * 7.)), 3.), th_ = veins(u * look.w + .1 * sin(v * 9. + luck * 9.), .08, luck);
        c = mix(B, A, smoothstep(.08, .78, v + .1 * (noise(vec2(u * 3., luck * 40.)) - .5))) * (.3 + .85 * lit) + A * lean * lean * .35 + white * (wet * .28 * lit + spark * .9 + gloss * .22) + mix(A, white, .5) * lip * .7 + (A * .5 + .1) * th_ * .16 * (.4 + v); c *= 1. + .4 * near;
        if (a_ > 7.5 && a_ < 8.5 && look.w < 14.) { float rib = exp(-pow((abs(fract(u * look.w * .5 + .5) - .5)) * 2. / (.05 + .1 * (1. - v)), 2.)) * (1. - v * .55), skin_ = noise(vec2(u * 60., v * 22.)) * .5 + noise(vec2(u * 17. + 3., v * 7.)) * .5; c = mix(vec3(.015, .09, .035), mix(vec3(.05, .3, .07), vec3(.24, .5, .08), v * v), .35 + .65 * skin_) * (.55 + .8 * lit) + vec3(.35, .75, .3) * rib * .3 + vec3(.6, .95, .7) * (lip * .35 + pow(skin_, 5.) * wet * 1.6); c *= 1. + .8 * near; }
        if (blur < .05 && edge < .4) discard; gl_FragColor = vec4(c, 1.) * edge * up; return;
      }
#endif
#if defined(DAISY)
      if (solid && milk > 1.2) {                                      // a daisy's petal: white paper, blue in its own shadow
        float lit = .5 + .5 * dot(N * sign(N.z + .0001), L), fold_ = exp(-pow((abs(u) - .34) / .1, 2.)); vec3 own = ink[1] / max(max(ink[1].r, ink[1].g), ink[1].b), shade = mix(own, vec3(.5, .72, 1.), .5) * .5; c = mix(shade, vec3(.94, .97, 1.), smoothstep(.02, .5, v) * (.35 + .75 * lit)) * (.62 + .45 * lit) * (1. - .16 * fold_ * v) * (.92 + .16 * luck) * (1. + .35 * near); c = mix(c, mix(shade * 1.5, vec3(.86, .92, 1.), smoothstep(0., .7, v)) * (.82 + .1 * luck), smoothstep(0., .5, blur)); if (blur < .05 && edge < .4) discard; gl_FragColor = vec4(c, 1.) * edge * up * (1. - .1 * blur); return;
      }
#endif
#if defined(FLESH)
      if (solid) {                                                    // a garden flower: the same threads and light, over a body of its own
        float lit = max(dot(N * sign(N.z + .0001), L), 0.), bell = step(.9, milk), star = bell * (exp(-u * u * 90.) * (1. - v) * .8 + exp(-v * v / .025)), foil = hash(floor(gl_FragCoord.xy * .8) + floor(T * 1.6 + luck * 30.));
        vec3 deep_ = mix(warm * .5, cool * .62, smoothstep(.05, .8, v) * mix(.7, 1., bell)), flesh = deep_ * (.12 + .95 * lit) * (.18 + 1. * smoothstep(.1, .95, v)) + warm * .16 * (1. - v) * (1. - bell); flesh = mix(flesh, flesh * (.5 + prism(dot(N.xy, vec2(.8, .5)) + luck * .3 + v * .25)), .22); c = mix(c, c * cool * 1.5 * (1. - .55 * milk), bell * .8);
        vec3 amber = mix(vec3(1.), vec3(1.12, .74, .42), (1. - bell) * (1. - .75 * v * v) * smoothstep(.2, .9, more.x)); c = flesh * amber + c * amber * mix(.72, 1., bell) + white * star * .55 + mix(white, prism(foil * 7. + u), .6) * step(.985 - .02 * v, foil) * (.12 + lit) * .7; if (edge < .4) discard; gl_FragColor = vec4(c, 1.) * edge * up; return;
      }
#endif
      gl_FragColor = vec4(c, .12 + .5 * milk + .2 * lean) * edge * up;
#endif
#endif
    }`;

  // what grows in a bed, as names for the shader: whatever is not there is not compiled either
  const KIND = { [GLASS]: 'GLASS', [GILT]: 'GILT', [STEM]: 'STEM', [FOIL]: 'SOLID', [WRAP]: 'SOLID', [HAIR]: 'HAIR', [DEW]: 'BALL', [BUBBLE]: 'BALL', [ANTHER]: 'ANTHER', [BOKEH]: 'BOKEH', [BLUR]: 'BLUR', [FOILSTAR]: 'FOILSTAR', [FLARE]: 'FLARE' };
  const kinds = bed => { const has = new Set(); for (const p of bed.petals) { const k = p.kind == null ? STEM : p.kind; has.add(KIND[k]); if (KIND[k] === 'SOLID') has.add(p.p.milk > 1.9 ? 'GEL' : p.p.milk > 1.2 ? 'DAISY' : 'FLESH'); } for (const d of bed.dots) has.add(KIND[d.r[2]]); return has; };

  // ---- growing ----
  function seedbed(seed) {
    let s = seed; const rnd = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const near = (a, b) => a + (b - a) * rnd(), petals = [], dots = [];
    const row = (f, p, u, v, kind, luck) => [u, v, kind, luck, f.x, f.y, f.z || 0, f.L * (p.long || 1), f.tx || 0, f.tz || 0, p.az || 0, p.pitch || 0, p.spread, p.round, p.cup || 0, p.bend || 0, p.ruffle || 0, p.freq || 5, p.milk || 0, f.blur || 0, p.warm || 0, p.veins || 40, f.wait || 0, p.tint == null ? f.tint || 0 : p.tint];
    // one petal; `fine` is how many steps it is cut into
    function petal(f, p) { const luck = rnd(); petals.push({ z: f.z || 0, f, p, luck, kind: p.kind || GLASS, nu: Math.round((p.nu || 18) * 1.7), nv: p.nv || 10 }); return luck; }
    // a point that rides on a petal, at u, v
    function dot(f, p, luck, u, v, kind, size, hue) { const r = row(f, p, u, v, kind, luck); r[18] = size; r[19] = hue; dots.push({ z: f.z || 0, r }); }
    const loose = (kind, x, y, size, hue, glow, rise = 0, sway = 0) => dots.push({ z: 9, r: [0, 0, kind, rnd(), x, y, 0, 0, rise, sway, 0, 0, 0, 0, 0, 0, 0, 0, size, hue, glow, 0, 0, kind === BOKEH ? .12 : 0] });
    function stem(x0, y0, mx, my, x1, y1, w0, w1, o = {}) { petals.push({ z: (o.z || 0) - .001, line: [x0, y0, mx, my, x1, y1, w0, w1], blur: o.blur || 0, wait: o.wait || 0, nu: 4, nv: 26, luck: rnd() }); }
    // a whorl: n petals around the axis
    function whorl(f, n, p, from = rnd() * TAU, drops = 0) {
      const list = []; for (let i = 0; i < n; i++) { const o = Object.assign({}, p, { az: from + (i + near(-.12, .12)) / n * TAU, pitch: p.pitch * near(.93, 1.07), long: (p.long || 1) * near(.92, 1.08), bend: (p.bend || 0) + near(-.12, .12) }); list.push([o, petal(f, o)]); }
      for (let i = 0; i < drops; i++) { const [o, luck] = list[Math.floor(rnd() * n)]; dot(f, o, luck, near(-.75, .75), near(.35, .97), DEW, near(.004, .0115) * (rnd() < .15 ? 1.5 : 1), rnd()); }
      return list;
    }
    function stamens(f, n, long, pitch, tall = .005) { for (let i = 0; i < n; i++) { const p = { kind: HAIR, az: rnd() * TAU, pitch: near(pitch * .3, pitch), long: long * near(.7, 1.1), spread: .035, round: .3, bend: near(.2, 1.1), nu: 1.2, nv: 7, milk: 0 }, luck = petal(f, p); dot(f, p, luck, 0, 1, f.blur ? BLUR : ANTHER, tall * near(.6, 1.3) * (1 + 3 * (f.blur || 0)), rnd() * .8); } }

    // the middle of a flower: grains of light set in a spiral over a small dome
    function pollen(f, n, long) { for (let i = 0; i < n; i++) { const k = Math.sqrt((i + .5) / n); dot(f, { kind: HAIR, az: i * 2.39996, pitch: .12 + 1.25 * k, long: long * near(.92, 1.08), spread: .02, round: .3, bend: 0, warm: 0 }, rnd(), 0, 1, f.blur ? BLUR : ANTHER, f.L * near(.028, .042) * (1.15 - .35 * k) * (f.blur ? 2.4 : 1), .15 + .6 * k * rnd()); } }

    const two = (tip, root) => tip + 16 * root, b_lace = f => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + near(-.2, .2), t = f.tx || 0; grow.small({ x: f.x + cos(a) * f.L * .92, y: f.y + sin(a) * f.L * .92 * sin(t) - f.L * .3 * cos(t), z: f.z, L: f.L * .2, tx: t, tz: near(-.4, .4), pair: [0, 11], wait: f.wait }); } };
    const grow = {
      // three arched standards, three falls with their beards, and big ghosts of petals behind
      iris(f) {
        const from = near(-.3, .3); whorl(f, 5, { pitch: 1.3, long: 1.55, spread: 1.02, round: .3, ruffle: .7, freq: 5, milk: .02, veins: 62, bend: .35, nu: 26, nv: 14 }, from + .3);
        whorl(f, 3, { pitch: 1.12, long: 1.08, spread: .7, round: .34, ruffle: 1, freq: 5, milk: .3, veins: 40, bend: -1.5, warm: .9, nu: 24, nv: 14 }, from + PI / 2 + PI / 3 * 2);
        whorl(f, 5, { pitch: .62, long: .92, spread: .86, round: .3, ruffle: 1.1, freq: 6, milk: .5, veins: 46, bend: .75, cup: .5, nu: 24, nv: 14 }, from + .5); whorl(f, 3, { pitch: .34, long: .66, spread: .7, round: .36, ruffle: 1.1, freq: 6, milk: .85, veins: 34, bend: .5, cup: .7, warm: .7 }, from);
        for (let i = 0; i < 3; i++) { const az = from + PI / 2 + PI / 3 * (2 + 2 * i); for (let k = 0; k < 26; k++) petal(f, { kind: HAIR, az: az + near(-.16, .16), pitch: near(.95, 1.2), long: near(.2, .42), spread: .035, round: .3, bend: near(-.9, .3), nu: 2, nv: 5 }); }
        whorl(Object.assign({}, f, { tx: (f.tx || 0) + PI * .92 }), 3, { pitch: .4, long: .36, spread: .5, round: .5, ruffle: .8, milk: .25, veins: 18, warm: 1.6 });
      },
      anemone(f) {
        whorl(f, 6, { pitch: 1.36, long: 1, spread: .72, round: .3, ruffle: .8, freq: 5, milk: .1, veins: 46, bend: .3, nu: 24, nv: 13 }, undefined, f.dew ? 16 : 0); whorl(f, 5, { pitch: 1.1, long: .84, spread: .68, round: .32, ruffle: .9, freq: 5, milk: .42, veins: 38, bend: .45, warm: .8, nu: 22, nv: 12 }, undefined, f.dew ? 9 : 0);
        whorl(f, 3, { pitch: .72, long: .6, spread: .6, round: .34, ruffle: 1, milk: .55, veins: 28, bend: .5, warm: .8 }); stamens(f, f.blur ? 16 : 52, .36, 1.2, .0052 * (f.L / .2)); pollen(f, f.blur ? 14 : 46, .12);
      },
      bud(f) { whorl(f, 4, { pitch: .42, long: 1, spread: .62, round: .36, ruffle: .5, milk: .12, veins: 24, bend: .85, cup: .8, nu: 14, nv: 10 }, undefined, f.dew ? 3 : 0); whorl(f, 3, { pitch: .22, long: .8, spread: .5, round: .4, milk: .4, veins: 18, bend: .6, cup: .9, warm: 1.2 }); stamens(f, 5, .4, .5, .005); },
      // broad boat-shaped petals, lit from below
      lotus(f) {
        whorl(f, 8, { pitch: 1.42, long: 1, spread: .52, round: .42, ruffle: .35, freq: 4, milk: .06, veins: 44, bend: .75, cup: .55, nu: 24, nv: 16 }, undefined, f.dew ? 40 : 0); whorl(f, 7, { pitch: 1.02, long: .95, spread: .5, round: .42, ruffle: .35, milk: .16, veins: 42, bend: .7, cup: .6, nu: 22, nv: 15 }, undefined, f.dew ? 34 : 0);
        whorl(f, 5, { pitch: .66, long: .8, spread: .5, round: .42, ruffle: .4, milk: .38, veins: 34, bend: .65, cup: .8, warm: .7 }, undefined, f.dew ? 14 : 0); stamens(f, 40, .3, 1, .007 * (f.L / .3));
      },
      // seen from very near: long petals sweeping out of a small crowded heart
      grand(f) {
        whorl(f, 9, { pitch: 1.42, long: 1.15, spread: .46, round: .3, ruffle: .9, freq: 4, milk: .04, veins: 40, bend: .35, nu: 30, nv: 24 }, .2, f.dew ? 20 : 0); whorl(f, 8, { pitch: 1.2, long: .92, spread: .46, round: .32, ruffle: 1, freq: 4, milk: .14, veins: 36, bend: .35, nu: 28, nv: 22 }, .55, f.dew ? 14 : 0);
        whorl(f, 7, { pitch: .98, long: .6, spread: .5, round: .34, ruffle: 1, freq: 5, milk: .36, veins: 30, bend: .3, warm: .5, nu: 24, nv: 16 }); whorl(f, 9, { pitch: .8, long: .32, spread: .55, round: .32, ruffle: 1, milk: .7, veins: 20, bend: .3, warm: .9 }); stamens(f, 46, .2, 1.1, .0065 * (f.L / .5));
      },
      // a flower of silk and gold leaf, floating: three rings that grow creamier inward, and a small tuft of coral. fine: how much detail it deserves
      gilded(f) {
        const from = rnd() * TAU, k = f.fine == null ? 1 : f.fine, mist = f.mist || 0, few = k < .3, P = { kind: GILT, tint: mist, ruffle: .8, freq: 3, round: .4, nu: Math.round(6 + 6 * k), nv: Math.round(4 + 6 * k) }, ring = (n, o, a) => whorl(f, n, Object.assign({}, P, o), from + a);
        if (f.sunk) { ring(7, { pitch: 1.52, long: 1.2, spread: .52, bend: -.1, milk: .02, veins: 26, warm: 0 }, 0); return; }      // only its shape, under the water
        ring(few ? 7 : 8, { pitch: 1.52, long: 1.14, spread: few ? .56 : .5, bend: -.1, milk: .05, veins: 40, warm: .12 }, 0); ring(few ? 7 : 8, { pitch: 1.42, long: .93, spread: few ? .56 : .5, bend: .1, milk: .26, veins: 34, warm: .42 }, .38); if (!few) ring(7, { pitch: 1.24, long: .69, spread: .54, bend: .3, cup: .3, milk: .56, veins: 28, warm: .66 }, .1); ring(6, { pitch: few ? 1.15 : 1, long: few ? .62 : .46, spread: .56, bend: .45, cup: .5, milk: .82, veins: 20, warm: .72 }, .6);
        for (let i = 0, n = Math.round(14 + 84 * k * k); i < n; i++) { const p = { kind: HAIR, az: rnd() * TAU, pitch: .1 + 1.2 * Math.sqrt(rnd()), long: near(.11, .21), spread: .06 + .16 * (1 - k), round: .3, bend: near(-3, 4.5), nu: 1.2, nv: few ? 3 : 6, tint: 13 + 16 * 14 }, q = petal(f, p); if (k > .5 && rnd() < .5) dot(f, Object.assign({}, p, { tint: rnd() < .3 ? 5 : 13 }), q, 0, 1, ANTHER, f.L * near(.008, .015), 0); }
      },
      // a daisy: two rings of narrow petals around a button
      daisy(f) {
        const P = { kind: FOIL, spread: .2, round: .3, ruffle: .12, freq: 3, milk: 1.5, veins: 3, nu: 4, nv: 8 }, n = Math.round(near(13, 16)), from = rnd() * TAU; whorl(f, n, Object.assign({}, P, { pitch: 1.46, long: 1, bend: -.28 }), from); whorl(f, Math.round(n * .7), Object.assign({}, P, { pitch: 1.3, long: .95, bend: -.22 }), from + .2);
        dot(f, { spread: .1, round: 1, warm: 2, veins: f.blur ? .75 : 0 }, 0, 0, 0, ANTHER, f.L * (f.blur ? .72 : .5), 0);
      },
      // ---- the water garden: gel flowers. two(tip, root) picks their dyes
      gel(f, n, o, from) { return whorl(f, n, Object.assign({ kind: FOIL, milk: 2, round: .34, ruffle: .3, freq: 3, veins: 18, nu: 10, nv: 9 }, o), from); },
      waterlily(f) {
        const from = rnd() * TAU; this.gel(f, 8, { pitch: 1.3, spread: .36, round: .42, bend: .55, cup: .7, tint: two(0, 1), nu: 14, nv: 12 }, from); this.gel(f, 7, { pitch: .98, long: .95, spread: .38, round: .42, bend: .5, cup: .8, tint: two(0, 1), nu: 14, nv: 12 }, from + .4); this.gel(f, 5, { pitch: .66, long: .82, spread: .38, round: .42, bend: .45, cup: .9, tint: two(1, 2) }, from + .1);
        for (let i = 0; i < 90; i++) { const p = { kind: HAIR, az: rnd() * TAU, pitch: near(.25, 1.15), long: near(.3, .5), spread: .08, round: .3, bend: near(.2, .9), nu: 1.2, nv: 5, tint: two(6, 5) }, k = petal(f, p); if (i % 2) dot(f, p, k, 0, 1, ANTHER, f.L * .035, 0); } for (let i = 0; i < 40; i++) { const k = Math.sqrt((i + .5) / 40); dot(f, { kind: HAIR, az: i * 2.4, pitch: .1 + 1.2 * k, long: .13, spread: .02, round: .3, tint: two(7, 7) }, rnd(), 0, 1, ANTHER, f.L * .045, 0); }
      },
      // red spider lily: a crown of florets whose petals curl all the way back, and stamens like fireworks
      spider(f) {
        for (let i = 0; i < 7; i++) { const az = i / 7 * TAU + near(-.2, .2), g = Object.assign({}, f, { x: f.x + cos(az) * f.L * .3, y: f.y - f.L * .06 + sin(az) * f.L * .1, z: (f.z || 0) + sin(az) * f.L * .22, L: f.L * .62, tx: .45 + sin(az) * .75, tz: (f.tz || 0) + cos(az) * .95 });
          this.gel(g, 6, { pitch: .34, long: 1.6, spread: .1, round: .42, bend: -3.2, cup: -1.2, ruffle: 1.7, freq: 8, veins: 5, tint: two(i % 2 ? 4 : 2, 3), nu: 7, nv: 24 }); for (let k = 0; k < 6; k++) { const p = { kind: HAIR, az: rnd() * TAU, pitch: near(.9, 1.45), long: near(1.9, 2.7), spread: .009, round: .3, bend: near(.55, 1.05), nu: 1.2, nv: 22, tint: two(2, 3) }, q = petal(g, p); dot(g, p, q, 0, 1, ANTHER, f.L * .045, 0); } }
      },
      pad(f) { petal(f, { kind: FOIL, milk: 2, az: rnd() * TAU, pitch: PI / 2, spread: 3.0, round: .03, ruffle: .22, freq: 3, veins: 13, bend: .1, tint: two(8, 9), nu: 40, nv: 8 }); for (let i = 0; i < 9; i++) dot(f, { kind: FOIL, az: rnd() * TAU, pitch: PI / 2, spread: 3, round: .03 }, rnd(), near(-.9, .9), near(.3, .95), DEW, f.L * near(.05, .13), rnd()); },
      small(f) { const [a, b] = f.pair; this.gel(f, 5, { pitch: 1.36, spread: .56, round: .26, bend: .1, tint: two(a, b), nu: 7, nv: 6 }); for (let i = 0; i < 8; i++) dot(f, { kind: HAIR, az: i * 2.4, pitch: .3 + i * .11, long: .16, spread: .02, round: .3, tint: two(6, 5) }, rnd(), 0, 1, ANTHER, f.L * .16, 0); },
      // a plate of tiny flowers on spokes
      lace(f) { const n = 26; for (let i = 0; i < n; i++) { const k = Math.sqrt((i + .5) / n), az = i * 2.4, p = { kind: HAIR, az, pitch: .2 + 1.15 * k, long: 1, spread: .016, round: .3, bend: .3 + .5 * k, nu: 1.2, nv: 8, tint: two(7, 8) }, q = petal(f, p); for (let m = 0; m < 15; m++) dot(f, Object.assign({}, p, { az: az + near(-.17, .17), pitch: p.pitch + near(-.13, .13) }), q, 0, near(.93, 1.05), ANTHER, f.L * near(.035, .075), 0); } b_lace(f); },
      // for the garden: foil roses and bindweed
      rose(f) {
        dot(f, { kind: WRAP, spread: .1, round: 1, cup: .02 }, 0, 0, 0, ANTHER, f.L * .42, 1); const from = rnd() * TAU, tint = f.tint || 0, rows = f.L > .07 ? 7 : 5; [[5, .2, .92, 1, .42], [5, .34, .86, .82, .32], [5, .45, .88, .64, .24], [4, .52, .98, .48, .16], [4, .56, 1.02, .34, .1], [3, .58, 1.3, .22, .05], [2, .58, 1.75, .12, 0]].slice(0, rows).forEach(([n, pitch, spread, cup, bend], i) => whorl(f, n, { kind: WRAP, nu: rows > 5 ? 13 : 8, nv: rows > 5 ? 10 : 7, veins: 26, freq: near(3, 5), pitch, spread, cup, bend, ruffle: .9 - i * .1, milk: .08 + i * .05, round: .16, warm: 1 - i * .06, tint: max(0, tint - i * .05) }, from + i * 2.4));
      },
      bell(f) { dot(f, { kind: WRAP, spread: .1, round: 1, cup: .02 }, 0, 0, 0, ANTHER, f.L * .3, 0); whorl(f, 5, { kind: WRAP, pitch: .5, spread: .72, cup: .42, bend: 1.5, round: .13, ruffle: .5, freq: 3, milk: .95, veins: 14, nu: 9, nv: 9 }); for (let i = 0; i < 4; i++) petal(f, { kind: HAIR, az: rnd() * TAU, pitch: near(.1, .4), long: .34, spread: .09, round: .3, nu: 1.2, nv: 3 }); }
    };
    return { glass: [], rnd, near, petal, stem, whorl, dot, loose, grow, petals, dots, row };
  }

  // ---- the plantings ----
  // env: asp, cx, cy, S as in the page, foot (where the paws are), names (right edge of the menu), head (bottom of the heading), slim (a phone)
  const PLANTS = {
    // sparks carried along the folds, and two flares that come and go
    ribbon(b, { asp, cx, S, foot }) { for (let i = 0; i < 44; i++) b.loose(BOKEH, b.near(0, asp), b.near(.02, 1.05), b.rnd() < .15 ? b.near(.006, .011) : b.near(.0015, .0045), b.rnd(), b.near(.3, .9), b.near(.008, .026), b.near(.25, .8)); b.loose(FLARE, Math.min(asp - .08, cx + S * 1.35), foot - S * .3, .2, .3, .7); b.loose(FLARE, cx - S * 1.3, foot + S * .22, .14, .6, .6); },
    // over the clouds, a few great stars that come and go
    cosmos(b, { asp, cx, S, slim }) { const z = slim ? .7 : 1; for (const [x, y, size, glow] of [[.42, .09, .3, 1], [.35, .27, .15, .9], [.5, .2, .11, .8], [.3, .93, .24, 1], [.58, .95, .17, .9], [.88, .9, .22, .9], [.1, .74, .11, .7]]) b.loose(FLARE, x * asp, y, size * z, b.near(-1.2, -.9), glow); },
    // a pond after the rain, too bright to be true; its drops hang in front (see GLASS)
    drops(b, { asp, cx, cy, S, foot, names, head, slim }) {
      const g = b.grow, wide = asp > 1.25, z = slim ? .62 : wide ? 1 : .82, l = slim ? .06 : wide ? Math.max(names + .24, cx - S * 1.72) : Math.max(names + .06, cx - S * 1.55), r = Math.min(asp - .02, cx + S * 1.42), low = slim ? cy + S * 1.2 : 1;
      for (const [x, y, L, t] of [[l - .04, low * .86, .15, .5], [l + .2, low * .97, .19, .46], [cx + S * .3, low * 1.0, .2, .44], [r - .05, low * .92, .17, .5], [r + .04, low * .72, .12, .55], [l + .02, low * .72, .1, .6]]) g.pad({ x, y, z: -.2, L: L * z, tx: t, tz: b.near(-.15, .15), wait: b.rnd() * .5 });
      b.stem(l + .06, low * 1.05, l + .02, low * .7, l + .01, cy - S * .3, .005 * z, .0045 * z, { wait: .1 }); g.waterlily({ x: l + .01, y: cy - S * .3, L: .185 * z, tx: .98, tz: -.24 });
      b.stem(r - .05, low * 1.05, r - .01, low * .72, r - .02, cy - S * .12, .006 * z, .005 * z, { wait: .2 }); g.spider({ x: r - .02, y: cy - S * .2, z: .05, L: .15 * z, tx: .5, tz: 0, wait: .25 });
      if (wide) { b.stem(l + .21, .9, l + .25, .4, l + .16, .13, .0035, .0025, { wait: .3 }); g.lace({ x: l + .17, y: .14, z: -.1, L: .085, tx: .95, tz: .3, wait: .35 }); }
      const pairs = [[6, 5], [5, 3], [7, 6], [1, 2], [6, 7], [0, 12], [4, 3], [11, 10]]; for (let i = 0; i < (slim ? 10 : 36); i++) { const side = i % 2, x = side ? r - b.near(-.05, .24) * z : l + b.near(-.08, .28) * z, y = low * b.near(.7, .985); if (Math.abs(x - cx) < S * .8 && y < foot + S * .1) continue; g.small({ x, y, z: 0, L: b.near(.018, .05) * z, tx: b.near(.6, 1.25), tz: b.near(-.6, .6), pair: pairs[i % pairs.length], wait: b.rnd() }); }
      for (const [x, y, L] of [[l - .07, low * .6, .042], [cx - S * .7, low * .95, .04], [r + .03, low * .56, .036]]) g.daisy({ x, y, z: .02, L: L * z, tx: .85, tz: b.near(-.3, .3), wait: .5 });
      for (let i = 0; i < 9; i++) b.loose(FLARE, i % 2 ? b.near(l - .05, l + .3) : b.near(r - .25, r + .05), b.near(.12, .95) * low, b.near(.1, .22) * z, b.rnd(), b.near(.4, .8));
      // chains of drops: from the top edge down; x, where they end, how heavy
      const hang = (x, to, k) => { let y = -.02; const id = b.rnd(); while (y < to) { const big = b.rnd() < .22, h = (big ? b.near(.02, .034) : b.near(.007, .016)) * k, slimness = big ? b.near(.62, .95) : b.near(.55, .9); b.glass.push([x, y + h, h, slimness, big ? 1 : 0, b.rnd(), id, 0]); y += h * 2 + b.near(-.004, .03) * k; if (b.rnd() < .5) { b.glass.push([x, y + .012 * k, b.near(.02, .04) * k, .07, 2, b.rnd(), id, 0]); } } b.glass.push([x, y + .025 * k, .025 * k, .72, 1, b.rnd(), id, 0]); b.glass.push([x, y + .03 * k, .012 * k, .8, 3, b.rnd(), id, 1]); };
      const rows = wide ? [[l - .055, .74, 1], [l + .1, .5, .9], [l + .235, .9, 1.15], [cx + S * .62, .1, .7], [r - .16, .16, .9], [r - .03, .86, 1.2], [r + .05, .55, .9], [cx - S * .55, .06, .7]] : slim ? [[.05, cy + S * .9, .8], [asp - .05, cy + S * .8, .9], [asp - .13, cy - S * .7, .7]] : [[l - .06, .66, .9], [l + .16, .3, .8], [r - .12, .24, .8], [r - .01, .8, 1.1], [r + .02, .5, .8], [cx - S * .9, .86, .9]];
      for (const q of rows) hang(...q);
      for (let i = 0; i < 16; i++) b.glass.push([i % 2 ? b.near(l - .08, l + .3) : b.near(r - .24, r + .05), b.near(.3, .96) * low, b.near(.006, .024) * z, b.near(.8, 1), 1, b.rnd(), b.rnd(), 0]);
      // never in front of a word; on a phone, where the menu is below, nothing falls
      b.glass = b.glass.filter(([x, y, h, , , , , falls]) => { const left = x - h - .02; return !(left < head[0] && y - h < head[1] + .025) && !(slim ? falls || y + h > low - .03 : left < names && y + h > .3); });
    },
    // over the glitter: discs of light out of focus, confetti stars, and a few flares
    glitter(b, { asp, cx, cy, S, names, slim }) {
      const z = slim ? .7 : 1, tint = () => { const d = b.dots[b.dots.length - 1].r; d[23] = b.near(.08, .4); };
      for (let i = 0; i < 120; i++) { const t = b.rnd(), y = .5 * Math.pow(t, .8); b.loose(BOKEH, b.near(-.02, asp + .02), y + b.near(-.03, .03), (.05 - .034 * t) * b.near(.5, 1.15) * z, b.rnd(), b.near(.08, .36) * (b.rnd() < .14 ? 2 : 1), 0, b.near(.05, .2)); tint(); }
      for (let i = 0; i < 26; i++) { b.loose(BOKEH, b.near(-.02, asp + .02), b.near(.9, 1.02), b.near(.012, .034) * z, b.rnd(), b.near(.08, .3), 0, b.near(.05, .2)); tint(); }
      const stars = [[-1.45, .62, .05], [-1.32, .66, .062], [-1.16, .67, .054], [-.62, .88, .06], [.62, .9, .07], [.78, .87, .05], [1.4, .7, .058], [1.52, .74, .044], [-1.75, .84, .046], [.1, .95, .05], [-1.02, .93, .04], [1.18, .95, .05]]; for (const [x, y, size] of stars) b.loose(FOILSTAR, cx + x * S, slim ? cy + S * (y * 3 - 1) : y, size * z, b.rnd(), y > .86 ? .7 : 0);
      for (const [x, y, size, glow] of [[-1.3, .3, .5, 1], [1.36, .2, .44, .9], [-.95, .8, .4, 1], [1.2, .82, .5, 1], [-1.72, .64, .3, .8], [.35, .06, .3, .7], [-.5, .985, .28, .8]]) b.loose(FLARE, cx + x * S, slim ? cy + S * (y * 3 - 1.3) : y, size * z, b.rnd(), glow);
    },
    // the nearest daisies of the field, each on its stalk, and one so close that the lens loses it
    field(b, { asp, cx, S, hor, names, slim }) {
      const deep = 1 - hor, wide = asp > 1.25, at = t => hor + deep * t, some = wide
        ? [[-1.62, .62, .021], [-1.3, .84, .032], [-.98, .58, .019], [-.7, .8, .029], [-.22, .92, .037], [.34, .84, .03], [.8, .93, .038], [1.12, .7, .025], [1.42, .86, .034], [1.55, .6, .02], [-2.35, .8, .028]]
        : [[-1.75, .5, .015], [-1.2, .62, .02], [-.5, .56, .018], [.15, .7, .025], [.7, .6, .019], [1.12, .72, .026], [-.3, .87, .034], [.62, .9, .036], [-1.05, .95, .036], [1.2, .47, .014], [-2.3, .72, .026]];
      for (const [x, t, L] of some) { const px = cx + x * S, y = at(t), lean = b.near(-.03, .03), z = slim ? .7 : 1; if (px < 0 || px > asp) continue; b.stem(px + lean, Math.min(y + L * 7, 1.1), px + lean * .3, y + L * 3, px, y, .0016 * L / .03, .0013 * L / .03, { z: .1 }); b.grow.daisy({ x: px, y, z: .1, L: L * z, tx: b.near(.5, .95), tz: b.near(-.4, .4), wait: b.rnd() }); }
      if (!slim) { const px = wide ? cx - S * 1.78 : cx - S * 1.42, y = at(wide ? .86 : .77), L = wide ? .083 : .068; b.stem(px + .02, 1.1, px + .015, y + .12, px, y, .006, .004, { z: .34, blur: .8 }); b.grow.daisy({ x: px, y, z: .35, L, tx: .72, tz: .22, blur: .8, wait: .1 }); for (const [dx, dy, r] of [[.03, .085, .013], [-.035, .105, .011], [.055, .11, .016], [-.01, .14, .012]]) b.loose(BOKEH, px + dx, y + dy, r, b.rnd(), .55, 0, .1); }
      for (let i = 0; i < 70; i++) b.loose(BOKEH, b.near(0, asp), b.near(-.1, 1.05), b.near(.0014, .004), b.rnd(), b.near(.3, .95), b.near(-.018, .012), b.near(.3, .9));
    },
    // a pond of silk and gold leaf, seen from above: great flowers near, small ones lost in the mist, the cat among them
    gilded(b, { asp, cx, cy, S, foot, names, slim }) {
      const g = b.grow, z = slim ? .72 : 1, away = (x, y, r) => Math.hypot((x - cx) / (S * (y < cy + S * .3 ? 1.12 : .94) + r * .55), (y - cy - S * .14) / (S * 1.18 + r * .55)), put = [], rows = [[-.02, .058], [.085, .07], [.215, .092], [.39, .125], [.61, .16], [.87, .2], [1.12, .22]];
      rows.forEach(([y, L], j) => { L *= z; const step = L * (j < 3 ? 2.5 : 2.62); for (let x = -.3 * step + (j % 2) * step * .5; x < asp + L; x += step) { const px = x + b.near(-.16, .16) * step, py = y + b.near(-.18, .18) * L * 1.6; if (away(px, py, L) < 1) continue; put.push([px, py, L * b.near(.84, 1.14)]); } });
      put.push([cx + S * .12, foot + S * .38, S * (slim ? .74 : .64)]);      // the cat stands on one of them
      put.sort((p, q) => p[1] - q[1]); for (const [x, y, L] of put) {
        const far = Math.min(1, Math.max(0, 1 - y / .62)), mist = .8 * far * far * (3 - 2 * far) * .9, fine = L > .13 ? .8 : L > .09 ? .4 : .08, f = { x, y, z: -.42 + .4 * y, L, tx: .6 + .34 * Math.min(1, Math.max(0, y)), tz: b.near(-.14, .14), wait: Math.min(1, Math.hypot(x - cx, y - foot) * .8) };
        if (b.rnd() < .5) g.gilded(Object.assign({}, f, { x: x + b.near(-.5, .5) * L, y: y + b.near(.1, .45) * L, z: f.z - .05, L: L * 1.05, sunk: true, blur: .3, mist: .35 + .5 * mist, fine: .1 })); g.gilded(Object.assign(f, { mist, fine }));
      }
      for (let i = 0; i < 60; i++) b.loose(BOKEH, b.near(0, asp), b.near(-.05, 1.05), b.rnd() < .16 ? b.near(.006, .013) : b.near(.0014, .0042), b.rnd() * .5, b.near(.25, .85), b.near(.002, .009), b.near(.2, .6));
      for (const [x, y, size, glow] of [[-1.5, .36, .2, .8], [1.32, .3, .24, .9], [-.98, .84, .22, .8], [1.1, .8, .16, .7]]) b.loose(FLARE, cx + x * S, y, size * z, b.rnd() * .4, glow);
    },
    // lights adrift over the water, like slow snow
    lake(b, { asp }) { for (let i = 0; i < 46; i++) b.loose(BOKEH, b.near(0, asp), b.rnd() * 1.2 - .1, b.rnd() < .2 ? b.near(.007, .013) : b.near(.002, .0055), b.rnd() * .8, b.near(.25, .95), -b.near(.004, .014), b.near(.2, .7)); },
    garden(b, { spots, asp, cx, cy, S, names, foot, slim }) {
      const put = (kind, x, y, L, z = .05) => b.grow[kind]({ x, y, z, L, tx: b.near(.75, 1.25), tz: b.near(-.6, .6), tint: kind === 'rose' ? b.near(.12, .3) : b.near(0, .16), wait: b.rnd() });
      const tall = asp < 1.25, l = slim ? .035 : tall ? names + .05 : Math.max(names + .13, cx - S * 1.62), w = Math.min(asp - (tall ? .015 : .04), cx + S * 1.5), z = slim ? .6 : tall ? .8 : 1;
      // clusters: where, how many, how far they spread
      const heaps = [[l + .02, cy - S * .62, 5, .05], [l - .01, cy + S * .02, 7, .062], [l + .05, cy + S * .66, 9, .08], [w - .01, cy - S * .78, 5, .05], [w, cy - S * .05, 7, .062], [w - .05, cy + S * .74, 9, .08]]; if (!slim) heaps.push([cx - S * .62, foot + S * .42, 7, .07], [cx + S * .5, foot + S * .47, 7, .07], [names - .01, .98, 6, .07]);
      const roses = [[l + .035, cy + S * .3, .034], [w - .045, cy + S * .38, .036], [cx - S * .98, foot + S * .36, .036], [cx + S * .92, foot + S * .4, .034]];
      for (const o of spots) if (o.kind === 'bell' || b.rnd() < .3) put(o.kind, o.x, o.y, o.r * (o.kind === 'rose' ? .85 : 1.7), 0);
      for (const o of roses) put('rose', o[0], o[1], o[2] * z, .04); for (const [x, y, n, far] of heaps) for (let i = 0; i < n; i++) { const a = i * 2.4 + b.near(-.3, .3), d = far * z * Math.sqrt((i + .3) / n); put('bell', x + cos(a) * d, y + sin(a) * d * .85, b.near(.024, .037) * z * (1.15 - .4 * i / n), .05 + .02 * (1 - i / n)); }
    },
    iris(b, { asp, cx, cy, S, foot, names, slim }) {
      const g = b.grow, z = slim ? .7 : asp < 1.25 ? .8 : 1;
      if (asp > 1.25) { const x = max(names + .3, cx - S * 1.75); b.stem(x + .1, 1.05, x + .02, .7, x - .01, .36, .0055, .004); g.iris({ x: x, y: .35, L: .19, tx: .66, tz: -.1 }); b.stem(x + .05, .8, x + .1, .68, x + .15, .62, .003, .0025, { wait: .4 }); g.iris({ x: x + .15, y: .63, L: .115, tx: .7, tz: .3, wait: .4 }); }
      else { const x = cx - S * (slim ? 1.15 : 1.45); b.stem(x + .06, foot + S * .9, x, cy, x + .02, cy - S * .95, .005 * z, .0035 * z); g.iris({ x: x + .02, y: cy - S * 1.02, L: .125 * z, tx: .6, tz: -.1 }); }
      const r = min(asp - .06, cx + S * 1.42); b.stem(r - .1, 1.05, r + .02, .7, r, cy - S * .62, .006 * z, .004 * z, { wait: .2 }); g.iris({ x: r, y: cy - S * .68, L: .19 * z, tx: .56, tz: .16, wait: .2 }); g.iris({ x: r + .01, y: cy + S * .55, L: .13 * z, tx: .8, tz: .5, wait: .5, z: -.1 });
      // out of focus, very near: two broad blades at the foot of the picture
      const big = { az: -PI / 2, pitch: .12, spread: .74, round: .32, ruffle: .8, freq: 5, milk: .22, veins: 34, bend: .3, nu: 30, nv: 20 }; if (!slim) { b.petal({ x: cx + S * .72, y: 1.1, z: .4, L: .36, tx: -.2, tz: .62, blur: .6 }, big); b.petal({ x: cx - S * .5, y: 1.13, z: .4, L: .33, tx: -.2, tz: -.7, blur: .7 }, big); }
      for (let i = 0; i < 46; i++) b.loose(BOKEH, cx + b.near(-2, 1.6) * S, b.near(-.1, 1.05), b.rnd() < .25 ? b.near(.005, .012) : b.near(.0015, .004), b.rnd(), b.near(.15, .7), b.near(.006, .022), b.near(.25, .7));
    },
    anemone(b, { asp, cx, cy, S, foot, names, slim }) {
      const g = b.grow, z = slim ? .72 : 1, wide = asp > 1.25, x = wide ? max(names + .3, cx - S * 1.6) : cx - S * 1.2, r = min(asp - .05, cx + S * 1.4);
      b.stem(x - .06, 1.05, x - .03, .72, x + .015, wide ? .37 : cy - S * .95, .0055 * z, .004 * z); g.anemone({ x: x + .015, y: wide ? .34 : cy - S * 1.02, L: (wide ? .21 : .15) * z, tx: .92, tz: .16, dew: 1 });
      if (!slim) { b.stem(x - .035, .78, x - .1, .7, x - .115, .62, .003, .0022, { wait: .3 }); g.bud({ x: x - .115, y: .625, L: .075, tx: .3, tz: -.45, dew: 1, wait: .3 }); b.stem(x - .045, .86, x + .06, .74, x + .12, .7, .0035, .0025, { wait: .5 }); g.anemone({ x: x + .13, y: .69, L: .115, tx: 1.02, tz: .5, dew: 1, wait: .5 }); }
      b.stem(r - .03, 1.05, r + .03, .7, r - .01, cy - S * .5, .0055 * z, .004 * z, { wait: .2 }); g.anemone({ x: r - .01, y: cy - S * .56, L: .18 * z, tx: .8, tz: -.3, dew: 1, wait: .2 }); b.stem(r + .01, .74, r - .04, .6, r - .07, cy + S * .1, .003 * z, .002 * z, { wait: .5 }); g.bud({ x: r - .07, y: cy + S * .1, L: .08 * z, tx: .4, tz: -.5, wait: .5, dew: 1 });
      if (!slim) { b.stem(r + .02, 1.1, r - .02, 1, r - .06, .93, .012, .009, { blur: .8, z: .6, wait: .3 }); g.anemone({ x: r - .06, y: .9, z: .6, L: .27, tx: .75, tz: -.45, blur: .75, wait: .3 }); g.anemone({ x: names + .02, y: 1.02, z: .5, L: .17, tx: .7, tz: .5, blur: .8, wait: .6 }); }
    },
    lotus(b, { asp, cx, cy, S, foot, names, slim }) {
      const g = b.grow, z = slim ? .78 : 1; b.stem(cx + S * .55, 1.2, cx + S * .3, .95, cx + S * .02, foot + S * .1, .017 * z, .014 * z, { z: -.2 }); g.lotus({ x: cx, y: foot + S * .02, L: S * (slim ? 1.45 : 1.72), z: -.1, tx: .42, tz: -.05, dew: 1 });      // the cat sits in the largest one
      if (!slim) { const x = asp > 1.25 ? names + .22 : cx - S * 1.55; b.stem(x + .16, 1.1, x + .1, .95, x + .02, .8, .008, .006, { blur: .5, wait: .4 }); g.lotus({ x: x + .02, y: .79, L: .15, tx: .55, tz: -.3, blur: .42, wait: .4 }); }
      for (let i = 0; i < 70; i++) { const c = b.rnd(); b.loose(BUBBLE, c < .6 ? cx - S * 1.35 + b.near(-.09, .09) : b.near(names, asp), b.rnd() * 1.2 - .1, b.rnd() < .16 ? b.near(.008, .016) : b.near(.002, .007), b.rnd(), 1, b.near(.012, .034), b.near(.4, 1.1)); }
    },
    grand(b, { asp, cx, cy, S, foot, names, slim }) {
      const g = b.grow; g.grand({ x: cx - S * (slim ? .3 : .62), y: foot + S * .02, L: S * (slim ? 1.7 : 2.25), z: -.25, tx: .95, tz: .3, dew: 1 });
      const sweep = { az: -PI / 2, pitch: .1, spread: .42, round: .3, ruffle: 1, freq: 3, milk: .16, veins: 30, nu: 34, nv: 30 }; if (!slim) { b.petal({ x: asp + .04, y: 1.08, z: .4, L: .62, tx: -.2, tz: -.72, blur: .5, wait: .2 }, Object.assign({ bend: .9 }, sweep)); b.petal({ x: names - .02, y: 1.12, z: .4, L: .42, tx: -.2, tz: .75, blur: .65, wait: .3 }, Object.assign({ bend: -.7 }, sweep)); }
      for (let i = 0; i < 34; i++) b.loose(BOKEH, cx + b.near(-1.7, 1.5) * S, b.near(.1, 1), b.rnd() < .2 ? b.near(.006, .012) : b.near(.0015, .004), b.rnd(), b.near(.15, .6));
    }
  };

  const GLASS_V = `precision highp float; attribute vec4 a, b; uniform vec2 size; uniform float T, asp, open; varying vec4 q, k; varying vec2 mid;
    void main() {
      vec2 P = a.xy; float id = b.z * 40.; P.x += (.0035 * sin(T * .5 + id) + .0015 * sin(T * 1.3 + id * 2. + P.y * 6.)) * smoothstep(-.1, .9, P.y); P.y += .004 * sin(T * .7 + id + P.y * 5.); float show = 1., s = a.z;
      if (b.w > .5) { float t = fract(T * .13 + b.y), f = max(t - .45, 0.); s *= smoothstep(0., .4, t); P.y += f * f * 5.2; show = smoothstep(.0, .1, t); }      // the last one swells, lets go and falls
      q = vec4(a.w, b.x, b.y, s); k = vec4(P, show * open, b.z); mid = P; gl_Position = vec4(P.x / asp * 2. - 1., 1. - P.y * 2., 0., 1.); gl_PointSize = s * 2.08 * size.y;
    }`;
  const GLASS_F = `precision highp float; uniform sampler2D flora; uniform vec3 ink[6]; uniform vec2 size, lamp; uniform float T, asp; varying vec4 q, k; varying vec2 mid;
    vec3 prism(float p) { return .5 + .5 * cos(6.28318 * (p + vec3(0., .33, .67))); }
    vec3 look(vec2 p) { vec4 t = texture2D(flora, vec2(clamp(p.x / asp, .01, .99), 1. - clamp(p.y, .01, .99))); return t.rgb * 1.25 + (1. - t.a) * mix(vec3(.01, .015, .05), vec3(.08, .22, .75), smoothstep(.35, .95, p.y) * .7); }
    void main() {
      vec2 p = (gl_PointCoord * 2. - 1.) * 1.04, e = p; float px = 2. / (q.w * size.y);
      if (q.y > 1.5 && q.y < 2.5) { float w = q.x * (.5 + 2.4 * p.y * p.y * p.y * p.y), d = abs(p.x) / w; if (d > 1. || abs(p.y) > 1.) discard; vec3 c = look(mid + vec2(-p.x * .3, p.y) * q.w) * .8 + vec3(1.) * pow(max(1. - abs(d + .45) * 2.4, 0.), 2.) * .9 + prism(p.y * .8 + d * .4 + q.z) * d * d * .5; gl_FragColor = vec4(c, 1.) * smoothstep(1., .7, d) * k.z * .9; return; }
      float wide_ = q.x * (q.y > .5 ? mix(1., .62 + .38 * smoothstep(-1., .1, p.y), .75) : 1.); e.x /= wide_; float r = length(e); if (r > 1.) discard; float h = sqrt(max(1. - r * r, 0.)), rim = smoothstep(1., 1. - px * 2.2, r); vec3 N = vec3(e, h);
      // seen through a ball the world hangs upside down, squeezed toward the edge, and every colour bends its own way
      vec2 b = -e * (.9 + 1.9 * r * r) * q.w; vec3 c = vec3(look(mid + b * 2.0).r, look(mid + b * 2.35).g, look(mid + b * 2.75).b); c = mix(vec3(dot(c, vec3(.33))), c, 1.5); c = max(c, 0.); c = c * 1.15 + c * c * .5;
      float a = atan(e.y, e.x), band = smoothstep(.5, .84, r) * smoothstep(1., .9, r), arc = .5 + .5 * sin(a * 2. + q.z * 9. + T * .25); vec3 fire = prism(r * 2.2 + a * .32 + q.z + T * .03); fire = fire * fire * 1.6;
      c = mix(c, c * .2, smoothstep(.72, .93, r) * .8); c += fire * band * (.25 + .9 * arc) + prism(q.z + a * .16 + .4) * exp(-pow((r - .55) / .1, 2.)) * (1. - arc) * .35;
      c += vec3(1.) * (smoothstep(.2, .12, length((e - vec2(-.36, -.46)) * vec2(1., 1.7))) * .95 + smoothstep(.1, .04, length(e - vec2(-.14, -.66))) * .7 + pow(max(dot(N, normalize(vec3(.42, .66, .3))), 0.), 9.) * .75 + exp(-pow((r - .965) / .02, 2.)) * .6);
      vec2 l = mid - lamp; c *= 1. + .5 * exp(-dot(l, l) * 9.); gl_FragColor = vec4(c, 1.) * rim * k.z;
    }`;

  // turn a bed into plain numbers, the far things first; a worker can do it (nursery.js)
  function press(bed) {
    const batches = []; let v = [], ix = []; const close = () => { if (ix.length) batches.push({ v: new Float32Array(v), ix: new Uint16Array(ix) }); v = []; ix = []; };
    bed.petals.forEach((p, i) => { p.i = i; }); bed.petals.sort((a, b) => a.z - b.z || a.i - b.i);
    for (const p of bed.petals) {
      if (v.length / FLOATS + (p.nu + 1) * (p.nv + 1) > 65535) close(); const base = v.length / FLOATS;
      for (let j = 0; j <= p.nv; j++) for (let i = 0; i <= p.nu; i++) {
        const u = i / p.nu * 2 - 1, t = j / p.nv; if (p.line) { const [x0, y0, mx, my, x1, y1, w0, w1] = p.line; v.push(u, t, STEM, p.luck, x0, y0, p.z, 0, x1, y1, mx, my, w0, w1, 0, 0, 0, 0, 0, p.blur, 0, 0, p.wait, 0); } else v.push(...(p.even ? bed.row(p.f, p.p, u, t, p.kind, p.luck) : bed.row(p.f, p.p, sin(u * PI / 2) * .9995, .015 + .985 * t, p.kind, p.luck)));
        if (i < p.nu && j < p.nv) { const a = base + j * (p.nu + 1) + i, c = a + p.nu + 1; ix.push(a, a + 1, c, a + 1, c + 1, c); }
      }
    }
    close(); bed.dots.sort((a, b) => a.z - b.z); const d = []; bed.dots.forEach(o => d.push(...o.r)); const glass = new Float32Array(bed.glass.sort((a, b) => a[2] - b[2]).flat());
    return { kinds: [...kinds(bed)], solid: bed.petals.some(p => p.kind === FOIL || p.kind === WRAP), batches, hung: bed.glass.length, glass, dots: new Float32Array(d) };
  }

  function flora(gl, program) {
    if (!gl.getExtension('OES_standard_derivatives')) return null; let prog = null, has = new Set();
    const drops = gl.createBuffer(), points = gl.createBuffer(); let lens = null, hung = 0; const sheet = gl.createTexture(), frame = gl.createFramebuffer(); let names = null, dots = 0, held = [0, 0], batches = [], solid = false; const deep = gl.createRenderbuffer();
    // set a pressed bed
    function plant(bed) {
      batches.forEach(b => { gl.deleteBuffer(b.verts); gl.deleteBuffer(b.order); }); solid = bed.solid;
      if (!prog || bed.kinds.some(k => !has.has(k))) { bed.kinds.forEach(k => has.add(k)); names = null; const own = [...has].map(k => `#define ${k}\n`).join(''); prog = program(own + VERT, '#extension GL_OES_standard_derivatives : enable\n' + own + FRAG); }
      batches = bed.batches.map(({ v, ix }) => { const b = { verts: gl.createBuffer(), order: gl.createBuffer(), faces: ix.length }; gl.bindBuffer(gl.ARRAY_BUFFER, b.verts); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.order); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); return b; });
      hung = bed.hung; if (hung) { lens = lens || program(GLASS_V, GLASS_F); gl.bindBuffer(gl.ARRAY_BUFFER, drops); gl.bufferData(gl.ARRAY_BUFFER, bed.glass, gl.STATIC_DRAW); }
      gl.bindBuffer(gl.ARRAY_BUFFER, points); gl.bufferData(gl.ARRAY_BUFFER, bed.dots, gl.STATIC_DRAW); dots = bed.dots.length / FLOATS; return [bed.batches.reduce((n, b) => n + b.v.length / FLOATS, 0), dots];
    }
    const wire = b => { gl.bindBuffer(gl.ARRAY_BUFFER, b); names.forEach((at, i) => { if (at >= 0) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, FLOATS * 4, i * 16); } }); };
    const set = q => program.ready(q) || q.dead, awake = () => set(prog) && (!hung || !lens || set(lens));
    function draw(s) {
      if (!program.ready(prog)) return; names = names || ['a0', 'a1', 'a2', 'a3', 'a4', 'a5'].map(n => gl.getAttribLocation(prog.p, n)); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, sheet); gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      if (held[0] !== w || held[1] !== h) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, deep); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, deep); held = [w, h];
      }
      gl.bindTexture(gl.TEXTURE_2D, null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (solid) { gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); } gl.useProgram(prog.p);
      const u = prog.u; gl.uniform2f(u.size, w, h); gl.uniform2f(u.lamp, s.lamp[0], s.lamp[1]); gl.uniform1f(u.T, s.T); gl.uniform1f(u.open, s.open); gl.uniform1f(u.asp, s.asp); gl.uniform3fv(u.ink, s.ink); gl.uniform3f(u.spring, ...s.spring); gl.uniform4f(u.pace, ...s.pace); gl.uniform4f(u.nest, ...s.nest); gl.uniform1f(u.young, s.young);
      for (const b of batches) { wire(b.verts); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.order); gl.drawElements(gl.TRIANGLES, b.faces, gl.UNSIGNED_SHORT, 0); } gl.depthMask(false); wire(points); gl.drawArrays(gl.POINTS, 0, dots);
      gl.disable(gl.DEPTH_TEST); names.forEach(at => { if (at >= 0) gl.disableVertexAttribArray(at); }); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, sheet); gl.activeTexture(gl.TEXTURE0);
    }
    // over the finished picture
    function glass(s) {
      if (!hung || !lens || !program.ready(lens)) return; gl.useProgram(lens.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindBuffer(gl.ARRAY_BUFFER, drops); const at = ['a', 'b'].map(n => gl.getAttribLocation(lens.p, n)); at.forEach((n, i) => { gl.enableVertexAttribArray(n); gl.vertexAttribPointer(n, 4, gl.FLOAT, false, 32, i * 16); });
      const u = lens.u; gl.uniform2f(u.size, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.uniform2f(u.lamp, s.lamp[0], s.lamp[1]); gl.uniform1f(u.T, s.T); gl.uniform1f(u.asp, s.asp); gl.uniform1f(u.open, s.open * (1 - .45 * s.night)); gl.uniform1i(u.flora, 2); gl.drawArrays(gl.POINTS, 0, hung); at.forEach(n => gl.disableVertexAttribArray(n));
    }
    return { plant, draw, glass, awake };
  }
  window.MERUW = window.MERUW || {}; window.MERUW.flora = Object.assign(flora, { seedbed, PLANTS, press });
})();
