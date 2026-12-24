/* meruw.dev theme.
 *
 * Runs in <head>, before the first paint. Every page view picks one palette at random and
 * turns it into the page's colours; on the home page, popping a bubble puts on another one. The only
 * other thing the visitor decides is light or dark:
 * with prefers-color-scheme: dark the palette is resolved on a dark stage, otherwise on a
 * light one, so nobody in dark mode is shown a light page.
 *
 * Each palette is five colour stops, dark to light or light to dark. Everything else (paper,
 * ink, accents, rules, link colour) is derived from them with contrast checks.
 *
 * For testing: ?palette=Kyoto%20dusk  ?theme=dark|light  ?intro=0
 *
 * Nineteen of these sets of stops were sampled from Damir Sokolovsky's "20 textured gradients"
 * (x.com/heydamir); the others were made for this site.
 */
(function () {
  'use strict';

  var PALETTES = [
    { name: 'Opal tide', stops: ['#0c0c10', '#232c44', '#5b6c92', '#ff7a4c', '#dfe6f5'], star: '#ff8f9e', sat: '#a9bdf0' },
    { name: 'Matcha float', stops: ['#0E2A27', '#1D5A4C', '#4FA36A', '#C9E6A0', '#FFF4C9'], accents: ['#6FBF5F', '#FFC94D', '#FF8FA3', '#3FA7D6'], paper: '#FBFDF5', ink: '#143A2E', star: '#FFC94D', sat: '#FF8FA3' },
    { name: 'Ice arcade', stops: ['#050A1C', '#0E2250', '#1E5FA8', '#3CC6D8', '#E6FFF6'], accents: ['#FFD23F', '#FF5E8A', '#39E6C8', '#7C8CFF'], paperDark: '#0A0F26', inkDark: '#F1F5FF', star: '#FFD23F', sat: '#FF5E8A' },
    { name: 'Indigo hour', stops: ['#23284e', '#403c6e', '#826897', '#dca29e', '#f4c99e'] },
    { name: 'Cedar smoke', stops: ['#1e1a17', '#3a312a', '#685c50', '#a09486', '#cec6b9'] },
    { name: 'Moon haze', stops: ['#3a404e', '#a19e99', '#e1d8c7', '#747883', '#222836'] },
    { name: 'Kyoto dusk', stops: ['#0b1634', '#1e3c6e', '#8294a8', '#ebae7f', '#e76c28'] },
    { name: 'Harbor dawn', stops: ['#0f1a30', '#253952', '#61687b', '#b18886', '#d9ab9e'] },
    { name: 'Moss light', stops: ['#dfe3d4', '#a7b79c', '#5e765e', '#223225', '#080d09'] },
    { name: 'Yuzu grove', stops: ['#f3efd2', '#e8dea1', '#cec76f', '#99a455', '#5c6e3c'] },
    { name: 'Rain lotus', stops: ['#04121a', '#0d3a44', '#2f9c8c', '#ea8cc0', '#ffe6d6'], star: '#ff86b4', sat: '#ffd2a6' },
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
    { name: 'Red horizon', stops: ['#0b0b0b', '#7a2721', '#d7585f', '#eeb0bd', '#c2c7cd'] },
    { name: 'Drift lace', stops: ['#04123f', '#0f3596', '#5273d8', '#b9c5f4', '#f4e2de'] },
    { name: 'Last sun', stops: ['#0c1512', '#4a1c46', '#c23a72', '#ff8f7a', '#ffe0ac'] },
    { name: 'First frost', stops: ['#050b18', '#16365e', '#3f7ab0', '#a9cbe6', '#f3d7ae'] },
    { name: 'Amber cut', stops: ['#0c0a0a', '#3c2550', '#7d4aa6', '#c79a4a', '#f6dfa0'] },
    { name: 'Soul light', stops: ['#110d0d', '#3a2620', '#8f5c3e', '#93a0d8', '#f6dcc4'] },
    { name: 'Dew peony', stops: ['#07070f', '#231f4a', '#6a55b8', '#ff94d0', '#efe6ff'], star: '#ff94c8', sat: '#b8a4ff' },
    { name: 'Mirror rose', stops: ['#0d0f0c', '#26382c', '#6f9070', '#ffb8c4', '#fff0ea'], star: '#ff9db0', sat: '#c4dca0' },
    { name: 'Lily cape', stops: ['#0c1218', '#2c3f50', '#7d95a8', '#f0a0c8', '#f2ecf2'], star: '#f59ac4', sat: '#a8c4d8' },
    { name: 'Glint lily', stops: ['#050a0c', '#123234', '#3f7a74', '#c9b4ff', '#fff2cc'], star: '#ff94a4', sat: '#ffe4b0' },
    { name: 'Plume drift', stops: ['#0e1014', '#2f3542', '#7c8698', '#ffb4b0', '#fff0d4'], star: '#ff9c98', sat: '#ffe0a0' }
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

  // ---- the dark each place of the home page starts from, measured from its finished picture ----
  var VEILS = {
    'Opal tide': '#0a0b12', 'Matcha float': '#061c10', 'Ice arcade': '#041330',
    'Indigo hour': '#16102d', 'Cedar smoke': '#1b140e', 'Moon haze': '#161c2e', 'Kyoto dusk': '#0f1c3c',
    'Harbor dawn': '#180824', 'Moss light': '#081910', 'Yuzu grove': '#081a24', 'Rain lotus': '#041219',
    'Sage horizon': '#0f1e34', 'Kelp forest': '#051b17', 'Low tide': '#021e2b', 'Fuji morning': '#0f1330',
    'Snow country': '#101521', 'Lantern dusk': '#05030c', 'Tottori dunes': '#27170d', 'Autumn ridge': '#260c05',
    'Persimmon haze': '#361311', 'Plum ember': '#070a18', 'Shrine gate': '#280a0c', 'Red horizon': '#2d0609',
    'Drift lace': '#030c48', 'Last sun': '#0d0706', 'First frost': '#060e1b', 'Amber cut': '#0b0613', 'Soul light': '#0f0a0a',
    'Dew peony': '#07090f', 'Mirror rose': '#12140f', 'Lily cape': '#12151a', 'Glint lily': '#070d0c', 'Plume drift': '#131217'
  };

  // ---- and the four colours that say most about it, measured from the same picture. The opening is painted with
  // these alone, so that it already speaks of the place that follows ----
  var INKS = {
    'Opal tide': ['#86a0e6', '#ff8a62', '#c3b4ee', '#d5def5'],
    'Matcha float': ['#abd86d', '#63c0e1', '#49a688', '#c2e59f'],
    'Ice arcade': ['#ebace5', '#9786c9', '#fdb8e9', '#fbd7f0'],
    'Indigo hour': ['#d1a6ff', '#a07cdd', '#eabeff', '#f1c4ff'],
    'Cedar smoke': ['#ba864c', '#c87975', '#ceae64', '#eec17d'],
    'Moon haze': ['#7e8ed0', '#7591d0', '#888dc3', '#bbc5ff'],
    'Kyoto dusk': ['#548cff', '#3a91ff', '#8ca5fb', '#bcd2ff'],
    'Harbor dawn': ['#f264bb', '#a074f4', '#feb4d1', '#ffbee2'],
    'Moss light': ['#6acaaf', '#4da684', '#80e7d6', '#9cfee5'],
    'Yuzu grove': ['#ffca30', '#3aa1bb', '#aec278', '#ff753d'],
    'Rain lotus': ['#f58fc0', '#52cdb4', '#ffd2a6', '#c79af0'],
    'Sage horizon': ['#3b93f7', '#a297f1', '#94bafd', '#b9d6fe'],
    'Kelp forest': ['#43ab97', '#40a789', '#6ed7c9', '#75d6bc'],
    'Low tide': ['#36d6c3', '#3f9fbf', '#5d93e1', '#74e3d1'],
    'Fuji morning': ['#d67a6f', '#7e8dd1', '#a780bf', '#ffd9b3'],
    'Snow country': ['#bab1f8', '#8a8ace', '#d7c6fe', '#ece2fe'],
    'Lantern dusk': ['#9c73fc', '#c072b8', '#f2828c', '#e696ad'],
    'Tottori dunes': ['#c28056', '#c67980', '#a69144', '#ebafe5'],
    'Autumn ridge': ['#c97b59', '#ffcc6d', '#c38057', '#f1ae56'],
    'Persimmon haze': ['#ca7778', '#ef96c3', '#c87a71', '#fdaabf'],
    'Plum ember': ['#7085fe', '#2ad609', '#ff4de1', '#f7f802'],
    'Shrine gate': ['#ff81ab', '#e3599b', '#ffbcc6', '#ffa5c5'],
    'Red horizon': ['#d86d75', '#f2c351', '#d98883', '#f4b580'],
    'Drift lace': ['#6788ff', '#558cfe', '#a0abfe', '#cbd6ff'],
    'Last sun': ['#ff573e', '#ffab90', '#ecb06d', '#f44880'],
    'First frost': ['#6196cf', '#5399cf', '#8cb4f2', '#79bbee'],
    'Amber cut': ['#eeac17', '#dc72ff', '#827ffe', '#ebd90f'],
    'Soul light': ['#c67d60', '#afa0e5', '#bf7c8b', '#d7bee5'],
    'Dew peony': ['#d09ae4', '#9c9ae0', '#f0c4ec', '#e4e8ff'],
    'Mirror rose': ['#f4b8cc', '#a8cc9c', '#e4b48c', '#b9dcf0'],
    'Lily cape': ['#d890b0', '#88a8c0', '#e4b8cc', '#e4ecf2'],
    'Glint lily': ['#ecd890', '#9cb0f0', '#94d4c8', '#fff0c8'],
    'Plume drift': ['#e8cc98', '#e4a8ac', '#a8b0c4', '#fbf0e4']
  };

  // ---- pick ----
  var query = new URLSearchParams(location.search);
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var dark = query.get('theme') ? query.get('theme') === 'dark' : !!(media && media.matches);
  var wanted = (query.get('palette') || '').toLowerCase();
  var index = -1;
  PALETTES.forEach(function (p, i) { if (p.name.toLowerCase() === wanted) index = i; });
  if (index < 0) index = Math.floor(Math.random() * PALETTES.length);
  function hue(h) {
    var c = rgb(h), mx = Math.max(c[0], c[1], c[2]), d = mx - Math.min(c[0], c[1], c[2]);
    if (!d) return 0;
    var x = mx === c[0] ? ((c[1] - c[2]) / d) % 6 : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4;
    return (x * 60 + 360) % 360;
  }
  function hueGap(a, b) { var d = Math.abs(hue(a) - hue(b)); return Math.min(d, 360 - d); }
  // Yellows go muddy when darkened, so they come last; near-duplicates are skipped.
  function vivid(c) { var h = hue(c); return chroma(c) - (h > 33 && h < 80 ? 90 : 0); }
  function deep(c, min) { var v = c, k = 0; while (contrast(v, '#ffffff') < min && k++ < 40) v = mix(v, '#000000', 0.07); return v; }

  // ---- everything a page wears in one palette, worked out without touching the page ----
  function dress(p) {
    var T = derive(p, dark), link = readable(contrast(T.sat, T.paper) > contrast(T.star, T.paper) ? T.sat : T.star, T.paper, T.ink, 4.5);
    T.stops = p.stops; T.inks = INKS[T.name] || p.stops.slice(1);
    // Where the intro's lettering gradient ends. Mixing ink with a complementary accent turns to
    // mud, so it runs to the palette colour nearest the ink's own hue; a neutral ink takes a tint
    // of the link colour, and with no near neighbour it simply runs to a softer ink.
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
    // The home page is dark whatever the setting, so the cover it wears while it loads is its own dark.
    vars['--veil'] = VEILS[T.name] || T.paper;
    // Card colours: the home page fills the window with the palette. Each menu entry has its own colour,
    // deep enough that white text passes 4.5:1 on it.
    var all = p.stops.concat(p.accents || []), pool = [];
    all.map(function (c) { return deep(c, dark ? 9.5 : 5.8); }).sort(function (a, b) { return vivid(b) - vivid(a); })
      .forEach(function (c) { if (pool.every(function (q) { return dist(q, c) > 28; })) pool.push(c); });
    ['--c0', '--c1', '--c2', '--c3', '--c4'].forEach(function (k, i) { vars[k] = pool[i % pool.length]; });
    var pale = all.slice().sort(function (a, b) { return lum(b) - lum(a); })[0];
    vars['--fg'] = mix(pale, '#ffffff', 0.82);
    // the accent is the intro's: its star or its cat's nose, whichever is livelier, lit enough for a dark sky
    var spark = chroma(T.star) >= chroma(T.sat) ? T.star : T.sat, k = 0;
    if (chroma(spark) < 70) { var g = rgb(spark), m = (g[0] + g[1] + g[2]) / 3; spark = hex(g.map(function (v) { return m + (v - m) * 2; })); }
    while (lum(spark) < 0.34 && k++ < 20) spark = mix(spark, '#ffffff', 0.1);
    vars['--tint'] = spark;
    return { theme: T, vars: vars };
  }

  // ---- apply to the page ----
  var root = document.documentElement, home = !!(document.currentScript && document.currentScript.dataset.page === 'home');
  function wear(d) {
    Object.keys(d.vars).forEach(function (k) { root.style.setProperty(k, d.vars[k]); });
    root.style.colorScheme = dark ? 'dark' : 'light';
    root.dataset.palette = d.theme.name;
    root.dataset.theme = dark ? 'dark' : 'light';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    meta.content = home ? d.vars['--veil'] : d.theme.paper;
  }
  var worn = dress(PALETTES[index]); wear(worn);

  // ---- hand over ----
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.MERUW = {
    theme: worn.theme, vars: worn.vars, palettes: PALETTES.map(function (p) { return p.name; }),
    // for a page that changes places without leaving: what another palette looks like, and putting it on
    dress: function (name) { return dress(PALETTES.filter(function (p) { return p.name === name; })[0]); },
    wear: function (d) { wear(d); window.MERUW.theme = d.theme; window.MERUW.vars = d.vars; }
  };
  if (home && !reduced && query.get('intro') !== '0') {
    root.classList.add('typing');  // the page opens on its place asleep, see magic.js
    setTimeout(function () {       // never leave the menu hidden if that script fails to load
      if (!window.MERUW.awake) root.classList.remove('typing');
    }, 6000);
  }
})();
