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
  /* Lingua: la stessa dell'app (localStorage «tp-lang»; se manca, la lingua del telefono: italiano → it, altro → en).
     ?lang=en o ?lang=it nell'indirizzo la cambia e la ricorda. Il corso inglese sta in en/course.js (stesso bucket). */
  let LANG = "it";
  try {
    const q = /[?&]lang=(it|en)\b/.exec(location.search);
    if (q) {
      localStorage.setItem("tp-lang", q[1]);
      const u = new URL(location.href); u.searchParams.delete("lang"); history.replaceState(null, "", u.pathname + u.search + u.hash);
    }
    const saved = localStorage.getItem("tp-lang");
    LANG = saved === "it" || saved === "en" ? saved : (/^it\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || "it") ? "it" : "en");
  } catch (e) { LANG = "it"; }
  const EN = LANG === "en";
  const L = (it, en) => (EN ? en : it);
  document.documentElement.lang = LANG;
  const SUB = EN ? "en/" : ""; // cartella della lingua nel bucket
  const INFO = {
    easy: {
      file: SUB + "course.js", name: "Easy Start", login: L("Il percorso Easy Start è riservato agli iscritti. Accedi con l’email e la password del tuo account.", "The Easy Start course is for registered users. Sign in with your account email and password."),
      list: EN ? ["15 modules: from the device to professional autonomy", "Certificate of completion at the end of the course", "FPF, MSD and MTP protocols with PDFs", "Clinical cases with videos and learning checks", "Access with your account, from computer and smartphone"]
        : ["15 moduli: dal dispositivo all’autonomia professionale", "Attestato di completamento a fine percorso", "Protocolli FPF, MSD e MTP con i PDF", "Casi clinici con video e verifiche di apprendimento", "Accesso con il tuo account, da computer e smartphone"],
      lead: L("Accesso unico al percorso formativo per professionisti sanitari.", "One-time access to the training course for healthcare professionals."),
    },
    neuro: {
      file: "neuro/" + SUB + "course.js", name: L("Neuroriabilitazione", "Neurorehabilitation"), login: L("Il corso specialistico Neuroriabilitazione · Protocollo MRS è riservato agli iscritti. Accedi con l’email e la password del tuo account Academy.", "The specialist course Neurorehabilitation · MRS Protocol is for registered users. Sign in with your Academy account email and password."),
      list: EN ? ["11 modules: MRS strategies, spasticity, muscle belly or tendon, Parkinson's disease, multiple sclerosis, stroke, spinal cord injury, ataxias, postural control", "Topographical illustrations, study timings and outcome measures", "Videos, 8 commented clinical cases and final test", "Certificate of completion at the end of the course", "Access with your account, from computer and smartphone"]
        : ["11 moduli: strategie MRS, spasticità, ventre muscolare o tendine, Parkinson, sclerosi multipla, ictus, lesioni midollari, atassie, controllo posturale", "Illustrazioni topografiche, tempi degli studi e misure di esito", "Video, 8 casi clinici commentati e test finale", "Attestato di completamento a fine percorso", "Accesso con il tuo account, da computer e smartphone"],
      lead: L("Corso specialistico per professionisti sanitari, separato da Easy Start: si acquista a parte.", "Specialist course for healthcare professionals, separate from Easy Start: purchased separately."),
    },
  }[COURSE];
  const $ = (id) => document.getElementById(id);
  const gate = $("gate");

  /* Testi fissi delle due pagine (index.html) in inglese, e pulsante IT/EN nella barra in alto */
  const STATIC_EN = {
    "Torna a Equistasi Point": "Back to Equistasi Point", "Academy, percorso": "Academy, course", "Percorso": "Course",
    "Esci dall’account": "Sign out", "Equistasi Academy · Percorso professionale": "Equistasi Academy · Professional course",
    "Dalla conoscenza del dispositivo all’autonomia professionale.": "From knowing the device to professional autonomy.",
    "Equistasi Academy · Corso specialistico": "Equistasi Academy · Specialist course", "Neuroriabilitazione": "Neurorehabilitation",
    "Protocollo MRS: spasticità, Parkinson, sclerosi multipla, ictus, lesioni midollari, atassie e controllo posturale.": "MRS Protocol: spasticity, Parkinson's disease, multiple sclerosis, stroke, spinal cord injury, ataxias and postural control.",
    "Avanzamento del percorso": "Course progress", "La tecnologia è Equistasi. La competenza è la tua.": "The technology is Equistasi. The expertise is yours.",
    "Caricamento…": "Loading…", "Scarica il corso completo": "Download the full course",
    "Tutti i moduli, con i QR code ai video": "All modules, with QR codes to the videos",
    "Tutti i moduli, con illustrazioni e soluzioni": "All modules, with illustrations and answers",
    "Moduli del corso": "Course modules", "Moduli formativi": "Training modules",
    "© Equistasi S.r.l. Video, protocolli e materiali sono di proprietà di Equistasi e non possono essere riprodotti o copiati senza autorizzazione.": "© Equistasi S.r.l. Videos, protocols and materials are the property of Equistasi and may not be reproduced or copied without permission.",
    "Formazione per professionisti sanitari. Non sostituisce le istruzioni d’uso del dispositivo. Non inserire dati di pazienti. Accesso riservato agli iscritti. I progressi restano in questo browser.": "Training for healthcare professionals. It does not replace the device's instructions for use. Do not enter patient data. Access for registered users only. Progress is saved in this browser.",
  };
  if (EN) {
    document.title = document.title.replace("Neuroriabilitazione", "Neurorehabilitation");
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let t = tw.nextNode(); t; t = tw.nextNode()) { const k = t.nodeValue.trim(); if (STATIC_EN[k]) t.nodeValue = t.nodeValue.replace(k, STATIC_EN[k]); }
    document.querySelectorAll("[aria-label]").forEach((n) => { const k = n.getAttribute("aria-label"); if (STATIC_EN[k]) n.setAttribute("aria-label", STATIC_EN[k]); });
  }
  (function langButton() {
    const top = document.querySelector("header.top"); if (!top) return;
    const b = el("button", EN ? "IT" : "EN", "link lang-btn"); b.type = "button"; b.style.cssText = "border:0;background:none;cursor:pointer;font-family:inherit";
    b.setAttribute("aria-label", EN ? "Leggi in italiano" : "Read in English"); b.lang = EN ? "it" : "en";
    b.onclick = () => { try { localStorage.setItem("tp-lang", EN ? "it" : "en"); } catch (e) { /* niente */ } location.reload(); };
    top.insertBefore(b, $("acct"));
  })();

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
    if (!res.ok) { const err = new Error((data && (data.msg || data.error_description || data.message || data.error)) || (L("Errore ", "Error ") + res.status)); err.status = res.status; err.code = data && (data.error_code || data.code); throw err; }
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
    if (hp.get("type") === "signup") notice = L("Email confermata: benvenuto!", "Email confirmed: welcome!");
    history.replaceState(null, "", HERE + location.search);
  } else if (hp.get("error_description")) {
    notice = L("Il link non è più valido: ", "The link is no longer valid: ") + hp.get("error_description").replace(/\+/g, " ");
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
    if (!res.ok || !d.url) throw Object.assign(new Error(res.status === 403 ? L("Il seriale non risulta un Noleggio Prof attivo su questo telefono.", "The serial number is not an active Prof Rental on this phone.") : L("File non disponibile.", "File not available.")), { status: res.status });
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
    c.append(el("span", L("Equistasi Academy · Area riservata", "Equistasi Academy · Members area"), "eyebrow"), el("h2", title));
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
    if (/invalid login credentials/i.test(m)) return L("Email o password non corrette.", "Incorrect email or password.");
    if (/email not confirmed/i.test(m)) return L("Devi prima confermare l’email: apri il link che ti abbiamo inviato (controlla anche lo spam), poi torna qui e accedi.", "Please confirm your email first: open the link we sent you (check your spam folder too), then come back here and sign in.");
    if (/already registered|already been registered|user_already_exists/i.test(m)) return L("Questa email è già registrata: accedi o recupera la password.", "This email is already registered: sign in or reset your password.");
    if (/password should be|weak/i.test(m)) return L("Password troppo debole: almeno 8 caratteri, meglio con lettere e numeri.", "Password too weak: at least 8 characters, ideally with letters and numbers.");
    if (/rate limit|too many/i.test(m)) return L("Troppi tentativi: riprova tra qualche minuto.", "Too many attempts: try again in a few minutes.");
    if (/failed to fetch|network/i.test(m)) return L("Connessione assente: controlla internet e riprova.", "No connection: check your internet and try again.");
    return m;
  }
  const v = (id) => $(id).value.trim();

  function showLogin() {
    screen(L("Accedi", "Sign in"), INFO.login, [
      form([field("Email", "email", "g-email", "email"), field("Password", "password", "g-pass", "current-password")], L("Accedi", "Sign in"), async () => {
        keep(await api("/auth/v1/token?grant_type=password", { body: { email: v("g-email"), password: $("g-pass").value } }));
        await check();
      }),
      profCreds() ? msg(L("Il seriale del tuo Noleggio Prof non risulta attivo su questo telefono: apri l’Academy dall’app Equistasi Point, nella sezione Strumenti per il professionista, con il dispositivo abbinato. Oppure accedi con il tuo account.", "Your Prof Rental serial number is not active on this phone: open the Academy from the Equistasi Point app, in the professional tools section, with the paired device. Or sign in with your account."), "ko")
        : msg(L("Hai il Noleggio Prof? L’Academy è inclusa: aprila dall’app Equistasi Point, nella sezione Strumenti per il professionista. Si entra con il seriale del dispositivo, senza password.", "Do you have the Prof Rental? The Academy is included: open it from the Equistasi Point app, in the professional tools section. You get in with the device serial number, no password needed."), "ok"),
      el("hr"),
      linkRow([[L("Non hai un account? Registrati", "No account? Sign up"), showSignup], [L("Password dimenticata?", "Forgot your password?"), showForgot]]),
    ]);
  }
  function showSignup() {
    const consent = el("label", undefined, "chk");
    const cb = el("input"); cb.type = "checkbox"; cb.id = "g-ok"; cb.required = true;
    consent.append(cb, el("span", L("Sono un professionista sanitario e accetto che l’email sia usata per l’accesso al corso e per la ricevuta del pagamento.", "I am a healthcare professional and I agree that my email is used for course access and for the payment receipt.")));
    screen(L("Crea il tuo account", "Create your account"), L("Registrati con email e password, poi completa l’acquisto per aprire il corso.", "Sign up with email and password, then complete the purchase to open the course."), [
      form([field(L("Nome e cognome", "Full name"), "text", "g-name", "name"), field("Email", "email", "g-email", "email"), field(L("Password (almeno 8 caratteri)", "Password (at least 8 characters)"), "password", "g-pass", "new-password"), field(L("Ripeti la password", "Repeat the password"), "password", "g-pass2", "new-password"), consent], L("Registrati", "Sign up"), async (out) => {
        if ($("g-pass").value !== $("g-pass2").value) throw new Error(L("Le due password non coincidono.", "The two passwords do not match."));
        if (!cb.checked) throw new Error(L("Per continuare conferma la dichiarazione.", "To continue, confirm the statement."));
        const fullName = v("g-name").replace(/\s+/g, " ");
        if (fullName.length < 3) throw new Error(L("Scrivi nome e cognome.", "Enter your full name."));
        const d = await api("/auth/v1/signup?redirect_to=" + encodeURIComponent(HERE), { body: { email: v("g-email"), password: $("g-pass").value, data: { full_name: fullName } } });
        if (d && d.access_token) { keep(d); await check(); return; }
        if (d && d.user && Array.isArray(d.user.identities) && !d.user.identities.length) throw new Error("already registered");
        out.replaceChildren(msg(L("Account creato. Ti abbiamo inviato un’email: apri il link per confermarlo. Dopo il clic l’account è attivo anche se il browser mostra una pagina di errore: torna su app.equistasi.com/academy e accedi con email e password.", "Account created. We have sent you an email: open the link to confirm it. After clicking, your account is active even if the browser shows an error page: come back to app.equistasi.com/academy and sign in with your email and password."), "ok"));
      }),
      el("hr"),
      linkRow([[L("Hai già un account? Accedi", "Already have an account? Sign in"), showLogin]]),
    ]);
  }
  function showForgot() {
    screen(L("Recupera la password", "Reset your password"), L("Inserisci l’email del tuo account: ti inviamo un link per scegliere una nuova password.", "Enter your account email: we will send you a link to choose a new password."), [
      form([field("Email", "email", "g-email", "email")], L("Invia il link", "Send the link"), async (out) => {
        await api("/auth/v1/recover?redirect_to=" + encodeURIComponent(HERE), { body: { email: v("g-email") } });
        out.replaceChildren(msg(L("Se l’email è registrata riceverai il link entro pochi minuti (controlla anche lo spam).", "If the email is registered you will receive the link within a few minutes (check your spam folder too)."), "ok"));
      }),
      el("hr"),
      linkRow([[L("Torna all’accesso", "Back to sign in"), showLogin]]),
    ]);
  }
  function showNewPassword() {
    screen(L("Nuova password", "New password"), L("Scegli la nuova password del tuo account.", "Choose the new password for your account."), [
      form([field(L("Nuova password (almeno 8 caratteri)", "New password (at least 8 characters)"), "password", "g-pass", "new-password"), field(L("Ripeti la password", "Repeat the password"), "password", "g-pass2", "new-password")], L("Salva la password", "Save the password"), async () => {
        if ($("g-pass").value !== $("g-pass2").value) throw new Error(L("Le due password non coincidono.", "The two passwords do not match."));
        await api("/auth/v1/user", { method: "PUT", auth: true, body: { password: $("g-pass").value } });
        recovery = false; notice = L("Password aggiornata.", "Password updated.");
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
    const res = await api("/functions/v1/academy-pay", { auth: true, body: { action, course: COURSE, lang: LANG, session_id: paySession || undefined }, raw: true });
    const d = await res.json().catch(() => ({}));
    if (res.status === 503) throw new Error(L("Il pagamento online non è ancora attivo. Scrivi a Equistasi per l’iscrizione.", "Online payment is not active yet. Write to Equistasi to enrol."));
    if (res.status === 401) { drop(); showLogin(); throw new Error(L("Accedi di nuovo.", "Please sign in again.")); }
    if (!res.ok) throw new Error(L("Pagamento non disponibile al momento", "Payment not available at the moment") + (d.message ? ": " + d.message : "") + ".");
    return d;
  }
  function showPaywall(extra) {
    const out = el("div");
    const buy = btn(L("Acquista l’accesso al corso", "Buy course access"), async () => {
      buy.disabled = true; out.replaceChildren(msg(L("Apertura della pagina di pagamento sicuro…", "Opening the secure payment page…")));
      try { const d = await pay("checkout"); if (d.access) return check(); rememberHash(); location.href = d.url; }
      catch (e) { out.replaceChildren(msg(italian(e), "ko")); buy.disabled = false; }
    }, "primary");
    const verify = btn(L("Ho già pagato: verifica", "I have already paid: check"), async () => {
      verify.disabled = true; out.replaceChildren(msg(L("Verifica del pagamento…", "Checking the payment…")));
      try { const d = await pay("confirm"); if (d.access) return check(); out.replaceChildren(msg(L("Non troviamo ancora un pagamento completato per questo account. Se hai appena pagato riprova tra un minuto.", "We cannot find a completed payment for this account yet. If you have just paid, try again in a minute."), "ko")); }
      catch (e) { out.replaceChildren(msg(italian(e), "ko")); }
      verify.disabled = false;
    }, "alt");
    const list = el("ul", undefined, "gate-list");
    INFO.list.forEach((t) => list.append(el("li", t)));
    screen(L("Sblocca ", "Unlock ") + INFO.name, INFO.lead + L(" Il prezzo e il pagamento sicuro (carta, PayPal, Klarna, Apple Pay, Google Pay) sono sulla pagina di Stripe; riceverai la ricevuta via email.", " The price and secure payment (card, PayPal, Klarna, Apple Pay, Google Pay) are on the Stripe page; you will receive the receipt by email."), [
      extra, list, row(buy, verify), out,
      el("p", L("Hai il Noleggio Prof? L’Academy è inclusa: aprila dall’app Equistasi Point, nella sezione Strumenti per il professionista, con questo account.", "Do you have the Prof Rental? The Academy is included: open it from the Equistasi Point app, in the professional tools section, with this account."), "gate-msg"),
      el("hr"), account(),
    ]);
    // anche dalla pagina di pagamento si vedono entrambi i corsi (es. chi ha già l'altro)
    coursesPanel(false).then((p) => { const c = gate.querySelector(".gate-card"); if (c) { p.classList.add("in-gate"); c.insertBefore(p, c.lastElementChild.previousElementSibling); } }).catch(() => {});
  }
  function row() { const r = el("div", undefined, "gate-row"); Array.from(arguments).forEach((x) => r.append(x)); return r; }
  function account() {
    const p = el("p", "Account: " + ((sess && sess.email) || "") + " · ", "small muted");
    const a = el("a", L("Esci", "Sign out")); a.href = "#"; a.onclick = (e) => { e.preventDefault(); logout(); };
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
    { id: "easy", name: "Easy Start", sub: L("Percorso base · 15 moduli", "Basic course · 15 modules"), href: ROOT, key: "eq-academy-easy-start-v5", n: 15 },
    { id: "neuro", name: L("Neuroriabilitazione", "Neurorehabilitation"), sub: L("Protocollo MRS · 11 moduli", "MRS Protocol · 11 modules"), href: ROOT + "neuro/", key: "eq-academy-neuro-v2", n: 11 },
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
    box.append(el("div", here === false ? L("Corsi dell’Academy", "Academy courses") : L("I tuoi corsi", "Your courses"), "eyebrow"));
    const list = el("div", undefined, "crs-list"); box.append(list);
    for (const c of ALL) {
      const cur = c.id === COURSE;
      const ok = cur && here !== undefined ? here : await courseAccess(c.id);
      const a = el("a", undefined, "crs" + (cur ? " cur" : "") + (ok ? " ok" : " lock"));
      a.href = c.href; if (cur) a.setAttribute("aria-current", "page");
      const done = progressOf(c);
      const st = ok === false ? (cur ? L("Da sbloccare · 59 €", "Locked · €59") : L("Da sbloccare · 59 € · vedi il corso", "Locked · €59 · see the course")) : cur ? (done ? done + "/" + c.n + L(" moduli · stai seguendo", " modules · in progress") : L("Stai seguendo", "In progress")) : (done ? done + "/" + c.n + L(" moduli", " modules") : L("Accesso attivo · apri", "Access active · open"));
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
  // Avanzamento e attestato verso Supabase (academy_progress): li vede l'ufficio nella pagina admin.
  // Il corso chiama window.academyProgress a ogni salvataggio e quando si scarica l'attestato.
  let progTimer = 0, progLast = "";
  function reportProgress(p) {
    const body = { p_course: COURSE, p_done: p.done | 0, p_total: p.total | 0, p_completed: !!p.completed, p_name: p.name || null, p_cert: !!p.cert };
    const send = () => { const k = JSON.stringify(body); if (k === progLast) return; progLast = k;
      // con il seriale del Noleggio Prof non c'è un account: l'avanzamento si salva per dispositivo (academy-doc)
      if (prof) { fetch(SB + "/functions/v1/academy-doc", { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify({ serial: prof.serial, phone: prof.phone, progress: { course: COURSE, done: body.p_completed ? Math.max(body.p_done, body.p_total) : body.p_done, total: body.p_total, cert: body.p_cert, name: body.p_name || "" } }) }).then((r) => { if (!r.ok) progLast = ""; }).catch(() => { progLast = ""; }); return; }
      api("/rest/v1/rpc/academy_progress_report", { auth: true, body }).catch(() => { progLast = ""; }); };
    clearTimeout(progTimer);
    if (p.cert || p.completed) send(); else progTimer = setTimeout(send, 1500);
  }
  window.academyProgress = reportProgress;
  function reportSaved() {
    const c = ALL.find((x) => x.id === COURSE); if (!c) return;
    try {
      const st = JSON.parse(localStorage.getItem(c.key) || "null");
      const done = st && Array.isArray(st.done) ? st.done.filter((n) => Number.isInteger(n) && n >= 0 && n < c.n) : [];
      reportProgress({ done: new Set(done).size, total: c.n, completed: new Set(done).size === c.n });
    } catch (e) { /* niente da comunicare */ }
  }
  async function openCourse() {
    if (loaded) return;
    screen(L("Caricamento del corso…", "Loading the course…"), "", []);
    const res = await bucketFile(INFO.file);
    if (!res.ok) throw new Error(L("Impossibile scaricare il corso (", "Unable to download the course (") + res.status + ").");
    const code = await res.text();
    const s = document.createElement("script");
    s.src = URL.createObjectURL(new Blob([code], { type: "text/javascript" }));
    await new Promise((ok, ko) => { s.onload = ok; s.onerror = () => ko(new Error(L("Errore nel caricamento del corso.", "Error loading the course."))); document.body.append(s); });
    loaded = true; gate.hidden = true; $("course").hidden = false;
    reportSaved();
    fillCourses();
    if ($("dl")) $("dl").hidden = false; // PDF del corso completo (bucket privato, link firmato al clic)
    // pagina chiesta prima dell'accesso o del pagamento (es. QR code di un PDF)
    let back = ""; try { back = sessionStorage.getItem("academy-hash") || ""; sessionStorage.removeItem("academy-hash"); } catch (e) { back = ""; }
    if (back && !location.hash) history.replaceState(null, "", HERE + back);
    // registrato dopo il corso: così viene eseguito dopo il suo router
    window.addEventListener("hashchange", extraRoute);
    extraRoute();
    if (prof) return; // accesso con il seriale: nessun account da cui uscire
    const a = $("acct"); a.hidden = false; a.title = L("Esci (", "Sign out (") + ((sess && sess.email) || "") + ")"; a.onclick = logout;
  }
  /* PDF dei protocolli: stanno nel bucket privato (docs/…), con la pagina finale del QR ai video.
     Il corso usa ancora i vecchi indirizzi («pdf/…» e «../docs/…»): qui diventano il file del bucket. */
  const OLD_PDF = {
    "Equistasi-Protocollo-MSD.pdf": "Equistasi_Protocollo_MSD_Modulazione_Segmentaria_Dolore.pdf",
    "Equistasi-Protocollo-MTP.pdf": "Equistasi_Protocollo_MTP_Trigger_Point.pdf",
    "Equistasi-Protocollo-FPF.pdf": "Equistasi_Facilitazione_Propriocettiva_Funzionale.pdf",
    "Equistasi-FPF-Muscolo-Tendine-Entesi.pdf": "Equistasi_FPF_Razionale_Muscolo_Tendine_Entesi.pdf",
  };
  // versione inglese dei PDF: stanno in [neuro/]en/docs/ con il nome inglese (il corso usa sempre i nomi italiani)
  const EN_PDF = {
    "Equistasi_Protocollo_MSD_Modulazione_Segmentaria_Dolore.pdf": "Equistasi_MSD_Protocol_Segmental_Pain_Modulation.pdf",
    "Equistasi_Protocollo_MTP_Trigger_Point.pdf": "Equistasi_MTP_Protocol_Trigger_Point.pdf",
    "Equistasi_Facilitazione_Propriocettiva_Funzionale.pdf": "Equistasi_FPF_Functional_Proprioceptive_Facilitation.pdf",
    "Equistasi_FPF_Razionale_Muscolo_Tendine_Entesi.pdf": "Equistasi_FPF_Muscle_Tendon_Enthesis.pdf",
    "Equistasi_Procedura_Neurologica_IT.pdf": "Equistasi_Neurological_Procedure_EN.pdf",
    "Equistasi-Academy-Easy-Start-corso-completo.pdf": "Equistasi-Academy-Easy-Start-full-course.pdf",
    "Equistasi-Academy-Neuroriabilitazione-corso-completo.pdf": "Equistasi-Academy-Neurorehabilitation-full-course.pdf",
  };
  function pdfPath(href) {
    const m = /^(?:\.\.\/)?(pdf|docs)\/([\w.-]+\.pdf)$/.exec(href || "");
    if (!m) return "";
    const f = m[1] === "pdf" ? OLD_PDF[m[2]] || m[2] : m[2];
    // i PDF del corso Neuro stanno in neuro/docs/… (stesso controllo d'accesso del corso)
    return (COURSE === "neuro" ? "neuro/" : "") + (EN && EN_PDF[f] ? "en/docs/" + EN_PDF[f] : "docs/" + f);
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
    const close = el("button", L("✕ Chiudi", "✕ Close"), "pdfv-btn primary"); close.type = "button";
    const dl = el("a", L("Scarica", "Download"), "pdfv-btn"); dl.hidden = true;
    bar.append(close, el("b", title || pdfTitle(path), "pdfv-t"), dl);
    const pages = el("div", undefined, "pdfv-pages"); pages.append(el("p", L("Caricamento del PDF…", "Loading the PDF…"), "pdfv-msg"));
    ov.append(bar, pages); document.body.append(ov);
    const prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
    let alive = true;
    const shut = () => { if (!alive) return; alive = false; viewerOpen = null; ov.remove(); document.body.style.overflow = prevOverflow; document.removeEventListener("keydown", esc); if (onClose) onClose(); };
    const esc = (e) => { if (e.key === "Escape") shut(); };
    viewerOpen = shut; close.onclick = shut; document.addEventListener("keydown", esc); close.focus();
    let url;
    try { url = await signed(path); }
    catch (err) { pages.replaceChildren(el("p", L("Impossibile aprire il PDF: ", "Unable to open the PDF: ") + italian(err), "pdfv-msg")); return; }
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
    viewPdf(path, a.id === "dl" ? (INFO.name + L(" · corso completo", " · full course")) : t ? t.textContent : "");
  });

  /* Pagine aggiuntive dopo l'accesso:
     #/video/<protocollo>  video del protocollo (dal QR code nella pagina finale dei PDF)
     #/doc/<file.pdf>      apre un protocollo PDF (link dall'area Pro dell'app) */
  let videos = null;
  async function loadVideos() {
    if (videos) return videos;
    // ogni corso ha il suo elenco: videos.json (Easy Start) o neuro/videos.json
    const res = await bucketFile((COURSE === "neuro" ? "neuro/" : "") + SUB + "videos.json");
    videos = res.ok ? await res.json() : {};
    return videos;
  }
  async function extraRoute() {
    const v = /^#\/video\/([\w-]+)$/.exec(location.hash), d = /^#\/doc\/([\w.-]+\.pdf)$/.exec(location.hash);
    if (!v && !d) return;
    const c = $("content");
    if (d) {
      // il visore si apre sopra il corso; «Chiudi» riporta al percorso
      viewPdf(pdfPath("docs/" + d[1]).replace(/^neuro\//, ""), "", () => { if (location.hash === d[0]) location.hash = "#/"; });
      return;
    }
    const list = await loadVideos(), p = list[v[1]];
    if (!p) { c.replaceChildren(el("h2", L("Video non trovato", "Video not found")), el("p", L("Torna al percorso e scegli un modulo.", "Go back to the course and choose a module."), "muted")); return; }
    c.replaceChildren(el("span", L("Video del protocollo", "Protocol video"), "eyebrow"), el("h2", p.title));
    p.items.forEach((x) => {
      const s = el("article", undefined, "lesson"); s.append(el("h3", x.title));
      const vid = el("video"); vid.controls = true; vid.preload = "metadata"; vid.playsInline = true; vid.src = (EN && x.url_en) || x.url; // url_en: versione inglese del video, quando c'è
      if (x.poster) vid.poster = x.poster;
      vid.style.cssText = "width:100%;border-radius:14px;background:#000;margin-top:8px";
      s.append(vid); c.append(s);
    });
    const act = el("div", undefined, "actions");
    if (p.pdf) { const a = el("a", L("Leggi il protocollo in PDF", "Read the protocol as PDF"), "btn alt"); a.href = "../docs/" + p.pdf; act.append(a); }
    const back = el("a", L("Torna al percorso", "Back to the course"), "btn"); back.href = "#/"; act.append(back);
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
        catch (e) { prof = null; screen(L("Qualcosa non ha funzionato", "Something went wrong"), italian(e), [btn(L("Riprova", "Try again"), check, "primary")]); return; }
      }
      showLogin(); return;
    }
    if (recovery) { showNewPassword(); return; }
    try {
      if (await hasAccess()) { await openCourse(); return; }
      if (await profAccess()) { notice = L("Academy inclusa nel tuo Noleggio Prof: buono studio!", "Academy included in your Prof Rental: enjoy the course!"); await openCourse(); return; }
      if (payState === "ok") {
        screen(L("Conferma del pagamento…", "Confirming the payment…"), L("Un momento, stiamo verificando il pagamento con Stripe.", "One moment, we are checking the payment with Stripe."), []);
        for (let i = 0; i < 5; i++) {
          try { const d = await pay("confirm"); if (d.access) { notice = L("Pagamento confermato: buono studio!", "Payment confirmed: enjoy the course!"); await openCourse(); return; } } catch (e) { /* riprova */ }
          await new Promise((r) => setTimeout(r, 2500));
        }
        showPaywall(msg(L("Il pagamento non risulta ancora confermato. Se l’addebito è avvenuto premi «Ho già pagato: verifica» tra qualche minuto.", "The payment is not confirmed yet. If you have been charged, press “I have already paid: check” in a few minutes."), "ko"));
        return;
      }
      showPaywall(payState === "annullato" ? msg(L("Pagamento annullato: nessun addebito.", "Payment cancelled: you have not been charged."), "ko") : null);
    } catch (e) {
      if (e.status === 401) { drop(); showLogin(); return; }
      screen(L("Qualcosa non ha funzionato", "Something went wrong"), italian(e), [btn(L("Riprova", "Try again"), check, "primary")]);
    }
  }
  check();
})();
