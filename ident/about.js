/* meruw.dev: the about page.
 *
 * It opens under water: the pond of pond.js fills the window, something falls in where the visitor came from, and a ring
 * (ripple.js) wipes the water away from the paper. The same pond waits at the foot of the page, where it grows when it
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

  // ---- the way in ----
  if (!root.classList.contains('typing') || !pond || !M.ripple) { show(); return settle(); }
  let from = null; try { from = sessionStorage.getItem('from'); sessionStorage.removeItem('from'); } catch {}
  const [x, y] = from ? from.split(',').map((v, i) => v * [innerWidth, innerHeight][i]) : [innerWidth * .5, innerHeight * .42], since = performance.now(), night = dark();
  (function wait() {
    if (pond.dead || performance.now() - since > 2600 || document.hidden) { show(); return settle(); } if (!pond.ready || !M.ripple.ready()) return setTimeout(wait, 16);
    cv.className = 'sea'; document.body.append(cv); pond.size(innerWidth, innerHeight, true); pond.draw(0, 1, night); cv.animate([{ opacity: 0 }, { opacity: 1 }], 420); let t0 = 0, fell = false;
    requestAnimationFrame(function under(ms) {
      t0 = t0 || ms; const s = (ms - t0) / 1000; if (s > .3 && !fell) { fell = true; pond.touch(x, y, 1.3); } pond.draw(s, 1, night); if (s < .78) return requestAnimationFrame(under);
      const k = Math.min(devicePixelRatio || 1, 1.5), film = document.createElement('canvas'); film.width = Math.round(innerWidth * k); film.height = Math.round(innerHeight * k); const g = film.getContext('2d'), z = film.width / innerWidth; g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, parseFloat(cv.style.width) * z, parseFloat(cv.style.height) * z);
      const ring = M.ripple(film, x, y); if (!ring) { show(); return settle(); } ring(0); document.body.append(M.ripple.canvas); show(); cv.className = ''; settle(); const t1 = performance.now();
      requestAnimationFrame(function open() { if (ring((performance.now() - t1) / 1000)) requestAnimationFrame(open); });
    });
  })();
})();
