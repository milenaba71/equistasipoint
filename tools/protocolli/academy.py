"""Schede dei protocolli Equistasi(R) Academy - Easy Start (per professionisti sanitari).

Crea academy-<id>.html (stesso stile di pro.py); il PDF si crea con pro_pdf.js:
  HEADER="EQUISTASI® ACADEMY · EASY START · PROTOCOLLO FPF" REV="Rev. 1 – dicembre 2026" \
  node pro_pdf.js academy-fpf.html ../../docs/academy/Equistasi_Academy_FPF_IT.pdf
Accanto all'HTML servono logo.png e la cartella img/ con le tavole dei video Academy (msd_*, msds_*, fpf_*, fpfs_*, gin_*, ent_*, mtp_*).
I testi seguono i brief dei video Academy: nessun risultato terapeutico garantito, ipotesi da validare clinicamente.
"""
from pro import CSS

EXTRA = """
.figs { display: grid; grid-template-columns: 1fr 1fr; gap: 3mm; margin: 3mm 0; }
.figs .fig { margin: 0; }
.figs .fig img { height: 42mm; object-fit: cover; background: #fff; }
.fig.w img { height: 56mm; object-fit: cover; background: #fff; }
.refs { font-size: 8.4pt; color: #555772; }
"""


def fig(src, cap, wide=False):
    return f'<figure class="fig{" w" if wide else ""}"><img src="img/{src}.jpg" alt=""><figcaption>{cap}</figcaption></figure>'


def figs(*items):
    return '<div class="figs">' + ''.join(fig(s, c) for s, c in items) + '</div>'


def page(title, sub, kicker, meta, body, final, refs=''):
    m = ''.join(f'<div><b>{k}</b> {v}</div>' for k, v in meta)
    return f"""<!doctype html><html lang="it"><head><meta charset="utf-8"><title>{title}</title>
<style>{CSS}{EXTRA}</style></head><body>
<div class="cover"><div class="k">{kicker}</div><h1>{title}</h1><p class="sub">{sub}</p><div class="meta">{m}</div></div>
{body}
<div class="final">{final}{('<p class="refs"><b>Riferimenti:</b> ' + refs + '</p>') if refs else ''}
<p><b>Materiale formativo riservato ai professionisti sanitari.</b> Equistasi® è un dispositivo meccanico passivo: non emette luce né impulsi elettrici.
Le indicazioni vanno personalizzate sulla base della valutazione clinica e delle istruzioni d’uso del dispositivo.
Le immagini sono rappresentazioni didattiche schematiche.</p></div>
</body></html>"""


def h2(n, t):
    return f'<h2><span class="n">{n}</span>{t}</h2>'


K = 'Equistasi® Academy · Easy Start'

DOCS = {}

# ───────────── MSD ─────────────
DOCS['msd'] = page(
    'Protocollo <span>MSD</span> – Modulazione segmentaria del dolore',
    'Approccio metamerico e dermatomerico',
    K,
    [('Destinatari:', 'medici, fisioterapisti e professionisti della riabilitazione.'),
     ('Obiettivo:', 'favorire la modulazione dell’informazione dolorosa quando il dolore è il principale ostacolo al movimento, prima della rieducazione motoria.'),
     ('Dispositivi:', '2 – sede vertebrale e territorio dermatomerico correlato.')],
    h2(1, 'Razionale neurofisiologico') +
    '<p>La stimolazione somatosensoriale può influenzare l’elaborazione dell’informazione nocicettiva attraverso meccanismi di modulazione spinale e sovraspinale '
    '(modulazione somatosensoriale – <i>gate control</i>). Questo rappresenta il razionale neurofisiologico dell’approccio segmentario.</p>' +
    figs(('msd_1', 'Integrazione schematica delle afferenze nel corno posteriore del midollo spinale'),
         ('msd_2', 'Territorio dermatomerico correlato al livello vertebrale')) +
    h2(2, 'Procedura') +
    '<ol class="steps">'
    '<li><span><b>Valutazione del dolore.</b> Distribuzione del dolore, limitazione del movimento, intensità (NRS).</span></li>'
    '<li><span><b>Identificazione del livello vertebrale.</b> Palpazione delicata e progressiva delle apofisi spinose, confrontando la sensibilità dei livelli potenzialmente correlati alla sintomatologia: si sceglie il livello più sensibile e neuroanatomicamente compatibile.</span></li>'
    '<li><span><b>1° dispositivo – sede vertebrale.</b> Sulla proiezione cutanea del livello vertebrale selezionato.</span></li>'
    '<li><span><b>2° dispositivo – territorio dermatomerico.</b> Nel territorio periferico corrispondente, quando clinicamente appropriato.</span></li>'
    '<li><span><b>Rivalutazione.</b> Intensità del dolore e capacità di movimento.</span></li>'
    '</ol>' +
    figs(('msd_3', 'Palpazione vertebrale'), ('msd_4', '1. Sede vertebrale')) +
    '<div class="warn"><h3>Possibile sovrastimolazione</h3><p>In alcuni pazienti particolarmente sensibili può verificarsi un aumento del dolore, potenzialmente associato a una risposta eccessiva allo stimolo. '
    '<b>Dolore in aumento: rimuovere immediatamente il dispositivo vertebrale</b> e monitorare il paziente. Secondo l’esperienza applicativa il fastidio può attenuarsi nell’arco di pochi minuti; '
    'se persiste, sospendere completamente l’applicazione e rivalutare clinicamente il paziente.</p></div>' +
    h2(3, 'Dopo la modulazione: protocollo FPF') +
    '<p>Quando il dolore diventa maggiormente tollerabile, il professionista può passare alla facilitazione propriocettiva funzionale (FPF), selezionando i muscoli coinvolti nel movimento alterato '
    'e associando il dispositivo alla rieducazione dello schema motorio.</p>'
    '<div class="motto">MSD – MODULAZIONE DEL DOLORE › FPF – RECUPERO DELLA FUNZIONE</div>',
    '<p>Schema applicativo orientativo riservato ai professionisti sanitari. Da personalizzare sulla base della valutazione clinica e delle istruzioni d’uso. Protocollo da sottoporre a validazione clinica.</p>')

# ───────────── MSD GINOCCHIO ─────────────
DOCS['msd-ginocchio'] = page(
    'Protocollo <span>MSD</span> – Caso clinico: dolore al ginocchio',
    'Metamero · Dermatomero · Modulazione del dolore · Rivalutazione funzionale',
    K,
    [('Destinatari:', 'professionisti sanitari.'),
     ('Caso simulato:', 'dolore intenso al ginocchio mediale, limitazione articolare e contrazione muscolare protettiva. Priorità: modulazione del dolore.'),
     ('Dispositivi:', 'esattamente 2 – proiezione cutanea di L3 e punto di massimo dolore al ginocchio mediale.')],
    h2(1, 'Correlazione neuroanatomica') +
    '<p>Il protocollo MSD considera la possibile correlazione tra organizzazione neurologica segmentaria e territorio doloroso periferico: '
    'per il ginocchio mediale si valutano i livelli L3 e L4 e i rispettivi territori dermatomerici. '
    'Il livello vertebrale osseo di riferimento non coincide con il segmento midollare corrispondente; il dispositivo agisce sulla cute e non stimola direttamente il midollo spinale.</p>' +
    figs(('msdg_1', 'Caso clinico: flessione limitata e dolore al ginocchio'), ('msdg_2', 'Radici L3-L4 e territori dermatomerici (schema)')) +
    h2(2, 'Procedura') +
    '<ol class="steps">'
    '<li><span><b>Valutazione clinica</b> della distribuzione del dolore e della limitazione articolare.</span></li>'
    '<li><span><b>Palpazione</b> delicata delle apofisi spinose di L3 e L4: la valutazione clinica e palpatoria orienta la scelta del riferimento vertebrale (nel caso simulato L3, la più sensibile).</span></li>'
    '<li><span><b>1° dispositivo</b> sulla proiezione cutanea posteriore di L3, sulla linea mediana.</span></li>'
    '<li><span><b>2° dispositivo</b> sul punto di massimo dolore al ginocchio mediale, nel territorio dermatomerico clinicamente compatibile, per contribuire alla modulazione dell’informazione sensoriale periferica.</span></li>'
    '</ol>' +
    figs(('msdg_3', 'Palpazione schematica delle spinose: L3 evidenziata'), ('msdg_4', '1. Sede vertebrale – L3')) +
    '<div class="warn"><h3>Sicurezza e tollerabilità</h3><p><b>Aumento del dolore: sospendere l’applicazione.</b> In caso di aumento significativo del dolore, '
    'interrompere la stimolazione, rimuovere immediatamente i dispositivi e rivalutare clinicamente il paziente.</p></div>' +
    h2(3, 'Rivalutazione funzionale') +
    '<p>Quando il dolore diventa maggiormente tollerabile, rivalutare il movimento (flessione del ginocchio) e considerare il passaggio al protocollo FPF per la rieducazione dello schema motorio.</p>' +
    figs(('msdg_5', '2. Ginocchio mediale – territorio dermatomerico'), ('msdg_6', 'Rivalutazione della flessione del ginocchio')) +
    '<div class="motto">METAMERO · DERMATOMERO · MODULAZIONE DEL DOLORE · RIVALUTAZIONE</div>',
    '<p>Caso clinico simulato. Schema applicativo orientativo da sottoporre a validazione clinica specifica. Nessuna riduzione del dolore è da considerarsi garantita.</p>')

# ───────────── MSD SPALLA ─────────────
DOCS['msd-spalla'] = page(
    'Protocollo <span>MSD</span> – Dolore alla spalla e correlazione dermatomerica',
    'Localizza · Correla · Valuta · Rivaluta',
    K,
    [('Destinatari:', 'professionisti sanitari.'),
     ('Caso simulato:', 'dolore alla regione superiore della spalla destra, vicino all’articolazione acromion-claveare.'),
     ('Dispositivi:', '2 – proiezione cutanea del livello vertebrale cervicale selezionato con la palpazione e punto doloroso della spalla superiore.')],
    h2(1, 'Localizzazione del dolore') +
    '<p>Nel protocollo MSD la localizzazione precisa del dolore orienta la ricerca della possibile correlazione neurologica segmentaria. '
    'Alla spalla si distinguono tre regioni: <b>sovraclaveare</b>, <b>superiore della spalla</b>, <b>laterale di spalla e braccio</b>.</p>' +
    figs(('msds_1', 'Regioni della spalla destra: sovraclaveare, superiore, laterale'), ('msds_3', 'Caso simulato: dolore alla spalla superiore, territorio C4')) +
    h2(2, 'Correlazione dermatomerica') +
    '<table><tr><th>Dermatomero</th><th>Territorio prevalente</th></tr>'
    '<tr><td>C3</td><td>Collo e regione sovraclaveare</td></tr>'
    '<tr><td>C4</td><td>Base del collo e parte superiore della spalla (acromion-claveare)</td></tr>'
    '<tr><td>C5</td><td>Fascia sottoclaveare e superficie laterale del braccio</td></tr>'
    '<tr><td>C6</td><td>Avambraccio radiale e pollice</td></tr></table>'
    '<p class="small">I confini dei dermatomeri sono sfumati e in parte sovrapposti; la mappa è uno schema didattico. '
    'Nel caso simulato, dopo la valutazione clinica, C4 rappresenta un riferimento dermatomerico da approfondire.</p>' +
    fig('msds_2', 'Dermatomeri C3–C6, vista anteriore e posteriore (schema)', True) +
    h2(3, 'Procedura') +
    '<ol class="steps">'
    '<li><span><b>Valutazione clinica</b> della distribuzione del dolore, dell’intensità (NRS) e della limitazione del movimento.</span></li>'
    '<li><span><b>Palpazione</b> delicata e progressiva delle apofisi spinose cervicali: la valutazione neurologica e palpatoria orienta la scelta del livello. '
    'Il livello vertebrale osseo e il segmento midollare non coincidono; nessuna vertebra va considerata come causa del dolore.</span></li>'
    '<li><span><b>1° dispositivo</b> sulla linea mediana cervicale, sulla proiezione cutanea del livello selezionato.</span></li>'
    '<li><span><b>2° dispositivo</b> sul punto doloroso della spalla superiore, nel territorio dermatomerico clinicamente compatibile.</span></li>'
    '<li><span><b>Rivalutazione</b> del dolore e del movimento (abduzione della spalla).</span></li>'
    '</ol>' +
    figs(('msds_4', 'Palpazione schematica delle apofisi spinose cervicali'), ('msds_5', '1. Livello vertebrale selezionato · 2. Spalla superiore')) +
    '<div class="warn"><h3>Sicurezza e tollerabilità</h3><p><b>Aumento del dolore: interrompere l’applicazione.</b> In caso di aumento significativo del dolore, '
    'rimuovere i dispositivi (per primo quello vertebrale) e rivalutare clinicamente il paziente.</p></div>' +
    h2(4, 'Rivalutazione') +
    '<p>Non esiste un unico punto per il dolore alla spalla: la distribuzione della sintomatologia orienta il ragionamento clinico. '
    'Quando il dolore diventa maggiormente tollerabile, si può considerare il passaggio al protocollo FPF per la rieducazione dello schema motorio.</p>' +
    fig('msds_6', 'Rivalutazione dell’abduzione della spalla', True) +
    '<div class="motto">LOCALIZZA · CORRELA · VALUTA · RIVALUTA</div>',
    '<p>Caso clinico simulato. Razionale applicativo da sottoporre a validazione clinica specifica. Nessuna riduzione del dolore è da considerarsi garantita.</p>',
    'Mappa dei dermatomeri ridisegnata sulla tavola di riferimento fornita da Equistasi (F.H. Netter, Atlante di anatomia umana, Elsevier).')

# ───────────── FPF ─────────────
DOCS['fpf'] = page(
    'Protocollo <span>FPF</span> – Facilitazione propriocettiva funzionale',
    'Riprogrammazione dello schema motorio',
    K,
    [('Destinatari:', 'medici, fisioterapisti e professionisti della riabilitazione.'),
     ('Principio:', 'selezionare le strutture muscolari funzionalmente rilevanti per il gesto alterato, indipendentemente dalla sola localizzazione del dolore.'),
     ('Metodo:', 'VALUTA · INDIVIDUA · STIMOLA · RIEDUCA · RIVALUTA.')],
    h2(1, 'Alterazione dello schema motorio') +
    '<p>Il dolore e le disfunzioni neuromuscolari possono modificare le strategie di reclutamento muscolare, determinando co-contrazioni protettive, compensi e limitazioni funzionali del movimento. '
    'Alcuni muscoli possono lavorare eccessivamente, mentre altri possono non contribuire adeguatamente al gesto. Non è detto quindi che si debba intervenire sul muscolo che fa male o su quello che appare più contratto: '
    'occorre capire come il sistema nervoso sta organizzando quel movimento.</p>' +
    figs(('fpf_1', 'Alterazione della coordinazione e compensi'), ('fpf_6', 'Informazione propriocettiva e controllo del movimento')) +
    h2(2, 'Propriocezione e meccanismo Equistasi®') +
    '<p>Le informazioni provenienti dai fusi neuromuscolari, dagli organi tendinei del Golgi e dai recettori cutanei e articolari contribuiscono all’integrazione sensomotoria e al controllo del movimento. '
    'Equistasi®, attraverso la generazione autonoma di microvibrazioni meccaniche focali, fornisce uno stimolo somatosensoriale potenzialmente in grado di modulare l’elaborazione delle informazioni afferenti.</p>' +
    figs(('fpf_2', 'Fuso neuromuscolare'), ('fpf_3', 'Organo tendineo del Golgi')) +
    h2(3, 'Scelta delle sedi') +
    '<p>Analisi biomeccanica e neuromuscolare del gesto alterato: individuare <b>agonisti, antagonisti, sinergici e stabilizzatori</b> e scegliere i distretti funzionalmente rilevanti in base alla valutazione del paziente. '
    'Non è necessario applicare due dispositivi nello stesso distretto muscolare.</p>'
    '<div class="key"><b>Esempio – rotazione cervicale limitata verso destra.</b> Si analizzano i muscoli che partecipano fisiologicamente alla rotazione: per esempio lo splenio della testa destro, '
    'che contribuisce direttamente alla rotazione omolaterale, e il trapezio superiore, per il suo ruolo nel controllo cervico-scapolare. I punti non sono una configurazione obbligatoria.</div>' +
    figs(('fpf_5', 'Distretti funzionalmente rilevanti nella rotazione cervicale'), ('fpf_4', 'Dispositivo Equistasi® nelle dimensioni reali')) +
    h2(4, 'Rieducazione e rivalutazione') +
    '<ol class="steps">'
    '<li><span>Associare la stimolazione propriocettiva alla rieducazione del movimento: il paziente ripete il gesto lentamente, senza forzare, cercando di ridurre i compensi.</span></li>'
    '<li><span>Rivalutare ampiezza articolare, fluidità del movimento, coordinazione ed eventuale variazione del dolore.</span></li>'
    '<li><span>Lo stesso ragionamento vale per ogni distretto: cervicale, schiena, spalla, anca, ginocchio e caviglia.</span></li>'
    '</ol>'
    '<div class="motto">VALUTA · INDIVIDUA · STIMOLA · RIEDUCA · RIVALUTA</div>'
    '<p class="lead">Il dispositivo fornisce lo stimolo. Il professionista guida il recupero funzionale.</p>',
    '<p>Proposta tecnico-scientifica basata su un razionale neurofisiologico, da sottoporre a validazione clinica specifica. '
    'Le rappresentazioni neurofisiologiche sono schematiche e non indicano un’attivazione muscolare selettiva dimostrata.</p>')

# ───────────── FPF GINOCCHIO ─────────────
DOCS['fpf-ginocchio'] = page(
    'Protocollo <span>FPF</span> – Caso clinico: dolore al ginocchio',
    'Muscolo · Tendine · Punto doloroso',
    K,
    [('Destinatari:', 'medici, fisioterapisti e professionisti della riabilitazione.'),
     ('Dispositivi:', '3 – quadricipite femorale, tendine rotuleo, punto di massimo dolore.'),
     ('Attenzione:', 'il tendine quadricipitale (sopra la rotula) non è una sede di questo schema; il tendine rotuleo è sotto la rotula.')],
    h2(1, 'Il caso') +
    '<p>In presenza di dolore al ginocchio, il sistema nervoso può modificare il reclutamento muscolare e le strategie di controllo articolare, alterando lo schema motorio.</p>' +
    fig('gin_1', 'Flessione del ginocchio con regione dolorosa e limitazione del movimento', True) +
    h2(2, 'Le tre sedi di applicazione') +
    '<table><tr><th>Sede</th><th>Dove</th><th>Componente / razionale</th></tr>'
    '<tr><td>1. Quadricipite femorale</td><td>Proiezione cutanea del ventre muscolare, terzo medio anteriore della coscia</td><td>Componente muscolare: stimolo propriocettivo al distretto responsabile del controllo dell’apparato estensore</td></tr>'
    '<tr><td>2. Tendine rotuleo</td><td>Sotto il polo inferiore della rotula, tra rotula e tuberosità tibiale</td><td>Componente propriocettiva muscolo-tendinea: integra la stimolazione sensoriale dell’unità muscolo-tendinea</td></tr>'
    '<tr><td>3. Punto di massimo dolore</td><td>Regione mediale o laterale individuata con la valutazione clinica</td><td>Componente sensoriale: contribuire alla modulazione dell’informazione nocicettiva locale</td></tr></table>' +
    figs(('gin_2', '1. Quadricipite femorale'), ('gin_3', '2. Tendine rotuleo, sotto la rotula')) +
    figs(('gin_4', '3. Punto di massimo dolore (esempio mediale)'), ('gin_5', 'Configurazione completa: tre dispositivi')) +
    h2(3, 'Integrazione e riprogrammazione motoria') +
    '<p>La configurazione integra la componente muscolare, tendinea e dolorosa. La stimolazione propriocettiva viene associata alla rieducazione del movimento '
    '(flessione ed estensione controllate del ginocchio) e alla rivalutazione clinica. Non aggiungere ulteriori punti di applicazione.</p>'
    '<div class="motto">MUSCOLO · TENDINE · PUNTO DOLOROSO</div>',
    '<p>Schema applicativo derivato dall’esperienza professionale, da personalizzare e sottoporre a validazione clinica specifica. Nessun miglioramento terapeutico è da considerarsi garantito.</p>')

# ───────────── FPF SPALLA ─────────────
DOCS['fpf-spalla'] = page(
    'Protocollo <span>FPF</span> – Caso clinico: dolore alla spalla',
    'Riprogrammazione dello schema motorio',
    K,
    [('Destinatari:', 'medici, fisioterapisti e professionisti della riabilitazione.'),
     ('Caso simulato:', 'dolore alla spalla destra (NRS 4/10), abduzione attiva limitata a circa 85° con sollevamento compensatorio della spalla e alterato controllo scapolo-omerale.'),
     ('Dispositivi:', '3 – deltoide medio, punto scapolare (trapezio inferiore), processo coracoideo; dentato anteriore opzionale.')],
    h2(1, 'Analisi biomeccanica') +
    '<p>Nel protocollo FPF la priorità è individuare i muscoli coinvolti nel movimento alterato e analizzare le strategie di compensazione. '
    'Nell’abduzione si considerano il <b>deltoide</b>, la <b>cuffia dei rotatori</b>, il <b>trapezio</b> e il <b>dentato anteriore</b>, che insieme regolano il ritmo scapolo-omerale.</p>' +
    figs(('fpfs_1', 'Caso clinico: abduzione limitata con compenso di spalla'), ('fpfs_2', 'Deltoide, cuffia dei rotatori, trapezio, dentato anteriore')) +
    h2(2, 'Le sedi di applicazione') +
    '<table><tr><th>Sede</th><th>Dove</th><th>Razionale</th></tr>'
    '<tr><td>1. Deltoide medio</td><td>Ventre delle fibre acromiali, faccia laterale della spalla</td><td>Ruolo nell’abduzione dell’omero</td></tr>'
    '<tr><td>2. Punto scapolare – trapezio inferiore</td><td>Fibre ascendenti, tra le spinose toraciche e la radice della spina della scapola</td><td>Stabilizzazione e controllo dinamico della scapola</td></tr>'
    '<tr><td>3. Processo coracoideo</td><td>Sotto la clavicola, tra pettorale e bicipite (capo breve), sul punto doloroso alla pressione</td><td>Terzo possibile distretto di applicazione</td></tr>'
    '<tr><td>Opzionale – dentato anteriore</td><td>Parete laterale del torace</td><td>Rotazione superiore e stabilizzazione della scapola; solo se il fisioterapista lo ritiene necessario</td></tr></table>' +
    figs(('fpfs_3', '1. Deltoide medio'), ('fpfs_4', '2. Punto scapolare – trapezio inferiore')) +
    figs(('fpfs_5', '3. Processo coracoideo, tra pettorale e bicipite'), ('fpfs_6', 'Opzionale: dentato anteriore')) +
    '<div class="key"><b>Attenzione.</b> Non confondere il trapezio inferiore con il trapezio superiore. '
    'I punti sono orientativi e subordinati alla valutazione professionale; non è necessario applicare tutti i dispositivi in ogni paziente.</div>' +
    h2(3, 'Riprogrammazione dello schema motorio') +
    '<ol class="steps">'
    '<li><span>Associare la stimolazione propriocettiva alla rieducazione motoria: elevazione controllata del braccio, lenta e senza forzare, riducendo il sollevamento compensatorio della spalla.</span></li>'
    '<li><span>Rivalutare mobilità, coordinazione scapolo-omerale, compensi ed eventuale variazione del dolore.</span></li>'
    '</ol>' +
    fig('fpfs_7', 'Le sedi: deltoide medio, punto scapolare, processo coracoideo e dentato anteriore (opzionale)', True) +
    '<div class="motto">ANALISI BIOMECCANICA · STIMOLAZIONE PROPRIOCETTIVA · CONTROLLO SCAPOLO-OMERALE · RIEDUCAZIONE</div>',
    '<p>Caso clinico simulato. Punti applicativi orientativi, subordinati alla valutazione professionale e alla validazione clinica specifica del protocollo FPF. '
    'Le rappresentazioni sono schematiche e non indicano un’attivazione muscolare selettiva dimostrata. Nessun miglioramento terapeutico è da considerarsi garantito.</p>')

# ───────────── FPF ENTESI ─────────────
DOCS['fpf-entesi'] = page(
    'Protocollo <span>FPF</span> – Muscolo, tendine ed entesi',
    'Razionale scientifico della scelta applicativa',
    K,
    [('Destinatari:', 'professionisti sanitari.'),
     ('Concetto chiave:', 'la scelta applicativa non riguarda soltanto il muscolo, ma anche la regione anatomica dell’unità muscolo-tendinea.'),
     ('Esempio:', 'apparato estensore del ginocchio.')],
    h2(1, 'L’unità muscolo-tendinea') +
    '<p>Quattro regioni anatomiche con un diverso razionale applicativo: <b>ventre muscolare, giunzione muscolo-tendinea, tendine, entesi</b>. '
    'L’entesi (interfaccia tendine-osso) non va confusa con la giunzione muscolo-tendinea (transizione fibre muscolari-tendine).</p>' +
    fig('ent_1', 'Ventre muscolare (blu), giunzione muscolo-tendinea (verde acqua), tendine rotuleo, entesi sulla tuberosità tibiale (oro)', True) +
    '<table><tr><th>Regione</th><th>Recettori / funzione</th><th>Razionale applicativo</th></tr>'
    '<tr><td>Ventre muscolare</td><td>Fusi neuromuscolari: percezione della lunghezza e dell’allungamento muscolare</td><td>Reclutamento neuromuscolare e coordinazione</td></tr>'
    '<tr><td>Giunzione muscolo-tendinea</td><td>Organi tendinei del Golgi, in serie rispetto alle fibre, afferenze Ib: percezione di tensione e forza</td><td>Tensione e forza</td></tr>'
    '<tr><td>Tendine</td><td>Trasmette le forze muscolari e può veicolare lo stimolo meccanico all’unità muscolo-tendinea</td><td>Integrazione propriocettiva, informazione sensoriale articolare</td></tr>'
    '<tr><td>Entesi</td><td>Interfaccia tra tendine e osso (tuberosità tibiale)</td><td>Sensibilità inserzionale: da valutare in relazione alla sensibilità locale e al dolore inserzionale</td></tr></table>' +
    figs(('ent_2', 'Fusi neuromuscolari tra le fibre del ventre'), ('ent_3', 'Organi tendinei del Golgi e afferenze Ib')) +
    figs(('ent_4', 'Entesi: transizione tendine-osso'), ('ent_5', 'Dispositivo sulla proiezione dell’inserzione')) +
    h2(2, 'Integrazione funzionale') +
    '<p>Schema derivato dall’esperienza applicativa, con tre dispositivi: <b>1.</b> quadricipite femorale, <b>2.</b> tendine rotuleo (sotto la rotula, distinto dal tendine quadricipitale sopra la rotula), '
    '<b>3.</b> punto di massimo dolore, mediale oppure laterale; quindi movimento controllato di flessione ed estensione.</p>'
    '<p>La scelta della sede dipende dall’obiettivo funzionale. Le differenti applicazioni rappresentano ipotesi di modulazione sensoriale da verificare mediante rivalutazione clinica, '
    '<b>senza presumere una selettività recettoriale</b>: lo stimolo non è esclusivo dei fusi neuromuscolari o degli organi tendinei del Golgi.</p>' +
    fig('ent_6', 'Tre dispositivi: quadricipite, tendine rotuleo, punto di massimo dolore', True) +
    '<div class="motto">MUSCOLO · GIUNZIONE MUSCOLO-TENDINEA · TENDINE · ENTESI</div>'
    '<p class="lead" style="text-align:center">«Una diversa sede anatomica, un diverso razionale applicativo.»</p>',
    '<p>Razionale neurofisiologico e ipotesi applicative da sottoporre a validazione clinica specifica.</p>',
    'Proske U, Gandevia SC, 2012; Lee et al., 2014; Alfonsi et al., 2015.')

# ───────────── MTP ─────────────
DOCS['mtp'] = page(
    'Protocollo <span>MTP</span> – Modulazione dei trigger point miofasciali',
    'Dall’identificazione del trigger point alla modulazione somatosensoriale e alla rivalutazione funzionale',
    K,
    [('Destinatari:', 'fisioterapisti e professionisti sanitari.'),
     ('Sede:', 'proiezione cutanea del trigger point individuato con la palpazione.'),
     ('Metodo:', 'INDIVIDUA · STIMOLA · RIVALUTA.')],
    h2(1, 'Il trigger point miofasciale') +
    '<p>Il trigger point miofasciale è una regione ipersensibile, generalmente localizzata all’interno di una banda muscolare tesa, associata a dolore locale o riferito. '
    'Le alterazioni dell’attività neuromuscolare e la sensibilizzazione nocicettiva possono contribuire alla persistenza del dolore miofasciale e alla limitazione funzionale del movimento.</p>' +
    figs(('mtp_1', 'Banda tesa e regione circoscritta di ipersensibilità'), ('mtp_2', 'Distribuzione del dolore riferito')) +
    h2(2, 'Individuazione') +
    '<p>L’identificazione avviene attraverso la valutazione palpatoria: ricercare la banda muscolare tesa e verificare la riproduzione della sintomatologia abituale del paziente '
    '(palpazione – ipersensibilità – dolore riferito).</p>' +
    h2(3, 'Applicazione di Equistasi®') +
    '<p>Il dispositivo si applica sulla proiezione cutanea del trigger point. Attraverso la microvibrazione meccanica focale, l’applicazione propone di modulare l’elaborazione dell’informazione somatosensoriale e nocicettiva.</p>' +
    figs(('mtp_3', 'Dispositivo sulla proiezione cutanea del trigger point'), ('mtp_4', 'Relazione tra dispositivo, cute e muscolo sottostante')) +
    h2(4, 'Obiettivi funzionali e rivalutazione') +
    '<div class="cats"><div class="cat"><span class="b">1</span><b>Modulazione della sensibilità dolorosa</b>locale</div>'
    '<div class="cat"><span class="b">2</span><b>Controllo neuromuscolare</b>migliore tolleranza al movimento</div>'
    '<div class="cat"><span class="b">3</span><b>Recupero funzionale</b>condizioni favorevoli alla rieducazione</div></div>' +
    fig('mtp_5', 'Stimolazione sensoriale, controllo neuromuscolare e movimento', True) +
    '<div class="motto">INDIVIDUA · STIMOLA · RIVALUTA</div>',
    '<p>Proposta applicativa basata su un razionale neurofisiologico, da sottoporre a validazione clinica specifica. '
    'La risoluzione del trigger point non è un effetto dimostrato del dispositivo.</p>')

if __name__ == '__main__':
    for k, v in DOCS.items():
        open(f'academy-{k}.html', 'w', encoding='utf-8').write(v)
        print('academy-' + k + '.html')
