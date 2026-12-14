/* Sito Equistasi — carrello, schede prodotto, test «Trova il tuo Equistasi», riepilogo e pagamento. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'eq-cart-v2';
  const fmt = (n) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: SITE.currency, useGrouping: 'always' }).format(n);

  /* ───── Carrello (memoria del browser): righe { id, v, qty } ───── */
  const Cart = {
    read() { try { return JSON.parse(localStorage.getItem(KEY)) || Cart.mem || []; } catch (e) { return Cart.mem || []; } },
    write(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { Cart.mem = c; } paint(); },
    add(id, v, qty = 1) {
      let c = Cart.read();
      // un solo periodo di noleggio per ordine (Stripe: un solo abbonamento): il nuovo sostituisce il precedente
      const rent = PRODUCT(id) && PRODUCT(id).rent;
      if (rent) { const old = c.find((x) => x.id === id && x.v !== v); if (old) { c = c.filter((x) => x.id !== id); Cart.replaced = true; } } const l = c.find((x) => x.id === id && x.v === v); if (l) l.qty += qty; else c.push({ id, v, qty }); Cart.write(c);
    },
    set(id, v, qty) { let c = Cart.read(); c = qty > 0 ? c.map((x) => (x.id === id && x.v === v ? { id, v, qty } : x)) : c.filter((x) => !(x.id === id && x.v === v)); Cart.write(c); },
    items() { return Cart.read().map((l) => { const product = PRODUCT(l.id); return product ? { ...l, product, variant: VARIANT(product, l.v) } : null; }).filter(Boolean); },
    count() { return Cart.read().reduce((a, l) => a + l.qty, 0); },
    total() { return Cart.items().reduce((a, l) => a + l.qty * l.variant.price, 0); },
  };
  window.EqCart = Cart;

  /* ───── Carrello laterale ───── */
  function mountDrawer() {
    document.body.insertAdjacentHTML('beforeend', `
      <aside class="drawer" id="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-t" aria-hidden="true">
        <div class="drawer-head"><h2 class="h3" id="drawer-t">Il tuo carrello</h2><button class="x-btn" data-close aria-label="Chiudi">×</button></div>
        <div class="drawer-body" id="drawer-body"></div>
        <div class="drawer-foot" id="drawer-foot"></div>
      </aside>
      <div class="drawer-bg" data-close></div>
      <div class="toast" id="toast" role="status" aria-live="polite"></div>`);
    $$('[data-close]').forEach((b) => b.addEventListener('click', closeDrawer));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
  }
  function openDrawer() { const d = $('#drawer'); d.classList.add('open'); d.setAttribute('aria-hidden', 'false'); $('.drawer-bg').classList.add('open'); $('[data-close]', d).focus(); }
  function closeDrawer() { const d = $('#drawer'); if (!d) return; d.classList.remove('open'); d.setAttribute('aria-hidden', 'true'); $('.drawer-bg').classList.remove('open'); }

  function lineHtml(l) {
    const p = l.product; const v = l.variant; const one = p.variants.length === 1;
    return `<div class="line">
      <img src="${esc(v.img || p.img)}" alt="" width="64" height="64" />
      <div><b>${esc(p.name)}</b><span class="small muted">${one ? '' : esc(v.label) + ' · '}${fmt(v.price)}</span>
        <div style="display:flex;align-items:center;gap:10px;margin-top:6px">
          <span class="qty"><button data-q="${p.id}" data-v="${v.key}" data-d="-1" aria-label="Diminuisci">−</button><span>${l.qty}</span><button data-q="${p.id}" data-v="${v.key}" data-d="1" aria-label="Aumenta">+</button></span>
          <button class="rm" data-rm="${p.id}" data-v="${v.key}">Rimuovi</button>
        </div>
      </div>
      <b>${fmt(v.price * l.qty)}</b>
    </div>`;
  }
  function bindLines(root) {
    $$('[data-q]', root).forEach((b) => b.addEventListener('click', () => { const l = Cart.read().find((x) => x.id === b.dataset.q && x.v === b.dataset.v); Cart.set(b.dataset.q, b.dataset.v, (l ? l.qty : 0) + Number(b.dataset.d)); }));
    $$('[data-rm]', root).forEach((b) => b.addEventListener('click', () => Cart.set(b.dataset.rm, b.dataset.v, 0)));
  }

  /* Accessori nel carrello: cerotti per applicare i dispositivi + tutti gli accessori */
  function addonsHtml(items) {
    const dev = items.some((l) => l.product.group === 'dispositivi');
    const rent = items.some((l) => l.product.id === 'noleggio');
    const row = (p, key) => {
      const v = VARIANT(p, key);
      const sel = p.variants.length > 1 ? `<select data-av aria-label="${esc(p.pick || 'Variante')} ${esc(p.name)}">${p.variants.map((x) => `<option value="${x.key}"${x.key === v.key ? ' selected' : ''}>${esc(x.label)} · ${fmt(x.price)}</option>`).join('')}</select>` : `<span class="small muted">${fmt(v.price)}</span>`;
      return `<div class="addon" data-aid="${p.id}"><img src="${esc(v.img || p.img)}" alt="" width="48" height="48" loading="lazy" /><div><b>${esc(p.name)}</b>${sel}</div><button type="button" class="btn" data-aadd aria-label="Aggiungi ${esc(p.name)}">+ Aggiungi</button></div>`;
    };
    const acc = PRODUCTS.filter((p) => p.group === 'accessori');
    const cer = acc.filter((p) => ['cerotti', 'tnt', 'tnt-rocchetti'].includes(p.id));
    const gel = items.some((l) => l.product.id === 'progel');
    // kit acquistato nel carrello: EquiCare+ Acquisto con la variante giusta (Silicon se ci sono tutti e due)
    const buyKit = items.some((l) => l.product.id === 'silicon') ? 'silicon' : gel ? 'gel' : '';
    return `${dev ? `<div class="addons addons-key"><p class="addons-t">🩹 Abbina i cerotti adesivi per applicare i dispositivi</p>
        <p class="small muted" style="margin:0 0 8px">Servono a fissare i dispositivi sulla pelle.${rent ? ' Nel noleggio ne trovi 10 impermeabili in omaggio: aggiungine altri per tutto il periodo.' : ''}</p>${cer.map(row).join('')}</div>` : ''}
      ${rent && !items.some((l) => l.product.id === 'ritiro') ? `<div class="addons addons-key"><p class="addons-t">🚚 Ritiro a domicilio a fine noleggio</p>
        <p class="small muted" style="margin:0 0 8px">${esc(PRODUCT('ritiro').short)}</p>${row(PRODUCT('ritiro'))}</div>` : ''}
      ${rent && !items.some((l) => l.product.id === 'equicare') ? `<div class="addons addons-key"><p class="addons-t">🛟 Proteggi il noleggio con EquiCare+</p>
        <p class="small muted" style="margin:0 0 8px">${esc(PRODUCT('equicare').short)}</p>${row(PRODUCT('equicare'))}</div>` : ''}
      ${buyKit && !items.some((l) => l.product.id === 'equicare-acquisto') ? `<div class="addons addons-key"><p class="addons-t">🛟 Proteggi i tuoi dispositivi con EquiCare+</p>
        <p class="small muted" style="margin:0 0 8px">${esc(PRODUCT('equicare-acquisto').short)}</p>${row(PRODUCT('equicare-acquisto'), buyKit)}</div>` : ''}
      ${gel ? `<div class="addons addons-key"><p class="addons-t">🛡️ Con Pro_Gel usa le taschine di protezione</p>
        <p class="small muted" style="margin:0 0 8px">${esc(PRODUCT('taschine').short)}</p>${row(PRODUCT('taschine'))}</div>` : ''}
      <div class="addons"><p class="addons-t">Tutti gli accessori</p>${acc.filter((p) => !(dev && cer.includes(p)) && !(gel && p.id === 'taschine')).map(row).join('')}</div>`;
  }
  function bindAddons(root) {
    $$('.addon [data-av]', root).forEach((s) => s.addEventListener('change', () => { const r = s.closest('.addon'); const p = PRODUCT(r.dataset.aid); const v = VARIANT(p, s.value); $('img', r).src = v.img || p.img; }));
    $$('.addon', root).forEach((r) => $('[data-aadd]', r).addEventListener('click', () => {
      const p = PRODUCT(r.dataset.aid); const sel = $('[data-av]', r); const v = VARIANT(p, sel ? sel.value : undefined);
      Cart.add(p.id, v.key, 1);
      toast(`<b>✓</b> ${esc(p.name)}${p.variants.length > 1 ? ' · ' + esc(v.label) : ''} aggiunto`);
    }));
  }

  function paint() {
    const n = Cart.count();
    $$('[data-cart-count]').forEach((el) => { el.textContent = n; el.hidden = !n; });
    const body = $('#drawer-body'); const foot = $('#drawer-foot');
    if (body) {
      const items = Cart.items();
      body.innerHTML = items.length ? items.map(lineHtml).join('') + addonsHtml(items) : `<div class="empty"><div style="font-size:40px">🛒</div><p>Il carrello è vuoto.</p><a class="btn dark" href="prodotti.html">Scopri i prodotti</a></div>`;
      bindLines(body); bindAddons(body);
      foot.innerHTML = items.length ? `<div class="total"><span>Totale prodotti</span><span>${fmt(Cart.total())}</span></div>
        <a class="btn primary block" href="carrello.html">Vai al riepilogo e paga</a>
        <p class="small muted" style="text-align:center;margin:10px 0 0">${shipNote(items)}</p>` : '';
    }
    renderCheckout();
  }

  /* Spese di spedizione: una tariffa per ogni tipo di spedizione presente nell'ordine (come su shop.equistasi.com) */
  function shipLines(items) {
    const kinds = [...new Set(items.filter((l) => l.product.ship !== false).map((l) => l.product.sped || 'standard'))];
    return kinds.map((k) => SITE.shipping.tariffe[k] || SITE.shipping.tariffe.standard);
  }
  function shipCost(items) { return shipLines(items).reduce((a, t) => a + t.price, 0); }
  function shipNote(items) {
    const ls = shipLines(items);
    if (!ls.length) return 'Nessuna spedizione per questi prodotti.';
    return `${esc(SITE.shipping.label)}: ${fmt(shipCost(items))} · calcolata nel riepilogo`;
  }

  function toast(msg) { const t = $('#toast'); t.innerHTML = msg; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 2600); }

  /* ───── Schede prodotto (con scelta della variante) ───── */
  function productCard(p, reco, recoKey) {
    const v = VARIANT(p, recoKey);
    const sel = p.variants.length > 1 ? `<div class="variant" role="group" aria-label="${esc(p.pick || 'Variante')}">${p.variants.map((x) => `<button type="button" data-pv="${x.key}" aria-pressed="${x.key === v.key}">${esc(x.label)}</button>`).join('')}</div>` : '';
    return `<article class="card product" id="p-${p.id}" data-pid="${p.id}" data-key="${v.key}">
      ${reco ? '<span class="badge-reco">Consigliato per te</span>' : p.badge ? `<span class="badge-reco">${esc(p.badge)}</span>` : ''}
      <div class="pic"><img src="${esc(v.img || p.img)}" alt="${esc(p.name)}" loading="lazy" width="600" height="450" /></div>
      <div class="body">
        <h3>${esc(p.name)}</h3>
        <p class="muted">${esc(p.short)}</p>
        ${p.bullets.length ? `<ul>${p.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
        ${sel}
        <div class="buy"><span class="price" data-price>${fmt(v.price)}</span><button class="btn primary" data-add style="margin-left:auto">Aggiungi al carrello</button></div>
      </div>
    </article>`;
  }
  function renderProducts() {
    const qs = new URLSearchParams(location.search);
    const reco = qs.get('consigliato'); const recoKey = qs.get('v');
    $$('[data-products], [data-group]').forEach((box) => {
      const only = box.dataset.products ? box.dataset.products.split(',') : null;
      const group = box.dataset.group;
      const skip = (box.dataset.exclude || '').split(',');
      let list = PRODUCTS.filter((p) => (!only || only.includes(p.id)) && (!group || p.group === group) && !skip.includes(p.id));
      if (only) list.sort((a, b) => only.indexOf(a.id) - only.indexOf(b.id));
      if (reco) list = list.slice().sort((a, b) => (b.id === reco) - (a.id === reco));
      box.innerHTML = list.map((p) => productCard(p, p.id === reco, p.id === reco ? recoKey : null)).join('');
    });
  }
  document.addEventListener('click', (e) => {
    const pv = e.target.closest('[data-pv]');
    if (pv) {
      const card = pv.closest('[data-pid]'); const p = PRODUCT(card.dataset.pid); const v = VARIANT(p, pv.dataset.pv);
      card.dataset.key = v.key;
      $$('[data-pv]', card).forEach((b) => b.setAttribute('aria-pressed', String(b === pv)));
      $('[data-price]', card).textContent = fmt(v.price);
      const im = $('.pic img', card); if (im) im.src = v.img || p.img;
      return;
    }
    const b = e.target.closest('[data-add]'); if (!b) return;
    const card = b.closest('[data-pid]'); const p = PRODUCT(card.dataset.pid); const v = VARIANT(p, card.dataset.key);
    Cart.replaced = false;
    Cart.add(p.id, v.key, 1);
    toast(`<b>✓</b> ${esc(p.name)}${p.variants.length > 1 ? ' · ' + esc(v.label) : ''} ${Cart.replaced ? 'al posto del periodo scelto prima (un noleggio per ordine)' : 'aggiunto'} · <u style="cursor:pointer" id="toast-open">Vedi carrello</u>`);
    const o = $('#toast-open'); if (o) o.addEventListener('click', openDrawer);
  });

  /* ───── Test «Trova il tuo Equistasi» ───── */
  const QUIZ = [
    { k: 'per', q: 'Per chi cerchi Equistasi®?', o: [['me', '🙋', 'Per me'], ['fam', '🤝', 'Per un familiare'], ['pro', '🩺', 'Sono un professionista sanitario']] },
    { k: 'need', q: 'Qual è l’esigenza principale?', o: [['neuro', '🧠', 'Equilibrio e cammino (Parkinson, sclerosi multipla, atassie)'], ['dolore', '💢', 'Dolore muscolare o articolare'], ['sport', '🏃', 'Sport e performance']] },
    { k: 'cond', q: 'Di quale condizione si tratta?', when: (a) => a.need === 'neuro', o: [['parkinson', '🧠', 'Parkinson'], ['sm', '🧬', 'Sclerosi multipla'], ['equilibrio', '🧍', 'Altri problemi di equilibrio (per esempio atassie)']] },
    { k: 'dur', q: 'Da quanto tempo hai dolore?', when: (a) => a.need === 'dolore', o: [['recente', '⏱️', 'Da poco tempo'], ['cronico', '📅', 'Da più tempo']] },
    { k: 'frat', q: 'Hai avuto una frattura, o hai una frattura adesso?', when: (a) => a.need === 'dolore', o: [['no', '👍', 'No'], ['passata', '🩹', 'Sì, in passato'], ['ora', '🦴', 'Sì, ho una frattura adesso']] },
    { k: 'diag', q: 'Sei stato da un medico? Hai una diagnosi?', when: (a) => a.need === 'dolore', o: [['si', '🩺', 'Sì, ho una diagnosi'], ['visita', '📋', 'Sono stato dal medico, ma non ho una diagnosi'], ['no', '⏳', 'Non ancora']] },
    { k: 'sport', q: 'Che sport pratichi?', when: (a) => a.need === 'sport', text: 'Per esempio calcio, ciclismo, corsa, tennis…' },
    { k: 'lev', q: 'Sei un professionista?', when: (a) => a.need === 'sport', o: [['pro', '🏅', 'Sì, sono un atleta professionista'], ['amat', '🏃', 'No, pratico sport a livello amatoriale']] },
    { k: 'mode', q: 'Vuoi prima provarlo o acquistarlo?', o: [['rent', '🗓️', 'Provarlo: noleggio di 4 dispositivi'], ['buy', '🛍️', 'Acquistarlo']] },
    { k: 'model', q: 'Quale dispositivo preferisci?', when: (a) => a.mode === 'buy', o: [['silicon', '♾️', 'Silicon: dura nel tempo, resiste all’acqua'], ['progel', '🪶', 'Pro_Gel: più accessibile, morbido']] },
  ];
  function quiz() {
    const box = $('#quiz'); if (!box) return;
    const ans = {}; let i = 0;
    const steps = () => QUIZ.filter((s) => !s.when || s.when(ans));
    const draw = () => {
      if (ans.per === 'pro') { location.href = 'professionisti.html'; return; }
      const st = steps(); if (i >= st.length) return result();
      const s = st[i];
      box.innerHTML = `<div class="quiz-progress" aria-hidden="true"><i style="width:${((i + 1) / (st.length + 1)) * 100}%"></i></div>
        ${i ? `<div class="q-recap" aria-label="Risposte già date">${st.slice(0, i).map((q, j) => { const o = q.text ? [0, 0, esc(ans[q.k] || 'Non indicato')] : q.o.find((x) => x[0] === ans[q.k]); return o ? `<button type="button" class="q-chip" data-go="${j}" title="Cambia la risposta"><span>${j + 1}.</span> ${o[2]} <u>Modifica</u></button>` : ''; }).join('')}</div>` : ''}
        <p class="small muted" style="margin:0 0 6px">Domanda ${i + 1}</p>
        <div class="quiz-q" id="qq">${s.q}</div>
        ${s.text ? `<form class="q-text" id="q-form"><input id="q-in" type="text" maxlength="60" autocomplete="off" aria-labelledby="qq" placeholder="${esc(s.text)}" value="${esc(ans[s.k] || '')}" /><button class="btn primary" type="submit">Avanti →</button></form>`
          : `<div class="opts" role="group" aria-labelledby="qq">${s.o.map(([v, e, t]) => `<button class="opt" data-v="${v}" aria-pressed="${ans[s.k] === v}"><span class="e">${e}</span>${t}</button>`).join('')}</div>`}
        <div class="quiz-nav">${i ? '<button class="btn" id="q-back">← Indietro</button>' : '<span></span>'}<span class="small muted" style="align-self:center">Bastano 20 secondi</span></div>`;
      $$('.opt', box).forEach((b) => b.addEventListener('click', () => { ans[s.k] = b.dataset.v; i++; draw(); }));
      const qf = $('#q-form', box);
      if (qf) { const inp = $('#q-in', box); inp.focus(); qf.addEventListener('submit', (e) => { e.preventDefault(); ans[s.k] = inp.value.trim().slice(0, 60); i++; draw(); }); }
      const bk = $('#q-back', box); if (bk) bk.addEventListener('click', () => { i--; draw(); });
      $$('.q-chip', box).forEach((c) => c.addEventListener('click', () => { i = +c.dataset.go; draw(); }));
    };
    const result = () => {
      /* Durata del noleggio secondo il protocollo di applicazione (indicata da Equistasi) */
      const neuro = ans.need === 'neuro';
      const balance = neuro && ans.cond === 'equilibrio';
      let key = '30'; let note = '';
      if (balance) { key = '41'; note = 'Per i problemi di equilibrio consigliamo il noleggio da 41 giorni, in linea con il protocollo di applicazione.'; }
      else if (neuro && ans.cond === 'parkinson') note = 'Per il Parkinson consigliamo il noleggio da 30 giorni, in linea con il protocollo di applicazione.';
      else if (neuro && ans.cond === 'sm') note = 'Per la sclerosi multipla consigliamo il noleggio da 30 giorni: copre le 4 settimane del protocollo di applicazione.';
      else if (ans.need === 'dolore' && ans.dur === 'recente') { key = '10'; note = 'Per un dolore recente bastano 10 giorni di noleggio.'; }
      else if (ans.need === 'dolore') note = 'Per un dolore che dura da più tempo consigliamo almeno 30 giorni di noleggio.';
      else if (ans.need === 'sport') note = `Per lo sport${ans.sport ? ` (${ans.sport})` : ''} consigliamo il noleggio da 30 giorni, in linea con il protocollo di applicazione.`;
      const cautions = [];
      if (ans.need === 'dolore' && ans.frat === 'ora') cautions.push('Hai una frattura in corso: prima di usare Equistasi® parlane con il tuo medico o con un nostro consulente.');
      if (ans.need === 'dolore' && ans.frat === 'passata') cautions.push('Indica la frattura avuta al medico o al fisioterapista che ti segue.');
      if (ans.need === 'dolore' && ans.diag && ans.diag !== 'si') cautions.push('Ti consigliamo di farti visitare da un medico per avere una diagnosi: con la diagnosi, il medico o il fisioterapista può indicarti il protocollo più adatto.');
      let id = 'noleggio';
      if (ans.mode === 'buy') { id = ans.model === 'progel' ? 'progel' : 'silicon'; key = '3'; }
      if (ans.mode === 'buy' && ans.need === 'sport' && ans.model !== 'progel') id = 'silicon';
      const p = PRODUCT(id); const v = VARIANT(p, key);
      const why = {
        dolore: 'Nell’app Equistasi Point tocchi dove senti dolore e vedi esattamente dove applicare il dispositivo.',
        neuro: 'Nell’app trovi protocolli e video dedicati alle patologie neurologiche, da seguire con il tuo medico o fisioterapista.',
        sport: 'Per gli sportivi c’è anche Elvy, il dispositivo dedicato solo allo sport: con la sua app misuri equilibrio, salti e corsa prima e dopo.',
      }[ans.need];
      const APP_TOOLS = {
        progel: 'Nell’app, con Pro_Gel: guida all’applicazione, video, promemoria, test di equilibrio e salto.',
        silicon: 'Nell’app, con Silicon: guida all’applicazione e tutti gli strumenti per te, da equilibrio e salto a sprint, postura e report PDF.',
        noleggio: 'Nell’app, con il noleggio: guida all’applicazione e tutti gli strumenti per te, da equilibrio e salto a sprint, postura e report PDF.',
      };
      const extra = id === 'progel' ? ['taschine', 'equicare-acquisto'] : id === 'noleggio' ? ['equicare', 'ritiro'] : ['equicare-acquisto', 'cerotti'];
      box.innerHTML = `<div class="quiz-progress"><i style="width:100%"></i></div>
        <div class="reco" data-pid="${p.id}" data-key="${v.key}">
          <img src="${esc(p.img)}" alt="${esc(p.name)}" width="220" height="220" />
          <div>
            <span class="eyebrow">Il nostro consiglio</span>
            <h3 style="font-size:26px">${esc(p.name)} · ${esc(v.label)}</h3>
            <p class="muted">${esc(p.short)}</p>
            <ul>${p.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}<li>${esc(why)}</li>${note && id === 'noleggio' ? `<li>${esc(note)}</li>` : ''}${cautions.map((c) => `<li><b>${esc(c)}</b></li>`).join('')}${id === 'noleggio' ? `<li>${key === '30' ? 'Potrai estendere il noleggio anche dopo, contattando un nostro <a href="mailto:info@equistasi.com">consulente</a>.' : `Se preferisci, puoi iniziare con 30 giorni <button type="button" class="linkbtn" id="q-30">(scegli 30 giorni)</button>: potrai estendere il noleggio anche dopo, contattando un nostro <a href="mailto:info@equistasi.com">consulente</a>.`}</li>` : ''}<li>${esc(APP_TOOLS[id])} <a href="index.html#app-strumenti">Cosa apre l’app</a></li>
              ${id !== 'noleggio' ? '<li>Si consiglia di usare almeno 3 dispositivi contemporaneamente, con un protocollo personalizzato.</li>' : ''}</ul>
            <div class="buy"><span class="price" data-price>${fmt(v.price)}</span>
              <button class="btn primary" data-add>Aggiungi al carrello</button>
              <a class="btn" href="prodotti.html?consigliato=${p.id}&v=${v.key}">Confronta</a>
            </div>
            <p class="small muted" style="margin:14px 0 6px">Spesso aggiunti insieme:</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">${extra.map((x) => { const e = PRODUCT(x); const ev = VARIANT(e, x === 'equicare-acquisto' ? (id === 'progel' ? 'gel' : 'silicon') : undefined); return `<span data-pid="${e.id}" data-key="${ev.key}"><button class="btn" data-add style="padding:9px 14px;font-size:14px">+ ${esc(e.name)} · ${fmt(ev.price)}</button></span>`; }).join('')}</div>
            <p class="small" style="margin:14px 0 0"><a href="#" id="q-restart">Rifai il test</a></p>
          </div>
        </div>`;
      const q30 = $('#q-30', box);
      if (q30) q30.addEventListener('click', () => { const v30 = VARIANT(p, '30'); const r = $('.reco', box); r.dataset.key = v30.key; $('h3', r).textContent = `${p.name} · ${v30.label}`; $('[data-price]', r).textContent = fmt(v30.price); q30.closest('li').innerHTML = 'Hai scelto 30 giorni: potrai estendere il noleggio anche dopo, contattando un nostro <a href="mailto:info@equistasi.com">consulente</a>.'; });
      $('#q-restart', box).addEventListener('click', (e) => { e.preventDefault(); i = 0; Object.keys(ans).forEach((k) => delete ans[k]); draw(); });
    };
    $$('[data-pick]').forEach((a) => a.addEventListener('click', () => { ans.per = 'me'; ans.need = a.dataset.pick; i = 2; draw(); }));
    draw();
  }

  /* ───── Pagamento: la funzione sito-checkout crea la sessione Stripe e restituisce l'indirizzo ───── */
  /* Contratto e informativa da accettare (caricati dall'ufficio in /admin/), letti dalla funzione sito-checkout */
  const TERMS = { rent: null, data: null, err: false, loading: false };
  const CONS = {}; // caselle spuntate, conservate se cambia il carrello
  const EXTRA = { sconto: null, rif: '', file: null, path: '', ricettaOk: false }; // codice sconto valido, codice di riferimento, prescrizione
  const RICETTA_TIPI = ['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp'];
  const api = (body) => fetch(SITE.checkoutApi, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SITE.supabaseKey }, body: JSON.stringify(body) });
  function scontoDi(base) { const d = EXTRA.sconto; if (!d) return 0; return Math.min(base, d.percentuale ? Math.round(base * d.percentuale) / 100 : (d.importo || 0) / 100); }
  async function loadTerms(rent) {
    if (TERMS.loading || TERMS.rent === rent) return;
    Object.assign(TERMS, { rent, data: null, err: false, loading: true });
    try {
      const r = await fetch(SITE.checkoutApi, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SITE.supabaseKey }, body: JSON.stringify({ action: 'terms', noleggio: rent }) });
      if (!r.ok) throw new Error(); TERMS.data = await r.json();
    } catch (e) { TERMS.err = true; }
    TERMS.loading = false; renderCheckout();
  }
  function termsHtml(rent) {
    if (TERMS.rent !== rent || TERMS.loading) return '<p class="small muted">Caricamento delle condizioni…</p>';
    if (TERMS.err || !TERMS.data) return '';
    const d = TERMS.data;
    if (rent && !d.noleggio_possibile) return `<p class="note small">Il noleggio online sarà disponibile a breve. Per noleggiare ora chiamaci al ${SITE.phone}.</p>`;
    const docs = [d.contratto && `<a href="${esc(d.contratto.url)}" target="_blank" rel="noopener">📄 ${esc(d.contratto.title)} (v. ${esc(d.contratto.version)})</a>`,
      d.privacy && `<a href="${esc(d.privacy.url)}" target="_blank" rel="noopener">🔒 ${esc(d.privacy.title)} (v. ${esc(d.privacy.version)})</a>`].filter(Boolean);
    return (docs.length ? `<p class="small" style="margin:0 0 8px;display:flex;flex-direction:column;gap:4px">${docs.join('')}</p>` : '') +
      d.caselle.map((c) => `<label class="check"><input type="checkbox" data-cons="${esc(c.key)}"${CONS[c.key] ? ' checked' : ''} /> <span>${esc(c.text)}</span></label>`).join('');
  }

  async function pagaConStripe(btn) {
    const err = $('#co-err'); err.hidden = true;
    const label = btn.textContent; btn.disabled = true; btn.textContent = 'Apertura del pagamento…';
    const MSG = { un_noleggio: 'Puoi noleggiare un solo periodo per ordine: tieni una sola durata.', prodotto: 'Un prodotto nel carrello non è più disponibile: rimuovilo e riprova.',
      contratto_mancante: `Il noleggio online sarà disponibile a breve: chiamaci al ${SITE.phone}.`, consenso: 'Spunta tutte le caselle delle condizioni.',
      contratto_cambiato: 'Le condizioni sono state aggiornate: rileggile e spunta di nuovo le caselle.',
      sconto: 'Il codice sconto non è più valido: toglilo e riprova.', ricetta: 'La prescrizione non è stata caricata: scegli di nuovo il file e riprova.',
      ricetta_consenso: 'Spunta il consenso al trattamento dei dati della prescrizione.', ricetta_tipo: 'La prescrizione deve essere un PDF o una foto (JPG, PNG, HEIC).', ricetta_size: 'Il file della prescrizione supera 10 MB.' };
    const d0 = TERMS.data || {};
    try {
      // prescrizione: si carica prima del pagamento nell'archivio riservato (una volta sola anche se si riprova)
      if (EXTRA.file && !EXTRA.path) {
        btn.textContent = 'Caricamento della prescrizione…';
        const u = await api({ action: 'ricetta_upload', nome: EXTRA.file.name, tipo: EXTRA.file.type, size: EXTRA.file.size });
        const ud = await u.json().catch(() => ({}));
        if (!u.ok || !ud.url) throw new Error(MSG[ud.error] || MSG.ricetta);
        const up = await fetch(ud.url, { method: 'PUT', headers: { 'Content-Type': EXTRA.file.type, 'x-upsert': 'false', apikey: SITE.supabaseKey }, body: EXTRA.file });
        if (!up.ok) throw new Error(MSG.ricetta);
        EXTRA.path = ud.path; btn.textContent = 'Apertura del pagamento…';
      }
      const r = await fetch(SITE.checkoutApi, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SITE.supabaseKey },
        body: JSON.stringify({ action: 'checkout', items: Cart.read().map(({ id, v, qty }) => ({ id, v, qty })), back: location.href.split(/[?#]/)[0], promemoria: !!($('#co-promemoria') || {}).checked, newsletter: !!($('#co-newsletter') || {}).checked,
          sconto: EXTRA.sconto ? EXTRA.sconto.codice : undefined, rif: EXTRA.rif || undefined,
          ricetta: EXTRA.path ? { path: EXTRA.path, nome: EXTRA.file && EXTRA.file.name } : undefined, ricetta_ok: EXTRA.path ? EXTRA.ricettaOk : undefined,
          consenso: { contratto_id: d0.contratto && d0.contratto.id, privacy_id: d0.privacy && d0.privacy.id, caselle: Object.fromEntries((d0.caselle || []).map((c) => [c.key, !!CONS[c.key]])) } }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.url && /^https:\/\/checkout\.stripe\.com\//.test(d.url)) { location.href = d.url; return; }
      if (d.error === 'sconto') { EXTRA.sconto = null; renderCheckout(); }
      if (d.error === 'ricetta') EXTRA.path = '';
      if (d.error === 'contratto_cambiato') { (d0.caselle || []).forEach((c) => { delete CONS[c.key]; }); TERMS.rent = null; loadTerms(Cart.items().some((l) => l.product.rent)); }
      throw new Error(MSG[d.error] || '');
    } catch (e) {
      err.textContent = (e && e.message) || `Non riusciamo ad aprire il pagamento. Riprova tra poco o chiamaci al ${SITE.phone}.`;
      err.hidden = false; btn.disabled = false; btn.textContent = label;
    }
  }

  /* ───── Riepilogo e pagamento (carrello.html) ───── */
  function renderCheckout() {
    const box = $('#checkout'); if (!box) return;
    const items = Cart.items();
    if (!items.length) {
      box.innerHTML = `<div class="card empty"><div style="font-size:48px">🛒</div><h2 class="h3">Il carrello è vuoto</h2><p>Fai il test per trovare la soluzione giusta per te, oppure guarda tutti i prodotti.</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn primary" href="index.html#trova">Trova il tuo Equistasi</a><a class="btn" href="prodotti.html">Tutti i prodotti</a></div></div>`;
      return;
    }
    const rent = items.some((l) => l.product.id === 'noleggio');
    box.innerHTML = `<div class="co-grid">
      <div class="card">
        <h2 class="h3">1 · Controlla il tuo ordine</h2>
        <div>${items.map(lineHtml).join('')}</div>
        ${addonsHtml(items)}
        <h2 class="h3" style="margin-top:28px">2 · Dopo l’acquisto</h2>
        <ol class="muted" style="padding-left:20px;margin:0">
          <li>Ricevi i dispositivi a casa${rent ? ' (con 10 cerotti impermeabili in omaggio)' : ''}.</li>
          <li>Apri <a href="${SITE.appUrl}" target="_blank" rel="noopener">l’app Equistasi Point</a> e inserisci il numero di serie del dispositivo.</li>
          <li>Scegli il tuo profilo e segui la mappa: l’app ti mostra dove applicarlo e per quanto tempo. Per un protocollo personalizzato rivolgiti al tuo medico o fisioterapista, o a un product specialist Equistasi (${SITE.phone}).</li>
          ${rent ? '<li>A fine periodo restituisci i dispositivi prima della data di rinnovo.</li>' : ''}
        </ol>
      </div>
      <aside class="card summary">
        <h2 class="h3">3 · Paga in modo sicuro</h2>
        <div class="total" style="font-size:16px;font-weight:600"><span>Prodotti</span><span>${fmt(Cart.total())}</span></div>
        ${shipLines(items).length ? shipLines(items).map((t) => `<div class="total" style="font-size:15px;font-weight:600"><span>${esc(t.label)}</span><span>${fmt(t.price)}</span></div>`).join('') : '<div class="total" style="font-size:16px;font-weight:600"><span>Spedizione</span><span>—</span></div>'}
        ${EXTRA.sconto ? `<div class="total" style="font-size:15px;font-weight:600;color:#067647"><span>${esc(EXTRA.sconto.descrizione)} (${esc(EXTRA.sconto.codice)})</span><span>−${fmt(scontoDi(Cart.total() + shipCost(items)))}</span></div>` : ''}
        <div class="total"><span>Totale</span><span>${fmt(Cart.total() + shipCost(items) - scontoDi(Cart.total() + shipCost(items)))}</span></div>
        <p class="small muted">Prezzi IVA inclusa. Indirizzo e dati per la fattura (anche codice fiscale o partita IVA) si inseriscono nella pagina di pagamento.</p>
        ${rent ? `<p class="note small" style="margin:0 0 12px">Il noleggio (${esc(items.find((l) => l.product.rent).variant.label)}) <b>si rinnova automaticamente</b> allo stesso prezzo alla fine del periodo, finché non restituisci i dispositivi: per chiuderlo contatta Equistasi prima della data di rinnovo.</p>` : ''}
        <div class="co-extra">
          <label for="co-sconto">Codice sconto</label>
          ${EXTRA.sconto ? `<p class="co-ok">✓ <b>${esc(EXTRA.sconto.codice)}</b> · ${esc(EXTRA.sconto.descrizione)}${rent ? ' sul primo pagamento' : ''} <button type="button" class="linkbtn" id="co-sconto-x">Togli</button></p>`
            : `<form class="co-row" id="co-sconto-f"><input id="co-sconto" autocomplete="off" autocapitalize="characters" maxlength="40" placeholder="Es. BENVENUTO10" /><button class="btn" type="submit">Applica</button></form>`}
          <p class="small" id="co-sconto-msg" role="status" hidden></p>
          <label for="co-rif">Codice di riferimento <span class="muted">(facoltativo)</span></label>
          <input id="co-rif" class="co-in" maxlength="60" autocomplete="off" value="${esc(EXTRA.rif)}" placeholder="Es. il codice del tuo medico, fisioterapista o product specialist" />
          <label for="co-ricetta">Hai una prescrizione? Caricala <span class="muted">(facoltativo)</span></label>
          ${EXTRA.file ? `<p class="co-ok">📎 ${esc(EXTRA.file.name)} <button type="button" class="linkbtn" id="co-ricetta-x">Rimuovi</button></p>
            <label class="check"><input type="checkbox" id="co-ricetta-ok"${EXTRA.ricettaOk ? ' checked' : ''} /> <span>Acconsento al trattamento dei dati sulla salute contenuti nella prescrizione, solo per la gestione di questo ordine.</span></label>`
            : `<input type="file" id="co-ricetta" class="co-in" accept="application/pdf,image/jpeg,image/png,image/heic,image/heif,image/webp" /><p class="small muted" style="margin:4px 0 0">PDF o foto, massimo 10 MB. La vede solo l’ufficio Equistasi.</p>`}
        </div>
        <div id="co-terms">${termsHtml(rent)}</div>
        <label class="check"><input type="checkbox" id="co-promemoria" /> <span>Facoltativo: se non completo il pagamento, mandatemi una email per ricordarmelo.</span></label>
        <label class="check"><input type="checkbox" id="co-newsletter" /> <span>Facoltativo: iscrivimi alla newsletter di Equistasi (novità, eventi, offerte). Posso disiscrivermi in ogni momento.</span></label>
        <label class="check"><input type="checkbox" id="co-ok" /> <span>Ho letto che Equistasi® è un dispositivo medico da usare secondo le istruzioni d’uso e che in caso di dubbi mi rivolgo al medico o al farmacista.</span></label>
        <button class="btn primary block" id="co-pay" type="button">Paga in modo sicuro →</button>
        <p class="small" id="co-err" role="alert" style="color:#b42318;margin:10px 0 0" hidden></p>
        <ul class="trust"><li>Pagamento protetto da Stripe: carta, Apple Pay, Google Pay</li><li>I dati della carta non passano dal sito Equistasi</li><li>Assistenza: ${SITE.phone} · ${SITE.contactEmail}</li></ul>
      </aside>
    </div>`;
    bindLines(box); bindAddons(box);
    loadTerms(rent);
    const ok = $('#co-ok'); const pay = $('#co-pay');
    const blocked = () => TERMS.rent !== rent || TERMS.loading || (rent && TERMS.data && !TERMS.data.noleggio_possibile);
    const missing = () => [ok].concat($$('[data-cons]', box), $$('#co-ricetta-ok', box)).find((c) => !c.checked);
    const scF = $('#co-sconto-f'), scMsg = $('#co-sconto-msg');
    if (scF) scF.addEventListener('submit', async (e) => {
      e.preventDefault(); const code = $('#co-sconto').value.trim(); if (!code) return;
      const b = scF.querySelector('button'); b.disabled = true; scMsg.hidden = true;
      try {
        const r = await api({ action: 'sconto', codice: code }); const d = await r.json().catch(() => ({}));
        if (r.ok && d.codice) {
          if (d.minimo && (Cart.total() + shipCost(items)) * 100 < d.minimo) { scMsg.textContent = `Questo codice vale per ordini da almeno ${fmt(d.minimo / 100)}.`; scMsg.hidden = false; }
          else { EXTRA.sconto = d; renderCheckout(); return; }
        } else { scMsg.textContent = 'Codice non valido o scaduto.'; scMsg.hidden = false; }
      } catch (err) { scMsg.textContent = 'Non riusciamo a controllare il codice: riprova.'; scMsg.hidden = false; }
      b.disabled = false;
    });
    if ($('#co-sconto-x')) $('#co-sconto-x').onclick = () => { EXTRA.sconto = null; renderCheckout(); };
    $('#co-rif').addEventListener('input', (e) => { EXTRA.rif = e.target.value.trim(); });
    if ($('#co-ricetta')) $('#co-ricetta').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      if (!RICETTA_TIPI.includes(f.type)) { toast('La prescrizione deve essere un PDF o una foto'); e.target.value = ''; return; }
      if (f.size > 10 * 1024 * 1024) { toast('Il file supera 10 MB'); e.target.value = ''; return; }
      EXTRA.file = f; EXTRA.path = ''; EXTRA.ricettaOk = false; renderCheckout();
    });
    if ($('#co-ricetta-x')) $('#co-ricetta-x').onclick = () => { EXTRA.file = null; EXTRA.path = ''; EXTRA.ricettaOk = false; renderCheckout(); };
    if ($('#co-ricetta-ok')) $('#co-ricetta-ok').addEventListener('change', (e) => { EXTRA.ricettaOk = e.target.checked; sync(); });
    const sync = () => { const off = !!missing() || blocked(); pay.style.opacity = off ? 0.5 : 1; pay.setAttribute('aria-disabled', String(off)); };
    $$('[data-cons]', box).forEach((c) => c.addEventListener('change', () => { CONS[c.dataset.cons] = c.checked; sync(); }));
    ok.checked = !!CONS._ok; ok.addEventListener('change', () => { CONS._ok = ok.checked; sync(); }); sync();
    pay.addEventListener('click', () => {
      if (blocked()) return;
      const m = missing(); if (m) { m.focus(); toast('Spunta tutte le caselle prima di procedere'); return; }
      pagaConStripe(pay);
    });
    if (!renderCheckout.once && new URLSearchParams(location.search).get('pagamento') === 'annullato') toast('Pagamento annullato: il carrello è ancora qui.');
    renderCheckout.once = true;
  }

  /* ───── Conferma dopo il pagamento (grazie.html?session_id=…) ───── */
  async function grazie() {
    const box = $('#grazie'); if (!box) return;
    const id = new URLSearchParams(location.search).get('session_id') || '';
    const show = (ico, t, html) => { box.innerHTML = `<div style="font-size:48px">${ico}</div><h1 class="h2">${t}</h1>${html}`; };
    const help = `<p class="muted">Per qualsiasi domanda: ${SITE.phone} · <a href="mailto:${SITE.contactEmail}">${SITE.contactEmail}</a></p>`;
    let d = null;
    for (let i = 0; i < 3 && !d; i++) {
      try {
        const r = await fetch(SITE.checkoutApi, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SITE.supabaseKey }, body: JSON.stringify({ action: 'status', session_id: id }) });
        if (r.ok) d = await r.json(); else if (r.status < 500) break;
      } catch (e) { /* riprova */ }
      if (!d) await new Promise((ok) => setTimeout(ok, 1500));
    }
    if (d && d.complete) {
      Cart.write([]);
      show('✅', 'Grazie, ordine ricevuto!', `<p>${d.paid ? 'Il pagamento è andato a buon fine' : 'Il pagamento è in lavorazione'}${d.totale ? ' (' + fmt(d.totale / 100) + ')' : ''}: riceverai la ricevuta via email da Stripe e ti contatteremo per la spedizione.</p>
        ${d.consenso ? `<p class="small muted">ID digitale dei consensi che hai dato: <b>${esc(d.consenso)}</b>. Conservalo: identifica il contratto e le condizioni che hai accettato.</p>` : ''}
        ${d.noleggio ? '<p class="note small">Noleggio: si rinnova automaticamente alla fine del periodo finché non restituisci i dispositivi. Per chiuderlo contattaci prima della data di rinnovo.</p>' : ''}
        <p>Nel frattempo scarica <a href="${SITE.appUrl}" target="_blank" rel="noopener">l’app Equistasi Point</a>: quando arrivano i dispositivi inserisci il numero di serie e l’app ti guida nell’applicazione.</p>
        ${help}<a class="btn primary" href="index.html">Torna al sito</a>`);
    } else if (d) {
      show('🛒', 'Il pagamento non è stato completato', `<p class="muted">Il carrello è ancora disponibile: puoi riprovare quando vuoi.</p>${help}<a class="btn primary" href="carrello.html">Torna al carrello</a>`);
    } else {
      show('ℹ️', 'Non riusciamo a verificare il pagamento', `<p class="muted">Se hai completato il pagamento riceverai comunque la ricevuta via email da Stripe.</p>${help}<a class="btn" href="index.html">Torna al sito</a>`);
    }
  }

  // Newsletter: iscrizione dal piè di pagina; disiscrizione da newsletter.html?t=… (link in fondo a ogni email)
  const NL_API = SITE.checkoutApi.replace(/sito-checkout$/, 'newsletter');
  const nlPost = (body) => fetch(NL_API, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SITE.supabaseKey }, body: JSON.stringify(body) })
    .then(async (r) => { const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'rete'); return d; });
  function newsletter() {
    $$('.nl-form').forEach((f) => {
      const msg = $('.nl-msg', f), say = (t, cls) => { msg.textContent = t; msg.className = 'small nl-msg ' + cls; };
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = f.email.value.trim();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { say('Scrivi un indirizzo email valido.', 'err'); f.email.focus(); return; }
        if (!f.consenso.checked) { say('Per iscriverti spunta la casella del consenso.', 'err'); f.consenso.focus(); return; }
        const b = $('button', f); b.disabled = true;
        try {
          await nlPost({ action: 'iscriviti', email, consenso: true, sito: f.sito.value, pagina: location.pathname.split('/').pop() || 'index.html' });
          f.reset(); say('Grazie! Sei iscritto alla newsletter di Equistasi.', 'ok');
        } catch (err) { say('Non è stato possibile iscriverti, riprova tra poco.', 'err'); }
        b.disabled = false;
      });
    });
    const box = $('#nl-unsub'); if (!box) return;
    const t = new URLSearchParams(location.search).get('t');
    if (!t) return;
    box.innerHTML = '<h1 class="h2">Vuoi disiscriverti dalla newsletter?</h1><p class="muted">Non riceverai più le email della newsletter di Equistasi. Le email sugli ordini continueranno ad arrivare.</p><button class="btn primary" type="button" id="nl-unsub-go">Sì, disiscrivimi</button>';
    $('#nl-unsub-go').addEventListener('click', async (e) => {
      e.target.disabled = true;
      try {
        const d = await nlPost({ action: 'disiscriviti', t });
        box.innerHTML = d.ok ? '<div style="font-size:48px">✓</div><h1 class="h2">Ti sei disiscritto</h1><p class="muted">Non riceverai più la newsletter di Equistasi. Se cambi idea puoi iscriverti di nuovo dal modulo in fondo alla pagina.</p>'
          : '<h1 class="h2">Link non valido</h1><p class="muted">Il link non è più valido. Per disiscriverti scrivi a <a href="mailto:info@equistasi.com">info@equistasi.com</a>.</p>';
      } catch (err) { e.target.disabled = false; box.insertAdjacentHTML('beforeend', '<p class="nl-msg err">Errore di rete, riprova.</p>'); }
    });
  }

  function menu() {
    const b = $('.menu-btn'); const n = $('.nav'); if (!b || !n) return;
    b.addEventListener('click', () => { const o = n.classList.toggle('open'); b.setAttribute('aria-expanded', String(o)); });
  }

  document.addEventListener('DOMContentLoaded', () => {
    mountDrawer(); menu(); renderProducts(); quiz(); paint(); grazie(); newsletter();
    $$('[data-cart-open]').forEach((b) => b.addEventListener('click', openDrawer));
    $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
  });
  window.addEventListener('storage', (e) => { if (e.key === KEY) paint(); });
  // testi.js cambia le foto dei prodotti (scelte in /admin/): schede e carrello si ridisegnano
  window.EqSito = { refresh() { if (document.readyState === 'loading') return; renderProducts(); paint(); } };
})();
