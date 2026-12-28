/* meruw.dev: a small mark beside each title of the about page.
 *
 * They are made like the cat in the header: a few squares in the colour of the text, and one in rose. A mark stands still.
 * It makes one short gesture when it comes in sight and when somebody is over its section, and goes back to where it was.
 */
(function () {
  'use strict';
  const { round, floor, max, min, sin } = Math, still = matchMedia('(prefers-reduced-motion: reduce)').matches, ROSE = '#e58aa6', BEAT = 1000 / 12;
  const CLOUD = ['....###......', '..######.##..', '.###########.', '#############', '#############', '.###########.'];
  const PAD = ['..###.....###..', '.#############.', '###.#######.###', '##...#####.#.##', '###.#######.###', '###############', '####.......####', '.##.........##.'];
  const CAT = ['.#....#', '.##..##', '.######', '.######', '.######', '..####.', '.######', '.######', '########', '########', '########'], TAILS = [[[8, 10], [9, 10], [10, 9], [10, 8], [11, 7]], [[8, 10], [9, 10], [10, 10], [11, 9], [11, 8]], [[8, 10], [9, 10], [10, 10], [11, 10], [12, 9]]];
  const BOTTLE = ['..####..', '..####..', '...##...', '########', '#......#', '#......#', '########', '########', '########', '########'];
  const DOTS = [[0, 1], [1, 6], [2, 3], [3, 7], [4, 0], [5, 5], [6, 2], [7, 4], [8, 5], [9, 3]];

  // Each one: its width and height in squares, how long its gesture takes, and how it looks at a moment of it (null at rest).
  // `put(picture, x, y)` lays rows of squares down, `dot(x, y)` one of them; the third argument makes it the rose one.
  const MARKS = {
    // scattered dots fall into one line
    thread: { w: 18, h: 8, long: 2.4, draw({ dot }, t) {
      DOTS.forEach(([x, y], i) => { const k = t === null ? 0 : max(0, min(1, (t - i * .07) * 3)) * (1 - max(0, min(1, (t - 1.8 - i * .02) * 4))); dot(x, round(y + (4 - y) * k)); }); for (let x = 10; x < 17; x++) dot(x, 4); dot(17, 4, true);
    } },
    // a little rain
    cloud: { w: 13, h: 11, long: 2, draw({ dot, put }, t) {
      put(CLOUD, 0, 0); if (t === null) return dot(6, 8, true), dot(6, 9, true); [[3, .5], [6, 0], [10, 1.1]].forEach(([x, late], i) => { const y = 6 + floor((t * 9 + 2 - late * 4) % 6); if (t > late * .4 && y < 11) { dot(x, y, i === 1); if (y < 10) dot(x, y + 1, i === 1); } });
    } },
    // two notes, one after the other
    notes: { w: 11, h: 12, long: 2, draw({ dot, put }, t) {
      const at = i => t === null ? 0 : floor(t * 4) % 2 === i ? -1 : 0, a = 3 + at(0), b = 1 + at(1); for (let x = 3; x < 11; x++) { const y = round(a + (b - a) * (x - 3) / 7); dot(x, y); dot(x, y + 1); } for (let y = a; y < a + 7; y++) dot(3, y); for (let y = b; y < b + 7; y++) dot(10, y);
      put(['.##', '###', '##.'], 1, a + 6); put(['.##', '###', '##.'], 8, b + 6, true);
    } },
    // a button is pressed
    pad: { w: 15, h: 9, long: 1.5, draw({ dot, put }, t) {
      const n = t === null ? 0 : floor(t * 8), down = n % 4 === 1, y = down ? 1 : 0; put(PAD, 0, y); if (!down) dot(11, 3 + y, true);
    } },
    // a brush leaves a line behind
    brush: { w: 17, h: 11, long: 1.7, draw({ dot }, t) {
      const x = t === null ? 11 : min(11, floor(t * 8)), way = q => 9 + round(sin(q * .9) * .8), y = way(x); for (let q = 0; q < x; q++) dot(q, way(q)); dot(x, y, true); dot(x + 1, y - 1, true); for (let i = 2; i < 6; i++) { dot(x + i, y - i); if (i > 2) dot(x + i - 1, y - i); } dot(x + 1, y - 2);
    } },
    // the tail moves
    cat: { w: 13, h: 11, long: 2, draw({ dot, put }, t) {
      put(CAT, 0, 0); dot(4, 5, true); const swing = [0, 1, 2, 2, 1, 0, 0, 1, 2, 1, 0]; for (const [x, y] of TAILS[t === null ? 0 : swing[floor(t * 6) % 11]]) dot(x, y);
    } },
    // one breath of it
    bottle: { w: 15, h: 10, long: 1.8, draw({ dot, put }, t) {
      put(BOTTLE, 0, 0); if (t === null) return dot(7, 1, true); const far = t * 7; dot(7, 1, true); for (const [x, y, late] of [[9, 1, 0], [10, 0, 1], [11, 2, 2], [12, 1, 3], [13, 0, 4], [14, 2, 5]]) if (far > late && far < late + 4) dot(x, y);
    } }
  };

  for (const span of document.querySelectorAll('[data-mark]')) {
    const mark = MARKS[span.dataset.mark]; if (!mark) continue; const cv = document.createElement('canvas'), g = cv.getContext('2d'), k = devicePixelRatio || 1, cell = max(1, round((+span.dataset.cell || 2) * k)) / k; let t0 = 0, timer = 0;
    cv.width = mark.w; cv.height = mark.h; cv.style.width = mark.w * cell + 'px'; cv.style.height = mark.h * cell + 'px'; span.setAttribute('aria-hidden', 'true'); span.append(cv);
    function draw(t) { const ink = getComputedStyle(span).color, dot = (x, y, rose) => { g.fillStyle = rose ? ROSE : ink; g.fillRect(x, y, 1, 1); }, put = (rows, x, y, rose) => rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') dot(x + i, y + j, rose); }); g.clearRect(0, 0, mark.w, mark.h); mark.draw({ dot, put }, t); }
    function step() { const t = (performance.now() - t0) / 1000, on = t < mark.long; draw(on ? t : null); timer = on ? setTimeout(step, BEAT) : 0; }
    const play = () => { if (still || timer) return; t0 = performance.now(); step(); };
    draw(null); addEventListener('light', () => { if (!timer) requestAnimationFrame(() => draw(null)); }); (span.closest('section') || span).addEventListener('pointerenter', play); new IntersectionObserver(([e], me) => { if (e.isIntersecting) { me.disconnect(); setTimeout(play, 350); } }, { threshold: 1, rootMargin: '0px 0px -12% 0px' }).observe(span);
  }
})();
