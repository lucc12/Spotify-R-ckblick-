// Zeichnet die Bilder für die Story, 1080 mal 1920.
import { motiv, zeichen, zeichne } from './muster.js';
import { logo } from './logo.js';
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
  schreib(g, 'Gehört auf Spotify', 80, 1822, { gross: 36, farbe: '#c3c9cb' }); schreib(g, name, 1000, 1822, { gewicht: 800, gross: 60, schrift: A, rechts: true }); g.font = `800 60px ${A}`; logo(g, 1000 - g.measureText(name).width - 56, 1796, 38, { fein: false });
  if (quellen.length) schreib(g, 'Fotos: ' + quellen.join(', '), 80, 1870, { gross: 22, breite: 920, farbe: '#8d9598' }); else schreib(g, claim, 1000, 1864, { gross: 28, farbe: '#8d9598', rechts: true });
  return [c, g];
}
function werte(g, rb, y, teil = 1) { if (rb.rang) return schreib(g, 'Rangliste von Spotify', 80, y, { gross: 40, farbe: '#aeb5b8' }); [[zahl(Math.round(rb.minuten * teil)), 'Minuten'], [zahl(Math.round(rb.plays * teil)), rb.plays === 1 ? 'Play' : 'Plays'], [zahl(Math.round(rb.kuenstler * teil)), 'Künstler']].forEach(([a, b], i) => { schreib(g, a, 80 + i * 330, y, { gewicht: 800, gross: 96, breite: 300, schrift: A }); schreib(g, b, 82 + i * 330, y + 46, { gross: 34, farbe: '#aeb5b8' }); }); }

const PLATZ = [[540, 720, 1.0, 0, 0.12], [262, 752, 0.8, -8, 0.62], [818, 752, 0.8, 8, -0.62], [92, 800, 0.64, -15, 0.8], [988, 800, 0.64, 15, -0.8]], KB = 690, KH = 960;
const kartenNr = (o, i) => o.satz.findIndex((k) => k.name === o.rb.top[i].name), titelK = (o) => o.rb.top.length < 5 ? 'Meine Top-Künstler' : 'Meine Top 5 Künstler', titelS = (o) => Math.min(5, o.rb.songs.length) < 5 ? 'Meine Top-Songs' : 'Meine Top 5 Songs';
function legen(g, b, x, y, s, w, schatten = true) { g.save(); g.translate(x, y); g.rotate(w * Math.PI / 180); if (schatten) { g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 60; g.shadowOffsetY = 26; } g.drawImage(b, -KB / 2 * s, -KH / 2 * s, KB * s, KH * s); g.restore(); }
function rang(g, k, i, a = 1) { const y = 1286 + i * 98; g.save(); g.globalAlpha *= a; g.translate((1 - a) * 60, 0); g.fillStyle = 'rgba(255,255,255,.16)'; if (i) g.fillRect(80, y - 72, 920, 2); schreib(g, String(i + 1), 80, y, { gewicht: 800, gross: i ? 68 : 84, schrift: A, farbe: i ? '#aeb5b8' : '#f0cd7c' }); schreib(g, k.name, 164, y, { gewicht: 800, gross: i ? 68 : 84, breite: 560, schrift: A }); if (k.plays !== null) schreib(g, `${zahl(k.plays)} ${k.plays === 1 ? 'Play' : 'Plays'}`, 1000, y - 4, { gross: 38, farbe: '#c3c9cb', rechts: true }); g.restore(); }
export function storyKuenstler(o) {
  const top = o.rb.top, [c, g] = grund(o, titelK(o)); for (let i = top.length - 1; i >= 0; i--) { const [x, y, s, w, n] = PLATZ[i]; legen(g, o.B.bild(KB, KH, { index: kartenNr(o, i), neig: [n, 0.16], luft: 1.16 }), x, y, s, w); }
  top.forEach((k, i) => rang(g, k, i)); return c;
}

function platte(w, h, art, name) {
  const M = METALL[art], k = 40, [c, q] = leinwand(w, h), form = (p) => { p.beginPath(); p.moveTo(14, 0); p.lineTo(w - k, 0); p.lineTo(w, k); p.lineTo(w, h - 14); p.quadraticCurveTo(w, h, w - 14, h); p.lineTo(k, h); p.lineTo(0, h - k); p.lineTo(0, 14); p.quadraticCurveTo(0, 0, 14, 0); p.closePath(); };
  form(q); q.clip(); const v = q.createLinearGradient(0, h, w, -h * 0.4); M.bahn.forEach((f, i) => v.addColorStop(i / (M.bahn.length - 1), f)); q.fillStyle = v; q.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) { q.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; q.fillRect((i * 397) % w - 200, (i * 53.7) % h, 200 + (i * 71) % 500, 1); }
  // Bild oder Motiv des Künstlers, nach links ausgeblendet
  const [e, p] = leinwand(w, h), F = fotoVon(name); if (F) { const bw = 520, bh = bw * FH / FB; p.drawImage(toenen(F.dunkel, M.tinte), w - bw, (h - bh) * 0.4, bw, bh); } else { p.strokeStyle = M.tinte; p.lineWidth = 1.7; p.globalAlpha = 0.72; const m = motiv(name); zeichne(p, [...m.a, ...m.b], w - 190, h / 2, h * 0.78); p.globalAlpha = 1; }
  p.globalCompositeOperation = 'destination-in'; const a = p.createLinearGradient(w - 520, 0, w - 230, 0); a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(1, '#000'); p.fillStyle = a; p.fillRect(0, 0, w, h); q.drawImage(e, 1.5, 2); q.globalAlpha = 0.9; q.drawImage(e, 0, 0); q.globalAlpha = 1;
  form(q); q.lineWidth = 7; const l = q.createLinearGradient(0, 0, 0, h); l.addColorStop(0, 'rgba(255,255,255,.95)'); l.addColorStop(0.5, 'rgba(255,255,255,.15)'); l.addColorStop(1, 'rgba(0,0,0,.6)'); q.strokeStyle = l; q.stroke();
  return [c, q, M.tinte];
}
function songPlatten(o) {
  let y = 330; return o.rb.songs.slice(0, 5).map((s, i) => {
    const h = i ? 208 : 288, [c, g, t] = platte(952, h, ['Gold', 'Silber', 'Silber', 'Stahl', 'Stahl'][i], s.von[0]), m = h / 2, gr = i ? 150 : 216, x = i ? 126 : 162; schreib(g, String(i + 1), 36, m + gr * 0.355, { gewicht: 800, gross: gr, schrift: A, farbe: t });
    schreib(g, s.titel, x, m - (i ? 12 : 18), { gewicht: 800, gross: i ? 76 : 104, breite: i ? 470 : 450, schrift: A, farbe: t }); schreib(g, s.von.join(', '), x + 2, m + (i ? 34 : 38), { gewicht: 700, gross: i ? 34 : 40, breite: 430, farbe: t }); schreib(g, o.rb.rang ? s.album : `${zahl(s.plays)} ${s.plays === 1 ? 'Play' : 'Plays'}`, x + 2, m + (i ? 76 : 90), { breite: 430, gross: i ? 32 : 38, farbe: t });
    const p = { c, y, h }; y += h + 24; return p;
  });
}
function plattelegen(g, p, x = 64) { g.save(); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 34; g.shadowOffsetY = 16; g.drawImage(p.c, x, p.y); g.restore(); }
export function storySongs(o) { const [c, g] = grund(o, titelS(o)); for (const p of songPlatten(o)) plattelegen(g, p); werte(g, o.rb, 1684); return c; }
const kartenTitel = (o) => `${o.karte.name}, ${o.karte.titel}`;
export function storyKarte(o) { const [c, g] = grund(o, kartenTitel(o)); g.save(); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 70; g.shadowOffsetY = 30; g.drawImage(o.B.bild(1080, 1400, { luft: 1.2, neig: [0.4, 0.16] }), 0, 250); g.restore(); werte(g, o.rb, 1682); return c; }

// ---------- Dieselben Bilder als Film ----------
const klemm = (x) => Math.max(0, Math.min(1, x)), weich = (x) => { x = klemm(x); return x * x * (3 - 2 * x); }, feder = (x) => { x = klemm(x); return 1 - Math.pow(1 - x, 3) * Math.cos(x * 7); };
function buehnenbild(o, unter) { const [hg] = grund(o, unter), [c, g] = leinwand(W, H); return { hg, c, g }; }
export function filmKarte(o) {
  const { hg, c, g } = buehnenbild(o, kartenTitel(o)), F = o.B.film(1080, 1400, 1.2), nr = o.satz.indexOf(o.karte);
  return { canvas: c, dauer: 8.4, klang: [[0.1, 'flug'], [0.95, 'praegen'], [3.3, 'umdrehen'], [3.9, 'gravieren'], [6.2, 'umdrehen'], [7.1, 'glanz']], ende: F.ende, zeichnen(t) {
    const herein = 1 - Math.pow(1 - klemm(t / 1.35), 3), seite = weich((t - 3.3) / 0.9) + weich((t - 6.2) / 0.9), ry = -Math.PI * 2 * (1 - herein) + seite * Math.PI + Math.sin(t * 1.25) * 0.24, k = F.bild(nr, { ry, rx: -0.07 + Math.sin(t * 0.9) * 0.05, z: -5 * (1 - herein), licht: t * 0.75, gravur: t < 3.7 ? -0.25 : (t - 3.7) * 0.7 - 0.05, t });
    g.drawImage(hg, 0, 0); g.save(); g.globalAlpha = klemm(t / 0.35); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 50; g.shadowOffsetY = 28; g.drawImage(k, 0, 250); g.restore(); g.save(); g.globalAlpha = klemm((t - 0.9) / 0.5); werte(g, o.rb, 1682, weich((t - 0.9) / 1.7)); g.restore();
  } };
}
export function filmKuenstler(o) {
  const top = o.rb.top, n = top.length, stehend = top.map((_, i) => i ? o.B.bild(KB, KH, { index: kartenNr(o, i), neig: [PLATZ[i][4], 0.16], luft: 1.16 }) : null), { hg, c, g } = buehnenbild(o, titelK(o)), F = o.B.film(KB, KH, 1.16), ab = (i) => 0.45 + (n - 1 - i) * 0.72, ende = ab(0) + 4.3;
  return { canvas: c, dauer: ende, klang: [...top.map((_, i) => [ab(i), i ? 'steigen' : 'eins']), [ab(0) + 1.5, 'glanz']], ende: F.ende, zeichnen(t) {
    g.drawImage(hg, 0, 0);
    for (let i = n - 1; i >= 0; i--) { const u = t - ab(i); if (u < 0) continue; const [x, y, s, w] = PLATZ[i], e = feder(u / 0.85), b = i ? stehend[i] : F.bild(kartenNr(o, 0), { ry: -Math.PI * 2 * Math.pow(1 - klemm(u / 1.5), 3) + 0.08 + Math.sin(u * 1.4) * 0.26 * klemm(u - 1), rx: -0.07, licht: u * 0.8, gravur: 1.2, t }); g.save(); g.globalAlpha = klemm(u / 0.18); legen(g, b, x, y + (1 - e) * 900, s * (0.8 + 0.2 * e), w * e + (1 - e) * 20); g.restore(); }
    top.forEach((k, i) => { const a = weich((t - ab(i) - 0.22) / 0.4); if (a > 0) rang(g, k, i, a); });
  } };
}
export function filmSongs(o) {
  const P = songPlatten(o), n = P.length, { hg, c, g } = buehnenbild(o, titelS(o)), ab = (i) => 0.45 + (n - 1 - i) * 0.7, z = ab(0), ende = z + 3.9, [sc, s] = leinwand(952, 288);
  return { canvas: c, dauer: ende, klang: [...P.map((_, i) => [ab(i), i ? 'praegen' : 'eins']), [z + 1.3, 'glanz']], zeichnen(t) {
    g.drawImage(hg, 0, 0);
    for (let i = n - 1; i >= 0; i--) { const u = t - ab(i); if (u < 0) continue; const p = P[i], e = feder(u / 0.7), x = 64 + (1 - e) * (i % 2 ? -1150 : 1150); g.save(); const sk = i ? 1 : 1 + 0.05 * Math.exp(-u * 3) * Math.cos(u * 14); g.translate(540, p.y + p.h / 2); g.scale(sk, sk); g.translate(-540, -p.y - p.h / 2); plattelegen(g, p, x);
      // Lichtstreifen, der über das Metall läuft
      const l = (t - z - 1.2 - i * 0.11) / 0.9; if (l > 0 && l < 1) { s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, 952, 288); s.drawImage(p.c, 0, 0); s.globalCompositeOperation = 'source-in'; const m = -300 + l * 1500, v = s.createLinearGradient(m - 170, 0, m + 170, 90); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(0.5, 'rgba(255,255,255,.75)'); v.addColorStop(1, 'rgba(255,255,255,0)'); s.fillStyle = v; s.fillRect(0, 0, 952, 288); g.globalCompositeOperation = 'lighter'; g.drawImage(sc, x, p.y); g.globalCompositeOperation = 'source-over'; } g.restore(); }
    const a = klemm((t - z - 0.5) / 0.5); if (a > 0) { g.save(); g.globalAlpha = a; werte(g, o.rb, 1684, weich((t - z - 0.5) / 1.4)); g.restore(); }
  } };
}
