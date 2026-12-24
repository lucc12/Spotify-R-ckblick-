// Läuft stündlich: holt für jede Person die letzten Plays und legt sie verschlüsselt ab.
import { mkdirSync, readFileSync, writeFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { tresor, zu, auf, codeLesen, kennung } from './krypto.mjs';

const MAX_PERSONEN = 5; // Grenze von Spotify für private Apps
const TAG = 86400;
const schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
const gleich = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '');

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
    const t = Math.floor(Date.parse(played_at) / 1000), m = played_at.slice(0, 7), lied = track.id || track.uri || `${track.name}|${track.artists[0].name}`;
    if (!monate.has(m)) monate.set(m, ablage.lies(id, k, m + '.bin', { lieder: {}, plays: [] }));
    const d = monate.get(m); if (d.plays.some((p) => p[0] === t)) continue;
    d.lieder[lied] = [track.name, track.artists.map((a) => a.name), track.album?.name || '', Math.round((track.duration_ms || 0) / 1000)];
    d.plays.push([t, lied]); d.neu = true; neu++;
  }
  for (const [m, d] of monate) if (d.neu) { delete d.neu; d.plays.sort((a, b) => a[0] - b[0]); ablage.schreib(id, k, m + '.bin', d); if (!stand.monate.includes(m)) stand.monate.push(m); }
  stand.monate.sort(); return neu;
}

function spitze(ablage, id, k, stand) {
  const zahl = new Map(), alben = new Map(), bekannt = new Set();
  for (const m of stand.monate) for (const l of Object.values(ablage.lies(id, k, m + '.bin').lieder)) l[1].forEach((a) => bekannt.add(gleich(a)));
  const d = ablage.lies(id, k, stand.monate.at(-1) + '.bin', { lieder: {}, plays: [] });
  for (const [, l] of d.plays) { const [, von, album] = d.lieder[l]; for (const a of von) zahl.set(a, (zahl.get(a) || 0) + 1); if (album) { const s = alben.get(von[0]) || alben.set(von[0], new Map()).get(von[0]); s.set(album, (s.get(album) || 0) + 1); } }
  const liste = [...zahl].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([name]) => ({ name, album: [...(alben.get(name) || [])].sort((a, b) => b[1] - a[1])[0]?.[0] }));
  return { liste, bekannt };
}

// Cover kommen aus dem Cover Art Archive, nicht von Spotify: Spotify verbietet das Bearbeiten.
export async function cover(ablage, id, k, stand, liste, jetzt, kontakt) {
  const kopf = { 'user-agent': `Kartenapp/1.0 (${kontakt})`, accept: 'application/json' }; let anfragen = 0;
  for (const { name, album } of liste) {
    const alt = stand.bilder[name]; if (!album || anfragen >= 6 || (alt && alt.album === album && (alt.datei || jetzt - alt.t < 30 * TAG))) continue;
    anfragen++; await schlaf(1100 * (cover.pause ?? 1));
    try {
      const kurz = album.replace(/\s*[([].*$/, '').replace(/ - (Single|EP)$/i, '') || album, esc = (s) => s.replace(/(["\\])/g, '\\$1');
      const r = await hol('https://musicbrainz.org/ws/2/release-group?' + new URLSearchParams({ query: `releasegroup:"${esc(kurz)}" AND artist:"${esc(name)}"`, fmt: 'json', limit: '5' }), { headers: kopf }); if (!r.ok) continue;
      const fund = ((await r.json())['release-groups'] || []).find((g) => gleich(g.title) === gleich(kurz) && g['artist-credit']?.some((a) => gleich(a.name) === gleich(name)));
      let datei = null;
      if (fund) { const b = await hol(`https://coverartarchive.org/release-group/${fund.id}/front-500`, { headers: { 'user-agent': kopf['user-agent'] } }); if (b.ok) { const roh = Buffer.from(await b.arrayBuffer()); if (roh.length < 1.5e6) { datei = 'bild-' + createHash('sha256').update(name).digest('hex').slice(0, 12) + '.bin'; ablage.schreib(id, k, datei, roh); } } else if (b.status !== 404) continue; }
      stand.bilder[name] = { album, datei, t: jetzt };
    } catch (e) { console.log('  Cover übersprungen:', e.name); }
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
    Object.assign(stand, { name: z.name, verbunden: z.verbunden });
    try {
      const token = await erneuern(ablage, id, z, clientId), r = await hol('https://api.spotify.com/v1/me/player/recently-played?limit=50', { headers: { authorization: `Bearer ${token}` } });
      if (!r.ok) { const e = new Error(`Spotify antwortet mit ${r.status}`); e.gesperrt = r.status === 403; throw e; }
      const neu = einsortieren(ablage, id, k, stand, (await r.json()).items || []); stand.zuletzt = jetzt; stand.problem = null;
      console.log(`Person ${i + 1}: ${neu} neue Plays`); // keine Namen: das Protokoll ist öffentlich
      if (stand.monate.length) { const { liste, bekannt } = spitze(ablage, id, k, stand); await cover(ablage, id, k, stand, liste, jetzt, kontakt); await aehnliche(stand, liste, bekannt, jetzt, lastfm); }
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
