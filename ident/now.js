/* meruw.dev: what is playing, behind the mark beside "Music" on the about page.
 *
 * While a song plays on the PC of the owner, the two notes of the mark hop. Whoever goes over them finds its name in place of the
 * paragraph, beside a small record and a cat, in the colours of a rainbow that goes by while its letters hop too. When nothing plays
 * the notes rest, the cat dozes, and the name is that of the last one, in plain ink. When nobody answers, the mark is just a mark.
 * The name comes from a small mailbox, where a program on the PC leaves it.
 */
(function () {
  'use strict';
  const mark = document.querySelector('[data-song]'), where = mark && mark.dataset.song; if (!where || !window.fetch || !window.MERUW || !window.MERUW.stage) return;
  const M = window.MERUW, { hypot, atan2, floor, abs, exp, min, max, sin, cos, PI } = Math, make = (tag, on, name) => { const el = document.createElement(tag); if (name) el.className = name; if (on) on.append(el); return el; };
  const section = mark.closest('section'), text = section.querySelector('p'), still = matchMedia('(prefers-reduced-motion: reduce)').matches, HOMES = ['https://open.spotify.com/', 'https://soundcloud.com/'], EVERY = 15000;
  const line = make('a', null, 'song'), box = make('span', line, 'spin'), words = make('span', line), when = make('span', words), name = make('b', words), by = make('span', words); line.hidden = true; line.target = '_blank'; line.rel = 'noopener'; text.after(line);
  let song = null, open = false, seen = false, timer = 0, leaving = 0;

  // ---- the record, and who looks at it ----
  // A small one in dots, like the figures in the list of notes: a record lying down and, beside it, a cat in the colours of
  // the one of the meadow, set dot by dot because she is so small. While a song plays the record turns and she keeps time; when it is
  // over she dozes.
  const HEAD = ['.DD.........DD.', '.DDF.......FDD.', '.DPFF.MMM.FFPD.', '.FPFFFMFMFFFPF.', 'FFFFFFFFFFFFFFF', 'FFFFFFFFFFFFFFF', 'FFFFFFFFFFFFFFF', 'FBBFFFLNLFFFBBF', 'FBBFFLLLLLFFBBF', '.FFFFLLLLLFFFF.', '..FFFFLLLFFFF..'], AWAKE = [[3, 5], [2, 6], [4, 6], [11, 5], [10, 6], [12, 6]], DOZING = [[2, 5], [4, 5], [3, 6], [10, 5], [12, 5], [11, 6]];
  const BODY = ['..FFFFFFFFF..', '..FFLLLLLFF..', '.MMFLLLLLFMM.', '.FFFFLLLFFFF.', '.MMFFFFFFFMM.', '.FFFFFSFFFFF.', '.FFFFFSFFFFF.', '.FLLLFSFLLLF.', '..LLLL.LLLL..'], TAIL = 'FFFFMMFFMMFDDD', FUR = {}; for (const [k, a, b] of [['F', '#e9d8c6', '#d6c1b2'], ['L', '#fbf3e8', '#ecdfd2'], ['M', '#b39d8f', '#a48d80'], ['D', '#6f615e', '#5f5250'], ['P', '#e3b0a6', '#d79f98'], ['B', '#efb5ae', '#e9aaa4'], ['N', '#c27a6c', '#c27a6c'], ['S', '#c9b2a3', '#c0a898'], ['E', '#3f7aa3', '#3f7aa3']]) FUR[k] = [a, b].map(q => M.voxel.pack(M.voxel.rgb(q)));
  const { pack, rgb } = M.voxel, inks = h => h.map(q => pack(rgb(q))), DAY = inks(['#1b2133', '#262e44', '#3a4662', '#6377a0', '#a9bbe0']), NIGHT = inks(['#29314a', '#353f5b', '#4b5a7c', '#7489b3', '#b6c7e8']), LABEL = inks(['#c96a8a', '#e58aa6', '#f7d3dd']), LOW = .62;
  let stage = null, on = 0, turned = .6, fresh = false, shut = 0;
  function draw(v, t, dt, still) {
    const want = song && song.now ? 1 : 0, night = document.documentElement.dataset.now === 'dark', tones = night ? NIGHT : DAY; if (fresh) { fresh = false; on = want; } on += max(-dt * 1.6, min(dt * 1.6, want - on)); turned += dt * 2.2 * on;
    const R = v.w * .325, cx = R + 1, cy = v.h - R * sin(LOW) - 3;
    for (let y = floor(cy - R); y < cy + R; y++) for (let x = floor(cx - R); x < cx + R; x++) {
      const dx = (x + .5 - cx) / R, dz = (y + .5 - cy) / (R * sin(LOW)), r = hypot(dx, dz), z = dz * R * cos(LOW), n = M.grain[(y & 63) << 6 | x & 63] / 255 - .5; if (r > 1) { if (dz > 0 && hypot(dx, (y - 1.5 - cy) / (R * sin(LOW))) <= 1) v.dot(x, y, z, tones[0]); continue; } if (r < .06) { v.dot(x, y, z, tones[0]); continue; }
      const a = atan2(dz, dx); if (r < .35) { const b = ((a - turned) % (2 * PI) + 2 * PI) % (2 * PI); v.dot(x, y, z, LABEL[r > .15 && r < .28 && b < 1.1 ? 2 : r > .31 ? 0 : 1]); continue; }
      const shine = exp(-((abs(sin(a + .95)) / .34) ** 2)), groove = r > .43 && r < .94 && floor(r * 12.5) % 2 ? .75 : 0; v.dot(x, y, z, tones[max(0, min(4, floor((r > .95 ? 1.6 : .7) + groove + shine * (1.3 + groove) + n * .7 + .5)))]);
    }
    // she: the tail behind, then the body, then the head on its own
    const x0 = cx + R - 2 | 0, y0 = v.h - 10, side = still ? 0 : sin(t * PI / .62) * on, put = (x, y, k) => { x |= 0; v.dot(x, y, 900, FUR[k][M.grain[(y & 63) << 6 | x & 63] / 255 < (x - x0) / 15 - .35 ? 1 : 0]); }, rows = (list, x, y) => list.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') put(x + i, y + j, row[i]); });
    [...TAIL].forEach((k, i) => { const u = i / (TAIL.length - 1), sway = still ? 0 : sin(t * (.9 + .9 * on) - u * 1.5) * u * u * 1.7, x = x0 + 12.5 + sin(min(1, u * 1.5) * PI / 2) * 4 + sway, y = y0 + 7 - u * 11; put(x, y | 0, k); put(x + 1, y | 0, k); });
    rows(BODY, x0 + 1, y0); const dy = still ? 0 : on > .5 ? abs(side) > .6 ? 1 : 0 : sin(t * 1.3) > 0 ? 1 : 0, hx = x0 + (still ? 0 : side > .75 ? 1 : side < -.75 ? -1 : 0), hy = y0 - 10 + dy; rows(HEAD, hx, hy); for (const [x, y] of on > .5 ? AWAKE : DOZING) put(hx + x, hy + y, 'E');
  }

  // ---- its name ----
  // the letters come up from under their line, as those of the address do; the words stay whole, so that nothing jumps. Each letter knows
  // its place, for the rainbow of the page; those that are written joined, as in Arabic, stay together
  const APART = /(\s+|[\p{scx=Han}\p{scx=Hira}\p{scx=Kana}]\p{M}*)/u;      // where a line may break: at a space, and around every letter of Chinese and Japanese
  const cut = q => /\p{Script=Arabic}/u.test(q) ? [q] : Intl.Segmenter ? Array.from(new Intl.Segmenter().segment(q), p => p.segment) : [...q];
  function write(words) {
    let i = 0; name.style.setProperty('--n', max(9, [...words].length)); name.replaceChildren(...words.split(APART).filter(Boolean).map(word => { if (!word.trim()) return ' '; const el = document.createElement('i'); for (const c of cut(word)) { const q = make('i', el); q.textContent = c; q.style.setProperty('--i', i); if (still) { i++; continue; } q.animate([{ transform: 'translateY(1.25em)' }, { transform: 'none' }], { duration: 480, delay: 90 + min(i++, 40) * 15, easing: 'cubic-bezier(.3, .7, .2, 1)', fill: 'backwards' }); } return el; })); trim();
  }
  // a long name is cut at its third line, and the letters that are left out must not hop into sight
  function trim() { const end = name.offsetTop + name.clientHeight - 12, all = Array.from(name.querySelectorAll('i i'), q => [q, q.offsetTop > end]); for (const [q, out] of all) q.style.visibility = out ? 'hidden' : ''; }
  // from the rainbow to the ink and back, without a jump
  function tint() { const on = song.now; if (line.classList.contains('on') === on) return; const from = Array.from(name.querySelectorAll('i i'), q => { const { color, translate, rotate } = getComputedStyle(q); return [q, { color, translate, rotate }]; }); line.classList.toggle('on', on); if (!still) for (const [q, was] of from) q.animate([was], { duration: 700, easing: 'ease-out' }); }
  const says = () => song.now ? 'rn listening to' : 'paused on';
  function fill() { line.href = song.url; line.setAttribute('aria-label', `${says()} ${song.name}, by ${song.by}. It opens ${song.from === 'soundcloud' ? 'SoundCloud' : 'Spotify'}.`); when.textContent = says(); by.textContent = 'by ' + song.by; line.classList.toggle('on', song.now); write(song.name); }
  function show(on) {
    clearTimeout(leaving); on = on && !!song; if (on === open) return; open = on; clearTimeout(shut); mark.setAttribute('aria-expanded', String(on)); if (!on) { section.classList.remove('plays'); shut = setTimeout(() => { line.hidden = true; }, 300); return; }
    line.hidden = false; line.style.top = text.offsetTop + 'px'; fill(); fresh = true; if (!stage) stage = M.stage(box, { rate: 20, tall: w => w * .46 | 0, draw }); else stage.again(); line.offsetWidth; section.classList.add('plays');
  }
  function hear(q) {
    q = q && typeof q.name === 'string' && q.name && typeof q.by === 'string' && HOMES.some(h => String(q.url).startsWith(h)) ? q : null; const same = q && song && q.url === song.url; if (same && q.now === song.now || !q && !song) return;
    song = q; if (mark.keep) mark.keep(!!(song && song.now)); mark.classList.toggle('knows', !!song); for (const [k, v] of [['role', 'button'], ['tabindex', '0'], ['aria-label', 'What I am listening to'], ['aria-expanded', String(open)]]) if (song) mark.setAttribute(k, v); else mark.removeAttribute(k); if (song) mark.removeAttribute('aria-hidden'); else mark.setAttribute('aria-hidden', 'true');
    if (!open) return; if (!song) return show(false); if (same) { when.textContent = says(); line.setAttribute('aria-label', line.getAttribute('aria-label').replace(/^(rn listening to|paused on)/, says())); tint(); } else fill(); if (still) { fresh = true; stage.again(); }
  }
  async function ask() {
    clearTimeout(timer); if (!seen || document.hidden) return; try { const r = await fetch(where, { signal: AbortSignal.timeout(6000) }); hear(r.ok ? await r.json() : null); } catch { hear(null); } clearTimeout(timer); timer = setTimeout(ask, EVERY);
  }

  // a mouse only has to pass over it, a finger touches it, and the keyboard reaches it too
  const later = () => { clearTimeout(leaving); leaving = setTimeout(show, 220, false); }; let mouse = false;
  for (const el of [mark, line]) { el.addEventListener('pointerenter', e => { mouse = e.pointerType === 'mouse'; if (mouse) show(true); }); el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') later(); }); el.addEventListener('focus', () => { if (el.matches(':focus-visible')) show(true); }); el.addEventListener('blur', later); }
  mark.addEventListener('click', () => { if (!mouse) show(!open); }); mark.addEventListener('keydown', e => { if (e.key === 'Escape') show(false); }); document.addEventListener('pointerdown', e => { if (open && !mark.contains(e.target) && !line.contains(e.target)) show(false); });
  new IntersectionObserver(([e]) => { const was = seen; seen = e.isIntersecting; if (seen && !was) ask(); }, { rootMargin: '20% 0px' }).observe(section); document.addEventListener('visibilitychange', ask); addEventListener('resize', () => { if (open) trim(); });
})();
