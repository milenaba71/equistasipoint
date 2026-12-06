/*
 * Mappa dei trigger point miofasciali e del dolore riferito.
 *
 * Fonte principale: Travell, Simons & Simons, "Myofascial Pain and Dysfunction:
 * The Trigger Point Manual", 2ª ed. (1999) e Donnelly et al., "Travell, Simons &
 * Simons' Myofascial Pain and Dysfunction", 3ª ed. (2019).
 *
 * Coordinate nello stesso sistema di js/body.js (viewBox 0 0 200 432.6, tavole 3D),
 * sempre sulla metà SINISTRA del disegno:
 *   - vista frontale: metà sinistra del disegno = lato DESTRO della persona
 *   - vista posteriore: metà sinistra del disegno = lato SINISTRO della persona
 * L’app specchia automaticamente in base al lato scelto dall’utente.
 *
 * x:     trigger point = punto in cui applicare il dispositivo Equistasi [x, y]
 * videos: nomi (campo "Description" della tabella Airtable "Videos") dei video
 *        tutorial da mostrare nella scheda; la numerazione finale ("Trapezius 2",
 *        "Erector Spinae (1)") e il prefisso "Musculus" vengono ignorati. In alternativa
 *        si può scrivere l’id del muscolo (es. gluteo_medio) nel campo "Muscles".
 * zones: dolore riferito. e = ellisse [cx, cy, rx, ry, rotazione°]
 *        p = 1 → zona principale (blu pieno), p = 0 → zona secondaria (blu puntinato)
 */

window.EQUISTASI = {
  // Testi di applicazione: da allineare sempre al foglietto illustrativo ufficiale.
  // Passi comuni + passi specifici per tipo di dispositivo (silicone / gel).
  types: { silicone: 'Silicone', gel: 'Gel' },
  steps: {
    start: [
      'Pulisci e asciuga bene la pelle nel punto indicato (niente creme, oli o sudore).',
      'Trova sul tuo corpo il punto corrispondente alla X: premendo con il polpastrello senti spesso un punto più dolente, a volte un piccolo "nodulo", che riproduce il tuo dolore.',
    ],
    silicone: [
      'Prendi l’applicatore adesivo (il cerotto) che trovi in omaggio nella confezione.',
      'Appoggia il dispositivo al centro della parte adesiva del cerotto e premi bene, in modo che resti attaccato.',
      'Applica il cerotto sulla pelle con il dispositivo a contatto con la pelle, centrato esattamente sulla X.',
    ],
    gel: [
      'Inserisci il dispositivo nell’apposita custodia usa e getta (usane una nuova a ogni applicazione).',
      'Prendi l’applicatore adesivo (il cerotto) che trovi in omaggio nella confezione e appoggia la custodia con il dispositivo al centro della parte adesiva.',
      'Applica il cerotto sulla pelle con il dispositivo a contatto con la pelle, centrato esattamente sulla X.',
    ],
    end: [
      'Tieni il dispositivo per un massimo di 2 ore, poi toglilo. Ripeti al pomeriggio (vedi "Quanto tempo tenerlo").',
    ],
  },
  schedule: {
    sessions: [
      { label: 'Mattina', time: '2 ore' },
      { label: 'Pomeriggio', time: '2 ore' },
    ],
    days: ['L', 'M', 'M', 'G', 'V', 'S', 'D'],
    onDays: 5, // 5 giorni di utilizzo, poi 2 di riposo
    summary: '2 ore al mattino e 2 ore al pomeriggio, per 5 giorni di seguito, poi 2 giorni di riposo.',
    removeEarly: 'Togli il dispositivo anche prima delle 2 ore se avverti qualsiasi fastidio: per esempio un aumento del dolore, nausea o un leggero mal di testa.',
    reassure: 'Non è niente di preoccupante: significa solo che per il tuo corpo l’utilizzo è stato più lungo del necessario. Dopo aver tolto il dispositivo il fastidio passa in pochi minuti.',
    persist: 'Se il fastidio non passa dopo aver tolto il dispositivo, rivolgiti al tuo medico o farmacista.',
  },
  find: 'La X indica la posizione tipica del trigger point. Ogni corpo è diverso: esplora con le dita un’area di circa 2–3 cm attorno alla X e scegli il punto più sensibile.',
  blue: 'La zona blu è dove senti il dolore, ma spesso il problema nasce altrove: per questo il dispositivo va sulla X, non sulla zona blu.',
};

window.AREAS = [
  { id: 'testa', name: 'Testa / cefalea', icon: '🧠' },
  { id: 'viso', name: 'Viso / mandibola', icon: '🦷' },
  { id: 'collo', name: 'Collo / cervicale', icon: '🦒' },
  { id: 'spalla', name: 'Spalla', icon: '💪' },
  { id: 'schiena_alta', name: 'Schiena alta / dorsale', icon: '🔙' },
  { id: 'torace', name: 'Petto / torace', icon: '🫁' },
  { id: 'addome', name: 'Addome / pancia', icon: '⭕' },
  { id: 'braccio_gomito', name: 'Braccio / gomito', icon: '🦾' },
  { id: 'polso_mano', name: 'Polso / mano', icon: '✋' },
  { id: 'lombare', name: 'Zona lombare', icon: '⬇️' },
  { id: 'anca_gluteo', name: 'Anca / gluteo', icon: '🍑' },
  { id: 'coscia', name: 'Coscia', icon: '🦵' },
  { id: 'ginocchio', name: 'Ginocchio', icon: '🦿' },
  { id: 'gamba', name: 'Gamba / polpaccio', icon: '🏃' },
  { id: 'piede', name: 'Caviglia / piede', icon: '🦶' },
];

/* Zone toccabili sulla mappa iniziale (metà sinistra del disegno). */
window.AREA_HITS = {
  front: [
    { a: 'torace', p: 'M64.9,83.2 L98.7,78.2 L97.9,121.2 L54.7,119.4 Z' },
    { a: 'collo', p: 'M88.0,59.0 L100.0,59.0 L100.0,76.5 L84.8,76.5 Z' },
    { a: 'testa', e: [99.9, 35.5, 18.8, 24.4, 0] },
    { a: 'viso', e: [89.5, 49, 6.5, 8, 0] },
    { a: 'addome', p: 'M60.0,123.0 L98.7,123.0 L98.7,189.0 L69.0,189.0 Z' },
    { a: 'spalla', e: [56, 89.6, 13, 9.6, 0] },
    { a: 'braccio_gomito', e: [48.9, 134.1, 11.9, 23.7, 12] },
    { a: 'polso_mano', e: [44.1, 219.4, 2.7, 24.6, 8] },
    { a: 'anca_gluteo', e: [75.4, 198.9, 13.5, 9.4, 0] },
    { a: 'coscia', e: [81.9, 246.5, 17, 33.6, 0] },
    { a: 'ginocchio', e: [82.3, 301, 13.6, 11.3, 0] },
    { a: 'gamba', e: [79.8, 343.5, 10.7, 28.3, 0] },
    { a: 'piede', e: [81.1, 394.2, 8.9, 10.2, 0] },
  ],
  back: [
    { a: 'schiena_alta', p: 'M65.8,84.8 L98.9,74.8 L98.7,158.0 L70.8,154.3 Z' },
    { a: 'lombare', p: 'M70.8,156.2 L98.7,158.0 L98.7,198.9 L67.6,191.1 Z' },
    { a: 'collo', p: 'M84.2,54.1 L99.9,54.1 L100.0,74.8 L85.2,74.8 Z' },
    { a: 'testa', e: [99.9, 33, 19.5, 22.1, 0] },
    { a: 'spalla', e: [56, 89.6, 13, 9.6, 0] },
    { a: 'braccio_gomito', e: [48.9, 134.1, 11.9, 23.7, 12] },
    { a: 'polso_mano', e: [44.1, 219.4, 2.7, 24.6, 8] },
    { a: 'anca_gluteo', e: [82.1, 213, 16.6, 20.1, 0] },
    { a: 'coscia', e: [81.8, 265.4, 18.2, 25.2, 0] },
    { a: 'ginocchio', e: [83.4, 303, 12, 9.2, 0] },
    { a: 'gamba', e: [80.7, 343.5, 10.7, 28.3, 0] },
    { a: 'piede', e: [81.1, 394.2, 8.1, 10.2, 0] },
  ],
};

window.MUSCLES = [
  /* ───────────── TESTA E COLLO ───────────── */
  {
    id: 'trapezio_sup',
    videos: ['Trapezius'],
    name: 'Trapezio superiore',
    latin: 'M. trapezius, pars descendens',
    hl: ['trapezio'],
    areas: { testa: 1, collo: 1, spalla: 0 },
    symptom: 'Cefalea alla tempia "a punto interrogativo", dolore laterale al collo e dietro l’orecchio.',
    causes: 'Spalle alzate per stress, uso prolungato di computer e smartphone, borse pesanti a tracolla.',
    tips: 'Abbassa le spalle durante la giornata, alterna il lato della borsa, regola l’altezza dello schermo.',
    views: {
      back: {
        x: [[83.5, 69.5]],
        zones: [
          { e: [91, 57, 6.5, 15.5, -8], p: 1 },
          { e: [86.5, 40.5, 6.5, 8.5, 0], p: 1 },
          { e: [84.5, 72, 8, 4.5, 0], p: 0 },
        ],
      },
      front: {
        x: [[79, 74]],
        zones: [
          { e: [85.5, 26, 5.5, 10.5, -8], p: 1 },
          { e: [88, 47.5, 4.5, 5.5, 0], p: 1 },
          { e: [87.5, 58, 3.5, 7, 8], p: 0 },
        ],
      },
    },
  },
  {
    id: 'elevatore_scapola',
    name: 'Elevatore della scapola',
    latin: 'M. levator scapulae',
    hl: ['elevatore_scapola'],
    areas: { collo: 1, spalla: 0, schiena_alta: 0 },
    symptom: 'Collo rigido ("torcicollo"), difficoltà a girare la testa, dolore all’angolo tra collo e spalla.',
    causes: 'Dormire in posizione scorretta, telefono tra orecchio e spalla, colpi di freddo.',
    tips: 'Usa un cuscino che sostenga il collo, evita di tenere il telefono con la spalla.',
    views: {
      back: {
        x: [[84.9, 71.2], [83, 85.6]],
        zones: [
          { e: [86.5, 76, 8, 9.5, -15], p: 1 },
          { e: [86, 103, 4.5, 15, 0], p: 0 },
          { e: [64, 88, 7.5, 5.5, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'scm',
    videos: ['Sternocleidomastoideus'],
    name: 'Sternocleidomastoideo',
    latin: 'M. sternocleidomastoideus',
    hl: ['scm'],
    areas: { testa: 1, collo: 0 },
    symptom: 'Cefalea frontale e attorno all’occhio, dolore all’orecchio, talvolta capogiri e senso di instabilità.',
    causes: 'Testa protesa in avanti, guardare in alto a lungo, respirazione alta, colpo di frusta.',
    tips: 'Trattare spesso entrambi i lati. Il muscolo si "pizzica" tra pollice e indice: non comprimere la parte anteriore del collo.',
    views: {
      front: {
        x: [[89.3, 61], [91.5, 68]],
        zones: [
          { e: [91.5, 36.5, 7.5, 6, 0], p: 1 },
          { e: [90, 46, 5, 5.5, 0], p: 1 },
          { e: [99.9, 20.5, 16, 5.5, 0], p: 0 },
          { e: [83.5, 38, 3.5, 7, 0], p: 0 },
          { e: [97.8, 76.5, 3.5, 4, 0], p: 0 },
        ],
      },
      back: {
        zones: [
          { e: [92.5, 41, 7.5, 6.5, 0], p: 0 },
          { e: [95, 15, 9.5, 5.5, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'splenio_testa',
    videos: ['Splenius Capitis'],
    name: 'Splenio della testa',
    latin: 'M. splenius capitis',
    hl: ['splenio'],
    areas: { testa: 1, collo: 0 },
    symptom: 'Dolore localizzato in cima alla testa (vertice), dallo stesso lato.',
    causes: 'Testa inclinata in avanti a lungo, lettura a letto, colpo di frusta.',
    tips: 'Fai pause frequenti se lavori a testa china.',
    views: {
      back: {
        x: [[90.2, 54]],
        zones: [
          { e: [94, 17, 11, 7.5, 0], p: 1 },
          { e: [90.5, 51, 3.2, 7.5, 0], p: 0 },
        ],
      },
      front: {
        zones: [
          { e: [94.5, 14, 10, 5, 0], p: 1 },
        ],
      },
    },
  },
  {
    id: 'suboccipitali',
    name: 'Muscoli suboccipitali',
    latin: 'Mm. suboccipitales',
    hl: ['suboccipitali'],
    areas: { testa: 1, collo: 0 },
    symptom: 'Cefalea "a fascia" che parte dalla nuca e arriva fino alla tempia e all’occhio.',
    causes: 'Postura con il mento in avanti, occhiali non adatti, lavoro al computer.',
    tips: 'Rientra leggermente il mento (doppio mento) più volte al giorno.',
    views: {
      back: {
        x: [[94.6, 49.1]],
        zones: [
          { e: [87.5, 35.5, 8.5, 13, 10], p: 1 },
        ],
      },
      front: {
        zones: [
          { e: [88, 32.5, 8.5, 4.5, -12], p: 1 },
        ],
      },
    },
  },
  {
    id: 'temporale',
    videos: ['Temporalis'],
    name: 'Temporale',
    latin: 'M. temporalis',
    hl: ['temporale'],
    areas: { testa: 1, viso: 0 },
    symptom: 'Cefalea alla tempia, dolore sopra il sopracciglio e ai denti superiori.',
    causes: 'Serrare o digrignare i denti (bruxismo), stress, masticare chewing-gum a lungo.',
    tips: 'Durante il giorno controlla che i denti non siano serrati: labbra chiuse, denti separati.',
    views: {
      front: {
        x: [[87, 30]],
        zones: [
          { e: [85.5, 23.5, 5.5, 10, -8], p: 1 },
          { e: [92, 32, 5.5, 2.6, 0], p: 0 },
          { e: [94.5, 49.5, 4.5, 2.4, 0], p: 0 },
        ],
      },
    },
  },

  {
    id: 'massetere',
    videos: ['Masseter'],
    name: 'Massetere',
    latin: 'M. masseter',
    hl: ['massetere'],
    areas: { viso: 1, testa: 0 },
    symptom: 'Dolore alla mandibola, alla guancia e ai denti (molari), a volte sopra il sopracciglio o all’orecchio con fischi; difficoltà ad aprire bene la bocca.',
    causes: 'Serrare o digrignare i denti (anche di notte), masticare a lungo chewing-gum o cibi duri, stress.',
    tips: 'Durante il giorno tieni le labbra chiuse e i denti separati. Se digrigni di notte parlane con il dentista.',
    warning: 'Un dolore alla mandibola che compare sotto sforzo, insieme a dolore al petto, affanno o sudorazione, può essere di origine cardiaca: chiama subito il 112.',
    views: {
      front: {
        x: [[88, 48], [88.5, 53.5]],
        zones: [
          { e: [89, 51, 4.2, 5.5, 0], p: 1 },
          { e: [92.5, 50.5, 3, 4, 0], p: 1 },
          { e: [90, 32.5, 5, 2.2, -8], p: 0 },
          { e: [84.5, 40, 2.2, 4, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'pterigoideo_laterale',
    videos: ['Pterygoideus Lateralis'],
    name: 'Pterigoideo laterale',
    latin: 'M. pterygoideus lateralis',
    hl: ['pterigoideo_laterale'],
    areas: { viso: 1 },
    symptom: 'Dolore profondo davanti all’orecchio, all’articolazione della mandibola (ATM) e allo zigomo, spesso con scrosci o click quando apri la bocca.',
    causes: 'Bruxismo, denti che non combaciano bene, masticare sempre dallo stesso lato, tenere la mandibola in avanti.',
    tips: 'Il muscolo è profondo: applica il dispositivo sulla X, appena davanti all’orecchio e sotto lo zigomo. Per qualche giorno preferisci cibi morbidi.',
    views: {
      front: {
        x: [[87.5, 43]],
        zones: [
          { e: [85.5, 41.5, 2.8, 3.5, 0], p: 1 },
          { e: [91, 44.5, 3.8, 3, 0], p: 1 },
        ],
      },
    },
  },
  {
    id: 'digastrico',
    name: 'Digastrico',
    latin: 'M. digastricus',
    hl: ['digastrico'],
    areas: { viso: 1, collo: 0 },
    symptom: 'Dolore sotto l’angolo della mandibola e dietro l’orecchio, alla gola o agli incisivi inferiori; sensazione di nodo in gola.',
    causes: 'Testa portata in avanti, respirare con la bocca, bruxismo, deglutizione scorretta.',
    tips: 'Tieni la testa allineata sopra le spalle e la lingua appoggiata al palato.',
    warning: 'Se senti un nodulo duro sotto la mandibola, hai febbre o difficoltà a deglutire, rivolgiti al medico.',
    views: {
      front: {
        x: [[86.5, 51.5], [95.5, 60]],
        zones: [
          { e: [85, 54.5, 2.6, 5.5, 0], p: 1 },
          { e: [97, 56.5, 3.2, 2.4, 0], p: 1 },
          { e: [95.5, 64.5, 3.5, 2.2, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'zigomatico',
    name: 'Zigomatico maggiore',
    latin: 'M. zygomaticus major',
    hl: ['zigomatico'],
    areas: { viso: 1, testa: 0 },
    symptom: 'Dolore che sale dalla guancia lungo il lato del naso fino al centro della fronte.',
    causes: 'Tensione dei muscoli del viso, stress, espressioni tenute a lungo (per esempio strizzare gli occhi davanti allo schermo).',
    tips: 'Rilassa il viso durante il giorno e fai pause regolari dallo schermo.',
    views: {
      front: {
        x: [[89.5, 47]],
        zones: [
          { e: [95, 44, 2.2, 6, -12], p: 1 },
          { e: [97.5, 32.5, 3, 4.5, 0], p: 1 },
          { e: [99, 23.5, 4.5, 4, 0], p: 0 },
        ],
      },
    },
  },

  {
    id: 'occipitofrontale',
    name: 'Occipitofrontale (frontale e occipitale)',
    latin: 'M. occipitofrontalis',
    hl: ['occipitofrontale'],
    areas: { testa: 1 },
    symptom: 'Dal ventre frontale: dolore alla fronte, sopra l’occhio. Dal ventre occipitale: dolore alla nuca che si irradia sopra la testa fino dietro l’occhio.',
    causes: 'Corrugare la fronte, stress, sforzare la vista, occhiali non adatti, dormire con la testa su un cuscino troppo duro.',
    tips: 'Rilassa la fronte durante il giorno e controlla la vista se sforzi gli occhi.',
    views: {
      front: {
        x: [[91, 27]],
        zones: [
          { e: [91, 26, 6.5, 5, 0], p: 1 },
          { e: [88.5, 39, 3, 2, 0], p: 0 },
        ],
      },
      back: {
        x: [[90.5, 37]],
        zones: [
          { e: [92, 31, 7.5, 6, 0], p: 1 },
          { e: [90, 37, 4.5, 3, 0], p: 1 },
        ],
      },
    },
  },
  {
    id: 'scaleni',
    name: 'Scaleni',
    latin: 'Mm. scaleni',
    hl: ['scaleni'],
    areas: { collo: 1, torace: 0, spalla: 0, braccio_gomito: 0, polso_mano: 0, schiena_alta: 0 },
    symptom: 'Dolore al petto, alla parte anteriore e posteriore del braccio, al lato del pollice e dell’indice e lungo il bordo interno della scapola; a volte formicolio alla mano.',
    causes: 'Respirare con il petto invece che con la pancia, tosse, trasportare pesi, dormire con la testa bassa, colpo di frusta.',
    tips: 'Respira lentamente con la pancia; tieni la testa alta sul cuscino. Punto vicino a nervi e vasi del collo: applica con delicatezza.',
    warning: 'Formicolii persistenti, perdita di forza o mano fredda e pallida vanno valutati dal medico.',
    views: {
      front: {
        x: [[89.5, 70]],
        zones: [
          { e: [79, 100, 9, 7, 0], p: 1 },
          { e: [53, 120, 4, 11, 8], p: 1 },
          { e: [45, 175, 3, 10, 10], p: 0 },
          { e: [37, 214, 3.5, 6, 0], p: 0 },
        ],
      },
      back: {
        zones: [
          { e: [84, 98, 3.5, 10, 0], p: 1 },
          { e: [53, 125, 4, 12, 8], p: 0 },
        ],
      },
    },
  },
  /* ───────────── SPALLA E SCHIENA ALTA ───────────── */
  {
    id: 'infraspinato',
    name: 'Infraspinato',
    latin: 'M. infraspinatus',
    hl: ['infraspinato'],
    areas: { spalla: 1, braccio_gomito: 0, polso_mano: 0, schiena_alta: 0 },
    symptom: 'Dolore profondo nella parte anteriore della spalla, difficoltà ad allacciare il reggiseno o a portare la mano dietro la schiena; disturba il sonno sul fianco.',
    causes: 'Sforzi ripetuti con il braccio in alto o all’indietro, sport con racchetta, nuoto.',
    tips: 'Dormi con un cuscino tra braccio e torace. Il punto si trova sulla scapola, spesso serve aiuto per l’applicazione.',
    views: {
      back: {
        x: [[76.3, 100], [82.8, 107.2]],
        zones: [
          { e: [88.3, 102.4, 3, 6.2, 0], p: 0 },
        ],
      },
      front: {
        zones: [
          { e: [57.2, 89.6, 9.2, 7.3, 0], p: 1 },
          { e: [49.7, 122.2, 5.6, 18.1, 12], p: 0 },
          { e: [40.5, 177.5, 5.5, 12.8, 10], p: 0 },
          { e: [34.5, 227.2, 4.4, 8, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'sovraspinato',
    name: 'Sovraspinato',
    latin: 'M. supraspinatus',
    hl: ['sovraspinato'],
    areas: { spalla: 1, braccio_gomito: 0 },
    symptom: 'Dolore sordo nella parte laterale della spalla, soprattutto alzando il braccio di lato; a volte fino al gomito.',
    causes: 'Portare pesi con il braccio teso, lavori sopra la testa, borse pesanti.',
    tips: 'Evita di sollevare pesi con il braccio lontano dal corpo.',
    views: {
      back: {
        x: [[68, 80.5]],
        zones: [
          { e: [50.4, 97.6, 6.4, 8.6, 0], p: 1 },
        ],
      },
      front: {
        zones: [
          { e: [48.9, 96.8, 5.8, 7.7, 0], p: 1 },
          { e: [40.6, 150.8, 5.3, 3.7, 0], p: 0 },
          { e: [37.8, 171.4, 5.9, 10.1, 10], p: 0 },
        ],
      },
    },
  },
  {
    id: 'romboidi',
    name: 'Romboidi',
    latin: 'Mm. rhomboidei',
    hl: ['romboidi'],
    areas: { schiena_alta: 1 },
    symptom: 'Dolore superficiale tra colonna e scapola, che non cambia molto con il movimento.',
    causes: 'Spalle chiuse in avanti, lavoro prolungato al computer o alla scrivania.',
    tips: 'Apri il torace: porta le scapole indietro e in basso più volte al giorno.',
    views: {
      back: {
        x: [[92.8, 96], [92.5, 108.8]],
        zones: [
          { e: [87.5, 104, 6.5, 16, 0], p: 1 },
          { e: [78, 88, 9, 4, -10], p: 0 },
        ],
      },
    },
  },
  {
    id: 'trapezio_medio_inf',
    videos: ['Trapezius'],
    name: 'Trapezio medio e inferiore',
    latin: 'M. trapezius, pars transversa et ascendens',
    hl: ['trapezio'],
    areas: { schiena_alta: 1, collo: 1, spalla: 0 },
    symptom: 'Dolore o bruciore tra colonna e scapola; dal trapezio inferiore il dolore può salire alla base del collo, sopra la scapola e alla spalla.',
    causes: 'Postura curva in avanti, braccia tese a lungo davanti a sé (computer, guida), zaini e borse pesanti.',
    tips: 'Fai delle pause per aprire il torace e portare le scapole indietro e in basso; regola sedia e schermo.',
    views: {
      back: {
        x: [[85, 100], [88, 128]],
        zones: [
          { e: [91, 104, 5, 11, 0], p: 1 },
          { e: [90.5, 62, 4.5, 10, -8], p: 1 },
          { e: [76, 82, 10, 4, -8], p: 1 },
          { e: [62, 86, 5, 4, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'iliocostale_toracico',
    name: 'Iliocostale del torace (paravertebrali dorsali)',
    latin: 'M. iliocostalis thoracis',
    hl: ['iliocostale', 'paravertebrali'],
    areas: { schiena_alta: 1, lombare: 1, torace: 0 },
    symptom: 'Dolore lungo la schiena accanto alla colonna, che può salire verso la scapola, scendere verso la zona lombare o andare in avanti verso il torace e l’addome.',
    causes: 'Stare a lungo seduti o piegati in avanti, sollevare pesi con la schiena curva, movimenti bruschi di torsione.',
    tips: 'Alterna spesso le posizioni, piega le ginocchia quando sollevi pesi e cammina un po’ ogni ora.',
    views: {
      back: {
        x: [[86, 118], [88, 150]],
        zones: [
          { e: [88, 106, 6, 14, 0], p: 1 },
          { e: [90, 166, 7, 12, 0], p: 1 },
          { e: [81, 138, 5, 10, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'dentato_post_sup',
    name: 'Dentato posteriore superiore',
    latin: 'M. serratus posterior superior',
    hl: ['dentato'],
    areas: { schiena_alta: 1, spalla: 1, braccio_gomito: 0, polso_mano: 0 },
    symptom: 'Dolore profondo sotto la parte alta della scapola, che può scendere sul retro della spalla e del braccio fino al gomito e al lato del mignolo.',
    causes: 'Respirazione affannosa o tosse prolungata, postura curva con le spalle in avanti, lavoro con le braccia sollevate.',
    tips: 'Respira lentamente con la pancia, porta spesso le spalle indietro e in basso. Il punto è sotto la scapola: sposta il braccio in avanti per raggiungerlo meglio.',
    views: {
      back: {
        x: [[89, 86]],
        zones: [
          { e: [79, 98, 9, 9, 0], p: 1 },
          { e: [47, 152, 3.5, 3.5, 0], p: 1 },
          { e: [56, 104, 5, 10, 8], p: 0 },
          { e: [51.5, 130, 4.5, 13, 8], p: 0 },
          { e: [43.5, 186, 3, 12, 8], p: 0 },
          { e: [43, 226, 2.4, 8, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'pettorale',
    videos: ['Pectoralis Major'],
    name: 'Grande pettorale',
    latin: 'M. pectoralis major',
    hl: ['pettorale'],
    areas: { torace: 1, spalla: 0, braccio_gomito: 0, polso_mano: 0 },
    symptom: 'Dolore al petto e alla parte anteriore della spalla, che può scendere lungo il lato interno del braccio fino alle ultime dita.',
    causes: 'Spalle chiuse in avanti, sollevamento pesi, lunghe ore alla guida o al computer.',
    tips: 'Stretching del petto contro lo stipite di una porta.',
    warning: 'Un dolore al petto, soprattutto se irradiato al braccio sinistro, alla mandibola o accompagnato da affanno, sudorazione o nausea, può essere di origine cardiaca: chiama subito il 112.',
    views: {
      front: {
        x: [[75.2, 98.4], [73.3, 109.6]],
        zones: [
          { e: [80.1, 100.8, 14.4, 12.5, 0], p: 1 },
          { e: [59.7, 92.8, 7.7, 7.3, 0], p: 1 },
          { e: [59.2, 130.1, 5.3, 18.6, 10], p: 0 },
          { e: [57.1, 152.3, 5.9, 4, 0], p: 0 },
          { e: [45.8, 192, 4, 12.8, 8], p: 0 },
          { e: [46.2, 231.7, 2.2, 9.4, 0], p: 0 },
        ],
      },
    },
  },

  {
    id: 'deltoide',
    name: 'Deltoide',
    latin: 'M. deltoideus',
    hl: ['deltoide'],
    areas: { spalla: 1, braccio_gomito: 0 },
    symptom: 'Dolore localizzato alla spalla, davanti, di lato o dietro, che aumenta alzando il braccio.',
    causes: 'Sollevare pesi con le braccia tese, movimenti ripetuti sopra la testa, sport di lancio, urti alla spalla.',
    tips: 'Evita di tenere a lungo le braccia sollevate; fai pause nei lavori sopra la testa.',
    views: {
      front: {
        x: [[53, 96]],
        zones: [
          { e: [53, 98, 5.5, 11, 8], p: 1 },
          { e: [48.5, 108, 2.5, 7, 0], p: 0 },
        ],
      },
      back: {
        x: [[60, 94]],
        zones: [
          { e: [58, 96, 7.5, 8, 0], p: 1 },
          { e: [49, 104, 3, 8, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'sottoscapolare',
    name: 'Sottoscapolare',
    latin: 'M. subscapularis',
    hl: ['sottoscapolare'],
    areas: { spalla: 1, braccio_gomito: 0, polso_mano: 0 },
    symptom: 'Dolore forte dietro la spalla, che può scendere lungo il retro del braccio fino a un “bracciale” di dolore al polso; difficoltà ad alzare il braccio e a portarlo indietro (spalla “congelata”).',
    causes: 'Movimenti ripetuti di rotazione interna (nuoto, lanci), sollevare pesi sopra la testa, tenere il braccio immobile a lungo.',
    tips: 'Il muscolo è sotto la scapola: applica il dispositivo nell’ascella, sul bordo esterno della scapola. Muovi la spalla con dolcezza ogni giorno.',
    views: {
      back: {
        x: [[65.5, 101]],
        zones: [
          { e: [56, 96, 7, 8, 0], p: 1 },
          { e: [73, 98, 7, 9, 0], p: 0 },
          { e: [52, 125, 4, 12, 8], p: 0 },
          { e: [44, 210, 4.5, 2.6, 0], p: 1 },
        ],
      },
    },
  },
  {
    id: 'piccolo_rotondo',
    name: 'Piccolo rotondo',
    latin: 'M. teres minor',
    hl: ['piccolo_rotondo'],
    areas: { spalla: 1 },
    symptom: 'Dolore profondo e ben localizzato dietro la spalla, nella parte posteriore del deltoide.',
    causes: 'Sollevare oggetti sopra la testa o dietro di sé, sport di lancio, guidare tenendo a lungo il volante in alto.',
    tips: 'Evita di dormire sul lato dolente; fai pause nei movimenti sopra la testa.',
    views: {
      back: {
        x: [[64, 96]],
        zones: [
          { e: [55, 97, 5, 5.5, 0], p: 1 },
        ],
      },
    },
  },
  {
    id: 'grande_rotondo',
    videos: ['Teres Major'],
    name: 'Grande rotondo',
    latin: 'M. teres major',
    hl: ['grande_rotondo'],
    areas: { spalla: 1, braccio_gomito: 0 },
    symptom: 'Dolore dietro la spalla e lungo il retro del braccio, a volte fino all’avambraccio; dolore alzando il braccio in alto.',
    causes: 'Remare, tirare o spingere pesi, guidare con le braccia tese, movimenti ripetuti sopra la testa.',
    tips: 'Allunga dolcemente il braccio sopra la testa; evita sforzi bruschi di trazione.',
    views: {
      back: {
        x: [[68, 107]],
        zones: [
          { e: [55, 97, 6, 6.5, 0], p: 1 },
          { e: [53, 125, 4, 11, 8], p: 0 },
          { e: [45, 178, 3, 9, 10], p: 0 },
        ],
      },
    },
  },
  {
    id: 'gran_dorsale',
    videos: ['Latissimus Dorsi'],
    name: 'Gran dorsale',
    latin: 'M. latissimus dorsi',
    hl: ['gran_dorsale'],
    areas: { schiena_alta: 1, spalla: 0, braccio_gomito: 0, polso_mano: 0 },
    symptom: 'Dolore sordo e costante sotto la punta della scapola, che può scendere lungo il retro del braccio fino al lato del mignolo.',
    causes: 'Tirare verso il basso o verso di sé (trazioni, remo, nuoto), sollevare pesi lontano dal corpo, lavorare con le braccia in avanti e in alto.',
    tips: 'Allunga il fianco sollevando il braccio sopra la testa e inclinandoti dal lato opposto.',
    views: {
      back: {
        x: [[66, 118]],
        zones: [
          { e: [76, 113, 8, 7, 0], p: 1 },
          { e: [53, 128, 4, 12, 8], p: 0 },
          { e: [47, 180, 3, 12, 10], p: 0 },
          { e: [45, 222, 2.8, 7, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'dentato_post_inf',
    name: 'Dentato posteriore inferiore',
    latin: 'M. serratus posterior inferior',
    hl: ['dentato_post_inf'],
    areas: { schiena_alta: 1, lombare: 0 },
    symptom: 'Dolore sordo e fastidioso sopra le ultime costole, nella parte bassa della schiena dorsale, che resta anche dopo altri trattamenti.',
    causes: 'Sollevare e ruotare il busto insieme, tosse prolungata, respirazione affannosa.',
    tips: 'Evita di sollevare pesi ruotando il busto; respira lentamente con la pancia.',
    views: {
      back: {
        x: [[85, 152]],
        zones: [
          { e: [85, 152, 10, 8, -15], p: 1 },
        ],
      },
    },
  },
  {
    id: 'dentato_anteriore',
    videos: ['Serratus Anterior'],
    name: 'Dentato anteriore',
    latin: 'M. serratus anterior',
    hl: ['dentato_anteriore'],
    areas: { torace: 1, schiena_alta: 0, braccio_gomito: 0 },
    symptom: 'Dolore sul fianco del torace all’altezza delle costole centrali e sotto la punta della scapola; “fitta al fianco” correndo, fastidio a respirare profondamente.',
    causes: 'Corsa, flessioni, sollevare pesi sopra la testa, tosse forte e prolungata.',
    tips: 'Respira lentamente e profondamente; riduci gli sforzi di spinta finché il dolore passa.',
    warning: 'Un dolore al torace con affanno, sudorazione o nausea può essere di origine cardiaca: chiama subito il 112.',
    views: {
      front: {
        x: [[67, 118]],
        zones: [
          { e: [68, 119, 5.5, 9, 0], p: 1 },
          { e: [58, 135, 3, 10, 8], p: 0 },
          { e: [46, 222, 2.6, 6, 0], p: 0 },
        ],
      },
      back: {
        zones: [
          { e: [74, 114, 5, 5, 0], p: 1 },
        ],
      },
    },
  },
  {
    id: 'piccolo_pettorale',
    name: 'Piccolo pettorale',
    latin: 'M. pectoralis minor',
    hl: ['piccolo_pettorale'],
    areas: { torace: 1, spalla: 1, braccio_gomito: 0, polso_mano: 0 },
    symptom: 'Dolore davanti alla spalla e sul petto, che può scendere lungo il lato interno del braccio fino alle ultime tre dita; spalle chiuse in avanti.',
    causes: 'Postura curva con spalle in avanti, zaino con spallacci stretti, respirazione con il petto, uso delle stampelle.',
    tips: 'Apri spesso il petto portando le spalle indietro; stretching contro lo stipite di una porta.',
    warning: 'Un dolore al petto, soprattutto se irradiato al braccio sinistro o con affanno, sudorazione o nausea, può essere di origine cardiaca: chiama subito il 112.',
    views: {
      front: {
        x: [[72, 94], [75.5, 106]],
        zones: [
          { e: [57, 95, 6, 8, 0], p: 1 },
          { e: [77, 100, 8, 9, 0], p: 1 },
          { e: [57, 130, 3, 12, 8], p: 0 },
          { e: [47, 185, 3, 12, 10], p: 0 },
          { e: [45, 228, 2.5, 7, 0], p: 0 },
        ],
      },
    },
  },
  /* ───────────── ADDOME ───────────── */
  {
    id: 'retto_addome',
    videos: ['Rectus Abdominis'],
    name: 'Retto dell’addome',
    latin: 'M. rectus abdominis',
    hl: ['retto_addome'],
    areas: { addome: 1, lombare: 0, schiena_alta: 0 },
    symptom: 'Dolore alla bocca dello stomaco con senso di pienezza o bruciore, crampi intorno all’ombelico; può dare una fascia di dolore orizzontale a metà schiena o in basso, nella zona lombare e sacrale.',
    causes: 'Addominali eseguiti in modo scorretto, postura curva, tosse prolungata, interventi chirurgici all’addome.',
    tips: 'Respira lentamente con la pancia; allunga dolcemente l’addome stando a pancia in giù appoggiato sugli avambracci.',
    warning: 'Un dolore addominale forte o improvviso, oppure con febbre, vomito, sangue nelle feci o pancia dura, va sempre valutato subito da un medico.',
    views: {
      front: {
        x: [[92, 132], [93, 186]],
        zones: [
          { e: [95.5, 125, 6.5, 4.5, 0], p: 1 },
          { e: [94, 169, 5.5, 4.5, 0], p: 0 },
          { e: [94, 193, 7, 4, 0], p: 0 },
        ],
      },
      back: {
        zones: [
          { e: [86, 148, 13.5, 3.8, 0], p: 1 },
          { e: [88, 196, 12, 3.8, 0], p: 1 },
        ],
      },
    },
  },
  {
    id: 'obliqui_addome',
    name: 'Obliquo esterno dell’addome',
    latin: 'M. obliquus externus abdominis',
    hl: ['obliqui_addome'],
    areas: { addome: 1, torace: 0 },
    symptom: 'Bruciore o dolore alla bocca dello stomaco, simile al mal di stomaco; dolore sul fianco e, dai punti più bassi, all’inguine.',
    causes: 'Torsioni del busto ripetute (golf, tennis, lavori domestici), tosse, postura curva.',
    tips: 'Evita torsioni brusche del busto e rinforza l’addome con esercizi dolci.',
    warning: 'Un bruciore di stomaco che non passa, o un dolore addominale forte o improvviso, va sempre valutato da un medico.',
    views: {
      front: {
        x: [[73, 136], [77, 174]],
        zones: [
          { e: [90, 128, 9, 6, 0], p: 1 },
          { e: [73.5, 152, 5, 12, 0], p: 1 },
          { e: [82, 200, 5, 3.5, 20], p: 0 },
        ],
      },
    },
  },

  /* ───────────── BRACCIO, GOMITO, MANO ───────────── */
  {
    id: 'estensori_radiali',
    videos: ['Extensor Carpi Radialis Longus'],
    name: 'Estensori radiali del carpo',
    latin: 'M. extensor carpi radialis longus et brevis',
    hl: ['estensori_radiali'],
    areas: { braccio_gomito: 1, polso_mano: 1 },
    symptom: 'Dolore alla parte esterna del gomito ("gomito del tennista") e sul dorso della mano verso il pollice; debolezza nella presa.',
    causes: 'Movimenti ripetuti del polso: mouse, attrezzi, sport con racchetta, giardinaggio.',
    tips: 'Afferra gli oggetti con il palmo verso l’alto quando possibile; fai pause nel lavoro manuale.',
    views: {
      back: {
        x: [[40.5, 159.9]],
        zones: [
          { e: [38.2, 151.5, 7.2, 4.7, 0], p: 1 },
          { e: [33.2, 221.7, 6.5, 9.4, 0], p: 1 },
          { e: [38.9, 177.5, 4.6, 9.1, 10], p: 0 },
        ],
      },
    },
  },
  {
    id: 'estensore_dita',
    videos: ['Extensores Digitorum'],
    name: 'Estensore comune delle dita',
    latin: 'M. extensor digitorum',
    hl: ['estensore_dita'],
    areas: { braccio_gomito: 0, polso_mano: 1 },
    symptom: 'Dolore lungo il dorso dell’avambraccio, del polso e delle dita; rigidità delle dita al mattino.',
    causes: 'Digitazione intensa, suonare strumenti, lavori manuali di precisione.',
    tips: 'Apri e chiudi la mano lentamente durante le pause.',
    views: {
      back: {
        x: [[43.5, 168]],
        zones: [
          { e: [44.5, 185.9, 4, 11.9, 10], p: 0 },
          { e: [37.5, 229.4, 2.2, 11, 0], p: 1 },
        ],
      },
    },
  },

  {
    id: 'bicipite',
    name: 'Bicipite brachiale',
    latin: 'M. biceps brachii',
    hl: ['bicipite'],
    areas: { braccio_gomito: 1, spalla: 1 },
    symptom: 'Dolore superficiale davanti alla spalla e nella piega del gomito; debolezza nel sollevare oggetti con il palmo in su.',
    causes: 'Sollevare pesi con il palmo in su, portare borse pesanti, avvitare, suonare strumenti a corda.',
    tips: 'Solleva gli oggetti tenendoli vicino al corpo e alternando le braccia.',
    views: {
      front: {
        x: [[52, 138]],
        zones: [
          { e: [55, 95, 5, 6.5, 0], p: 1 },
          { e: [52, 125, 4, 10, 8], p: 0 },
          { e: [49.5, 156, 4, 3, 0], p: 1 },
        ],
      },
    },
  },
  {
    id: 'tricipite',
    name: 'Tricipite brachiale',
    latin: 'M. triceps brachii',
    hl: ['tricipite'],
    areas: { braccio_gomito: 1, spalla: 0, polso_mano: 0 },
    symptom: 'Dolore dietro la spalla e lungo il retro del braccio, al gomito (“gomito del tennista” esterno o punta del gomito) e a volte fino alle ultime dita.',
    causes: 'Flessioni e piegamenti, tennis e golf, usare stampelle o bastone, appoggiarsi sui gomiti.',
    tips: 'Evita di appoggiarti a lungo sui gomiti; quando usi il bastone regolane bene l’altezza.',
    views: {
      back: {
        x: [[57, 118], [49, 135]],
        zones: [
          { e: [55, 98, 5, 5.5, 0], p: 1 },
          { e: [52, 128, 5, 14, 8], p: 0 },
          { e: [49, 156, 4, 4, 0], p: 1 },
          { e: [45, 180, 3, 10, 10], p: 0 },
          { e: [43, 228, 2.5, 6, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'brachiale',
    name: 'Brachiale',
    latin: 'M. brachialis',
    hl: ['brachiale'],
    areas: { braccio_gomito: 1, polso_mano: 1, spalla: 0 },
    symptom: 'Dolore alla base del pollice (sul dorso) e nella piega del gomito, a volte davanti alla spalla.',
    causes: 'Portare pesi a gomito piegato (borse della spesa, bambini in braccio), lavori di forza ripetuti, suonare la chitarra.',
    tips: 'Porta le borse a braccio disteso e alternando i lati.',
    views: {
      front: {
        x: [[50, 145]],
        zones: [
          { e: [32, 212, 3, 4, 0], p: 1 },
          { e: [49.5, 156, 4, 3, 0], p: 1 },
          { e: [55, 96, 4, 5, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'brachioradiale',
    videos: ['Brachioradialis'],
    name: 'Brachioradiale',
    latin: 'M. brachioradialis',
    hl: ['brachioradiale'],
    areas: { braccio_gomito: 1, polso_mano: 1 },
    symptom: 'Dolore al lato esterno del gomito e dell’avambraccio e sul dorso della mano, tra pollice e indice.',
    causes: 'Stringere con forza (attrezzi, racchetta, mouse), sollevare pesi con il pollice in su, giardinaggio.',
    tips: 'Impugna con il palmo rivolto in alto quando puoi; fai pause nei lavori manuali.',
    views: {
      front: {
        x: [[41, 158]],
        zones: [
          { e: [43.5, 151, 3, 4, 0], p: 1 },
          { e: [39, 175, 3, 10, 8], p: 0 },
          { e: [32.5, 214, 3, 4, 0], p: 1 },
        ],
      },
    },
  },
  {
    id: 'flessori_avambraccio',
    videos: ['Flexor Digitorum Superficialis', 'Flexor Carpi Ulnaris', 'Flexor Carpi Radialis'],
    name: 'Flessori del polso e delle dita',
    latin: 'Mm. flexores carpi et digitorum',
    hl: ['flessori_avambraccio'],
    areas: { polso_mano: 1, braccio_gomito: 0 },
    symptom: 'Dolore sul lato del palmo del polso e nel palmo, che può arrivare alle dita; difficoltà a impugnare forbici o attrezzi.',
    causes: 'Stringere a lungo attrezzi o il volante, lavori manuali di precisione, sport di presa (arrampicata, tennis, golf).',
    tips: 'Allenta la presa quando puoi e fai pause aprendo e chiudendo lentamente la mano.',
    warning: 'Formicolii notturni al pollice, indice e medio possono indicare un tunnel carpale: parlane con il medico.',
    views: {
      front: {
        x: [[45, 172], [51, 170]],
        zones: [
          { e: [42, 207, 6, 3, 0], p: 1 },
          { e: [39, 219, 6, 5, 0], p: 1 },
          { e: [39, 232, 6, 5, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'adduttore_pollice',
    name: 'Adduttore e opponente del pollice',
    latin: 'Mm. adductor et opponens pollicis',
    hl: ['adduttore_pollice'],
    areas: { polso_mano: 1 },
    symptom: 'Dolore alla base del pollice e sul lato del polso dalla parte del pollice; difficoltà a scrivere, abbottonare o pizzicare oggetti.',
    causes: 'Scrivere a lungo, usare lo smartphone con il pollice, cucire, lavori di giardinaggio e pinze.',
    tips: 'Alterna le mani al telefono e fai pause allargando il pollice.',
    views: {
      front: {
        x: [[32, 219]],
        zones: [
          { e: [31, 214, 3, 4.5, 0], p: 1 },
          { e: [34.5, 207, 3, 2.5, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'interossei_mano',
    name: 'Interossei della mano',
    latin: 'Mm. interossei manus',
    hl: ['interossei_mano'],
    areas: { polso_mano: 1 },
    symptom: 'Dolore lungo il lato di un dito fino alla punta, rigidità delle dita e piccoli noduli dolenti alle articolazioni.',
    causes: 'Stringere a lungo oggetti piccoli, cucire, scrivere al computer, suonare strumenti.',
    tips: 'Allarga e chiudi le dita durante le pause; usa impugnature più grandi.',
    views: {
      back: {
        x: [[31.5, 221]],
        zones: [
          { e: [33, 232, 1.8, 6, 0], p: 1 },
          { e: [32, 221, 3, 4, 0], p: 0 },
        ],
      },
    },
  },
  /* ───────────── ZONA LOMBARE E ANCA ───────────── */
  {
    id: 'quadrato_lombi',
    videos: ['Quadratus Lumborum'],
    name: 'Quadrato dei lombi',
    latin: 'M. quadratus lumborum',
    hl: ['quadrato_lombi'],
    areas: { lombare: 1, anca_gluteo: 1 },
    symptom: 'Mal di schiena basso, profondo, spesso da un lato; dolore al gluteo e al fianco, difficoltà a girarsi nel letto o ad alzarsi dalla sedia.',
    causes: 'Sollevare pesi ruotando il busto, gamba più corta, stare a lungo in piedi o seduti storti.',
    tips: 'Piega le ginocchia quando sollevi pesi, evita di sederti sul portafoglio.',
    views: {
      back: {
        x: [[85, 169], [83.5, 176]],
        zones: [
          { e: [93.5, 201, 6, 6.5, 0], p: 1 },
          { e: [84, 229, 11, 8, 0], p: 1 },
          { e: [68, 213, 6.5, 8, 0], p: 1 },
          { e: [79, 191.5, 13, 4, -5], p: 0 },
        ],
      },
      front: {
        zones: [
          { e: [76, 197, 9, 4.5, -20], p: 0 },
        ],
      },
    },
  },
  {
    id: 'paravertebrali',
    videos: ['Erector Spinae', 'Iliocostalis'],
    name: 'Muscoli paravertebrali lombari',
    latin: 'M. iliocostalis lumborum, M. longissimus',
    hl: ['erettori'],
    areas: { lombare: 1, anca_gluteo: 0 },
    symptom: 'Dolore alla parte bassa della schiena accanto alla colonna, che può scendere verso il gluteo.',
    causes: 'Postura seduta prolungata, sforzi improvvisi, sollevamento scorretto di pesi.',
    tips: 'Alzati ogni 30–45 minuti, cammina regolarmente.',
    views: {
      back: {
        x: [[91.8, 172.3], [92.4, 183.3]],
        zones: [
          { e: [92, 190, 8, 11, 0], p: 1 },
          { e: [87, 215, 11, 12, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'gluteo_medio',
    name: 'Gluteo medio',
    latin: 'M. gluteus medius',
    hl: ['gluteo_medio'],
    areas: { lombare: 1, anca_gluteo: 1, coscia: 0 },
    symptom: 'Dolore lungo la cresta iliaca, nella parte bassa della schiena e al gluteo; fastidio a dormire sul fianco o a camminare a lungo.',
    causes: 'Camminare o correre molto, stare in piedi su una gamba, dormire sul fianco.',
    tips: 'Dormendo sul fianco tieni un cuscino tra le ginocchia.',
    views: {
      back: {
        x: [[73, 186], [79, 183], [68, 191]],
        zones: [
          { e: [82, 191.5, 14, 4, -3], p: 1 },
          { e: [94, 201, 6, 7, 0], p: 1 },
          { e: [80, 211, 13, 9, 0], p: 0 },
          { e: [73, 231, 5.5, 12, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'gluteo_minimo',
    name: 'Gluteo minimo',
    latin: 'M. gluteus minimus',
    hl: ['gluteo_minimo'],
    areas: { anca_gluteo: 1, coscia: 1, gamba: 1 },
    symptom: 'Dolore che scende dal gluteo lungo il lato esterno o posteriore della gamba fino alla caviglia: imita la "sciatica".',
    causes: 'Zoppia, lunghe camminate, stare a lungo in piedi immobili, iniezioni intramuscolari nel gluteo.',
    tips: 'Se ci sono formicolii, perdita di forza o di sensibilità consulta il medico per escludere una vera sciatica.',
    views: {
      back: {
        x: [[75.4, 198.9]],
        zones: [
          { e: [74.3, 215.1, 8.8, 9.9, 0], p: 1 },
          { e: [76.2, 256, 6.2, 29.9, 2], p: 0 },
          { e: [77.3, 332.4, 4.1, 24.2, 2], p: 0 },
        ],
      },
      front: {
        x: [[67.5, 197]],
        zones: [
          { e: [65.3, 242.3, 4.9, 35.5, 2], p: 1 },
          { e: [71.3, 337.4, 3, 26.8, -4], p: 0 },
        ],
      },
    },
  },
  {
    id: 'piriforme',
    name: 'Piriforme',
    latin: 'M. piriformis',
    hl: ['piriforme'],
    areas: { anca_gluteo: 1, coscia: 0, lombare: 0 },
    symptom: 'Dolore profondo al gluteo e nella zona sacrale, peggiora da seduti, può scendere dietro la coscia.',
    causes: 'Stare seduti a lungo (soprattutto su superfici dure o con il portafoglio in tasca), corsa, guida.',
    tips: 'Siediti con il peso distribuito su entrambi i glutei; stretching incrociando la gamba.',
    views: {
      back: {
        x: [[84.5, 198.5], [77, 204.5]],
        zones: [
          { e: [95.1, 201.3, 5.5, 5.1, 0], p: 1 },
          { e: [81.8, 216.1, 14.4, 8.2, -8], p: 1 },
          { e: [79.2, 249.7, 6.2, 23.1, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'ileopsoas',
    videos: ['Iliopsoas'],
    name: 'Ileopsoas',
    latin: 'M. iliopsoas',
    hl: ['ileopsoas'],
    areas: { lombare: 1, anca_gluteo: 1, coscia: 0 },
    symptom: 'Mal di schiena verticale lungo la colonna lombare, che peggiora stando in piedi; dolore all’inguine e alla parte alta della coscia.',
    causes: 'Molte ore seduti, dormire in posizione fetale, addominali eseguiti a gambe tese.',
    tips: 'Punto delicato vicino a vasi e nervi dell’inguine: applica con delicatezza solo sul muscolo, lateralmente al battito dell’arteria.',
    views: {
      front: {
        x: [[81.8, 206.7]],
        zones: [
          { e: [81.6, 225.6, 7.2, 16.4, 0], p: 1 },
        ],
      },
      back: {
        zones: [
          { e: [95.5, 180.2, 4.5, 18.7, 0], p: 1 },
          { e: [90.1, 198.1, 7.9, 3.6, 0], p: 0 },
        ],
      },
    },
  },

  {
    id: 'grande_gluteo',
    videos: ['Gluteus Maximus'],
    name: 'Grande gluteo',
    latin: 'M. gluteus maximus',
    hl: ['grande_gluteo'],
    areas: { anca_gluteo: 1, lombare: 0 },
    symptom: 'Dolore al gluteo e intorno all’osso sacro e al coccige; fastidio stando seduti a lungo, salendo le scale o in salita.',
    causes: 'Stare seduti a lungo, salire scale o pendii, nuoto a rana, cadute sul sedere, dormire a pancia in giù con le gambe tese.',
    tips: 'Siediti su un cuscino morbido e alzati spesso; quando dormi su un fianco tieni un cuscino tra le ginocchia.',
    views: {
      back: {
        x: [[90, 200], [85, 226]],
        zones: [
          { e: [93, 200, 4.5, 9, 0], p: 1 },
          { e: [92, 225, 5, 5, 0], p: 1 },
          { e: [81, 229, 8, 5, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'pettineo',
    name: 'Pettineo',
    latin: 'M. pectineus',
    hl: ['pettineo'],
    areas: { anca_gluteo: 1, coscia: 0 },
    symptom: 'Dolore profondo all’inguine, appena sotto la piega, che aumenta aprendo e allargando le gambe.',
    causes: 'Inciampare o scivolare, sedersi a gambe incrociate, sport con cambi di direzione.',
    tips: 'Punto vicino ai vasi dell’inguine: applica con delicatezza solo sul muscolo, all’interno del battito dell’arteria.',
    views: {
      front: {
        x: [[88, 218]],
        zones: [
          { e: [87, 214, 5, 5, 0], p: 1 },
          { e: [86, 229, 3, 5, 0], p: 0 },
        ],
      },
    },
  },
  /* ───────────── COSCIA E GINOCCHIO ───────────── */
  {
    id: 'tensore_fascia_lata',
    name: 'Tensore della fascia lata',
    latin: 'M. tensor fasciae latae',
    hl: ['tensore_fascia_lata'],
    areas: { anca_gluteo: 1, coscia: 1 },
    symptom: 'Dolore all’anca e lungo il lato esterno della coscia, a volte fino al ginocchio; fastidio a stare a lungo seduti con le anche flesse.',
    causes: 'Corsa, ciclismo, camminate in salita, dormire sul fianco.',
    tips: 'Evita di stare seduti con le ginocchia più alte delle anche.',
    views: {
      front: {
        x: [[69.9, 200.5]],
        zones: [
          { e: [68, 199.7, 5.6, 5.1, 0], p: 1 },
          { e: [65.3, 242.3, 4.9, 42.9, 2], p: 1 },
        ],
      },
    },
  },
  {
    id: 'retto_femorale',
    videos: ['Rectus Femoris'],
    name: 'Retto femorale (quadricipite)',
    latin: 'M. rectus femoris',
    hl: ['retto_femorale'],
    areas: { ginocchio: 1, coscia: 0 },
    symptom: 'Dolore profondo davanti al ginocchio e sulla rotula, spesso di notte; difficoltà a scendere le scale.',
    causes: 'Salti, corsa, calcio, cadute sulle ginocchia, stare a lungo seduti.',
    tips: 'Allunga la parte anteriore della coscia portando il tallone verso il gluteo.',
    views: {
      front: {
        x: [[80.5, 214]],
        zones: [
          { e: [83, 300, 7.8, 9.1, 0], p: 1 },
          { e: [81.5, 280.1, 5.2, 10.9, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'vasto_mediale',
    name: 'Vasto mediale (quadricipite)',
    latin: 'M. vastus medialis',
    hl: ['vasto_mediale'],
    areas: { ginocchio: 1, coscia: 0 },
    symptom: 'Dolore nella parte interna e anteriore del ginocchio; a volte il ginocchio "cede" all’improvviso.',
    causes: 'Corsa, sci, inginocchiarsi a lungo, traumi al ginocchio.',
    tips: 'Evita di stare a lungo in ginocchio o accovacciato.',
    views: {
      front: {
        x: [[89.5, 265.4], [91.9, 283.2]],
        zones: [
          { e: [90.1, 296.9, 7.8, 9.5, 0], p: 1 },
          { e: [89.4, 271.7, 5.5, 13.7, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'ischiocrurali',
    videos: ['Biceps Femoris'],
    name: 'Ischiocrurali (muscoli posteriori della coscia)',
    latin: 'M. biceps femoris, semitendinosus, semimembranosus',
    hl: ['ischiocrurali'],
    areas: { coscia: 1, ginocchio: 1, anca_gluteo: 0 },
    symptom: 'Dolore dietro la coscia e dietro il ginocchio, peggiora stando seduti o camminando.',
    causes: 'Sedie che comprimono la parte posteriore della coscia, corsa, calcio.',
    tips: 'Usa sedie della giusta altezza: i piedi devono appoggiare bene a terra.',
    views: {
      back: {
        x: [[77.6, 265.4], [90, 268.6]],
        zones: [
          { e: [84.6, 303, 9.2, 7.9, 0], p: 1 },
          { e: [83, 278, 10.5, 16.4, 0], p: 0 },
          { e: [88, 238.2, 9.6, 4.2, 0], p: 0 },
          { e: [80.7, 319.2, 4.4, 6.6, 0], p: 0 },
        ],
      },
    },
  },

  {
    id: 'adduttori',
    name: 'Adduttori della coscia',
    latin: 'Mm. adductor longus, brevis et magnus',
    hl: ['adduttori'],
    areas: { coscia: 1, anca_gluteo: 1, ginocchio: 0 },
    symptom: 'Dolore all’inguine e lungo l’interno della coscia, che può scendere all’interno del ginocchio e della tibia; dolore aprendo le gambe.',
    causes: 'Calcio, sci, equitazione, scivolate, sedersi a lungo a gambe accavallate.',
    tips: 'Allunga dolcemente l’interno coscia; evita di accavallare le gambe a lungo.',
    views: {
      front: {
        x: [[89, 232]],
        zones: [
          { e: [88, 212, 5, 4, 0], p: 1 },
          { e: [91, 255, 3.5, 15, 0], p: 1 },
          { e: [89.5, 300, 3.5, 5, 0], p: 0 },
          { e: [86, 335, 2.5, 10, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'sartorio',
    videos: ['Sartorius'],
    name: 'Sartorio',
    latin: 'M. sartorius',
    hl: ['sartorio'],
    areas: { coscia: 1, ginocchio: 1 },
    symptom: 'Dolore superficiale, a volte pungente o con formicolio, lungo la coscia in diagonale dall’anca all’interno del ginocchio.',
    causes: 'Stare seduti a gambe incrociate, corsa, cadute, gambe a “X”.',
    tips: 'Evita di sederti a lungo a gambe incrociate.',
    views: {
      front: {
        x: [[77, 212], [88, 262]],
        zones: [
          { e: [83, 240, 3, 16, -18], p: 0 },
          { e: [88.5, 296, 3.5, 8, 0], p: 1 },
        ],
      },
    },
  },
  {
    id: 'vasto_laterale',
    videos: ['Vastus Lateralis'],
    name: 'Vasto laterale',
    latin: 'M. vastus lateralis',
    hl: ['vasto_laterale'],
    areas: { coscia: 1, ginocchio: 1, anca_gluteo: 0 },
    symptom: 'Dolore lungo il lato esterno della coscia e del ginocchio, a volte con ginocchio “bloccato” o rotula rigida; fastidio dormendo sul fianco.',
    causes: 'Corsa, scendere scale e pendii, sci, colpi sul lato della coscia.',
    tips: 'Quando dormi sul fianco metti un cuscino tra le ginocchia; massaggia dolcemente il lato della coscia.',
    views: {
      front: {
        x: [[69, 262], [71, 288]],
        zones: [
          { e: [68, 270, 4.5, 22, 0], p: 1 },
          { e: [73, 302, 4, 5, 0], p: 1 },
          { e: [65.5, 240, 3, 6, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'popliteo',
    name: 'Popliteo',
    latin: 'M. popliteus',
    hl: ['popliteo'],
    areas: { ginocchio: 1 },
    symptom: 'Dolore dietro il ginocchio, soprattutto accovacciandosi, correndo o scendendo le scale e le discese.',
    causes: 'Corsa in discesa, sport con cambi di direzione, distorsioni del ginocchio.',
    tips: 'Riduci le discese finché il dolore non passa; evita di stare a lungo accovacciato.',
    views: {
      back: {
        x: [[80, 315]],
        zones: [
          { e: [80, 306, 6, 5, 0], p: 1 },
        ],
      },
    },
  },
  /* ───────────── GAMBA E PIEDE ───────────── */
  {
    id: 'gastrocnemio',
    videos: ['Gastrocnemius'],
    name: 'Gastrocnemio (polpaccio)',
    latin: 'M. gastrocnemius',
    hl: ['gastrocnemio'],
    areas: { gamba: 1, ginocchio: 0, piede: 1 },
    symptom: 'Crampi notturni al polpaccio, dolore al polpaccio e sull’arco interno del piede, a volte dietro il ginocchio.',
    causes: 'Camminate in salita, tacchi alti, corsa, stare a lungo con le gambe accavallate.',
    tips: 'Bevi a sufficienza e allunga il polpaccio prima di dormire.',
    warning: 'Polpaccio gonfio, caldo, arrossato e dolente (soprattutto dopo viaggi lunghi o immobilità) può indicare una trombosi: rivolgiti subito al medico e non applicare nulla.',
    views: {
      sole: {
        zones: [
          { e: [64, 110, 4, 12, 0], p: 1 },
        ],
      },
      back: {
        x: [[85.7, 323.3], [76.7, 325.3]],
        zones: [
          { e: [84.4, 306.1, 7.5, 5.3, 0], p: 0 },
          { e: [81.9, 339.4, 7, 15.8, 0], p: 1 },
          { e: [81.1, 397.8, 4.2, 4.4, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'soleo',
    name: 'Soleo',
    latin: 'M. soleus',
    hl: ['soleo'],
    areas: { piede: 1, gamba: 0 },
    symptom: 'Dolore al tallone (spesso confuso con la fascite plantare) e al tendine d’Achille, peggiora salendo le scale.',
    causes: 'Corsa, camminate in salita o su terreni morbidi (sabbia), scarpe con tacco.',
    tips: 'Allunga il polpaccio a ginocchio piegato; scegli scarpe con un buon supporto del tallone.',
    views: {
      sole: {
        zones: [
          { e: [52, 151, 8, 8, 0], p: 1 },
        ],
      },
      back: {
        x: [[77, 358], [73, 348], [74, 324]],
        zones: [
          { e: [76, 327, 4.5, 7, 0], p: 0 },
          { e: [80.5, 399.1, 4.8, 4.4, 0], p: 1 },
          { e: [80.7, 386, 3, 6.4, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'tibiale_anteriore',
    videos: ['Tibialis Anterior'],
    name: 'Tibiale anteriore',
    latin: 'M. tibialis anterior',
    hl: ['tibiale_anteriore'],
    areas: { gamba: 0, piede: 1 },
    symptom: 'Dolore davanti alla caviglia e sull’alluce; il piede "inciampa" o batte a terra camminando.',
    causes: 'Camminate in discesa, corsa su superfici dure, scarpe troppo strette.',
    tips: 'Allaccia le scarpe senza stringere troppo sul collo del piede.',
    views: {
      front: {
        x: [[77.5, 330.3]],
        zones: [
          { e: [82.1, 389.2, 4.9, 3.4, 0], p: 1 },
          { e: [85.2, 401.5, 2.9, 2.2, 0], p: 1 },
          { e: [77.7, 353.6, 2.3, 17, -3], p: 0 },
        ],
      },
    },
  },
  {
    id: 'peronei',
    videos: ['Peroneus Longus'],
    name: 'Peronei',
    latin: 'M. fibularis longus et brevis',
    hl: ['peronei'],
    areas: { piede: 1, gamba: 0 },
    symptom: 'Dolore alla caviglia esterna (malleolo) e al lato esterno del piede; caviglie "deboli" che si storcono facilmente.',
    causes: 'Distorsioni della caviglia, piedi piatti, gambe accavallate, tacchi alti.',
    tips: 'Esercizi di equilibrio su una gamba aiutano a rinforzare la caviglia.',
    views: {
      front: {
        x: [[72.4, 329.3]],
        zones: [
          { e: [73.7, 391.1, 3.8, 3.7, 0], p: 1 },
          { e: [74.6, 399.1, 3.1, 2.6, 0], p: 0 },
          { e: [72.8, 359.7, 2.2, 17, -6], p: 0 },
        ],
      },
    },
  },
  {
    id: 'estensore_lungo_dita',
    name: 'Estensore lungo delle dita',
    latin: 'M. extensor digitorum longus',
    hl: ['estensore_lungo_dita'],
    areas: { piede: 1, gamba: 0 },
    symptom: 'Dolore sul dorso del piede che arriva alle dita centrali; crampi notturni alla parte anteriore della gamba.',
    causes: 'Camminare a lungo in salita o su terreni irregolari, scarpe strette, guidare a lungo con il piede sul pedale.',
    tips: 'Scegli scarpe comode e non strette sulle dita; muovi spesso le caviglie.',
    views: {
      front: {
        x: [[71.5, 332]],
        zones: [
          { e: [77, 396, 4.5, 5, 0], p: 1 },
          { e: [77, 406, 4, 3, 0], p: 1 },
          { e: [74, 380, 3, 4, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'tibiale_posteriore',
    videos: ['Tibialis Posterior'],
    name: 'Tibiale posteriore',
    latin: 'M. tibialis posterior',
    hl: ['tibiale_posteriore'],
    areas: { piede: 1, gamba: 1 },
    symptom: 'Dolore al tendine d’Achille e sotto la pianta del piede, soprattutto camminando o correndo su terreni irregolari.',
    causes: 'Piede piatto o pronato, corsa su terreni irregolari, scarpe consumate.',
    tips: 'Il muscolo è profondo: applica il dispositivo sulla X, al centro del polpaccio. Usa scarpe che sostengano bene l’arco del piede.',
    views: {
      sole: {
        zones: [
          { e: [50, 112, 12, 30, -10], p: 0 },
          { e: [52, 151, 7, 7, 0], p: 0 },
        ],
      },
      back: {
        x: [[79, 336]],
        zones: [
          { e: [80, 371, 2.8, 11, 0], p: 1 },
          { e: [79, 342, 4, 10, 0], p: 0 },
          { e: [80, 398, 4, 4, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'flessore_lungo_dita',
    name: 'Flessore lungo delle dita',
    latin: 'M. flexor digitorum longus',
    hl: ['flessore_lungo_dita'],
    areas: { piede: 1, gamba: 0 },
    symptom: 'Dolore sotto la pianta, nella parte anteriore del piede e sotto le dita; a volte all’interno della caviglia e del polpaccio.',
    causes: 'Camminare su sabbia o terreni irregolari, scarpe rigide o strette, piede piatto.',
    tips: 'Fai rotolare una pallina sotto la pianta del piede e scegli scarpe flessibili.',
    views: {
      sole: {
        zones: [
          { e: [44, 78, 10, 5, -20], p: 1 },
          { e: [42, 60, 9, 6, -20], p: 0 },
        ],
      },
      back: {
        x: [[82, 346]],
        zones: [
          { e: [86, 386, 3, 5, 0], p: 0 },
          { e: [83, 352, 3, 8, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'estensore_breve_dita',
    name: 'Muscoli dorsali del piede (estensori brevi)',
    latin: 'Mm. extensor digitorum et hallucis brevis',
    hl: ['estensore_breve_dita'],
    areas: { piede: 1 },
    symptom: 'Dolore sul dorso del piede, nella parte centrale, che peggiora camminando.',
    causes: 'Scarpe strette o lacci troppo stretti, camminare a lungo, piede rigido.',
    tips: 'Allenta i lacci e scegli scarpe comode con punta larga.',
    views: {
      front: {
        x: [[79, 396]],
        zones: [
          { e: [79, 396, 4.5, 3.5, 0], p: 1 },
        ],
      },
    },
  },
  {
    id: 'abduttore_alluce',
    name: 'Abduttore dell’alluce',
    latin: 'M. abductor hallucis',
    hl: ['abduttore_alluce'],
    areas: { piede: 1 },
    symptom: 'Dolore all’interno del tallone e lungo l’arco interno del piede, soprattutto camminando.',
    causes: 'Scarpe strette o rigide, piede piatto o pronato, camminare a lungo su superfici dure.',
    tips: 'Scegli scarpe comode con un buon sostegno dell’arco; fai rotolare una pallina sotto l’arco del piede.',
    views: {
      sole: {
        x: [[65, 125]],
        zones: [
          { e: [62, 145, 5, 6, 0], p: 1 },
          { e: [66, 115, 3.5, 10, 0], p: 0 },
        ],
      },
    },
  },
  {
    id: 'flessore_breve_dita',
    name: 'Flessore breve delle dita',
    latin: 'M. flexor digitorum brevis',
    hl: ['flessore_breve_dita'],
    areas: { piede: 1 },
    symptom: 'Dolore sotto la pianta, all’altezza delle teste dei metatarsi (avampiede), che peggiora camminando a lungo.',
    causes: 'Scarpe con suola rigida o sottile, camminare scalzi su superfici dure, piede cavo.',
    tips: 'Usa scarpe con suola morbida e ammortizzata; massaggia la pianta con una pallina.',
    views: {
      sole: {
        x: [[50, 118]],
        zones: [
          { e: [43, 80, 9, 4.5, -20], p: 1 },
          { e: [50, 118, 5, 9, -10], p: 0 },
        ],
      },
    },
  },
  {
    id: 'quadrato_plantare',
    name: 'Quadrato della pianta',
    latin: 'M. quadratus plantae',
    hl: ['quadrato_plantare'],
    areas: { piede: 1 },
    symptom: 'Dolore sotto il tallone, forte ai primi passi del mattino; spesso scambiato per fascite plantare o sperone calcaneare.',
    causes: 'Stare in piedi a lungo, scarpe senza ammortizzazione, sovrappeso, corsa.',
    tips: 'Il muscolo è profondo: applica il dispositivo sulla X, davanti al tallone. Prima di alzarti dal letto muovi le caviglie e allunga la pianta.',
    views: {
      sole: {
        x: [[53, 124]],
        zones: [
          { e: [53, 150, 7.5, 7, 0], p: 1 },
        ],
      },
    },
  },
  {
    id: 'abduttore_mignolo_piede',
    name: 'Abduttore del mignolo del piede',
    latin: 'M. abductor digiti minimi pedis',
    hl: ['abduttore_mignolo_piede'],
    areas: { piede: 1 },
    symptom: 'Dolore sotto il lato esterno della pianta, vicino alla base del mignolo.',
    causes: 'Scarpe strette in punta, camminare sul bordo esterno del piede, distorsioni della caviglia.',
    tips: 'Scegli scarpe larghe in punta e controlla l’usura della suola.',
    views: {
      sole: {
        x: [[40, 123]],
        zones: [
          { e: [30, 85, 3.5, 5, 0], p: 1 },
          { e: [37, 112, 3, 9, -20], p: 0 },
        ],
      },
    },
  },
  {
    id: 'muscoli_alluce',
    name: 'Flessore breve e adduttore dell’alluce',
    latin: 'Mm. flexor hallucis brevis et adductor hallucis',
    hl: ['muscoli_alluce'],
    areas: { piede: 1 },
    symptom: 'Dolore sotto la base dell’alluce e sotto l’avampiede, a volte con sensazione di gonfiore o intorpidimento.',
    causes: 'Tacchi alti, scarpe strette in punta, alluce valgo, camminare a lungo.',
    tips: 'Evita tacchi e scarpe strette; muovi spesso le dita dei piedi.',
    views: {
      sole: {
        x: [[60, 92], [47, 84]],
        zones: [
          { e: [60, 68, 4, 7, 0], p: 1 },
          { e: [46, 80, 9, 4, -20], p: 0 },
        ],
      },
    },
  },
];

window.RED_FLAGS = [
  'Dolore dopo una caduta o un trauma importante',
  'Febbre, perdita di peso non spiegata o dolore che non passa a riposo / di notte',
  'Formicolii, perdita di forza o di sensibilità a braccia o gambe',
  'Disturbi nel controllo di vescica o intestino',
  'Dolore al petto con affanno, sudorazione o nausea (chiama il 112)',
  'Gamba gonfia, calda e arrossata',
  'Cefalea improvvisa e violentissima, o con disturbi della vista o della parola',
];

/* ───────────── PROFILI UTENTE ─────────────
 * tags: valori del campo "Profili app" (Airtable, tabelle Videos e PDF_files)
 * che il profilo può vedere. */
window.PROFILES = {
  dolore: {
    label: 'Ho dolore',
    title: 'Dolore muscolare o articolare',
    desc: 'Mal di schiena, cervicale, spalla, ginocchio, cefalea…',
    icon: '🎯',
    tags: ['Tutti', 'Dolore'],
  },
  neuro: {
    label: 'Patologia neurologica',
    title: 'Patologia neurologica',
    desc: 'Parkinson, sclerosi multipla, atassia e altre patologie',
    icon: '🧠',
    tags: ['Tutti', 'Neurologico (tutti)'],
  },
  sport: {
    label: 'Sport e performance',
    title: 'Sport e performance',
    desc: 'Equilibrio, recupero e prestazione sportiva',
    icon: '🏃',
    tags: ['Tutti', 'Sport'],
  },
};
window.PATOLOGIE = {
  parkinson: { label: 'Parkinson', tag: 'Parkinson' },
  sm: { label: 'Sclerosi multipla', tag: 'Sclerosi multipla' },
  atassia: { label: 'Atassia', tag: 'Atassia' },
  altro: { label: 'Altra patologia neurologica', tag: null },
};
window.ETA = ['Meno di 30', '30-49', '50-64', '65-74', '75 e oltre'];

/* ───────────── PRIVACY ─────────────
 * Testo sintetico da far verificare al consulente privacy / DPO.
 * Le parti tra [parentesi quadre] vanno completate.
 * Il link all’informativa completa si imposta in js/config.js → privacyUrl. */
window.PRIVACY = {
  version: '2026-11',
  titolare: '[Ragione sociale, sede legale e P. IVA del Titolare del trattamento]',
  contatto: '[email per la privacy / DPO]',
  sections: [
    ['Quali dati trattiamo',
      'Il numero di serie del dispositivo, per verificare che sia un prodotto Equistasi originale. ' +
      'Il profilo d’uso che scegli (dolore, patologia neurologica, sport) e l’eventuale patologia indicata: sono dati relativi alla salute. ' +
      'La fascia d’età, se decidi di indicarla. Non ti chiediamo nome, email o numero di telefono. ' +
      'Le zone di dolore e i muscoli che consulti nella mappa restano sul tuo telefono e non vengono inviati.'],
    ['Perché li trattiamo',
      'a) Verificare il numero di serie e darti accesso all’app. ' +
      'b) Mostrarti i protocolli e i video adatti al tuo profilo: questa scelta resta salvata sul tuo telefono. ' +
      'c) Solo se ci dai il consenso: registrare il tuo profilo, la patologia e la fascia d’età insieme al numero di serie, per statistiche che ci aiutano a migliorare prodotti, protocolli e servizi.'],
    ['Su quale base',
      'Per a) e b): l’esecuzione del servizio che ci chiedi (art. 6.1.b GDPR). ' +
      'Per c): il tuo consenso esplicito (art. 6.1.a e art. 9.2.a GDPR). Il consenso è facoltativo e puoi revocarlo in qualsiasi momento: se non lo dai, puoi usare l’app senza alcuna limitazione.'],
    ['Dove sono conservati',
      'I dati condivisi sono registrati sui sistemi del Titolare tramite fornitori tecnici nominati responsabili del trattamento: Make.com (elaborazione), Airtable (archiviazione) e Bunny.net (video). ' +
      'Alcuni fornitori possono trattare dati fuori dall’Unione Europea con le garanzie previste dal GDPR (es. clausole contrattuali standard).'],
    ['Per quanto tempo',
      '[Indicare il periodo di conservazione, es. 24 mesi dall’ultimo utilizzo dell’app] oppure fino alla revoca del consenso.'],
    ['I tuoi diritti',
      'Puoi chiedere in ogni momento accesso, rettifica, cancellazione, limitazione, portabilità dei dati e opporti al trattamento, oltre a revocare il consenso. ' +
      'Hai anche il diritto di proporre reclamo al Garante per la protezione dei dati personali (www.garanteprivacy.it).'],
    ['Statistiche anonime di utilizzo',
      'Una volta al giorno, quando apri l’app, inviamo un codice casuale creato dall’app (non legato al tuo nome né al numero di serie), il tipo di dispositivo e il sistema (iPhone, Android o sito). ' +
      'Ci serve solo per sapere quante persone usano l’app ogni settimana e con quali dispositivi (legittimo interesse, art. 6.1.f GDPR). I dati sono registrati su Supabase e cancellati dopo 13 mesi.'],
    ['Dati sul tuo telefono',
      'L’app salva sul telefono il numero di serie, il profilo scelto e le tue preferenze, per non chiederteli ogni volta. Puoi cancellarli quando vuoi dalla pagina Privacy dell’app.'],
  ],
};

/* ───────────── PROTOCOLI CON TAVOLA ILLUSTRATA (nell’app) ─────────────
 * profiles: profili che lo vedono ('dolore', 'neuro', 'sport'). */
window.APP_PROTOCOLS = [
  {
    id: 'propriocezione',
    title: 'Propriocezione e controllo motorio',
    subtitle: 'C7 e soleo bilaterale',
    img: 'img/protocollo-propriocezione.jpg',
    thumb: 'img/protocollo-propriocezione-thumb.jpg',
    intro: 'Punti di applicazione per aumentare la propriocezione e migliorare il controllo motorio. Si usano 3 dispositivi Equistasi.',
    points: [
      ['C7', 'Alla base del collo, sulla vertebra più sporgente che senti al centro quando pieghi la testa in avanti.'],
      ['Soleo destro e sinistro', 'Sulla parte bassa del polpaccio di entrambe le gambe, sopra il tendine d’Achille, al centro della zona evidenziata.'],
    ],
    profiles: ['sport', 'neuro'],
  },  {
    id: 'parkinson',
    title: 'Parkinson: equilibrio, postura e cammino',
    subtitle: 'C7 e soleo bilaterale · programma di 8 settimane',
    img: 'img/protocollo-propriocezione.jpg',
    thumb: 'img/protocollo-propriocezione-thumb.jpg',
    intro: 'Si usano 3 dispositivi Equistasi contemporaneamente: uno su C7 e uno su ciascun soleo. Il percorso, guidato dal fisioterapista, punta al controllo posturale, all’equilibrio e alla qualità del cammino.',
    points: [
      ['C7', 'Alla base del collo, sulla vertebra più sporgente che senti al centro quando pieghi la testa in avanti.'],
      ['Soleo destro e sinistro', 'Sulla parte bassa del polpaccio di entrambe le gambe, nella regione tendinea del soleo, sopra il tendine d’Achille.'],
    ],
    timing: [
      ['Settimana 1', '1 ora al giorno, 6 giorni su 7'],
      ['Settimana 2', '2 ore al giorno, 6 giorni su 7'],
      ['Settimana 3', '3 ore al giorno, 6 giorni su 7'],
      ['Settimane 4–8', '4 ore al giorno, 5 giorni su 7'],
    ],
    timingNotes: [
      'Applica i dispositivi al mattino, prima della fisioterapia se è prevista, e toglili al termine del tempo del giorno. Esempio dalla 4ª settimana: applicazione alle 9:00, rimozione alle 13:00.',
      'Le ore sono il tempo in cui porti il dispositivo, non ore di esercizio: dopo la seduta continui le tue attività abituali.',
      'Aumenta il tempo solo se la settimana precedente è andata bene. Se hai difficoltà, non aumentare: parlane prima con il fisioterapista.',
      'Equistasi non sostituisce la fisioterapia né i farmaci: non modificare la terapia senza il medico.',
    ],
    warn: 'Se compaiono peggioramento dell’equilibrio, vertigini, dolore, irritazione della pelle o nuovi sintomi: fermati, mettiti al sicuro (siediti), togli i dispositivi e avvisa il fisioterapista. Se i sintomi sono forti o non passano, chiedi una valutazione medica.',
    profiles: ['neuro'],
    patologie: ['parkinson'],
  },
];
