/* Percorsi professionali Equistasi (Strumenti per il professionista → Protocolli), solo noleggio prof.
   - #/pro/percorsi: i tre percorsi complementari, diagramma di flusso per scegliere e tabella delle differenze.
   - #/pro/mtp: «Protocollo MTP», modulazione dei trigger point miofasciali (sintesi dal video).
   - #/pro/msd: «Protocollo di modulazione segmentaria del dolore (MSD)», approccio metamerico e dermatomerico.
   - #/pro/razionale: «Facilitazione propriocettiva funzionale (FPF)» (js/razionale.js).
   Testi forniti da Equistasi, in italiano e in inglese. Proposte applicative da validare clinicamente:
   non sostituiscono le istruzioni d'uso del dispositivo. */
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const en = () => window.LANG === 'en';

  /* ───────── MSD: blocchi ['p'|'h4'|'ul'|'ol'|'note'|'warn', contenuto] ───────── */
  const MSD_IT = {
    eyebrow: 'Area professionisti · Protocollo', title: 'Equistasi® – Protocollo di modulazione segmentaria del dolore (MSD)', lead: 'Approccio metamerico e dermatomerico.', rev: 'MSD · Proposta applicativa · Da validare',
    sections: [
      ['1. Razionale scientifico e neurofisiologico', [
        ['p', 'Il dolore rappresenta il risultato di un complesso processo di elaborazione delle informazioni nocicettive da parte del sistema nervoso periferico e centrale.'],
        ['p', 'La trasmissione degli stimoli nocicettivi avviene prevalentemente attraverso le fibre Aδ e C, che raggiungono il corno posteriore del midollo spinale, dove l’informazione viene elaborata e modulata prima di essere trasmessa ai centri nervosi superiori.'],
        ['p', 'Secondo la teoria del Gate Control, formulata da Melzack e Wall, l’attivazione delle afferenze sensoriali non nocicettive può influenzare la trasmissione dell’informazione dolorosa attraverso circuiti spinali di modulazione e inibizione.'],
        ['p', 'Equistasi®, attraverso la generazione autonoma di microvibrazioni meccaniche focali, fornisce uno stimolo somatosensoriale potenzialmente in grado di influenzare l’elaborazione delle informazioni afferenti.'],
        ['p', 'Il razionale del presente approccio consiste nell’utilizzare la correlazione neuroanatomica tra il segmento spinale e il territorio periferico, con l’obiettivo di modulare l’informazione dolorosa attraverso una stimolazione a livello vertebrale e dermatomerico.'],
        ['note', 'L’applicazione vertebrale costituisce una stimolazione periferica in sede assiale, attraverso la quale si ipotizza una modulazione dei circuiti del sistema nervoso centrale. Non rappresenta una stimolazione diretta del midollo spinale.']]],
      ['2. Concetto di metamero e dermatomero', [
        ['p', 'Il metamero rappresenta un’unità di organizzazione segmentaria del sistema nervoso, alla quale sono correlate differenti strutture anatomiche.'],
        ['p', 'A ciascun segmento spinale possono essere associati:'],
        ['ul', ['Dermatomero: territorio cutaneo innervato prevalentemente da una determinata radice spinale.', 'Miotomo: insieme dei muscoli o delle funzioni muscolari prevalentemente associati a una radice spinale.', 'Sclerotomo: territorio di strutture connettivali, ossee e articolari correlate all’organizzazione segmentaria.']],
        ['p', 'Queste correlazioni costituiscono un riferimento neuroanatomico per orientare la scelta dei punti di applicazione.'],
        ['note', 'Occorre considerare che i dermatomeri presentano sovrapposizioni e variabilità individuali e che il livello vertebrale osseo non coincide necessariamente con il corrispondente segmento midollare.']]],
      ['3. Indicazioni per la scelta dell’approccio', [
        ['p', 'L’approccio di modulazione segmentaria del dolore può essere valutato quando la sintomatologia dolorosa rappresenta il principale ostacolo al recupero funzionale.'],
        ['p', 'In particolare, in presenza di:'],
        ['ul', ['Dolore di elevata intensità.', 'Limitazione funzionale prevalentemente condizionata dal dolore.', 'Contrattura muscolare di protezione.', 'Dolore localizzato o irradiato.', 'Ridotta tolleranza alla mobilizzazione.', 'Difficoltà nell’esecuzione del movimento attivo a causa della sintomatologia dolorosa.']],
        ['warn', 'Prima dell’applicazione è necessario identificare eventuali condizioni che richiedano un approfondimento diagnostico.'],
        ['p', 'Il principio operativo è quello di valutare prioritariamente la modulazione del dolore e, successivamente, intervenire sulla rieducazione dello schema motorio.']]],
      ['4. Individuazione del punto di applicazione vertebrale', [
        ['p', 'Il professionista procede attraverso una valutazione anatomica, neurologica e palpatoria.'],
        ['h4', 'Prima fase – Identificazione del territorio doloroso'], ['p', 'Individuare la sede del dolore, la sua eventuale irradiazione, le caratteristiche della sintomatologia e il possibile coinvolgimento segmentario.'],
        ['h4', 'Seconda fase – Identificazione del segmento di riferimento'], ['p', 'Attraverso la conoscenza delle mappe dermatomeriche e miotomeriche, individuare i livelli spinali potenzialmente correlati alla sintomatologia.'],
        ['h4', 'Terza fase – Palpazione vertebrale'], ['p', 'Eseguire una palpazione delicata e progressiva delle apofisi spinose e delle strutture adiacenti, confrontando la sensibilità dei livelli vertebrali potenzialmente coinvolti.'],
        ['p', 'Prestare particolare attenzione alla struttura che presenta una maggiore sensibilità alla pressione o che riproduce la sintomatologia abituale del paziente.'],
        ['note', 'La dolorabilità palpatoria rappresenta un criterio orientativo di selezione e non costituisce, da sola, una conferma diagnostica del segmento neurologico responsabile del dolore.'],
        ['warn', 'Una dolorabilità ossea intensa, soprattutto se recente, inspiegata o conseguente a trauma, richiede una valutazione diagnostica prima dell’applicazione.'],
        ['h4', 'Quarta fase – Applicazione del primo dispositivo'], ['p', 'Applicare un dispositivo Equistasi® sulla proiezione cutanea posteriore del livello vertebrale selezionato, nel rispetto delle istruzioni d’uso e della tolleranza individuale.'],
        ['p', 'L’obiettivo ipotizzato è modulare l’informazione somatosensoriale attraverso le afferenze locali e i circuiti segmentari di elaborazione del dolore.']]],
      ['5. Individuazione del punto dermatomerico', [
        ['p', 'Il secondo dispositivo viene posizionato nel territorio periferico potenzialmente correlato al segmento spinale individuato.'],
        ['p', 'La scelta deve tenere conto:'],
        ['ul', ['Della distribuzione anatomica del dolore.', 'Della corrispondenza dermatomerica.', 'Della sensibilità cutanea.', 'Della presenza di iperalgesia o allodinia.', 'Della risposta del paziente alla stimolazione.']],
        ['p', 'Quando clinicamente appropriato, il punto di applicazione può coincidere con la regione di maggiore dolorabilità periferica.'],
        ['note', 'Non tutti i dolori muscoloscheletrici seguono una distribuzione dermatomerica. In assenza di una correlazione neuroanatomica plausibile, non è opportuno attribuire arbitrariamente la sintomatologia a un determinato metamero.']]],
      ['6. Configurazione applicativa', [
        ['p', 'La configurazione proposta prevede due dispositivi Equistasi®:'],
        ['h4', 'Dispositivo 1 – Stimolazione assiale'], ['p', 'Applicazione sulla proiezione cutanea del livello vertebrale individuato mediante valutazione clinica e palpatoria.'],
        ['h4', 'Dispositivo 2 – Stimolazione periferica'], ['p', 'Applicazione sul territorio dermatomerico correlato, possibilmente in corrispondenza della regione dolorosa, quando appropriato e tollerato.'],
        ['p', 'L’ipotesi neurofisiologica è che la stimolazione associata delle due sedi possa contribuire alla modulazione dell’elaborazione somatosensoriale.'],
        ['note', 'Nei pazienti particolarmente sensibili è opportuno introdurre i dispositivi progressivamente, verificando la risposta individuale prima di associare ulteriori punti di stimolazione.']]],
      ['7. Monitoraggio e gestione delle reazioni indesiderate', [
        ['p', 'La risposta alla stimolazione propriocettiva può variare in relazione alle caratteristiche individuali del paziente e allo stato di sensibilizzazione del sistema nervoso.'],
        ['p', 'Durante l’applicazione, soprattutto in sede vertebrale, può verificarsi un aumento della sintomatologia dolorosa.'],
        ['p', 'Tale manifestazione potrebbe essere compatibile con un’eccessiva risposta allo stimolo sensoriale, definita operativamente come possibile sovrastimolazione. Il meccanismo specifico non è tuttavia dimostrato e devono essere considerate eventuali altre cause cliniche.'],
        ['h4', 'In presenza di un aumento significativo del dolore:'],
        ['ol', ['Rimuovere immediatamente il dispositivo applicato in sede vertebrale.', 'Sospendere la stimolazione e interrompere eventuali esercizi in corso.', 'Monitorare l’evoluzione della sintomatologia.', 'Rimuovere anche il dispositivo periferico qualora il dolore non diminuisca prontamente o compaiano altri disturbi.', 'Non riprendere l’applicazione prima di una rivalutazione professionale.']],
        ['p', 'Secondo l’esperienza applicativa riferita, alcune reazioni possono attenuarsi spontaneamente nell’arco di pochi minuti dopo la rimozione del dispositivo. Tale risoluzione non può essere garantita.'],
        ['warn', 'Qualora il dolore persista, aumenti ulteriormente o si associ alla comparsa di disturbi neurologici, è necessaria una tempestiva valutazione medica.'],
        ['p', 'Ulteriori manifestazioni da monitorare comprendono irritazione cutanea, ipersensibilità locale, comparsa di nuove parestesie e intolleranza allo stimolo.'],
        ['p', 'Le sospette reazioni avverse devono essere documentate e gestite secondo le procedure di vigilanza applicabili al dispositivo medico.']]],
      ['8. Rivalutazione clinica', [
        ['p', 'Prima e dopo l’applicazione, il professionista valuta:'],
        ['ul', ['Intensità del dolore mediante scala NRS da 0 a 10.', 'Estensione della regione dolorosa.', 'Eventuale irradiazione della sintomatologia.', 'Tolleranza al movimento.', 'Escursione articolare.', 'Presenza di compensi e contratture di protezione.', 'Risposta immediata e successiva all’applicazione.']],
        ['note', 'La riduzione del dolore non deve essere interpretata automaticamente come risoluzione della causa patologica.']]],
      ['9. Passaggio alla facilitazione propriocettiva funzionale', [
        ['p', 'Una volta ottenuta una condizione di dolore maggiormente tollerabile, il professionista può rivalutare il movimento e considerare il passaggio al protocollo di facilitazione propriocettiva funzionale (FPF).'],
        ['p', 'In questa seconda fase, la scelta dei punti di applicazione non è più prevalentemente orientata dalla distribuzione del dolore, ma dall’analisi dei muscoli agonisti, antagonisti, sinergici e stabilizzatori coinvolti nel movimento alterato.'],
        ['p', 'Il percorso riabilitativo viene pertanto articolato secondo due obiettivi complementari:'],
        ['ul', ['Prima fase: modulazione del dolore.', 'Seconda fase: rieducazione e riprogrammazione dello schema motorio.']],
        ['link', ['#/pro/razionale', 'Vai al metodo FPF ›']]]],
      ['10. Conclusioni', [
        ['p', 'Il metodo di modulazione segmentaria del dolore propone un approccio basato sulla correlazione tra sede vertebrale, organizzazione neurologica segmentaria e territorio periferico.'],
        ['p', 'La finalità è creare condizioni sensoriali e funzionali più favorevoli alla successiva rieducazione neuromuscolare.'],
        ['p', 'Il presente documento costituisce una proposta applicativa basata su principi neuroanatomici e neurofisiologici, integrati con l’esperienza professionale riferita nell’utilizzo di Equistasi®.'],
        ['warn', 'Lo specifico schema di applicazione metamerico-dermatomerico, la sua efficacia e la frequenza delle eventuali reazioni indesiderate richiedono una validazione clinica dedicata.']]],
    ],
    mechH: 'Meccanismo neurofisiologico ipotizzato', mech: ['Stimolazione somatosensoriale assiale e periferica', 'Modulazione dei circuiti spinali e sovraspinali', 'Possibile riduzione della percezione dolorosa'],
    mechNote: 'Rappresentazione concettuale del razionale, non dimostrazione di un effetto inibitorio diretto.',
    bibH: 'Bibliografia scientifica di riferimento', bibA: 'Pubblicazione', bibB: 'Contributo scientifico',
    bib: [
      ['Melzack R., Wall P.D., 1965 – Pain Mechanisms: A New Theory', 'Teoria del Gate Control e modulazione spinale del dolore.', 'ncbi.nlm.nih.gov', ''],
      ['Lee M.W.L. et al., 2008 – An evidence-based approach to human dermatomes', 'Organizzazione, variabilità e sovrapposizione dermatomerica.', 'PubMed', ''],
      ['Cruciani A. et al., 2022 – Studio neurofisiologico su Equistasi® e HFO', 'Evidenze preliminari sulla modulazione dell’elaborazione somatosensoriale.', 'PubMed', '10.3389/fneur.2022.1052989'],
      ['Buonanno P. et al., 2024 – Potential Role of Focal Microvibration (Equistasi®) in the Management of Chronic Pain', 'Studio pilota randomizzato su 60 pazienti con dolore cronico.', 'PubMed', '10.1007/s40122-023-00562-6'],
      ['Nolet P.S. et al., 2021 – Reliability and validity of manual palpation', 'Limiti diagnostici e riproducibilità della palpazione vertebrale.', 'PubMed', ''],
    ],
    back: 'I tre percorsi',
  };
  const MSD_EN = {
    eyebrow: 'Professional area · Protocol', title: 'Equistasi® – Segmental Pain Modulation protocol (MSD)', lead: 'Metameric and dermatomal approach.', rev: 'MSD · Application proposal · To be validated',
    sections: [
      ['1. Scientific and neurophysiological rationale', [
        ['p', 'Pain is the result of a complex processing of nociceptive information by the peripheral and central nervous system.'],
        ['p', 'Nociceptive stimuli are transmitted mainly through Aδ and C fibres, which reach the dorsal horn of the spinal cord, where the information is processed and modulated before being relayed to higher nervous centres.'],
        ['p', 'According to the Gate Control theory, formulated by Melzack and Wall, the activation of non-nociceptive sensory afferents can influence the transmission of pain information through spinal circuits of modulation and inhibition.'],
        ['p', 'Equistasi®, through the self-generated production of focal mechanical microvibrations, provides a somatosensory stimulus potentially able to influence the processing of afferent information.'],
        ['p', 'The rationale of this approach is to use the neuroanatomical correlation between the spinal segment and the peripheral territory, with the aim of modulating pain information through stimulation at vertebral and dermatomal level.'],
        ['note', 'The vertebral application is a peripheral stimulation at an axial site, through which a modulation of central nervous system circuits is hypothesised. It is not a direct stimulation of the spinal cord.']]],
      ['2. Concept of metamere and dermatome', [
        ['p', 'The metamere is a unit of segmental organisation of the nervous system, to which different anatomical structures are related.'],
        ['p', 'Each spinal segment can be associated with:'],
        ['ul', ['Dermatome: skin territory innervated mainly by a given spinal root.', 'Myotome: the muscles or muscle functions mainly associated with a spinal root.', 'Sclerotome: territory of connective, bone and joint structures related to the segmental organisation.']],
        ['p', 'These correlations are a neuroanatomical reference to guide the choice of application points.'],
        ['note', 'It must be considered that dermatomes overlap and vary between individuals, and that the bony vertebral level does not necessarily coincide with the corresponding spinal cord segment.']]],
      ['3. Indications for choosing the approach', [
        ['p', 'The segmental pain modulation approach can be considered when pain is the main obstacle to functional recovery.'],
        ['p', 'In particular, in the presence of:'],
        ['ul', ['High-intensity pain.', 'Functional limitation mainly conditioned by pain.', 'Protective muscle contracture.', 'Localised or radiating pain.', 'Reduced tolerance to mobilisation.', 'Difficulty performing active movement because of pain.']],
        ['warn', 'Before application, any condition requiring further diagnostic investigation must be identified.'],
        ['p', 'The operating principle is to address pain modulation first and, subsequently, to work on re-education of the motor pattern.']]],
      ['4. Identifying the vertebral application point', [
        ['p', 'The professional proceeds through an anatomical, neurological and palpatory assessment.'],
        ['h4', 'First step – Identifying the painful territory'], ['p', 'Identify the site of pain, any radiation, the characteristics of the symptoms and the possible segmental involvement.'],
        ['h4', 'Second step – Identifying the reference segment'], ['p', 'Using knowledge of dermatome and myotome maps, identify the spinal levels potentially related to the symptoms.'],
        ['h4', 'Third step – Vertebral palpation'], ['p', 'Perform gentle, progressive palpation of the spinous processes and adjacent structures, comparing the sensitivity of the vertebral levels potentially involved.'],
        ['p', 'Pay particular attention to the structure that is most sensitive to pressure or that reproduces the patient’s usual symptoms.'],
        ['note', 'Tenderness on palpation is an orientative selection criterion and does not, on its own, constitute diagnostic confirmation of the neurological segment responsible for the pain.'],
        ['warn', 'Intense bone tenderness, especially if recent, unexplained or following trauma, requires diagnostic assessment before application.'],
        ['h4', 'Fourth step – Application of the first device'], ['p', 'Apply an Equistasi® device on the posterior skin projection of the selected vertebral level, in compliance with the instructions for use and individual tolerance.'],
        ['p', 'The hypothesised aim is to modulate somatosensory information through local afferents and the segmental circuits of pain processing.']]],
      ['5. Identifying the dermatomal point', [
        ['p', 'The second device is placed in the peripheral territory potentially related to the identified spinal segment.'],
        ['p', 'The choice must take into account:'],
        ['ul', ['The anatomical distribution of pain.', 'The dermatomal correspondence.', 'Skin sensitivity.', 'The presence of hyperalgesia or allodynia.', 'The patient’s response to stimulation.']],
        ['p', 'When clinically appropriate, the application point may coincide with the region of greatest peripheral tenderness.'],
        ['note', 'Not all musculoskeletal pain follows a dermatomal distribution. Without a plausible neuroanatomical correlation, the symptoms should not be arbitrarily attributed to a given metamere.']]],
      ['6. Application set-up', [
        ['p', 'The proposed set-up uses two Equistasi® devices:'],
        ['h4', 'Device 1 – Axial stimulation'], ['p', 'Application on the skin projection of the vertebral level identified through clinical and palpatory assessment.'],
        ['h4', 'Device 2 – Peripheral stimulation'], ['p', 'Application on the related dermatomal territory, if possible at the painful region, when appropriate and tolerated.'],
        ['p', 'The neurophysiological hypothesis is that combined stimulation of the two sites may contribute to modulating somatosensory processing.'],
        ['note', 'In particularly sensitive patients the devices should be introduced progressively, checking the individual response before adding further stimulation points.']]],
      ['7. Monitoring and management of unwanted reactions', [
        ['p', 'The response to proprioceptive stimulation can vary with the patient’s individual characteristics and the state of sensitisation of the nervous system.'],
        ['p', 'During application, especially at the vertebral site, an increase in pain may occur.'],
        ['p', 'This could be consistent with an excessive response to the sensory stimulus, operationally defined as possible overstimulation. The specific mechanism is however not demonstrated and other clinical causes must be considered.'],
        ['h4', 'In case of a significant increase in pain:'],
        ['ol', ['Immediately remove the device applied at the vertebral site.', 'Suspend the stimulation and stop any exercises in progress.', 'Monitor the evolution of the symptoms.', 'Also remove the peripheral device if the pain does not decrease promptly or other disturbances appear.', 'Do not resume application before a professional reassessment.']],
        ['p', 'According to reported application experience, some reactions may subside spontaneously within a few minutes after removing the device. This resolution cannot be guaranteed.'],
        ['warn', 'If the pain persists, increases further or is associated with the onset of neurological disturbances, prompt medical assessment is required.'],
        ['p', 'Further manifestations to monitor include skin irritation, local hypersensitivity, new paraesthesia and intolerance to the stimulus.'],
        ['p', 'Suspected adverse reactions must be documented and managed according to the vigilance procedures applicable to the medical device.']]],
      ['8. Clinical reassessment', [
        ['p', 'Before and after application, the professional assesses:'],
        ['ul', ['Pain intensity on the NRS scale from 0 to 10.', 'Extent of the painful region.', 'Any radiation of the symptoms.', 'Tolerance to movement.', 'Range of motion.', 'Presence of compensations and protective contractures.', 'Immediate and later response to the application.']],
        ['note', 'A reduction in pain must not automatically be interpreted as resolution of the underlying cause.']]],
      ['9. Moving on to functional proprioceptive facilitation', [
        ['p', 'Once pain is more tolerable, the professional can reassess movement and consider moving on to the functional proprioceptive facilitation (FPF) protocol.'],
        ['p', 'In this second phase, the choice of application points is no longer mainly guided by the distribution of pain, but by the analysis of the agonist, antagonist, synergist and stabiliser muscles involved in the altered movement.'],
        ['p', 'The rehabilitation pathway is therefore organised around two complementary goals:'],
        ['ul', ['First phase: pain modulation.', 'Second phase: re-education and reprogramming of the motor pattern.']],
        ['link', ['#/pro/razionale', 'Go to the FPF method ›']]]],
      ['10. Conclusions', [
        ['p', 'The segmental pain modulation method proposes an approach based on the correlation between vertebral site, segmental neurological organisation and peripheral territory.'],
        ['p', 'The purpose is to create sensory and functional conditions more favourable to subsequent neuromuscular re-education.'],
        ['p', 'This document is an application proposal based on neuroanatomical and neurophysiological principles, integrated with the professional experience reported in the use of Equistasi®.'],
        ['warn', 'The specific metameric-dermatomal application scheme, its effectiveness and the frequency of any unwanted reactions require dedicated clinical validation.']]],
    ],
    mechH: 'Hypothesised neurophysiological mechanism', mech: ['Axial and peripheral somatosensory stimulation', 'Modulation of spinal and supraspinal circuits', 'Possible reduction of pain perception'],
    mechNote: 'Conceptual representation of the rationale, not a demonstration of a direct inhibitory effect.',
    bibH: 'Scientific references', bibA: 'Publication', bibB: 'Scientific contribution',
    bib: [
      ['Melzack R., Wall P.D., 1965 – Pain Mechanisms: A New Theory', 'Gate Control theory and spinal modulation of pain.', 'ncbi.nlm.nih.gov', ''],
      ['Lee M.W.L. et al., 2008 – An evidence-based approach to human dermatomes', 'Organisation, variability and overlap of dermatomes.', 'PubMed', ''],
      ['Cruciani A. et al., 2022 – Neurophysiological study on Equistasi® and HFOs', 'Preliminary evidence on the modulation of somatosensory processing.', 'PubMed', '10.3389/fneur.2022.1052989'],
      ['Buonanno P. et al., 2024 – Potential Role of Focal Microvibration (Equistasi®) in the Management of Chronic Pain', 'Randomised pilot study on 60 patients with chronic pain.', 'PubMed', '10.1007/s40122-023-00562-6'],
      ['Nolet P.S. et al., 2021 – Reliability and validity of manual palpation', 'Diagnostic limits and reproducibility of vertebral palpation.', 'PubMed', ''],
    ],
    back: 'The three pathways',
  };
  const block = ([k, v]) => k === 'p' ? '<p>' + esc(v) + '</p>' : k === 'h4' ? '<h4>' + esc(v) + '</h4>' : k === 'note' ? '<div class="rz-note">' + esc(v) + '</div>'
    : k === 'warn' ? '<div class="warn">' + esc(v) + '</div>' : k === 'link' ? '<a class="btn" href="' + v[0] + '">' + esc(v[1]) + '</a>'
      : '<' + k + ' class="rz-list">' + v.map((x) => '<li>' + esc(x) + '</li>').join('') + '</' + k + '>';
  function renderMsd(app) {
    const t = en() ? MSD_EN : MSD_IT;
    app.innerHTML = '<div class="detail-head"><div class="eyebrow">' + esc(t.eyebrow) + '</div><h1>' + esc(t.title) + '</h1>' +
      '<p class="small muted" style="margin:6px 0 0">' + esc(t.lead) + '</p><p class="rz-rev">' + esc(t.rev) + '</p></div>' +
      (window.EqProVideos && window.EqProVideos.card('pro-msd') ? '<div class="card rz"><h3>' + (en() ? 'Video of the protocol' : 'Video del protocollo') + '</h3><div class="vgrid">' + window.EqProVideos.card('pro-msd') + '</div></div>' : '') +
      t.sections.map(([h, bl]) => '<div class="card rz"><h3>' + esc(h) + '</h3>' + bl.map(block).join('') + '</div>').join('') +
      '<div class="card rz"><h3>' + esc(t.mechH) + '</h3><ol class="rz-flow">' + t.mech.map((x, i) => '<li class="' + (i === 0 ? 'eq' : i === t.mech.length - 1 ? 'goal' : '') + '">' + esc(x) + '</li>').join('') + '</ol><p class="small muted" style="margin-top:10px">' + esc(t.mechNote) + '</p></div>' +
      '<div class="card rz"><h3>' + esc(t.bibH) + '</h3><div class="pz-table-wrap"><table class="pz-table rz-bib"><thead><tr><th>' + esc(t.bibA) + '</th><th>' + esc(t.bibB) + '</th></tr></thead><tbody>' +
      t.bib.map(([a, b, src, doi]) => '<tr><th>' + esc(a) + '<br>' + (doi ? '<a class="small" href="https://doi.org/' + doi + '" target="_blank" rel="noopener">DOI: ' + doi + '</a>' : '<small class="muted">' + esc(src) + '</small>') + '</th><td>' + esc(b) + '</td></tr>').join('') + '</tbody></table></div></div>' +
      '<a class="btn" href="#/pro/percorsi">‹ ' + esc(t.back) + '</a>';
  }

  /* ───────── MTP: sintesi dal video del protocollo (il testo completo è in preparazione) ───────── */
  const MTP_IT = {
    eyebrow: 'Area professionisti · Protocollo', title: 'Equistasi® – Protocollo MTP', lead: 'Modulazione dei trigger point miofasciali. Individua, stimola, rivaluta.', rev: 'MTP · Sintesi · Da validare',
    sections: [
      ['Il trigger point miofasciale', [['p', 'Il trigger point miofasciale è una regione ipersensibile, generalmente localizzata all’interno di una banda muscolare tesa, associata a dolore.']]],
      ['Sensibilizzazione nocicettiva e alterazione funzionale', [['p', 'L’alterazione locale e la sensibilizzazione nocicettiva possono contribuire alla persistenza del dolore miofasciale e alla limitazione funzionale del movimento.']]],
      ['Palpazione, ipersensibilità, dolore riferito', [['p', 'L’identificazione del trigger point avviene ricercando la banda muscolare tesa e verificando la riproduzione della sintomatologia abituale del paziente.']]],
      ['Stimolazione meccanica focale', [['p', 'L’applicazione di Equistasi® sulla proiezione cutanea del trigger point propone, attraverso la microvibrazione meccanica focale, di modulare l’elaborazione dell’informazione somatosensoriale e nocicettiva.']]],
      ['Obiettivi funzionali', [['p', 'L’obiettivo è favorire la modulazione della sensibilità dolorosa locale, migliorare la tolleranza al movimento e creare condizioni favorevoli alla rieducazione funzionale.'], ['ul', ['Modulazione della sensibilità dolorosa.', 'Controllo neuromuscolare.', 'Recupero funzionale.']]]],
      ['In tre passi', [['ol', ['Individua: ricerca la banda muscolare tesa e il punto che riproduce il dolore abituale.', 'Stimola: applica Equistasi® sulla proiezione cutanea del trigger point, nel rispetto delle istruzioni d’uso.', 'Rivaluta: ripeti le stesse misure di dolore e movimento.']],
        ['warn', 'Proposta applicativa basata su un razionale neurofisiologico, da sottoporre a validazione clinica specifica.'],
        ['note', 'Questa pagina riassume il video del protocollo. Il testo completo del protocollo MTP è in preparazione.'],
        ['link', ['#/', 'Apri la mappa dei trigger point ›']]]],
    ], back: 'I tre percorsi', videoH: 'Video del protocollo',
  };
  const MTP_EN = {
    eyebrow: 'Professional area · Protocol', title: 'Equistasi® – MTP protocol', lead: 'Myofascial trigger point modulation. Identify, stimulate, reassess.', rev: 'MTP · Summary · To be validated',
    sections: [
      ['The myofascial trigger point', [['p', 'The myofascial trigger point is a hypersensitive region, generally located within a taut muscle band, associated with pain.']]],
      ['Nociceptive sensitisation and functional alteration', [['p', 'The local alteration and nociceptive sensitisation can contribute to the persistence of myofascial pain and to functional limitation of movement.']]],
      ['Palpation, hypersensitivity, referred pain', [['p', 'The trigger point is identified by searching for the taut muscle band and checking that the patient’s usual symptoms are reproduced.']]],
      ['Focal mechanical stimulation', [['p', 'Applying Equistasi® on the skin projection of the trigger point proposes, through focal mechanical microvibration, to modulate the processing of somatosensory and nociceptive information.']]],
      ['Functional goals', [['p', 'The goal is to favour modulation of local pain sensitivity, improve tolerance to movement and create conditions favourable to functional re-education.'], ['ul', ['Modulation of pain sensitivity.', 'Neuromuscular control.', 'Functional recovery.']]]],
      ['In three steps', [['ol', ['Identify: search for the taut muscle band and the point that reproduces the usual pain.', 'Stimulate: apply Equistasi® on the skin projection of the trigger point, in compliance with the instructions for use.', 'Reassess: repeat the same pain and movement measures.']],
        ['warn', 'Application proposal based on a neurophysiological rationale, to be submitted to specific clinical validation.'],
        ['note', 'This page summarises the protocol video. The full text of the MTP protocol is being prepared.'],
        ['link', ['#/', 'Open the trigger point map ›']]]],
    ], back: 'The three pathways', videoH: 'Video of the protocol',
  };
  function renderMtp(app) {
    const t = en() ? MTP_EN : MTP_IT; const vc = window.EqProVideos && window.EqProVideos.card('pro-mtp');
    app.innerHTML = '<div class="detail-head"><div class="eyebrow">' + esc(t.eyebrow) + '</div><h1>' + esc(t.title) + '</h1>' +
      '<p class="small muted" style="margin:6px 0 0">' + esc(t.lead) + '</p><p class="rz-rev">' + esc(t.rev) + '</p></div>' +
      (vc ? '<div class="card rz"><h3>' + esc(t.videoH) + '</h3><div class="vgrid">' + vc + '</div></div>' : '') +
      t.sections.map(([h, bl]) => '<div class="card rz"><h3>' + esc(h) + '</h3>' + bl.map(block).join('') + '</div>').join('') +
      '<a class="btn" href="#/pro/percorsi">‹ ' + esc(t.back) + '</a>';
  }

  /* ───────── I tre percorsi: diagramma di flusso e differenze ───────── */
  const HUB_IT = {
    eyebrow: 'Area professionisti · Razionale scientifico', title: 'I tre percorsi Equistasi®', lead: 'Tre protocolli complementari: due orientati al dolore, segmentario (MSD) o miofasciale (MTP), e uno alla rieducazione del movimento (FPF).', rev: 'Proposte applicative · Da validare',
    msdT: 'MSD – Modulazione segmentaria del dolore', msdS: 'Approccio metamerico e dermatomerico: vertebra selezionata clinicamente e territorio correlato',
    mtpT: 'MTP – Modulazione dei trigger point miofasciali', mtpS: 'Individua il trigger point alla palpazione, stimola sulla sua proiezione cutanea, rivaluta',
    fpfT: 'FPF – Facilitazione propriocettiva funzionale', fpfS: 'Dal movimento alterato ai muscoli agonisti, antagonisti, sinergici e stabilizzatori',
    flowH: 'Quale percorso scegliere', flowP: 'Diagramma di flusso per orientare la scelta. Non sostituisce la valutazione clinica.',
    start: 'Paziente con dolore e/o limitazione del movimento',
    q1: 'Ci sono segnali d’allarme o controindicazioni?', q1sub: 'Trauma, sospetta lesione strutturale, deficit neurologici nuovi o progressivi, febbre, dolorabilità ossea intensa e inspiegata.',
    yes: 'Sì', no: 'No', stop: 'Non applicare. Approfondimento diagnostico e valutazione appropriata.',
    q2: 'Qual è il quadro prevalente?', q2sub: 'Dopo anamnesi, esame del movimento e palpazione.',
    cA: 'Dolore intenso, irradiato o a distribuzione segmentaria', cB: 'Dolore miofasciale: trigger point alla palpazione', cC: 'Disfunzione del movimento con dolore tollerabile, anche dopo MSD o MTP', or: 'oppure',
    aT: 'Percorso MSD', aSub: 'Dolore segmentario predominante', a: ['Individuare il territorio doloroso e il segmento di riferimento.', 'Palpazione vertebrale delicata: scegliere il livello.', 'Dispositivo 1 sul livello vertebrale; dispositivo 2 sul dermatomero correlato.', 'Rivalutare: dolore (NRS 0–10), irradiazione, tolleranza al movimento.'],
    mT: 'Percorso MTP', mSub: 'Dolore miofasciale predominante', m: ['Individua: banda muscolare tesa e punto che riproduce il dolore abituale.', 'Stimola: Equistasi® sulla proiezione cutanea del trigger point.', 'Rivaluta: sensibilità dolorosa locale e tolleranza al movimento.'],
    bT: 'Percorso FPF', bSub: 'Disfunzione motoria predominante', b: ['Analizzare il gesto limitato e i compensi.', 'Valutare agonisti, antagonisti, sinergici e stabilizzatori.', 'Applicare sui punti motivati dai test, con il minimo numero di dispositivi.', 'Rieducazione motoria attiva, lenta e controllata.', 'Rivalutare: qualità e ampiezza del movimento.'],
    q3: 'Dopo MSD o MTP: com’è il dolore?', up: 'Aumenta', upDo: 'Rimuovere subito il dispositivo (nella MSD prima quello vertebrale), sospendere, monitorare. Non riprendere prima di una rivalutazione; se persiste o compaiono disturbi neurologici, valutazione medica.',
    same: 'Invariato', sameDo: 'Rivalutare punti e ipotesi; considerare l’altro percorso, altre cause e un approfondimento.',
    down: 'Più tollerabile', downDo: 'Rivalutare il movimento e passare al percorso FPF.',
    end: 'Obiettivo: recupero funzionale, da verificare clinicamente.',
    tabH: 'Differenza tra i tre protocolli',
    rows: [['Metodo', 'Modulazione segmentaria del dolore', 'Modulazione dei trigger point miofasciali', 'Facilitazione propriocettiva funzionale'], ['Obiettivo prioritario', 'Dolore', 'Dolore miofasciale locale', 'Movimento'], ['Criterio di applicazione', 'Metamero e dermatomero', 'Trigger point individuato alla palpazione', 'Analisi biomeccanica'], ['Punto di riferimento', 'Vertebra selezionata clinicamente', 'Proiezione cutanea del trigger point', 'Muscoli funzionalmente coinvolti'], ['Razionale', 'Modulazione dell’elaborazione nocicettiva', 'Modulazione dell’elaborazione somatosensoriale e nocicettiva locale', 'Integrazione sensomotoria'], ['Rivalutazione', 'Intensità del dolore', 'Sensibilità dolorosa locale e tolleranza al movimento', 'Qualità e ampiezza del movimento'], ['Priorità clinica', 'Dolore predominante', 'Trigger point che riproduce il dolore abituale', 'Disfunzione motoria predominante']],
    warn: 'Proposte applicative basate su principi neuroanatomici, neurofisiologici e biomeccanici, da personalizzare e sottoporre a validazione clinica. L’applicazione deve rispettare le istruzioni d’uso del dispositivo.',
    open: 'Apri il protocollo', back: 'Tutti i protocolli', cardT: 'Razionale scientifico di Equistasi®', cardS: 'Tre percorsi per il professionista: MSD e MTP per il dolore, FPF per il movimento. Con il diagramma per scegliere',
  };
  const HUB_EN = {
    eyebrow: 'Professional area · Scientific rationale', title: 'The three Equistasi® pathways', lead: 'Three complementary protocols: two aimed at pain, segmental (MSD) or myofascial (MTP), and one at movement re-education (FPF).', rev: 'Application proposals · To be validated',
    msdT: 'MSD – Segmental pain modulation', msdS: 'Metameric and dermatomal approach: clinically selected vertebra and related territory',
    mtpT: 'MTP – Myofascial trigger point modulation', mtpS: 'Identify the trigger point by palpation, stimulate on its skin projection, reassess',
    fpfT: 'FPF – Functional proprioceptive facilitation', fpfS: 'From the altered movement to agonist, antagonist, synergist and stabiliser muscles',
    flowH: 'Which pathway to choose', flowP: 'Flowchart to guide the choice. It does not replace clinical assessment.',
    start: 'Patient with pain and/or limitation of movement',
    q1: 'Are there red flags or contraindications?', q1sub: 'Trauma, suspected structural lesion, new or progressive neurological deficits, fever, intense unexplained bone tenderness.',
    yes: 'Yes', no: 'No', stop: 'Do not apply. Further diagnostic investigation and appropriate assessment.',
    q2: 'What is the prevailing picture?', q2sub: 'After history, movement examination and palpation.',
    cA: 'Intense, radiating or segmentally distributed pain', cB: 'Myofascial pain: trigger point on palpation', cC: 'Movement dysfunction with tolerable pain, also after MSD or MTP', or: 'or',
    aT: 'MSD pathway', aSub: 'Segmental pain predominant', a: ['Identify the painful territory and the reference segment.', 'Gentle vertebral palpation: choose the level.', 'Device 1 on the vertebral level; device 2 on the related dermatome.', 'Reassess: pain (NRS 0–10), radiation, tolerance to movement.'],
    mT: 'MTP pathway', mSub: 'Myofascial pain predominant', m: ['Identify: taut muscle band and the point that reproduces the usual pain.', 'Stimulate: Equistasi® on the skin projection of the trigger point.', 'Reassess: local pain sensitivity and tolerance to movement.'],
    bT: 'FPF pathway', bSub: 'Motor dysfunction predominant', b: ['Analyse the limited movement and the compensations.', 'Assess agonists, antagonists, synergists and stabilisers.', 'Apply on the points justified by the tests, with the minimum number of devices.', 'Active, slow and controlled motor re-education.', 'Reassess: quality and range of movement.'],
    q3: 'After MSD or MTP: how is the pain?', up: 'Increases', upDo: 'Immediately remove the device (in MSD the vertebral one first), suspend, monitor. Do not resume before reassessment; if it persists or neurological disturbances appear, medical assessment.',
    same: 'Unchanged', sameDo: 'Reassess points and hypothesis; consider the other pathway, other causes and further investigation.',
    down: 'More tolerable', downDo: 'Reassess movement and move on to the FPF pathway.',
    end: 'Goal: functional recovery, to be verified clinically.',
    tabH: 'Difference between the three protocols',
    rows: [['Method', 'Segmental pain modulation', 'Myofascial trigger point modulation', 'Functional proprioceptive facilitation'], ['Priority goal', 'Pain', 'Local myofascial pain', 'Movement'], ['Application criterion', 'Metamere and dermatome', 'Trigger point identified by palpation', 'Biomechanical analysis'], ['Reference point', 'Clinically selected vertebra', 'Skin projection of the trigger point', 'Functionally involved muscles'], ['Rationale', 'Modulation of nociceptive processing', 'Modulation of local somatosensory and nociceptive processing', 'Sensorimotor integration'], ['Reassessment', 'Pain intensity', 'Local pain sensitivity and tolerance to movement', 'Quality and range of movement'], ['Clinical priority', 'Pain predominant', 'Trigger point reproducing the usual pain', 'Motor dysfunction predominant']],
    warn: 'Application proposals based on neuroanatomical, neurophysiological and biomechanical principles, to be personalised and submitted to clinical validation. Application must comply with the device’s instructions for use.',
    open: 'Open the protocol', back: 'All protocols', cardT: 'Scientific rationale of Equistasi®', cardS: 'Three pathways for the professional: MSD and MTP for pain, FPF for movement. With the flowchart to choose',
  };
  const H = () => (en() ? HUB_EN : HUB_IT);
  function renderHub(app) {
    const t = H();
    const pcard = (href, a, b) => '<a class="card vpromo" href="' + href + '"><span><b>' + esc(a) + '</b><br><span class="small muted">' + esc(b) + '</span></span><span class="chev" aria-hidden="true">›</span></a>';
    const q = (title, sub) => '<div class="fl-q"><b>' + esc(title) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
    const arrow = (lab, cls) => '<div class="fl-a' + (cls ? ' ' + cls : '') + '">' + (lab ? '<i>' + esc(lab) + '</i>' : '') + '<span aria-hidden="true">↓</span></div>';
    const cond = (lab, pre) => '<div class="fl-cond">' + (pre ? '<em>' + esc(pre) + '</em>' : '') + '<i>' + esc(lab) + '</i><span aria-hidden="true">↓</span></div>';
    const path = (cls, title, sub, steps, href) => '<div class="fl-path ' + cls + '"><b>' + esc(title) + '</b><span class="small">' + esc(sub) + '</span><ol>' + steps.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ol><a class="btn" href="' + href + '">' + esc(t.open) + ' ›</a></div>';
    app.innerHTML = '<div class="detail-head"><div class="eyebrow">' + esc(t.eyebrow) + '</div><h1>' + esc(t.title) + '</h1>' +
      '<p class="small muted" style="margin:6px 0 0">' + esc(t.lead) + '</p><p class="rz-rev">' + esc(t.rev) + '</p></div>' +
      pcard('#/pro/msd', t.msdT, t.msdS) + pcard('#/pro/mtp', t.mtpT, t.mtpS) + pcard('#/pro/razionale', t.fpfT, t.fpfS) +
      '<div class="card rz"><h3>' + esc(t.flowH) + '</h3><p class="small muted">' + esc(t.flowP) + '</p><div class="fl" role="img" aria-label="' + esc(t.flowH) + '">' +
      '<div class="fl-box start">' + esc(t.start) + '</div>' + arrow() + q(t.q1, t.q1sub) +
      '<div class="fl-side"><i>' + esc(t.yes) + '</i><div class="fl-box stop">' + esc(t.stop) + '</div></div>' +
      arrow(t.no) + q(t.q2, t.q2sub) +
      cond(t.cA) + path('msd', t.aT, t.aSub, t.a, '#/pro/msd') +
      cond(t.cB, t.or) + path('mtp', t.mT, t.mSub, t.m, '#/pro/mtp') + arrow() + q(t.q3) +
      '<div class="fl-side"><i>' + esc(t.up) + '</i><div class="fl-box stop">' + esc(t.upDo) + '</div></div>' +
      '<div class="fl-side mid"><i>' + esc(t.same) + '</i><div class="fl-box">' + esc(t.sameDo) + '</div></div>' +
      '<div class="fl-side ok"><i>' + esc(t.down) + '</i><div class="fl-box go">' + esc(t.downDo) + '</div></div>' +
      cond(t.cC, t.or) +
      path('fpf', t.bT, t.bSub, t.b, '#/pro/razionale') + arrow() + '<div class="fl-box end">' + esc(t.end) + '</div></div></div>' +
      '<div class="card rz"><h3>' + esc(t.tabH) + '</h3><div class="pz-table-wrap"><table class="pz-table rz-cmp"><thead><tr><th></th><th>MSD</th><th>MTP</th><th>FPF</th></tr></thead><tbody>' +
      t.rows.map(([a, b, c, d]) => '<tr><th>' + esc(a) + '</th><td>' + esc(b) + '</td><td>' + esc(c) + '</td><td>' + esc(d) + '</td></tr>').join('') + '</tbody></table></div><div class="warn" style="margin-top:12px">' + esc(t.warn) + '</div></div>' +
      '<a class="btn" href="#/pro/protocolli">‹ ' + esc(t.back) + '</a>';
  }
  const cardHtml = () => { const t = H(); return '<a class="card vpromo rz-card" href="#/pro/percorsi"><span class="vpromo-ico pz-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/><path d="M8 15h8"/></svg></span>' +
    '<span><b>' + esc(t.cardT) + '</b><br><span class="small muted">' + esc(t.cardS) + '</span></span><span class="chev" aria-hidden="true">›</span></a>'; };
  window.EqPaths = { renderHub, renderMsd, renderMtp, cardHtml };
})();
