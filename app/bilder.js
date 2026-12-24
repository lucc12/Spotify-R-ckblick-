// Sucht zu einem Künstler ein Bild, das graviert werden darf. Läuft im Tracker und direkt in der App.
// Reihenfolge: gehörtes Album, gehörter Song, andere Veröffentlichung (Cover Art Archive), zuletzt ein freies Foto (Wikimedia Commons).
export const gleich = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, '');
const kurz = (s) => s.replace(/\s*[([].*$/, '').replace(/\s+-\s+.*$/, '').trim() || s, esc = (s) => s.replace(/(["\\])/g, '\\$1');

export async function bildSuchen({ name, alben = [], lieder = [] }, { hol = fetch, kopf = {}, pause = () => new Promise((r) => setTimeout(r, 1100)) } = {}) {
  let kuenstler = null; const probiert = new Set();
  const json = async (url, opt = {}) => { const r = await hol(url, opt); if (!r.ok) { if (r.status === 404) return null; throw new Error('Bildsuche: ' + r.status); } return r.json(); };
  const mb = async (pfad, q) => { await pause(); return (await json(`https://musicbrainz.org/ws/2/${pfad}?` + new URLSearchParams({ ...q, fmt: 'json' }), { headers: { accept: 'application/json', ...kopf } })) || {}; };
  const passt = (credit) => { const a = credit?.find((c) => gleich(c.name) === gleich(name) || gleich(c.artist?.name || '') === gleich(name)); if (a?.artist?.id) kuenstler ??= a.artist.id; return !!a; };
  const cover = async (id) => { if (!id || probiert.has(id)) return null; probiert.add(id); const r = await hol(`https://coverartarchive.org/release-group/${id}/front-500`, { headers: kopf }); if (!r.ok) { if (r.status === 404) return null; throw new Error('Cover: ' + r.status); } return { daten: await r.arrayBuffer(), quelle: { art: 'cover', seite: `https://musicbrainz.org/release-group/${id}` } }; };

  for (const album of alben.filter(Boolean).slice(0, 2)) {
    const d = await mb('release-group', { query: `releasegroup:"${esc(kurz(album))}" AND artist:"${esc(name)}"`, limit: '8' });
    for (const g of (d['release-groups'] || []).filter((g) => gleich(kurz(g.title)) === gleich(kurz(album)) && passt(g['artist-credit'])).slice(0, 2)) { const c = await cover(g.id); if (c) return c; }
  }
  for (const lied of lieder.filter(Boolean).slice(0, 2)) {
    const d = await mb('recording', { query: `recording:"${esc(kurz(lied))}" AND artist:"${esc(name)}"`, limit: '10' }), ids = [];
    for (const r of d.recordings || []) if (gleich(kurz(r.title)) === gleich(kurz(lied)) && passt(r['artist-credit'])) for (const v of r.releases || []) { const g = v['release-group']; if (g && !(g['secondary-types'] || []).length && (!v['artist-credit'] || passt(v['artist-credit']))) ids.push(g.id); }
    for (const id of [...new Set(ids)].slice(0, 3)) { const c = await cover(id); if (c) return c; }
  }
  if (!kuenstler) return null; // lieber kein Bild als das eines Namensvetters
  const alle = ((await mb('release-group', { artist: kuenstler, limit: '50' }))['release-groups'] || []).filter((g) => !(g['secondary-types'] || []).length).sort((a, b) => (b['primary-type'] === 'Album') - (a['primary-type'] === 'Album') || (b['first-release-date'] || '').localeCompare(a['first-release-date'] || ''));
  for (const g of alle.slice(0, 5)) { const c = await cover(g.id); if (c) return c; }

  const q = ((await mb('artist/' + kuenstler, { inc: 'url-rels' })).relations || []).find((r) => r.type === 'wikidata')?.url?.resource?.split('/').pop(); if (!q) return null;
  const datei = (await json('https://www.wikidata.org/w/api.php?' + new URLSearchParams({ action: 'wbgetclaims', entity: q, property: 'P18', format: 'json', origin: '*' }), { headers: kopf }))?.claims?.P18?.[0]?.mainsnak?.datavalue?.value; if (!datei) return null;
  const info = Object.values((await json('https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({ action: 'query', titles: 'File:' + datei, prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '1000', format: 'json', origin: '*' }), { headers: kopf }))?.query?.pages || {})[0]?.imageinfo?.[0]; if (!info?.thumburl) return null;
  const m = info.extmetadata || {}, lizenz = m.LicenseShortName?.value || ''; if (!lizenz || /(^|-)(nd|nc)\b/i.test(lizenz)) return null; // ohne Bearbeitungsrecht nicht gravieren
  const r = await hol(info.thumburl, { headers: kopf }); if (!r.ok) return null;
  return { daten: await r.arrayBuffer(), quelle: { art: 'foto', von: (m.Artist?.value || 'unbekannt').replace(/<[^>]*>/g, '').replace(/&[a-z#0-9]+;/gi, ' ').trim().slice(0, 60), lizenz, seite: info.descriptionurl } };
}
