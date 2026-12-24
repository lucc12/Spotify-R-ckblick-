// Rechnet aus den einzelnen Plays alles aus, was die App zeigt.
// Ein Play: { t: Zeit in ms, id, titel, von: [Künstler], album, sek }
const TAG = 864e5, NACHT = 5;
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const zeit = (s) => Math.floor(s / 60) + ':' + String(Math.round(s) % 60).padStart(2, '0');
export const dauer = (min) => min < 60 ? `${min} Min.` : `${Math.floor(min / 60)} Std.${min % 60 ? ` ${min % 60} Min.` : ''}`;
const tagVon = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const tagNr = (t) => { const d = new Date(t); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / TAG); };
const datum = (t, jahr) => { const d = new Date(t); return `${d.getDate()}. ${MONATE[d.getMonth()]}${jahr ? ' ' + d.getFullYear() : ''}`; };
const montag = (t) => { const d = tagVon(t); return plus(d, -((d.getDay() + 6) % 7)); };
function kw(d) { const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); x.setUTCDate(x.getUTCDate() + 4 - (x.getUTCDay() || 7)); return [Math.ceil(((x - Date.UTC(x.getUTCFullYear(), 0, 1)) / TAG + 1) / 7), x.getUTCFullYear()]; }
const liedKey = (p) => p.titel.toLowerCase() + '|' + p.von[0].toLowerCase();

// Spotify meldet nur, dass ein Song lief, nicht wie lange. Folgt der nächste zu schnell, wurde er abgebrochen.
export function vorbereiten(plays) {
  const l = plays.slice().sort((a, b) => a.t - b.t), aus = [];
  for (const p of l) { const v = aus.at(-1); if (v && v.t === p.t && v.titel === p.titel) continue; aus.push({ ...p, sek: v && !p.genau ? Math.min(p.sek, Math.max(1, (p.t - v.t) / 1000)) : p.sek }); }
  return aus;
}

export function zeitraum(art, t = Date.now(), start = t) {
  if (art === 'alles') return { art, von: +tagVon(start), bis: +plus(tagVon(Math.max(t, start)), 1), davor: +tagVon(start), name: 'Gesamt', lang: 'Gesamter Verlauf', wann: 'Plays insgesamt', mein: 'Mein ganzer Verlauf' };
  if (art === 'jahr') { const j = new Date(t).getFullYear(); return { art, von: +new Date(j, 0, 1), bis: +new Date(j + 1, 0, 1), davor: +new Date(j - 1, 0, 1), name: String(j), lang: `Jahr ${j}`, wann: `Plays ${j}`, mein: `Mein ${j}` }; }
  if (art === 'woche') { const a = montag(t), [n, j] = kw(a); return { art, von: +a, bis: +plus(a, 7), davor: +plus(a, -7), name: `Woche ${n}`, lang: `Woche ${n}, ${j}`, wann: 'Plays diese Woche', mein: `Meine Woche ${n}` }; }
  const d = new Date(t), a = new Date(d.getFullYear(), d.getMonth(), 1), n = MONATE[d.getMonth()];
  return { art, von: +a, bis: +new Date(d.getFullYear(), d.getMonth() + 1, 1), davor: +new Date(d.getFullYear(), d.getMonth() - 1, 1), name: n, lang: `${n} ${d.getFullYear()}`, wann: `Plays im ${n}`, mein: `Mein ${n}` };
}
export function zeitraeume(art, plays, jetzt = Date.now()) {
  if (art === 'alles') return [zeitraum(art, jetzt, plays[0]?.t ?? jetzt)]; const aus = [zeitraum(art, jetzt)], erster = plays[0]?.t ?? jetzt; while (aus.at(-1).von > erster && aus.length < 400) aus.push(zeitraum(art, aus.at(-1).von - TAG / 2)); return aus;
}

const zaehl = (l, f) => { const m = new Map(); for (const x of l) for (const k of [].concat(f(x))) m.set(k, (m.get(k) || 0) + 1); return m; };
const spitze = (m) => { let k = null, n = 0; for (const [a, b] of m) if (b > n) { k = a; n = b; } return [k, n]; };
function strecke(tage) { const s = [...new Set(tage)].sort((a, b) => a - b); let best = 0, akt = 0, v = null; for (const d of s) { akt = v !== null && d === v + 1 ? akt + 1 : 1; best = Math.max(best, akt); v = d; } return best; }
export const beiname = (uhr, neu, serie) => neu ? 'Neuentdeckung' : uhr >= 22 || uhr < NACHT ? 'Nachtbegleitung' : serie >= 7 ? 'Dauerbrenner' : uhr < 10 ? 'Morgenroutine' : uhr >= 16 && uhr < 20 ? 'Feierabendsound' : 'Stammgast';
const einzahl = (n, e, m) => `${n} ${n === 1 ? e : m}`;

export function rueckblick(plays, z) {
  const jetzt = plays.filter((p) => p.t >= z.von && p.t < z.bis), vorher = plays.filter((p) => p.t >= z.davor && p.t < z.von), bisher = plays.filter((p) => p.t < z.bis), start = plays[0]?.t ?? z.von;
  const minuten = (l) => Math.round(l.reduce((a, p) => a + p.sek, 0) / 60), rang = (l) => [...zaehl(l, (p) => p.von)].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map((x) => x[0]);
  const alle = rang(jetzt), alt = new Map(rang(vorher).map((n, i) => [n, i + 1])), monat = zeitraum('monat', Math.min(z.bis - 1, jetzt.at(-1)?.t ?? z.von)), gross = z.art === 'alles' || z.art === 'jahr', stufe = gross ? zaehl(jetzt, (p) => p.von) : zaehl(plays.filter((p) => p.t >= monat.von && p.t < monat.bis), (p) => p.von);
  // Über lange Zeit braucht es zehnmal so viele Plays, sonst wäre alles Schwarz
  const faktor = gross && ((jetzt.at(-1)?.t ?? 0) - (jetzt[0]?.t ?? 0)) / TAG > 100 ? 10 : 1, wo = gross ? (z.art === 'alles' ? 'insgesamt' : `im Jahr ${z.name}`) : `im ${monat.name}`;
  const erst = new Map(); for (const p of bisher) for (const a of p.von) if (!erst.has(a)) erst.set(a, p.t);
  const frisch = (t) => z.art !== 'alles' && t >= z.von && t - start > 14 * TAG;
  const karten = alle.slice(0, 12).map((name, i) => {
    const s = jetzt.filter((p) => p.von.includes(name)), uhr = spitze(zaehl(s, (p) => new Date(p.t).getHours()))[0], [tag, rekord] = spitze(zaehl(s, (p) => +tagVon(p.t))), serie = strecke(bisher.filter((p) => p.von.includes(name)).map((p) => tagNr(p.t))), seit = erst.get(name), vor = alt.get(name);
    const lieder = [...zaehl(s, liedKey)].sort((a, b) => b[1] - a[1]).map(([k]) => s.find((p) => liedKey(p) === k).titel);
    return { name, nr: i + 1, songs: lieder, plays: stufe.get(name) || s.length, wo, titel: beiname(uhr, frisch(seit), serie),
      werte: [[String(s.length), z.wann], [String(i + 1), vor ? `Platz, zuvor ${vor}` : vorher.length ? 'Platz, neu dabei' : 'Platz'], [`${uhr} Uhr`, 'deine Zeit']],
      zeile: seit - start < 3 * TAG ? `Dabei seit dem ${datum(seit, true)}` : `Zum ersten Mal gehört am ${datum(seit, true)}`,
      rueck: [[einzahl(rekord, 'Play', 'Plays'), `Rekord am ${datum(tag)}`], [einzahl(serie, 'Tag', 'Tage'), 'am Stück gehört']] };
  });
  // Seltene Karten, die in diesem Zeitraum geschafft wurden, kommen hinten ins Pack
  for (const s of seltene(plays.filter((p) => p.t < z.bis), z)) if (s.geschafft) karten.push({ name: s.name, selten: true, songs: [s.text], plays: 250 * faktor, wo, titel: 'Seltene Karte', werte: [[String(s.stand), s.einheit], ['1', 'von 4 Seltenen'], [datum(s.am).replace(/ (\S{3})\S*$/, ' $1'), 'geschafft']], zeile: `Freigeschaltet am ${datum(s.am, true)}`, rueck: [[String(s.stand), s.einheit], [String(s.ziel), 'waren nötig']] });
  karten.forEach((k, i) => { k.nr = i + 1; k.von = karten.length; });

  const lied = new Map(); for (const p of jetzt) { const k = liedKey(p), l = lied.get(k) || lied.set(k, { titel: p.titel, von: p.von, id: p.id, plays: 0, sek: 0 }).get(k); l.plays++; l.sek += p.sek; if (p.id) l.id = p.id; }
  const tage = new Map(), liedErst = new Map(); for (const p of bisher) { const k = liedKey(p); (tage.get(k) || tage.set(k, new Set()).get(k)).add(tagNr(p.t)); if (!liedErst.has(k)) liedErst.set(k, p.t); }
  const songs = [...lied].map(([k, l]) => ({ ...l, neu: frisch(liedErst.get(k)), dauer: tage.get(k).size >= 10, tage: tage.get(k).size, erst: liedErst.get(k) })).sort((a, b) => b.plays - a.plays || b.sek - a.sek);
  const stunden = Array(24).fill(0); for (const p of jetzt) stunden[new Date(p.t).getHours()] += p.sek / 60;
  return { karten, songs, faktor, liste: jetzt, top: alle.slice(0, 5).map((name) => ({ name, plays: jetzt.filter((p) => p.von.includes(name)).length })), stunden: stunden.map(Math.round), minuten: minuten(jetzt), minutenVorher: vorher.length ? minuten(vorher) : null, plays: jetzt.length, kuenstler: alle.length, neu: [...erst.values()].filter(frisch).length };
}

export function seltene(plays, z) {
  const imRaum = (t) => t >= z.von && t < z.bis, aus = [];
  const nacht = zaehl(plays.filter((p) => { const h = new Date(p.t).getHours(); return h >= 2 && h < NACHT; }), (p) => +tagVon(p.t));
  const beste = (m) => [...m].filter(([t]) => imRaum(t)).sort((a, b) => b[1] - a[1])[0] || [null, 0];
  { const [am, n] = beste(nacht); aus.push({ name: 'Nachteule', text: 'Fünf Songs nach zwei Uhr nachts', stand: n, ziel: 5, einheit: 'Songs nach zwei', am }); }
  { const tage = [...new Set(plays.map((p) => tagNr(p.t)))]; let akt = 0, v = null, best = 0, am = null; for (const d of tage) { akt = v !== null && d === v + 1 ? akt + 1 : 1; v = d; const t = +new Date(new Date(d * TAG).getUTCFullYear(), new Date(d * TAG).getUTCMonth(), new Date(d * TAG).getUTCDate()); if (imRaum(t) && akt > best) { best = akt; am = t; } } aus.push({ name: 'Treue', text: 'An 30 Tagen am Stück Musik gehört', stand: best, ziel: 30, einheit: 'Tage am Stück', am }); }
  { const start = plays[0]?.t ?? 0, da = new Set(), m = zeitraum('monat', Math.min(z.bis - 1, plays.at(-1)?.t ?? z.von)); let n = 0, am = null; for (const p of plays) for (const a of p.von) if (!da.has(a)) { da.add(a); if (p.t >= m.von && p.t < m.bis && p.t - start > 14 * TAG) { n++; if (n === 10) am = p.t; } } aus.push({ name: 'Neuland', text: 'Zehn neue Künstler in einem Monat', stand: n, ziel: 10, einheit: 'neue Künstler', am: am && imRaum(am) ? am : null }); }
  { let a = null, v = null, best = 0, am = null; for (const p of plays) { if (v === null || p.t - v > 20 * 6e4) a = p.t - p.sek * 1000; v = p.t; if (imRaum(p.t) && p.t - a > best) { best = p.t - a; am = p.t; } } aus.push({ name: 'Marathon', text: 'Fünf Stunden Musik ohne Pause', stand: Math.floor(best / 36e5), ziel: 5, einheit: 'Stunden am Stück', am }); }
  return aus.map((s) => ({ ...s, geschafft: s.stand >= s.ziel && s.am !== null }));
}

export function heute(plays, ziel, jetzt = Date.now()) {
  const min = new Map(); for (const p of plays) { const d = tagNr(p.t); min.set(d, (min.get(d) || 0) + p.sek / 60); }
  const h = tagNr(jetzt), am = (d) => Math.round(min.get(d) || 0), mo = tagNr(montag(jetzt)), stunden = Array(24).fill(0); for (const p of plays) if (tagNr(p.t) === h) stunden[new Date(p.t).getHours()] += p.sek / 60;
  let serie = am(h) >= ziel ? 1 : 0; for (let d = h - 1; am(d) >= ziel; d--) serie++;
  const woche = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((n, i) => [n, mo + i <= h ? am(mo + i) : null, am(mo + i - 7)]), voll = woche.slice(0, h - mo);
  return { minuten: am(h), ziel, serie, stunden: stunden.map(Math.round), woche, diff: voll.reduce((a, d) => a + d[1] - d[2], 0), tage: voll.length };
}

// Rückblick aus den Ranglisten von Spotify. Plätze sind echt, Play-Zahlen verrät Spotify nicht.
export const RANG = { lang: ['12 Monate', 'Letzte 12 Monate', 'Mein Jahr'], mittel: ['6 Monate', 'Letzte 6 Monate', 'Mein Halbjahr'], kurz: ['4 Wochen', 'Letzte 4 Wochen', 'Meine 4 Wochen'] };
export const rangZeitraum = (r) => ({ art: 'rang', rang: r, von: r, name: RANG[r][0], lang: RANG[r][1], mein: RANG[r][2] });
export function rangRueckblick(l, z) {
  const songs = l.songs.map(([titel, von, album, id], i) => ({ titel, von, album, id, platz: i + 1 })), stufe = (i) => i === 0 ? 250 : i < 3 ? 100 : i < 8 ? 25 : 1;
  const karten = l.kuenstler.slice(0, 12).map((name, i, a) => { const s = songs.filter((x) => x.von.includes(name)); return { name, nr: i + 1, von: a.length, rang: true, songs: s.length ? s.map((x) => x.titel) : ['Kein Song in deinen Top 50'], plays: stufe(i), wo: '', titel: i === 0 ? 'Deine Nummer eins' : i < 3 ? 'Auf dem Treppchen' : 'Stammgast', werte: [[String(i + 1), 'Platz bei dir'], [String(s.length), s.length === 1 ? 'Song in Top 50' : 'Songs in Top 50'], [s.length ? `Nr. ${s[0].platz}` : 'keiner', 'bester Song']], zeile: `Rangliste von Spotify, ${z.lang.replace('Letzte', 'letzte')}`, rueck: [[`Platz ${i + 1}`, 'unter deinen Künstlern'], [s.length ? `Platz ${s[0].platz}` : 'Album-Fan', s.length ? 'bester Song' : 'kein Song sticht raus']] }; });
  return { rang: true, karten, songs, faktor: 1, liste: [], top: l.kuenstler.slice(0, 5).map((name) => ({ name, plays: null })), stunden: [], minuten: 0, minutenVorher: null, plays: 0, kuenstler: l.kuenstler.length, neu: 0 };
}
