/* meruw.dev home page: leaving the intro by touching it.
 *
 * The film is the surface of still water. Wherever it is touched a ring opens and widens over the
 * page: ahead of it the film sways, its edge is as thin as a soap bubble and catches the colours of
 * the place, and stardust and a few weaker rings follow behind. The film keeps playing meanwhile.
 * intro.js calls MERUW.ripple(film, x, y); it answers with a function that draws one moment, given
 * the seconds since the touch, and says whether there is more to come. Without WebGL it answers null.
 */
(function () {
  'use strict';
  const M = window.MERUW, root = document.documentElement; if (!M || !root.classList.contains('intro')) return;
  const SPAN = 2.1;
  const SCENE = `precision highp float;
    uniform sampler2D film; uniform vec2 size, from; uniform float T, u, far; uniform vec3 one, two;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    vec3 prism(float p) { return .5 + .5 * cos(6.28318 * (p + vec3(0., .33, .67))); }
    vec3 look(vec2 p) { return texture2D(film, vec2(p.x * size.y / size.x, p.y)).rgb; }
    vec3 sheen(float p) { return mix(mix(one, two, .5 + .5 * sin(p * 5.)), prism(p), .5); }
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

  const cv = document.createElement('canvas'); cv.className = 'intro-canvas'; cv.setAttribute('aria-hidden', 'true'); cv.style.pointerEvents = 'none';
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return;
  // compiled while the film plays, and only waited for if it is ever needed
  const prog = gl.createProgram();
  for (const [kind, src] of [[gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }'], [gl.FRAGMENT_SHADER, SCENE]]) { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog);
  const tones = s => (s.match(/[\d.]+/g) || [255, 255, 255]).slice(0, 3).map(v => v / 255);

  M.ripple = (film, x, y) => {
    if (gl.isContextLost() || !gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    const W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, 1.5), at = n => gl.getUniformLocation(prog, n), lights = M.lights || []; cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const slot = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(slot); gl.vertexAttribPointer(slot, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.uniform2f(at('size'), cv.width, cv.height); gl.uniform2f(at('from'), x / H, y / H); gl.uniform1f(at('far'), Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) / H); gl.uniform3fv(at('one'), tones(lights[2] || '')); gl.uniform3fv(at('two'), tones(lights[1] || ''));
    const T = at('T'), u = at('u'); document.body.append(cv);
    return t => {
      if (t >= SPAN) { cv.remove(); const off = gl.getExtension('WEBGL_lose_context'); if (off) off.loseContext(); return false; }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, film); gl.uniform1f(T, t); gl.uniform1f(u, t / SPAN); gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
    };
  };
})();
