/* Fattori di rischio di infortunio dall'analisi del cammino e della corsa (soggetto sano che fa sport).
   - Legge i numeri già calcolati da js/gait.js (video di fronte o di lato, cammino o corsa) e li confronta con
     i fattori biomeccanici che la letteratura scientifica associa agli infortuni da sovraccarico.
   - Ogni fattore riporta: il dato misurato, la soglia indicativa, gli infortuni associati, il livello di evidenza
     (studio prospettico, caso-controllo/retrospettivo, studio biomeccanico) e le fonti.
   - Aggiunge i due fattori non biomeccanici più solidi (infortunio precedente, aumento brusco del carico).
   - Il risultato è un «profilo di attenzione» (basso / moderato / elevato), NON una probabilità di infortunio:
     le revisioni sistematiche (Ceyssens 2019) mostrano che i singoli fattori biomeccanici predicono poco da soli.
   Regole fisse, niente IA; i testi sono in italiano e inglese. */
(function () {
  const EN = () => window.LANG === 'en';
  const L = (it, en) => (EN() ? en : it);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ok = (v) => typeof v === 'number' && isFinite(v);
  const f1 = (v) => (EN() ? v.toFixed(1) : v.toFixed(1).replace('.', ','));
  const f0 = (v) => String(Math.round(v));

  /* ───────── fonti ───────── */
  const REFS = {
    bramah2018: { c: 'Bramah C, Preece SJ, Gill N, Herrington L. Is there a pathological gait associated with common soft tissue running injuries? Am J Sports Med 2018;46(12):3023-3031.', ev: 'R', u: 'https://pubmed.ncbi.nlm.nih.gov/30193080/',
      k: L('Caso-controllo, corridori con dolore femoro-rotuleo, bandelletta ileotibiale, sindrome da stress tibiale mediale o tendinopatia d’Achille contro corridori sani: la caduta controlaterale del bacino è la variabile più associata (ogni grado in più ≈ +80% di probabilità di appartenere al gruppo infortunato); anche tronco più inclinato in avanti, ginocchio più esteso e caviglia più flessa dorsalmente al contatto.',
        'Case-control, runners with patellofemoral pain, IT band syndrome, medial tibial stress syndrome or Achilles tendinopathy vs healthy runners: contralateral pelvic drop is the variable most associated (each extra degree ≈ +80% odds of being in the injured group); also more forward trunk lean, more extended knee and more dorsiflexed ankle at initial contact.') },
    dingenen2019: { c: 'Dingenen B, Malliaras P, Janssen T, Ceyssens L, Vanelderen R, Barton CJ. Two-dimensional video analysis can discriminate differences in running kinematics between recreational runners with and without running-related knee injury. Phys Ther Sport 2019;38:184-191.', ev: 'R', u: 'https://doi.org/10.1016/j.ptsp.2019.05.008',
      k: L('Con un semplice video 2D i corridori con dolore al ginocchio mostrano più caduta controlaterale del bacino e più adduzione dell’anca/femore nell’appoggio medio: il video da telefono distingue gli schemi a rischio.', 'With simple 2D video, runners with knee pain show more contralateral pelvic drop and more hip/femoral adduction at midstance: phone video can detect at-risk patterns.') },
    noehren2013: { c: 'Noehren B, Hamill J, Davis I. Prospective evidence for a hip etiology in patellofemoral pain. Med Sci Sports Exerc 2013;45(6):1120-1124.', ev: 'P', u: 'https://pubmed.ncbi.nlm.nih.gov/23274607/',
      k: L('400 corridrici sane seguite per 2 anni: chi ha poi sviluppato dolore femoro-rotuleo aveva, all’analisi iniziale, una maggiore adduzione dell’anca in appoggio (ginocchio che va verso l’interno).', '400 healthy female runners followed for 2 years: those who later developed patellofemoral pain had greater hip adduction in stance at baseline (knee moving inwards).') },
    noehren2007: { c: 'Noehren B, Davis I, Hamill J. Prospective study of the biomechanical factors associated with iliotibial band syndrome. Clin Biomech 2007;22(9):951-956.', ev: 'P', u: 'https://pubmed.ncbi.nlm.nih.gov/?term=Prospective+study+of+the+biomechanical+factors+associated+with+iliotibial+band+syndrome',
      k: L('Studio prospettico: le corridrici che hanno sviluppato la sindrome della bandelletta ileotibiale avevano più adduzione dell’anca e più rotazione interna del ginocchio.', 'Prospective study: female runners who developed IT band syndrome had greater hip adduction and knee internal rotation.') },
    hewett2005: { c: 'Hewett TE, Myer GD, Ford KR, et al. Biomechanical measures of neuromuscular control and valgus loading of the knee predict anterior cruciate ligament injury risk in female athletes: a prospective study. Am J Sports Med 2005;33(4):492-501.', ev: 'P', u: 'https://pubmed.ncbi.nlm.nih.gov/?term=Biomechanical+measures+of+neuromuscular+control+and+valgus+loading+of+the+knee+predict+anterior+cruciate+ligament+injury+risk+in+female+athletes',
      k: L('205 atlete controllate prima della stagione: chi si è rotta il crociato anteriore atterrava dal salto con circa 8° di valgo in più; il momento in valgo predice la lesione (sensibilità 78%, specificità 73%). Il valgo dinamico è il segnale da cercare anche nel cammino e nella corsa.', '205 female athletes screened pre-season: those who tore the ACL landed with about 8° more knee valgus; the valgus moment predicted injury (78% sensitivity, 73% specificity). Dynamic valgus is the sign to look for in walking and running too.') },
    luedke2016: { c: 'Luedke LE, Heiderscheit BC, Williams DSB, Rauh MJ. Influence of step rate on shin injury and anterior knee pain in high school runners. Med Sci Sports Exerc 2016;48(7):1244-1250.', ev: 'P', u: 'https://pubmed.ncbi.nlm.nih.gov/26818150/',
      k: L('68 corridori seguiti per una stagione: con cadenza ≤ 166 passi/min (velocità spontanea) il rischio di infortunio alla tibia era circa 6 volte quello di chi correva a ≥ 174 passi/min.', '68 runners followed for a season: with a step rate ≤ 166 steps/min (self-selected speed) the odds of a shin injury were about 6 times those of runners at ≥ 174 steps/min.') },
    heiderscheit2011: { c: 'Heiderscheit BC, Chumanov ES, Michalski MP, Wille CM, Ryan MB. Effects of step rate manipulation on joint mechanics during running. Med Sci Sports Exerc 2011;43(2):296-302.', ev: 'B', u: 'https://pubmed.ncbi.nlm.nih.gov/20581720/',
      k: L('Aumentare la cadenza del 5–10% a parità di velocità riduce l’allungamento del passo davanti al corpo e i carichi su anca e ginocchio.', 'Increasing step rate by 5–10% at the same speed reduces overstriding and hip and knee loading.') },
    malisoux2022: { c: 'Malisoux L, Gette P, Delattre N, Urhausen A, Theisen D. Spatiotemporal and ground-reaction force characteristics as risk factors for running-related injury: a secondary analysis of a randomized trial including 800+ recreational runners. Am J Sports Med 2022;50(2):537-544.', ev: 'P', u: 'https://pubmed.ncbi.nlm.nih.gov/35049407/',
      k: L('848 corridori amatori seguiti 6 mesi: cadenza, picco d’impatto e velocità di carico NON sono risultati fattori di rischio. Una sola misura non basta: serve il quadro complessivo.', '848 recreational runners followed for 6 months: step rate, impact peak and loading rate were NOT risk factors. One measure alone is not enough: the overall picture matters.') },
    souza2016: { c: 'Souza RB. An evidence-based videotaped running biomechanics analysis. Phys Med Rehabil Clin N Am 2016;27(1):217-236.', ev: 'B', u: 'https://pubmed.ncbi.nlm.nih.gov/?term=An+evidence-based+videotaped+running+biomechanics+analysis',
      k: L('Protocollo di analisi video 2D della corsa: al contatto la tibia dovrebbe essere verticale; caviglia davanti al ginocchio, piede molto inclinato e ginocchio poco flesso indicano un passo troppo lungo davanti al corpo (overstriding).', '2D running video protocol: at contact the tibia should be vertical; ankle ahead of the knee, a steep foot angle and little knee flexion indicate overstriding.') },
    davis2016: { c: 'Davis IS, Bowser BJ, Mullineaux DR. Greater vertical impact loading in female runners with medically diagnosed injuries: a prospective investigation. Br J Sports Med 2016;50(14):887-892.', ev: 'P', u: 'https://pubmed.ncbi.nlm.nih.gov/26644428/',
      k: L('249 corridrici seguite 2 anni: chi si è infortunato aveva velocità di carico verticale più alte; oltre 66 pesi corporei/s le probabilità di infortunio erano circa 2,7 volte. Contatto di tallone molto marcato e overstriding aumentano la velocità di carico.', '249 female runners followed for 2 years: those injured had higher vertical loading rates; above 66 body weights/s the odds of injury were about 2.7 times. A pronounced heel strike and overstriding raise the loading rate.') },
    napier2018: { c: 'Napier C, MacLean CL, Maurer J, Taunton JE, Hunt MA. Kinetic risk factors of running-related injuries in female recreational runners. Scand J Med Sci Sports 2018;28(10):2164-2172.', ev: 'P', u: 'https://pubmed.ncbi.nlm.nih.gov/?term=Kinetic+risk+factors+of+running-related+injuries+in+female+recreational+runners',
      k: L('74 corridrici in preparazione alla mezza maratona: la forza frenante al contatto (tipica dell’overstriding) è stata l’unico fattore di carico che predice l’infortunio.', '74 female runners training for a half marathon: peak braking force at contact (typical of overstriding) was the only kinetic variable predicting injury.') },
    meardon2014: { c: 'Meardon SA, Derrick TR. Effect of step width manipulation on tibial stress during running. J Biomech 2014;47(11):2738-2744.', ev: 'B', u: 'https://pubmed.ncbi.nlm.nih.gov/24935171/',
      k: L('Un passo più stretto (piede che atterra sulla linea mediana o la incrocia) aumenta le sollecitazioni sulla tibia; allargarlo le riduce. Utile per chi ha avuto fratture da stress della tibia.', 'A narrower step (foot landing on or across the midline) increases tibial stress; widening it reduces it. Useful for runners with a history of tibial stress injury.') },
    willems2005: { c: 'Willems TM, Witvrouw E, De Cock A, De Clercq D. Relationship between gait biomechanics and inversion sprains: a prospective study of risk factors. Gait Posture 2005;21(4):379-387.', ev: 'P', u: 'https://doi.org/10.1016/j.gaitpost.2004.04.002',
      k: L('223 studenti di educazione fisica seguiti nel tempo: chi ha avuto una distorsione in inversione della caviglia appoggiava il piede con il centro di pressione più laterale al contatto e con un tempo di contatto più lungo.', '223 physical education students followed prospectively: those who sprained the ankle in inversion landed with a more lateral centre of pressure at contact and a longer contact time.') },
    vanginckel2009: { c: 'Van Ginckel A, Thijs Y, Hesar NG, et al. Intrinsic gait-related risk factors for Achilles tendinopathy in novice runners: a prospective study. Gait Posture 2009;29(3):387-391.', ev: 'P', u: 'https://pubmed.ncbi.nlm.nih.gov/19042130/',
      k: L('Corridori principianti: chi ha sviluppato la tendinopatia d’Achille aveva un rotolamento del piede spostato verso l’esterno e una minore progressione in avanti del carico sotto il piede (spinta ridotta).', 'Novice runners: those who developed Achilles tendinopathy had a laterally directed foot roll-off and reduced forward progression of force under the foot (reduced push-off).') },
    neal2014: { c: 'Neal BS, Griffiths IB, Dowling GJ, et al. Foot posture as a risk factor for lower limb overuse injury: a systematic review and meta-analysis. J Foot Ankle Res 2014;7:55.', ev: 'P', u: 'https://doi.org/10.1186/s13047-014-0055-4',
      k: L('Revisione di 21 studi prospettici: il piede pronato è un fattore di rischio (piccolo) per la sindrome da stress tibiale mediale e, con evidenza limitata, per il dolore femoro-rotuleo.', 'Review of 21 prospective studies: a pronated foot is a (small) risk factor for medial tibial stress syndrome and, with limited evidence, for patellofemoral pain.') },
    backman2011: { c: 'Backman LJ, Danielson P. Low range of ankle dorsiflexion predisposes for patellar tendinopathy in junior elite basketball players: a 1-year prospective study. Am J Sports Med 2011;39(12):2626-2633.', ev: 'P', u: 'https://pubmed.ncbi.nlm.nih.gov/21917610/',
      k: L('75 giovani cestisti d’élite seguiti 1 anno: con flessione dorsale della caviglia < 36,5° il rischio di tendinopatia rotulea era 18–29% contro circa 2%.', '75 junior elite basketball players followed for 1 year: with ankle dorsiflexion < 36.5° the risk of patellar tendinopathy was 18–29% versus about 2%.') },
    schuermans2017: { c: 'Schuermans J, Van Tiggelen D, Palmans T, Danneels L, Witvrouw E. Deviating running kinematics and hamstring injury susceptibility in male soccer players: cause or consequence? Gait Posture 2017;57:270-277.', ev: 'P', u: 'https://pubmed.ncbi.nlm.nih.gov/?term=Deviating+running+kinematics+and+hamstring+injury+susceptibility+in+male+soccer+players',
      k: L('Calciatori analizzati nello sprint e seguiti nella stagione: chi si è stirato gli ischiocrurali aveva più antiversione del bacino e più inclinazione laterale del tronco nella fase di volo.', 'Soccer players analysed while sprinting and followed for the season: those who strained the hamstrings had more anterior pelvic tilt and more lateral trunk bending in swing.') },
    teng2014: { c: 'Teng HL, Powers CM. Sagittal plane trunk posture influences patellofemoral joint stress during running. J Orthop Sports Phys Ther 2014;44(10):785-792.', ev: 'B', u: 'https://pubmed.ncbi.nlm.nih.gov/25155651/',
      k: L('Un tronco un po’ inclinato in avanti riduce lo stress femoro-rotuleo; un tronco troppo inclinato sposta il lavoro su anca e caviglia: conta l’equilibrio, non un valore unico.', 'A slight forward trunk lean reduces patellofemoral stress; too much lean shifts the work to hip and ankle: balance matters, not a single value.') },
    zifchock2008: { c: 'Zifchock RA, Davis I, Higginson J, McCaw S, Royer T. Side-to-side differences in overuse running injury susceptibility: a retrospective study. Hum Mov Sci 2008;27(6):888-902.', ev: 'R', u: 'https://pubmed.ncbi.nlm.nih.gov/?term=Side-to-side+differences+in+overuse+running+injury+susceptibility',
      k: L('Le differenze tra destra e sinistra sono frequenti anche nei corridori sani e non indicano da sole il lato che si infortunerà: vanno lette insieme alla storia di infortuni.', 'Left-right differences are common even in healthy runners and do not by themselves indicate the side that will be injured: read them together with injury history.') },
    saragiotto2014: { c: 'Saragiotto BT, Yamato TP, Hespanhol Junior LC, et al. What are the main risk factors for running-related injuries? Sports Med 2014;44(8):1153-1163.', ev: 'P', u: 'https://pubmed.ncbi.nlm.nih.gov/24809248/',
      k: L('Revisione dei soli studi prospettici: il fattore di rischio più costante è un infortunio negli ultimi 12 mesi.', 'Review of prospective studies only: the most consistent risk factor is an injury in the previous 12 months.') },
    nielsen2014: { c: 'Nielsen RO, Parner ET, Nohr EA, et al. Excessive progression in weekly running distance and risk of running-related injuries: an association which varies according to type of injury. J Orthop Sports Phys Ther 2014;44(10):739-747.', ev: 'P', u: 'https://pubmed.ncbi.nlm.nih.gov/?term=Excessive+progression+in+weekly+running+distance+and+risk+of+running-related+injuries',
      k: L('Corridori principianti seguiti 1 anno: aumentare il chilometraggio settimanale di oltre il 30% in 2 settimane si associa a più infortuni da sovraccarico (rischio ≈ 1,6 volte, al limite della significatività).', 'Novice runners followed for 1 year: increasing weekly distance by more than 30% over 2 weeks was associated with more overuse injuries (hazard ≈ 1.6, borderline significance).') },
    ceyssens2019: { c: 'Ceyssens L, Vanelderen R, Barton C, Malliaras P, Dingenen B. Biomechanical risk factors associated with running-related injuries: a systematic review. Sports Med 2019;49(7):1095-1115.', ev: 'P', u: 'https://pubmed.ncbi.nlm.nih.gov/31028658/',
      k: L('Revisione sistematica degli studi prospettici: le prove che un singolo dato biomeccanico predica l’infortunio sono scarse e dipendono dalla popolazione e dal tipo di infortunio. L’analisi serve a individuare i fattori modificabili, non a «indovinare» l’infortunio.', 'Systematic review of prospective studies: evidence that a single biomechanical variable predicts injury is sparse and depends on the population and injury type. Analysis helps find modifiable factors, not «predict» the injury.') },
  };
  const EVL = () => ({ P: L('studi prospettici', 'prospective studies'), R: L('studi caso-controllo', 'case-control studies'), B: L('studi biomeccanici', 'biomechanical studies') });
  const EVW = { P: 1, R: 0.75, B: 0.5 };

  /* ───────── valutazione ───────── */
  // r = risultato di gait.js; view = 'fronte' | 'lato'; act = 'cammino' | 'corsa'; ctx = { inj, load }
  function assess(r, view, act, ctx) {
    const run = act === 'corsa'; const F = []; ctx = ctx || {};
    const side = { L: L('sinistro', 'left'), R: L('destro', 'right') };
    const worst = (a, b) => (ok(a) && (!ok(b) || a >= b) ? 'L' : 'R');
    const add = (o) => F.push(o);
    if (!r || !r.L || !r.R) return { factors: [], level: 'n', score: 0 };

    if (view !== 'lato') {
      // 1. caduta controlaterale del bacino
      const s = worst(r.L.drop, r.R.drop); const v = r[s].drop;
      if (ok(v)) add({ id: 'drop', sd: s, fl: v > 8 ? 'r' : v > 5 ? 'y' : 'g', ev: run ? 'R' : 'B',
        title: L('Caduta controlaterale del bacino', 'Contralateral pelvic drop'),
        val: f1(v) + '° (' + L('appoggio', 'stance') + ' ' + side[s] + ')', ref: '< 5°',
        inj: L('dolore femoro-rotuleo, bandelletta ileotibiale, sindrome da stress tibiale mediale, tendinopatia d’Achille', 'patellofemoral pain, IT band syndrome, medial tibial stress syndrome, Achilles tendinopathy'),
        why: L('Gli abduttori dell’anca dal lato in appoggio non tengono il bacino orizzontale: aumenta l’adduzione dell’anca e il carico sul ginocchio e sulla gamba. È il fattore più associato agli infortuni della corsa.', 'The hip abductors on the stance side do not keep the pelvis level: hip adduction and loading of knee and shin increase. It is the factor most associated with running injuries.')
          + (run ? '' : ' ' + L('Nel cammino è un indicatore indiretto: per lo sportivo ripetere la prova di corsa.', 'In walking it is an indirect indicator: for athletes repeat the running test.')),
        todo: L('Forza e controllo degli abduttori (medio gluteo): ponte laterale, appoggio monopodalico, step-down; riprova dopo 4–6 settimane.', 'Abductor strength and control (gluteus medius): side plank, single-leg stance, step-down; retest after 4–6 weeks.'),
        mus: ['gluteo_medio', 'gluteo_minimo', 'tensore_fascia_lata', 'quadrato_lombi'], refs: ['bramah2018', 'dingenen2019'] });
      // 2. valgo dinamico del ginocchio
      const kL = ok(r.L.knee) ? r.L.knee : NaN; const kR = ok(r.R.knee) ? r.R.knee : NaN; const sk = worst(kL, kR); const kv = r[sk].knee;
      if (ok(kv)) add({ id: 'valgus', sd: sk, fl: kv > 12 ? 'r' : kv > 8 ? 'y' : 'g', ev: 'P',
        title: L('Valgo dinamico del ginocchio', 'Dynamic knee valgus'),
        val: (kv > 0 ? f1(kv) + '° ' + L('valgo', 'valgus') : f1(-kv) + '° ' + L('varo', 'varus')) + ' (' + side[sk] + ')', ref: '< 8° ' + L('valgo', 'valgus'),
        inj: L('dolore femoro-rotuleo, bandelletta ileotibiale; nei salti e nei cambi di direzione lesione del crociato anteriore', 'patellofemoral pain, IT band syndrome; in jumps and cutting, ACL injury'),
        why: L('Nella risposta al carico il ginocchio va verso l’interno (adduzione e rotazione interna dell’anca, piede che cede in pronazione). Negli studi prospettici l’adduzione dell’anca precede il dolore femoro-rotuleo e la sindrome della bandelletta; il valgo all’atterraggio predice la lesione del crociato.', 'At loading response the knee moves inwards (hip adduction and internal rotation, foot collapsing into pronation). In prospective studies hip adduction precedes patellofemoral pain and IT band syndrome; landing valgus predicts ACL injury.'),
        todo: L('Rotatori esterni e abduttori dell’anca, controllo del piede; squat monopodalico davanti allo specchio; per sport con salti controllare anche l’atterraggio (test dei salti).', 'Hip external rotators and abductors, foot control; single-leg squat in front of a mirror; for jumping sports also check landing (jump test).'),
        mus: ['gluteo_medio', 'grande_gluteo', 'piriforme', 'adduttori', 'tibiale_posteriore'], refs: ['noehren2013', 'noehren2007', 'hewett2005', 'dingenen2019'] });
      // 3. tronco che si inclina lateralmente
      const sl = worst(r.L.lean, r.R.lean); const lv = r[sl].lean;
      if (ok(lv) && lv > 5) add({ id: 'lean', sd: sl, fl: lv > 8 ? 'r' : 'y', ev: run ? 'R' : 'B',
        title: L('Inclinazione laterale del tronco', 'Lateral trunk lean'), val: f1(lv) + '° (' + side[sl] + ')', ref: '< 5°',
        inj: L('sovraccarico dell’anca e del gluteo, stiramento degli ischiocrurali nello sprint', 'hip and gluteal overload, hamstring strain in sprinting'),
        why: L('Il tronco si sposta sopra l’arto in appoggio per compensare abduttori deboli o dolore: nasconde la caduta del bacino ma la indica. Nei calciatori più inclinazione del tronco nello sprint ha preceduto lo stiramento degli ischiocrurali.', 'The trunk shifts over the stance limb to compensate for weak abductors or pain: it masks pelvic drop but signals it. In soccer players more trunk bending in sprinting preceded hamstring strain.'),
        todo: L('Stabilità del tronco sul piano frontale (side plank), forza degli abduttori.', 'Frontal-plane trunk stability (side plank), abductor strength.'),
        mus: ['quadrato_lombi', 'gluteo_medio', 'obliqui_addome'], refs: ['schuermans2017', 'bramah2018'] });
      // 4. piede che incrocia la linea mediana (crossover)
      const cL = r.L.cross; const cR = r.R.cross;
      if (ok(cL) || ok(cR)) {
        const sc = ok(cL) && (!ok(cR) || cL <= cR) ? 'L' : 'R'; const cv = r[sc].cross; const lim = run ? 0.1 : 0.2;
        add({ id: 'cross', sd: sc, fl: cv < 0 ? 'r' : cv < lim ? 'y' : 'g', ev: 'B',
          title: L('Base d’appoggio stretta / piede che incrocia', 'Narrow base / crossover gait'),
          val: (cv < 0 ? L('incrocia la linea mediana', 'crosses the midline') : L('{v} della distanza tra le anche dalla linea mediana', '{v} of hip width from the midline').replace('{v}', f0(cv * 100) + '%')) + ' (' + side[sc] + ')',
          ref: run ? L('piede sotto l’anca, non oltre la linea mediana', 'foot under the hip, not past the midline') : L('≈ metà della distanza tra le anche', '≈ half of hip width'),
          inj: L('frattura da stress della tibia, sindrome da stress tibiale mediale, bandelletta ileotibiale', 'tibial stress fracture, medial tibial stress syndrome, IT band syndrome'),
          why: L('Se il piede atterra sulla linea mediana o la supera aumentano la flessione e la torsione della tibia e la tensione della bandelletta ileotibiale.', 'If the foot lands on or across the midline, tibial bending and torsion and IT band strain increase.'),
          todo: L('Indicazione «corri sui due binari»: allargare leggermente il passo; forza degli abduttori.', 'Cue «run on two rails»: slightly widen the step; abductor strength.'),
          mus: ['tensore_fascia_lata', 'gluteo_medio', 'adduttori'], refs: ['meardon2014'] });
      }
    } else {
      if (run) {
        // 5. cadenza
        const c = r.cadence;
        if (ok(c)) add({ id: 'cad', fl: c <= 166 ? 'r' : c < 172 ? 'y' : 'g', ev: 'P',
          title: L('Cadenza di corsa bassa', 'Low running cadence'), val: f0(c) + ' ' + L('passi/min', 'steps/min'), ref: '≥ 170 ' + L('passi/min (a velocità spontanea)', 'steps/min (self-selected speed)'),
          inj: L('dolore alla tibia (sindrome da stress tibiale mediale, fratture da stress), dolore anteriore del ginocchio', 'shin pain (medial tibial stress syndrome, stress fractures), anterior knee pain'),
          why: L('Con passi lenti e lunghi il piede atterra più avanti del corpo e aumentano i carichi su ginocchio e tibia. Nei giovani corridori ≤ 166 passi/min si è associato a circa 6 volte il rischio di infortunio alla tibia; in un grande studio su amatori la cadenza da sola non è risultata predittiva: va letta con l’overstriding.', 'With slow, long steps the foot lands further ahead of the body and knee and shin loading rises. In young runners ≤ 166 steps/min was associated with about 6 times the risk of shin injury; in a large study of recreational runners cadence alone was not predictive: read it together with overstriding.'),
          todo: L('Aumentare la cadenza del 5–10% con il metronomo, alla stessa velocità, per 4–6 settimane.', 'Increase cadence by 5–10% with a metronome, at the same speed, for 4–6 weeks.'),
          mus: [], refs: ['luedke2016', 'heiderscheit2011', 'malisoux2022'] });
        // 6. overstriding: tibia e ginocchio al contatto
        const tb = Math.max(ok(r.L.tibIC) ? r.L.tibIC : -99, ok(r.R.tibIC) ? r.R.tibIC : -99);
        const kn = Math.min(ok(r.L.kneeIC) ? r.L.kneeIC : 99, ok(r.R.kneeIC) ? r.R.kneeIC : 99);
        if (tb > -99 || kn < 99) {
          const flT = tb > 10 ? 'r' : tb > 6 ? 'y' : 'g'; const flK = kn < 99 ? (kn < 8 ? 'r' : kn < 15 ? 'y' : 'g') : 'g';
          const fl = flT === 'r' || flK === 'r' || (flT === 'y' && flK === 'y') ? 'r' : flT === 'y' || flK === 'y' ? 'y' : 'g';
          const os = Math.max(ok(r.L.osIC) ? r.L.osIC : -99, ok(r.R.osIC) ? r.R.osIC : -99);
          add({ id: 'over', fl, ev: 'R',
            title: L('Passo troppo lungo davanti al corpo (overstriding)', 'Overstriding'),
            val: [tb > -99 ? L('tibia al contatto', 'tibia at contact') + ' ' + f1(tb) + '°' : '', kn < 99 ? L('ginocchio al contatto', 'knee at contact') + ' ' + f1(kn) + '°' : '', os > -99 ? L('tallone davanti al bacino', 'heel ahead of pelvis') + ' ' + (r.metric ? f0(os * 100) + ' cm' : f1(os) + ' ' + L('gambe', 'legs')) : ''].filter(Boolean).join(' · '),
            ref: L('tibia ≈ verticale (≤ 6°), ginocchio flesso ≥ 15°', 'tibia ≈ vertical (≤ 6°), knee flexed ≥ 15°'),
            inj: L('dolore femoro-rotuleo, sindrome da stress tibiale mediale, fratture da stress, tendinopatia d’Achille', 'patellofemoral pain, medial tibial stress syndrome, stress fractures, Achilles tendinopathy'),
            why: L('Al contatto la caviglia è davanti al ginocchio e il ginocchio è quasi disteso: il piede frena il corpo, aumentano forza frenante e velocità di carico. Negli studi i corridori infortunati atterrano con ginocchio più esteso; la forza frenante ha predetto l’infortunio nelle corridrici.', 'At contact the ankle is ahead of the knee and the knee is almost straight: the foot brakes the body, braking force and loading rate rise. Injured runners land with a straighter knee; braking force predicted injury in female runners.'),
            todo: L('Aumentare la cadenza del 5–10%, «atterrare sotto il corpo», ginocchio morbido al contatto.', 'Increase cadence by 5–10%, «land under the body», soft knee at contact.'),
            mus: ['retto_femorale', 'ischiocrurali', 'tibiale_anteriore'], refs: ['bramah2018', 'souza2016', 'napier2018', 'heiderscheit2011'] });
        }
        // 7. appoggio del piede al contatto
        const fa = Math.max(ok(r.L.footIC) ? r.L.footIC : -99, ok(r.R.footIC) ? r.R.footIC : -99);
        if (fa > -99) {
          const strike = fa > 8 ? L('di tallone', 'rearfoot') : fa < -3 ? L('di avampiede', 'forefoot') : L('di mesopiede', 'midfoot');
          add({ id: 'foot', fl: fa > 20 ? 'y' : 'g', ev: 'P',
            title: L('Appoggio del piede al contatto', 'Foot strike at contact') + ': ' + strike, val: L('inclinazione del piede', 'foot angle') + ' ' + f1(fa) + '°', ref: L('< 20° (piede non troppo «a martello»)', '< 20° (foot not too steep)'),
            inj: fa > 20 ? L('fratture da stress, dolore alla tibia e al ginocchio (impatto)', 'stress fractures, shin and knee pain (impact)') : fa < -3 ? L('sovraccarico del polpaccio e del tendine d’Achille, metatarsi', 'calf, Achilles tendon and metatarsal overload') : L('nessun segnale particolare', 'no particular signal'),
            why: fa > 20 ? L('Un tallone molto marcato con il piede molto inclinato si accompagna a velocità di carico più alte, associate agli infortuni nelle corridrici.', 'A pronounced heel strike with a steep foot comes with higher loading rates, associated with injury in female runners.')
              : fa < -3 ? L('L’appoggio di avampiede riduce l’impatto ma sposta il lavoro su polpaccio e Achille: cambiarlo di colpo è un rischio.', 'Forefoot strike reduces impact but shifts work to calf and Achilles: changing it abruptly is a risk.')
                : L('Inclinazione del piede nei valori abituali.', 'Foot angle within usual values.'),
            todo: fa > 20 ? L('Lavorare sulla cadenza e sull’overstriding, non sul cambiare d’un tratto il tipo di appoggio.', 'Work on cadence and overstriding rather than abruptly changing foot strike.') : L('Se si cambia appoggio farlo gradualmente; forza del tricipite surale.', 'If changing strike, do it gradually; calf strength.'),
            mus: fa < -3 ? ['gastrocnemio', 'soleo'] : ['tibiale_anteriore'], refs: ['davis2016', 'souza2016'] });
        }
        // 8. tronco in avanti
        const tr = r.trunk;
        if (ok(tr) && (tr > 15 || tr < 2)) add({ id: 'trunk', fl: 'y', ev: 'R',
          title: tr > 15 ? L('Tronco molto inclinato in avanti', 'Marked forward trunk lean') : L('Tronco molto verticale', 'Very upright trunk'), val: f1(tr) + '°', ref: '≈ 5–15°',
          inj: tr > 15 ? L('sovraccarico di anca, ischiocrurali e Achille', 'hip, hamstring and Achilles overload') : L('dolore femoro-rotuleo (più carico sul ginocchio)', 'patellofemoral pain (more knee load)'),
          why: tr > 15 ? L('I corridori infortunati mostrano più inclinazione del tronco nell’appoggio medio; un tronco molto flesso sposta il lavoro su anca e caviglia.', 'Injured runners show more trunk lean at midstance; a very flexed trunk shifts the work to hip and ankle.') : L('Un tronco leggermente in avanti riduce lo stress femoro-rotuleo: da molto verticale il ginocchio lavora di più.', 'A slight forward lean reduces patellofemoral stress: very upright, the knee works harder.'),
          todo: L('Postura di corsa «alta» con leggera inclinazione in avanti dalle caviglie; mobilità dell’anca.', 'Tall running posture with a slight lean from the ankles; hip mobility.'),
          mus: tr > 15 ? ['ileopsoas', 'paravertebrali'] : ['retto_femorale', 'vasto_mediale'], refs: ['bramah2018', 'teng2014'] });
      }
      // 9. flessione dorsale della caviglia ridotta (cammino e corsa)
      const aL = r.L.ankle && r.L.ankle.max; const aR = r.R.ankle && r.R.ankle.max;
      if (!run && (ok(aL) || ok(aR))) {
        const sa = ok(aL) && (!ok(aR) || aL <= aR) ? 'L' : 'R'; const av = r[sa].ankle.max;
        add({ id: 'dorsi', sd: sa, fl: av < 0 ? 'r' : av < 4 ? 'y' : 'g', ev: 'P',
          title: L('Flessione dorsale della caviglia ridotta', 'Reduced ankle dorsiflexion'), val: f1(av) + '° (' + side[sa] + ')', ref: '≈ 10°',
          inj: L('tendinopatia rotulea, tendinopatia d’Achille, distorsioni di caviglia', 'patellar tendinopathy, Achilles tendinopathy, ankle sprains'),
          why: L('Se la tibia avanza poco sopra il piede il carico passa al tendine rotuleo e il tallone si stacca presto. Nei giovani cestisti una flessione dorsale limitata ha preceduto la tendinopatia rotulea.', 'If the tibia advances little over the foot, load shifts to the patellar tendon and the heel lifts early. In young basketball players limited dorsiflexion preceded patellar tendinopathy.'),
          todo: L('Misurare la flessione dorsale in carico (test ginocchio-muro); mobilità e allungamento di soleo e gastrocnemio.', 'Measure weight-bearing dorsiflexion (knee-to-wall test); soleus and gastrocnemius mobility.'),
          mus: ['soleo', 'gastrocnemio', 'popliteo'], refs: ['backman2011', 'vanginckel2009'] });
      }
      // 10. estensione dell'anca ridotta
      const hL = r.L.hip && r.L.hip.min; const hR = r.R.hip && r.R.hip.min;
      if (!run && (ok(hL) || ok(hR))) {
        const sh = ok(hL) && (!ok(hR) || hL >= hR) ? 'L' : 'R'; const hv = r[sh].hip.min;
        if (hv > -3) add({ id: 'hipext', sd: sh, fl: hv > 2 ? 'r' : 'y', ev: 'B',
          title: L('Estensione dell’anca ridotta a fine appoggio', 'Reduced hip extension in late stance'), val: f1(hv) + '° (' + side[sh] + ')', ref: '≈ −10°',
          inj: L('stiramento degli ischiocrurali, sovraccarico lombare e dei flessori dell’anca', 'hamstring strain, low back and hip flexor overload'),
          why: L('Se l’anca non si estende il bacino tende ad andare in antiversione e il passo si accorcia: nei calciatori più antiversione del bacino ha preceduto lo stiramento degli ischiocrurali.', 'If the hip does not extend, the pelvis tends to tilt anteriorly and the step shortens: in soccer players more anterior pelvic tilt preceded hamstring strain.'),
          todo: L('Test di Thomas; mobilità dei flessori dell’anca, forza del grande gluteo.', 'Thomas test; hip flexor mobility, gluteus maximus strength.'),
          mus: ['ileopsoas', 'retto_femorale', 'tensore_fascia_lata'], refs: ['schuermans2017'] });
      }
      // 11. lunghezza del passo asimmetrica
      if (ok(r.symLen) && r.symLen < 92) add({ id: 'symlen', fl: r.symLen < 85 ? 'r' : 'y', ev: 'R',
        title: L('Passi di lunghezza diversa', 'Unequal step length'), val: L('simmetria', 'symmetry') + ' ' + f0(r.symLen) + '%', ref: '≥ 92%',
        inj: L('segno di un deficit residuo (spesso dopo un infortunio)', 'sign of a residual deficit (often after an injury)'),
        why: L('Le asimmetrie da sole non indicano il lato che si infortunerà, ma spesso sono il segno di un infortunio precedente non del tutto recuperato, che è il fattore di rischio più solido.', 'Asymmetries alone do not indicate the side that will be injured, but often signal an incompletely recovered previous injury, which is the strongest risk factor.'),
        todo: L('Confrontare forza e mobilità dei due arti; ripetere la prova.', 'Compare strength and mobility of both limbs; repeat the test.'), mus: [], refs: ['zifchock2008', 'saragiotto2014'] });
    }
    // 12. appoggio asimmetrico (entrambi i video)
    if (ok(r.symStance) && r.symStance < 92) add({ id: 'symst', fl: r.symStance < 85 ? 'r' : 'y', ev: 'R',
      title: L('Carico asimmetrico tra destra e sinistra', 'Asymmetric loading left-right'), val: L('simmetria dell’appoggio', 'stance symmetry') + ' ' + f0(r.symStance) + '%', ref: '≥ 92%',
      inj: L('segno di un deficit residuo o di dolore in carico', 'sign of a residual deficit or pain on loading'),
      why: L('Un arto resta in carico meno tempo dell’altro. Nello sportivo sano è spesso la traccia di un infortunio precedente, che resta il fattore di rischio più costante.', 'One limb stays loaded for less time than the other. In healthy athletes it is often the trace of a previous injury, which remains the most consistent risk factor.'),
      todo: L('Indagare infortuni recenti; test di forza monopodalici (salti su una gamba, sollevamenti sulla punta).', 'Ask about recent injuries; single-leg strength tests (hops, calf raises).'), mus: [], refs: ['zifchock2008', 'malisoux2022', 'saragiotto2014'] });

    // fattori non biomeccanici
    if (ctx.inj) add({ id: 'inj', fl: 'r', ev: 'P', title: L('Infortunio negli ultimi 12 mesi', 'Injury in the past 12 months'), val: L('sì', 'yes'), ref: '—',
      inj: L('nuovo infortunio, spesso nella stessa sede', 'new injury, often at the same site'),
      why: L('È il fattore di rischio più costante negli studi prospettici: pesa più di qualsiasi angolo misurato.', 'It is the most consistent risk factor in prospective studies: it weighs more than any measured angle.'),
      todo: L('Ritorno graduale al carico; verificare che forza e simmetria siano recuperate.', 'Gradual return to load; check that strength and symmetry are restored.'), mus: [], refs: ['saragiotto2014'] });
    if (ctx.load) add({ id: 'load', fl: 'y', ev: 'P', title: L('Aumento rapido del carico di allenamento', 'Rapid increase in training load'), val: '> 30% / 2 ' + L('settimane', 'weeks'), ref: '< 10–30%',
      inj: L('infortuni da sovraccarico (tendini, ossa)', 'overuse injuries (tendons, bones)'),
      why: L('Aumentare il volume settimanale di oltre il 30% si associa a più infortuni da sovraccarico, soprattutto se coesistono gli schemi di movimento indicati sopra.', 'Increasing weekly volume by more than 30% is associated with more overuse injuries, especially combined with the movement patterns above.'),
      todo: L('Progressione graduale del volume; settimane di scarico.', 'Gradual volume progression; deload weeks.'), mus: [], refs: ['nielsen2014'] });

    // profilo di attenzione: somma pesata per livello di evidenza (non è una probabilità)
    const score = F.reduce((s, x) => s + (x.fl === 'r' ? 2 : x.fl === 'y' ? 1 : 0) * EVW[x.ev], 0);
    const level = !F.length ? 'n' : score >= 4 ? 'r' : score >= 1.5 ? 'y' : 'g';
    F.sort((a, b) => ({ r: 0, y: 1, g: 2 }[a.fl] - { r: 0, y: 1, g: 2 }[b.fl]) || EVW[b.ev] - EVW[a.ev]);
    return { factors: F, level, score, run };
  }

  // Niente semafori e niente «basso / moderato / elevato»: un colore qui verrebbe letto come una previsione.
  // Il riquadro dice solo quanti fattori sono fuori dal riferimento; ogni fattore ha un'etichetta a parole.
  const outN = (a) => a.factors.filter((x) => x.fl !== 'g').length;
  const levelTitle = (a) => (a.level === 'n' ? L('Dati insufficienti', 'Insufficient data') : outN(a) ? L('Fattori da approfondire: {n}', 'Factors to look into: {n}').replace('{n}', outN(a)) : L('Nessun fattore da approfondire tra quelli misurati', 'No factor to look into among those measured'));
  const levelText = (a) => (a.level === 'n' ? L('Servono almeno 4–5 passi interi visibili per valutare i fattori.', 'At least 4–5 full visible steps are needed to assess the factors.')
    : outN(a) ? L('Sono fattori che gli studi associano agli infortuni da sovraccarico. Si possono modificare con esercizi mirati, vanno ricontrollati nel tempo e letti dal professionista insieme a carico di allenamento, recupero e infortuni precedenti.', 'These are factors that studies associate with overuse injuries. They can be changed with targeted exercise, should be rechecked over time and read by the professional together with training load, recovery and previous injuries.')
      : L('Tra i fattori misurabili con questo video nessuno è fuori dal riferimento. Ripetere la prova a inizio stagione e nei periodi di carico.', 'Among the factors measurable with this video none is outside the reference. Repeat the test at the start of the season and in heavy training periods.'));
  const TAG = (fl) => (fl === 'g' ? L('nel riferimento', 'within reference') : L('fuori dal riferimento', 'outside reference'));
  const LIMITS = () => L('Come leggere: la scheda elenca i fattori del movimento fuori dal riferimento, con la forza delle prove scientifiche per ciascuno. Non è la probabilità di infortunarsi: gli infortuni dipendono da più cause (carico di allenamento, recupero, infortuni precedenti, forza) e le revisioni sistematiche mostrano che nessun singolo dato del movimento basta a predirli. Serve a individuare i fattori modificabili e a seguirli nel tempo.',
    'How to read: the card lists the movement factors outside the reference, with the strength of the scientific evidence for each. It is not the probability of getting injured: injuries have several causes (training load, recovery, previous injuries, strength) and systematic reviews show that no single movement measure predicts them. It helps find modifiable factors and track them over time.');
  const NOT_MEASURED = (view, run) => (view === 'lato'
    ? L('Con il video di fronte si misurano anche caduta del bacino, valgo del ginocchio e piede che incrocia: sono i fattori con le prove più solide.', 'The front video also measures pelvic drop, knee valgus and crossover: the factors with the strongest evidence.')
    : run ? L('Con il video di lato si misurano anche cadenza, overstriding, appoggio del piede e tronco.', 'The side video also measures cadence, overstriding, foot strike and trunk.')
      : L('Per lo sportivo la prova di corsa (di fronte e di lato) è più informativa del cammino: la maggior parte degli studi riguarda la corsa.', 'For athletes the running test (front and side) is more informative than walking: most studies concern running.'));

  function musLinks(ids) {
    const all = window.MUSCLES || [];
    const out = ids.map((id) => all.find((m) => m.id === id)).filter(Boolean);
    return out.length ? out.map((m) => '<a href="#/m/' + m.id + '">' + esc(m.name) + '</a>').join(', ') : '';
  }
  function refList(ids) { return ids.map((id) => REFS[id]).filter(Boolean); }
  function refShort(id) { const x = REFS[id]; if (!x) return ''; const m = x.c.match(/^([A-Za-zÀ-ÿ' -]+?)\s[A-Z]{1,3}[,.].*?(\d{4});/); return m ? m[1] + ' ' + m[2] : x.c.slice(0, 30); }

  function html(entry) {
    const view = entry.view || 'fronte'; const act = entry.act || 'cammino';
    const a = assess(entry.r, view, act, entry.ctx);
    const shown = a.factors.filter((x) => x.fl !== 'g' || ['drop', 'valgus', 'cad', 'over'].includes(x.id));
    const used = []; a.factors.forEach((x) => x.refs.forEach((id) => { if (!used.includes(id)) used.push(id); })); if (!used.includes('ceyssens2019')) used.push('ceyssens2019');
    return '<div class="gt-read gt-risk"><h3>🛡️ ' + L('Rischio di infortunio nello sport', 'Sports injury risk') + '</h3>' +
      '<p class="small muted" style="margin:0 0 8px">' + L('Fattori del movimento che gli studi scientifici associano agli infortuni da sovraccarico, letti sui numeri di questa prova.', 'Movement factors that scientific studies associate with overuse injuries, read from the numbers of this test.') + ' ' + (act === 'corsa' ? L('Prova di corsa.', 'Running test.') : L('Prova di cammino.', 'Walking test.')) + '</p>' +
      '<div class="gt-risk-level"><b>' + levelTitle(a) + '</b><span>' + levelText(a) + '</span></div>' +
      shown.map((x) => '<div class="gt-pat gt-rf"><h4>' + esc(x.title) + ' <small class="gt-ev gt-tag">' + TAG(x.fl) + '</small> <small class="gt-ev ev-' + x.ev + '">' + EVL()[x.ev] + '</small></h4>' +
        '<p><b>' + L('Misura', 'Measured') + ':</b> ' + esc(x.val) + ' · <span class="muted">' + L('rif.', 'ref.') + ' ' + esc(x.ref) + '</span></p>' +
        '<p><b>' + L('Infortuni associati', 'Associated injuries') + ':</b> ' + esc(x.inj) + '</p>' +
        '<p><b>' + L('Perché', 'Why') + ':</b> ' + esc(x.why) + '</p>' +
        '<p><b>' + L('Cosa fare', 'What to do') + ':</b> ' + esc(x.todo) + '</p>' +
        (x.mus.length && x.fl !== 'g' ? '<p><b>' + L('Trigger point da controllare', 'Trigger points to check') + ':</b> ' + musLinks(x.mus) + '</p>' : '') +
        '<p class="small muted">' + L('Fonti', 'Sources') + ': ' + x.refs.map(refShort).map(esc).join('; ') + '</p></div>').join('') +
      '<p class="small muted" style="margin:8px 0 0">' + esc(NOT_MEASURED(view, act === 'corsa')) + '</p>' +
      '<p class="small muted" style="margin:6px 0 0">' + esc(LIMITS()) + '</p>' +
      '<details class="gt-refs"><summary>📚 ' + L('Evidenze scientifiche ({n} studi)', 'Scientific evidence ({n} studies)').replace('{n}', used.length) + '</summary><ol>' +
      refList(used).map((x) => '<li><a href="' + esc(x.u) + '" target="_blank" rel="noopener">' + esc(x.c) + '</a><br><small><b>' + EVL()[x.ev] + '.</b> ' + esc(x.k) + '</small></li>').join('') + '</ol></details></div>';
  }

  // per il PDF: testi semplici
  function pdfData(entry) {
    const a = assess(entry.r, entry.view || 'fronte', entry.act || 'cammino', entry.ctx);
    const shown = a.factors.filter((x) => x.fl !== 'g' || ['drop', 'valgus', 'cad', 'over'].includes(x.id));
    const used = []; a.factors.forEach((x) => x.refs.forEach((id) => { if (!used.includes(id)) used.push(id); })); if (!used.includes('ceyssens2019')) used.push('ceyssens2019');
    const all = window.MUSCLES || []; const mn = (ids) => ids.map((id) => (all.find((m) => m.id === id) || {}).name).filter(Boolean).join(', ');
    return {
      title: L('Rischio di infortunio nello sport', 'Sports injury risk'), level: 'n', levelTitle: levelTitle(a), levelText: levelText(a),
      items: shown.map((x) => ({ fl: '', title: x.title + ' - ' + TAG(x.fl) + ' (' + EVL()[x.ev] + ')', lines: [[L('Misura', 'Measured'), x.val + ' - ' + L('rif.', 'ref.') + ' ' + x.ref], [L('Infortuni associati', 'Associated injuries'), x.inj], [L('Perché', 'Why'), x.why], [L('Cosa fare', 'What to do'), x.todo]].concat(x.mus.length && x.fl !== 'g' ? [[L('Trigger point da controllare', 'Trigger points to check'), mn(x.mus)]] : []).concat([[L('Fonti', 'Sources'), x.refs.map(refShort).join('; ')]]) })),
      limits: LIMITS(), refsTitle: L('Bibliografia', 'References'), refs: refList(used).map((x) => x.c),
    };
  }

  /* ───────── come usare Equistasi in base al risultato ─────────
   * Segue i tre percorsi del corso (Area professionisti → Protocolli):
   * - FPF (facilitazione propriocettiva funzionale): il risultato riguarda il movimento, quindi è il metodo principale.
   *   Dal fattore alterato ai muscoli che devono lavorare (agonisti e stabilizzatori): dispositivo sul ventre del muscolo,
   *   esercizi attivi lenti e controllati con il dispositivo applicato, poi si ripete il test;
   * - protocollo «Propriocezione e controllo motorio» (C7 e soleo) come base;
   * - MTP: muscoli antagonisti o di compenso, solo se alla palpazione hanno un trigger point che riproduce il dolore;
   * - MSD: solo se c'è dolore intenso, irradiato o segmentario (valutazione del professionista).
   * Le finalità sono ipotesi da verificare ripetendo la prova, come dicono i documenti del corso. */
  const FPF = () => ({
    drop: { t: [['gluteo_medio', L('stabilizzatore: tiene il bacino orizzontale quando sei in appoggio', 'stabiliser: keeps the pelvis level in stance')]],
      ex: [L('Appoggio su una gamba con il bacino orizzontale, 3 × 30 s', 'Single-leg stance with a level pelvis, 3 × 30 s'), L('Ponte laterale, 3 × 20–30 s', 'Side plank, 3 × 20–30 s'), L('Step-down lento da un gradino, 3 × 10', 'Slow step-down from a step, 3 × 10')] },
    valgus: { t: [['gluteo_medio', L('agonista: abduce l’anca e tiene il ginocchio in linea', 'agonist: abducts the hip and keeps the knee aligned')], ['grande_gluteo', L('agonista: ruota l’anca all’esterno e frena il ginocchio che va verso l’interno', 'agonist: rotates the hip outwards and stops the knee from moving inwards')]],
      ex: [L('Squat su una gamba davanti allo specchio, ginocchio sopra il secondo dito del piede, 3 × 8 lenti', 'Single-leg squat in front of a mirror, knee over the second toe, 3 × 8 slow'), L('Passi laterali con elastico sopra le ginocchia, 3 × 12', 'Lateral band walks, band above the knees, 3 × 12')] },
    lean: { t: [['gluteo_medio', L('stabilizzatore del bacino dal lato in appoggio', 'pelvic stabiliser on the stance side')], ['obliqui_addome', L('stabilizzatore del tronco', 'trunk stabiliser')]],
      ex: [L('Appoggio su una gamba con il tronco verticale, 3 × 30 s', 'Single-leg stance with an upright trunk, 3 × 30 s'), L('Marcia sul posto lenta davanti allo specchio, spalle orizzontali', 'Slow marching on the spot in front of a mirror, shoulders level')] },
    cross: { t: [['gluteo_medio', L('stabilizzatore: controlla l’adduzione dell’anca, così il piede non va verso la linea mediana', 'stabiliser: controls hip adduction, so the foot does not move to the midline')]],
      ex: [L('Cammino o corsa lenta con i piedi ai due lati di una linea a terra', 'Slow walking or running with the feet either side of a line on the floor'), L('Appoggio su una gamba, 3 × 30 s', 'Single-leg stance, 3 × 30 s')] },
    dorsi: { t: [['tibiale_anteriore', L('agonista: porta in su il piede (flessione dorsale)', 'agonist: lifts the foot (dorsiflexion)')]],
      ex: [L('Ginocchio al muro con il tallone a terra, 3 × 10 per lato', 'Knee-to-wall with the heel down, 3 × 10 per side'), L('Sollevamenti sulla punta con discesa lenta, 3 × 12', 'Calf raises with a slow lowering, 3 × 12')] },
    hipext: { t: [['grande_gluteo', L('agonista: estende l’anca nella spinta', 'agonist: extends the hip during push-off')]],
      ex: [L('Ponte su due e poi su una gamba, 3 × 10', 'Bridge on two and then one leg, 3 × 10'), L('Affondo indietro lento, 3 × 8 per lato', 'Slow reverse lunge, 3 × 8 per side')] },
  });
  const MOTOR = ['drop', 'valgus', 'lean', 'cross', 'symlen', 'symst'];
  function plan(entry) {
    const a = assess(entry.r, entry.view || 'fronte', entry.act || 'cammino', entry.ctx);
    if (a.level === 'n') return null;
    const out = a.factors.filter((x) => x.fl !== 'g');
    const sideTxt = { L: L('sinistro', 'left'), R: L('destro', 'right') };
    const all = window.MUSCLES || []; const has = (id) => all.find((m) => m.id === id);
    const tr = (x) => (window.T ? window.T(x) : x);
    const sideOf = (sides) => (sides.length === 1 ? sideTxt[sides[0]] : sides.length ? L('entrambi i lati', 'both sides') : '');
    // FPF: muscoli da attivare
    const map = FPF(); const fw = {}; const ex = [];
    out.forEach((x) => {
      const f = map[x.id]; if (!f) return;
      const wt = (x.fl === 'r' ? 2 : 1) * EVW[x.ev];
      f.t.forEach(([id, role], i) => {
        if (!has(id)) return;
        const o = fw[id] || (fw[id] = { id, p: 0, sides: [], roles: [] });
        o.p += wt * (1 - i * 0.2); if (x.sd && !o.sides.includes(x.sd)) o.sides.push(x.sd); if (!o.roles.includes(role)) o.roles.push(role);
      });
      f.ex.forEach((e) => { if (!ex.includes(e)) ex.push(e); });
    });
    const fpf = Object.values(fw).sort((p, q) => q.p - p.p).slice(0, 3).map((o) => ({ id: o.id, name: has(o.id).name, side: sideOf(o.sides), role: o.roles[0] }));
    // MTP: muscoli collegati ai fattori che non sono già tra quelli da attivare (antagonisti, compensi)
    const mw = {};
    out.forEach((x) => (x.mus || []).forEach((id, i) => {
      if (!has(id) || fw[id]) return;
      const o = mw[id] || (mw[id] = { id, p: 0, sides: [] });
      o.p += (x.fl === 'r' ? 2 : 1) * EVW[x.ev] * (1 - i * 0.15); if (x.sd && !o.sides.includes(x.sd)) o.sides.push(x.sd);
    }));
    const mtp = Object.values(mw).sort((p, q) => q.p - p.p).slice(0, 3).map((o) => ({ id: o.id, name: has(o.id).name, side: sideOf(o.sides) }));
    const prot = (window.APP_PROTOCOLS || []).find((p) => p.id === 'propriocezione');
    const motor = out.some((x) => MOTOR.includes(x.id));
    const sch = (window.EQUISTASI && window.EQUISTASI.schedule) || {};
    const pro = !!(window.EqPro && window.EqPro.isPro && window.EqPro.isPro());
    return {
      none: !out.length, motor, fpf, ex: ex.slice(0, 4), mtp, pro,
      prot: prot ? { id: prot.id, title: tr(prot.title), sub: tr(prot.subtitle), why: motor
        ? L('Consigliato come base: tra i fattori ci sono segni di controllo motorio (bacino, ginocchio, tronco o differenza tra i lati).', 'Recommended as a base: the factors include signs of motor control (pelvis, knee, trunk or side-to-side difference).')
        : out.length ? L('Utile come base per propriocezione e controllo del movimento.', 'Useful as a base for proprioception and movement control.')
          : L('Facoltativo: nessun fattore è fuori dal riferimento. Si può usare nei periodi di carico più intenso o prima delle gare.', 'Optional: no factor is outside the reference. It can be used in heavier training periods or before competitions.') } : null,
      fpfIntro: L('Il risultato riguarda il movimento: il metodo principale è la facilitazione propriocettiva funzionale (FPF). Il dispositivo va sul ventre del muscolo che deve lavorare di più (la parte centrale e carnosa) e si tiene mentre fai gli esercizi: la stimolazione propriocettiva, associata al movimento attivo, serve a favorire l’attivazione e il controllo di quel muscolo.', 'The result concerns movement: the main method is functional proprioceptive facilitation (FPF). The device goes on the belly of the muscle that needs to work more (the central, fleshy part) and is worn while you exercise: proprioceptive stimulation, combined with active movement, aims to favour activation and control of that muscle.'),
      fpfHow: L('Esercizi lenti e controllati, senza dolore, con il dispositivo applicato. Prima e dopo la seduta ripeti lo stesso gesto (per esempio l’appoggio su una gamba davanti allo specchio) per vedere come risponde.', 'Slow, controlled, pain-free exercises with the device applied. Before and after the session repeat the same movement (for example single-leg stance in front of a mirror) to see how it responds.'),
      mtpTxt: L('Solo se alla palpazione trovi un trigger point che riproduce il dolore abituale: sono muscoli che possono essere tesi o fare da compenso. Se il punto non è dolente, non serve trattarlo.', 'Only if palpation finds a trigger point that reproduces the usual pain: these muscles may be tight or compensating. If the point is not tender, there is no need to treat it.'),
      msdTxt: L('Se c’è dolore intenso, irradiato o che segue un territorio preciso (per esempio dalla schiena alla gamba), il professionista valuta prima il percorso MSD (vertebra e dermatomero) e passa agli esercizi FPF quando il dolore è più tollerabile.', 'If there is intense or radiating pain, or pain following a specific territory (for example from the back to the leg), the professional first considers the MSD pathway (vertebra and dermatome) and moves on to FPF exercise once pain is more tolerable.'),
      schedule: (ex.length ? L('Per gli esercizi FPF applica il dispositivo poco prima di iniziare e tienilo per tutta la seduta. In generale: ', 'For FPF exercise apply the device shortly before starting and keep it on for the whole session. In general: ') : '') + tr(sch.summary || ''), remove: tr(sch.removeEarly || ''),
      retest: L('Ripeti l’analisi del cammino dopo 4–6 settimane, nelle stesse condizioni (stessa scarpa, velocità e inquadratura): è il modo per verificare se i fattori migliorano.', 'Repeat the gait analysis after 4–6 weeks under the same conditions (same shoes, speed and framing): this is how to check whether the factors improve.'),
      note: L('Indicazioni orientative ricavate dai fattori misurati e dai percorsi Equistasi: le finalità sono ipotesi da verificare, non una diagnosi né una prescrizione. Segui le istruzioni d’uso e, se hai dolore o un infortunio, il professionista che ti segue.', 'Indicative suggestions derived from the measured factors and the Equistasi pathways: the goals are hypotheses to be verified, not a diagnosis or prescription. Follow the instructions for use and, if you have pain or an injury, the professional who follows you.'),
    };
  }
  function useHtml(entry) {
    const p = plan(entry); if (!p) return '';
    const step = (h, b) => '<li><b>' + h + '</b><br>' + b + '</li>';
    const mLink = (m) => '<a href="#/m/' + m.id + '">' + esc(m.name) + '</a>' + (m.side ? ' · <b>' + esc(L('lato', 'side')) + ' ' + esc(m.side) + '</b>' : '');
    const more = (href, t) => (p.pro ? ' <a class="small" href="' + href + '">' + esc(t) + ' ›</a>' : '');
    const items = [];
    if (p.fpf.length) items.push(step(esc(L('Attiva i muscoli durante gli esercizi (FPF)', 'Activate the muscles during exercise (FPF)')),
      '<span class="small">' + esc(p.fpfIntro) + '</span><br>' +
      p.fpf.map((m) => '• ' + mLink(m) + ' · ' + esc(L('sul ventre del muscolo', 'on the muscle belly')) + ' <span class="muted small">(' + esc(m.role) + ')</span><br>').join('') +
      '<b class="small">' + esc(L('Esercizi da fare con il dispositivo applicato', 'Exercises to do with the device applied')) + ':</b><br>' + p.ex.map((e) => '• ' + esc(e) + '<br>').join('') +
      '<span class="small">' + esc(p.fpfHow) + '</span>' + more('#/pro/razionale', L('Metodo FPF', 'FPF method'))));
    if (p.prot) items.push(step(esc(L('Protocollo di base', 'Base protocol')) + ': <a href="#/protocollo/' + p.prot.id + '">' + esc(p.prot.title) + '</a> <span class="muted">(' + esc(p.prot.sub) + ')</span>', esc(p.prot.why)));
    if (p.mtp.length) items.push(step(esc(L('Trigger point, solo se dolenti (MTP)', 'Trigger points, only if tender (MTP)')),
      p.mtp.map((m) => '• ' + mLink(m) + '<br>').join('') + '<span class="small">' + esc(p.mtpTxt) + '</span>' + more('#/pro/mtp', L('Protocollo MTP', 'MTP protocol'))));
    if (!p.none) items.push(step(esc(L('Se c’è dolore (MSD)', 'If there is pain (MSD)')), '<span class="small">' + esc(p.msdTxt) + '</span>' + more('#/pro/msd', L('Protocollo MSD', 'MSD protocol'))));
    if (p.schedule) items.push(step(esc(L('Quanto tenerlo', 'How long to wear it')), esc(p.schedule) + ' ' + esc(p.remove)));
    items.push(step(esc(L('Ricontrolla', 'Recheck')), esc(p.retest)));
    return '<div class="gt-read gt-use"><h3>🎯 ' + L('Come usare Equistasi in base a questo risultato', 'How to use Equistasi based on this result') + '</h3>' +
      '<ol class="steps">' + items.join('') + '</ol>' +
      '<p class="small muted" style="margin:6px 0 0">' + esc(p.note) + '</p></div>';
  }
  function usePdf(entry) {
    const p = plan(entry); if (!p) return null;
    const mt = (m) => '- ' + m.name + (m.side ? ', ' + L('lato', 'side') + ' ' + m.side : '');
    const items = [];
    if (p.fpf.length) items.push([L('Attiva i muscoli durante gli esercizi (FPF)', 'Activate the muscles during exercise (FPF)'),
      [p.fpfIntro].concat(p.fpf.map((m) => mt(m) + ', ' + L('sul ventre del muscolo', 'on the muscle belly') + ' (' + m.role + ')'), [L('Esercizi da fare con il dispositivo applicato', 'Exercises to do with the device applied') + ':'], p.ex.map((e) => '- ' + e), [p.fpfHow]).join('\n')]);
    if (p.prot) items.push([L('Protocollo di base', 'Base protocol') + ': ' + p.prot.title + ' (' + p.prot.sub + ')', p.prot.why]);
    if (p.mtp.length) items.push([L('Trigger point, solo se dolenti (MTP)', 'Trigger points, only if tender (MTP)'), p.mtp.map(mt).concat([p.mtpTxt]).join('\n')]);
    if (!p.none) items.push([L('Se c’è dolore (MSD)', 'If there is pain (MSD)'), p.msdTxt]);
    if (p.schedule) items.push([L('Quanto tenerlo', 'How long to wear it'), p.schedule + ' ' + p.remove]);
    items.push([L('Ricontrolla', 'Recheck'), p.retest]);
    return { title: L('Come usare Equistasi in base a questo risultato', 'How to use Equistasi based on this result'), items, note: p.note };
  }

  window.EqGaitRisk = { assess, html, pdfData, plan, useHtml, usePdf, REFS };
})();
