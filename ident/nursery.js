/* meruw.dev home page: the nursery, where places are painted and grown.
 *
 * Some places need work before they can be drawn: a garden is painted petal by petal (garden.js, skies.js), a
 * bed of glass flowers is laid out petal by petal (flora.js). That takes up to a third of a second. The page's own
 * place is made on the spot, behind the opening; those that wait in the bubbles are made here, in a worker, so
 * that nothing stutters while the visitor is looking.
 */
(function () {
  'use strict';
  // o: place, W, H and k (the sheet, and its pixels per page pixel), room, one, two, cx, cy, S, shore, left (all in page pixels), at (the layout in window heights), seed
  function make(o) {
    const { garden, skies, flora } = self.MERUW, { place, W, H, k, room, one, two } = o, lights = { room, one, two, cx: o.cx * k, S: o.S * k };
    const sheet = place === 'garden' ? garden(W, H, { ...lights, cy: o.cy * k, left: o.left * k }) : skies && skies[place] ? skies[place](W, H, { ...lights, line: o.shore * k }) : null, plan = flora && flora.PLANTS[place]; if (!plan) return { sheet, bed: null };
    const b = flora.seedbed(o.seed); plan(b, { ...o.at, spots: place === 'garden' && sheet ? sheet.spots : null }); return { sheet, bed: flora.press(b) };
  }
  if (typeof document === 'undefined') {          // the worker's side
    self.window = self; self.MERUW = {}; self.document = { createElement() { const c = new OffscreenCanvas(1, 1), get = c.getContext.bind(c); c.getContext = kind => get(kind, { willReadFrequently: true }); return c; } };      // painted in memory: handing it over is quick then
    importScripts('garden.js', 'skies.js', 'flora.js');
    self.onmessage = e => { const { sheet, bed } = make(e.data), pic = sheet && sheet.transferToImageBitmap(), own = pic ? [pic] : []; if (bed) own.push(...bed.batches.flatMap(b => [b.v.buffer, b.ix.buffer]), bed.glass.buffer, bed.dots.buffer); self.postMessage({ id: e.data.id, sheet: pic, bed }, own); }; return;
  }
  const here = document.currentScript.src, waiting = new Map(); let hand = null, count = 0, alone = typeof OffscreenCanvas === 'undefined';
  const byHand = () => { alone = true; for (const [o, done] of waiting.values()) setTimeout(() => done(make(o)), 0); waiting.clear(); };
  function open() { if (hand || alone) return; try { hand = new Worker(here); hand.onmessage = e => { const w = waiting.get(e.data.id); waiting.delete(e.data.id); if (w) w[1](e.data); }; hand.onerror = byHand; } catch (e) { alone = true; } }
  window.MERUW = window.MERUW || {}; window.MERUW.nursery = {
    make, open,
    // the same, sooner or later; answers with a way to call it off
    later(o, done) { open(); const id = ++count; waiting.set(id, [o, done]); if (alone) byHand(); else hand.postMessage({ ...o, id }); return () => waiting.delete(id); }
  };
})();
