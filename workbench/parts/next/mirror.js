  // ---- roses under the water, looking up: the wood comes through the surface in ripples, and the surface gives the roses back ----
  // Three things, from far to near: the wood and its light, torn into bands by the waves; the roses as the surface repeats them, upside down and torn by the same waves; the roses themselves, in dark water.
  // A rose painted petal by petal, from the ones behind to the ones in front. Each petal goes from its root to its tip between two lines, and says how light it is there:
  // rows from root to tip, each with its left, middle and right; 0 the deepest fold, .3 shade, .6 pink, .9 pale, over 1 burnt by the sun. The light comes from above: what looks up is almost white, what looks down is a dull mauve.
  // Rules make regular flowers; these are the ones of the picture, so each has its own outline and looks its own way. at: the middle of the rose there, and half its size
  const PAINTED = (seed, [cx, cy, R], petals) => {
    const m = mould(), [rnd] = dice(seed), X = x => (x - cx) / R, Y = y => (cy - y) / R, ease = t => t * t * (3 - 2 * t), pick = (l, f) => { const i = min(l.length - 2, max(0, f | 0)); return [l[i], l[i + 1], ease(min(1, max(0, f - i)))]; };
    const wave = Array.from({ length: 64 }, () => rnd() * 2 - 1), curl = x => { const i = Math.floor(x), f = ease(x - i); return wave[(i % 64 + 64) % 64] * (1 - f) + wave[((i + 1) % 64 + 64) % 64] * f; };
    petals.forEach(([l, r, t, o = {}], i) => {
      const z = i * .016, luck = rnd(), h = rnd() * 60;
      if (!l.length) { const [x, y, rx, ry] = o.spot; m.sheet(8, 8, (u, s) => [X(x + u * rx), Y(y + (s * 2 - 1) * ry), z, t], 0, luck, 5); return; }
      // the last point of both lines is the tip. Unless it is `sharp`, the petal ends in a broad edge that swells out to it
      const tip = l[l.length - 1], blunt = !o.sharp && l.length > 2, A = blunt ? l.slice(0, -1) : l, B = blunt ? r.slice(0, -1) : r, a = bend(A), b = bend(B), p1 = A[A.length - 1], p2 = B[B.length - 1], out = blunt ? [tip[0] - (p1[0] + p2[0]) / 2, tip[1] - (p1[1] + p2[1]) / 2] : [0, 0], way = unit([...out, 1e-6]), rag = o.rag == null ? 2.3 : o.rag;
      const at = (u, s, grow = 1, h_ = h) => {
        const p = a(s), q = b(s), f = (u * grow + 1) / 2, n = unit([q[0] - p[0], q[1] - p[1], 1e-6]), sd = u > 0 ? 9 : 0, side = rag * pow(abs(u), 3) * sin(PI * min(1, s * .8 + .1)) * (curl(s * 5 + h_ + sd) + .7 * curl(s * 11 + h_ + sd * 3)) * sign(u), top = blunt ? 1.4 * rag * s * s * s * (curl(u * 2.6 + h_ + 20) + .7 * curl(u * 6 + h_ + 31)) : 0, g = (1 - u * u) * s * s * (blunt ? 1 + (grow - 1) * 1.6 : 0);
        return [p[0] + (q[0] - p[0]) * f + n[0] * side + out[0] * g + way[0] * top, p[1] + (q[1] - p[1]) * f + n[1] * side + out[1] * g + way[1] * top]; };
      const light = (u, s) => { const [p, q, e] = pick(t, s * (t.length - 1)), side = c => { const [x, y, f] = pick(c, u + 1); return x + (y - x) * f; }; return side(p) + (side(q) - side(p)) * e; }, frill = (u, s, h_) => .2 * rag * .5 * (pow(abs(u), 2) * curl(s * 9 + h_ + (u > 0 ? 9 : 0)) + s * s * curl(u * 5 + h_ + 40));      // where an edge waves, it turns toward the light and away from it
      if (o.cast) m.sheet(10, 12, (u, s) => { const p = at(u, s, 1.2); return [X(p[0] + o.cast[0]), Y(p[1] + o.cast[1]), z - .009]; }, 0, luck, 6);
      // another petal just behind it, a little in the shade: they are never alone
      if (blunt && !o.lone) { const dx = 3.2 * curl(h + 3.3), dy = 2.4 * curl(h + 7.7) - .8; m.sheet(14, 18, (u, s) => { const p = at(u, s, 1.09, h + 17); return [X(p[0] + dx), Y(p[1] + dy), z - .005, light(u, s) - .2 + frill(u, s, h + 17)]; }, 0, luck * .7 + .1, 4); }
      m.sheet(18, 24, (u, s) => { const p = at(u, s); return [X(p[0]), Y(p[1]), z, light(u, s) + frill(u, s, h)]; }, 0, luck, 4);
    });
    return m;
  }, { sign } = Math;
  const SPOT = (x, y, rx, ry, t) => [[], [], t, { spot: [x, y, rx, ry] }], ROSES = {
    // the large one at the foot of the column: a bowl that looks up to the left, its near lip burnt, its outside in the shade, and the others spread to the right
    foot: [[488, 417, 76], [      [[[458, 470], [436, 440], [430, 410], [440, 380], [476, 358]], [[520, 478], [540, 450], [530, 420], [506, 384], [476, 358]], [[.2, .16, .3], [.4, .2, .4], [.4, .3, .4], [.5, .4, .4]], { lone: 1 }],

      [[[455, 404], [440, 386], [441, 365], [452, 350], [472, 344]], [[505, 402], [508, 386], [509, 366], [500, 350], [472, 344]], [[.42, .42, .6], [.44, .34, .42], [.62, .36, .46], [.95, .8, .62]]],
      [[[444, 403], [421, 399], [416, 391], [420, 380], [417, 367], [425, 353], [438, 346]], [[464, 396], [457, 376], [455, 360], [448, 350], [438, 346]], [[.5, .7, .6], [.28, .6, .5], [.4, .95, .6], [1.1, 1.1, .8], [1.15, 1.2, .95]], { cast: [3, 3] }],
      [[[498, 407], [502, 389], [509, 383]], [[519, 405], [518, 391], [509, 383]], [[.7, .7, .7], [.8, .75, .7], [.85, .8, .8]]],
      [[[510, 436], [535, 430], [555, 434], [563, 443]], [[512, 478], [548, 483], [557, 470], [563, 443]], [[.4, .4, .5], [.6, .4, .6], [.7, .45, .7], [.8, .7, .8]]],
      [[[505, 409], [520, 403], [538, 408], [549, 412], [556, 423]], [[508, 455], [525, 463], [541, 456], [553, 441], [556, 423]], [[.72, .5, .5], [1., .72, .66], [1.12, .86, .8], [1.15, 1.05, .95]], { cast: [2, 5] }],
      [[[500, 452], [522, 452], [545, 460], [553, 470]], [[500, 488], [520, 487], [534, 479], [548, 482], [553, 470]], [[.4, .3, .4], [1., .6, .45], [1.15, 1.02, .8], [1.05, 1.1, 1.]], { cast: [0, 3] }],
      [[[442, 426], [423, 426], [424, 441], [431, 455], [442, 463]], [[478, 446], [472, 458], [466, 465], [456, 467], [442, 463]], [[.4, .26, .2], [.42, .2, .14], [.5, .28, .22], [.45, .4, .34]]],
      [[[464, 444], [467, 462], [474, 480], [483, 488], [498, 490]], [[516, 440], [516, 456], [513, 467], [519, 480], [511, 489], [498, 490]], [[.22, .18, .36], [.16, .14, .3], [.24, .26, .34], [.75, .62, .55]]],
      [[[511, 438], [512, 452], [508, 461], [516, 467]], [[532, 440], [529, 455], [523, 465], [516, 467]], [[.6, .62, .62], [.74, .76, .7], [.86, .84, .8]], { cast: [-3, 3] }],
      [[[444, 434], [450, 410], [462, 386], [487, 372]], [[520, 438], [518, 410], [511, 386], [487, 372]], [[.3, .05, .1], [.5, .06, .2], [.9, .62, .82], [1.05, 1.12, 1.05]], { cast: [0, -5] }],
      SPOT(484, 419, 38, 26, .0), SPOT(470, 422, 24, 17, .42), SPOT(499, 423, 24, 17, .42), SPOT(484, 430, 34, 12, .5),
      [[[458, 446], [433, 436], [424, 420], [419, 406], [421, 398], [434, 394]], [[472, 436], [455, 424], [452, 411], [457, 400], [450, 395], [434, 394]], [[.8, .9, .7], [.95, 1.15, .8], [1.05, 1.3, .92], [.95, 1.1, .9]], { cast: [3, 4] }],
      [[[424, 417], [450, 427], [470, 434], [490, 437], [514, 442]], [[428, 431], [445, 441], [470, 450], [492, 449], [514, 442]], [[1.05, 1.05, .95], [1.1, 1.2, .95], [1.15, 1.3, 1.02], [1.15, 1.2, 1.05]], { cast: [0, 5], sharp: 1 }]], { stamens: [[484, 425], 26, 40, 13, -1.57, .5, 2] }],
    // the tall one over it, turned to the left: a dusky hollow, one petal burnt white on the right, and a long one that hangs in the shade
    tall: [[472, 262, 86], [      [[[444, 330], [432, 290], [428, 250], [440, 215], [472, 190]], [[496, 330], [502, 290], [512, 255], [498, 215], [472, 190]], [[.2, .14, .2], [.3, .14, .3], [.4, .2, .5], [.6, .5, .6]], { lone: 1 }],

      [[[466, 252], [471, 216], [475, 193], [488, 181]], [[501, 248], [501, 216], [500, 192], [488, 181]], [[.6, .56, .66], [.72, .66, .74], [.86, .8, .84]]],
      [[[478, 236], [496, 222], [510, 218], [521, 228], [525, 245], [535, 256]], [[486, 282], [508, 279], [527, 276], [534, 269], [535, 256]], [[.8, .8, .6], [1.15, 1.25, 1.], [1.1, 1.3, 1.1], [1.12, 1.25, 1.1]]],
      [[[442, 236], [430, 222], [432, 205], [436, 192]], [[462, 232], [457, 215], [450, 200], [436, 192]], [[.4, .42, .55], [.66, .52, .6], [.74, .42, .5]]],
      [[[454, 252], [446, 228], [447, 207], [456, 189], [469, 180]], [[480, 250], [481, 220], [483, 196], [469, 180]], [[.5, .46, .6], [.92, .8, .86], [.9, .82, .88], [.9, .86, .86]], { cast: [3, 3] }],
      [[[454, 230], [441, 221], [428, 219], [418, 228], [414, 243]], [[452, 280], [436, 281], [425, 272], [418, 262], [414, 243]], [[.3, .2, .3], [.5, .36, .46], [.88, .6, .74], [.95, .9, .86]], { cast: [2, 4], rag: 2 }],
      [[[444, 284], [447, 298], [462, 308]], [[502, 274], [500, 296], [482, 308], [462, 308]], [[.1, .06, .16], [.44, .3, .26], [.4, .3, .3]]],
      SPOT(468, 263, 38, 30, .0), SPOT(463, 266, 28, 20, .13),
      // its walls, which close round the heart
      [[[455, 288], [441, 272], [438, 252], [448, 234]], [[470, 288], [460, 270], [458, 250], [448, 234]], [[.24, .1, .04], [.5, .26, .06], [.62, .4, .16], [.6, .5, .4]], { lone: 1, rag: 1 }],
      [[[474, 288], [482, 270], [484, 250], [492, 236]], [[492, 286], [502, 270], [502, 252], [492, 236]], [[.04, .1, .3], [.08, .28, .6], [.18, .44, .72], [.4, .5, .6]], { lone: 1, rag: 1 }],
      SPOT(470, 270, 25, 17, .34), SPOT(470, 278, 22, 11, .56),
      // its near lip
      [[[438, 268], [452, 281], [474, 287], [500, 272]], [[440, 284], [456, 298], [478, 300], [500, 272]], [[.7, .6, .4], [.8, .62, .4], [.74, .52, .34], [.7, .6, .5]], { cast: [0, -4], sharp: 1 }],
      [[[458, 204], [450, 222], [455, 236], [470, 245]], [[494, 204], [496, 222], [488, 238], [470, 245]], [[.84, .8, .84], [.95, .88, .92], [1., .96, .9], [1., .96, .9]], { cast: [0, 6], lone: 1 }],
      [[[456, 274], [443, 267], [434, 274], [430, 286]], [[464, 298], [450, 298], [438, 296], [430, 286]], [[.35, .32, .3], [.75, .72, .62], [.95, .92, .84]], { cast: [2, 3] }],
      [[[441, 301], [432, 312], [434, 324], [450, 332], [465, 340], [476, 346]], [[498, 299], [501, 312], [505, 326], [502, 338], [490, 345], [476, 346]], [[.6, .3, .26], [.4, .15, .16], [.32, .18, .28], [.42, .34, .4]], { cast: [0, -4] }],
      [[[450, 302], [438, 303], [431, 312], [433, 322]], [[450, 306], [443, 309], [438, 316], [433, 322]], [[.8, .86, .7], [1.02, 1.02, .8], [.95, .92, .8]], { sharp: 1 }]], { stamens: [[470, 270], 30, 30, 15, -1.5, .55, 5] }],
    // wide open, looking at us and up; its stamens lie in it as they fell
    open: [[637, 417, 63], [      [[[612, 450], [592, 430], [594, 404], [612, 388], [638, 376]], [[664, 456], [682, 430], [678, 404], [660, 388], [638, 376]], [[.2, .14, .2], [.3, .18, .28], [.4, .24, .4], [.6, .5, .6]], { lone: 1 }],

      [[[650, 397], [658, 385], [667, 382]], [[669, 404], [675, 396], [673, 386], [667, 382]], [[.5, .5, .5], [.7, .66, .6], [.86, .82, .8]]],
      [[[610, 404], [613, 386], [620, 374], [634, 370], [650, 364]], [[658, 400], [660, 384], [665, 374], [660, 366], [650, 364]], [[.55, .5, .55], [1., .98, .95], [1.18, 1.12, 1.], [1.18, 1.08, 1.1]]],
      [[[648, 388], [668, 393], [684, 401], [694, 413]], [[648, 442], [670, 441], [684, 435], [692, 426], [694, 413]], [[.5, .24, .22], [.86, .36, .3], [.95, .5, .46], [.96, .84, .8]], { cast: [-2, -3] }],
      [[[614, 428], [611, 446], [616, 456], [630, 464], [648, 472]], [[668, 428], [665, 450], [661, 464], [656, 471], [648, 472]], [[.12, .06, .12], [.34, .16, .16], [.5, .26, .26], [.62, .46, .5]]],
      [[[630, 390], [606, 389], [588, 391], [580, 400], [576, 418]], [[630, 442], [610, 447], [596, 444], [583, 433], [576, 418]], [[.5, .24, .24], [.96, .46, .36], [1.15, .62, .5], [.96, .8, .78]], { cast: [3, 2] }],
      [[[652, 432], [672, 433], [685, 439], [699, 446]], [[658, 460], [672, 463], [681, 465], [690, 456], [699, 446]], [[.2, .22, .34], [.5, .56, .66], [1., .8, .82], [1.05, 1., .95]], { cast: [-3, 0], sharp: 1 }],
      [[[674, 433], [687, 438], [698, 446]], [[674, 438], [686, 445], [698, 446]], [[.0, .0, .0], [-.1, -.1, .1], [.3, .3, .4]], { rag: 0, sharp: 1 }],
      SPOT(638, 420, 50, 36, .1), SPOT(624, 412, 24, 20, .6), SPOT(650, 416, 26, 18, .66)], { stamens: [[636, 414], 44, 30, 16, 1, .75] }],
    // one seen from behind, hanging: its petals are a skirt
    skirt: [[173, 431, 56], [      [[[150, 470], [138, 446], [142, 424], [156, 408], [172, 398]], [[204, 470], [204, 446], [200, 426], [186, 408], [172, 398]], [[.24, .14, .24], [.34, .22, .34], [.5, .34, .5], [.6, .5, .6]], { lone: 1 }],

      [[[148, 442], [142, 462], [141, 476], [155, 481], [176, 482]], [[206, 440], [210, 460], [209, 471], [199, 481], [176, 482]], [[.3, .16, .26], [.26, .1, .22], [.28, .16, .3], [.4, .3, .4]]],
      [[[164, 424], [140, 429], [125, 441], [125, 456], [134, 466]], [[168, 440], [161, 452], [151, 462], [143, 466], [134, 466]], [[.5, .3, .24], [.84, .4, .28], [.76, .5, .4], [.74, .62, .52]]],
      [[[180, 420], [181, 440], [192, 456], [206, 470]], [[194, 424], [206, 438], [210, 455], [206, 470]], [[.6, .5, .5], [.34, .46, .8], [.3, .4, .9], [.7, .8, 1.05]]],
      [[[180, 419], [200, 424], [212, 425], [223, 421]], [[184, 430], [200, 440], [212, 437], [223, 421]], [[.6, .5, .5], [1.02, .86, .7], [1.1, 1., .8], [1.1, 1.05, 1.]], { cast: [0, 4], sharp: 1 }],
      [[[179, 420], [170, 436], [164, 450], [163, 454]], [[183, 422], [188, 440], [191, 451], [163, 454]], [[.7, .8, .6], [.95, 1.15, .7], [1.05, 1.1, .8]], { cast: [0, 5], sharp: 1 }],
      [[[180, 401], [156, 405], [137, 413], [122, 423]], [[182, 425], [160, 428], [140, 431], [122, 423]], [[.7, .6, .6], [1.1, 1.05, .86], [1.2, 1.3, 1.], [1.15, 1.2, 1.1]], { cast: [0, 5], sharp: 1 }],
      [[[155, 402], [159, 390], [159, 378]], [[178, 404], [178, 393], [173, 385], [159, 378]], [[.34, .36, .44], [.56, .42, .66], [.92, .88, 1.]]],
      [[[145, 405], [148, 398], [153, 394]], [[157, 408], [157, 400], [153, 394]], [[.8, .8, .8], [.96, .92, .8], [1., 1., .9]]],
      [[[162, 410], [165, 400], [177, 396]], [[184, 422], [189, 412], [188, 402], [177, 396]], [[.6, .44, .6], [.86, .46, .7], [1., .8, .8]], { cast: [0, 3] }], SPOT(187, 404, 9, 9, .75)]],
    // a small one that looks to the right, half in the sun
    small: [[98, 343, 36], [      [[[80, 362], [78, 346], [84, 330], [96, 322]], [[104, 356], [114, 344], [110, 330], [96, 322]], [[.2, .14, .2], [.3, .16, .3], [.6, .4, .6]], { lone: 1 }],

      [[[94, 321], [105, 316], [115, 313]], [[98, 326], [108, 323], [115, 313]], [[.95, .95, .9], [1.15, 1.15, 1.05], [1.15, 1.15, 1.1]], { sharp: 1 }],
      [[[88, 344], [84, 330], [79, 319], [91, 316]], [[104, 344], [102, 330], [99, 320], [91, 316]], [[.16, .06, .3], [.42, .3, .74], [.76, .72, .96]]],
      [[[96, 341], [112, 342], [125, 338]], [[99, 354], [110, 357], [119, 349], [125, 338]], [[.24, .2, .24], [.36, .26, .3], [.6, .5, .5]]],
      [[[96, 322], [108, 322], [118, 329], [132, 334]], [[97, 346], [110, 346], [122, 341], [132, 334]], [[.7, .7, .6], [1.15, 1.2, .9], [1.2, 1.3, 1.], [1.2, 1.2, 1.1]], { cast: [-2, 2], sharp: 1 }], SPOT(92, 340, 11, 9, .28),
      [[[94, 350], [98, 360], [106, 368]], [[106, 350], [107, 359], [106, 368]], [[.2, .2, .24], [.26, .24, .3], [.4, .4, .4]]],
      [[[80, 338], [71, 348], [67, 360], [74, 370], [86, 373]], [[101, 350], [104, 358], [99, 366], [93, 371], [86, 373]], [[.7, .26, .34], [.6, .14, .14], [.55, .2, .16], [.44, .36, .34]], { cast: [2, -3] }],
      [[[79, 337], [90, 342], [101, 351]], [[80, 344], [89, 348], [101, 351]], [[.85, .85, .7], [.98, .98, .7], [.9, .9, .8]], { rag: 0, sharp: 1 }]]],
    // a white one with a single petal hanging
    white: [[366, 445, 34], [
      [[[346, 444], [344, 452], [348, 464]], [[353, 444], [352, 455], [348, 464]], [[.7, .7, .7], [.95, .95, .8], [1., 1., .95]]],
      [[[353, 438], [351, 455], [351, 469], [357, 477]], [[368, 446], [374, 458], [375, 467], [366, 475], [357, 477]], [[.4, .5, .8], [.46, .44, .66], [.6, .42, .64], [.95, .8, .8]]],
      [[[343, 426], [349, 416], [362, 418], [378, 425], [391, 440]], [[349, 442], [362, 446], [372, 448], [384, 448], [391, 440]], [[.5, .5, .34], [1., 1.1, .7], [1.2, 1.3, .96], [1.2, 1.3, 1.1], [1.15, 1.2, 1.1]], { cast: [0, 3] }], SPOT(347, 438, 9, 9, .06)]],
    // a small bowl, burnt all round
    bowl: [[305, 299, 37], [      [[[290, 322], [280, 306], [282, 290], [302, 278]], [[314, 318], [324, 304], [322, 288], [302, 278]], [[.3, .2, .3], [.5, .3, .4], [.9, .8, .8]], { lone: 1 }],

      [[[273, 281], [285, 272], [300, 272], [318, 276], [339, 283]], [[273, 283], [290, 293], [305, 304], [326, 301], [339, 283]], [[1.1, 1.1, 1.], [1.1, 1.05, .8], [1.05, .92, .66], [1.1, 1.05, .9], [1.15, 1.15, 1.1]], { rag: 1.6, sharp: 1 }],
      [[[316, 300], [328, 305], [336, 311]], [[314, 315], [326, 320], [336, 311]], [[.8, .8, .7], [1.1, 1.15, .95], [1.1, 1.1, 1.]]],
      [[[300, 293], [285, 293], [274, 299], [270, 307]], [[298, 317], [283, 317], [275, 314], [270, 307]], [[.7, .7, .6], [1.05, 1.1, .9], [1.15, 1.2, 1.], [1.1, 1.1, 1.05]]],
      [[[288, 298], [283, 310], [285, 322], [297, 331]], [[322, 300], [319, 315], [312, 325], [297, 331]], [[.6, .5, .4], [.46, .3, .16], [.5, .3, .26], [.84, .5, .4]], { cast: [0, -4] }], SPOT(312, 308, 8, 9, .24)]],
    // one the edge of the picture cuts, with a warm heart
    edge: [[708, 300, 58], [      [[[690, 336], [676, 312], [680, 288], [694, 270], [716, 258]], [[750, 340], [756, 312], [752, 286], [738, 268], [716, 258]], [[.24, .16, .24], [.4, .24, .3], [.6, .44, .5], [.8, .7, .7]], { lone: 1 }],

      [[[688, 302], [683, 285], [688, 268], [704, 258], [713, 250]], [[752, 302], [750, 272], [736, 262], [723, 256], [713, 250]], [[.55, .44, .5], [.98, .86, .74], [1.02, .86, .8], [1.02, .92, .84]]],
      [[[722, 284], [742, 280], [762, 292]], [[722, 328], [744, 330], [762, 292]], [[.5, .4, .3], [.84, .6, .4], [.9, .84, .7]]],
      [[[694, 303], [674, 315], [672, 325], [690, 337], [708, 344], [724, 348]], [[752, 303], [752, 325], [748, 338], [738, 346], [732, 348], [724, 348]], [[.3, .16, .24], [.44, .18, .18], [.44, .2, .24], [.55, .42, .42]]],
      [[[704, 277], [683, 278], [668, 283], [655, 292]], [[704, 312], [685, 309], [668, 304], [655, 292]], [[.46, .34, .24], [.92, .55, .4], [.96, .66, .46], [.84, .76, .66]], { cast: [2, 3], sharp: 1 }], SPOT(712, 306, 34, 26, .16), SPOT(715, 303, 20, 14, .85)], { stamens: [[715, 304], 28, 24, 14, .9, .8] }] };
  // a rose by its name, with its stamens
  const rose_ = (seed, name) => { const [at, petals, o = {}] = ROSES[name], m = PAINTED(seed, at, petals); if (o.stamens) { const [[x, y], n, w, h, lean, stray, from = 0] = o.stamens,      // where, how many, over what width and height, which way they lean, how much they stray from it, and how many of the last petals stand before them
     [cx, cy, R] = at, [rnd, near] = dice(seed + 9); for (let i = 0; i < n; i++) { const an = rnd() * TAU, e = sqrt(rnd()), px = x + cos(an) * e * w * .5, py = y + sin(an) * e * h * .5, a = lean + near(-stray, stray), long_ = near(5, 11), thick = near(.45, .8), qx = px + cos(a) * long_, qy = py + sin(a) * long_, t = near(.3, 1); m.sheet(2, 5, (u, s) => { const f = u * thick * (1 + .9 * s * s); return [(px + (qx - px) * s - sin(a) * f - cx) / R, (cy - (py + (qy - py) * s + 1.6 * sin(s * PI) + cos(a) * f)) / R, (petals.length - (from ? from + .5 : 0)) * .016 + i * 1e-4, t * (.35 + .65 * s)]; }, 0, rnd(), 7); } } return m; };
  // leaves of a rose, flat toward us: stalks with five or seven of them, each with a toothed edge. droop: they hang instead of standing
  const SPRAY = (seed, { stalks = 7, size = .3, wide = .34, spread = 1.3, droop = 0, room = .4 } = {}) => {
    const m = mould(), [rnd, near] = dice(seed);
    const leaf = (x, y, z, an, long_) => { const c = cos(an), q = sin(an), roll = near(-.5, .5), nod = near(-.5, .3), luck = rnd(); m.sheet(6, 14, (u, s) => { const w = wide * long_ * pow(sin(PI * min(.995, .04 + .96 * pow(s, .8))), .75) * (1. + .1 * ((s * 9) % 1 - .5) * abs(u)), a = u * w, b = s * long_; return [x + c * b - q * a, y + q * b + c * a, z + a * roll + b * nod + .12 * long_ * abs(u) - .1 * long_ * s * s]; }, 3, luck); };
    for (let i = 0; i < stalks; i++) { const an = (droop ? -PI / 2 : PI / 2) + near(-spread, spread), x = near(-room, room), y = near(-room, room * .5), z = near(-.4, .4), long_ = near(.4, .66); for (let k = 0; k < 5; k++) { const t = k === 4 ? 1 : .46 + .34 * (k >> 1), w = k === 4 ? 0 : k % 2 ? 1 : -1; leaf(x + cos(an) * long_ * t, y + sin(an) * long_ * t, z, an + w * near(.8, 1.2), size * near(.75, 1.1) * (k === 4 ? 1.25 : .85 + .15 * (k >> 1))); } }
    return m;
  };
  // a thin stem through some points
  const STEM = (seed, pts, r = .009) => { const m = mould(), at = bend(pts); m.sheet(5, 40, (u, s) => { const p = at(s), q = at(min(1, s + .01)), o = at(max(0, s - .01)), y = unit(q.map((v, i) => v - o[i])), x = unit(cross(y, [0, 0, 1])), z = cross(x, y), a = u * PI; return p.map((v, i) => v + (x[i] * cos(a) + z[i] * sin(a)) * r); }, 3, .5); return m; };

  // ---- the wood over the water, against the light: painted once, leaf upon leaf, from far to near ----
  // sun: where the leaves are thin. Near it they are lit from behind, pale and lost in haze; away from it they are dark, and only their tops catch some light
  const shown = c => c.map(v => -Math.log(1 - .985 * pow(min(max(v, 0), 254) / 255, 2.2)) / 1.12 / 1.2);      // the light that the print will show as this colour
  const GROVE = ([x0, y0, x1], [bx, by], bare) => {
    const out = [], [rnd, near, bell] = dice(4177), { exp } = Math, mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), sq = v => v * v, tall = max(1, (y0 - .04) / -.1), high = y => y < 0 ? y * tall : y;      // what is above the picture is stretched up to there
    const dab = (x, y, long_, wide, an, c, much = .9, soft = .25, kind = 1) => out.push([x, y, long_, wide, an, much, soft, kind, ...shown(c)]);
    const glow = (x, y) => exp(-sq((x - bx) / .3) - sq((y - by) / .26)), open = (x, y) => exp(-sq((x - bx + .01) / .085) - sq((y - by + .015) / .062)) + .8 * exp(-sq((x - bx - .13) / .03) - sq((y - by - .1) / .034)) * bare;
    // the light falls on some of it and leaves hollows between: 0 to 1
    const clump = (x, y) => .5 + .5 * sin(x * 15.3 + 2.3 * sin(y * 11.1 + .6)) * sin(y * 21.7 + 1.9 * sin(x * 8.3 + 2.));
    // a leaf: how much of the light it gets, from 0 to 1
    const leaf = (x, y, size, lit, much = .85, an = near(-1.3, 1.3), slim = near(.36, .56)) => { const g = glow(x, y), far = x > bx + .2 ? .62 : 1, c = mix3(mix3([33, 40, 33], [86, 100, 76], min(1, lit * 1.6)), [202, 212, 158], sq(max(0, lit * 1.5 - .5))); dab(x, y, size, size * slim, an, mix3(c.map(v => v * far), [142, 176, 142], .5 * g), much, .3); };
    // a bough of leaves: the ones on top are in the light
    const mass = (x, y, r, n, size, lit, o = {}) => { y = high(y); if (o.body) dab(x, y + r * .3, r * 2.1, r * 1.5, near(-.4, .4), mix3([45, 53, 42], [110, 130, 102], .8 * glow(x, y)), o.body, 0, 0); for (let i = 0; i < n; i++) { const a = bell() * 1.7, b = bell() * 1.15, px = x + a * r, py = y + b * r; if (rnd() < open(px, py) * 1.02) continue; const top = .5 - b * .75 + .2 * a * (px < bx ? 1 : -1); leaf(px, py, size * near(.6, 1.3), min(1, max(0, lit * (.25 + 1.1 * top) * near(.5, 1.5) * (o.patchy ? .36 + 1.4 * sq(clump(px, py)) : 1))), o.much); } };
    // a trunk through some points, thinner as it climbs, with its light side toward the sun
    const trunk = (pts, w0, w1, c, much = .9) => { const at = bend(pts.map(([x, y]) => [x, high(y), 0])), n = 46 + 20 * tall | 0; for (let i = 0; i < n; i++) { const t = (i + .5) / n, p = at(t), q = at(min(1, t + .03)), an = Math.atan2(q[1] - p[1], q[0] - p[0]), w = w0 + (w1 - w0) * t, g = glow(p[0], p[1]), tone = mix3(c, [128, 152, 138], .5 * g); dab(p[0], p[1], .022, w, an, tone, much, .5, 2); dab(p[0] + w * .5 * (p[0] < bx ? 1 : -1), p[1], .02, w * .3, an, mix3(tone, [150, 164, 140], .5), .3, .8, 2); } };
    // far away: a pale crowd, hardly more than a haze; thicker under the light
    for (let i = 0; i < 60; i++) mass(bx + near(-.6, .5), near(-.06, .4), near(.03, .07), 20, .0062, near(.5, .9), { much: .4 }); for (let i = 0; i < 64; i++) mass(bx + near(-.22, .24), near(.1, .4), near(.02, .05), 24, .0056, near(.45, 1.), { much: .5 });
    // the trunks that are deeper in, and boughs
    trunk([[bx + .085, .5], [bx + .093, .24], [bx + .1, .06], [bx + .112, -.1]], .0145, .012, [46, 60, 58], .9); trunk([[bx - .36, .4], [bx - .365, .14], [bx - .34, -.1]], .017, .013, [30, 38, 33], .9);
    trunk([[bx - .62, .42], [bx - .6, .1], [bx - .63, -.1]], .015, .012, [32, 42, 34], .8); trunk([[bx + .36, .4], [bx + .345, .12], [bx + .37, -.1]], .013, .01, [28, 36, 34], .8); trunk([[bx + .66, .42], [bx + .65, .1], [bx + .68, -.1]], .02, .017, [20, 25, 24], .9);
    for (const [x, y, x2, y2, w] of [[.098, .16, .25, -.04, .005], [-.12, .15, .02, -.05, .0055], [-.09, .07, -.2, -.05, .004], [.095, .09, .02, -.03, .0035], [-.36, .16, -.24, -.04, .005], [-.37, .1, -.5, -.06, .005], [.105, .02, .17, -.08, .003], [-.05, .03, .06, -.07, .0025]]) trunk([[bx + x, y], [bx + (x + x2) / 2 + near(-.012, .012), (y + y2) / 2 - .012], [bx + x2, y2]], w, w * .4, [44, 57, 52], .8);
    // the crowns, up to the edge of the sky, and a few leaves of them against it
    for (let i = 0; i < 60 + 26 * tall; i++) mass(near(x0 - .02, bx - .1), near(-.1, .22), near(.025, .055), 44, .0068, near(.12, .66), { body: .5 }); for (let i = 0; i < 26 + 22 * tall; i++) mass(bx + near(-.2, .24), near(-.1, .03) + (rnd() < .3 ? near(.08, .2) : 0), near(.02, .045), 26, .0062, near(.15, .6));
    for (let i = 0; i < 150; i++) { const x = bx + near(-.13, .13), y = near(-.05, .13); leaf(x, y, near(.004, .008), near(.1, .5), .75); }
    // one trunk stands before all that, leaning into the light
    trunk([[bx - .215, .56], [bx - .175, .3], [bx - .125, .12], [bx - .078, -.1]], .0215, .0145, [40, 51, 48], .95);
    // to the right of the light they hang, in threads
    for (let i = 0; i < 330; i++) { const x = near(bx + .12, x1 + .02), c = .5 + .5 * sin(x * 41 + 2.6 * sin(x * 17 + 1)), y = high(near(-.1, .1)), long_ = near(.05, .16) + .14 * c * rnd(), n = 9 + long_ * 40 | 0, lit = near(.05, .4) * (.25 + 1.5 * c * c); if (rnd() > .2 + .8 * c) continue;      // in curtains, with the dark between them
      for (let j = 0; j < n; j++) { const px = x + .005 * sin(j * .3 + i) + near(-.006, .006), py = y + long_ * j / n; if (rnd() < open(px, py)) continue; leaf(px, py, .0082, lit * near(.4, 1.5), .6, 1.57 + near(-.85, .85), near(.26, .5)); } }
    // the bushes of the bank, on the left, where the sun falls; and lower down, less and less of it
    for (let i = 0; i < 96; i++) { const y = pow(rnd(), .8) * .42 + .05; mass(near(x0 - .02, bx - .16), y, near(.025, .05), 44, .0076, near(.3, .8) * (1 - 1.2 * max(0, y - .2)), { body: .55, patchy: 1 }); }
    for (let i = 0; i < 40; i++) { const x = near(bx - .2, x1), y = near(.22, .5); mass(x, y, near(.03, .06), 26, .008, near(.08, .5) * (x > bx + .25 ? .5 : 1)); }
    // a few near ones, that shine
    for (let i = 0; i < 640; i++) { const x = near(x0, bx - .15), y = high(near(-.1, .42)), c = clump(x, y); if (rnd() > c * c * 1.3) continue; leaf(x, y, near(.0055, .0115), near(.66, 1.02), .75); }
    return out;
  };

  // when a rose touches the water; and how deep it is t seconds later, if its place is `deep` under the surface: the water takes its speed away at once, it sinks past its place, and comes back slowly.
  // Those with a luck below 0 were there before we came
  const FALL = `float falls(float luck) { return luck < 0. ? -40. : 1.9 + 2.6 * luck; } float sunk(float t, float deep) { return deep * (1. - exp(-2. * t)) + .13 * (exp(-.75 * t) - exp(-2. * t)); } float sinks(float t, float deep) { return 2. * deep * exp(-2. * t) + .13 * (2. * exp(-2. * t) - .75 * exp(-.75 * t)); }`;

  STAGES.mirror = {
    film: true, sky: PRINTED, sun: [.3, .86, .12], soft: .4, low: 0,
    // it begins with the wood, the water and a few roses already in it. Then one large rose falls, and after it, each in its own time, two others.
    // We see it through the surface, blurred and broken by it, turning as it comes; the surface cuts it in two while it goes in; its petals are swept up, light plays on them, a few come off, and it drags a cloud of air down with it.
    // The water stops it, the air goes back up, small beads of it stay on the petals and leave one by one, the rings carry the whole wood away with them,
    // and the rose comes slowly up to its place, while the surface begins to give it back.
    // All of it has to be over 6.4 seconds after the edge has gone by (LAST in birth.js): from 5 on it is led back to rest
    // w.y: 0 a rose, 2 what the surface shows of it, and in both, how high in the picture it touches the water. w.x says when. Tiles 11 and 12 are loose petals: the whole part of their w.x is only luck, the rest is the rose's
    arrive: `${FALL}
    vec4 arrive(vec2 u, vec4 w) {
      if (w.w > 10.5 && w.w < 12.5) {
        float t0, t; vec4 h = fract(floor(w.x) * vec4(.618, .381, .733, .247) + .13); t0 = .05 + .55 * h.x; t = young < .5 ? -1. : spring.z - falls(fract(w.x)) - t0; if (t < 0. || t > 5.) return vec4(9., 0., 0., 0.);
        float deep = u.y + w.y, way = h.y > .5 ? 1. : -1., rock = 1.25 * t + h.z * 6.; slim_ = .35 + .65 * abs(cos(.75 * t + h.w * 3.)); falling = vec4(0., 0., .8 * exp(-.7 * t), smoothstep(0., .25, t) * smoothstep(5., 3., t) * smoothstep(6.3, 5., spring.z - pace.z));
        return vec4(way * (.03 + .07 * h.w) * (1. - exp(-1.3 * t)) + .022 * (sin(rock) - sin(h.z * 6.)), sunk(t0, deep) - deep - .05 * (1. - exp(-2.2 * t)) + .034 * t + .009 * cos(2. * rock), way * (.5 * t + .6 * sin(rock)) + h.x * 6., 0.);
      }
      if (young < .5 || (w.w > 5.5 && w.w < 12.5) || w.x < 0.) return vec4(0.);
      bool back = w.y > 1.5; float at_ = back ? w.y - 2. : -w.y, t = spring.z - falls(w.x), side = fract(w.x * 7.3) - .5, last = smoothstep(6.3, 5., spring.z - pace.z);
      if (t < 0.) { float up = -t; if (back || up > 1.6) return vec4(9., 0., 0., 0.); float h = (.82 * up - .15 * up * up) / lay.w; falling = vec4(1., at_, 0., 1.); speed = (.82 - .3 * up) / lay.w; slim_ = 1. - .13 * pow(sin(min(up, 1.5) * 2.1), 2.); return vec4(side * .1 * up + .02 * sin(up * 3.6), at_ - u.y - h, side * (1.1 * up + .5) + .22 * sin(up * 3.), 0.); }
      float deep = abs(u.y - at_), off = (sunk(t, deep) - deep) * last; speed = sinks(t, deep) * last; falling = vec4(back ? 0. : step(t, .6), at_, back ? 0. : exp(-.5 * t) * smoothstep(0., .1, t) * last, 1.);
      return vec4(back ? 0. : side * .05 * exp(-1.1 * t) * sin(1.7 * t), back ? -off : off, (side * .5 * exp(-.9 * t) * cos(1.4 * t) + .1 * exp(-.6 * t) * sin(1.9 * t)) * last, 0.);
    }`,
    // what a fall sets free. The whole part of d.z says what it is:
    // 0 the air it took down: shed on the way, most of it at once, carried a little further by its own speed; then every bubble goes up, the large ones first, and is gone at the surface
    // 1 beads of air that stay on the petals, and leave them one by one   2 pollen, out of its heart   3 drops thrown up, seen through the surface   4 the small rings they make when they come back
    // 5 specks that hang in the water, always   6 a bubble that comes up from below, again and again, and   7 the ring it makes at the surface
    // own: the rose's luck, where it touches the water. For 1 and 2 luck.y is how deep its place is. For 5 to 7 own.y is where the surface is
    rise: `${FALL}
    vec4 rise(vec2 u, vec2 luck, vec2 own) {
      if (d.z > 5.) {
        float seen_ = mix(.25, 1., grown(sunlit(u), 1.6)), t = T * mix(.6, 1.2, luck.y) + luck.x * 60.; if (d.z < 6.) return vec4(.022 * sin(t * .21 + luck.y * 9.) + .008 * sin(t * .63), .016 * sin(t * .17 + luck.x * 30.) - .006 * cos(t * .5), seen_ * (.35 + .65 * pow(.5 + .5 * sin(t * .8), 2.)), 1.);
        float turn_ = 9. + 6. * luck.y, p = fract(T / turn_ + luck.x), deep = u.y - own.y, up_ = p * turn_ * (.045 + 7. * b.z), s = (up_ - deep) / (.045 + 7. * b.z);
        if (d.z < 7.) return up_ > deep ? vec4(0.) : vec4(.007 * sin(p * turn_ * 3.1 + luck.y * 30.) + .02 * sin(p * turn_ * .7), -up_, seen_ * smoothstep(0., .6, p * turn_) * smoothstep(0., .012, deep - up_), .8 + .3 * up_ / deep);
        return s < 0. || s > 1.4 ? vec4(0.) : vec4(.02 * sin(deep / (.045 + 7. * b.z) * .7), own.y - u.y, seen_ * smoothstep(0., .08, s) * pow(1. - s / 1.4, 1.6), .2 + .9 * sqrt(s / 1.4));
      }
      if (young < .5 || own.x < 0.) return vec4(0.); float t = spring.z - falls(own.x), what = floor(d.z), some = hash(u * 91.7), last = smoothstep(6.3, 5., spring.z - pace.z); if (t < 0.) return vec4(0.);
      if (what < .5) {
        float t0 = 1.15 * pow(luck.x, 1.5), s = t - t0; if (s < 0. || s > 3.4) return vec4(0.);
        float deep = u.y - own.y, y = own.y + sunk(t0, deep) + .08 * exp(-2. * t0) * (1. - exp(-5. * s)) - (.05 + 11. * b.z) * (s - (1. - exp(-3. * s)) / 3.); if (y < own.y) return vec4(0.);
        return vec4((luck.y - .5) * .07 * (1. - exp(-1.6 * s)) + min(b.z, .008) * .7 * sin(s * (6. + 5. * luck.y) + luck.x * 40.), y - u.y, last * smoothstep(0., .07, s) * smoothstep(3.4, 2.4, s) * smoothstep(own.y, own.y + .014, y), .75 + .35 * smoothstep(0., 2., s));
      }
      if (what < 1.5) {
        float free = .8 + 3.2 * luck.x * luck.x, s = max(t - free, 0.), y = u.y + sunk(min(t, free), luck.y) - luck.y - (.04 + 9. * b.z) * (s - (1. - exp(-3. * s)) / 3.); if (y < own.y || s > 2.2) return vec4(0.);
        return vec4(.006 * sin(s * 5. + some * 40.) * min(s * 2., 1.), y - u.y, last * smoothstep(.25, .7, t) * (.55 + .45 * sin(T * 2.3 + some * 60.)) * smoothstep(2.2, 1.2, s) * smoothstep(own.y, own.y + .02, y), 1. + .25 * min(s, 1.));
      }
      if (what < 2.5) {
        float t0 = .3 + 1.1 * luck.x, s = t - t0, an = some * 6.283; if (s < 0. || s > 3.2) return vec4(0.); float far_ = (.03 + .06 * fract(some * 17.)) * (1. - exp(-.7 * s));
        return vec4(cos(an) * far_ * 1.3 + .006 * sin(s * 1.7 + an), sin(an) * far_ - .012 * s + sunk(t, luck.y) - luck.y, last * smoothstep(0., .4, s) * smoothstep(3.2, 1.6, s) * (.7 + .3 * sin(T * 3. + some * 50.)), 1.);
      }
      if (what < 3.5) {
        float s = t - .05 * luck.x, v_ = .16 + .44 * luck.y * luck.y, high = v_ * s - .5 * s * s; if (s < 0. || high < 0.) return vec4(0.); return vec4((luck.x - .5) * .5 * s, -high, smoothstep(0., .05, s), 1.);
      }
      float s = t - .55 - .75 * luck.x; if (s < 0. || s > 1.3) return vec4(0.); return vec4(0., 0., smoothstep(0., .08, s) * pow(1. - s / 1.3, 1.6), .25 + .95 * sqrt(s / 1.3));
    }`,
    blooms() {
      const L = linear, air = L('#f3e6ec'), gold = L('#ffdf86'), leaf = (mould, tone, much, fuzz = .014) => ({ mould, dye: [...tone, ...tone, ...tone, ...air], above: .15, zoom: .8, blur: .012, fuzz, much });
      const tones = l => l.flatMap(h => shown([1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))), PINK = tones(['#8c5e64', '#b48d96', '#e9ccd8', '#f9eaf2']), CREAM = tones(['#84645f', '#b59c99', '#e8d5d4', '#faeff3']), WHITE = tones(['#7d7468', '#b3a9a8', '#e6dcdc', '#fbf8fa']);
      const one = (seed, name, dye = PINK) => ({ mould: () => rose_(seed, name), dye, above: 0, blur: .003, fuzz: .004, zoom: .8 });
      return [
        // the colours are the ones the print will show: pink ones, and two that are closer to cream
        one(61, 'foot'), one(62, 'tall'), one(63, 'open', CREAM), one(64, 'skirt', CREAM), one(65, 'small'), one(66, 'white', WHITE),
        leaf(() => SPRAY(71, { stalks: 14, size: .19, wide: .33, spread: 2.2, room: .72 }), L('#93a886'), [2.3, 1.7]), leaf(() => SPRAY(72, { stalks: 2, size: .56, wide: .46, spread: .7, droop: 1, room: .3 }), L('#7f976c'), [2.3, 1.3]),
        leaf(() => STEM(81, [[.5, 1.15, 0], [.46, .98, 0], [.3, .6, 0], [.02, -.1, 0], [-.15, -.9, 0]]), L('#a3aa78'), [3.4, 1.6]), leaf(() => STEM(82, [[-1.05, -.1, 0], [-.6, .18, 0], [-.1, .2, 0], [.4, .34, 0], [1.05, -.05, 0]], .007), L('#a3b070'), [3.8, 1.8]), leaf(() => STEM(83, [[.2, .7, 0], [-.2, .45, 0], [-.42, .1, 0], [-.4, -.35, 0]]), L('#a3aa78'), [3.4, 1.6]),
        // loose petals: one that shows its hollow, one that shows its back
        ...[[.42, [.2, .5, 1], '#dd8a9e'], [-.35, [-.3, .9, .5], '#e2a08f']].map(([bow, d, base]) => ({ dye: [...L(base), ...L('#f9d9e2'), ...gold, ...air], above: .1, blur: .016, fuzz: .009, zoom: .66, much: [1.38, .3], mould: () => { const m = mould(); m.petal({ az: 0, long_: 1.3, wide: .52, rise: [bow + .3, bow - .5], cup: .42, sharp: .5, belly: .62, from: 0, luck: .4, extra: 2, turn: .25, nu: 12, nv: 16 }); m.aim(0, d, [-.6, 0, 0]); return m; } })), one(68, 'bowl'), one(69, 'edge', CREAM)];
    },
    // how the waves carry what is seen in the surface: across, up or down, how much light they send on, and whether they show it at all.
    // They lie in rows, close together where the water begins, wider above; line_: where that is, how the rows bend
    torn: `uniform vec4 line_, burn_, hits_[4]; ${FALL}
      // hits_: where a rose went in, its luck, its size   calm_: where the cat is, and how large: the water is quieter there
      // the surface lies over us like a ceiling: near the line it is far away. The rings are round on it, so on the picture they are not
      uniform vec4 calm_; vec2 ceiling_(vec2 u) { return vec2(u.x - .8, 1.) / (max(line_.x - u.y, -.03) + .2); }
      // the slope of the rings, and how high they stand
      vec3 ring_ = vec3(0.); float flash_ = 0., wash_ = 0.;      // as found the last time; how much light comes in where a rose has just hit the water; how much its rings have smoothed what they went over
      vec3 rings_(vec2 u) {
        vec3 s = vec3(0.); ring_ = s; flash_ = wash_ = 0.; if (young < .5) return s;
        for (int i = 0; i < 3; i++) { if (hits_[i].w <= 0.) continue; float t = spring.z - falls(hits_[i].z); if (t < 0. || t > 5.) continue; vec2 d = (ceiling_(u) - ceiling_(hits_[i].xy)) * (line_.x - hits_[i].y + .2); flash_ += hits_[i].w * exp(-dot(d, d) * 300. / (1. + 5. * t)) * exp(-3.6 * t) * min(t * 14., 1.); float e = length(d) + 1e-4, f = e - .06 - .34 * t, back_ = .05 + .16 * t; wash_ = max(wash_, hits_[i].w * smoothstep(.05, -.05, f) * exp(-.55 * t) * min(t * 6., 1.) * smoothstep(7.9 - 1.6, 5., spring.z - pace.z)); float w = (f > 0. ? exp(-f * f * 900.) : exp(-f * f / (back_ * back_))) * exp(-.72 * t) * min(t * 9., 1.) * min(5. - t, 1.) * hits_[i].w, turn_ = f * 118. / (1. + .55 * t) + 1.2; s += vec3(d / e * cos(turn_), sin(turn_)) * w; }
        vec2 c = (u - calm_.xy) / calm_.z; ring_ = s * (1. - .7 * exp(-pow(dot(c, c), 2.))) * smoothstep(6.3, 5., spring.z - pace.z); return ring_;
      }
      float net_(vec2 p) {
        vec2 q = p; float c = 1.; for (int n = 0; n < 4; n++) { float t = T * .62 * (1. - 3.5 / float(n + 1)) + 23.; q = p + vec2(cos(t - q.x) + sin(t + q.y), sin(t - q.y) + cos(t + q.x)); c += 1. / length(vec2(p.x / (sin(q.x + t) * 200.), p.y / (cos(q.y + t) * 200.))); }
        return min(pow(abs(1.17 - pow(c / 4., 1.4)), 10.) * 1.25, 1.6);
      }
      float edge(float x) { return line_.x + .016 * sin(x * 7. + 1.) + .008 * sin(x * 23.); }
      // The ripples lie side by side, all as thick, and they slant: down to the right on the left of the picture, flat in the middle (line_.z), up to the right on its right
      float level_(vec2 u) { return line_.x - u.y; }
      float slant(float x) { return clamp(.4 * (line_.z - x), -.216, .216); }
      float bowed(float x) { float d = abs(line_.z - x); return d < .54 ? -.2 * d * d : -.05832 - .216 * (d - .54); }
float ripple(vec2 u) { float far_ = max(line_.x - u.y, -.05) + .6; return 34. / far_ - (bowed(u.x) + .05) * 34. / (far_ * far_) + 1.9 * (noise(vec2(u.x * 2.6 + 4., u.y * 7.)) - .5) + .8 * (noise(vec2(u.x * 8. - 3., u.y * 17.)) - .5) - T * .7; }
      // the swell over us: x, y how far it moves what is seen through it, z how much light it gathers there
      vec3 swell_(vec2 u) {
        vec2 g = vec2(u.x - .8, 1.) / (max(line_.x - u.y, -.05) + .25); float h1 = noise(g * vec2(1.7, 3.1) + T * vec2(.12, .42)), h2 = noise(g * vec2(3.9, 6.7) - T * vec2(.16, .6) + 9.), h3 = noise(g * vec2(2.6, 4.4) + T * vec2(-.2, .25) + 23.), h4 = noise(g * vec2(.7, 4.6) + vec2(h2 * .5, T * .5 + h3 * .9) + 41.), away = length((u - calm_.xy) / calm_.z * vec2(.8, .78));      // h4: the crests, long and lying across, broken here and there, and none over the cat
        return vec3(vec2(h3 - .5, h1 - .5) * .084 / g.y + vec2(h2 - .5, h3 - .5) * .04 / g.y, pow(1. - abs(2. * h4 - 1.), 9.) * smoothstep(.32, .62, h2) * smoothstep(1., 1.5, away)); }
      float cut(float n) { return smoothstep(.3, .7, n) - .5; }
      float quiet(vec2 u) { vec2 c = (u - calm_.xy) / calm_.z; return 1. - .6 * exp(-pow(dot(c, c), 2.)); }
      // Each one carries what it shows a little to a side, so an image keeps its shape and only its edges come out in teeth. Dark water shows between them, more and more toward the line, until what is left of an image is a row of strokes
      float row_ = 0.;      // which ripple it was, the last time
      vec4 torn(vec2 u) {
        float up = edge(u.x) - u.y; if (up < -.03) return vec4(0., 0., 1., 1.); vec3 shake = rings_(u); float b = ripple(u); row_ = b; float much = (1. - .8 * wash_) * (.03 + .97 * smoothstep(.46, .24, up)) * quiet(u), turn_ = b * 6.2832 + 4. * noise(vec2(u.x * 3.1, b * .21)), tooth = sin(turn_) * (.25 + 1.5 * noise(vec2(u.x * 4.3 + 9., b * .37 + 3.)));
        // sharp: a ripple goes to its side at once, stays there, and the next one goes to the other
        float n1 = cut(noise(vec2(u.x * 3.7 + T * .11, b * 1.55))), n2 = cut(noise(vec2(u.x * 10. - T * .2, b * 2.9 + 11.))), n3 = noise(vec2(u.x * 2.1, b * .28 - T * .22)) - .5, gap_ = .2 * tooth + 1.2 * (noise(vec2(u.x * 7.5 + 3., b * 1.35 + 23.)) - .5) + .3 * n2, need = mix(-.6, .08, smoothstep(.32, .03, up));
        return vec4((n1 * .048 + n2 * .03 + n3 * .034 + tooth * .01) * much + shake.x * .075, (cos(turn_) * .005 + n2 * .008) * much + shake.y * .055, max(1. + .9 * shake.z + (.22 + .34 * tooth + .5 * n2 + .4 * n1) * much + .5 * smoothstep(.3, .05, up), .05), mix(1., smoothstep(-.15, .13, gap_ - need), smoothstep(.62, .4, up)));
      }`,
    back: `uniform vec4 burn_; vec3 seen(vec3 s) { return -log(1. - .985 * pow(clamp(s / 255., 0., 1.), vec3(2.2))) / 1.12 / 1.2; } float lump(vec2 u, vec2 c, vec2 r) { vec2 e = (u - c) / r; return exp(-dot(e, e)); }
      void main() {
        vec2 u = box_.xy + vec2(at.x, 1. - at.y) * (box_.zw - box_.xy), b = burn_.xy; float l = u.x - b.x, big = noise(u * 5. + 3.) * .6 + noise(u * 13.) * .4; vec3 c = mix(vec3(50., 60., 44.), vec3(142., 166., 128.), exp(-l * l * 8.) * smoothstep(.6, .05, u.y)); c = mix(c, vec3(30., 37., 36.), smoothstep(.16, .6, l)); c = mix(c * (.62 + .7 * big), vec3(26., 31., 26.), .8 * smoothstep(.2, .55, u.y)); vec3 k = seen(c);
        // the sky: burnt out, pale blue at its edges, and light in the air all round it
        k += vec3(2.1, 2.75, 3.) * lump(u, b + vec2(-.01, -.015), vec2(.095, .068)) + vec3(.22, .29, .23) * lump(u, b + vec2(-.02, .05), vec2(.22, .16)) + burn_.z * vec3(1.7, 2.1, 2.2) * (lump(u, b + vec2(.13, .1), vec2(.032, .036)) + lump(u, b + vec2(.2, -.06), vec2(.04, .036)) + .6 * lump(u, b + vec2(.4, .05), vec2(.04, .03)) + .7 * lump(u, b + vec2(.63, -.03), vec2(.03, .04)));
        gl_FragColor = vec4(k * hdr, 1.);
      }`,
    water: `
      vec3 seen(vec3 s) { return -log(1. - .985 * pow(clamp(s / 255., 0., 1.), vec3(2.2))) / 1.12 / 1.2; }
      float lump(vec2 u, vec2 c, vec2 r) { vec2 e = (u - c) / r; return exp(-dot(e, e)); }
      uniform sampler2D wood_; uniform vec4 box_;
      // we look up through it: the trunks stand almost as they do, a little closer together the higher they go
      vec2 top_() { return vec2(burn_.x, -.34); }
      vec3 wood(vec2 u) { u.x = burn_.x + (u.x - burn_.x) / max(.86 + .36 * u.y, .84); vec2 m = clamp((u - box_.xy) / (box_.zw - box_.xy), .004, .996); return texture2D(wood_, vec2(m.x, 1. - m.y)).rgb / hdr; }
      // the water has a body: whatever is far away is lost in it. It is lighter toward the surface and under the sun, and dark below
      vec3 haze(vec2 u) { float x_ = (u.x - burn_.x) * .95; vec3 c = mix(seen(vec3(84., 102., 91.)), seen(vec3(51., 63., 58.)), smoothstep(.2, .62, u.y)); c = mix(c, seen(vec3(28., 35., 35.)), smoothstep(.54, .98, u.y)); c *= mix(.7, 1., exp(-x_ * x_)); return c; }
      void main() {
        vec2 p = vec2(at.x * asp, 1. - at.y), u = framed(p); float came = sunlit(u), day = grown(came, 1.6), up = edge(u.x) - u.y; vec3 c = vec3(0.);
        // under the water: brown, dim, never black
        float a = noise(u * 3. + T * .02), b_ = noise(u * vec2(5., 8.) + 4.); vec3 body = haze(u), deep = body * (.95 + .08 * a + .02 * b_); if (up < .14) { float down_ = max(-up, 0.), bed_ = smoothstep(.45, .8, noise(u * vec2(7., 9.) + 2.) * .6 + noise(u * vec2(17., 21.) + 6.) * .4) * smoothstep(.05, .4, down_); deep *= 1. - .3 * bed_; float ray_ = noise(vec2((u.x - burn_.x) / (down_ + .9) * 9. + T * .03, 4.)); deep += vec3(.0085, .0088, .0088) * (.35 + ray_) * exp(-down_ * 4.2) * smoothstep(.14, .0, up);
          // where the surface breaks, light falls in
          if (young > .5) for (int i = 0; i < 3; i++) { if (hits_[i].w <= 0.) continue; float t = spring.z - falls(hits_[i].z); if (t < 0. || t > 5.) continue; vec2 q = u - hits_[i].xy + vec2(0., .2); float lean_ = q.x / max(q.y, .05); deep += vec3(.14, .185, .168) * hits_[i].w * (.25 + smoothstep(.3, .8, noise(vec2(lean_ * 11. + float(i) * 7., t * .7)))) * exp(-lean_ * lean_ * 7. - 2.4 * max(q.y - .2, 0.)) * (1. - exp(-7. * t)) * exp(-.95 * t) * min(5. - t, 1.) * smoothstep(6.3, 5., spring.z - pace.z); } }
        if (up > -.03) {
          vec2 v_ = u + touched(p) * .01; vec4 w = torn(v_); float calm = quiet(u); vec3 sw = swell_(v_) * vec3(1., 1., 1. - .7 * wash_); sw.xy *= mix(.2, .8, smoothstep(.5, .2, up)); sw.z *= smoothstep(.5, .25, up); vec2 q_ = u + w.xy + sw.xy, way = vec2(1., slant(u.x)); float cut_ = smoothstep(.42, .22, up), smear_ = .0006 + .007 * cut_;
          vec3 far = (wood(q_) * 2. + wood(q_ + way * smear_) + wood(q_ - way * smear_) + wood(q_ + way * smear_ * 2.2) + wood(q_ - way * smear_ * 2.2)) / 6. * 1.32 * mix(vec3(1.34, 1.34, 1.42), vec3(1.), cut_ * .6); far += vec3(.03, .04, .042) * lump(u, burn_.xy + vec2(0., .08), vec2(.42, .26)); 
          far *= 1. + .8 * sw.z; float inside = 0.;
          // toward the line there is only the dark of the water, given back
          far *= mix(1., min(w.z, 1.5), .8 * cut_) * mix(1., 1.12, cut_); far = mix(far, deep * 1.1, clamp(.92 * smoothstep(.27, .03, up) + .5 * cut_ * (1. - w.w), 0., 1.) * smoothstep(.0, .12, u.y) * (1. - .7 * inside));
          // what is left of it: leaves cut off by the ripples, short, sharp, slanted, many where the wood is and few near the line
          float b = row_; for (int i = 0; i < 3; i++) {
            float n = float(i), r_ = b * (i == 0 ? .9 : i == 1 ? 1.5 : 2.2) + n * 17.3, row = floor(r_), y_ = fract(r_) - .5, x_ = u.x * (i == 0 ? 6.5 : i == 1 ? 11. : 18.) + hash(vec2(row, n + 3.)) * 40. + T * .02, h1 = hash(vec2(floor(x_), row + n * 9.)), h2 = hash(vec2(row, floor(x_) + 7.)), h3 = fract(h1 * 57.3 + h2 * 13.1), half_ = mix(.14, .5, h2 * h2), e = (fract(x_) - .5 - (h3 - .5) * (1. - 2. * half_)) / half_, bend_ = y_ + .2 * e * (h2 - .5) + .09 * sin(e * 3.1 + h1 * 6.), thin = max(1. - e * e, 0.) * mix(.09, i == 0 ? .15 : .22, h3);
            float there = step(mix(.8, .36, smoothstep(.05, .38, up)), h1) * step(abs(e), 1.) * exp(-bend_ * bend_ / (thin * thin + 1e-4)) * smoothstep(1., .5, abs(e)) * cut_ * calm * (1. - .85 * wash_) * (.7 + .3 * sin(T * (.6 + h2) + h1 * 40.));
            vec3 leaf_ = min(wood(vec2(u.x + (h2 - .5) * .05, u.y - .04 - .12 * h3)) * (1.7 + 1.4 * h2), seen(vec3(208., 222., 190.))); float sky_ = step(.95, h1) * step(.5, n) * smoothstep(.44, .24, up) * exp(-abs(u.x - burn_.x) * .6); far = mix(far, leaf_ * vec3(1.04, 1., .9) + seen(vec3(104., 118., 92.)) * (.3 + h3) + seen(vec3(232., 236., 230.)) * sky_, there * mix(1., .7, smoothstep(.2, .45, up))); }      // a few of them show the sky
          // the rings: each one holds the light of the sky on one side and the dark of the water on the other
          if (young > .5) { vec3 s_ = ring_; float near_ = .3 + .7 * exp(-length(u - burn_.xy) * 2.2); float broken_ = .45 + 1.1 * smoothstep(.25, .8, noise(vec2(u.x * 9. + T * .8, row_ * .7))); far = mix(far, deep, clamp(-s_.z * 1.9, 0., .9)); far += vec3(.26, .34, .31) * near_ * broken_ * pow(max(s_.z, 0.), 1.5) * 4.2; far += vec3(1., 1.2, 1.1) * flash_ * mix(1., broken_, .5); }
          far = mix(far, body * 1.08, 1. - exp(-.12 * max(1. / (max(level_(u), 0.) + .2) - 2.2, 0.))); c = mix(deep, far, smoothstep(-.04, .13, up));
        } else c = deep;
        c *= mix(vec3(.2, .25, .3), vec3(1.), day) * (1. + .3 * smoothstep(0., .9, came) * exp(-1.3 * max(came, 0.))); gl_FragColor = vec4(c * hdr, 1.);
      }`,
    // while the cat sleeps the sun leaves the wood too
grade: `vec2 b_ = u - vec2(dawn.x, -.34); float a_ = b_.x / b_.y, beam = noise(vec2(a_ * 21. + T * .06, T * .1)) * .6 + noise(vec2(a_ * 47. - T * .08, T * .16 + 5.)) * .4; beam = smoothstep(.56, .86, beam) * exp(-a_ * a_ * 1.5) * smoothstep(.02, .4, u.y) * exp(-max(u.y - .35, 0.) * 1.6);
      c = c * vec3(.94, 1.015, 1.) + vec3(.03, .044, .034) * beam * grown(sunlit(u), 2.2); c *= mix(vec3(1.), vec3(.095, .15, .265), night);`,
    scene(L) {
      const { asp, cx, cy, S, slim, frame } = L, [rnd, near, bell] = dice(551), k = frame ? 1 : slim ? S / .34 : min(1, max(.7, S / .34)), lay = frame ? [0, 0, 0, 1] : [cx - 1.088 * k, cy - .455 * k, 0, k], sparks = [], floats = [], P = 490;
      const clear = (x, y) => { if (frame) return 9; const px = (lay[0] + x * k - cx) / S, py = (lay[1] + y * k - cy) / S; return min(hypot((px + .2) / .98, (py + .46) / .9), hypot((px - .14) / 1.1, (py - .55) / .84)); };
      // a rose: which, where its middle is, how large
      const hits = [], put = (tile, x, y, r, o = {}) => { const size = r / (tile < 6 || tile > 12 ? .8 : .72);
        floats.push({ tile, x, y, size, luck: rnd(), alone: 1, sway: .5, ...o }); };
      if (frame) {
        // the surface gives them back
        for (const [t, x, y, r, o] of [[1, 497, 128, .165, { lit: 1.2 }], [3, 212, 192, .09, { lit: .6, tint: [1, .88, .86] }], [4, 120, 252, .075, { lit: .9 }], [5, 380, 232, .085, { lit: .8 }], [14, 612, 214, .1, { lit: .66, tint: [1, .97, .9] }], [2, 700, 204, .15, { lit: .68, tint: [1, .97, .92] }], [4, 14, 152, .06, { lit: .5 }], [3, 55, 60, .05, { lit: .4, tint: [1, .84, .7] }], [13, 345, 125, .035, { lit: .5 }], [3, 685, 66, .085, { lit: .5 }], [13, 305, 264, .07, { lit: .8 }], [5, 412, 296, .04, { lit: .6 }], [14, 560, 282, .085, { lit: .6, tint: [1, .98, .94] }]]) put(t, x / P, y / P, r, { above: 1, ...o });
        for (const [t, x, y, r, o] of [[6, 95, 455, .15, { lit: .5 }], [6, 205, 455, .11, { lit: .45, flip: 1 }], [7, 425, 455, .08, { lit: .3, tint: [.8, 1, 1.05] }], [8, 214, 345, .11, { lit: .5 }], [10, 385, 395, .11, { lit: .5 }], [9, 618, 312, .27, { lit: .55 }], [10, 300, 470, .09, { lit: .5 }]]) put(t, x / P, y / P, r, o);
        // the middle of each and half its size, as in ROSES
        for (const [t, x, y, r, o] of [[4, 98, 343, 36], [13, 305, 299, 37], [3, 173, 431, 56], [5, 366, 445, 34], [1, 472, 262, 86], [5, 537, 318, 14, { lit: .8 }], [4, 412, 333, 17, { lit: .8 }], [14, 624, 329, 27, { lit: .75 }], [14, 708, 300, 58, { lit: .92 }], [0, 488, 417, 76], [2, 637, 417, 63]]) put(t, x / P, y / P, r / P, o);
        for (const [t, x, y, r, o] of [[7, 625, 75, .1, { lit: .5 }], [7, 705, 98, .11, { lit: .45, flip: 1 }], [7, 603, 18, .05, { lit: .6 }]]) put(t, x / P, y / P, r, o);
      }
      // on the page: places are given as they are seen there, in window heights. Never behind the cat, nor behind a word
      let sun_ = [.68, .07]; const left = cx - 1.06 * S;
      if (!frame) {
        const wide = asp > 1.2, line = lay[1] + .6 * k, end = asp, at = (t, X, Y, r, o = {}) => { const x = (X - lay[0]) / k, y = (Y - lay[1]) / k; if (o.over || clear(x, y) > 1.02 + .55 * r / S) put(t, x, y, r / k, { misty: o.above ? .1 : r < .05 ? .08 : .02, ...o }); };
        // stalks that come up from below, out of our sight, and sway
        const weeds = list => { for (const [X_, long_] of list) for (let i = 0; i < 3; i++) at(rnd() < .5 ? 8 : 10, X_ + near(-.035, .035), 1.02 - long_ * near(.1, .32), long_ * near(.5, .8), { lit: near(.16, .3), misty: .3, tint: [.62, 1.05, .85], sway: 3.4, flip: rnd() < .5 ? 1 : 0, over: 1 }); };
        // one rose, and the same given back by the surface: as far above the line as the rose is under it
        const pair = (t, X, Y, r, o = {}, back = {}) => { const luck = o.luck == null ? rnd() : o.luck, Yb = back.y == null ? 2 * line - Y : back.y, touch = (Y + Yb) / 2, ty = (touch - lay[1]) / k; enter(X, Y, touch, r, luck); at(t, X + (back.dx || 0), Yb, r * (back.k || .92), { above: 1, lit: .72 * (o.lit || 1), tint: [1, 1, 1.02], flip: o.flip, over: o.over, ...back, luck, touch: ty }); return () => at(t, X, Y, r, { ...o, luck, touch: ty }); };
        // one whose image in the surface is out of sight, or behind another
        const alone = (t, X, Y, r, o = {}) => { const luck = o.luck == null ? rnd() : o.luck, touch = min(line - (o.high || .04), Y - .1); enter(X, Y, touch, r, luck); return () => at(t, X, Y, r, { ...o, luck, touch: (touch - lay[1]) / k }); };
        sun_ = wide ? [(left - .175 - lay[0]) / k, (.05 - lay[1]) / k] : slim ? [(asp * .9 - lay[0]) / k, (.03 - lay[1]) / k] : [(asp * .66 - lay[0]) / k, (.1 - lay[1]) / k];
        // a rose that falls: where it goes in, and all that this sets free
        const later = [], STILL = -.5, enter = (X, Y, touch, r, luck) => {
          if (luck < 0) return; const x = (X - lay[0]) / k, y = (Y - lay[1]) / k, ty = (touch - lay[1]) / k, big = r / k, much = min(1, .5 + big * 5), air = [.84, .97, .95], free = (what, n, f) => { for (let i = 0; i < n; i++) sparks.push({ luck: rnd(), luck2: rnd(), wave: 0, lean: [luck, ty], pace: what + .5, disc: 3, colour: air, ...f(i) }); }; hits.push([x, ty, luck, min(1, big / .1)]);
          free(0, 90 + 3400 * big | 0, () => { const b = pow(rnd(), 7), size = (.0012 + .0016 * rnd() + .0135 * b) * much; return { x: x + bell() * 1.5 * big, y: y + near(-1., .4) * big, size, lit: near(.35, 1.1) * (1 - .4 * b), disc: 3 + min(1, max(0, (size - .0026) / .0022)) }; });
          free(1, 20 + 560 * big | 0, () => { const an = rnd() * TAU, e = sqrt(rnd()) * .86 * big, b = pow(rnd(), 4), size = .0013 + .0012 * rnd() + .0034 * b; return { x: x + cos(an) * e, y: y + sin(an) * e * .9, size, lit: near(.45, 1.), luck2: y - ty, disc: 3 + .9 * b }; });
          free(2, 8 + 160 * big | 0, () => ({ x: x + bell() * .1 * big, y: y + near(-.05, .15) * big, size: near(.0013, .0028), lit: near(.35, .8), luck2: y - ty, colour: [1, .8, .46] }));
          free(3, 10 + 380 * big | 0, () => { const b = pow(rnd(), 4); return { x: x + bell() * 1.3 * big, y: ty, size: near(.0013, .0028) * much + .004 * b, lit: near(.5, 1.1) * (1 - .4 * b), disc: 3 + .9 * b }; });
          free(4, 3 + 50 * big | 0, () => ({ x: x + bell() * 1.6 * big, y: ty + near(-.045, .02), size: near(.012, .03) * much, lit: near(.12, .3), disc: 5 }));
          for (let i = 0, n = 2 + 34 * big | 0; i < n; i++) floats.push({ tile: 11 + i % 2, x: x + bell() * .7 * big, y: y + near(-.3, .5) * big, size: near(.42, .66) * big, luck: 1 + i + 7 * hits.length + luck, alone: 1, sway: .5, touch: ty, lit: near(.7, .92), flip: rnd() < .5 ? 1 : 0 });
        };
        // Everything stands as in the picture that this comes from: the column at its middle (an image, a tall rose, a large one at its foot, without a gap) and the others as far from it as they are there, with all that dark water between them.
        // What would fall behind the cat or behind a word is left out, or moved as little as it can be. What is at the right edge there is at the right edge here. Numbers are points of the picture; z is how large one of them is here
        if (wide) {
          const menu = .3, z = min(1, (left - menu) / .46) / P, foot = left - 63 * z - .022 + 16 * z, X = x => foot + (x - 488) * z, Y = y => lay[1] + y / P * k, right = x => end - (735 - x) / P;
          for (const [t, x, y, r, o] of [[5, X(384), 250, 46, { lit: .85 }], [13, max(menu + 38 * z, X(305)) + .014, 262, 36, { lit: 1.05 }]]) at(t, x, Y(y), r * z, { above: 1, luck: STILL, touch: .5, ...o });
weeds([[menu + .02, .3], [menu - .05, .22], [.05, .26], [X(425), .24], [X(560), .2], [right(690), .3], [right(610), .22]]);
          at(8, .2 + 41 * z, Y(414 - 86), 52 * z, { lit: .4 }); at(10, X(392), Y(395), 50 * z, { lit: .42 }); at(10, X(302), Y(466), 42 * z, { lit: .4, flip: 1 });
          later.push(alone(13, max(menu + 38 * z, X(305)), Y(299), 37 * z, { lit: .92, luck: STILL }), alone(4, X(412), Y(333), 17 * z, { lit: .78, luck: STILL }),
            pair(14, right(706), Y(300), 58 * z, { lit: .88, luck: .4, over: 1 }, { y: Y(218), dx: -.015, k: 1.15, lit: 1., tint: [1, .98, .97] }),
            alone(3, .2, Y(414), 52 * z, { lit: .92, luck: STILL }), alone(5, X(366), Y(445), 34 * z, { lit: .92, luck: STILL }),
            pair(1, X(472), Y(262), 86 * z, { lit: .98, luck: .72, over: 1 }, { y: Y(128), dx: .012, k: .96, lit: 1.12 }),
            alone(0, X(488), Y(417), 76 * z, { lit: 1, luck: .1, high: .15, over: 1 }), alone(2, right(690), Y(417), 63 * z, { lit: .92, luck: STILL, over: 1 }));
        } else if (slim) {
          // a phone: the menu takes the lower half, and every line of it has words almost to the edge. The column stands at the right, and the others keep to the gaps
          later.push(pair(1, asp * .95, line + .15, .062, { lit: .96, luck: .12 }, { y: line - .06, k: .95, lit: .9 }), pair(5, asp * .06, line + .05, .024, { lit: .8, luck: STILL }));
          weeds([[asp * .97, .14], [asp * .7, .1], [asp * .4, .1]]);
          later.push(alone(5, asp * .985, .775, .026, { lit: .8, luck: STILL }), alone(0, asp * .84, .9, .076, { lit: .98, luck: .5, high: .1 }), alone(2, asp * .57, .955, .044, { lit: .85, luck: STILL }));
        } else {
          // upright: the column stands between the menu and the cat, and what is low in the picture has all the water under it
          const z = .75 / P, tall = left - .078, low = line - 32 * z, foot = low + 84 * z + .122;
          weeds([[.04, .2], [.2, .16], [.5, .15], [.62, .22], [end - .03, .24]]); at(8, .15, foot - .02, .07, { lit: .36 });
          later.push(alone(4, .07, foot - .035, .042, { lit: .9, luck: STILL }), pair(14, end - .012, line + .115, .078, { lit: .86, luck: .4, over: 1 }, { y: line - .06, k: 1.3, dx: -.012, tint: [1, .97, .93], lit: .56 }), alone(3, .115, foot + .085, .074, { lit: .9, luck: STILL }), alone(5, .44, foot + .15, .042, { lit: .88, luck: STILL }),
            pair(1, tall, low, 86 * z, { lit: .98, luck: .72, over: 1 }, { y: low - 134 * z, dx: .006, k: .96, lit: 1.08 }), alone(0, tall + .035, foot, .132, { lit: 1, luck: .1, high: .15, over: 1 }), alone(2, end - .2, foot + .12, .1, { lit: .92, luck: STILL }));
        }
        // specks, and the bubbles that keep coming up on both sides of the cat
        const wx = X_ => (X_ - lay[0]) / k, wy = Y_ => (Y_ - lay[1]) / k, water_ = [.84, .97, .92];
        for (let i = 0; i < 16; i++) { const X_ = near(0, asp), Y_ = near(line - .16, 1), b = pow(rnd(), 5); if (clear(wx(X_), wy(Y_)) < 1.02) continue; sparks.push({ x: wx(X_), y: wy(Y_), size: (.0009 + .0012 * rnd() + .0034 * b) / k, lit: near(.12, .5) * (1 - .6 * b), colour: water_, luck: rnd(), luck2: rnd(), wave: 0, lean: [0, .6], pace: 5.5, disc: b > .3 ? 1 : 0 }); }
for (const [X_, Y_, n] of wide ? [[left - .3, 1.02, 14], [left - .1, .86, 16], [left - .02, 1.03, 9], [end - .1, .9, 15]] : slim ? [[asp * .9, .9, 12], [asp * .05, .98, 8]] : [[left - .02, .86, 14], [.13, .88, 10], [end - .2, .9, 14]]) {
          const way = rnd(), from = rnd(); for (let i = 0; i < n; i++) { const big = pow(rnd(), 3), o = { x: wx(X_ + near(-.004, .004)), y: wy(Y_ + near(0, .012)), size: (.0022 + .0052 * big) / sqrt(k), lit: near(.45, .8), colour: water_, luck: (from + (i + near(-.25, .25)) / n * .62) % 1, luck2: way, wave: 0, lean: [0, .6 - near(.02, .08)] }; sparks.push({ ...o, pace: 6.5, disc: big > .25 ? 3.95 : 3.5 }, { ...o, pace: 7.5, disc: 5, lit: .2, size: .012 / sqrt(k) + o.size * 1.6 }); }
        }
        for (const f of later) f();
      }
      const wide_ = (x, d) => sun_[0] + (x - sun_[0]) * 1.2 + d, box = frame ? [wide_(0, -.02), -.02, wide_(1.5, .02), .66] : [wide_(-lay[0] / k, -.03), -lay[1] / k - .03, wide_((asp - lay[0]) / k, .03), .66];
      return { lay, sparks, floats, asp, paint: { box, dabs: GROVE(box, sun_, frame ? 1 : 0) }, mist: [.07, .17, .145], dawn: [...sun_, .1, .5], set: { line_: [.6, 0, frame ? 1.03 : ((asp > 1.2 ? left - .05 : slim ? asp * .9 : left - .03) - lay[0]) / k, 0], burn_: [...sun_, frame ? 1 : 0, 0], hits_: Array.from({ length: 4 }, (_, i) => hits[i] || [0, 0, 0, 0]).flat(), calm_: [(cx - lay[0]) / k, (cy - lay[1]) / k, S / k, 0] },
        glow: [[.13, .13, .13], [.12, .12, .12], [.11, .11, .11], [.075, .075, .076], [.042, .042, .043], [.018, .018, .019], [.007, .0068, .007]], develop: [1.24, .3, 0, 0], shade: [0, 0, 0, 0], rich: 1.1 };
    }
  };
