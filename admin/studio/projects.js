// Progetti: schede di stile condivise dall'ufficio. Chi può entrare e chi può modificare lo decide il server.
const $ = (i) => document.getElementById(i), uid = () => 'm' + Math.random().toString(36).slice(2, 10);
const KEY = 'eq-studio-progetto', ICON = { image: '🖼', video: '🎬', music: '🎵' };
const EMPTY = { tone: '', emotions: '', pace: '', avoid: '', music: '', script: '', accent: '#FADC00', card: '#23266f', format: '9:16', seconds: 20, voice: 'julian_normale', material: [], examples: [] };

export class Projects {
  constructor(h) {
    this.h = h; this.role = 'nessuno'; this.list = []; this.dirty = false;
    $('p-pick').onchange = () => this.choose($('p-pick').value); $('p-open').onclick = () => this.open(h.P.style?.id);
    $('p-x').onclick = () => this.leave() && $('p-box').close(); $('p-box').addEventListener('cancel', (e) => { if (!this.leave()) e.preventDefault(); });
    $('p-box').addEventListener('close', () => { this.sound?.pause(); this.dirty = false; });
    $('p-form').addEventListener('input', () => { this.dirty = true; });
    $('p-form').onsubmit = (e) => { e.preventDefault(); this.save(); };
  }
  leave() { return !this.dirty || confirm('Ci sono modifiche non salvate. Le lascio perdere?'); }
  clear() { this.role = 'nessuno'; this.list = []; this.h.P.style = null; $('p-row').hidden = true; if ($('p-box').open) $('p-box').close(); }
  async load() {
    try { const d = await this.h.api('p_list'); Object.assign(this, { role: d.role, boss: !!d.boss, rules: d.rules, list: d.projects.map((p) => ({ ...p, card: { ...EMPTY, ...p.card } })) }); }
    catch { this.clear(); return; }
    if (this.role === 'nessuno') return this.clear();
    let id = ''; try { id = localStorage.getItem(KEY) || ''; } catch { /* nessuna memoria */ }
    $('p-row').hidden = false; this.pick(); this.choose(this.list.some((p) => p.id === id) ? id : '');
  }
  pick() { $('p-pick').replaceChildren(...[{ id: '', name: 'Nessuno (libero)' }, ...this.list].map((p) => this.h.el('option', { value: p.id, textContent: p.name }))); $('p-pick').value = this.h.P.style?.id || ''; }
  choose(id) { this.h.P.style = this.list.find((p) => p.id === id) || null; $('p-pick').value = this.h.P.style?.id || ''; try { localStorage.setItem(KEY, $('p-pick').value); } catch { /* solo per ora */ } this.apply(); }
  apply() { this.h.picked(this.h.P.style); }

  async open(id) { await this.load(); if (this.role === 'nessuno') return this.h.note('Il tuo utente non può entrare nei Progetti.'); this.show(id || this.list[0]?.id || 'regole'); if (!$('p-box').open) $('p-box').showModal(); }
  show(id) {
    const { el } = this.h, rules = id === 'regole', found = rules ? this.rules : this.list.find((p) => p.id === id);
    this.cur = found ? structuredClone(found) : { name: '', card: rules ? {} : structuredClone(EMPTY) }; this.cur.regole = rules; this.dirty = false;
    const can = rules ? this.boss : this.role === 'modifica', tab = (i, t) => { const b = el('button', { type: 'button', textContent: t, onclick: () => this.leave() && this.show(i) }); b.setAttribute('aria-pressed', i === id); return b; };
    $('p-tabs').replaceChildren(tab('regole', 'Regole Equistasi'), ...this.list.map((p) => tab(p.id, p.name)), ...(this.role === 'modifica' ? [tab('nuovo', '＋ Nuovo progetto')] : []));
    const c = this.cur.card, bind = (e, o, k) => { e.value = o[k] ?? ''; e.oninput = () => { o[k] = e.value; }; e.disabled = !can; return e; };
    const area = (t, k, hint, rows = 3, max = 2000) => el('label', { className: rows > 3 ? 'wide' : '' }, t, bind(el('textarea', { rows, placeholder: hint, maxLength: max }), c, k));
    const pick = (t, k, opts) => el('label', {}, t, bind(el('select', {}, ...Object.entries(opts).map(([v, x]) => el('option', { value: v, textContent: x }))), c, k));
    const wide = (...x) => el('div', { className: 'wide' }, ...x), f = [];
    if (rules) f.push(wide(el('p', { className: 'muted', textContent: 'Valgono per ogni reel, con qualsiasi progetto e per tutto l’ufficio.' + (can ? '' : ' Le cambia solo un super admin.') })),
      area('Stile dell’azienda', 'style', 'Colori, logo, modo di presentarci', 4, 3000), area('Frasi e informazioni da usare', 'say', 'Sito, telefono, frasi ricorrenti', 4, 3000), area('Da non dire o mostrare mai', 'never', 'Es. promesse di guarigione', 4, 3000));
    else {
      this.box = el('div'); this.exs = el('div');
      const files = el('input', { type: 'file', accept: 'image/*,video/mp4,video/quicktime,audio/*', multiple: true }); files.onchange = () => { const l = [...files.files]; files.value = ''; this.upload(l); };
      f.push(el('label', { className: 'wide' }, 'Nome del progetto', bind(el('input', { required: true, maxLength: 80, placeholder: 'Es. Longevity' }), this.cur, 'name')),
        area('Tono', 'tone', 'Es. caldo, vicino alle persone'), area('Emozioni', 'emotions', 'Es. speranza, orgoglio'), area('Ritmo', 'pace', 'Es. lento all’inizio, poi cresce'), area('Da evitare', 'avoid', 'Es. battute, toni da pubblicità'),
        pick('Formato', 'format', { '9:16': '9:16 Reel', '4:5': '4:5 Post', '1:1': '1:1 Quadrato', '16:9': '16:9 YouTube' }), el('label', {}, 'Durata tipica (secondi)', bind(el('input', { type: 'number', min: 5, max: 180 }), c, 'seconds')),
        pick('Voce', 'voice', { julian_emozionale: 'Julian emozionale', julian_normale: 'Julian normale', registrata: 'Registrata da noi', nessuna: 'Senza voce' }), el('div', { className: 'line' }, el('label', {}, 'Colore risalto', bind(el('input', { type: 'color' }), c, 'accent')), el('label', {}, 'Sfondo scena logo', bind(el('input', { type: 'color' }), c, 'card'))),
        area('Musica', 'music', 'Es. pianoforte intimo che cresce con gli archi'), area('Copione che ti è piaciuto', 'script', 'L’agente ne prende lo stile, non lo copia', 6, 3000),
        wide(el('h3', { textContent: 'Materiale da riusare' }), el('p', { className: 'muted', textContent: 'L’agente usa prima questi file. Nella nota scrivi cosa si vede e quando usarlo.', style: 'margin:2px 0' }), this.box,
          ...(can ? [el('div', { className: 'line', style: 'margin-top:8px' }, el('label', { className: 'file' }, 'Carica file', files), ...(this.cur.id ? [el('button', { type: 'button', textContent: 'Aggiungi il materiale del reel aperto', onclick: (e) => this.fromReel(e.target) })] : []))] : [])),
        wide(el('h3', { textContent: 'Reel di esempio' }), this.exs, ...(can && this.cur.id ? [el('button', { type: 'button', textContent: 'Salva il reel aperto come esempio', style: 'margin-top:8px', onclick: (e) => this.example(e.target) })] : [])));
    }
    f.push(el('div', { className: 'wide line foot' }, ...(can ? [el('button', { className: 'primary', id: 'p-save', textContent: 'Salva' })] : [el('span', { className: 'muted', textContent: 'Puoi consultare e usare questa scheda, non modificarla.' })]),
      ...(can && !rules && this.cur.id ? [el('button', { type: 'button', textContent: 'Elimina progetto', onclick: () => this.remove() })] : []), el('span', { id: 'p-msg', role: 'status', className: 'muted' })));
    $('p-form').replaceChildren(...f); this.can = can; if (!rules) this.lists();
  }
  say(t) { $('p-msg').textContent = t; }
  lists() {
    const { el } = this.h, c = this.cur.card, off = !this.can, del = (list, x) => off ? [] : [el('button', { type: 'button', className: 'small', textContent: '✕', ariaLabel: 'Togli ' + (x.name || x.title), onclick: () => { list.splice(list.indexOf(x), 1); this.dirty = true; this.lists(); } })];
    const input = (m, k, ph, max) => { const i = el('input', { value: m[k] || '', placeholder: ph, ariaLabel: ph, maxLength: max, disabled: off }); i.oninput = () => { m[k] = i.value; }; return i; };
    this.box.replaceChildren(...(c.material.length ? c.material.map((m) => {
      const pic = m.thumb ? el('img', { src: m.thumb, alt: '' }) : el('span', { className: 'pic', textContent: ICON[m.kind] });
      return el('div', { className: 'mat' }, pic, el('div', { className: 'grow' }, input(m, 'name', 'Nome', 80), input(m, 'note', 'Cosa si vede e quando usarlo', 300)), el('button', { type: 'button', className: 'small', textContent: m.kind === 'music' ? 'Ascolta' : 'Guarda', onclick: (e) => this.peek(m, e.target) }), ...del(c.material, m));
    }) : [el('p', { className: 'muted', textContent: 'Ancora nessun file.' })]));
    this.exs.replaceChildren(...(c.examples.length ? c.examples.map((x) => el('div', { className: 'mat ex' }, ...(x.sheet ? [el('img', { src: x.sheet, alt: 'Fotogrammi di ' + x.title })] : []), el('div', { className: 'grow' }, el('b', { textContent: x.title }), el('span', { className: 'muted', textContent: x.at.split('-').reverse().join('/') })), ...del(c.examples, x))) : [el('p', { className: 'muted', textContent: 'Quando un reel viene bene, salvalo qui: l’agente ne seguirà lo stile.' })]));
  }
  async work(b, label, f) { const t = b?.textContent; if (b) { b.disabled = true; b.textContent = label; } this.say(label); try { await f(); } catch (e) { this.say(e.message); } finally { if (b) { b.disabled = false; b.textContent = t; } } }
  thumb(m) { return this.h.canvasOf(m.bitmap, 200).toDataURL('image/jpeg', 0.7); }

  peek(m, b) {
    return this.work(b, 'Apro…', async () => {
      if (m.kind === 'music' && this.sound && !this.sound.paused) { this.sound.pause(); return this.say(''); }
      if (!this.cur.id || !this.list.find((p) => p.id === this.cur.id)?.card.material.some((x) => x.id === m.id)) throw new Error('Salva prima il progetto, poi lo apro.');
      const blob = await this.h.api('p_file', { project: this.cur.id, item: m.id }), url = URL.createObjectURL(blob), row = this.box.children[this.cur.card.material.indexOf(m)];
      if (m.kind === 'music') { this.sound = new Audio(url); await this.sound.play(); return this.say('Premi di nuovo «Ascolta» per fermare.'); }
      if (!m.thumb) { m.thumb = this.thumb(await this.h.openPic(blob)); if (this.can) this.dirty = true; }
      row.querySelector('.big')?.remove(); const v = m.kind === 'video' ? this.h.el('video', { src: url, controls: true, playsInline: true, muted: true, autoplay: true }) : this.h.el('img', { src: url, alt: m.name });
      v.className = 'big'; v.style.cssText = 'width:min(300px,100%);height:auto;object-fit:contain'; row.querySelector('.grow').append(v); this.say('');
    });
  }
  upload(files) {
    const c = this.cur.card;
    return this.work(null, 'Carico…', async () => {
      const bad = [];
      for (const [i, f] of files.entries()) {
        this.say(`Carico ${i + 1} di ${files.length}…`);
        try {
          const kind = f.type.startsWith('audio/') ? 'music' : f.type.startsWith('video/') ? 'video' : 'image'; let blob = f, thumb = '';
          if (kind === 'music') await this.h.decode(await f.arrayBuffer()); else { const m = await this.h.openPic(f); thumb = this.thumb(m); if (kind === 'image') blob = await new Promise((ok) => m.bitmap.toBlob(ok, 'image/jpeg', 0.9)); }
          if (blob.size > 24e6) throw new Error('più grande di 24 MB');
          const { path } = await this.h.api('p_upload', blob); c.material.push({ id: uid(), kind, name: f.name.replace(/\.\w+$/, '').slice(0, 80), note: '', path, thumb }); this.dirty = true;
        } catch (e) { bad.push(f.name + ': ' + (e.message || 'file non leggibile')); }
      }
      this.lists(); this.say(bad.length ? 'Non caricati → ' + bad.join('; ') : 'Caricati. Aggiungi le note e premi «Salva».');
    });
  }
  fromReel(b) {
    const { P, api } = this.h, c = this.cur.card;
    return this.work(b, 'Aggiungo…', async () => {
      const used = [...P.media.values()].filter((m) => P.project.scenes.some((s) => s.media_id === m.id) && !(m.job && c.material.some((x) => x.job_id === m.job))); if (!used.length) throw new Error('Nel reel aperto non c’è materiale nuovo da aggiungere.');
      for (const m of used) {
        const it = { id: uid(), kind: m.video ? 'video' : 'image', name: m.name.replace(/\.\w+$/, '').slice(0, 80), note: '', thumb: this.thumb(m) };
        if (m.job) it.job_id = m.job; else { const blob = m.video ? m.blob : await new Promise((ok) => m.bitmap.toBlob(ok, 'image/jpeg', 0.9)); if (blob.size > 24e6) continue; it.path = (await api('p_upload', blob)).path; }
        c.material.push(it); this.dirty = true;
      }
      this.lists(); this.say('Aggiunto. Scrivi le note e premi «Salva».');
    });
  }
  example(b) {
    const { P, sheet } = this.h, p = P.project;
    return this.work(b, 'Preparo l’esempio…', async () => {
      if (!p.scenes.length) throw new Error('Il reel aperto è vuoto.');
      const end = p.scenes.reduce((a, s) => a + s.duration, 0), data = await sheet([0.15, 0.5, 0.85].map((k) => end * k)), img = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + data)).blob());
      const text = JSON.stringify({ durata: +end.toFixed(1), formato: p.format, scene: p.scenes.map((s) => ({ secondi: s.duration, immagine: s.media_id === 'card' ? 'scena logo' : P.media.get(s.media_id)?.name, movimento: s.motion, passaggio: s.transition, testo: s.text })), copione: p.script.slice(0, 1500), voce: P.voice?.source || null, musica: P.music?.name || null });
      if (text.length > 4000) throw new Error('Il reel ha troppe scene per farne un esempio.');
      this.cur.card.examples.unshift({ id: uid(), title: p.title, at: new Date().toISOString().slice(0, 10), text, sheet: this.h.canvasOf(img, 420).toDataURL('image/jpeg', 0.7) }); this.cur.card.examples.splice(10); this.dirty = true;
      this.lists(); this.say('Aggiunto: premi «Salva» per tenerlo.');
    });
  }
  save() {
    return this.work($('p-save'), 'Salvo…', async () => {
      const { id, updated_at, name, card, regole } = this.cur, r = await this.h.api('p_save', { id, updated_at, name, card, regole }); this.dirty = false; await this.load(); this.show(regole ? 'regole' : r.id); this.say('Salvato ✓');
    });
  }
  async remove() {
    if (!confirm(`Elimino il progetto «${this.cur.name}»? L’ufficio non potrà più usarlo.`)) return;
    await this.work(null, 'Elimino…', async () => { await this.h.api('p_delete', { id: this.cur.id }); this.dirty = false; await this.load(); this.show(this.list[0]?.id || 'regole'); });
  }
}
