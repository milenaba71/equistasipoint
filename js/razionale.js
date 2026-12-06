/* Razionale scientifico di Equistasi per il professionista sanitario (Strumenti per il professionista → Protocolli).
   «Facilitazione propriocettiva funzionale (FPF)», Rev. 0.1 del 05.12.2026: testo del documento fornito da Equistasi
   (docs/Equistasi_Facilitazione_Propriocettiva_Funzionale.pdf), in italiano e in inglese.
   Proposta tecnico-scientifica da validare clinicamente: non sostituisce le istruzioni d'uso. */
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PDF = 'docs/Equistasi_Facilitazione_Propriocettiva_Funzionale.pdf';
  const REFS = [
    ['Hodges PW, Tucker K. Moving differently in pain: a new theory to explain the adaptation to pain. Pain. 2011;152(3 Suppl):S90–S98.', '10.1016/j.pain.2010.10.020'],
    ['Proske U, Gandevia SC. The proprioceptive senses: their roles in signaling body shape, body position and movement, and muscle force. Physiol Rev. 2012;92(4):1651–1697.', '10.1152/physrev.00048.2011'],
    ['Cruciani A, et al. Focal vibrations enhance somatosensory facilitation in healthy subjects: A pilot study on Equistasi® and high-frequency oscillations. Front Neurol. 2022;13:1052989.', '10.3389/fneur.2022.1052989'],
    ['Buonanno P, et al. Potential Role of Focal Microvibration (Equistasi®) in the Management of Chronic Pain: A Pilot Study. Pain Ther. 2024;13:185–198.', '10.1007/s40122-023-00562-6'],
  ];
  const IT = {
    eyebrow: 'Area professionisti · Razionale scientifico', title: 'Facilitazione propriocettiva funzionale',
    lead: 'Proposta di metodo FPF per la rieducazione dello schema motorio in presenza di limitazioni funzionali del movimento.',
    rev: 'FPF · Rev. 0.1 · 05.12.2026 · Da validare', pdf: 'Apri il documento in PDF', pdfTitle: 'Facilitazione propriocettiva funzionale (FPF)',
    parts: [
      { n: '01 / Razionale scientifico', key: 'Principio guida: partire dal movimento alterato e non esclusivamente dalla sede del dolore, senza presumere che il muscolo dolente sia la causa della disfunzione.',
        blocks: [
          ['Dolore e adattamento motorio', 'Il dolore può modificare la distribuzione dell’attività muscolare e le strategie di controllo del movimento. In alcuni pazienti si osservano co-contrazioni protettive, riduzione dell’escursione, alterazioni della coordinazione e compensi. Questi adattamenti non sono uniformi e vanno interpretati nel contesto clinico. [1]'],
          ['Propriocezione e controllo sensomotorio', 'I fusi neuromuscolari informano sulla lunghezza muscolare e sulle sue variazioni; gli organi tendinei del Golgi contribuiscono alla percezione della forza. Le afferenze muscolari, cutanee e articolari concorrono alla stima della posizione e del movimento corporeo. [2]'],
          ['Ruolo proposto di Equistasi®', 'Il dispositivo genera autonomamente una microvibrazione meccanica focale. Uno studio neurofisiologico pilota suggerisce una possibile modulazione dell’elaborazione somatosensoriale. [3] L’ipotesi FPF è associare questo input alla pratica motoria per favorire l’apprendimento di strategie di movimento più funzionali.'],
        ], foot: 'Ambito: limitazioni funzionali di diversi distretti corporei, previa valutazione sanitaria e nel rispetto delle istruzioni d’uso.' },
      { n: '02 / Selezione dei punti', h: 'Dal gesto al target muscolare', sub: 'Criteri generali di ragionamento clinico, indipendenti dal distretto anatomico.',
        blocks: [
          ['Analisi biomeccanica e neuromuscolare', 'Identificare il gesto limitato, la direzione del movimento, le articolazioni coinvolte e le strategie di compensazione. Confrontare, quando appropriato, movimento attivo e passivo e valutare il controllo del segmento durante il gesto.'],
          ['Agonisti', 'Muscoli che producono il movimento richiesto. Considerare i deficit di reclutamento o di coordinazione emersi durante i test.'],
          ['Antagonisti', 'Muscoli che regolano o contrastano il gesto. Valutare eventuale co-contrazione protettiva, senza presumere che debbano essere inibiti.'],
          ['Sinergici e stabilizzatori', 'Muscoli che cooperano al movimento e al controllo articolare o posturale. Considerare i compensi lungo la catena cinetica.'],
          ['Criteri di applicazione', 'Selezionare le proiezioni cutanee pertinenti alle strutture funzionalmente rilevanti, verificando l’appropriatezza anatomica e le istruzioni d’uso. Preferire il numero minimo di dispositivi compatibile con la valutazione, senza sovrapporre stimoli non motivati. Un eventuale punto segmentario va giustificato clinicamente e non è obbligatorio.'],
        ], note: 'Nota: la stimolazione superficiale non garantisce il reclutamento selettivo del muscolo sottostante, soprattutto in presenza di strutture profonde o sovrapposte.' },
      { n: '03 / Percorso operativo', h: 'Valutare, applicare, rivalutare', sub: 'Sequenza proposta per il professionista sanitario.',
        steps: [
          ['Valutazione preliminare', 'Raccogliere anamnesi, identificare il gesto limitato e verificare controindicazioni e segnali di allarme. Registrare dolore, mobilità e qualità del movimento.'],
          ['Analisi funzionale', 'Valutare agonisti, antagonisti, sinergici e stabilizzatori. Distinguere, per quanto possibile, limitazione strutturale, protezione antalgica e alterazione del controllo motorio.'],
          ['Applicazione individualizzata', 'Scegliere i punti cutanei motivati dai test. Registrare sedi, numero di dispositivi e durata secondo le istruzioni d’uso; non applicare su sedi controindicate.'],
          ['Rieducazione motoria', 'Associare movimenti attivi, lenti e controllati, eventualmente assistiti manualmente. Ricercare precisione, fluidità e progressione tollerata; non forzare il blocco o il dolore.'],
          ['Rivalutazione e adattamento', 'Ripetere gli stessi test con condizioni comparabili. Documentare la risposta, eventuali effetti indesiderati e la persistenza del beneficio. Modificare o sospendere l’applicazione se indicato.'],
        ], note: 'Misure consigliate: dolore (NRS 0–10), escursione attiva (gradi, se misurabile), qualità del gesto e compensi, capacità di svolgere il compito funzionale. Rivalutare anche senza dispositivo quando appropriato.' },
    ],
    goalsH: 'Obiettivi funzionali', goalsP: 'L’applicazione di Equistasi®, associata alla rieducazione motoria, è orientata al perseguimento dei seguenti obiettivi, da verificare clinicamente:',
    goals: ['Modulazione dell’informazione propriocettiva afferente.', 'Facilitazione del reclutamento muscolare funzionale.', 'Miglioramento della coordinazione tra agonisti, antagonisti e sinergici.', 'Riduzione dei compensi motori e delle co-contrazioni non funzionali.', 'Miglioramento del controllo motorio e della stabilità articolare.', 'Recupero progressivo dell’escursione articolare.', 'Rieducazione dello schema motorio fisiologico.', 'Riduzione della disabilità associata al dolore.'],
    mechH: 'Meccanismo neurofisiologico di riferimento', mechP: 'Schema dell’ipotesi di lavoro.',
    mech: ['Dolore o limitazione funzionale', 'Alterazione delle strategie motorie', 'Alterazione del reclutamento neuromuscolare', 'Compensi, co-contrazioni e rigidità', 'Stimolazione propriocettiva Equistasi®', 'Modulazione dell’informazione afferente', 'Integrazione sensomotoria', 'Associata alla rieducazione motoria attiva', 'Riorganizzazione dello schema motorio', 'Obiettivo funzionale da verificare clinicamente'],
    endH: 'Principio conclusivo',
    end: ['Il punto doloroso rappresenta la manifestazione clinica della disfunzione, ma non necessariamente la sua origine funzionale.', 'L’approccio propriocettivo-funzionale con Equistasi® propone di intervenire sul sistema di controllo del movimento, associando la stimolazione somatosensoriale alla rieducazione neuromuscolare.'],
    evN: '04 / Evidenze e limiti', evH: 'Fondamento scientifico', evSub: 'Bibliografia essenziale con collegamenti alle pubblicazioni originali.',
    refNotes: ['Modello di adattamento motorio in presenza di dolore.', 'Fisiologia delle afferenze propriocettive e del senso del movimento.', 'Studio pilota non controllato: variazioni delle HFO, non prova di attivazione muscolare selettiva.', 'Studio pilota randomizzato su 60 pazienti con dolore cronico; non valida il metodo FPF.'],
    limH: 'Limiti e sicurezza',
    lim: 'Non è dimostrato che questo specifico algoritmo di posizionamento migliori selettivamente il reclutamento o riprogrammi stabilmente il movimento. Un miglioramento immediato non prova una modifica duratura dello schema motorio. In caso di trauma, sospetta lesione strutturale, deficit neurologici nuovi o progressivi, febbre o altri segnali d’allarme, sospendere e richiedere valutazione appropriata.',
    status: 'Stato del documento: proposta tecnico-scientifica da validare clinicamente e verificare rispetto alla destinazione d’uso, alle istruzioni d’uso e alla documentazione regolatoria.',
    back: 'I tre percorsi', cardT: 'Razionale scientifico di Equistasi®', cardS: 'Facilitazione propriocettiva funzionale (FPF): razionale, selezione dei punti, percorso in 5 passi, evidenze e limiti',
  };
  const EN = {
    eyebrow: 'Professional area · Scientific rationale', title: 'Functional proprioceptive facilitation',
    lead: 'Proposed FPF method for re-education of the motor pattern in the presence of functional limitations of movement.',
    rev: 'FPF · Rev. 0.1 · 05.12.2026 · To be validated', pdf: 'Open the PDF document (in Italian)', pdfTitle: 'Functional proprioceptive facilitation (FPF)',
    parts: [
      { n: '01 / Scientific rationale', key: 'Guiding principle: start from the altered movement and not only from the site of pain, without assuming that the painful muscle is the cause of the dysfunction.',
        blocks: [
          ['Pain and motor adaptation', 'Pain can change the distribution of muscle activity and movement control strategies. In some patients protective co-contractions, reduced range, altered coordination and compensations are observed. These adaptations are not uniform and must be interpreted in the clinical context. [1]'],
          ['Proprioception and sensorimotor control', 'Muscle spindles signal muscle length and its changes; Golgi tendon organs contribute to the perception of force. Muscle, skin and joint afferents together contribute to estimating body position and movement. [2]'],
          ['Proposed role of Equistasi®', 'The device self-generates a focal mechanical microvibration. A pilot neurophysiological study suggests a possible modulation of somatosensory processing. [3] The FPF hypothesis is to combine this input with motor practice to favour the learning of more functional movement strategies.'],
        ], foot: 'Scope: functional limitations of different body districts, after a healthcare assessment and in compliance with the instructions for use.' },
      { n: '02 / Selection of points', h: 'From the movement to the muscle target', sub: 'General criteria of clinical reasoning, independent of the anatomical district.',
        blocks: [
          ['Biomechanical and neuromuscular analysis', 'Identify the limited movement, its direction, the joints involved and the compensation strategies. Compare, when appropriate, active and passive movement and assess control of the segment during the movement.'],
          ['Agonists', 'Muscles that produce the required movement. Consider the recruitment or coordination deficits that emerged during testing.'],
          ['Antagonists', 'Muscles that regulate or oppose the movement. Assess any protective co-contraction, without assuming that they must be inhibited.'],
          ['Synergists and stabilisers', 'Muscles that cooperate in the movement and in joint or postural control. Consider compensations along the kinetic chain.'],
          ['Application criteria', 'Select the skin projections relevant to the functionally important structures, checking anatomical appropriateness and the instructions for use. Prefer the minimum number of devices compatible with the assessment, without overlapping unjustified stimuli. A segmental point, if used, must be clinically justified and is not mandatory.'],
        ], note: 'Note: surface stimulation does not guarantee selective recruitment of the underlying muscle, especially with deep or overlapping structures.' },
      { n: '03 / Operating pathway', h: 'Assess, apply, reassess', sub: 'Sequence proposed for the healthcare professional.',
        steps: [
          ['Preliminary assessment', 'Take the history, identify the limited movement and check contraindications and red flags. Record pain, mobility and quality of movement.'],
          ['Functional analysis', 'Assess agonists, antagonists, synergists and stabilisers. Distinguish, as far as possible, structural limitation, antalgic protection and altered motor control.'],
          ['Individualised application', 'Choose the skin points justified by the tests. Record sites, number of devices and duration according to the instructions for use; do not apply on contraindicated sites.'],
          ['Motor re-education', 'Combine active, slow and controlled movements, manually assisted if needed. Aim for precision, fluidity and tolerated progression; do not force the block or the pain.'],
          ['Reassessment and adaptation', 'Repeat the same tests under comparable conditions. Document the response, any adverse effects and the persistence of the benefit. Modify or suspend the application if indicated.'],
        ], note: 'Suggested measures: pain (NRS 0–10), active range (degrees, if measurable), quality of movement and compensations, ability to perform the functional task. Reassess also without the device when appropriate.' },
    ],
    goalsH: 'Functional goals', goalsP: 'The application of Equistasi®, combined with motor re-education, is aimed at the following goals, to be verified clinically:',
    goals: ['Modulation of afferent proprioceptive information.', 'Facilitation of functional muscle recruitment.', 'Improved coordination between agonists, antagonists and synergists.', 'Reduction of motor compensations and non-functional co-contractions.', 'Improved motor control and joint stability.', 'Progressive recovery of range of motion.', 'Re-education of the physiological motor pattern.', 'Reduction of pain-related disability.'],
    mechH: 'Reference neurophysiological mechanism', mechP: 'Diagram of the working hypothesis.',
    mech: ['Pain or functional limitation', 'Altered motor strategies', 'Altered neuromuscular recruitment', 'Compensations, co-contractions and stiffness', 'Equistasi® proprioceptive stimulation', 'Modulation of afferent information', 'Sensorimotor integration', 'Combined with active motor re-education', 'Reorganisation of the motor pattern', 'Functional goal to be verified clinically'],
    endH: 'Concluding principle',
    end: ['The painful point is the clinical expression of the dysfunction, but not necessarily its functional origin.', 'The proprioceptive-functional approach with Equistasi® proposes acting on the movement control system, combining somatosensory stimulation with neuromuscular re-education.'],
    evN: '04 / Evidence and limits', evH: 'Scientific basis', evSub: 'Essential references with links to the original publications.',
    refNotes: ['Model of motor adaptation in the presence of pain.', 'Physiology of proprioceptive afferents and of the sense of movement.', 'Uncontrolled pilot study: changes in HFOs, not proof of selective muscle activation.', 'Randomised pilot study on 60 patients with chronic pain; it does not validate the FPF method.'],
    limH: 'Limits and safety',
    lim: 'It has not been demonstrated that this specific placement algorithm selectively improves recruitment or stably reprograms movement. An immediate improvement does not prove a lasting change in the motor pattern. In case of trauma, suspected structural lesion, new or progressive neurological deficits, fever or other red flags, stop and request appropriate assessment.',
    status: 'Document status: technical-scientific proposal to be clinically validated and checked against the intended use, the instructions for use and the regulatory documentation.',
    back: 'The three pathways', cardT: 'Scientific rationale of Equistasi®', cardS: 'Functional proprioceptive facilitation (FPF): rationale, selection of points, 5-step pathway, evidence and limits',
  };
  const L = () => (window.LANG === 'en' ? EN : IT);
  const blocks = (a) => a.map(([h, p]) => '<h4>' + esc(h) + '</h4><p>' + esc(p) + '</p>').join('');

  function render(app) {
    const t = L();
    app.innerHTML = '<div class="detail-head"><div class="eyebrow">' + esc(t.eyebrow) + '</div><h1>' + esc(t.title) + '</h1>' +
      '<p class="small muted" style="margin:6px 0 0">' + esc(t.lead) + '</p><p class="rz-rev">' + esc(t.rev) + '</p></div>' +
      (window.EqProVideos && window.EqProVideos.card('pro-fpf') ? '<div class="card rz"><h3>' + (window.LANG === 'en' ? 'Video of the method' : 'Video del metodo') + '</h3><div class="vgrid">' + window.EqProVideos.card('pro-fpf') + '</div></div>' : '') +
      t.parts.map((s, k) => '<div class="card rz"><div class="eyebrow">' + esc(s.n) + '</div>' + (s.h ? '<h3>' + esc(s.h) + '</h3>' : '') + (s.sub ? '<p class="small muted">' + esc(s.sub) + '</p>' : '') +
        (s.key ? '<p class="rz-key">' + esc(s.key) + '</p>' : '') + (s.blocks ? blocks(s.blocks) : '') +
        (s.steps ? '<ol class="rz-phases">' + s.steps.map(([h, p], i) => '<li><b><span class="rz-num">' + (i + 1) + '</span>' + esc(h) + '</b><p>' + esc(p) + '</p></li>').join('') + '</ol>' : '') +
        (s.note ? '<div class="rz-note">' + esc(s.note) + '</div>' : '') + (s.foot ? '<p class="small muted">' + esc(s.foot) + '</p>' : '') + '</div>' +
        (k === 0 ? '<div class="card rz"><h3>' + esc(t.goalsH) + '</h3><p>' + esc(t.goalsP) + '</p><ul class="rz-list">' + t.goals.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' +
          '<div class="card rz"><h3>' + esc(t.mechH) + '</h3><p class="small muted">' + esc(t.mechP) + '</p><ol class="rz-flow">' + t.mech.map((x, i) => '<li class="' + (i === 4 ? 'eq' : i === t.mech.length - 1 ? 'goal' : '') + '">' + esc(x) + '</li>').join('') + '</ol></div>' : '') +
        (k === 2 ? '<div class="card rz"><h3>' + esc(t.endH) + '</h3>' + t.end.map((x) => '<p>' + esc(x) + '</p>').join('') + '</div>' : '')).join('') +
      '<div class="card rz"><div class="eyebrow">' + esc(t.evN) + '</div><h3>' + esc(t.evH) + '</h3><p class="small muted">' + esc(t.evSub) + '</p><ol class="rz-refs">' +
      REFS.map(([c, doi], i) => '<li><span>' + esc(c) + '</span><a href="https://doi.org/' + esc(doi) + '" target="_blank" rel="noopener">DOI: ' + esc(doi) + '</a><span class="small muted">' + esc(t.refNotes[i]) + '</span></li>').join('') + '</ol>' +
      '<h4>' + esc(t.limH) + '</h4><p>' + esc(t.lim) + '</p><div class="warn">' + esc(t.status) + '</div></div>' +
      '<div class="btn-col"><a class="btn primary" href="#/pdf" data-pdf="' + PDF + '" data-title="' + esc(t.pdfTitle) + '">📄 ' + esc(t.pdf) + '</a><a class="btn" href="#/pro/percorsi">‹ ' + esc(t.back) + '</a></div>';
  }
  const cardHtml = () => { const t = L(); return '<a class="card vpromo rz-card" href="#/pro/razionale"><span class="vpromo-ico pz-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M8 15h8"/></svg></span>' +
    '<span><b>' + esc(t.cardT) + '</b><br><span class="small muted">' + esc(t.cardS) + '</span></span><span class="chev" aria-hidden="true">›</span></a>'; };
  window.EqRationale = { render, cardHtml };
})();
