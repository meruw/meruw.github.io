/* meruw.dev home page: how a place comes to life.
 *
 * When the ring opens the page (ripple.js), or a bubble lets out the place it holds, some places still have something
 * to do. In most of these everything is there from the first moment and only one thing moves: the flowers open, a
 * light crosses the sky. In a few the whole place begins as the edge goes by. The rest are simply there. This file
 * says which is which, and keeps the time: how long ago the edge went over a point, for the shaders (GLSL, set by
 * the uniforms of `now`) and for the scripts (`since`).
 *
 * Everything is measured in window heights and seconds.
 */
(function () {
  'use strict';
  // 1: all of it grows. 2: it is there, and its light comes or its flowers open; what follows the point is how open the flowers are at first: 2.05, buds; 2.5, half open and still pale; 2.8, almost open
  const HOW = { ribbon: 1, grand: 1, gilded: 1, lotus: 1, orbit: 1, field: 2.5, garden: 2.84, iris: 2.78, anemone: 2.78, pond: 2, opal: 2, dew: 2, mirror: 2, cape: 2, glint: 2, drift: 2, jewel: 2, halo: 2, drops: 2.05, blossom: 2 };
  // spring: where it began, and how long ago
  // pace: the edge reaches a distance d after z * ((d - x) / y) ^ w seconds. young: which of these it is, and 0 once it is over
  // nest: where the cat is going to be, its size, and how long whatever stands behind it waits for it
  const GLSL = `uniform vec3 spring; uniform vec4 pace, nest; uniform float young;
    bool whole() { return young > .5 && young < 1.5; }
    float passed(vec2 p) { return young < .5 ? 99. : spring.z - pace.z * pow(max((length(p - spring.xy) - pace.x) / pace.y, 0.), pace.w); }      // since the edge went by, for the air itself
    float since(vec2 p) { vec2 q = (p - nest.xy) / nest.z; return passed(p) - nest.w * exp(-dot(q, q) * 1.2); }      // and for the things in it
    float pop(float t) { return t <= 0. ? 0. : t > 9. ? 1. : 1. - exp(-2.8 * t) * cos(3.4 * t); }      // nothing, then a little too much, then right
    float grown(float t, float n) { return smoothstep(0., n, t); }
    float fresh(float t) { return t <= 0. || t > 9. ? 0. : exp(-2.4 * t) * smoothstep(0., .12, t); }      // the light it arrives with
  `;
  const DONE = { spring: [0, 0, 99], pace: [0, 1, 0, 1], nest: [0, 0, 1, 0], young: 0 }, LAST = 6.4;
  const now = (b, clock) => { if (!b) return DONE; const t = clock - b.t; return t > b.pace[2] + LAST ? DONE : { spring: [b.x, b.y, t], pace: b.pace, nest: b.nest || DONE.nest, young: b.how }; };
  const since = (s, x, y) => s.young ? s.spring[2] - s.pace[2] * Math.max((Math.hypot(x - s.spring[0], y - s.spring[1]) - s.pace[0]) / s.pace[1], 0) ** s.pace[3] : 99;
  const pop = t => t <= 0 ? 0 : t > 9 ? 1 : 1 - Math.exp(-2.8 * t) * Math.cos(3.4 * t), grown = (t, n) => { const v = Math.min(1, Math.max(0, t / n)); return v * v * (3 - 2 * v); };
  window.MERUW = window.MERUW || {}; window.MERUW.birth = { HOW, GLSL, DONE, now, since, pop, grown };
})();
