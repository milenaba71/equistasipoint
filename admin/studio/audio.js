// Audio di Equistasi Studio: pulizia della voce (tutta nel browser), missaggio con la musica, WAV.
export const SR = 48000;
export const VOICE_AT = 0.3;          // la voce parte un attimo dopo l'inizio del video

export async function decode(arrayBuffer) {
  const c = new OfflineAudioContext(1, 1, SR);          // decodifica e porta a 48 kHz
  return c.decodeAudioData(arrayBuffer);
}
export function mono(buf) {
  const n = buf.numberOfChannels, out = new Float32Array(buf.length);
  for (let c = 0; c < n; c++) { const d = buf.getChannelData(c); for (let i = 0; i < out.length; i++) out[i] += d[i] / n; }
  return out;
}

function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = i; k < i + h; k++) {
        const xr = re[k + h] * cr - im[k + h] * ci, xi = re[k + h] * ci + im[k + h] * cr;
        re[k + h] = re[k] - xr; im[k + h] = im[k] - xi; re[k] += xr; im[k] += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

// Toglie il rumore costante: lo stima nei momenti più silenziosi, frequenza per frequenza
export function denoise(x, strong) {
  const N = 2048, H = 512, B = N / 2 + 1, win = new Float32Array(N);
  for (let i = 0; i < N; i++) win[i] = Math.sqrt(0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
  const pad = new Float32Array(x.length + 2 * N); pad.set(x, N);
  const frames = Math.floor((pad.length - N) / H) + 1;
  const re = new Float64Array(N), im = new Float64Array(N);
  const load = (f) => { for (let i = 0; i < N; i++) { re[i] = pad[f * H + i] * win[i]; im[i] = 0; } fft(re, im, false); };
  const lo = Math.ceil(N / H), hi = Math.max(lo + 1, Math.floor(x.length / H));   // solo fotogrammi pieni di audio
  const step = Math.max(1, Math.floor((hi - lo) / 500)), mags = [];
  for (let f = lo; f < hi; f += step) { load(f); const m = new Float32Array(B); for (let k = 0; k < B; k++) m[k] = re[k] * re[k] + im[k] * im[k]; mags.push(m); }
  // media della potenza nel 15% dei fotogrammi più silenziosi
  const order = mags.map((m, i) => [m.reduce((a, b) => a + b, 0), i]).sort((a, b) => a[0] - b[0]).slice(0, Math.max(1, Math.ceil(mags.length * 0.15)));
  const noise = new Float32Array(B);
  for (const [, i] of order) for (let k = 0; k < B; k++) noise[k] += mags[i][k] / order.length;
  const over = strong ? 3 : 1.8, floor = strong ? 0.06 : 0.2;
  const out = new Float32Array(pad.length), g = new Float32Array(B).fill(floor), raw = new Float32Array(B);
  for (let f = 0; f < frames; f++) {
    load(f);
    for (let k = 0; k < B; k++) { const p = re[k] * re[k] + im[k] * im[k]; raw[k] = Math.max(floor, p > 0 ? Math.sqrt(Math.max(0, 1 - over * noise[k] / p)) : floor); }
    for (let k = 0; k < B; k++) {
      const s = (raw[Math.max(0, k - 1)] + 2 * raw[k] + raw[Math.min(B - 1, k + 1)]) / 4;
      g[k] = s > g[k] ? 0.3 * g[k] + 0.7 * s : 0.75 * g[k] + 0.25 * s;      // apre in fretta, chiude piano
    }
    for (let k = 0; k < N; k++) { const q = g[k < B ? k : N - k]; re[k] *= q; im[k] *= q; }
    fft(re, im, true);
    for (let i = 0; i < N; i++) out[f * H + i] += re[i] * win[i] * (2 * H / N);
  }
  return out.slice(N, N + x.length);
}

// Volume medio di chi parla (senza le pause) portato a un livello da social, senza distorcere
export function normalize(x, target = 0.13) {
  const W = SR / 20 | 0, e = [];
  for (let i = 0; i + W <= x.length; i += W) { let s = 0; for (let j = i; j < i + W; j++) s += x[j] * x[j]; e.push(Math.sqrt(s / W)); }
  const max = e.reduce((a, b) => Math.max(a, b), 0), v = e.filter((r) => r > max * 0.1);
  if (!v.length || max < 1e-4) return x;
  const rms = Math.sqrt(v.reduce((a, b) => a + b * b, 0) / v.length), g = Math.min(target / rms, 30), out = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) { const s = x[i] * g, a = Math.abs(s); out[i] = a < 0.7 ? s : Math.sign(s) * (0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25)); }
  return out;
}

export async function polish(x) {      // toni e compressione da «voce in studio»
  const c = new OfflineAudioContext(1, x.length, SR), b = c.createBuffer(1, x.length, SR); b.copyToChannel(x, 0);
  const s = c.createBufferSource(); s.buffer = b;
  const eq = (type, f, gain, q) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.gain.value = gain; if (q) n.Q.value = q; return n; };
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -24; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.15;
  [eq('highpass', 85, 0), eq('peaking', 280, -2.5, 1), eq('peaking', 3500, 3, 0.9), eq('highshelf', 9000, 1.5), comp, c.destination].reduce((a, n) => a.connect(n), s);
  s.start();
  return (await c.startRendering()).getChannelData(0);
}
export async function enhance(x, level) {
  if (level === 'off') return x;
  return normalize(await polish(level === 'ai' ? x : denoise(x, level === 'strong')));
}

// Voce + musica (in ciclo, abbassata quando si parla, sfumata alla fine) → due canali
export function mix(seconds, voice, music, musicVolume) {
  const n = Math.max(1, Math.round(seconds * SR)), L = new Float32Array(n), R = new Float32Array(n), at = Math.round(VOICE_AT * SR);
  if (music && musicVolume > 0) {
    const a = music.getChannelData(0), b = music.numberOfChannels > 1 ? music.getChannelData(1) : a, fade = Math.min(n, 1.5 * SR);
    const W = SR / 20 | 0, talk = new Uint8Array(Math.ceil(n / W) + 1);
    if (voice) for (let w = 0; w < talk.length; w++) {
      let s = 0; for (let j = 0; j < W; j += 4) { const v = voice[w * W + j - at] || 0; s += v * v; }
      if (Math.sqrt(s / (W / 4)) > 0.015) for (let q = Math.max(0, w - 4); q < Math.min(talk.length, w + 10); q++) talk[q] = 1;   // tiene basso tra una parola e l'altra
    }
    let g = musicVolume;
    for (let i = 0; i < n; i++) {
      const t = talk[i / W | 0] ? musicVolume * 0.22 : musicVolume; g += (t - g) * 0.00012;
      const f = i > n - fade ? (n - i) / fade : 1, k = i % music.length;
      L[i] = a[k] * g * f; R[i] = b[k] * g * f;
    }
  }
  if (voice) for (let i = 0; i < voice.length && i + at < n; i++) { L[i + at] += voice[i]; R[i + at] += voice[i]; }
  for (let i = 0; i < n; i++) { L[i] = Math.max(-0.98, Math.min(0.98, L[i])); R[i] = Math.max(-0.98, Math.min(0.98, R[i])); }
  return [L, R];
}

export function wav(x, rate = 16000) {      // mono 16 bit; 16 kHz basta per i sottotitoli
  const r = SR / rate, n = Math.floor(x.length / r), v = new DataView(new ArrayBuffer(44 + n * 2));
  const s = (o, t) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  s(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { let a = 0; const f = Math.floor(i * r), t = Math.max(f + 1, Math.floor((i + 1) * r)); for (let j = f; j < t; j++) a += x[j]; v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, a / (t - f))) * 32767, true); }
  return new Blob([v], { type: 'audio/wav' });
}
