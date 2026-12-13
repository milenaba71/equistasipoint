# Sito Equistasi (`/sito/`)

Sito pubblico con gli stessi colori e lo stesso font dell'app Equistasi Point
(Indaco #29235C · Giallo #FADC00 · Blu #1D71B8 · Azzurro #488CC5 · Grigio #F4F6F8 · Open Sans, onda gialla dell'intestazione).
Online su `https://app.equistasi.com/sito/` (usa le immagini di `../img` e `../elvy/img`).

| Pagina | Contenuto |
|---|---|
| `index.html` | Utenti: cos'è, per chi (dolore / neurologia / sport), come funziona, test «Trova il tuo Equistasi», prodotti, app, FAQ |
| `prodotti.html` | Catalogo con confronto Silicone / Gel / Kit, aggiunta al carrello |
| `carrello.html` | Riepilogo ordine → pagamento sullo shop ufficiale |
| `negozi.html` | «Dove acquistare»: farmacie, sanitarie e centri su mappa (OpenStreetMap), ricerca per città/CAP, «Vicino a me» |
| `novita.html` | Novità del sito (anche le ultime 3 in home) |
| `professionisti.html` | Area professionisti sanitari: meccanismo d'azione, evidenze cliniche, pubblicazioni filtrabili, protocolli (FPF, MSD, MTP, neuro), Academy, Noleggio Prof. Avviso d'ingresso «Sei un professionista sanitario?» |

## Come si aggiorna
Header, footer, testi delle pagine, SEO e FAQ stanno in `tools/sito/` (`head.html`, `foot.html`, `pages/*.html`, `build.py`).
Non modificare a mano `sito/*.html`: si rigenerano con
```
python3 tools/sito/build.py && node tools/sito/prerender.mjs
```
`prerender.mjs` scrive nell'HTML le schede prodotto e le pubblicazioni, così i motori di ricerca le leggono anche senza JavaScript.

## Catalogo e acquisto
`js/catalogo.js`: prodotti, prezzi e ID delle varianti dello shop Shopify (shop.equistasi.com, letto il 13.12.2026).
«Paga in modo sicuro» apre `https://shop.equistasi.com/cart/VARIANTE:QTÀ,…`: il checkout dello shop con il carrello già pieno.
Se nello shop cambia un prezzo o un prodotto va aggiornato anche qui e rilanciato il build.

## Pubblicazioni
`js/pubblicazioni.js`, allineato all'elenco ufficiale di equistasi.com/studi.

## SEO
- `<title>`, description, canonical, Open Graph e Twitter card per pagina; carrello in `noindex`.
- Dati strutturati JSON-LD: Organization (indirizzo, telefono, social), WebSite, BreadcrumbList, FAQPage (home),
  Product con Offer e prezzi (home, prodotti), MedicalWebPage + ScholarlyArticle (professionisti).
- `sito/sitemap.xml` e `/robots.txt` (alla radice del sito app.equistasi.com).
- Se il sito va su un altro dominio: cambiare `BASE` in `tools/sito/build.py`, rilanciare il build e aggiornare `robots.txt`.

## Novità e negozi: si gestiscono da admin
Pannello ufficio: `https://app.equistasi.com/admin/` (stesso accesso delle novità dell'app, solo account in `news_editors`).
- **Novità**: nel modulo «Dove si vede» spuntare «Sul sito web». Si può togliere «Nell'app» per una novità solo del sito.
  Sul sito compaiono subito (tabella `news`, audience `sito`).
- **Negozi e farmacie** (scheda 🏪): aggiungi, modifica, nascondi, metti in evidenza; importa ed esporta CSV (anche da Excel);
  «Trova dall'indirizzo» / «Trova le coordinate mancanti» mettono il punto sulla mappa (OpenStreetMap Nominatim, una ricerca al secondo).
  Tabella `stores`, migrazione `supabase/migrations/20261213120000_sito_negozi.sql` (già applicata al database).
- Il sito legge i dati con la chiave pubblica (`SITE.supabaseKey` in `js/catalogo.js`); può leggere solo ciò che è pubblicato.
