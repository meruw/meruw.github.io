/* meruw.dev home page: a memory card.
 *
 * Every entry in the menu is a save with a 3D icon, and all icons are the same crowd of points
 * drawn as text characters: the nearest point in each character cell picks a glyph by how much
 * light it catches. The light is the pointer, a star the visitor carries around the scene. With
 * nothing selected the crowd is a cat, which watches the star, blinks, likes to be petted, and falls asleep
 * when nothing moves; then night comes and it dreams (dreams.js). One small planet per save
 * circles it, and each of those bubbles holds another place: popped, it becomes this one (bubble.js, nursery.js).
 * The models come from models.js, and the light around them from air.js.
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
  const clamp = (v, a, b, c = b) => max(a, min(b, c, v));
  const pocket = matchMedia('(hover: none) and (pointer: coarse)').matches;      // a phone or a tablet: little strength, and nobody points at anything before touching it

  // ---- models, sampled off the main thread by models.js ----
  const EX = .31, EY = .37;                       // where the cat's eyes are, as in models.js
  const NAMES = ['cat', 'pencil', 'orb', 'branch'], here = document.currentScript.src;
  const blank = { P: new Float32Array(COUNT * 3), N: new Float32Array(COUNT * 3), K: new Uint8Array(COUNT), Q: new Uint8Array(COUNT) };
  const cache = {};
  function gather() {
    const file = new URL('models.js' + new URL(here).search, here).href, got = (n, m) => { cache[n] = m; arrive(n); };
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
  let every = 1;                                  // the cat of a small window has few characters, and every second point is enough to find them
  let name = 'cat', now = blank, before = now, catness = 1, born = -1;       // born: when the cat began to form
  let clock = 0, bank = 0, last = 0, raf = 0, moved = 0;
  let yaw = -.55, spin = 0, changed = 0, moving = false, night = 0, floor = 0, joy = 0, petted = 0, hand = [0, 0], drag = null, lid = 0, lid2 = 0, blinkAt = 2.5, headYaw = 0, headPitch = 0;
  const pointer = { x: -1e4, y: -1e4 };
  const star = { x: 0, y: 0 };                    // the light: the pointer, or a star on its orbit
  let sparks = [], waves = [], comet = null, cometAt = 4;

  // The entry called near turns the cat into nothing: the camera comes closer, and it looks straight out of the page.
  let facing = false, close = 0; const entry = () => facing ? 'near' : name;
  function turnTo(save) { facing = save === 'near'; if (still) close = +facing; show(facing ? 'cat' : save); if (still) { aim(); draw(); } }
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
    if (n === 'cat') setTimeout(() => { tipsOf(cache.cat); findEyes(); }, 60);      // looked up once, before anybody is watching
    if (still) { if (n === name) { turnInto(cache[n]); } }
    else if (n === 'cat') wake();
    else if (n === name) turnInto(cache[n]);
  }
  // The cat forms once the page is in view and its points are here.
  function wake() {
    if (born >= 0 || !started || !cache.cat || hush()) return;
    now = before = cache.cat; born = clock; moving = true; turn.set(now.Q); lid = lid2 = 0; blinkAt = 1e9;
  }

  // Being born: the rings on the water lift off and wind up around the star, which climbs ahead of
  // them. A few points travel, in five clean threads; the rest condense on the surface, faint
  // characters first, as the threads reach their height.
  const RISE = 1.5, WEAVE = 1.7;
  const ease = u => u * u * u * (u * (u * 6 - 15) + 10), soft = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  function weave() {
    const t = clock - born, { P, N } = now;
    for (let i = 0; i < COUNT; i += every) {
      if (done[i] === 1) continue;                // landed
      const j = i * 3, rider = i % 11 < every, chance = (i * .618034) % 1;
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
    settle(); woke = moved = clock; left = [star.x, star.y]; blinkAt = 1e9;      // done, and still asleep
    if (name !== 'cat' && cache[name]) turnInto(cache[name]);
  }
  const forming = () => born >= 0 && clock - born < RISE + WEAVE + .3;

  // Waking up. The bubble that began it all floats down to the sleeping cat, rests on its nose and pops. That wakes it:
  // its eyes open and catch the light, and the colours of the soap spread through its fur, which was pale until then.
  let woke = -1, popped = -1, nose = null, left = [0, 0], pop = [0, 0];
  const waking = () => woke >= 0 && popped < 0;
  function descend() {
    if (name !== 'cat') { popped = clock - 9; return; }                 // it has been called away: no ceremony
    if (!nose) { const { P, K } = cache.cat; let n = 0; nose = [0, 0, 0]; for (let i = 0; i < COUNT; i++) if (K[i] === TINT && P[i * 3 + 2] > .4) { n++; for (let k = 0; k < 3; k++) nose[k] += P[i * 3 + k]; } nose = n ? nose.map(v => v / n) : [0, .12, .95]; }
    const t = clamp((clock - woke) / 1.3, 0, 1), e = t * t * (3 - 2 * t), [nx, ny] = aimed(nose), away = 1 - e; star.x = left[0] * away + nx * e + sin(t * 7.5) * S * .17 * away; star.y = left[1] * away + (ny - S * .075) * e - sin(Math.PI * t) * S * .12; wake_.push([star.x, star.y, clock]);
    if (clock - woke < 1.52) return;              // a moment of balance, and then
    popped = moved = clock; blinkAt = clock + 1.9; pop = [star.x, star.y];
    scatter(...pop, 9, 11, 46, 1);
  }
  function scatter(x, y, r, n, m, k) {            // it breaks into small ones, which float off, and into dust
    for (let i = 0; i < n; i++) { const a = i / n * TAU + random() * .4, v = (.8 + random() * 1.5) * S / 170 * k; foam.push({ x: x + cos(a) * r, y: y + sin(a) * r, vx: cos(a) * v * 1.5, vy: sin(a) * v, r: (2.2 + 4.6 * random() ** 1.5) * max(.75, S / 200), t: 0, life: 1 + random() * 1.3, k: Math.floor(random() * 5) }); }
    for (let i = 0; i < m; i++) { const a = random() * TAU, v = (.4 + random() * 2.2) * S / 170 * k; specks.push({ x: x + cos(a) * r, y: y + sin(a) * r, vx: cos(a) * v * 1.4, vy: sin(a) * v - .3, g: .012, t: 0, life: .7 + random() * 1.4, h: random() }); }
  }
  function burstOf() {                            // the skin of the bubble, torn into a few arcs, and the light in the cat's eyes
    const age = clock - popped; if (popped < 0 || age > 1.85 || still) return; ctx.globalCompositeOperation = 'lighter';
    torn(...pop, S * .07, age);
    if (eyes && name === 'cat' && age > .7) { const t = clamp((age - .7) / 1.1, 0, 1), k = sin(Math.PI * t ** .6); eyes.forEach((e, i) => { const [x, y] = aimed(e.mid); press2(flare, x - S * .045, y - S * .06, S * (.06 + .15 * k), k * (i ? .75 : .95)); }); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  function torn(x, y, r0, age, lamps) {
    if (age < 0 || age > .5) return; const t = age / .5, out = 1 - (1 - t) ** 3, r = r0 + S * .27 * out; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .4 + out * .35 * (i % 2 ? 1 : -1), l = .62 * (1 - t * .7); ctx.strokeStyle = `rgb(${prism(i / 7 + .1, lamps)})`; ctx.globalAlpha = (1 - t) ** 1.2; ctx.lineWidth = .6 + 2.2 * (1 - t); ctx.beginPath(); ctx.arc(x, y, r * (1 + .1 * sin(i * 4.1)), a, a + l); ctx.stroke(); } press2(flare, x, y, (r0 * .5 + S * .185) * (1 - t), (1 - t) ** 2);
  }

  // The change climbs from the feet up: each point eases from where it was to its match.
  function morph() {
    const span = .95, climb = .5, t = clock - changed, { P, N, Q } = now;
    for (let i = 0; i < COUNT; i += every) {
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

  // ---- the opening ----
  // A dark night over water (ripple.js). A soap bubble with a star in it flies in low, trailing light, and somebody
  // unseen runs after it: only the paw prints show, and the water lights up around each step. It passes over the
  // middle and its dust becomes a command, small and plain. Then it hangs there for a moment, there is a leap, and
  // where it falls the ring opens onto the place, which has been a secret until now, and the cat forms. A touch or a
  // key is that fall too, and it lands where the finger is. Without WebGL the night is only a dark page.
  const LINES = [
    'cat /dev/meow', 'sudo pet cat', 'make biscuits', 'tail -f cat', 'git meow', 'man cat', 'npm run nap', 'ping cat', 'cat ./meruw',
    'curl up', 'cat > keyboard', 'cat < box', 'head cat | tail cat', 'cat --lives=9', 'echo meow', 'sleep 16h', 'at 3am zoomies', 'ssh cat@nap',
    'sudo touch belly', 'mount /dev/shelf', 'kill -9 mouse', 'rm -rf curtains', 'chmod +x claws', 'cd ~/lap', 'ls ~/boxes', 'find / -name treats', 'grep -r tuna ~',
    'git push --off-table', 'git blame dog', 'git checkout box', 'git pull yarn', 'yarn add yarn', 'brew install catnip', 'pip install purr', './fine-tuna.sh'
  ], asks = new URLSearchParams(location.search), HAND = '"LINE Seed JP", system-ui, sans-serif';
  const PADS = [[0, .3, .54, .42], [-.62, -.16, .23, .28], [-.22, -.56, .23, .29], [.22, -.56, .23, .29], [.62, -.16, .23, .28]], LEAP = 2.78, HANG = 2.5, WRITE = .7;      // a pad and four toes; when it lands; when it stops in the air; how long it writes
  let line = null, drop = null, dropped = 0, touch = null, begun = -1, entered = -1, shown = -1, steps = [], trail = [], wake_ = [], foam = [], specks = [], motes = [], dusky = false, lettered = false; const hush = () => typed && entered < 0;
  document.fonts.load(`400 20px ${HAND}`, '$ meow').then(() => { lettered = true; }, () => { lettered = true; });
  function compose() {                            // who comes, from where, and when
    let last = ''; try { last = sessionStorage.getItem('said'); } catch (e) { /* then one may come twice in a row */ } const rest = LINES.filter(l => l !== last), said = asks.get('name') || rest[Math.floor(random() * rest.length)]; try { sessionStorage.setItem('said', said); } catch (e) { /* no matter */ }
    const text = '$ ' + said, narrow = W < 760, ground = floor - S * .03, ruler = document.createElement('canvas').getContext('2d'), font = n => `400 ${n}px ${HAND}`;
    ruler.font = font(100); const long = (q, n) => ruler.measureText(q).width + 14 * n, all = long(text, text.length - 1), fs = min(clamp(S * .105, 16, 26), 200 * min(cx - 24, W - cx - 24) / all), at = [...text].map((q, i) => long(text.slice(0, i), i) * fs / 100), wide = all * fs / 100, x = cx - wide / 2, y = cy + S * .48;
    line = { text, fs, x, y, at, wide, font: font(fs), front: 0, plan: [], dots: [], from: [cx, ground] };
    const paint = (g, k, X, Y) => { g.font = font(fs * k); g.textBaseline = 'middle'; g.textAlign = 'left'; [...text].forEach((q, i) => g.fillText(q, X + at[i] * k, Y)); };
    // points of the letters, from left to right, for the dust to fall on and for the glints
    const s = document.createElement('canvas'), o = s.getContext('2d', { willReadFrequently: true }); s.width = Math.ceil(wide) + 4; s.height = Math.ceil(fs * 2); paint(o, 1, 2, s.height / 2); const d = o.getImageData(0, 0, s.width, s.height).data;
    for (let i = 0; i < s.width; i += 2) for (let j = 0; j < s.height; j += 2) if (d[(j * s.width + i) * 4 + 3] > 110) line.dots.push([x + i - 2, y + j - s.height / 2]);
    // the way of the bubble, in one stroke: it comes down from the left, skims the water, rises over the words, curls
    // back at the end of them and hangs there, at the highest point, before it falls
    const low = narrow ? floor + S * 1.1 : floor + S * .02, kx = narrow ? W * .55 : max(W * .11, x * .38), skim = narrow ? -S * .12 : S * .12, half = max(wide / 2, S * .36), high = y - S * .86;      // on a phone it comes from the right, where there is room for the curve
    const rise = [[x + wide * .08, y - S * .29], [cx + half * .72, y - S * .43], [cx + half + S * .1, y - S * .64], [cx + half * .62, y - S * .83], [cx, high]];
    line.way = stroke([...(narrow ? [[W + 50, low - S * 1.3], [kx - skim, low - 5], [kx + skim, low - 5], [W * .1, (low + y) / 2 + S * .12]] : [[-50, shore - S * .5], [kx - skim, low - 5], [kx + skim, low - 5]]), ...rise], HANG);
    let t = 0, was = line.way(0)[0]; line.kiss = []; for (const at of [kx - skim * .4, kx + skim]) { while (t < 1 && (line.way(t)[0] - at) * skim < 0) t += STEP / 2; line.kiss.push([t, at, low]); }
    for (t = .5; t < 1.6; t += STEP) { const now_ = line.way(t)[0]; if (was < x && now_ >= x) break; was = now_; } line.over = t; line.reach = 0;      // when it gets to the first letter
    const A = narrow ? [W * .2, H * 1.0] : [min(W * .06, cx - S * 2.2), min(H * .99, floor + (H - floor) * .86)], B = [cx - S * .34, ground + S * .1], bend = narrow ? S * .55 : -S * .16, big = y => S * (.09 + .135 * clamp((y - shore) / max(1, H - shore), 0, 1));
    const path = u => { const e = 1 - u, h = 4 * u * e; return [A[0] * e + B[0] * u + (narrow ? h * bend : 0), A[1] * e + B[1] * u + (narrow ? 0 : h * bend)]; }, n = narrow ? 7 : 8;
    for (let i = 0; i < n; i++) {
      const u = (i + .35) / (n - .3), [x, y] = path(u), [x2, y2] = path(u + .01), a = Math.atan2((y2 - y) / .55, x2 - x), side = (i % 2 ? 1 : -1) * big(y) * .62;
      line.plan.push({ at: .38 + (LEAP - 1.06) * u ** .94, x: x - sin(a) * side, y: y + cos(a) * side * .55, r: big(y), a: a + Math.PI / 2, tone: i % 4 / 4 });
    }
    for (const q of [-1, 1]) line.plan.push({ at: LEAP - .02 + q * .012, x: cx + q * S * .15, y: ground + S * .02, r: big(ground) * 1.1, a: 0, tone: 0, last: true });
    // the words as a picture for the water to paint
    const R = window.MERUW.ripple; if (!R || !R.words) return; const k = min(2.2, 1700 / (wide + fs * 3)), pad = fs * 1.1, tall = fs * 3, c = document.createElement('canvas'); c.width = Math.ceil((wide + pad * 2) * k); c.height = Math.ceil(tall * k); const g = c.getContext('2d'), away = c.width * 2; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'lighter'; g.shadowOffsetX = away; for (const [tone, blur, a] of [['0,255,0', .9, .8], ['0,255,0', .3, .55], ['0,0,255', .12, 1]]) { g.shadowColor = `rgba(${tone},${a})`; g.shadowBlur = fs * blur * k; g.fillStyle = '#fff'; paint(g, k, pad * k - away, c.height / 2); }
    g.shadowColor = 'transparent'; g.shadowBlur = g.shadowOffsetX = 0; g.fillStyle = '#f00'; paint(g, k, pad * k, c.height / 2);
    R.words(c); line.box = [(x - pad) / H, (y - tall / 2) / H, (wide + pad * 2) / H, tall / H]; line.type = [x / H, wide / H, WRITE, fs / H];
  }
  // One curve through a few points without a corner anywhere (a natural cubic spline), and a pace that only slows down:
  // where a moment of the journey is on it.
  function stroke(P, time) {
    const n = P.length - 1, T = [0]; for (let i = 1; i <= n; i++) T[i] = T[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) ** .6;
    const bend = [0, 1].map(k => {
      const b = [1], c = [0], d = [0], m = []; for (let i = 1; i <= n; i++) { const h = T[i] - T[i - 1], g = i < n ? T[i + 1] - T[i] : 0, w = i < n ? h / b[i - 1] : 0; b[i] = i < n ? 2 * (h + g) - w * c[i - 1] : 1; c[i] = g; d[i] = i < n ? 6 * ((P[i + 1][k] - P[i][k]) / g - (P[i][k] - P[i - 1][k]) / h) - w * d[i - 1] : 0; }
      for (let i = n; i >= 0; i--) m[i] = (d[i] - (i < n ? c[i] * m[i + 1] : 0)) / b[i]; return m;
    });
    const at = t => { let i = 0; while (i < n - 1 && t > T[i + 1]) i++; const h = T[i + 1] - T[i], a = (T[i + 1] - t) / h, b = 1 - a; return [0, 1].map(k => a * P[i][k] + b * P[i + 1][k] + ((a ** 3 - a) * bend[k][i] + (b ** 3 - b) * bend[k][i + 1]) * h * h / 6); };
    const M = 400, N = 150, L = [], pace = [0]; for (let i = 0, s = 0, p = P[0]; i <= M; i++) { const q = at(T[n] * i / M); s += hypot(q[0] - p[0], q[1] - p[1]); L.push([s, q[0], q[1]]); p = q; }
    for (let i = 1; i <= N; i++) { const u = ((i - .5) / N) ** .66; pace[i] = pace[i - 1] + 1 - u * u * (3 - 2 * u); }
    return t => { const q = clamp(t / time, 0, 1) * N, i = min(N - 1, Math.floor(q)), s = (pace[i] + (pace[i + 1] - pace[i]) * (q - i)) / pace[N] * L[M][0]; let a = 0, b = M; while (b - a > 1) { const m = a + b >> 1; if (L[m][0] <= s) a = m; else b = m; } const k = clamp((s - L[a][0]) / (L[b][0] - L[a][0] || 1), 0, 1); return [L[a][1] + (L[b][1] - L[a][1]) * k, L[a][2] + (L[b][2] - L[a][2]) * k]; };
  }
  function flown(t) { const [x, y] = line.way(t), u = clamp((t - HANG) / (LEAP - HANG), 0, 1); return [x + (cx - x) * u, y + (line.from[1] - y) * u * u]; }      // and then it falls
  function drift() {                              // the thread, the dust and the small bubbles, once they are loose
    while (wake_.length && clock - wake_[0][2] > LINGER) wake_.shift();
    if (specks.length) { for (const q of specks) { q.t += STEP; q.x += q.vx; q.y += q.vy; q.vx *= .97; q.vy = q.vy * .985 + (q.g || .006); } specks = specks.filter(q => q.t < q.life); }
    if (foam.length) { for (const q of foam) { q.t += STEP; q.x += q.vx + sin(q.t * 5 + q.r * 9) * .16; q.y += (q.vy || 0) - .12 - .3 * q.t; q.vx *= .95; q.vy = (q.vy || 0) * .94; } foam = foam.filter(q => q.t < q.life); }
  }
  function lead() {                               // one step of the opening
    const t = clock - begun, R = window.MERUW.ripple, [px, py] = [star.x, star.y]; [star.x, star.y] = flown(t); const fast = t > STEP * 2 ? hypot(star.x - px, star.y - py) / STEP : 0;
    wake_.push([star.x, star.y, clock]);
    while (line.kiss.length && t >= line.kiss[0][0]) { const [, x, y] = line.kiss.shift(); trail.push({ x, y: y + 9, t: clock }); burst(x, y + 4, 4, .8); }      // it touches the water
    // what comes loose from it: fine dust, and now and then a bubble of its own
    for (let i = fast > 60 ? 2 : random() < .3 ? 1 : 0; i--;) { const u = random(); specks.push({ x: star.x + (px - star.x) * u + random() * 12 - 6, y: star.y + (py - star.y) * u + random() * 12 - 6, vx: (star.x - px) * .05 + random() * .5 - .25, vy: random() * .5 - .2, t: 0, life: .5 + random() * .9, h: random() }); }
    if (fast > 140 && random() < .2) foam.push({ x: star.x + random() * 10 - 5, y: star.y + random() * 14 - 7, vx: (star.x - px) * .1, r: 1.6 + 5 * random() ** 2.4, t: 0, life: .8 + random() * 1.1, k: Math.floor(random() * 5) });
    // the dust it lets fall over the words; and once they are there, a glint now and then
    const was = line.front, { dots } = line; if (t >= line.over) { line.reach = max(line.reach, (star.x - line.x) / line.wide); line.front = max(line.front, min(line.front + STEP / WRITE, line.reach > .98 ? 2 : line.reach)); } const near = v => { const x = line.x + v * line.wide; let a = 0, b = dots.length; while (a < b) { const m = a + b >> 1; if (dots[m][0] < x) a = m + 1; else b = m; } return a; };
    if (was < 1 && line.front > 0) { const a = near(was), b = line.front >= 1 ? dots.length : near(line.front); for (let i = 0; i < 4; i++) { const q = dots[min(dots.length - 1, a + Math.floor(random() * (max(b, a + 1) - a)))]; if (q) motes.push({ x: star.x, y: star.y, to: q, t: 0, life: .22 + random() * .34, bow: random() * 2 - 1, hue: random() }); } }
    motes = motes.filter(m => (m.t += STEP) < m.life); if (line.front > .3 && random() < .04) { const q = dots[Math.floor(random() * near(clamp(line.front - .25, 0, 1)))]; if (q) sparks.push({ x: q[0], y: q[1], vx: 0, vy: 0, r: 3 + random() * 6, t: 0, life: .35 + random() * .4 }); }
    while (line.plan.length && t >= line.plan[0].at) { const q = line.plan.shift(); q.t = clock; steps.push(q); if (!q.last) burst(q.x, q.y - 2, 4, .6); }
    // the ring does not open on a place that is not ready yet: on a slow machine the bubble waits for it a little
    if (!cache.cat || R && !R.ready() && t < LEAP + 2 || den.su && !(den.planted && den.su.awake()) && !den.su.dead() && t < LEAP + 5) return; if (touch || t >= LEAP) enter();
  }
  function enter() {
    const [x, y] = touch || line.from; wake_ = wake_.slice(-14); if (dusky && gl) {
      draw(); const shot = document.createElement('canvas'); shot.width = glCv.width; shot.height = glCv.height; const c = shot.getContext('2d'); c.fillStyle = getComputedStyle(document.body).backgroundColor; c.fillRect(0, 0, shot.width, shot.height);      // the page as it is this very moment
      for (const q of [window.MERUW.ripple.canvas, glCv, frontCv]) if (q.width) c.drawImage(q, 0, 0, shot.width, shot.height); drop = window.MERUW.ripple(shot, x, y);
    }
    entered = clock; if (drop) den.birth = begin(x, y); den.cv.style.visibility = backCv.style.visibility = ''; root.classList.remove('typing'); if (den.su) quiet(); star.x = x; star.y = y; if (drop) { dropped = performance.now(); drop(0); for (let i = 0; i < 3; i++) rings.push({ x, y, t: clock + i * .45 }); } else { root.classList.add('fading'); if (window.MERUW.ripple) window.MERUW.ripple.canvas.remove(); burst(x, y, 14, 2.2); }
    paintSky(); steps = []; wake_ = []; motes = []; foam = []; specks = []; wake();
  }
  function prints() {                             // the steps so far, written on the water in small characters
    const gw = cw * .62, gh = ch * .5;
    for (const q of steps) {
      const age = clock - q.t, come = soft(0, .14, age) * (.3 + .7 * Math.exp(-age * .8)), c = cos(q.a), n = sin(q.a), r = q.r * (1.3 - .3 * soft(0, .14, age)), out = r * 1.05, flat = .66;
      put(q.x, q.y, DOT, 0, .3 * come * Math.exp(-age * .5), r * 4.6, q.tone, 1.9);
      for (const [x, y, w, h] of PADS) put(q.x + (x * c - y * n) * r, q.y + (x * n + y * c) * r * flat, DOT, 0, .62 * come, (w + h) * r * 1.7, q.tone, 1.95);
      for (let Y = Math.ceil((q.y - out * flat) / gh) * gh; Y < q.y + out * flat; Y += gh) for (let X = Math.ceil((q.x - out) / gw) * gw; X < q.x + out; X += gw) {
        const dx = (X - q.x) / r, dy = (Y - q.y) / r / flat, x = dx * c + dy * n, y = dy * c - dx * n; let v = 0; for (const [a, b, w, h] of PADS) v = max(v, 1 - hypot((x - a) / w, (y - b) / h)); if (v <= .04) continue;
        put(X, Y, min(10, 4 + Math.floor(v * 12)), 0, come * (.7 + .3 * min(1, v * 2)), ch * .98, q.tone + .03 * x, 1.72);
      }
    }
  }
  // The light it trails: a silk ribbon of soap colours that is one bright thread at the bubble, and with age opens
  // into three, sways like smoke, thins out and is gone. The water has a dim copy of it.
  const LINGER = 1.55, STRANDS = [[0, 1, 1], [2.3, .7, 1.2], [4.4, .6, -1.1]];
  function ribbon() {
    const ground = floor + S * .02, night_ = hush(); let nx = 0, ny = -1, n = 0;
    walk: for (let i = wake_.length - 1; i > 0; i--) {
      const a = wake_[i], b = wake_[i - 1], dx = a[0] - b[0], dy = a[1] - b[1], d = hypot(dx, dy), m = max(1, Math.ceil(d / 2.4)); if (d > .3) { nx += (-dy / d - nx) * .3; ny += (dx / d - ny) * .3; }
      for (let k = 0; k < m; k++, n++) {
        const u = k / m, born = a[2] + (b[2] - a[2]) * u, age = (clock - born) / LINGER; if (age >= 1) break walk; const x = a[0] - dx * u, y = a[1] - dy * u, left = (1 - age) ** 1.25, open = age ** .9 * S * .17;
        for (const [phase, w, side] of STRANDS) {
          const sway = (sin(born * 8 + phase) * .62 + sin(born * 15 - clock * 2.2 + phase * 2) * .38) * open * abs(side) + side * open * (phase ? .34 : 0), X = x + nx * sway, Y = y + ny * sway - age * age * S * .06, h = (phase ? phase > 3 ? .5 : .25 : 0) + .12 * sin(born * 2.2 + clock * .5), r = (phase ? 1.8 + 3.4 * left : 2.2 + 8 * left ** 1.6) * (.8 + .2 * sin(born * 21 + phase));
          put(X, Y, DOT, 0, (.3 + .5 * left) * left * w, r, h, 1.96 - .5 * left ** 6); if (!phase && n % 3 === 0) { put(X, Y, DOT, 0, .055 * left, 14 + 40 * left, h, 1.95); put(x + nx * open * .06, y + ny * open * .06 - age * age * S * .06, DOT, 0, .06 * left, 8 + open * 2.6, h + .75, 1.95); }      // and a veil between the threads
          const my = ground + (ground - Y) * .5; if (night_ && Y < ground && my > shore + 3) put(X + sin(my * .19 + clock * 3.4) * 3, my, DOT, 0, .045 * left * w, r * 2.2 + 5, h, 1.95);
        }
      }
    }
    for (const q of specks) { const u = max(0, q.t / q.life), a = min(1, max(0, q.t) * 14) * (1 - u) * (.55 + .45 * sin(q.t * 19 + q.h * 40)); put(q.x, q.y, DOT, 0, a, 3 + 1.4 * q.h, q.h, 1.8); }
  }
  function bubbles() { for (const q of foam) { const u = q.t / q.life, pop = soft(.88, 1, u); press2(buds[q.k], q.x, q.y, q.r / .62 * soft(0, .12, u) * (1 + .7 * pop), .9 * (1 - pop)); } }
  function tail() {                               // the small bubbles, the dust on its way to the words; without WebGL a line of light and the words too
    bubbles();
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    if (!gl) for (let i = 1; i < wake_.length; i++) { const [a, b, t] = wake_[i - 1], [x, y] = wake_[i], u = 1 - (clock - t) / LINGER; ctx.strokeStyle = `rgb(${wheel(u * .7 + clock * .1)})`; ctx.globalAlpha = .55 * u * u; ctx.lineWidth = .4 + 2.6 * u; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(x, y); ctx.stroke(); }
    for (const m of motes) { const u = m.t / m.life, e = u * u * (3 - 2 * u), x = m.x + (m.to[0] - m.x) * e + sin(Math.PI * u) * m.bow * 16, y = m.y + (m.to[1] - m.y) * e, r = 1 + 1.4 * (1 - u); ctx.globalAlpha = .9 * min(1, u * 6); ctx.fillStyle = `rgb(${wheel(m.hue)})`; ctx.fillRect(x - r / 2, y - r / 2, r, r); ctx.globalAlpha *= .22; ctx.fillRect(x - r * 1.5, y - r * 1.5, r * 3, r * 3); }
    ctx.globalCompositeOperation = 'source-over'; if (dusky || !line) return; const { fs, x, y, text, front, wide } = line; ctx.save(); ctx.beginPath(); ctx.rect(x - fs, y - fs, fs + wide * front, fs * 2); ctx.clip(); ctx.font = line.font; ctx.textAlign = 'left'; ctx.globalAlpha = .95; ctx.fillStyle = den.col.skin; [...text].forEach((q, i) => ctx.fillText(q, x + line.at[i], y)); ctx.restore();
  }
  function gloom() {                              // the night, and what touches the water
    const R = window.MERUW.ripple; if (!hush() || !R || !den.su || den.awoke < 0 || !line) return; const list = steps.map(q => [q.x / H, q.y / H, clock - q.t, q.r * 1.5 / H, q.tone]);
    for (const q of trail) if (q.y > shore) list.push([q.x / H, q.y / H, clock - q.t, S * .1 / H, -1]);
    if (!dusky) { glCv.before(R.canvas); shown = clock; }
    dusky = R.dusk({ shown: soft(0, .7, clock - shown), hor: shore / H, ground: (floor + S * .02) / H, under: max(shore + S * .025, line.y + line.fs * .62 + S * .1) / H, list, lamp: [star.x / H, star.y / H, S * .62 / H, begun < 0 ? 0 : soft(0, .5, clock - begun)], box: line.box, type: line.type, front: begun < 0 ? 0 : line.front, T: clock }) || dusky;
  }

  // ---- the place: lit by air.js, in the palette's colours ----
  // A place with everything that belongs to it. The cat lives in `den`; the others wait in bubbles, see below.
  const { PLACES, SCENES, air } = window.MERUW.air, typed = root.classList.contains('typing') && !still, dreams = window.MERUW.dreams;
  function found(dress, forced) {
    const cv = layer(); if (!W) { const k = pocket ? .8 : 1; cv.width = Math.ceil(innerWidth * k); cv.height = Math.ceil(innerHeight * k); }      // its size comes first: once the shaders are being compiled, a new one would have to wait for them
    const sgl = cv.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true }), place = (PLACES[dress.theme.name] || PLACES['Opal tide']).slice(); if (SCENES.includes(forced)) place[0] = forced;
    const w = { dress, place, cv, gl: sgl, su: sgl && air(sgl, innerWidth < 760 ? 3200 : 7000, SCENES.indexOf(place[0]), place[4]), hues: null, ink: null, inks: new Float32Array(18), col: { skin: dress.vars['--fg'], tint: dress.vars['--tint'] }, spot: [0, 0, 1], woven: false, brewing: null, gathered: 0, awoke: -1, how: window.MERUW.birth.HOW[place[0]] || 0, birth: null };
    cv.addEventListener('webglcontextlost', () => noSky(w)); return w;
  }
  const noSky = w => { w.su = null; w.cv.remove(); if (w === den) document.body.style.background = ''; };
  let den = found({ theme: window.MERUW.theme, vars: window.MERUW.vars }, asks.get('scene')), bright = 0, shore = 0, fidelity = pocket ? .8 : 1,      // a phone begins with fewer pixels, and gets them all if it can
     dawn = 0, dreaming = 0;
  const rings = [], ringBuf = new Float32Array(12);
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
  let turn_ = 0, ringed = null, beatAt = 7;      // the six TINTS now, always drifting to the selected save's
  const PAGES = { cat: 0, pencil: 1, orb: 2, near: 3, branch: 4 };
  function aim() {
    for (const w of guest ? [den, guest] : [den]) {
      const want = w.hues[PAGES[entry()]], pace = still ? 1 : .035; if (!w.ink) w.ink = want.map(c => [...c]);
      w.ink.forEach((c, i) => { for (let k = 0; k < 3; k++) c[k] += (want[i][k] - c[k]) * pace; w.inks.set(c, i * 3); });
    }
    if (ringed !== entry() || clock > beatAt) {      // the room answers a change, and breathes on its own
      if (ringed !== null && !forming()) rings.push({ x: cx, y: floor - S * .08, t: clock });
      ringed = entry(); beatAt = clock + 7 + random() * 4;
    }
    if (rings.length > 3) rings[0].t -= STEP * 3;      // the first one hurries off, so that nothing is cut short
    while (rings.length > 4 || rings.length && clock - rings[0].t > 4) rings.shift();
  }
  // The room stays almost dark until the cat is there; then the light spreads from its feet.
  // Where a place comes to life, and how fast its edge goes: with the ring (the numbers are those of ripple.js), or
  // without one, from under the cat (birth.js). Many are simply there.
  function begin(x, y, ring = true) { const far = hypot(max(x, W - x), max(y, H - y)) / H; return den.how && { how: den.how, x: x / H, y: y / H, t: clock, pace: ring ? [-.03, far + .5, 2.1, 1 / 1.7] : [.001, far, .9, .8], nest: [cx / H, (cy - S * .1) / H, S / H, ring ? den.how < 2 ? 1.5 : .4 : 0] }; }
  function paintSky() {
    dawn = still ? 1 : typed ? entered < 0 ? 0 : soft(0, 1, (clock - entered + (drop || dusky ? .5 : -1.1)) / (dusky ? 2.2 : 4)) : born < 0 ? 0 : soft(0, 1, (clock - born - RISE - WEAVE * .55) / 4.6);      // the orbits and the planets
    if (den.su && den.su.dead()) noSky(den); const { su, awoke } = den; if (!su) return;
    if (awoke < 0) { if (!su.awake()) return su.wait(den.inks); den.awoke = clock; if (!still && !dusky && !(den.birth && clock - den.birth.t < .3)) den.birth = begin(cx, floor, false); } bright = dusky ? 1 : dawn; if (!still && den.awoke > .1 && !dusky) bright = dawn = min(dawn, soft(0, 2.4, clock - den.awoke));      // under the dusk the place is already lit; a sky that comes late still comes slowly
    for (let i = 0; i < 4; i++) { const q = rings[i]; ringBuf[i * 3] = q ? q.x / H : 0; ringBuf[i * 3 + 1] = q ? q.y / H : 0; ringBuf[i * 3 + 2] = q ? clock - q.t : -1; }
    if (pocket && !still && (turn_ = (turn_ + 1) % (hush() ? 6 : 2))) return;      // what is behind the cat moves slowly: on a phone every second picture is enough for it, and hardly any while the night still covers it
    const asp = W / H, asleep = name === 'cat' && !moving && !hush() && clock - moved >= DOZE, a = yaw + headYaw;      // its dreams leave from the top of its head
    const n = dreams && (asleep || dreaming > .002) ? dreams.paint(clock, { asleep, asp, hor: min(shore / H, .74), cx: cx / H, cy: cy / H, S: S / H, text, names, most: W < 760 ? 2 : asp < 1.2 ? 3 : 4, roomy: W < 760 ? .62 : 1, from: [(cx + sin(a) * S * .45) / H, (cy - S * .62) / H] }) : 0;
    dreaming += ((asleep ? 1 : 0) - dreaming) * (asleep ? .02 : .025); if (dreams) su.dream(dreams.buf.subarray(0, n * dreams.FIELDS), n, asp);
    su.show(sight(den, dreaming, night, bright));
  }
  // what a place needs to know to draw itself. bare: 1 without the hollow it keeps for the cat and the words, 0 with it
  function sight(w, asleep, night, bright, bare = 0) {
    return { still, asleep, ready: still ? 1 : w.gathered ? soft(0, 1.6, clock - w.gathered) : 0, open: soft(0, 1, bright * 1.15) * (1 - .3 * asleep), scene: SCENES.indexOf(w.place[0]), ink: w.inks, asp: W / H, hor: shore / H, base: (floor + S * .02) / H, broad, seat: [cx / H, cy / H, S / H * (1 - .98 * bare)], wide: W >= 760 ? 1 : 0, spot: w.spot, text: [text[0] - bare, text[1] + (names + .03 - text[1]) * max(asleep, catness) - bare, text[2] - bare], rows: [text[3], text[4]], lamp: [star.x / H, star.y / H], rings: ringBuf, T: clock + 40, night, wake: bright, ...window.MERUW.birth.now(w.birth, clock) };
  }

  // ---- every bubble holds another place ----
  // The four planets, and the bubble of the star when it floats free. Near the pointer one swells, and the place in
  // it can be seen; popped, the place gets out and becomes this one (bubble.js draws it), and a new bubble grows.
  const phase = [0, 0, 0, 0], swell = [0, 0, 0, 0, 0], pull = [0, 0, 0, 0, 0], grown = [1, 1, 1, 1, 1], lean_ = [0, 1, 2, 3, 4].map(() => [0, 0]), holds = [], marbles = [], shelf = [], spots = [], deck = [], BIG = () => max(S * .2, 30);
  let guest = null, bloom = null, soap = null, picked = -1, pickedAt = 0, leftAt = 0, airy = 1;      // the place being looked at, the one coming in, who draws them, which bubble is under the pointer
  function deal(i) {                              // any place that is neither here nor in another bubble, and none twice until all have come up
    const all = window.MERUW.palettes, free = n => n !== den.dress.theme.name && !holds.includes(n); if (!window.MERUW.dress) return; if (!deck.some(free)) { const more = [...all]; while (more.length) deck.push(...more.splice(Math.floor(random() * more.length), 1)); }
    holds[i] = deck.splice(deck.findIndex(free), 1)[0]; const w = { dress: window.MERUW.dress(holds[i]), place: PLACES[holds[i]] }; colour(w); marbles[i] = bead(HUES[i], w.hues[0]); marbles[i].lamps = w.hues[0]; if (shelf[i] && shelf[i] !== den.stock) shelf[i].drop(); shelf[i] = stock(w.place);
  }
  function bubbleAt(x, y, more = 12) {
    if (hush() || forming() || bloom || window.MERUW.extra && window.MERUW.extra.quiet || dawn < .6 || !still && (popped < 0 || clock - popped < 1.6)) return -1; let best = -1, near = 1e9;
    spots.forEach((q, i) => { if (!q || grown[i] < .6 || i > 3 && !(q.lone && pointer.x < -1e3)) return; const d = hypot(q.x - x, q.y - y) - q.r - more; if (d > 0 || d > near) return; if (!q.front && i !== picked && owner[Math.floor(q.y / ch) * cols + Math.floor(q.x / cw)] >= 0) return; best = i; near = d; });      // behind the cat it is out of reach
    return best;
  }
  function invite(i) {
    dismiss(); guest = found(window.MERUW.dress(holds[i])); guest.i = i; guest.stock = shelf[i]; guest.since = clock; guest.here = guest.age = 0; colour(guest); fit(guest, bloom ? fidelity : min(fidelity, .5));
  }
  function dismiss(w = guest) { if (!w) return; if (w === guest) guest = null; if (w.brewing) w.brewing(); w.su = null; const off = w.gl && w.gl.getExtension('WEBGL_lose_context'); if (off) off.loseContext(); }
  function letOut(i, touched) {                 // pop
    const q = spots[i]; if (!guest || guest.i !== i) invite(i); bloom = { i, x: q.x, y: q.y, x0: q.x, y0: q.y, r0: q.r, r: q.r, t: touched && swell[i] < .7 ? -.34 : 0, wait: 0, burst: false }; picked = -1; document.body.style.cursor = ''; tinge(guest, 2);
  }
  function tend() {
    if (popped > 0 && clock - popped > 1.2 && !holds.length) { for (let i = 0; i < 5; i++) deal(i); if (window.MERUW.nursery) window.MERUW.nursery.open(); } if (!soap && window.MERUW.bubble && popped > 0 && clock - popped > .9) soap = window.MERUW.bubble();
    rehearse(); airy += ((bloom && bloom.t > 0 || window.MERUW.extra && window.MERUW.extra.quiet ? 0 : 1) - airy) * (bloom ? .1 : .03);
    if (!bloom && holds.length) {
      const at = name === 'cat' && pointer.x > -1e3 ? bubbleAt(pointer.x, pointer.y) : -1; if (at !== picked) { if (picked >= 0) leftAt = clock; picked = at; pickedAt = clock; document.body.style.cursor = at < 0 ? '' : 'pointer'; }
      if (picked >= 0 && (!guest || guest.i !== picked) && clock - pickedAt > .09) invite(picked); if (guest && picked !== guest.i && clock - leftAt > 2.5) dismiss();
    }
    for (let i = 0; i < 5; i++) {
      const on = picked === i || bloom && bloom.i === i; pull[i] = (pull[i] + ((on ? 1 : 0) - swell[i]) * .05) * (on ? .8 : .72); swell[i] += pull[i]; if (!bloom && grown[i] < 1) grown[i] = min(1, grown[i] + .012); const s = clamp(swell[i], 0, 1), q = spots[i];
      if (i < 4) phase[i] += STEP * .11 / ORBITS[i][1] ** 1.5 * (1 - s); for (const k of [0, 1]) lean_[i][k] += ((picked === i && q && i < 4 ? clamp((k ? pointer.y - q.y : pointer.x - q.x) * .5 + lean_[i][k], -40, 40) : 0) - lean_[i][k]) * .06;
    }
    if (guest) { if (!guest.asked && ++guest.age > 2) plant(guest, true); const { su } = guest; if (!guest.up && su && guest.planted && guest.ink && su.awake() && !su.dead() && (guest.place[0] !== 'cosmos' || guest.gathered > 0 || clock - guest.since > 3)) { su.show(sight(guest, 0, 0, 1, 1)); guest.up = su.settled(); if (guest.up) known.add(guest.dress.theme.name); } guest.here += ((guest.up ? 1 : 0) - guest.here) * .09; }
    if (bloom) grow();
  }
  // The first time a place is drawn, the graphics card stops for a moment to prepare. So, but for phones, each one is drawn once
  // beforehand, very small and out of sight, while the visitor is still; by the time it is wanted it is known.
  let trial = null, triedAt = 0; const known = new Set();
  function rehearse() {
    if (trial) {
      const w = trial; if (w.age++ === 3) plant(w, true); const over = bloom || guest || clock - triedAt > 6, up = w.su && w.planted && w.su.awake(); if (up && !over) { known.add(w.dress.theme.name); w.su.show(sight(w, 0, 0, 1, 1)); }
      if (up || over || !w.su || w.su.dead()) { trial = null; triedAt = clock; dismiss(w); } return;
    }
    if (pocket || bloom || guest || !holds.length || clock - moved < .7 || clock - triedAt < .9) return; const i = holds.findIndex(n => !known.has(n)); if (i < 0) return;
    trial = found(window.MERUW.dress(holds[i])); colour(trial); trial.hues[0].forEach((c, k) => trial.inks.set(c, k * 3)); trial.stock = shelf[i]; trial.age = 0; fit(trial, 96 / W); triedAt = clock;
  }
  // How it gets out: a squeeze, the pop, a ball that wobbles and catches its breath, and then all the way to the corners.
  const HELD = .74, SPREAD = 1.3;
  function grow() {
    const b = bloom, { t } = b, wide = hypot(max(b.x, W - b.x), max(b.y, H - b.y)), first = max(b.r0 * 2.1, H * .17); moved = clock; eased = clock; slow = 16;
    if (t >= 0 && t < .1 && soap && !soap.dead && !soap.ready() && b.wait < 2) { b.wait += STEP; return; }
    if (t < HELD || guest.here > .9 || !guest.su || b.wait > 4) b.t += STEP; else { b.wait += STEP; if (guest.birth) guest.birth.t += STEP; } if (t < 0) { b.r0 = b.r = spots[b.i] ? spots[b.i].r : b.r0; return; }
    if (t < .15) { b.r = b.r0 * (1 - .2 * soft(0, .15, t)); return; }
    if (!b.burst) { b.burst = true; fit(guest); scatter(b.x, b.y, b.r0, 14, 60, 1.5); if (rings.length < 4) rings.push({ x: b.x, y: b.y, t: clock }); tapped = -9; tap(b.x, b.y); }
    if (t >= HELD && guest.how && !guest.birth && !still) guest.birth = { how: guest.how, x: b.x / H, y: b.y / H, t: clock - .22, pace: [first / H, (wide * 1.14 - first) / H, SPREAD, .56] };      // it turns to mist as the ball draws breath, and grows anew as the ball does
    const u = t - .15, out = 1 - Math.exp(-u * 6.5) * cos(u * 10), g = clamp((t - HELD) / SPREAD, 0, 1); b.r = b.r0 * .8 + (first - b.r0 * .8) * out + (wide * 1.14 - first) * g * g * (1.5 - .5 * g); b.wobble = Math.exp(-u * 2.4) + .16 * (1 - g) + .1; b.y = b.y0 - S * .05 * soft(0, .6, u);
    // its skin leaves small bubbles and dust behind, and the cat blinks as it goes by
    if (g > 0 && g < .92) for (let i = 0; i < 5; i++) { const a = random() * TAU, c = cos(a), q = sin(a), x = b.x + c * b.r, y = b.y + q * b.r; if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue; if (i) specks.push({ x, y, vx: c * 1.6, vy: q * 1.6 - .2, g: .01, t: 0, life: .5 + random() * 1.3, h: random() }); else if (random() < .75) foam.push({ x, y, vx: c * 1.3, vy: q * 1.1, r: (1.8 + 6 * random() ** 2.2) * max(.75, S / 200), t: 0, life: .8 + random() * 1.5, k: Math.floor(random() * 5) }); }
    if (!b.met && b.r > hypot(cx - b.x, cy - S * .3 - b.y)) { b.met = true; if (g > 0) blinkAt = clock; } if (g >= 1) moveIn();
  }
  function ball() {                               // after the cat has been drawn, for it goes in too
    const w = guest, b = bloom, s = w ? clamp(swell[w.i], 0, 1.3) : 0, on = w && soap && soap.ready() && (b || s > .04) && spots[w.i]; if (!on) { if (soap && soap.canvas && soap.canvas.isConnected) soap.canvas.remove(); return; }
    if (!soap.canvas.isConnected) glCv.after(soap.canvas); const q = b || spots[w.i], R = q.r / H, open = b ? soft(.16, .62, R) : 0, left_ = b ? 1 - soft(HELD + SPREAD * .84, HELD + SPREAD * .985, b.t) : 1;
    if (w.up) { if (dreams) w.su.dream(dreams.buf.subarray(0, 0), 0, W / H); w.su.show(sight(w, 0, 0, 1, 1 - open)); }
    soap.draw({ x: q.x / H, y: q.y / H, r: R, lens: 1 - open, here: w.here * (b && w.how && !still ? 1 - Math.exp(-(((b.t - HELD) / (b.t < HELD ? .1 : .16)) ** 2)) : 1), fur: b && b.t > .15 ? soft(.17, .5, R) : 0, film: (b && b.t > .15 ? 1 - .85 * Math.exp(-(((b.t - .24) / .11) ** 2)) : 1) * left_, bent: left_, wobble: b ? b.t < .15 ? .12 : b.wobble : .12 + min(1, abs(pull[w.i]) * 9), glow: 1, shown: b ? 1 : soft(.05, .4, s), deep: w.hues[0][1], one: w.hues[0][3], two: w.hues[0][4], place: w.up ? w.cv : null, cat: gl ? glCv : null, T: clock });
  }
  function moveIn() {                             // what was in the bubble is now everything else
    const old = den, i = guest.i; den = guest; guest = bloom = null; den.awoke = 0; if (!den.ink) aim(); window.MERUW.wear(den.dress); hang(); if (gl) { tinge(den); tinge(den, 2); tell('3fv', 'inks', den.dress.theme.inks.flatMap(hex)); } else press(); jewels(); if (den.su) quiet();
    if (den.su) { if (soap && soap.ready() || still || !old.su) old.cv.replaceWith(den.cv); else { old.cv.after(den.cv); den.cv.animate([{ opacity: 0 }, { opacity: 1 }], 700); } } setTimeout(() => { old.cv.remove(); dismiss(old); }, 800);
    swell[i] = pull[i] = 0; grown[i] = still ? 1 : 0; deal(i);
  }

  // ---- drawing characters ----
  // Each one is queued as x, y, glyph, colour, opacity, size, then sent in one go. The sheet holds
  // the ramp in white (WebGL tints it) plus a soft dot that gives bright characters their glow.
  const FIELDS = 8, queue = new Float32Array(80000 * FIELDS), DOT = RAMP.length;
  const sheet = document.createElement('canvas'), stx = sheet.getContext('2d');
  let queued = 0, side = 0, scale = 1, inks_ = [], tell = () => {};      // inks_: the two ways to ink them. tell: give both of them the same number
  const put = (x, y, g, tint, a, size, hue = 0, film = 0) => {
    if (queued + FIELDS > queue.length) return;
    queue[queued++] = x; queue[queued++] = y; queue[queued++] = g; queue[queued++] = tint; queue[queued++] = a; queue[queued++] = size; queue[queued++] = hue; queue[queued++] = film;
  };

  function initGL() {
    const shader = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const make = (vert, frag) => {
      const prog = gl.createProgram(), at = {}; gl.attachShader(prog, shader(gl.VERTEX_SHADER, vert)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, frag)); ['place', 'look', 'film'].forEach((n, i) => gl.bindAttribLocation(prog, i, n)); gl.linkProgram(prog);
      return gl.getProgramParameter(prog, gl.LINK_STATUS) && { prog, uni: n => n in at ? at[n] : at[n] = gl.getUniformLocation(prog, n) };
    };
    // While two places meet, every pixel has to know on which side it is. The rest of the time a character has one colour,
    // found once for all of it: its glow covers thousands of pixels, and that is most of the work of a small graphics card.
    inks_ = [make(`
      attribute vec3 place; attribute vec3 look; attribute vec2 film; uniform vec2 view; uniform float dpr, cells; uniform vec3 skin, tint, one, two, inks[4]; varying highp vec3 v; varying mediump vec4 c;
      vec3 wheel(float p) { p = fract(p) * 4.; vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { float e = abs(p - float(i)); c += inks[i] * smoothstep(1., 0., min(e, 4. - e)); } return c; }
      void main() {
        gl_Position = vec4(place.xy / view * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); gl_PointSize = look.z * dpr; v = vec3(floor(place.z + .5), cells, 0.);
        vec3 s = .5 + .5 * cos(6.28318 * (film.x + vec3(0., .33, .67))), l = mix(one, two, .5 + .5 * cos(6.28318 * film.x * .5)), k = mix(s, l, .58); k = mix(k / max(max(k.r, k.g), k.b), vec3(1.), .12);
        c = vec4(film.y > 1. ? mix(skin, wheel(film.x), film.y - 1.) : mix(mix(skin, tint, look.x), k, film.y * (1. - look.x)) * step(-5., film.x), 1.) * look.y;
      }`, `precision mediump float; uniform sampler2D sheet; varying highp vec3 v; varying mediump vec4 c; void main() { gl_FragColor = c * texture2D(sheet, vec2((v.x + gl_PointCoord.x) / v.y, gl_PointCoord.y)).a; }`), make(`
      attribute vec3 place; attribute vec3 look; attribute vec2 film; uniform vec2 view; uniform float dpr; varying vec3 v; varying vec2 f;
      void main() { gl_Position = vec4(place.xy / view * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); gl_PointSize = look.z * dpr; v = vec3(place.z, look.xy); f = film; }`, `
      precision highp float; uniform sampler2D sheet; uniform float cells; uniform vec3 skin, tint, one, two, skin2, tint2, one2, two2, inks[4]; uniform vec4 skirt; varying vec3 v; varying vec2 f;      // skirt: the edge of the place that is coming in, as x, y and radius in pixels, and its width
      vec3 wheel(float p) { p = fract(p) * 4.; vec3 c = vec3(0.); for (int i = 0; i < 4; i++) { float e = abs(p - float(i)); c += inks[i] * smoothstep(1., 0., min(e, 4. - e)); } return c; }
      void main() {
        float a = texture2D(sheet, vec2((floor(v.x + .5) + gl_PointCoord.x) / cells, gl_PointCoord.y)).a * v.z;
        // the sheen of a soap film: the spectrum, leaning to the two lights of the room
        float e = (length(gl_FragCoord.xy - skirt.xy) - skirt.z) / skirt.w, k = smoothstep(1., -1., e), rim = exp(-e * e * .5) * step(0., skirt.z);
        vec3 s = .5 + .5 * cos(6.28318 * (f.x + .3 * rim + vec3(0., .33, .67))), l = mix(mix(one, two, .5 + .5 * cos(6.28318 * f.x * .5)), mix(one2, two2, .5 + .5 * cos(6.28318 * f.x * .5)), k), c = mix(s, l, .58 - .3 * rim); c = mix(c / max(max(c.r, c.g), c.b), vec3(1.), .12);
        if (f.y > 1.) { gl_FragColor = vec4(mix(skin, wheel(f.x), f.y - 1.) * a, a); return; }      // what belongs to the opening is painted in the colours of the place
        gl_FragColor = vec4(mix(mix(mix(skin, tint, v.y), mix(skin2, tint2, v.y), k), c, min(1., f.y + .6 * rim) * (1. - v.y)) * a * (1. + .35 * rim) * step(-5., f.x), a);      // below that, plain darkness
      }`)];
    if (!inks_.every(Boolean)) { gl = null; return; }
    tell = (how, n, ...v) => { for (const q of inks_) { gl.useProgram(q.prog); if (q.uni(n)) gl['uniform' + how](q.uni(n), ...v); } };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, queue.byteLength, gl.DYNAMIC_DRAW);
    for (const i of [0, 1, 2]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, i < 2 ? 3 : 2, gl.FLOAT, false, FIELDS * 4, i * 12); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  if (gl) initGL();
  glCv.addEventListener('webglcontextlost', () => { gl = null; press(); });

  function press() {                              // redraw the sheet for the current size and font
    scale = min(devicePixelRatio || 1, 2);
    side = Math.ceil(ch * 1.5 * scale);
    sheet.width = side * (RAMP.length + 1); sheet.height = side * 2;
    stx.font = `500 ${ch * 1.02 * scale}px ${FACE}`; stx.textAlign = 'center'; stx.textBaseline = 'middle';
    (gl ? ['#fff'] : [den.col.skin, den.col.tint]).forEach((c, row) => {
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
    tell('2f', 'view', W, H); tell('1f', 'dpr', scale); tell('1f', 'cells', DOT + 1);
    tinge(den); tinge(den, 2); tell('3fv', 'inks', den.dress.theme.inks.flatMap(hex));
  }
  // the colours of the characters: those of this place, and those of the one that is coming in
  function tinge(w, n = '') {
    if (!gl) return; tell('3fv', 'skin' + n, hex(w.col.skin)); tell('3fv', 'tint' + n, hex(w.col.tint)); if (w.hues) { tell('3fv', 'one' + n, w.hues[0][3]); tell('3fv', 'two' + n, w.hues[0][4]); }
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
  let ux, uy, wx, wy, tapped = -9, calm = false;      // calm: nothing pushes, and everything is back in its place
  const power = v => (v.a || 1) * (v.out ? max(0, 1 - (clock - v.out) / .22) : 1);
  // Many touches in a row share the push: three waves at most, each softer than the one before, and the oldest dies
  // down to make room for the next.
  function tap(x, y) {
    if (clock - tapped < .1) return; tapped = clock; const live = waves.filter(v => !v.gleam && !v.out); if (live.length > 2) live[0].out = clock;
    waves.push({ x, y, t: clock, a: 1 / (1 + .6 * live.length) }); if (!rings.length || clock - rings[rings.length - 1].t > .27) rings.push({ x, y, t: clock });
  }
  function ripple() {
    const live = waves.filter(v => !v.gleam).map(v => { const at = (clock - v.t) * 560; return { x: v.x, y: v.y, at, near: max(0, at - 48) ** 2, far: (at + 48) ** 2, push: .8 * power(v) * max(0, 1 - (clock - v.t) / 1.4) }; }).filter(v => v.push > .002);
    if (bloom && bloom.t > .15) { const { x, y, r: at } = bloom; live.push({ x, y, at, near: max(0, at - 48) ** 2, far: (at + 48) ** 2, push: .34 }); }      // and the edge of a place that comes in
    const R = W < 760 ? 44 : 62, busy = pointer.x > -1e3 && clock - moved < DOZE; if (calm && !busy && !live.length) return; const press = 1.5 * (petted ? .5 : 1) * (1 - .8 * joy) * (1 - .22 * live.length);      // on its head the fur gives way much less
    for (let w = 1; w < rows - 1; w++) for (let c = 1; c < cols - 1; c++) {
      const at = w * cols + c;
      let fx = (ux[at - 1] + ux[at + 1] + ux[at - cols] + ux[at + cols] - 4 * ux[at]) * .09 - ux[at] * .05;
      let fy = (uy[at - 1] + uy[at + 1] + uy[at - cols] + uy[at + cols] - 4 * uy[at]) * .09 - uy[at] * .05;
      const x = (c + .5) * cw, y = (w + .5) * ch;
      if (busy) {
        const dx = x - pointer.x, dy = y - pointer.y, d = hypot(dx, dy) || 1;
        if (d < R) { const f = (1 - d / R) * press / d; fx += dx * f; fy += dy * f; }
      }
      for (const v of live) {
        const dx = x - v.x, dy = y - v.y, m = dx * dx + dy * dy; if (m < v.near || m > v.far) continue;
        const d = Math.sqrt(m) || 1, f = (1 - abs(d - v.at) / 48) * v.push * min(1, d / 44) / d; fx += dx * f; fy += dy * f;
      }
      wx[at] = (wx[at] + fx) * .86; wy[at] = (wy[at] + fy) * .86;
    }
    const most = cw * 1.7; let far_ = 0; for (let at = 0; at < ux.length; at++) { ux[at] = clamp(ux[at] + wx[at], -most, most); uy[at] = clamp(uy[at] + wy[at], -most, most); far_ = max(far_, abs(ux[at]), abs(uy[at]), abs(wx[at]), abs(wy[at])); }      // it gives way, it never tears
    calm = far_ < .004; if (calm) for (const v of [ux, uy, wx, wy]) v.fill(0);
  }

  function fit(w = den, k = fidelity) {
    const a = Math.ceil(W * k), b = Math.ceil(H * k); if (w.cv.width !== a || w.cv.height !== b) { w.cv.width = a; w.cv.height = b; }
  }
  // How far the words really reach, in window heights: beside the heading, beside the menu, and down
  // to where the heading ends. The painting keeps quiet there.
  let planting = 0, restock = 0, planted = false, sown = [0, 0], text = [.5, .5, .15, .4, .7], names = .3, broad = 1.75, far = 2;
  function measure() {
    const list = [...document.querySelectorAll('.saves:not(.loose)')].find(e => e.getClientRects().length) || document.querySelector('.saves'), box = e => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); }, right = q => max(0, ...[...document.querySelectorAll(q)].map(e => box(e).right));
    names = right('.saves:not(.loose) b, footer') / H;      // all there is to read while the cat sleeps
    text = [right('header h1, header p') / H, max(right('.saves:not(.loose) b') + 24, right('.saves:not(.loose) small') + 24, right('footer')) / H, box(document.querySelector('header')).bottom / H, box(list).top / H, box(list).bottom / H];
    if (document.querySelector('.loose:target')) { names = text[1] = .68 * W / H - .34 * 1.12; text[3] = .14; text[4] = .9; }      // the toys beside the cat want a quiet place too
  }
  function resize() {
    W = root.clientWidth; H = innerHeight; measure();
    const narrow = W < 760; every = narrow ? 2 : 1;
    cw = narrow ? 5.5 : 7.5; ch = narrow ? 8 : 11;
    cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
    depth = new Float32Array(cols * rows); owner = new Int32Array(cols * rows);
    [ux, uy, wx, wy] = [0, 0, 0, 0].map(() => new Float32Array(cols * rows)); iris = new Float32Array(cols * rows); gleam = new Float32Array(cols * rows); rosy = new Float32Array(cols * rows); marked = []; rosed = []; hold = new Float32Array(cols * rows); kept = new Float32Array(cols * rows * 6);
    S = narrow ? min(W * .33, H * .2) : min(W * .235, H * .34);
    cx = narrow ? W * .5 : W * .68; cy = narrow ? H * .328 : H * .455; floor = cy + S * 1.13; shore = floor - S * .42; window.MERUW.seat = [cx / H, cy / H, S / H];      // the intro sends its dust there
    if (!star.x) { star.x = cx - S * 1.4; star.y = cy - S * .5; }
    const dpr = min(devicePixelRatio || 1, 2);
    for (const c of [backCv, glCv, frontCv]) { c.width = W * dpr; c.height = H * dpr; }
    for (const c of [backCtx, frontCtx]) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.textAlign = 'center'; c.textBaseline = 'middle'; }
    // the orbits and the disc of dust stop short of the menu
    const room = min(cx, W - cx) / S; broad = clamp((cx - (narrow ? 0 : text[1] * H)) / S * .94, 1.2, 1.75); far = narrow ? room * .93 : clamp((cx - text[1] * H) / S * .95, 1.3, 2.05);
    colour(den); den.ink = null; hang(); press(); jewels(); fit();
    if (guest) { if (bloom) { colour(guest); fit(guest); plant(guest); } else dismiss(); } aim();
    if (planted && pocket && W === sown[0] && abs(H - sown[1]) < 140) return; sown = [W, H];      // only the bar of the browser came or went: the sheet stretches that little
    clearTimeout(restock); if (holds.length) restock = setTimeout(() => holds.forEach((n, i) => { if (shelf[i]) shelf[i].drop(); shelf[i] = stock(PLACES[n]); }), 600);
    clearTimeout(planting); if (planted) planting = setTimeout(() => plant(den, pocket), 200); else { planted = true; plant(den, pocket && typed); }      // while the window is being dragged the old sheet just stretches
  }
  // The colours of a place: its own, then the palette's other stops for the four saves.
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), css = c => `rgb(${c.map(v => Math.round(v * 255))})`;
  function colour(w) {
    // where the light over the horizon hangs, clear of the words and of the ears
    const asp = W / H, narrow = W < 760, { theme } = w.dress, { place } = w; w.spot = narrow ? [asp * .87, .36, .07] : asp < 1.4 ? [asp * .93, .36, .1] : [asp * .405, .5, .12]; if (place[0] === 'lake') w.spot = narrow ? [asp * .84, .1, .075] : asp < 1.4 ? [asp * .41, .2, .11] : [asp * .43, .37, .13];
    const dusk = theme.dark ? .5 : 1, vivid = c => max(...c) - min(...c), apart = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), base = hex(place[1]), one = hex(place[2]), two = hex(place[3]), tones = [base];
    for (const c of theme.stops.map(hex).sort((a, b) => vivid(b) - vivid(a))) if (tones.every(t => apart(bring(t, .05), bring(c, .05)) > .09)) tones.push(blend(c, base, .35));
    w.hues = [0, 1, 2, 3, 4].map(i => { const t = tones[i % tones.length], a = i % 2 ? two : one, b = i % 2 ? one : two; return [bring(t, .011 * dusk), bring(t, .042 * dusk), bring(blend(t, b, .5), .135 * dusk), a, b, bring(t, .0035)]; });
  }
  function hang() {                               // the page takes them on
    den.hues.forEach((h, i) => root.style.setProperty('--c' + i, css(h[1]))); const h = den.hues[0]; window.MERUW.lights = [h[0], h[4], h[3], h[2]].map(css);      // for the way out, dither.js
  }

  // What is painted or grown once: the sheet, the flowers, the clouds. It is made right here for the place the page
  // opens on, unless this is a phone, and in a worker, ahead of time, for those in the bubbles, so that nothing stutters.
  function needs(place) {
    const [name] = place, [room, one, two] = place.slice(1, 4).map(hex), k = min(2048 / W, devicePixelRatio || 1, 1.5), narrow = W < 760, at = { asp: W / H, cx: cx / H, cy: cy / H, S: S / H, foot: floor / H, slim: narrow };
    if (name === 'cosmos') { const q = min(1, 1400 / max(W, H)) * min(1.2, k), a = Math.round(W * q), h = Math.round(H * q); return { W: a, H: h, X: (cx - S * 1.02) * q, Y: shore * q - h * .06, room, one, two, mood: place[4] }; }
    return { place: name, W: Math.round(W * k), H: Math.round(H * k), k, room, one, two, cx, cy, S, shore, left: narrow ? 0 : text[1] * H, at: { ...at, hor: shore / H, names, head: [text[0], text[2]], list: [text[3], text[4]] }, seed: 4 + SCENES.indexOf(name) };
  }
  function plant(w, later) {
    const { su, place } = w, [name] = place, { wonders, nursery, clouds } = window.MERUW; w.asked = true; if (!su) return; if (w.brewing) { w.brewing(); w.brewing = null; } const o = needs(place), kept = later && w.stock && w.stock.for === W + 'x' + H ? w.stock : null;
    if (name === 'cosmos' && clouds) {            // the clouds take a moment to pile up; they come in when they are ready
      const set = img => { w.brewing = null; if (w.su) { w.su.hang(img); w.gathered = w.gathered || clock + .001; if (still) draw(); } }; if (!w.gathered) su.hang(null); w.planted = true; if (kept) kept.ask(set); else w.brewing = clouds(o, set); return;
    }
    if (wonders && wonders.STAGES[name]) { su.hang(null); su.stage(name, o.at); w.planted = true; return; }
    const set = ({ sheet, bed }) => { w.brewing = null; if (!w.su) return; w.su.hang(sheet); if (name === 'silk' && !bed) { if (!w.woven) w.woven = w.su.weave(); } else w.su.plant(bed); w.planted = true; };
    if (!nursery) set({}); else if (kept) kept.ask(set); else if (later) w.brewing = nursery.later(o, set); else set(nursery.make(o));
  }
  // the same for a place that nobody has asked for yet; ask(done) gets it as soon as it is there
  function stock(place) {
    const { wonders, nursery, clouds } = window.MERUW, sky = place[0] === 'cosmos'; if (still || wonders && wonders.STAGES[place[0]] || !(sky ? clouds : nursery)) return null; let got = null, want = null; const have = v => { off = null; got = v; if (want) want(v); };
    let off = sky ? clouds(needs(place), have) : nursery.later(needs(place), have); return { for: W + 'x' + H, ask(done) { want = done; if (got) done(got); }, drop() { if (off) off(); want = null; } };
  }

  function step(last) {
    clock += STEP;
    if (hush()) {                                 // it begins as soon as the place can be seen
      if (!line && (lettered || clock > 1)) compose(); if (begun < 0) { if (!line || clock < 2.2 && window.MERUW.ripple && den.su && !dusky) return; begun = clock; }      // right after the water's first drawing, which can take a moment; without it, before long
    }
    if (last && moving && born >= 0) { if (forming() || !changed) weave(); else morph(); }      // where the points are depends on the time alone: once for every picture
    catness += ((name === 'cat' ? 1 : 0) - catness) * .06;
    const sways = name === 'cat'; close += ((facing ? 1 : 0) - close) * .05; if (facing) moved = clock;
    if (drag == null) { spin += ((sways ? 0 : .012) - spin) * .04; yaw += spin; }
    if (sways && drag == null) {                // settle back to a three-quarter view
      const want = (-.5 + .22 * sin(clock * .35)) * (1 - close) + .05 * sin(clock * .5) * close;
      yaw = Math.atan2(sin(yaw), cos(yaw)); yaw += (want - yaw) * (.025 + .035 * close);
    }
    const eye = window.MERUW.extra && window.MERUW.extra.gaze || pointer; if (window.MERUW.extra && window.MERUW.extra.gaze) moved = max(moved, clock - 2); const awake = clock - moved < DOZE, seen = awake && eye.x > -1e3;
    const toYaw = (seen ? clamp((eye.x - cx) / (W * .5), -1, 1) * .5 : awake ? -.15 : -.06) * (1 - .9 * close) - yaw;   // where the face ends up, whatever the body does
    const toPitch = seen ? clamp((eye.y - cy) / (H * .6), -1, 1) * .4 * (1 - .9 * close) : awake ? 0 : .17;
    headYaw += ((name === 'cat' ? clamp(toYaw, -.9, .9) : 0) - headYaw) * .07; headPitch += (toPitch - headPitch) * .06;
    if (clock > blinkAt + .2) blinkAt = clock + 2.5 + random() * 4;
    const open = awake && !moving && born >= 0 && !(clock > blinkAt) && (woke < 0 || popped >= 0 && clock - popped > .05) || changed && moving ? 1 : 0;
    const quick = awake ? .34 : .07; lid2 += (open - lid2) * quick; lid += (lid2 - lid) * quick; const since_ = clock - popped; if (popped > 0 && since_ < 1.3 && name === 'cat' && !moving) lid = lid2 = soft(.02, 1.2, since_);      // waking up: in one slow movement

    night += ((awake || name !== 'cat' ? 0 : 1) - night) * (awake ? .06 : .012);

    // with no pointer around, the light is carried by a star circling the cat
    const free = pointer.x < -1e3 || !awake, a = clock * .5 + 2.6;
    const lx = free ? cx + cos(a) * S * 1.5 : pointer.x, ly = free ? cy - S * .35 + sin(a) * S * .55 : pointer.y;
    tend(); drift(); if (hush()) lead();
    else if (forming()) {                         // while the cat forms the star climbs around it, spinning the thread
      const u = clamp((clock - born) / (RISE + WEAVE), 0, 1), e = u * u * (3 - 2 * u), b = e * TAU * 2.2 + 2.4, r = S * (2 - 1.05 * e);
      const tx = cx + cos(b) * r, ty = floor - S * .1 + sin(b) * r * .2 - e * S * 2.15;
      star.x += (tx - star.x) * .2; star.y += (ty - star.y) * .2;
      if (random() < .7) sparks.push({ x: star.x, y: star.y, vx: random() * .8 - .4, vy: random() * .5, r: 2 + random() * 4, t: 0, life: .5 + random() * .8 });
    } else if (waking()) descend();
    else { star.x += (lx - star.x) * (free ? .05 : .28); star.y += (ly - star.y) * (free ? .05 : .28); }
    for (const p of sparks) { p.t += STEP; p.x += p.vx; p.y += p.vy; p.vx *= .97; p.vy = p.vy * .97 + .008; }
    sparks = sparks.filter(p => p.t < p.life);
    waves = waves.filter(w => clock - w.t < 1.6 && power(w) > 0);
    if (comet && clock - comet.t > 1.1) comet = null;
    if (clock > cometAt) { cometAt = clock + 7 + random() * 9; comet = { t: clock, x: W * (.2 + random() * .7), y: H * random() * .15, dx: -W * (.12 + random() * .15), dy: H * (.14 + random() * .12) }; }
    aim();
    ripple();
    // a pointer resting on the head is a caress: the cat shuts its eyes, blushes and purrs
    const onHead = name === 'cat' && awake && picked < 0 && !bloom && hypot(pointer.x - cx + S * .25, (pointer.y - cy + S * .5) * 1.15) < S * .72;
    petted = onHead ? petted + STEP : 0;
    joy += ((petted > .35 ? 1 : 0) - joy) * (petted > .35 ? .05 : .035);
    if (onHead) { const k = joy < .02 ? 1 : .08; hand[0] += (pointer.x - hand[0]) * k; hand[1] += (pointer.y - hand[1]) * k; }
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
    g.addColorStop(0, den.col.skin); g.addColorStop(.12, `color-mix(in srgb, ${den.col.skin} 45%, transparent)`);
    g.addColorStop(.45, `color-mix(in srgb, ${den.col.skin} 12%, transparent)`); g.addColorStop(1, 'transparent');
    ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // ---- glass: the planets, the star and the glints, drawn once per palette and then stamped ----
  const prism = (p, lamps = den.hues[0]) => { const l = lamps[3 + (Math.floor(p * 2) & 1)], s = [0, .33, .67].map(q => .5 + .5 * cos(TAU * (p + q))), m = s.map((v, i) => v * .55 + l[i] * .45), k = max(...m); return m.map(v => Math.round(v / k * 255)); };
  // the four colours of the place, one after another and round again: what the opening is painted with
  const wheel = p => { const c = den.dress.theme.inks, q = (p % 1 + 1) % 1 * 4, i = Math.floor(q), u = q - i, e = u * u * (3 - 2 * u); return hex(c[i]).map((v, k) => Math.round((v + (hex(c[(i + 1) % 4])[k] - v) * e) * 255)); };
  const stamp = (n, paint) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.translate(n / 2, n / 2); paint(x, n / 2); return c; };
  const disc = (x, r, stops, dx = 0, dy = 0, r0 = 0) => { const g = x.createRadialGradient(dx, dy, r0, dx, dy, r); stops.forEach(([p, c]) => g.addColorStop(p, c)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 200, 0, TAU); x.fill(); };
  let flare = null, beads = [], buds = [];
  function jewels() {
    flare = stamp(256, (x, R) => {
      disc(x, R * .5, [[0, 'rgba(255,255,255,.95)'], [.07, 'rgba(255,255,255,.5)'], [.3, `rgba(${prism(.6)},.12)`], [1, 'rgba(255,255,255,0)']]);
      x.globalCompositeOperation = 'lighter';
      for (const [a, l, w] of [[-.32, 1, 2.2], [-.32 + Math.PI / 2, .72, 2], [.5, .3, 1.3], [.5 + Math.PI / 2, .3, 1.3]]) for (const s of [0, Math.PI]) {
        x.save(); x.rotate(a + s); const g = x.createLinearGradient(0, 0, R * l, 0); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.25, `rgba(${prism(.05)},.45)`); g.addColorStop(.6, `rgba(${prism(.55)},.14)`); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.beginPath(); x.moveTo(0, -w); x.quadraticCurveTo(R * l * .2, -w * .3, R * l, 0); x.quadraticCurveTo(R * l * .2, w * .3, 0, w); x.fill(); x.restore();
      }
    });
    beads = HUES.map(p => bead(p, den.hues[0])); buds = [0, .25, .5, .75, .12].map(p => bead(p, den.hues[0], wheel));
  }
  const HUES = [0, .27, .52, .78, .1];
  function bead(p, lamps, paint = prism) {                       // a small bubble, in the light of a place
    return stamp(128, (x, R) => {
      const r = R * .62; x.save(); x.beginPath(); x.arc(0, 0, r, 0, TAU); x.clip();
      x.fillStyle = `rgba(${lamps[1].map(v => Math.round(v * 255))},.72)`; x.fillRect(-R, -R, R * 2, R * 2);
      for (let i = 0; i < 3; i++) { const a = TAU * (p + i / 3) + .6, c = paint(p + i * .29, lamps); disc(x, r * 1.25, [[0, `rgba(${c},.95)`], [.45, `rgba(${c},.4)`], [1, `rgba(${c},0)`]], cos(a) * r * .85, sin(a) * r * .85); }
      disc(x, r, [[0, 'rgba(0,0,0,0)'], [.8, 'rgba(255,255,255,0)'], [.95, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,.95)']]);
      disc(x, r * .55, [[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']], -r * .34, -r * .4);
      x.restore(); x.globalCompositeOperation = 'destination-over'; const c = paint(p + .1, lamps); disc(x, R, [[0, `rgba(${c},.55)`], [.6, `rgba(${c},.3)`], [1, `rgba(${c},0)`]]);
    });
  }
  const press2 = (img, x, y, r, a) => { ctx.globalAlpha = a; ctx.drawImage(img, x - r, y - r, r * 2, r * 2); };
  // One planet per save, on leaning orbits around the cat. The one that belongs to the selected save lights up.
  const ORBITS = [['pencil', .7, .05, .036, .4], ['orb', .82, .17, .055, 2.7], ['near', .92, -.05, .043, 4.4], ['branch', 1, .1, .034, 5.7]], up = [0, 0, 0, 0];
  function orrery(front) {
    const there = dawn * airy * (1 - .9 * close); if (there < .02 && !guest) return;
    const lean = -.16, cl = cos(lean), sl = sin(lean), oy = cy + S * .56;
    ORBITS.forEach(([save, reach, flat, size, from], i) => {
      const R = S * far * reach, q = .2 + flat, a = from + phase[i], spotAt = a => { const x = cos(a) * R, y = sin(a) * R * q; return [cx + x * cl - y * sl, oy + x * sl + y * cl]; };
      if (!front) up[i] += ((entry() === save ? 1 : 0) - up[i]) * .08;
      const own = marbles[i] ? marbles[i].lamps : undefined, c = prism(i * .27, own), g = ctx.createLinearGradient(cx - R, 0, cx + R, 0); [[0, .8], [.3, .08], [.62, .3], [1, .75]].forEach(([p, o], k) => g.addColorStop(p, `rgba(${k % 2 ? prism(i * .27 + .4) : c},${o})`));
      ctx.globalAlpha = there * (.3 + .5 * up[i]); ctx.strokeStyle = g; ctx.lineWidth = .8; ctx.beginPath(); ctx.ellipse(cx, oy, R, R * q, lean, front ? 0 : Math.PI, front ? Math.PI : TAU); ctx.stroke();
      if (sin(a) > 0 !== front) return;
      let [x, y] = spotAt(a); x += lean_[i][0]; y += lean_[i][1]; const puffed = clamp(swell[i], 0, 1.3), r = (S * size * 1.2 * (1 + .16 * sin(a)) * (1 + .5 * up[i]) * soft(0, 1, dawn * 2 - i * .25) * grown[i]) * (1 - puffed) + BIG() * puffed, o = (front ? 1 : .8) * (1 - .94 * close) * airy * (guest && guest.i === i && soap && soap.ready() ? 1 - soft(.05, .4, puffed) : 1);
      spots[i] = { x, y, r, front }; if (o < .01) return;
      if (save === 'near') { ctx.strokeStyle = `rgba(${c},.85)`; ctx.lineWidth = r * .22; ctx.globalAlpha = o * .55; ctx.beginPath(); ctx.ellipse(x, y, r * 2, r * .5, -.35, Math.PI, TAU); ctx.stroke(); }
      press2(marbles[i] || beads[i], x, y, r / .62, o);
      if (save === 'near') { ctx.globalAlpha = o * .9; ctx.beginPath(); ctx.ellipse(x, y, r * 2, r * .5, -.35, 0, Math.PI); ctx.stroke(); }
      if (save === 'branch') press2(marbles[i] || beads[4], x + cos(clock * .9) * r * 2, y + sin(clock * .9) * r * .7, r * .55, o);
      ctx.globalCompositeOperation = 'lighter'; press2(flare, x - r * .3, y - r * .35, r * (1.7 + 4 * up[i]) * (1 - .6 * min(1, puffed)), o * (.4 + .3 * sin(clock * .8 + i * 2) + .5 * up[i])); ctx.globalCompositeOperation = 'source-over';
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
    if (night > .01 && !den.su) { ctx.globalAlpha = .55 * night; ctx.fillStyle = '#04050d'; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = den.col.skin;
    ctx.globalCompositeOperation = 'lighter';
    halo(star.x, star.y, S * .8, .07 * airy);
    if (comet) {                                  // now and then something falls from the sky
      const u = (clock - comet.t) / 1.1, x = comet.x + comet.dx * u, y = comet.y + comet.dy * u;
      const g = ctx.createLinearGradient(x, y, x - comet.dx * .3, y - comet.dy * .3);
      g.addColorStop(0, den.col.skin); g.addColorStop(1, 'transparent');
      ctx.globalAlpha = sin(Math.PI * clamp(u, 0, 1)) * .8; ctx.strokeStyle = g; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - comet.dx * .3, y - comet.dy * .3); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    orrery(false);
  }

  // The eyes are not decided point by point, which would make them hop from cell to cell: they are shapes on the page,
  // an oval, the lid that crosses it and the glint, all with soft edges, and every character only gives way as much
  // as they cover it. Shut, an eye is a thick line that hangs like a hammock, or arches when the cat is happy.
  let eyes = null, snout = null, iris = new Float32Array(1), gleam = iris, rosy = iris, marked = [], rosed = [];
  // how much of each cell is there, and what it showed last, so that the outline fades instead of flickering
  let hold = iris, kept = iris, drawnAt = 0;
  function findEyes() {
    const { P } = cache.cat, on = (x, y) => { let z = 0, d = 9; for (let j = 0; j < COUNT * 3; j += 3) { if (P[j + 2] < .55) continue; const e = hypot(P[j] - x, P[j + 1] - y); if (e < d) { d = e; z = P[j + 2]; } } return [x, y, z]; };
    eyes = [-1, 1].map(s => ({ mid: on(s * EX, EY), l: on(s * EX - .115, EY), r: on(s * EX + .115, EY), t: on(s * EX, EY + .135), b: on(s * EX, EY - .135), from: on(s * .33 - .125, .33), to: on(s * .33 + .125, .33) }));
    snout = [on(-.09, .2), on(.09, .2), on(0, .255), on(0, .145)];
  }
  function look(there, ajar, happy, gx, gy) {     // there: how much of them is to be seen. ajar: how open, 0 to 1
    for (const at of marked) iris[at] = gleam[at] = 0; marked = []; for (const at of rosed) rosy[at] = 0; rosed = []; if (there < .01) return; if (!eyes) findEyes();
    const line = 1 - soft(.02, .5, ajar), under = soft(0, .45, ajar), lit = soft(.2, .7, ajar), dir = happy ? -1 : 1, unit = (cw + ch) / 2;
    for (const [side_, e] of eyes.entries()) {
      const seen_ = there * soft(.08, .36, cos(yaw + headYaw + (side_ ? .33 : -.33))); if (seen_ < .01) continue;      // turned away, there is no eye
      const at = k => { const [x, y] = aimed(e[k]); return [x / cw, y / ch]; }, l = at('l'), r = at('r'), t = at('t'), b = at('b'), from = at('from'), to = at('to');
      const X = (l[0] + r[0]) / 2, Y = (t[1] + b[1]) / 2, rx = max(.5, abs(r[0] - l[0]) / 2), ry = max(.5, abs(b[1] - t[1]) / 2), k = (rx + ry) / 2, half = max(.5, (to[0] - from[0]) / 2), mx = (from[0] + to[0]) / 2, my = (from[1] + to[1]) / 2, sag = clamp(half * .52, 0, 2.1), base = my + (happy ? .5 * sag - 1 : 1 - .5 * sag), rise = base - 1 - (Y - ry) + 1.6;
      const sx = X + (gx - .02) * S * 1.08 / cw, sy = Y - gy * S * 1.08 / ch, sr = .045 * S * 1.08 / unit;
      for (let w = max(0, Math.floor(min(Y - ry, base - sag) - 2)); w <= min(rows - 1, max(Y + ry, base + sag) + 2); w++) for (let c = max(0, Math.floor(min(X - rx, mx - half) - 2)); c <= min(cols - 1, max(X + rx, mx + half) + 2); c++) {
        const x = c + .5, y = w + .5, bow = sag * (1 - min(1, ((x - mx) / half) ** 2)), shut = base + dir * bow, edge = base - 1 + dir * bow * (1 - 1.6 * ajar) - ajar * rise;
        const oval = clamp((1 - hypot((x - X) / rx, (y - Y) / ry)) * k + .5, 0, 1), lid_ = soft(-1.15, 1.15, y - edge), below = 1 - (1 - under) * soft(.3, 1.7, y - shut), closed = clamp(min(w + 1, shut + 1) - max(w, shut - 1), 0, 1) * clamp(half + .5 - abs(x - mx), 0, 1) * line;
        const d = max(oval * lid_ * below, closed) * seen_; if (d < .01) continue; const at_ = w * cols + c; iris[at_] = d; gleam[at_] = clamp(sr - hypot((x - sx) * cw, (y - sy) * ch) / unit + .5, 0, 1) * lit * oval * seen_; marked.push(at_);
      }
    }
  }
  // The nose is a shape as well, for the same reason: it stays whole while the cat breathes and turns. A little
  // wider above than below, with round corners; at its edge the characters are only half as rosy.
  function blushed(there) {
    const seen_ = there * soft(.02, .3, cos(yaw + headYaw)); if (seen_ < .01) return; const [l, r, t, b] = snout.map(q => { const [x, y] = aimed(q); return [x / cw, y / ch]; });
    const X = (l[0] + r[0]) / 2, Y = (t[1] + b[1]) / 2, rx = max(1.2, abs(r[0] - l[0]) / 2), ry = max(.9, abs(b[1] - t[1]) / 2);
    for (let w = max(0, Math.floor(Y - ry - 1)); w <= min(rows - 1, Y + ry + 1); w++) for (let c = max(0, Math.floor(X - rx - 1)); c <= min(cols - 1, X + rx + 1); c++) {
      const y = (w + .5 - Y) / ry, x = (c + .5 - X) / (rx * (1.04 - .24 * clamp(y, -1, 1))), d = clamp((1 - (abs(x) ** 2.6 + abs(y) ** 2.6) ** (1 / 2.6)) * min(rx, ry) + .62, 0, 1) * seen_;
      if (d > .01) { const at = w * cols + c; rosy[at] = d; rosed.push(at); }
    }
  }
  // where a point of the head is on the page
  function aimed([x, y, z]) {
    const hs = sin(headYaw), hc = cos(headYaw), ps = sin(headPitch), pc = cos(headPitch), sy = sin(yaw), cyw = cos(yaw), sp = sin(.2), cp = cos(.2); let t; y -= .1; z -= .3; t = y * pc - z * ps; z = y * ps + z * pc; y = t + .1; t = x * hc + z * hs; z = z * hc - x * hs + .3; x = t; t = x * cyw + z * sy; z = z * cyw - x * sy; x = t; t = y * cp - z * sp; z = y * sp + z * cp; const f = 5 / (5 - z) * S; return [cx + x * f, cy - t * f];
  }
  const lum = new Float32Array(COUNT), hue = new Float32Array(COUNT), film = new Float32Array(COUNT);
  function draw() {      // everything is drawn through the same lens, so its orbits come closer with it
    if (close < .002) return drawn(); const far_ = [S, cx, cy], e = close * close * (3 - 2 * close), slim = W < 760; S *= 1 + (slim ? .08 : .62) * e; if (!slim) cy += (H * .5 + .3 * S - cy) * e; drawn(); [S, cx, cy] = far_;      // on a phone there is only room to turn around
  }
  function drawn() {
    paintSky();
    ctx = backCtx; ctx.clearRect(0, 0, W, H);
    heavens();
    ctx = frontCtx; ctx.clearRect(0, 0, W, H);
    depth.fill(-9); owner.fill(-1);
    const sy = sin(yaw), cyw = cos(yaw), pitch = .2, sp = sin(pitch), cp = cos(pitch);
    const hs = sin(headYaw), hc = cos(headYaw), ps = sin(headPitch), pc = cos(headPitch);
    const LX = (star.x - cx) / S, LY = (cy - star.y) / S, LZ = 1.35, dim = 1 - night * .4;
    const weaving = forming(), marks = born >= 0 && !moving ? tipsOf(now).map(i => i - i % every) : []; lights.length = 0;
    const fronts = waves.map(v => { const at = (clock - v.t) * 560; return { x: v.x, y: v.y, at, near: at > 60 ? (at - 60) ** 2 : -1, far: (at + 60) ** 2, lit: .45 * power(v) }; });
    const dyed = clock - popped, pale = !still && born >= 0 && (popped < 0 || dyed < 2.4), front = dyed * S * 1.5, band = S * .24;
    const purring = joy > .01, long = S * .62, hum = clock / 1.9;      // it purrs in light: slow rings of soap colour leave the hand and fade through the fur
    const thing = 1 - catness, breath = 1 + .014 * sin(clock * 1.8) * catness;
    for (let i = 0; i < COUNT; i += every) {
      const thread = weaving && i % 11 < every && done[i] > .002 && done[i] < .94;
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
      const px = cx + x * f, py = cy - y * f;
      if (thread) {                                // travelling points glide freely instead of snapping to the grid
        const e = done[i], a = soft(0, .1, e) * (1 - soft(.62, .94, e)) * (z < -.4 ? .4 : .9);
        put(px, py, 2 + (i % 5) + (e > .4 ? 1 : 0), 0, a, ch * 1.35);
        if (i % 77 < every) put(px, py, DOT, 0, a * .1, ch * 6);
        if (seen[i] < .02) continue;
      }
      let lit = 0;
      for (const v of fronts) { const dx = px - v.x, dy = py - v.y, m = dx * dx + dy * dy; if (m > v.near && m < v.far) lit += (1 - abs(Math.sqrt(m) - v.at) / 60) * v.lit; }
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
      const len = moving ? Math.sqrt(nx * nx + ny * ny + nz * nz) || 1 : 1; nx /= len; ny /= len; nz /= len;
      // a soft lamp that is always on keeps every face readable; the star adds the drama
      // glass: the rim gathers light, and the further a surface turns away the more colour it shows
      const rim = 1 - clamp(nz, 0, 1), curl = rim * rim;
      hue[i] = nz * .9 + ny * .45 + nx * .25 - y * .3 + x * .22 * thing + clock * .035; film[i] = clamp(.1 + 1.05 * curl + .3 * rim + .34 * thing, 0, .92);
      lum[i] = clamp((.21 + .2 * thing + .3 * curl * rim + (.1 + .22 * night) * q + .5 * max(0, nx * -.42 + ny * .38 + nz * .82) + .75 * max(0, (nx * lx + ny * ly + nz * lz) / Math.sqrt(ld)) / (1 + ld * .22)) * dim + lit + (moving ? .4 * sin(Math.PI * done[i]) : 0), 0, 1);
      if (purring) { const d = hypot(px - hand[0], py - hand[1]), c = .5 + .5 * cos((d / long - hum) * TAU), k = joy * c * c * max(0, 1 - d / (S * 2)); film[i] = min(.95, film[i] + .5 * k); hue[i] += .16 * k; lum[i] = min(1, lum[i] + .1 * k); }
      if (pale) { if (popped < 0) film[i] *= .4; else { const d = front - hypot(px - pop[0], py - pop[1]), k = soft(-band, band, d), edge = Math.exp(-((d / band) ** 2) * 2.4) * max(0, 1 - dyed / 2.2); film[i] = min(.95, film[i] * (.4 + .6 * k) + .5 * edge); hue[i] += .22 * edge; lum[i] = min(1, lum[i] + .3 * edge); } }
    }
    // close the pores: a cell that nobody owns, or through which something further back can be seen, borrows from the
    // cells at both sides of it, at most two apart, so the space between the legs and beside the ears stays open
    const sides = [[-1, 1], [-cols, cols], [-1, 2], [1, -2], [-cols, cols * 2], [cols, -cols * 2]]; if (close > .2) sides.push([-1, 3], [1, -3], [-cols, cols * 3], [cols, -cols * 3], [-2, 2]);      // seen from near, the same points lie farther apart
    for (let pass = moving ? 1 : close > .2 ? 5 : 3, more = true; pass-- && more;) {
      more = false;
      for (let at = cols * 3; at < owner.length - cols * 3; at++) {
        const z = owner[at] < 0 ? -9 : moving ? 9 : depth[at] + .3; if (!(depth[at - 1] > z || depth[at + 1] > z || depth[at - cols] > z || depth[at + cols] > z)) continue;
        for (const [p, q] of sides) { const a = at + p, b = at + q; if (depth[a] > z && depth[b] > z) { const from = depth[a] < depth[b] ? a : b; owner[at] = owner[from]; depth[at] = depth[from]; more = true; break; } }
      }
    }
    if (window.MERUW.extra && window.MERUW.extra.stand) window.MERUW.extra.stand({ W, H, S, cx, cy, floor, clock, star, put, RAMP, DOT, dim, gl: !!gl });
    const water = Math.round(floor / ch), gx = clamp(LX * .03, -.035, .035), gy = clamp(LY * .02 + .055, .03, .075);      // the star's glint in its eyes
    const turned = moving && !forming() ? (clock - changed) / 1.45 : -1, coming = now === cache.cat, there = born < 0 && !still || !cache.cat ? 0 : forming() ? soft(RISE + WEAVE * .5, RISE + WEAVE + .25, clock - born) : turned < 0 ? coming ? 1 : 0 : coming ? soft(.62, 1, turned) : before === cache.cat ? 1 - soft(0, .22, turned) : 0;
    look(there, coming || turned < 0 ? lid * (1 - soft(.1, .75, joy)) : 1, joy > .15, gx, gy); if (there > .01) blushed(there);
    // the gaps of its eyes are filled with dark, first of all, so they stay eyes whatever shines behind the cat
    let hollow = queued; const dark = (at, d = 1) => { if (hollow < queued0) { queue[hollow] = (at % cols + .5) * cw + ux[at]; queue[hollow + 1] = (Math.floor(at / cols) + .5) * ch + uy[at]; queue[hollow + 4] = .62 * seen[owner[at]] * d ** 1.5; hollow += FIELDS; } };
    if (gl && there > .01) for (let i = 0; i < 300 + 900 * close; i++) put(0, 0, DOT, 0, 0, ch * 3.1, -9, 0); const queued0 = queued;
    {
      const calm = !moving && !still && clock - drawnAt < .2, keep = Math.exp(-(clock - drawnAt) / .07); drawnAt = clock;
      for (let at = 0; at < owner.length; at++) {
        const i = owner[at];
        if (i < 0) {
          if (hold[at] === 0) continue; hold[at] = calm ? hold[at] * keep : 0; if (hold[at] < .03) { hold[at] = 0; continue; }
          const o = at * 6; put((at % cols + .5) * cw + ux[at], (Math.floor(at / cols) + .5) * ch + uy[at], kept[o], kept[o + 1], kept[o + 2] * hold[at], ch * 1.5, kept[o + 3], kept[o + 4]); continue;
        }
        const o = at * 6, used = calm && hold[at] > .5; hold[at] = calm ? 1 - (1 - hold[at]) * keep : 1;
        const m = done[i] > .5 ? now : before, P = m.P;       // colours and eyes change hands halfway
        let k = m.K[i], l = lum[i]; if (night > .01 && m.Q[i] > .5) l = max(l, (l * .45 + .36) * night);
        let blush = 0; if (k === CHEEK) { k = SKIN; blush = soft(.2, .95, joy); l = max(l, .7 * blush); }
        if (m === cache.cat) { if (k === TINT) k = SKIN; const n = rosy[at]; if (n > 0) { blush = max(blush, n); l = max(l, .66 * n); } }
        if (used) l += (kept[o + 5] - l) * keep; kept[o + 5] = l;      // its light settles, and so does the character it chooses
        let fur = 1;
        if (k === EYE) k = SKIN;
        if (iris[at] > 0 && m === cache.cat) {      // under an eye: round and dark with a glint
          const d = iris[at], g = gleam[at], hole = d * (1 - g); if (hole > .01) dark(at, hole); fur = max(1 - d, g); l += (1 - l) * g; film[i] *= 1 - g; if (fur < .015) continue; k = SKIN;
        }
        if (k === HOLE) { dark(at); continue; }
        const tint = k === TINT ? 1 : gl ? blush : Math.round(blush), a = seen[i] * fur * hold[at] * (1 - close * soft(.8, .97, at / cols / rows));
        if (seen[i] < 1) l *= .25 + .75 * seen[i];            // characters grow in: a dot, a dash, a full letter
        const c = at % cols, w = Math.floor(at / cols), g = used && abs(l * RAMP.length - kept[o] - .5) < .7 ? kept[o] : min(RAMP.length - 1, Math.floor(l * RAMP.length));
        if (l > .5 && (every > 1 ? !(c % 2 || w % 2) : (c + w) % 2)) put((c + .5) * cw + ux[at], (w + .5) * ch + uy[at], DOT, tint, (l - .4) * .13 * every * a, ch * 6.5, hue[i], min(1, film[i] + .35));
        put((c + .5) * cw + ux[at], (w + .5) * ch + uy[at], g, tint, (.4 + .6 * l) * a, ch * 1.5, hue[i], film[i]); kept[o] = g; kept[o + 1] = tint; kept[o + 2] = (.4 + .6 * l) * seen[i] * fur; kept[o + 3] = hue[i]; kept[o + 4] = film[i];
        const up = (water - w) * ch;              // the same characters again, upside down in the water
        if (up > -ch * 3 && up < S * 1.5 && a > .5) {
          const down = up * .5, f = 1 - max(0, up) / (S * 1.5);
          if ((water - w) % 2 === 0) put((c + .5) * cw + sin(down * .16 - clock * 2.2) * (1 + down * .06), floor + down + ch, g, tint, (.12 + .4 * l) * f * f * .75 * a * (1 - min(1, close * 1.6)), ch * 1.5, hue[i] + .15, min(1, film[i] + .3));
        }
      }
    }
    if (wake_.length || specks.length) ribbon(); if (hush()) prints();
    if (gl) { const b = bloom && bloom.t > .15 ? bloom : null, q = inks_[b ? 1 : 0]; gl.useProgram(q.prog); if (b) gl.uniform4f(q.uni('skirt'), b.x * scale, gl.canvas.height - b.y * scale, b.r * scale, (6 + .05 * b.r) * scale); }
    if (window.MERUW.extra && window.MERUW.extra.write) window.MERUW.extra.write(); flush(); ball();
    orrery(true);
    ctx.globalCompositeOperation = 'lighter';
    lights.forEach(([x, y], i) => { const glow = max(0, sin(clock * .55 + i * 2.1)) ** 3 * dim * soft(0, .5, dawn); if (glow > .02) press2(flare, x, y, S * (.16 + .2 * glow), glow * .8); });
    ctx.globalCompositeOperation = 'source-over';
    const nap = clock - moved - DOZE - 1;
    if (name === 'cat' && nap > 0 && !still) {
      ctx.fillStyle = den.col.skin;
      for (let i = 0; i < 3; i++) {
        const v = nap / 4.5 - i / 3; if (v < 0) continue;
        const u = v % 1;
        ctx.globalAlpha = sin(Math.PI * u) * .9;
        ctx.font = `${13 + u * 16}px "DotGothic16", monospace`;
        ctx.fillText('z', cx - S * (.35 + u * .55) + sin(u * 6) * 6, cy - S * (.95 + u * .25));
      }
    }
    if (hush()) tail(); ctx.fillStyle = den.col.skin;
    for (const p of sparks) { const u = p.t / p.life; ctx.globalAlpha = (1 - u) * .95; sparkle(p.x, p.y, p.r * (1 - u * .6)); }
    if (pointer.x < -1e3 || clock - moved > DOZE || forming() || waking() || hush()) { const glad = hush() ? begun < 0 ? 0 : soft(0, .4, clock - begun) : popped > 0 ? soft(.9, 2.6, clock - popped) : 1; const lone = popped > 0 && marbles[4], puffed = lone ? clamp(swell[4], 0, 1.3) : 0, k = lone ? airy * grown[4] * (guest && guest.i === 4 && soap && soap.ready() ? 1 - soft(.05, .4, puffed) : 1) : 1, r = 9.3 * (.6 + .4 * glad) * (1 - puffed) + BIG() * puffed; spots[4] = { x: star.x, y: star.y, r, front: true, lone }; press2(lone || buds[0], star.x, star.y, r / .62 * (lone ? grown[4] : 1), glad * k); ctx.globalCompositeOperation = 'lighter'; press2(flare, star.x - 3, star.y - 3, 46 + 5 * sin(clock * 2.3), glad * k); ctx.globalCompositeOperation = 'source-over'; }
    if (!hush() && foam.length) bubbles(); burstOf(); if (bloom) { ctx.globalCompositeOperation = 'lighter'; torn(bloom.x0, bloom.y0, bloom.r0, bloom.t - .15, guest.hues[0]); ctx.globalCompositeOperation = 'source-over'; } if (hush()) gloom(); ctx.globalAlpha = 1;
  }

  function frame(t) {
    bank = min(.1, bank + (t - last) / 1000); last = t;
    let steps_ = 0; while (bank >= STEP - .002) { bank -= STEP; steps_++; step(bank < STEP - .002); }      // a little early counts too: a screen is never exactly on time
    if (!steps_ && !hush()) { /* a fast screen asks more often than anything moves: this picture is the one it has */ }
    else if (hush() && begun >= 0) { const { x, y } = star; [star.x, star.y] = flown(clock - begun + max(0, bank)); wake_.push([star.x, star.y, clock]); draw(); wake_.pop(); star.x = x; star.y = y; } else draw();
    raf = requestAnimationFrame(frame); if (drop && !drop((performance.now() - dropped) / 1000)) drop = null;
    // too slow for this machine? paint the sky with fewer pixels; it is soft anyway
    if (t - since < 90) slow = slow * .95 + (t - since) * .05; since = t;      // longer gaps are the browser resting, not the page struggling
    if (clock > rest && slow > (pocket ? 19 : 22) && clock - eased > 2) {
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
  function quiet() { document.body.style.background = css(den.ink[0]); }     // the sky covers it: spare the page a gradient
  document.body.prepend(den.cv, backCv, glCv, frontCv);
  resize();
  if (typed) den.cv.style.visibility = backCv.style.visibility = 'hidden'; else if (den.su) quiet();
  if (still) { headYaw = .3; lid = lid2 = 1; for (let i = 0; i < 4; i++) deal(i); }
  gather();
  draw();
  // behind the intro: as soon as the sky is compiled, draw it once or twice in the dark, so that nothing is done for the first time in plain sight
  let tries = 0; (function rouse() { const { su } = den; if (!su || started && !still) return; if (den.planted && su.awake() && !su.dead()) { turn_ = -1; draw(); if (su.settled() && ++tries > 1) return; } setTimeout(rouse, 24); })();
  document.fonts.ready.then(() => { measure(); if (still) draw(); });
  document.fonts.load(`500 12px ${FACE}`).then(() => { press(); draw(); }, () => {});

  // a caption settles out of random characters
  const typing = new Map(), written = new Map(), spell = note => {
    if (still) return; if (!written.has(note)) written.set(note, note.textContent); cancelAnimationFrame(typing.get(note)); const text = written.get(note), t0 = performance.now();
    (function go() {
      const n = (performance.now() - t0) / 420 * text.length;
      note.textContent = n >= text.length ? text : text.slice(0, n) + [...text.slice(n)].map(c => c === ' ' ? c : RAMP[Math.floor(random() * RAMP.length)]).join('');
      if (n < text.length) typing.set(note, requestAnimationFrame(go));
    })();
  };
  window.MERUW.spell = spell;
  const links = [...document.querySelectorAll('#menu a')];      // works has no figure of its own: there the cat stays a cat
  let back = 0;
  links.forEach((a, i) => {
    const note = a.querySelector('small'), save = a.dataset.save || 'works';
    a.setAttribute('aria-label', a.querySelector('b').textContent + ': ' + note.textContent);
    const on = () => { clearTimeout(back); if (root.dataset.save !== save) spell(note); moved = clock; turnTo(a.dataset.save || 'cat'); root.dataset.save = save; };
    const off = () => { clearTimeout(back); back = setTimeout(() => { moved = clock; turnTo('cat'); delete root.dataset.save; }, 220); };
    let soon = 0; a.addEventListener('pointerenter', () => { clearTimeout(back); clearTimeout(soon); soon = setTimeout(on, 80); }); a.addEventListener('focus', on);      // a pointer that only crosses an entry on its way to another one changes nothing
    a.addEventListener('pointerleave', () => { clearTimeout(soon); off(); }); a.addEventListener('blur', off);
    a.addEventListener('keydown', e => {
      const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (d) { e.preventDefault(); links[(i + d + links.length) % links.length].focus(); }
    });
  });
  document.body.addEventListener('dragstart', e => e.preventDefault());
  addEventListener('keydown', e => { if (/^Arrow(Up|Down)$/.test(e.key) && !e.defaultPrevented && document.activeElement === document.body && links[0].getClientRects().length) { e.preventDefault(); links[0].focus(); } });
  addEventListener('pointermove', e => {
    if (drag != null && e.isTrusted && !e.buttons) drag = null;      // the button was released out of the window
    if (drag != null) { spin = (e.clientX - drag) * .009; yaw += spin; drag = e.clientX; }
    pointer.x = e.clientX; pointer.y = e.clientY; moved = clock;
    if (hush() && begun >= 0) { const q = trail[trail.length - 1]; if (!q || hypot(q.x - e.clientX, q.y - e.clientY) > S * .3) { trail.push({ x: e.clientX, y: e.clientY, t: clock }); if (trail.length > 2) trail.shift(); } }      // the water answers the pointer too
  });
  addEventListener('keydown', () => { if (hush() && line) touch = touch || line.from; });
  addEventListener('pointerdown', e => {
    if (hush()) { touch = [e.clientX, e.clientY]; return; }
    moved = clock; const onLink = e.target.closest && e.target.closest('a'), i = onLink || e.button ? -1 : bubbleAt(e.clientX, e.clientY, e.pointerType === 'mouse' ? 12 : 24);
    if (i >= 0 && holds[i]) { if (still) swap(i); else letOut(i, true); return; }
    pointer.x = e.clientX; pointer.y = e.clientY;
    tap(e.clientX, e.clientY);
    if (!onLink) drag = e.clientX;
  });
  function swap(i) {                              // without motion, one place simply gives way to the other
    invite(i); plant(guest); const w = guest; (function wait() { if (guest !== w) return; if (w.su && !w.su.awake() && !w.su.dead()) return setTimeout(wait, 40); moveIn(); aim(); draw(); })();
  }
  const release = e => { drag = null; if (e.pointerType !== 'mouse') pointer.x = pointer.y = -1e4; };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  root.addEventListener('pointerleave', () => { pointer.x = pointer.y = -1e4; });
  document.addEventListener('visibilitychange', run);
  addEventListener('resize', () => { resize(); draw(); });

  // for works-toys.js, which keeps its toys in MERUW.extra: whether the opening is over, a new picture, and that the menu has changed
  window.MERUW.visit = { lit: () => !hush(), paint() { aim(); draw(); }, room() { clearTimeout(back); turnTo('cat'); delete root.dataset.save; moved = clock; measure(); } };
  window.MERUW.awake = true; const start = () => { if (started) return; started = true; run(); wake(); };
  start();
})();
