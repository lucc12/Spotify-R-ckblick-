// Öffnung: Ein Laser schneidet die Platte aus einem Stahlblech, das Blech fällt weg, die Rillen und das M werden eingebrannt.
import * as THREE from './lib/three.module.min.js';
import { ETIKETT, M_STAEBE, LOCH, stab, vinylLicht, silberLicht } from './logo.js';
const R = 1.16, Y = 0.42, TAU = Math.PI * 2, klemm = (x) => Math.max(0, Math.min(1, x)), weich = (x) => { x = klemm(x); return x * x * (3 - 2 * x); };
export const ZEIT = { schnitt: [0.42, 1.62], fall: 1.68, rillen: [1.82, 2.62], m: [2.5, 2.95], name: [2.85, 3.5], flug: [4.05, 4.6] };
const leinwand = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

export class Oeffnung {
  constructor(w, { name, claim, schrift, text }) {
    this.gruppe = new THREE.Group(); this.weg = []; const m = (x) => { this.weg.push(x); return x; }, tex = (c, farbe) => { const t = m(new THREE.CanvasTexture(c)); if (farbe) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = w.maxAniso; return t; };
    this.u = { schnitt: { value: 0 }, brand: { value: 1.3 }, m: { value: -0.2 }, name: { value: -0.1 }, hitze: { value: 1 } };
    // Gebürsteter Stahl, für Blech und Platte aus einem Stück
    const [bc, b] = leinwand(1024, 1024); b.fillStyle = 'rgb(0,96,255)'; b.fillRect(0, 0, 1024, 1024); let s = 5; const z = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 5200; i++) { const v = 60 + z() * 90 | 0, y = z() * 1024, x = z() * 1024, l = 120 + z() * 700; b.fillStyle = `rgba(0,${v},255,.32)`; b.fillRect(x, y, l, 1); b.fillRect(x - 1024, y, l, 1); }
    const buerste = tex(bc); buerste.wrapS = buerste.wrapT = THREE.RepeatWrapping; buerste.repeat.set(0.21, 0.21);
    const stahl = (extra = {}) => m(new THREE.MeshPhysicalMaterial({ color: 0x9aa2a6, metalness: 1, roughness: 1, roughnessMap: buerste, bumpMap: buerste, bumpScale: 0.35, anisotropy: 0.5, envMapIntensity: 0.95, ...extra }));
    const loch = new THREE.Shape(), blech = new THREE.Shape(); blech.moveTo(-8, -9); blech.lineTo(8, -9); blech.lineTo(8, 9); blech.lineTo(-8, 9); blech.closePath(); loch.absarc(0, 0, R + 0.012, 0, TAU, true); blech.holes.push(loch);
    this.blech = new THREE.Mesh(m(new THREE.ExtrudeGeometry(blech, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 96 })), stahl()); this.blech.position.z = -0.144;
    // Bis zum letzten Funken ist es ein einziges, heiles Blech
    this.ganz = new THREE.Mesh(m(new THREE.PlaneGeometry(16, 18)), stahl()); { const P = this.ganz.geometry.attributes.position, U = this.ganz.geometry.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i), P.getY(i)); } this.gruppe.add(this.ganz);

    // Die Platte: schwarzes Metall mit Rillen, die das Licht wie bei Vinyl als Keil zurückwerfen
    this.platte = new THREE.Group(); const N = 1024, [pc, p] = leinwand(N, N), [rc, r] = leinwand(N, N), M = N / 2, kreis = (q, rad) => { q.beginPath(); q.arc(M, M, rad * M, 0, TAU); };
    p.fillStyle = '#23272a'; p.fillRect(0, 0, N, N); r.fillStyle = 'rgb(0,92,255)'; r.fillRect(0, 0, N, N);
    for (let q = 0.955, i = 0; q > ETIKETT; q -= 0.0088, i++) { p.strokeStyle = `rgba(0,0,0,${0.45 + 0.3 * Math.sin(i * 2.4)})`; p.lineWidth = 2.1; kreis(p, q); p.stroke(); r.strokeStyle = `rgba(0,${120 + 40 * Math.sin(i * 1.7) | 0},255,.7)`; r.lineWidth = 2; kreis(r, q); r.stroke(); }
    for (const q of [0.87, 0.75, 0.635]) { p.strokeStyle = '#020303'; p.lineWidth = 9; kreis(p, q); p.stroke(); }
    const D = 256, [ac, a] = leinwand(D, D), id = a.createImageData(D, D); for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) { const w1 = Math.atan2(D / 2 - y - 0.5, x + 0.5 - D / 2), i = (y * D + x) * 4; id.data[i] = 127.5 + 127.5 * -Math.sin(w1); id.data[i + 1] = 127.5 + 127.5 * Math.cos(w1); id.data[i + 2] = 255; id.data[i + 3] = 255; } a.putImageData(id, 0, 0);
    const rau = tex(rc); this.vinyl = m(new THREE.MeshPhysicalMaterial({ map: tex(pc, true), metalness: 1, metalnessMap: rau, roughness: 1, roughnessMap: rau, anisotropy: 1, anisotropyMap: tex(ac), envMapIntensity: 2.6 }));
    const scheibe = new THREE.Mesh(m(new THREE.CircleGeometry(R, 128)), this.vinyl); scheibe.position.z = -0.012;
    const rand = new THREE.Shape(), innen = new THREE.Shape(); rand.absarc(0, 0, R, 0, TAU, false); innen.absarc(0, 0, R * 0.972, 0, TAU, true); rand.holes.push(innen);
    this.kante = m(new THREE.MeshPhysicalMaterial({ color: 0xeef1f2, metalness: 1, roughness: 0.14, envMapIntensity: 1.3 })); const ring = new THREE.Mesh(m(new THREE.ExtrudeGeometry(rand, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.006, bevelSegments: 3, curveSegments: 128 })), this.kante); ring.position.z = -0.112;
    // Stahldeckel darüber: der Laser brennt ihn von außen nach innen weg, in der Mitte bleibt er als Etikett stehen
    const deckel = stahl({ transparent: true }); deckel.onBeforeCompile = (q) => { q.uniforms.uB = this.u.brand; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = position.xy;'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vL; uniform float uB;').replace('#include <map_fragment>', `#include <map_fragment>\nfloat rL = length(vL) / ${R.toFixed(3)}; if (rL > uB) discard;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat hz = smoothstep(.13, 0., uB - rL) * step(uB, 1.02) * step(.502, uB); totalEmissiveRadiance += vec3(5., 1.5, .28) * hz * hz + vec3(4., 3., 2.) * smoothstep(.02, 0., uB - rL) * hz;'); };
    this.deckel = new THREE.Mesh(m(new THREE.CircleGeometry(R, 128)), deckel); { const P = this.deckel.geometry.attributes.position, U = this.deckel.geometry.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i), P.getY(i)); }
    this.platte.add(scheibe, ring, this.deckel);

    // Das M, erst glühend, dann schwarz
    const [mc, g] = leinwand(512, 512); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; const L = 256 * 1.08; for (const t of M_STAEBE) { stab(g, 256 + t.x * L, 256 + t.oben * L, 256 + t.unten * L, t.b * L); g.fill(); } g.fillStyle = '#000'; g.beginPath(); g.arc(256, 256, 256 * LOCH, 0, TAU); g.fill();
    const zeigen = (karte, uni, achse, farbe, glut) => { const q = m(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: karte }, u: uni, h: this.u.hitze }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 v; uniform sampler2D t; uniform float u, h; void main(){ float a = texture2D(t, v).r, q = ${achse}, alt = u - q; if (alt < 0.) discard; float w = exp(-alt * 5.) * h; vec3 c = mix(${farbe}, ${glut}, clamp(w * 1.5, 0., 1.)); c = mix(c, vec3(1., .95, .82), smoothstep(.05, 0., alt) * h); gl_FragColor = vec4(c, a); }` })); return q; };
    this.mm = new THREE.Mesh(m(new THREE.PlaneGeometry(2 * R * ETIKETT, 2 * R * ETIKETT)), zeigen(tex(mc), this.u.m, '1. - v.y', 'vec3(.012,.014,.016)', 'vec3(1.,.36,.05)')); this.mm.position.z = 0.006; this.platte.add(this.mm);
    // Licht auf der fertigen Platte: Keil in den Rillen, gebürstetes Silber auf dem Etikett
    const [kc, q1] = leinwand(1024, 1024); q1.fillStyle = vinylLicht(q1, 512, 512, 0); q1.beginPath(); q1.arc(512, 512, 512 * 0.95, 0, TAU); q1.arc(512, 512, 512 * (ETIKETT + 0.045), 0, TAU, true); q1.fill(); q1.globalCompositeOperation = 'destination-out'; for (let q = 0.945, i = 0; q > ETIKETT; q -= 0.0092, i++) { q1.strokeStyle = `rgba(0,0,0,${0.5 + 0.22 * Math.sin(i * 2.4)})`; q1.lineWidth = 2.2; q1.beginPath(); q1.arc(512, 512, 512 * q, 0, TAU); q1.stroke(); } for (const q of [0.87, 0.75, 0.635]) { q1.strokeStyle = 'rgba(0,0,0,.92)'; q1.lineWidth = 9; q1.beginPath(); q1.arc(512, 512, 512 * q, 0, TAU); q1.stroke(); }
    const [sc, q2] = leinwand(512, 512); q2.fillStyle = silberLicht(q2, 256, 256, 0); q2.beginPath(); q2.arc(256, 256, 255, 0, TAU); q2.fill(); q2.strokeStyle = 'rgba(20,24,26,.35)'; q2.lineWidth = 3; q2.beginPath(); q2.arc(256, 256, 238, 0, TAU); q2.stroke();
    const folie = (c, gr, z, art) => { const q = new THREE.Mesh(m(new THREE.PlaneGeometry(gr, gr)), m(new THREE.MeshBasicMaterial({ map: tex(c, true), transparent: true, depthWrite: false, opacity: 0, ...art }))); q.position.z = z; this.platte.add(q); return q; };
    this.keil = folie(kc, 2 * R, -0.008, { blending: THREE.AdditiveBlending }); this.silber = folie(sc, 2 * R * ETIKETT, 0.003); this.mm.renderOrder = 3; this.silber.renderOrder = 2; this.keil.renderOrder = 1;
    this.gruppe.add(this.blech, this.platte);

    // Schnittfuge: weiß, gelb, rot, schwarz
    this.fuge = new THREE.Mesh(m(new THREE.RingGeometry(R - 0.16, R + 0.16, 160, 1)), m(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { u: this.u.schnitt, h: this.u.hitze }, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 v; uniform float u, h; void main(){ float a = fract(atan(v.x, v.y) / 6.28318 + 1.), alt = u - a; if (alt < 0.) discard; float d = abs(length(v) - ${(R + 0.006).toFixed(3)}), w = exp(-alt * 3.2) * h, kern = smoothstep(.015, .007, d); vec3 heiss = mix(vec3(.9,.12,.01), vec3(1.,.93,.75), smoothstep(.35, 1., w)); float schein = exp(-d * 26.) * w; vec3 c = heiss * schein * 1.2 + mix(vec3(.004), heiss, smoothstep(.04, .5, w)) * kern; gl_FragColor = vec4(c, clamp(max(kern, schein), 0., 1.)); }` }))); this.fuge.position.z = 0.012; this.gruppe.add(this.fuge);

    // Name und Zeile darunter
    const [nc, n] = leinwand(1024, 360); n.fillStyle = '#000'; n.fillRect(0, 0, 1024, 360); n.fillStyle = '#fff'; n.textAlign = 'center'; let gr = 300; do { n.font = `800 ${gr}px ${schrift}`; gr -= 4; } while (n.measureText(name).width > 900); n.fillText(name, 512, 228); this.breite = n.measureText(name).width / 1024; n.font = `600 62px ${text}`; n.fillText(claim, 512, 326);
    this.nm = new THREE.Mesh(m(new THREE.PlaneGeometry(2.62, 0.921)), zeigen(tex(nc), this.u.name, 'v.x', 'vec3(.93,.95,.955)', 'vec3(1.,.5,.12)')); this.nm.position.set(0, -1.62, 0.02);

    // Strahl und Leuchtpunkt
    const [lc, l] = leinwand(128, 128), v = l.createRadialGradient(64, 64, 0, 64, 64, 64); v.addColorStop(0, '#fff'); v.addColorStop(0.12, '#ffe9c4'); v.addColorStop(0.35, 'rgba(255,140,50,.35)'); v.addColorStop(1, 'rgba(255,90,20,0)'); l.fillStyle = v; l.fillRect(0, 0, 128, 128);
    this.punkt = new THREE.Mesh(m(new THREE.PlaneGeometry(1, 1)), m(new THREE.MeshBasicMaterial({ map: tex(lc, true), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }))); this.punkt.renderOrder = 9;
    const zg = m(new THREE.CylinderGeometry(0.009, 0.022, 1, 10, 1, true)); zg.translate(0, 0.5, 0); zg.rotateX(Math.PI / 2); this.strahl = new THREE.Group(); for (const [br, op] of [[1, 0.95], [3.4, 0.2]]) { const q = new THREE.Mesh(zg, m(new THREE.MeshBasicMaterial({ color: br === 1 ? 0xfff1dc : 0xff7a2a, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }))); q.scale.set(br, br, 1); q.renderOrder = 8; this.strahl.add(q); }
    this.kopf = new THREE.Vector3(1.5, 3.4, 5.2); this.halt = new THREE.Group(); this.halt.position.y = Y; this.halt.add(this.gruppe); this.nm.position.y -= Y; this.halt.add(this.nm, this.strahl, this.punkt);
  }

  // Wo der Laser gerade ist, im Maß der Platte. null: aus
  ort(t) {
    const Z = ZEIT, an = (a) => t > a[0] && t < a[1], k = (a) => (t - a[0]) / (a[1] - a[0]);
    if (an(Z.schnitt)) { const a = weich(k(Z.schnitt)) * TAU; return [Math.sin(a) * R, Math.cos(a) * R, 1]; }
    if (an(Z.rillen)) { const q = R * this.u.brand.value, a = t * 46; return [Math.sin(a) * q, Math.cos(a) * q, 0.75]; }
    if (an(Z.m)) { const L = R * ETIKETT * 1.08; return [Math.sin(t * 60) * L * 0.55, L * (0.5 - k(Z.m)), 0.7]; }
    if (an(Z.name)) return [(this.u.name.value - 0.5) * 2.62, -1.62 - Y + Math.sin(t * 75) * 0.18, 0.7];
    return null;
  }
  schritt(t, nah) {
    const Z = ZEIT, k = (a) => klemm((t - a[0]) / (a[1] - a[0])), f = Math.max(0, t - Z.fall), flug = k(Z.flug), sog = flug * flug * flug;
    this.u.schnitt.value = t < Z.schnitt[0] ? -0.01 : weich(k(Z.schnitt)) * 1.002 + Math.max(0, t - Z.schnitt[1]) * 0.9; this.u.brand.value = t < Z.rillen[0] ? 1.3 : 1.02 - (1.02 - ETIKETT) * weich(k(Z.rillen)); this.u.m.value = -0.02 + 1.02 * k(Z.m) + Math.max(0, t - Z.m[1]) * 1.1; this.u.name.value = 0.5 - this.breite / 2 - 0.02 + (this.breite + 0.04) * weich(k(Z.name)) + Math.max(0, t - Z.name[1]) * 1.2; this.mm.visible = t > Z.m[0]; this.nm.visible = t > Z.name[0];
    this.ganz.visible = !f; this.platte.visible = f > 0; const li = weich((t - Z.m[1] + 0.1) / 0.8); this.keil.material.opacity = li * 0.95; this.silber.material.opacity = li; this.keil.rotation.z = 1.75 - 0.62 * (t - 2.6); this.silber.rotation.z = 0.4 * (t - 3.4) - 0.1;
    this.blech.visible = f > 0 && f < 1.3; this.blech.position.set(0, -f * f * 5.2, -0.144 - f * 1.5 - f * f * 2.6); this.blech.rotation.set(-f * f * 0.9, f * 0.12, f * f * 0.16); this.fuge.visible = t > Z.schnitt[0] && f < 0.02;
    // Schräg anfangen, gerade enden, dann auf einen zu
    const g = weich(t / 3.1), ruck = f > 0 && f < 0.5 ? Math.exp(-f * 9) * Math.sin(f * 60) * 0.03 : 0; this.gruppe.rotation.set(-0.5 * (1 - g) + ruck + Math.sin(t * 1.2) * 0.025, 0.52 * (1 - g) - 0.03 + Math.sin(t * 0.9) * 0.04, 0); this.gruppe.position.z = 0.9 * (1 - g) + 0.16 * Math.sin(Math.PI * klemm(f / 0.7)); this.halt.position.set(0, Y * (1 - sog), sog * (nah - 0.55)); this.halt.rotation.set(sog * 0.2, -sog * 0.35, 0);
    const o = this.ort(t); this.strahl.visible = this.punkt.visible = !!o; if (!o) return null;
    this.halt.updateMatrixWorld(); const p = new THREE.Vector3(o[0], o[1], 0.02); if (!(t > Z.name[0])) p.applyMatrix4(this.gruppe.matrix); const fl = 0.8 + 0.2 * Math.sin(t * 190) * Math.sin(t * 71); this.punkt.position.copy(p); this.punkt.scale.setScalar(0.85 * o[2] * fl); this.punkt.position.z += 0.03; this.strahl.position.copy(p); const d = this.kopf.clone().sub(p); this.strahl.lookAt(this.halt.localToWorld(this.kopf.clone())); this.strahl.scale.set(1, 1, d.length()); return this.halt.localToWorld(p.clone());
  }
  leeren() { for (const x of this.weg) x.dispose(); }
}
