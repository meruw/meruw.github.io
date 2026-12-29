/* meruw.dev: the about page.
 *
 * It opens out of the painted water: the pond of pond.js fills the window, and a ring (ripple.js), from where the visitor
 * touched the way here, wipes it away from the paper. The same pond waits at the foot of the page, where it grows when it
 * comes in sight, follows the hand, and changes with the light. Without WebGL, or without motion, the page is just there.
 */
(function () {
  'use strict';
  const M = window.MERUW, root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)').matches, foot = document.querySelector('.pond'), cv = document.createElement('canvas'), pond = M.pond ? M.pond(cv) : null;
  const show = () => root.classList.remove('typing'), dark = () => root.dataset.now === 'dark' ? 1 : 0, ease = u => u * u * (3 - 2 * u); cv.setAttribute('aria-hidden', 'true');

  // ---- the water at the foot ----
  let seen = false, grown = 0, t = 0, last = 0, raf = 0, next = 4, hand = null;
  function fit() { const { width, height } = foot.getBoundingClientRect(); pond.size(width, height, false); if (still || !seen) paint(); }
  function paint() { pond.draw(t, still ? 1 : 1 - (1 - grown) ** 2.2, dark()); }
  function live(ms) {
    raf = seen ? requestAnimationFrame(live) : 0; if (ms - last < 30) return; const dt = Math.min(.05, (ms - last) / 1000); last = ms; t += dt; grown = Math.min(1, grown + dt / 3.4);
    if (t > next && grown > .8) { const { width, height } = foot.getBoundingClientRect(); pond.touch(width * (.1 + .8 * Math.random()), height * (.5 + .4 * Math.random()), .7); next = t + 5 + 5 * Math.random(); } paint();
  }
  function settle() {
    if (!pond || pond.dead) return foot.classList.add('dry'); foot.append(cv); fit(); new ResizeObserver(fit).observe(foot); addEventListener('light', paint); if (still) { const wait = () => { if (!pond.draw(0, 1, dark()) && !pond.dead) setTimeout(wait, 60); }; return wait(); }
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf) { last = performance.now(); raf = requestAnimationFrame(live); } }, { threshold: .12 }).observe(foot);
    const here = e => { const r = foot.getBoundingClientRect(); return [e.clientX - r.x, e.clientY - r.y]; };
    foot.addEventListener('pointermove', e => { const [x, y] = here(e); if (hand && Math.hypot(x - hand[0], y - hand[1]) < 46) return; hand = [x, y]; if (grown > .6 && y > foot.clientHeight * .3) pond.touch(x, y, .4); }); foot.addEventListener('pointerdown', e => { if (!e.target.closest('a')) pond.touch(...here(e), 1.25); });
  }

  // ---- the address ----
  // Opening a mail program is a surprise for whoever has none: a click takes the address along instead. The address itself
  // says so, in its own size: its letters roll over into the notice, its envelope into a tick, and a moment later they roll back.
  const mine = document.querySelector('.mine'), word = mine.querySelector('.word'), mark = mine.querySelector('.mark-at'), aloud = mine.parentNode.querySelector('[role=status]'), address = word.textContent; let now = address, told = 0, turn = 0;
  const letters = (text, from, to) => [...text].map((c, i) => { const el = document.createElement('i'); el.textContent = c; el.animate([{ transform: `translateY(${from}em)` }, { transform: `translateY(${to}em)` }], { duration: 460, delay: i * 14, easing: 'cubic-bezier(.3, .7, .2, 1)', fill: 'both' }); return el; });
  function say(text) {
    if (text === now) return; const old = now, x = mark.offsetLeft, done = text !== address, me = ++turn; now = text; word.textContent = text; aloud.textContent = done ? text : ''; mine.classList.toggle('told', done); mark.toggleAttribute('data-done', done); mark.dispatchEvent(new Event('mark')); if (still) return;
    mark.animate([{ transform: `translateX(${x - mark.offsetLeft}px)` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.3, .7, .2, 1)' });
    const gone = document.createElement('span'); gone.className = 'gone'; gone.append(...letters(old, 0, -1.3)); word.replaceChildren(...letters(text, 1.3, 0), gone); word.style.clipPath = 'inset(-.12em -100vw)';
    setTimeout(() => { if (turn === me) { word.textContent = text; word.style.clipPath = ''; } }, 480 + 14 * Math.max(old.length, text.length));
  }
  mine.addEventListener('click', async e => {
    if (!navigator.clipboard || e.ctrlKey || e.metaKey) return; e.preventDefault(); try { await navigator.clipboard.writeText(address); } catch { return void (location.href = mine.href); }
    say('Copied to clipboard'); clearTimeout(told); told = setTimeout(say, 3000, address);
  });

  // ---- the way in ----
  // From the home page the water is already there: its picture is behind this page (see the head of it, and dither.js), and
  // the ring opens it at once. For whoever comes straight here the pond opens first, in a circle, out of the bare paper.
  const sea = window.SEA, dry = () => { root.style.background = ''; show(); settle(); }; if (!root.classList.contains('typing') || !pond || !M.ripple) return dry();
  const [x, y] = sea ? [sea.x, sea.y] : [innerWidth * .5, innerHeight * .42], since = performance.now(), night = dark(), far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 90, OPEN = .8, REST = .25;
  function part(water, w, h) {
    const k = Math.min(devicePixelRatio || 1, 1.5), film = document.createElement('canvas'); film.width = Math.round(innerWidth * k); film.height = Math.round(innerHeight * k); const g = film.getContext('2d'), z = film.width / innerWidth; g.imageSmoothingEnabled = false; g.drawImage(water, 0, 0, w * z, h * z);
    const ring = M.ripple(film, x, y); if (!ring) return dry(); ring(0); document.body.append(M.ripple.canvas); root.style.background = ''; show(); cv.className = ''; settle(); const t1 = performance.now();
    requestAnimationFrame(function open() { if (ring((performance.now() - t1) / 1000)) requestAnimationFrame(open); });
  }
  const late = most => performance.now() - since > most || document.hidden;
  if (sea) { const picture = new Image(); picture.src = sea.url; return picture.decode().then(function wait() { if (late(2600)) return dry(); if (!M.ripple.ready()) return setTimeout(wait, 12); part(picture, sea.dw, sea.dh); }, dry); }
  (function wait() {
    if (pond.dead || late(1500)) return dry(); if (!pond.ready || !M.ripple.ready()) return setTimeout(wait, 16);
    pond.size(innerWidth, innerHeight, true); pond.touch(x, y, 1.3); pond.open(x, y, 0); pond.draw(0, 1, night); cv.className = 'sea'; document.body.append(cv); let t0 = 0;
    requestAnimationFrame(function under(ms) {
      t0 = t0 || ms; const s = (ms - t0) / 1000, u = Math.min(1, s / OPEN); if (u < 1) pond.open(x, y, far * u * (.35 + .65 * u)); else pond.open(); pond.draw(s, 1, night); if (s < OPEN + REST) return requestAnimationFrame(under);
      part(cv, parseFloat(cv.style.width), parseFloat(cv.style.height));
    });
  })();
})();
