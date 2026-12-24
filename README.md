# Equistasi Trigger Point

Web app (PWA) per chi acquista il dispositivo **Equistasi**: indica dove senti dolore e l'app ti mostra, su un corpo umano stilizzato con i muscoli,

- la **X** = trigger point, cioè il punto dove applicare il dispositivo Equistasi;
- le **zone blu** = dove si irradia il dolore (blu pieno = dolore principale, blu puntinato = dolore possibile).

Mappe basate su Travell, Simons & Simons, *Myofascial Pain and Dysfunction: The Trigger Point Manual*.

## Funzioni
- **Profilazione**: Dolore, Patologia neurologica (Parkinson, Sclerosi multipla, Atassia…) o Sport. Ogni profilo vede solo i propri protocolli (PDF) e video, gestiti da Airtable. Con il consenso dell'utente il profilo viene registrato in Airtable (tabella Utenti App).
- **Privacy**: informativa sintetica, consenso facoltativo ai dati sulla salute, cancellazione dei dati dal telefono, spazio per il link all'informativa completa (`js/config.js` → `privacyUrl`).
- **Accesso con il numero di serie** del dispositivo: il seriale deve essere presente in Airtable (EQUITUTTO → Abbinamento Kit → abbinamento dispositivi). Verifica tramite webhook Make, vedi [`make/README.md`](make/README.md). Configurazione in `js/config.js`.
- Mappa del corpo toccabile (davanti / dietro): il lato toccato imposta automaticamente destro / sinistro.
- 13 zone di dolore, 26 muscoli con trigger point e dolore riferito.
- Scheda muscolo: figura zoomata, lato destro/sinistro, istruzioni di applicazione, come trovare il punto esatto, sintomi, cause, consigli, segnali d'allarme.
- **Video tutorial** gestiti da Airtable (tabella Videos) e Bunny Stream: sezione dedicata e video nella scheda di ogni muscolo. Vedi [`make/README.md`](make/README.md).
- Ricerca per disturbo (es. "cefalea", "sciatica", "tallone").
- Installabile sullo smartphone e utilizzabile offline.

## Analisi del cammino e della corsa · rischio di infortunio
Area Pro → «Analisi del cammino» (`js/gait.js`): video di fronte o di lato, **cammino o corsa**. Nella corsa si misurano anche tempo di contatto, fase di volo, ginocchio e tibia al contatto (overstriding), inclinazione del piede al contatto, tronco e piede che incrocia la linea mediana.
`js/gait-risk.js` legge i numeri e mostra la scheda **«Rischio di infortunio nello sport»** (anche nel report PDF): per ogni fattore misura, soglia, infortuni associati, livello di evidenza (prospettico / caso-controllo / biomeccanico), cosa fare, trigger point da controllare (link alle schede dei muscoli) e fonti, con la bibliografia completa (oggetto `REFS`). Due domande per lo sportivo (infortunio negli ultimi 12 mesi, carico aumentato > 30%) entrano nel profilo. Il profilo di attenzione (basso / moderato / elevato) è una somma pesata per evidenza, **non una probabilità**: le revisioni sistematiche (Ceyssens 2019) mostrano che i singoli dati biomeccanici predicono poco da soli.

## Elvy (sport)
Nella cartella [`elvy/`](elvy/README.md) c'è **Elvy**, l'app per lo sport: test di equilibrio, salti, corsa, core, reazione e mobilità con l'accelerometro del telefono, con e senza Elvy. Si apre su `/elvy/`.

## Academy (area a pagamento)
`/academy/` è riservata: si entra con **email e password** (Supabase Auth) e il corso si apre solo **dopo il pagamento** (Stripe Checkout, una tantum).
- Le lezioni (`course.js`) e i PDF **non sono nel repository**: stanno nel bucket privato `academy` di Supabase e le regole del database li danno solo a chi ha una riga in `academy_access` (migrazione `20261206120000_academy_accesso.sql`).
- Pagina: `academy/index.html` + `academy/accesso.js` (accesso, registrazione, recupero password, pagamento).
- Pagamento: funzione Edge `academy-pay` (`supabase/functions/academy-pay`, deploy con verify_jwt = false). Segreti in Supabase → Edge Functions → Secrets: `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID` (il prezzo si cambia da Stripe), `STRIPE_WEBHOOK_SECRET`.
- Webhook Stripe (consigliato): endpoint `https://lxnntieqcumhjnvfbbgu.supabase.co/functions/v1/academy-pay`, eventi `checkout.session.completed` e `checkout.session.async_payment_succeeded`.
- **Noleggio Prof: Academy inclusa.** Riquadro «Equistasi Academy · inclusa nel tuo noleggio» nell'area Pro dell'app. L'Academy chiama `academy-pay` con l'azione `prof` (seriale + codice del telefono: dalla memoria del sito, o da `#prof=SERIALE~TELEFONO` quando si apre dalle app iPhone/Android): se il seriale è Noleggio Prof ed è abbinato a quel telefono, l'account riceve 30 giorni di accesso (fonte `noleggio`), rinnovati da soli finché il noleggio è attivo. I seriali di prova DEMO… non aprono l'Academy né i PDF.
- **Attestato di completamento**: nel modulo finale, dopo tutti i moduli e la verifica superata (in `course.js` nel bucket, funzioni `certBlock`/`certificate`). In fondo riporta il **tipo di corso** (riquadro giallo «Tipo di corso»: «Percorso formativo · Easy Start» o «Corso specialistico · Neuroriabilitazione, Protocollo MRS»; in inglese nei `en/course.js`).
- **Codici demo privati del Noleggio Prof** (migrazione `20261207160000_codice_demo_privato.sql`): un dispositivo con `devices.demo = true` funziona come codice di prova (nessun limite di telefoni) e apre gratis i PDF dei protocolli senza abbinamento al telefono. I codici **non** si scrivono in questo repository (è pubblico): si creano nel database con `insert into public.devices (serial, tipo, pro, demo, updated_at) values ('<CODICE>', 'noleggio prof', true, true, now());` e si disattivano con `update public.devices set demo = false, pro = false where serial = '<CODICE>';`. DEMOPRO2026, che è pubblico, non apre i PDF.
- **Credenziali gratuite (omaggio)**: pagina d'ufficio [`admin/academy.html`](admin/academy.html) (stesso account della pagina Novità, solo chi è in `news_editors`): crea email + password per chi volete, con nota e scadenza facoltativa, rigenera la password, revoca l'accesso. Funzione Edge `academy-admin`. Gli account dell'ufficio vedono sempre il corso.
- Protocolli per professionisti (FPF, FPF entesi, MSD, MTP, Procedura neurologica): nel bucket `academy` (`docs/…`), non più in `docs/` del sito. I primi quattro hanno in fondo il **QR code** ai video dell'Academy (`#/video/msd|mtp|fpf|fpf-entesi`, elenco in `videos.json` nel bucket); **chi ha il Noleggio Prof li apre gratis** dall'area Pro dell'app: la funzione Edge `academy-doc` (verify_jwt = false) controlla che il seriale sia Noleggio Prof e abbinato a quel telefono (`phone_links`) e dà un link firmato di 10 minuti; per tutti gli altri il PDF passa dall'Academy (`academy/#/doc/<file>`). Il corso completo in PDF resta solo nell'Academy. Vedi `tools/protocolli/README.md`.
- **PDF del corso completo** (con QR code ai video): `docs/Equistasi-Academy-Easy-Start-corso-completo.pdf` nel bucket `academy`, scaricabile dal pulsante giallo nell'Academy dopo l'accesso. Se cambiano le lezioni va rigenerato e ricaricato.
- **Due corsi, acquistabili separatamente** (migrazione `20261207100000_academy_corsi.sql`): `academy_access` ha una riga per utente e per corso (`easy` | `neuro`); `academy_course_access('easy'|'neuro')` dice se l'utente vede il corso, e i file in `neuro/…` del bucket si scaricano solo con l'accesso `neuro`.
  - **Easy Start**: `/academy/` → `course.js`.
  - **Neuroriabilitazione · Protocollo MRS** (11 moduli dal manuale MRS Rev. 0.6, illustrazioni e tabelle incluse nel file, 8 casi, test finale con domande obbligatorie, attestato): `/academy/neuro/` (`<html data-course="neuro">`, stesso `accesso.js`) → `neuro/course.js` nel bucket. 59 €: prezzo `STRIPE_PRICE_ID_NEURO` se impostato, altrimenti importo fisso nella funzione..
  - PDF del corso Neuro: `neuro/docs/Equistasi-Academy-Neuroriabilitazione-corso-completo.pdf` nel bucket (pulsante giallo nella pagina del corso, solo con l'accesso neuro). Video del corso: `neuro/videos.json` (QR code nel PDF → `academy/neuro/#/video/<chiave>`; modulo 3 «Ventre muscolare o tendine?»: `mrs-ventre-tendine`). Se cambiano le lezioni va rigenerato e ricaricato.
  - Il Noleggio Prof dà accesso a **entrambi** i corsi; gli omaggi da `admin/academy.html` possono essere per uno o per entrambi. Un solo accesso (email e password) vale per tutti e due.
- **Inglese**: la lingua segue quella dell'app (`localStorage` `tp-lang`; se manca, la lingua del telefono) e si cambia con il pulsante IT/EN in alto o con `?lang=en`. Il corso inglese sta nel bucket in `en/course.js` e `neuro/en/course.js` (stessi moduli e stessi progressi della versione italiana), i titoli dei video in `en/videos.json` e `neuro/en/videos.json`; per un video inglese aggiungere `url_en` alla voce. I PDF inglesi stanno in `en/docs/` (Easy Start: protocolli FPF, FPF muscolo-tendine-entesi, MSD, MTP, procedura neurologica e corso completo) e `neuro/en/docs/` (corso completo Neuro), con nomi inglesi: `accesso.js` (`EN_PDF`) traduce i nomi italiani usati dal corso; se un PDF inglese manca nella mappa si apre quello italiano. Se cambia una lezione italiana va aggiornata anche quella inglese.
- Per modificare le lezioni: scaricare `course.js` dal bucket `academy`, modificarlo e ricaricarlo (Supabase → Storage), **non** rimetterlo nel repository.

## Equistasi Studio (reel con l'IA, solo ufficio)
[`admin/studio.html`](admin/studio.html): un agente (Claude, ChatGPT o Grok, a scelta) monta reel dalle foto; voce registrata e migliorata, sottotitoli, musica, esportazione MP4. Accesso con l'account dell'ufficio (`news_editors`).
- Montaggio, pulizia della voce ed esportazione avvengono nel browser (`admin/studio/`: `app.js` pagina, `agent.js` ciclo dell'agente, `render.js` disegno e MP4, `audio.js` voce e missaggio; `mp4-muxer.js` è una libreria MIT). Il lavoro resta salvato in quel browser. Usare Chrome o Edge su computer.
- Funzione Edge `studio-agent` (deploy con verify_jwt = false; su Supabase è una riga che importa `index.ts` da questo repository a un commit preciso: dopo una modifica va ripubblicata con il nuovo commit): istruzioni e strumenti dell'agente in `tools.ts`. Uno strumento nuovo va descritto lì ed eseguito in `agent.js`.
- **Higgsfield condiviso**: chi ha l'account preme «Collega Higgsfield» e autorizza una volta (OAuth, nessuna password); l'agente usa i suoi strumenti creativi (immagini, video, voci salvate, musica, ritocchi, preset, lavori già fatti). Le letture partono subito, tutto ciò che può costare va confermato; voce dell'ufficio: Julian, normale (`text2speech_v2`) o emozionale (`elevenlabs_v4` con indicazioni di tono), in `app.js`; bloccati in `higgsfield.ts` (`BLOCKED`): cancellare, pubblicare, condividere, abbonamento, social, siti, computer remoti; tetto giornaliero (100 crediti, modificabile solo da chi ha collegato l'account). Codice in `higgsfield.ts`, tabelle `studio_hf*` (migrazioni `20261224150000_studio_higgsfield.sql` e `20261224180000_studio_higgsfield_completo.sql`), token nel Vault.
- Segreti: `ANTHROPIC_API_KEY` (o quella del chatbot nel Vault), `OPENAI_API_KEY` per ChatGPT, `XAI_API_KEY` per Grok; modelli modificabili con `STUDIO_OPENAI_MODEL` e `STUDIO_XAI_MODEL`. Voce generata, pulizia professionale e sottotitoli precisi usano ElevenLabs: `ELEVENLABS_API_KEY` tra i segreti, o la chiave di ELYOU nel Vault (`compagnia_ELEVENLABS_API_KEY`); senza, quelle tre funzioni restano spente e i sottotitoli hanno tempi stimati.

## Struttura
| File | Contenuto |
|---|---|
| `index.html` | pagina dell'app |
| `js/body.js` | disegno SVG del corpo e dei muscoli (vista frontale e posteriore) |
| `js/data.js` | trigger point, zone di dolore, testi di applicazione Equistasi, segnali d'allarme |
| `js/app.js` | navigazione e interfaccia |
| `js/config.js` | indirizzo del webhook di verifica seriale |
| `make/` | scenario Make da importare per la verifica su Airtable |
| `sw.js`, `manifest.webmanifest` | installazione e uso offline |

### Aggiungere o modificare un muscolo
In `js/data.js` ogni muscolo ha `x` (punti di applicazione) e `zones` (ellissi `[cx, cy, rx, ry, rotazione]`, `p: 1` principale / `p: 0` secondaria) per la vista `front` e/o `back`. Le coordinate stanno sulla metà sinistra del disegno (viewBox 200×440); l'app le specchia per l'altro lato.

I testi di applicazione (`window.EQUISTASI`) vanno allineati al foglietto illustrativo ufficiale.

## Avvio locale
```
python3 -m http.server 8000
```
poi apri http://localhost:8000. Per pubblicarla basta attivare GitHub Pages sul repository.

> Il file `index` contiene il precedente prototipo di viewer 3D (richiede `human_muscles.glb`, non presente).

## ELYOU (app di compagnia)
In [`compagnia/`](compagnia/README.md): compagnia virtuale (donna o uomo) dolce, romantica, colta e aggiornata sulle notizie. 10 minuti gratis al giorno, Premium con abbonamento mensile Stripe. Funzione Edge `compagnia`, migrazione `20261211150000_compagnia.sql`.
