/* Sito Equistasi — carrello, schede prodotto, quiz «Trova il tuo Equistasi», checkout. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const KEY = 'eq-cart';
  const fmt = (n) => new Intl.NumberFormat('it-IT', { style: 'currency', currency: SITE.currency }).format(n);
  const priceHtml = (p) => (p.price == null ? '<span class="price"><small>Prezzo nello shop</small></span>' : `<span class="price">${fmt(p.price)}</span>`);

  /* ───── Carrello (memoria del browser) ───── */
  const Cart = {
    read() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } },
    write(c) { localStorage.setItem(KEY, JSON.stringify(c)); paint(); },
    add(id, qty = 1) { const c = Cart.read(); const l = c.find((x) => x.id === id); if (l) l.qty += qty; else c.push({ id, qty }); Cart.write(c); },
    set(id, qty) { let c = Cart.read(); c = qty > 0 ? c.map((x) => (x.id === id ? { id, qty } : x)) : c.filter((x) => x.id !== id); Cart.write(c); },
    items() { return Cart.read().map((l) => ({ ...l, product: PRODUCT(l.id) })).filter((l) => l.product); },
    count() { return Cart.read().reduce((a, l) => a + l.qty, 0); },
    total() { const it = Cart.items(); if (it.some((l) => l.product.price == null)) return null; return it.reduce((a, l) => a + l.qty * l.product.price, 0); },
  };
  window.EqCart = Cart;

  /* ───── Carrello laterale ───── */
  function mountDrawer() {
    document.body.insertAdjacentHTML('beforeend', `
      <aside class="drawer" id="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-t" aria-hidden="true">
        <div class="drawer-head"><h3 id="drawer-t">Il tuo carrello</h3><button class="x-btn" data-close aria-label="Chiudi">×</button></div>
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

  function lineHtml(l, small) {
    const p = l.product;
    return `<div class="line">
      <img src="${esc(p.img)}" alt="" />
      <div><b>${esc(p.name)}</b>${p.price != null ? `<span class="small muted">${fmt(p.price)} cad.</span>` : ''}
        <div style="display:flex;align-items:center;gap:10px;margin-top:6px">
          <span class="qty"><button data-q="${p.id}" data-d="-1" aria-label="Diminuisci">−</button><span>${l.qty}</span><button data-q="${p.id}" data-d="1" aria-label="Aumenta">+</button></span>
          <button class="rm" data-rm="${p.id}">Rimuovi</button>
        </div>
      </div>
      <b>${p.price != null ? fmt(p.price * l.qty) : ''}</b>
    </div>`;
  }
  function bindLines(root) {
    $$('[data-q]', root).forEach((b) => b.addEventListener('click', () => { const l = Cart.read().find((x) => x.id === b.dataset.q); Cart.set(b.dataset.q, (l ? l.qty : 0) + Number(b.dataset.d)); }));
    $$('[data-rm]', root).forEach((b) => b.addEventListener('click', () => Cart.set(b.dataset.rm, 0)));
  }

  function paint() {
    const n = Cart.count();
    $$('[data-cart-count]').forEach((el) => { el.textContent = n; el.hidden = !n; });
    const body = $('#drawer-body'); const foot = $('#drawer-foot');
    if (body) {
      const items = Cart.items();
      body.innerHTML = items.length ? items.map((l) => lineHtml(l)).join('') : `<div class="empty"><div style="font-size:40px">🛒</div><p>Il carrello è vuoto.</p><a class="btn dark" href="prodotti.html">Scopri i prodotti</a></div>`;
      bindLines(body);
      const t = Cart.total();
      foot.innerHTML = items.length ? `${t != null ? `<div class="total"><span>Totale</span><span>${fmt(t)}</span></div>` : ''}
        <a class="btn primary block" href="carrello.html">Vai al riepilogo e paga</a>
        <p class="small muted" style="text-align:center;margin:10px 0 0">Spedizione e pagamento sicuro sullo shop ufficiale Equistasi.</p>` : '';
    }
    renderCheckout();
  }

  function toast(msg) { const t = $('#toast'); t.innerHTML = msg; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), 2400); }

  /* ───── Schede prodotto ───── */
  function productCard(p, reco) {
    return `<article class="card product" id="p-${p.id}">
      ${reco ? '<span class="badge-reco">Consigliato per te</span>' : ''}
      <div class="pic"><img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy" /></div>
      <div class="body">
        <h3>${esc(p.name)}</h3>
        <p class="muted">${esc(p.short)}</p>
        <ul>${p.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
        <div class="buy">${priceHtml(p)}<button class="btn primary" data-add="${p.id}" style="margin-left:auto">Aggiungi al carrello</button></div>
      </div>
    </article>`;
  }
  function renderProducts() {
    $$('[data-products]').forEach((box) => {
      const only = box.dataset.products ? box.dataset.products.split(',') : null;
      const reco = new URLSearchParams(location.search).get('consigliato');
      let list = PRODUCTS.filter((p) => !only || only.includes(p.id));
      if (reco) list = list.slice().sort((a, b) => (b.id === reco) - (a.id === reco));
      box.innerHTML = list.map((p) => productCard(p, p.id === reco)).join('');
    });
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]'); if (!b) return;
    Cart.add(b.dataset.add, 1);
    toast(`<b>✓</b> ${esc(PRODUCT(b.dataset.add).name)} aggiunto · <u style="cursor:pointer" id="toast-open">Vedi carrello</u>`);
    const o = $('#toast-open'); if (o) o.addEventListener('click', openDrawer);
  });

  /* ───── Quiz «Trova il tuo Equistasi» ───── */
  const QUIZ = [
    { k: 'per', q: 'Per chi cerchi Equistasi?', o: [['me', '🙋', 'Per me'], ['fam', '🤝', 'Per un familiare'], ['pro', '🩺', 'Sono un professionista sanitario']] },
    { k: 'need', q: 'Qual è l’esigenza principale?', o: [['dolore', '💢', 'Dolore muscolare o articolare'], ['neuro', '🧠', 'Equilibrio e cammino (Parkinson, sclerosi multipla, atassie…)'], ['sport', '🏃', 'Sport e performance']] },
    { k: 'zone', q: 'Quante zone vuoi trattare?', o: [['one', '①', 'Una zona alla volta'], ['many', '③', 'Più zone insieme']] },
    { k: 'skin', q: 'Preferisci…', o: [['silicone', '♻️', 'Un dispositivo riutilizzabile'], ['gel', '🧴', 'Custodie usa e getta, per pelle delicata']] },
  ];
  function quiz() {
    const box = $('#quiz'); if (!box) return;
    const ans = {}; let i = 0;
    const draw = () => {
      if (ans.per === 'pro') { location.href = 'professionisti.html'; return; }
      if (i >= QUIZ.length) return result();
      const s = QUIZ[i];
      box.innerHTML = `<div class="quiz-progress" aria-hidden="true"><i style="width:${(i / QUIZ.length) * 100}%"></i></div>
        <p class="small muted" style="margin:0 0 6px">Domanda ${i + 1} di ${QUIZ.length}</p>
        <div class="quiz-q" id="qq">${s.q}</div>
        <div class="opts" role="group" aria-labelledby="qq">${s.o.map(([v, e, t]) => `<button class="opt" data-v="${v}" aria-pressed="${ans[s.k] === v}"><span class="e">${e}</span>${t}</button>`).join('')}</div>
        <div class="quiz-nav">${i ? '<button class="btn" id="q-back">← Indietro</button>' : '<span></span>'}<span class="small muted" style="align-self:center">Bastano 20 secondi</span></div>`;
      $$('.opt', box).forEach((b) => b.addEventListener('click', () => { ans[s.k] = b.dataset.v; i++; draw(); }));
      const bk = $('#q-back', box); if (bk) bk.addEventListener('click', () => { i--; draw(); });
    };
    const result = () => {
      let id = ans.skin === 'gel' ? 'gel' : 'silicone';
      if (ans.need === 'sport') id = 'elvy';
      else if (ans.zone === 'many' || ans.need === 'neuro') id = 'kit';
      const p = PRODUCT(id);
      const why = {
        dolore: 'Nell’app Equistasi Point tocchi dove senti dolore e vedi esattamente dove applicare il dispositivo (la X sul trigger point).',
        neuro: 'Nell’app trovi i protocolli e i video dedicati al profilo «patologia neurologica», da seguire insieme al tuo medico o fisioterapista.',
        sport: 'Con l’app Elvy misuri equilibrio, salti e corsa prima e dopo, e vedi i tuoi progressi a 15 e 30 giorni.',
      }[ans.need];
      box.innerHTML = `<div class="quiz-progress"><i style="width:100%"></i></div>
        <div class="reco">
          <img src="${esc(p.img)}" alt="${esc(p.name)}" />
          <div>
            <span class="eyebrow">Il nostro consiglio</span>
            <h3 style="font-size:26px">${esc(p.name)}</h3>
            <p class="muted">${esc(p.short)}</p>
            <ul>${p.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}<li>${esc(why)}</li></ul>
            <div class="buy">${priceHtml(p)}
              <button class="btn primary" data-add="${p.id}">Aggiungi al carrello</button>
              <a class="btn" href="prodotti.html?consigliato=${p.id}">Confronta i prodotti</a>
            </div>
            <p class="small" style="margin:14px 0 0"><a href="#" id="q-restart">Rifai il test</a></p>
          </div>
        </div>`;
      $('#q-restart', box).addEventListener('click', (e) => { e.preventDefault(); i = 0; Object.keys(ans).forEach((k) => delete ans[k]); draw(); });
    };
    /* I riquadri «Per chi è» della home rispondono già alle prime due domande */
    $$('[data-pick]').forEach((a) => a.addEventListener('click', () => { ans.per = 'me'; ans.need = a.dataset.pick; i = 2; draw(); }));
    draw();
  }

  /* ───── Riepilogo e pagamento (carrello.html) ───── */
  function renderCheckout() {
    const box = $('#checkout'); if (!box) return;
    const items = Cart.items();
    if (!items.length) {
      box.innerHTML = `<div class="card empty"><div style="font-size:48px">🛒</div><h3>Il carrello è vuoto</h3><p>Fai il test per trovare il dispositivo giusto per te, oppure guarda tutti i prodotti.</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn primary" href="index.html#trova">Trova il tuo Equistasi</a><a class="btn" href="prodotti.html">Tutti i prodotti</a></div></div>`;
      return;
    }
    const t = Cart.total();
    box.innerHTML = `<div class="co-grid">
      <div class="card">
        <h3>1 · Controlla il tuo ordine</h3>
        <div id="co-lines">${items.map((l) => lineHtml(l)).join('')}</div>
        <h3 style="margin-top:28px">2 · Dopo l’acquisto</h3>
        <ol class="muted" style="padding-left:20px;margin:0">
          <li>Ricevi il dispositivo a casa con il cerotto applicatore in omaggio.</li>
          <li>Apri <a href="${SITE.appUrl}" target="_blank" rel="noopener">l’app Equistasi Point</a> e inserisci il numero di serie del dispositivo.</li>
          <li>Scegli il tuo profilo e segui la mappa: l’app ti mostra dove applicarlo e per quanto tempo.</li>
        </ol>
      </div>
      <aside class="card summary">
        <h3>3 · Paga in modo sicuro</h3>
        ${t != null ? `<div class="total"><span>Totale prodotti</span><span>${fmt(t)}</span></div><p class="small muted">Spese di spedizione calcolate nello shop.</p>` : `<p class="small muted">Prezzi, spedizione e totale definitivi sono indicati nello shop ufficiale prima del pagamento.</p>`}
        <label class="check"><input type="checkbox" id="co-ok" /> <span>Ho letto che Equistasi è un dispositivo da usare secondo le istruzioni d’uso e che in caso di dubbi mi rivolgo al medico o al farmacista.</span></label>
        <a class="btn primary block" id="co-pay" href="${esc(SITE.checkoutUrl(items))}" target="_blank" rel="noopener" aria-disabled="true">Paga in modo sicuro →</a>
        <ul class="trust"><li>Pagamento protetto sullo shop ufficiale Equistasi</li><li>App Equistasi Point inclusa con il numero di serie</li><li>Assistenza dal team Equistasi</li></ul>
      </aside>
    </div>`;
    bindLines(box);
    const ok = $('#co-ok'); const pay = $('#co-pay');
    const sync = () => { pay.style.opacity = ok.checked ? 1 : .5; pay.setAttribute('aria-disabled', String(!ok.checked)); };
    ok.addEventListener('change', sync); sync();
    pay.addEventListener('click', (e) => { if (!ok.checked) { e.preventDefault(); ok.focus(); toast('Conferma la casella prima di procedere'); } });
  }

  /* ───── Menu mobile ───── */
  function menu() {
    const b = $('.menu-btn'); const n = $('.nav'); if (!b || !n) return;
    b.addEventListener('click', () => { const o = n.classList.toggle('open'); b.setAttribute('aria-expanded', String(o)); });
  }

  document.addEventListener('DOMContentLoaded', () => {
    mountDrawer(); menu(); renderProducts(); quiz(); paint();
    $$('[data-cart-open]').forEach((b) => b.addEventListener('click', openDrawer));
    $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
  });
  window.addEventListener('storage', (e) => { if (e.key === KEY) paint(); });
})();
