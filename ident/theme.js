/* meruw.dev theme.
 *
 * Runs in <head>, before the first paint. Every page view picks one palette at random and
 * turns it into the page's colours. The only thing the visitor decides is light or dark:
 * with prefers-color-scheme: dark the palette is resolved on a dark stage, otherwise on a
 * light one, so nobody in dark mode is shown a light page.
 *
 * Each palette is five colour stops, dark to light or light to dark. Everything else (paper,
 * ink, accents, rules, link colour) is derived from them with contrast checks.
 *
 * For testing: ?palette=Kyoto%20dusk  ?theme=dark|light  ?intro=0
 *
 * Twenty of these sets of stops were sampled from Damir Sokolovsky's "20 textured gradients"
 * (x.com/heydamir); the first four were made for this site.
 */
(function () {
  'use strict';

  var PALETTES = [
    { name: 'Night kite', stops: ['#0B1038', '#1B2A6B', '#2E6FA3', '#6FD3C0', '#FFE3A8'], accents: ['#FFBE3B', '#FF6B5C', '#2FCBB0', '#5B8DEF'], paper: '#FFFDF7', ink: '#1D2366', star: '#FFBE3B', sat: '#FF6B5C' },
    { name: 'Matcha float', stops: ['#0E2A27', '#1D5A4C', '#4FA36A', '#C9E6A0', '#FFF4C9'], accents: ['#6FBF5F', '#FFC94D', '#FF8FA3', '#3FA7D6'], paper: '#FBFDF5', ink: '#143A2E', star: '#FFC94D', sat: '#FF8FA3' },
    { name: 'Persimmon press', stops: ['#1B1A2E', '#4A3552', '#BF4F45', '#F29F58', '#FFE2B0'], accents: ['#F2600C', '#F2B705', '#0E8C8A', '#D7263D'], paper: '#FFF8EE', ink: '#2A2622', star: '#F2600C', sat: '#0E8C8A' },
    { name: 'Ice arcade', stops: ['#050A1C', '#0E2250', '#1E5FA8', '#3CC6D8', '#E6FFF6'], accents: ['#FFD23F', '#FF5E8A', '#39E6C8', '#7C8CFF'], paperDark: '#0A0F26', inkDark: '#F1F5FF', star: '#FFD23F', sat: '#FF5E8A' },
    { name: 'Indigo hour', stops: ['#23284e', '#403c6e', '#826897', '#dca29e', '#f4c99e'] },
    { name: 'Cedar smoke', stops: ['#1e1a17', '#3a312a', '#685c50', '#a09486', '#cec6b9'] },
    { name: 'Moon haze', stops: ['#3a404e', '#a19e99', '#e1d8c7', '#747883', '#222836'] },
    { name: 'Kyoto dusk', stops: ['#0b1634', '#1e3c6e', '#8294a8', '#ebae7f', '#e76c28'] },
    { name: 'Harbor dawn', stops: ['#0f1a30', '#253952', '#61687b', '#b18886', '#d9ab9e'] },
    { name: 'Moss light', stops: ['#dfe3d4', '#a7b79c', '#5e765e', '#223225', '#080d09'] },
    { name: 'Yuzu grove', stops: ['#f3efd2', '#e8dea1', '#cec76f', '#99a455', '#5c6e3c'] },
    { name: 'Aurora field', stops: ['#89aedb', '#9ac79e', '#487f48', '#0f271a', '#060807'] },
    { name: 'Sage horizon', stops: ['#0e1a32', '#2b4872', '#7ca0c4', '#9dbb87', '#6f9558'] },
    { name: 'Kelp forest', stops: ['#08130f', '#15342f', '#52664d', '#a5a46e', '#e3d7a3'] },
    { name: 'Low tide', stops: ['#c9d5c7', '#87b1ad', '#3d767d', '#173d4a', '#091a24'] },
    { name: 'Fuji morning', stops: ['#f4eae1', '#ecc8b8', '#c0b6be', '#7a89a8', '#3e4f7a'] },
    { name: 'Snow country', stops: ['#d6d9de', '#c6cdd5', '#9ba2ac', '#595f6b', '#252932'] },
    { name: 'Lantern dusk', stops: ['#28334f', '#656379', '#c1ac99', '#bea6a4', '#8f939e'] },
    { name: 'Tottori dunes', stops: ['#1a2b49', '#486285', '#b2b4af', '#cda371', '#a8733f'] },
    { name: 'Autumn ridge', stops: ['#24150e', '#5d2e1c', '#a45630', '#d38d5c', '#eac18d'] },
    { name: 'Persimmon haze', stops: ['#c3ccd3', '#d3bfb8', '#e0a690', '#e28157', '#d55530'] },
    { name: 'Plum ember', stops: ['#290e15', '#8f302a', '#bc866c', '#8cbbc3', '#d9d3dd'] },
    { name: 'Shrine gate', stops: ['#10121e', '#2d1827', '#7c2d32', '#c57b72', '#e2d3ce'] },
    { name: 'Red horizon', stops: ['#0b0b0b', '#7a2721', '#d7585f', '#eeb0bd', '#c2c7cd'] }
  ];

  // ---- colour maths ----
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function hex(c) { return '#' + c.map(function (v) { return Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0'); }).join(''); }
  function mix(a, b, p) { var A = rgb(a), B = rgb(b); return hex(A.map(function (v, i) { return v + (B[i] - v) * p; })); }
  function lum(h) {
    var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function chroma(h) { var c = rgb(h); return Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]); }
  function dist(a, b) { var A = rgb(a), B = rgb(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); }
  // push a colour toward the ink until it reads against the background
  function readable(c, bg, ink, min) { var v = c, k = 0; while (contrast(v, bg) < min && k++ < 30) v = mix(v, ink, 0.12); return v; }

  // ---- five stops -> the roles the intro and the page use ----
  function derive(p, dark) {
    var sorted = p.stops.slice().sort(function (a, b) { return lum(a) - lum(b); });
    var darkest = sorted[0], lightest = sorted[4], paper, ink, n = 0;
    if (!dark) {
      paper = p.paper || mix(lightest, '#ffffff', 0.8);
      ink = p.ink || darkest;
      while (contrast(ink, paper) < 8 && n++ < 20) ink = mix(ink, '#000000', 0.12);
    } else {
      paper = p.paperDark || mix(darkest, '#000000', 0.2);
      while (lum(paper) > 0.035 && n++ < 20) paper = mix(paper, '#000000', 0.15);
      ink = p.inkDark || mix(lightest, '#ffffff', 0.55);
    }
    var cands = (p.accents || p.stops).filter(function (c) { return contrast(c, paper) >= 1.7 && dist(c, ink) > 40; });
    if (cands.length < 3) {
      p.stops.forEach(function (c) {
        var v = c, k = 0;
        while (contrast(v, paper) < 1.9 && k++ < 12) v = mix(v, ink, 0.15);
        if (dist(v, ink) > 40 && cands.indexOf(v) < 0) cands.push(v);
      });
    }
    if (!cands.length) cands = [mix(ink, paper, 0.45)];
    var score = function (c) { return chroma(c) + (contrast(c, paper) >= 2.2 ? 25 : 0); };
    var ranked = cands.slice().sort(function (a, b) { return score(b) - score(a); });
    var ok = function (c) { return c && contrast(c, paper) >= 1.35; };
    var star = ok(p.star) ? p.star : ranked[0];
    var sat = ok(p.sat) && p.sat !== star ? p.sat : (ranked.filter(function (c) { return dist(c, star) >= 70; })[0] || ink);
    var shapes = cands.filter(function (c, i) { return cands.indexOf(c) === i; });
    if (shapes.indexOf(ink) < 0) shapes.push(ink);
    return {
      name: p.name, dark: dark, paper: paper, ink: ink, star: star, sat: sat, shapes: shapes,
      glint: dark ? mix(star, paper, 0.25) : mix(star, '#ffffff', 0.35)
    };
  }

  // ---- pick ----
  var query = new URLSearchParams(location.search);
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var dark = query.get('theme') ? query.get('theme') === 'dark' : !!(media && media.matches);
  var wanted = (query.get('palette') || '').toLowerCase();
  var index = -1;
  PALETTES.forEach(function (p, i) { if (p.name.toLowerCase() === wanted) index = i; });
  if (index < 0) index = Math.floor(Math.random() * PALETTES.length);
  var T = derive(PALETTES[index], dark);

  // ---- apply to the page ----
  var link = readable(contrast(T.sat, T.paper) > contrast(T.star, T.paper) ? T.sat : T.star, T.paper, T.ink, 4.5);
  // Where the intro's lettering gradient ends. Mixing ink with a complementary accent turns to
  // mud, so it runs to the palette colour nearest the ink's own hue; a neutral ink takes a tint
  // of the link colour, and with no near neighbour it simply runs to a softer ink.
  function hue(h) {
    var c = rgb(h), mx = Math.max(c[0], c[1], c[2]), d = mx - Math.min(c[0], c[1], c[2]);
    if (!d) return 0;
    var x = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
    return (x * 60 + 360) % 360;
  }
  function hueGap(a, b) { var d = Math.abs(hue(a) - hue(b)); return Math.min(d, 360 - d); }
  if (chroma(T.ink) < 24) {
    T.ink2 = readable(mix(T.ink, link, 0.6), T.paper, T.ink, 4.5);
  } else {
    var kin = T.shapes.concat([T.star, T.sat])
      .filter(function (c) { return c !== T.ink && chroma(c) >= 30 && hueGap(c, T.ink) <= 75; })
      .sort(function (a, b) { return hueGap(a, T.ink) - hueGap(b, T.ink); })[0];
    T.ink2 = kin ? readable(kin, T.paper, T.ink, 4.5) : T.ink;
    if (dist(T.ink2, T.ink) < 45) T.ink2 = readable(mix(T.ink, T.paper, 0.34), T.paper, T.ink, 4.5);
  }
  var vars = {
    '--paper': T.paper,
    '--ink': T.ink,
    '--ink-2': mix(T.ink, T.paper, 0.2),
    '--muted': readable(mix(T.ink, T.paper, 0.45), T.paper, T.ink, 4.5),
    '--rule': mix(T.ink, T.paper, 0.8),
    '--hair': mix(T.ink, T.paper, 0.9),
    '--link': link,
    '--bar': readable(T.star, T.paper, T.ink, 3),
    '--bar-hover': mix(readable(T.star, T.paper, T.ink, 3), T.ink, 0.25),
    '--code-bg': mix(T.paper, T.ink, 0.07),
    '--box': T.paper,
    '--box-soft': mix(T.paper, T.ink, 0.05),
    '--box-soft-rule': mix(T.ink, T.paper, 0.7)
  };
  var root = document.documentElement;
  Object.keys(vars).forEach(function (k) { root.style.setProperty(k, vars[k]); });
  root.style.colorScheme = dark ? 'dark' : 'light';
  root.dataset.palette = T.name;
  root.dataset.theme = dark ? 'dark' : 'light';
  var meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
  meta.content = T.paper;

  // ---- card colours: the home page fills the window with the palette ----
  // Each menu entry has its own colour, deep enough that white text passes 4.5:1 on it.
  function deep(c, min) { var v = c, k = 0; while (contrast(v, '#ffffff') < min && k++ < 40) v = mix(v, '#000000', 0.07); return v; }
  var all = PALETTES[index].stops.concat(PALETTES[index].accents || []);
  // Yellows go muddy when darkened, so they come last; near-duplicates are skipped.
  function vivid(c) { var h = hue(c); return chroma(c) - (h > 33 && h < 80 ? 90 : 0); }
  var pool = [];
  all.map(function (c) { return deep(c, dark ? 9.5 : 5.8); }).sort(function (a, b) { return vivid(b) - vivid(a); })
    .forEach(function (c) { if (pool.every(function (q) { return dist(q, c) > 28; })) pool.push(c); });
  ['--c0', '--c1', '--c2', '--c3', '--c4'].forEach(function (k, i) { root.style.setProperty(k, pool[i % pool.length]); });
  var pale = all.slice().sort(function (a, b) { return lum(b) - lum(a); })[0];
  root.style.setProperty('--fg', mix(pale, '#ffffff', 0.82));
  // the accent is the intro's: its star or its cat's nose, whichever is livelier, lit enough for a dark sky
  var spark = chroma(T.star) >= chroma(T.sat) ? T.star : T.sat, k = 0;
  if (chroma(spark) < 70) { var g = rgb(spark), m = (g[0] + g[1] + g[2]) / 3; spark = hex(g.map(function (v) { return m + (v - m) * 2; })); }
  while (lum(spark) < 0.34 && k++ < 20) spark = mix(spark, '#ffffff', 0.1);
  root.style.setProperty('--tint', spark);
  // ---- hand over to the intro ----
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wantsIntro = !reduced && query.get('intro') !== '0' && !!document.querySelector('script[src*="ident/intro.js"]');
  T.stops = PALETTES[index].stops;
  window.MERUW = { theme: T, vars: vars, palettes: PALETTES.map(function (p) { return p.name; }), introStarted: false };
  if (wantsIntro) {
    root.classList.add('intro');   // style.css covers the page with the paper colour until intro.js takes over
    setTimeout(function () {       // never leave the page covered if the intro script fails to load
      if (!window.MERUW.introStarted) root.classList.remove('intro');
    }, 4000);
  }
})();
