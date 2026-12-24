// Alle Klänge werden hier erzeugt, es gibt keine Tondateien. Jede Funktion schreibt in ein Ziel, live oder für das Video.
let rauschen = null;
function noise(c) { if (rauschen?.sampleRate === c.sampleRate) return rauschen; const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let s = 1; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; } return (rauschen = b); }
const huelle = (g, t, auf, hoch, ab) => { g.setValueAtTime(0.0001, t); g.exponentialRampToValueAtTime(hoch, t + auf); g.exponentialRampToValueAtTime(0.0001, t + auf + ab); };
function ton(c, z, t, f, vol, ab, { art = 'sine', auf = 0.002, bis = null } = {}) { const o = c.createOscillator(), g = c.createGain(); o.type = art; o.frequency.setValueAtTime(f, t); if (bis) o.frequency.exponentialRampToValueAtTime(bis, t + auf + ab * 0.6); huelle(g.gain, t, auf, vol, ab); o.connect(g).connect(z); o.start(t); o.stop(t + auf + ab + 0.05); }
function hauch(c, z, t, von, bis, vol, ab, { auf = 0.01, q = 1, art = 'bandpass', start = 0 } = {}) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise(c); s.loop = true; f.type = art; f.Q.value = q; f.frequency.setValueAtTime(von, t); f.frequency.exponentialRampToValueAtTime(bis, t + auf + ab); huelle(g.gain, t, auf, vol, ab); s.connect(f).connect(g).connect(z); s.start(t, start); s.stop(t + auf + ab + 0.05); }
// Angeschlagenes Metall: die Teiltöne liegen schief zueinander, sonst klänge es nach Glocke
const metall = (c, z, t, f, vol, ab) => { [[1, 1, 1], [2.756, 0.55, 0.7], [5.404, 0.34, 0.45], [8.933, 0.2, 0.28], [13.34, 0.1, 0.16]].forEach(([m, v, l]) => { if (f * m < 18000) ton(c, z, t, f * m, vol * v, ab * l); }); hauch(c, z, t, 7000, 5000, vol * 0.5, 0.03, { auf: 0.001 }); };
function laser(c, z, t, d, vol = 1) {
  const g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 5; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.075 * vol, t + 0.05); g.gain.setValueAtTime(0.075 * vol, t + d - 0.06); g.gain.linearRampToValueAtTime(0.0001, t + d); f.connect(g).connect(z);
  for (const [q, v] of [[92, 1], [92.9, 1], [184.6, 0.6], [1380, 0.12]]) { const o = c.createOscillator(), h = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(q, t); o.frequency.linearRampToValueAtTime(q * 1.09, t + d); h.gain.value = v; o.connect(h).connect(f); o.start(t); o.stop(t + d + 0.02); }
  hauch(c, z, t, 5200, 7600, 0.05 * vol, d * 0.8, { auf: d * 0.2, q: 0.7 }); for (let i = 0, x = 0; x < d - 0.04; i++, x += 0.018 + ((i * 7919) % 23) / 700) hauch(c, z, t + x, 3000 + ((i * 6101) % 50) * 110, 2400, (0.05 + ((i * 31) % 7) / 60) * vol, 0.012, { auf: 0.001, q: 3, start: (i * 0.137) % 1.8 });
}
export const KLAENGE = {
  blaettern: (c, z, t) => { hauch(c, z, t, 2200, 900, 0.05, 0.09); metall(c, z, t + 0.05, 1900, 0.022, 0.25); },
  umdrehen: (c, z, t) => { hauch(c, z, t, 500, 2600, 0.12, 0.26, { auf: 0.12 }); metall(c, z, t + 0.34, 980, 0.07, 0.9); },
  gravieren: (c, z, t) => laser(c, z, t, 1.5, 0.5),
  praegen: (c, z, t) => { hauch(c, z, t, 400, 1800, 0.09, 0.16, { auf: 0.07 }); ton(c, z, t + 0.2, 130, 0.42, 0.28, { bis: 46 }); metall(c, z, t + 0.2, 640, 0.12, 1.3); },
  Stahl: (c, z, t) => { ton(c, z, t + 0.2, 120, 0.3, 0.2, { bis: 50 }); metall(c, z, t + 0.2, 420, 0.1, 0.8); }, Silber: (c, z, t) => { ton(c, z, t + 0.2, 120, 0.24, 0.2, { bis: 50 }); metall(c, z, t + 0.2, 880, 0.1, 1.5); },
  Gold: (c, z, t) => { ton(c, z, t + 0.2, 120, 0.24, 0.2, { bis: 50 }); [660, 990, 1320].forEach((f, i) => metall(c, z, t + 0.2 + i * 0.07, f, 0.07, 1.7)); }, Schwarz: (c, z, t) => { ton(c, z, t + 0.2, 90, 0.5, 0.7, { bis: 34 }); metall(c, z, t + 0.2, 330, 0.1, 2.2); metall(c, z, t + 0.34, 495, 0.06, 2); },
  pack: (c, z, t) => { hauch(c, z, t, 300, 900, 0.05, 0.4, { auf: 0.2 }); for (let i = 0; i < 9; i++) hauch(c, z, t + 0.9 + i * 0.08, 2600 + (i % 3) * 900, 1800, 0.06, 0.04, { auf: 0.004, start: i * 0.17 }); for (let i = 0; i < 14; i++) hauch(c, z, t + 1.66 + i * 0.022, 2400 + i * 260, 5200, 0.16, 0.035, { auf: 0.002, q: 0.8, start: i * 0.11 }); ton(c, z, t + 1.7, 150, 0.35, 0.3, { bis: 50 }); [660, 880, 990, 1320].forEach((f, i) => metall(c, z, t + 2.6 + i * 0.13, f, 0.06, 1.6)); },
  laser: (c, z, t) => laser(c, z, t, 1.2), brennen: (c, z, t) => laser(c, z, t, 1.65, 0.75), schlag: (c, z, t) => { ton(c, z, t, 110, 0.55, 0.5, { bis: 38 }); metall(c, z, t, 210, 0.17, 1.6); metall(c, z, t + 0.02, 317, 0.1, 1.2); },
  glanz: (c, z, t) => { [880, 1320, 1760].forEach((f, i) => metall(c, z, t + i * 0.06, f, 0.06, 2.2)); }, flug: (c, z, t) => { hauch(c, z, t, 200, 3800, 0.22, 0.22, { auf: 0.42 }); },
  steigen: (c, z, t) => { hauch(c, z, t, 600, 2000, 0.08, 0.14, { auf: 0.06 }); metall(c, z, t + 0.22, 1180, 0.05, 0.7); }, eins: (c, z, t) => { ton(c, z, t + 0.3, 100, 0.5, 0.6, { bis: 38 }); [660, 990, 1320, 1980].forEach((f, i) => metall(c, z, t + 0.3 + i * 0.05, f, 0.07, 2)); }
};
function kette(c, laut = 0.8) { const d = c.createDynamicsCompressor(), g = c.createGain(); d.threshold.value = -14; d.ratio.value = 6; d.attack.value = 0.002; g.gain.value = laut; g.connect(d).connect(c.destination); return g; }

let ctx = null, ziel = null; export const ton_ = { an: true };
// Browser geben Ton erst nach der ersten Berührung frei
export function wecken() { if (!ton_.an) return; try { if (!ctx) { ctx = new (globalThis.AudioContext || globalThis.webkitAudioContext)(); ziel = kette(ctx); } if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch {} }
export function spiel(name) { if (!ton_.an || !ctx || ctx.state !== 'running' || !KLAENGE[name]) return; try { KLAENGE[name](ctx, ziel, ctx.currentTime + 0.01); } catch {} }
// Tonspur für das Video: [[Zeit, Klang], …]
export async function tonspur(folge, dauer, rate = 48000) { const c = new OfflineAudioContext(2, Math.ceil(dauer * rate), rate), z = kette(c, 0.9); for (const [t, n] of folge) KLAENGE[n](c, z, t); return c.startRendering(); }
