/* meruw.dev home page: the air around the cat.
 *
 * Airbrushed light on grain. A scene is only a few soft folds of light with one crisp edge, sprayed
 * in the palette's colours, with coloured dust hanging where the light is; a disc of dust turns on
 * the floor around whatever stands there. The room starts almost dark and the light spreads outward
 * from the cat once it exists (`wake`), so the cat is always the first and the brightest thing.
 *
 * Everything is measured in window heights, y pointing down.
 */
(function () {
  'use strict';
  // the number of each scene is its place in this list; three of them are free
  const SCENES = ['ribbon', '-', 'field', 'orbit', 'shore', 'garden', 'iris', 'anemone', 'lotus', 'grand', '-', 'cosmos', 'lake', 'glitter', 'drops', 'silk', 'gilded', 'lace', 'blossom', 'frost', 'jewel', 'halo', 'pond', 'opal', '-', 'dew', 'mirror', 'cape', 'glint', 'drift'];
  // palette -> scene, the colour of the room, and its two lights; and for the banks of cloud, which of their skies
  const PLACES = {
    'Opal tide': ['opal', '#3a4a6e', '#c4d6ff', '#ff7a4c'], 'Matcha float': ['ribbon', '#2f7d58', '#d9f07a', '#7fc4ff'], 'Ice arcade': ['anemone', '#1e5fa8', '#5ff0e6', '#ff7ab0'],
    'Indigo hour': ['garden', '#5f4b94', '#ffd9b8', '#c79cff'], 'Cedar smoke': ['lake', '#6d5848', '#ffe0b4', '#d8a888'], 'Moon haze': ['glitter', '#46587f', '#fff0d2', '#9db4ff'], 'Kyoto dusk': ['field', '#2f56a0', '#ffb070', '#ffd9a0'],
    'Harbor dawn': ['cosmos', '#4a5a98', '#ffc4b4', '#ff94b4'], 'Moss light': ['grand', '#2f6a4c', '#b9f58a', '#5fd6b4'], 'Yuzu grove': ['gilded', '#2c5c68', '#ffe2a4', '#ffb98a'], 'Rain lotus': ['pond', '#1f5a66', '#ffb4d8', '#9af0da'],
    'Sage horizon': ['field', '#2f5f8a', '#d2f58a', '#a8d0ff'], 'Kelp forest': ['lotus', '#1d5a52', '#e8e07a', '#4fe0b8'], 'Low tide': ['shore', '#0f5f78', '#9ffbe4', '#38c8d8'], 'Fuji morning': ['cosmos', '#4f6aa8', '#ffd9b4', '#ff9f86', 'dawn'],
    'Snow country': ['iris', '#51617f', '#cfe2ff', '#b8a8ff'], 'Lantern dusk': ['silk', '#56508a', '#ffc27a', '#f0a0d0'], 'Tottori dunes': ['glitter', '#8a5a34', '#ffe2a4', '#9fb4e8'], 'Autumn ridge': ['lake', '#8a3f22', '#ffc060', '#ff7f50'],
    'Persimmon haze': ['glitter', '#a84a3c', '#ffc28a', '#ff8aa0'], 'Plum ember': ['drops', '#7a2c4c', '#ffb0c6', '#a8e4f0'], 'Shrine gate': ['garden', '#7c2d38', '#ff9a6c', '#ff6f9c'], 'Red horizon': ['orbit', '#a8323e', '#ffd2b0', '#ff94a8'],
    'Drift lace': ['lace', '#1f45b4', '#e4eaff', '#ffd6cc'], 'Last sun': ['blossom', '#8a2a5c', '#ffc27a', '#ff7fb0'], 'First frost': ['frost', '#2a5c94', '#dff0ff', '#ffc98a'], 'Amber cut': ['jewel', '#6a4a8a', '#ffd27a', '#c890ff'], 'Soul light': ['halo', '#6a4630', '#ffd9b0', '#a8b4ff'],
    'Dew peony': ['dew', '#3a3470', '#e6dcff', '#ff9fd6'], 'Mirror rose': ['mirror', '#2c4a3c', '#ffd0d8', '#e8f4c8'], 'Lily cape': ['cape', '#4a6478', '#ffb8d8', '#dce8f0'], 'Glint lily': ['glint', '#1c4a4c', '#fff0c0', '#c8b8ff'], 'Plume drift': ['drift', '#4c5468', '#ffe8c0', '#ffb8bc']
  };

  // written for every place at once; the number of the place is a constant, so only its own part is compiled
  // the colours of the banks of cloud, as constants; see MOODS in clouds.js
  const tinted = m => { const v = c => `vec3(${c.map(x => x.toFixed(4)).join(', ')})`; return m ? `const vec3 HOT = ${v(m.hot)}, DEEP = ${v(m.deep)}, NEAR = ${v(m.near)}, MIST = ${v(m.mist)}, FLASH = ${v(m.flash)}, STAR1 = ${v(m.stars[0])}, STAR2 = ${v(m.stars[1])}, HUSH1 = ${v(m.hush[0])}, HUSH2 = ${v(m.hush[1])}, HUSH3 = ${v(m.hush[2])}, HUSH4 = ${v(m.hush[3])};` : ''; };
  const { GLSL } = window.MERUW.birth;
  const SKY = (scene, more = '', mood = null, film = false) => `precision highp float; const float scene = ${scene}.; const bool film = ${film}; ${tinted(mood)} ${GLSL}
    uniform vec2 size, lamp, rows; uniform vec4 lay, turn; uniform vec3 ink[6], seat, rings[4], text, spot; uniform sampler2D bed, dream, flora; uniform float T, asleep, flowers, ready, night, wide, asp, hor, wake, seed, base, broad;
    float age; float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
    float cloud(vec2 p) { return .6 * noise(p) + .28 * noise(p * 2.1 + 5.) + .12 * noise(p * 4.3 + 9.); }
    // from the deepest shadow to the light: land, top, mid, low, one of the two lights, cream
    vec3 tone(float v, float h) {
      vec3 c = mix(mix(mix(ink[5], ink[0], smoothstep(0., .16, v)), ink[1], smoothstep(.1, .36, v)), ink[2], smoothstep(.3, .56, v)), l = mix(ink[3], ink[4], h);
      return mix(mix(c, l, smoothstep(.46, .82, v)), mix(l, vec3(1.), .78), smoothstep(.84, 1.08, v));
    }
    vec3 prism(float p) { return .5 + .5 * cos(6.28318 * (p + vec3(0., .33, .67))); }
    // whatever is painted there swells open, each patch from its own middle: where to look instead
    vec2 swell(vec2 p, vec2 cell, float k, float wait) {
      vec2 i0 = floor(p / cell), o = vec2(0.);
      for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 id = i0 + vec2(float(x), float(y)), c = (id + .5 + .5 * (vec2(hash(id + k), hash(id + k + 7.)) - .5)) * cell, d = (p - c) / cell; float w = max(1. - dot(d, d), 0.); o += (p - c) * w * w * (1. - pop(since(c) - wait * hash(id + k + 3.))); }
      return p + o * .85;
    }
    // a small coloured star with four points, one per cell and few cells
    vec3 stars(vec2 q, float cell, float k, float dens) {
      vec2 g = floor(q / cell), f = q - g * cell; float a = hash(g + k); if (a > dens) return vec3(0.);
      vec2 d = abs(f - cell * (.3 + .4 * vec2(hash(g + k + 2.), hash(g + k + 5.)))); float z = cell * mix(.05, .2, pow(hash(g + k + 8.), 3.)), tw = .55 + .45 * sin(T * (.5 + a * 9.) + a * 300.);
      float l = exp(-dot(d, d) / (z * z * .04 + .5)) + .55 * exp(-d.x / (z * .5)) * exp(-d.y * d.y * 1.6) + .55 * exp(-d.y / (z * .5)) * exp(-d.x * d.x * 1.6);
      if (whole()) l *= pop(age - .2 - 1.9 * hash(g + k + 6.)) * (1. + 2. * fresh(age - .2 - 1.9 * hash(g + k + 6.)));      // they light up one by one
      return mix(vec3(1.), mix(prism(hash(g + k + 3.)), ink[3], .35), smoothstep(0., z * .22, length(d)) * .75) * l * tw;
    }
    // a beam of light thrown over the field from a to b, opening from w0 to w1: one crisp edge, a glow behind it, colours where it breaks
    vec4 beam(vec2 p, vec2 a, vec2 b, float w0, float w1, float k) {
      vec2 d = b - a; float l2 = dot(d, d), t = dot(p - a, d) / l2, s = dot(p - a, vec2(-d.y, d.x)) / sqrt(l2) / mix(w0, w1, clamp(t, 0., 1.)); s += .32 * sin(t * 5.3 + k * 7. + T * .19) + .3 * (noise(vec2(t * 4. + k * 9. - T * .07, s * .7 - T * .09)) - .5);
      float on = smoothstep(0., .22, t) * smoothstep(1.02, .72, t) * (.55 + .6 * noise(vec2(t * 5. - T * .24, k * 5.))), body = smoothstep(-1., -.78, s) * exp(-(s + 1.) * 1.05), inner = exp(-pow((s - .25 - .3 * sin(t * 9. + k)) / .2, 2.)) * .5;
      vec3 c = mix(vec3(.5, .7, 1.), vec3(1.), .25) * body * .8 + mix(vec3(1.), prism((s + 1.) * .95 + .02), .62) * exp(-pow((s + .7) / .3, 2.)) * .85 + mix(vec3(1.), prism(s * 1.3 + k), .6) * inner; return vec4(c, body + inner) * on;
    }
    // the walls between bubbles, for foam: thin where two cells meet
    float foam(vec2 p) {
      vec2 i = floor(p), f = p - i; float a = 9., b = 9.;
      for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(float(x), float(y)), o = g + .15 + .7 * vec2(hash(i + g), hash(i + g + 17.3)) - f; float d = length(o); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
      return b - a;
    }
    // light falling at a slant: a bright head and a long fading tail; hue tells which light it is
    float streak(vec2 q, float k, vec2 cell, float speed, float dens, out float hue) {
      q.x -= T * speed; float row = floor(q.y / cell.y), X = q.x / cell.x + hash(vec2(row, k)) * 9., i = floor(X), f = X - i, y = q.y / cell.y - row; vec2 id = vec2(i, row + k * 37.); hue = hash(id + 4.); if (hash(id) > dens) return 0.;
      float head = .72 + .2 * hash(id + 6.), len = .25 + .42 * hash(id + 8.), t = clamp((head - f) / len, 0., 1.), mid = .35 + .3 * hash(id + 11.), wide_ = (.07 + .1 * hash(id + 13.)) * (1. - .55 * t), e = (y - mid) / wide_;
      return smoothstep(head + .035, head, f) * (1. - t) * (1. - t) * exp(-e * e) * (.55 + .45 * sin(T * (.5 + hue) + hue * 40.));
    }
    // one flake of glitter per cell, each with a tilt of its own: x its light, y its body, z its hue
    vec3 flakes(vec2 q, float k, float rows, vec2 to, float blur) {
      float L = log(q.y + .16) * rows + k, row = floor(L), w = exp((row + .5 - k) / rows) * 1.2 / rows, X = q.x / w + hash(vec2(row, k + 3.)) * 40., i = floor(X); vec2 id = vec2(i, row + k * 71.), o = vec2(X - i - .5, L - row - .5) - (vec2(hash(id + 2.), hash(id + 6.)) - .5) * .5; float a = hash(id + 11.), b = hash(id + 17.), c = hash(id + 23.), t = a * 6.28;
      vec2 e = abs(vec2(o.x * cos(t) + o.y * sin(t), o.y * cos(t) - o.x * sin(t))); float d = max(e.x, e.x * .5 + e.y * .866), R = .2 + .26 * b, body = smoothstep(R + .05 + blur, R - .05 - blur * .4, d); vec2 tilt = vec2(a - .5, b - .5) * 1.9 + .22 * vec2(sin(T * (.3 + c) + a * 40.), cos(T * (.25 + a) + c * 40.));
      return vec3(pow(max(1. - length(tilt - to) * .72, 0.), 7.) * (.6 + 1.6 * c), .2 + .8 * c, a + b) * vec3(body, body, 1.);
    }
    // a fold of light: crisp where it begins, then fading away
    float fold(float d, float crisp, float reach) { return smoothstep(-crisp, crisp, d) * exp(-max(d, 0.) / reach); }
    // dust: one speck per cell, some cells only; hue tells which light it catches
    float specks(vec2 q, float cell, float k, float dens, out float hue) {
      vec2 g = floor(q / cell), f = q - g * cell; hue = hash(g + k + 9.2); if (hash(g + k) > dens) return 0.;
      float r = mix(.35, 1.05, hash(g + k + 1.7)), d = length(f - cell * (.28 + .44 * vec2(hash(g + k + 3.1), hash(g + k + 7.7))));
      return smoothstep(r + .75, r - .35, d) * (.6 + .4 * sin(T * (.4 + 1.8 * hue) + hue * 43.));
    }
    float low(float u, float e) { return min(seat.y + seat.z * 1.55, .835) + .034 * sin(u * 2.6 + seed + T * .21) + .011 * sin(u * 6.3 - T * .34 + seed * 2.) - .56 * smoothstep(-.12 * e, max(e, .5) * 1.5, u) + mix(.13, .07, smoothstep(1.2, 1.6, asp)) * smoothstep(-.1, -1.2, u); }
    float high(float u, float e) { return -.1 + .2 * smoothstep(-e * 2.2, e * .3, u) - .055 * sin(u * 3.1 - seed - T * .17) + .05 * smoothstep(e * .3, e, u); }

    void main() {
      vec2 raw = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size.y, p = raw; float crest = 0.; age = passed(raw);
      for (int i = 0; i < 4; i++) if (rings[i].z >= 0.) { vec2 v = (raw - rings[i].xy) * vec2(1., rings[i].y > hor ? 3.4 : 1.); float e = length(v) + .0001, f = e - rings[i].z * .36, w = exp(-f * f * 420.) * exp(-rings[i].z * 1.5); p -= v / e * w * .014; crest += w; }
      float u = p.x - seat.x, e = max(asp - seat.x, .3), v = .1 + .07 * cloud(p * vec2(1.3, 1.7) + seed), h = .5, dust = .1, starry = .02, floor_ = smoothstep(hor - .002, hor + .004, p.y), open_ = 1.; vec3 add = vec3(0.), sunny = vec3(0.); vec4 over = vec4(0.); vec3 front = vec3(0.); vec2 at_ = p; vec2 g = gl_FragCoord.xy; float fine = hash(g + 17.) - .5, rough = hash(floor(g * .5) + 71.) - .5, grain = fine * .72 + rough * .42;
      if (scene < .5) {                                              // two fields of light, and the cat in the hollow between them
        float a = low(u, e), s = (low(u + .01, e) - a) * 100., g1 = 1., g2 = 1., g3 = 1.; if (young > .5) { float t_ = since(vec2(p.x, seat.y)); g1 = pop(t_ * .8); g2 = pop(t_ * .8 - .4); g3 = pop(since(vec2(p.x, 0.)) * .8); a += (1. - g1) * .5; } float d = (p.y - a) / sqrt(1. + s * s), b = a + (.13 + .07 * sin(u * 1.7 + seed)) * g2, d2 = (p.y - b) / sqrt(1. + s * s), g = high(u, e) - .3 * (1. - g3), d0 = g - p.y;
        float f1 = fold(d, .012, .11) * min(g1, 1.), f2 = fold(d2, .03, .3) * min(g2, 1.), f0 = fold(d0, .05, .24) * min(g3, 1.), side = smoothstep(-1.1, .15, u);
        v += (.74 * f1 + .52 * f2) * mix(.3, 1., side) + .5 * f0 * side; for (int i = 1; i < 5; i++) { float n = float(i), fan = young < .5 ? 1. : pop(since(vec2(p.x, seat.y)) * .8 - .3 - .16 * n), pl = d - (.03 * n + .012 * sin(u * 4. + n * 2.1 + seed) + .02 * n * smoothstep(-.2, .6, u)) * fan; v += .2 * fold(pl, .003, .013) * side * (1. - .16 * n); v -= .05 * fold(-pl, .003, .012) * side; } add += prism(d * 26. + .55) * exp(-pow((d + .004) / .006, 2.)) * side * .42; float glide = pow(.5 + .5 * sin(u * 4.2 - T * .62 + d * 9.), 5.), glide2 = pow(.5 + .5 * sin(u * 2.7 - T * .41 + 2.), 6.); v += (.3 * f1 * glide + .22 * f2 * glide2) * side; add += prism(u * .8 - T * .06 + d * 5.) * f1 * glide * side * .16; h = clamp(.12 + .95 * f2 - .5 * f1 + .4 * f0, 0., 1.); dust += .75 * (f1 + f2) + .4 * f0 + .35 * smoothstep(.22, .0, -d) * step(d, 0.);
      } else if (scene < 2.5) {                                      // a field of daisies by moonlight, under a plume of silver dust that breaks into colours
        float trees = .02 * smoothstep(.42, .8, noise(vec2(u * 2.1 + seed, 3.))) * smoothstep(.12, .55, abs(u + .1)), leafy = .006 * noise(vec2(u * 70., 2.)) + .004 * noise(vec2(u * 190., 7.)), up = hor - p.y, under = -up, fall_ = clamp(p.y / hor, 0., 1.); floor_ = smoothstep(-.0008, .0008, under); grain *= .8;
        vec3 own = ink[1] / max(max(ink[1].r, ink[1].g), ink[1].b), low_ = mix(own, vec3(.45, .7, 1.), .4) * 1.05; vec3 sky_ = mix(mix(vec3(.09, .095, .115), own * .1, .3), own * .52, smoothstep(.04, .5, fall_)); sky_ = mix(sky_, low_, smoothstep(.36, .86, fall_)); sky_ = mix(sky_, mix(low_, vec3(.6, .6, .88), .65), smoothstep(.86, 1., fall_) * .8);
        // the plume: broad and grainy where it enters, thinning out to a point; its lower hem is torn into wisps of every colour
        vec2 A = vec2(e + .16, -.2), B = vec2(-min(.72, seat.x * .7), hor * .74), D = normalize(B - A), w = vec2(u, p.y) - A; float along = dot(w, D) / length(B - A), wide_ = .014 + .25 * pow(max(1. - along, 0.), 1.5), z = (dot(w, vec2(-D.y, D.x)) + .045 * sin(along * 5.5 + seed - T * .14) * along) / wide_;
        float inside = smoothstep(1.04, .8, along) * (young < .5 ? 1. : smoothstep(0., .3, grown(spring.z - .7, 1.9) * 1.4 - along)), silver = inside * smoothstep(-1.25, .1, z) * exp(-max(z - .1, 0.) * 1.15), fill = inside * smoothstep(-1.35, -.8, z) * smoothstep(.9, -.5, z), torn = smoothstep(.3, .62, noise(vec2(along * 4.6 + seed * 3. - T * .085, 5. + T * .03))), hem = inside * exp(-pow((z + 1.05) / .22, 2.)) * torn + .5 * inside * exp(-pow((z + .62) / .13, 2.)) * smoothstep(.45, .7, noise(vec2(along * 6. + 9. - T * .12, 1.)));
        sky_ += low_ * fill * .34 + vec3(.74, .74, .78) * silver * (.3 + grain * .5); sky_ = mix(sky_, mix(vec3(1.), prism(z * 1.5 + 1.78), .42), clamp(hem * .72, 0., 1.)); dust += silver * .85 + .1; starry = .16 * (1. - fall_) * (1. - floor_);
        for (int i = 0; i < 6; i++) { float n = float(i); vec2 c = vec2(-.62 + .27 * n + .1 * sin(n * 2.4 + seed) + .01 * sin(T * .05 + n), .024 + .021 * mod(n * 2.3, 4.)), j = vec2(u - c.x, up - c.y); j.y += j.x * (.13 - .07 * n) * .8 + .0016 * sin(j.x * 40. + n * 3.); float len_ = .055 + .03 * mod(n, 3.), g_ = smoothstep(-len_ * 1.3, len_, j.x) * smoothstep(len_ * 1.15, len_ * .7, j.x) * exp(-pow(j.y / (.0025 + .006 * smoothstep(-len_, len_, j.x)), 2.)); sky_ = mix(sky_, mix(vec3(1.), prism(j.y * 60. + .1 + n * .12), .42), g_ * .85); }      // and thin ones by the horizon
        vec2 m = p - spot.xy; float rr = length(m); sky_ += vec3(1.7) * smoothstep(.0165, .0125, rr) + mix(low_, vec3(1.), .6) * (.55 * exp(-rr / .022) + .2 * exp(-rr / .075)); sky_ = mix(sky_, mix(own * .05, low_, .12), smoothstep(.0015, -.0015, up - trees - leafy * step(.002, trees)));
        over = vec4(sky_, 1.); open_ = (1. - floor_) * step(trees + .004, up); v = .05;
        if (under > 0.) {
          float gust = smoothstep(.42, .85, noise(vec2(u / (under + .14) * .34 - T * .42, log(under + .03) * 1.5 + T * .05))); at_ = p + vec2((.004 * sin(T * .9 + p.x * 6. + under * 9.) + .016 * gust * sin(T * 1.7 + p.x * 9.)) * under * smoothstep(1.12, .5, p.y), 0.); if (young > .5) at_ = swell(at_, vec2(.05, .034) * (.5 + 2.6 * under), 3., .5); vec4 t = texture2D(bed, vec2(at_.x / asp, at_.y)); float moon_ = exp(-m.x * m.x * 5.) * exp(-under * 5.), by = exp(-dot(raw - lamp, raw - lamp) * 9.); at_ = p; over = vec4(t.rgb * (.8 + .4 * moon_ + .5 * by + .16 * exp(-under * 14.) + .5 * gust), 1.);
          float x0 = seat.x - 1.05, far_ = 1. - hor; vec4 l = beam(p, vec2(x0 - .12, hor + .1 * far_), vec2(seat.x + .8, hor + 1.05 * far_), .012, .15, 1.) + beam(p, vec2(x0 + .22, hor + .05 * far_), vec2(asp + .3, hor + .62 * far_), .007, .075, 2.4) + beam(p, vec2(x0 + .05, hor + .17 * far_), vec2(seat.x + .35, hor + .8 * far_), .006, .05, 3.7) + .8 * beam(p, vec2(x0 + .5, hor + .02 * far_), vec2(asp + .1, hor + .26 * far_), .004, .03, 5.1) + .7 * beam(p, vec2(x0 - .3, hor + .06 * far_), vec2(seat.x - .1, hor + .36 * far_), .004, .035, 6.6);
          front = l.rgb * .7 * (1. + grain * .9); over.rgb = mix(over.rgb, low_ * .5, min(l.a * .22, .5)); dust += l.a * .8;
        }
      } else if (scene > 16.5) {                                     // painted on a sheet of its own (wonders.js)
        ${more}
      } else if (scene > 15.5) {                                     // a still pond seen from above: deep water, mist where it is far, and gold dust on it
        floor_ = 0.; dust = 0.; starry = 0.; grain *= .5; v = 0.; float far_ = smoothstep(.75, -.05, p.y); at_ = p + vec2(.0022 * sin(p.y * 13. - T * .5), (.0032 * sin(p.x * 5. + p.y * 9. - T * .62) + .0022 * sin(p.x * 11. - p.y * 6. + T * .47)) * (1. + p.y) * smoothstep(1., .95, p.y) * smoothstep(0., .05, p.y));
        vec2 w = vec2(u / (.45 + p.y), log(p.y + .35) * 3.2); float silt = cloud(w * 2.2 + seed + T * .008), net = pow(1. - abs(noise(w * 5. + vec2(T * .06, noise(w * 3.) * 1.6)) * 2. - 1.), 9.), glide = pow(noise(vec2(w.x * 2.4 + T * .05, w.y * 21. - T * .3)), 5.); vec3 own = ink[1] / max(max(ink[1].r, ink[1].g), ink[1].b);
        vec3 c1 = mix(own * vec3(.05, .085, .13), own * vec3(.27, .35, .37), far_ * far_ * .9) * (.6 + .8 * silt) + own * (net * .05 + glide * .14) * (.35 + far_); vec2 e_ = p * vec2(105.), k_ = floor(e_ + vec2(T * .25, silt * 3.)), f_ = fract(e_ + vec2(T * .25, silt * 3.)) - .5; float pick = hash(k_); c1 += vec3(1., .78, .36) * step(.955 - .1 * smoothstep(.55, .75, silt), pick) * smoothstep(.34, .06, length(f_)) * (.1 + .7 * pow(.5 + .5 * sin(T * (.5 + pick) + pick * 400.), 5.));
        over = vec4(c1, 1.); open_ = .55;
      } else if (scene > 14.5) {                                     // smoke like silk in a black room (silk.js): folds shine where the sheets turn
        floor_ = 0.; dust = 0.; starry = .05; grain *= .5; v = 0.; vec2 at = vec2(p.x / asp, 1. - p.y), px = vec2(1.4 / (620. * asp), 1.4 / 620.) * vec2(sqrt(asp), sqrt(asp)); vec4 m = texture2D(bed, at); float a_ = texture2D(bed, at + vec2(px.x, 0.)).r, b_ = texture2D(bed, at - vec2(px.x, 0.)).r, c_ = texture2D(bed, at + vec2(0., px.y)).r, d_ = texture2D(bed, at - vec2(0., px.y)).r;
        vec2 g_ = vec2(a_ - b_, c_ - d_); float d = max(m.r, 0.), ridge = max(4. * d - a_ - b_ - c_ - d_, 0.), turn_ = dot(normalize(vec3(-g_ * 3.2, 1.)), normalize(vec3(-.5, .62, .6))); vec3 own = ink[1] / max(max(ink[1].r, ink[1].g), ink[1].b), vio = mix(own * own, vec3(.42, .1, 1.), .62), pale = mix(vio, vec3(.86, .7, 1.), .62), gold = mix(ink[3], vec3(1., .6, .2), .45);
        float body_ = 1. - exp(-d * 1.15); vec3 c1 = vio * body_ * (.26 + .62 * body_) * (.62 + .75 * max(turn_, 0.)) + pale * (pow(body_, 3.) * .34 + min(ridge * 2.6, .55) * (.4 + body_)) + mix(vio, vec3(.1, .2, .9), .6) * .05 * smoothstep(.1, 1., body_ + .4 * noise(p * 3.)); c1 += gold * (1. - exp(-max(m.g, 0.) * 1.4)) * (.3 + .5 * min(ridge * 3. + .3, 1.));
        vec2 clear_ = (p - seat.xy + vec2(0., .12 * seat.z)) / seat.z; c1 *= .8 * (1. - .75 * smoothstep(1.5, .85, length(clear_ * vec2(1., .92))));      // the room stays dark around the cat
        over = vec4(c1, 1.); open_ = 1. - body_;
      } else if (scene > 13.5 && scene < 14.5) {                     // a pond after the rain, photographed too bright: black, one loud blue, and grain
        floor_ = 0.; dust = 0.; starry = 0.; float pool = smoothstep(.5, .72, noise(p * vec2(1.7, 2.1) + seed + vec2(T * .01, 0.)) * .7 + .55 * smoothstep(.35, 1., p.y)), sheen_ = pow(noise(vec2(p.x * 5. + seed, p.y * 26. - T * .25)), 5.); vec3 blue_ = mix(vec3(.07, .24, .86), ink[1] * 2.2, .25);
        over = vec4(vec3(.006, .008, .014) + blue_ * pool * (.62 + .3 * noise(p * 3. + 9.)) + vec3(.5, .8, 1.) * sheen_ * pool * .5, 1.); v = 0.; open_ = .5 * (1. - pool);
      } else if (scene > 12.5) {                                     // a drift of glitter under a lens: sharp in one band only, discs of light beyond it
        floor_ = 0.; grain *= .6; float ridge = hor * .56 + .05 * sin(u * 1.9 + seed) + .022 * sin(u * 4.7 + seed * 2.) - .06 * smoothstep(.2, 1.1, abs(u)), under = p.y - ridge, soft_ = smoothstep(-.05, .13, under); vec2 q = vec2(u, max(under, 0.)), to = (lamp - p) * vec2(.9, .7) + vec2(.1 * sin(T * .13), -.1); float near_ = exp(-dot(p - lamp, p - lamp) * 5.), focus = abs(under - .3), blur = .02 + .16 * smoothstep(.1, .4, focus), haze_ = smoothstep(.2, .0, under) + .55 * smoothstep(.36, .6, under);
        float heap = cloud(vec2(u * 2.2, under * 4.) + seed), leak = dot(p - vec2(seat.x - seat.z * 1.3, .3), vec2(.62, .78)); v = .16 + .16 * smoothstep(.9, .0, p.y) + .1 * (cloud(p * 1.6 + seed) - .5); h = .5; dust = .02; starry = 0.;
        vec3 f1 = flakes(q, 0., 74., to, blur), f2 = flakes(q, .5, 50., to, blur), f3 = flakes(q, .27, 118., to, blur); vec3 own = normalize(ink[2]), kin = mix(ink[3], ink[4], smoothstep(-.01, .01, dot(own, normalize(ink[4])) - dot(own, normalize(ink[3])))), pale = mix(mix(kin, ink[3], .3), vec3(1.), .3), tone_ = mix(kin, ink[2], .35), c1 = mix(mix(tone_, pale, fract(f1.z * 3.)), prism(f1.z * 2.), .5 * step(.8, fract(f1.z * 7.))), c2 = mix(mix(tone_, pale, fract(f2.z * 5.)), prism(f2.z * 2. + .3), .6 * step(.82, fract(f2.z * 9.))), c3 = mix(tone_, pale, fract(f3.z * 4.)); float lay_ = .3 + .3 * heap + .42 * near_;
        vec3 ground_ = mix(ink[1], mix(ink[2], pale, .3), .3 + .5 * heap) * (.7 + .5 * near_), heap_ = mix(ground_, c3 * lay_ * (.45 + .75 * f3.y), min(f3.y * 1.4, 1.) * .8) + mix(c3, vec3(1.), .4) * f3.x * .9; heap_ = mix(heap_, c1 * lay_ * (.4 + .85 * f1.y), min(f1.y * 1.5, 1.) * .8) + mix(c1, vec3(1.), .55) * f1.x * 1.3; heap_ = mix(heap_, c2 * lay_ * (.45 + .85 * f2.y), min(f2.y * 1.2, 1.) * .5) + mix(c2, vec3(1.), .6) * f2.x * 1.2;
        heap_ = mix(heap_, mix(ground_, pale * .42, .35), clamp(haze_, 0., 1.) * .62);      // out of focus it melts into one light
        over = vec4(heap_, soft_); v += .1 * smoothstep(.0, .3, p.y); add += prism(leak * 4.6 + .1) * exp(-leak * leak * 60.) * .24 * smoothstep(.75, .1, p.y) * (.6 + .4 * sin(T * .2)); open_ = 1. - soft_;
      } else if (scene > 11.5) {                                     // the edge of a lake by moonlight, and all of it again in the water
        floor_ = smoothstep(hor - .001, hor + .001, p.y); float wet = max(p.y - hor, 0.), L = log(wet + .02); if (p.y > hor) at_ = vec2(p.x + (.0025 + .035 * wet) * (noise(vec2(u * 5. + T * .12, L * 26. - T * .95)) - .5) * 2.5 + (.001 + .012 * wet) * sin(L * 90. - T * 2.), hor - wet * .92 + (.002 + .03 * wet) * (noise(vec2(u * 2.4 + 7., L * 18. - T * .4)) - .5));
        float rise = clamp(at_.y / hor, 0., 1.); v = .13 + .3 * rise * rise + .05 * cloud(at_ * vec2(1.4, 3.) + seed + T * .006); h = mix(.75, .1, rise); vec2 m = at_ - spot.xy; float rr = length(m) / max(spot.z * .3, .02), disc_ = smoothstep(1.02, .97, rr); starry = .3 * (1. - .6 * rise) * (1. - floor_) * (1. - disc_); dust = .04;
        float up_ = smoothstep(.0, .16, hor - at_.y) * smoothstep(.34, .2, hor - at_.y); vec2 leaf_ = vec2(.0045 * sin(T * .85 + at_.x * 11.) + .0025 * sin(T * 1.6 + at_.x * 27.), 0.) * up_; vec4 t = texture2D(bed, vec2((at_.x + leaf_.x) / asp, at_.y)); t.rgb /= max(t.a, .01); vec2 near_ = at_ - vec2(lamp.x, min(lamp.y, hor)); float shine = exp(-dot(near_, near_) * 7.), low_ = smoothstep(.17, .0, hor - at_.y);
        over = vec4(t.rgb * (.4 + .5 * low_ + 1.35 * shine * (.4 + .6 * low_)) * (1. + .1 * sin(T * .9 + at_.x * 22.) * low_), t.a); open_ = (1. - t.a) * (1. - .5 * floor_); float seas = noise(m / max(spot.z * .3, .02) * 1.7 + 3.) * .6 + noise(m / max(spot.z * .3, .02) * 3.6 + 8.) * .4;
        sunny = (mix(mix(ink[3], vec3(1., .86, .6), .4) * (1.02 - .42 * smoothstep(.42, .62, seas)), vec3(0.), 1. - disc_) + mix(ink[3], ink[4], .4) * (.42 * exp(-rr * .55) + .1 * exp(-rr * .16))) * (1. - t.a) * mix(1., .55, floor_);
        if (p.y > hor) { float glint = smoothstep(.62, .86, noise(vec2(u * 3. / (.1 + wet * 2.), L * 34. - T * .8))); over.rgb *= .62; v = v * .72 + .1 * glint * (.3 + shine * 2.); add += prism(at_.x * 1.6 + L) * glint * .05; }
        front = mix(ink[3], vec3(1., .9, .7), .4) * shine * low_ * .16 * (1. - .5 * floor_);
      } ${mood ? `else if (scene > 10.5) {                                     // banks of cloud around a burst of light, and the deep night above them (clouds.js)
        floor_ = 0.; grain *= .35; vec2 c = vec2(seat.x - seat.z * 1.02, hor - .06), d = p - c, way = vec2(.9654, -.2607), q = vec2(dot(d, way), dot(d, vec2(.2607, .9654))); float len_ = length(d);
        // two sheets, two winds; and every edge breathes
        vec2 boil = vec2(noise(p * 5.5 + vec2(T * .13, 3.)) - .5, noise(p * 5.5 + vec2(8., -T * .11)) - .5) * .011 + vec2(noise(p * 17. + vec2(-T * .22, 1.)) - .5, noise(p * 17. + vec2(5., T * .2)) - .5) * .0042;
        vec2 b1 = c + d * (.986 - .014 * sin(T * .083)) + way * .016 * sin(T * .061) + boil, b2 = p + way * (.05 * sin(T * .052 + 1.)) + vec2(0., .006 * sin(T * .19 + p.x * 3.)) + boil * .8; vec4 far_ = texture2D(bed, vec2(b1.x / asp, clamp(b1.y, .002, .998) * .5)), near_ = texture2D(bed, vec2(b2.x / asp, .5 + clamp(b2.y, .002, .998) * .5));
        float come = smoothstep(0., 1., ready * 1.7 - .7 * clamp(len_ * .8, 0., 1.)); far_ *= come; near_ *= come;      // they gather outward from the light
        float an_ = atan(d.y, d.x), rays_ = pow(noise(vec2(an_ * 11. + seed, T * .07)), 2.) * .55 + pow(noise(vec2(an_ * 31. - T * .03, 3.)), 3.), beat = .92 + .08 * sin(T * .7), blaze = exp(-length(q * vec2(.62, 2.1)) * 6.5) * beat, neb = cloud(vec2(dot(p, vec2(.9, -.45)) * 2.2, dot(p, vec2(.45, .9)) * 3.4) + seed * 2. + T * .006);
        v = 0.; starry = .66 * (.5 + .8 * neb); dust = .05 + .3 * smoothstep(.55, .8, neb); vec3 hot_ = mix(mix(ink[3], HOT, .6), vec3(1., .95, .93), smoothstep(.25, .8, blaze)), deep_ = mix(DEEP, NEAR, .75 * exp(-len_ * 2.6)) + MIST * smoothstep(.45, .85, neb) * exp(-len_ * .8);
        // distant lightning: now and then a heap lights up from inside
        float flash_ = 0.; for (int i = 0; i < 3; i++) { float n = float(i), k = T * (.21 + .05 * n) + n * 3.7, id = floor(k), f = fract(k); vec2 at = vec2(hash(vec2(id, n)) * asp, hash(vec2(n, id)) * hor); flash_ += exp(-dot(p - at, p - at) * 26.) * (exp(-f * 16.) + .6 * exp(-abs(f - .16) * 34.)) * step(.35, hash(vec2(id * 1.7, n + 4.))); }
        vec3 t1 = far_.rgb / max(far_.a, .01), t2 = near_.rgb / max(near_.a, .01); float wash = .84 + .07 * sin(len_ * 8. - T * .75); t1 = t1 * wash + (FLASH - t1 * .4) * flash_ * .55 + hot_ * blaze * .5; t2 = t2 * (.8 + .06 * sin(p.x * 6. + T * .5)) + hot_ * blaze * .25;
        vec3 sky_ = deep_ + hot_ * (blaze * 1.05 + rays_ * exp(-len_ * 4.4) * .5);
        // falling stars that draw an arc
        for (int i = 0; i < 2; i++) { float n = float(i), k = T / (8.5 + 3. * n) + n * .47, id = floor(k), f = fract(k) * 2.6, R = .75 + .5 * hash(vec2(id, 7. + n)); vec2 o = vec2(asp * (.2 + .7 * hash(vec2(id, n + 1.))), -.28 - .3 * hash(vec2(n, id + 2.)) + R * .1), e = p - o; float a_ = atan(e.x, e.y), head_ = 1.1 - f * 2.2, tail = smoothstep(head_ + .75, head_, a_) * step(head_, a_); sky_ += mix(vec3(.55, .75, 1.), vec3(1.), tail) * exp(-pow((length(e) - R) / .0014, 2.)) * tail * tail * smoothstep(1.05, .8, f) * .9; }
        for (int i = 0; i < 2; i++) { float n = float(i), cell = .19 - .085 * n; vec2 k = floor((p + 3.) / cell), f = p + 3. - k * cell; float a = hash(k + n * 17.); vec2 e = f - cell * (.25 + .5 * vec2(hash(k + 2. + n), hash(k + 5. + n))); float l_ = length(e), big = (.4 + .6 * hash(k + 9.)) * (1. - .45 * n), tw = .6 + .4 * sin(T * (.5 + a * 2.) + a * 90.), cross_ = exp(-abs(e.x) / (.0009 * big + .0005)) * exp(-abs(e.y) / (.017 * big)) + exp(-abs(e.y) / (.0009 * big + .0005)) * exp(-abs(e.x) / (.017 * big)); vec3 hue_ = mix(STAR1, STAR2, step(.74, hash(k + 21.))); sky_ += step(a, .34 + .1 * n) * tw * big * (vec3(1.) * exp(-l_ * l_ * 340000. / (big * big)) + (hue_ * .6 + .4) * cross_ * .9 + hue_ * (exp(-l_ * 150. / big) * .55 + exp(-l_ * 48. / big) * .16)); }
        over = vec4(mix(mix(sky_, t1, far_.a), t2, near_.a), 1.); open_ = (1. - far_.a) * (1. - near_.a); starry *= open_; dust *= .25 + .75 * open_;
      }` : ''} else if (scene > 5.5) {                                      // a dark clean room, and flowers of light standing in it
        floor_ = 0.; dust = .015; starry = 0.; grain *= .4; h = .35; float fall_ = length((p - vec2(seat.x - .1, .42)) * vec2(.62, 1.)); v = .035 + .05 * exp(-fall_ * fall_ * 5.) + .03 * cloud(p * 1.4 + seed);
        if (scene > 7.5 && scene < 8.5) { float deep_ = smoothstep(.3, 1.15, p.y); v = .03 + .27 * deep_ * deep_ + .04 * cloud(vec2(p.x * 5. + p.y * 1.6, p.y * .7) + seed + T * .02) * (1. - deep_); float shaft = pow(noise(vec2((p.x + p.y * .34) * 7. + sin(T * .17) * 1.4, T * .13)), 3.) + .6 * pow(noise(vec2((p.x + p.y * .28) * 17. - T * .21, 4.)), 3.); v += .24 * shaft * smoothstep(1.05, .0, p.y) * grown(age - .3, 1.3); }      // under water, the light comes from below
        if (scene > 8.5) v += .05 * smoothstep(.25, 1., noise(p * vec2(2.2, 3.) + seed + T * .02)) * smoothstep(.2, 1., p.y);
      } else if (scene > 4.5) {                                      // a garden at night, and light falling through it at a slant
        floor_ = 0.; float deep_ = smoothstep(.1, 1., p.y); v = .02 + .09 * cloud(p * vec2(1.6, 2.2) + seed) * deep_; h = .5; starry = .3 * smoothstep(.75, .1, p.y);
        vec2 at = vec2(p.x / asp, p.y), sway = vec2(.0035 * sin(T * .55 + p.y * 7. + p.x * 3.) * smoothstep(1., .35, p.y) / asp, .0012 * sin(T * .7 + p.x * 9.)); vec4 t = texture2D(bed, at + sway), t1 = texture2D(bed, at + sway + vec2(.011 / asp, 0.)), t2 = texture2D(bed, at + sway - vec2(.02 / asp, .001));
        t.rgb /= max(t.a, .01); float lum_ = dot(t.rgb, vec3(.33)), foil = hash(floor(g * .5) + floor(T * 1.4 + hash(floor(g * .5)) * 7.)); over = vec4(t.rgb * (1.02 + .26 * sin(T * .4 + p.x * 8. + p.y * 5.)), t.a); open_ = 1. - t.a; over.rgb += prism(foil * 3. + p.x * 2.) * step(.93, foil) * smoothstep(.22, .6, lum_) * .7; add += (t1.rgb * t1.rgb * vec3(1., .5, .16) + t2.rgb * t2.rgb * vec3(.2, .45, 1.)) * .55;
        vec2 q = mat2(.883, -.469, .469, .883) * p; float some = smoothstep(.05, 1.05, p.y * .75 + u * .45 + .35 * cloud(p * 2.4 + 3.)), h1_, h2_, h3_, a1 = streak(q, 1., vec2(.085, .0125), .012, .5 * some + .1, h1_), a2 = streak(q, 2., vec2(.15, .02), .022, .46 * some, h2_), a3 = streak(q, 3., vec2(.27, .034), .036, .3 * some * some, h3_);
        vec3 glow = ink[1] / max(max(ink[1].r, ink[1].g), max(ink[1].b, .01)); glow = glow * glow; front = mix(glow, ink[4], step(.72, h1_) * .7) * a1 * .75 + mix(glow, ink[4], step(.6, h2_) * .8) * a2 * 1.05 + mix(mix(glow, ink[4], .35), vec3(1.), a3 * .8) * a3 * 1.25; dust += .5 * some;
      } else if (scene > 3.5) {                                      // the edge of the sea: foam creeping over wet sand, and glitter on the water
        float y = max(p.y - hor, 0.), L = log(y + .02), scale_ = .1 + y * 1.5, tide = .5 + .5 * sin(T * .46), lap = .56 * abs(sin(L * 1.7 + seed + .16 * sin(T * .23))) + .27 * abs(sin(L * 4.3 + seed * 2. - T * .085)) + .11 * abs(sin(L * 10.7 + seed - T * .17)) + .05 * noise(vec2(L * 34., 3.));
        float roomy = smoothstep(1.2, 1.6, asp), D = (u + .3 + .24 * roomy - y * mix(.95, .5, roomy)) / scale_ + (.6 + .2 * tide) * lap - .1 + .02 * (noise(vec2(L * 44., u * 24.)) - .5), D2 = D - .36 - .3 * tide - .3 * abs(sin(L * 2.9 + seed * 3.)) - .08 * abs(sin(L * 9. + 2.)), sea = smoothstep(-.012, .012, D) * floor_, wet = max(D, 0.);
        float rim = fold(D, .012, .085) * floor_, second = fold(D2, .012, .07) * .8 * floor_, net = floor_ > 0. && D > 0. && D < 2.2 ? 1. - smoothstep(.02, .2, foam(vec2(u / scale_ * 4.6 + T * .04 + .5 * noise(vec2(L * 9., u * 9.)), L * 7.5))) : 0., lace = net * (.85 * exp(-wet / .26) + .7 * exp(-max(D2, 0.) / .2) * step(0., D2)) * (.35 + .65 * noise(vec2(u / scale_ * 1.7, L * 4. + 3.))) * sea * smoothstep(.0, .05, y);
        float far_ = smoothstep(.07, .0, y), streak = smoothstep(.55, .82, noise(vec2(u * 1.7 / scale_ + T * .16, L * 24. - T * .35))) * sea; v = .3 - .1 * p.y / hor + .1 * (cloud(p * vec2(2., 3.) + seed) - .5); v += .2 * exp(-max(hor - p.y, 0.) / .07) * (.55 + .45 * smoothstep(-.6, .6, u)) * (1. - floor_);      // a matte sky, paler where it touches the water
        v = mix(v, mix(.3 + .14 * exp(min(D, 0.) * 2.) + .05 * (cloud(vec2(u * 3., L * 3.)) - .5), .15 + .36 * exp(-wet / .6), sea), floor_); v = mix(v, .05 + .12 * streak, sea * far_ * .85);
        v += .72 * rim + .5 * second + .62 * lace + .2 * streak * (1. - far_); h = mix(.8, clamp(.15 + wet * .7, 0., 1.), sea); float ed = D * 20.; add += (prism(ed * .3 + .55) * exp(-(ed + .5) * (ed + .5) * .5) * .34 + prism(D2 * 5. + .5) * exp(-D2 * D2 * 260.) * sea * .2) * floor_ + prism(wet * 2.4 + L * 1.4) * streak * .22;
        v -= .15 * exp(-pow((D + .03) / .018, 2.)) * floor_; dust += sea * (.45 + .55 * exp(-wet / .5)) + .1; starry = sea * .2 * smoothstep(.03, .12, y); open_ = 1. - floor_ * (1. - .5 * sea);
      } else {                                                       // a leaning lane of dust, with light smeared along it
        float R = 2.3, sc = clamp(asp * .56, .4, .98), come_ = young < .5 ? 1. : grown(spring.z - .1, 1.9), wind = young < .5 ? 9. : grown(spring.z - .7, 1.9) * 7.; vec2 w = p - vec2(seat.x, hor + R + .3 * (1. - come_)); float d = R - length(w), sideways = clamp(u / e, -2., 1.), day = smoothstep(-1.3, .9, sideways); floor_ = smoothstep(-.0015, .0015, d);
        float land = cloud(vec2(u * 3. + seed, d * 16.)), limb = exp(-max(d, 0.) / .035), skin_ = exp(-max(d, 0.) / .2), haze_ = exp(min(d, 0.) / .05);
        vec2 q = mat2(.955, .296, -.296, .955) * (p - vec2(seat.x + .02, seat.y + .1)); float r_ = length(q * vec2(1., 3.1)) / sc, band = smoothstep(.735, .75, r_) * smoothstep(1.42, 1.1, r_), gap = 1. - .86 * exp(-pow((r_ - 1.02) / .014, 2.)) - .5 * exp(-pow((r_ - .87) / .007, 2.)), lines = .3 + .5 * noise(vec2(r_ * 58., 3.)) + .5 * noise(vec2(r_ * 170., 9.)), face = .3 + .7 * smoothstep(-.9, .75, q.x / sc);
        float an_ = atan(q.y * 3.1, q.x), spin_ = an_ - T * .16 / (r_ * sqrt(r_) + .05), clumps = noise(vec2(cos(spin_), sin(spin_)) * 7. + r_ * 9.) * .6 + noise(vec2(cos(spin_), sin(spin_)) * 23. + r_ * 31.) * .4, sweep = pow(.5 + .5 * cos(an_ - T * .33), 6.), moons = 0.; band *= smoothstep(0., .6, wind - (an_ + 3.14159)); for (int i = 0; i < 4; i++) { float n = float(i), a_ = T * (.19 - .025 * n) + n * 1.9, R_ = .87 + .15 * mod(n * 1.7, 2.); vec2 m_ = q - vec2(cos(a_), sin(a_) / 3.1) * R_ * sc; float l_ = length(m_), lag = mod(a_ - an_, 6.28318); moons += (exp(-l_ * l_ * 9000.) * 1.6 + exp(-l_ * 60.) * .3 + exp(-pow((r_ - R_) / .012, 2.)) * exp(-lag * 5.) * .45) * step(0., sin(a_) + 2.) * grown(spring.z - 1.9 - .25 * n, .5) * (1. + 2. * fresh(spring.z - 1.9 - .25 * n)); }
        float ringed_ = band * gap * lines * face * (1. - floor_) * (.55 + .8 * clumps) * (1. + .7 * sweep); v = mix(.1 + .06 * cloud(p * 2. + seed) + .34 * haze_ * day, .1 + (.62 * limb + .26 * skin_ * (.4 + land)) * day + .05 * (land - .5), floor_); v += .5 * ringed_; sunny += mix(ink[3], vec3(1.), .5) * moons * (1. - floor_); h = mix(clamp(.15 + (r_ - .75) * 1.5, 0., 1.), clamp(.85 - d * 4., 0., 1.), floor_); h = mix(h, .7, haze_ * (1. - floor_) * (1. - band));
        add += prism((r_ - .74) * 9. + .55) * exp(-pow((r_ - .765) / .022, 2.)) * face * (1. - floor_) * .5 + prism((r_ - 1.05) * 16.) * exp(-pow((r_ - 1.05) / .016, 2.)) * face * (1. - floor_) * .32 + prism(-d * 24. + .5) * exp(-pow((d + .012) / .011, 2.)) * day * .5;
        dust += .85 * ringed_ + .7 * limb * day * floor_ + .2 * haze_; for (int i = 0; i < 4; i++) {                  // thin weather, following the curve
          float n = float(i), c = .085 + .085 * n + .016 * sin(u * 4. + n * 2.3 + seed + T * .16) + .02 * noise(vec2(u * 9. + n * 7. + T * .11, 1.)), g_ = fold(d - c, .004 + .002 * n, .03 + .012 * n) * floor_ * smoothstep(.25, .8, noise(vec2(u * 2.6 + n * 9. + T * (.07 + .02 * n), 4.))) * (.35 + .65 * day) * grown(age - .7 - .3 * n, 1.); v += .34 * g_; dust += .7 * g_; h = mix(h, .5 + .5 * sin(n * 2. + u * 3.), g_); add += prism(n * .3 + u) * g_ * .1;
        }
        starry = .26 * (1. - floor_) * (1. - band); open_ = 1. - floor_;
      }

      float new_ = 0.; if (whole()) { float air_ = grown(age, 1.1); new_ = fresh(age); v *= mix(.3, 1., air_); starry *= air_; dust *= air_; over.rgb *= mix(.3, 1., grown(age, .8)); sunny *= grown(age, .5); open_ *= air_; }

      // the cat's dream: creatures of dust, sprayed into the sky with the same paint as the rest
      vec3 dr = vec3(0.);
      if (asleep > .002) {
        vec2 at = p; if (scene > 11.5 && scene < 12.5) at = at_; if (scene > 3.5 && scene < 4.5 && p.y > hor) at = vec2(p.x + .006 * sin(p.y * 210. - T * 1.7) + .004 * sin(p.y * 90. + T), hor - (p.y - hor) * 1.9);      // the sea holds them upside down
        dr = texture2D(dream, vec2(at.x / asp, 1. - at.y)).rgb * open_; float river = dot(p - vec2(seat.x, .2), vec2(.34, .94)) + .05 * sin(p.x * 3.4 + seed); river = exp(-river * river * 46.) * cloud(p * vec2(3., 5.) + seed + T * .01) * open_ * asleep;
        h = mix(h, clamp(dr.b / max(dr.g, .004), 0., 1.), min(dr.g * 4., 1.)); v += dr.g * .4 + .13 * river; dust += dr.g * .8 + .5 * river; starry += asleep * open_ * (.12 + .4 * river);
      }

      // the disc of dust on the floor, seen as a whole: two arms, brighter where the star is
      vec2 o = vec2(raw.x - seat.x, (raw.y - base) / .3) / seat.z; float ro = length(o) + .001, an_ = atan(o.y, o.x), arm = .5 + .5 * cos(2. * (an_ + 2.6 * log(ro)) - T * .05), ringed = smoothstep(.5, .85, ro) * smoothstep(broad * 1.02, broad * .62, ro), toward = .5 + .5 * dot(normalize(lamp - vec2(seat.x, base) + .0001), vec2(cos(an_), sin(an_) * .6));
      float haze = ringed * arm * arm * (.2 + .8 * toward * toward) * wake; v += .3 * haze; h = mix(h, .85, haze); dust += haze * .8;

      // the words need quiet; the cat needs a darker hollow, with a breath of light around it
      float reach = mix(text.x, text.y, smoothstep(text.z + .02, text.z + (scene > 16.5 && scene < 20.5 ? .36 : .1), raw.y)), words = mix(max(smoothstep(.1, .2, abs(raw.y - seat.y)), 1. - smoothstep(text.z + .005, text.z + .06, raw.y)), 1. - smoothstep(reach + .015, reach + (scene > 21.5 ? .19 : scene > 20.5 ? .08 : scene > 19.5 ? .15 : scene > 17.5 && scene < 18.5 ? .1 : .24), raw.x), wide);
      if (scene > 22.5) {                                      // the waves stand right behind the menu: only what is written is held back, or their light would be lost
        float above_ = smoothstep(text.z + .06, text.z - .01, raw.y) * (1. - smoothstep(text.x - .02, text.x + .18, raw.x)), menu_ = smoothstep(rows.x - .08, rows.x + .02, raw.y) * smoothstep(rows.y + .08, rows.y - .02, raw.y) * (1. - smoothstep(text.y - .07, text.y + .1, raw.x)), last_ = smoothstep(.87, .94, raw.y) * (1. - smoothstep(text.y - .06, text.y + .15, raw.x)); words = mix(words, max(max(above_, last_), .8 * menu_), wide);
        // the pictures, and the wave of cloud, are never patched: they only get a little darker, slowly, toward the side where the words are
        if (scene > 23.5 && !film) words = mix(.5, max(.5 * (1. - smoothstep(-.1, text.y + .4, raw.x)), .5 * smoothstep(text.z + .42, 0., raw.y) * (1. - smoothstep(text.x * .5, text.x + .5, raw.x))), wide);
      }
      if (film) words = max(smoothstep(text.z + .05, text.z, raw.y) * (1. - smoothstep(text.x - .05, text.x + .06, raw.x)), .8 * smoothstep(rows.x - .05, rows.x + .02, raw.y) * smoothstep(rows.y + .05, rows.y - .02, raw.y) * (1. - smoothstep(text.y - .1, text.y + .06, raw.x)));
      if (film && (scene > 24.5 && scene < 27.5 || scene > 28.5)) words = max(.3 * smoothstep(text.z + .3, 0., raw.y) * (1. - smoothstep(text.x * .4, text.x + .45, raw.x)), .5 * wide * smoothstep(rows.x - .1, rows.x + .04, raw.y) * smoothstep(rows.y + .1, rows.y - .04, raw.y) * (1. - smoothstep(0., text.y + .1, raw.x)));      // the sky of the cape is dark by itself where the name is: a patch would show against it
      float up_ = clamp((seat.y + seat.z - raw.y) / (2. * seat.z), 0., 1.), cat_ = pace.x > 0. || !(whole() || film && young > .5) ? 1. : film ? grown(spring.z - 1.4 - 1.1 * up_, .9) : grown(spring.z - 1.2 - .9 * up_, 1.);      // behind the ring its hollow comes with the cat, from the paws up; otherwise the cat is there already
      vec2 b = (raw - seat.xy - vec2(0., .1 * seat.z)) / seat.z; float r = length(b * vec2(1., .84)), body = smoothstep(1.35, .45, r) * mix(1., .4, smoothstep(hor + .02, hor + .12, raw.y)) * cat_, quiet = max(words, wide * (1. - smoothstep(reach - .15, reach + .62, raw.x)));
      vec3 print_ = over.rgb; bool meadow = scene > 1.5 && scene < 2.5; float face_ = meadow ? 0. : smoothstep(1., .6, length((raw - seat.xy + vec2(.12, .36) * seat.z) / seat.z)) * cat_; over.rgb *= 1. - .5 * face_; sunny *= 1. - .7 * face_; add *= 1. - .6 * face_;
      float lit = smoothstep(0., 1., wake * 2.1 - .75 * length(raw - vec2(seat.x, seat.y + seat.z)));      // the light leaves from its feet
      float near = exp(-dot(raw - lamp, raw - lamp) * 26.);
      v = v * (1. - .5 * quiet) * (1. - .5 * body) + .1 * exp(-r * r * .7) * wake; v *= mix(.42, 1., lit); add *= lit * (1. - .8 * quiet) * (1. - .93 * body); add += sunny * lit * (1. - words) * (1. - .93 * body); over.rgb *= mix(scene > 23.5 ? .5 : .12, 1., lit) * (1. - (scene > 4.5 ? .12 : .32) * quiet) * (1. - (scene > 26.5 && scene < 27.5 ? .66 : scene > 23.5 ? .8 : scene > 22.5 ? 0. : scene > 4.5 ? .46 : 0.) * words) * (1. - (scene > 10.5 && scene < 11.5 || scene > 26.5 && scene < 27.5 ? .3 : scene > 23.5 ? .6 : scene > 4.5 ? .72 : meadow ? .16 : .4) * body) * (${mood ? `mix(vec3(1.), mix(HUSH1, HUSH2, exp(-length((p - vec2(seat.x - seat.z * 1.02, hor - .06)) * vec2(1., 1.5)) * 3.4)), quiet) * mix(vec3(1.), HUSH3, body * (1. - quiet))` : `mix(vec3(1.), .25 + .9 * ink[2] / max(max(ink[2].r, ink[2].g), ink[2].b), scene > 1.5 && scene < 2.5 || scene > 17.5 && scene < 18.5 || scene > 21.5 ? 0. : .6 * quiet)`}); front *= lit * (scene > 1.5 && scene < 2.5 ? (1. - .4 * quiet) * (1. - .35 * body) : (1. - .85 * quiet) * (1. - .8 * body)); starry *= mix(.25, 1., lit) * (1. - words) * (1. - body); v += crest * .1 + near * .07;
      if (film) over.rgb = print_ * mix(.4, 1., lit) * (1. - .45 * words);      // a place on film brings its own dark: the words and the cat stand in it, and nothing else is held back
      if (scene > 16.5 && scene < 17.5) { float held_ = clamp(max(.72 * body, .6 * words), 0., 1.); over.rgb = mix(over.rgb, over.rgb * vec3(.36, .7, 1.7), min(held_ * 1.5, 1.)); }      // white lace turns blue where it is held back, not grey
      if (scene > 17.5 && scene < 18.5) over.rgb *= mix(vec3(1.), vec3(1.06, .8, .78), max(words, .4 * quiet));      // and sunlit blossom turns rose, not khaki
      if (scene > 22.5 && scene < 23.5) { float held_ = clamp(words * 1.3, 0., 1.), g_ = dot(over.rgb, vec3(.3, .5, .2)); over.rgb = mix(over.rgb, over.rgb * (.38 + .4 * g_) * vec3(.92, .98, 1.1), held_); }      // froth turns to moonlight there, and keeps its shape
      if (scene > 21.5 && scene < 22.5) { float held_ = max(max(words, .5 * quiet), .8 * body); over.rgb = max(mix(vec3(dot(over.rgb, vec3(.3, .5, .2))), over.rgb, 1. + .2 * held_), 0.); }      // nor does a pale petal go grey
      dust = clamp(dust * mix(.3, 1., lit) * (1. - .6 * words) * (1. - .5 * body) + crest * .5 + near * .45, 0., 1.);

      // sprayed: the grain decides which colour lands, so the gradients break up like paint from an airbrush
      v += grain * (.05 + .2 * v); vec3 c = tone(v, clamp(h + grain * .55, 0., 1.)) + add * (1. + grain * .7); c = mix(c, over.rgb * (1. + grain * .3), over.a);
      float cover = 0.;
      if (flowers > .5 && scene < 16.5) {                                      // the flowers, and the light they lose into the air around them
        vec2 at = vec2(at_.x / asp, 1. - at_.y); vec4 t = texture2D(flora, at); vec3 lost = vec3(0.); float spin = fine * 6.3;
        for (int i = 0; i < 6; i++) { float n = float(i), rr = .004 + .0075 * n; lost += texture2D(flora, at + vec2(cos(spin + n * 2.4) / asp, sin(spin + n * 2.4)) * rr).rgb * (1. - n * .12); }
        float shown = (1. - .55 * face_) * mix(.06, 1., lit) * (1. - .78 * words) * (1. - .35 * quiet) * (1. - (scene > 15.5 ? .62 : scene > 14.5 ? .9 : scene > 7.5 ? .5 : .7) * body); c = c * (1. - t.a * .85) + (t.rgb * (1. + grain * .25) + lost * (scene > 13.5 && scene < 14.5 ? .12 : .05)) * 1.35 * shown; cover = min(t.a * 1.6, 1.);
      }
      c += mix(ink[3], ink[4], .5 + .5 * sin(p.x * 3. + p.y * 5. + seed)) * new_ * (.05 + .16 * noise(p * 6. - T * .4)) * mix(1. - words, smoothstep(text.x - .15, text.x + .62, raw.x), wide) * (1. - .7 * body);      // the breath of light behind the edge
      c += front; if (scene > 13.5 && scene < 14.5) { float g_ = dot(c, vec3(.3, .5, .2)); c = max(mix(vec3(g_), c, 1.28), 0.) + fine * .07 * (.3 + g_); }
      if (asleep > .002) {                                      // with the sheen of a soap film, as on the cat
        float w = clamp(dr.b / max(dr.g, .004), 0., 1.); vec3 sheen = mix(mix(ink[3], ink[4], w), prism(w * .8 + p.x * .6 + T * .02), .3);
        c += (sheen * dr.g * (2.5 + grain * 1.8) + mix(sheen, vec3(1.), .35 + .65 * smoothstep(.08, .7, dr.r)) * dr.r * 2.4) * (1. - words) * (1. - .85 * body) * (1. - cover);
      } c *= 1. + grain * .22;
      vec2 q = g + vec2(T * 1.6, -T * .9), flat_ = vec2(1., 1. + 1.6 * floor_); float h1, h2, h3;
      float s1 = specks(q * flat_, 4., 0., dust * .2, h1), s2 = specks((q + vec2(T * 1.1, 0.)) * flat_, 9., 31., dust * .34, h2), s3 = specks(q * 1., 31., 67., .05 + dust * .3, h3);
      if (scene > 21.5 && scene < 22.5) { float petal_ = 1. - smoothstep(.02, .1, over.r - over.g); s1 *= petal_; s2 *= petal_; s3 *= petal_; }      // no dust on the petals
      vec3 fleck = mix(mix(ink[3], ink[4], step(.5, h2)), vec3(1.), step(h2, .3)); fleck = mix(fleck, prism(h2 * 9.), step(.68, h2));
      c += stars(g, 46., 5., starry) + stars(g + 19., 88., 41., starry * .7); c += s1 * .22 * mix(ink[3], vec3(1.), .4) + s2 * fleck * .6 + s3 * vec3(.85) * mix(vec3(1.), ink[4], .3);

      // white has to read on it: whatever is still too bright is held back behind the words, and a little behind the cat
      c = max(c, 0.); float L = dot(pow(c, vec3(2.2)), vec3(.2126, .7152, .0722)), most = .95 * pow(meadow ? .2 : .1, smoothstep(meadow ? 1.45 : 1.2, .7, r) * cat_), cap = film ? 8. * min(scene > 25.5 && scene < 27.5 ? pow(scene < 26.5 ? .022 : .014, smoothstep(scene < 26.5 ? 1.24 : 1.04, scene < 26.5 ? .56 : .7, min(length((raw - seat.xy + vec2(.26, .34) * seat.z) / seat.z / vec2(.86, .6)), length((raw - seat.xy - vec2(.08, .5) * seat.z) / seat.z / vec2(.95, .78)))) * cat_) : pow(.05, smoothstep(1.2, .7, r) * cat_), pow(.02, words)) : most * pow(.105 / most, words), k = L / cap; if (film) c *= mix(vec3(1.), vec3(1., .8, .5), words * smoothstep(1., 5., k)); ${mood ? 'c *= mix(vec3(1.), HUSH4, smoothstep(.7, 3.2, k)); k = dot(pow(c, vec3(2.2)), vec3(.2126, .7152, .0722)) / cap;' : ''}      // light that has to be dimmed turns rose, not grey
      // the wood shines through the water, and the cat is made of light too: it stands in a little shade of its own
      if (scene > 25.5 && scene < 26.5) c *= mix(vec3(1.), vec3(.7, .76, .78), cat_ * smoothstep(1.5, .42, min(length((raw - seat.xy + vec2(.2, .4) * seat.z) / seat.z / vec2(.98, .78)), length((raw - seat.xy - vec2(.1, .52) * seat.z) / seat.z / vec2(1.02, .86)))));
      c *= pow(1. / pow(1. + k * k * k, .3333), .4545);
      c *= (1. - (film ? 0. : .3) * smoothstep(.45, 1.25, length((raw - vec2(asp * .58, .5)) / vec2(asp * .62, .74)))) * (1. - ((scene > 24.5 && scene < 27.5 || scene > 28.5) && film ? 0. : .5) * night);      // these have a night of their own
      gl_FragColor = vec4(c, 1.);
    }`;

  // The disc on the floor: each grain keeps its own orbit, the inner ones faster. They crowd into two
  // arms, and catch the light on the side where the star is.
  const DISC_V = `precision highp float; attribute vec4 a; uniform vec2 size, lamp; uniform vec3 seat, rings[4]; uniform float T, asp, wake, base, broad; varying vec2 v; varying float tint; ${GLSL}
    void main() {
      float in_ = !whole() ? 1. : grown(since(vec2(seat.x, base)) - .2 - .9 * a.z, 1.8), r = mix(.62, broad, pow(a.x, .8)) + 1.5 * (1. - in_), an = a.y * 6.28318 + T * .16 / (r * sqrt(r)), arm = .5 + .5 * cos(2. * (an + 2.6 * log(r)) - T * .05); vec2 o = vec2(cos(an), sin(an)) * r;
      vec2 at = vec2(seat.x + o.x * seat.z, base + (o.y * .3 - .03 * a.z * a.z) * seat.z); float lift = 0.;
      for (int i = 0; i < 4; i++) if (rings[i].z >= 0.) { vec2 d = (at - rings[i].xy) * vec2(1., 3.4); float e = length(d) + .0001, f = e - rings[i].z * .36, w = exp(-f * f * 420.) * exp(-rings[i].z * 1.5); at += d / e * w * .02 * vec2(1., .3); lift += w; }
      at.y -= lift * .012; vec2 l = lamp - vec2(seat.x, base); float side = .5 + .5 * dot(normalize(l + .0001), vec2(cos(an), sin(an) * .6)), glint = step(.93, a.w);
      float edge = smoothstep(.62, .8, r) * smoothstep(broad, broad * .72, r - 1.5 * (1. - in_));
      v.x = edge * (.16 + 1.1 * arm * arm) * (.3 + 1.1 * side * side) * wake * in_ * (.65 + .35 * sin(T * (1. + 3. * a.z) + a.w * 60.)) * (1. + 1.5 * glint) + lift * .4 * wake; v.y = glint; tint = clamp(arm * side * 1.3 - .25 + (a.z - .5) * .5, 0., 1.);
      gl_Position = vec4(at.x / asp * 2. - 1., 1. - at.y * 2., 0., 1.); gl_PointSize = size.y / 800. * (1.2 + 1.4 * a.z * a.z + glint * 2.2);
    }`;
  const DISC_F = `precision highp float; uniform vec3 ink[6]; varying vec2 v; varying float tint;
    void main() { float d = length(gl_PointCoord - .5) * 2.; vec3 c = mix(mix(ink[4], ink[3], tint), vec3(1.), max(v.y, smoothstep(.7, 1., tint)) * .8); gl_FragColor = vec4(c * v.x * smoothstep(1., .25, d), 1.); }`;

  // The dream is first gathered on a sheet of its own: red for what shines, green for the glow, blue for its hue
  const DREAM_V = `precision highp float; attribute vec4 a; attribute vec2 b; uniform vec2 size; uniform float asp; varying vec4 v;
    void main() { gl_Position = vec4(a.x / asp * 2. - 1., 1. - a.y * 2., 0., 1.); gl_PointSize = max(1.5, a.z * size.y / 800.); v = vec4(a.w, b, gl_PointSize); }`;
  const DREAM_F = `precision highp float; varying vec4 v;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec2 d = abs(gl_PointCoord - .5) * 2.; float r = length(d), shine = 0., glow;
      if (v.z < .5) { glow = smoothstep(1., .2, r) * .62; shine = glow * .5; }
      else if (v.z < 1.5) { vec2 q = d * v.w * .5; float edge = smoothstep(1., .5, r); shine = (exp(-dot(q, q) * .42) + (.62 * exp(-d.x * 5.) * exp(-q.y * q.y * 1.5) + .62 * exp(-d.y * 5.) * exp(-q.x * q.x * 1.5)) + .16 * exp(-r * r * 9.)) * edge; glow = .34 * exp(-r * r * 6.) * edge; }
      else glow = exp(-r * r * 4.) * smoothstep(1., .6, r);
      glow *= v.x; float mist = v.z > 1.5 ? (hash(gl_FragCoord.xy) - .5) / 255. : 0.; gl_FragColor = vec4(shine * v.x, glow + mist, glow * v.y + mist * .5, 1.);
    }`;

  function air(gl, grains, scene, mood) {
    // Shaders are compiled in the background and asked about once a frame: waiting for them would freeze the page for a second or two.
    const late = gl.getExtension('KHR_parallel_shader_compile'); gl.getExtension('OES_standard_derivatives');
    const program = (vs, fs) => { const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([k, s]) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; }); gl.linkProgram(p); return { p, parts, u: null, asked: 0, dead: false }; };
    program.ready = q => {
      if (q.u || q.dead) return !!q.u; if (late ? !gl.getProgramParameter(q.p, late.COMPLETION_STATUS_KHR) : ++q.asked < 30) return false;
      if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) { q.dead = true; if (!gl.isContextLost()) console.error(gl.getProgramInfoLog(q.p), ...q.parts.map(o => gl.getShaderInfoLog(o))); return false; }
      const u = {}; for (let i = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(q.p, i).name.replace('[0]', ''); u[n] = gl.getUniformLocation(q.p, n); } q.u = u; return true;
    };
    const moods = SCENES[scene] === 'cosmos' && (window.MERUW.clouds || {}).MOODS;
    const sky = program('attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }', SKY(scene, ((window.MERUW.wonders || {}).STAGES || {})[SCENES[scene]] && window.MERUW.wonders.STAGES[SCENES[scene]].sky, moods && (moods[mood] || moods.violet), !!(((window.MERUW.wonders || {}).STAGES || {})[SCENES[scene]] || {}).film)), disc = program(DISC_V, DISC_F), sleep = program(DREAM_V, DREAM_F), own = [sky, disc, sleep];
    const store = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
    const bed = gl.createTexture(), quad = store(new Float32Array([-1, -1, 3, -1, -1, 3])), seeds = store(Float32Array.from({ length: grains * 4 }, Math.random)), seed = Math.random() * 6.28;
    const sheet = gl.createTexture(), frame = gl.createFramebuffer(), loose = gl.createBuffer(); let held = [0, 0], full = false, flowers = null, planted = false;
    // grains: x, y, size, light, hue, what it is (see dreams.js)
    function dream(data, count, asp) {
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; if (!count && !full && held[0] || count && !program.ready(sleep)) return;
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sheet); gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      if (held[0] !== w || held[1] !== h) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sheet, 0); held = [w, h];
      }
      gl.bindTexture(gl.TEXTURE_2D, null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); full = count > 0;
      if (count) {
        gl.useProgram(sleep.p); gl.bindBuffer(gl.ARRAY_BUFFER, loose); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        ['a', 'b'].forEach((n, i) => { const at = gl.getAttribLocation(sleep.p, n); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, i ? 2 : 4, gl.FLOAT, false, 24, i * 16); });
        gl.uniform2f(sleep.u.size, w, h); gl.uniform1f(sleep.u.asp, asp); gl.drawArrays(gl.POINTS, 0, count); gl.disableVertexAttribArray(gl.getAttribLocation(sleep.p, 'b')); gl.disableVertexAttribArray(gl.getAttribLocation(sleep.p, 'a'));
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, sheet); gl.activeTexture(gl.TEXTURE0);
    }
    const use = (prog, buffer, n, s) => {
      gl.useProgram(prog.p); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); const at = gl.getAttribLocation(prog.p, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, n, gl.FLOAT, false, 0, 0);
      const u = prog.u; gl.uniform2f(u.size, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.uniform1f(u.seed, seed); if (u.dream) { gl.uniform1i(u.bed, 0); gl.uniform1i(u.dream, 1); gl.uniform1i(u.flora, 2); }
      for (const k in s) if (u[k]) { const v = s[k]; k === 'ink' || k === 'rings' ? gl.uniform3fv(u[k], v) : v.length === 4 ? gl.uniform4f(u[k], ...v) : v.length === 3 ? gl.uniform3f(u[k], ...v) : v.length === 2 ? gl.uniform2f(u[k], ...v) : gl.uniform1f(u[k], v); }
    };
    const hang = img => {
      gl.bindTexture(gl.TEXTURE_2D, bed); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    };
    hang();
    return {
      hang, dream,
      // is everything compiled (and has the smoke been let in)? until then only the dark of the room is shown
      awake: () => own.map(program.ready).every(Boolean) && (!planted || flowers.awake()),
      settled: () => !planted || !flowers.settled || flowers.settled(),
      dead: () => own.some(q => q.dead),
      wait(c) { gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.clearColor(c[0], c[1], c[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); },
      // set flowers: a bed from flora.js, or nothing
      // or, in place of flowers, the fluid of silk.js, which draws itself
      weave() { flowers = window.MERUW.silk ? window.MERUW.silk(gl, program) : null; planted = !!flowers; return planted; },
      stage(name, layout) { if (!flowers) flowers = window.MERUW.wonders.stage(gl, program, name); flowers.plant(layout); planted = true; },
      plant(bed) { if (bed && !flowers) flowers = window.MERUW.flora(gl, program); planted = !!(bed && flowers); return planted ? flowers.plant(bed) : null; },
      show(s) {
        s.flowers = planted ? 1 : 0; if (planted) { flowers.draw(s); if (flowers.more) { const m = flowers.more(); if (m.lay) { s.lay = m.lay; s.turn = m.turn; } } }      // where the scene lies on the page, for what is seen in its water
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.disable(gl.BLEND); use(sky, quad, 2, s); gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); use(disc, seeds, 4, s); gl.drawArrays(gl.POINTS, 0, grains); if (planted && flowers.glass) flowers.glass(s);
      }
    };
  }
  window.MERUW = window.MERUW || {}; window.MERUW.air = { PLACES, SCENES, air };
})();
