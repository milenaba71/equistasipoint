/* Sito Equistasi — configurazione e catalogo.
   ─────────────────────────────────────────────────────────────
   Prodotti, prezzi e ID delle varianti presi dallo shop ufficiale (Shopify) shop.equistasi.com
   (https://shop.equistasi.com/products.json, letto il 13.12.2026). Se cambia un prezzo nello shop
   va aggiornato anche qui: al pagamento fa comunque fede il prezzo dello shop.

   ACQUISTO: «Paga in modo sicuro» apre il carrello Shopify già pieno con il link
   https://shop.equistasi.com/cart/VARIANTE:QUANTITÀ,VARIANTE:QUANTITÀ  (cart permalink di Shopify),
   che porta direttamente al checkout dello shop. */
window.SITE = {
  shopUrl: 'https://shop.equistasi.com',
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
  checkoutUrl(items) {
    const parts = items.filter((i) => i.variant && i.variant.vid).map((i) => i.variant.vid + ':' + i.qty);
    return parts.length ? this.shopUrl + '/cart/' + parts.join(',') : this.shopUrl;
  },
};

const CDN = 'https://cdn.shopify.com/s/files/1/0583/8975/8113/';

/* Ogni prodotto ha una o più varianti (vid = ID variante Shopify). */
window.PRODUCTS = [
  /* ───── Dispositivi ───── */
  {
    id: 'noleggio', group: 'dispositivi', badge: 'Per iniziare',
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
      { key: '10', label: '10 giorni', vid: 54494417748302, price: 134.00, handle: 'dispositivi-equistasi-a-noleggio-10-giorni' },
      { key: '30', label: '30 giorni', vid: 54494434885966, price: 285.00, handle: 'dispositivi-equistasi-a-noleggio-30-giorni' },
      { key: '41', label: '41 giorni', vid: 54494435279182, price: 389.50, handle: 'dispositivi-equistasi-a-noleggio-41-giorni' },
      { key: '60', label: '60 giorni', vid: 54494435672398, price: 525.00, handle: 'dispositivi-equistasi-a-noleggio-60giorni' },
      { key: '90', label: '90 giorni', vid: 54494439244110, price: 666.00, handle: 'dispositivi-equistasi-a-noleggio-_-90-giorni' },
    ],
    def: '30',
  },
  {
    id: 'silicon', group: 'dispositivi',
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
      { key: '1', label: '1 dispositivo', vid: 46850547417422, price: 598.00, handle: 'dispositivo-equistasi' },
      { key: '3', label: 'Kit da 3', vid: 54397415457102, price: 1794.00, handle: 'singolo-dispositivo-riabilitativo-equistasi-tipologia-silicon-copia' },
    ],
    def: '3',
  },
  {
    id: 'progel', group: 'dispositivi',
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
      { key: '1', label: '1 dispositivo', vid: 47201600799054, price: 235.00, handle: 'dispositivo-equistasi-pro-gel-kit-da-1' },
      { key: '3', label: 'Kit da 3', vid: 54397077684558, price: 705.00, handle: 'singolo-dispositivo-riabilitativo-equistasi-tipologia-pro_gel-copia' },
    ],
    def: '3',
  },

  /* ───── Accessori e servizi ───── */
  {
    id: 'cerotti', group: 'accessori',
    name: 'Cerotti impermeabili',
    short: 'Trasparenti, anallergici e resistenti all’acqua, con linguette per applicare il dispositivo con precisione.',
    img: CDN + 'products/CopyofDSC_0294.jpg?v=1627302025&width=600',
    bullets: [],
    pick: 'Confezione',
    variants: [
      { key: '25', label: '25 pezzi', vid: 41729278050465, price: 9.00, handle: 'cerotti-sterili-per-applicazione-del-dispositivo-medico-equistasi-confezione-da-25-cerotti' },
      { key: '50', label: '50 pezzi', vid: 40407936139425, price: 15.00, handle: 'cerotti-sterili-per-applicazione-dispositivo-medico-equistasi' },
      { key: '300', label: '6 × 50 pezzi', vid: 48357481578830, price: 90.00, handle: 'b_pack-scatola-da-6-confezioni-cerotti-sterili-per-applicazione-del-dispositivo-medico-equistasi®-confezione-da-50-cerotti' },
    ],
    def: '50',
  },
  {
    id: 'tnt', group: 'accessori',
    name: 'Cerotti in TNT',
    short: 'In tessuto non tessuto con garza antiaderente, anallergici: per le applicazioni prolungate.',
    img: CDN + 'products/CopyofDSC_0265.jpg?v=1627302038&width=600',
    bullets: [],
    pick: 'Confezione',
    variants: [
      { key: '25', label: '25 pezzi', vid: 40408128913569, price: 9.00, handle: 'cerotti-tnt-per-applicazione-dispositivo-medico-equistasi' },
      { key: '150', label: '6 × 25 pezzi', vid: 54842601308494, price: 54.00, handle: 'b_pack-bianco-scatola-da-6-confezioni-da-25-cerotti-in-tessuto-non-tessuto-tnt' },
      { key: 'roll', label: '3 rocchetti da 5 m', vid: 50806129230158, price: 12.99, handle: 'cerotti-in-rocchetto-tnt-per-applicazione-del-dispositivo-medico-equistasi®-_confezione-da-3-rocchetti' },
    ],
    def: '25',
  },
  {
    id: 'taschine', group: 'accessori',
    name: 'Taschine di protezione Pro_Gel',
    short: '120 taschine in TNT: evitano che l’adesivo del cerotto aderisca al dispositivo Pro_Gel e lo preservano nel tempo.',
    img: CDN + 'files/120_1_0a757bed-3a6a-4deb-9154-514dc1a1c6be.png?v=1770131158&width=600',
    bullets: [],
    variants: [{ key: '1', label: '120 taschine', vid: 47537075355982, price: 11.60, handle: 'taschine-di-protezione-per-il-dispositivo' }],
  },
  {
    id: 'custodia-pelle', group: 'accessori',
    name: 'Custodia in pelle',
    short: 'In pelle naturale, compatta: per portare Equistasi® sempre con te.',
    img: CDN + 'files/photo_2023-06-1516.03.59.jpg?v=1686837865&width=600',
    bullets: [],
    variants: [{ key: '1', label: 'Custodia', vid: 46797253837134, price: 24.60, handle: 'custodia-in-pelle-per-dispositivo-medico-equistasi' }],
  },
  {
    id: 'custodia-plastica', group: 'accessori',
    name: 'Custodia in plastica con vani',
    short: 'Trasparente, con vani dedicati per riporre i dispositivi in ordine.',
    img: '../img/gel-custodie.jpg',
    bullets: [],
    variants: [{ key: '1', label: 'Custodia', vid: 40408166400161, price: 12.49, handle: 'custodia-in-plastica-per-dispositivo-medico-equistasi' }],
  },
  {
    id: 'equicare', group: 'servizi',
    name: 'EQUICARE',
    short: 'Esonero dall’addebito dei danni accidentali ai dispositivi (dispositivo aperto, tagliato, danneggiato). Non copre dolo, smarrimento o furto.',
    img: '../img/valigetta.jpg',
    bullets: [],
    variants: [{ key: '1', label: 'Opzione', vid: 52846025933134, price: 70.00, handle: 'equicare' }],
  },
  {
    id: 'ritiro', group: 'servizi',
    name: 'Ritiro a domicilio',
    short: 'A fine noleggio un corriere ritira il kit al tuo indirizzo, con spedizione assicurata.',
    img: '../img/valigetta.jpg',
    bullets: [],
    variants: [{ key: '1', label: 'Ritiro', vid: 52850331124046, price: 26.99, handle: 'ritiro-a-domicilio-_-ritiro-con-spedizione-assicurata' }],
  },
  {
    id: 'calibrazione', group: 'servizi',
    name: 'Servizio di calibrazione',
    short: 'Verifica tecnica e controllo delle funzionalità di tutti i tuoi dispositivi nel laboratorio Equistasi. Silicon: prima calibrazione gratuita entro un anno.',
    img: '../img/laboratorio.jpg',
    bullets: [],
    variants: [{ key: '1', label: 'Per cliente', vid: 55331464413518, price: 97.60, handle: 'servizio-di-calibrazione-dispositivi-equistasi®' }],
  },

  /* ───── Professionisti ───── */
  {
    id: 'corso-primary', group: 'pro',
    name: 'Corso Primary Equistasi®',
    short: '15 moduli su tecnologia, meccanismi neurofisiologici, evidenze e protocolli per malattie neurologiche e dolore.',
    img: '../img/video-mrs.jpg',
    bullets: [],
    variants: [{ key: '1', label: 'Corso', vid: 51055867625806, price: 110.00, handle: 'corso-equistasi-online-a-moduli' }],
  },
  {
    id: 'tutor', group: 'pro',
    name: 'Tutor Virtuale Equistasi®',
    short: 'Assistente AI per fisioterapisti e professionisti della riabilitazione nell’uso del dispositivo.',
    img: '../img/app-telefono.jpg',
    bullets: [],
    variants: [{ key: '1', label: 'Accesso', vid: 51083425907022, price: 15.00, handle: 'equistasi-ai' }],
  },
  {
    id: 'reset', group: 'pro',
    name: 'Reset termico dispositivi a noleggio',
    short: 'Reset termico e controllo di funzionalità per rendere il dispositivo pronto per un nuovo paziente (per dispositivo).',
    img: '../img/laboratorio.jpg',
    bullets: [],
    variants: [{ key: '1', label: 'Per dispositivo', vid: 49562962821454, price: 97.60, handle: 'resettermico' }],
  },
];

window.PRODUCT = (id) => window.PRODUCTS.find((p) => p.id === id);
window.VARIANT = (p, key) => (p.variants.find((v) => v.key === key) || p.variants.find((v) => v.key === p.def) || p.variants[0]);
window.SHOP_URL = (v) => window.SITE.shopUrl + '/products/' + encodeURI(v.handle);
