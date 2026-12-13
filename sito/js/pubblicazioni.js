/* Area professionisti: elenco delle pubblicazioni (filtri e ricerca), avviso d'ingresso, contatto Noleggio Prof.
   Fonti: le voci con DOI/PubMed sono le stesse già citate nell'app (js/razionale.js, js/percorsi.js).
   Elenco degli studi su Equistasi® allineato a equistasi.com/studi. */
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const AREAS = { all: 'Tutte', parkinson: 'Parkinson', sm: 'Sclerosi multipla', atassia: 'Atassie', dolore: 'Dolore', sport: 'Sport', neurofisiologia: 'Neurofisiologia', review: 'Meta-analisi', base: 'Bibliografia di base' };
  const PM = (id) => 'https://pubmed.ncbi.nlm.nih.gov/' + id + '/';
  const EQ = (slug) => 'https://equistasi.com/studies/' + slug;

  /* Studi su Equistasi®: elenco ufficiale di equistasi.com/studi (13.12.2026), con i link PubMed indicati lì. */
  const PUBS = [
    { y: 2023, area: 'dolore', eq: true, type: 'Studio pilota', t: 'Potential Role of Focal Microvibration (Equistasi®) in the Management of Chronic Pain: A Pilot Study', a: 'Buonanno P, Iacovazzo C, Marra A, et al.', j: 'Pain Ther. 2024;13:185–198 (online dic. 2023)', f: '60 pazienti randomizzati con dolore cronico: miglioramenti del dolore dal giorno 15.', doi: '10.1007/s40122-023-00562-6' },
    { y: 2023, area: 'sport', eq: true, type: 'Studio longitudinale', t: 'Effects of a proprioceptive focal stimulation (Equistasi®) on reducing the biomechanical risk factors associated with ACL injury in female footballers', a: 'Spolaor F, Guiotto A, Ciniglio A, Cibin F, Sawacha Z.', j: 'Front Neurol. 2023;14', f: '10 calciatrici d’élite per 4 settimane (T0–T4): riduzione dei momenti di anca e ginocchio e delle forze di reazione al suolo, fattori di rischio biomeccanico per la lesione del LCA.', url: EQ('focal-vibrations-enhance-somatosensory-facilitation-in-healthy-subjects-a-pilot-study-on-equistasi-and-high-frequency-oscillations') },
    { y: 2022, area: 'neurofisiologia', eq: true, type: 'Studio pilota', t: 'Focal vibrations enhance somatosensory facilitation in healthy subjects: A pilot study on Equistasi® and high-frequency oscillations', a: 'Cruciani A, Lanzone J, Musumeci G, Di Lazzaro V, Marano M.', j: 'Front Neurol. 2022;13:1052989', f: 'In soggetti sani, variazioni delle oscillazioni somatosensoriali ad alta frequenza (HFO) dopo l’applicazione: possibile meccanismo di facilitazione somatosensoriale.', doi: '10.3389/fneur.2022.1052989' },
    { y: 2022, area: 'sport', eq: true, type: 'Studio esplorativo', t: 'Could Proprioceptive Stimuli Change Saddle Pressure on Male Cyclists during Different Hand Positions? An Exploratory Study of the Effect of the Equistasi® Device', a: 'Guiotto A, Spolaor F, Albani G, Sawacha Z.', j: 'Giugno 2022', f: 'Mappatura della pressione sulla sella in 70 ciclisti, con e senza Equistasi®, in tre posizioni delle mani.', url: PM('35736828') },
    { y: 2021, area: 'parkinson', eq: true, type: 'Studio esplorativo', t: 'Relationship between Muscular Activity and Postural Control Changes after Proprioceptive Focal Stimulation (Equistasi®) in Middle-Moderate Parkinson’s Disease Patients: An Explorative Study', a: 'Spolaor F, Romanato M, Guiotto A, Peppe A, Bakdounes L, To DK, Volpe D, Sawacha Z.', j: 'Sensors (Basel). 2021', f: '25 pazienti con Parkinson: relazione tra attività muscolare (sEMG) e cambiamenti del controllo posturale.', url: PM('33466838') },
    { y: 2021, area: 'parkinson', eq: true, type: 'Studio biomeccanico', t: 'Changes of biomechanics induced by Equistasi® in Parkinson’s disease: coupling between balance and lower limb joints kinematics', a: 'Romanato M, Guiotto A, Spolaor F, et al.', j: 'Med Biol Eng Comput. 2021', f: 'Accoppiamento tra equilibrio e cinematica articolare degli arti inferiori nei disturbi assiali del Parkinson.', url: PM('34085136') },
    { y: 2019, area: 'parkinson', eq: true, type: 'RCT crossover multicentrico', t: 'Proprioceptive Focal Stimulation (Equistasi®) May Improve the Quality of Gait in Middle-Moderate Parkinson’s Disease Patients. Double-Blind, Double-Dummy, Randomized, Crossover, Italian Multicentric Study', a: 'Peppe A, Paravati S, Baldassarre MG, et al.', j: 'Front Neurol. 2019', f: 'Studio italiano multicentrico in doppio cieco, double-dummy, crossover su 40 pazienti: qualità del cammino con analisi strumentale.', url: PM('31620071') },
    { y: 2019, area: 'parkinson', eq: true, type: 'Studio retrospettivo', t: 'Focal Vibration Training (Equistasi®) to Improve Posture Stability. A Retrospective Study in Parkinson’s Disease', a: 'Serio F, Minosa C, De Luca M, Conte P, Albani G, Peppe A.', j: 'Sensors (Basel). 2019', f: '55 pazienti (ASL di Taranto): effetti nel medio-lungo periodo su equilibrio e cadute del Focal Vibration Training in aggiunta al piano riabilitativo.', url: PM('31067663') },
    { y: 2018, area: 'atassia', eq: true, type: 'Studio pilota in aperto', t: 'Non-invasive Focal Mechanical Vibrations Delivered by Wearable Devices: An Open-Label Pilot Study in Childhood Ataxia', a: 'Schirinzi T, Romano A, Favetta M, et al.', j: 'Front Neurol. 2018', f: '10 soggetti in età pediatrica con atassie spinocerebellari o di Friedreich: analisi del cammino e scale cliniche.', url: PM('30356679') },
    { y: 2018, area: 'atassia', eq: true, type: 'Comunicazione breve', t: 'Effects of a wearable proprioceptive stabilizer on kinematics and spatio-temporal gait parameters in young with genetic ataxias', a: 'Romano A, Favetta M, Schirinzi T, et al.', j: 'Gait Posture. 2018;66(Suppl 1)', f: 'Analisi 3D del cammino in tre giovani con atassie genetiche, tre valutazioni a 21 giorni.', url: 'https://www.sciencedirect.com/science/article/abs/pii/S096663621831244X' },
    { y: 2018, area: 'parkinson', eq: true, type: 'Comunicazione breve', t: 'P 044 – Effects of the Equistasi® neurological rehabilitation’s device on Parkinson’s disease patients’ gait', a: 'Spolaor F, Guiotto A, Pavan D, et al.', j: 'Gait Posture. 2018', f: '10 pazienti con Parkinson per 4 settimane: analisi del cammino prima e dopo.', url: EQ('p-044-effects-of-the-equistasi-neurological-rehabilitations-device-on-parkinsons-disease-patients-gait') },
    { y: 2018, area: 'parkinson', eq: true, type: 'Studio clinico', t: 'The neurorehabilitation device Equistasi® impacts positively on the gait of Parkinson’s disease subjects', a: 'Spolaor F, Guiotto A, Pavan D, et al.', j: 'Gait Posture. 2018', f: '25 pazienti con Parkinson per 4 settimane: parametri spazio-temporali del cammino prima e dopo il trattamento.', url: 'https://www.sciencedirect.com/science/article/abs/pii/S0966636218312517' },
    { y: 2017, area: 'atassia', eq: true, type: 'Studio pilota in aperto', t: 'Wearable proprioceptive stabilizer for rehabilitation of limb and gait ataxia in hereditary cerebellar ataxias: a pilot open-labeled study', a: 'Leonardi L, Aceto MG, Marcotulli C, et al.', j: 'Neurol Sci. 2017', f: '11 adulti con atassia spinocerebellare o di Friedreich: analisi del cammino e scale cliniche.', url: PM('28039539') },
    { y: 2017, area: 'review', eq: false, type: 'Meta-analisi di RCT', t: 'The Effect of Vibratory Stimulation on Physical Function Recovery in Individuals with Central Nervous System Disease: A Meta-analysis of Randomized Controlled Trials', a: 'Kwon JS.', j: 'J Health Inform Stat. 2017;42(3):208', f: 'Meta-analisi sull’effetto della stimolazione vibratoria nel recupero funzionale nelle malattie del sistema nervoso centrale.', url: 'https://e-jhis.org/journal/view.php?doi=10.21032/jhis.2017.42.3.208' },
    { y: 2016, area: 'sm', eq: true, type: 'RCT doppio cieco vs placebo', t: 'The effects of mechanical focal vibration on walking impairment in multiple sclerosis patients: A randomized, double-blinded vs placebo study', a: 'Spina E, Carotenuto A, Aceto MG, et al.', j: 'Restor Neurol Neurosci. 2016', f: '20 pazienti con sclerosi multipla (10 attivi, 10 placebo) per 4 settimane: analisi del cammino.', url: PM('27567760') },
    { y: 2015, area: 'neurofisiologia', eq: true, type: 'Doppio cieco su sani', t: 'Acute effects of high-frequency microfocal vibratory stimulation on the H reflex of the soleus muscle. A double-blind study in healthy subjects', a: 'Alfonsi E, Paone P, Tassorelli C, et al.', j: 'Funct Neurol. 2015;30:269–274', f: 'Aumento dell’inibizione del riflesso H del soleo e riduzione dell’eccitabilità alfa-motoneuronale: effetto modulatorio sui circuiti dei riflessi propriocettivi.', url: PM('26727706') },
    { y: 2014, area: 'parkinson', eq: true, type: 'RCT fase II doppio cieco', t: 'A wearable proprioceptive stabilizer (Equistasi®) for rehabilitation of postural instability in Parkinson’s disease: a phase II randomized double-blind, double-dummy, controlled study', a: 'Volpe D, Giantin MG, Fasano A.', j: 'PLoS One. 2014', f: 'Riabilitazione intensiva per 2 mesi con dispositivi attivi o placebo: confronto su cadute, equilibrio, scale cliniche e qualità della vita.', url: PM('25401967') },
    { y: null, area: 'parkinson', eq: true, type: 'Studio pilota', t: 'Amplitude of Lower Limb Muscle Activation in Different Phases of the Illinois Test in Parkinson’s Disease Patients: A Pilot Study', a: '', j: '', f: 'Attivazione muscolare degli arti inferiori durante il test di agilità Illinois in pazienti con Parkinson rispetto a soggetti sani.', url: EQ('amplitude-of-lower-limb-muscle-activation-in-different-phases-of-the-illinois-test-in-parkinsons-disease-patients-a-pilot-study') },

    /* Bibliografia di base usata nei protocolli dell'app */
    { y: 2014, area: 'base', type: 'Neurofisiologia', t: 'Evaluating the differential electrophysiological effects of the focal vibrator on the tendon and muscle belly in healthy people', a: 'Lee G, et al.', j: 'Ann Rehabil Med. 2014;38:494–505', f: 'Vibrazione a 70 Hz su tendine d’Achille e ventre del gastrocnemio (tecnologia diversa da Equistasi®).', url: PM('25229028') },
    { y: 2012, area: 'base', type: 'Review', t: 'The proprioceptive senses: their roles in signaling body shape, body position and movement, and muscle force', a: 'Proske U, Gandevia SC.', j: 'Physiol Rev. 2012;92(4):1651–1697', f: 'Fisiologia delle afferenze propriocettive: fusi neuromuscolari, organi tendinei del Golgi, afferenze cutanee e articolari.', doi: '10.1152/physrev.00048.2011' },
    { y: 2011, area: 'base', type: 'Review', t: 'Moving differently in pain: a new theory to explain the adaptation to pain', a: 'Hodges PW, Tucker K.', j: 'Pain. 2011;152(3 Suppl):S90–S98', f: 'Il dolore modifica la distribuzione dell’attività muscolare e le strategie di controllo motorio.', doi: '10.1016/j.pain.2010.10.020' },
    { y: 1999, area: 'base', type: 'Manuale', t: 'Myofascial Pain and Dysfunction: The Trigger Point Manual (2ª ed.)', a: 'Simons DG, Travell JG, Simons LS.', j: 'Williams & Wilkins, 1999', f: 'Riferimento per le mappe dei trigger point e del dolore riferito usate nell’app Equistasi Point.' },
  ];
  window.EQ_PUBS = PUBS;

  let area = 'all'; let q = '';
  function render() {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const list = PUBS.filter((p) => (area === 'all' || p.area === area) &&
      words.every((w) => [p.t, p.a, p.j, p.f, p.type, AREAS[p.area]].join(' ').toLowerCase().includes(w)));
    $('#pub-n').textContent = list.length === 1 ? '1 pubblicazione' : list.length + ' pubblicazioni';
    $('#pub-list').innerHTML = list.map((p) => {
      const links = [];
      if (p.doi) links.push(`<a href="https://doi.org/${esc(p.doi)}" target="_blank" rel="noopener">DOI ↗</a>`);
      if (p.url) links.push(`<a href="${esc(p.url)}" target="_blank" rel="noopener">${/pubmed/.test(p.url) ? 'PubMed' : 'Leggi'} ↗</a>`);

      return `<article class="pub">
        <div class="yr">${p.y || '—'}</div>
        <div>
          <div>${p.eq ? '<span class="tag y">Studio su Equistasi®</span>' : ''}<span class="tag b">${esc(AREAS[p.area])}</span><span class="tag">${esc(p.type)}</span></div>
          <h3>${esc(p.t)}</h3>
          ${p.a || p.j ? `<div class="au">${esc(p.a)}${p.a && p.j ? ' · ' : ''}<i>${esc(p.j)}</i></div>` : ''}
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
    let ok = false; try { ok = !!sessionStorage.getItem('eq-hcp'); } catch (e) { /* memoria non disponibile */ }
    if (!ok) { gate.hidden = false; $('#gate-yes').focus(); }
    $('#gate-yes').addEventListener('click', () => { try { sessionStorage.setItem('eq-hcp', '1'); } catch (e) { /* ok */ } gate.hidden = true; });

    const m = $('#pro-mail');
    if (m) m.href = 'mailto:' + SITE.contactEmail + '?subject=' + encodeURIComponent('Richiesta informazioni Noleggio Prof');
  });
})();
