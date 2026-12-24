import { buehne, STUFEN } from './karten.js';
import { motiv, alsPfad } from './muster.js';
import { ausschnitt, fotoVon, eigenesFoto, fotoSetzen, fotoWeg, fotosLaden, coverSetzen } from './foto.js';
import { vorbereiten, zeitraum, zeitraeume, rueckblick, seltene, heute, zeit, dauer, rangZeitraum, rangRueckblick, RANG } from './statistik.js';
import { storyKuenstler, storySongs, storyKarte, filmKuenstler, filmSongs, filmKarte } from './story.js';
import { videoBauen } from './video.js';
import { spiel, wecken, ton_ } from './klang.js';
import { bildSuchen } from './bilder.js';
import * as V from './verbindung.js';
import * as BSP from './beispiel.js';
import { demoPlays } from './demo.js';

const $ = (id) => document.getElementById(id), el = (tag, attr = {}, ...kinder) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attr)) k === 'text' ? (e.textContent = v) : k.startsWith('on') ? e.addEventListener(k.slice(2), v) : v === false || v == null ? 0 : e.setAttribute(k, v === true ? '' : v); e.append(...kinder.filter(Boolean)); return e; };
const ab = (s) => STUFEN[s].ab === 1 ? 1 : STUFEN[s].ab * (rb?.faktor || 1), stufeVon = (p) => Object.keys(STUFEN).filter((s) => p >= ab(s)).pop() || 'Stahl', naechste = (p) => Object.keys(STUFEN).find((s) => p < ab(s)), zahl = (n) => n.toLocaleString('de-DE');
const VORSCHAU = BSP.VORSCHAU; // die Ausgabe zum Anschauen, ohne Anmeldung

let art = 'monat', z = zeitraum('monat'), rb = null, satz = [], B = null, bereich = 'karten', bild = null, konf = {}, q = { demo: true, plays: [], stand: null };

// ---------- Karten ----------
function zeigKarte(i) {
  const k = satz[i]; for (const id of ['oeffnen', 'drehen', 'foto', 'teilen']) $(id).disabled = !k; $('leer').hidden = !!k; $('fotoweg').hidden = !k || !eigenesFoto(k.name);
  if (!k) { $('wer').textContent = 'Noch keine Karten'; $('stand').textContent = $('fort').textContent = ''; $('fortb').style.width = 0; $('zurueck').disabled = $('weiter').disabled = true; return; }
  const n = naechste(k.plays), echt = stufeVon(k.plays), s = B ? B.stufe() : echt;
  $('wer').textContent = k.name; $('stand').textContent = `Karte ${i + 1} von ${satz.length}`;
  $('fort').textContent = s !== echt ? `Vorschau: So sieht deine Karte in ${s} aus.` : k.selten || k.rang ? k.zeile : n ? `${echt}karte mit ${zahl(k.plays)} ${k.plays === 1 ? 'Play' : 'Plays'} ${k.wo}, noch ${zahl(ab(n) - k.plays)} bis ${n}` : `Höchste Stufe mit ${zahl(k.plays)} Plays ${k.wo}`;
  $('fortb').style.width = (n && !k.rang ? k.plays / ab(n) * 100 : 100) + '%'; $('zurueck').disabled = i === 0; $('weiter').disabled = i === satz.length - 1; $('foto').textContent = eigenesFoto(k.name) ? 'Foto ändern' : 'Foto eingravieren';
  // Künstlerfoto von Spotify: unverändert, mit Link zurück
  const sp = q.stand?.spotify?.[k.name], w = quelle(k.name); $('spfoto').hidden = !sp?.bild; if (sp?.bild) { $('spfoto').href = `https://open.spotify.com/artist/${sp.id}`; $('spfoto').setAttribute('aria-label', `${k.name} in Spotify öffnen`); $('spfoto').firstElementChild.src = sp.bild; }
  $('quelle').hidden = !w; if (w) { $('quelle').href = w.seite || '#'; $('quelle').textContent = w.art === 'foto' ? `Foto: ${w.von}, ${w.lizenz}, Wikimedia Commons, bearbeitet` : 'Cover aus dem Cover Art Archive'; }
  for (const b of $('stufen').children) { b.setAttribute('aria-pressed', b.dataset.s === s); b.lastElementChild.textContent = ab(b.dataset.s) === 1 ? 'ab 1 Play' : `ab ${zahl(ab(b.dataset.s))}`; } [...$('album').children].forEach((b, j) => b.setAttribute('aria-current', j === i));
}
$('stufen').replaceChildren(...Object.entries(STUFEN).map(([s, w]) => el('button', { type: 'button', 'data-s': s, 'aria-pressed': 'false', onclick: () => { if (satz.length) { hoch(); B?.zeigStufe(s); } } }, el('span', { text: s }), el('small', { text: w.ab === 1 ? 'ab 1 Play' : `ab ${w.ab}` }))));
const hoch = () => { if (innerWidth < 940) $('buehne').scrollIntoView({ behavior: 'smooth', block: 'start' }); };

// Woher das gravierte Bild stammt. Ein eigenes Foto braucht keine Angabe.
const gespeichert = new Set(), gefunden = new Map(), quelle = (n) => eigenesFoto(n) || !fotoVon(n) ? null : gefunden.get(n) || q.stand?.bilder?.[n]?.quelle || null;
let lauf = 0;
function album() {
  const meins = ++lauf; $('albumtitel').textContent = satz.length === 1 ? 'Eine Karte hast du schon' : `${satz.length} Karten hast du schon`; $('sammlung').hidden = !satz.length;
  $('album').replaceChildren(...satz.map((k, i) => el('button', { type: 'button', 'aria-label': `${k.name} ansehen`, onclick: () => { hoch(); B.geh(i); } })));
  // Vorschaubilder nach und nach rendern, damit die Bühne flüssig bleibt
  let i = 0; const pause = globalThis.requestIdleCallback || ((f) => setTimeout(f, 60));
  const weiter = () => { if (meins !== lauf || i >= satz.length) return; if (B.beschaeftigt() || document.hidden) return void setTimeout(weiter, 500); const c = B.bild(200, 280, { index: i, neig: [0.3, 0.12], luft: 1.1 }), b = $('album').children[i]; b?.append(el('img', { src: c.toDataURL('image/webp', 0.9), alt: '' })); i++; setTimeout(() => pause(weiter), 90); };
  setTimeout(weiter, 1800);
}

function balken(ziel, werte) { const mx = Math.max(1, ...werte); ziel.replaceChildren(...werte.map((x) => el('i', { style: `height:${x / mx * 100}%${x ? '' : ';background:#33383b'}` }))); }
function lade() {
  const rang = z.art === 'rang'; rb = rang ? rangRueckblick(q.stand.rang[z.rang], z) : rueckblick(q.plays, z); satz = rb.karten; const wahlen = (l) => l.map((x) => el('option', { value: `${x.art}:${x.von}`, text: x.art === z.art && x.von === z.von ? z.name : x.lang })), liste = zeitraeume(art, q.plays);
  $('zeitraum').replaceChildren(el('optgroup', { label: art === 'woche' ? 'Wochen' : 'Monate' }, ...wahlen(liste)), el('optgroup', { label: 'Jahre' }, ...wahlen(zeitraeume('jahr', q.plays))), el('optgroup', { label: 'Alles' }, ...wahlen(zeitraeume('alles', q.plays))), q.stand?.rang ? el('optgroup', { label: 'Ranglisten von Spotify' }, ...wahlen(Object.keys(RANG).map(rangZeitraum))) : ''); $('zeitraum').value = `${z.art}:${z.von}`;
  $('monat').setAttribute('aria-pressed', z.art === 'monat'); $('woche').setAttribute('aria-pressed', z.art === 'woche');
  if (B) { album(); B.laden(satz, satz.map((k) => stufeVon(k.plays))); } zeigKarte(0);
  $('rbblock').hidden = $('seltenblock').hidden = rang; if (rang) { songs(); nachladen(); return; }
  const d = rb.minutenVorher === null ? null : rb.minuten - rb.minutenVorher, spitze = rb.stunden.indexOf(Math.max(...rb.stunden));
  $('rbtitel').textContent = z.mein; $('rbmin').textContent = zahl(rb.minuten); $('rbvor').textContent = 'Minuten Musik' + (d === null ? '' : `, ${zahl(Math.abs(d))} ${d < 0 ? 'weniger' : 'mehr'} als ${{ woche: 'in der Woche', monat: 'im Monat', jahr: 'im Jahr' }[z.art]} davor`);
  $('rbzahlen').replaceChildren(...[[zahl(rb.plays), 'Plays'], [zahl(rb.kuenstler), 'Künstler'], [zahl(rb.neu), 'neu entdeckt']].map(([a, b]) => el('div', {}, el('b', { class: 'zahl', text: a }), el('span', { class: 'leise', text: b })))); balken($('rbstd'), rb.stunden); $('rbuhr').textContent = rb.minuten ? `Am meisten hörst du gegen ${spitze} Uhr.` : 'Hier war es still.';
  $('selten').replaceChildren(...seltene(q.plays.filter((p) => p.t < z.bis), z).map((s) => el('div', {}, el('div', { class: 'zwei' }, el('strong', { text: s.name }), el('span', { class: 'leise', text: s.geschafft ? 'Freigeschaltet' : `${Math.min(s.stand, s.ziel)} von ${s.ziel}` })), el('p', { class: 'leise', text: s.text }), el('div', { class: 'balken' }, el('i', { style: `width:${Math.min(1, s.stand / s.ziel) * 100}%` })))));
  songs(); nachladen();
}
function wechsel(neu, t) { if (neu === 'woche' || neu === 'monat') art = neu; z = zeitraum(neu, t, q.plays[0]?.t); lade(); }
$('zeitraum').onchange = (e) => { const [a, v] = e.target.value.split(':'); if (a === 'rang') { z = rangZeitraum(v); lade(); return; } a === 'alles' ? wechsel(a, Date.now()) : wechsel(a, Number(v) + 36e5); };

// Fehlt zu einer Karte ein Bild, sucht das Gerät selbst danach
let suche = 0, vomTracker = Promise.resolve();
async function nachladen() {
  const meins = ++suche; if (q.demo) return; await vomTracker; if (meins !== suche) return; // erst abwarten, was der Tracker schon hat
  let neu = false; const fehlt = satz.filter((k) => !k.selten && !fotoVon(k.name));
  for (const k of fehlt) {
    if (meins !== suche) return; if (fotoVon(k.name)) continue; let e = await V.bildLesen(k.name);
    if (!e || (!e.daten && Date.now() - e.t > 7 * 864e5)) { const s = q.plays.filter((p) => p.von.includes(k.name)), alben = [...new Set((rb.rang ? rb.songs : s).filter((p) => p.von[0] === k.name).map((p) => p.album).filter(Boolean))]; try { const b = await bildSuchen({ name: k.name, alben, lieder: k.songs }); if (fotoVon(k.name)) continue; e = { t: Date.now(), daten: b?.daten || null, quelle: b?.quelle }; await V.bildMerken(k.name, e); } catch { continue; } }
    if (!e.daten || meins !== suche) continue; try { coverSetzen(k.name, await createImageBitmap(new Blob([e.daten]))); } catch { continue; } if (e.quelle) gefunden.set(k.name, e.quelle); gespeichert.add(k.name); neu = true; const i = satz.indexOf(k); if (B && i >= 0) { B.praegen(i); if (i === B.index) zeigKarte(i); }
  }
  if (neu && meins === suche) album();
}

// ---------- Bild für die Story ----------
let story = 'kuenstler', film = null, filmNr = 0;
function storyDaten() {
  const namen = story === 'songs' ? rb.songs.slice(0, 5).map((x) => x.von[0]) : story === 'karte' ? [satz[B.index].name] : rb.top.map((x) => x.name), quellen = [...new Set(namen.map(quelle).filter((x) => x?.art === 'foto').map((x) => `${x.von} (${x.lizenz})`))];
  return { z, rb, satz, B, karte: satz[B.index], name: BSP.NAME, claim: BSP.CLAIM, quellen };
}
function filmWeg() { filmNr++; if (film) URL.revokeObjectURL(film.url); film = null; $('film').removeAttribute('src'); $('film').load(); $('film').hidden = true; $('vorschau').hidden = false; $('filmbalken').hidden = true; $('machfilm').hidden = false; $('machfilm').disabled = false; $('sichern').textContent = 'Bild speichern'; $('sichern').disabled = false; }
function zeigStory() { filmWeg(); bild = { kuenstler: storyKuenstler, songs: storySongs, karte: storyKarte }[story](storyDaten()); $('vorschau').src = bild.toDataURL('image/jpeg', 0.9); $('dlgtext').textContent = 'Passt genau in die Story. Als Video bewegt sich alles.'; for (const b of $('storywahl').children) b.setAttribute('aria-pressed', b.dataset.v === story); }
$('teilen').onclick = () => { if (B.beschaeftigt()) return; zeigStory(); $('dlg').showModal(); };
$('storywahl').onclick = (e) => { const b = e.target.closest('button'); if (b) { story = b.dataset.v; zeigStory(); } };
$('dlg').addEventListener('close', filmWeg);
$('machfilm').onclick = async () => {
  filmWeg(); const nr = filmNr; $('machfilm').disabled = $('sichern').disabled = true; $('filmbalken').hidden = false; $('filmteil').style.width = 0; $('dlgtext').textContent = 'Das Video wird gerechnet. Lass die App so lange offen.';
  try {
    const szene = { kuenstler: filmKuenstler, songs: filmSongs, karte: filmKarte }[story](storyDaten()), v = await videoBauen({ szene, mitTon: ton_.an, abbruch: () => nr !== filmNr, fortschritt: (x) => { if (nr === filmNr) $('filmteil').style.width = x * 100 + '%'; } }); if (!v || nr !== filmNr) return;
    film = { blob: v.blob, url: URL.createObjectURL(v.blob) }; $('film').src = film.url; $('film').hidden = false; $('vorschau').hidden = true; $('film').play().catch(() => {}); $('filmbalken').hidden = true; $('machfilm').hidden = true; $('sichern').textContent = 'Video speichern'; $('sichern').disabled = false; $('dlgtext').textContent = v.ton || !ton_.an ? 'Fertig, passt genau in die Story.' : 'Fertig. Ton kann dein Browser nicht ins Video packen, den legst du in Instagram drüber.';
  } catch (e) { if (nr !== filmNr) return; filmWeg(); $('dlgtext').textContent = e.message?.startsWith('Dein') ? e.message : 'Das Video hat nicht geklappt. Schließ andere Apps und versuch es noch einmal.'; console.warn(e); }
};
$('zu').onclick = () => $('dlg').close();
let speicher = null; globalThis.claude?.use?.('downloads').then((d) => { speicher = d; }).catch(() => {});
async function sichern(blob, endung) {
  const filename = `metallify-${story}-${z.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${endung}`, datei = new File([blob], filename, { type: blob.type });
  try { if (speicher) await speicher.save({ filename, data: blob }); else if (globalThis.claude) throw 0; else if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [datei] })) { try { await navigator.share({ files: [datei] }); } catch (e) { if (e.name === 'AbortError') return; throw e; } } else el('a', { href: URL.createObjectURL(blob), download: filename }).click(); $('dlgtext').textContent = 'Fertig.'; }
  catch { $('dlgtext').textContent = endung === 'mp4' ? 'Speichern ging hier nicht. Versuch es noch einmal.' : 'Speichern ging hier nicht. Halte das Bild gedrückt, um es zu sichern.'; }
}
$('sichern').onclick = () => film ? sichern(film.blob, 'mp4') : bild.toBlob((b) => sichern(b, 'png'), 'image/png');

// ---------- Ton ----------
ton_.an = V.merk.lies('ton') !== 'aus'; const zeigTon = () => { $('ton').setAttribute('aria-pressed', ton_.an); $('ton').setAttribute('aria-label', ton_.an ? 'Ton ausschalten' : 'Ton einschalten'); $('tonaus').style.display = ton_.an ? 'none' : ''; $('tonan').style.display = ton_.an ? '' : 'none'; };
$('ton').onclick = () => { ton_.an = !ton_.an; V.merk.setz('ton', ton_.an ? 'an' : 'aus'); zeigTon(); if (ton_.an) { wecken(); setTimeout(() => spiel('Silber'), 120); } }; zeigTon(); addEventListener('pointerdown', wecken, { capture: true }); addEventListener('keydown', wecken, { capture: true });
$('nochmal').onclick = () => { if (!B.beschaeftigt()) spiele(); };

// ---------- Foto eingravieren ----------
const wahl = ausschnitt($('schnitt'), $('zoom')); let fuer = 0;
$('foto').onclick = () => { fuer = B.index; $('datei').value = ''; $('datei').click(); };
$('datei').onchange = async () => { const f = $('datei').files[0]; if (!f) return; $('fotofuer').textContent = satz[fuer].name; $('fototext').textContent = 'Schieb das Bild zurecht. So wird es ins Metall graviert.'; $('fotodlg').showModal(); try { await wahl.oeffnen(f); $('praegen').disabled = false; } catch { $('praegen').disabled = true; $('fototext').textContent = 'Das Bild lässt sich hier nicht öffnen. Nimm ein JPG, PNG oder einen Screenshot.'; } };
$('praegen').onclick = () => { V.fotoMerken(satz[fuer].name, fotoSetzen(satz[fuer].name, wahl.ergebnis())); V.behalten(); $('fotodlg').close(); hoch(); B.praegen(fuer); zeigKarte(B.index); album(); };
$('fotozu').onclick = () => $('fotodlg').close();
$('fotoweg').onclick = () => { const i = B.index; fotoWeg(satz[i].name); V.fotoMerken(satz[i].name, null); hoch(); B.praegen(i); zeigKarte(i); album(); };

// ---------- Heute ----------
function zeigHeute() {
  const h = heute(q.plays, Number(V.merk.lies('ziel')) || 60), fehlt = h.ziel - h.minuten; $('min').textContent = zahl(h.minuten); $('zieltext').textContent = fehlt > 0 ? `Noch ${dauer(fehlt)} bis zu deinem Tagesziel.` : 'Tagesziel geschafft.'; $('zielwahl').value = h.ziel;
  $('ziel').replaceChildren(...Array.from({ length: 30 }, (_, i) => el('i', { class: i < h.minuten / h.ziel * 30 ? 'an' : null }))); $('serie').textContent = !h.serie ? 'Noch keine Serie' : h.serie === 1 ? '1 Tag Serie' : `${h.serie} Tage Serie`; balken($('std'), h.stunden);
  $('vergleich').textContent = h.tage ? `${dauer(Math.abs(h.diff))} ${h.diff < 0 ? 'weniger' : 'mehr'} als letzte Woche` : 'Neue Woche, alles auf Anfang'; $('vergleichtext').textContent = (h.tage ? `Verglichen ${h.tage === 1 ? 'ist der volle Tag' : `sind die ${h.tage} vollen Tage`} bis gestern. ` : '') + 'Dicker Balken diese Woche, dünner Balken letzte Woche, in Minuten.';
  const m = Math.max(1, ...h.woche.flatMap((d) => [d[1] || 0, d[2]])); $('tage').replaceChildren(...h.woche.map(([t, x, y]) => el('div', {}, el('span', { text: t }), el('b', {}, el('i', { style: `width:${(x || 0) / m * 100}%` }), el('i', { style: `width:${y / m * 100}%` })), el('span', { text: x === null ? '' : `${x}` }))));
}
$('zielwahl').onchange = (e) => { V.merk.setz('ziel', e.target.value); zeigHeute(); };

// ---------- Songs ----------
let sicht = 'plays', mehr = 100;
function verlauf() {
  const l = rb.liste, teil = l.slice(-mehr).reverse(), aus = []; let tag = '';
  for (const p of teil) { const d = new Date(p.t), t = d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); if (t !== tag) aus.push(el('li', { class: 'tag' }, el('h3', { text: (tag = t) }))); aus.push(el('li', { class: 'play' }, el('span', { class: 'leise', text: d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) }), el(p.id ? 'a' : 'div', p.id ? { href: `https://open.spotify.com/track/${p.id}`, target: '_blank', rel: 'noopener' } : {}, el('strong', { text: p.titel }), el('br'), el('span', { class: 'leise', text: p.von.join(', ') })))); }
  if (l.length > mehr) aus.push(el('li', { class: 'mehr' }, el('button', { type: 'button', class: 'knopf', text: `Ältere zeigen, noch ${zahl(l.length - mehr)}`, onclick: () => { mehr += 200; verlauf(); } })));
  else if (!q.demo && !q.alt) aus.push(el('li', { class: 'mehr' }, el('p', { class: 'leise', text: `Hier fängt dein Tracker an. Alles davor, bis zu deinem ersten Song, steckt im Datenexport von Spotify.` }), el('button', { type: 'button', class: 'knopf', text: 'Alles von früher holen', onclick: () => konto() })));
  $('songtitel').textContent = `${z.name}: ${zahl(l.length)} ${l.length === 1 ? 'Play' : 'Plays'}`; $('songtext').textContent = l.length ? 'Jeder einzelne Song, der neueste zuerst.' : 'In diesem Zeitraum ist nichts gelaufen.'; $('songs').replaceChildren(...aus);
}
function rangSongs() {
  $('songtitel').textContent = `${z.name}: deine Top ${rb.songs.length}`; $('songtext').textContent = 'Die Reihenfolge kommt direkt von Spotify. Wie oft du die Songs gehört hast, verrät Spotify hier nicht.';
  $('songs').replaceChildren(...rb.songs.map((s) => el('li', {}, el('span', { class: 'zahl', text: String(s.platz) }), el('a', { href: `https://open.spotify.com/track/${s.id}`, target: '_blank', rel: 'noopener' }, el('strong', { text: s.titel }), el('br'), el('span', { class: 'leise', text: s.von.join(', ') })))));
}
function songs() {
  for (const b of $('sort').children) b.setAttribute('aria-pressed', b.dataset.k === sicht); mehr = 100; $('sort').hidden = !!rb.rang; if (rb.rang) return rangSongs(); if (sicht === 'verlauf') return verlauf();
  const l = rb.songs.filter((s) => sicht === 'neu' ? s.neu : sicht === 'dauer' ? s.dauer : true).sort((a, b) => sicht === 'sek' ? b.sek - a.sek : sicht === 'neu' ? b.erst - a.erst : sicht === 'dauer' ? b.tage - a.tage : b.plays - a.plays || b.sek - a.sek).slice(0, 50), wert = (s) => sicht === 'sek' ? `${Math.round(s.sek / 60)} Min.` : sicht === 'dauer' ? `${s.tage} Tage` : `${s.plays} ${s.plays === 1 ? 'Play' : 'Plays'}`;
  $('songtitel').textContent = `${z.name}: ${zahl(rb.songs.length)} ${rb.songs.length === 1 ? 'Song' : 'Songs'}`; $('songtext').textContent = l.length ? { plays: '', sek: '', neu: 'Zum ersten Mal in diesem Zeitraum gehört.', dauer: 'An mindestens zehn verschiedenen Tagen gehört.' }[sicht] : { neu: 'Nichts Neues dabei. Der Tracker braucht zwei Wochen, bis er Neues erkennt.', dauer: 'Noch kein Song an zehn verschiedenen Tagen.' }[sicht] || 'In diesem Zeitraum ist nichts gelaufen.';
  $('songs').replaceChildren(...l.map((s, i) => el('li', {}, el('span', { class: 'zahl', text: String(i + 1) }), el(s.id ? 'a' : 'div', s.id ? { href: `https://open.spotify.com/track/${s.id}`, target: '_blank', rel: 'noopener' } : {}, el('strong', { text: s.titel }), el('br'), el('span', { class: 'leise', text: s.von.join(', ') })), el('span', { class: 'leise', text: wert(s) }))));
}
$('sort').onclick = (e) => { const b = e.target.closest('button'); if (b) { sicht = b.dataset.k; songs(); } };

// ---------- Entdecken ----------
function entdecken() {
  const l = q.demo ? BSP.AEHNLICH : q.stand?.aehnlich?.liste || []; $('neutext').textContent = l.length ? 'Klingen wie das, was du gerade hörst. Hör rein, dann wird die Karte geprägt.' : 'Hier stehen bald Künstler, die zu deinen passen. Dafür braucht der Tracker den kostenlosen Schlüssel von Last.fm.';
  $('neu').replaceChildren(...l.map(({ name: n, wie }) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'), { a, b } = motiv(n); s.setAttribute('viewBox', '0 0 100 104'); s.setAttribute('aria-hidden', 'true'); for (const [k, v] of Object.entries({ d: alsPfad([...a, ...b], 50, 46, 38), fill: 'none', stroke: '#c9ced0', 'stroke-width': '.3' })) p.setAttribute(k, v); s.append(p); return el('a', { href: `https://open.spotify.com/search/${encodeURIComponent(n)}`, target: '_blank', rel: 'noopener', 'aria-label': `${n} in Spotify suchen` }, s, el('h3', { text: n, style: n.length > 9 ? 'font-size:24px' : null }), el('span', { class: 'leise', text: `wie ${wie}` })); }));
}

// ---------- Verbindung ----------
const knopf = (t, f, voll) => el('button', { type: 'button', class: 'knopf' + (voll ? ' voll' : ''), text: t, onclick: f }), link = (t, h, voll) => el('a', { class: 'knopf' + (voll ? ' voll' : ''), href: h, target: '_blank', rel: 'noopener', text: t });
async function kopiere(t, b) { const alt = b.textContent; try { await navigator.clipboard.writeText(t); b.textContent = 'Kopiert'; } catch { b.textContent = 'Kopieren ging nicht'; } setTimeout(() => { b.textContent = alt; }, 1800); }
const kopier = (was, t, voll) => el('div', { class: 'kopier' }, el('code', { text: t.length > 60 ? t.slice(0, 56) + '…' : t }), knopf(was, (e) => kopiere(t, e.currentTarget), voll)), schritt = (t, ...k) => el('li', {}, el('strong', { text: t }), ...k), leise = (t) => el('p', { class: 'leise', text: t });
// Der komplette Verlauf: bei Spotify anfordern, einlesen, für alle Geräte ablegen
function frueher() {
  const da = q.alt || 0, bei = Number(V.merk.lies('angefordert') || 0), tage = Math.floor((Date.now() - bei) / 864e5), aus = [el('div', {}, el('strong', { text: 'Alles von früher' }), leise(da ? `${zahl(da)} ältere Plays sind dabei, zurück bis ${new Date(q.altAb).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })}.` : 'Deinen Verlauf vor dem Tracker gibt Spotify nur als Datenexport heraus. Du machst das genau einmal.'))];
  aus.push(el('ol', { class: 'schritte' },
    schritt('Bei Spotify anfordern', leise('Hak „Kontodaten“ und „Erweiterte Streaming-Historie“ an. Das letzte Jahr kommt meist nach etwa fünf Tagen, dein ganzer Verlauf nach bis zu 30. Bestätige danach die E-Mail von Spotify.'), link('Daten anfordern', 'https://www.spotify.com/account/privacy/', !da && !bei), bei ? leise(tage < 1 ? 'Heute angefordert.' : `Vor ${tage} ${tage === 1 ? 'Tag' : 'Tagen'} angefordert.`) : knopf('Ist angefordert', () => { V.merk.setz('angefordert', String(Date.now())); konto(); })),
    schritt('ZIP-Datei einlesen', leise('Beide Dateien aus den E-Mails nacheinander, doppelte Songs werden erkannt.'), knopf('Datei auswählen', () => $('export').click(), !!bei && !da)),
    q.lokal > (q.fern || 0) ? schritt('Für alle Geräte speichern', leise('Lade zuerst die verschlüsselte Datei herunter und dann bei GitHub hoch, der Name muss alt.bin bleiben. Gehört die App jemand anderem, schick der Person die Datei und diesen Ordnernamen.'), knopf('Datei herunterladen', async () => { el('a', { href: URL.createObjectURL(await V.altPacken(await V.exportLesen())), download: 'alt.bin' }).click(); }, true), kopier('Ordnernamen kopieren', kennung), link('Bei GitHub hochladen', `https://github.com/${konf.repo}/upload/daten/${kennung}`)) : null));
  return aus;
}
let kennung = '';
function konto(meldung) {
  const gh = `https://github.com/${konf.repo || ''}`, d = $('kontoin'), code = V.offenerCode(), feld = (id, l, p = '') => el('label', { class: 'feld' }, l, el('input', { id, autocomplete: 'off', autocapitalize: 'off', placeholder: p })), teile = [];
  if (meldung) teile.push(el('p', { class: 'meldung', role: 'status', text: meldung }));
  if (!konf.clientId) teile.push(leise('Das macht einmal die Person, der die App gehört. Dauert etwa zehn Minuten.'), el('ol', { class: 'schritte' },
    schritt('Spotify-App anlegen', leise('Trag diese Adresse als Redirect URI ein, wähl „Web API“ und kopier danach die Client ID.'), kopier('Adresse kopieren', V.rueckadresse()), link('Spotify-Entwicklerbereich', 'https://developer.spotify.com/dashboard')),
    schritt('Client ID bei GitHub eintragen', leise('Neue Variable mit dem Namen SPOTIFY_CLIENT_ID, als Wert die Client ID.'), kopier('Namen kopieren', 'SPOTIFY_CLIENT_ID'), link('Variablen öffnen', gh + '/settings/variables/actions')),
    schritt('Schlüssel für den Tresor anlegen', leise('Neues Secret mit dem Namen TRESOR. Als Wert dieser Zufallstext, er wurde gerade nur für dich erzeugt. Danach nie mehr ändern, sonst sind alle ausgesperrt.'), kopier('Wert kopieren', V.neuesGeheimnis()), link('Secrets öffnen', gh + '/settings/secrets/actions')),
    schritt('Vorschläge einschalten, wenn du magst', leise('Kostenlosen Schlüssel bei Last.fm holen und als Secret LASTFM_KEY eintragen.'), link('Last.fm-Schlüssel holen', 'https://www.last.fm/api/account/create')),
    schritt('App neu veröffentlichen', leise('Auf „Run workflow“ tippen, zwei Minuten warten, diese Seite neu laden.'), link('Workflow öffnen', gh + '/actions/workflows/seite.yml'))));
  else if (code) teile.push(leise('Fast fertig. Dieser Code muss noch in den Tracker. Er ist verschlüsselt, nur der Tracker kann ihn lesen.'), kopier('Code kopieren', code, true), el('ol', { class: 'schritte' }, schritt('Gehört die App dir?', leise('Öffne den Workflow, tipp auf „Run workflow“ und füg den Code ein.'), link('Workflow öffnen', gh + '/actions/workflows/person.yml')), schritt('Gehört sie jemand anderem?', leise('Schick der Person den Code.'), navigator.share ? knopf('Code teilen', () => navigator.share({ text: code }).catch(() => {})) : null)), leise('Nach etwa fünf Minuten sind deine Karten da.'), knopf('Jetzt nachsehen', () => location.reload()), el('button', { type: 'button', class: 'text', text: 'Anmeldung verwerfen', onclick: () => { V.merk.setz('code', null); konto(); } }));
  else {
    if (!V.schluessel()) teile.push(leise('Einmal bei Spotify anmelden, dann zählt der Tracker jede Stunde mit. Die App darf nur lesen, was du zuletzt gehört hast.'), feld('kname', 'Dein Name'), knopf('Mit Spotify anmelden', () => { const n = $('kname').value; if (!n.trim()) return konto('Trag zuerst deinen Namen ein.'); V.anmelden(konf, n); }, true), feld('kgeraet', 'Schon auf einem anderen Gerät verbunden? Link von dort einfügen'), knopf('Dieses Gerät dazunehmen', () => { V.schluesselSetzen($('kgeraet').value) ? location.reload() : konto('Das ist kein gültiger Link. Kopiere ihn auf dem anderen Gerät noch einmal.'); }));
    else teile.push(leise(q.stand ? `Verbunden als ${q.stand.name}. Letzter Abruf: ${new Date(q.stand.zuletzt * 1000).toLocaleString('de-DE', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })} Uhr.` : 'Für diesen Schlüssel gibt es noch keine Daten. Melde dich an oder warte kurz, bis der Tracker gelaufen ist.'),
      el('div', {}, el('strong', { text: 'Auf iPad oder Handy öffnen' }), leise('Öffne diesen Link auf dem anderen Gerät. Wer ihn hat, sieht deinen Hörverlauf, also nicht weitergeben.')), knopf('Link kopieren', (e) => kopiere(V.geraeteLink(), e.currentTarget)),
      ...frueher(),
      knopf('Neu bei Spotify anmelden', () => V.anmelden(konf, q.stand?.name || 'Ich')), el('button', { type: 'button', class: 'text', text: 'Von diesem Gerät abmelden', onclick: () => { V.abmelden(); V.exportWeg(); location.reload(); } }));
  }
  d.replaceChildren(...teile); if (!$('konto').open) $('konto').showModal();
}
$('kontozu').onclick = () => $('konto').close(); $('verbindung').onclick = () => konto();
$('export').onchange = async () => { const f = [...$('export').files]; $('export').value = ''; if (!f.length) return; konto('Wird eingelesen'); try { const r = await V.exportEinlesen(f); await holen(false); if (z.art !== 'rang') z = zeitraum('alles', Date.now(), q.plays[0]?.t); lade(); zeigHeute(); konto(`${zahl(r.anzahl)} Plays seit ${new Date(r.ab).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })} sind dabei. Oben links steht jetzt dein gesamter Verlauf.`); } catch (e) { konto(e.message); } };

function hinweis() {
  const h = $('hinweis'), s = q.stand, zeig = (t, k, f) => h.replaceChildren(el('p', { text: t }), ...(k ? [knopf(k, f || (() => konto()))] : [])); h.hidden = false;
  if (VORSCHAU) return zeig('Vorschau: Künstler und Songs sind echt, die Plays sind ausgedacht.');
  if (q.fehler) return zeig(q.fehler, 'Nochmal versuchen', () => location.reload());
  if (V.offenerCode()) return zeig('Fast fertig. Dein Code muss noch in den Tracker.', 'Code ansehen');
  if (q.demo) return zeig(V.schluessel() ? 'Der Tracker hat für dich noch nichts gezählt. Bis dahin siehst du Beispieldaten.' : 'Du siehst Beispieldaten. Künstler und Songs sind erfunden.', V.schluessel() ? 'Verbindung prüfen' : 'Mit Spotify verbinden');
  if (s?.rangFehlt) return zeig('Spotify kennt deine Top-Künstler und Top-Songs der letzten zwölf Monate. Melde dich einmal neu an, dann siehst du sie hier.', 'Neu anmelden', () => V.anmelden(konf, s.name)) ;
  if (s?.problem === 'neu anmelden') return zeig('Spotify hat die Anmeldung beendet. Melde dich neu an, sonst zählt der Tracker nicht weiter.', 'Neu anmelden');
  if (s?.problem === 'nicht freigeschaltet') return zeig('Dein Spotify-Konto ist noch nicht freigeschaltet. Das macht die Person, der die App gehört, im Spotify-Entwicklerbereich.', 'Verbindung ansehen');
  if (s && Date.now() / 1000 - s.zuletzt > 6 * 3600) return zeig('Der Tracker hat seit Stunden nichts geholt. Spotify merkt sich nur die letzten 50 Songs, schau am besten bald nach.', 'Verbindung ansehen');
  if (s && Date.now() / 1000 - s.verbunden > 165 * 86400) return zeig('Deine Anmeldung bei Spotify läuft bald ab. Melde dich einmal neu an.', 'Neu anmelden');
  h.hidden = true;
}

// ---------- Bereiche ----------
function geh(t) { bereich = t; for (const s of $('inhalt').children) if (s.tagName === 'SECTION') s.hidden = s.id !== 't-' + t; for (const b of $('leiste').children) b.setAttribute('aria-selected', b.dataset.t === t); breit(); scrollTo(0, 0); }
const breit = () => { const weg = bereich !== 'karten' && innerWidth < 940; $('buehne').style.display = weg ? 'none' : ''; $('inhalt').style.paddingTop = weg ? '34px' : ''; };
$('leiste').onclick = (e) => { const b = e.target.closest('button'); if (b) geh(b.dataset.t); }; addEventListener('resize', breit);

// ---------- Öffnung ----------
const wurzel = document.documentElement;
function spiele() {
  geh('karten'); scrollTo(0, 0); wurzel.classList.add('auftakt'); $('ueber').hidden = false; $('ueber').focus({ preventScroll: true });
  B.auftakt(BSP.NAME, BSP.CLAIM, () => { $('blitz').className = 'hell'; $('ueber').hidden = true; wurzel.classList.remove('auftakt'); bereit.then(() => { lade(); requestAnimationFrame(() => requestAnimationFrame(() => { $('blitz').className = ''; })); }); });
}
$('ueber').onclick = () => B?.ueberspringen();

// ---------- Start ----------
async function holen(erst = true) {
  const eigen = await V.exportLesen(); let alt = eigen;
  // Gespeicherte Bilder zuerst, dann stehen sie schon auf der ersten Karte
  if (erst && !VORSCHAU && V.schluessel()) { V.behalten(); await Promise.all((await V.bilderAlle()).map(async ([n, b]) => { try { coverSetzen(n, await createImageBitmap(new Blob([b.daten]))); if (b.quelle) gefunden.set(n, b.quelle); gespeichert.add(n); } catch {} })); }
  if (!VORSCHAU && V.schluessel() && konf.repo) try {
    kennung = await V.kennung(); const d = await V.laden(konf); if (d) { alt = V.vereinen(d.alt, eigen); const plays = vorbereiten(V.zusammen(d.plays, alt)); q = { demo: !plays.length && !d.stand.rang, plays, stand: d.stand, lokal: eigen.length, fern: d.alt.length, alt: alt.length, altAb: alt[0]?.t };
      if (erst && !q.demo) vomTracker = d.bilder(Object.keys(d.stand.bilder).filter((n) => !gespeichert.has(n))).then((l) => { if (!l.length) return; for (const [n, b, w] of l) { coverSetzen(n, b); if (w) gefunden.set(n, w); } if (B && satz.length) { satz.forEach((k, i) => { if (i !== B.index) B.praegen(i); }); if (!B.beschaeftigt()) B.praegen(B.index); zeigKarte(B.index); album(); } }); if (!q.demo) return; }
  } catch (e) { q.fehler = e instanceof TypeError ? 'Keine Verbindung. Prüf dein Internet.' : e.message; }
  if (alt.length && !VORSCHAU) q = { ...q, demo: false, plays: vorbereiten(alt), lokal: eigen.length, alt: alt.length, altAb: alt[0].t }; else q = { ...q, demo: true, plays: vorbereiten(demoPlays(BSP.LIEDER)) };
}
let nachricht = null;
const bereit = (async () => {
  if (!VORSCHAU) { konf = await V.konfig(); if (V.ausAdresse()) nachricht = 'Dieses Gerät ist jetzt dabei.'; try { if (await V.rueckkehr(konf)) nachricht = 'Bei Spotify angemeldet.'; } catch (e) { nachricht = e.message; } }
  await holen(); { const sicher = await V.fotosAlle(); await fotosLaden([...new Set([...q.plays.flatMap((p) => p.von), ...sicher.keys()])], sicher); } zeigHeute(); entdecken(); hinweis(); $('verbindung').hidden = VORSCHAU; if (q.plays.length && !q.plays.some((p) => p.t >= z.von)) z = zeitraum(art, q.plays.at(-1).t);
})();
const schriften = Promise.all(['800 40px "Barlow Condensed"', '700 40px "Barlow Condensed"', '600 40px "Hanken Grotesk Variable"'].map((f) => document.fonts.load(f, 'Paß')));
Promise.race([schriften, new Promise((r) => setTimeout(r, 2500))]).then(async () => {
  try { B = buehne($('leinwand'), { beiWechsel: (i) => zeigKarte(i), beiTon: spiel, beiSeite: (h) => { $('drehen').textContent = h ? 'Zur Vorderseite' : 'Umdrehen'; } }); }
  catch { wurzel.classList.remove('auftakt'); $('ueber').hidden = true; $('laden').textContent = 'Dein Browser zeigt hier kein 3D. Die anderen Bereiche funktionieren trotzdem.'; await bereit; lade(); for (const i of ['oeffnen', 'drehen', 'teilen', 'foto']) $(i).disabled = true; $('leer').hidden = true; return; }
  globalThis.__B = B;
  $('woche').onclick = () => wechsel('woche', Math.min(z.bis - 1, Date.now())); $('monat').onclick = () => wechsel('monat', Math.min(z.bis - 1, Date.now()));
  $('drehen').onclick = () => { hoch(); B.umdrehen(); }; $('zurueck').onclick = () => B.geh(B.index - 1); $('weiter').onclick = () => B.geh(B.index + 1);
  $('oeffnen').onclick = () => { hoch(); B.pack([z.lang, `${{ woche: 'Wochenpack', monat: 'Monatspack', jahr: 'Jahrespack', alles: 'Alles drin' }[z.art]}, ${satz.length} ${satz.length === 1 ? 'Karte' : 'Karten'}`], () => zeigKarte(B.index)); };
  $('leinwand').addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') B.geh(B.index - 1); else if (e.key === 'ArrowRight') B.geh(B.index + 1); else if (e.key === 'Enter' || e.key === ' ') B.umdrehen(); else return; e.preventDefault(); });
  if (wurzel.classList.contains('auftakt')) { try { sessionStorage.setItem('auftakt', '1'); } catch {} spiele(); } else { await bereit; lade(); }
  await bereit; $('laden').remove(); if (nachricht) { if (B.beschaeftigt()) B.ueberspringen(); konto(nachricht); }
});
// Kommt man später zurück, werden frische Plays nachgeladen
let zuletzt = Date.now(); document.addEventListener('visibilitychange', async () => { if (document.hidden || q.demo || Date.now() - zuletzt < 18e5) return; zuletzt = Date.now(); const n = q.plays.length; await holen(false); if (q.plays.length !== n) { lade(); zeigHeute(); entdecken(); hinweis(); } });
