/* Sito Equistasi — configurazione e catalogo.
   ─────────────────────────────────────────────────────────────
   Prodotti e prezzi ripresi dallo shop shop.equistasi.com (letto il 13.12.2026); lo shop verrà rifatto.

   PAGAMENTO: Stripe Checkout. «Paga in modo sicuro» manda il carrello ({id, v, qty}) alla funzione
   Supabase «sito-checkout», che ricalcola i prezzi dal SUO catalogo (supabase/functions/sito-checkout/catalogo.ts,
   generato da questo file con tools/sito/build.py) e apre la pagina di pagamento Stripe.
   Il prezzo mostrato qui è quello che Stripe chiede: dopo una modifica rilanciare il build e ripubblicare la funzione.
   Noleggio: abbonamento Stripe che si rinnova a fine periodo (si disdice restituendo i dispositivi). */
window.SITE = {
  appUrl: 'https://app.equistasi.com/',
  academyUrl: 'https://app.equistasi.com/academy/',
  academyNeuroUrl: 'https://app.equistasi.com/academy/neuro/',
  elvyUrl: 'https://app.equistasi.com/elvy/',
  contactEmail: 'info@equistasi.com',
  phone: '+39 02 95138354',
  currency: 'EUR',
  // Novità e negozi: letti da Supabase (tabelle news e stores, gestite su /admin/). Chiave «publishable» pubblica, come nell'app.
  supabaseUrl: 'https://lxnntieqcumhjnvfbbgu.supabase.co',
  supabaseKey: 'sb_publishable_TYFg4ICPgE_FSTCCYPf4Zg_AyvuPXrO',
  // Pagamento: funzione Supabase che crea la sessione Stripe Checkout
  checkoutApi: 'https://lxnntieqcumhjnvfbbgu.supabase.co/functions/v1/sito-checkout',
  // Spese di spedizione in Italia, come su shop.equistasi.com: una tariffa per ogni tipo di spedizione presente nell'ordine
  // (ogni prodotto indica il suo tipo con «sped»; i prodotti con ship: false non si spediscono).
  shipping: {
    label: 'Spedizione in Italia',
    tariffe: {
      noleggio: { label: 'Spedizione del noleggio (corriere espresso 24/48 ore)', price: 22.90 },
      assicurata: { label: 'Spedizione assicurata dei dispositivi', price: 26.99 },
      standard: { label: 'Spedizione standard degli accessori', price: 8.99 },
      calibrazione: { label: 'Ritiro per la calibrazione e spedizione dopo la calibrazione', price: 53.98 },
    },
  },
};

/* Ogni prodotto ha una o più varianti (key = codice della variante, usato anche dal pagamento Stripe).
   ship: false = prodotto digitale o servizio, non serve la spedizione.  sped = tipo di spedizione (vedi SITE.shipping.tariffe).
   rent: true = noleggio (abbonamento Stripe).  Una variante può avere la sua immagine (img). */
window.PRODUCTS = [
  /* ───── Dispositivi ───── */
  {
    id: 'noleggio', group: 'dispositivi', rent: true, sped: 'noleggio', badge: 'Per iniziare',
    name: 'Noleggio Equistasi® · 4 dispositivi Silicon',
    short: 'Il modo più semplice per iniziare: 4 dispositivi modello Silicon a noleggio, da restituire al termine del periodo scelto.',
    img: '../img/kit.jpg',
    bullets: [
      '4 dispositivi medici Equistasi® modello Silicon',
      'Una confezione da 10 cerotti impermeabili in omaggio',
      'Al termine basta restituire i dispositivi prima della data di rinnovo',
    ],
    pick: 'Durata del noleggio',
    variants: [
      { key: '10', label: '10 giorni', price: 134.00 },
      { key: '30', label: '30 giorni', price: 285.00 },
      { key: '41', label: '41 giorni', price: 389.50 },
      { key: '60', label: '60 giorni', price: 525.00 },
      { key: '90', label: '90 giorni', price: 666.00 },
    ],
    def: '30',
  },
  {
    id: 'silicon', group: 'dispositivi', sped: 'assicurata',
    name: 'Equistasi® Silicon',
    short: 'Il dispositivo che dura nel tempo: sottile, morbido, resistente all’acqua e agli urti.',
    img: '../img/dispositivo.jpg',
    bullets: [
      'Durata illimitata: resta flessibile nel tempo',
      'Resistente all’acqua e agli urti: adatto anche allo sport',
      'Prima calibrazione gratuita entro un anno dall’acquisto',
    ],
    pick: 'Confezione',
    variants: [
      { key: '1', label: '1 dispositivo', price: 598.00 },
      { key: '3', label: 'Kit da 3', price: 1794.00 },
    ],
    def: '3',
  },
  {
    id: 'progel', group: 'dispositivi', sped: 'assicurata',
    name: 'Equistasi® Pro_Gel',
    short: 'La versione più accessibile: sottile e morbida, si adatta a ogni parte del corpo.',
    img: '../img/gel-kit.jpg',
    bullets: [
      'Design morbido e confortevole',
      'Da usare con le taschine di protezione (vedi accessori)',
      'Soggetto a usura nel tempo; non resistente all’acqua e agli urti',
    ],
    pick: 'Confezione',
    variants: [
      { key: '1', label: '1 dispositivo', price: 235.00 },
      { key: '3', label: 'Kit da 3', price: 705.00 },
    ],
    def: '3',
  },

  /* ───── Accessori e servizi ───── */
  {
    id: 'cerotti', group: 'accessori', sped: 'standard',
    name: 'Cerotti impermeabili',
    short: 'Trasparenti, anallergici e resistenti all’acqua, con linguette per applicare il dispositivo con precisione.',
    img: '../img/cerotto.jpg',
    bullets: [],
    pick: 'Confezione',
    variants: [
      { key: '25', label: '25 pezzi', price: 9.00 },
      { key: '50', label: '50 pezzi', price: 15.00 },
      { key: '300', label: '6 × 50 pezzi', price: 90.00 },
    ],
    def: '50',
  },
  {
    id: 'tnt', group: 'accessori', sped: 'standard',
    name: 'Cerotti in TNT',
    short: 'In tessuto non tessuto con garza antiaderente, anallergici: per le applicazioni prolungate.',
    img: '../img/cerotti-tnt.jpg',
    bullets: [],
    pick: 'Confezione',
    variants: [
      { key: '25', label: '25 pezzi', price: 9.00, img: '../img/cerotti-tnt.jpg' },
      { key: '150', label: '6 × 25 pezzi', price: 54.00, img: '../img/cerotti-tnt-scatola.jpg' },
    ],
    def: '25',
  },
  {
    id: 'tnt-rocchetti', group: 'accessori', sped: 'standard',
    name: 'Cerotti in rocchetto TNT',
    short: 'Confezione da 3 rocchetti da 5 m in tessuto non tessuto, per applicare il dispositivo.',
    img: '../img/cerotti-tnt-rocchetti.jpg',
    bullets: [],
    variants: [{ key: '3', label: '3 rocchetti', price: 12.99 }],
  },
  {
    id: 'taschine', group: 'accessori', sped: 'standard',
    name: 'Taschine di protezione Pro_Gel',
    short: '120 taschine in TNT: evitano che l’adesivo del cerotto aderisca al dispositivo Pro_Gel e lo preservano nel tempo.',
    img: '../img/taschine-progel.jpg',
    bullets: [],
    variants: [{ key: '1', label: '120 taschine', price: 11.60 }],
  },
  {
    id: 'custodia-pelle', group: 'accessori', sped: 'standard',
    name: 'Custodia in pelle',
    short: 'In pelle naturale, compatta: per portare Equistasi® sempre con te.',
    img: '../img/custodia-pelle.jpg',
    bullets: [],
    variants: [{ key: '1', label: 'Custodia', price: 24.60 }],
  },
  {
    id: 'custodia-plastica', group: 'accessori', sped: 'standard',
    name: 'Custodia in plastica con vani',
    short: 'Trasparente, con vani dedicati per riporre i dispositivi in ordine.',
    img: '../img/custodia-plastica.jpg',
    bullets: [],
    variants: [{ key: '1', label: 'Custodia', price: 12.49 }],
  },
  /* EquiCare+: testi dal regolamento del piano (EquiCare_Regolamento.pdf) */
  {
    id: 'equicare-acquisto', group: 'servizi', ship: false, badge: 'EquiCare+',
    name: 'EquiCare+ Acquisto',
    short: 'Piano di assistenza e protezione contro i danni accidentali per i dispositivi Equistasi® acquistati. Valido 24 mesi dall’acquisto, si sottoscrive entro 60 giorni e si paga una sola volta.',
    img: '../img/valigetta.jpg',
    bullets: [
      'Assistenza prioritaria e fino a 3 consulenze di 40 minuti su appuntamento',
      'Danni accidentali e da liquidi: cadute, urti, rotture del case esterno, previa valutazione tecnica',
      'Franchigie per dispositivo: riparazione del case 25 €, sostituzione Gel 59 €, sostituzione Silicon 120 €',
      'Copre un dispositivo alla volta del kit. Escluso: furto, smarrimento, danni intenzionali, manomissioni, uso non conforme',
    ],
    pick: 'Il tuo kit',
    variants: [
      { key: 'gel', label: 'Kit Pro_Gel', price: 70.00 },
      { key: 'silicon', label: 'Kit Silicon', price: 99.00 },
    ],
    def: 'silicon',
  },
  {
    id: 'equicare', group: 'servizi', ship: false, badge: 'EquiCare+',
    name: 'EquiCare+ Noleggio',
    short: 'Protezione per i dispositivi Equistasi® a noleggio: limita i costi in caso di danno accidentale. Costo fisso per tutto il noleggio, qualunque sia la durata, senza canoni aggiuntivi.',
    img: '../img/valigetta.jpg',
    bullets: [
      'Valida per tutta la durata del contratto di noleggio',
      'Cadute e urti, rotture del case esterno, contatto con liquidi e altri danni accidentali riparabili, previa valutazione tecnica',
      'Franchigia di 50 € per ogni dispositivo riparato',
      'Escluso: furto, smarrimento, danni intenzionali, manomissioni, uso non conforme',
    ],
    variants: [{ key: '1', label: 'Per tutto il noleggio', price: 70.00 }],
  },
  {
    id: 'ritiro', group: 'servizi', ship: false,
    name: 'Ritiro a domicilio',
    short: 'Al termine del noleggio un nostro corriere passa all’indirizzo che indichi e ritira il kit, con spedizione assicurata. In alternativa puoi restituirlo tu.',
    img: '../img/ritiro-domicilio.jpg',
    bullets: [],
    variants: [{ key: '1', label: 'Ritiro', price: 26.99 }],
  },
  {
    id: 'calibrazione', group: 'servizi', sped: 'calibrazione',
    name: 'Servizio di calibrazione',
    short: 'Verifica tecnica e controllo delle funzionalità di tutti i tuoi dispositivi nel laboratorio Equistasi. Silicon: prima calibrazione gratuita entro un anno.',
    img: '../img/laboratorio.jpg',
    bullets: [],
    variants: [{ key: '1', label: 'Per cliente', price: 97.60 }],
  },

  /* ───── Professionisti ───── */
  {
    id: 'corso-primary', group: 'pro', ship: false,
    name: 'Corso Primary Equistasi®',
    short: '15 moduli su tecnologia, meccanismi neurofisiologici, evidenze e protocolli per malattie neurologiche e dolore.',
    img: '../img/video-mrs.jpg',
    bullets: [],
    variants: [{ key: '1', label: 'Corso', price: 110.00 }],
  },
  {
    id: 'tutor', group: 'pro', ship: false,
    name: 'Tutor Virtuale Equistasi®',
    short: 'Assistente AI per fisioterapisti e professionisti della riabilitazione nell’uso del dispositivo.',
    img: '../img/app-telefono.jpg',
    bullets: [],
    variants: [{ key: '1', label: 'Accesso', price: 15.00 }],
  },
];

window.PRODUCT = (id) => window.PRODUCTS.find((p) => p.id === id);
window.VARIANT = (p, key) => (p.variants.find((v) => v.key === key) || p.variants.find((v) => v.key === p.def) || p.variants[0]);
