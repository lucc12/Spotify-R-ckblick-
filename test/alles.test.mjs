import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deflateRawSync } from 'node:zlib';
import { tresor, kennung } from '../tracker/krypto.mjs';
import { lauf, verbinden, entfernen, cover, Ablage } from '../tracker/tracker.mjs';

const speicher = new Map(); globalThis.localStorage = { getItem: (k) => speicher.get(k) ?? null, setItem: (k, v) => speicher.set(k, String(v)), removeItem: (k) => speicher.delete(k) };
const V = await import('../app/verbindung.js'), S = await import('../app/statistik.js');
const GEHEIM = 'ein-langes-geheimnis-nur-fuer-den-test', K = Buffer.alloc(32, 7).toString('base64url');
cover.pause = 0;
const song = (id, titel, von, album, sek, t) => ({ played_at: t, track: { id, name: titel, artists: von.map((name) => ({ name })), album: { name: album }, duration_ms: sek * 1000 } });
const A = 'A'.repeat(22), B = 'B'.repeat(22), PNG = Buffer.from('nur-ein-testbild');

// Nachgestelltes Spotify, MusicBrainz, Cover-Archiv und Last.fm
function welt({ items, abgelaufen = false, status = 200 }) {
  const w = { token: 'r1', aufrufe: [] };
  globalThis.fetch = async (url, opt = {}) => {
    url = String(url); w.aufrufe.push(url); const j = (o, s = 200) => new Response(JSON.stringify(o), { status: s });
    if (url.startsWith('https://accounts.spotify.com')) { const r = opt.body.get('refresh_token'); if (abgelaufen || r !== w.token) return j({ error: 'invalid_grant' }, 400); w.token = 'r' + (Number(r.slice(1)) + 1); return j({ access_token: 'zugriff', refresh_token: w.token }); }
    if (url.includes('recently-played')) return j({ items }, status);
    if (url.startsWith('https://api.spotify.com/v1/artists/')) return j({ images: [{ url: 'https://i.scdn.co/image/gross', width: 640 }, { url: 'https://i.scdn.co/image/klein', width: 160 }] });
    if (url.includes('/v1/me/top/')) return w.top ? j({ items: url.includes('/artists') ? [{ name: 'Kalt', id: 'kid' }, { name: 'Mira', id: 'mid' }] : [{ name: 'Laut', id: B, artists: [{ name: 'Kalt', id: 'kid' }], album: { name: 'Einzeln' } }] }) : j({}, 403);
    if (url.startsWith('https://musicbrainz.org')) { const u = new URL(url), qs = u.searchParams.get('query') || '', mira = [{ name: 'Mira', artist: { id: 'mira', name: 'Mira' } }], kalt = [{ name: 'Kalt', artist: { id: 'kalt', name: 'Kalt' } }];
      if (u.pathname.endsWith('/release-group')) return j({ 'release-groups': qs.includes('Nacht') ? [{ id: 'falsch', title: 'Nachts', 'artist-credit': mira }, { id: 'gut', title: 'Nacht', 'artist-credit': mira }] : [] });
      if (u.pathname.endsWith('/recording')) return j({ recordings: qs.includes('Laut') && qs.includes('Kalt') ? [{ title: 'Laut', 'artist-credit': [{ name: 'Namensvetter', artist: { id: 'x', name: 'Namensvetter' } }], releases: [{ 'release-group': { id: 'falsch' } }] }, { title: 'Laut', 'artist-credit': kalt, releases: [{ 'release-group': { id: 'leer' } }] }] : [] });
      return j({ relations: [{ type: 'wikidata', url: { resource: 'https://www.wikidata.org/wiki/Q1' } }] }); }
    if (url.startsWith('https://www.wikidata.org')) return j({ claims: { P18: [{ mainsnak: { datavalue: { value: 'Kalt.jpg' } } }] } });
    if (url.startsWith('https://commons.wikimedia.org')) return j({ query: { pages: { 1: { imageinfo: [{ thumburl: 'https://upload.wikimedia.org/k.jpg', descriptionurl: 'https://commons.wikimedia.org/wiki/File:Kalt.jpg', extmetadata: { LicenseShortName: { value: w.lizenz || 'CC BY-SA 4.0' }, Artist: { value: '<a href="x">Ina Foto</a>' } } }] } } } });
    if (url.startsWith('https://upload.wikimedia.org')) return new Response(PNG);
    if (url.startsWith('https://coverartarchive.org')) { assert.match(url, /\/(gut|leer)\//); return url.includes('/gut/') ? new Response(PNG) : new Response('', { status: 404 }); }
    if (url.startsWith('https://ws.audioscrobbler.com')) return j({ similarartists: { artist: [{ name: 'Kalt', match: '1' }, { name: 'Neu Hier', match: '0.8' }] } });
    throw new Error('unerwartet: ' + url);
  };
  return w;
}
const neu = () => ({ ordner: mkdtempSync(join(tmpdir(), 'karten-')), geheim: GEHEIM, clientId: 'c', lastfm: 'l', kontakt: 'test' });
const code = (n = 'Lea', k = K) => V.verpacken(tresor(GEHEIM).oeffentlich, { r: 'r1', k, n });

test('Ganzer Weg: Code aus der App, Tracker, zurück in die App', async () => {
  const o = neu(); await verbinden({ ...o, code: await code() });
  const items = [song(B, 'Laut', ['Kalt', 'Mira'], 'Einzeln', 120, '2026-12-01T00:10:00.123Z'), song(A, 'Leise', ['Mira'], 'Nacht (Deluxe)', 200, '2026-11-30T23:58:00.000Z')], w = welt({ items });
  assert.equal(await lauf({ ...o, jetzt: 1000 }), 0); assert.equal(await lauf({ ...o, jetzt: 5000 }), 0);
  assert.equal(w.token, 'r3'); const id = kennung(Buffer.from(K, 'base64url')); assert.equal(new Ablage(o.ordner, tresor(GEHEIM)).zugang(id).refresh, 'r3');
  assert.equal(w.aufrufe.filter((u) => u.includes('ws.audio')).length, 2, 'Ähnliche nicht bei jedem Lauf neu holen');
  for (const f of readdirSync(join(o.ordner, id))) assert.ok(!readFileSync(join(o.ordner, id, f)).includes('Mira'), f + ' muss verschlüsselt sein');
  speicher.set('karten-schluessel', K); globalThis.fetch = async (u) => { const p = join(o.ordner, String(u).replace('https://daten/', '')); return existsSync(p) ? new Response(readFileSync(p)) : new Response('', { status: 404 }); };
  globalThis.createImageBitmap = async (b) => Buffer.from(await b.arrayBuffer()); const d = await V.laden({ daten: 'https://daten' });
  assert.deepEqual(d.plays.map((p) => [p.titel, p.von, p.sek]), [['Leise', ['Mira'], 200], ['Laut', ['Kalt', 'Mira'], 120]]); assert.equal(d.stand.name, 'Lea'); assert.deepEqual(d.stand.aehnlich.liste.map((x) => x.name), ['Neu Hier']);
});
test('Bilder: Album, sonst freies Foto mit Nachweis, Namensvetter nie', async () => {
  const o = neu(); await verbinden({ ...o, code: await code() }); const s = song(B, 'Laut', ['Kalt'], 'Einzeln', 120, '2026-12-03T21:00:00Z'); s.track.artists[0].id = 'kid'; welt({ items: [song(A, 'Leise', ['Mira'], 'Nacht (Deluxe)', 200, '2026-12-03T20:00:00Z'), s, song('C'.repeat(22), 'Fremd', ['Unbekannt'], 'Nix', 100, '2026-12-03T22:00:00Z')] }); await lauf(o);
  globalThis.fetch = async (u) => { const p = join(o.ordner, String(u).replace('https://daten/', '')); return existsSync(p) ? new Response(readFileSync(p)) : new Response('', { status: 404 }); }; const d = await V.laden({ daten: 'https://daten' });
  assert.equal(d.stand.bilder.Mira.quelle.art, 'cover'); assert.deepEqual(d.stand.bilder.Kalt.quelle, { art: 'foto', von: 'Ina Foto', lizenz: 'CC BY-SA 4.0', seite: 'https://commons.wikimedia.org/wiki/File:Kalt.jpg' }); assert.equal(d.stand.bilder.Unbekannt.datei, null);
  assert.equal(d.stand.spotify.Kalt.bild, 'https://i.scdn.co/image/klein'); const b = await d.bilder(['Mira', 'Kalt', 'Unbekannt']); assert.deepEqual(b.map((x) => x[0]), ['Mira', 'Kalt']); assert.ok(b[0][1].equals(PNG));
});
test('Fotos ohne Bearbeitungsrecht bleiben draußen', async () => { const w = welt({ items: [] }); w.lizenz = 'CC BY-ND 4.0'; const { bildSuchen } = await import('../app/bilder.js'); assert.equal(await bildSuchen({ name: 'Kalt', lieder: ['Laut'] }, { hol: fetch, pause: async () => {} }), null); });
test('Jahr und Gesamt', () => { const l = []; for (let i = 0; i < 300; i++) l.push(p(+new Date(2025, 5, 1 + i, 20), 'a' + i % 7, ['x'])); const t = am(24, 12), g = S.rueckblick(l, S.zeitraum('alles', t, l[0].t)); assert.equal(g.plays, 300); assert.equal(g.faktor, 10); assert.equal(g.neu, 0); assert.equal(g.karten[0].wo, 'insgesamt'); assert.equal(S.zeitraeume('jahr', l, t).length, 2); assert.equal(S.rueckblick(l, S.zeitraum('jahr', +new Date(2025, 7, 1))).plays, 214); });
test('Abgelaufene Anmeldung und fehlende Freischaltung stehen im Stand', async () => {
  const o = neu(), id = kennung(Buffer.from(K, 'base64url')), k = Buffer.from(K, 'base64url'); await verbinden({ ...o, code: await code() });
  welt({ items: [], abgelaufen: true }); assert.equal(await lauf(o), 0); assert.equal(new Ablage(o.ordner, tresor(GEHEIM)).lies(id, k, 'stand.bin').problem, 'neu anmelden');
  welt({ items: [], status: 403 }); assert.equal(await lauf(o), 1); assert.equal(new Ablage(o.ordner, tresor(GEHEIM)).lies(id, k, 'stand.bin').problem, 'nicht freigeschaltet');
});
test('Höchstens fünf Personen, falsche Codes, Entfernen', async () => {
  const o = neu(), k = (i) => Buffer.alloc(32, i).toString('base64url'); for (let i = 1; i <= 5; i++) await verbinden({ ...o, code: await code('P' + i, k(i)) });
  await assert.rejects(async () => verbinden({ ...o, code: await code('P6', k(6)) }), /fünf/); await verbinden({ ...o, code: await code('P1', k(1)) });
  await assert.rejects(verbinden({ ...o, code: 'kaputt' }), /unvollständig/); await assert.rejects(async () => verbinden({ ...o, geheim: GEHEIM + 'x', code: await code() }), /passt nicht/);
  entfernen({ ...o, name: 'p2' }); assert.equal(new Ablage(o.ordner, tresor(GEHEIM)).personen().length, 4);
});

const am = (tag, h, m = 0, mo = 11) => +new Date(2026, mo, tag, h, m), p = (t, titel, von, sek = 180) => ({ t, titel, von, sek, genau: true, id: null, album: '' });
test('Rückblick: Plätze, Neuentdeckung, Dauerbrenner, Minuten', () => {
  const l = [p(am(2, 9, 0, 10), 'Alt', ['Xa'])]; for (let d = 1; d <= 12; d++) l.push(p(am(d, 23), 'Dauer', ['Mira'])); for (let i = 0; i < 3; i++) l.push(p(am(20, 12, i * 5), 'Frisch', ['Xa', 'Neu']));
  const z = S.zeitraum('monat', am(24, 12)), r = S.rueckblick(S.vorbereiten(l), z); assert.equal(z.name, 'Dezember'); assert.equal(r.plays, 15); assert.equal(r.minuten, 45); assert.equal(r.minutenVorher, 3);
  const [a, b, c] = r.karten; assert.equal(a.name, 'Mira'); assert.deepEqual(a.werte.map((w) => w[0]), ['12', '1', '23 Uhr']); assert.equal(a.titel, 'Neuentdeckung'); assert.equal(a.rueck[1][0], '12 Tage'); assert.equal(b.name, 'Neu'); assert.equal(c.werte[1][1], 'Platz, zuvor 1');
  assert.ok(r.songs.find((s) => s.titel === 'Dauer').dauer); assert.ok(r.songs.find((s) => s.titel === 'Frisch').neu); assert.equal(r.neu, 2);
});
test('Woche 53 und Jahreswechsel', () => { assert.equal(S.zeitraum('woche', +new Date(2027, 0, 2)).lang, 'Woche 53, 2026'); assert.equal(S.zeitraum('woche', +new Date(2026, 11, 24)).name, 'Woche 52'); });
test('Abgebrochene Songs zählen nur bis zum nächsten', () => assert.deepEqual(S.vorbereiten([{ t: 0, titel: 'a', von: ['x'], sek: 200 }, { t: 60000, titel: 'b', von: ['x'], sek: 200 }]).map((x) => x.sek), [200, 60]));
test('Tagesziel und Serie', () => { const l = [22, 23].map((d) => p(am(d, 10), 'a', ['x'], 3600)).concat(p(am(24, 9), 'b', ['x'], 600)), h = S.heute(l, 60, am(24, 12)); assert.equal(h.serie, 2); assert.equal(h.minuten, 10); assert.equal(h.diff, 120); assert.deepEqual(h.woche[4], ['Fr', null, 0]); });
test('Seltene Karten', () => { const l = []; for (let i = 0; i < 5; i++) l.push(p(am(10, 2, i * 4), 'n' + i, ['x'])); const s = S.seltene(l, S.zeitraum('monat', am(24, 12))); assert.deepEqual(s.map((x) => x.geschafft), [true, false, false, false]); });
test('Leerer Zeitraum macht nichts kaputt', () => { const r = S.rueckblick([], S.zeitraum('woche')); assert.equal(r.karten.length, 0); assert.equal(S.zeitraeume('monat', []).length, 1); S.heute([], 60); });
test('Datenexport: beide Formate, ZIP, doppelte Zeit', async () => {
  const x = V.exportUmwandeln([{ endTime: '2026-03-01 12:34', artistName: 'Mira', trackName: 'Leise', msPlayed: 200000 }, { endTime: '2026-03-01 12:35', artistName: 'Mira', trackName: 'Kurz', msPlayed: 9000 }, { ts: '2024-01-01T10:00:00Z', ms_played: 90000, master_metadata_track_name: 'Laut', master_metadata_album_artist_name: 'Kalt', spotify_track_uri: 'spotify:track:' + A }, { ts: '2024-01-01T10:00:00Z', ms_played: 90000, master_metadata_track_name: null }]);
  assert.deepEqual(x.map((y) => [y.titel, y.sek, y.id]), [['Leise', 200, null], ['Laut', 90, A]]); assert.equal(x[0].t, Date.UTC(2026, 2, 1, 12, 34)); assert.equal(V.zusammen([{ t: Date.UTC(2025, 0, 1) }], x).length, 2);
  const inhalt = Buffer.from('[1,2]'), klein = deflateRawSync(inhalt), n = Buffer.from('MyData/StreamingHistory_music_0.json'), lok = Buffer.alloc(30), zen = Buffer.alloc(46), end = Buffer.alloc(22);
  lok.writeUInt32LE(0x04034b50); lok.writeUInt16LE(8, 8); lok.writeUInt16LE(n.length, 26); zen.writeUInt32LE(0x02014b50); zen.writeUInt16LE(8, 10); zen.writeUInt32LE(klein.length, 20); zen.writeUInt32LE(5, 24); zen.writeUInt16LE(n.length, 28); end.writeUInt32LE(0x06054b50); end.writeUInt16LE(1, 10); end.writeUInt32LE(30 + n.length + klein.length, 16);
  const [f] = await V.zipDateien(new Blob([lok, n, klein, zen, n, end])); assert.equal(f.name, n.toString()); assert.equal(await f.text(), '[1,2]');
});
test('Geräte-Link', () => { assert.ok(V.schluesselSetzen('https://a.b/c/#geraet=' + K)); assert.ok(!V.schluesselSetzen('quatsch')); });
test('Ranglisten von Spotify, auch ohne einen einzigen Play', async () => {
  const o = neu(), id = kennung(Buffer.from(K, 'base64url')), k = Buffer.from(K, 'base64url'), st = () => new Ablage(o.ordner, tresor(GEHEIM)).lies(id, k, 'stand.bin'); await verbinden({ ...o, code: await code() });
  const w = welt({ items: [] }); await lauf({ ...o, jetzt: 1000 }); assert.equal(st().rangFehlt, true); assert.equal(st().rang, undefined);
  w.top = true; await lauf({ ...o, jetzt: 2000 }); const s = st(); assert.equal(s.rangFehlt, false); assert.deepEqual(s.rang.lang.kuenstler, ['Kalt', 'Mira']); assert.ok(s.bilder.Kalt.datei);
  const r = S.rangRueckblick(s.rang.lang, S.rangZeitraum('lang')); assert.equal(r.karten[0].werte[2][0], 'Nr. 1'); assert.equal(r.karten[1].songs[0], 'Kein Song in deinen Top 50'); assert.equal(r.top[0].plays, null);
});
test('Alter Verlauf: packen, hochladen, auf jedem Gerät da, ohne Doppelte', async () => {
  const o = neu(), id = kennung(Buffer.from(K, 'base64url')); await verbinden({ ...o, code: await code() }); welt({ items: [song(A, 'Leise', ['Mira'], 'Nacht', 200, '2026-12-03T20:00:00Z')] }); await lauf(o); speicher.set('karten-schluessel', K); assert.equal(await V.kennung(), id);
  const konto = V.exportUmwandeln([{ endTime: '2025-03-01 12:34', artistName: 'Mira', trackName: 'Früher', msPlayed: 200000 }]), lang = V.exportUmwandeln([{ ts: '2025-03-01T12:34:20Z', ms_played: 200000, master_metadata_track_name: 'Früher', master_metadata_album_artist_name: 'Mira', spotify_track_uri: 'spotify:track:' + B }, { ts: '2017-05-01T10:00:00Z', ms_played: 100000, master_metadata_track_name: 'Erster', master_metadata_album_artist_name: 'Ur' }]), alle = V.vereinen(konto, lang); assert.equal(alle.length, 2);
  (await import('node:fs')).writeFileSync(join(o.ordner, id, 'alt.bin'), Buffer.from(await (await V.altPacken(alle)).arrayBuffer())); await lauf(o); assert.ok(new Ablage(o.ordner, tresor(GEHEIM)).lies(id, Buffer.from(K, 'base64url'), 'stand.bin').bilder.Ur, 'auch für alte Künstler werden Bilder gesucht');
  globalThis.fetch = async (u) => { const p = join(o.ordner, String(u).replace('https://daten/', '')); return existsSync(p) ? new Response(readFileSync(p)) : new Response('', { status: 404 }); }; const d = await V.laden({ daten: 'https://daten' }), l = V.zusammen(d.plays, d.alt); assert.deepEqual(l.map((x) => x.titel), ['Erster', 'Früher', 'Leise']); assert.equal(l[1].sek, 200);
});
test('Beim Neuanmelden bleibt der Code stehen, bis er im Tracker ist', async () => {
  const o = neu(); await verbinden({ ...o, code: await code(), jetzt: 1000 }); welt({ items: [] }); await lauf(o); const daten = async (u) => { const p = join(o.ordner, String(u).replace('https://daten/', '')); return existsSync(p) ? new Response(readFileSync(p)) : new Response('', { status: 404 }); };
  speicher.set('karten-code', 'neu'); speicher.set('karten-codealt', '1000'); globalThis.fetch = daten; await V.laden({ daten: 'https://daten' }); assert.equal(V.offenerCode(), 'neu');
  await verbinden({ ...o, code: await code(), jetzt: 1005 }); welt({ items: [] }); await lauf(o); globalThis.fetch = daten; await V.laden({ daten: 'https://daten' }); assert.equal(V.offenerCode(), null);
});
