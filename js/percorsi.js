/* Percorsi professionali Equistasi (Strumenti per il professionista → Protocolli), solo noleggio prof.
   - #/pro/percorsi: i tre percorsi complementari, diagramma di flusso per scegliere e tabella delle differenze.
   - #/pro/mtp: «Protocollo MTP», modulazione dei trigger point miofasciali (testo del PDF Rev. 0.1).
   - #/pro/msd: «Protocollo di modulazione segmentaria del dolore (MSD)», approccio metamerico e dermatomerico.
   - #/pro/razionale: «Facilitazione propriocettiva funzionale (FPF)» (js/razionale.js).
   Testi forniti da Equistasi, in italiano e in inglese. Proposte applicative da validare clinicamente:
   non sostituiscono le istruzioni d'uso del dispositivo. */
(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const en = () => window.LANG === 'en';

  /* ───────── MSD: blocchi ['p'|'h4'|'ul'|'ol'|'note'|'warn', contenuto] ───────── */
  const MSD_IT = {
    eyebrow: 'Area professionisti · Protocollo', title: 'Equistasi® – Protocollo di modulazione segmentaria del dolore (MSD)', lead: 'Approccio metamerico e dermatomerico.', rev: 'MSD · Rev. 0.1 · 06.12.2026 · Bozza formativa · Da validare', pdf: 'Apri il documento in PDF', pdfTitle: 'Protocollo MSD',
    sections: [
      ['1. Razionale scientifico e neurofisiologico', [
        ['p', 'Il dolore rappresenta il risultato di un complesso processo di elaborazione delle informazioni nocicettive da parte del sistema nervoso periferico e centrale.'],
        ['p', 'La trasmissione degli stimoli nocicettivi avviene prevalentemente attraverso le fibre Aδ e C, che raggiungono il corno posteriore del midollo spinale, dove l’informazione viene elaborata e modulata prima di essere trasmessa ai centri nervosi superiori.'],
        ['p', 'Secondo la teoria del Gate Control, formulata da Melzack e Wall, l’attivazione delle afferenze sensoriali non nocicettive può influenzare la trasmissione dell’informazione dolorosa attraverso circuiti spinali di modulazione e inibizione. Questo modello costituisce un fondamento fisiologico generale, non la dimostrazione di un effetto analgesico specifico di Equistasi® in sede vertebrale.'],
        ['p', 'Equistasi®, attraverso la generazione autonoma di microvibrazioni meccaniche focali, fornisce uno stimolo somatosensoriale potenzialmente in grado di influenzare l’elaborazione delle informazioni afferenti.'],
        ['p', 'Il razionale del presente approccio consiste nell’utilizzare la correlazione neuroanatomica tra il segmento spinale e il territorio periferico, con l’obiettivo di modulare l’informazione dolorosa attraverso una stimolazione a livello vertebrale e dermatomerico.'],
        ['note', 'L’applicazione vertebrale costituisce una stimolazione periferica in sede assiale, attraverso la quale si ipotizza una modulazione dei circuiti del sistema nervoso centrale. Non rappresenta una stimolazione diretta del midollo spinale.'],
        ['warn', 'Stato delle evidenze. MSD è una proposta applicativa da validare. L’effetto inibitorio sul dolore, la selettività segmentaria e i tempi di risposta non sono dimostrati per questa configurazione. Prima dell’uso ordinario occorrono verifica delle istruzioni d’uso e approvazione clinico-regolatoria.']]],
      ['2. Concetto di metamero e dermatomero', [
        ['p', 'Il metamero rappresenta un’unità di organizzazione segmentaria del sistema nervoso, alla quale sono correlate differenti strutture anatomiche.'],
        ['p', 'A ciascun segmento spinale possono essere associati:'],
        ['ul', ['Dermatomero: territorio cutaneo innervato prevalentemente da una determinata radice spinale.', 'Miotomo: insieme dei muscoli o delle funzioni muscolari prevalentemente associati a una radice spinale.', 'Sclerotomo: territorio di strutture connettivali, ossee e articolari correlate all’organizzazione segmentaria.']],
        ['p', 'Queste correlazioni costituiscono un riferimento neuroanatomico per orientare la scelta dei punti di applicazione.'],
        ['h4', 'Livello vertebrale ≠ segmento midollare'],
        ['p', 'La proiezione cutanea di un processo spinoso è un riferimento topografico, non l’identificazione certa del segmento midollare o della radice. La corrispondenza varia lungo il rachide; la distribuzione dermatomerica presenta sovrapposizioni e variabilità individuale.'],
        ['warn', 'Attenzione: non tutti i dolori seguono un dermatomero. Dolore riferito, dolore muscolare, articolare e radicolare richiedono differenziazione clinica. Non attribuire arbitrariamente il dolore a una radice.']]],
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
        ['p', 'L’obiettivo ipotizzato è modulare l’informazione somatosensoriale attraverso le afferenze locali e i circuiti segmentari di elaborazione del dolore.'],
        ['note', 'Regola: la scelta non è «la vertebra più dolorosa in assoluto», ma una sede clinicamente appropriata, compatibile con l’ipotesi anatomica e priva di segnali di rischio.']]],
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
        ['note', 'Nei pazienti particolarmente sensibili è opportuno introdurre i dispositivi progressivamente, verificando la risposta individuale prima di associare ulteriori punti di stimolazione.'],
        ['p', 'Numero, durata e modalità devono rispettare le istruzioni d’uso aggiornate e il percorso di validazione; non è stabilita una dose MSD.']]],
      ['7. Monitoraggio e gestione delle reazioni indesiderate', [
        ['h4', 'Prima dell’applicazione'], ['p', 'Verificare appropriatezza clinica, indicazioni e controindicazioni delle istruzioni d’uso, integrità cutanea e del dispositivo, consenso e possibilità di monitorare il paziente. Non procedere in presenza di segni di allarme non chiariti (es. deficit neurologico progressivo, febbre con dolore vertebrale, trauma sospetto).'],
        ['p', 'La risposta alla stimolazione propriocettiva può variare in relazione alle caratteristiche individuali del paziente e allo stato di sensibilizzazione del sistema nervoso.'],
        ['p', 'Durante l’applicazione, soprattutto in sede vertebrale, può verificarsi un aumento della sintomatologia dolorosa.'],
        ['p', 'Tale manifestazione potrebbe essere compatibile con un’eccessiva risposta allo stimolo sensoriale, definita operativamente come possibile sovrastimolazione. Il meccanismo specifico non è tuttavia dimostrato e devono essere considerate eventuali altre cause cliniche.'],
        ['h4', 'In presenza di un aumento significativo del dolore:'],
        ['ol', ['Rimuovere immediatamente il dispositivo vertebrale e gli altri dispositivi applicati.', 'Interrompere gli esercizi in corso e rivalutare.', 'Non attendere che il dolore passi lasciando il dispositivo in sede.', 'Monitorare l’evoluzione della sintomatologia.', 'Non riprendere l’applicazione prima di una rivalutazione professionale.']],
        ['p', 'Secondo l’esperienza applicativa riferita, alcune reazioni possono attenuarsi spontaneamente nell’arco di pochi minuti dopo la rimozione del dispositivo. Tale risoluzione non può essere garantita.'],
        ['warn', 'Qualora il dolore persista, aumenti ulteriormente o si associ alla comparsa di disturbi neurologici, è necessaria una tempestiva valutazione medica; in caso di sintomi gravi, assistenza urgente.'],
        ['p', 'Ulteriori manifestazioni da monitorare comprendono irritazione cutanea, ipersensibilità locale, comparsa di nuove parestesie e intolleranza allo stimolo.'],
        ['h4', 'Documentazione e vigilanza'], ['p', 'Registrare sede, durata, dispositivo/lotto se disponibile, sintomi, orario di insorgenza, azioni intraprese ed esito. Gestire gli incidenti sospetti secondo le procedure di dispositivo-vigilanza, informando il fabbricante e, ove previsto, il Ministero della Salute.']]],
      ['8. Rivalutazione clinica', [
        ['p', 'Prima e dopo l’applicazione, il professionista valuta:'],
        ['ul', ['Intensità del dolore mediante scala NRS da 0 a 10.', 'Estensione della regione dolorosa.', 'Eventuale irradiazione della sintomatologia.', 'Tolleranza al movimento.', 'Escursione articolare.', 'Presenza di compensi e contratture di protezione.', 'Risposta immediata e successiva all’applicazione.']],
        ['p', 'Ripetere NRS e lo stesso test funzionale, annotando esito favorevole, assente o sfavorevole.'],
        ['note', 'La riduzione del dolore non deve essere interpretata automaticamente come risoluzione della causa patologica. Un miglioramento immediato non prova da solo un effetto causale.']]],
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
        ['warn', 'Lo specifico schema di applicazione metamerico-dermatomerico, la sua efficacia e la frequenza delle eventuali reazioni indesiderate richiedono una validazione clinica dedicata. Le istruzioni d’uso integrali non sono state verificate in questa revisione.']]],
    ],
    mechH: 'Meccanismo neurofisiologico ipotizzato', mech: ['Stimolazione somatosensoriale assiale e periferica', 'Modulazione dei circuiti spinali e sovraspinali', 'Possibile riduzione della percezione dolorosa'],
    mechNote: 'Rappresentazione concettuale del razionale, non dimostrazione di un effetto inibitorio diretto.',
    bibH: 'Bibliografia scientifica di riferimento', bibA: 'Pubblicazione', bibB: 'Contributo scientifico',
    bib: [
      ['Melzack R., Wall P.D., 1965 – Pain Mechanisms: A New Theory', 'Teoria del Gate Control e modulazione spinale del dolore.', 'ncbi.nlm.nih.gov', '10.1126/science.150.3699.971'],
      ['Lee M.W.L. et al., 2008 – An evidence-based approach to human dermatomes', 'Organizzazione, variabilità e sovrapposizione dermatomerica.', 'PubMed', '10.1002/ca.20636'],
      ['Cruciani A. et al., 2022 – Studio neurofisiologico su Equistasi® e HFO', 'Pilota non controllato: variazioni delle HFO a 60 minuti; non prova analgesia segmentaria.', 'PubMed', '10.3389/fneur.2022.1052989'],
      ['Buonanno P. et al., 2024 – Potential Role of Focal Microvibration (Equistasi®) in the Management of Chronic Pain', '60 pazienti randomizzati; miglioramenti del dolore dal giorno 15, non prova del MSD o di analgesia immediata.', 'PubMed', '10.1007/s40122-023-00562-6'],
      ['Nolet P.S. et al., 2021 – Reliability and validity of manual palpation', 'Limiti diagnostici e riproducibilità della palpazione vertebrale.', 'PubMed', '10.1186/s12998-021-00384-3'],
      ['Ministero della Salute – Sistema di segnalazione per i dispositivi medici (agg. 22.07.2026)', 'Riferimento per la vigilanza.', 'salute.gov.it', ''],
    ],
    back: 'I tre percorsi',
  };
  const MSD_EN = {
    eyebrow: 'Professional area · Protocol', title: 'Equistasi® – Segmental Pain Modulation protocol (MSD)', lead: 'Metameric and dermatomal approach.', rev: 'MSD · Rev. 0.1 · 06.12.2026 · Training draft · To be validated', pdf: 'Open the PDF document (in Italian)', pdfTitle: 'MSD protocol',
    sections: [
      ['1. Scientific and neurophysiological rationale', [
        ['p', 'Pain is the result of a complex processing of nociceptive information by the peripheral and central nervous system.'],
        ['p', 'Nociceptive stimuli are transmitted mainly through Aδ and C fibres, which reach the dorsal horn of the spinal cord, where the information is processed and modulated before being relayed to higher nervous centres.'],
        ['p', 'According to the Gate Control theory, formulated by Melzack and Wall, the activation of non-nociceptive sensory afferents can influence the transmission of pain information through spinal circuits of modulation and inhibition. This model is a general physiological foundation, not the demonstration of a specific analgesic effect of Equistasi® at the vertebral site.'],
        ['p', 'Equistasi®, through the self-generated production of focal mechanical microvibrations, provides a somatosensory stimulus potentially able to influence the processing of afferent information.'],
        ['p', 'The rationale of this approach is to use the neuroanatomical correlation between the spinal segment and the peripheral territory, with the aim of modulating pain information through stimulation at vertebral and dermatomal level.'],
        ['note', 'The vertebral application is a peripheral stimulation at an axial site, through which a modulation of central nervous system circuits is hypothesised. It is not a direct stimulation of the spinal cord.'],
        ['warn', 'State of the evidence. MSD is an application proposal to be validated. The inhibitory effect on pain, segmental selectivity and response times are not demonstrated for this set-up. Before ordinary use, verification of the instructions for use and clinical-regulatory approval are required.']]],
      ['2. Concept of metamere and dermatome', [
        ['p', 'The metamere is a unit of segmental organisation of the nervous system, to which different anatomical structures are related.'],
        ['p', 'Each spinal segment can be associated with:'],
        ['ul', ['Dermatome: skin territory innervated mainly by a given spinal root.', 'Myotome: the muscles or muscle functions mainly associated with a spinal root.', 'Sclerotome: territory of connective, bone and joint structures related to the segmental organisation.']],
        ['p', 'These correlations are a neuroanatomical reference to guide the choice of application points.'],
        ['h4', 'Vertebral level ≠ spinal cord segment'],
        ['p', 'The skin projection of a spinous process is a topographic reference, not a certain identification of the spinal cord segment or root. The correspondence varies along the spine; dermatomal distribution shows overlap and individual variability.'],
        ['warn', 'Caution: not all pain follows a dermatome. Referred, muscular, joint and radicular pain require clinical differentiation. Do not arbitrarily attribute pain to a root.']]],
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
        ['p', 'The hypothesised aim is to modulate somatosensory information through local afferents and the segmental circuits of pain processing.'],
        ['note', 'Rule: the choice is not “the most painful vertebra of all”, but a clinically appropriate site, compatible with the anatomical hypothesis and free of risk signals.']]],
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
        ['note', 'In particularly sensitive patients the devices should be introduced progressively, checking the individual response before adding further stimulation points.'],
        ['p', 'Number, duration and modality must comply with the current instructions for use and the validation pathway; no MSD dose has been established.']]],
      ['7. Monitoring and management of unwanted reactions', [
        ['h4', 'Before application'], ['p', 'Check clinical appropriateness, indications and contraindications in the instructions for use, integrity of skin and device, consent and the possibility of monitoring the patient. Do not proceed in the presence of unexplained red flags (e.g. progressive neurological deficit, fever with spinal pain, suspected trauma).'],
        ['p', 'The response to proprioceptive stimulation can vary with the patient’s individual characteristics and the state of sensitisation of the nervous system.'],
        ['p', 'During application, especially at the vertebral site, an increase in pain may occur.'],
        ['p', 'This could be consistent with an excessive response to the sensory stimulus, operationally defined as possible overstimulation. The specific mechanism is however not demonstrated and other clinical causes must be considered.'],
        ['h4', 'In case of a significant increase in pain:'],
        ['ol', ['Immediately remove the vertebral device and the other devices applied.', 'Stop any exercises in progress and reassess.', 'Do not wait for the pain to pass while leaving the device in place.', 'Monitor the evolution of the symptoms.', 'Do not resume application before a professional reassessment.']],
        ['p', 'According to reported application experience, some reactions may subside spontaneously within a few minutes after removing the device. This resolution cannot be guaranteed.'],
        ['warn', 'If the pain persists, increases further or is associated with the onset of neurological disturbances, prompt medical assessment is required; in case of severe symptoms, urgent care.'],
        ['p', 'Further manifestations to monitor include skin irritation, local hypersensitivity, new paraesthesia and intolerance to the stimulus.'],
        ['h4', 'Documentation and vigilance'], ['p', 'Record site, duration, device/lot if available, symptoms, time of onset, actions taken and outcome. Manage suspected incidents according to device vigilance procedures, informing the manufacturer and, where required, the Ministry of Health.']]],
      ['8. Clinical reassessment', [
        ['p', 'Before and after application, the professional assesses:'],
        ['ul', ['Pain intensity on the NRS scale from 0 to 10.', 'Extent of the painful region.', 'Any radiation of the symptoms.', 'Tolerance to movement.', 'Range of motion.', 'Presence of compensations and protective contractures.', 'Immediate and later response to the application.']],
        ['p', 'Repeat the NRS and the same functional test, noting a favourable, absent or unfavourable outcome.'],
        ['note', 'A reduction in pain must not automatically be interpreted as resolution of the underlying cause. An immediate improvement does not by itself prove a causal effect.']]],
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
        ['warn', 'The specific metameric-dermatomal application scheme, its effectiveness and the frequency of any unwanted reactions require dedicated clinical validation. The full instructions for use have not been verified in this revision.']]],
    ],
    mechH: 'Hypothesised neurophysiological mechanism', mech: ['Axial and peripheral somatosensory stimulation', 'Modulation of spinal and supraspinal circuits', 'Possible reduction of pain perception'],
    mechNote: 'Conceptual representation of the rationale, not a demonstration of a direct inhibitory effect.',
    bibH: 'Scientific references', bibA: 'Publication', bibB: 'Scientific contribution',
    bib: [
      ['Melzack R., Wall P.D., 1965 – Pain Mechanisms: A New Theory', 'Gate Control theory and spinal modulation of pain.', 'ncbi.nlm.nih.gov', '10.1126/science.150.3699.971'],
      ['Lee M.W.L. et al., 2008 – An evidence-based approach to human dermatomes', 'Organisation, variability and overlap of dermatomes.', 'PubMed', '10.1002/ca.20636'],
      ['Cruciani A. et al., 2022 – Neurophysiological study on Equistasi® and HFOs', 'Uncontrolled pilot: HFO changes at 60 minutes; not evidence of segmental analgesia.', 'PubMed', '10.3389/fneur.2022.1052989'],
      ['Buonanno P. et al., 2024 – Potential Role of Focal Microvibration (Equistasi®) in the Management of Chronic Pain', '60 randomised patients; pain improvements from day 15, not evidence for MSD or immediate analgesia.', 'PubMed', '10.1007/s40122-023-00562-6'],
      ['Nolet P.S. et al., 2021 – Reliability and validity of manual palpation', 'Diagnostic limits and reproducibility of vertebral palpation.', 'PubMed', '10.1186/s12998-021-00384-3'],
      ['Italian Ministry of Health – Medical device reporting system (updated 22.07.2026)', 'Reference for vigilance.', 'salute.gov.it', ''],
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
      '<div class="btn-col"><a class="btn primary" href="#/pdf" data-pdf="docs/Equistasi_Protocollo_MSD_Modulazione_Segmentaria_Dolore.pdf" data-title="' + esc(t.pdfTitle) + '">📄 ' + esc(t.pdf) + '</a><a class="btn" href="#/pro/percorsi">‹ ' + esc(t.back) + '</a></div>';
  }

  /* ───────── MTP: testo del PDF «Protocollo MTP» Rev. 0.1 del 06.12.2026 (docs/Equistasi_Protocollo_MTP_Trigger_Point.pdf) ───────── */
  const MTP_PDF = 'docs/Equistasi_Protocollo_MTP_Trigger_Point.pdf';
  const MTP_IT = {"eyebrow": "Area professionisti · Protocollo", "title": "Equistasi® – Protocollo MTP", "lead": "Modulazione dei trigger point miofasciali. Materiale formativo per professionisti sanitari.", "rev": "MTP · Rev. 0.1 · 06.12.2026 · Bozza professionale · Da validare", "sections": [["1. Definizione clinica", [["p", "Il trigger point miofasciale (TrP) è una regione ipersensibile associata a una banda muscolare tesa. La pressione può evocare dolore locale o riferito."], ["p", "Un TrP attivo riproduce sintomi riconosciuti dal paziente; un TrP latente non riproduce necessariamente la sintomatologia spontanea. La definizione si basa su criteri clinici condivisi, non su un singolo test diagnostico."]]], ["2. Neurofisiologia del dolore miofasciale", [["p", "La sensibilizzazione delle afferenze nocicettive e le modificazioni del controllo neuromuscolare possono concorrere al dolore e alla limitazione funzionale."], ["p", "L’interazione tra input sensoriali non nocicettivi e circuiti di elaborazione del dolore offre un razionale generale per la modulazione somatosensoriale."]]], ["3. Razionale Equistasi®", [["p", "La microvibrazione meccanica focale autogenerata dal dispositivo fornisce uno stimolo vibrotattile. L’ipotesi MTP è che l’applicazione sulla proiezione cutanea del TrP possa influenzare l’elaborazione sensoriale associata al distretto miofasciale, favorendo la tolleranza al movimento."], ["warn", "Stato delle evidenze: l’effetto specifico sul TrP, la sua eventuale inattivazione e l’aumento della soglia dolorifica alla pressione non sono dimostrati dagli studi Equistasi qui citati. Il metodo MTP è una proposta da validare."]]], ["4. Come scegliere il punto", [["p", "Dalla valutazione palpatoria alla selezione della sede cutanea."], ["h4", "1. Identificare la componente miofasciale"], ["p", "Raccogliere anamnesi, sede e distribuzione dei sintomi; valutare il movimento e il dolore abituale. Escludere segni di allarme, patologie o condizioni che richiedono approfondimenti prima di procedere."], ["h4", "2. Individuare il muscolo"], ["p", "Considerare anatomia, origine, inserzione, innervazione e funzione del muscolo sospetto. Posizionare il paziente in modo confortevole e palpare delicatamente il ventre muscolare, quando accessibile e appropriato."], ["h4", "3. Ricercare il trigger point"], ["p", "Valutare la presenza di una banda tesa, di un punto ipersensibile e di una risposta dolorosa locale o riferita. Verificare se il dolore evocato è riconosciuto come abituale. Una zona dolente isolata non è sufficiente; la concordanza tra operatori è limitata."], ["h4", "4. Selezionare la sede di applicazione"], ["p", "Nel modello MTP, il punto candidato è la proiezione cutanea del TrP individuato, non necessariamente la sede in cui si manifesta il dolore riferito. Evitare di aggiungere dispositivi senza una motivazione funzionale. Numero, sedi e durata devono rispettare le istruzioni d’uso e i criteri del protocollo approvato."], ["note", "Principio: il punto di applicazione deriva dalla valutazione clinica individuale; non esiste una mappa universale valida per tutti i pazienti."]]], ["5. Applicazione e rivalutazione", [["p", "Sequenza formativa proposta, subordinata alla validazione clinica."], ["h4", "Prima della stimolazione"], ["p", "Consultare le istruzioni d’uso aggiornate, verificare appropriatezza, controindicazioni, integrità di cute e dispositivo, informare il paziente e ottenere il consenso. Registrare dolore NRS (0–10), movimento test e, se disponibile, soglia dolorifica alla pressione con algometro e procedura standardizzata."], ["h4", "Durante la seduta"], ["p", "Una volta approvata la procedura MTP, valutare l’applicazione locale sulla proiezione cutanea del TrP. Integrare, se appropriato, la riabilitazione manuale e la ripetizione controllata del gesto motorio, evitando forzature dolorose. Monitorare la risposta individuale."], ["h4", "Rivalutazione"], ["p", "Ripetere lo stesso test nelle medesime condizioni: NRS, mobilità, dolore evocato e funzionalità. Registrare anche risposte assenti o sfavorevoli e il tempo trascorso. Un cambiamento immediato non prova da solo un effetto causale del dispositivo."]]], ["6. Sicurezza e sospensione", [["p", "In caso di aumento significativo del dolore, irritazione, parestesie nuove o intolleranza, rimuovere i dispositivi e rivalutare."], ["warn", "Dolore severo persistente o nuovi deficit neurologici richiedono tempestiva valutazione medica."], ["p", "Documentare le sospette reazioni e seguire le procedure di dispositivo-vigilanza. Non presumere che ogni peggioramento sia sovrastimolazione o che si risolva in pochi minuti."], ["note", "Obiettivi da misurare, non risultati garantiti: sensibilità dolorosa locale, soglia alla pressione, tolleranza al movimento e recupero funzionale."]]], ["7. MTP, MSD e FPF", [["p", "Tre razionali complementari; la priorità dipende dalla valutazione clinica."], ["ul", ["MTP – componente miofasciale: identificazione clinica del TrP e ipotesi di modulazione sensoriale locale.", "MSD – dolore segmentario: correlazione neuroanatomica tra territorio periferico e livello di riferimento assiale, da validare.", "FPF – funzione motoria: analisi del gesto e dei distretti muscolari rilevanti, con rieducazione funzionale."]], ["warn", "Bozza professionale (Rev. 0.1): richiede verifica delle istruzioni d’uso integrali, approvazione clinica e regolatoria e validazione specifica MTP. Non utilizzare come prescrizione autonoma."], ["link", ["#/", "Apri la mappa dei trigger point ›"]]]]], "bibH": "Bibliografia essenziale", "bibA": "Pubblicazione", "bibB": "Contributo", "bib": [["Fernández-de-las-Peñas C., Dommerholt J., 2018 – International consensus on diagnostic criteria and clinical considerations of myofascial trigger points", "Consenso Delphi: criteri palpatori e dolore riferito.", "Pain Med. 2018;19:142–150", ""], ["Interrater agreement of manual palpation for identification of myofascial trigger points: a systematic review and meta-analysis, 2017", "Limiti di riproducibilità della palpazione.", "Revisione sistematica, 2017", ""], ["Melzack R., Wall P.D., 1965 – Pain mechanisms: a new theory", "Razionale generale di modulazione nocicettiva.", "Science. 1965;150:971–979", "10.1126/science.150.3699.971"], ["Cruciani A. et al., 2022 – Focal vibrations enhance somatosensory facilitation in healthy subjects", "Pilota non controllato su 10 sani: modificazioni HFO, non prova sui TrP.", "Front Neurol. 2022;13:1052989", "10.3389/fneur.2022.1052989"], ["Buonanno P. et al., 2024 – Potential role of focal microvibration (Equistasi®) in the management of chronic pain", "Pilota randomizzato, 60 pazienti; dolore di varia origine, senza esiti specifici sui TrP.", "Pain Ther. 2024;13:185–198", "10.1007/s40122-023-00562-6"]], "pdf": "Apri il documento in PDF", "pdfTitle": "Protocollo MTP", "back": "I tre percorsi", "videoH": "Video del protocollo"};
  const MTP_EN = {"eyebrow": "Professional area · Protocol", "title": "Equistasi® – MTP protocol", "lead": "Myofascial trigger point modulation. Training material for healthcare professionals.", "rev": "MTP · Rev. 0.1 · 06.12.2026 · Professional draft · To be validated", "sections": [["1. Clinical definition", [["p", "The myofascial trigger point (TrP) is a hypersensitive region associated with a taut muscle band. Pressure can evoke local or referred pain."], ["p", "An active TrP reproduces symptoms recognised by the patient; a latent TrP does not necessarily reproduce the spontaneous symptoms. The definition rests on shared clinical criteria, not on a single diagnostic test."]]], ["2. Neurophysiology of myofascial pain", [["p", "Sensitisation of nociceptive afferents and changes in neuromuscular control can contribute to pain and functional limitation."], ["p", "The interaction between non-nociceptive sensory input and pain-processing circuits offers a general rationale for somatosensory modulation."]]], ["3. Equistasi® rationale", [["p", "The focal mechanical microvibration self-generated by the device provides a vibrotactile stimulus. The MTP hypothesis is that application on the skin projection of the TrP may influence the sensory processing associated with the myofascial region, favouring tolerance to movement."], ["warn", "State of the evidence: the specific effect on the TrP, its possible inactivation and an increase in the pressure pain threshold are not demonstrated by the Equistasi studies cited here. The MTP method is a proposal to be validated."]]], ["4. How to choose the point", [["p", "From palpation to the selection of the skin site."], ["h4", "1. Identify the myofascial component"], ["p", "Collect history, site and distribution of the symptoms; assess movement and the usual pain. Rule out red flags, diseases or conditions that require further investigation before proceeding."], ["h4", "2. Identify the muscle"], ["p", "Consider anatomy, origin, insertion, innervation and function of the suspected muscle. Position the patient comfortably and gently palpate the muscle belly, when accessible and appropriate."], ["h4", "3. Search for the trigger point"], ["p", "Assess the presence of a taut band, a hypersensitive spot and a local or referred pain response. Check whether the evoked pain is recognised as the usual one. An isolated tender area is not sufficient; agreement between examiners is limited."], ["h4", "4. Select the application site"], ["p", "In the MTP model, the candidate point is the skin projection of the identified TrP, not necessarily the site where referred pain appears. Avoid adding devices without a functional reason. Number, sites and duration must comply with the instructions for use and the criteria of the approved protocol."], ["note", "Principle: the application point derives from the individual clinical assessment; there is no universal map valid for all patients."]]], ["5. Application and reassessment", [["p", "Proposed training sequence, subject to clinical validation."], ["h4", "Before stimulation"], ["p", "Consult the current instructions for use, check appropriateness, contraindications, integrity of skin and device, inform the patient and obtain consent. Record NRS pain (0–10), the test movement and, if available, the pressure pain threshold with an algometer and a standardised procedure."], ["h4", "During the session"], ["p", "Once the MTP procedure has been approved, consider local application on the skin projection of the TrP. Integrate, if appropriate, manual rehabilitation and controlled repetition of the movement, avoiding painful forcing. Monitor the individual response."], ["h4", "Reassessment"], ["p", "Repeat the same test under the same conditions: NRS, mobility, evoked pain and function. Also record absent or unfavourable responses and the time elapsed. An immediate change does not by itself prove a causal effect of the device."]]], ["6. Safety and suspension", [["p", "In case of a significant increase in pain, irritation, new paraesthesia or intolerance, remove the devices and reassess."], ["warn", "Persistent severe pain or new neurological deficits require prompt medical assessment."], ["p", "Document suspected reactions and follow the device vigilance procedures. Do not assume that every worsening is overstimulation or that it resolves within minutes."], ["note", "Goals to be measured, not guaranteed results: local pain sensitivity, pressure threshold, tolerance to movement and functional recovery."]]], ["7. MTP, MSD and FPF", [["p", "Three complementary rationales; priority depends on the clinical assessment."], ["ul", ["MTP – myofascial component: clinical identification of the TrP and hypothesis of local sensory modulation.", "MSD – segmental pain: neuroanatomical correlation between peripheral territory and axial reference level, to be validated.", "FPF – motor function: analysis of the movement and of the relevant muscle regions, with functional re-education."]], ["warn", "Professional draft (Rev. 0.1): requires verification of the full instructions for use, clinical and regulatory approval and specific MTP validation. Do not use as a stand-alone prescription."], ["link", ["#/", "Open the trigger point map ›"]]]]], "bibH": "Essential references", "bibA": "Publication", "bibB": "Contribution", "bib": [["Fernández-de-las-Peñas C., Dommerholt J., 2018 – International consensus on diagnostic criteria and clinical considerations of myofascial trigger points", "Delphi consensus: palpation criteria and referred pain.", "Pain Med. 2018;19:142–150", ""], ["Interrater agreement of manual palpation for identification of myofascial trigger points: a systematic review and meta-analysis, 2017", "Limits of reproducibility of palpation.", "Systematic review, 2017", ""], ["Melzack R., Wall P.D., 1965 – Pain mechanisms: a new theory", "General rationale for nociceptive modulation.", "Science. 1965;150:971–979", "10.1126/science.150.3699.971"], ["Cruciani A. et al., 2022 – Focal vibrations enhance somatosensory facilitation in healthy subjects", "Uncontrolled pilot on 10 healthy subjects: HFO changes, not evidence on TrPs.", "Front Neurol. 2022;13:1052989", "10.3389/fneur.2022.1052989"], ["Buonanno P. et al., 2024 – Potential role of focal microvibration (Equistasi®) in the management of chronic pain", "Randomised pilot, 60 patients; pain of various origin, no TrP-specific outcomes.", "Pain Ther. 2024;13:185–198", "10.1007/s40122-023-00562-6"]], "pdf": "Open the PDF document (in Italian)", "pdfTitle": "MTP protocol", "back": "The three pathways", "videoH": "Video of the protocol"};
  function renderMtp(app) {
    const t = en() ? MTP_EN : MTP_IT; const vc = window.EqProVideos && window.EqProVideos.card('pro-mtp');
    app.innerHTML = '<div class="detail-head"><div class="eyebrow">' + esc(t.eyebrow) + '</div><h1>' + esc(t.title) + '</h1>' +
      '<p class="small muted" style="margin:6px 0 0">' + esc(t.lead) + '</p><p class="rz-rev">' + esc(t.rev) + '</p></div>' +
      (vc ? '<div class="card rz"><h3>' + esc(t.videoH) + '</h3><div class="vgrid">' + vc + '</div></div>' : '') +
      t.sections.map(([h, bl]) => '<div class="card rz"><h3>' + esc(h) + '</h3>' + bl.map(block).join('') + '</div>').join('') +
      '<div class="card rz"><h3>' + esc(t.bibH) + '</h3><div class="pz-table-wrap"><table class="pz-table rz-bib"><thead><tr><th>' + esc(t.bibA) + '</th><th>' + esc(t.bibB) + '</th></tr></thead><tbody>' +
      t.bib.map(([a, b, src, doi]) => '<tr><th>' + esc(a) + '<br>' + (doi ? '<a class="small" href="https://doi.org/' + doi + '" target="_blank" rel="noopener">DOI: ' + doi + '</a>' : '<small class="muted">' + esc(src) + '</small>') + '</th><td>' + esc(b) + '</td></tr>').join('') + '</tbody></table></div></div>' +
      '<div class="btn-col"><a class="btn primary" href="#/pdf" data-pdf="' + MTP_PDF + '" data-title="' + esc(t.pdfTitle) + '">📄 ' + esc(t.pdf) + '</a><a class="btn" href="#/pro/percorsi">‹ ' + esc(t.back) + '</a></div>';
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
    q3: 'Dopo MSD o MTP: com’è il dolore?', up: 'Aumenta', upDo: 'Rimuovere subito tutti i dispositivi applicati, sospendere, monitorare. Non riprendere prima di una rivalutazione; se persiste o compaiono disturbi neurologici, valutazione medica.',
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
    q3: 'After MSD or MTP: how is the pain?', up: 'Increases', upDo: 'Immediately remove all the devices applied, suspend, monitor. Do not resume before reassessment; if it persists or neurological disturbances appear, medical assessment.',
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
