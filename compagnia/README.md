# Anima · app di compagnia (`/compagnia/`)

Una compagnia virtuale **dolce, romantica e colta**, aggiornata sull'attualità. L'utente sceglie se parlare con **una donna** (Sofia) o **un uomo** (Leonardo) e può cambiare il nome.

## Piani
- **Gratis**: 10 minuti di conversazione al giorno (ora italiana). Il tempo lo conta il server, non il telefono.
- **Premium**: abbonamento mensile Stripe (9,99 €/mese predefinito), senza limiti di tempo e con una memoria più lunga (60 messaggi invece di 12). Disdetta dal portale clienti Stripe (Impostazioni → «Gestisci o disdici l'abbonamento»).

## Come funziona
- Pagina: `index.html`, `app.js`, `avatar.js` (avatar SVG animati: respirano, sbattono le ciglia, muovono la bocca quando parlano), `style.css`.
- Account con email e password (Supabase Auth, come l'Academy).
- Funzione Edge `supabase/functions/compagnia` (deploy con `verify_jwt = false`): conversazione con Claude e ricerca web per le notizie, conteggio dei minuti, pagamenti.
- Tabelle: migrazione `supabase/migrations/20261211150000_compagnia.sql`.
- Voce: lettura ad alta voce e dettatura con le voci del telefono/browser (gratis, nessun servizio esterno).

### Conteggio del tempo
Mentre l'app è aperta e in uso (ultimo tocco o messaggio da meno di 2 minuti) parte un battito ogni 30 secondi; ogni messaggio conta il tempo passato dall'ultima attività (al massimo 2 minuti). Dopo una pausa di oltre 5 minuti un nuovo messaggio conta 30 secondi.

## Da configurare
1. **Supabase → Edge Functions → Secrets**
   - `ANTHROPIC_API_KEY` (c'è già per «interpreta»)
   - `STRIPE_SECRET_KEY` (la stessa dell'Academy)
   - `COMPAGNIA_STRIPE_PRICE_ID` (facoltativo): prezzo **ricorrente mensile** creato su Stripe (`price_…` o `prod_…`). Se manca: 9,99 €/mese.
   - `COMPAGNIA_STRIPE_WEBHOOK_SECRET`: segreto del webhook qui sotto.
2. **Stripe → Webhook**: endpoint `https://lxnntieqcumhjnvfbbgu.supabase.co/functions/v1/compagnia`, eventi `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`.
3. **Stripe → Portale clienti**: attivarlo (Impostazioni → Billing → Customer portal) per permettere la disdetta.
4. **Supabase → Authentication → URL Configuration**: aggiungere `https://app.equistasi.com/compagnia/` agli URL di reindirizzamento (email di conferma e recupero password).

Premium regalato a mano: vedi il commento in cima alla migrazione (stato `omaggio`).

## Regole del personaggio
Nel prompt della funzione: dice di essere un'IA se glielo si chiede, romantico ma mai esplicito, non geloso né possessivo, non chiede soldi o dati, incoraggia i rapporti con le persone, dà il 112 e Telefono Amico (02 2327 2327) a chi è in difficoltà, solo maggiorenni.
