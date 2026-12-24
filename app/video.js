// Rechnet eine Story als MP4, Bild für Bild und deshalb immer flüssig, egal wie schnell das Gerät ist.
import { tonspur } from './klang.js';
const FPS = 30;
export async function videoBauen({ szene, mitTon = true, fortschritt = () => {}, abbruch = () => false }) {
  if (!globalThis.VideoEncoder) throw new Error('Dein Browser kann keine Videos erstellen. Auf dem iPhone braucht es iOS 16.4 oder neuer.');
  const M = await import('./lib/mediabunny.min.js'), { canvas, dauer, zeichnen, klang, ende } = szene, n = Math.round(dauer * FPS);
  const codec = await M.getFirstEncodableVideoCodec(['avc', 'hevc', 'vp9', 'av1'], { width: canvas.width, height: canvas.height, bitrate: 9e6 }); if (!codec) { ende?.(); throw new Error('Dein Browser kann in dieser Größe keine Videos erstellen.'); }
  const aus = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() }), v = new M.CanvasSource(canvas, { codec, bitrate: 9e6, keyFrameInterval: 2 }); aus.addVideoTrack(v, { frameRate: FPS });
  let a = null; if (mitTon && klang?.length) try { if (!(await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 160000 }))) M.registerAacEncoder?.(); if (await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 48000, bitrate: 160000 })) { a = new M.AudioBufferSource({ codec: 'aac', bitrate: 160000 }); aus.addAudioTrack(a); } } catch { a = null; }
  try {
    await aus.start(); if (a) { await a.add(await tonspur(klang, dauer)); a.close(); }
    for (let i = 0; i < n; i++) { if (abbruch()) { await aus.cancel(); return null; } zeichnen(i / FPS); await v.add(i / FPS, 1 / FPS); fortschritt((i + 1) / n); if (i % 4 === 0) await new Promise((r) => setTimeout(r)); }
    v.close(); await aus.finalize();
  } finally { ende?.(); }
  return { blob: new Blob([aus.target.buffer], { type: 'video/mp4' }), ton: !!a, codec };
}
