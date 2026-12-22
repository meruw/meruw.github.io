/* meruw.dev home page: a memory card.
 *
 * Every entry in the menu is a save with a 3D icon, and all icons are the same crowd of points
 * drawn as text characters: the nearest point in each character cell picks a glyph by how much
 * light it catches. The light is the pointer, a star the visitor carries around the scene. With
 * nothing selected the crowd is a cat, which watches the star, blinks, likes to be petted, and falls asleep
 * when nothing moves; then night comes and it dreams (dreams.js). One small planet per save
 * circles it. The models come from models.js, and the light around them from air.js.
 * Decoration only: without JavaScript the menu is a plain list of links.
 */
(function () {
  'use strict';
  const COUNT = 27000, STEP = 1 / 60, DOZE = 10, TAU = Math.PI * 2;
  const RAMP = '.:-~=+*o#%@', FACE = '"IBM Plex Mono", ui-monospace, Consolas, monospace';
  const SKIN = 0, HOLE = 1, TINT = 2, EYE = 3, CHEEK = 4;             // how a point is coloured
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { min, max, abs, hypot, sin, cos, random } = Math;
  const clamp = (v, a, b) => max(a, min(b, v));

  // ---- models, sampled off the main thread by models.js ----
  const EX = .31, EY = .37;                       // where the cat's eyes are, as in models.js
  const NAMES = ['cat', 'pencil', 'orb', 'disk', 'branch'], here = document.currentScript.src;
  const blank = { P: new Float32Array(COUNT * 3), N: new Float32Array(COUNT * 3), K: new Uint8Array(COUNT), Q: new Uint8Array(COUNT) };
  const cache = {};
  function gather() {
    const file = new URL('models.js', here).href, got = (n, m) => { cache[n] = m; arrive(n); };
    const alone = () => {                         // no worker: sample here, one model per idle moment
      const s = document.createElement('script'); s.src = file;
      s.onload = () => { const left = NAMES.filter(n => !cache[n]); (function next() { const n = left.shift(); if (n) setTimeout(() => { got(n, window.MERUW.sample(n)); next(); }, 30); })(); };
      document.head.append(s);
    };
    try {
      const w = new Worker(file); let left = NAMES.length;
      w.onmessage = e => { got(e.data.name, e.data.model); if (!--left) w.terminate(); };
      w.onerror = () => { w.terminate(); alone(); };
      NAMES.forEach(n => w.postMessage(n));
    } catch (e) { alone(); }
  }

  // ---- state ----
  const pos = new Float32Array(COUNT * 3), nor = new Float32Array(COUNT * 3), turn = new Float32Array(COUNT);
  const pos0 = new Float32Array(COUNT * 3), nor0 = new Float32Array(COUNT * 3), turn0 = new Float32Array(COUNT), done = new Float32Array(COUNT);
  const seen = new Float32Array(COUNT), seen0 = new Float32Array(COUNT);     // how visible each point is
  // three layers: the sky, the characters (WebGL when there is one), and sparks in front
  const layer = () => { const c = document.createElement('canvas'); c.className = 'stage'; c.setAttribute('aria-hidden', 'true'); return c; };
  const backCv = layer(), glCv = layer(), frontCv = layer();
  const backCtx = backCv.getContext('2d'), frontCtx = frontCv.getContext('2d');
  let ctx = backCtx;
  let gl = glCv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  let W = 0, H = 0, cw = 8, ch = 12, cols = 0, rows = 0, depth, owner, S = 0, cx = 0, cy = 0;
  let name = 'cat', now = blank, before = now, catness = 1, born = -1;       // born: when the cat began to form
  let clock = 0, bank = 0, last = 0, raf = 0, moved = 0;
  let yaw = -.55, spin = 0, changed = 0, moving = false, night = 0, floor = 0, joy = 0, petted = 0, drag = null, lid = 0, blinkAt = 2.5, headYaw = 0, headPitch = 0, col = {};
  const pointer = { x: -1e4, y: -1e4 };
  const star = { x: 0, y: 0 };                    // the light: the pointer, or a star on its orbit
  let sparks = [], waves = [], comet = null, cometAt = 4;

  function show(next) {
    if (next === name) return;
    name = next;
    if (cache[next]) turnInto(cache[next]);
  }
  function turnInto(m) {
    if ((born < 0 || forming()) && !still) return;               // the cat has to exist before it can become something else
    before = now; now = m;
    if (m === cache.cat && !still) {              // it always comes back facing us: the turn left over from the menu goes into the points, which unwind on their way
      const ahead = -.5 + .22 * sin(clock * .35), off = Math.atan2(sin(yaw - ahead), cos(yaw - ahead)), c = cos(off), q = sin(off);
      for (const v of [pos, nor]) for (let j = 0; j < COUNT * 3; j += 3) { const x = v[j], z = v[j + 2]; v[j] = x * c + z * q; v[j + 2] = z * c - x * q; }
      yaw = ahead; spin = headYaw = headPitch = 0;
    }
    pos0.set(pos); nor0.set(nor); turn0.set(turn); seen0.set(seen); done.fill(0);
    changed = clock; moving = true;
    if (still) { settle(); aim(); draw(); }
  }
  function settle() { pos.set(now.P); nor.set(now.N); turn.set(now.Q); done.fill(1); seen.fill(1); moving = false; }
  function arrive(n) {
    if (still) { if (n === name) { turnInto(cache[n]); } }
    else if (n === 'cat') wake();
    else if (n === name) turnInto(cache[n]);
  }
  // The cat forms once the page is in view and its points are here.
  function wake() {
    if (born >= 0 || !started || !cache.cat) return;
    now = before = cache.cat; born = clock; moving = true; turn.set(now.Q); lid = 0; blinkAt = 1e9;
  }

  // Being born: the rings on the water lift off and wind up around the star, which climbs ahead of
  // them. A few points travel, in five clean threads; the rest condense on the surface, faint
  // characters first, as the threads reach their height.
  const RISE = 1.5, WEAVE = 1.7;
  const ease = u => u * u * u * (u * (u * 6 - 15) + 10), soft = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  function weave() {
    const t = clock - born, { P, N } = now;
    for (let i = 0; i < COUNT; i++) {
      if (done[i] === 1) continue;                // landed
      const j = i * 3, rider = i % 11 === 0, chance = (i * .618034) % 1;
      const u = clamp((t - i / COUNT * RISE - chance * .1) / WEAVE, 0, 1), e = u === 1 ? 1 : ease(u);
      if (!u) continue;
      done[i] = e; seen[i] = soft(.74, 1, e);
      if (!seen[i] && !rider) continue;
      const x = P[j], y = P[j + 1], z = P[j + 2], away = 1 - e, own = Math.atan2(z, x), near = away * away * (3 - 2 * away);
      const thread = Math.round(own / TAU * 5) / 5 * TAU, turns = away * 4.2;       // each point joins the closest thread
      const rad0 = hypot(x, z), rad = rad0 + (1.95 + (chance - .5) * .09 - rad0) * near, a = own + (thread + (chance - .5) * .06 - own) * near - turns;
      pos[j] = cos(a) * rad; pos[j + 2] = sin(a) * rad;
      pos[j + 1] = -1.02 + (y + 1.02) * e + .1 * sin(Math.PI * e) * sin(a * 2);
      const c = cos(turns), q = sin(turns);
      nor[j] = N[j] * c + N[j + 2] * q; nor[j + 1] = N[j + 1]; nor[j + 2] = N[j + 2] * c - N[j] * q;
    }
    if (t < RISE + WEAVE + .3) return;
    settle(); blinkAt = clock + 3;                // done: it opens its eyes and a gleam runs through it
    waves.push({ x: cx - S * .2, y: cy - S * .45, t: clock, gleam: true });      // only light: a push here would open a gap in its face
    burst(star.x, star.y, 10, 1.6);
    if (name !== 'cat' && cache[name]) turnInto(cache[name]);
  }
  const forming = () => born >= 0 && clock - born < RISE + WEAVE + .3;

  // The change climbs from the feet up: each point eases from where it was to its match.
  function morph() {
    const span = .95, climb = .5, t = clock - changed, { P, N, Q } = now;
    for (let i = 0; i < COUNT; i++) {
      const e = ease(clamp((t - i / COUNT * climb) / span, 0, 1)), swell = 1 + .07 * sin(Math.PI * e), j = i * 3;
      done[i] = e; seen[i] = seen0[i] + (1 - seen0[i]) * e;
      pos[j] = (pos0[j] + (P[j] - pos0[j]) * e) * swell;
      pos[j + 1] = pos0[j + 1] + (P[j + 1] - pos0[j + 1]) * e;
      pos[j + 2] = (pos0[j + 2] + (P[j + 2] - pos0[j + 2]) * e) * swell;
      for (let k = j; k < j + 3; k++) nor[k] = nor0[k] + (N[k] - nor0[k]) * e;
      turn[i] = turn0[i] + (Q[i] - turn0[i]) * e;
    }
    if (t > span + climb) settle();
  }

  // ---- the place: lit by air.js, in the palette's colours ----
  const theme = window.MERUW.theme, { PLACES, SCENES, air } = window.MERUW.air, forced = new URLSearchParams(location.search).get('scene');
  const place = (PLACES[theme.name] || PLACES['Night kite']).slice(); if (SCENES.includes(forced)) place[0] = forced;
  const skyCv = layer(), sgl = skyCv.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true });
  let shore = 0, su = sgl && air(sgl, innerWidth < 760 ? 3200 : 7000, SCENES.indexOf(place[0])), hues = null, fidelity = 1, spot = [0, 0, 1], dawn = 0;
  const dreams = window.MERUW.dreams; let dreaming = 0;
  const inks = new Float32Array(18), rings = [], ringBuf = new Float32Array(12);
  skyCv.addEventListener('webglcontextlost', () => { su = null; skyCv.remove(); });
  // ---- its colours ----
  const light = c => .2126 * c[0] ** 2.2 + .7152 * c[1] ** 2.2 + .0722 * c[2] ** 2.2;
  const blend = (a, b, p) => a.map((v, i) => v + (b[i] - v) * p);
  // Bring a colour to a given luminance. Going down it gets richer instead of greyer, the way a
  // real sky does; going up it is mixed with white.
  function bring(c, L) {
    const m = max(...c, 1e-4), l0 = light(c);
    if (l0 < L) { let v = c; for (let k = 0; k < 24 && light(v) < L; k++) v = blend(v, [1, 1, 1], .08); return v; }
    const rich = c.map(v => (v / m) ** (1 + .9 * (1 - (L / l0) ** .45)));
    return rich.map(v => min(1, v * (L / light(rich)) ** (1 / 2.2)));
  }
  let ink = null, ringed = null, beatAt = 7;      // the six TINTS now, always drifting to the selected save's
  const PAGES = { cat: 0, pencil: 1, orb: 2, disk: 3, branch: 4 };
  function aim() {
    const page = PAGES[name], want = hues[page], pace = still ? 1 : .035;
    if (!ink) ink = want.map(c => [...c]);
    ink.forEach((c, i) => { for (let k = 0; k < 3; k++) c[k] += (want[i][k] - c[k]) * pace; });
    if (ringed !== name || clock > beatAt) {      // the room answers a change, and breathes on its own
      if (ringed !== null && !forming()) rings.push({ x: cx, y: floor - S * .08, t: clock });
      ringed = name; beatAt = clock + 7 + random() * 4;
    }
    while (rings.length > 4 || rings.length && clock - rings[0].t > 4) rings.shift();
  }
  // The room stays almost dark until the cat is there; then the light spreads from its feet.
  function paintSky() {
    dawn = still ? 1 : born < 0 ? 0 : soft(0, 1, (clock - born - RISE - WEAVE * .55) / 4.6);
    if (!su) return;
    ink.forEach((c, i) => inks.set(c, i * 3));
    for (let i = 0; i < 4; i++) { const q = rings[i]; ringBuf[i * 3] = q ? q.x / H : 0; ringBuf[i * 3 + 1] = q ? q.y / H : 0; ringBuf[i * 3 + 2] = q ? clock - q.t : -1; }
    const asp = W / H, asleep = name === 'cat' && !moving && clock - moved >= DOZE, a = yaw + headYaw;      // its dreams leave from the top of its head
    const n = dreams && (asleep || dreaming > .002) ? dreams.paint(clock, { asleep, asp, hor: min(shore / H, .74), cx: cx / H, cy: cy / H, S: S / H, text, names, most: W < 760 ? 2 : asp < 1.2 ? 3 : 4, roomy: W < 760 ? .62 : 1, from: [(cx + sin(a) * S * .45) / H, (cy - S * .62) / H] }) : 0;
    dreaming += ((asleep ? 1 : 0) - dreaming) * (asleep ? .02 : .025); if (dreams) su.dream(dreams.buf.subarray(0, n * dreams.FIELDS), n, asp);
    su.show({ still, asleep: dreaming, ready: still ? 1 : gathered ? soft(0, 1.6, clock - gathered) : 0, open: soft(0, 1, dawn * 1.15) * (1 - .3 * dreaming), scene: SCENES.indexOf(place[0]), ink: inks, asp: W / H, hor: shore / H, base: (floor + S * .02) / H, broad, seat: [cx / H, cy / H, S / H], wide: W >= 760 ? 1 : 0, spot, text: [text[0], text[1] + (names + .03 - text[1]) * max(dreaming, catness), text[2]], lamp: [star.x / H, star.y / H], rings: ringBuf, T: clock + 40, night, wake: dawn });
  }

  // ---- drawing characters ----
  // Each one is queued as x, y, glyph, colour, opacity, size, then sent in one go. The sheet holds
  // the ramp in white (WebGL tints it) plus a soft dot that gives bright characters their glow.
  const FIELDS = 8, queue = new Float32Array(40000 * FIELDS), DOT = RAMP.length;
  const sheet = document.createElement('canvas'), stx = sheet.getContext('2d');
  let queued = 0, side = 0, scale = 1, prog, uni;
  const put = (x, y, g, tint, a, size, hue = 0, film = 0) => {
    if (queued + FIELDS > queue.length) return;
    queue[queued++] = x; queue[queued++] = y; queue[queued++] = g; queue[queued++] = tint; queue[queued++] = a; queue[queued++] = size; queue[queued++] = hue; queue[queued++] = film;
  };
  const rgb = c => { stx.save(); stx.globalAlpha = 1; stx.fillStyle = c; stx.fillRect(0, 0, 1, 1); const d = stx.getImageData(0, 0, 1, 1).data; stx.clearRect(0, 0, 1, 1); stx.restore(); return [d[0] / 255, d[1] / 255, d[2] / 255]; };

  function initGL() {
    const shader = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, `
      attribute vec3 place; attribute vec3 look; attribute vec2 film; uniform vec2 view; uniform float dpr; varying vec3 v; varying vec2 f;
      void main() { gl_Position = vec4(place.xy / view * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); gl_PointSize = look.z * dpr; v = vec3(place.z, look.xy); f = film; }`));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `
      precision mediump float; uniform sampler2D sheet; uniform float cells; uniform vec3 skin, tint, one, two; varying vec3 v; varying vec2 f;
      void main() {
        float a = texture2D(sheet, vec2((floor(v.x + .5) + gl_PointCoord.x) / cells, gl_PointCoord.y)).a * v.z;
        // the sheen of a soap film: the spectrum, leaning to the two lights of the room
        vec3 s = .5 + .5 * cos(6.28318 * (f.x + vec3(0., .33, .67))), l = mix(one, two, .5 + .5 * cos(6.28318 * f.x * .5)), c = mix(s, l, .58); c = mix(c / max(max(c.r, c.g), c.b), vec3(1.), .12);
        gl_FragColor = vec4(mix(mix(skin, tint, v.y), c, f.y * (1. - v.y)) * a * step(-5., f.x), a);      // below that, plain darkness
      }`));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, queue.byteLength, gl.DYNAMIC_DRAW);
    ['place', 'look', 'film'].forEach((n, i) => { const at = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, i < 2 ? 3 : 2, gl.FLOAT, false, FIELDS * 4, i * 12); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    uni = n => gl.getUniformLocation(prog, n);
  }
  if (gl) initGL();
  glCv.addEventListener('webglcontextlost', () => { gl = null; press(); });

  function press() {                              // redraw the sheet for the current size and font
    scale = min(devicePixelRatio || 1, 2);
    side = Math.ceil(ch * 1.5 * scale);
    sheet.width = side * (RAMP.length + 1); sheet.height = side * 2;
    const skin = rgb(col.skin), tint = rgb(col.tint);
    stx.font = `500 ${ch * 1.02 * scale}px ${FACE}`; stx.textAlign = 'center'; stx.textBaseline = 'middle';
    (gl ? ['#fff'] : [col.skin, col.tint]).forEach((c, row) => {
      stx.fillStyle = c;
      for (let i = 0; i < RAMP.length; i++) stx.fillText(RAMP[i], (i + .5) * side, (row + .5) * side);
    });
    if (!gl) return;
    const x = (DOT + .5) * side, y = side / 2, g = stx.createRadialGradient(x, y, 0, x, y, side / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    stx.fillStyle = g; stx.fillRect(DOT * side, 0, side, side);
    const one = document.createElement('canvas'); one.width = sheet.width; one.height = side; one.getContext('2d').drawImage(sheet, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, one);
    gl.viewport(0, 0, glCv.width, glCv.height);
    gl.uniform2f(uni('view'), W, H); gl.uniform1f(uni('dpr'), scale); gl.uniform1f(uni('cells'), DOT + 1);
    gl.uniform3fv(uni('skin'), skin); gl.uniform3fv(uni('tint'), tint); if (hues) { gl.uniform3fv(uni('one'), hues[0][3]); gl.uniform3fv(uni('two'), hues[0][4]); }
  }

  function flush() {
    if (gl) {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, queue.subarray(0, queued));
      gl.drawArrays(gl.POINTS, 0, queued / FIELDS);
    } else for (let q = 0; q < queued; q += FIELDS) {
      if (queue[q + 2] === DOT) continue;
      const z = queue[q + 5]; ctx.globalAlpha = queue[q + 4];
      ctx.drawImage(sheet, queue[q + 2] * side, queue[q + 3] * side, side, side, queue[q] - z / 2, queue[q + 1] - z / 2, z, z);
    }
    queued = 0;
  }

  // ---- the crowd parts around the pointer ----
  // Every character cell is a small mass on a spring, tied to its neighbours, so a push opens a
  // gap and then travels outward as a ripple.
  let ux, uy, wx, wy;
  function ripple() {
    const R = W < 760 ? 44 : 62, busy = pointer.x > -1e3 && clock - moved < DOZE, press = 1.5 * (petted ? .5 : 1) * (1 - .8 * joy);      // on its head the fur gives way much less
    for (let w = 1; w < rows - 1; w++) for (let c = 1; c < cols - 1; c++) {
      const at = w * cols + c;
      let fx = (ux[at - 1] + ux[at + 1] + ux[at - cols] + ux[at + cols] - 4 * ux[at]) * .09 - ux[at] * .05;
      let fy = (uy[at - 1] + uy[at + 1] + uy[at - cols] + uy[at + cols] - 4 * uy[at]) * .09 - uy[at] * .05;
      const x = (c + .5) * cw, y = (w + .5) * ch;
      if (busy) {
        const dx = x - pointer.x, dy = y - pointer.y, d = hypot(dx, dy) || 1;
        if (d < R) { const f = (1 - d / R) * press / d; fx += dx * f; fy += dy * f; }
      }
      for (const v of waves) {
        if (v.gleam) continue;
        const dx = x - v.x, dy = y - v.y, d = hypot(dx, dy) || 1, e = 1 - abs(d - (clock - v.t) * 560) / 48;
        if (e > 0) { const f = e * .8 * max(0, 1 - (clock - v.t) / 1.4) / d; fx += dx * f; fy += dy * f; }
      }
      wx[at] = (wx[at] + fx) * .86; wy[at] = (wy[at] + fy) * .86;
    }
    for (let at = 0; at < ux.length; at++) { ux[at] += wx[at]; uy[at] += wy[at]; }
  }

  function fit() {
    skyCv.width = Math.ceil(W * fidelity); skyCv.height = Math.ceil(H * fidelity);
  }
  // How far the words really reach, in window heights: beside the heading, beside the menu, and down
  // to where the heading ends. The painting keeps quiet there.
  let woven = false, brewing = null, gathered = 0, planting = 0, planted = false, text = [.5, .5, .15, .4], names = .3, broad = 1.75, far = 2;
  function measure() {
    const box = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }, right = q => max(0, ...[...document.querySelectorAll(q)].map(e => box(e).right));
    names = right('.saves b, footer') / H;      // all there is to read while the cat sleeps
    text = [right('header h1, header p') / H, max(right('.saves b') + 24, right('.saves small') + 24, right('footer')) / H, box(document.querySelector('header')).bottom / H, box(document.querySelector('.saves')).top / H];
  }
  function resize() {
    W = root.clientWidth; H = innerHeight; measure();
    const narrow = W < 760;
    cw = narrow ? 5.5 : 7.5; ch = narrow ? 8 : 11;
    cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
    depth = new Float32Array(cols * rows); owner = new Int32Array(cols * rows);
    [ux, uy, wx, wy] = [0, 0, 0, 0].map(() => new Float32Array(cols * rows));
    S = narrow ? min(W * .33, H * .2) : min(W * .235, H * .34);
    cx = narrow ? W * .5 : W * .68; cy = narrow ? H * .328 : H * .455; floor = cy + S * 1.13; shore = floor - S * .42;
    if (!star.x) { star.x = cx - S * 1.4; star.y = cy - S * .5; }
    const dpr = min(devicePixelRatio || 1, 2);
    for (const c of [backCv, glCv, frontCv]) { c.width = W * dpr; c.height = H * dpr; }
    for (const c of [backCtx, frontCtx]) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle'; }
    const css = getComputedStyle(root);
    col = { skin: css.getPropertyValue('--fg').trim(), tint: css.getPropertyValue('--tint').trim() };
    // where the light over the horizon hangs, clear of the words and of the ears
    const asp = W / H; spot = narrow ? [asp * .87, .36, .07] : asp < 1.4 ? [asp * .93, .36, .1] : [asp * .405, .5, .12]; if (place[0] === 'lake') spot = narrow ? [asp * .84, .1, .075] : asp < 1.4 ? [asp * .41, .2, .11] : [asp * .43, .37, .13];
    // the orbits and the disc of dust stop short of the menu
    const room = min(cx, W - cx) / S; broad = clamp((cx - (narrow ? 0 : text[1] * H)) / S * .94, 1.2, 1.75); far = narrow ? room * .93 : clamp((cx - text[1] * H) / S * .95, 1.3, 2.05);
    // The place's own colour, then the palette's other stops for the four saves.
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), dusk = theme.dark ? .5 : 1, vivid = c => max(...c) - min(...c);
    const apart = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), base = hex(place[1]), one = hex(place[2]), two = hex(place[3]), tones = [base];
    for (const c of theme.stops.map(hex).sort((a, b) => vivid(b) - vivid(a))) if (tones.every(t => apart(bring(t, .05), bring(c, .05)) > .09)) tones.push(blend(c, base, .35));
    hues = [0, 1, 2, 3, 4].map(i => {
      const t = tones[i % tones.length], a = i % 2 ? two : one, b = i % 2 ? one : two, mid = bring(t, .042 * dusk);
      root.style.setProperty('--c' + i, `rgb(${mid.map(q => Math.round(q * 255))})`);
      if (!i) window.MERUW.room = `rgb(${bring(t, .011 * dusk).map(q => Math.round(q * 255))})`;      // the intro's iris closes on this colour
      return [bring(t, .011 * dusk), mid, bring(blend(t, b, .5), .135 * dusk), a, b, bring(t, .0035)];
    });
    ink = null; aim();
    window.MERUW.lights = [hues[0][0], hues[0][4], hues[0][3], hues[0][2]].map(c => `rgb(${c.map(v => Math.round(v * 255))})`);      // for the way out, dither.js
    press(); jewels();
    fit();
    clearTimeout(planting); if (planted) planting = setTimeout(() => plant(base, one, two), 200); else { planted = true; plant(base, one, two); }      // while the window is being dragged the old sheet just stretches
  }

  // what is painted or grown once: the sheet and the flowers
    function plant(base, one, two) {
    const narrow = W < 760;
    if (su) {
       const k = min(2048 / W, devicePixelRatio || 1, 1.5); const bed = place[0] !== 'garden' ? null : window.MERUW.garden(Math.round(W * k), Math.round(H * k), { room: base, one, two, cx: cx * k, cy: cy * k, S: S * k, left: narrow ? 0 : text[1] * H * k }), skies = window.MERUW.skies;
      const paint = skies && skies[place[0]]; if (brewing) { brewing(); brewing = null; }
      if (place[0] === 'cosmos' && window.MERUW.clouds) {      // the clouds take a moment to pile up; they come in when they are ready
        const q = min(1, 1400 / max(W, H)) * min(1.2, k), w = Math.round(W * q), h = Math.round(H * q); if (!gathered) su.hang(null);
        brewing = window.MERUW.clouds({ W: w, H: h, X: (cx - S * 1.02) * q, Y: shore * q - h * .06, room: base, one, two }, img => { brewing = null; if (su) { su.hang(img); gathered = gathered || clock + .001; if (still) draw(); } });
      } else su.hang(paint ? paint(Math.round(W * k), Math.round(H * k), { room: base, one, two, line: shore * k, cx: cx * k, S: S * k }) : bed);
      const F = window.MERUW.flora, plan = F && F.PLANTS[place[0]]; if (plan) { const b = F.seedbed(4 + SCENES.indexOf(place[0])); plan(b, { asp: W / H, cx: cx / H, cy: cy / H, S: S / H, foot: floor / H, hor: shore / H, names, head: [text[0], text[2]], slim: narrow, spots: bed && bed.spots }); su.plant(b); } else if (place[0] === 'silk') { if (!woven) woven = su.weave(); } else su.plant(null);
    }
  }

  function step() {
    clock += STEP;
    if (moving) { if (forming() || !changed) weave(); else morph(); }
    catness += ((name === 'cat' ? 1 : 0) - catness) * .06;
    const sways = name === 'cat' || name === 'disk';   // the disk is flat: never show it edge-on for long
    if (drag == null) { spin += ((sways ? 0 : .012) - spin) * .04; yaw += spin; }
    if (sways && drag == null) {                // settle back to a three-quarter view
      const want = name === 'cat' ? -.5 + .22 * sin(clock * .35) : .65 * sin(clock * .7);
      yaw = Math.atan2(sin(yaw), cos(yaw)); yaw += (want - yaw) * .025;
    }
    const awake = clock - moved < DOZE, seen = awake && pointer.x > -1e3;
    const toYaw = (seen ? clamp((pointer.x - cx) / (W * .5), -1, 1) * .5 : awake ? -.15 : -.06) - yaw;   // where the face ends up, whatever the body does
    const toPitch = seen ? clamp((pointer.y - cy) / (H * .6), -1, 1) * .4 : awake ? 0 : .17;
    headYaw += ((name === 'cat' ? clamp(toYaw, -.9, .9) : 0) - headYaw) * .07; headPitch += (toPitch - headPitch) * .06;
    if (clock > blinkAt + .14) blinkAt = clock + 2.5 + random() * 4;
    const open = awake && !moving && born >= 0 && !(clock > blinkAt) || changed && moving ? 1 : 0;
    lid += (open - lid) * (clock - born < RISE + WEAVE + 1.2 ? .09 : awake ? .5 : .06);
    night += ((awake || name !== 'cat' ? 0 : 1) - night) * (awake ? .06 : .012);

    // with no pointer around, the light is carried by a star circling the cat
    const free = pointer.x < -1e3 || !awake, a = clock * .5 + 2.6;
    const lx = free ? cx + cos(a) * S * 1.5 : pointer.x, ly = free ? cy - S * .35 + sin(a) * S * .55 : pointer.y;
    if (forming()) {                              // while the cat forms the star climbs around it, spinning the thread
      const u = clamp((clock - born) / (RISE + WEAVE), 0, 1), e = u * u * (3 - 2 * u), b = e * TAU * 2.2 + 2.4, r = S * (2 - 1.05 * e);
      const tx = cx + cos(b) * r, ty = floor - S * .1 + sin(b) * r * .2 - e * S * 2.15;
      star.x += (tx - star.x) * .2; star.y += (ty - star.y) * .2;
      if (random() < .7) sparks.push({ x: star.x, y: star.y, vx: random() * .8 - .4, vy: random() * .5, r: 2 + random() * 4, t: 0, life: .5 + random() * .8 });
    } else { star.x += (lx - star.x) * (free ? .05 : .28); star.y += (ly - star.y) * (free ? .05 : .28); }
    for (const p of sparks) { p.t += STEP; p.x += p.vx; p.y += p.vy; p.vx *= .97; p.vy = p.vy * .97 + .008; }
    sparks = sparks.filter(p => p.t < p.life);
    waves = waves.filter(w => clock - w.t < 1.6);
    if (comet && clock - comet.t > 1.1) comet = null;
    if (clock > cometAt) { cometAt = clock + 7 + random() * 9; comet = { t: clock, x: W * (.2 + random() * .7), y: H * random() * .15, dx: -W * (.12 + random() * .15), dy: H * (.14 + random() * .12) }; }
    aim();
    ripple();
    // a pointer resting on the head is a caress: the cat shuts its eyes, blushes and purrs
    const onHead = name === 'cat' && awake && hypot(pointer.x - cx + S * .25, (pointer.y - cy + S * .5) * 1.15) < S * .72;
    petted = onHead ? petted + STEP : 0;
    joy += ((petted > .35 ? 1 : 0) - joy) * .12;
  }

  function burst(x, y, n, v) {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + random() * .3, q = v * (.4 + random() * .8);
      sparks.push({ x, y, vx: cos(a) * q, vy: sin(a) * q, r: 3 + random() * 5, t: 0, life: .7 + random() * .7 });
    }
  }
  function sparkle(x, y, r) {                     // the intro's soft four-point star
    ctx.beginPath(); ctx.moveTo(x + r, y);
    for (let i = 1; i <= 4; i++) ctx.quadraticCurveTo(x, y, x + cos(i * TAU / 4) * r, y + sin(i * TAU / 4) * r);
    ctx.fill();
  }
  function halo(x, y, r, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col.skin); g.addColorStop(.12, `color-mix(in srgb, ${col.skin} 45%, transparent)`);
    g.addColorStop(.45, `color-mix(in srgb, ${col.skin} 12%, transparent)`); g.addColorStop(1, 'transparent');
    ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // ---- glass: the planets, the star and the glints, drawn once per palette and then stamped ----
  const prism = p => { const l = hues[0][3 + (Math.floor(p * 2) & 1)], s = [0, .33, .67].map(q => .5 + .5 * cos(TAU * (p + q))), m = s.map((v, i) => v * .55 + l[i] * .45), k = max(...m); return m.map(v => Math.round(v / k * 255)); };
  const stamp = (n, paint) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.translate(n / 2, n / 2); paint(x, n / 2); return c; };
  const disc = (x, r, stops, dx = 0, dy = 0, r0 = 0) => { const g = x.createRadialGradient(dx, dy, r0, dx, dy, r); stops.forEach(([p, c]) => g.addColorStop(p, c)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 200, 0, TAU); x.fill(); };
  let flare = null, beads = [];
  function jewels() {
    flare = stamp(256, (x, R) => {
      disc(x, R * .5, [[0, 'rgba(255,255,255,.95)'], [.07, 'rgba(255,255,255,.5)'], [.3, `rgba(${prism(.6)},.12)`], [1, 'rgba(255,255,255,0)']]);
      x.globalCompositeOperation = 'lighter';
      for (const [a, l, w] of [[-.32, 1, 2.2], [-.32 + Math.PI / 2, .72, 2], [.5, .3, 1.3], [.5 + Math.PI / 2, .3, 1.3]]) for (const s of [0, Math.PI]) {
        x.save(); x.rotate(a + s); const g = x.createLinearGradient(0, 0, R * l, 0); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.25, `rgba(${prism(.05)},.45)`); g.addColorStop(.6, `rgba(${prism(.55)},.14)`); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.beginPath(); x.moveTo(0, -w); x.quadraticCurveTo(R * l * .2, -w * .3, R * l, 0); x.quadraticCurveTo(R * l * .2, w * .3, 0, w); x.fill(); x.restore();
      }
    });
    beads = [0, .27, .52, .78, .1].map(p => stamp(128, (x, R) => {
      const r = R * .62; x.save(); x.beginPath(); x.arc(0, 0, r, 0, TAU); x.clip();
      x.fillStyle = `rgba(${hues[0][1].map(v => Math.round(v * 255))},.72)`; x.fillRect(-R, -R, R * 2, R * 2);
      for (let i = 0; i < 3; i++) { const a = TAU * (p + i / 3) + .6, c = prism(p + i * .29); disc(x, r * 1.25, [[0, `rgba(${c},.95)`], [.45, `rgba(${c},.4)`], [1, `rgba(${c},0)`]], cos(a) * r * .85, sin(a) * r * .85); }
      disc(x, r, [[0, 'rgba(0,0,0,0)'], [.8, 'rgba(255,255,255,0)'], [.95, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,.95)']]);
      disc(x, r * .55, [[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']], -r * .34, -r * .4);
      x.restore(); x.globalCompositeOperation = 'destination-over'; const c = prism(p + .1); disc(x, R, [[0, `rgba(${c},.55)`], [.6, `rgba(${c},.3)`], [1, `rgba(${c},0)`]]);
    }));
  }
  const press2 = (img, x, y, r, a) => { ctx.globalAlpha = a; ctx.drawImage(img, x - r, y - r, r * 2, r * 2); };
  // One planet per save, on leaning orbits around the cat. The one that belongs to the selected save lights up.
  const ORBITS = [['pencil', .7, .05, .036, .4], ['orb', .82, .17, .055, 2.7], ['disk', .92, -.05, .043, 4.4], ['branch', 1, .1, .034, 5.7]], up = [0, 0, 0, 0];
  function orrery(front) {
    if (dawn < .02) return;
    const lean = -.16, cl = cos(lean), sl = sin(lean), oy = cy + S * .56;
    ORBITS.forEach(([save, reach, flat, size, from], i) => {
      const R = S * far * reach, q = .2 + flat, a = from + clock * .11 / reach ** 1.5, spotAt = a => { const x = cos(a) * R, y = sin(a) * R * q; return [cx + x * cl - y * sl, oy + x * sl + y * cl]; };
      if (!front) up[i] += ((name === save ? 1 : 0) - up[i]) * .08;
      const c = prism(i * .27), g = ctx.createLinearGradient(cx - R, 0, cx + R, 0); [[0, .8], [.3, .08], [.62, .3], [1, .75]].forEach(([p, o], k) => g.addColorStop(p, `rgba(${k % 2 ? prism(i * .27 + .4) : c},${o})`));
      ctx.globalAlpha = dawn * (.3 + .5 * up[i]); ctx.strokeStyle = g; ctx.lineWidth = .8; ctx.beginPath(); ctx.ellipse(cx, oy, R, R * q, lean, front ? 0 : Math.PI, front ? Math.PI : TAU); ctx.stroke();
      if (sin(a) > 0 !== front) return;
      const [x, y] = spotAt(a), r = S * size * (1 + .16 * sin(a)) * (1 + .5 * up[i]) * soft(0, 1, dawn * 2 - i * .25), o = front ? 1 : .8;
      if (save === 'disk') { ctx.strokeStyle = `rgba(${c},.85)`; ctx.lineWidth = r * .22; ctx.globalAlpha = o * .55; ctx.beginPath(); ctx.ellipse(x, y, r * 2, r * .5, -.35, Math.PI, TAU); ctx.stroke(); }
      press2(beads[i], x, y, r / .62, o);
      if (save === 'disk') { ctx.globalAlpha = o * .9; ctx.beginPath(); ctx.ellipse(x, y, r * 2, r * .5, -.35, 0, Math.PI); ctx.stroke(); }
      if (save === 'branch') press2(beads[4], x + cos(clock * .9) * r * 2, y + sin(clock * .9) * r * .7, r * .55, o);
      ctx.globalCompositeOperation = 'lighter'; press2(flare, x - r * .3, y - r * .35, r * (1.7 + 4 * up[i]), o * (.4 + .3 * sin(clock * .8 + i * 2) + .5 * up[i])); ctx.globalCompositeOperation = 'source-over';
    });
  }
  // the tips of whatever stands there catch the light now and then
  const tips = new Map();
  function tipsOf(m) {
    if (!tips.has(m)) { const best = [[-9, 0], [-9, 0], [-9, 0]]; for (let i = 0; i < COUNT; i++) { const x = m.P[i * 3], y = m.P[i * 3 + 1]; [y - x * .7, y + x * .7, x - y * .3].forEach((v, k) => { if (v > best[k][0]) best[k] = [v, i]; }); } tips.set(m, best.map(b => b[1])); }
    return tips.get(m);
  }
  const lights = [];

  function heavens() {
    if (night > .01 && !su) { ctx.globalAlpha = .55 * night; ctx.fillStyle = '#04050d'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = col.skin;
    ctx.globalCompositeOperation = 'lighter';
    halo(star.x, star.y, S * .8, .07);
    if (comet) {                                  // now and then something falls from the sky
      const u = (clock - comet.t) / 1.1, x = comet.x + comet.dx * u, y = comet.y + comet.dy * u;
      const g = ctx.createLinearGradient(x, y, x - comet.dx * .3, y - comet.dy * .3);
      g.addColorStop(0, col.skin); g.addColorStop(1, 'transparent');
      ctx.globalAlpha = sin(Math.PI * clamp(u, 0, 1)) * .8; ctx.strokeStyle = g; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - comet.dx * .3, y - comet.dy * .3); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    orrery(false);
  }

  // A shut eye is a clean row of missing characters: it hangs like a hammock when the cat sleeps or blinks and
  // arches when it is happy. The ends are tied to the model.
  let hung = null;
  function hammocks(happy) {
    if (!hung) {
      const { P } = cache.cat, on = (x, y) => { let z = 0, d = 9; for (let j = 0; j < COUNT * 3; j += 3) { if (P[j + 2] < .55) continue; const e = hypot(P[j] - x, P[j + 1] - y); if (e < d) { d = e; z = P[j + 2]; } } return [x, y, z]; };
      hung = [-1, 1].map(s => [on(s * .33 - .125, .33), on(s * .33 + .125, .33)]);
    }
    const hs = sin(headYaw), hc = cos(headYaw), ps = sin(headPitch), pc = cos(headPitch), sy = sin(yaw), cyw = cos(yaw), sp = sin(.2), cp = cos(.2), cells = new Set();
    const at = ([x, y, z]) => { let t; y -= .1; z -= .3; t = y * pc - z * ps; z = y * ps + z * pc; y = t + .1; t = x * hc + z * hs; z = z * hc - x * hs + .3; x = t; t = x * cyw + z * sy; z = z * cyw - x * sy; x = t; t = y * cp - z * sp; z = y * sp + z * cp; const f = 5 / (5 - z) * S; return [(cx + x * f) / cw, (cy - t * f) / ch]; };
    for (const ends of hung) {
      const [a, b] = ends.map(at), n = Math.round(b[0] - a[0]), c0 = Math.round((a[0] + b[0] - n) / 2), sag = n > 7 ? 2 : n > 4 ? 1 : 0, y = Math.floor((a[1] + b[1]) / 2 - (happy ? -.5 : .5) * (sag - 1)), mid = (n - 1) / 2;
      for (let i = 0; i < n; i++) { const t = (i - mid) / (mid || 1), row = y + (happy ? -1 : 1) * Math.round(sag * (1 - t * t)); cells.add(row * cols + c0 + i); if (n > 4) cells.add((row + (happy ? -1 : 1)) * cols + c0 + i); }      // two rows thick, to be seen from afar
    }
    return cells;
  }

  const lum = new Float32Array(COUNT), hue = new Float32Array(COUNT), film = new Float32Array(COUNT);
  function draw() {
    paintSky();
    ctx = backCtx; ctx.clearRect(0, 0, W, H);
    heavens();
    ctx = frontCtx; ctx.clearRect(0, 0, W, H);
    depth.fill(-9); owner.fill(-1);
    const sy = sin(yaw), cyw = cos(yaw), pitch = .2, sp = sin(pitch), cp = cos(pitch);
    const hs = sin(headYaw), hc = cos(headYaw), ps = sin(headPitch), pc = cos(headPitch);
    const LX = (star.x - cx) / S, LY = (cy - star.y) / S, LZ = 1.35, dim = 1 - night * .4, purr = joy * sin(clock * 70) * .7;
    const weaving = forming(), marks = born >= 0 && !moving ? tipsOf(now) : []; lights.length = 0;
    const thing = 1 - catness, breath = 1 + .014 * sin(clock * 1.8) * catness;
    for (let i = 0; i < COUNT; i++) {
      const thread = weaving && i % 11 === 0 && done[i] > .002 && done[i] < .94;
      if (seen[i] < .02 && !thread) continue;
      const j = i * 3, fresh = weaving && done[i] < .8;
      let x = pos[j], y = pos[j + 1], z = pos[j + 2], nx = nor[j], ny = nor[j + 1], nz = nor[j + 2], t;
      const q = turn[i];
      if (q > 0) {                                 // the head turns on its own, around the neck
        const oy = .1, oz = .3, x0 = x, y0 = y, z0 = z, a0 = nx, b0 = ny, c0 = nz;
        y -= oy; z -= oz;
        t = y * pc - z * ps; z = y * ps + z * pc; y = t;
        t = x * hc + z * hs; z = -x * hs + z * hc; x = t;
        y += oy; z += oz;
        t = ny * pc - nz * ps; nz = ny * ps + nz * pc; ny = t;
        t = nx * hc + nz * hs; nz = -nx * hs + nz * hc; nx = t;
        if (q < 1) { x = x0 + (x - x0) * q; y = y0 + (y - y0) * q; z = z0 + (z - z0) * q; nx = a0 + (nx - a0) * q; ny = b0 + (ny - b0) * q; nz = c0 + (nz - c0) * q; }
      } else y = -.9 + (y + .9) * breath;
      t = x * cyw + z * sy; z = -x * sy + z * cyw; x = t;
      t = y * cp - z * sp; z = y * sp + z * cp; y = t;
      t = nx * cyw + nz * sy; nz = -nx * sy + nz * cyw; nx = t;
      t = ny * cp - nz * sp; nz = ny * sp + nz * cp; ny = t;
      if (nz < -.05 && !fresh) continue;
      const f = 5 / (5 - z) * S;
      const px = cx + x * f + purr, py = cy - y * f;
      if (thread) {                                // travelling points glide freely instead of snapping to the grid
        const e = done[i], a = soft(0, .1, e) * (1 - soft(.62, .94, e)) * (z < -.4 ? .4 : .9);
        put(px, py, 2 + (i % 5) + (e > .4 ? 1 : 0), 0, a, ch * 1.35);
        if (i % 77 === 0) put(px, py, DOT, 0, a * .1, ch * 6);
        if (seen[i] < .02) continue;
      }
      let lit = 0;
      for (const v of waves) { const e = 1 - abs(hypot(px - v.x, py - v.y) - (clock - v.t) * 560) / 60; if (e > 0) lit += e * .45; }
      if (marks.includes(i)) lights.push([px, py, z]);
      const c = Math.floor(px / cw), w = Math.floor(py / ch);
      if (c < 0 || w < 0 || c >= cols || w >= rows) continue;
      const at = w * cols + c;
      // once a point has settled it also covers the closer neighbouring cell, so surfaces have no pores
      if (!fresh) {
        const c2 = c + (px / cw - c > .5 ? 1 : -1), at2 = w * cols + c2;
        if (c2 >= 0 && c2 < cols && z - .06 > depth[at2]) { depth[at2] = z - .06; owner[at2] = i; }
      }
      if (z > depth[at]) { depth[at] = z; owner[at] = i; }
      const lx = LX - x, ly = LY - y, lz = LZ - z, ld = lx * lx + ly * ly + lz * lz;
      const len = moving ? hypot(nx, ny, nz) || 1 : 1; nx /= len; ny /= len; nz /= len;
      // a soft lamp that is always on keeps every face readable; the star adds the drama
      // glass: the rim gathers light, and the further a surface turns away the more colour it shows
      const rim = 1 - clamp(nz, 0, 1), curl = rim * rim;
      hue[i] = nz * .9 + ny * .45 + nx * .25 - y * .3 + x * .22 * thing + clock * .035; film[i] = clamp(.1 + 1.05 * curl + .3 * rim + .34 * thing, 0, .92);
      lum[i] = clamp((.21 + .2 * thing + .3 * curl * rim + (.1 + .22 * night) * q + .5 * max(0, nx * -.42 + ny * .38 + nz * .82) + .75 * max(0, (nx * lx + ny * ly + nz * lz) / Math.sqrt(ld)) / (1 + ld * .22)) * dim + lit + (moving ? .4 * sin(Math.PI * done[i]) : 0), 0, 1);
    }
    // close pinholes: an empty cell with filled neighbours on both sides borrows one of them
    for (let at = cols * 2; at < owner.length - cols * 2; at++) {
      if (owner[at] !== -1) continue;
      const l = owner[at - 1], q = owner[at + 1], u = owner[at - cols], d = owner[at + cols];
      if (l >= 0 && q >= 0) owner[at] = -2 - l; else if (u >= 0 && d >= 0) owner[at] = -2 - u;
      else if (u >= 0 && owner[at + cols * 2] >= 0) owner[at] = -2 - u; else if (d >= 0 && owner[at - cols * 2] >= 0) owner[at] = -2 - d; else if (l >= 0 && owner[at + 2] >= 0) owner[at] = -2 - l; else if (q >= 0 && owner[at - 2] >= 0) owner[at] = -2 - q;      // and so does a gap of two
    }
    for (let at = 0; at < owner.length; at++) if (owner[at] < -1) owner[at] = -2 - owner[at];
    const water = Math.round(floor / ch), lids = name === 'cat' && !moving && born >= 0 && (joy > .5 || lid < .35) ? hammocks(joy > .5) : null;
    // the gaps of its eyes are filled with dark, first of all, so they stay eyes whatever shines behind the cat
    let hollow = queued; const dark = at => { if (hollow < queued0) { queue[hollow] = (at % cols + .5) * cw + ux[at]; queue[hollow + 1] = (Math.floor(at / cols) + .5) * ch + uy[at]; queue[hollow + 4] = .62 * seen[owner[at]]; hollow += FIELDS; } };
    if (gl && catness > .5) for (let i = 0; i < 220; i++) put(0, 0, DOT, 0, 0, ch * 3.1, -9, 0); const queued0 = queued;
    const gx = clamp(LX * .03, -.035, .035), gy = clamp(LY * .02 + .055, .03, .075);      // the star's glint in its eyes
    {
      for (let at = 0; at < owner.length; at++) {
        const i = owner[at];
        if (i < 0) continue; if (lids && lids.has(at)) { dark(at); continue; }
        const m = done[i] > .5 ? now : before, P = m.P;       // colours and eyes change hands halfway
        let k = m.K[i], l = lum[i]; if (night > .01 && m.Q[i] > .5) l = max(l, (l * .45 + .36) * night);
        if (k === CHEEK) { k = joy > .5 ? TINT : SKIN; if (k === TINT) l = max(l, .7); }
        if (k === EYE) {                          // round and dark with a glint; shut, a small curve
          const side = P[i * 3] < 0 ? -1 : 1, ex = P[i * 3] - side * EX, ey = P[i * 3 + 1] - EY;
          if (lids) k = SKIN;
          else if (abs(ey) > .135 * lid) k = SKIN;
          else if (hypot(ex - gx + .02, ey - gy) < .04) { k = SKIN; l = 1; film[i] = 0; }
          else k = HOLE;
        }
        if (k === HOLE) { dark(at); continue; }
        const tint = k === TINT ? 1 : 0, a = seen[i];
        if (a < 1) l *= .25 + .75 * a;            // characters grow in: a dot, a dash, a full letter
        const c = at % cols, w = Math.floor(at / cols), g = min(RAMP.length - 1, Math.floor(l * RAMP.length));
        if (l > .5 && (c + w) % 2) put((c + .5) * cw + ux[at], (w + .5) * ch + uy[at], DOT, tint, (l - .4) * .13 * a, ch * 6.5, hue[i], min(1, film[i] + .35));
        put((c + .5) * cw + ux[at], (w + .5) * ch + uy[at], g, tint, (.4 + .6 * l) * a, ch * 1.5, hue[i], film[i]);
        const up = (water - w) * ch;              // the same characters again, upside down in the water
        if (up > -ch * 3 && up < S * 1.5 && a > .5) {
          const down = up * .5, f = 1 - max(0, up) / (S * 1.5);
          if ((water - w) % 2 === 0) put((c + .5) * cw + sin(down * .16 - clock * 2.2) * (1 + down * .06), floor + down + ch, g, tint, (.12 + .4 * l) * f * f * .75 * a, ch * 1.5, hue[i] + .15, min(1, film[i] + .3));
        }
      }
    }
    flush();
    orrery(true);
    ctx.globalCompositeOperation = 'lighter';
    lights.forEach(([x, y], i) => { const glow = max(0, sin(clock * .55 + i * 2.1)) ** 3 * dim * soft(0, .5, dawn); if (glow > .02) press2(flare, x, y, S * (.16 + .2 * glow), glow * .8); });
    ctx.globalCompositeOperation = 'source-over';
    const nap = clock - moved - DOZE - 1;
    if (name === 'cat' && nap > 0 && !still) {
      ctx.fillStyle = col.skin;
      for (let i = 0; i < 3; i++) {
        const v = nap / 4.5 - i / 3; if (v < 0) continue;
        const u = v % 1;
        ctx.globalAlpha = sin(Math.PI * u) * .9;
        ctx.font = `${13 + u * 16}px "DotGothic16", monospace`;
        ctx.fillText('z', cx - S * (.35 + u * .55) + sin(u * 6) * 6, cy - S * (.95 + u * .25));
      }
    }
    ctx.fillStyle = col.skin;
    for (const p of sparks) { const u = p.t / p.life; ctx.globalAlpha = (1 - u) * .95; sparkle(p.x, p.y, p.r * (1 - u * .6)); }
    if (pointer.x < -1e3 || clock - moved > DOZE || forming()) { press2(beads[1], star.x, star.y, 15, 1); ctx.globalCompositeOperation = 'lighter'; press2(flare, star.x - 3, star.y - 3, 46 + 5 * sin(clock * 2.3), 1); ctx.globalCompositeOperation = 'source-over'; }
    ctx.globalAlpha = 1;
  }

  function frame(t) {
    bank = min(.1, bank + (t - last) / 1000); last = t;
    while (bank >= STEP) { step(); bank -= STEP; }
    draw(); raf = requestAnimationFrame(frame);
    // too slow for this machine? paint the sky with fewer pixels; it is soft anyway
    if (t - since < 90) slow = slow * .95 + (t - since) * .05; since = t;      // longer gaps are the browser resting, not the page struggling
    if (clock > rest && slow > 22 && clock - eased > 2) {
      if (cutAt && slow > cutAt * .88) { cutAt = 0; rest = clock + 40; fidelity = 1; fit(); }      // fewer pixels did not help: something else holds the page back, so give them all back
      else if (fidelity > .6) { if (clock - raised < 6) firm = true; cutAt = slow; fidelity = max(.6, fidelity * .8); fit(); }
      eased = clock;
    } else if (slow < 17.6 && fidelity < 1 && !firm && clock - eased > 5) { eased = raised = clock; cutAt = 0; fidelity = min(1, fidelity / .8); fit(); }      // it was only a busy moment
  }
  let started = false, slow = 16, since = 0, eased = 1, raised = -9, firm = false, cutAt = 0, rest = 0;
  function run() {
    const on = started && !still && !document.hidden;
    if (on && !raf) { last = since = performance.now(); raf = requestAnimationFrame(frame); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  // ---- wiring ----
  document.body.prepend(skyCv, backCv, glCv, frontCv);
  resize();
  if (su) document.body.style.background = `rgb(${ink[0].map(v => Math.round(v * 255))})`;     // the sky covers it: spare the page a gradient
  if (still) { headYaw = .3; lid = 1; }
  gather();
  draw();
  document.fonts.ready.then(() => { measure(); if (still) draw(); });
  document.fonts.load(`500 12px ${FACE}`).then(() => { press(); draw(); }, () => {});

  const links = [...document.querySelectorAll('a[data-save]')];
  let back = 0;
  links.forEach((a, i) => {
    const note = a.querySelector('small'), text = note.textContent;
    a.setAttribute('aria-label', a.querySelector('b').textContent + ': ' + text);
    let typing = 0;
    const spell = () => {                         // the caption settles out of random characters
      if (still) return;
      cancelAnimationFrame(typing); const t0 = performance.now();
      (function go() {
        const n = (performance.now() - t0) / 420 * text.length;
        note.textContent = n >= text.length ? text : text.slice(0, n) + [...text.slice(n)].map(c => c === ' ' ? c : RAMP[Math.floor(random() * RAMP.length)]).join('');
        if (n < text.length) typing = requestAnimationFrame(go);
      })();
    };
    const on = () => { clearTimeout(back); if (root.dataset.save !== a.dataset.save) spell(); moved = clock; show(a.dataset.save); root.dataset.save = a.dataset.save; };
    const off = () => { clearTimeout(back); back = setTimeout(() => { moved = clock; show('cat'); delete root.dataset.save; }, 220); };
    a.addEventListener('pointerenter', on); a.addEventListener('focus', on);
    a.addEventListener('pointerleave', off); a.addEventListener('blur', off);
    a.addEventListener('keydown', e => {
      const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (d) { e.preventDefault(); links[(i + d + links.length) % links.length].focus(); }
    });
  });
  document.body.addEventListener('dragstart', e => e.preventDefault());
  addEventListener('keydown', e => { if (/^Arrow(Up|Down)$/.test(e.key) && !e.defaultPrevented && document.activeElement === document.body) { e.preventDefault(); links[0].focus(); } });
  addEventListener('pointermove', e => {
    if (drag != null && e.isTrusted && !e.buttons) drag = null;      // the button was released out of the window
    if (drag != null) { spin = (e.clientX - drag) * .009; yaw += spin; drag = e.clientX; }
    pointer.x = e.clientX; pointer.y = e.clientY; moved = clock;
  });
  addEventListener('pointerdown', e => {
    moved = clock; pointer.x = e.clientX; pointer.y = e.clientY;
    waves.push({ x: e.clientX, y: e.clientY, t: clock }); rings.push({ x: e.clientX, y: e.clientY, t: clock });
    if (!e.target.closest || !e.target.closest('a')) drag = e.clientX;
  });
  const release = e => { drag = null; if (e.pointerType !== 'mouse') pointer.x = pointer.y = -1e4; };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  root.addEventListener('pointerleave', () => { pointer.x = pointer.y = -1e4; });
  document.addEventListener('visibilitychange', run);
  addEventListener('resize', () => { resize(); draw(); });

  const start = () => { if (started) return; started = true; run(); wake(); };
  if (!root.classList.contains('intro')) return start();
  // the intro starts to open: be moving behind it, and let a touch travel on across the room
  addEventListener('intro:open', e => { start(); if (e.detail) for (let i = 0; i < 3; i++) rings.push({ x: e.detail[0], y: e.detail[1], t: clock + i * .45 }); });
  const watch = new MutationObserver(() => { if (!root.classList.contains('intro')) { watch.disconnect(); start(); } });
  watch.observe(root, { attributes: true, attributeFilter: ['class'] });
})();
