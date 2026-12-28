/* meruw.dev: a pond with blossoms, painted in dots.
 *
 * Blue water under trees: the sky shows in patches between dark branches, rings cross it, and white blossoms float on
 * top. It is painted in a few inks, dot by dot, with a grain of blue noise, so it can thin out into the paper. It opens
 * the about page (about.js lets a ring open it) and stays at its foot, where it grows from below when it comes in sight.
 *
 * MERUW.pond(canvas) answers with { ready, dead, size, deepen, open, touch, draw }. Every dot is a whole number of screen pixels.
 */
(function () {
  'use strict';
  const { min, max, abs, hypot, sin, cos, round, floor, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), UNIT = 430, PETALS = 44, RINGS = 8;
  const DAY = ['#12222f', '#19354d', '#234c71', '#33659a', '#567eb0', '#88a5cf', '#bfcde8', '#eef1fa'], NIGHT = ['#04090f', '#07131f', '#0b1f33', '#11304e', '#1d4670', '#38669b', '#7596c8', '#cbd8f3'];
  const SHADER = `precision highp float;
    uniform vec2 size; uniform float T, dot_, grow, whole, night, deep; uniform vec3 gate; uniform sampler2D grain; uniform vec3 day[8], dusk[8]; uniform vec4 ring[${RINGS}];
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
    // what the water mirrors: how light it is there, from the wood (0) to the open sky (1)
    float mirrored(vec2 q, float up, float side) {
      float open_ = mix(.2, .66, smoothstep(.12, .95, up)) + .36 * smoothstep(.5, 1.05, side) * smoothstep(.45, 1., up) + .1 * smoothstep(.3, 0., up);
      vec2 w = q + .22 * vec2(fbm(q * 1.7 + 3.), fbm(q * 1.7 + 11.)); float gap = fbm(w * vec2(2.7, 3.3)), leaf = fbm(w * vec2(6.5, 8.) + 40.), far_ = fbm(q * 1.05 + 20.);      // patches of sky between the leaves, and where the crowns are thick
      float v = open_ + (smoothstep(.38, .62, gap) - .5) * mix(.36, .4, up) + (smoothstep(.36, .62, leaf) - .5) * .2 * (.45 + .55 * smoothstep(.35, .6, gap)) - .2 * smoothstep(.44, .68, far_) * (1. - .6 * up);
      float bark = 0.; for (int i = 0; i < 2; i++) { float k = float(i), n = q.x * (i < 1 ? 1.15 : 1.9) + k * 5.3 + .1 * sin(q.y * 3.1 + k * 2.) + (i < 1 ? .22 : -.42) * q.y, c = floor(n), h = hash(vec2(c, 7. + k)), x = abs(fract(n) - .3 - .4 * h) / (i < 1 ? .075 + .06 * h : .035 + .03 * h); bark = max(bark, smoothstep(1.3, .2, x) * step(.28, h) * (i < 1 ? 1. : .75)); }      // trunks, and thinner boughs that lean the other way
      return v - bark * .42 * smoothstep(.25, .8, up);
    }
    void main() {
      vec2 g = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), p = (g - .5) * dot_, f = p / (size * dot_); float up = 1. - f.y, bn = texture2D(grain, (floor(g) + .5) / 64.).r;
      vec2 slope = vec2(0.); float crest = 0.;
      // while it opens there is only water inside a circle, and its edge is the first and highest of the rings
      if (gate.z >= 0.) { vec2 w = p - gate.xy; float an = atan(w.y, w.x), e = gate.z - length(w) - .016 * sin(an * 5. + gate.z * 3.) - .01 * sin(an * 9. - gate.z * 5.); if (smoothstep(-.01, .16, e) <= bn * .98 + .01) { gl_FragColor = vec4(0.); return; } slope += w / (length(w) + .001) * cos(e * 46.) * exp(-e * 4.) * .9; crest += exp(-pow((e - .07) / .05, 2.)) * .9 + pow(max(sin(e * 46. - 1.), 0.), 5.) * exp(-e * 4.5) * .6; }
      // the rings, as slopes that bend what is mirrored and catch the light on one side
      for (int i = 0; i < ${RINGS}; i++) {
        vec4 r = ring[i]; if (r.w <= 0.) continue; vec2 v = p - r.xy; v.y *= 1.35; float d = length(v) + .0001, front = r.z * .34, e = d - front; if (e > .2) continue; vec2 n = v / d;
        float pack = r.w * exp(-e * e * (e > 0. ? 190. : 9.)) * smoothstep(0., .12, d) / (1. + front * .8), an = atan(n.y, n.x), wave = e * 82. + sin(an * 3. + r.x * 9.) * .8 + sin(an * 7. + e * 20.) * .3, side_ = smoothstep(.22, .75, noise(vec2(an * 1.3 + r.x * 4., 2.) + 5.)); slope += n * cos(wave) * pack * (.35 + .8 * side_); crest += pow(max(sin(wave), 0.), 7.) * pack * side_ * smoothstep(.3, .7, noise(vec2(an * 6. + e * 14., e * 22. + r.y * 5.))) * 1.5;
      }
      // small wind on the water, finer the farther away
      float fine = mix(16., 40., up); vec2 a = vec2(sin(p.y * fine + 2.6 * noise(p * 5. + T * .22) + T * .7), cos(p.y * fine * .6 + p.x * 5. - T * .5)); slope += a * mix(.1, .3, up) * (.4 + .9 * noise(p * vec2(1.4, 2.2) + T * .05));
      vec2 q = p + slope * vec2(.034, .02) + vec2(T * .004, 0.);
      float v = mirrored(q, clamp(up + slope.y * .03, 0., 1.), f.x);
      v += slope.y * .055 - slope.x * .02 + (noise(vec2(p.x * 9., p.y * 64.) + a) - .5) * .11 * (.4 + up) + crest * .62 - .95 * smoothstep(deep, deep * .25, p.y < size.y * dot_ ? size.y * dot_ - p.y : 0.) * step(.001, deep);      // the grain of the surface, drawn out sideways
      // it comes up from below, dark inks first; the light ones stay paper for a moment, and it thins out towards the top
      float hill = .1 * sin(p.x * 2.3 + 1.) + .16 * (fbm(vec2(p.x * 1.5, 4.)) - .5) + .05 * sin(p.x * 6.1), high = grow * 1.5 - .42, late = smoothstep(.45, .85, v) * .3 + .1 * noise(p * 6.), there = smoothstep(.0, .42, high + hill * (1.2 - grow * .4) - up * mix(1., .98, grow) - late * (1. - smoothstep(.75, 1., grow))), top = smoothstep(1.02, .5, up + hill * .8);
      float ink = mix(min(there, top) , 1., whole); if (ink <= bn * .995 + .002 && ink < .999) { gl_FragColor = vec4(0.); return; }
      float lv = clamp(v, 0., 1.) * 7. + (bn - .5) * 1.5; lv = clamp(floor(lv + .5), 0., 7.); vec3 c = vec3(0.); for (int i = 0; i < 8; i++) if (float(i) == lv) c = mix(day[i], dusk[i], night);
      gl_FragColor = vec4(c, 1.);
    }`;
  // The blossoms and the loose petals, a point of the drawing each; and before them, the shade they throw on the water.
  const PETAL = `attribute vec4 a; uniform vec2 size; uniform float dot_; varying vec4 t; void main() { t = a; vec2 g = a.xy / dot_ / size; gl_Position = vec4(g.x * 2. - 1., 1. - g.y * 2., 0., 1.); gl_PointSize = abs(a.w) < .0005 ? 0. : ceil(abs(a.w) * 3.6 / dot_) + 2.; }`;
  const BLOOM = `precision highp float;
    uniform vec2 size; uniform float dot_, night, shade; uniform sampler2D grain; uniform vec3 dark; varying vec4 t;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    void main() {
      vec2 g = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y), d = (g - .5) * dot_ - t.xy; float s = abs(t.w), bn = texture2D(grain, (floor(g) + .5) / 64.).r;
      if (shade > .5) { vec2 o = vec2(d.x - s * .1, d.y * 1.22 - s * .3) / s; if (smoothstep(1.15, .3, length(o)) * .6 < bn) discard; gl_FragColor = vec4(dark, 1.); return; }
      float odd = fract(t.w * 7919.), white = 0., tint = 0., c = cos(t.z), n = sin(t.z); vec2 e = mat2(c, n, -n, c) * (vec2(d.x, d.y * (1.2 + .3 * odd)) / s);
      if (t.w > 0.) { float r = length(e), an = atan(e.y, e.x) / 1.256637, k = floor(an + .5), m = (an - k) * 1.256637, h = hash(vec2(k + 2., floor(odd * 97.))), len = .74 + .28 * h; m += (h - .5) * .34; vec2 l = vec2(cos(m), sin(m)) * r; float body = length(vec2((l.x - .56 * len) / (.45 * len), l.y / (.235 + .1 * l.x + .05 * h))) + .24 * smoothstep(.12, 0., abs(l.y + .04 * (h - .5))) * smoothstep(.74, 1., l.x / len); white = max(step(body, 1.), step(r, .13)) * (k > 1.5 && odd > .62 ? step(r, .13) : 1.); tint = .2 * smoothstep(.7, 1., body) + .4 * smoothstep(.3, .04, r) + .12 * smoothstep(.06, 0., abs(l.y)) * step(r, .62) + .22 * h * smoothstep(.5, .2, r); }
      else { float body = length(vec2(e.x, e.y / (.68 + .16 * e.x))) + .25 * smoothstep(.2, 0., abs(e.y)) * smoothstep(.6, 1., e.x); white = step(body, .92); tint = .3 * smoothstep(-.1, -.8, e.x) + .15 * smoothstep(.6, .95, body); }
      if (white < .5) discard; float k = tint * 1.7 + (bn - .5) * .9; vec3 ink = k < .45 ? vec3(1.) : k < .95 ? vec3(.87, .87, .955) : vec3(.83, .74, .9); gl_FragColor = vec4(ink * mix(1., .9, night), 1.);
    }`;

  window.MERUW = window.MERUW || {}; window.MERUW.pond = cv => {
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
    const late = gl.getExtension('KHR_parallel_shader_compile'), at = {}, hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); let up = false, dead = false, W = 1, H = 1, dot = 2, wide = 1, tall = 1, full = false, was = 0, deep = 0, gate = null;
    const build = (v, f) => { const q = gl.createProgram(); for (const [kind, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(kind); gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(q, s); } gl.bindAttribLocation(q, 0, 'a'); gl.linkProgram(q); return q; };
    const water = build('attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }', SHADER), bloom = build(PETAL, BLOOM), on = {}, sheet = gl.createBuffer(), points = gl.createBuffer(), all = [water, bloom];
    function ready() {
      if (up || dead) return up; if (late && !all.every(q => gl.getProgramParameter(q, late.COMPLETION_STATUS_KHR))) return false; if (!all.every(q => gl.getProgramParameter(q, gl.LINK_STATUS))) { dead = true; return false; }
      for (const [q, into, names] of [[water, at, ['size', 'T', 'dot_', 'grow', 'whole', 'night', 'deep', 'gate', 'grain', 'day', 'dusk', 'ring']], [bloom, on, ['size', 'dot_', 'night', 'shade', 'grain', 'dark']]]) for (const n of names) into[n] = gl.getUniformLocation(q, n);
      gl.bindBuffer(gl.ARRAY_BUFFER, sheet); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 64, 64, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, window.MERUW.grain); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
      gl.useProgram(water); gl.uniform3fv(at.day, DAY.flatMap(hex)); gl.uniform3fv(at.dusk, NIGHT.flatMap(hex)); return up = true;
    }
    // ---- the blossoms: they drift, turn a little, and a ring lifts them as it goes by ----
    const list = [], rings = [], flat = new Float32Array(PETALS * 4), flatRings = new Float32Array(RINGS * 4); let seed = 11; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    function scatter() {
      list.length = 0; seed = 11; const many = min(PETALS, round(8 + wide * tall * 7.5)), top = full ? .04 : .42;
      for (let i = 0; i < many; i++) { let x, y, tries = 0; do { x = chance() * wide; y = (top + (.97 - (full ? 0 : deep * 1.15) / tall - top) * chance()) * tall; } while (tries++ < 14 && list.some(o => hypot(o.x - x, o.y - y) < .13)); const bloom = i % 7 < 2, near = .8 + .45 * y / tall; list.push({ x, y, a: chance() * 6.28, s: (bloom ? .042 + .018 * chance() : .014 + .009 * chance()) * near * (bloom ? 1 : -1), dx: 0, dy: 0, vx: 0, vy: 0, w: (chance() - .5) * .1, born: .35 + .55 * chance() }); if (bloom && chance() < .4 && list.length < many) { const o = list[list.length - 1]; i++; list.push({ ...o, x: o.x + .05 * near, y: o.y + .05 * near, a: o.a + .9, s: o.s * .92, w: -o.w }); } }
    }
    const pond = {
      get ready() { return ready(); }, get dead() { return dead || gl.isContextLost(); },
      // w and h in page pixels; whole: all water, without the edge
      size(w, h, whole) { const k = devicePixelRatio || 1, c = max(1, round(2 * k)); dot = c / k; W = Math.ceil(w / dot); H = Math.ceil(h / dot); full = whole; wide = w / UNIT; tall = h / UNIT; cv.width = W; cv.height = H; cv.style.width = W * dot + 'px'; cv.style.height = H * dot + 'px'; gl.viewport(0, 0, W, H); scatter(); rings.length = 0; },
      // how high the dark water at the bottom is, where the words of the page lie
      deepen(h) { deep = h / UNIT; },
      // only a circle of it, in page pixels; without a circle, all of it
      open(x, y, r) { gate = x === undefined ? null : [x / UNIT, y / UNIT, r / UNIT]; },
      touch(x, y, force = 1, age = 0) { rings.unshift({ x: x / UNIT, y: y / UNIT, t: age, f: force }); if (rings.length > RINGS) rings.length = RINGS; },
      // t: seconds; grow: 0 bare paper, 1 all of it; night: 0 or 1, or on the way
      draw(t, grow, night) {
        if (!ready() || gl.isContextLost()) return false; const dt = clamp(t - was, 0, .05); was = t;
        for (const r of rings) r.t += dt; for (let i = rings.length; i--;) if (rings[i].t > 9) rings.splice(i, 1);
        list.forEach((o, i) => {
          for (const r of rings) { const dx = o.x + o.dx - r.x, dy = (o.y + o.dy - r.y) * 1.35, d = hypot(dx, dy) + 1e-4, e = d - r.t * .34; if (abs(e) < .09) { const k = r.f * (1 - abs(e) / .09) * dt * .55 / (1 + d); o.vx += dx / d * k; o.vy += dy / d * k; o.w += k * (i % 2 ? 1.4 : -1.4); } }
          const s = abs(o.s), idle = sin(t * .23 + i * 1.7); o.x -= (.0065 + .003 * idle) * dt; o.y += .0024 * cos(t * .19 + i) * dt; o.vx += (-o.dx * .5 - o.vx * 1.1) * dt; o.vy += (-o.dy * .5 - o.vy * 1.1) * dt; o.dx += o.vx * dt; o.dy += o.vy * dt; o.a += (o.w * .5 + .02 * idle) * dt; o.w *= 1 - dt * .25; if (o.x < -.1) o.x = wide + .08; if (o.x > wide + .1) o.x = -.08; o.y = clamp(o.y, full ? 0 : tall * .36, tall * .98 - deep * 1.1);
          const open = (full ? 1 : clamp((grow - o.born) / .14, 0, 1)) * (gate ? clamp((gate[2] - hypot(o.x - gate[0], o.y - gate[1]) - .06) / .12, 0, 1) : 1), pop = open * open * (3 - 2 * open) * (1 + .22 * sin(open * PI)); flat.set([o.x + o.dx, o.y + o.dy + sin(t * .9 + i * 2.1) * .0016, o.a, o.s * pop], i * 4);
        }); flat.fill(0, list.length * 4); flatRings.fill(0); rings.forEach((r, i) => flatRings.set([r.x, r.y, r.t, r.f * clamp(1 - r.t / 9, 0, 1) * min(1, r.t * 5)], i * 4));
        gl.useProgram(water); gl.bindBuffer(gl.ARRAY_BUFFER, sheet); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.uniform2f(at.size, W, H); gl.uniform1f(at.dot_, dot / UNIT); gl.uniform1f(at.T, t); gl.uniform1f(at.grow, grow); gl.uniform1f(at.whole, full ? 1 : 0); gl.uniform1f(at.night, night); gl.uniform1f(at.deep, deep); gl.uniform3fv(at.gate, gate || [0, 0, -1]); gl.uniform4fv(at.ring, flatRings); gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.useProgram(bloom); gl.bindBuffer(gl.ARRAY_BUFFER, points); gl.bufferData(gl.ARRAY_BUFFER, flat, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.uniform2f(on.size, W, H); gl.uniform1f(on.dot_, dot / UNIT); gl.uniform1f(on.night, night); gl.uniform3fv(on.dark, hex((night > .5 ? NIGHT : DAY)[0])); for (const k of [1, 0]) { if (k) { gl.enable(gl.BLEND); gl.blendFunc(gl.DST_ALPHA, gl.ONE_MINUS_DST_ALPHA); } else gl.disable(gl.BLEND); gl.uniform1f(on.shade, k); gl.drawArrays(gl.POINTS, 0, list.length); } return true;      // the shade falls only where there is water
      }
    };
    return pond;
  };
  const GRAIN = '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';
  window.MERUW.grain = Uint8Array.from(atob(GRAIN), c => c.charCodeAt(0));      // the same grain, for voxel.js
})();
