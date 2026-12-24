{ const m = /[?&]seed=(\d+)/.exec(location.search); if (m) { let s = +m[1]; Math.random = () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; } }
(() => { let q = [], id = 0, now = 0; const real = performance.now.bind(performance); window.pnow = real; performance.now = () => now;
window.requestAnimationFrame = f => { q.push([++id, f]); return id; };
window.cancelAnimationFrame = i => { q = q.filter(x => x[0] !== i); };
window.__tick = (s, dt = 1000 / 60) => { for (let n = Math.round(s * 1000 / dt); n--;) { now += dt; const r = q; q = []; r.forEach(x => x[1](now)); } };
Object.defineProperty(document, 'hidden', { get: () => false }); })();
