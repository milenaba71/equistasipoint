# ELYOU · app di compagnia (`/compagnia/`)

Una compagnia virtuale **dolce, romantica e colta**, aggiornata sull'attualità. L'utente sceglie se parlare con **una donna** (Sofia) o **un uomo** (Leonardo), può cambiare il nome e **costruisce l'aspetto** con un ritratto fotografico:
- donna: capelli castani, biondi, neri o rossi · corti, medi o lunghi · occhi azzurri, verdi o marroni (36 ritratti);
- uomo: capelli castani, biondi, neri o brizzolati · corti o medi · rasato, barba o baffi · occhi azzurri, verdi o marroni (72 ritratti).

I ritratti sono in `volti/` (`f-<età>-<capelli>-<lunghezza>-<occhi>.jpg`, `m-<età>-<capelli>-<lunghezza>-<viso>-<occhi>.jpg`, età 25/35/50, 600×800; 324 foto): persone **create con l'IA** (Higgsfield Soul), non esistenti. Ogni volto ha anche due brevi video in loop in `volti/v/` (`<codice>-a.mp4` in ascolto: respira, sbatte le palpebre, sorride; `<codice>-p.mp4` mentre parla), 360×480 senza audio: il ritratto in chat è vivo, segue il dito o il mouse e risponde a una carezza con dei cuori. Se un video manca resta la foto. L'aspetto scelto è salvato nel profilo (`look`) e il personaggio lo conosce: se gli si chiede com'è, si descrive così.

## Piani
- **Gratis**: 10 minuti di conversazione al giorno (ora italiana). Il tempo lo conta il server, non il telefono.
- **Premium**: abbonamento mensile Stripe (9,99 €/mese predefinito), senza limiti di tempo e con una memoria più lunga (60 messaggi invece di 12). Disdetta dal portale clienti Stripe (Impostazioni → «Gestisci o disdici l'abbonamento»).

## Come funziona
- Pagina: `index.html`, `app.js`, `avatar.js` (scelte dell'aspetto e ritratti; in chat la foto «respira» piano e si illumina quando parla), `style.css`.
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

## Babbo Natale (feste)
- **Sorpresa**: dal 1° dicembre al 6 gennaio, una volta al giorno, all'apertura della chat Babbo Natale saluta con un video con audio («Oh oh oh! Buon Natale!», `volti/v/natale-ciao.mp4`). Se il telefono blocca l'audio senza un tocco, il video parte muto con il pulsante «🔊 Tocca per sentirlo».
- **Compagno**: nello stesso periodo, in «Crea la tua compagnia» c'è la scelta «🎅 Babbo Natale» (aspetto `natale`, foto `volti/natale.jpg`, video `volti/v/natale-a.mp4` e `-p.mp4`). Ha un carattere suo nella funzione (allegro, saggio, affettuoso come un nonno, mai romantico). Chi l'ha scelto lo tiene anche dopo le feste.
- Voce naturale: voce anziana di ElevenLabs, cambiabile con `compagnia_VOICE_N` nel Vault (migrazione `20261212090000_compagnia_natale.sql`).
