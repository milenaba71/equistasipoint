"use strict";
/* Equistasi Academy · accesso riservato.
   - Account con email e password (Supabase Auth, chiamate REST senza librerie).
   - Il corso si apre solo dopo il pagamento (Stripe, funzione Edge «academy-pay») o con un accesso omaggio
     creato dall'ufficio (admin/academy.html, funzione Edge «academy-admin»).
   - Le lezioni (course.js) e i PDF NON sono nel sito pubblico: stanno nel bucket privato «academy» di Supabase
     e si scaricano con il token dell'utente; le regole del database li danno solo a chi ha accesso. */
(function () {
  const CFG = window.APP_CONFIG || {};
  const SB = CFG.supabaseUrl;
  const KEY = CFG.pointKey;
  const HERE = location.origin + location.pathname;
  const STORE = "academy-auth"; // un solo accesso per tutti i corsi dell'Academy
  // Corso della pagina: <html data-course="neuro"> per Neuroriabilitazione, altrimenti Easy Start
  const COURSE = document.documentElement.dataset.course === "neuro" ? "neuro" : "easy";
  const INFO = {
    easy: {
      file: "course.js", name: "Easy Start", login: "Il percorso Easy Start è riservato agli iscritti. Accedi con l’email e la password del tuo account.",
      list: ["15 moduli: dal dispositivo all’autonomia professionale", "Attestato di completamento a fine percorso", "Protocolli FPF, MSD e MTP con i PDF", "Casi clinici con video e verifiche di apprendimento", "Accesso con il tuo account, da computer e smartphone"],
      lead: "Accesso unico al percorso formativo per professionisti sanitari.",
    },
    neuro: {
      file: "neuro/course.js", name: "Neuroriabilitazione", login: "Il corso specialistico Neuroriabilitazione · Protocollo MRS è riservato agli iscritti. Accedi con l’email e la password del tuo account Academy.",
      list: ["11 moduli: strategie MRS, spasticità, ventre muscolare o tendine, Parkinson, sclerosi multipla, ictus, lesioni midollari, atassie, controllo posturale", "Illustrazioni topografiche, tempi degli studi e misure di esito", "Video, 8 casi clinici commentati e test finale", "Attestato di completamento a fine percorso", "Accesso con il tuo account, da computer e smartphone"],
      lead: "Corso specialistico per professionisti sanitari, separato da Easy Start: si acquista a parte.",
    },
  }[COURSE];
  const $ = (id) => document.getElementById(id);
  const gate = $("gate");

  /* ---------- sessione ---------- */
  let sess = null;
  try { sess = JSON.parse(localStorage.getItem(STORE) || "null"); } catch (e) { sess = null; }
  function keep(d) {
    sess = { access_token: d.access_token, refresh_token: d.refresh_token,
      expires_at: d.expires_at || Math.floor(Date.now() / 1000) + Number(d.expires_in || 3600),
      email: (d.user && d.user.email) || (sess && sess.email) || "" };
    try { localStorage.setItem(STORE, JSON.stringify(sess)); } catch (e) { /* storage non disponibile */ }
  }
  function drop() { sess = null; try { localStorage.removeItem(STORE); } catch (e) { /* niente */ } }

  async function api(path, opt) {
    opt = opt || {};
    const h = Object.assign({ apikey: KEY, "Content-Type": "application/json" }, opt.headers || {});
    if (opt.auth) h.Authorization = "Bearer " + (await token());
    const res = await fetch(SB + path, { method: opt.method || (opt.body ? "POST" : "GET"), headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined });
    if (opt.raw) return res;
    let data = null; try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) { const err = new Error((data && (data.msg || data.error_description || data.message || data.error)) || ("Errore " + res.status)); err.status = res.status; err.code = data && (data.error_code || data.code); throw err; }
    return data;
  }
  async function token() {
    if (!sess) throw Object.assign(new Error("login"), { status: 401 });
    if (sess.expires_at - 60 < Date.now() / 1000) {
      try { keep(await api("/auth/v1/token?grant_type=refresh_token", { body: { refresh_token: sess.refresh_token } })); }
      catch (e) { drop(); throw Object.assign(new Error("login"), { status: 401 }); }
    }
    return sess.access_token;
  }

  /* ---------- ritorno dai link email (conferma account, nuova password) ---------- */
  let recovery = false, notice = "";
  const hp = new URLSearchParams(location.hash.slice(1));
  if (hp.get("access_token")) {
    keep({ access_token: hp.get("access_token"), refresh_token: hp.get("refresh_token"), expires_in: hp.get("expires_in") });
    recovery = hp.get("type") === "recovery";
    if (hp.get("type") === "signup") notice = "Email confermata: benvenuto!";
    history.replaceState(null, "", HERE + location.search);
  } else if (hp.get("error_description")) {
    notice = "Il link non è più valido: " + hp.get("error_description").replace(/\+/g, " ");
    history.replaceState(null, "", HERE + location.search);
  }
  /* ---------- Noleggio Prof: l'Academy è inclusa ----------
     Dall'app (stesso sito) il seriale e il codice del telefono sono già in memoria; dalle app per iPhone/Android
     arrivano nell'indirizzo (#prof=SERIALE~TELEFONO), si salvano qui e si tolgono subito dall'indirizzo.
     Il controllo vero lo fa il server (academy-pay, azione «prof»). */
  const pm = /^#prof=([\w-]{1,40})~([\w-]{8,80})$/.exec(location.hash);
  if (pm) {
    try { localStorage.setItem("academy-prof", JSON.stringify({ serial: pm[1], phone: pm[2] })); } catch (e) { /* niente */ }
    history.replaceState(null, "", HERE + location.search);
  }
  function profCreds() {
    try {
      const a = JSON.parse(localStorage.getItem("academy-prof") || "null");
      if (a && a.serial && a.phone) return a;
      const serial = localStorage.getItem("tp-serial") || "", phone = localStorage.getItem("eq-phone-id") || "";
      if (serial && phone && localStorage.getItem("tp-pro") === "1") return { serial, phone };
    } catch (e) { /* niente */ }
    return null;
  }
  /* Accesso con il seriale del Noleggio Prof, senza account: i file del corso arrivano con un link firmato
     dalla funzione academy-doc, che controlla seriale e telefono abbinato (o codice demo privato). */
  let prof = null;
  async function profSigned(path, c) {
    c = c || prof;
    const res = await fetch(SB + "/functions/v1/academy-doc", { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ serial: c.serial, phone: c.phone, path }), cache: "no-store" });
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.url) throw Object.assign(new Error(res.status === 403 ? "Il seriale non risulta un Noleggio Prof attivo su questo telefono." : "File non disponibile."), { status: res.status });
    return d.url;
  }
  async function tryProf() {
    const c = profCreds();
    if (!c) return false;
    try { await profSigned(INFO.file, c); } catch (e) { return false; }
    prof = c; return true;
  }
  // un file del bucket: con l'account (sessione) o con il seriale Prof
  async function bucketFile(path) {
    if (prof) return fetch(await profSigned(path), { cache: "no-store" });
    return api("/storage/v1/object/authenticated/academy/" + path, { auth: true, raw: true });
  }
  async function profAccess() {
    const c = profCreds();
    if (!c) return false;
    try {
      const res = await api("/functions/v1/academy-pay", { auth: true, body: { action: "prof", course: COURSE, serial: c.serial, phone: c.phone }, raw: true });
      const d = await res.json().catch(() => ({}));
      return res.ok && d.access === true;
    } catch (e) { return false; }
  }

  const qp = new URLSearchParams(location.search);
  const payState = qp.get("pagamento"), paySession = qp.get("session_id");
  if (payState) history.replaceState(null, "", HERE + location.hash);

  /* ---------- interfaccia ---------- */
  function el(tag, text, cls) { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; }
  function field(label, type, id, auto) {
    const w = el("label", undefined, "fld"); w.append(el("span", label));
    const i = el("input"); i.type = type; i.id = id; i.required = true; if (auto) i.autocomplete = auto;
    if (type === "password") i.minLength = 8;
    w.append(i); return w;
  }
  function btn(text, fn, cls) { const b = el("button", text, "btn " + (cls || "")); b.type = "button"; b.onclick = fn; return b; }
  function msg(text, kind) { const m = el("p", text, "gate-msg " + (kind || "")); m.setAttribute("role", kind === "ko" ? "alert" : "status"); return m; }
  function screen(title, lead, parts) {
    gate.hidden = false; $("course").hidden = true;
    const c = el("div", undefined, "gate-card");
    c.append(el("span", "Equistasi Academy · Area riservata", "eyebrow"), el("h2", title));
    if (lead) c.append(el("p", lead, "muted"));
    if (notice) { c.append(msg(notice, "ok")); notice = ""; }
    parts.forEach((p) => p && c.append(p));
    gate.replaceChildren(c);
    const f = c.querySelector("input"); if (f) f.focus();
  }
  function busy(form, on) { form.querySelectorAll("button,input").forEach((x) => { x.disabled = on; }); }
  function form(fields, submitText, onSubmit) {
    const f = el("form"); f.noValidate = false;
    fields.forEach((x) => f.append(x));
    const out = el("div"); const s = el("button", submitText, "btn primary"); s.type = "submit";
    f.append(s, out);
    f.onsubmit = async (ev) => {
      ev.preventDefault(); out.replaceChildren(); busy(f, true);
      try { await onSubmit(out); } catch (e) { out.replaceChildren(msg(italian(e), "ko")); } finally { busy(f, false); }
    };
    return f;
  }
  function italian(e) {
    const m = String((e && e.message) || e);
    if (/invalid login credentials/i.test(m)) return "Email o password non corrette.";
    if (/email not confirmed/i.test(m)) return "Devi prima confermare l’email: apri il link che ti abbiamo inviato.";
    if (/already registered|already been registered|user_already_exists/i.test(m)) return "Questa email è già registrata: accedi o recupera la password.";
    if (/password should be|weak/i.test(m)) return "Password troppo debole: almeno 8 caratteri, meglio con lettere e numeri.";
    if (/rate limit|too many/i.test(m)) return "Troppi tentativi: riprova tra qualche minuto.";
    if (/failed to fetch|network/i.test(m)) return "Connessione assente: controlla internet e riprova.";
    return m;
  }
  const v = (id) => $(id).value.trim();

  function showLogin() {
    screen("Accedi", INFO.login, [
      form([field("Email", "email", "g-email", "email"), field("Password", "password", "g-pass", "current-password")], "Accedi", async () => {
        keep(await api("/auth/v1/token?grant_type=password", { body: { email: v("g-email"), password: $("g-pass").value } }));
        await check();
      }),
      profCreds() ? msg("Il seriale del tuo Noleggio Prof non risulta attivo su questo telefono: apri l’Academy dall’app Equistasi Point, nella sezione Strumenti per il professionista, con il dispositivo abbinato. Oppure accedi con il tuo account.", "ko")
        : msg("Hai il Noleggio Prof? L’Academy è inclusa: aprila dall’app Equistasi Point, nella sezione Strumenti per il professionista. Si entra con il seriale del dispositivo, senza password.", "ok"),
      el("hr"),
      linkRow([["Non hai un account? Registrati", showSignup], ["Password dimenticata?", showForgot]]),
    ]);
  }
  function showSignup() {
    const consent = el("label", undefined, "chk");
    const cb = el("input"); cb.type = "checkbox"; cb.id = "g-ok"; cb.required = true;
    consent.append(cb, el("span", "Sono un professionista sanitario e accetto che l’email sia usata per l’accesso al corso e per la ricevuta del pagamento."));
    screen("Crea il tuo account", "Registrati con email e password, poi completa l’acquisto per aprire il corso.", [
      form([field("Email", "email", "g-email", "email"), field("Password (almeno 8 caratteri)", "password", "g-pass", "new-password"), field("Ripeti la password", "password", "g-pass2", "new-password"), consent], "Registrati", async (out) => {
        if ($("g-pass").value !== $("g-pass2").value) throw new Error("Le due password non coincidono.");
        if (!cb.checked) throw new Error("Per continuare conferma la dichiarazione.");
        const d = await api("/auth/v1/signup?redirect_to=" + encodeURIComponent(HERE), { body: { email: v("g-email"), password: $("g-pass").value } });
        if (d && d.access_token) { keep(d); await check(); return; }
        if (d && d.user && Array.isArray(d.user.identities) && !d.user.identities.length) throw new Error("already registered");
        out.replaceChildren(msg("Ti abbiamo inviato un’email: apri il link per confermare l’account, poi torna qui e accedi.", "ok"));
      }),
      el("hr"),
      linkRow([["Hai già un account? Accedi", showLogin]]),
    ]);
  }
  function showForgot() {
    screen("Recupera la password", "Inserisci l’email del tuo account: ti inviamo un link per scegliere una nuova password.", [
      form([field("Email", "email", "g-email", "email")], "Invia il link", async (out) => {
        await api("/auth/v1/recover?redirect_to=" + encodeURIComponent(HERE), { body: { email: v("g-email") } });
        out.replaceChildren(msg("Se l’email è registrata riceverai il link entro pochi minuti (controlla anche lo spam).", "ok"));
      }),
      el("hr"),
      linkRow([["Torna all’accesso", showLogin]]),
    ]);
  }
  function showNewPassword() {
    screen("Nuova password", "Scegli la nuova password del tuo account.", [
      form([field("Nuova password (almeno 8 caratteri)", "password", "g-pass", "new-password"), field("Ripeti la password", "password", "g-pass2", "new-password")], "Salva la password", async () => {
        if ($("g-pass").value !== $("g-pass2").value) throw new Error("Le due password non coincidono.");
        await api("/auth/v1/user", { method: "PUT", auth: true, body: { password: $("g-pass").value } });
        recovery = false; notice = "Password aggiornata.";
        await check();
      }),
    ]);
  }
  function linkRow(items) {
    const r = el("p", undefined, "gate-links");
    items.forEach(([t, fn]) => { const a = el("a", t); a.href = "#"; a.onclick = (e) => { e.preventDefault(); fn(); }; r.append(a); });
    return r;
  }

  async function pay(action) {
    const res = await api("/functions/v1/academy-pay", { auth: true, body: { action, course: COURSE, session_id: paySession || undefined }, raw: true });
    const d = await res.json().catch(() => ({}));
    if (res.status === 503) throw new Error("Il pagamento online non è ancora attivo. Scrivi a Equistasi per l’iscrizione.");
    if (res.status === 401) { drop(); showLogin(); throw new Error("Accedi di nuovo."); }
    if (!res.ok) throw new Error("Pagamento non disponibile al momento" + (d.message ? ": " + d.message : "") + ".");
    return d;
  }
  function showPaywall(extra) {
    const out = el("div");
    const buy = btn("Acquista l’accesso al corso", async () => {
      buy.disabled = true; out.replaceChildren(msg("Apertura della pagina di pagamento sicuro…"));
      try { const d = await pay("checkout"); if (d.access) return check(); rememberHash(); location.href = d.url; }
      catch (e) { out.replaceChildren(msg(italian(e), "ko")); buy.disabled = false; }
    }, "primary");
    const verify = btn("Ho già pagato: verifica", async () => {
      verify.disabled = true; out.replaceChildren(msg("Verifica del pagamento…"));
      try { const d = await pay("confirm"); if (d.access) return check(); out.replaceChildren(msg("Non troviamo ancora un pagamento completato per questo account. Se hai appena pagato riprova tra un minuto.", "ko")); }
      catch (e) { out.replaceChildren(msg(italian(e), "ko")); }
      verify.disabled = false;
    }, "alt");
    const list = el("ul", undefined, "gate-list");
    INFO.list.forEach((t) => list.append(el("li", t)));
    screen("Sblocca " + INFO.name, INFO.lead + " Il prezzo e il pagamento sicuro (carta, Apple Pay, Google Pay) sono sulla pagina di Stripe; riceverai la ricevuta via email.", [
      extra, list, row(buy, verify), out,
      el("p", "Hai il Noleggio Prof? L’Academy è inclusa: aprila dall’app Equistasi Point, nella sezione Strumenti per il professionista, con questo account.", "gate-msg"),
      el("hr"), account(),
    ]);
    // anche dalla pagina di pagamento si vedono entrambi i corsi (es. chi ha già l'altro)
    coursesPanel(false).then((p) => { const c = gate.querySelector(".gate-card"); if (c) { p.classList.add("in-gate"); c.insertBefore(p, c.lastElementChild.previousElementSibling); } }).catch(() => {});
  }
  function row() { const r = el("div", undefined, "gate-row"); Array.from(arguments).forEach((x) => r.append(x)); return r; }
  function account() {
    const p = el("p", "Account: " + ((sess && sess.email) || "") + " · ", "small muted");
    const a = el("a", "Esci"); a.href = "#"; a.onclick = (e) => { e.preventDefault(); logout(); };
    p.append(a); return p;
  }
  async function logout() {
    try { await api("/auth/v1/logout", { method: "POST", auth: true, raw: true }); } catch (e) { /* già uscito */ }
    drop(); $("acct").hidden = true; location.hash = ""; location.reload();
  }

  /* ---------- accesso al corso ---------- */
  async function hasAccess() {
    // pagato, omaggio non scaduto o account dell'ufficio (funzione academy_has_access del database)
    return (await api("/rest/v1/rpc/academy_course_access", { auth: true, body: { p_course: COURSE } })) === true;
  }
  /* ---------- pannello «I tuoi corsi»: i due corsi dell'Academy, con stato e avanzamento ---------- */
  const ROOT = COURSE === "neuro" ? "../" : "./";
  const ALL = [
    { id: "easy", name: "Easy Start", sub: "Percorso base · 15 moduli", href: ROOT, key: "eq-academy-easy-start-v5", n: 15 },
    { id: "neuro", name: "Neuroriabilitazione", sub: "Protocollo MRS · 11 moduli", href: ROOT + "neuro/", key: "eq-academy-neuro-v2", n: 11 },
  ];
  const accessCache = {};
  async function courseAccess(id) {
    if (prof) return true; // il Noleggio Prof include tutti i corsi
    if (!(id in accessCache)) {
      try { accessCache[id] = (await api("/rest/v1/rpc/academy_course_access", { auth: true, body: { p_course: id } })) === true; }
      catch (e) { accessCache[id] = null; }
    }
    return accessCache[id];
  }
  function progressOf(c) {
    try { const d = JSON.parse(localStorage.getItem(c.key)); return d && Array.isArray(d.done) ? Math.min(d.done.length, c.n) : 0; } catch (e) { return 0; }
  }
  async function coursesPanel(here) {
    const box = el("div", undefined, "crs-box");
    box.append(el("div", here === false ? "Corsi dell’Academy" : "I tuoi corsi", "eyebrow"));
    const list = el("div", undefined, "crs-list"); box.append(list);
    for (const c of ALL) {
      const cur = c.id === COURSE;
      const ok = cur && here !== undefined ? here : await courseAccess(c.id);
      const a = el("a", undefined, "crs" + (cur ? " cur" : "") + (ok ? " ok" : " lock"));
      a.href = c.href; if (cur) a.setAttribute("aria-current", "page");
      const done = progressOf(c);
      const st = ok === false ? (cur ? "Da sbloccare · 59 €" : "Da sbloccare · 59 € · vedi il corso") : cur ? (done ? done + "/" + c.n + " moduli · stai seguendo" : "Stai seguendo") : (done ? done + "/" + c.n + " moduli" : "Accesso attivo · apri");
      const txt = el("span", undefined, "crs-t");
      txt.append(el("b", c.name), el("small", c.sub), el("span", st, "crs-st"));
      if (ok && done) { const bar = el("span", undefined, "crs-bar"); const f = el("i"); f.style.width = Math.round(done / c.n * 100) + "%"; bar.append(f); txt.append(bar); }
      a.append(el("span", ok === false ? "🔒" : cur ? "●" : "→", "crs-ic"), txt);
      list.append(a);
    }
    return box;
  }
  async function fillCourses() {
    const slot = $("courses"); if (!slot) return;
    try { slot.replaceChildren(await coursesPanel(true)); } catch (e) { /* il pannello non è indispensabile */ }
  }
  let loaded = false;
  async function openCourse() {
    if (loaded) return;
    screen("Caricamento del corso…", "", []);
    const res = await bucketFile(INFO.file);
    if (!res.ok) throw new Error("Impossibile scaricare il corso (" + res.status + ").");
    const code = await res.text();
    const s = document.createElement("script");
    s.src = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
    await new Promise((ok, ko) => { s.onload = ok; s.onerror = () => ko(new Error("Errore nel caricamento del corso.")); document.body.append(s); });
    loaded = true; gate.hidden = true; $("course").hidden = false;
    fillCourses();
    if ($("dl")) $("dl").hidden = false; // PDF del corso completo (bucket privato, link firmato al clic)
    // pagina chiesta prima dell'accesso o del pagamento (es. QR code di un PDF)
    let back = ""; try { back = sessionStorage.getItem("academy-hash") || ""; sessionStorage.removeItem("academy-hash"); } catch (e) { back = ""; }
    if (back && !location.hash) history.replaceState(null, "", HERE + back);
    // registrato dopo il corso: così viene eseguito dopo il suo router
    window.addEventListener("hashchange", extraRoute);
    extraRoute();
    if (prof) return; // accesso con il seriale: nessun account da cui uscire
    const a = $("acct"); a.hidden = false; a.title = "Esci (" + ((sess && sess.email) || "") + ")"; a.onclick = logout;
  }
  /* PDF dei protocolli: stanno nel bucket privato (docs/…), con la pagina finale del QR ai video.
     Il corso usa ancora i vecchi indirizzi («pdf/…» e «../docs/…»): qui diventano il file del bucket. */
  const OLD_PDF = {
    "Equistasi-Protocollo-MSD.pdf": "Equistasi_Protocollo_MSD_Modulazione_Segmentaria_Dolore.pdf",
    "Equistasi-Protocollo-MTP.pdf": "Equistasi_Protocollo_MTP_Trigger_Point.pdf",
    "Equistasi-Protocollo-FPF.pdf": "Equistasi_Facilitazione_Propriocettiva_Funzionale.pdf",
    "Equistasi-FPF-Muscolo-Tendine-Entesi.pdf": "Equistasi_FPF_Razionale_Muscolo_Tendine_Entesi.pdf",
  };
  function pdfPath(href) {
    const m = /^(?:\.\.\/)?(pdf|docs)\/([\w.-]+\.pdf)$/.exec(href || "");
    if (!m) return "";
    // i PDF del corso Neuro stanno in neuro/docs/… (stesso controllo d'accesso del corso)
    return (COURSE === "neuro" ? "neuro/" : "") + "docs/" + (m[1] === "pdf" ? OLD_PDF[m[2]] || m[2] : m[2]);
  }
  async function signed(path) {
    if (prof) return profSigned(path);
    const d = await api("/storage/v1/object/sign/academy/" + path, { auth: true, body: { expiresIn: 600 } });
    return SB + "/storage/v1" + (d.signedURL || d.signedUrl);
  }
  /* Visore PDF dentro la pagina: si chiude con «Chiudi» e si resta nell'Academy
     (prima il PDF apriva un'altra pagina, e dall'app o dal telefono non si tornava indietro). */
  let pdfjsP = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfjsP) return pdfjsP;
    const base = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
    pdfjsP = new Promise((ok, ko) => {
      const sc = document.createElement("script"); sc.src = base + "pdf.min.js";
      sc.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = base + "pdf.worker.min.js"; ok(window.pdfjsLib); };
      sc.onerror = () => { pdfjsP = null; ko(new Error("pdf.js")); };
      document.head.append(sc);
    });
    return pdfjsP;
  }
  function pdfTitle(path) {
    return path.replace(/^.*\//, "").replace(/\.pdf$/, "").replace(/^Equistasi[_-]/, "").replace(/[_-]+/g, " ");
  }
  let viewerOpen = null;
  async function viewPdf(path, title, onClose) {
    if (viewerOpen) viewerOpen();
    const ov = el("div", undefined, "pdfv"); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    const bar = el("div", undefined, "pdfv-bar");
    const close = el("button", "✕ Chiudi", "pdfv-btn primary"); close.type = "button";
    const dl = el("a", "Scarica", "pdfv-btn"); dl.hidden = true;
    bar.append(close, el("b", title || pdfTitle(path), "pdfv-t"), dl);
    const pages = el("div", undefined, "pdfv-pages"); pages.append(el("p", "Caricamento del PDF…", "pdfv-msg"));
    ov.append(bar, pages); document.body.append(ov);
    const prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    let alive = true;
    const shut = () => { if (!alive) return; alive = false; viewerOpen = null; ov.remove(); document.body.style.overflow = prevOverflow; document.removeEventListener("keydown", esc); if (onClose) onClose(); };
    const esc = (e) => { if (e.key === "Escape") shut(); };
    viewerOpen = shut; close.onclick = shut; document.addEventListener("keydown", esc); close.focus();
    let url;
    try { url = await signed(path); }
    catch (err) { pages.replaceChildren(el("p", "Impossibile aprire il PDF: " + italian(err), "pdfv-msg")); return; }
    if (!alive) return;
    dl.href = url + (url.includes("?") ? "&" : "?") + "download=" + encodeURIComponent(path.replace(/^.*\//, "")); dl.hidden = false;
    try {
      const lib = await loadPdfJs();
      const pdf = await lib.getDocument({ url }).promise;
      if (!alive) return;
      pages.replaceChildren();
      const width = Math.min(pages.clientWidth - 16 || 360, 900), ratio = Math.min(window.devicePixelRatio || 1, 2);
      for (let n = 1; n <= pdf.numPages && alive; n++) {
        const page = await pdf.getPage(n);
        const vp = page.getViewport({ scale: (width / page.getViewport({ scale: 1 }).width) * ratio });
        const c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height; c.className = "pdfv-page";
        pages.append(c);
        await page.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise;
      }
    } catch (err) {
      // se pdf.js non si carica, il PDF si mostra nel riquadro del browser (sempre con «Chiudi» sopra)
      if (alive) { const f = el("iframe", undefined, "pdfv-frame"); f.src = url; f.title = title || "PDF"; pages.replaceChildren(f); }
    }
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (a && a.classList.contains("pdfv-btn")) return; // «Scarica» del visore
    const path = a && pdfPath(a.getAttribute("href"));
    if (!path) return;
    e.preventDefault();
    const t = a.querySelector("b");
    viewPdf(path, a.id === "dl" ? (INFO.name + " · corso completo") : t ? t.textContent : "");
  });

  /* Pagine aggiuntive dopo l'accesso:
     #/video/<protocollo>  video del protocollo (dal QR code nella pagina finale dei PDF)
     #/doc/<file.pdf>      apre un protocollo PDF (link dall'area Pro dell'app) */
  let videos = null;
  async function loadVideos() {
    if (videos) return videos;
    // ogni corso ha il suo elenco: videos.json (Easy Start) o neuro/videos.json
    const res = await bucketFile((COURSE === "neuro" ? "neuro/" : "") + "videos.json");
    videos = res.ok ? await res.json() : {};
    return videos;
  }
  async function extraRoute() {
    const v = /^#\/video\/([\w-]+)$/.exec(location.hash), d = /^#\/doc\/([\w.-]+\.pdf)$/.exec(location.hash);
    if (!v && !d) return;
    const c = $("content");
    if (d) {
      // il visore si apre sopra il corso; «Chiudi» riporta al percorso
      viewPdf("docs/" + d[1], "", () => { if (location.hash === d[0]) location.hash = "#/"; });
      return;
    }
    const list = await loadVideos(), p = list[v[1]];
    if (!p) { c.replaceChildren(el("h2", "Video non trovato"), el("p", "Torna al percorso e scegli un modulo.", "muted")); return; }
    c.replaceChildren(el("span", "Video del protocollo", "eyebrow"), el("h2", p.title));
    p.items.forEach((x) => {
      const s = el("article", undefined, "lesson"); s.append(el("h3", x.title));
      const vid = el("video"); vid.controls = true; vid.preload = "metadata"; vid.playsInline = true; vid.src = x.url;
      if (x.poster) vid.poster = x.poster;
      vid.style.cssText = "width:100%;border-radius:14px;background:#000;margin-top:8px";
      s.append(vid); c.append(s);
    });
    const act = el("div", undefined, "actions");
    if (p.pdf) { const a = el("a", "Leggi il protocollo in PDF", "btn alt"); a.href = "../docs/" + p.pdf; act.append(a); }
    const back = el("a", "Torna al percorso", "btn"); back.href = "#/"; act.append(back);
    c.append(act);
    c.scrollIntoView({ block: "start" });
  }


  function rememberHash() { try { if (/^#\/(video|doc)\//.test(location.hash)) sessionStorage.setItem("academy-hash", location.hash); } catch (e) { /* niente */ } }
  rememberHash();

  async function check() {
    if (!sess) {
      // Noleggio Prof: si entra con il seriale del dispositivo, senza email e password
      if (await tryProf()) {
        try { await openCourse(); return; }
        catch (e) { prof = null; screen("Qualcosa non ha funzionato", italian(e), [btn("Riprova", check, "primary")]); return; }
      }
      showLogin(); return;
    }
    if (recovery) { showNewPassword(); return; }
    try {
      if (await hasAccess()) { await openCourse(); return; }
      if (await profAccess()) { notice = "Academy inclusa nel tuo Noleggio Prof: buono studio!"; await openCourse(); return; }
      if (payState === "ok") {
        screen("Conferma del pagamento…", "Un momento, stiamo verificando il pagamento con Stripe.", []);
        for (let i = 0; i < 5; i++) {
          try { const d = await pay("confirm"); if (d.access) { notice = "Pagamento confermato: buono studio!"; await openCourse(); return; } } catch (e) { /* riprova */ }
          await new Promise((r) => setTimeout(r, 2500));
        }
        showPaywall(msg("Il pagamento non risulta ancora confermato. Se l’addebito è avvenuto premi «Ho già pagato: verifica» tra qualche minuto.", "ko"));
        return;
      }
      showPaywall(payState === "annullato" ? msg("Pagamento annullato: nessun addebito.", "ko") : null);
    } catch (e) {
      if (e.status === 401) { drop(); showLogin(); return; }
      screen("Qualcosa non ha funzionato", italian(e), [btn("Riprova", check, "primary")]);
    }
  }
  check();
})();
