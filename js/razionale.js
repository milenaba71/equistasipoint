/* Razionale scientifico di Equistasi per il professionista sanitario (Strumenti per il professionista → Protocolli).
   «Metodo di facilitazione propriocettiva funzionale (FPF)»: testo fornito da Equistasi, in italiano e in inglese.
   Proposta applicativa da personalizzare e sottoporre a validazione clinica: non sostituisce le istruzioni d'uso. */
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const IT = {
    eyebrow: 'Professionista · Razionale scientifico',
    title: 'Equistasi® – Metodo di facilitazione propriocettiva funzionale (FPF)',
    lead: 'Un approccio trasversale che parte dall’analisi del movimento alterato, anziché esclusivamente dalla localizzazione del dolore.',
    key: 'Il principio fondamentale è passare da un approccio basato sulla localizzazione del dolore a un approccio basato sulla funzione motoria alterata, individuando i muscoli coinvolti nel movimento che il paziente non riesce più a eseguire correttamente.',
    sub: 'Protocollo Equistasi® – Facilitazione propriocettiva e riprogrammazione dello schema motorio',
    sections: [
      { h: 'Razionale scientifico e neurofisiologico', p: [
        'In presenza di dolore, rigidità o limitazione funzionale del movimento, il sistema nervoso centrale può modificare le strategie di reclutamento muscolare attraverso meccanismi adattativi di protezione.',
        'Tali adattamenti possono determinare una ridistribuzione dell’attività muscolare, un aumento della co-contrazione tra agonisti e antagonisti, alterazioni della coordinazione neuromuscolare, compensi posturali e una riduzione dell’escursione articolare.',
        'Se inizialmente queste strategie possono svolgere una funzione protettiva, il loro mantenimento nel tempo può contribuire alla persistenza della disfunzione motoria e della sintomatologia dolorosa.',
        'La propriocezione riveste un ruolo fondamentale nella regolazione del movimento. Le informazioni provenienti dai fusi neuromuscolari, dagli organi tendinei del Golgi e dai recettori cutanei e articolari vengono integrate dal sistema nervoso centrale per consentire il controllo della posizione corporea, della tensione muscolare e della coordinazione del gesto motorio.',
        'Equistasi®, attraverso la generazione autonoma di microvibrazioni meccaniche focali, fornisce uno stimolo vibrotattile finalizzato alla modulazione dell’informazione somatosensoriale e propriocettiva.',
        'L’ipotesi applicativa del presente protocollo consiste nell’associare tale stimolazione alla rieducazione motoria, favorendo la riorganizzazione delle strategie di reclutamento muscolare e il recupero di uno schema motorio più funzionale.' ] },
      { h: 'Principio di applicazione funzionale', p: [
        'Il posizionamento di Equistasi® non deve essere necessariamente determinato dalla sede del dolore, ma dall’analisi biomeccanica e neuromuscolare del movimento limitato.',
        'Il professionista individua le strutture muscolari coinvolte nella disfunzione, valutando:' ],
        l: ['I muscoli agonisti responsabili dell’esecuzione del movimento.', 'I muscoli antagonisti che possono condizionare la libertà del movimento.', 'I muscoli sinergici che contribuiscono alla corretta esecuzione del gesto.', 'I muscoli stabilizzatori responsabili del controllo segmentario e posturale.', 'Le eventuali strategie di compensazione e alterazioni delle catene cinetiche.'],
        after: ['La scelta dei punti di applicazione deve essere individualizzata sulla base della valutazione funzionale, evitando stimolazioni ridondanti dello stesso distretto in assenza di una specifica motivazione clinica.'] },
      { h: 'Obiettivi funzionali', p: ['L’applicazione di Equistasi®, associata alla rieducazione motoria, è orientata al perseguimento dei seguenti obiettivi:'],
        l: ['Modulazione dell’informazione propriocettiva afferente.', 'Facilitazione del reclutamento muscolare funzionale.', 'Miglioramento della coordinazione tra agonisti, antagonisti e sinergici.', 'Riduzione dei compensi motori e delle co-contrazioni non funzionali.', 'Miglioramento del controllo motorio e della stabilità articolare.', 'Recupero progressivo dell’escursione articolare.', 'Rieducazione dello schema motorio fisiologico.', 'Riduzione della disabilità associata al dolore.'] },
    ],
    procH: 'Procedura operativa',
    phases: [
      ['Fase 1 – Valutazione funzionale', ['Identificare il movimento limitato, valutarne l’escursione attiva e passiva, l’intensità del dolore, la qualità dell’esecuzione e la presenza di compensi.']],
      ['Fase 2 – Analisi neuromuscolare', ['Individuare i muscoli responsabili del movimento, i deficit di reclutamento, le eventuali strategie di protezione e le alterazioni della stabilizzazione.']],
      ['Fase 3 – Posizionamento funzionale di Equistasi®', ['Selezionare le proiezioni cutanee delle strutture muscolari maggiormente rilevanti per il recupero del gesto motorio. Valutare, quando clinicamente motivata, l’associazione con un punto di stimolazione segmentario.']],
      ['Fase 4 – Rieducazione dello schema motorio', ['Associare l’applicazione del dispositivo alla ripetizione consapevole, lenta e controllata del movimento, rispettando la tolleranza del paziente ed evitando compensi e forzature.', 'Il professionista può integrare tecniche manuali e assistenza al movimento, con l’obiettivo di migliorare la qualità dell’esecuzione.']],
      ['Fase 5 – Rivalutazione funzionale', ['Ripetere i test iniziali, verificando le variazioni dell’escursione articolare, della sintomatologia dolorosa, della coordinazione, della fluidità e della stabilità del movimento.', 'In funzione della risposta individuale, il professionista può confermare o modificare i punti di applicazione.']],
    ],
    mechH: 'Meccanismo neurofisiologico di riferimento',
    mech: ['Dolore o limitazione funzionale', 'Alterazione delle strategie motorie', 'Alterazione del reclutamento neuromuscolare', 'Compensi, co-contrazioni e rigidità', 'Stimolazione propriocettiva Equistasi®', 'Modulazione dell’informazione afferente', 'Integrazione sensomotoria', 'Associata alla rieducazione motoria attiva', 'Riorganizzazione dello schema motorio', 'Obiettivo funzionale da verificare clinicamente'],
    endH: 'Principio conclusivo',
    end: ['Il punto doloroso rappresenta la manifestazione clinica della disfunzione, ma non necessariamente la sua origine funzionale.', 'L’approccio propriocettivo-funzionale con Equistasi® propone di intervenire sul sistema di controllo del movimento, associando la stimolazione somatosensoriale alla rieducazione neuromuscolare.'],
    warn: 'Lo schema costituisce una proposta applicativa basata su principi neurofisiologici e biomeccanici, da personalizzare e sottoporre a validazione clinica. L’applicazione deve rispettare le istruzioni d’uso del dispositivo e presuppone l’esclusione di controindicazioni e condizioni patologiche che richiedano un approfondimento diagnostico.',
    bibH: 'Bibliografia scientifica a supporto', bibA: 'Pubblicazione', bibB: 'Razionale supportato',
    bib: [
      ['Hodges e Tucker, 2011 – Moving differently in pain', 'Adattamento delle strategie motorie in presenza di dolore.', 'PubMed'],
      ['Proske e Gandevia, 2012 – The proprioceptive senses', 'Ruolo dei propriocettori nel controllo della posizione e del movimento.', 'PubMed'],
      ['Cruciani et al., 2022 – Focal vibrations enhance somatosensory facilitation in healthy subjects', 'Studio pilota su Equistasi e modulazione dell’elaborazione somatosensoriale mediante analisi delle HFO.', 'Frontiers'],
      ['Buonanno et al., 2024 – Potential Role of Focal Microvibration (Equistasi®) in the Management of Chronic Pain', 'Studio pilota randomizzato su 60 pazienti con dolore cronico.', 'PubMed'],
    ],
    limH: 'Limiti delle evidenze',
    lim: 'Queste pubblicazioni sostengono il razionale generale, ma non dimostrano ancora che il posizionamento selettivo di Equistasi® su agonisti, antagonisti o stabilizzatori produca necessariamente una specifica riprogrammazione motoria.',
    back: 'Tutti i protocolli',
    cardT: 'Razionale scientifico di Equistasi®', cardS: 'Metodo di facilitazione propriocettiva funzionale (FPF): principi, procedura in 5 fasi, bibliografia',
  };
  const EN = {
    eyebrow: 'Professional · Scientific rationale',
    title: 'Equistasi® – Functional Proprioceptive Facilitation (FPF) method',
    lead: 'A cross-district approach that starts from the analysis of the altered movement, rather than only from the location of pain.',
    key: 'The fundamental principle is to move from an approach based on the location of pain to one based on the altered motor function, identifying the muscles involved in the movement the patient can no longer perform correctly.',
    sub: 'Equistasi® protocol – Proprioceptive facilitation and reprogramming of the motor pattern',
    sections: [
      { h: 'Scientific and neurophysiological rationale', p: [
        'In the presence of pain, stiffness or functional limitation of movement, the central nervous system can modify muscle recruitment strategies through adaptive protective mechanisms.',
        'These adaptations can lead to a redistribution of muscle activity, increased co-contraction between agonists and antagonists, altered neuromuscular coordination, postural compensations and reduced range of motion.',
        'While these strategies may initially be protective, their persistence over time can contribute to the maintenance of motor dysfunction and pain.',
        'Proprioception plays a fundamental role in the regulation of movement. Information from muscle spindles, Golgi tendon organs and cutaneous and joint receptors is integrated by the central nervous system to control body position, muscle tension and coordination of the motor act.',
        'Equistasi®, through the self-generated production of focal mechanical microvibrations, provides a vibrotactile stimulus aimed at modulating somatosensory and proprioceptive information.',
        'The working hypothesis of this protocol is to combine this stimulation with motor re-education, favouring the reorganisation of muscle recruitment strategies and the recovery of a more functional motor pattern.' ] },
      { h: 'Principle of functional application', p: [
        'The placement of Equistasi® does not necessarily have to be determined by the site of pain, but by the biomechanical and neuromuscular analysis of the limited movement.',
        'The professional identifies the muscle structures involved in the dysfunction, assessing:' ],
        l: ['The agonist muscles responsible for performing the movement.', 'The antagonist muscles that may restrict freedom of movement.', 'The synergist muscles that contribute to correct execution of the movement.', 'The stabiliser muscles responsible for segmental and postural control.', 'Any compensation strategies and alterations of the kinetic chains.'],
        after: ['The choice of application points must be individualised on the basis of the functional assessment, avoiding redundant stimulation of the same district without a specific clinical reason.'] },
      { h: 'Functional goals', p: ['The application of Equistasi®, combined with motor re-education, is aimed at the following goals:'],
        l: ['Modulation of afferent proprioceptive information.', 'Facilitation of functional muscle recruitment.', 'Improved coordination between agonists, antagonists and synergists.', 'Reduction of motor compensations and non-functional co-contractions.', 'Improved motor control and joint stability.', 'Progressive recovery of range of motion.', 'Re-education of the physiological motor pattern.', 'Reduction of pain-related disability.'] },
    ],
    procH: 'Operating procedure',
    phases: [
      ['Phase 1 – Functional assessment', ['Identify the limited movement and assess its active and passive range, pain intensity, quality of execution and the presence of compensations.']],
      ['Phase 2 – Neuromuscular analysis', ['Identify the muscles responsible for the movement, recruitment deficits, any protective strategies and alterations of stabilisation.']],
      ['Phase 3 – Functional placement of Equistasi®', ['Select the skin projections of the muscle structures most relevant to recovering the movement. Consider, when clinically justified, the combination with a segmental stimulation point.']],
      ['Phase 4 – Re-education of the motor pattern', ['Combine the application of the device with conscious, slow and controlled repetition of the movement, respecting the patient’s tolerance and avoiding compensations and forcing.', 'The professional may add manual techniques and assisted movement, with the aim of improving the quality of execution.']],
      ['Phase 5 – Functional reassessment', ['Repeat the initial tests, checking the changes in range of motion, pain, coordination, fluidity and stability of movement.', 'Depending on the individual response, the professional may confirm or change the application points.']],
    ],
    mechH: 'Reference neurophysiological mechanism',
    mech: ['Pain or functional limitation', 'Altered motor strategies', 'Altered neuromuscular recruitment', 'Compensations, co-contractions and stiffness', 'Equistasi® proprioceptive stimulation', 'Modulation of afferent information', 'Sensorimotor integration', 'Combined with active motor re-education', 'Reorganisation of the motor pattern', 'Functional goal to be verified clinically'],
    endH: 'Concluding principle',
    end: ['The painful point is the clinical expression of the dysfunction, but not necessarily its functional origin.', 'The proprioceptive-functional approach with Equistasi® proposes acting on the movement control system, combining somatosensory stimulation with neuromuscular re-education.'],
    warn: 'This scheme is an application proposal based on neurophysiological and biomechanical principles, to be personalised and submitted to clinical validation. Application must comply with the device’s instructions for use and presupposes the exclusion of contraindications and of conditions requiring further diagnostic investigation.',
    bibH: 'Supporting scientific literature', bibA: 'Publication', bibB: 'Rationale supported',
    bib: [
      ['Hodges and Tucker, 2011 – Moving differently in pain', 'Adaptation of motor strategies in the presence of pain.', 'PubMed'],
      ['Proske and Gandevia, 2012 – The proprioceptive senses', 'Role of proprioceptors in the control of position and movement.', 'PubMed'],
      ['Cruciani et al., 2022 – Focal vibrations enhance somatosensory facilitation in healthy subjects', 'Pilot study on Equistasi and modulation of somatosensory processing through HFO analysis.', 'Frontiers'],
      ['Buonanno et al., 2024 – Potential Role of Focal Microvibration (Equistasi®) in the Management of Chronic Pain', 'Randomised pilot study on 60 patients with chronic pain.', 'PubMed'],
    ],
    limH: 'Limits of the evidence',
    lim: 'These publications support the general rationale, but do not yet demonstrate that the selective placement of Equistasi® on agonists, antagonists or stabilisers necessarily produces a specific motor reprogramming.',
    back: 'All protocols',
    cardT: 'Scientific rationale of Equistasi®', cardS: 'Functional Proprioceptive Facilitation (FPF) method: principles, 5-phase procedure, references',
  };
  const L = () => (window.LANG === 'en' ? EN : IT);
  const ps = (a) => a.map((x) => '<p>' + esc(x) + '</p>').join('');
  const ul = (a) => '<ul class="rz-list">' + a.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>';

  function render(app) {
    const t = L();
    app.innerHTML = '<div class="detail-head"><div class="eyebrow">' + esc(t.eyebrow) + '</div><h1>' + esc(t.title) + '</h1>' +
      '<p class="small muted" style="margin:6px 0 0">' + esc(t.lead) + '</p></div>' +
      '<div class="card rz"><p class="rz-key">' + esc(t.key) + '</p><p class="small muted" style="margin:0"><b>' + esc(t.sub) + '</b></p></div>' +
      t.sections.map((s) => '<div class="card rz"><h3>' + esc(s.h) + '</h3>' + ps(s.p) + (s.l ? ul(s.l) : '') + (s.after ? ps(s.after) : '') + '</div>').join('') +
      '<div class="card rz"><h3>' + esc(t.procH) + '</h3><ol class="rz-phases">' + t.phases.map(([h, p]) => '<li><b>' + esc(h) + '</b>' + ps(p) + '</li>').join('') + '</ol></div>' +
      '<div class="card rz"><h3>' + esc(t.mechH) + '</h3><ol class="rz-flow">' + t.mech.map((x, i) => '<li class="' + (i === 4 ? 'eq' : i === t.mech.length - 1 ? 'goal' : '') + '">' + esc(x) + '</li>').join('') + '</ol></div>' +
      '<div class="card rz"><h3>' + esc(t.endH) + '</h3>' + ps(t.end) + '<div class="warn">' + esc(t.warn) + '</div></div>' +
      '<div class="card rz"><h3>' + esc(t.bibH) + '</h3><div class="pz-table-wrap"><table class="pz-table rz-bib"><thead><tr><th>' + esc(t.bibA) + '</th><th>' + esc(t.bibB) + '</th></tr></thead><tbody>' +
      t.bib.map(([a, b, src]) => '<tr><th>' + esc(a) + '<br><small class="muted">' + esc(src) + '</small></th><td>' + esc(b) + '</td></tr>').join('') + '</tbody></table></div>' +
      '<h4 style="margin:14px 0 4px">' + esc(t.limH) + '</h4><p class="small" style="margin:0">' + esc(t.lim) + '</p></div>' +
      '<a class="btn" href="#/pro/protocolli">‹ ' + esc(t.back) + '</a>';
  }
  const cardHtml = () => { const t = L(); return '<a class="card vpromo rz-card" href="#/pro/razionale"><span class="vpromo-ico pz-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M8 15h8"/></svg></span>' +
    '<span><b>' + esc(t.cardT) + '</b><br><span class="small muted">' + esc(t.cardS) + '</span></span><span class="chev" aria-hidden="true">›</span></a>'; };
  window.EqRationale = { render, cardHtml };
})();
