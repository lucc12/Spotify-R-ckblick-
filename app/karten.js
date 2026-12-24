// 3D-Bühne: Karten aus Metall. Vorn Folie mit Klangstäben, hinten schwarzes Metall mit Gravur.
import * as THREE from './lib/three.module.min.js';
import { motiv, zeichen, zeichne, hash } from './muster.js';
import { fotoVon, platte, toenen, FB, FH } from './foto.js';

const B = 2.5, H = 3.5;                 // Kartenmaß
const TX = 1024, TY = 1434;             // Texturmaß
const STAEBE = 22;
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');

export const STUFEN = {
  Stahl:   { ab: 1,   folie: '#6c7377', kante: 0x8f979b, rau: 0.44,  schiller: 0.0,  tinte: '#101214', stab: 0x0b0c0d },
  Silber:  { ab: 25,  folie: '#e4e7e8', kante: 0xf2f4f5, rau: 0.25, schiller: 0.34, tinte: '#0c0d0e', stab: 0x08090a },
  Gold:    { ab: 100, folie: '#e2b75c', kante: 0xf0cd80, rau: 0.22, schiller: 0.18, tinte: '#1a1206', stab: 0x120c04 },
  Schwarz: { ab: 250, folie: '#1c1f22', kante: 0x3a3f43, rau: 0.22, schiller: 0.36,  tinte: '#eef1f2', stab: 0xe6eaeb }
};

const zufall = (saat) => () => { saat = (saat + 0x6D2B79F5) | 0; let t = Math.imul(saat ^ (saat >>> 15), 1 | saat); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const klemm = (x, a, b) => Math.max(a, Math.min(b, x));
const weich = (x) => { x = klemm(x, 0, 1); return x * x * (3 - 2 * x); };

// Umriss mit zwei gekappten Ecken
function umriss(b, h, r, c, spiegel = 1) {
  const s = new THREE.Shape(), x0 = -b / 2, x1 = b / 2, y0 = -h / 2, y1 = h / 2, X = (x) => x * spiegel;
  s.moveTo(X(x0 + c), y0); s.lineTo(X(x1 - r), y0); s.quadraticCurveTo(X(x1), y0, X(x1), y0 + r);
  s.lineTo(X(x1), y1 - c); s.lineTo(X(x1 - c), y1); s.lineTo(X(x0 + r), y1);
  s.quadraticCurveTo(X(x0), y1, X(x0), y1 - r); s.lineTo(X(x0), y0 + c); s.closePath();
  return s;
}
function flaeche(spiegel) {
  const g = new THREE.ShapeGeometry(umriss(B - 0.1, H - 0.1, 0.1, 0.33, spiegel), 10), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / B + 0.5, p.getY(i) / H + 0.5);
  return g;
}
const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
function textur(c, farbe, max) { const t = new THREE.CanvasTexture(c); if (farbe) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = max; return t; }

const ANZEIGE = '"Barlow Condensed", "Arial Narrow", sans-serif', TEXT = '"Hanken Grotesk Variable", "Helvetica Neue", sans-serif';
function passend(g, text, gewicht, gross, breite, schrift) { let s = gross; do { g.font = `${gewicht} ${s}px ${schrift}`; s -= 4; } while (g.measureText(text).width > breite && s > 24); return s + 4; }

// Kreismuster wie auf Geldscheinen: jeder Song gibt ein weiteres Blatt
function rosette(g, cx, cy, R, blaetter, drall, saat, dicke, von = 0.16, linien = 30, zack = 0.018) {
  g.lineWidth = dicke; g.lineJoin = 'round';
  for (let k = 0; k < linien; k++) {
    const q = k / (linien - 1), r0 = R * (von + (1 - von) * 0.8 * q), ph = k * 0.052 * drall, am = 0.09 + 0.2 * Math.sin(q * Math.PI);
    g.beginPath();
    for (let i = 0; i <= 420; i++) {
      const a = i / 420 * Math.PI * 2, r = r0 * (1 + am * Math.cos(blaetter * a + ph * blaetter) + zack * Math.cos(blaetter * 4 * a - ph * 9 + saat));
      g[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    g.stroke();
  }
}

export function klang(name) {
  const z = zufall(hash(name)), a = z() * 6, b = 0.38 + z() * 0.3, c = z() * 6, d = 0.17 + z() * 0.16;
  return Array.from({ length: STAEBE }, (_, i) => 0.13 + 0.87 * Math.abs(Math.sin(i * b + a) * Math.cos(i * d + c)) * (0.75 + z() * 0.25));
}

// Ring und Striche um die Schallplatte
const ring = (R) => Array.from({ length: 181 }, (_, i) => [R * Math.cos(i * Math.PI / 90), R * Math.sin(i * Math.PI / 90)]);
const KRANZ = [ring(1), ring(0.948), ...Array.from({ length: 120 }, (_, i) => { const a = i * Math.PI / 60, r = i % 10 ? 0.968 : 0.955; return [[r * Math.cos(a), r * Math.sin(a)], [0.99 * Math.cos(a), 0.99 * Math.sin(a)]]; })];

class Karte {
  constructor(w, daten, stufe) { this.w = w; this.d = daten; this.gruppe = new THREE.Group(); this.wegwerf = []; this.gravur = { value: 1.2 }; this.pegel = klang(daten.name); this.motiv = daten.marke ? zeichen(daten.zeichen) : motiv(daten.name); this.takt0 = 84 + hash(daten.name) % 60; this.dreh = 0; this.setzeStufe(stufe); }
  setzeStufe(stufe) { this.leeren(); this.stufe = stufe; this.bauen(STUFEN[stufe]); }
  get foto() { return fotoVon(this.d.name); }
  leeren() { for (const x of this.wegwerf) x.dispose(); this.wegwerf = []; this.gruppe.clear(); }
  merk(x) { this.wegwerf.push(x); return x; }

  vorn(S) {
    const d = this.d, trenn = 832, [c, g] = leinwand(TX, TY), [o, k] = leinwand(TX, TY), [r, b] = leinwand(TX, TY), [e, l] = leinwand(TX, TY), z = zufall(hash(d.name + 'v'));
    l.fillStyle = '#000'; l.fillRect(0, 0, TX, TY);
    // Farbe
    g.fillStyle = S.folie; g.fillRect(0, 0, TX, trenn); g.fillStyle = '#0b0c0e'; g.fillRect(0, trenn, TX, TY - trenn);
    // Rot = Schiller, Grün = Rauheit, Blau = Metall
    const orm = (i, rr, m) => `rgb(${i * 255 | 0},${rr * 255 | 0},${m * 255 | 0})`;
    k.fillStyle = orm(1, S.rau, 1); k.fillRect(0, 0, TX, trenn); k.fillStyle = orm(0, 0.46, 0.75); k.fillRect(0, trenn, TX, TY - trenn);
    // Relief und Bild: Foto als Gravur, sonst das Motiv des Künstlers
    b.fillStyle = '#808080'; b.fillRect(0, 0, TX, TY);
    const strich = (n, a) => { for (let i = 0; i < n; i++) { const y = z() * trenn, h = 60 + z() * 500, v = z() > 0.5 ? 255 : 0; b.fillStyle = `rgba(${v},${v},${v},${a + z() * 2 * a})`; b.fillRect(z() * TX, y, 1 + z(), Math.min(h, trenn - y)); } };
    if (this.foto) {
      const F = this.foto, nacht = this.stufe === 'Schwarz'; b.drawImage(F.relief, 0, 0, TX, trenn); strich(900, 0.012);
      g.drawImage(toenen(nacht ? F.hell : F.dunkel, nacht ? '#e9eeef' : S.tinte), 0, 0, TX, trenn);
      if (nacht) { l.globalAlpha = 0.5; l.drawImage(toenen(F.hell, '#dfe6e8'), 0, 0, TX, trenn); l.globalAlpha = 1; }
      k.drawImage(toenen(nacht ? F.hell : F.dunkel, orm(nacht ? 1 : 0.2, nacht ? 0.16 : 0.5, 1)), 0, 0, TX, trenn);
    } else {
      strich(1500, 0.015); const L = [...this.motiv.a, ...this.motiv.b];
      for (const [q, f, dicke] of [[b, 'rgba(0,0,0,.55)', 2.6], [k, orm(1, Math.max(0.08, S.rau - 0.14), 1), 2.6], [g, this.stufe === 'Schwarz' ? 'rgba(236,240,241,.5)' : this.stufe === 'Gold' ? 'rgba(70,44,4,.42)' : 'rgba(16,20,23,.4)', 2.2]]) { q.save(); q.beginPath(); q.rect(0, 0, TX, trenn); q.clip(); q.strokeStyle = f; q.lineWidth = dicke; zeichne(q, L, 512, 430, 400); q.restore(); }
    }
    // polierte Trennkante
    for (const [q, f] of [[g, '#f2f4f5'], [k, orm(0, 0.1, 1)], [b, '#ffffff']]) { q.fillStyle = f; q.fillRect(0, trenn - 5, TX, 10); }
    const schreib = (t, x, y, farbe, rr, m, relief, font) => { for (const [q, f] of [[g, farbe], [k, orm(0, rr, m)], [b, relief]]) { q.font = font; q.fillStyle = f; q.fillText(t, x, y); } l.font = font; l.fillStyle = farbe; l.fillText(t, x, y); };
    const gr = passend(g, d.name, 800, 150, 860, ANZEIGE);
    schreib(d.name, 78, 990, '#f4f6f6', 0.2, 0.85, '#e0e0e0', `800 ${gr}px ${ANZEIGE}`);
    schreib(d.titel, 80, 1050, '#d3d9db', 0.4, 0.6, '#a8a8a8', `600 44px ${TEXT}`);
    const wert = (w, t, x, gross) => { schreib(w, x, 1262, '#f4f6f6', 0.2, 0.85, '#d8d8d8', `800 ${gross}px ${ANZEIGE}`); schreib(t, x + 2, 1318, '#b9bfc1', 0.45, 0.5, '#a0a0a0', `500 34px ${TEXT}`); };
d.werte.forEach(([w, t], i) => { const x = [78, 432, 716][i]; wert(w, t, x, passend(g, w, 800, i ? 108 : 216, i ? 240 : 320, ANZEIGE)); });
    const [f, q] = leinwand(128, 180), gl = q.createLinearGradient(0, 0, 128, 180); for (let i = 0; i <= 8; i++) { const v = 128 + 127 * Math.sin(i * 1.7 + hash(d.name) % 7) | 0; gl.addColorStop(i / 8, `rgb(${v},${v},${v})`); } q.fillStyle = gl; q.fillRect(0, 0, 128, 180);
    const M = this.w.maxAniso, ormT = this.merk(textur(o, false, M));
    return this.merk(new THREE.MeshPhysicalMaterial({ map: this.merk(textur(c, true, M)), roughnessMap: ormT, metalnessMap: ormT, roughness: 1, metalness: 1, bumpMap: this.merk(textur(r, false, M)), bumpScale: this.foto ? 1.5 : 0.9,
      iridescence: S.schiller, iridescenceMap: ormT, iridescenceIOR: 1.6, iridescenceThicknessMinimum: 230, iridescenceThicknessMaximum: 470, iridescenceThicknessMap: this.merk(textur(f, false, 1)), clearcoat: 0, emissive: 0xffffff, emissiveMap: this.merk(textur(e, true, M)), emissiveIntensity: 0.62, envMapIntensity: 0.92 }));
  }

  hinten() {
    const d = this.d, [c, g] = leinwand(TX, TY), [o, k] = leinwand(TX / 2, TY / 2), [e, l] = leinwand(TX, TY); k.scale(0.5, 0.5); l.fillStyle = '#000'; l.fillRect(0, 0, TX, TY);
    g.fillStyle = '#0a0b0c'; g.fillRect(0, 0, TX, TY); k.fillStyle = 'rgb(0,104,225)'; k.fillRect(0, 0, TX, TY);
    const z = zufall(hash(d.name + 'h')); for (let i = 0; i < 900; i++) { k.fillStyle = `rgba(0,${z() > 0.5 ? 170 : 60},225,.12)`; k.fillRect(0, z() * TY, TX, 1 + z() * 2); }
    const schreib = (t, x, y, font, hell = '#e6eaeb', rr = 40) => { g.font = k.font = font; g.fillStyle = hell; g.fillText(t, x, y); k.fillStyle = `rgb(0,${rr},255)`; k.fillText(t, x, y); l.font = font; l.fillStyle = hell; l.fillText(t, x, y); };
    if (!d.marke) {
    const gr = passend(g, d.name, 800, 104, 640, ANZEIGE); schreib(d.name, 78, 1010, `800 ${gr}px ${ANZEIGE}`);
    schreib(d.zeile, 80, 1056, `500 32px ${TEXT}`, '#aeb4b6', 90);
    const wert = (w, t, x) => { schreib(w, x, 1170, `700 92px ${ANZEIGE}`); schreib(t, x + 2, 1214, `500 32px ${TEXT}`, '#aeb4b6', 90); };
    d.rueck.forEach(([w, t], i) => wert(w, t, i ? 560 : 78));
    let n = d.songs.length, t; g.font = `600 34px ${TEXT}`; do { t = d.songs.slice(0, n).join(', ') + (n < d.songs.length ? ` und ${d.songs.length - n} mehr` : ''); n--; } while (n > 0 && g.measureText(t).width > 850); schreib(t, 80, 1284, `600 34px ${TEXT}`, '#d6dadb', 60);
    schreib(`Karte ${d.nr} von ${d.von}`, 300, 1350, `500 32px ${TEXT}`, '#aeb4b6', 90); }
    const M = this.w.maxAniso, ormT = this.merk(textur(o, false, M));
    return this.merk(new THREE.MeshPhysicalMaterial({ map: this.merk(textur(c, true, M)), roughnessMap: ormT, metalnessMap: ormT, roughness: 1, metalness: 1, anisotropy: 0.6, emissive: 0xffffff, emissiveMap: this.merk(textur(e, true, M)), emissiveIntensity: 0.55, envMapIntensity: 1.25 }));
  }

  // Name der App als eigene Gravur, die von links nach rechts entsteht
  schriftzug() {
    const [c, g] = leinwand(1024, 400); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 400); g.textAlign = 'center'; const gr = passend(g, this.d.name, 800, 350, 960, ANZEIGE); g.font = `800 ${gr}px ${ANZEIGE}`; g.fillStyle = '#fff'; g.fillText(this.d.name, 512, (this.d.claim ? 140 : 200) + gr * 0.34); this.breite = g.measureText(this.d.name).width / 1024;
    if (this.d.claim) { const c2 = passend(g, this.d.claim, 600, 68, 900, TEXT); g.font = `600 ${c2}px ${TEXT}`; g.fillText(this.d.claim, 512, 140 + gr * 0.34 + 102); this.breite = Math.max(this.breite, g.measureText(this.d.claim).width / 1024); }
    const m = this.merk(new THREE.MeshStandardMaterial({ color: 0xf2f5f6, metalness: 1, roughness: 0.2, emissive: 0xe9eef0, emissiveIntensity: 0.62, alphaMap: this.merk(textur(c, false, this.w.maxAniso)), transparent: true, depthWrite: false })); this.zug = { value: -0.1 };
    m.onBeforeCompile = (s) => { s.uniforms.uX = this.zug; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uX;').replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\ndiffuseColor.a *= 1. - smoothstep(uX - .004, uX, vAlphaMapUv.x);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(3., 2.7, 2.3) * smoothstep(.07, 0., uX - vAlphaMapUv.x);'); };
    const q = new THREE.Mesh(this.merk(new THREE.PlaneGeometry(2.1, 0.82)), m); q.position.set(0, -1.02, -this.w.geo.z - 0.008); q.rotation.y = Math.PI; q.renderOrder = 4; this.gruppe.add(q);
  }

  scheibe(linien, dicke, R, bild) {
    const [c, g] = bild ? [bild] : leinwand(1024, 1024); if (g) { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.strokeStyle = '#fff'; g.lineWidth = dicke; g.lineJoin = 'round'; zeichne(g, linien, 512, 512, 500); }
    const m = this.merk(new THREE.MeshStandardMaterial({ color: 0xdfe4e5, metalness: 1, roughness: 0.16, emissive: 0xdfe4e5, emissiveIntensity: 0.2, alphaMap: this.merk(textur(c, false, this.w.maxAniso)), transparent: true, depthWrite: false, envMapIntensity: 1.7 }));
    m.onBeforeCompile = (s) => { s.uniforms.uR = this.gravur; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uR;')
      .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\nfloat rr = distance(vAlphaMapUv, vec2(.5)) * 2.; diffuseColor.a *= 1. - smoothstep(uR - .015, uR, rr);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(2.6, 2.8, 3.) * smoothstep(.09, 0., abs(rr - uR + .04)) * step(uR, 1.1);'); };
    return new THREE.Mesh(this.merk(new THREE.CircleGeometry(R, 72)), m);
  }

  bauen(S) {
    const G = this.w.geo, kante = this.merk(new THREE.MeshPhysicalMaterial({ color: S.kante, metalness: 1, roughness: 0.13, envMapIntensity: 1.35 }));
    const koerper = new THREE.Mesh(G.koerper, kante); koerper.position.z = -G.tiefe / 2;
    const v = new THREE.Mesh(G.vorn, this.d.marke ? kante : this.vorn(S)); v.position.z = G.z + 0.002;
    const h = new THREE.Mesh(G.hinten, this.hinten()); h.position.z = -G.z - 0.002; h.rotation.y = Math.PI;
    this.gruppe.add(koerper, v, h);
    // Klangstäbe, halb in die Folie eingelassen
    const sm = this.merk(new THREE.MeshPhysicalMaterial({ color: S.stab, metalness: 0.95, roughness: 0.13, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6 }));
    this.st = [G.stab, G.kopf, G.kopf].map((q) => this.merk(new THREE.InstancedMesh(q, sm, STAEBE))); this.st.forEach((q) => { q.position.z = G.z + 0.004; q.frustumCulled = false; this.gruppe.add(q); });
    // Gravur aus zwei gegenläufigen Scheiben
    const F = this.d.marke ? null : this.foto; this.alsPlatte = !!F;
    if (F) { // Bild als Schallplatte, außen läuft ein Strichkranz mit
      this.s1 = this.scheibe(null, 0, 1.09, (F.platte ??= platte(F.quelle))); this.s1.material.emissiveIntensity = 0.42; this.s2 = this.scheibe(KRANZ, 3, 1.09);
    } else { this.s1 = this.scheibe(this.motiv.a, this.d.marke ? 3.2 : 2.3, 1.06); this.s2 = this.scheibe(this.motiv.b, this.d.marke ? 3.2 : 1.9, 1.06); this.s2.material.opacity = 0.8; }
    [this.s1, this.s2].forEach((q, i) => { q.position.set(0, 0.62, -G.z - 0.006 - i * 0.004); q.rotation.y = Math.PI; q.renderOrder = 2 + i; this.gruppe.add(q); });
    if (this.d.marke) { this.s1.material.emissiveIntensity = 0.55; this.s2.material.emissiveIntensity = 0.7; this.s2.material.opacity = 1; this.schriftzug(); }
    this.staebe(0);
  }

  staebe(t) {
    const m = this.w.mat4, foto = !!this.foto, schlag = t * this.takt0 / 60 * Math.PI, dx = 1.96 / (STAEBE - 1);
    for (let i = 0; i < STAEBE; i++) {
      const x = -0.98 + i * dx, puls = 0.86 + 0.14 * Math.pow(Math.abs(Math.sin(schlag + i * 0.31)), 2) * (0.6 + 0.4 * Math.sin(i * 2.3)), h = Math.max(foto ? 0.012 : 0.05, this.pegel[i] * (foto ? 0.13 : 0.6) * puls), y = foto ? -0.245 + h : 0.48;
      m.makeScale(1, h * 2, 1); m.setPosition(x, y, 0); this.st[0].setMatrixAt(i, m);
      m.makeTranslation(x, y + h, 0); this.st[1].setMatrixAt(i, m); m.makeTranslation(x, y - h, 0); this.st[2].setMatrixAt(i, m);
    }
    this.st.forEach((q) => { q.instanceMatrix.needsUpdate = true; });
  }
  takt(t) { this.staebe(t); const w = Math.sin(t * 0.6) * 0.05; if (this.alsPlatte) { this.s1.rotation.z = w; this.s2.rotation.z = -t * 0.16; return; } const { va, vb } = this.motiv; this.s1.rotation.z = va ? t * va : w; this.s2.rotation.z = vb ? t * vb : va ? 0 : w; }
}

// Dunkles Studio mit wenigen harten Lichtstreifen: davon lebt Metall
function studio(renderer) {
  const s = new THREE.Scene(), licht = (b, h, x, y, z, v, f = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(b, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(f).multiplyScalar(v), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color(0x07080a);
  licht(9, 3.2, 0, 8, 4, 5); licht(1.5, 11, -7.5, 1, 4, 9); licht(0.5, 11, -6, 1, 6, 5); licht(0.8, 10, 7.6, 0.5, 4.5, 10, 0xf1f6ff);
  licht(2.6, 7, 6, 2, -6, 4); licht(2.2, 7, -6, 1, -6, 5); licht(13, 1.1, 0, -5.4, 5, 3.6); licht(9, 1.6, 0, -8, 1, 4); licht(0.35, 9, 2.6, 3, 9.5, 2.6); licht(6, 1.2, 0, 3, 10, 0.9);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.012, 0.1, 60).texture; p.dispose(); return t;
}

function folienpack(w, titel) {
  const g = new THREE.Group(), PB = 2.76, PH = 4.05, schnitt = 1.5, [c, q] = leinwand(1024, 1500), [r, b] = leinwand(1024, 1500), z = zufall(77);
  q.fillStyle = '#17191b'; q.fillRect(0, 0, 1024, 1500);
  const gl = q.createLinearGradient(0, 300, 1024, 1200); gl.addColorStop(0, '#22262a'); gl.addColorStop(0.5, '#0d0e10'); gl.addColorStop(1, '#2a2e31'); q.fillStyle = gl; q.fillRect(0, 0, 1024, 1500);
  q.strokeStyle = 'rgba(232,236,237,.75)'; rosette(q, 512, 700, 470, 6, 1.1, 0, 1.8, 0.16, 34);
  q.fillStyle = '#f3f5f5'; q.textAlign = 'center'; q.font = `800 170px ${ANZEIGE}`; q.fillText(titel[0], 512, 1210); q.font = `600 46px ${TEXT}`; q.fillText(titel[1], 512, 1280);
  q.fillStyle = '#dfe3e4'; q.fillRect(0, 0, 1024, 130); q.fillRect(0, 1370, 1024, 130);
  b.fillStyle = '#808080'; b.fillRect(0, 0, 1024, 1500);
  for (let i = 0; i < 70; i++) { const x = z() * 1024, y = 150 + z() * 1200, R = 60 + z() * 190, gg = b.createRadialGradient(x, y, 0, x, y, R), v = z() > 0.5 ? 255 : 0; gg.addColorStop(0, `rgba(${v},${v},${v},.16)`); gg.addColorStop(1, `rgba(${v},${v},${v},0)`); b.fillStyle = gg; b.fillRect(x - R, y - R, 2 * R, 2 * R); }
  for (let x = 0; x < 1024; x += 32) for (const y of [0, 1370]) { const gg = b.createLinearGradient(x, 0, x + 32, 0); gg.addColorStop(0, '#6c6c6c'); gg.addColorStop(0.5, '#969696'); gg.addColorStop(1, '#6c6c6c'); b.fillStyle = gg; b.fillRect(x, y, 32, 130); }
  const mat = new THREE.MeshPhysicalMaterial({ map: textur(c, true, w.maxAniso), bumpMap: textur(r, false, w.maxAniso), bumpScale: 7, metalness: 0.95, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.12, side: THREE.DoubleSide, envMapIntensity: 1.3 });
  const teil = (y0, y1) => { const T = new THREE.Group(); for (const s of [1, -1]) { const p = new THREE.PlaneGeometry(PB, y1 - y0, 40, 48), P = p.attributes.position, U = p.attributes.uv; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) + (y0 + y1) / 2, nx = x / (PB / 2), ny = y / (PH / 2 - 0.34); P.setXYZ(i, x, y, s * 0.2 * Math.pow(klemm(1 - nx * nx, 0, 1), 0.45) * Math.pow(klemm(1 - Math.pow(Math.abs(ny), 5), 0, 1), 0.6)); U.setXY(i, x / PB + 0.5, y / PH + 0.5); } p.computeVertexNormals(); T.add(new THREE.Mesh(p, mat)); } return T; };
  const unten = teil(-PH / 2, schnitt), oben = teil(schnitt, PH / 2); g.add(unten, oben); return { g, unten, oben };
}

export function buehne(canvas, { beiWechsel, beiSeite }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  const szene = new THREE.Scene(), kamera = new THREE.PerspectiveCamera(26, 1, 0.1, 80); szene.environment = studio(renderer);
  const glanz = new THREE.PointLight(0xffffff, 12, 0, 2); glanz.position.set(0, 2, 4); szene.add(glanz);
  const kk = new THREE.ExtrudeGeometry(umriss(B - 0.07, H - 0.07, 0.11, 0.34), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.035, bevelSegments: 5, curveSegments: 10 });
  const w = { maxAniso: Math.min(8, renderer.capabilities.getMaxAnisotropy()), mat4: new THREE.Matrix4(), geo: { koerper: kk, tiefe: 0.035, z: 0.0475, vorn: flaeche(1), hinten: flaeche(-1), stab: new THREE.CylinderGeometry(0.03, 0.03, 1, 14, 1, true), kopf: new THREE.SphereGeometry(0.03, 14, 10) } };

  let daten = [], stufen = [], karten = new Map(), pos = 0, posZiel = 0, posV = 0, akt = 0, seite = 0, dreh = 0, drehV = 0, nx = 0, ny = 0, zx = 0, zy = 0, blitz = 0, tausch = null, pack = null, film = null, sichtbar = true, laeuft = false, zeit = 0, letzte = 0, nah = 1, schwebeAus = false, auftakt = null;
  const funken = (() => { const n = 260, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), v = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.PointsMaterial({ color: 0xffffff, size: 0.035, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }); const o = new THREE.Points(g, m); o.visible = false; o.frustumCulled = false; szene.add(o); return { o, p, v, n, g, m }; })();

  const ist = (i) => { if (!karten.has(i) && daten[i]) { const k = new Karte(w, daten[i], stufen[i]); karten.set(i, k); szene.add(k.gruppe); } return karten.get(i); };
  const weg = (i) => { const k = karten.get(i); if (k) { szene.remove(k.gruppe); k.leeren(); karten.delete(i); } };
  function groesse() { const b = canvas.clientWidth, h = canvas.clientHeight; if (!b || !h) return; renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(b, h, false); rahmen(b / h); }
  function rahmen(a, luft = 1.26) { kamera.aspect = a; const t = Math.tan(13 * Math.PI / 180); nah = Math.max(H * luft / 2 / t, B * 1.3 / 2 / t / a); kamera.position.set(0, a < 1 ? 0.13 : 0.02, nah); kamera.updateProjectionMatrix(); }

  function lage(k, i, dt) {
    const d = i - pos, a = Math.abs(d), g = k.gruppe, vor = 1 - klemm(a, 0, 1); g.visible = a < 2.6;
    g.position.set(Math.sign(d) * (Math.min(a, 1) * 2.35 + Math.max(0, a - 1) * 1.15), 0, -Math.min(a, 2.6) * 1.7);
    const s = ruhig.matches || schwebeAus ? 0 : 1;
    g.rotation.set((-ny * 0.42 + Math.sin(zeit * 0.7) * 0.035 * s) * vor, klemm(-d, -1, 1) * 0.62 + (nx * 0.62 + Math.sin(zeit * 0.5) * 0.12 * s + dreh) * vor, Math.sin(zeit * 0.43) * 0.012 * s * vor);
    g.position.y += Math.sin(zeit * 0.8) * 0.03 * s * vor;
    if (a < 1.6) k.takt(ruhig.matches ? 0 : zeit);
  }

  // Öffnung der App: Kante blitzt auf, Karte dreht sich herein, das Zeichen graviert sich, dann fliegt sie auf einen zu
  function auftaktSchritt(dt) {
    zeit += dt; const a = auftakt, t = (a.t += dt), k = a.k, G = k.gruppe, rein = weich(t / 1.35), raus = klemm((t - 3.0) / 0.55, 0, 1), sog = raus * raus * raus;
    szene.environmentIntensity = weich((t - 0.1) / 0.9) * (1.15 + sog); G.rotation.set(0.16 * (1 - rein) + Math.sin(t * 1.3) * 0.035 + sog * 0.25, Math.PI * (0.44 + 0.56 * rein) + 0.42 * (1 - weich((t - 0.5) / 2.6)) - 0.1 - sog * 0.55, 0.1 * (1 - rein) - sog * 0.2);
    G.position.set(0, 0, -1.6 * (1 - rein) + 0.35 * rein + sog * (nah - 1.2)); k.takt(t);
    const ring = (k.gravur.value = t < 0.6 ? -0.25 : Math.min(1.2, (t - 0.6) * 0.82)), zug = (k.zug.value = 0.5 - k.breite / 2 - 0.02 + (k.breite + 0.1) * weich((t - 1.75) / 0.75));
    const s = klemm(t / 0.95, 0, 1); glanz.position.set(-4.5 + 9 * s, 0.6, 2.4); glanz.intensity = 10 + 190 * Math.sin(Math.PI * s) + 80 * sog; szene.environmentRotation.set(0, -1.7 + t * 0.72, 0);
    // Funken dort, wo gerade graviert wird
    if (dt > 0 && !funken.o.visible) { funken.p.fill(99); funken.o.visible = true; }
    const wo = [], w = t * 23; if (ring > 0.03 && ring < 0.99) for (let i = 0; i < 3; i++) wo.push([-Math.cos(w + i * 2.1) * ring * 1.06, 0.62 + Math.sin(w + i * 2.1) * ring * 1.06]); if (t > 1.78 && t < 2.45) for (let i = 0; i < 4; i++) wo.push([(zug - 0.5) * 2.1, -1.02 + (Math.random() - 0.5) * 0.4]);
    G.updateMatrixWorld(); for (const [x, y] of wo) { const n = (a.n = ((a.n || 0) + 1) % funken.n), p = G.localToWorld(G.position.clone().set(-x, y, -0.09)), r = Math.random() * 6.283, v = 0.4 + Math.random() * 1.5; funken.p.set([p.x, p.y, p.z], n * 3); funken.v.set([Math.cos(r) * v, Math.sin(r) * v + 0.5, 0.5 + Math.random() * 1.6], n * 3); }
    if (wo.length) { const p = G.localToWorld(G.position.clone().set(-wo[0][0], wo[0][1], -0.5)); glanz.position.copy(p); glanz.intensity = 5 + Math.random() * 4; }
    funken.m.size = 0.042; funken.m.color.set(0xffdcb0); funken.m.opacity = 1; funkenflug(dt); if (t > 3.52) auftaktEnde();
  }
  function funkenflug(dt) { for (let i = 0; i < funken.n; i++) { funken.v[i * 3 + 1] -= dt * 2.6; for (let j = 0; j < 3; j++) funken.p[i * 3 + j] += funken.v[i * 3 + j] * dt; } funken.g.attributes.position.needsUpdate = true; }
  function auftaktEnde() { const a = auftakt; if (!a) return; auftakt = null; funken.o.visible = false; funken.m.size = 0.035; funken.m.color.set(0xffffff); szene.remove(a.k.gruppe); a.k.leeren(); szene.environmentIntensity = 1; glanz.intensity = 12; a.fertig?.(); }

  function schritt(dt) {
    if (auftakt) return auftaktSchritt(dt); if (!daten.length) return;
    zeit += dt; const f = 1 - Math.exp(-dt * 7); nx += (zx - nx) * f; ny += (zy - ny) * f;
    posV += ((posZiel - pos) * 90 - posV * 17) * dt; pos += posV * dt; const ziel = seite * Math.PI; drehV += ((ziel - dreh) * 46 - drehV * 9.5) * dt; dreh += drehV * dt;
    blitz *= Math.exp(-dt * 1.6);
    if (tausch) { tausch.t += dt; const k = karten.get(tausch.i); if (!tausch.fertig && tausch.t > 0.22) { tausch.fertig = true; stufen[tausch.i] = tausch.stufe; if (k) k.setzeStufe(tausch.stufe); blitz = 1.6; beiWechsel?.(akt); } if (tausch.t > 1.4) tausch = null; }
    const n = Math.round(klemm(pos, 0, daten.length - 1)); if (!film) { for (let i = n - 1; i <= n + 1; i++) ist(i); if (Math.abs(posV) < 0.4) { ist(n - 2); ist(n + 2); } } for (const i of [...karten.keys()]) if (Math.abs(i - n) > 3) weg(i);
    if (n !== akt) { akt = n; const hin = seite % 2; seite = 0; dreh -= Math.PI * 2 * Math.round(dreh / (Math.PI * 2)); if (hin) beiSeite?.(false); beiWechsel?.(n); }
    for (const [i, k] of karten) { lage(k, i, dt); if (k.gravur.value < 1.2 && (i === akt)) k.gravur.value = Math.min(1.2, k.gravur.value + dt * 0.62); }
    szene.environmentRotation.set(ny * 0.3, nx * 0.9 + Math.sin(zeit * 0.21) * 0.5 * (ruhig.matches ? 0 : 1) + blitz * 2.4, 0);
    glanz.position.set(nx * 3.2, 1.4 - ny * 2.4, 3.6); glanz.intensity = 12 + blitz * 45;
    if (film) filmSchritt(dt);
    if (funken.o.visible) { funkenflug(dt); funken.m.opacity = Math.max(0, funken.m.opacity - dt * 0.75); if (funken.m.opacity <= 0) funken.o.visible = false; }
  }
  const mal = () => renderer.render(szene, kamera);
  function schleife(t) { if (!laeuft) return; const dt = Math.min(0.05, (t - letzte) / 1000 || 0.016); letzte = t; schritt(dt); mal(); requestAnimationFrame(schleife); }
  function an() { if (!laeuft && sichtbar && !document.hidden && !globalThis.__standbild) { laeuft = true; letzte = performance.now(); requestAnimationFrame(schleife); } } const aus = () => { laeuft = false; };
  document.addEventListener('visibilitychange', () => (document.hidden ? aus() : an()));
  new IntersectionObserver((e) => { sichtbar = e[0].isIntersecting; sichtbar ? an() : aus(); }).observe(canvas);
  new ResizeObserver(() => { groesse(); if (!laeuft) mal(); }).observe(canvas);

  // Pack öffnen: rütteln, aufreißen, Karten steigen heraus
  function filmSchritt(dt) {
    film.t += dt; const t = film.t, g = pack.g, vier = [...karten.entries()].filter(([i]) => i <= 3);
    const ein = weich(t / 0.7), rappel = t > 0.9 && t < 1.7 ? Math.sin(t * 58) * 0.03 * weich((t - 0.9) / 0.6) : 0, fall = Math.max(0, t - 2.45);
    g.scale.setScalar(0.84); g.position.set(rappel, -0.12 - (1 - ein) * 5 - fall * fall * 10, 0.35); g.rotation.set(nx * 0.1, (1 - ein) * 2.4 + nx * 0.4 + Math.sin(t * 1.3) * 0.1, rappel * 1.4);
    if (t > 1.7) { const r = t - 1.7; pack.oben.position.set(r * 2.6, r * 1.5 - r * r * 2.2, r * 0.9); pack.oben.rotation.set(r * 2.2, r * 1.2, -r * 3.1);
      if (!film.knall) { film.knall = true; blitz = 1.8; funken.o.visible = true; funken.m.opacity = 1; for (let i = 0; i < funken.n; i++) { const a = Math.random() * 6.283, v = 0.6 + Math.random() * 2.6; funken.p.set([(Math.random() - 0.5) * 2.5, 1.5, 0.4], i * 3); funken.v.set([Math.cos(a) * v, 1 + Math.random() * 3, Math.sin(a) * v * 0.6 + 0.6], i * 3); } } }
    // erst hinter der Folie hochsteigen, dann nach vorn drehen und auffächern
    for (const [i, k] of vier) {
      const G = k.gruppe, hoch = weich((t - 1.9 - i * 0.09) / 0.8), u = weich((t - 2.85 - i * 0.12) / 1.15), p = G.position.clone(), q = G.rotation.clone(); G.visible = hoch > 0;
      G.scale.setScalar(0.78 + 0.22 * u); G.position.set(p.x * u + (1 - u) * (i - 1.5) * 0.1 * hoch, p.y * u + (1 - u) * (-0.35 + 1.05 * hoch + i * 0.09 * hoch), p.z * u + (1 - u) * (-0.42 - i * 0.14) + Math.sin(Math.PI * u) * 0.9);
      G.rotation.set(q.x * u, q.y * u - (1 - u) * Math.PI * 2, q.z * u + (1 - u) * (1.5 - i) * 0.09 * hoch);
    }
    if (t > 4.6) { szene.remove(g); for (const [, k] of vier) k.gruppe.scale.setScalar(1); film.fertig?.(); film = null; }
  }

  // Bedienung: ziehen kippt und blättert, tippen dreht um
  let griff = null;
  const wo = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1]; };
  canvas.addEventListener('pointerdown', (e) => { griff = { x: e.clientX, y: e.clientY, p: posZiel, t: performance.now(), zug: false }; try { canvas.setPointerCapture(e.pointerId); } catch {} });
  canvas.addEventListener('pointermove', (e) => { const [x, y] = wo(e); if (e.pointerType === 'mouse' || griff) { zx = klemm(x, -1, 1); zy = klemm(-y, -1, 1); } if (griff) { const dx = e.clientX - griff.x; if (Math.abs(dx) > 9) griff.zug = true; if (griff.zug) posZiel = klemm(griff.p - dx / (canvas.clientWidth * 0.62), -0.35, daten.length - 0.65); } });
  const los = (e) => { if (!griff) return; const dx = e.clientX - griff.x, schnell = Math.abs(dx) > 34 && performance.now() - griff.t < 300; if (griff.zug) posZiel = klemm(schnell || Math.abs(dx) > canvas.clientWidth * 0.14 ? Math.round(griff.p - dx / (canvas.clientWidth * 0.62) - Math.sign(dx) * 0.3) : Math.round(griff.p), 0, daten.length - 1); else if (e.type === 'pointerup' && !film && !auftakt) { const [x] = wo(e); if (Math.abs(x) > 0.72 && canvas.clientWidth < 700 || Math.abs(x) > 0.55 && canvas.clientWidth >= 700) api.geh(akt + Math.sign(x)); else api.umdrehen(); } griff = null; if (e.pointerType !== 'mouse') { zx = 0; zy = 0; } };
  canvas.addEventListener('pointerup', los); canvas.addEventListener('pointercancel', los); canvas.addEventListener('pointerleave', () => { if (!griff) { zx = 0; zy = 0; } });

  const api = {
    auftakt(name, zeichen, claim, fertig) { if (auftakt) auftaktEnde(); for (const i of [...karten.keys()]) weg(i); daten = []; if (pack) szene.remove(pack.g); film = null; const k = new Karte(w, { name, zeichen, claim, marke: true }, 'Silber'); k.gravur.value = -0.25; k.st.forEach((q) => { q.visible = false; }); szene.add(k.gruppe); szene.environmentIntensity = 0; auftakt = { k, t: 0, fertig }; groesse(); schritt(0.001); an(); if (!laeuft) mal(); }, ueberspringen: () => auftaktEnde(),
    laden(d, s) { if (pack) szene.remove(pack.g); film = null; tausch = null; for (const i of [...karten.keys()]) weg(i); daten = d; stufen = s.slice(); akt = 0; pos = posZiel = 0; seite = 0; dreh = -Math.PI * 1.4; drehV = 0; if (ruhig.matches) dreh = 0; blitz = 1; groesse(); ist(0); ist(1); beiWechsel?.(0); an(); if (!laeuft) { schritt(0.001); mal(); } },
    geh(i) { posZiel = klemm(i, 0, daten.length - 1); an(); },
    umdrehen() { seite += 1; if (seite % 2) { const k = ist(akt); if (k && !ruhig.matches) k.gravur.value = -0.25; } beiSeite?.(seite % 2 === 1); an(); },
    praegen(i = akt) { if (!karten.has(i) || i !== akt || tausch) { weg(i); return an(); } tausch = { i, stufe: stufen[i], t: 0 }; seite += seite % 2 ? 1 : 2; beiSeite?.(false); if (ruhig.matches) dreh = seite * Math.PI; an(); },
    zeigStufe(s) { if (stufen[akt] === s || tausch) return; tausch = { i: akt, stufe: s, t: 0 }; seite += seite % 2 ? 1 : 2; beiSeite?.(false); if (ruhig.matches) dreh = seite * Math.PI; an(); },
    pack(titel, fertig) { if (film) return; for (let i = 0; i < 4; i++) ist(i); pos = posZiel = 0; posV = 0; seite = 0; dreh = 0; beiSeite?.(false); pack = folienpack(w, titel); szene.add(pack.g); film = { t: 0, fertig }; for (const k of karten.values()) k.gruppe.visible = false; if (ruhig.matches) { film.t = 4.59; } an(); },
    // Einzelbild in beliebiger Größe, ohne dass es auf dem Schirm flackert
    bild(b, h, { index = akt, neig = [0.42, 0.2], luft = 1.5, hinten = false, y = 0 } = {}) {
      const alt = renderer.getPixelRatio(), [cw, ch] = [canvas.width / alt, canvas.height / alt], neu = !karten.has(index), k = ist(index), sicht = [...karten.values()].map((q) => [q, q.gruppe.visible]), g = k.gruppe, sp = g.position.clone(), sr = g.rotation.clone(), se = szene.environmentRotation.clone();
      for (const [q] of sicht) q.gruppe.visible = q === k; k.gruppe.visible = true; g.position.set(0, y, 0); g.rotation.set(-neig[1] * 0.42, neig[0] * 0.62 + (hinten ? Math.PI : 0), 0); k.takt(0.35); szene.environmentRotation.set(0.06, 0.42, 0); glanz.position.set(1.2, 2, 3.6); const gv = k.gravur.value; k.gravur.value = 1.2;
      renderer.setPixelRatio(1); renderer.setSize(b, h, false); rahmen(b / h, luft); mal(); const [c, q] = leinwand(b, h); q.drawImage(canvas, 0, 0);
      k.gravur.value = gv; g.position.copy(sp); g.rotation.copy(sr); szene.environmentRotation.copy(se); for (const [qq, v] of sicht) qq.gruppe.visible = v; renderer.setPixelRatio(alt); renderer.setSize(cw, ch, false); rahmen(cw / ch); if (neu && Math.abs(index - akt) > 2) weg(index); mal(); return c;
    },
    schritt(s, n = 1) { for (let i = 0; i < n; i++) schritt(s); mal(); }, neige(x, y) { zx = nx = x; zy = ny = y; }, get index() { return akt; }, stufe: () => stufen[akt], beschaeftigt: () => !!(film || auftakt)
  };
  return api;
}
