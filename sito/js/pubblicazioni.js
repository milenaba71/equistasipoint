/* Area professionisti: elenco delle pubblicazioni (filtri e ricerca), avviso d'ingresso, contatto Noleggio Prof.
   Fonti: le voci con DOI/PubMed sono le stesse già citate nell'app (js/razionale.js, js/percorsi.js).
   Le voci segnate `verifica: true` vanno ricontrollate da Equistasi (dati bibliografici completi e link) prima della pubblicazione:
   il link porta a una ricerca PubMed per titolo. */
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pubmedSearch = (t) => 'https://pubmed.ncbi.nlm.nih.gov/?term=' + encodeURIComponent(t);

  const AREAS = { all: 'Tutte', parkinson: 'Parkinson', atassia: 'Atassie', dolore: 'Dolore', neurofisiologia: 'Neurofisiologia', base: 'Bibliografia di base' };

  const PUBS = [
    { y: 2024, area: 'dolore', eq: true, type: 'Studio pilota',
      t: 'Potential Role of Focal Microvibration (Equistasi®) in the Management of Chronic Pain: A Pilot Study',
      a: 'Buonanno P, et al.', j: 'Pain Ther. 2024;13:185–198',
      f: '60 pazienti randomizzati; miglioramenti del dolore dal giorno 15. Non prova di analgesia immediata né di uno specifico protocollo.',
      doi: '10.1007/s40122-023-00562-6' },
    { y: 2022, area: 'neurofisiologia', eq: true, type: 'Studio pilota',
      t: 'Focal vibrations enhance somatosensory facilitation in healthy subjects: A pilot study on Equistasi® and high-frequency oscillations',
      a: 'Cruciani A, et al.', j: 'Front Neurol. 2022;13:1052989',
      f: 'Pilota non controllato in soggetti sani: variazioni delle oscillazioni ad alta frequenza (HFO) somatosensoriali a 60 minuti.',
      doi: '10.3389/fneur.2022.1052989' },
    { y: 2021, area: 'parkinson', eq: true, type: 'Studio esplorativo', verifica: true,
      t: 'Relationship Between Muscular Activity and Postural Control Changes After Proprioceptive Focal Stimulation (Equistasi®) in Middle-Moderate Parkinson’s Disease Patients: An Explorative Study',
      a: 'Spolaor F, et al.', j: 'Sensors (Basel). 2021',
      f: 'Analisi dell’attività muscolare (sEMG) e del controllo posturale dopo stimolazione propriocettiva focale in pazienti con Parkinson di grado medio-moderato.' },
    { y: 2019, area: 'parkinson', eq: true, type: 'RCT crossover multicentrico', verifica: true,
      t: 'Proprioceptive Focal Stimulation (Equistasi®) May Improve the Quality of Gait in Middle-Moderate Parkinson’s Disease Patients. Double-Blind, Double-Dummy, Randomized, Crossover, Italian Multicentric Study',
      a: 'Peppe A, et al.', j: 'Front Neurol. 2019;10:998',
      f: 'Studio italiano multicentrico in doppio cieco, double-dummy, crossover: qualità del cammino valutata con analisi strumentale.' },
    { y: 2017, area: 'atassia', eq: true, type: 'Studio pilota in aperto', verifica: true,
      t: 'A wearable proprioceptive stabilizer for rehabilitation of limb and gait ataxia in hereditary cerebellar ataxias: a pilot open-labeled study',
      a: 'Leonardi L, et al.', j: 'Neurol Sci. 2017',
      f: 'Dati preliminari su atassia degli arti e del cammino nelle atassie cerebellari ereditarie.' },
    { y: 2015, area: 'neurofisiologia', eq: true, type: 'Doppio cieco su sani',
      t: 'Acute effects of high-frequency microfocal vibratory stimulation on the H reflex of the soleus muscle',
      a: 'Alfonsi E, et al.', j: 'Funct Neurol. 2015;30:269–274',
      f: 'Equistasi ha aumentato l’inibizione del riflesso H del soleo indotta da uno stimolo vibratorio tonico e ridotto il rapporto Hmax/Mmax: modulazione dei circuiti riflessi propriocettivi.',
      url: 'https://pubmed.ncbi.nlm.nih.gov/26727706/' },
    { y: 2014, area: 'parkinson', eq: true, type: 'RCT fase II doppio cieco', verifica: true,
      t: 'A wearable proprioceptive stabilizer (Equistasi®) for rehabilitation of postural instability in Parkinson’s disease: a phase II randomized double-blind, double-dummy, controlled study',
      a: 'Volpe D, Giantin MG, Fasano A.', j: 'PLoS One. 2014',
      f: 'Studio randomizzato controllato in doppio cieco sull’instabilità posturale, con Equistasi in associazione alla riabilitazione.' },
    { y: 2014, area: 'base', type: 'Neurofisiologia',
      t: 'Evaluating the differential electrophysiological effects of the focal vibrator on the tendon and muscle belly in healthy people',
      a: 'Lee G, et al.', j: 'Ann Rehabil Med. 2014;38:494–505',
      f: 'Vibrazione a 70 Hz su tendine d’Achille e ventre del gastrocnemio: maggiore riduzione del riflesso H stimolando il ventre (tecnologia diversa da Equistasi).',
      url: 'https://pubmed.ncbi.nlm.nih.gov/25229028/' },
    { y: 2012, area: 'base', type: 'Review',
      t: 'The proprioceptive senses: their roles in signaling body shape, body position and movement, and muscle force',
      a: 'Proske U, Gandevia SC.', j: 'Physiol Rev. 2012;92(4):1651–1697',
      f: 'Fisiologia delle afferenze propriocettive: fusi neuromuscolari, organi tendinei del Golgi, afferenze cutanee e articolari.',
      doi: '10.1152/physrev.00048.2011' },
    { y: 2011, area: 'base', type: 'Review',
      t: 'Moving differently in pain: a new theory to explain the adaptation to pain',
      a: 'Hodges PW, Tucker K.', j: 'Pain. 2011;152(3 Suppl):S90–S98',
      f: 'Il dolore modifica la distribuzione dell’attività muscolare e le strategie di controllo motorio.',
      doi: '10.1016/j.pain.2010.10.020' },
    { y: 1999, area: 'base', type: 'Manuale',
      t: 'Myofascial Pain and Dysfunction: The Trigger Point Manual (2ª ed.)',
      a: 'Simons DG, Travell JG, Simons LS.', j: 'Williams & Wilkins, 1999',
      f: 'Riferimento per le mappe dei trigger point e del dolore riferito usate nell’app Equistasi Point.' },
  ];

  let area = 'all'; let q = '';
  function render() {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = PUBS.filter((p) => (area === 'all' || p.area === area) &&
      words.every((w) => [p.t, p.a, p.j, p.f, p.type, AREAS[p.area]].join(' ').toLowerCase().includes(w)));
    $('#pub-n').textContent = list.length === 1 ? '1 pubblicazione' : list.length + ' pubblicazioni';
    $('#pub-list').innerHTML = list.map((p) => {
      const links = [];
      if (p.doi) links.push(`<a href="https://doi.org/${esc(p.doi)}" target="_blank" rel="noopener">DOI ↗</a>`);
      if (p.url) links.push(`<a href="${esc(p.url)}" target="_blank" rel="noopener">PubMed ↗</a>`);
      if (!p.doi && !p.url && p.area !== 'base') links.push(`<a href="${pubmedSearch(p.t)}" target="_blank" rel="noopener">Cerca su PubMed ↗</a>`);
      return `<article class="pub">
        <div class="yr">${p.y}</div>
        <div>
          <div>${p.eq ? '<span class="tag y">Studio su Equistasi®</span>' : ''}<span class="tag b">${esc(AREAS[p.area])}</span><span class="tag">${esc(p.type)}</span></div>
          <h3>${esc(p.t)}</h3>
          <div class="au">${esc(p.a)} · <i>${esc(p.j)}</i></div>
          <p class="find">${esc(p.f)}</p>
        </div>
        <div class="links">${links.join('')}</div>
      </article>`;
    }).join('') || '<p class="muted">Nessuna pubblicazione trovata.</p>';
  }
  function filters() {
    $('#pub-f').innerHTML = Object.entries(AREAS).map(([k, v]) => `<button data-a="${k}" aria-pressed="${k === area}">${v}</button>`).join('');
    $('#pub-f').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { area = b.dataset.a; filters(); render(); }));
  }

  document.addEventListener('DOMContentLoaded', () => {
    filters(); render();
    $('#pub-q').addEventListener('input', (e) => { q = e.target.value; render(); });

    // Avviso d'ingresso: una volta per sessione
    const gate = $('#gate');
    if (!sessionStorage.getItem('eq-hcp')) { gate.hidden = false; $('#gate-yes').focus(); }
    $('#gate-yes').addEventListener('click', () => { sessionStorage.setItem('eq-hcp', '1'); gate.hidden = true; });

    const m = $('#pro-mail');
    if (m) m.href = 'mailto:' + SITE.contactEmail + '?subject=' + encodeURIComponent('Richiesta informazioni Noleggio Prof');
  });
})();
