/* Sito Equistasi — testi e immagini modificati dall'ufficio (/admin/ → Gestione del sito → Testi e immagini).
   All'apertura della pagina dà a ogni testo e immagine statici una chiave stabile
   (pagina:impronta del testo o dell'immagine originale:n) e applica le modifiche salvate nella tabella site_content.
   Gira prima di DOMContentLoaded, quindi vede la pagina come esce dal build (contenuti dinamici esclusi). */
(function () {
  const SITE = window.SITE || {};
  const PAGE = (location.pathname.split('/').pop() || 'index.html').replace(/\.html$/, '') || 'index';
  // Contenuti generati dal codice o gestiti altrove (catalogo, novità, negozi, azienda, carrello…): non si modificano qui
  const SKIP = '.brand,.foot-logo,[data-products],[data-group],[data-news],[data-news-wrap] [data-news],#pub-list,#pub-n,#pub-f,[data-azienda],#stores,#st-kinds,#st-n,#st-me-msg,#st-map,#checkout,#grazie,#nl-unsub,#quiz,[data-pid],[data-year],[data-cart-count],.drawer,#toast,form,button,input,select,textarea,script,noscript,style,svg,template,iframe,[data-noedit]';
  const INLINE = new Set(['B', 'STRONG', 'I', 'EM', 'BR', 'SPAN', 'A', 'SUP', 'SUB', 'SMALL', 'U', 'MARK']);
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const hash = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); };

  // Solo formattazione semplice: grassetto, corsivo, a capo, link (http/https, pagine del sito, email, telefono), span con classe
  function clean(html) {
    const t = document.createElement('template'); t.innerHTML = String(html || '');
    (function walk(n) {
      Array.from(n.childNodes).forEach((c) => {
        if (c.nodeType === 3) return;
        if (c.nodeType !== 1 || !INLINE.has(c.tagName)) {
          if (c.nodeType === 1 && /^(DIV|P)$/.test(c.tagName)) { walk(c); const f = document.createDocumentFragment(); if (c.previousSibling) f.appendChild(document.createElement('br')); while (c.firstChild) f.appendChild(c.firstChild); c.replaceWith(f); return; }
          if (c.nodeType === 1 && !/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED|TEMPLATE|SVG|MATH)$/.test(c.tagName)) { walk(c); c.replaceWith(...c.childNodes); } else c.remove();
          return;
        }
        Array.from(c.attributes).forEach((a) => {
          const ok = (c.tagName === 'A' && a.name === 'href' && /^(https?:|mailto:|tel:|#|[a-z0-9_./-]+(\.html)?(#[\w-]*)?$)/i.test(a.value.trim()) && !/^javascript:/i.test(a.value.trim()))
            || (c.tagName === 'A' && (a.name === 'target' || a.name === 'rel'))
            || (a.name === 'class' && /^[\w -]*$/.test(a.value));
          if (!ok) c.removeAttribute(a.name);
        });
        if (c.tagName === 'A' && c.getAttribute('target') === '_blank') c.setAttribute('rel', 'noopener');
        walk(c);
      });
    })(t.content);
    return t.innerHTML.replace(/^(<br>)+|(<br>)+$/g, '');
  }

  const items = [];
  const seen = {};
  const keyOf = (page, sig) => { const k = page + ':' + hash(sig); seen[k] = (seen[k] || 0) + 1; return k + ':' + (seen[k] - 1); };
  function scan(root, page) {
    if (!root) return;
    (function visit(el) {
      if (el.matches(SKIP)) return;
      if (el.tagName === 'IMG') {
        const src = el.getAttribute('src') || ''; if (!src) return;
        const key = keyOf(page, 'img|' + src);
        el.dataset.ek = key; items.push({ el, key, kind: 'img', page, orig: { src, alt: el.getAttribute('alt') || '', srcset: el.getAttribute('srcset') } }); return;
      }
      const kids = Array.from(el.children);
      const inline = kids.every((c) => INLINE.has(c.tagName) && !c.matches(SKIP) && !c.querySelector(SKIP + ',img'));
      const text = norm(el.textContent);
      const ownText = Array.from(el.childNodes).some((c) => c.nodeType === 3 && c.textContent.trim());
      if (inline && text && el !== root && (ownText || kids.length <= 1)) {
        const key = keyOf(page, 't|' + text);
        el.dataset.ek = key; items.push({ el, key, kind: 'text', page, orig: { html: el.innerHTML } }); return;
      }
      kids.forEach(visit);
    })(root);
  }
  scan(document.querySelector('header .nav'), 'comune');
  scan(document.querySelector('main'), PAGE);
  document.querySelectorAll('body > .gate').forEach((g) => scan(g, PAGE));
  scan(document.querySelector('footer'), 'comune');

  // Foto dei prodotti: catalogo:<prodotto> oppure catalogo:<prodotto>:<variante>
  // Testi dei prodotti: catalogo:<prodotto>:~short | ~bullets (uno per riga) | ~badge. Nome, varianti e prezzi restano nel catalogo (Stripe).
  function prodotti(rows) {
    const P = window.PRODUCTS || []; let n = 0;
    (rows || []).forEach((r) => {
      const t = /^catalogo:([\w-]+):~(short|bullets|badge)$/.exec(r.key);
      if (t) {
        const q = P.find((x) => x.id === t[1]), v = String(r.value || '').trim(); if (!q || r.kind !== 'text' || !v) return;
        q[t[2]] = t[2] === 'bullets' ? v.split('\n').map((x) => x.trim()).filter(Boolean) : v; n++; return;
      }
      const m = /^catalogo:([\w-]+)(?::([\w-]+))?$/.exec(r.key); if (!m || r.kind !== 'img' || !/^https:\/\//.test(r.value)) return;
      const p = P.find((x) => x.id === m[1]); if (!p) return;
      if (m[2]) { const v = (p.variants || []).find((x) => x.key === m[2]); if (v) { v.img = r.value; n++; } } else { p.img = r.value; n++; }
    });
    if (n && window.EqSito) window.EqSito.refresh();
  }
  function apply(rows) {
    const by = {}; (rows || []).forEach((r) => { by[r.key] = r; });
    prodotti(rows);
    items.forEach((it) => {
      const r = by[it.key]; if (!r) return;
      if (it.kind === 'text') it.el.innerHTML = clean(r.value);
      else if (/^(https:\/\/|\.\.\/img\/)/.test(r.value)) { it.el.src = r.value; it.el.removeAttribute('srcset'); if (r.alt != null) it.el.alt = r.alt; }
    });
  }

  // Nel build (prerender) la rete esterna è bloccata: nell'HTML resta il testo originale, le modifiche arrivano nel browser
  const ready = fetch(SITE.supabaseUrl + '/rest/v1/site_content?select=key,kind,value,alt&page=in.(' + encodeURIComponent(PAGE) + ',comune,catalogo)', { headers: { apikey: SITE.supabaseKey } })
    .then((r) => (r.ok ? r.json() : [])).catch(() => []).then((rows) => { apply(rows); return rows; });

  window.EqEdit = { page: PAGE, items, ready, clean, apply };
})();
