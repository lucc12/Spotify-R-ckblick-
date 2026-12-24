// Anmeldung bei Spotify, Schlüssel dieses Geräts, Laden und Entschlüsseln des Hörverlaufs, Einlesen des Datenexports.
const b64 = (b) => btoa(Array.from(new Uint8Array(b), (x) => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const roh = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const zufall = (n) => crypto.getRandomValues(new Uint8Array(n)), text = (s) => new TextEncoder().encode(s);
const merk = { lies(k) { try { return localStorage.getItem('karten-' + k); } catch { return null; } }, setz(k, v) { try { v === null ? localStorage.removeItem('karten-' + k) : localStorage.setItem('karten-' + k, v); return true; } catch { return false; } } };
export { merk };

export const rueckadresse = () => location.origin + location.pathname.replace(/index\.html$/, '');
export const neuesGeheimnis = () => b64(zufall(32));
export async function konfig() { try { const r = await fetch('konfig.json', { cache: 'no-store' }); return r.ok ? await r.json() : {}; } catch { return {}; } }

// ---------- Schlüssel ----------
export const schluessel = () => merk.lies('schluessel');
export const geraeteLink = () => `${rueckadresse()}#geraet=${schluessel()}`;
export function schluesselSetzen(eingabe) { const s = eingabe.trim().replace(/^.*#geraet=/, ''); if (!/^[\w-]{43}$/.test(s)) return false; return merk.setz('schluessel', s); }
export function ausAdresse() { const m = location.hash.match(/^#geraet=([\w-]{43})$/); if (!m) return false; history.replaceState(null, '', rueckadresse()); return schluesselSetzen(m[1]); }
export const abmelden = () => { for (const k of ['schluessel', 'login', 'code', 'codealt', 'verbunden']) merk.setz(k, null); };

// ---------- Anmeldung bei Spotify (PKCE, ohne eigenen Server) ----------
export async function anmelden(k, name) {
  const v = b64(zufall(48)), state = b64(zufall(12)); merk.setz('login', JSON.stringify({ v, state, name: name.trim() }));
  location.href = 'https://accounts.spotify.com/authorize?' + new URLSearchParams({ client_id: k.clientId, response_type: 'code', redirect_uri: rueckadresse(), scope: 'user-read-recently-played user-top-read', state, code_challenge_method: 'S256', code_challenge: b64(await crypto.subtle.digest('SHA-256', text(v))) });
}
// Kommt man von Spotify zurück, entsteht hier der Verbindungscode. Nur der Tracker kann ihn lesen.
export async function rueckkehr(k) {
  const q = new URLSearchParams(location.search); if (!q.has('state')) return null; history.replaceState(null, '', rueckadresse());
  const l = JSON.parse(merk.lies('login') || 'null'); merk.setz('login', null);
  if (q.get('error')) throw new Error('Die Anmeldung wurde abgebrochen.'); if (!l || l.state !== q.get('state')) throw new Error('Die Anmeldung ist abgelaufen. Starte sie noch einmal.');
  const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: rueckadresse(), client_id: k.clientId, code_verifier: l.v }) }), j = await r.json().catch(() => ({}));
  if (!j.refresh_token) throw new Error('Spotify hat die Anmeldung nicht angenommen. Prüf in deiner Spotify-App die Redirect URI und versuch es noch einmal.');
  if (!schluessel()) merk.setz('schluessel', b64(zufall(32)));
  const code = await verpacken(k.pub, { r: j.refresh_token, k: schluessel(), n: l.name }); merk.setz('code', code); merk.setz('codealt', merk.lies('verbunden') || ''); return code;
}
export async function verpacken(pub, inhalt) {
  const p = { name: 'ECDH', namedCurve: 'P-256' }, eigen = await crypto.subtle.generateKey(p, false, ['deriveBits']), fremd = await crypto.subtle.importKey('raw', roh(pub), p, false, []);
  const hk = await crypto.subtle.importKey('raw', await crypto.subtle.deriveBits({ name: 'ECDH', public: fremd }, eigen.privateKey, 256), 'HKDF', false, ['deriveKey']);
  const aes = await crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(0), info: text('verbinden') }, hk, { name: 'AES-GCM', length: 256 }, false, ['encrypt']), iv = zufall(12);
  const teile = [await crypto.subtle.exportKey('raw', eigen.publicKey), iv, await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, text(JSON.stringify(inhalt)))]; return b64(await new Blob(teile).arrayBuffer());
}
export const offenerCode = () => merk.lies('code');

// ---------- Hörverlauf laden ----------
export async function laden(k) {
  const s = roh(schluessel()), id = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', s)), (x) => x.toString(16).padStart(2, '0')).join('').slice(0, 24), aes = await crypto.subtle.importKey('raw', s, 'AES-GCM', false, ['decrypt']);
  const basis = `${k.daten || `https://raw.githubusercontent.com/${k.repo}/daten`}/${id}/`;
  const hol = async (d) => { const r = await fetch(basis + d, { cache: 'no-cache' }); if (r.status === 404) return null; if (!r.ok) throw new Error('GitHub antwortet gerade nicht. Versuch es gleich noch einmal.'); const b = new Uint8Array(await r.arrayBuffer()); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, aes, b.subarray(12)); };
  const json = async (d) => { const b = await hol(d); return b && JSON.parse(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); };
  const stand = await json('stand.bin'); if (!stand) return null; if (String(stand.verbunden) !== (merk.lies('codealt') ?? '')) merk.setz('code', null); merk.setz('verbunden', String(stand.verbunden)); // neue Verbindung heißt: Code ist angekommen
  const alt = await json('alt.bin').catch(() => null);
  const plays = (await Promise.all(stand.monate.map((m) => json(m + '.bin')))).filter(Boolean).flatMap((d) => d.plays.map(([t, l]) => { const [titel, von, album, sek] = d.lieder[l]; return { t: t * 1000, id: /^\w{22}$/.test(l) ? l : null, titel, von, album, sek }; }));
  // Was schon auf dem Gerät liegt, wird nicht noch einmal geladen
  const bilder = (namen) => Promise.all(namen.filter((n) => stand.bilder[n]?.datei).map(async (n) => { try { const daten = await hol(stand.bilder[n].datei); if (!daten) return null; const e = { t: Date.now(), daten, quelle: stand.bilder[n].quelle }; await bildMerken(n, e); return [n, await createImageBitmap(new Blob([daten])), e.quelle]; } catch { return null; } })).then((l) => l.filter(Boolean));
  return { stand, plays, bilder, alt: alt ? alt.plays.map(([t, l, sek]) => { const [titel, von, album] = alt.lieder[l]; return { t: t * 1000, id: /^\w{22}$/.test(l) ? l : null, titel, von, album, sek, genau: true }; }) : [] };
}
// Eingelesener Verlauf als verschlüsselte Datei, damit alle Geräte ihn bekommen
export async function altPacken(liste) {
  const lieder = {}, nr = new Map(), plays = liste.map((p) => { const k = p.id || `${p.titel}|${p.von[0]}`; if (!nr.has(k)) { nr.set(k, 1); lieder[k] = [p.titel, p.von, p.album, p.sek]; } return [Math.floor(p.t / 1000), k, p.sek]; });
  const zip = await new Response(new Blob([JSON.stringify({ lieder, plays })]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(), s = roh(schluessel()), iv = zufall(12), aes = await crypto.subtle.importKey('raw', s, 'AES-GCM', false, ['encrypt']);
  return new Blob([iv, await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, zip)], { type: 'application/octet-stream' });
}
export const kennung = async () => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', roh(schluessel()))), (x) => x.toString(16).padStart(2, '0')).join('').slice(0, 24);
export const vereinen = (a, b) => [...new Map(a.concat(b).map((p) => [`${Math.floor(p.t / 6e4)}|${p.titel}`, p])).values()].sort((x, y) => x.t - y.t);

// ---------- Datenexport von Spotify, bleibt auf dem Gerät ----------
const db = () => new Promise((ok, nein) => { const r = indexedDB.open('karten', 1); r.onupgradeneeded = () => r.result.createObjectStore('export'); r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); });
const dbTu = async (art, f) => { const d = await db(); return new Promise((ok, nein) => { const t = d.transaction('export', art), r = f(t.objectStore('export')); t.oncomplete = () => ok(r.result); t.onerror = () => nein(t.error); }); };
export async function exportLesen() { try { return (await dbTu('readonly', (s) => s.get('plays'))) || []; } catch { return []; } }
export const exportWeg = () => dbTu('readwrite', (s) => s.clear()).catch(() => {});
export const bildLesen = (name) => dbTu('readonly', (s) => s.get('bild:' + name)).catch(() => undefined);
// Ein gespeichertes Bild wird nie durch „nichts gefunden“ ersetzt
export const bildMerken = async (name, b) => { if (!b.daten && (await bildLesen(name))?.daten) return; return dbTu('readwrite', (s) => s.put(b, 'bild:' + name)).catch(() => {}); };
// Alles mit einem Vorsatz auf einmal: gespeicherte Bilder (bild:) und eigene Fotos (foto:)
async function alleMit(vorsatz) { try { const b = IDBKeyRange.bound(vorsatz, vorsatz + '\uffff'), k = await dbTu('readonly', (s) => s.getAllKeys(b)), w = await dbTu('readonly', (s) => s.getAll(b)); return k.map((x, i) => [x.slice(vorsatz.length), w[i]]); } catch { return []; } }
export const bilderAlle = async () => (await alleMit('bild:')).filter(([, b]) => b?.daten);
export const fotosAlle = async () => new Map(await alleMit('foto:'));
export const fotoMerken = (name, url) => dbTu('readwrite', (s) => (url ? s.put(url, 'foto:' + name) : s.delete('foto:' + name))).catch(() => {});
export const behalten = () => { try { navigator.storage?.persist?.().catch(() => {}); } catch {} }; // bittet den Browser, nichts von selbst zu löschen

export function exportUmwandeln(liste) {
  const aus = [];
  for (const x of liste) {
    const ms = x.ms_played ?? x.msPlayed, titel = x.master_metadata_track_name ?? x.trackName, von = x.master_metadata_album_artist_name ?? x.artistName, t = Date.parse(x.ts ?? (x.endTime ? x.endTime.replace(' ', 'T') + ':00Z' : ''));
    if (!(ms >= 30000) || !titel || !von || Number.isNaN(t)) continue; // unter 30 Sekunden zählt Spotify auch nicht
    aus.push({ t, id: x.spotify_track_uri?.split(':')[2] || null, titel, von: [von], album: x.master_metadata_album_album_name || '', sek: Math.round(ms / 1000), genau: true });
  }
  return aus;
}
export async function zipDateien(blob) {
  const b = new Uint8Array(await blob.arrayBuffer()), v = new DataView(b.buffer), aus = []; let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('Diese ZIP-Datei ist beschädigt.');
  for (let i = 0, p = v.getUint32(e + 16, true), n = v.getUint16(e + 10, true); i < n; i++) {
    const art = v.getUint16(p + 10, true), gr = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), ab = v.getUint32(p + 42, true), name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl)); p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    const s = ab + 30 + v.getUint16(ab + 26, true) + v.getUint16(ab + 28, true), teil = new Blob([b.subarray(s, s + gr)]); aus.push({ name, text: () => (art ? new Response(teil.stream().pipeThrough(new DecompressionStream('deflate-raw'))) : new Response(teil)).text() });
  }
  return aus;
}
export async function exportEinlesen(dateien) {
  const teile = []; for (const f of dateien) teile.push(...(/\.zip$/i.test(f.name) ? await zipDateien(f) : [f]));
  const passend = teile.filter((f) => /(^|\/)(StreamingHistory|Streaming_History_Audio|endsong)[^/]*\.json$/i.test(f.name)); if (!passend.length) throw new Error('Darin ist kein Hörverlauf. Wähl die ZIP-Datei von Spotify oder die Dateien, die mit „StreamingHistory“ anfangen.');
  const neu = []; for (const f of passend) { let j; try { j = JSON.parse(await f.text()); } catch { throw new Error(`${f.name} lässt sich nicht lesen.`); } if (Array.isArray(j)) neu.push(...exportUmwandeln(j)); }
  const liste = vereinen(await exportLesen(), neu); await dbTu('readwrite', (s) => s.put(liste, 'plays')); return { anzahl: liste.length, ab: liste[0]?.t };
}
// Ab dem ersten Play des Trackers zählt nur noch der Tracker, sonst wäre alles doppelt
export const zusammen = (tracker, alt) => { const ab = tracker.reduce((a, p) => Math.min(a, p.t), Infinity); return alt.filter((p) => p.t < ab - 6e4).concat(tracker); };
