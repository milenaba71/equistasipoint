# Sito Equistasi (`/sito/`)

Sito pubblico con gli stessi colori e lo stesso font dell'app Equistasi Point
(Indaco #29235C · Giallo #FADC00 · Blu #1D71B8 · Azzurro #488CC5 · Grigio #F4F6F8 · Open Sans, onda gialla dell'intestazione).
Online su `https://app.equistasi.com/sito/` (usa le immagini di `../img` e `../elvy/img`).

| Pagina | Contenuto |
|---|---|
| `index.html` | Utenti: cos'è, per chi (dolore / neurologia / sport), come funziona, test «Trova il tuo Equistasi», prodotti, app, FAQ |
| `prodotti.html` | Catalogo con confronto Silicone / Gel / Kit, aggiunta al carrello |
| `carrello.html` | Riepilogo ordine → pagamento con Stripe Checkout |
| `grazie.html` | Conferma dopo il pagamento (svuota il carrello) |
| `negozi.html` | «Dove acquistare»: farmacie, sanitarie e centri su mappa (OpenStreetMap), ricerca per città/CAP, «Vicino a me» |
| `novita.html` | Novità del sito (anche le ultime 3 in home) |
| `azienda.html` | «L’azienda»: testi e foto (anche della produzione) gestiti da admin |
| `professionisti.html` | Area professionisti sanitari: meccanismo d'azione, evidenze cliniche, pubblicazioni filtrabili, protocolli (FPF, MSD, MTP, neuro), Academy, Noleggio Prof. Avviso d'ingresso «Sei un professionista sanitario?» |

## Come si aggiorna
Header, footer, testi delle pagine, SEO e FAQ stanno in `tools/sito/` (`head.html`, `foot.html`, `pages/*.html`, `build.py`).
Non modificare a mano `sito/*.html`: si rigenerano con
```
python3 tools/sito/build.py && node tools/sito/prerender.mjs
```
`prerender.mjs` scrive nell'HTML le schede prodotto e le pubblicazioni, così i motori di ricerca le leggono anche senza JavaScript.

## SEO (regola fissa: ogni modifica al sito deve mantenerla al massimo)
- Alla fine di `prerender.mjs` gira `tools/sito/seo_check.mjs`: controlla ogni pagina (titolo ≤ 60 caratteri, descrizione 120–160,
  un solo H1, ordine dei titoli, canonical, JSON-LD valido, immagini con `alt` e dimensioni, link interni, quantità di testo)
  e scrive `sito/seo.json`, che l'ufficio vede in `/admin/` → Gestione del sito → SEO del sito. Ogni pagina nuova o modificata
  deve uscire senza problemi (✗); gli avvisi (!) vanno risolti quando possibile.
- Il build aggiunge da solo larghezza e altezza alle immagini locali, scrive nell'HTML le novità (lette da Supabase) e la data
  `lastmod` nella sitemap.
- Google: `INDEX = False` in `build.py` tiene il sito escluso (noindex). Per aprirlo: `INDEX = True`, build, e togliere il `#`
  davanti a `Sitemap:` in `/robots.txt`. Carrello e «grazie» restano sempre noindex.

## Catalogo e pagamento (Stripe)
`js/catalogo.js`: prodotti e prezzi (ripresi dallo shop Shopify il 13.12.2026; lo shop verrà rifatto), costo di spedizione (`SITE.shipping`).
Il build genera da qui `supabase/functions/sito-checkout/catalogo.ts`: **dopo ogni cambio di prezzo rilanciare il build e ripubblicare la funzione**.

Flusso: carrello → «Paga in modo sicuro» → funzione Supabase `sito-checkout` (ricalcola i prezzi dal suo catalogo, non si fida del browser)
→ pagina di pagamento Stripe (indirizzo, telefono, codice fiscale / P. IVA, carta, Apple Pay, Google Pay) → `grazie.html`.
- **Acquisto**: Checkout in modalità *payment* con fattura Stripe.
- **Noleggio**: modalità *subscription*, rinnovo automatico ogni 10/30/41/60/90 giorni allo stesso prezzo; un solo periodo per ordine.
  Al rientro dei dispositivi l'ufficio annulla l'abbonamento in Stripe e lo segna in admin.
- Ogni pagamento crea una riga nella tabella `orders` (migrazione `20261213150000_sito_ordini.sql`), visibile in `/admin/` → 🧾 Ordini del sito
  (da spedire, spedito, noleggi attivi, note dell'ufficio).

**Contratti e consensi** (admin → 📄 Contratti e consensi): si caricano i PDF di contratto di noleggio, condizioni di vendita
e informativa privacy (con versione e, se serve, le clausole da approvare ai sensi degli artt. 1341-1342 c.c.).
Nel carrello il cliente vede i link ai PDF attivi e deve spuntare le caselle; la funzione verifica che le versioni siano quelle attive
e registra in `consents` un **ID digitale** (es. `EQ-20261213-7K3QXP`) con testo delle caselle, impronta SHA-256 del PDF, data e ora, IP
e browser; dopo il pagamento aggiunge nome, email, telefono e codice fiscale. I consensi e i PDF caricati non si possono modificare
né cancellare. **Il noleggio online si paga solo se c'è un contratto di noleggio attivo.**

**Email degli ordini**: a ogni ordine pagato parte un'email a info@equistasi.com (Resend, chiave `RESEND_API_KEY`).
Con `MAIL_FROM` su un dominio verificato in Resend il cliente riceve anche la copia dei consensi.

Da configurare (una volta):
1. Chiave Stripe: la stessa dell'Academy (`STRIPE_SECRET_KEY`, già nella Vault o nei Secrets).
2. In Stripe → Sviluppatori → Webhook: endpoint `https://lxnntieqcumhjnvfbbgu.supabase.co/functions/v1/sito-checkout` con gli eventi
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`,
   `checkout.session.expired`, `customer.subscription.deleted`. Il segreto `whsec_…` va in `STRIPE_WEBHOOK_SECRET_SITO`
   (pagina `academy/chiavi.html` oppure Secrets delle Edge Functions).
3. Se il sito va su un altro dominio: aggiungerlo al secret `SITO_ORIGINS` (es. `https://www.equistasi.com`).
4. Funzione da pubblicare con `verify_jwt = false` (pubblicata il 13.12.2026).
5. Email: creare un account su resend.com **con l'indirizzo info@equistasi.com** (così può inviare subito a quell'indirizzo, senza
   configurare il dominio), creare una API key e salvarla in `academy/chiavi.html` → «Chiave Resend».

## Pubblicazioni
`js/pubblicazioni.js`, allineato all'elenco ufficiale di equistasi.com/studi.

## SEO
- `<title>`, description, canonical, Open Graph e Twitter card per pagina; carrello e grazie in `noindex`.
- Dati strutturati JSON-LD: Organization (indirizzo, telefono, social), WebSite, BreadcrumbList, FAQPage (home),
  Product con Offer e prezzi (home, prodotti), MedicalWebPage + ScholarlyArticle (professionisti).
- `sito/sitemap.xml` e `/robots.txt` (alla radice del sito app.equistasi.com).
- Se il sito va su un altro dominio: cambiare `BASE` in `tools/sito/build.py`, rilanciare il build e aggiornare `robots.txt`.

## Novità, negozi e pagina azienda: si gestiscono da admin
Pannello ufficio: `https://app.equistasi.com/admin/` (stesso accesso delle novità dell'app, solo account in `news_editors`).
- **Novità**: nel modulo «Dove si vede» spuntare «Sul sito web». Si può togliere «Nell'app» per una novità solo del sito.
  Sul sito compaiono subito (tabella `news`, audience `sito`).
- **Negozi e farmacie** (scheda 🏪): aggiungi, modifica, nascondi, metti in evidenza; importa ed esporta CSV (anche da Excel);
  «Trova dall'indirizzo» / «Trova le coordinate mancanti» mettono il punto sulla mappa (OpenStreetMap Nominatim, una ricerca al secondo).
  Tabella `stores`, migrazione `supabase/migrations/20261213120000_sito_negozi.sql` (già applicata al database).
- **Testi dei prodotti** (✏️ Testi e immagini → «Prodotti: foto e descrizioni»): descrizione, punti elenco ed etichetta, salvati in `site_content`
  con chiave `catalogo:<prodotto>:~short|~bullets|~badge`. Nome, varianti e prezzi restano in `js/catalogo.js` (legati a Stripe).
- **L’azienda** (scheda 🏭): sezioni di tipo apertura, testo con foto, galleria (es. produzione) e numeri; si caricano più foto per
  sezione (ridotte a 2000 px, bucket `sito`), con descrizione e didascalia. «Parti dal testo predefinito» copia il testo iniziale.
  Il build scrive nell'HTML i contenuti salvati (per Google); il browser li aggiorna comunque subito.
- Il sito legge i dati con la chiave pubblica (`SITE.supabaseKey` in `js/catalogo.js`); può leggere solo ciò che è pubblicato.
