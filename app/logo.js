// Das Zeichen von Metallify: Schallplatte, silbernes Etikett, ein M aus fünf Klangstäben. Das Loch sitzt im mittleren Stab.
const TAU = Math.PI * 2;
export const ETIKETT = 0.5;                              // Radius des Etiketts im Verhältnis zur Platte
// Stäbe des M im Maß des Etiketts: Mitte x, Oberkante, Unterkante (y nach unten), halbe Breite
export const M_STAEBE = [[-0.496, -0.47], [-0.248, -0.27], [0, -0.07], [0.248, -0.27], [0.496, -0.47]].map(([x, oben]) => ({ x, oben, unten: 0.43, b: 0.104 }));
export const LOCH = 0.05;

export function stab(g, x, oben, unten, b) { g.beginPath(); g.arc(x, oben + b, b, Math.PI, 0); g.arc(x, unten - b, b, 0, Math.PI); g.closePath(); }
export function mZeichnen(g, cx, cy, L) { for (const s of M_STAEBE) { stab(g, cx + s.x * L, cy + s.oben * L, cy + s.unten * L, s.b * L); g.fill(); } }

// Lichtkeile, wie sie auf jeder Schallplatte stehen
function keile(g, cx, cy, start, liste) { const v = g.createConicGradient(start, cx, cy); for (const [p, f] of liste) v.addColorStop(p, f); return v; }

const h = (a) => `rgba(236,242,244,${a})`;
export const vinylLicht = (g, cx, cy, w) => keile(g, cx, cy, w, [[0, h(0.95)], [0.022, h(0.6)], [0.06, h(0.2)], [0.13, h(0.03)], [0.25, h(0)], [0.37, h(0.02)], [0.44, h(0.16)], [0.478, h(0.52)], [0.5, h(0.88)], [0.522, h(0.52)], [0.56, h(0.16)], [0.63, h(0.02)], [0.75, h(0)], [0.87, h(0.03)], [0.94, h(0.2)], [0.978, h(0.6)], [1, h(0.95)]]);
export const silberLicht = (g, cx, cy, w) => keile(g, cx, cy, w, [[0, '#ffffff'], [0.1, '#c2c8ca'], [0.22, '#eef1f1'], [0.36, '#a4abae'], [0.5, '#fdfefe'], [0.6, '#c2c8ca'], [0.72, '#eef1f1'], [0.86, '#a4abae'], [1, '#ffffff']]);
export function logo(g, cx, cy, R, { fein = true, winkel = -0.62 } = {}) {
  g.save(); g.lineCap = 'butt'; const kreis = (r) => { g.beginPath(); g.arc(cx, cy, r, 0, TAU); }, L = R * ETIKETT;
  // Rand: helle Kante, dann das schwarze Metall
  g.fillStyle = keile(g, cx, cy, winkel, [[0, '#ffffff'], [0.12, '#7d8588'], [0.26, '#c9cfd1'], [0.42, '#4e5558'], [0.5, '#f4f6f6'], [0.62, '#7d8588'], [0.76, '#c9cfd1'], [0.92, '#4e5558'], [1, '#ffffff']]); kreis(R); g.fill();
  g.fillStyle = '#08090a'; kreis(R * 0.972); g.fill();
  g.fillStyle = vinylLicht(g, cx, cy, winkel); kreis(R * 0.95); g.fill();
  // Rillen, dazwischen drei Pausen wie zwischen den Songs
  const pausen = [0.87, 0.75, 0.635]; if (fein) for (let r = 0.94, i = 0; r > ETIKETT + 0.05; r -= 0.0092, i++) { g.strokeStyle = `rgba(0,0,0,${0.5 + 0.22 * Math.sin(i * 2.4)})`; g.lineWidth = R * 0.0042; kreis(R * r); g.stroke(); }
  for (const r of pausen) { g.strokeStyle = 'rgba(0,0,0,.88)'; g.lineWidth = R * 0.017; kreis(R * r); g.stroke(); }
  // Etikett aus gebürstetem Silber
  g.fillStyle = '#050606'; kreis(L * 1.085); g.fill();
  g.fillStyle = silberLicht(g, cx, cy, winkel + 0.5); kreis(L); g.fill();
  if (fein) { g.strokeStyle = 'rgba(20,24,26,.32)'; g.lineWidth = R * 0.005; kreis(L * 0.93); g.stroke(); }
  g.fillStyle = '#08090a'; mZeichnen(g, cx, cy, L * 1.08); g.fillStyle = '#e9eded'; kreis(L * LOCH); g.fill();
  g.restore();
}
