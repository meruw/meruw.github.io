/* meruw.dev home page: the bubble that holds another place.
 *
 * The small bubbles around the cat each carry a place. Under the pointer one swells and the place can be seen in
 * it, whole and tiny, as in a glass ball; popped, the place gets out: it wobbles, grows, takes the cat in and fills
 * the page. All of that is one drawing: a ball of soap film with a picture inside, which unbends into the page as
 * the ball grows. magic.js decides where it is and how large, and hands over the picture and the cat.
 *
 * Everything is measured in window heights, y pointing down.
 */
(function () {
  'use strict';
  const BALL = `precision highp float;
    uniform sampler2D place, cat; uniform vec2 size; uniform vec4 ball, mood, skin; uniform vec3 deep, one, two; uniform float T;      // ball: x, y, radius, lens. mood: how much of the place is there, of the cat, of the film, and how it wobbles
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
    vec3 prism(float p) { return .5 + .5 * cos(6.28318 * (p + vec3(0., .33, .67))); }
    vec2 fold(vec2 q, vec2 w) { return w - abs(w - mod(q, 2. * w)); }      // past the border of the page, its mirror image
    vec3 sheen(float p) { return mix(mix(one, two, .5 + .5 * sin(p * 5.)), prism(p), .58); }
    void main() {
      vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size.y, v = p - ball.xy; float asp = size.x / size.y, a = atan(v.y, v.x), d = length(v), w = mood.w;
      float R = ball.z * (1. + w * (.05 * sin(a * 2. + T * 6.) + .03 * sin(a * 3. - T * 7.4 + 1.) + .016 * sin(a * 5. + T * 9.1))), r = d / R, e = d - R, px = 1.1 / size.y, in_ = smoothstep(px, -px, e), small = 1. - smoothstep(.12, .5, R), big = 1. - small; vec2 u = v / R, n = v / max(d, 1e-4);

      // the place: in a small ball all of it can be seen, and it bends toward the edge; then it unbends into the page
      float bend = r * r; vec2 whole = vec2(asp * .5 + clamp(ball.x - asp * .5, -.5, .5) * .35, .5) + u * (.36 + .13 * bend + .1 * bend * bend * bend); vec2 q = mix(p, whole, ball.w) - n * exp(min(e, 0.) / mix(.004, .03, big)) * mix(.012, .035, big) * skin.z;
      float split = (.004 * exp(min(e, 0.) / .02) + .0012 * small) * skin.z; vec2 k = vec2(1. / asp, 1.); q = fold(q, vec2(asp, 1.));
      vec3 c = vec3(texture2D(place, (q + n * split) * k).r, texture2D(place, q * k).g, texture2D(place, (q - n * split) * k).b);
      vec3 mist = deep * (.7 + .5 * u.y) + mix(two, one, .5 + .5 * sin(u.x * 2. + noise(u * 2. + T * .4) * 4.)) * exp(-pow((u.y - .2 + .25 * noise(u * 1.6 - T * .3)) / .34, 2.)) * .42; c = mix(mist, c * mix(1.22, 1., big), mood.x);
      vec4 fur = texture2D(cat, p * k); c = mix(c, fur.rgb + c * (1. - fur.a), mood.y);

      // the film: colours that flow down and gather at the edge, a hard thin rim, the light of two windows
      float flow = noise(u * vec2(1.7, 2.6) + vec2(T * .22, -T * .3)) + .5 * noise(u * 4.1 - T * .25), depth = .5 * u.y + .55 * flow + .06 * T, limb = mix(pow(min(r, 1.), 4.5), exp(min(e, 0.) / .05), big), edge = exp(min(e, 0.) / mix(.0022, .0036, big));
      vec3 film = sheen(depth); c *= 1. - .34 * limb * mood.z; c += film * limb * (.62 + .3 * sin(depth * 19.)) * .8 * mood.z + film * (.05 + .1 * smoothstep(.75, 1.2, flow)) * small * mood.z + mix(film, vec3(1.), .55) * edge * .9 * mood.z;
      float a1 = abs(a + 2.3), a2 = abs(a - .86), lamp_ = smoothstep(.46, .38, a1) * smoothstep(.09, .07, abs(r - .8 + .05 * cos(a1 * 3.))) * smoothstep(.012, .03, abs(a1 - .02)) + .5 * smoothstep(.3, .2, a2) * smoothstep(.045, .025, abs(r - .84)); c += vec3(1., .98, .95) * lamp_ * .72 * (1. - smoothstep(.1, .34, R)) * mood.z;

      // and what it sends out
      float out_ = max(e, 0.); vec3 glow = sheen(a * .16 + T * .1) * (exp(-out_ / mix(.012, .04, big)) * .34 + exp(-out_ / .004) * .3) * (1. - in_) * mood.z * skin.x;
      gl_FragColor = vec4(c * in_ + glow, in_) * skin.y;
    }`;
  let made = null;
  function make() {
    const cv = document.createElement('canvas'); cv.className = 'stage'; cv.setAttribute('aria-hidden', 'true');
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return { ready: () => false, dead: true };
    const late = gl.getExtension('KHR_parallel_shader_compile'), prog = gl.createProgram(), at = {}; let asked = 0, fine = 0, sizes = [0, 0];
    for (const [kind, text] of [[gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }'], [gl.FRAGMENT_SHADER, BALL]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(prog, s); }
    gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const sheets = [0, 1].map(i => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return t; }); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const ready = () => {
      if (fine) return fine > 0 && !gl.isContextLost(); if (late ? !gl.getProgramParameter(prog, late.COMPLETION_STATUS_KHR) : ++asked < 20) return false;
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { fine = -1; if (!gl.isContextLost()) console.error(gl.getProgramInfoLog(prog)); return false; }
      gl.useProgram(prog); for (const n of ['size', 'ball', 'mood', 'skin', 'deep', 'one', 'two', 'T', 'place', 'cat']) at[n] = gl.getUniformLocation(prog, n); gl.uniform1i(at.place, 0); gl.uniform1i(at.cat, 1); fine = 1; return true;
    };
    // n: x, y, r and lens; here, fur, film and wobble; glow, shown and bent (how much it bends what is behind it); deep, one and two; place and cat (canvases, or nothing yet); T
    function draw(n) {
      const k = Math.min(devicePixelRatio || 1, 1.5), W = Math.round(innerWidth * k), H = Math.round(innerHeight * k); if (sizes[0] !== W || sizes[1] !== H) { cv.width = W; cv.height = H; sizes = [W, H]; gl.viewport(0, 0, W, H); }
      if (n.place) { gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, n.place); }
      if (n.cat && n.fur > 0) { gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, n.cat); }
      gl.uniform2f(at.size, W, H); gl.uniform4f(at.ball, n.x, n.y, n.r, n.lens); gl.uniform4f(at.mood, n.here, n.fur, n.film, n.wobble); gl.uniform4f(at.skin, n.glow, n.shown, n.bent, 0); gl.uniform3fv(at.deep, n.deep); gl.uniform3fv(at.one, n.one); gl.uniform3fv(at.two, n.two); gl.uniform1f(at.T, n.T);
      gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const far = n.r * 1.25 + .16, x0 = Math.floor((n.x - far) * H), y0 = Math.floor((1 - n.y - far) * H), s = Math.ceil(far * 2 * H); gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, y0, s, s); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return { canvas: cv, ready, draw };
  }
  window.MERUW = window.MERUW || {}; window.MERUW.bubble = () => made || (made = make());
})();
