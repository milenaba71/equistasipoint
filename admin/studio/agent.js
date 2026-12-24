// L'agente: manda la richiesta al modello scelto, esegue gli strumenti sul progetto e continua finché ha finito.
import { FORMATS, total } from './render.js';
import { SR } from './audio.js';

const MOTIONS = ['zoom_in', 'zoom_out', 'pan_left', 'pan_right', 'pan_up', 'pan_down', 'still'];
const one = (v, list, def) => list.includes(v) ? v : def;
export const num = (v, a, b, def) => { v = Number(v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : def; };
const HEX = /^#[0-9a-f]{6}$/i;

export function cleanScene(s, media, old = {}) {
  const v = { ...old, ...s };
  if (v.media_id !== 'card' && !media.has(v.media_id)) throw new Error(`La foto "${v.media_id}" non esiste. Disponibili: ${[...media.keys()].join(', ') || 'nessuna'} (oppure "card").`);
  return {
    media_id: v.media_id, duration: Math.round(num(v.duration, 0.8, 15, 3) * 100) / 100, motion: one(v.motion, MOTIONS, 'zoom_in'), fit: one(v.fit, ['cover', 'contain'], 'cover'),
    transition: one(v.transition, ['cut', 'fade', 'slide', 'zoom'], 'fade'), text: String(v.text || '').slice(0, 160), text_position: one(v.text_position, ['top', 'center', 'bottom'], 'center'),
  };
}

export function summary(P) {
  let at = 0; const p = P.project;
  return {
    titolo: p.title, formato: p.format, durata_totale: +total(p).toFixed(2),
    foto: [...P.media.values()].map((m) => ({ id: m.id, nome: m.name, misure: m.bitmap.width + 'x' + m.bitmap.height, ...(m.video ? { tipo: 'video', secondi: +m.seconds.toFixed(1) } : {}) })),
    ...(P.style ? { progetto_scelto: P.style.name } : {}), voce_ia: !!P.tts, higgsfield: !!P.hf?.connected,
    scene: p.scenes.map((s, i) => { const o = { index: i + 1, inizio: +at.toFixed(2), ...s }; at += s.duration; return o; }),
    aspetto: p.look, copione: p.script, ...(p.acted ? { copione_con_toni: p.acted } : {}), pronuncia: p.say,
    voce: P.voice ? { secondi: +(P.voice.raw.length / SR).toFixed(2), origine: P.voice.source, miglioramento: P.voice.level } : null,
    sottotitoli: p.captions.length, musica: P.music ? P.music.name : null,
  };
}

// «Ferma» risponde subito anche se lo strumento è a metà (quello che è già partito su Higgsfield finisce comunque lì)
function stoppable(job, signal) {
  let off; const stop = new Promise((_, no) => { off = () => no(new Error('Interrotto dalla persona.')); signal.addEventListener('abort', off); });
  return Promise.race([job, stop]).finally(() => signal.removeEventListener('abort', off));
}

export class Agent {
  // host: { P, api(action, body), changed(), sheet(times), higgsfield(strumento, args, signal), strip(foto), material(ids, signal), voiceFromScript(voice, testoRecitato, signal), setLevel(level), captions(), status(text) }
  constructor(host) { this.h = host; this.reset(); }
  reset() { this.history = []; this.provider = null; this.seen = new Set(); this.log = []; }

  async tool(name, a, signal) {
    const { P } = this.h, p = P.project;
    if (!a || typeof a !== 'object') throw new Error('Argomenti non leggibili: ripeti la chiamata.');
    switch (name) {
      case 'set_reel': {
        if (!Array.isArray(a.scenes) || !a.scenes.length || a.scenes.length > 40) throw new Error('Servono da 1 a 40 scene.');
        const scenes = a.scenes.map((s) => cleanScene(s, P.media));
        p.title = String(a.title || 'Reel').slice(0, 80); p.format = one(a.format, Object.keys(FORMATS), '9:16'); p.scenes = scenes; break;
      }
      case 'update_scene': {
        const { index, ...rest } = a; if (!p.scenes[index - 1]) throw new Error(`La scena ${index} non esiste: ce ne sono ${p.scenes.length}.`);
        p.scenes[index - 1] = cleanScene(rest, P.media, p.scenes[index - 1]); break;
      }
      case 'set_look': {
        const L = p.look;
        for (const [k, to] of [['accent_color', 'accent'], ['card_color', 'card']]) if (k in a) { if (!HEX.test(a[k])) throw new Error(k + ' deve essere come #FADC00'); L[to] = a[k]; }
        if ('show_logo' in a) L.logo = !!a.show_logo; if ('show_captions' in a) L.captions = !!a.show_captions; if ('music_volume' in a) L.music = num(a.music_volume, 0, 1, L.music); break;
      }
      case 'write_script': p.script = String(a.text || '').slice(0, 3000); if (a.pronunciation) p.say = String(a.pronunciation).slice(0, 1000); break;
      case 'generate_voice': if (!p.script.trim()) throw new Error('Prima scrivi il copione.'); await this.h.voiceFromScript(a.voice, a.acted_text, signal); break;
      case 'enhance_voice': if (!P.voice) throw new Error('Non c’è ancora una voce.'); await this.h.setLevel(one(a.level, ['off', 'light', 'strong', 'ai'], 'light')); break;
      case 'fit_to_voice': this.fit(); break;
      case 'make_captions': { const how = await this.h.captions(); this.h.changed(); return { content: `${p.captions.length} sottotitoli creati ${how === 'exact' ? 'dalla voce' : 'dal copione, con tempi stimati'}.` }; }
      case 'animate_photo': case 'higgsfield': case 'higgsfield_tools': case 'import_from_higgsfield': {
        if (!P.hf?.connected) throw new Error('Higgsfield non è collegato: si collega dal riquadro «Higgsfield».');
        const r = await this.h.higgsfield(name, a, signal); if (!r.added) return { content: r.text };
        r.added.forEach((id) => this.seen.add(id)); this.h.changed();
        const pics = r.added.map((id) => P.media.get(id));
        return { content: r.text + '\nStato: ' + JSON.stringify(summary(P)), ...(pics.length ? { image: pics.length === 1 ? pics[0].small : this.h.strip(pics) } : {}) };
      }
      case 'use_project_material': {
        const r = await this.h.material(Array.isArray(a.ids) ? a.ids.slice(0, 8).map(String) : [], signal); r.added.forEach((id) => this.seen.add(id)); this.h.changed();
        const pics = r.added.map((id) => P.media.get(id));
        return { content: r.text + '\nStato: ' + JSON.stringify(summary(P)), ...(pics.length ? { image: this.h.strip(pics) } : {}) };
      }
      case 'look_at_frames': {
        if (!p.scenes.length) throw new Error('Il montaggio è vuoto.');
        const end = total(p), t = (Array.isArray(a.times) ? a.times : []).slice(0, 6).map((x) => num(x, 0, Math.max(0, end - 0.05), 0));
        if (!t.length) throw new Error('Indica almeno un secondo.');
        return { content: 'Fotogrammi da sinistra a destra, poi a capo: ' + t.map((x) => x + 's').join(', '), image: await this.h.sheet(t) };
      }
      default: throw new Error('Strumento sconosciuto: ' + name);
    }
    this.h.changed();
    return { content: 'Fatto. Stato: ' + JSON.stringify(summary(P)) };
  }

  fit() {
    const { P } = this.h, p = P.project;
    if (!P.voice) throw new Error('Non c’è ancora una voce.'); if (!p.scenes.length) throw new Error('Il montaggio è vuoto.');
    const want = P.voice.raw.length / SR + 1.1, k = want / total(p);
    p.scenes.forEach((s) => { s.duration = Math.round(Math.min(15, Math.max(0.8, s.duration * k)) * 100) / 100; });
    if (total(p) < want - 0.5) throw new Error(`La voce dura ${want.toFixed(1)}s: servono più scene per coprirla (ora ${total(p).toFixed(1)}s).`);
  }

  async run(text, provider, signal, say) {
    const { P } = this.h; let intro = '';
    if (provider !== this.provider) {        // ogni IA ha il suo formato: cambiando, si riparte passando la conversazione come testo
      this.history = []; this.seen = new Set(); this.provider = provider;
      if (this.log.length) intro = '<conversazione_precedente>\n' + this.log.slice(-20).join('\n') + '\n</conversazione_precedente>\n';
    }
    const fresh = [...P.media.values()].filter((m) => !this.seen.has(m.id)).slice(0, 30);
    let input = { text: `${intro}<progetto>${JSON.stringify(summary(P))}</progetto>\n${text}`, images: fresh.map((m) => ({ label: `Foto ${m.id}`, data: m.small })) };
    this.log.push('Ufficio: ' + text);
    for (let n = 0; n < 40; n++) {
      signal.throwIfAborted();
      const r = await this.h.api('step', { provider, history: this.history, ...(P.style ? { project: P.style.id } : {}), ...input }, signal);
      this.history.push(...r.append); fresh.forEach((m) => this.seen.add(m.id));
      if (r.text) { say(r.text); this.log.push('Tu: ' + r.text); }
      if (!r.calls.length) return;
      const results = [];
      for (const c of r.calls) {             // ogni chiamata riceve sempre una risposta, anche se interrotta: la conversazione resta valida
        if (signal.aborted) { results.push({ id: c.id, content: 'Interrotto dalla persona.', error: true }); continue; }
        this.h.status(c.name);
        try { results.push({ id: c.id, ...await stoppable(this.tool(c.name, c.input, signal), signal) }); }
        catch (e) { results.push({ id: c.id, content: e.message, error: true }); }
      }
      input = { results };
      if (signal.aborted) { this.provider = null; signal.throwIfAborted(); }   // alla prossima si riparte dal testo
    }
    this.provider = null;
    say('Mi sono fermato perché servivano troppi passaggi. Scrivimi «continua» se vuoi che prosegua.');
  }
}
