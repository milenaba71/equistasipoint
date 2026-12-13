/* Sito Equistasi — configurazione e catalogo prodotti.
   ─────────────────────────────────────────────────────────────
   PREZZI: lasciati a null finché non vengono confermati da Equistasi.
   Con price: null il sito mostra «Prezzo nello shop» e nel riepilogo non calcola il totale.
   Inserire il prezzo in euro (es. 49.9) per mostrarlo e calcolare il totale.

   ACQUISTO: il pagamento avviene sullo shop ufficiale (shopUrl). Per ogni prodotto si può
   indicare in shopUrl il link diretto alla pagina del prodotto nello shop.
   checkoutUrl(items) costruisce l'indirizzo a cui si arriva premendo «Paga in modo sicuro»:
   - se il carrello ha un solo prodotto con shopUrl, apre quella pagina;
   - altrimenti apre lo shop.
   Se lo shop è WooCommerce si può usare `?add-to-cart=ID&quantity=N`, se è Shopify
   `/cart/VARIANTID:QTY,VARIANTID:QTY`: basta impostare cartId nei prodotti e adattare la funzione. */
window.SITE = {
  shopUrl: 'https://shop.equistasi.com',
  appUrl: 'https://app.equistasi.com/',
  academyUrl: 'https://app.equistasi.com/academy/',
  academyNeuroUrl: 'https://app.equistasi.com/academy/neuro/',
  elvyUrl: 'https://app.equistasi.com/elvy/',
  contactEmail: 'info@equistasi.com', // da verificare
  currency: 'EUR',
  checkoutUrl(items) {
    const withLink = items.filter((i) => i.product && i.product.shopUrl);
    if (items.length === 1 && withLink.length === 1) return withLink[0].product.shopUrl;
    return this.shopUrl;
  },
};

window.PRODUCTS = [
  {
    id: 'silicone',
    name: 'Equistasi Silicone',
    short: 'Il dispositivo riutilizzabile per il dolore muscolare di tutti i giorni.',
    img: '../img/dispositivo.jpg',
    gallery: ['../img/silicone-applicato.jpg', '../img/cerotto-dispositivo.jpg'],
    price: null,
    shopUrl: '',
    profiles: ['dolore', 'sport'],
    bullets: [
      'Dispositivo in silicone, riutilizzabile',
      'Cerotti applicatori in omaggio nella confezione',
      'Accesso gratuito all’app Equistasi Point con il numero di serie',
    ],
  },
  {
    id: 'gel',
    name: 'Equistasi Gel',
    short: 'Con custodie usa e getta: pratico e igienico, ideale per pelli delicate.',
    img: '../img/gel-kit.jpg',
    gallery: ['../img/gel-custodie.jpg', '../img/gel-busta.jpg'],
    price: null,
    shopUrl: '',
    profiles: ['dolore', 'neuro'],
    bullets: [
      'Dispositivo con custodie monouso (una nuova a ogni applicazione)',
      'Cerotti applicatori in omaggio nella confezione',
      'Accesso gratuito all’app Equistasi Point con il numero di serie',
    ],
  },
  {
    id: 'kit',
    name: 'Kit Equistasi multi-punto',
    short: 'Più dispositivi nella custodia: per trattare più punti nella stessa seduta.',
    img: '../img/kit.jpg',
    gallery: ['../img/valigetta.jpg'],
    price: null,
    shopUrl: '',
    profiles: ['neuro', 'dolore'],
    bullets: [
      'Più dispositivi in custodia protettiva',
      'Pensato per i protocolli su più punti (es. percorsi neurologici)',
      'Protocolli e video dedicati nell’app per il tuo profilo',
    ],
  },
  {
    id: 'elvy',
    name: 'Elvy · per lo sport',
    short: 'Il dispositivo Equistasi per chi fa sport, con l’app di test Elvy.',
    img: '../elvy/img/elvy-sul-cerotto.jpg',
    gallery: ['../elvy/img/elvy-cerotto.jpg'],
    price: null,
    shopUrl: '',
    profiles: ['sport'],
    bullets: [
      'Test di equilibrio, salti, corsa e core con lo smartphone',
      'Confronto prima/dopo: T0, con Elvy, a 15 e 30 giorni',
      'Mappa dei trigger point per il dolore da sport',
    ],
  },
];

window.PRODUCT = (id) => window.PRODUCTS.find((p) => p.id === id);
