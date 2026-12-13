/* Sito Equistasi — novità e negozi/farmacie gestiti dall'ufficio su /admin/ (Supabase, tabelle «news» e «stores»).
   Sul sito si vedono solo le novità pubblicate, non scadute e con «sito web» spuntato; i punti vendita visibili. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safe = (u) => (/^https:\/\//i.test(u || '') ? u : '');
  const day = (t) => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });

  async function rest(path) {
    const r = await fetch(SITE.supabaseUrl + '/rest/v1/' + path, { headers: { apikey: SITE.supabaseKey } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  function ld(obj) { const s = document.createElement('script'); s.type = 'application/ld+json'; s.textContent = JSON.stringify(obj); document.head.appendChild(s); }

  /* ───── Novità ───── */
  const newsCard = (n, big) => {
    const img = safe(n.image_url); const link = safe(n.link_url);
    return `<article class="card news${big ? ' big' : ''}" id="n-${esc(n.id)}">
      ${img ? `<img src="${esc(img)}" alt="" loading="lazy" />` : ''}
      <div class="body">
        <time class="small muted" datetime="${esc(n.publish_at)}">${esc(day(n.publish_at))}</time>
        <h3>${esc(n.title)}</h3>
        ${n.body ? `<p class="muted">${esc(n.body)}</p>` : ''}
        ${link ? `<a class="btn dark" href="${esc(link)}" target="_blank" rel="noopener">${esc(n.link_label || 'Scopri di più')} ↗</a>` : ''}
      </div>
    </article>`;
  };
  async function news() {
    const boxes = $$('[data-news]'); if (!boxes.length) return;
    let items = [];
    try { items = await rest('news?select=id,title,body,image_url,link_url,link_label,publish_at&audience=cs.{sito}&order=publish_at.desc&limit=60'); } catch (e) { items = null; }
    boxes.forEach((box) => {
      const max = Number(box.dataset.news) || 0; const list = (items || []).slice(0, max || undefined);
      const wrap = box.closest('[data-news-wrap]');
      if (wrap) wrap.hidden = !list.length;
      box.innerHTML = list.length ? list.map((n) => newsCard(n, !max)).join('')
        : `<p class="muted">${items === null ? 'Le novità non sono disponibili in questo momento.' : 'Nessuna novità per ora: torna a trovarci presto.'}</p>`;
    });
    if (items && items.length && $('[data-news="0"]')) {
      ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Novità Equistasi', itemListElement: items.map((n, i) => ({ '@type': 'ListItem', position: i + 1,
        item: { '@type': 'NewsArticle', headline: n.title.slice(0, 110), datePublished: n.publish_at, image: safe(n.image_url) || undefined, articleBody: n.body || undefined, url: location.href.split('#')[0] + '#n-' + n.id, publisher: { '@id': 'https://equistasi.com/#org' } } })) });
    }
    if (location.hash.startsWith('#n-')) { const el = $(location.hash); if (el) el.scrollIntoView(); }
  }

  /* ───── Negozi e farmacie ───── */
  const KINDS = { farmacia: 'Farmacia', parafarmacia: 'Parafarmacia', sanitaria: 'Sanitaria / ortopedia', negozio: 'Negozio', centro: 'Centro di fisioterapia' };
  const PRODS = { silicon: 'Silicon', progel: 'Pro_Gel', noleggio: 'Noleggio', accessori: 'Accessori' };
  const km = (a, b) => { const R = 6371, r = Math.PI / 180; const x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  async function stores() {
    const box = $('#stores'); if (!box) return;
    let all = []; let kind = ''; let me = null; let map = null; let layer = null; const marks = {};
    try { all = await rest('stores?select=id,name,kind,address,cap,city,province,region,phone,email,website,products,notes,lat,lng,featured&order=featured.desc,city.asc,name.asc'); }
    catch (e) { all = null; }
    // nessuna farmacia nell'elenco (o elenco non raggiungibile): niente mappa vuota, si rimanda all'acquisto online
    if (!all || !all.length) {
      ['.filters', '#st-kinds', '#st-map'].forEach((sel) => { const el = $(sel); if (el) el.hidden = true; });
      const n = $('#st-n'); if (n) n.closest('p').hidden = true;
      const band = $('.band-online'); if (band) band.closest('section').hidden = true;
      box.closest('.st-grid').classList.add('st-empty');
      box.innerHTML = `<div class="st-online">
        <span class="eyebrow">Acquista online</span>
        <h2>Le farmacie che hanno Equistasi® <span class="hl">arrivano presto.</span></h2>
        <p class="muted">Stiamo completando l’elenco di farmacie, parafarmacie e sanitarie. Intanto puoi acquistare o noleggiare Equistasi® online: spedizione in tutta Italia e un nostro consulente a disposizione.</p>
        <div class="hero-cta"><a class="btn primary" href="prodotti.html">Acquista online</a><a class="btn" href="prodotti.html#dispositivi">Noleggia per provarlo</a><a class="btn ghost" href="tel:+390295138354">📞 +39 02 95138354</a></div>
        <p class="small muted" style="margin-top:18px">Vuoi sapere se una farmacia vicino a te lo ha già? Scrivi a <a href="mailto:info@equistasi.com">info@equistasi.com</a>.</p>
      </div>`;
      return;
    }
    $('#st-kinds').innerHTML = ['', ...Object.keys(KINDS).filter((k) => all.some((s) => s.kind === k))].map((k) => `<button type="button" data-k="${k}" aria-pressed="${k === kind}">${k ? KINDS[k] : 'Tutti'}</button>`).join('');
    if (window.L && $('#st-map')) {
      map = L.map('st-map', { scrollWheelZoom: false }).setView([42.5, 12.5], 5);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
      layer = L.layerGroup().addTo(map);
    } else if ($('#st-map')) $('#st-map').hidden = true;
    const pin = (s) => L.divIcon({ className: 'pin' + (s.featured ? ' feat' : ''), html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 28], popupAnchor: [0, -26] });
    function draw() {
      const q = $('#st-q').value.trim().toLowerCase();
      let rows = all.filter((s) => (!kind || s.kind === kind) && (!q || [s.name, s.city, s.cap, s.province, s.region, s.address].join(' ').toLowerCase().includes(q)));
      if (me) rows = rows.map((s) => ({ ...s, d: s.lat != null ? km(me, s) : 1e9 })).sort((a, b) => a.d - b.d);
      $('#st-n').textContent = rows.length === 1 ? '1 punto vendita' : rows.length + ' punti vendita';
      box.innerHTML = rows.map((s) => {
        const addr = [s.address, [s.cap, s.city, s.province && '(' + s.province + ')'].filter(Boolean).join(' ')].filter(Boolean).join(', ');
        const dir = s.lat != null ? `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.name + ' ' + addr)}`;
        return `<article class="store" data-sid="${esc(s.id)}">
          <div><span class="tag ${s.kind === 'farmacia' || s.kind === 'parafarmacia' ? 'y' : 'b'}">${esc(KINDS[s.kind] || s.kind)}</span>${s.featured ? '<span class="tag">In evidenza</span>' : ''}${s.d != null && s.d < 1e9 ? `<span class="tag">${s.d < 10 ? s.d.toFixed(1) : Math.round(s.d)} km</span>` : ''}</div>
          <h3>${esc(s.name)}</h3>
          <p class="muted small">${esc(addr)}</p>
          ${(s.products || []).length ? `<p class="small">Disponibile: ${s.products.map((p) => esc(PRODS[p] || p)).join(' · ')}</p>` : ''}
          ${s.notes ? `<p class="small muted">${esc(s.notes)}</p>` : ''}
          <div class="store-a">
            ${s.phone ? `<a class="btn" href="tel:${esc(s.phone.replace(/[^\d+]/g, ''))}">📞 ${esc(s.phone)}</a>` : ''}
            <a class="btn dark" href="${esc(dir)}" target="_blank" rel="noopener">Indicazioni ↗</a>
            ${safe(s.website) ? `<a class="btn" href="${esc(s.website)}" target="_blank" rel="noopener">Sito ↗</a>` : ''}
          </div>
        </article>`;
      }).join('') || `<div class="card"><h3>Nessun punto vendita trovato</h3><p class="muted">Prova con un’altra città o provincia, oppure acquista online: spediamo in tutta Italia.</p><a class="btn primary" href="prodotti.html">Acquista online</a></div>`;
      if (map) {
        layer.clearLayers(); const pts = [];
        rows.filter((s) => s.lat != null).forEach((s) => {
          const m = L.marker([s.lat, s.lng], { icon: pin(s), title: s.name }).bindPopup(`<b>${esc(s.name)}</b><br>${esc([s.address, s.city].filter(Boolean).join(', '))}${s.phone ? '<br>' + esc(s.phone) : ''}`);
          m.addTo(layer); marks[s.id] = m; pts.push([s.lat, s.lng]);
        });
        if (me) pts.push([me.lat, me.lng]);
        if (pts.length === 1) map.setView(pts[0], 13); else if (pts.length) map.fitBounds(pts, { padding: [30, 30], maxZoom: me ? 12 : 13 });
      }
    }
    box.addEventListener('click', (e) => {
      const card = e.target.closest('[data-sid]'); if (!card || e.target.closest('a') || !map) return;
      const m = marks[card.dataset.sid]; if (m) { map.setView(m.getLatLng(), 15); m.openPopup(); $('#st-map').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    });
    $('#st-kinds').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (!b) return; kind = b.dataset.k; $$('#st-kinds button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); draw(); });
    $('#st-q').addEventListener('input', draw);
    $('#st-me').addEventListener('click', () => {
      const msg = $('#st-me-msg');
      if (!navigator.geolocation) { msg.textContent = 'Il browser non permette di trovare la posizione: scrivi la tua città.'; return; }
      msg.textContent = 'Cerco la tua posizione…';
      navigator.geolocation.getCurrentPosition((p) => { me = { lat: p.coords.latitude, lng: p.coords.longitude }; msg.textContent = 'Ordinati per distanza da te.'; $('#st-q').value = ''; draw(); },
        () => { msg.textContent = 'Posizione non disponibile: scrivi la tua città o il CAP.'; }, { timeout: 10000, maximumAge: 600000 });
    });
    const q0 = new URLSearchParams(location.search).get('q'); if (q0) $('#st-q').value = q0;
    draw();
    const T = { farmacia: 'Pharmacy', parafarmacia: 'Pharmacy', sanitaria: 'MedicalSupplyStore', negozio: 'Store', centro: 'MedicalClinic' };
    ld({ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Dove acquistare Equistasi', itemListElement: all.map((s, i) => ({ '@type': 'ListItem', position: i + 1,
      item: { '@type': T[s.kind] === 'MedicalSupplyStore' ? 'Store' : T[s.kind] || 'Store', name: s.name, telephone: s.phone || undefined, url: safe(s.website) || undefined,
        address: { '@type': 'PostalAddress', streetAddress: s.address, postalCode: s.cap, addressLocality: s.city, addressRegion: s.province, addressCountry: 'IT' },
        geo: s.lat != null ? { '@type': 'GeoCoordinates', latitude: s.lat, longitude: s.lng } : undefined } })) });
  }

  document.addEventListener('DOMContentLoaded', () => { news(); stores(); });
})();
