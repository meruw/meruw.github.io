/* meruw.dev home page: the water that opens it.
 *
 * Before the page opens there is only a night sky over water, in the colours of the place that is coming
 * (MERUW.ripple.dusk). Then something falls in, or the visitor touches the page, and a ring opens and widens over
 * all of it: ahead of it the water sways, its edge is as thin as a soap bubble and catches the colours of the
 * place, and stardust and a few weaker rings follow behind. magic.js calls MERUW.ripple(picture, x, y); it answers
 * with a function that draws one moment, given the seconds since the touch, and says whether there is more to
 * come. Without WebGL there is neither. The about page opens with the ring alone (MERUW.ring).
 */
(function () {
  'use strict';
  const M = window.MERUW, root = document.documentElement; if (!M || !root.classList.contains('typing')) return;
  const SPAN = 2.1, MOST = matchMedia('(hover: none) and (pointer: coarse)').matches ? 1.25 : 1.5;      // pixels of the water for each one of the page; a phone has less strength
  const SCENE = `precision highp float;
    uniform sampler2D film; uniform vec2 size, from; uniform float T, u, far; uniform vec3 inks[4];
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 prism(float p) { return .5 + .5 * cos(6.28318 * (p + vec3(0., .33, .67))); }
    vec3 look(vec2 p) { return texture2D(film, vec2(p.x * size.y / size.x, p.y)).rgb; }
    vec3 wheel(float p) { p = fract(p) * 4.; vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { float e = abs(p - float(i)); c += inks[i] * smoothstep(1., 0., min(e, 4. - e)); } return c; }      // the four colours of the place, one after another and round again
    vec3 sheen(float p) { return mix(wheel(p), prism(p), .12); }
    // stardust: one speck per cell, some of them small stars, pushed outward by the ring
    vec3 dust(vec2 q, float cell, float k, float dens) {
      vec2 g = floor(q / cell), f = q - g * cell; float a = hash(g + k); if (a > dens) return vec3(0.);
      vec2 d = abs(f - cell * (.3 + .4 * vec2(hash(g + k + 2.), hash(g + k + 5.)))); float z = cell * mix(.06, .24, pow(hash(g + k + 8.), 3.)), tw = .5 + .5 * sin(T * (4. + a * 30.) + a * 300.);
      return mix(vec3(1.), sheen(hash(g + k + 3.)), .6) * tw * (exp(-dot(d, d) / (z * z * .06 + .6)) + .6 * exp(-d.x / (z * .5)) * exp(-d.y * d.y * 1.4) + .6 * exp(-d.y / (z * .5)) * exp(-d.x * d.x * 1.4));
    }
    void main() {
      vec2 g = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), p = g / size.y, v = p - from; float r = length(v) + .0001, a = atan(v.y, v.x); vec2 n = v / r;
      float front = -.03 + (far + .5) * pow(u, 1.7), soft_ = smoothstep(0., .5, front), lap = soft_ * smoothstep(0., .6, r) * (.006 * sin(a * 3. + T * 1.4) + .003 * sin(a * 5. - T * 1.9)), d = r - front - lap, round_ = .28 * sin(a + .8) + .12 * sin(a * 2. - T * .6);      // colours go round the ring without a seam
      float calm = 1. - .55 * u, wake = 1. - smoothstep(.72, 1., u), grain = hash(g) - .5;

      // ahead of the ring: the film sways, more the nearer it is
      float reach = mix(9., 3.4, smoothstep(0., .3, u)), push = exp(-max(d, 0.) * reach) * smoothstep(0., .06, u) * calm, phase = d * 62. - T * 3.5, wave = sin(phase) * push, slope = cos(phase) * push;
      vec2 bent = p - n * (wave * .017 + .05 * exp(-max(d, 0.) * 16.) * calm); float split = .0045 * push + .012 * exp(-max(d, 0.) * 26.);
      vec3 c = vec3(look(bent + n * split).r, look(bent).g, look(bent - n * split).b); float side = dot(n, vec2(-.55, -.83));
      c += (max(slope * side, 0.) * .2 + pow(max(slope * side, 0.), 6.) * .7) * mix(vec3(1.), sheen(d * 3. + round_), .35) - max(-slope * side, 0.) * .13;
      float thin = exp(-max(d, 0.) / .035); c = mix(c, c * .35 + sheen(d * 14. + round_ + T * .2) * .85, thin * .75 * smoothstep(-.03, .09, front));
      float film_ = smoothstep(-.0015, .0035, d);

      // the lip of the water, then what follows it: a veil of soap colours, weaker rings and dust
      float behind = max(-d, 0.), open_ = 1. - film_; vec3 light = vec3(0.);
      light += mix(vec3(1.), sheen(round_ + T * .15), .3) * exp(-d * d / .000022) * 1.1 + sheen(round_ + d * 9. + T * .2) * exp(-d * d / .0009) * .55;
      light += open_ * sheen(behind * 5. + round_) * exp(-behind / .1) * (.3 + grain * .22);
      for (int i = 1; i < 5; i++) { float k = float(i), e = behind - .085 * k * (1. + .16 * k) * smoothstep(0., .4, front); light += open_ * sheen(k * .23 + round_ + e * 8.) * exp(-e * e / .00006) * (.55 + .45 * sin(a + k * 1.9 + T * .8)) * (.62 / k); }
      vec2 q = g - n * T * 46.; float cloud_ = open_ * exp(-pow((behind - .13) / .15, 2.)); light += cloud_ * (dust(q, 13., 3., .3) * .75 + dust(q + 7., 34., 21., .34) + dust(q + 13., 90., 47., .3) * 1.2);
      light *= wake * smoothstep(.0, .04, u);
      float shade = open_ * exp(-behind / .06) * .3 * wake;                 // the film leaves a little shadow on the page
      gl_FragColor = vec4(c * film_ + light, clamp(film_ + shade, 0., 1.));
    }`;

  // The night before the ring. It is almost dark, in the dark of the place, so that the ring is the first thing with
  // any colour: the star and the steps carry the only light, and the water is seen where that light falls on it.
  // Every touch (x, y, age and size, in window heights) sends waves through what the water mirrors and wakes the
  // small lights that live in it. The words hang
  // over it, made of the star's dust.
  const DUSK = `precision highp float;
    uniform vec2 size; uniform vec4 touch[12], lamp, box, type; uniform vec3 veil, inks[4]; uniform float tone[12]; uniform float shown, hor, ground, under, front, T; uniform sampler2D words;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
    vec3 prism(float p) { return .5 + .5 * cos(6.28318 * (p + vec3(0., .33, .67))); }
    vec3 wheel(float p) { p = fract(p) * 4.; vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { float e = abs(p - float(i)); c += inks[i] * smoothstep(1., 0., min(e, 4. - e)); } return c; }      // the four colours of the place, one after another and round again
    vec3 sheen(float p) { return mix(wheel(p), prism(p), .05); }

    // how much of the star's light gets there, along the horizon and down the water
    float reach(vec2 q) { return lamp.w * exp(-pow((q.x - lamp.x) / .34, 2.)); }
    vec3 sky(vec2 q, float wet) {
      float up = max(hor - q.y, 0.), d = length((q - lamp.xy) / lamp.z); vec3 far_ = mix(inks[0], inks[1], smoothstep(-.8, .8, sin(q.x * 2.1 + 1.))), c = veil * (.74 + .1 * exp(-up * 6.)) + far_ * exp(-up * 13.) * (.05 + .11 * reach(q)) + inks[0] * exp(-up * 3.6) * .024;      // over the horizon, a last trace of its colours
     
      vec2 g = q * size.y / 84., i = floor(g), e = (fract(g) - .25 - .5 * vec2(hash(i + 3.), hash(i + 5.))) * 84.; float a = hash(i + 9.), r = dot(e, e);      // a few faint stars
      c += (1. - wet) * step(a, .24) * mix(vec3(1.), sheen(a * 9.), .4) * (.5 + .5 * sin(T * (.7 + a * 8.) + a * 90.)) * (exp(-r * .8) * .34 + exp(-r * .05) * .02);
      return c + lamp.w * mix(mix(inks[0], sheen(T * .05), .3), vec3(1.), .12) * (exp(-d * d) * .1 + exp(-d * 4.5) * .22);
    }
    // The words, small and plain. Their picture holds the letters in red, a wide glow in green and a narrow one in blue.
    vec4 ink(vec2 q) { vec2 u = (q - box.xy) / box.zw, k = step(vec2(0.), u) * step(u, vec2(1.)); return texture2D(words, u) * k.x * k.y; }
    float since(float x) { return (front - (x - type.x) / type.y) * type.z - .1; }      // seconds since the dust fell there
    vec3 film(vec2 q) { return sheen(q.x * 1.7 - q.y * 1.2 + T * .07); }
    vec3 letters(vec2 q) {
      float age = since(q.x); if (age <= 0.) return vec3(0.); float k = smoothstep(0., .7, age), star = lamp.w * exp(-length(lamp.xy - q) / lamp.z * 1.2); q.y += (1. - k) * .012 - sin(T * 1.3 - q.x * 11.) * .0012;
      vec4 t = ink(q); vec3 f = film(q); return (t.r * mix(vec3(1.), f, .42) * (.86 + .3 * star) + f * t.g * (.1 + .3 * star)) * k;
    }
    // the same words in the water: drawn out downwards, cut into slivers by the waves, and their light spilled around
    vec3 mirrored(vec2 p, vec2 s, float z) {
      float low = p.y - under; if (low < 0. || low > .34) return vec3(0.); vec3 c = vec3(0.); float bend = noise(vec2(p.x * 3. + T * .1, low * 9.)) * 2.4, cut = noise(vec2(p.x * 5. + bend, low * (150. - 200. * low) + bend * 2. - T * 1.5)), sway = (cut - .5) * (.004 + .1 * low) + s.x * (.002 + .05 * low) + sin(low * 42. - T * 1.7 + bend) * .012 * low;
      float grain = hash(p * size.y + fract(T)) - .5; for (int i = 0; i < 9; i++) { float f = (float(i) + grain) / 8. - .5, w = 1. - 3. * f * f; vec2 u = vec2(p.x + sway * (1. + f * .6), under - low * .9 + s.y * (.003 + .05 * low) + f * (.005 + .3 * low)); vec4 t = ink(u); c += film(u) * (mix(t.r * .85, t.b, smoothstep(.03, .14, low)) + t.g * .26) * w * smoothstep(0., .4, since(u.x)); }
      return mix(c, vec3(dot(c, vec3(.33))), .1) / 6. * (.55 + .95 * smoothstep(.3, .85, cut + s.y * .3)) * exp(-low * 5.4) * 1.95;
    }
    void main() {
      vec2 g = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), p = g / size.y; float asp = size.x / size.y, deep = p.y - hor, wet = step(0., deep), calm = smoothstep(0., .1, deep), awake = 0.; vec3 dye = vec3(0.); vec2 look = p, s = vec2(0.); vec3 c, glow = vec3(0.);
      if (deep > 0.) {
        // the surface: long swells and small waves in perspective, finer the nearer they are
        float z = .3 / (deep + .02); vec2 w = vec2((p.x - asp * .5) * z, z) * 3.; float f = 2.6, a = .55, warp = noise(w * .9 + vec2(T * .12, -T * .25)) * 5.;
        for (int i = 0; i < 5; i++) { float an = float(i) * 2.1 + .5; vec2 d = vec2(sin(an) * .7, cos(an) * .4 + .8); s += normalize(d) * cos(dot(w, d) * f + T * (.8 + .38 * float(i)) + warp * (.6 + .4 * float(i))) * a * exp(-f * z * .034); f *= 1.72; a *= .78; }
        s *= .5;
        for (int i = 0; i < 12; i++) {
          vec4 t = touch[i]; if (t.z < 0.) continue; vec2 q = (p - t.xy) / t.w; q.y *= q.y > 0. ? 2.1 : 2.5; float r = length(q) + .001, age = t.z; if (r > 4.6) continue; vec2 dir = q / r;
          float life = smoothstep(0., .08, age) * exp(-age * .8), edge = 3.2 * (1. - exp(-age * 1.15)), e = r - edge, pack = exp(-e * e * (e > 0. ? 14. : 1.6)) * life, wave = cos(e * 13.) * pack; s += dir * wave * 1.5;
          awake += life * exp(-r * r / (.4 + 2.6 * (1. - exp(-age * 2.4)))); vec2 to = lamp.xy - t.xy; float facing = .6 + .4 * dot(dir, normalize(to + .0001));
          float own = tone[i], known = step(0., own); vec3 its = mix(sheen(atan(q.y, q.x) * .16 + age * .3 + t.x * 2.), wheel(own), known); glow += its * pow(max(wave, 0.), 3.) * facing * .85; dye += its * known * smoothstep(0., .25, age) * exp(-age * .32) * exp(-r * r / (.5 + 1.9 * (1. - exp(-age * 1.1))));      // each step leaves its colour in the water
        }
        look = vec2(p.x + s.x * (.014 + .16 * deep), min(hor - .001, hor - deep * 1.05 - .004 + s.y * (.012 + .4 * deep) * calm));      // what it mirrors: the sky, bent by the slopes
      }
      c = sky(look, wet);
      if (deep > 0.) {      // darker straight down, where one looks into it
        float lit = min(1., awake * .8 + reach(p) * exp(-deep * 2.2)); c = mix(c, c * mix(.97, .8, smoothstep(0., .42, deep)) * (1. + .4 * s.y * calm * lit), smoothstep(0., .006, deep)); float z = .3 / (deep + .02), crest = smoothstep(.45, 1.15, s.y + .25 * s.x); c += mix(inks[1], inks[0], .5 + .5 * s.x) * crest * (.03 + .1 * exp(-deep * 8.)) * calm * lit;                // the slopes that face the light over the horizon
        // the star's path of light, broken up by the waves
        float ly = ground + (ground - lamp.y) * .5, off = (p.x - lamp.x + s.x * (.02 + .1 * deep)) / (.014 + .085 * deep), chop = smoothstep(.1, .75, s.y * .9 + noise(vec2(p.x * 34., z * 26. - T * 1.4)) * .9);
        c += lamp.w * mix(sheen(deep * 1.6), vec3(1.), .2) * exp(-off * off) * chop * (.34 * exp(-abs(p.y - ly) * 5.) + .1) * exp(-max(ground - lamp.y, 0.) * .9);
        c += mirrored(p, s, z);
        // the small lights that live in it, awake where something touched
        float near = exp(-pow(length((p - vec2(lamp.x, ly)) * vec2(1., 1.6)) / .2, 2.)) * lamp.w * .3, stir = min(awake, 1.4) + near; vec2 o = p + s * .006;
        for (int k = 0; k < 2; k++) { float cell = k < 1 ? 7. : 17.; vec2 q = o * vec2(1., 1.7) * size.y / cell + float(k) * 9., i = floor(q); float h = hash(i + 2.); vec2 d = (fract(q) - .25 - .5 * vec2(hash(i + 4.), hash(i + 6.))) * cell; float on_ = step(h, .34) * pow(.5 + .5 * sin(T * (1.5 + 5. * h) + h * 90.), 2.); glow += mix(sheen(h * 4. + p.x), vec3(1.), .3) * on_ * stir * (exp(-dot(d, d) * (k < 1 ? .8 : .5)) + exp(-dot(d, d) * .05) * .1) * (k < 1 ? .55 : .85); }
        c += glow + dye * (.2 + .13 * calm * s.y) + sheen(p.x * 1.3 + T * .04) * min(awake, 1.2) * .03;
      }
      c += letters(p);
      gl_FragColor = vec4((c + (hash(g + fract(T)) - .5) / 170.) * shown, shown);
    }`;

  const cv = document.createElement('canvas'); cv.className = 'stage'; cv.setAttribute('aria-hidden', 'true'); cv.style.pointerEvents = 'none';
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return;
  // compiled in the background, and drawn once out of sight: nothing is left for the moment of the touch
  const late = gl.getExtension('KHR_parallel_shader_compile'), at = {}, on = {}; let ready = false, evening = false, asked = 0;
  const build = src => { const prog = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }'], [gl.FRAGMENT_SHADER, src]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s); } gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); return prog; };
  const dusk = M.ring ? null : build(DUSK), ring = build(SCENE), built = q => !late || gl.getProgramParameter(q, late.COMPLETION_STATUS_KHR), fine = q => gl.getProgramParameter(q, gl.LINK_STATUS);
  const names = (q, into, list) => { for (const n of list) into[n] = gl.getUniformLocation(q, n); };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), veil = hex(getComputedStyle(root).getPropertyValue('--veil').trim()), touches = new Float32Array(48), tone = new Float32Array(12), inks = new Float32Array(M.theme.inks.flatMap(hex));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  for (const unit of [gl.TEXTURE1, gl.TEXTURE0]) { gl.activeTexture(unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }      // the picture for the ring, and the words
  function warm() {
    if (gl.isContextLost()) return; asked++; if (!late && asked < 8) return setTimeout(warm, 40);
    if (!evening && !dusk) evening = true; else if (!evening && built(dusk)) { if (!fine(dusk)) return; names(dusk, on, ['size', 'touch', 'lamp', 'box', 'type', 'veil', 'inks', 'tone', 'shown', 'hor', 'ground', 'under', 'front', 'T', 'words']); evening = true; }
    if (!evening || !built(ring) || !late && asked < 14) return setTimeout(warm, 30); if (!fine(ring)) return;
    names(ring, at, ['size', 'from', 'far', 'inks', 'T', 'u']); gl.useProgram(ring);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.uniform2f(at.size, 1, 1); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, 1, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); ready = true;
  }
  warm();

  M.ripple = (film, x, y) => {
    if (gl.isContextLost() || !ready) return null; const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, MOST); cv.width = Math.round(W * k); cv.height = Math.round(H * k); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(ring); cv.className = 'ripple';
    gl.uniform2f(at.size, cv.width, cv.height); gl.uniform2f(at.from, x / H, y / H); gl.uniform1f(at.far, Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) / H); gl.uniform3fv(at.inks, inks);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, film); 
    return t => {
      if (t >= SPAN) { cv.remove(); const off = gl.getExtension('WEBGL_lose_context'); if (off) off.loseContext(); return false; }
      gl.uniform1f(at.T, t); gl.uniform1f(at.u, t / SPAN); gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
    };
  };
  M.ripple.ready = () => ready || gl.isContextLost(); M.ripple.canvas = cv;
  // The words arrive once, as a picture.
  M.ripple.words = pic => { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic); gl.activeTexture(gl.TEXTURE0); };
  // It comes in over the page's own background, which is the same night without its details.
  // n: shown (0 to 1), hor, ground and under (where the water ends, where the cat will stand, and where the words are mirrored), list, lamp (x, y, reach, strength), box (the picture of the words), type (their left end, width, seconds to write them, letter size), front (0 to 1, how far the star has written), T.
  M.ripple.dusk = n => {
    if (!evening || !dusk || gl.isContextLost()) return false; const k = Math.min(devicePixelRatio || 1, MOST), W = Math.round(innerWidth * k), H = Math.round(innerHeight * k); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; gl.viewport(0, 0, W, H); }
    for (let i = 0; i < 12; i++) { const q = n.list[i] || [0, 0, -1, 1, -1]; touches.set(q.slice(0, 4), i * 4); tone[i] = q[4]; } gl.useProgram(dusk); gl.uniform2f(on.size, W, H); gl.uniform4fv(on.touch, touches); for (const v of ['lamp', 'box', 'type']) gl.uniform4fv(on[v], n[v]); for (const v of ['shown', 'hor', 'ground', 'under', 'front', 'T']) gl.uniform1f(on[v], n[v]);
    gl.uniform3fv(on.veil, veil); gl.uniform3fv(on.inks, inks); gl.uniform1fv(on.tone, tone); gl.uniform1i(on.words, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
  };
})();
