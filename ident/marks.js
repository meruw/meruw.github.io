/* meruw.dev: a small mark beside each title of the about page, and beside each link at its foot.
 *
 * They are made like the cat in the header: a few squares in the colour of the text, and one in rose. A mark stands still.
 * It makes one short gesture when it comes in sight and when somebody is over its section or its link, and goes back to where it was.
 */
(function () {
  'use strict';
  const { round, floor, max, min, sin } = Math, still = matchMedia('(prefers-reduced-motion: reduce)').matches, ROSE = '#e58aa6', BEAT = 1000 / 12;
  const CLOUD = ['....###......', '..######.##..', '.###########.', '#############', '#############', '.###########.'];
  const PAD = ['..###.....###..', '.#############.', '###.#######.###', '##...#####.#.##', '###.#######.###', '###############', '####.......####', '.##.........##.'];
  const CAT = ['.#....#', '.##..##', '.######', '.######', '.######', '..####.', '.######', '.######', '########', '########', '########'], TAILS = [[[8, 10], [9, 10], [10, 9], [10, 8], [11, 7]], [[8, 10], [9, 10], [10, 10], [11, 9], [11, 8]], [[8, 10], [9, 10], [10, 10], [11, 10], [12, 9]]];
  const BOTTLE = ['..####..', '..####..', '...##...', '########', '#......#', '#......#', '########', '########', '########', '########'];
  const DOTS = [[0, 1], [1, 6], [2, 3], [3, 7], [4, 0], [5, 5], [6, 2], [7, 4], [8, 5], [9, 3]];

  // the links at the foot
  const FACE = ['#.......#', '##.....##', '#########', '##.###.##', '##.###.##', '####o####', '.#######.'], SHUT = FACE.map((row, j) => j === 3 ? '#########' : row);
  const SHEET = ['#####..', '######.', '#######', '#######', '#######', '#######', '#######', '#######', '#######'], LINES = [[3, 1, 3], [5, 1, 5], [7, 1, 4]], PILES = [1, 3, 2, 4, 3];
  const TREE = ['.#.......', '###......', '.#.....#.', '.#....###', '.#.....#.', '.#....#..', '.#####...', '###......', '.#.......'], WAY = [[1, 7], [1, 6], [3, 6], [5, 6], [6, 5], [7, 4], [7, 3]];
  const STEM = ['...#...', '.#.#...', '.###.#.', '...###.', '...#...'], OPEN = ['.##.##.', '#######', '.##o##.', '#######', '.##.##.', ...STEM], HALF = ['.......', '..#.#..', '.##o##.', '..#.#..', '.......', ...STEM], BUD = ['.......', '.......', '...o...', '...#...', '...#...', ...STEM];
  const YARN = ['..####..', '.######.', '###.####', '##.###.#', '#.###.##', '####.###', '.##.###.', '..####..'], ROLLED = ['..####..', '.###.##.', '########', '#.###.##', '##.###.#', '###.####', '.####.#.', '..####..'];
  const WINGS = ['##.....##', '###...###', '####.####', '.###o###.', '..##.##..', '.###.###.', '.##...##.'], FOLDED = ['.........', '..#...#..', '..##.##..', '...#o#...', '...#.#...', '..##.##..', '..#...#..'];
  const LETTER = ['###########', '#.#######.#', '##.#####.##', '###.###.###', '####.o.####', '###########', '###########', '###########'], TORN = ['.....#.....', '....#.#....', '...#...#...', '##.......##', '###.....###', '####...####', '#####o#####', '###########', '###########', '###########', '###########'], TICK = ['.........#o', '........###', '.......###.', '##....###..', '###..###...', '.######....', '..####.....', '...##......'];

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
    // two notes, one after the other. While a song plays (see now.js) they hop instead, twice and a rest, and the second time a small one gets loose
    notes: { w: 11, h: 12, long: 2, over: 8, side: 5, dance: 1.7, draw({ dot, put, at: move }, t, done, kept) {
      if (kept) { const k = t % .85 / .5, hop = t < 1.35 && k < 1 ? round(16 * k * (1 - k)) : 0, up = t - .95, lean = hop ? t < .85 ? 0 : 1 : -1; if (up > 0 && up < .7) { const y = -round(1 + up * 9), x = 12 + round(up * 3); if (up < .5) { dot(x + 1, y - 2, true); dot(x + 1, y - 1, true); } dot(x + 1, y, true); if (up < .5) dot(x, y, true); } move(0, -hop); if (lean >= 0) t = lean / 4 + .01; else t = null; }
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
    } },
    // it blinks
    face: { w: 9, h: 7, long: 1, draw({ put }, t) { put(t !== null && floor(t * 8) % 4 === 1 ? SHUT : FACE, 0, 0); } },
    // the days pile up, as in the list of notes
    piles: { w: 9, h: 7, long: 1.3, draw({ dot }, t) { PILES.forEach((n, x) => { for (let i = 0; i < n; i++) if (t === null || t * 14 > x * 2 + i) dot(x * 2, 6 - i * 2, x === 3 && i === 2); }); } },
    // it is written, line by line
    sheet: { w: 7, h: 9, long: 1.4, draw({ put, hole, dot }, t) { put(SHEET, 0, 0); let n = 0; for (const [y, x, w] of LINES) for (let i = 0; i < w; i++) if (t === null || t * 12 > n++) hole(x + i, y); dot(5, 3, true); } },
    // one leaves the trunk and comes to the end of its branch
    tree: { w: 9, h: 9, long: 1.1, draw({ put, dot }, t) { put(TREE, 0, 0); dot(...WAY[t === null ? 6 : min(6, floor(t * 8))], true); } },
    // it opens
    flower: { w: 7, h: 10, long: 1, draw({ put }, t) { put(t === null || t > .55 ? OPEN : t > .28 ? HALF : BUD, 0, 0); } },
    // it rolls to the end of its thread and back
    yarn: { w: 11, h: 8, long: 1.4, draw({ put, dot }, t) { const x = t === null ? 0 : round(sin(min(1, t / 1.3) * 3.14) * 3); for (let i = 0; i < 11; i++) if (i < x + 2 || i > x + 6) dot(i, 7, true); put(x & 1 ? ROLLED : YARN, x, 0); } },
    // the same ball without its thread, for the page that is not there
    ball: { w: 14, h: 8, long: 1.6, draw({ put, dot }, t) { const x = t === null ? 0 : round(sin(min(1, t / 1.5) * 3.14) * 6); for (let i = 0; i < x + 2; i++) dot(i, 7, true); put(x & 1 ? ROLLED : YARN, x, 0); } },
    // two beats of the wings
    wings: { w: 9, h: 7, long: 1.1, draw({ put }, t) { put(t !== null && floor(t * 7) % 2 === 0 && t < 1 ? FOLDED : WINGS, 0, 0); } },
    // the picture of now slides over the one of before
    before: { w: 10, h: 8, long: 1.3, draw({ box, hole, dot }, t) { const k = t === null ? 0 : round(sin(min(1, t / 1.2) * 3.14) * 3); box(0, 0, 7, 6); for (let y = 1; y < 5; y++) for (let x = 1; x < 6; x++) hole(x, y); for (let y = 1 - k; y < 8 - k; y++) for (let x = 2 - k; x < 10 - k; x++) if (x >= 0 && y >= 0) hole(x, y); box(3 - k, 2 - min(k, 2), 7, 6); dot(8 - k, 3 - min(k, 2), true); } },
    // it opens for a moment; and once the address is copied it is a tick, drawn from left to right
    letter: { w: 11, h: 11, long: 1.2, draw({ put }, t, done) { if (done) put(TICK.map(row => row.slice(0, t === null ? 11 : floor(t * 28))), 0, 3); else if (t !== null && t > .15 && t < 1) put(TORN, 0, 0); else put(LETTER, 0, 3); } }
  };

  for (const span of document.querySelectorAll('[data-mark]')) {
    const mark = MARKS[span.dataset.mark]; if (!mark) continue; const cv = document.createElement('canvas'), g = cv.getContext('2d'), k = devicePixelRatio || 1, cell = max(1, round((+span.dataset.cell || 2) * k)) / k; let t0 = 0, timer = 0, kept = false;
    const over = mark.over || 0, side = mark.side || 0; cv.width = mark.w + side; cv.height = mark.h + over; cv.style.width = cv.width * cell + 'px'; cv.style.height = cv.height * cell + 'px'; if (over) cv.style.margin = `${-over * cell}px ${-side * cell}px 0 0`; span.setAttribute('aria-hidden', 'true'); span.append(cv);
    function draw(t) { const ink = getComputedStyle(span).color, dot = (x, y, rose) => { g.fillStyle = rose ? ROSE : ink; g.fillRect(x, y, 1, 1); }, put = (rows, x, y, rose) => rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') dot(x + i, y + j, rose || row[i] === 'o'); }), hole = (x, y) => g.clearRect(x, y, 1, 1), box = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j); }; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.translate(0, over); mark.draw({ dot, put, hole, box, at: (x, y) => g.translate(x, y) }, t, span.hasAttribute('data-done'), kept && t !== null); }
    function step() { let t = (performance.now() - t0) / 1000; const on = kept || t < mark.long; if (kept) t %= mark.dance || mark.long; draw(on ? t : null); timer = on ? setTimeout(step, BEAT) : 0; }
    const play = () => { if (still || timer) return; t0 = performance.now(); step(); };
    span.keep = on => { if (on === kept) return; kept = on; clearTimeout(timer); timer = 0; draw(null); if (on) play(); };      // the gesture does not stop while `on`
    draw(null); addEventListener('light', () => { if (!timer) requestAnimationFrame(() => draw(null)); }); const near = span.closest('a, section, main') || span; near.addEventListener('pointerenter', play); near.addEventListener('focus', play); span.addEventListener('mark', () => { clearTimeout(timer); timer = 0; draw(null); play(); }); new IntersectionObserver(([e], me) => { if (e.isIntersecting) { me.disconnect(); setTimeout(play, 350 + (+span.dataset.late || 0)); } }, { threshold: 1, rootMargin: '0px 0px -12% 0px' }).observe(span);
  }
})();
