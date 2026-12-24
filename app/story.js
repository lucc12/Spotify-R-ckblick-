// Zeichnet die Bilder für die Story, 1080 mal 1920.
import { motiv, zeichen, zeichne } from './muster.js';
import { fotoVon, toenen, FB, FH } from './foto.js';
const W = 1080, H = 1920, A = '"Barlow Condensed", "Arial Narrow", sans-serif', T = '"Hanken Grotesk Variable", "Helvetica Neue", sans-serif', zahl = (n) => n.toLocaleString('de-DE');
const METALL = {
  Gold: { bahn: ['#8f6a22', '#f6dc94', '#c99a3e', '#fbeab8', '#b0842f', '#e8c56d'], tinte: '#1c1204' }, Silber: { bahn: ['#8b9396', '#f7f9f9', '#b9c0c3', '#ffffff', '#9ea6a9', '#dfe4e5'], tinte: '#0d0f11' }, Stahl: { bahn: ['#4b5255', '#a7afb2', '#6d7578', '#bcc3c6', '#575e61', '#8f979a'], tinte: '#0a0c0d' }
};
const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function passend(g, t, gewicht, gross, breite, schrift, klein = 28) { let s = gross; do { g.font = `${gewicht} ${s}px ${schrift}`; s -= 2; } while (g.measureText(t).width > breite && s > klein); if (g.measureText(t).width > breite) { while (t.length > 1 && g.measureText(t + '…').width > breite) t = t.slice(0, -1); t = t.trimEnd() + '…'; } return t; }
const schreib = (g, t, x, y, { gewicht = 600, gross = 40, breite = 900, schrift = T, farbe = '#f3f5f5', rechts = false } = {}) => { t = passend(g, t, gewicht, gross, breite, schrift); g.fillStyle = farbe; g.textAlign = rechts ? 'right' : 'left'; g.fillText(t, x, y); g.textAlign = 'left'; };

function grund({ z, name, claim, quellen = [] }, unter) {
  const [c, g] = leinwand(W, H); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const v = g.createRadialGradient(W / 2, 780, 40, W / 2, 780, 1100); v.addColorStop(0, '#343b3f'); v.addColorStop(0.5, '#111416'); v.addColorStop(1, '#000'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(225,232,234,.085)'; g.lineWidth = 2.4; const r = zeichen('rille'); zeichne(g, r.a, W / 2, 780, 1010);
  schreib(g, z.mein, 76, 208, { gewicht: 800, gross: 138, breite: 930, schrift: A }); schreib(g, unter, 80, 272, { gross: 44, farbe: '#c3c9cb' });
  schreib(g, 'Gehört auf Spotify', 80, 1822, { gross: 36, farbe: '#c3c9cb' }); schreib(g, name, 1000, 1822, { gewicht: 800, gross: 60, schrift: A, rechts: true });
  if (quellen.length) schreib(g, 'Fotos: ' + quellen.join(', '), 80, 1870, { gross: 22, breite: 920, farbe: '#8d9598' }); else schreib(g, claim, 1000, 1864, { gross: 28, farbe: '#8d9598', rechts: true });
  return [c, g];
}
function werte(g, rb, y) { if (rb.rang) return schreib(g, 'Rangliste von Spotify', 80, y, { gross: 40, farbe: '#aeb5b8' }); [[zahl(rb.minuten), 'Minuten'], [zahl(rb.plays), rb.plays === 1 ? 'Play' : 'Plays'], [zahl(rb.kuenstler), 'Künstler']].forEach(([a, b], i) => { schreib(g, a, 80 + i * 330, y, { gewicht: 800, gross: 96, breite: 300, schrift: A }); schreib(g, b, 82 + i * 330, y + 46, { gross: 34, farbe: '#aeb5b8' }); }); }

export function storyKuenstler(o) {
  const { rb, satz, B } = o, top = rb.top, [c, g] = grund(o, top.length < 5 ? 'Meine Top-Künstler' : 'Meine Top 5 Künstler');
  const platz = [[540, 720, 1.0, 0, 0.12], [262, 752, 0.8, -8, 0.62], [818, 752, 0.8, 8, -0.62], [92, 800, 0.64, -15, 0.8], [988, 800, 0.64, 15, -0.8]];
  for (let i = Math.min(top.length, 5) - 1; i >= 0; i--) {
    const [x, y, s, w, n] = platz[i], b = B.bild(690, 960, { index: satz.findIndex((k) => k.name === top[i].name), neig: [n, 0.16], luft: 1.16 });
    g.save(); g.translate(x, y); g.rotate(w * Math.PI / 180); g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 60; g.shadowOffsetY = 26; g.drawImage(b, -345 * s, -480 * s, 690 * s, 960 * s); g.restore();
  }
  top.forEach((k, i) => { const y = 1286 + i * 98; g.fillStyle = 'rgba(255,255,255,.16)'; if (i) g.fillRect(80, y - 72, 920, 2); schreib(g, String(i + 1), 80, y, { gewicht: 800, gross: i ? 68 : 84, schrift: A, farbe: i ? '#aeb5b8' : '#f0cd7c' }); schreib(g, k.name, 164, y, { gewicht: 800, gross: i ? 68 : 84, breite: 560, schrift: A }); if (k.plays !== null) schreib(g, `${zahl(k.plays)} ${k.plays === 1 ? 'Play' : 'Plays'}`, 1000, y - 4, { gross: 38, farbe: '#c3c9cb', rechts: true }); });
  return c;
}

function platte(g, x, y, w, h, art, name) {
  const M = METALL[art], k = 40, [c, q] = leinwand(w, h), form = (p) => { p.beginPath(); p.moveTo(14, 0); p.lineTo(w - k, 0); p.lineTo(w, k); p.lineTo(w, h - 14); p.quadraticCurveTo(w, h, w - 14, h); p.lineTo(k, h); p.lineTo(0, h - k); p.lineTo(0, 14); p.quadraticCurveTo(0, 0, 14, 0); p.closePath(); };
  form(q); q.clip(); const v = q.createLinearGradient(0, h, w, -h * 0.4); M.bahn.forEach((f, i) => v.addColorStop(i / (M.bahn.length - 1), f)); q.fillStyle = v; q.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) { q.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; q.fillRect((i * 397) % w - 200, (i * 53.7) % h, 200 + (i * 71) % 500, 1); }
  // Bild oder Motiv des Künstlers, nach links ausgeblendet
  const [e, p] = leinwand(w, h), F = fotoVon(name); if (F) { const bw = 520, bh = bw * FH / FB; p.drawImage(toenen(F.dunkel, M.tinte), w - bw, (h - bh) * 0.4, bw, bh); } else { p.strokeStyle = M.tinte; p.lineWidth = 1.7; p.globalAlpha = 0.72; const m = motiv(name); zeichne(p, [...m.a, ...m.b], w - 190, h / 2, h * 0.78); p.globalAlpha = 1; }
  p.globalCompositeOperation = 'destination-in'; const a = p.createLinearGradient(w - 520, 0, w - 230, 0); a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(1, '#000'); p.fillStyle = a; p.fillRect(0, 0, w, h); q.drawImage(e, 1.5, 2); q.globalAlpha = 0.9; q.drawImage(e, 0, 0); q.globalAlpha = 1;
  form(q); q.lineWidth = 7; const l = q.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(255,255,255,.95)'); l.addColorStop(0.5, 'rgba(255,255,255,.15)'); l.addColorStop(1, 'rgba(0,0,0,.6)'); q.strokeStyle = l; q.stroke();
  g.save(); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 34; g.shadowOffsetY = 16; g.drawImage(c, x, y); g.restore(); return M.tinte;
}
export function storySongs(o) {
  const top = o.rb.songs.slice(0, 5), [c, g] = grund(o, top.length < 5 ? 'Meine Top-Songs' : 'Meine Top 5 Songs'); let y = 330;
  top.forEach((s, i) => { const h = i ? 208 : 288, t = platte(g, 64, y, 952, h, ['Gold', 'Silber', 'Silber', 'Stahl', 'Stahl'][i], s.von[0]), m = y + h / 2, gr = i ? 150 : 216, x = i ? 190 : 226; schreib(g, String(i + 1), 100, m + gr * 0.355, { gewicht: 800, gross: gr, schrift: A, farbe: t });
    schreib(g, s.titel, x, m - (i ? 12 : 18), { gewicht: 800, gross: i ? 76 : 104, breite: i ? 470 : 450, schrift: A, farbe: t }); schreib(g, s.von.join(', '), x + 2, m + (i ? 34 : 38), { gewicht: 700, gross: i ? 34 : 40, breite: 430, farbe: t }); schreib(g, o.rb.rang ? s.album : `${zahl(s.plays)} ${s.plays === 1 ? 'Play' : 'Plays'}`, x + 2, m + (i ? 76 : 90), { breite: 430, gross: i ? 32 : 38, farbe: t }); y += h + 24; });
  werte(g, o.rb, 1684); return c;
}
export function storyKarte(o) { const [c, g] = grund(o, `${o.karte.name}, ${o.karte.titel}`); g.save(); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 70; g.shadowOffsetY = 30; g.drawImage(o.B.bild(1080, 1400, { luft: 1.2, neig: [0.4, 0.16] }), 0, 250); g.restore(); werte(g, o.rb, 1700); return c; }
