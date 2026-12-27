/* meruw.dev home page: smoke like silk, and locks of gold.
 *
 * This one is all about movement, so the movement is real: a small fluid is solved on the graphics card,
 * sixty times a second. A river of air winds across the window and flows around the cat; the pointer stirs
 * it and a touch sends a wave through it. Violet smoke is let into the river in thin sheets, and the fluid
 * does the rest: it folds and stretches them the way it does with ink in water. Over it run locks of
 * golden thread that part and gather again, and a dust of the same gold; both lean with the current.
 *
 * One step: gather the forces, take out what would squeeze the fluid (pressure), let it carry itself and
 * then the smoke. air.js asks for draw() before every frame and reads the smoke and the gold from it.
 */
(function () {
  'use strict';
  const QUAD = 'precision highp float; attribute vec2 a; varying vec2 uv; void main() { uv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
  // where the river runs at t (0 to 1), in window heights, y pointing down; the same line for the air, the threads and the dust
  const RIVER = `uniform float T, asp; uniform vec3 seat;
    vec2 river(float t) {
      // it comes in low, passes under the paws and only climbs once it has left the cat behind, so its face stays clear
      float x = mix(-.14, asp + .14, t) + .05 * sin(t * 6.6 + .9 + T * .08) * min(asp * .75, 1.), foot = min(seat.y + seat.z * 1.42, .93), away = smoothstep(seat.x + seat.z * .75, asp + .16, x);
      return vec2(x, mix(mix(min(1.06, foot + asp * .3), foot, smoothstep(-.14, seat.x, x)), .2, away * away) + (.05 * sin(t * 6.1 + .5 + T * .09) + .02 * sin(t * 12.7 + 2. - T * .15)) * (1. - .4 * away));
    }`;
  const NOISE = `float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y); }`;
  const head = 'precision highp float; varying vec2 uv; ';
  // for every place: how far from the river and on which side, how far along it, and which way it runs
  const GUIDE = head + RIVER + `void main() {
      vec2 p = vec2(uv.x * asp, 1. - uv.y); float best = 9., at = 0.; for (int i = 0; i <= 40; i++) { float t = float(i) / 40.; vec2 d = p - river(t); float l = dot(d, d); if (l < best) { best = l; at = t; } }
      for (int k = 0; k < 3; k++) { float h = .0125 / exp2(float(k)); vec2 a = p - river(at - h), b = p - river(at + h); float la = dot(a, a), lb = dot(b, b); if (la < best) { best = la; at -= h; } else if (lb < best) { best = lb; at += h; } }
      vec2 way = normalize(river(at + .004) - river(at - .004)), d = p - river(at); gl_FragColor = vec4(way.x * d.y - way.y * d.x, at, way);
    }`;
  const CURL = head + 'uniform sampler2D vel; uniform vec2 px; void main() { gl_FragColor = vec4(texture2D(vel, uv + vec2(px.x, 0.)).y - texture2D(vel, uv - vec2(px.x, 0.)).y - texture2D(vel, uv + vec2(0., px.y)).x + texture2D(vel, uv - vec2(0., px.y)).x, 0., 0., 1.); }';
  // velocity is in window heights a second, y pointing up here
  const FORCE = head + RIVER + NOISE + `uniform sampler2D vel, curl, guide; uniform vec2 px, lamp, push; uniform vec3 rings[4]; uniform float dt;
    float swirl(vec2 p) { return noise(p * 2.6 + vec2(T * .06, -T * .05)) + .5 * noise(p * 5.7 - vec2(T * .09, T * .04)) + .28 * noise(p * 11. + T * .13); }
    void main() {
      vec2 v = texture2D(vel, uv).xy, p = vec2(uv.x * asp, 1. - uv.y); vec4 g = texture2D(guide, uv);
      vec2 way = normalize(g.zw + .0001) * vec2(1., -1.); float in_ = exp(-g.x * g.x / .045), quick = .13 + .05 * sin(g.y * 15. - T * .35); v += (way * quick - v) * in_ * 1.5 * dt;
      vec2 e = vec2(.012, 0.); v += vec2(swirl(p + e.yx) - swirl(p - e.yx), swirl(p + e) - swirl(p - e)) * (.3 + 1.1 * in_) * .42 * dt / .024 * .1;
      // eddies are worth keeping: give back what the grid smooths away
      float c = texture2D(curl, uv).x; vec2 n = vec2(abs(texture2D(curl, uv + vec2(0., px.y)).x) - abs(texture2D(curl, uv - vec2(0., px.y)).x), abs(texture2D(curl, uv - vec2(px.x, 0.)).x) - abs(texture2D(curl, uv + vec2(px.x, 0.)).x)); v += n / (length(n) + .0004) * c * 1.1 * dt;
      vec2 b = (p - seat.xy) / seat.z * vec2(1., .86); float r = length(b); v += b / (r + .001) * vec2(1., -1.) * smoothstep(1.15, .75, r) * smoothstep(.1, .7, r) * .5 * dt;      // the cat is in the way
      vec2 l = p - lamp; v += push * exp(-dot(l, l) / .0045); for (int i = 0; i < 4; i++) if (rings[i].z >= 0. && rings[i].z < .9) { vec2 d = p - rings[i].xy; float m = length(d) + .001, f = m - rings[i].z * .55; v += d / m * vec2(1., -1.) * exp(-f * f * 260.) * (1. - rings[i].z / .9) * 2.4 * dt; }
      gl_FragColor = vec4(v * (1. - .25 * dt), 0., 1.);
    }`;
  const SPLIT = head + 'uniform sampler2D vel; uniform vec2 px; void main() { gl_FragColor = vec4(.5 * (texture2D(vel, uv + vec2(px.x, 0.)).x - texture2D(vel, uv - vec2(px.x, 0.)).x + texture2D(vel, uv + vec2(0., px.y)).y - texture2D(vel, uv - vec2(0., px.y)).y), 0., 0., 1.); }';
  const PRESS = head + 'uniform sampler2D prs, div; uniform vec2 px; void main() { gl_FragColor = vec4((texture2D(prs, uv + vec2(px.x, 0.)).x + texture2D(prs, uv - vec2(px.x, 0.)).x + texture2D(prs, uv + vec2(0., px.y)).x + texture2D(prs, uv - vec2(0., px.y)).x - texture2D(div, uv).x) * .25, 0., 0., 1.); }';
  const FREE = head + 'uniform sampler2D prs, vel; uniform vec2 px; void main() { gl_FragColor = vec4(texture2D(vel, uv).xy - .5 * vec2(texture2D(prs, uv + vec2(px.x, 0.)).x - texture2D(prs, uv - vec2(px.x, 0.)).x, texture2D(prs, uv + vec2(0., px.y)).x - texture2D(prs, uv - vec2(0., px.y)).x), 0., 1.); }';
  const CARRY = head + 'uniform sampler2D vel, what; uniform vec2 px; uniform float dt, asp, fade; void main() { gl_FragColor = texture2D(what, uv - texture2D(vel, uv).xy * dt / vec2(asp, 1.)) * fade; }';
  // the smoke: red is violet, green is gold. It is carried without losing its edges: there and back again tells how much was blurred
  const SMOKE = head + NOISE + `uniform sampler2D vel, dye, guide; uniform vec2 px, lamp, push; uniform float dt, asp, T, flow;
    vec4 take(vec2 p) { return texture2D(dye, p); }
    void main() {
      vec2 k = dt / vec2(asp, 1.), back = uv - texture2D(vel, uv - .5 * texture2D(vel, uv).xy * k).xy * k; vec4 c = take(back), lo = min(min(take(back + vec2(px.x, 0.)), take(back - vec2(px.x, 0.))), min(take(back + vec2(0., px.y)), take(back - vec2(0., px.y)))), hi = max(max(take(back + vec2(px.x, 0.)), take(back - vec2(px.x, 0.))), max(take(back + vec2(0., px.y)), take(back - vec2(0., px.y))));
      vec4 near_ = .25 * (take(back + vec2(px.x, 0.)) + take(back - vec2(px.x, 0.)) + take(back + vec2(0., px.y)) + take(back - vec2(0., px.y))); c = clamp(c + (c - near_) * .1, lo, hi); c *= vec4(1. - .24 * dt, 1. - .8 * dt, 1., 1.);
      vec4 g = texture2D(guide, uv); float s = g.x, t = g.y, sheets = 0., gold = 0.;
      for (int j = 0; j < 7; j++) { float n = float(j), c_ = (.045 + .032 * n) * sin(t * (7. + n * 1.3) + n * 2.1 + T * (.21 + .03 * n)) + .012 * sin(t * 31. - T * .6 + n), w = .0045 + .0045 * mod(n, 3.), on = smoothstep(.42, .8, noise(vec2(t * 7. - T * .22 + n * 13., n * 3.7 + T * .05))); sheets += exp(-pow((s - c_) / w, 2.)) * on; if (j < 2) gold += exp(-pow((s - c_ * .6) / .004, 2.)) * on; }
      sheets += .3 * exp(-s * s / .014) * smoothstep(.35, .8, noise(vec2(t * 11. - T * .3, s * 16. + T * .1))); vec2 l = vec2(uv.x * asp, 1. - uv.y) - lamp; float stir = min(length(push) * 5., 1.5) * exp(-dot(l, l) / .0007);
      float edge = smoothstep(0., .02, uv.x) * smoothstep(1., .98, uv.x); c.r += (sheets * 1.7 * (1. - .5 * min(c.r, 1.6)) + stir * 5.) * dt * flow * edge; c.g += (gold * .7 + stir * 9.) * dt * flow * edge; gl_FragColor = c;
    }`;
  // threads: each a ribbon a pixel or two wide. a: along, side, which thread, its chance; three locks of them
  const THREAD_V = 'precision highp float; attribute vec4 a; ' + RIVER + `uniform sampler2D vel; uniform vec2 size; uniform float open; varying vec4 q; varying float lit;
    vec2 lie(float t) {
      float id = a.z, lock = floor(mod(id, 3.)), k = a.w; vec2 c = river(t), way = normalize(river(t + .006) - river(t - .006)), side = vec2(-way.y, way.x);
      // a lock opens and closes along its length; its threads cross one another as they go
      float apart = .004 + (.036 + .026 * lock) * pow(.5 + .5 * sin(t * (6.3 + lock * 1.7) + lock * 2.4 - T * .23), 2.2), loose = step(.86, k) * .085 * (.4 + sin(t * 3.7 + k * 80. + T * .15));
      float off = (lock - 1.) * .035 * sin(t * 4.3 + lock * 2. + T * .17) + apart * (sin(t * (3.1 + 2.3 * k) + id * 2.399 + T * (.13 + .1 * k)) * .8 + .35 * sin(t * 11. * (.6 + k) + id * 5.1 - T * .3)) + loose; c += side * off;
      vec2 at = vec2(c.x / asp, 1. - c.y), e = vec2(.035 / asp, .035), v = .2 * (texture2D(vel, at).xy + texture2D(vel, at + e).xy + texture2D(vel, at - e).xy + texture2D(vel, at + vec2(e.x, -e.y)).xy + texture2D(vel, at - vec2(e.x, -e.y)).xy); return c + clamp((v - vec2(way.x, -way.y) * .16) * vec2(1., -1.) * .16, -.07, .07);
    }
    void main() {
      float k = a.w, from = fract(k * 7.31) * .5 - .06, span = .42 + .7 * fract(k * 3.17), t = from + a.x * span; vec2 p = lie(t), d = normalize(lie(t + .003) - lie(t - .003) + .00001), n = vec2(-d.y, d.x); float w = mix(.32, 1.15, pow(fract(k * 13.7), 5.)) * size.y / 900. + .12;
      p += n * a.y * (w + .8) / size.y; q = vec4(a.x, a.y * (w + .8), w, k); lit = open * smoothstep(0., .18, a.x) * smoothstep(1., .72, a.x); gl_Position = vec4(p.x / asp * 2. - 1., 1. - p.y * 2., 0., 1.);
    }`;
  const THREAD_F = `precision highp float; uniform vec3 ink[6]; uniform float T; varying vec4 q; varying float lit;
    void main() { float k = q.w, body = smoothstep(q.z + .8, q.z - .7, abs(q.y)), run = pow(.5 + .5 * sin(q.x * 9. - T * (.38 + .3 * k) + k * 50.), 6.), glow = .05 + .12 * fract(k * 5.3) + .34 * run * fract(k * 9.7);
      vec3 gold = mix(ink[3], vec3(1., .66, .22), .5), c = mix(gold * vec3(.85, .55, .3), mix(gold, vec3(1., .95, .8), .55 * run), .25 + .75 * run); gl_FragColor = vec4(c * glow * body * lit, 0.); }`;
  const DUST_V = 'precision highp float; attribute vec4 a; ' + RIVER + `uniform sampler2D vel; uniform vec2 size; uniform float open; varying float lit; varying float hue;
    void main() {
      float t = fract(a.x + T * (.006 + .012 * a.w)), s = (a.y - .5) * 2.; s = s * abs(s) * (.1 + .24 * a.z); vec2 way = normalize(river(t + .006) - river(t - .006)), c = river(t) + vec2(-way.y, way.x) * (s + .02 * sin(t * 21. + a.z * 40. + T * .3)); c += .012 * vec2(sin(T * .4 + a.w * 60.), cos(T * .33 + a.y * 70.));
      vec2 v = texture2D(vel, vec2(c.x / asp, 1. - c.y)).xy; c += clamp(v * vec2(1., -1.) * .3, -.14, .14); float big = step(.965, a.w); lit = open * smoothstep(0., .06, t) * smoothstep(1., .94, t) * (.35 + .65 * pow(.5 + .5 * sin(T * (.8 + 2.4 * a.z) + a.w * 90.), 3.)) * (.45 + .75 * a.z + big); hue = a.z;
      gl_Position = vec4(c.x / asp * 2. - 1., 1. - c.y * 2., 0., 1.); gl_PointSize = (1.3 + 1.7 * a.z * a.z + big * 4.5) * size.y / 800.;
    }`;
  const DUST_F = 'precision highp float; uniform vec3 ink[6]; varying float lit, hue; void main() { float r = length(gl_PointCoord - .5) * 2.; vec3 gold = mix(ink[3], vec3(1., .66, .22), .5); gl_FragColor = vec4(mix(gold, vec3(1., .96, .85), hue * .5) * (exp(-r * r * 5.) * smoothstep(1., .7, r)) * lit * 1.25, 0.); }';

  function silk(gl, program) {
    const half = gl.getExtension('OES_texture_half_float'); if (!half || !gl.getExtension('OES_texture_half_float_linear') || !gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) return null; gl.getExtension('EXT_color_buffer_half_float');
    const sheet = (w, h, type) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, type || half.HALF_FLOAT_OES, null); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); return { t, f, w, h, ok }; };
    const drop = o => { if (o) for (const q of o.a ? [o.a, o.b] : [o]) { gl.deleteTexture(q.t); gl.deleteFramebuffer(q.f); } }, pair = (w, h) => ({ a: sheet(w, h), b: sheet(w, h), swap() { const t = this.a; this.a = this.b; this.b = t; } });
    if (!sheet(4, 4).ok) return null; const P = {}; for (const [n, v, f] of [['guide', QUAD, GUIDE], ['curl', QUAD, CURL], ['force', QUAD, FORCE], ['split', QUAD, SPLIT], ['press', QUAD, PRESS], ['free', QUAD, FREE], ['carry', QUAD, CARRY], ['smoke', QUAD, SMOKE], ['thread', THREAD_V, THREAD_F], ['dust', DUST_V, DUST_F]]) if (!(P[n] = program(v, f))) return null;
    const store = (d, kind = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, d, gl.STATIC_DRAW); return b; }, quad = store(new Float32Array([-1, -1, 3, -1, -1, 3]));
    // the threads, ribbon after ribbon
    const MANY = 210, STEPS = 150, v = [], ix = []; for (let i = 0; i < MANY; i++) { const k = (i * .618034 + .11) % 1, base = v.length / 4; for (let j = 0; j <= STEPS; j++) v.push(j / STEPS, -1, i, k, j / STEPS, 1, i, k); for (let j = 0; j < STEPS; j++) { const a = base + j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const threads = store(new Float32Array(v)), order = store(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER), GRAINS = 3400, grains = store(Float32Array.from({ length: GRAINS * 4 }, Math.random));
    let vel, prs, dye, curl, div, guide, gold, shape = 0, last = 0, was = null, flowed = 0, goal = 90;
    function fit(w, h) {
      const asp = w / h; if (Math.abs(asp - shape) > .01) { [vel, prs, dye, curl, div, guide].forEach(drop); shape = asp; const a = Math.round(Math.sqrt(asp) * 128), b = Math.round(128 / Math.sqrt(asp)), c = Math.round(Math.sqrt(asp) * 620), d = Math.round(620 / Math.sqrt(asp)); vel = pair(a, b); prs = pair(a, b); curl = sheet(a, b); div = sheet(a, b); guide = sheet(a * 2, b * 2); dye = pair(c, d); flowed = 0; }
      if (!gold || gold.w !== w || gold.h !== h) { drop(gold); gold = sheet(w, h, gl.UNSIGNED_BYTE); }
    }
    const bind = (u, list) => list.forEach(([n, o], i) => { gl.activeTexture(gl.TEXTURE3 + i); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.uniform1i(u[n], 3 + i); }), common = (u, s) => { if (u.T) gl.uniform1f(u.T, s.T); if (u.asp) gl.uniform1f(u.asp, s.asp); if (u.seat) gl.uniform3f(u.seat, ...s.seat); };
    function pass(name, to, s, list, more) { const p = P[name], u = p.u; gl.useProgram(p.p); gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); common(u, s); if (u.px) gl.uniform2f(u.px, 1 / to.w, 1 / to.h); bind(u, list); if (more) more(u); gl.bindBuffer(gl.ARRAY_BUFFER, quad); const at = gl.getAttribLocation(p.p, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    function step(s, dt, push) {
      gl.disable(gl.BLEND); pass('guide', guide, s, []); pass('curl', curl, s, [['vel', vel.a]]);
      pass('force', vel.b, s, [['vel', vel.a], ['curl', curl], ['guide', guide]], u => { gl.uniform1f(u.dt, dt); gl.uniform2f(u.lamp, s.lamp[0], s.lamp[1]); gl.uniform2f(u.push, push[0], push[1]); gl.uniform3fv(u.rings, s.rings); }); vel.swap();
      pass('split', div, s, [['vel', vel.a]]); for (let i = 0; i < 14; i++) { pass('press', prs.b, s, [['prs', prs.a], ['div', div]]); prs.swap(); } pass('free', vel.b, s, [['prs', prs.a], ['vel', vel.a]]); vel.swap();
      pass('carry', vel.b, s, [['vel', vel.a], ['what', vel.a]], u => { gl.uniform1f(u.dt, dt); gl.uniform1f(u.fade, 1); }); vel.swap();
      pass('smoke', dye.b, s, [['vel', vel.a], ['dye', dye.a], ['guide', guide]], u => { gl.uniform1f(u.dt, dt); gl.uniform1f(u.flow, Math.max(.25, s.open)); gl.uniform2f(u.lamp, s.lamp[0], s.lamp[1]); gl.uniform2f(u.push, push[0], push[1]); }); dye.swap();
    }
    function draw(s) {
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; fit(w, h); const dt = Math.min(Math.max(s.T - last, 0), 1 / 30); last = s.T;
      let push = [0, 0]; if (was && dt) { const x = s.lamp[0] - was[0], y = was[1] - s.lamp[1], l = Math.hypot(x, y), k = l ? Math.min(l, .06) / l * 1.5 : 0; push = [x * k * 6, y * k * 6].map(v => v * .55); } was = [...s.lamp];
      goal = s.still ? 320 : 90; for (let i = 0; i < (s.still ? 20 : 5) && flowed < goal; i++, flowed++) step(Object.assign({}, s, { T: s.T - (goal - flowed) / 40, open: 1 }), 1 / 40, [0, 0]);      // a head start, a few steps at a time
       if (dt) step(s, dt, push);
      // gold goes on a sheet of its own
      gl.bindFramebuffer(gl.FRAMEBUFFER, gold.f); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      for (const [name, buffer, count] of [['thread', threads, 0], ['dust', grains, GRAINS]]) { const p = P[name], u = p.u; gl.useProgram(p.p); common(u, s); bind(u, [['vel', vel.a]]); gl.uniform2f(u.size, w, h); gl.uniform1f(u.open, s.open); gl.uniform3fv(u.ink, s.ink); gl.bindBuffer(gl.ARRAY_BUFFER, buffer); const at = gl.getAttribLocation(p.p, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 0, 0); if (count) gl.drawArrays(gl.POINTS, 0, count); else { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order); gl.drawElements(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0); } }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, gold.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dye.a.t);
    }
    return { draw, awake: () => Object.values(P).map(program.ready).every(Boolean), settled: () => flowed >= goal, plant() { return true; } };
  }
  window.MERUW = window.MERUW || {}; window.MERUW.silk = silk;
})();
