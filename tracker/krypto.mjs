// Alles, was im Repo landet, ist verschlüsselt. Hier liegen die Schlösser dafür.
import { createHash, createCipheriv, createDecipheriv, createECDH, hkdfSync, randomBytes, scryptSync } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';

export function tresor(geheim) {
  if (!geheim || geheim.length < 24) throw new Error('Das Secret TRESOR fehlt oder ist zu kurz. Es braucht mindestens 24 Zeichen.');
  const ecdh = createECDH('prime256v1');
  ecdh.setPrivateKey(scryptSync(geheim, 'karten-tausch', 32));
  return { ecdh, token: scryptSync(geheim, 'karten-token', 32), oeffentlich: ecdh.getPublicKey().toString('base64url') };
}

export function zu(schluessel, objekt) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', schluessel, iv);
  const klar = Buffer.isBuffer(objekt) ? objekt : gzipSync(JSON.stringify(objekt));
  return Buffer.concat([iv, c.update(klar), c.final(), c.getAuthTag()]);
}
export function aufRoh(schluessel, daten) {
  const d = createDecipheriv('aes-256-gcm', schluessel, daten.subarray(0, 12));
  d.setAuthTag(daten.subarray(-16));
  return Buffer.concat([d.update(daten.subarray(12, -16)), d.final()]);
}
export const auf = (schluessel, daten) => JSON.parse(gunzipSync(aufRoh(schluessel, daten)));

// Verbindungscode aus der App: nur mit dem Secret TRESOR lesbar
export function codeLesen(t, code) {
  const b = Buffer.from(code.replace(/\s+/g, ''), 'base64url');
  if (b.length < 65 + 12 + 16 + 2) throw new Error('Der Verbindungscode ist unvollständig. Kopiere ihn noch einmal ganz.');
  try {
    const aes = Buffer.from(hkdfSync('sha256', t.ecdh.computeSecret(b.subarray(0, 65)), Buffer.alloc(0), 'verbinden', 32));
    return JSON.parse(aufRoh(aes, b.subarray(65)).toString());
  } catch { throw new Error('Der Verbindungscode passt nicht. Kopiere ihn noch einmal ganz oder melde dich in der App neu an.'); }
}
export const kennung = (schluessel) => createHash('sha256').update(schluessel).digest('hex').slice(0, 24);
