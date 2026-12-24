import { SR, VOICE_AT, decode, mono, enhance, normalize, mix, wav } from './audio.js';
import { FORMATS, total, draw, exportVideo } from './render.js';
import { Agent, cleanScene, num } from './agent.js';

const SB = 'https://lxnntieqcumhjnvfbbgu.supabase.co', KEY = 'sb_publishable_TYFg4ICPgE_FSTCCYPf4Zg_AyvuPXrO', $ = (i) => document.getElementById(i);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/* ── accesso (stesso account e stessa sessione delle altre pagine d'ufficio) ── */
let sess = null; try { sess = JSON.parse(sessionStorage.getItem('eq-admin') || 'null'); } catch { /* nessuna sessione */ }
function saveSess(s) { sess = s; try { s ? sessionStorage.setItem('eq-admin', JSON.stringify(s)) : sessionStorage.removeItem('eq-admin'); } catch { /* solo in memoria */ } }
async function auth(grant, body) {
  const r = await fetch(SB + '/auth/v1/token?grant_type=' + grant, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw new Error('login');
  saveSess({ at: d.access_token, rt: d.refresh_token, exp: Date.now() + (d.expires_in || 3600) * 1000, email: d.user?.email || '' });
}
async function api(action, body, signal) {
  if (!sess) throw new Error('Entra con l’account dell’ufficio.');
  if (Date.now() > sess.exp - 60000) { try { await auth('refresh_token', { refresh_token: sess.rt }); } catch { logout(); throw new Error('Sessione scaduta: entra di nuovo.'); } }
  const blob = body instanceof Blob;
  let r; try { r = await fetch(SB + '/functions/v1/studio-agent?action=' + action, { method: 'POST', signal, headers: { apikey: KEY, Authorization: 'Bearer ' + sess.at, 'Content-Type': blob ? 'audio/wav' : 'application/json' }, body: blob ? body : JSON.stringify(body || {}) }); }
  catch (e) { if (e.name === 'AbortError') throw e; throw new Error('Non riesco a collegarmi al servizio. Controlla la connessione e riprova.'); }
  if (r.ok) return r.headers.get('content-type')?.includes('json') ? r.json() : r.arrayBuffer();
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { logout(); throw new Error('Sessione scaduta: entra di nuovo.'); }
  if (r.status === 403) throw new Error('Questo account non è abilitato.');
  throw new Error(r.status === 404 ? 'Il servizio dell’agente non è ancora attivo.' : d.error || 'Errore ' + r.status);
}
function logout() { saveSess(null); stop(); $('studio').hidden = true; $('login').hidden = false; }

/* ── progetto ── */
const blank = () => ({ title: 'Nuovo reel', format: '9:16', scenes: [], script: '', captions: [], look: { accent: '#FADC00', card: '#23266f', logo: true, captions: true, music: 0.35 } });
const P = { project: blank(), media: new Map(), voice: null, music: null, logo: null };
let nextId = 1, undo = [], audioCache = null;
const snap = () => { undo.push({ project: structuredClone(P.project), voice: P.voice, music: P.music }); if (undo.length > 40) undo.shift(); $('undo').disabled = false; };

const db = new Promise((ok, no) => { const r = indexedDB.open('equistasi-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(async () => {
  try { const t = (await db).transaction('s', 'readwrite');
    t.objectStore('s').put({ project: P.project, nextId, media: [...P.media.values()].map(({ id, name, blob }) => ({ id, name, blob })), voice: P.voice, music: P.music && { name: P.music.name, blob: P.music.blob } }, 'reel');
    t.onabort = () => note('Il lavoro non si salva su questo computer (spazio insufficiente).');
  } catch { /* navigazione privata: si lavora senza salvataggio */ } }, 500); };
async function restore() {
  let d; try { d = await new Promise(async (ok, no) => { const r = (await db).transaction('s').objectStore('s').get('reel'); r.onsuccess = () => ok(r.result); r.onerror = no; }); } catch { return; }
  if (!d) return;
  for (const m of d.media) { try { await putMedia(m.id, m.name, m.blob); } catch { /* foto illeggibile */ } }
  nextId = d.nextId; P.project = d.project; P.project.scenes = P.project.scenes.filter((s) => s.media_id === 'card' || P.media.has(s.media_id)); P.voice = d.voice;
  if (d.music) try { P.music = { ...d.music, buffer: await decode(await d.music.blob.arrayBuffer()) }; } catch { /* musica illeggibile */ }
}

function canvasOf(src, max) { const k = Math.min(1, max / Math.max(src.width, src.height)), c = el('canvas', { width: Math.max(1, Math.round(src.width * k)), height: Math.max(1, Math.round(src.height * k)) }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c; }
async function putMedia(id, name, blob) {
  const full = await createImageBitmap(blob), bitmap = canvasOf(full, 2400); full.close();
  const a = canvasOf(bitmap, 120), blur = el('canvas', { width: a.width, height: a.height }), x = blur.getContext('2d'); x.filter = 'blur(5px)'; x.drawImage(a, -6, -6, a.width + 12, a.height + 12);
  P.media.set(id, { id, name, blob, bitmap, blur, small: canvasOf(bitmap, 768).toDataURL('image/jpeg', 0.75).split(',')[1], thumb: canvasOf(bitmap, 200).toDataURL('image/jpeg', 0.7) });
}
async function addFiles(files) {
  const bad = [];
  for (const f of files) {
    if (P.media.size >= 30) { note('Massimo 30 foto per reel.'); break; }
    try { await putMedia('f' + nextId, f.name, f); nextId++; } catch { bad.push(f.name); }
  }
  if (bad.length) note('Non riesco ad aprire: ' + bad.join(', ') + '. Usa foto JPG o PNG (dall’iPhone: esportale come JPG).');
  changed();
}

/* ── anteprima ── */
const cv = $('view'), cx = cv.getContext('2d', { alpha: false }); let ac, src, t0 = 0, pos = 0, playing = false;
function audio() { return audioCache ||= mix(Math.max(0.1, total(P.project)), P.voice?.out, P.music?.buffer, P.project.look.music); }
function paint() { const [W, H] = FORMATS[P.project.format]; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } draw(cx, W, H, pos, P); $('seek').value = pos; $('time').textContent = `${pos.toFixed(1)} / ${total(P.project).toFixed(1)} s`; }
function tick() { if (!playing) return; pos = Math.max(0, ac.currentTime - t0); if (pos >= total(P.project)) { stop(); pos = 0; paint(); return; } paint(); requestAnimationFrame(tick); }
function stop() { playing = false; try { src?.stop(); } catch { /* già fermo */ } src = null; $('play').textContent = '▶ Anteprima'; }
async function play(mute) {
  if (!P.project.scenes.length) return note('Il montaggio è vuoto: carica le foto e chiedi all’agente un reel.');
  ac ||= new AudioContext({ sampleRate: SR }); await ac.resume(); if (pos >= total(P.project) - 0.05) pos = 0;
  const [L, R] = audio(), b = ac.createBuffer(2, L.length, SR); b.copyToChannel(L, 0); b.copyToChannel(R, 1);
  src = ac.createBufferSource(); src.buffer = b; if (!mute) src.connect(ac.destination); src.start(0, pos); t0 = ac.currentTime - pos; playing = true; $('play').textContent = '❚❚ Pausa'; tick();
}
$('play').onclick = () => playing ? stop() : play();
$('seek').oninput = () => { stop(); pos = +$('seek').value; paint(); };

/* ── disegno dell'interfaccia ── */
let noteT; function note(t) { $('note').textContent = t; $('note').hidden = false; clearTimeout(noteT); noteT = setTimeout(() => { $('note').hidden = true; }, 7000); }
function changed() { stop(); audioCache = null; pos = Math.min(pos, Math.max(0, total(P.project) - 0.05)); render(); save(); }
const edit = (f) => { snap(); f(); changed(); };
const select = (label, v, opts, f) => { const s = el('select', { ariaLabel: label, title: label }, ...Object.entries(opts).map(([k, t]) => el('option', { value: k, textContent: t }))); s.value = v; s.onchange = () => edit(() => f(s.value)); return s; };
const btn = (t, label, f, off) => el('button', { type: 'button', className: 'small', textContent: t, ariaLabel: label, title: label, disabled: !!off, onclick: f });
function render() {
  const p = P.project, S = p.scenes;
  $('title').value = p.title; $('format').value = p.format; $('seek').max = total(p);
  $('media').replaceChildren(...[...P.media.values()].map((m) => el('div', { className: 'ph' }, el('img', { src: m.thumb, alt: m.name }),
    btn('＋', 'Aggiungi al montaggio ' + m.name, () => edit(() => S.push(cleanScene({ media_id: m.id }, P.media)))),
    btn('✕', 'Togli ' + m.name, () => { stop(); P.project.scenes = S.filter((s) => s.media_id !== m.id); P.media.delete(m.id); undo = []; $('undo').disabled = true; changed(); }))));
  $('empty').hidden = S.length > 0;
  $('scenes').replaceChildren(...S.map((s, i) => {
    const dur = el('input', { type: 'number', min: 0.8, max: 15, step: 0.1, value: s.duration, ariaLabel: 'Durata in secondi', title: 'Durata in secondi' }); dur.onchange = () => edit(() => { s.duration = num(dur.value, 0.8, 15, 3); });
    const txt = el('textarea', { rows: 2, value: s.text, placeholder: 'Testo a schermo', ariaLabel: 'Testo a schermo', maxLength: 160 }); txt.onchange = () => edit(() => { s.text = txt.value; });
    const m = P.media.get(s.media_id), pic = m ? el('img', { src: m.thumb, alt: 'Scena ' + (i + 1) }) : el('div', { className: 'cardpic', textContent: 'Logo' });
    pic.onclick = () => { stop(); pos = S.slice(0, i).reduce((a, x) => a + x.duration, 0) + Math.min(0.6, s.duration / 2); paint(); };
    return el('li', {}, pic, el('div', { className: 'sc' }, txt, el('div', { className: 'line' }, dur,
      select('Movimento', s.motion, { zoom_in: 'Avvicina', zoom_out: 'Allontana', pan_left: 'Verso sinistra', pan_right: 'Verso destra', pan_up: 'Verso l’alto', pan_down: 'Verso il basso', still: 'Ferma' }, (v) => { s.motion = v; }),
      select('Passaggio', s.transition, { cut: 'Stacco', fade: 'Dissolvenza', slide: 'Scorrimento', zoom: 'Zoom' }, (v) => { s.transition = v; }),
      ...(m ? [select('Inquadratura', s.fit, { cover: 'Riempi', contain: 'Foto intera' }, (v) => { s.fit = v; }), select('Posizione del testo', s.text_position, { top: 'Testo in alto', center: 'Testo al centro', bottom: 'Testo in basso' }, (v) => { s.text_position = v; })] : []),
      btn('↑', 'Sposta prima', () => edit(() => { [S[i - 1], S[i]] = [S[i], S[i - 1]]; }), !i), btn('↓', 'Sposta dopo', () => edit(() => { [S[i + 1], S[i]] = [S[i], S[i + 1]]; }), i === S.length - 1),
      btn('✕', 'Elimina scena', () => edit(() => { S.splice(i, 1); })))));
  }));
  $('script').value = p.script; $('v-box').hidden = !P.voice;
  if (P.voice) { $('v-info').textContent = `${P.voice.source === 'registrata' ? 'Voce registrata' : P.voice.source === 'file' ? 'Voce da file' : 'Voce generata'} · ${(P.voice.raw.length / SR).toFixed(1)} s`; $('level').value = P.voice.level; }
  $('m-info').textContent = P.music ? P.music.name : 'Nessuna musica'; $('m-del').hidden = !P.music;
  $('m-vol').value = p.look.music; $('l-logo').checked = p.look.logo; $('l-cap').checked = p.look.captions; $('l-acc').value = p.look.accent; $('l-card').value = p.look.card;
  paint();
}
$('title').onchange = () => edit(() => { P.project.title = $('title').value.trim().slice(0, 80) || 'Reel'; });
$('format').onchange = () => edit(() => { P.project.format = $('format').value; });
$('script').onchange = () => edit(() => { P.project.script = $('script').value; });
$('m-vol').onchange = () => edit(() => { P.project.look.music = +$('m-vol').value; });
$('l-logo').onchange = () => edit(() => { P.project.look.logo = $('l-logo').checked; });
$('l-cap').onchange = () => edit(() => { P.project.look.captions = $('l-cap').checked; });
$('l-acc').onchange = () => edit(() => { P.project.look.accent = $('l-acc').value; });
$('l-card').onchange = () => edit(() => { P.project.look.card = $('l-card').value; });
$('add-card').onclick = () => edit(() => P.project.scenes.push(cleanScene({ media_id: 'card', text: 'Scopri di più su equistasi.com' }, P.media)));
$('undo').onclick = () => { const u = undo.pop(); if (u) Object.assign(P, u); $('undo').disabled = !undo.length; changed(); };
$('new').onclick = () => { if (!confirm('Inizio un nuovo reel? Foto, voce e montaggio attuali verranno tolti da questo computer.')) return; ctrl?.abort(); P.project = blank(); P.media.clear(); P.voice = P.music = null; undo = []; $('undo').disabled = true; pos = 0; agent.reset(); $('chat').replaceChildren(); hello(); changed(); };
$('files').onchange = async () => { const f = [...$('files').files]; $('files').value = ''; await addFiles(f); };
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); if (!$('studio').hidden) addFiles([...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'))); });

/* ── voce ── */
async function busy(b, label, f) { const t = b.textContent; b.disabled = true; b.textContent = label; try { await f(); } catch (e) { if (e.name !== 'AbortError') note(e.message); } finally { b.disabled = false; b.textContent = t; } }
async function setVoice(raw, source, level) { if (raw.length < SR * 0.4) throw new Error('La registrazione è troppo corta.'); const out = level ? await enhance(raw, level) : normalize(raw); P.voice = { raw, out, source, level: level || 'off' }; P.project.captions = []; }
async function setLevel(level) {
  const v = P.voice; let ai = v.ai;
  if (level === 'ai' && !ai) ai = mono(await decode(await api('isolate', wav(v.raw, 48000))));
  P.voice = { ...v, ai, level, out: await enhance(level === 'ai' ? ai : v.raw, level) };
}
$('level').onchange = async () => { const l = $('level').value, v = P.voice; $('level').disabled = true; try { snap(); await setLevel(l); } catch (e) { P.voice = v; note(e.message); } $('level').disabled = false; changed(); };
let rec = null;
async function record() {
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 } }); }
  catch { return note('Non posso usare il microfono: consenti l’accesso nelle impostazioni del browser e controlla che sia collegato.'); }
  stop(); const r = new MediaRecorder(stream), parts = [], at = Date.now(); r.ondataavailable = (e) => parts.push(e.data);
  ac ||= new AudioContext({ sampleRate: SR }); await ac.resume(); const an = ac.createAnalyser(), ms = ac.createMediaStreamSource(stream), d = new Float32Array(an.fftSize); ms.connect(an);
  const meter = setInterval(() => { an.getFloatTimeDomainData(d); $('meter').value = Math.min(1, Math.max(...d.map(Math.abs))); $('rec').textContent = `■ Ferma (${((Date.now() - at) / 1000).toFixed(0)} s)`; if (Date.now() - at > 180000) r.stop(); }, 100);
  r.onstop = async () => {
    clearInterval(meter); ms.disconnect(); stream.getTracks().forEach((t) => t.stop()); stop(); rec = null; $('meter').hidden = true; $('rec').classList.remove('on'); $('rec').textContent = '● Registra';
    await busy($('rec'), 'Miglioro la voce…', async () => { const raw = mono(await decode(await new Blob(parts).arrayBuffer())); snap(); await setVoice(raw, 'registrata', 'light'); changed(); });
  };
  rec = r; $('meter').hidden = false; $('rec').classList.add('on'); r.start(); pos = 0; if (P.project.scenes.length) play(true);
}
$('rec').onclick = () => rec ? rec.stop() : record();
$('v-file').onchange = async () => { const f = $('v-file').files[0]; $('v-file').value = ''; if (!f) return; try { const raw = mono(await decode(await f.arrayBuffer())); snap(); await setVoice(raw, 'file', 'light'); changed(); } catch { note('Non riesco ad aprire questo file audio.'); } };
$('v-del').onclick = () => edit(() => { P.voice = null; P.project.captions = []; });
let ab; const listen = async (x) => { stop(); try { ab?.stop(); } catch { /* fermo */ } ac ||= new AudioContext({ sampleRate: SR }); await ac.resume(); const b = ac.createBuffer(1, x.length, SR); b.copyToChannel(x, 0); ab = ac.createBufferSource(); ab.buffer = b; ab.connect(ac.destination); ab.start(); };
$('v-a').onclick = () => listen(P.voice.raw); $('v-b').onclick = () => listen(P.voice.out); $('v-s').onclick = () => { try { ab?.stop(); } catch { /* fermo */ } };
$('v-fit').onclick = () => { snap(); try { agent.fit(); } catch (e) { note(e.message); } changed(); };
$('v-cap').onclick = () => busy($('v-cap'), 'Creo i sottotitoli…', async () => { snap(); const h = await captions(); changed(); if (h !== 'exact') note('Sottotitoli creati dal copione con tempi stimati: controlla la sincronia.'); });
async function voiceFromScript(voice) { const raw = mono(await decode(await api('tts', { text: P.project.script, voice }))); await setVoice(raw, 'generata'); }

// Sottotitoli: dalla trascrizione se disponibile, altrimenti dal copione distribuito sulla durata della voce
export function group(words) {
  const out = []; let c = null;
  for (const w of words) {
    if (c && (c.text.length + w.text.length > 26 || w.start - c.end > 0.6 || /[.!?…]$/.test(c.text))) { out.push(c); c = null; }
    c = c ? { ...c, end: w.end, text: c.text + ' ' + w.text } : { ...w };
  }
  if (c) out.push(c);
  out.forEach((x, i) => { x.end = Math.min(out[i + 1]?.start ?? Infinity, x.end + 0.35); });
  return out;
}
async function captions() {
  if (!P.voice) throw new Error('Non c’è ancora una voce.');
  let words, how = 'exact', why;
  try { words = (await api('transcribe', wav(P.voice.out))).words; } catch (e) { why = e; }
  if (!words?.length) {
    const w = P.project.script.split(/\s+/).filter(Boolean); if (!w.length) throw why || new Error('Non ho riconosciuto parole nella voce e manca il copione.');
    const len = w.map((x) => x.length + 2 + (/[.!?,;:]$/.test(x) ? 5 : 0)), sum = len.reduce((a, b) => a + b, 0), sec = P.voice.out.length / SR; let t = 0;
    words = w.map((text, i) => { const start = t; t += len[i] / sum * sec; return { text, start, end: t }; }); how = 'estimate';
  }
  P.project.captions = group(words); P.project.look.captions = true; return how;
}

/* ── musica ── */
$('m-file').onchange = async () => { const f = $('m-file').files[0]; $('m-file').value = ''; if (!f) return; try { const buffer = await decode(await f.arrayBuffer()); edit(() => { P.music = { name: f.name, blob: f, buffer }; }); } catch { note('Non riesco ad aprire questo file audio.'); } };
$('m-del').onclick = () => edit(() => { P.music = null; });

/* ── agente ── */
function sheet(times) {
  const [W, H] = FORMATS[P.project.format], k = 420 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k), cols = Math.min(3, times.length), out = el('canvas', { width: cols * w, height: Math.ceil(times.length / cols) * h }), x = out.getContext('2d'), f = el('canvas', { width: W, height: H }), fx = f.getContext('2d');
  times.forEach((t, i) => { draw(fx, W, H, t, P); x.drawImage(f, i % cols * w, Math.floor(i / cols) * h, w, h); });
  return out.toDataURL('image/jpeg', 0.8).split(',')[1];
}
const DOING = { set_reel: 'Monto le scene…', update_scene: 'Ritocco una scena…', set_look: 'Sistemo l’aspetto…', write_script: 'Scrivo il copione…', generate_voice: 'Genero la voce…', enhance_voice: 'Miglioro la voce…', fit_to_voice: 'Sincronizzo con la voce…', make_captions: 'Creo i sottotitoli…', look_at_frames: 'Controllo il risultato…' };
const status = (t) => { $('status').textContent = DOING[t] || t; };
const agent = new Agent({ P, api, changed, sheet, voiceFromScript, setLevel, captions, status });
function bubble(who, t) { const b = el('div', { className: 'b ' + who, textContent: t }); $('chat').append(b); b.scrollIntoView({ block: 'nearest' }); return b; }
function hello() { bubble('ai', 'Ciao! Carica le foto e dimmi che reel vuoi: argomento, a chi è rivolto e quanto deve durare. Al montaggio penso io.'); }
let ctrl = null;
$('ask').onsubmit = async (e) => {
  e.preventDefault(); if (ctrl) return ctrl.abort();
  const text = $('msg').value.trim(); if (!text) return;
  $('msg').value = ''; bubble('me', text); snap(); ctrl = new AbortController(); $('send').textContent = 'Ferma'; $('studio').classList.add('working'); status('Ci penso…');
  try { await agent.run(text, $('ai').value, ctrl.signal, (t) => bubble('ai', t)); }
  catch (err) { if (err.name === 'AbortError') bubble('ai', 'Mi sono fermato.'); else { bubble('err', err.message); $('msg').value ||= text; } }
  finally { ctrl = null; $('send').textContent = 'Invia'; $('studio').classList.remove('working'); status(''); }
};
$('msg').onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!ctrl) $('ask').requestSubmit(); } };

/* ── esportazione ── */
let ex = null;
$('export').onclick = async () => {
  if (ex) return ex.abort(); if (!P.project.scenes.length) return note('Il montaggio è vuoto.');
  stop(); ex = new AbortController(); $('studio').classList.add('working');
  const frozen = { ...P, project: structuredClone(P.project) };
  try {
    const { blob, standard } = await exportVideo(frozen, audio(), (k) => { $('export').textContent = `Annulla (${Math.round(k * 100)}%)`; }, ex.signal);
    const a = el('a', { href: URL.createObjectURL(blob), download: (P.project.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'reel') + '.mp4' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    note(standard ? 'Video pronto: lo trovi nei download.' : 'Video creato, ma questo browser non usa il formato richiesto dai social. Per pubblicarlo riesportalo con Chrome su Windows o Mac.');
  } catch (e) { if (e.name !== 'AbortError') note('Esportazione non riuscita: ' + e.message); }
  finally { ex = null; $('export').textContent = 'Scarica video'; $('studio').classList.remove('working'); }
};

/* ── avvio ── */
async function start() {
  $('login').hidden = true; $('studio').hidden = false; $('who').textContent = sess.email;
  try {
    const s = await api('status'); for (const o of $('ai').options) { o.disabled = !s.providers[o.value]; if (o.disabled) o.textContent = o.textContent.replace(/ \(.*/, '') + ' (manca la chiave)'; }
    const ok = [...$('ai').options].find((o) => !o.disabled); if (ok) $('ai').value = ok.value; else bubble('err', 'Nessuna intelligenza artificiale è configurata: manca la chiave.');
  } catch (e) { if (sess) bubble('err', e.message + ' Puoi comunque montare a mano.'); }
}
$('login-f').onsubmit = async (e) => { e.preventDefault(); $('login-msg').textContent = ''; try { await auth('password', { email: $('em').value.trim(), password: $('pw').value }); $('pw').value = ''; start(); } catch { $('login-msg').textContent = 'Email o password non corretti.'; } };
$('out').onclick = logout;
P.logo = new Image(); P.logo.src = '../img/logo.png'; await P.logo.decode();
await restore(); hello(); render(); if (sess) start(); else $('login').hidden = false;
