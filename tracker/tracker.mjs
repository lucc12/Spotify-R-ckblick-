// Läuft stündlich: holt für jede Person die letzten Plays und legt sie verschlüsselt ab.
import { mkdirSync, readFileSync, writeFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tresor, zu, auf, codeLesen, kennung } from './krypto.mjs';
import { bildSuchen, gleich } from '../app/bilder.js';

const MAX_PERSONEN = 5; // Grenze von Spotify für private Apps
const TAG = 86400;
const schlaf = (ms) => new Promise((r) => setTimeout(r, ms));

export class Ablage {
  constructor(ordner, t) { this.o = ordner; this.t = t; mkdirSync(join(ordner, 'tresor'), { recursive: true }); }
  personen() { return readdirSync(join(this.o, 'tresor')).filter((f) => f.endsWith('.bin')).map((f) => f.slice(0, -4)); }
  zugang(id) { return auf(this.t.token, readFileSync(join(this.o, 'tresor', id + '.bin'))); }
  zugangSpeichern(id, z) { writeFileSync(join(this.o, 'tresor', id + '.bin'), zu(this.t.token, z)); }
  lies(id, k, datei, sonst) { const p = join(this.o, id, datei); return existsSync(p) ? auf(k, readFileSync(p)) : sonst; }
  schreib(id, k, datei, inhalt) { mkdirSync(join(this.o, id), { recursive: true }); writeFileSync(join(this.o, id, datei), zu(k, inhalt)); }
  weg(id) { rmSync(join(this.o, id), { recursive: true, force: true }); rmSync(join(this.o, 'tresor', id + '.bin'), { force: true }); }
}

async function hol(url, opt = {}, versuche = 3) {
  for (let i = 1; ; i++) {
    let r; try { r = await fetch(url, { ...opt, signal: AbortSignal.timeout(20000) }); } catch (e) { if (i >= versuche) throw e; await schlaf(1500 * i); continue; }
    if ((r.status === 429 || r.status >= 500) && i < versuche) { const w = Number(r.headers.get('retry-after')) || 2 * i; if (w > 60) return r; await schlaf(w * 1000); continue; }
    return r;
  }
}

// Der Token wechselt bei jeder Erneuerung. Der neue wird sofort gespeichert, sonst wäre die Person ausgesperrt.
export async function erneuern(ablage, id, z, clientId) {
  const r = await hol('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: z.refresh, client_id: clientId }) }, 1);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(`Spotify-Anmeldung: ${j.error || r.status}`); e.abgelaufen = j.error === 'invalid_grant'; throw e; }
  if (j.refresh_token && j.refresh_token !== z.refresh) { z.refresh = j.refresh_token; ablage.zugangSpeichern(id, z); }
  return j.access_token;
}

export function einsortieren(ablage, id, k, stand, items) {
  const monate = new Map(); let neu = 0;
  for (const { track, played_at } of items) {
    if (!track?.name || !track.artists?.length || !played_at) continue;
    for (const a of track.artists) if (a.id) (stand.spotify[a.name] ||= {}).id = a.id;
    const t = Math.floor(Date.parse(played_at) / 1000), m = played_at.slice(0, 7), lied = track.id || track.uri || `${track.name}|${track.artists[0].name}`;
    if (!monate.has(m)) monate.set(m, ablage.lies(id, k, m + '.bin', { lieder: {}, plays: [] }));
    const d = monate.get(m); if (d.plays.some((p) => p[0] === t)) continue;
    d.lieder[lied] = [track.name, track.artists.map((a) => a.name), track.album?.name || '', Math.round((track.duration_ms || 0) / 1000)];
    d.plays.push([t, lied]); d.neu = true; neu++;
  }
  for (const [m, d] of monate) if (d.neu) { delete d.neu; d.plays.sort((a, b) => a[0] - b[0]); ablage.schreib(id, k, m + '.bin', d); if (!stand.monate.includes(m)) stand.monate.push(m); }
  stand.monate.sort(); return neu;
}

// Ranglisten, die Spotify selbst führt: vier Wochen, sechs und zwölf Monate. Ohne Play-Zahlen.
const RANG = { kurz: 'short_term', mittel: 'medium_term', lang: 'long_term' };
const rangNamen = (stand) => [...new Set(Object.keys(RANG).flatMap((r) => (stand.rang?.[r]?.kuenstler || []).slice(0, 12)))], rangSongs = (stand) => Object.keys(RANG).flatMap((r) => stand.rang?.[r]?.songs || []);
export async function ranglisten(stand, jetzt, token) {
  if (stand.rang && jetzt - stand.rang.t < 0.8 * TAG) return; const neu = { t: jetzt };
  for (const [name, bereich] of Object.entries(RANG)) {
    const l = {}; for (const art of ['artists', 'tracks']) { const r = await hol(`https://api.spotify.com/v1/me/top/${art}?` + new URLSearchParams({ time_range: bereich, limit: '50' }), { headers: { authorization: `Bearer ${token}` } }); if (r.status === 401 || r.status === 403) { stand.rangFehlt = true; return; } if (!r.ok) return; l[art] = (await r.json()).items || []; }
    for (const a of [...l.artists, ...l.tracks.flatMap((t) => t.artists || [])]) if (a.id) (stand.spotify[a.name] ||= {}).id = a.id;
    neu[name] = { kuenstler: l.artists.map((a) => a.name), songs: l.tracks.filter((t) => t.artists?.length).map((t) => [t.name, t.artists.map((a) => a.name), t.album?.name || '', t.id]) };
  }
  stand.rang = neu; stand.rangFehlt = false;
}

// Wer in den letzten Monaten oder insgesamt vorne liegt, mit den meistgehörten Alben und Songs
export function spitze(ablage, id, k, stand, jetzt) {
  const bekannt = new Set(), gesamt = new Map(), monat = new Map(), woche = new Map(), alben = new Map(), lieder = new Map(), plus = (m, a, b) => { if (!m.has(a)) m.set(a, new Map()); m.get(a).set(b, (m.get(a).get(b) || 0) + 1); }, eins = (m, a) => m.set(a, (m.get(a) || 0) + 1), top = (m, n) => [...(m || [])].sort((a, b) => b[1] - a[1]).slice(0, n).map((x) => x[0]);
  const alt = ablage.lies(id, k, 'alt.bin'), monate = [...(alt ? [alt] : []), ...stand.monate.map((m) => ablage.lies(id, k, m + '.bin', { lieder: {}, plays: [] }))];
  monate.forEach((d, i) => { for (const [t, l] of d.plays) { const [titel, von, album] = d.lieder[l]; for (const a of von) { bekannt.add(gleich(a)); eins(gesamt, a); if (i === monate.length - 1 && stand.monate.length) eins(monat, a); if (jetzt - t < 8 * TAG) eins(woche, a); plus(lieder, a, titel); } if (album) plus(alben, von[0], album); } });
  const namen = [...new Set([...top(monat, 15), ...top(woche, 15), ...monate.slice(-3, -1).flatMap((d) => { const m = new Map(); for (const [, l] of d.plays) for (const a of d.lieder[l][1]) eins(m, a); return top(m, 12); }), ...top(gesamt, 15)])];
  return { bekannt, liste: namen.concat(rangNamen(stand).filter((n) => !namen.includes(n))).map((name) => ({ name, alben: [...top(alben.get(name), 3), ...rangSongs(stand).filter((s) => s[1][0] === name).map((s) => s[2])].slice(0, 3), lieder: [...top(lieder.get(name), 2), ...rangSongs(stand).filter((s) => s[1].includes(name)).map((s) => s[0])].slice(0, 2) })) };
}

// Bilder kommen nicht von Spotify: Spotify verbietet das Bearbeiten.
export async function cover(ablage, id, k, stand, liste, jetzt, kontakt) {
  const kopf = { 'user-agent': `Metallify/1.1 (${kontakt})` }, ende = Date.now() + 4 * 6e4; let neu = 0, fehlt = 0;
  for (const x of liste) {
    const alt = stand.bilder[x.name]; if (alt && (alt.datei || (alt.v === 2 && jetzt - alt.t < 14 * TAG))) continue; if (Date.now() > ende) break;
    try {
      const b = await bildSuchen(x, { hol, kopf, pause: () => schlaf(1100 * (cover.pause ?? 1)) }); let datei = null;
      if (b && b.daten.byteLength < 2e6) { datei = 'bild-' + createHash('sha256').update(x.name).digest('hex').slice(0, 12) + '.bin'; ablage.schreib(id, k, datei, Buffer.from(b.daten)); neu++; } else fehlt++;
      stand.bilder[x.name] = { v: 2, datei, t: jetzt, ...(datei ? { quelle: b.quelle } : {}) };
    } catch (e) { console.log('  Bild übersprungen:', e.message.slice(0, 60)); }
  }
  if (neu || fehlt) console.log(`  Bilder: ${neu} gefunden, ${fehlt} ohne Treffer`);
}

// Das Künstlerfoto von Spotify zeigt die App unverändert neben der Karte. Gespeichert wird nur die Adresse.
export async function fotos(stand, liste, jetzt, token) {
  let n = 0; for (const { name } of liste) {
    const s = stand.spotify[name]; if (!s?.id || (s.t && jetzt - s.t < 20 * TAG) || n >= 40) continue; n++;
    const r = await hol(`https://api.spotify.com/v1/artists/${s.id}`, { headers: { authorization: `Bearer ${token}` } }, 1); if (r.status === 404) { s.t = jetzt; continue; } if (!r.ok) { console.log('  Künstlerfotos: Spotify antwortet mit', r.status); break; }
    const b = ((await r.json()).images || []).filter((i) => i.url).sort((a, c) => (a.width || 0) - (c.width || 0)); s.bild = (b.find((i) => i.width >= 160) || b.at(-1))?.url || null; s.t = jetzt;
  }
}

export async function aehnliche(stand, liste, bekannt, jetzt, key) {
  const top = liste.slice(0, 3).map((x) => x.name); if (!key || !top.length || (stand.aehnlich?.zu === top.join('|') && jetzt - stand.aehnlich.t < 3 * TAG)) return;
  const punkte = new Map();
  for (const name of top) try {
    const r = await hol('https://ws.audioscrobbler.com/2.0/?' + new URLSearchParams({ method: 'artist.getsimilar', artist: name, api_key: key, format: 'json', limit: '20', autocorrect: '1' })); if (!r.ok) continue;
    for (const a of (await r.json()).similarartists?.artist || []) if (!bekannt.has(gleich(a.name))) { const p = punkte.get(a.name) || { name: a.name, wie: name, p: 0 }; p.p += Number(a.match) || 0; punkte.set(a.name, p); }
  } catch (e) { console.log('  Ähnliche übersprungen:', e.name); }
  if (punkte.size) stand.aehnlich = { zu: top.join('|'), t: jetzt, liste: [...punkte.values()].sort((a, b) => b.p - a.p).slice(0, 9).map(({ name, wie }) => ({ name, wie })) };
}

export async function lauf({ ordner, geheim, clientId, lastfm, kontakt, jetzt = Math.floor(Date.now() / 1000) }) {
  const ablage = new Ablage(ordner, tresor(geheim)); let pannen = 0; const ids = ablage.personen();
  if (!ids.length) console.log('Noch niemand verbunden.');
  for (const [i, id] of ids.entries()) {
    let z, k, stand;
    try { z = ablage.zugang(id); k = Buffer.from(z.schluessel, 'base64url'); stand = ablage.lies(id, k, 'stand.bin', { v: 1, monate: [], bilder: {} }); } catch { console.log(`Person ${i + 1}: Daten nicht lesbar. Wurde das Secret TRESOR geändert?`); pannen++; continue; }
    Object.assign(stand, { name: z.name, verbunden: z.verbunden }); stand.spotify ||= {};
    try {
      const token = await erneuern(ablage, id, z, clientId), r = await hol('https://api.spotify.com/v1/me/player/recently-played?limit=50', { headers: { authorization: `Bearer ${token}` } });
      if (!r.ok) { const e = new Error(`Spotify antwortet mit ${r.status}`); e.gesperrt = r.status === 403; throw e; }
      const neu = einsortieren(ablage, id, k, stand, (await r.json()).items || []); stand.zuletzt = jetzt; stand.problem = null;
      console.log(`Person ${i + 1}: ${neu} neue Plays`); // keine Namen: das Protokoll ist öffentlich
      await ranglisten(stand, jetzt, token);
      if (stand.monate.length || stand.rang) { const { liste, bekannt } = spitze(ablage, id, k, stand, jetzt); await fotos(stand, liste, jetzt, token); await cover(ablage, id, k, stand, liste, jetzt, kontakt); await aehnliche(stand, liste, bekannt, jetzt, lastfm); }
    } catch (e) { stand.problem = e.abgelaufen ? 'neu anmelden' : e.gesperrt ? 'nicht freigeschaltet' : 'gestört'; console.log(`Person ${i + 1}: ${e.message}`); if (!e.abgelaufen) pannen++; }
    ablage.schreib(id, k, 'stand.bin', stand);
  }
  return pannen;
}

export async function verbinden({ ordner, geheim, code, jetzt = Math.floor(Date.now() / 1000) }) {
  const t = tresor(geheim), c = codeLesen(t, code), ablage = new Ablage(ordner, t), k = Buffer.from(c.k || '', 'base64url');
  if (!c.r || k.length !== 32) throw new Error('Im Verbindungscode fehlt etwas. Melde dich in der App neu an.');
  const id = kennung(k), da = ablage.personen(); if (!da.includes(id) && da.length >= MAX_PERSONEN) throw new Error('Es sind schon fünf Personen verbunden. Mehr erlaubt Spotify nicht.');
  ablage.zugangSpeichern(id, { refresh: c.r, schluessel: c.k, name: String(c.n || '').slice(0, 40), verbunden: jetzt }); return id;
}
export function entfernen({ ordner, geheim, name }) {
  const ablage = new Ablage(ordner, tresor(geheim)), id = ablage.personen().find((i) => ablage.zugang(i).name.toLowerCase() === name.trim().toLowerCase());
  if (!id) throw new Error('Unter diesem Namen ist niemand verbunden.'); ablage.weg(id);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const e = process.env, o = { ordner: e.DATEN || 'daten', geheim: e.TRESOR, clientId: e.SPOTIFY_CLIENT_ID, lastfm: e.LASTFM_KEY, kontakt: e.KONTAKT || 'https://github.com', code: e.CODE || '', name: e.NAME || '' };
  try {
    const was = process.argv[2];
    if (was === 'verbinden') { await verbinden(o); console.log('Verbunden.'); } else if (was === 'entfernen') { entfernen(o); console.log('Entfernt.'); }
    else if (was === 'konfig') { const bereit = o.geheim && o.clientId; process.stdout.write(JSON.stringify(bereit ? { clientId: o.clientId, pub: tresor(o.geheim).oeffentlich, repo: e.GITHUB_REPOSITORY } : { repo: e.GITHUB_REPOSITORY })); }
    else { if (!o.clientId) throw new Error('Die Variable SPOTIFY_CLIENT_ID fehlt.'); if (await lauf(o)) process.exitCode = 1; }
  } catch (f) { console.error(`::error::${f.message}`); process.exitCode = 1; }
}
