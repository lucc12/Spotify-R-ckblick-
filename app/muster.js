// Gravuren: jeder Künstler bekommt ein eigenes Motiv aus feinen Linien, passend zum Namen oder zum stärksten Song.
// Ein Motiv liefert zwei Linienlagen (a, b) im Einheitskreis und deren Drehung (va, vb); 0 = steht still und wiegt nur leicht.
const TAU = Math.PI * 2, { sin, cos, abs, sign, sqrt, pow, PI, min, max, hypot } = Math;
const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(n > 1 ? i / (n - 1) : 0, i));
const polar = (f, n = 360) => reihe(n + 1, (t) => { const a = t * TAU, r = f(a); return [r * cos(a), r * sin(a)]; });
const linie = (f, n = 80) => reihe(n + 1, f);
const kreis = (r, x = 0, y = 0, n = 120) => reihe(n + 1, (t) => [x + r * cos(t * TAU), y + r * sin(t * TAU)]);
const dreh = (p, w) => p.map(([x, y]) => [x * cos(w) - y * sin(w), x * sin(w) + y * cos(w)]);
// zerlegt eine Linie an den Stellen, die nicht gezeigt werden sollen
function schnitt(p, zeigen) { const aus = []; let t = []; for (const q of p) { if (zeigen(q)) t.push(q); else { if (t.length > 1) aus.push(t); t = []; } } if (t.length > 1) aus.push(t); return aus; }
const imKreis = ([x, y]) => hypot(x, y) <= 1;
export const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

const M = {
  // Auge mit drehender Iris
  auge() {
    const lid = reihe(24, (t) => { const h = 0.2 + 0.72 * t; return linie((u) => { const a = u * TAU; return [cos(a), h * sign(sin(a)) * pow(abs(sin(a)), 1.7)]; }, 260); }).flatMap((p) => schnitt(p, ([x, y]) => hypot(x, y) > 0.4));
    const iris = [...reihe(72, (t, i) => linie((u) => { const r = 0.15 + (i % 2 ? 0.2 : 0.23) * u, a = t * TAU * 71 / 72 + 0.22 * sin(u * PI); return [r * cos(a), r * sin(a)]; }, 14)), kreis(0.4), kreis(0.385), kreis(0.14), kreis(0.125)];
    return { a: lid, b: iris, va: 0, vb: 0.22 };
  },
  // Rose von oben
  rose() {
    const lagen = reihe(8, (_, m) => { const R = 0.13 + m * 0.122, w = m * 0.71, n = m < 2 ? 3 : 5; return reihe(6, (_, j) => dreh(polar((a) => (R - j * 0.014) * (0.72 + 0.28 * pow(abs(cos(n / 2 * a)), 0.55))), w + j * 0.035)); });
    return { a: lagen.filter((_, i) => i % 2 === 0).flat(), b: lagen.filter((_, i) => i % 2).flat(), va: 0.06, vb: -0.045 };
  },
  // Blendenlamellen einer Kamera
  blende() {
    const n = 7, V = (i) => [0.3 * cos(i * TAU / n), 0.3 * sin(i * TAU / n)], a = [];
    for (let i = 0; i < n; i++) for (let k = 0; k < 17; k++) { const t = k / 16, [x0, y0] = V(i), [x1, y1] = V(i + 1), w = (i + t) * TAU / n + 1.15; a.push(linie((u) => { const q = 0.16 * sin(u * PI), X = x0 + (x1 - x0) * t, Y = y0 + (y1 - y0) * t, ex = 0.86 * cos(w), ey = 0.86 * sin(w); return [X + (ex - X) * u - (ey - Y) * q, Y + (ey - Y) * u + (ex - X) * q]; }, 24)); }
    const ring = [kreis(0.88), kreis(0.9), kreis(1), ...reihe(90, (t) => [[0.92 * cos(t * TAU * 89 / 90), 0.92 * sin(t * TAU * 89 / 90)], [0.98 * cos(t * TAU * 89 / 90), 0.98 * sin(t * TAU * 89 / 90)]])];
    return { a, b: ring, va: 0.09, vb: -0.05 };
  },
  // Ineinander liegende Zahnkränze
  zahn() {
    const z = (R, n, w) => polar((a) => { const s = sin(n * (a + w)); return R * (1 + 0.075 * max(-1, min(1, s * 3.2))); }, 720);
    return { a: reihe(13, (t) => z(0.52 + 0.4 * t, 16, t * 0.1)), b: [...reihe(10, (t) => z(0.17 + 0.28 * t, 9, -t * 0.16)), kreis(0.12), kreis(0.1)], va: 0.08, vb: -0.142 };
  },
  // Hügel mit Sonne
  land() {
    const h = reihe(24, (t, i) => linie((u) => { const x = u * 2 - 1; return [x, 0.02 - t * 0.98 + 0.13 * (1 - t * 0.55) * sin(x * 2.6 + i * 0.16) + 0.06 * sin(x * 6.1 - i * 0.24)]; }, 200)).flatMap((p) => schnitt(p, imKreis));
    const s = [...reihe(12, (t) => kreis(0.05 + 0.2 * t, 0, 0.5)), ...reihe(40, (t, i) => { const a = t * TAU * 39 / 40, r = i % 2 ? 0.36 : 0.44; return [[0.29 * cos(a), 0.5 + 0.29 * sin(a)], [r * cos(a), 0.5 + r * sin(a)]]; })];
    return { a: [...h, kreis(1), kreis(0.985)], b: s.flatMap((p) => schnitt(p, ([x, y]) => y > 0.12)), va: 0, vb: 0 };
  },
  // Dreiecke im Strudel
  strudel(n = 3) {
    const v = reihe(34, (t, i) => { const R = pow(0.93, i), w = i * 0.085; return reihe(n + 1, (_, k) => [R * cos(k * TAU / n + w + PI / 2), R * sin(k * TAU / n + w + PI / 2)]); });
    return { a: v, b: v.map((p) => p.map(([x, y]) => [x, -y])), va: 0.06, vb: -0.06 };
  },
  // Verschlungene Bänder
  knoten(p = 3, q = 4) {
    const f = (ph) => linie((u) => [0.94 * sin(p * u * TAU + ph), 0.94 * sin(q * u * TAU)], 520);
    return { a: reihe(9, (t) => f(0.55 + t * 0.2)), b: reihe(9, (t) => f(0.95 + t * 0.2)).map((l) => l.map(([x, y]) => [y, x])), va: 0, vb: 0 };
  },
  // Kreise, die verschwimmen
  rausch(s = 1) {
    const r = (R, k) => polar((a) => R * (1 + 0.17 * sin(2 * a + R * 5 + s) + 0.1 * sin(3 * a - R * 8 + s * 2) + 0.05 * sin(5 * a + R * 12 + k)), 420);
    return { a: reihe(26, (t) => r(0.05 + 0.72 * t, 0)), b: reihe(9, (t) => r(0.16 + 0.6 * t, 1.6)), va: 0.05, vb: -0.08 };
  },
  // Sonne mit Strahlen
  strahlen(n = 25) {
    return { a: reihe(22, (t) => polar((a) => (0.24 + 0.62 * t) * (1 + (0.04 + 0.12 * t) * cos(n * a)), 900)), b: [...reihe(n * 2, (_, i) => { const a = i * TAU / (n * 2); return [[0.26 * cos(a), 0.26 * sin(a)], [(i % 2 ? 0.86 : 1) * cos(a), (i % 2 ? 0.86 : 1) * sin(a)]]; }), kreis(0.2), kreis(0.18), kreis(0.16)], va: 0.05, vb: -0.03 };
  },
  // Linien, die ein X ergeben
  kreuz() {
    const h = reihe(17, (_, i) => 0.03 + 0.05 * i), f = (c, s) => linie((u) => { const x = u * 2.4 - 1.2; return [x, s * sqrt(x * x + c * c)]; }, 160);
    const a = h.flatMap((c) => [f(c, 1), f(c, -1)]).flatMap((p) => schnitt(p, imKreis));
    return { a: [...a, kreis(1)], b: a.map((p) => p.map(([x, y]) => [y, x])), va: 0, vb: 0 };
  },
  // Feder oder Blatt
  feder(n = 46) {
    const kiel = (t) => [0.16 * sin(t * 2.6 - 1.3), -0.98 + 1.96 * t], ast = (s) => reihe(n, (t) => { const u0 = 0.14 + 0.84 * t, [x, y] = kiel(u0), L = 0.52 * pow(sin(PI * min(1, 0.1 + u0 * 0.93)), 0.75); return linie((u) => [x + s * L * u, y + 0.42 * L * pow(u, 1.8) + 0.035 * sin(u * 7 + t * 9) * u], 22); });
    return { a: [...ast(1), ...ast(-1)], b: reihe(3, (_, i) => linie((t) => { const [x, y] = kiel(t); return [x + (i - 1) * 0.012 * (1 - t), y]; }, 60)), va: 0, vb: 0 };
  },
  // Schockwellen
  schock(n = 8) {
    const zack = (a) => 1 - 2 * abs(((a * n / TAU) % 1 + 1) % 1 * 2 - 1), f = (R, h, w) => polar((a) => R * (1 + h * zack(a + w)), 720);
    return { a: reihe(17, (t) => f(0.14 + 0.64 * t, 0.08 + 0.2 * t, 0)), b: reihe(10, (t) => f(0.2 + 0.5 * t, 0.26, PI / n)), va: 0.07, vb: -0.07 };
  },
  // Schallplatte: eine Rille, in der man den Ton sieht
  rille() {
    const f = (R, i) => polar((a) => { const l = max(0, sin(a - 1 + i * 0.07)); return R + 0.012 * l * sin(a * 40 + i * 1.3) * sin(a * 5 + i * 0.4); }, 900);
    return { a: [...reihe(21, (t, i) => f(0.4 + 0.53 * t, i)), kreis(1), kreis(0.985)], b: [kreis(0.33), kreis(0.315), kreis(0.05), kreis(0.035), ...reihe(28, (t, i) => { const a = t * TAU * 27 / 28, r = i % 7 ? 0.2 : 0.11; return [[r * cos(a), r * sin(a)], [0.29 * cos(a), 0.29 * sin(a)]]; })], va: -0.5, vb: -0.5 };
  },
  // CD: Ringe und feine Speichen, in denen sich das Licht bricht
  scheibe() {
    return { a: [...reihe(150, (t, i) => { const a = t * TAU * 149 / 150, w = 0.16 * sin(a * 3), q = 0.4; return linie((u) => { const r = q + (0.96 - q) * u; return [r * cos(a + w * u), r * sin(a + w * u)]; }, 14); }), kreis(1), kreis(0.98)], b: [kreis(0.36), kreis(0.34), kreis(0.3), kreis(0.14), kreis(0.125)], va: 0.3, vb: 0 };
  },
  // Echo: ein Ton, der sich ausbreitet
  echo() {
    const f = (x, s) => reihe(20, (t) => kreis(0.04 + 0.6 * t, x, 0)).flatMap((p) => schnitt(p, ([X]) => s * X >= -0.02));
    return { a: f(0.36, 1), b: f(-0.36, -1), va: 0, vb: 0 };
  },
  // Aufgefächerte Karten
  faecher() {
    const k = (i, n) => { const w = (i - (n - 1) / 2) * -0.2, e = [[-0.27, 0], [0.19, 0], [0.27, 0.08], [0.27, 0.82], [-0.19, 0.82], [-0.27, 0.74], [-0.27, 0]]; return reihe(6, (_, j) => dreh(e.map(([x, y]) => [x * (1 - j * 0.09), 0.41 + (y - 0.41) * (1 - j * 0.06) + 0.12]), w).map(([x, y]) => [x, y - 0.55])); };
    return { a: reihe(7, (_, i) => k(i, 7)).filter((_, i) => i % 2 === 0).flat(), b: reihe(7, (_, i) => k(i, 7)).filter((_, i) => i % 2).flat(), va: 0, vb: 0 };
  },
  // Klassische Geldschein-Rosette, für alle ohne eigenes Motiv
  rosette(n = 6, s = 1) {
    const f = (dr, m, z) => reihe(m, (q, k) => { const am = 0.09 + 0.2 * sin(q * PI), ph = k * 0.055 * dr; return polar((a) => (0.16 + 0.66 * q) * (1 + am * cos(n * a + ph * n) + z * cos(n * 4 * a - ph * 9 + s)), 420); });
    return { a: f(1.1, 30, 0.018), b: f(-0.9, 22, 0.012), va: 0.07, vb: -0.05 };
  }
};

// Handgebaute Motive, nach der Kennzahl des Namens
const EIGEN = { 1549641057: 'auge', 655928772: 'rose', 1809656301: 'blende', 3631728404: 'zahn', 1315335485: 'land', 1035771: 'strudel', 1058696592: 'knoten', 3213618332: 'rausch', 2126345505: 'strahlen', 1130069591: 'kreuz', 3352400299: 'feder', 1346181541: 'schock', 1718352957: 'feder', 4102132265: ['rosette', 5, 2], 4172696056: ['strahlen', 18], 1497203567: ['knoten', 2, 3], 3477469211: ['strudel', 5] };
export const zeichen = (was = 'rille') => M[was]();
const merker = new Map();
export function motiv(name) {
  if (merker.has(name)) return merker.get(name);
  const h = hash(name), z = (n, v) => (h >>> v) % n; let m;
  if (EIGEN[h]) { const [was, ...wie] = [].concat(EIGEN[h]); m = M[was](...wie); } else m = [() => M.rosette(3 + z(7, 4), z(9, 8)), () => M.strudel(3 + z(4, 4)), () => M.knoten(2 + z(3, 4), 5 + z(2, 8)), () => M.rausch(z(60, 4) / 10), () => M.strahlen(9 + z(24, 4)), () => M.schock(5 + z(8, 4))][z(6, 0)]();
  merker.set(name, m); return m;
}
export function zeichne(g, linien, cx, cy, R) { for (const l of linien) { g.beginPath(); l.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](cx + x * R, cy - y * R)); g.stroke(); } }
export const alsPfad = (linien, cx, cy, R) => linien.map((l) => l.filter((_, i) => l.length < 60 || i % 3 === 0 || i === l.length - 1).map(([x, y], i) => (i ? 'L' : 'M') + (cx + x * R).toFixed(1) + ' ' + (cy - y * R).toFixed(1)).join('')).join('');
