/* Sito Equistasi — pagina «L'azienda».
   I contenuti si scrivono in /admin/ → 🏭 L'azienda (tabella Supabase «azienda_sections», immagini nel bucket «sito»).
   Finché l'ufficio non ha salvato nulla si vede il testo predefinito qui sotto (lo stesso che l'admin propone come punto di partenza).
   Lo stesso codice disegna la pagina sul sito, l'anteprima in admin e l'HTML statico del build (per i motori di ricerca).

   Tipi di sezione:
   - intro     titolo grande, testo e una foto
   - testo     testo con foto a fianco (le altre foto sotto, piccole)
   - galleria  griglia di foto con didascalia
   - numeri    una riga per numero, nel formato «17 | studi pubblicati»
   - marchi    i loghi dei marchi su fondo blu notte: descrizione = nome del marchio, didascalia = una riga
   Nel titolo: *parola* = parola in corsivo (come «La cura comincia da come *produciamo*.»).
   Nel testo: riga vuota = nuovo paragrafo; riga che inizia con «- » = elenco puntato. */
(function (root) {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const okUrl = (u) => (/^(https:\/\/|\.\.\/img\/|img\/)/i.test(u || '') ? u : '');

  root.AZIENDA_DEFAULT = [
    { kind: 'intro', eyebrow: 'L’azienda', title: 'Equistasi, dalla ricerca al dispositivo',
      body: 'Equistasi è l’azienda dei dispositivi medici Equistasi®: piccoli dispositivi indossabili a vibrazione meccanica focale, pensati per supportare equilibrio, controllo posturale e qualità del movimento.\n\nLa nostra sede è a Gorgonzola, alle porte di Milano.',
      images: [{ url: '../img/laboratorio.jpg', alt: 'Il laboratorio Equistasi', caption: '' }] },
    { kind: 'numeri', eyebrow: '', title: 'Equistasi in numeri',
      body: '17 | studi pubblicati\n3 | studi randomizzati in doppio cieco\n1×2 cm | dimensioni del dispositivo\n0,17 g | peso del dispositivo', images: [] },
    { kind: 'galleria', eyebrow: 'Dove prende forma Equistasi', title: 'La cura comincia da come *produciamo*.',
      body: 'Equistasi viene prodotto in clean room: ambienti a contaminazione controllata dedicati alla realizzazione del dispositivo.\n\nUn luogo in cui l’attenzione ai dettagli diventa parte del lavoro quotidiano.',
      images: [] },
    { kind: 'testo', eyebrow: 'Il laboratorio', title: 'Ogni dispositivo passa dalle nostre mani',
      body: 'Nel nostro laboratorio i dispositivi vengono controllati e calibrati. Quelli a noleggio, prima di arrivare a un nuovo paziente, passano dal reset termico e da un controllo di funzionalità.\n\n- Calibrazione dei dispositivi Silicon\n- Reset termico dei dispositivi a noleggio\n- Assistenza e ritiro a domicilio',
      images: [{ url: '../img/dispositivo.jpg', alt: 'Dispositivo Equistasi Silicon', caption: '' }] },
    { kind: 'marchi', eyebrow: 'I nostri marchi', title: 'Equistasi, Equi-X, *Elvy*.',
      body: '',
      images: [{ url: '../img/marchi/equistasi-bianco.png', alt: 'Equistasi', caption: 'Il dispositivo medico indossabile a vibrazione meccanica focale.' },
        { url: '../img/marchi/equix.png', alt: 'Equi-X', caption: '' },
        { url: '../img/marchi/elvy.png', alt: 'Elvy', caption: 'Il dispositivo dedicato solo agli sportivi, con la sua app per misurare equilibrio, salti e corsa prima e dopo.' }] },
    { kind: 'testo', eyebrow: 'La ricerca', title: 'Un lavoro fatto insieme a clinici e università',
      body: 'Equistasi® è stato studiato in Parkinson, sclerosi multipla, atassie, dolore e sport. Gli studi pubblicati sono raccolti nell’area professionisti, con i link a PubMed.',
      images: [{ url: '../img/percorso-fpf.jpg', alt: 'Applicazione di Equistasi durante un protocollo', caption: '' }] },
    { kind: 'testo', eyebrow: 'Contatti', title: 'Scrivici o *chiamaci*',
      body: 'La sede non è aperta al pubblico: per informazioni, acquisti e noleggi scrivi o telefona, ti risponde un nostro consulente.\n\nEquistasi · Via C. Porta, 16 – 20064 Gorgonzola (MI)\nTelefono +39 02 95138354\ninfo@equistasi.com',
      images: [] },
  ];

  // Titolo: testo semplice, *parola* in corsivo
  const ttl = (t) => esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>');
  function text(body) {
    const blocks = String(body || '').replace(/\r/g, '').split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
    return blocks.map((b) => {
      const lines = b.split('\n');
      if (lines.every((l) => /^-\s+/.test(l))) return '<ul>' + lines.map((l) => '<li>' + esc(l.replace(/^-\s+/, '')) + '</li>').join('') + '</ul>';
      return '<p>' + lines.map(esc).join('<br>') + '</p>';
    }).join('');
  }
  function fig(im, cls, eager) {
    const u = okUrl(im && im.url); if (!u) return '';
    return `<figure class="${cls}"><img src="${esc(u)}" alt="${esc(im.alt || '')}" loading="${eager ? 'eager' : 'lazy'}" />${im.caption ? `<figcaption>${esc(im.caption)}</figcaption>` : ''}</figure>`;
  }
  function section(s, i) {
    const ims = (s.images || []).filter((im) => okUrl(im && im.url));
    const head = (s.eyebrow ? `<span class="eyebrow">${esc(s.eyebrow)}</span>` : '');
    if (s.kind === 'intro') {
      return `<section class="hero az-intro"><div class="wrap az-split">
        <div><nav class="breadcrumb" aria-label="Percorso"><a href="index.html">Home</a> › L’azienda</nav>${s.eyebrow ? `<span class="eyebrow">${esc(s.eyebrow)}</span>` : ''}<h1>${ttl(s.title)}</h1><div class="az-lead">${text(s.body)}</div></div>
        ${ims[0] ? fig(ims[0], 'az-hero-img', true) : ''}</div></section>`;
    }
    if (s.kind === 'numeri') {
      const rows = String(s.body || '').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((r) => r[0]);
      return `<section class="az-num"><div class="wrap">${s.title ? `<h2>${ttl(s.title)}</h2>` : ''}
        <div class="stats">${rows.map((r) => `<div class="stat"><b>${esc(r[0])}</b><span>${esc(r[1] || '')}</span></div>`).join('')}</div></div></section>`;
    }
    if (s.kind === 'marchi') {
      const all = (s.images || []).filter((im) => im && (okUrl(im.url) || im.alt));
      return `<section class="az-brands"><div class="wrap"><div class="sec-head">${head}${s.title ? `<h2>${ttl(s.title)}</h2>` : ''}${s.body ? `<div class="az-lead">${text(s.body)}</div>` : ''}</div>
        <ul class="brands">${all.map((im) => `<li><div class="logo">${okUrl(im.url) ? `<img src="${esc(okUrl(im.url))}" alt="${esc(im.alt || '')}" loading="lazy" />` : `<span class="name">${esc(im.alt)}</span>`}</div>${im.caption ? `<p>${esc(im.caption)}</p>` : ''}</li>`).join('')}</ul></div></section>`;
    }
    if (s.kind === 'galleria') {
      return `<section class="${i % 2 ? 'white' : ''}"><div class="wrap"><div class="sec-head">${head}${s.title ? `<h2>${ttl(s.title)}</h2>` : ''}${s.body ? `<div class="muted">${text(s.body)}</div>` : ''}</div>
        <div class="az-gal">${ims.map((im) => fig(im, 'az-fig')).join('')}</div></div></section>`;
    }
    const side = ims[0] ? fig(ims[0], 'az-fig big') : '';
    return `<section class="${i % 2 ? 'white' : ''}"><div class="wrap">
      <div class="az-split${ims[0] && i % 2 ? ' rev' : ''}${ims[0] ? '' : ' solo'}"><div>${head}${s.title ? `<h2>${ttl(s.title)}</h2>` : ''}<div class="az-text">${text(s.body)}</div></div>${side}</div>
      ${ims.length > 1 ? `<div class="az-gal small">${ims.slice(1).map((im) => fig(im, 'az-fig')).join('')}</div>` : ''}</div></section>`;
  }
  root.renderAzienda = function (rows) {
    const list = (rows && rows.length ? rows : root.AZIENDA_DEFAULT);
    let html = list.map(section).join('');
    if (!list.length || list[0].kind !== 'intro') html = `<section class="hero az-intro"><div class="wrap"><h1>L’azienda</h1></div></section>` + html;
    return html;
  };

  // Sul sito: carica i contenuti dell'ufficio e sostituisce quelli statici
  if (typeof document !== 'undefined' && root.SITE) {
    document.addEventListener('DOMContentLoaded', async () => {
      const box = document.querySelector('[data-azienda]'); if (!box) return;
      try {
        const r = await fetch(root.SITE.supabaseUrl + '/rest/v1/azienda_sections?select=kind,eyebrow,title,body,images,position&published=eq.true&order=position.asc',
          { headers: { apikey: root.SITE.supabaseKey } });
        if (!r.ok) return;
        const rows = await r.json();
        if (rows.length) box.innerHTML = root.renderAzienda(rows);
      } catch (e) { /* resta il contenuto statico */ }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
