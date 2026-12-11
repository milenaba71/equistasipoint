/* Novità di Equistasi nell'app.
   - Le scrive l'ufficio da app.equistasi.com/admin/ (tabella Supabase «news»); qui si leggono solo quelle pubblicate e non scadute.
   - Si scaricano al massimo una volta ogni ora e restano salvate sul telefono (funziona anche senza rete).
   - Ognuna può essere per tutti o solo per certi tipi di dispositivo (silicon, gel, prof, rent: vedi js/access.js).
   - In più «public»: si vede anche senza dispositivo abbinato, nella schermata «Attiva l'app».
   - Campanella nella barra in basso con il numero da leggere; in Home riquadro «Nuovo»; pagina #/novita con tutte. */
(function () {
  const T = (s, o) => (window.T ? window.T(s, o) : s);
  const raw = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage non disponibile */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const safeUrl = (u) => (/^https:\/\//i.test(u || '') ? u : '');
  const HOUR = 36e5;
  const cfg = () => window.APP_CONFIG || {};
  // letture anonime: codice casuale del telefono (lo crea app.js), mai seriali o dati personali
  const platform = () => { const C = window.Capacitor; return C && C.getPlatform ? C.getPlatform() : 'web'; };
  function rpc(name, body) {
    const c = cfg(); const ph = raw('eq-phone-id');
    if (!(c.supabaseUrl && c.pointKey) || !ph) return;
    fetch(c.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rpc/' + name, {
      method: 'POST', headers: { apikey: c.pointKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ p_phone: ph, p_platform: platform() }, body)), cache: 'no-store', keepalive: true,
    }).then((r) => { if (r.ok && name === 'news_seen') put('tp-news-sent', JSON.stringify(body.p_ids.concat(sent()).slice(0, 200))); }).catch(() => { /* senza rete: si riprova la prossima volta */ });
  }
  function sent() { try { return JSON.parse(raw('tp-news-sent') || '[]'); } catch (e) { return []; } }
  // segna come lette (una volta per telefono) le novità mostrate nella pagina
  function reportSeen(ids) { const s = sent(); const fresh = ids.filter((id) => !s.includes(id)).slice(0, 20); if (fresh.length) rpc('news_seen', { p_ids: fresh }); }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-news-id]');
    if (a) rpc('news_click', { p_id: a.dataset.newsId });
  });

  function cached() { try { return JSON.parse(raw('tp-news') || '[]'); } catch (e) { return []; } }
  function seen() { try { return JSON.parse(raw('tp-news-seen') || '[]'); } catch (e) { return []; } }

  // solo quelle per tutti o per il tipo di dispositivo di questo telefono, non scadute
  function list() {
    const kind = raw('tp-kind');
    const now = Date.now();
    return cached().filter((n) => {
      const a = Array.isArray(n.audience) ? n.audience : ['all'];
      if (!(a.includes('all') || (kind && a.includes(kind)))) return false;
      return !n.expires_at || new Date(n.expires_at).getTime() > now;
    });
  }
  // scelte dall'ufficio per chi non ha ancora abbinato un dispositivo: si vedono nella schermata «Attiva l'app»
  const publicList = () => { const now = Date.now(); return cached().filter((n) => Array.isArray(n.audience) && n.audience.includes('public') && (!n.expires_at || new Date(n.expires_at).getTime() > now)); };
  function renderGate() {
    const box = document.getElementById('gate-news');
    if (!box) return;
    const items = raw('tp-serial') ? [] : publicList().slice(0, 3);
    box.hidden = !items.length;
    box.innerHTML = items.length ? '<h3>' + T('Novità di Equistasi') + '</h3>' + items.map((n) => {
      const img = safeUrl(n.image_url); const link = safeUrl(n.link_url);
      return '<article class="gate-news-item">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" />' : '') + '<div><b>' + esc(n.title) + '</b>' +
        (n.body ? '<p>' + esc(n.body) + '</p>' : '') +
        (link ? '<a href="' + esc(link) + '" target="_blank" rel="noopener" data-news-id="' + esc(n.id) + '">' + esc(n.link_label || T('Scopri di più')) + ' ›</a>' : '') + '</div></article>';
    }).join('') : '';
    if (items.length) reportSeen(items.map((n) => n.id));
  }
  const unseen = () => { const s = seen(); return list().filter((n) => !s.includes(n.id)); };
  function markSeen() { put('tp-news-seen', JSON.stringify(list().map((n) => n.id).concat(seen()).slice(0, 200))); updateBadge(); }
  // campanella nella barra in basso: numero di novità da leggere
  function updateBadge() {
    const b = document.getElementById('news-badge');
    if (!b) return;
    const n = unseen().length;
    b.hidden = !n; b.textContent = n > 9 ? '9+' : String(n);
    const tab = document.getElementById('tab-news');
    if (tab) tab.setAttribute('aria-label', n ? T('Novità: {n} da leggere', { n }) : T('Novità'));
  }

  async function refresh(force) {
    const c = cfg();
    if (!(c.supabaseUrl && c.pointKey)) return;
    if (!force && Date.now() - Number(raw('tp-news-at') || 0) < HOUR) return;
    try {
      const r = await fetch(c.supabaseUrl.replace(/\/$/, '') + '/rest/v1/news?select=id,title,body,image_url,link_url,link_label,audience,publish_at,expires_at&order=publish_at.desc&limit=20',
        { headers: { apikey: c.pointKey }, cache: 'no-store' });
      if (!r.ok) return;
      const before = unseen().length;
      const data = await r.json();
      put('tp-news', JSON.stringify(Array.isArray(data) ? data : []));
      put('tp-news-at', String(Date.now()));
      updateBadge(); renderGate();
      // c'è una novità nuova e si è in Home: ridisegna
      if (unseen().length !== before && /^#?\/?$/.test(location.hash)) window.dispatchEvent(new HashChangeEvent('hashchange'));
    } catch (e) { /* senza rete: restano quelle salvate */ }
  }

  const day = (t) => { try { return new Date(t).toLocaleDateString(window.LANG === 'en' ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } };

  // riquadro in Home: solo se c'è qualcosa da leggere
  function bannerHtml() {
    const n = unseen()[0];
    if (!n) return '';
    const more = unseen().length - 1;
    const img = safeUrl(n.image_url);
    return '<a class="card news-banner" href="#/novita">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" />' : '') +
      '<div><span class="news-new">' + T('Nuovo') + '</span><b>' + esc(n.title) + '</b>' +
      '<span class="small muted">' + (more > 0 ? T('e altre {n} novità', { n: more }) + ' · ' : '') + T('Leggi le novità di Equistasi ›') + '</span></div></a>';
  }

  // collegamento fisso (pagina Altro)
  const linkHtml = () => '<div class="card"><h3>' + T('Novità di Equistasi') + '</h3><p class="small">' + T('Notizie, eventi e consigli dal team Equistasi.') +
    '</p><a class="btn" href="#/novita">' + T('Apri le novità') + (unseen().length ? ' <span class="news-new">' + unseen().length + '</span>' : '') + '</a></div>';

  function itemHtml(n, isNew) {
    const img = safeUrl(n.image_url); const link = safeUrl(n.link_url);
    return '<article class="card news-item">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" />' : '') +
      '<div class="small muted">' + (isNew ? '<span class="news-new">' + T('Nuovo') + '</span> ' : '') + esc(day(n.publish_at)) + '</div>' +
      '<h3>' + esc(n.title) + '</h3>' + (n.body ? '<p class="news-body">' + esc(n.body) + '</p>' : '') +
      (link ? '<a class="btn primary" href="' + esc(link) + '" target="_blank" rel="noopener" data-news-id="' + esc(n.id) + '">' + esc(n.link_label || T('Scopri di più')) + ' ›</a>' : '') + '</article>';
  }

  function render(app) {
    const s = seen(); const items = list();
    app.innerHTML = '<div class="detail-head"><div class="eyebrow">Equistasi</div><h1>' + T('Novità') + '</h1></div>' +
      (items.length ? '<div class="news-list">' + items.map((n) => itemHtml(n, !s.includes(n.id))).join('') + '</div>'
        : '<div class="card"><p class="small" style="margin:0">' + T('Per ora non ci sono novità. Torna a trovarci presto!') + '</p></div>');
    markSeen();
    reportSeen(items.map((n) => n.id));
    refresh(true).then(() => { if (location.hash.indexOf('novita') >= 0 && list().length !== items.length) render(app); });
  }

  setTimeout(() => { updateBadge(); renderGate(); refresh(!raw('tp-serial')); }, 2500);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refresh(false); });

  window.EqNews = { bannerHtml, linkHtml, render, refresh, updateBadge, renderGate };
})();
