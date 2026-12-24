// Rechnet ein Foto in eine Gravur um, wie das Porträt auf einem Geldschein:
// feine Linien, die im Schatten dicker werden und sich leicht um die Form legen.
export const FB = 1024, FH = 832;
const klemm = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const flaeche = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };

function grau(c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, g = new Float32Array(c.width * c.height); for (let i = 0; i < g.length; i++) g[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; return g; }
function verwischt(c, w) { const h = Math.round(w * FH / FB), [k, a] = flaeche(w, h), [m, b] = flaeche(w * 4, h * 4), [r, q] = flaeche(FB, FH); for (const x of [a, b, q]) x.imageSmoothingQuality = 'high'; a.drawImage(c, 0, 0, w, h); b.drawImage(k, 0, 0, w * 4, h * 4); q.drawImage(m, 0, 0, FB, FH); return grau(r); }

export function gravur(quelle) {
  const [c, x] = flaeche(FB, FH); x.fillStyle = '#777'; x.fillRect(0, 0, FB, FH); x.drawImage(quelle, 0, 0, FB, FH);
  const roh = grau(c), weit = verwischt(c, 14), form = verwischt(c, 90), n = roh.length;
  // Helligkeit auf den vollen Bereich ziehen, Einzelheiten betonen
  const proben = []; for (let i = 0; i < n; i += 97) proben.push(roh[i]); proben.sort((a, b) => a - b);
  const lo = proben[proben.length * 0.02 | 0], hi = Math.max(lo + 0.15, proben[proben.length * 0.98 | 0]);
  const [dunkel, dg] = flaeche(FB, FH), [hell, hg] = flaeche(FB, FH), [relief, rg] = flaeche(FB, FH);
  const A = dg.createImageData(FB, FH), H = hg.createImageData(FB, FH), R = rg.createImageData(FB, FH), P = 8, kante = 0.24;
  for (let i = 0, y = 0; y < FH; y++) for (let s = 0; s < FB; s++, i++) {
    const l = klemm((roh[i] + 0.35 * (roh[i] - weit[i]) + 0.5 * (roh[i] - form[i]) - lo) / (hi - lo)), d = 1 - l, f = form[i];
    const u = (y + 26 * f + 7 * Math.sin(s * 0.0062)) / P, t = Math.abs(u - Math.floor(u) - 0.5) * 2, v = (s * 0.72 + y * 0.7) / P, q = Math.abs(v - Math.floor(v) - 0.5) * 2;
    let a = klemm((0.02 + 0.8 * Math.pow(d, 1.15) - t) / kante + 0.5) * klemm(d * 9 - 0.5);
    a = Math.max(a, klemm(((d - 0.62) * 1.9 - q) / kante + 0.5) * klemm((d - 0.62) * 8));
    const b = klemm((0.03 + 0.78 * l - t) / kante + 0.5) * klemm(l * 9 - 0.6), j = i * 4;
    A.data[j + 3] = a * 255; H.data[j + 3] = b * 255;
    R.data[j] = R.data[j + 1] = R.data[j + 2] = klemm(0.5 + (f - 0.5) * 0.55 - a * 0.16) * 255; R.data[j + 3] = 255;
  }
  dg.putImageData(A, 0, 0); hg.putImageData(H, 0, 0); rg.putImageData(R, 0, 0);
  return { dunkel, hell, relief, quelle: c }; // eigene Kopie, die Auswahl zeichnet später andere Fotos in dieselbe Fläche
}

// Rückseite: das Bild als Schallplatte. Eine einzige Rille von innen nach außen, hell wird sie breit, dunkel fast unsichtbar.
export function platte(quelle) {
  const N = 1024, [c, x] = flaeche(N, N), qw = quelle.width, qh = quelle.height, s = Math.min(qw, qh); x.imageSmoothingQuality = 'high'; x.drawImage(quelle, (qw - s) / 2, (qh - s) / 2, s, s, 0, 0, N, N);
  const roh = grau(c), klein = (w) => { const [a, g] = flaeche(w, w), [b, h] = flaeche(w * 4, w * 4), [d, i] = flaeche(N, N); for (const q of [g, h, i]) q.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, w, w); h.drawImage(a, 0, 0, w * 4, w * 4); i.drawImage(b, 0, 0, N, N); return grau(d); }, weit = klein(12), form = klein(110);
  const proben = []; for (let i = 0; i < roh.length; i += 97) proben.push(roh[i]); proben.sort((a, b) => a - b); const lo = proben[proben.length * 0.03 | 0], hi = Math.max(lo + 0.15, proben[proben.length * 0.97 | 0]);
  const [z, g] = flaeche(N, N), D = g.createImageData(N, N), M = N / 2, P = 8.6;
  for (let i = 0, y = 0; y < N; y++) for (let q = 0; q < N; q++, i++) {
    const dx = q - M, dy = y - M, R = Math.hypot(dx, dy); let a = 0;
    if (R < 478 && R > 15) {
      const l = klemm((roh[i] + 0.3 * (roh[i] - weit[i]) + 0.55 * (roh[i] - form[i]) - lo) / (hi - lo)), u = R / P - Math.atan2(dy, dx) / (2 * Math.PI) + 0.35 * form[i], t = Math.abs(u - Math.floor(u) - 0.5) * 2;
      a = klemm((0.1 + 0.8 * Math.pow(l, 1.12) - t) / 0.24 + 0.5) * (0.42 + 0.58 * l) * klemm((478 - R) / 3);
    }
    const j = i * 4; D.data[j] = D.data[j + 1] = D.data[j + 2] = a * 255; D.data[j + 3] = 255;
  }
  g.putImageData(D, 0, 0); return z;
}
export function toenen(maske, farbe) { const [c, g] = flaeche(maske.width, maske.height); g.drawImage(maske, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = farbe; g.fillRect(0, 0, c.width, c.height); return c; }

// ---------- Fotos je Künstler, nur auf diesem Gerät ----------
const fotos = new Map(), cover = new Map(), KEY = 'karten-foto-';
const laden = (src) => new Promise((ok, nein) => { const b = new Image(); b.onload = () => ok(b); b.onerror = nein; b.src = src; });
export const eigenesFoto = (name) => fotos.has(name);
// Cover werden erst graviert, wenn die Karte gebraucht wird
export function fotoVon(name) { if (fotos.has(name)) return fotos.get(name); const c = cover.get(name); if (!c) return undefined; if (!c.dunkel) { const [f, x] = flaeche(FB, FH), s = Math.max(FB / c.width, FH / c.height); x.imageSmoothingQuality = 'high'; x.drawImage(c, (FB - c.width * s) / 2, (FH - c.height * s) / 2, c.width * s, c.height * s); cover.set(name, { ...gravur(f), quelle: c }); } return cover.get(name); }
export const coverSetzen = (name, bild) => cover.set(name, bild);
export async function fotosLaden(namen, sicher = new Map()) { for (const n of namen) { let s = null; try { s = localStorage.getItem(KEY + n); } catch {} s ||= sicher.get(n); if (s) try { fotos.set(n, gravur(await laden(s))); } catch {} } }
export function fotoSetzen(name, canvas) { fotos.set(name, gravur(canvas)); const url = canvas.toDataURL('image/jpeg', 0.85); try { localStorage.setItem(KEY + name, url); } catch {} return url; }
export function fotoWeg(name) { fotos.delete(name); try { localStorage.removeItem(KEY + name); } catch {} }

// ---------- Ausschnitt wählen: schieben, zoomen, Gravur live sehen ----------
export function ausschnitt(canvas, regler) {
  let bild = null, zoom = 1, mx = 0.5, my = 0.5, wartet = false; const zeiger = new Map(); let abstand = 0;
  const [fertig, fg] = flaeche(FB, FH), g = canvas.getContext('2d'); canvas.width = FB; canvas.height = FH;
  const mass = () => { const s = Math.max(FB / bild.width, FH / bild.height) * zoom; return { s, b: FB / s, h: FH / s }; };
  function mal() {
    wartet = false; if (!bild) return; const { b, h } = mass(); mx = klemm(mx, b / 2 / bild.width, 1 - b / 2 / bild.width); my = klemm(my, h / 2 / bild.height, 1 - h / 2 / bild.height);
    fg.imageSmoothingQuality = 'high'; fg.drawImage(bild, mx * bild.width - b / 2, my * bild.height - h / 2, b, h, 0, 0, FB, FH);
    const v = g.createLinearGradient(0, 0, FB, FH); [['#aab1b4', 0], ['#f4f6f6', 0.35], ['#c3c9cc', 0.6], ['#eef0f1', 0.8], ['#9ba2a5', 1]].forEach(([f, p]) => v.addColorStop(p, f)); g.fillStyle = v; g.fillRect(0, 0, FB, FH); g.drawImage(gravur(fertig).dunkel, 0, 0);
  }
  const neu = () => { if (!wartet) { wartet = true; requestAnimationFrame(mal); } };
  canvas.addEventListener('pointerdown', (e) => { zeiger.set(e.pointerId, [e.clientX, e.clientY]); abstand = 0; try { canvas.setPointerCapture(e.pointerId); } catch {} });
  canvas.addEventListener('pointermove', (e) => { const z = zeiger.get(e.pointerId); if (!z || !bild) return; const k = FB / canvas.clientWidth / mass().s / zeiger.size; mx -= (e.clientX - z[0]) * k / bild.width; my -= (e.clientY - z[1]) * k / bild.height; zeiger.set(e.pointerId, [e.clientX, e.clientY]);
    if (zeiger.size === 2) { const [p, q] = [...zeiger.values()], a = Math.hypot(p[0] - q[0], p[1] - q[1]); if (abstand) { zoom = klemm(zoom * a / abstand, 1, 5); regler.value = zoom; } abstand = a; } neu(); });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, (e) => { zeiger.delete(e.pointerId); abstand = 0; });
  canvas.addEventListener('keydown', (e) => { const r = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!r || !bild) return; const { b, h } = mass(); mx += r[0] * b * 0.04 / bild.width; my += r[1] * h * 0.04 / bild.height; neu(); e.preventDefault(); });
  regler.addEventListener('input', () => { zoom = +regler.value; neu(); });
  return {
    async oeffnen(datei) {
      const url = URL.createObjectURL(datei); try { const b = await laden(url), s = Math.min(1, 1800 / b.naturalWidth), [c, q] = flaeche(Math.round(b.naturalWidth * s), Math.round(b.naturalHeight * s)); q.drawImage(b, 0, 0, c.width, c.height); bild = c; } finally { URL.revokeObjectURL(url); }
      // Screenshot der Künstlerseite: gleich auf das Foto zwischen Statusleiste und Namen zielen
      const schirm = bild.height / bild.width > 1.9; zoom = schirm ? 1.37 : 1; mx = schirm ? 0.523 : 0.5; my = schirm ? 0.177 : bild.height > bild.width ? 0.36 : 0.5; regler.value = zoom; mal();
    },
    ergebnis: () => { mal(); return fertig; }
  };
}
