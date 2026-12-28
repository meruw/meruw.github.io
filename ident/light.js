/* meruw.dev: day or night on the pages of paper.
 *
 * The system's setting decides until the switch is touched; from then on the choice is kept in this browser. The new
 * light spreads from the switch like a ring on water, where the browser can do that, and just changes where it cannot.
 */
(function () {
  'use strict';
  const root = document.documentElement, night = matchMedia('(prefers-color-scheme: dark)'), still = matchMedia('(prefers-reduced-motion: reduce)'), nav = document.querySelector('header.site nav'), b = document.createElement('button');
  const now = () => root.dataset.theme || (night.matches ? 'dark' : 'light');
  b.className = 'light'; b.type = 'button'; b.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 .8a7.2 7.2 0 0 1 0 14.4z" fill="currentColor"/></svg>'; nav.append(b);
  function show() { root.dataset.now = now(); b.setAttribute('aria-label', now() === 'dark' ? 'Switch to day' : 'Switch to night'); b.title = b.getAttribute('aria-label'); dispatchEvent(new CustomEvent('light', { detail: now() })); }
  function turn() { root.dataset.theme = now() === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('light', root.dataset.theme); } catch {} show(); }
  b.addEventListener('click', () => {
    if (!document.startViewTransition || still.matches || root.dataset.ripple === undefined) return turn();
    const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(turn).ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 750, easing: 'cubic-bezier(.35, 0, .25, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  });
  night.addEventListener('change', show); show();
})();
