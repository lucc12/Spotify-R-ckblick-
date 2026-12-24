// Denkt sich aus einer Songliste einen Hörverlauf über elf Wochen aus, jeden Tag gleich.
export function demoPlays(lieder, jetzt = Date.now()) {
  const aus = [], summe = lieder.reduce((a, l) => a + l.gewicht, 0), d0 = new Date(jetzt);
  for (let n = 76; n >= 0; n--) {
    const tag = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() - n); let s = (tag.getFullYear() * 372 + tag.getMonth() * 31 + tag.getDate()) * 2654435761 >>> 0;
    const z = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let i = 0, wie = 9 + z() * 13; i < wie; i++) {
      let w = z() * summe, l = lieder[0]; for (const x of lieder) { w -= x.gewicht; if (w <= 0) { l = x; break; } }
      if (n > 20 && l.gewicht < 5) continue; // ein paar Künstler sind erst neu dazugekommen
      const h = (l.uhr + Math.round((z() + z() + z() - 1.5) * 4) + 24) % 24, t = +new Date(tag.getFullYear(), tag.getMonth(), tag.getDate(), h, z() * 60, z() * 60); if (t < jetzt) aus.push({ t, id: l.id, titel: l.titel, von: l.von, album: '', sek: l.sek, genau: true });
    }
  }
  return aus.sort((a, b) => a.t - b.t);
}
