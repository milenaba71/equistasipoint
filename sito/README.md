# Sito Equistasi (`/sito/`)

Sito pubblico con gli stessi colori e lo stesso font dell'app Equistasi Point
(Indaco #29235C · Giallo #FADC00 · Blu #1D71B8 · Azzurro #488CC5 · Grigio #F4F6F8 · Open Sans, onda gialla dell'intestazione).
Online su `https://app.equistasi.com/sito/` (usa le immagini di `../img` e `../elvy/img`).

| Pagina | Contenuto |
|---|---|
| `index.html` | Utenti: cos'è, per chi (dolore / neurologia / sport), come funziona, test «Trova il tuo Equistasi», prodotti, app, FAQ |
| `prodotti.html` | Catalogo con confronto Silicone / Gel / Kit, aggiunta al carrello |
| `carrello.html` | Riepilogo ordine → pagamento sullo shop ufficiale |
| `professionisti.html` | Area professionisti sanitari: meccanismo d'azione, evidenze cliniche, pubblicazioni filtrabili, protocolli (FPF, MSD, MTP, neuro), Academy, Noleggio Prof. Avviso d'ingresso «Sei un professionista sanitario?» |

## Da completare prima della messa online
- **Prezzi e link allo shop**: `js/catalogo.js` (`price`, `shopUrl` per prodotto, `checkoutUrl`). Con `price: null` il sito mostra «Prezzo nello shop».
- **Email di contatto** del Noleggio Prof: `SITE.contactEmail` in `js/catalogo.js`.
- **Pubblicazioni** segnate `verifica: true` in `js/pubblicazioni.js` (Volpe 2014, Peppe 2019, Leonardi 2017, Spolaor 2021): controllare dati bibliografici e aggiungere DOI. Le altre vengono dai riferimenti già presenti nell'app.
- Testi di applicazione allineati al foglietto illustrativo ufficiale (come in `js/data.js`).
