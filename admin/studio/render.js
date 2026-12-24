// Disegno dei fotogrammi ed esportazione MP4. L'anteprima e il video finale usano la stessa funzione draw().
import { Muxer, ArrayBufferTarget } from './mp4-muxer.js';
import { SR, VOICE_AT } from './audio.js';

export const FORMATS = { '9:16': [1080, 1920], '4:5': [1080, 1350], '1:1': [1080, 1080], '16:9': [1920, 1080] };
export const total = (p) => p.scenes.reduce((a, s) => a + s.duration, 0);
const TR = 0.45, FONT = '"Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
const ease = (x) => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;

function picture(c, W, H, m, s, k) {
  if (!m) return;
  const pic = m.video && m.video.readyState >= 2 ? m.video : m.bitmap, iw = pic.videoWidth || pic.width, ih = pic.videoHeight || pic.height, contain = s.fit === 'contain';
  if (contain) {
    const z = Math.max(W / iw, H / ih) * 1.1;
    c.imageSmoothingQuality = 'high'; c.drawImage(m.blur, (W - iw * z) / 2, (H - ih * z) / 2, iw * z, ih * z);
    c.fillStyle = 'rgba(10,12,40,.28)'; c.fillRect(0, 0, W, H);
  }
  const base = contain ? Math.min(W * 0.94 / iw, H * 0.8 / ih) : Math.max(W / iw, H / ih), amt = contain ? 0.05 : 0.12, pan = s.motion.startsWith('pan');
  const z = base * (s.motion === 'zoom_in' ? 1 + amt * k : s.motion === 'zoom_out' ? 1 + amt * (1 - k) : pan ? 1 + amt : 1);
  const w = iw * z, h = ih * z;
  // le panoramiche usano lo spazio che avanza oltre il bordo; nelle foto intere un piccolo spostamento
  const mx = contain ? W * 0.02 : Math.min((w - W) / 2, W * 0.12), my = contain ? H * 0.015 : Math.min((h - H) / 2, H * 0.08), d = 2 * k - 1;
  const dx = s.motion === 'pan_left' ? -d * mx : s.motion === 'pan_right' ? d * mx : 0, dy = s.motion === 'pan_up' ? -d * my : s.motion === 'pan_down' ? d * my : 0;
  c.drawImage(pic, (W - w) / 2 + dx, (H - h) / 2 + dy, w, h);
}

function wrap(c, text, max) {
  const out = [];
  for (const par of String(text).split('\n')) {
    let l = '';
    for (const w of par.split(/\s+/).filter(Boolean)) { const t = l ? l + ' ' + w : w; if (l && c.measureText(t).width > max) { out.push(l); l = w; } else l = t; }
    if (l) out.push(l);
  }
  return out;
}
function fitText(c, text, size, max, lines) {        // rimpicciolisce finché il testo sta nello spazio
  let l; for (; ; size *= 0.92) { c.font = `800 ${size}px ${FONT}`; l = wrap(c, text, max); if (size < 24 || (l.length <= lines && l.every((x) => c.measureText(x).width <= max))) return [l, size]; }
}

function title(c, W, H, s, t, look, card, captions) {
  if (!s.text) return;
  const u = Math.min(W, H), [lines, size] = fitText(c, s.text, u * 0.085, W * 0.82, 4), lh = size * 1.16, h = lines.length * lh;
  const pos = card ? 'card' : s.text_position, a = ease(Math.min(1, t / 0.4)), pad = size * 0.45;
  let y = pos === 'top' ? H * 0.13 : pos === 'center' ? (H - h) / 2 : pos === 'card' ? H * 0.52 : H * (captions ? 0.7 : 0.8) - h;
  y += (1 - a) * u * 0.03;
  c.save(); c.globalAlpha *= a; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (!card) {
    const w = Math.max(...lines.map((l) => c.measureText(l).width)) + pad * 2;
    c.fillStyle = 'rgba(22,24,80,.82)'; c.beginPath(); c.roundRect((W - w) / 2, y - pad * 0.7, w, h + pad * 1.4, size * 0.3); c.fill();
    c.fillStyle = look.accent; c.fillRect((W - w) / 2 + w * 0.5 - size * 0.9 * a, y + h + pad * 0.7 - size * 0.05, size * 1.8 * a, size * 0.1);
  }
  c.fillStyle = card ? ink(look.card) : '#fff';
  lines.forEach((l, i) => c.fillText(l, W / 2, y + lh * (i + 0.5)));
  c.restore();
}
function ink(hex) { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1000 > 150 ? '#1b1e5c' : '#ffffff'; }

function logo(c, img, x, y, w, plate) {
  const h = w * img.height / img.width, p = w * 0.09;
  if (plate) { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(x - p, y - p, w + 2 * p, h + 2 * p, p); c.fill(); }
  c.drawImage(img, x, y, w, h);
}

function scene(c, W, H, s, t, P) {
  const m = P.media.get(s.media_id), card = s.media_id === 'card', look = P.project.look;
  c.fillStyle = card ? look.card : '#0d0f33'; c.fillRect(0, 0, W, H);
  if (card) { const w = Math.min(W, H) * 0.56; logo(c, P.logo, (W - w) / 2, H * 0.36, w, true); }
  else picture(c, W, H, m, s, Math.min(1, t / (s.duration + TR)));
  title(c, W, H, s, t, look, card, look.captions && P.project.captions.length);
}

// Clip visibili al secondo t, con il punto della clip da mostrare
export function clips(t, P) {
  const S = P.project.scenes, out = []; if (!S.length) return out;
  let i = 0, start = 0; while (i < S.length - 1 && t >= start + S[i].duration) start += S[i++].duration;
  const add = (s, x) => { const m = P.media.get(s.media_id); if (m?.video && !out.some((o) => o.m === m)) out.push({ m, at: Math.min(Math.max(0, x), Math.max(0, m.seconds - 0.05)) }); };
  add(S[i], t - start);
  if (i > 0 && S[i].transition !== 'cut' && t - start < TR) add(S[i - 1], S[i - 1].duration + t - start);
  return out;
}
export async function seek(t, P) {          // porta le clip esattamente al fotogramma richiesto
  await Promise.all(clips(t, P).map(({ m, at }) => { const v = m.video; v.pause(); if (Math.abs(v.currentTime - at) < 0.008 && v.readyState >= 2) return;
    return new Promise((ok) => { const done = () => { clearTimeout(k); v.removeEventListener('seeked', done); ok(); }, k = setTimeout(done, 3000); v.addEventListener('seeked', done); v.currentTime = at; }); }));
}

const layers = {};
function layer(id, W, H) { const l = layers[id] ||= document.createElement('canvas'); if (l.width !== W || l.height !== H) { l.width = W; l.height = H; } return l; }

export function draw(c, W, H, t, P) {
  const S = P.project.scenes, look = P.project.look;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#0d0f33'; c.fillRect(0, 0, W, H);
  if (!S.length) return;
  let i = 0, start = 0;
  while (i < S.length - 1 && t >= start + S[i].duration) start += S[i++].duration;
  const s = S[i], lt = t - start, len = Math.min(TR, s.duration / 2), k = ease(Math.min(1, lt / len));
  if (i > 0 && s.transition !== 'cut' && k < 1) {
    const p = S[i - 1], A = layer('a', W, H), B = layer('b', W, H);
    scene(A.getContext('2d'), W, H, p, p.duration + lt, P); scene(B.getContext('2d'), W, H, s, lt, P);
    if (s.transition === 'slide') { c.drawImage(A, -W * k, 0); c.drawImage(B, W * (1 - k), 0); }
    else {
      const z = s.transition === 'zoom' ? 1 + 0.18 * k : 1; c.drawImage(A, W * (1 - z) / 2, H * (1 - z) / 2, W * z, H * z);
      c.globalAlpha = k; c.drawImage(B, 0, 0); c.globalAlpha = 1;
    }
  } else scene(c, W, H, s, lt, P);
  const u = Math.min(W, H);
  if (look.logo && s.media_id !== 'card') logo(c, P.logo, W * 0.06, H * 0.05, u * 0.2, true);
  const cap = look.captions && P.project.captions.find((x) => t >= x.start + VOICE_AT && t < x.end + VOICE_AT);
  if (cap) {
    const [lines, size] = fitText(c, cap.text, u * 0.058, W * 0.84, 2);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = size * 0.24; c.strokeStyle = 'rgba(10,12,40,.92)';
    lines.forEach((l, n) => { const y = H * 0.79 + n * size * 1.2; c.strokeText(l, W / 2, y); c.fillStyle = look.accent; c.fillText(l, W / 2, y); });
  }
}

async function pick(C, list) { for (const c of list) { try { if ((await C.isConfigSupported(c)).supported) return c; } catch { /* prova il prossimo */ } } return null; }

export async function exportVideo(P, [L, R], onProgress, signal) {
  if (!('VideoEncoder' in window) || !('AudioEncoder' in window)) throw new Error('Questo browser non sa creare il video: apri la pagina con Chrome o Edge aggiornati.');
  const [W, H] = FORMATS[P.project.format], FPS = 30, secs = total(P.project), frames = Math.round(secs * FPS);
  const base = { width: W, height: H, bitrate: 10_000_000, framerate: FPS };
  const vc = await pick(VideoEncoder, [{ ...base, codec: 'avc1.640028', avc: { format: 'avc' } }, { ...base, codec: 'avc1.4d0028', avc: { format: 'avc' } }, { ...base, codec: 'avc1.420028', avc: { format: 'avc' } }, { ...base, codec: 'vp09.00.40.08' }]);
  const ab = { sampleRate: SR, numberOfChannels: 2, bitrate: 160_000 };
  const ac = await pick(AudioEncoder, [{ ...ab, codec: 'mp4a.40.2' }, { ...ab, codec: 'opus' }]);
  if (!vc || !ac) throw new Error('Questo computer non riesce a creare il video. Prova con Chrome aggiornato.');
  const target = new ArrayBufferTarget();
  const mux = new Muxer({ target, fastStart: 'in-memory', video: { codec: vc.codec.startsWith('avc') ? 'avc' : 'vp9', width: W, height: H, frameRate: FPS }, audio: { codec: ac.codec === 'opus' ? 'opus' : 'aac', numberOfChannels: 2, sampleRate: SR } });
  let err = null; const error = (e) => { err ||= e; };
  const ve = new VideoEncoder({ output: (ch, m) => mux.addVideoChunk(ch, m), error }), ae = new AudioEncoder({ output: (ch, m) => mux.addAudioChunk(ch, m), error });
  ve.configure(vc); ae.configure(ac);
  try {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { alpha: false });
    for (let i = 0; i < frames; i++) {
      if (signal?.aborted) throw new DOMException('', 'AbortError');
      if (err) throw err;
      await seek(i / FPS, P); draw(c, W, H, i / FPS, P);
      const f = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
      ve.encode(f, { keyFrame: i % (FPS * 2) === 0 }); f.close();
      while (ve.encodeQueueSize > 6 && !err) await new Promise((r) => setTimeout(r, 4));
      if (i % 5 === 0) { onProgress(i / frames); await new Promise((r) => setTimeout(r)); }
    }
    const CH = 4800;
    for (let i = 0; i < L.length; i += CH) {
      const n = Math.min(CH, L.length - i), d = new Float32Array(n * 2); d.set(L.subarray(i, i + n)); d.set(R.subarray(i, i + n), n);
      const a = new AudioData({ format: 'f32-planar', sampleRate: SR, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i * 1e6 / SR), data: d });
      ae.encode(a); a.close();
    }
    await ve.flush(); await ae.flush(); if (err) throw err;
    mux.finalize(); onProgress(1);
    return { blob: new Blob([target.buffer], { type: 'video/mp4' }), standard: vc.codec.startsWith('avc') && ac.codec !== 'opus' };
  } finally { for (const e of [ve, ae]) if (e.state !== 'closed') e.close(); }
}
