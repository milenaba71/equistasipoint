import { SR, VOICE_AT, decode, mono, enhance, normalize, mix, wav } from './audio.js';
import { FORMATS, total, draw, exportVideo, clips, seek } from './render.js';
import { Agent, cleanScene, num } from './agent.js?v=1798129837';

import { Projects } from './projects.js?v=1798129837';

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
  let r; try { r = await fetch(SB + '/functions/v1/studio-agent?action=' + action, { method: 'POST', signal, headers: { apikey: KEY, Authorization: 'Bearer ' + sess.at, 'Content-Type': blob ? body.type || 'audio/wav' : 'application/json' }, body: blob ? body : JSON.stringify(body || {}) }); }
  catch (e) { if (e.name === 'AbortError') throw e; throw new Error('Non riesco a collegarmi al servizio. Controlla la connessione e riprova.'); }
  if (r.ok) return r.headers.get('content-type')?.includes('json') ? r.json() : /^(hf|p)_file$/.test(action) ? r.blob() : r.arrayBuffer();
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) { logout(); throw new Error('Sessione scaduta: entra di nuovo.'); }
  if (r.status === 403) throw new Error('Questo account non è abilitato.');
  throw new Error(r.status === 404 ? 'Il servizio dell’agente non è ancora attivo.' : d.error || 'Errore ' + r.status);
}
function logout() { saveSess(null); styles.clear(); stop(); $('studio').hidden = true; $('login').hidden = false; }

/* ── progetto ── */
// Pronuncia: righe «parola = come si dice». Vale solo per la voce, mai per testi a schermo e sottotitoli; si ricorda per i prossimi reel.
const SAY = 'Equistasi = Equistàsi', mySay = () => { try { return localStorage.getItem('eq-studio-pronuncia') ?? SAY; } catch { return SAY; } };
const blank = () => ({ title: 'Nuovo reel', format: '9:16', scenes: [], script: '', acted: '', say: mySay(), captions: [], look: { accent: '#FADC00', card: '#23266f', logo: true, captions: true, music: 0.35 } });
const P = { project: blank(), media: new Map(), voice: null, music: null, logo: null, hf: null, style: null };
let nextId = 1, undo = [], audioCache = null;
const snap = () => { undo.push({ project: structuredClone(P.project), voice: P.voice, music: P.music }); if (undo.length > 40) undo.shift(); $('undo').disabled = false; };

const db = new Promise((ok, no) => { const r = indexedDB.open('equistasi-studio', 1); r.onupgradeneeded = () => r.result.createObjectStore('s'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(async () => {
  try { const t = (await db).transaction('s', 'readwrite');
    t.objectStore('s').put({ project: P.project, nextId, media: [...P.media.values()].map(({ id, name, blob, video }) => ({ id, name, blob, clip: !!video })), voice: P.voice, music: P.music && { name: P.music.name, blob: P.music.blob } }, 'reel');
    t.onabort = () => note('Il lavoro non si salva su questo computer (spazio insufficiente).');
  } catch { /* navigazione privata: si lavora senza salvataggio */ } }, 500); };
async function restore() {
  let d; try { d = await new Promise(async (ok, no) => { const r = (await db).transaction('s').objectStore('s').get('reel'); r.onsuccess = () => ok(r.result); r.onerror = no; }); } catch { return; }
  if (!d) return;
  for (const m of d.media) { try { await putMedia(m.id, m.name, m.blob, m.clip); } catch { /* foto illeggibile */ } }
  nextId = d.nextId; P.project = { acted: '', say: mySay(), ...d.project }; P.project.scenes = P.project.scenes.filter((s) => s.media_id === 'card' || P.media.has(s.media_id)); P.voice = d.voice; $('v-who').value = P.voice?.who || (P.voice?.source === 'Julian emozionale' || P.project.acted ? 'julian_emozionale' : 'julian_normale');
  if (d.music) try { P.music = { ...d.music, buffer: await decode(await d.music.blob.arrayBuffer()) }; } catch { /* musica illeggibile */ }
}

function canvasOf(src, max) { const k = Math.min(1, max / Math.max(src.width, src.height)), c = el('canvas', { width: Math.max(1, Math.round(src.width * k)), height: Math.max(1, Math.round(src.height * k)) }), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height); return c; }
// Su iPhone un video non carica i fotogrammi finché non parte o non ci si sposta dentro: si fa partire muto e si ferma subito.
async function openClip(blob) {
  const v = el('video', { muted: true, playsInline: true, preload: 'auto' }); let err = false, nudged = false;
  v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.onerror = () => { err = true; };
  v.src = URL.createObjectURL(blob); v.load(); let played = false; v.play().then(() => { played = true; }, () => { /* risparmio energetico: ci pensa lo spostamento */ });
  const t0 = Date.now();
  while (!(v.readyState >= 2 && v.videoWidth && Number.isFinite(v.duration))) {
    if (err || Date.now() - t0 > 20000) { v.pause(); URL.revokeObjectURL(v.src); throw new Error(err ? 'Il browser non riesce ad aprire questo video.' : 'Il telefono non apre questo video. Se è attivo il «Risparmio energetico» disattivalo, oppure usa Chrome su un computer.'); }
    if (!played && !nudged && v.readyState >= 1 && Date.now() - t0 > 400) { nudged = true; v.currentTime = 0.01; }
    await nap(60);
  }
  v.pause(); return v;
}
async function putMedia(id, name, blob, clip) {
  const video = clip ? await openClip(blob) : null, full = video ? el('canvas', { width: video.videoWidth, height: video.videoHeight }) : await createImageBitmap(blob); if (video) full.getContext('2d').drawImage(video, 0, 0);
  const bitmap = canvasOf(full, 2400); full.close?.();
  const a = canvasOf(bitmap, 120), blur = el('canvas', { width: a.width, height: a.height }), x = blur.getContext('2d'); x.filter = 'blur(5px)'; x.drawImage(a, -6, -6, a.width + 12, a.height + 12);
  P.media.set(id, { id, name, blob, video, seconds: video?.duration, bitmap, blur, small: canvasOf(bitmap, 768).toDataURL('image/jpeg', 0.75).split(',')[1], thumb: canvasOf(bitmap, 200).toDataURL('image/jpeg', 0.7) });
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
const followers = () => [...P.media.values()].filter((m) => m.video);
function follow() { const on = clips(pos, P); for (const m of followers()) if (!on.some((o) => o.m === m)) m.video.pause(); for (const { m, at } of on) { const v = m.video, end = at >= m.seconds - 0.06; if (Math.abs(v.currentTime - at) > 0.2) v.currentTime = at; if (end) v.pause(); else if (v.paused) v.play().catch(() => {}); } }
function paint() { if (playing) follow(); else if (followers().length) { const at = pos; seek(at, P).then(() => { if (!playing && pos === at) show(); }); } show(); }
function show() { const [W, H] = FORMATS[P.project.format]; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } draw(cx, W, H, pos, P); $('seek').value = pos; $('time').textContent = `${pos.toFixed(1)} / ${total(P.project).toFixed(1)} s`; }
function tick() { if (!playing) return; pos = Math.max(0, ac.currentTime - t0); if (pos >= total(P.project)) { stop(); pos = 0; paint(); return; } paint(); requestAnimationFrame(tick); }
function stop() { playing = false; try { src?.stop(); } catch { /* già fermo */ } src = null; followers().forEach((m) => m.video.pause()); $('play').textContent = '▶ Anteprima'; }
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
  $('media').replaceChildren(...[...P.media.values()].map((m) => el('div', { className: m.video ? 'ph clip' : 'ph' }, el('img', { src: m.thumb, alt: m.name }),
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
  $('script').value = p.script; $('v-say').value = p.say; const warm = $('v-who').value === 'julian_emozionale'; $('v-acted-box').hidden = !warm; $('v-acted').value = warm ? retone(p.acted, p.script) : '';
  const old = P.voice?.spoken && P.voice.spoken !== spoken(P.voice.who); $('v-old').hidden = !old; $('v-gen').textContent = P.voice?.spoken ? 'Rifai la voce con questo testo' : 'Fai leggere il copione'; $('v-gen').classList.toggle('primary', !!old); $('v-box').hidden = !P.voice;
  if (P.voice) { $('v-info').textContent = `${P.voice.source === 'registrata' ? 'Voce registrata' : P.voice.source === 'file' ? 'Voce da file' : P.voice.source === 'generata' ? 'Voce generata' : P.voice.source} · ${(P.voice.raw.length / SR).toFixed(1)} s`; $('level').value = P.voice.level; }
  $('m-info').textContent = P.music ? P.music.name : 'Nessuna musica'; $('m-del').hidden = !P.music;
  $('m-vol').value = p.look.music; $('l-logo').checked = p.look.logo; $('l-cap').checked = p.look.captions; $('l-acc').value = p.look.accent; $('l-card').value = p.look.card;
  paint();
}
$('title').onchange = () => edit(() => { P.project.title = $('title').value.trim().slice(0, 80) || 'Reel'; });
$('format').onchange = () => edit(() => { P.project.format = $('format').value; });
$('script').onchange = () => edit(() => { P.project.script = tidy($('script').value); });
$('v-acted').onchange = () => edit(() => { P.project.acted = $('v-acted').value.trim(); if (plain(P.project.acted) !== plain(P.project.script)) P.project.script = tidy(untone(P.project.acted)); });   // parole corrette qui → corrette anche nel copione
$('v-say').onchange = () => edit(() => { P.project.say = $('v-say').value.trim(); try { localStorage.setItem('eq-studio-pronuncia', P.project.say); } catch { /* solo per questo reel */ } });
$('v-who').onchange = () => render();
$('m-vol').onchange = () => edit(() => { P.project.look.music = +$('m-vol').value; });
$('l-logo').onchange = () => edit(() => { P.project.look.logo = $('l-logo').checked; });
$('l-cap').onchange = () => edit(() => { P.project.look.captions = $('l-cap').checked; });
$('l-acc').onchange = () => edit(() => { P.project.look.accent = $('l-acc').value; });
$('l-card').onchange = () => edit(() => { P.project.look.card = $('l-card').value; });
$('add-card').onclick = () => edit(() => P.project.scenes.push(cleanScene({ media_id: 'card', text: 'Scopri di più su equistasi.com' }, P.media)));
$('undo').onclick = () => { const u = undo.pop(); if (u) Object.assign(P, u); $('undo').disabled = !undo.length; changed(); };
$('new').onclick = () => { if (!confirm('Inizio un nuovo reel? Foto, voce e montaggio attuali verranno tolti da questo computer.')) return; ctrl?.abort(); P.project = blank(); P.media.clear(); P.voice = P.music = null; undo = []; $('undo').disabled = true; pos = 0; agent.reset(); styles.apply(); $('chat').replaceChildren(); hello(); changed(); };
$('files').onchange = async () => { const f = [...$('files').files]; $('files').value = ''; await addFiles(f); };
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => { e.preventDefault(); if (!$('studio').hidden) addFiles([...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'))); });

/* ── voce ── */
async function busy(b, label, f) { let t = b.textContent; b.disabled = true; b.textContent = label; try { await f(); } catch (e) { if (e.name !== 'AbortError') note(e.message); } finally { b.disabled = false; if (b.textContent === label) b.textContent = t; } }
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
// Julian, la voce dell'ufficio: la stessa voce Higgsfield con due letture diverse
const JULIAN = { voice_type: 'preset', voice_id: '95429266-c0ac-4137-a209-63b8812b0f23' };
const plain = (t) => t.replace(/\[[^\]]*\]/g, ' ').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '');
const untone = (t) => t.replace(/\[[^\]]*\]/g, ' ').replace(/[ \t]+/g, ' ').replace(/ ([.,;:!?])/g, '$1').trim();
const tidy = (t) => t.replace(/equist[aàá]['’´`]?si/gi, 'Equistasi');           // l'accento va nella pronuncia, non nel testo che si legge a schermo
// Riporta le indicazioni di tono sul testo corretto: ogni indicazione resta davanti alla stessa parola (o al punto in cui stava)
function retone(acted, script) {
  script = script.trim(); if (!script) return ''; if (!acted) return '[warmly] ' + script;
  const A = [], tail = []; let tags = [];
  for (const x of acted.match(/\[[^\]]*\]|[^\s\[]+/g) || []) if (x[0] === '[') tags.push(x); else if (plain(x)) { A.push({ w: plain(x), tags }); tags = []; }
  tail.push(...tags);
  const parts = script.split(/(\s+)/), B = parts.flatMap((x, i) => plain(x) ? [{ w: plain(x), i }] : []), n = A.length, m = B.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i].w === B[j].w ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const put = (j, t) => { if (!t.length) return; if (j < m) parts[B[j].i] = t.join(' ') + ' ' + parts[B[j].i]; else tail.unshift(...t); };
  let i = 0, j = 0, wait = [];
  while (i < n) {
    if (j < m && A[i].w === B[j].w) { put(j, [...wait, ...A[i].tags]); wait = []; i++; j++; }
    else if (j < m && L[i][j + 1] > L[i + 1][j]) { if (wait.length) { put(j, wait); wait = []; } j++; }
    else { wait.push(...A[i].tags); i++; if (j < m && wait.length && (i >= n || A[i].w !== B[j].w)) { put(j, wait); wait = []; } }
  }
  put(j, wait); return parts.join('') + (tail.length ? ' ' + tail.join(' ') : '');
}
// Quello che la voce riceve davvero: toni (solo emozionale) e pronuncia
function spoken(voice) {
  let t = tidy(voice === 'julian_emozionale' ? retone(P.project.acted, P.project.script) : P.project.script.trim());
  for (const l of P.project.say.split('\n')) {
    const [a, b] = l.split('=').map((x) => x.trim()); if (!a || !b) continue;
    t = t.replace(new RegExp('(^|[^\\p{L}\\p{N}])' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[^\\p{L}\\p{N}])', 'giu'), (_, p) => p + b);
  }
  return t;
}
async function voiceFromScript(voice, acted, signal) {
  if (/^julian/.test(voice)) {
    if (!P.hf?.connected) throw new Error('Per usare Julian va prima collegato Higgsfield, dal riquadro «Higgsfield».');
    const warm = voice === 'julian_emozionale', script = P.project.script.trim();
    if (warm && acted && plain(acted) !== plain(script)) throw new Error('acted_text deve avere le stesse parole del copione: cambiano solo le indicazioni tra parentesi quadre.');
    if (warm && acted) P.project.acted = acted;
    const text = spoken(voice);
    const name = warm ? 'Julian emozionale' : 'Julian', r = await ordered('generate_audio', { params: warm ? { model: 'elevenlabs_v4', prompt: text, dialogue: [{ text, ...JULIAN }] } : { model: 'text2speech_v2', variant: 'elevenlabs', prompt: text, ...JULIAN } }, { why: 'Voce: ' + name, use_audio_as: 'voice', source: name }, name, null, signal);
    if (!r.voice) throw new Error(r.text); Object.assign(P.voice, { spoken: text, who: voice }); $('v-who').value = voice; return;
  }
  if (!P.tts) throw new Error('Questa voce non è attiva: usa Julian.');
  const raw = mono(await decode(await api('tts', { text: P.project.script, voice }))); await setVoice(raw, 'generata');
}
$('v-gen').onclick = () => busy($('v-gen'), 'Preparo la voce…', async () => { if (ctrl) throw new Error('Aspetta che l’agente finisca.'); if (!P.project.script.trim()) throw new Error('Prima scrivi il copione.'); P.project.script = tidy(P.project.script); snap();
  const before = P.voice, subs = P.project.captions.length > 0; try { await voiceFromScript($('v-who').value, null, new AbortController().signal); } finally { status(''); }
  // correzione di una voce già montata: scene e sottotitoli si riallineano da soli
  if (before && P.project.scenes.length) { let ok = true; try { agent.fit(); } catch (e) { ok = false; note(e.message); } if (subs) await captions(); if (ok) note('Voce rifatta: ho riallineato scene' + (subs ? ' e sottotitoli.' : '.')); }
  changed(); render(); });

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
async function sheet(times) {
  stop();
  const [W, H] = FORMATS[P.project.format], k = 420 / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k), cols = Math.min(3, times.length), out = el('canvas', { width: cols * w, height: Math.ceil(times.length / cols) * h }), x = out.getContext('2d'), f = el('canvas', { width: W, height: H }), fx = f.getContext('2d');
  for (const [i, t] of times.entries()) { await seek(t, P); draw(fx, W, H, t, P); x.drawImage(f, i % cols * w, Math.floor(i / cols) * h, w, h); }
  return out.toDataURL('image/jpeg', 0.8).split(',')[1];
}
/* ── Higgsfield: account condiviso, ogni spesa confermata dalla persona ── */
async function hfStatus() {
  try { P.hf = await api('hf_status'); } catch { P.hf = null; }
  const h = P.hf; $('hf-info').textContent = !h ? 'Non disponibile in questo momento.' : h.connected ? `Collegato all’account di ${h.by}. Oggi usati ${h.used} crediti su ${h.limit}.` : 'Non collegato. Chi ha l’account Higgsfield lo collega una volta: poi tutto l’ufficio può creare immagini, video, voci e musica con i suoi crediti.';
  $('hf-go').hidden = !h || h.connected; $('hf-own').hidden = !h?.mine; if (h) $('hf-lim').value = h.limit;
}
$('hf-go').onclick = () => busy($('hf-go'), 'Apro Higgsfield…', async () => { location.href = (await api('hf_connect')).url; });
$('hf-lim').onchange = async () => { try { await api('hf_limit', { limit: +$('hf-lim').value }); note('Tetto giornaliero aggiornato.'); } catch (e) { note(e.message); } hfStatus(); };
$('hf-off').onclick = async () => { if (!confirm('Scollego il tuo account Higgsfield? L’ufficio non potrà più usare i tuoi crediti.')) return; try { await api('hf_disconnect'); } catch (e) { note(e.message); } hfStatus(); };
const NAMES = { generate_image: 'un’immagine', generate_video: 'un video', generate_audio: 'un audio', upscale_image: 'un ingrandimento dell’immagine', upscale_video: 'un miglioramento del video', remove_background: 'lo sfondo rimosso', outpaint_image: 'un’immagine più ampia', reframe: 'un video in un altro formato', voice_change: 'una nuova voce sul video' };
function confirmCost(q, why, pic, signal) {
  return new Promise((ok, no) => {
    const b = bubble('ai', ''), end = (v) => { signal.removeEventListener('abort', stopIt); b.querySelectorAll('button').forEach((x) => x.remove()); b.append(el('b', { textContent: v ? 'Confermato' : 'Non avviato' })); ok(v); }, stopIt = () => { end(false); no(new DOMException('', 'AbortError')); };
    const known = q.credits !== null, over = known ? q.credits > q.left : q.left <= 0, extra = [q.count > 1 && q.count + ' varianti', q.seconds && q.seconds + ' secondi', q.model && q.model !== 'auto' && q.model].filter(Boolean).join(', ');
    b.append(...(pic ? [el('img', { src: pic, alt: '', className: 'askpic' })] : []), el('p', {}, el('b', { textContent: why || 'Richiesta a Higgsfield' })),
      el('p', { textContent: `Creo ${NAMES[q.tool] || 'con lo strumento «' + q.tool + '»'}${extra ? ' (' + extra + ')' : ''}. ` + (known ? `Costa ${q.credits} crediti Higgsfield` : 'Higgsfield non dice prima quanto costa') + ` (oggi ne restano ${q.left}).` + (over ? ' Supera il tetto di oggi.' : '') }),
      el('details', {}, el('summary', { textContent: 'Dettagli' }), el('p', { className: 'muted', textContent: q.detail })),
      el('div', { className: 'line' }, el('button', { type: 'button', className: 'primary', textContent: known ? `Sì, usa ${q.credits} crediti` : 'Sì, procedi', disabled: over, onclick: () => end(true) }), el('button', { type: 'button', textContent: 'No', onclick: () => end(false) })));
    b.scrollIntoView({ block: 'nearest' }); signal.addEventListener('abort', stopIt); status('Aspetto la tua conferma…');
  });
}
const nap = (ms) => new Promise((z) => setTimeout(z, ms));
async function hfUpload(m, crop) {            // una foto o clip del progetto diventa un file sull'account; si carica una volta sola
  if (!crop && m.remote) return m.remote;
  const blob = m.video ? new Blob([m.blob], { type: 'video/mp4' }) : await new Promise((ok) => (crop || canvasOf(m.bitmap, 2048)).toBlob(ok, 'image/jpeg', 0.92));
  if (blob.size > 24e6) throw new Error('Il file è troppo grande per Higgsfield da qui (massimo 24 MB).');
  const id = (await api('hf_upload', blob)).media_id; if (!crop) m.remote = id; return id;
}
async function withMedia(v) {                 // «f1» nei parametri → il file caricato
  if (Array.isArray(v)) return Promise.all(v.map(withMedia));
  if (v && typeof v === 'object') return Object.fromEntries(await Promise.all(Object.entries(v).map(async ([k, x]) => [k, await withMedia(x)])));
  return typeof v === 'string' && P.media.has(v) ? hfUpload(P.media.get(v)) : v;
}
const firstPic = (v) => { const id = JSON.stringify(v).match(/"(f\d+)"/)?.[1]; return P.media.get(id)?.thumb; };
async function bring(job, as, name, source = 'generata') {         // risultato di Higgsfield → progetto
  return bringBlob(await api('hf_file', { job_id: job }), as, name, source, job);
}
async function bringBlob(blob, as, name, source, job) {
  if (blob.type.startsWith('audio/')) {
    const buffer = await decode(await blob.arrayBuffer());
    if (as === 'music') P.music = { name, blob, buffer }; else await setVoice(mono(buffer), source);
    return { audio: as === 'music' ? 'Musica aggiunta.' : 'Voce aggiunta.', voice: as !== 'music' };
  }
  const id = 'f' + nextId++; await putMedia(id, name, blob, blob.type.startsWith('video/')); if (job) P.media.get(id).job = job; return { id };
}
async function ordered(tool, args, a, name, pic, signal) {
  const r = await api('hf_call', { tool, arguments: args }, signal); if (!r.confirm) return { text: r.text };
  if (!await confirmCost(r.confirm, a.why, pic, signal)) throw new Error('La persona non ha confermato: non riproporlo, continua con quello che c’è.');
  const s = await api('hf_start', { id: r.confirm.id }), t0 = Date.now(); hfStatus();      // da qui i crediti sono spesi: non si interrompe a metà
  if (!s.jobs) return { text: 'Eseguito. Risposta di Higgsfield: ' + s.text };
  let j; for (let bad = 0; ;) {
    status(`Higgsfield sta lavorando… ${Math.round((Date.now() - t0) / 1000)} s`);
    try { j = await api('hf_jobs', { id: r.confirm.id }); bad = 0; if (j.done) break; } catch (e) { if (++bad > 5) throw e; }
    if (Date.now() - t0 > 20 * 60000) throw new Error('Ci sta mettendo troppo: quando è pronto si riprende con import_from_higgsfield. Lavori: ' + (j?.jobs || []).map((x) => x.job_id).join(', '));
    await nap(3000);
  }
  const added = [], said = []; let voice = false;
  for (const x of j.jobs) {
    if (!x.ready) { said.push(`Non riuscito (${x.status}${x.error ? ': ' + x.error : ''}).`); continue; }
    try { const f = await bring(x.job_id, a.use_audio_as, name, a.source); voice ||= f.voice; if (f.id) { added.push(f.id); said.push(`Aggiunto "${f.id}" (job_id ${x.job_id}).`); } else said.push(f.audio); }
    catch (e) { said.push(`Creato ma non importato (job_id ${x.job_id}): ${e.message}`); }
  }
  hfStatus(); return { text: said.join(' '), added, voice };
}
async function higgsfield(what, a, signal) {
  if (what === 'higgsfield_tools') return api('hf_tools', a, signal);
  if (what === 'import_from_higgsfield') { const f = await bring(a.job_id, a.use_audio_as, 'Da Higgsfield'); return { text: f.id ? `Aggiunto "${f.id}".` : f.audio, added: f.id ? [f.id] : [] }; }
  if (what === 'higgsfield') return ordered(a.tool, await withMedia(a.arguments || {}), a, String(a.why || 'Creato con l’IA').slice(0, 60), firstPic(a.arguments || {}), signal);
  const m = P.media.get(a.media_id); if (!m || m.video) throw new Error('Serve l’id di una foto caricata.');
  const [W, H] = FORMATS[P.project.format], w = W > H ? 1280 : 720, h = Math.round(w * H / W), c = el('canvas', { width: w, height: h }), k = Math.max(w / m.bitmap.width, h / m.bitmap.height), x = c.getContext('2d');
  x.imageSmoothingQuality = 'high'; x.drawImage(m.bitmap, (w - m.bitmap.width * k) / 2, (h - m.bitmap.height * k) / 2, m.bitmap.width * k, m.bitmap.height * k);
  const value = await hfUpload(m, c), high = a.quality === 'alta';
  return ordered('generate_video', { params: { model: high ? 'auto' : 'grok_video_v15_lite', prompt: String(a.motion_prompt || '').slice(0, 1500), duration: Math.round(num(a.duration, 4, 10, 5)), resolution: '720p', aspect_ratio: { '9:16': '9:16', '4:5': '3:4', '1:1': '1:1', '16:9': '16:9' }[P.project.format],
    ...(high ? { mode: 'omni_reference', generate_audio: false } : {}), medias: [{ value, role: 'start_image' }] } }, { why: 'Animo questa foto' }, m.name + ' (animata)', m.thumb, signal);
}
function strip(list) { const c = el('canvas', { width: 384 * list.length, height: 512 }), x = c.getContext('2d'); list.forEach((m, i) => { const k = Math.min(384 / m.bitmap.width, 512 / m.bitmap.height); x.drawImage(m.bitmap, i * 384, 0, m.bitmap.width * k, m.bitmap.height * k); }); return c.toDataURL('image/jpeg', 0.8).split(',')[1]; }
const DOING = { use_project_material: 'Prendo il materiale del progetto…', set_reel: 'Monto le scene…', update_scene: 'Ritocco una scena…', set_look: 'Sistemo l’aspetto…', write_script: 'Scrivo il copione…', generate_voice: 'Genero la voce…', enhance_voice: 'Miglioro la voce…', fit_to_voice: 'Sincronizzo con la voce…', make_captions: 'Creo i sottotitoli…', look_at_frames: 'Controllo il risultato…', animate_photo: 'Preparo l’animazione…', higgsfield: 'Chiedo a Higgsfield…', higgsfield_tools: 'Cerco lo strumento giusto…', import_from_higgsfield: 'Prendo il lavoro da Higgsfield…' };
const status = (t) => { $('status').textContent = DOING[t] || t; };
const agent = new Agent({ P, api, changed, sheet, higgsfield, strip, voiceFromScript, setLevel, captions, status,
  async material(ids, signal) {
    const got = [], added = []; if (!P.style) throw new Error('Nessun progetto scelto.');
    for (const id of ids) {
      signal.throwIfAborted(); const m = P.style.card.material.find((x) => x.id === id); if (!m) { got.push(`"${id}" non è nella scheda.`); continue; }
      if (m.kind !== 'music' && P.media.size >= 30) { got.push('Il reel ha già 30 elementi.'); break; }
      try { const f = await bringBlob(await api('p_file', { project: P.style.id, item: id }, signal), 'music', m.name, undefined, m.job_id); if (f.id) added.push(f.id); got.push(`${m.name}: ${f.id ? 'aggiunto come "' + f.id + '"' : f.audio}`); }
      catch (e) { if (e.name === 'AbortError') throw e; got.push(`${m.name}: ${e.message}`); }
    }
    return { text: got.join(' '), added };
  } });
const styles = new Projects({ P, api, note, el, sheet, openPic: async (blob) => { await putMedia('_', '', blob, blob.type.startsWith('video/')); const m = P.media.get('_'); P.media.delete('_'); return m; }, decode, canvasOf,
  picked(p) { if (p && !P.project.scenes.length) { const c = p.card; P.project.format = c.format; P.project.look.accent = c.accent; P.project.look.card = c.card; changed(); } } });
function bubble(who, t) { const b = el('div', { className: 'b ' + who, textContent: t }); $('chat').append(b); b.scrollIntoView({ block: 'nearest' }); return b; }
function hello() { bubble('ai', 'Ciao! Carica le foto e dimmi che reel vuoi: argomento, a chi è rivolto e quanto deve durare. Al montaggio penso io. Con Higgsfield collegato posso anche creare immagini, video, voci e musica, o riprendere i lavori già fatti.'); }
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
  stop(); ex = new AbortController(); $('play').disabled = $('seek').disabled = true; $('studio').classList.add('working');
  const frozen = { ...P, project: structuredClone(P.project) };
  try {
    const { blob, standard } = await exportVideo(frozen, audio(), (k) => { $('export').textContent = `Annulla (${Math.round(k * 100)}%)`; }, ex.signal);
    const a = el('a', { href: URL.createObjectURL(blob), download: (P.project.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'reel') + '.mp4' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    note(standard ? 'Video pronto: lo trovi nei download.' : 'Video creato, ma questo browser non usa il formato richiesto dai social. Per pubblicarlo riesportalo con Chrome su Windows o Mac.');
  } catch (e) { if (e.name !== 'AbortError') note('Esportazione non riuscita: ' + e.message); }
  finally { ex = null; $('play').disabled = $('seek').disabled = false; $('export').textContent = 'Scarica video'; $('studio').classList.remove('working'); }
};

/* ── avvio ── */
async function start() {
  $('login').hidden = true; $('studio').hidden = false; $('who').textContent = sess.email;
  const back = new URLSearchParams(location.search);           // ritorno da Higgsfield dopo l'autorizzazione
  if (back.has('state')) { history.replaceState(null, '', location.pathname); if (back.get('code')) try { await api('hf_finish', { code: back.get('code'), state: back.get('state') }); note('Account Higgsfield collegato.'); } catch (e) { note(e.message); } else note('Collegamento con Higgsfield annullato.'); }
  hfStatus(); styles.load();
  try {
    const s = await api('status'); P.tts = s.voice; const pro = $('level').querySelector('[value=ai]'); pro.disabled = !s.voice; if (!s.voice) pro.textContent = 'Professionale IA (manca la chiave)'; for (const o of $('ai').options) { o.disabled = !s.providers[o.value]; if (o.disabled) o.textContent = o.textContent.replace(/ \(.*/, '') + ' (manca la chiave)'; }
    const ok = [...$('ai').options].find((o) => !o.disabled); if (ok) $('ai').value = ok.value; else bubble('err', 'Nessuna intelligenza artificiale è configurata: manca la chiave.');
  } catch (e) { if (sess) bubble('err', e.message + ' Puoi comunque montare a mano.'); }
}
$('login-f').onsubmit = async (e) => { e.preventDefault(); $('login-msg').textContent = ''; try { await auth('password', { email: $('em').value.trim(), password: $('pw').value }); $('pw').value = ''; start(); } catch { $('login-msg').textContent = 'Email o password non corretti.'; } };
$('out').onclick = logout;
P.logo = new Image(); P.logo.src = '../img/logo.png'; await P.logo.decode();
await restore(); hello(); render(); if (sess) start(); else $('login').hidden = false;
