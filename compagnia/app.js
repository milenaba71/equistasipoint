"use strict";
/* ELYOU · app di compagnia.
   - Account con email e password (Supabase Auth via REST, come l'Academy).
   - Conversazione con la funzione Edge «compagnia» (Claude + ricerca web per l'attualità).
   - Gratis 10 minuti al giorno (contati dal server), Premium con abbonamento Stripe. */
(function () {
  const CFG = window.APP_CONFIG || {};
  const SB = CFG.supabaseUrl;
  const KEY = CFG.pointKey;
  const FN = SB + "/functions/v1/compagnia";
  const HERE = location.origin + location.pathname;
  const STORE = "elyou-auth";
  const $ = (id) => document.getElementById(id);
  const screens = ["auth", "setup", "chat"];
  const show = (id) => screens.forEach((s) => ($(s).hidden = s !== id));
  paintAvatars();

  /* ---------- sessione ---------- */
  let sess = null;
  try { sess = JSON.parse(localStorage.getItem(STORE) || "null"); } catch (e) { sess = null; }
  function keep(d) {
    sess = { access_token: d.access_token, refresh_token: d.refresh_token,
      expires_at: d.expires_at || Math.floor(Date.now() / 1000) + Number(d.expires_in || 3600),
      uid: (d.user && d.user.id) || (sess && sess.uid) || "", email: (d.user && d.user.email) || (sess && sess.email) || "" };
    try { localStorage.setItem(STORE, JSON.stringify(sess)); } catch (e) { /* niente */ }
  }
  function drop() { sess = null; try { localStorage.removeItem(STORE); } catch (e) { /* niente */ } }

  async function api(path, opt) {
    opt = opt || {};
    const h = Object.assign({ apikey: KEY, "Content-Type": "application/json" }, opt.headers || {});
    if (opt.auth) h.Authorization = "Bearer " + (await token());
    const res = await fetch(path.startsWith("http") ? path : SB + path, { method: opt.method || (opt.body ? "POST" : "GET"), headers: h, body: opt.body ? JSON.stringify(opt.body) : undefined });
    let data = null; try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) {
      const err = new Error((data && (data.msg || data.error_description || data.message || data.error)) || "Errore " + res.status);
      err.status = res.status; err.code = data && (data.error_code || data.code || data.error); err.data = data; throw err;
    }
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
  const fn = (action, extra) => api(FN, { auth: true, body: Object.assign({ action }, extra || {}) });

  /* ---------- ritorno dai link email ---------- */
  let notice = "";
  const hp = new URLSearchParams(location.hash.slice(1));
  if (hp.get("access_token")) {
    keep({ access_token: hp.get("access_token"), refresh_token: hp.get("refresh_token"), expires_in: hp.get("expires_in") });
    if (hp.get("type") === "recovery") notice = "recovery";
    history.replaceState(null, "", HERE + location.search);
  } else if (hp.get("error_description")) {
    notice = "Il link non è più valido: " + hp.get("error_description").replace(/\+/g, " ");
    history.replaceState(null, "", HERE + location.search);
  }

  /* ---------- accesso ---------- */
  let mode = "login";
  function authMode(m) {
    mode = m;
    $("auth-title").textContent = { login: "Entra", signup: "Crea il tuo account", forgot: "Recupera la password", newpass: "Scegli una nuova password" }[m];
    $("auth-go").textContent = { login: "Entra", signup: "Registrati", forgot: "Mandami il link", newpass: "Salva la password" }[m];
    $("a-pass-row").hidden = m === "forgot";
    $("a-email").parentElement.hidden = m === "newpass";
    $("a-pass").autocomplete = m === "login" ? "current-password" : "new-password";
    $("to-signup").hidden = m !== "login"; $("to-forgot").hidden = m !== "login"; $("to-login").hidden = m === "login" || m === "newpass";
    msg("auth-msg", "");
  }
  function msg(id, t, ok) { const n = $(id); n.textContent = t || ""; n.classList.toggle("ok", !!ok); }
  $("to-signup").onclick = () => authMode("signup");
  $("to-forgot").onclick = () => authMode("forgot");
  $("to-login").onclick = () => authMode("login");
  $("auth-form").onsubmit = async (e) => {
    e.preventDefault();
    const email = $("a-email").value.trim(), pass = $("a-pass").value;
    if (mode !== "newpass" && !/^\S+@\S+\.\S+$/.test(email)) return msg("auth-msg", "Scrivi un indirizzo email valido.");
    if (mode !== "forgot" && pass.length < 8) return msg("auth-msg", "La password deve avere almeno 8 caratteri.");
    $("auth-go").disabled = true;
    try {
      if (mode === "login") { keep(await api("/auth/v1/token?grant_type=password", { body: { email, password: pass } })); await start(); }
      else if (mode === "signup") {
        const d = await api("/auth/v1/signup?redirect_to=" + encodeURIComponent(HERE), { body: { email, password: pass } });
        if (d && d.access_token) { keep(d); await start(); }
        else { authMode("login"); msg("auth-msg", "Ti ho mandato un'email: apri il link per confermare l'account, poi entra.", true); }
      } else if (mode === "forgot") {
        await api("/auth/v1/recover?redirect_to=" + encodeURIComponent(HERE), { body: { email } });
        msg("auth-msg", "Se l'indirizzo è registrato, ti arriva un'email con il link.", true);
      } else if (mode === "newpass") {
        await api("/auth/v1/user", { method: "PUT", auth: true, body: { password: pass } });
        await start();
      }
    } catch (err) {
      const t = /invalid login/i.test(err.message) ? "Email o password non corretti."
        : /not confirmed/i.test(err.message) ? "Conferma prima l'email: trovi il link nella tua casella di posta."
        : /already registered/i.test(err.message) ? "Questa email ha già un account: entra o recupera la password."
        : err.message;
      msg("auth-msg", t);
    } finally { $("auth-go").disabled = false; }
  };

  /* ---------- stato e avvio ---------- */
  let st = null; // stato dal server
  async function start() {
    if (!sess) { show("auth"); authMode("login"); return; }
    if (notice === "recovery") { notice = ""; show("auth"); authMode("newpass"); return; }
    try {
      if (!sess.uid) { const u = await api("/auth/v1/user", { auth: true }); sess.uid = u.id; sess.email = u.email; keep(sess); }
      const q = new URLSearchParams(location.search);
      if (q.get("pagamento")) {
        history.replaceState(null, "", HERE);
        st = q.get("pagamento") === "ok" ? await fn("confirm", { session_id: q.get("session_id") || "" }) : await fn("status");
        if (q.get("pagamento") === "ok") welcomePremium = st.premium;
      } else st = await fn("status");
    } catch (e) {
      if (e.status === 401) { drop(); show("auth"); authMode("login"); return; }
      show("auth"); authMode("login"); msg("auth-msg", "Non riesco a collegarmi. Controlla la connessione e riprova."); return;
    }
    if (!st.profile || !st.profile.adult) return setup();
    openChat();
  }
  let welcomePremium = false;

  /* ---------- scelta della compagnia ---------- */
  const NAMES = { f: "Sofia", m: "Leonardo", n: "Babbo Natale" };
  const SWATCH = { castani: "#6b4226", biondi: "#e3c27a", neri: "#1c1a1a", rossi: "#b4512a", brizzolati: "#a9a6a2",
    azzurri: "#5aa0d8", verdi: "#5f9a5c", marroni: "#5a3a22" };
  let look = { f: LOOK.parse(LOOK.DEFAULT.f), m: LOOK.parse(LOOK.DEFAULT.m) }; // l'ultima scelta per donna e per uomo
  const curG = () => document.querySelector("input[name=g]:checked").value;

  /* Foto dell'utente come ritratto: privata, nello spazio «compagnia-foto/<id utente>/avatar.jpg» */
  const PHOTO = () => "/storage/v1/object/compagnia-foto/" + sess.uid + "/avatar.jpg";
  const PCACHE = "elyou-photo";
  let photoMode = false, photoBlob = null;
  const toData = (blob) => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(blob); });
  function cachePhoto(lk, data) { try { localStorage.setItem(PCACHE, JSON.stringify({ uid: sess.uid, v: lk.split("-")[2] || "", data })); } catch (e) { /* spazio pieno: si riscarica */ } }
  function forgetPhoto() { LOOK.photo = ""; try { localStorage.removeItem(PCACHE); } catch (e) { /* niente */ } }
  async function loadPhoto(lk) {
    if (!LOOK.isPhoto(lk)) return;
    const v = lk.split("-")[2] || "";
    try { const c = JSON.parse(localStorage.getItem(PCACHE) || "null"); if (c && c.uid === sess.uid && c.v === v && c.data) { LOOK.photo = c.data; return; } } catch (e) { /* niente */ }
    try {
      const res = await fetch(SB + "/storage/v1/object/authenticated/compagnia-foto/" + sess.uid + "/avatar.jpg?v=" + v, { headers: { apikey: KEY, Authorization: "Bearer " + (await token()) } });
      if (!res.ok) return;
      LOOK.photo = await toData(await res.blob());
      cachePhoto(lk, LOOK.photo);
    } catch (e) { /* resta il volto predefinito */ }
  }
  // ritaglio 3:4 (un po' verso l'alto, dove di solito c'è il viso), 600×800, JPEG
  async function shrink(file) {
    const src = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
      const W = 600, H = 800, r = W / H;
      let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
      if (sw / sh > r) { const w = sh * r; sx = (sw - w) / 2; sw = w; } else { const h = sw / r; sy = Math.max(0, Math.min(sh - h, (sh - h) * 0.3)); sh = h; }
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      cv.getContext("2d").drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
      return await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.86));
    } finally { URL.revokeObjectURL(src); }
  }
  function applyMode() {
    const santa = curG() === "n";
    if (santa) photoMode = false;
    $("s-traits").hidden = photoMode || santa;
    $("s-santa-box").hidden = !santa;
    $("s-photo-btn").hidden = santa;
    $("s-photo-box").hidden = !photoMode;
    $("s-photo-off").hidden = !photoMode;
    $("s-ai-note").hidden = photoMode;
    $("s-photo-btn").firstChild.textContent = photoMode ? "📷 Cambia foto" : "📷 Usa una tua foto";
    preview();
  }
  $("s-photo").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (!/^image\//.test(f.type)) return msg("setup-msg", "Scegli un'immagine (JPG o PNG).");
    try {
      photoBlob = await shrink(f);
      if (!photoBlob) throw new Error("vuota");
      LOOK.photo = await toData(photoBlob);
      photoMode = true; $("s-consent").checked = false; msg("setup-msg", "");
      applyMode();
    } catch (err) { msg("setup-msg", "Non riesco ad aprire questa foto: provane un'altra (JPG o PNG)."); }
  });
  $("s-photo-off").onclick = () => { photoMode = false; photoBlob = null; applyMode(); };
  function traits() {
    const g = curG(), box = $("s-traits");
    box.innerHTML = "";
    if (g === "n") return preview(); // Babbo Natale ha un volto solo
    Object.entries(LOOK.OPT[g]).forEach(([k, opts]) => {
      const fs = document.createElement("fieldset"); fs.className = "trait";
      fs.innerHTML = `<legend>${LOOK.LABELS[k]}</legend><div class="opts"></div>`;
      opts.forEach(([v, label]) => {
        const l = document.createElement("label");
        l.innerHTML = `<input type="radio" name="t-${k}" value="${v}"${look[g][k] === v ? " checked" : ""} /><span>${SWATCH[v] ? `<i style="background:${SWATCH[v]}"></i>` : ""}${label}</span>`;
        l.querySelector("input").addEventListener("change", () => { look[g][k] = v; preview(); });
        fs.querySelector(".opts").appendChild(l);
      });
      box.appendChild(fs);
    });
    preview();
  }
  function preview() {
    const g = curG(), n = $("s-preview");
    n.dataset.g = g === "n" ? "m" : g;
    n.dataset.look = g === "n" ? LOOK.SANTA : photoMode && LOOK.photo ? "foto-" + g + "-anteprima" : LOOK.code(look[g]);
    n.classList.add("loading");
    paintAvatars(n.parentElement);
    const img = n.querySelector("img");
    if (img.complete) n.classList.remove("loading"); else img.onload = img.onerror = () => n.classList.remove("loading");
  }
  function setup() {
    const p = (st && st.profile) || {};
    const g = p.companion_gender || "f";
    const santa = LOOK.isSanta(p.look);
    $("s-santa-opt").hidden = !(santa || LOOK.season());
    document.querySelector(`input[name=g][value=${santa ? "n" : g}]`).checked = true;
    if (p.look && !santa) look[g] = LOOK.parse(p.look, g);
    $("s-cname").value = p.companion_name || NAMES[santa ? "n" : g];
    $("s-uname").value = p.user_name || "";
    $("s-int").value = p.interests || "";
    $("s-adult").checked = !!p.adult;
    msg("setup-msg", "");
    photoMode = LOOK.isPhoto(p.look); photoBlob = null;
    $("s-consent").checked = photoMode;
    traits();
    applyMode();
    show("setup");
  }
  document.querySelectorAll("input[name=g]").forEach((r) => r.addEventListener("change", () => {
    const v = $("s-cname").value.trim();
    if (!v || Object.values(NAMES).includes(v)) $("s-cname").value = NAMES[r.value];
    traits();
    applyMode();
  }));
  $("setup-form").onsubmit = async (e) => {
    e.preventDefault();
    const santa = curG() === "n";
    const g = santa ? "m" : curG();
    const name = $("s-cname").value.trim();
    if (!name) return msg("setup-msg", "Dagli un nome.");
    if (!$("s-adult").checked) return msg("setup-msg", "ELYOU è riservata ai maggiori di 18 anni.");
    const before = (st && st.profile && st.profile.look) || "";
    let lk = santa ? LOOK.SANTA : LOOK.code(look[g]);
    if (photoMode && !santa) {
      if (!photoBlob && !(LOOK.isPhoto(before) && LOOK.photo)) return msg("setup-msg", "Scegli una foto, oppure torna ai volti già pronti.");
      if (!$("s-consent").checked) return msg("setup-msg", "Conferma che la foto è tua o di un adulto che ti ha dato il permesso.");
      lk = "foto-" + g + "-" + (photoBlob ? Date.now().toString(36) : before.split("-")[2]);
    }
    const row = { user_id: sess.uid, companion_gender: g, look: lk, companion_name: name.slice(0, 30), user_name: $("s-uname").value.trim().slice(0, 40),
      interests: $("s-int").value.trim().slice(0, 400), adult: true, updated_at: new Date().toISOString() };
    const go = $("setup-form").querySelector("button[type=submit]");
    go.disabled = true;
    try {
      if (photoMode && photoBlob) {
        msg("setup-msg", "Carico la foto…", true);
        const up = await fetch(SB + PHOTO(), { method: "POST", body: photoBlob,
          headers: { apikey: KEY, Authorization: "Bearer " + (await token()), "Content-Type": "image/jpeg", "x-upsert": "true", "cache-control": "no-cache" } });
        if (!up.ok) throw new Error("caricamento della foto");
      }
      await api("/rest/v1/compagnia_profiles?on_conflict=user_id", { auth: true, body: row, headers: { Prefer: "resolution=merge-duplicates,return=minimal" } });
      if (photoMode && photoBlob) {
        msg("setup-msg", "Controllo la foto…", true);
        try { await fn("photo"); }
        catch (err) {
          if (err.status === 422) {
            forgetPhoto(); photoBlob = null; st = await fn("status"); applyMode();
            return msg("setup-msg", "Questa foto non si può usare: " + ((err.data && err.data.reason) || "scegline un'altra") + ".");
          }
          throw err;
        }
        cachePhoto(lk, LOOK.photo); photoBlob = null;
      }
      if (!photoMode && LOOK.isPhoto(before)) { // tornato ai volti già pronti: la foto si cancella
        forgetPhoto();
        token().then((t) => fetch(SB + "/storage/v1/object/compagnia-foto/" + sess.uid + "/avatar.jpg", { method: "DELETE", headers: { apikey: KEY, Authorization: "Bearer " + t } })).catch(() => {});
      }
      msg("setup-msg", "");
      st = await fn("status");
      openChat();
    } catch (err) { msg("setup-msg", "Salvataggio non riuscito: " + err.message); }
    finally { go.disabled = false; }
  };

  /* ---------- conversazione ---------- */
  const log = $("log"), text = $("c-text");
  let lastActivity = Date.now(), busy = false, loaded = false;
  const P = () => st.profile;
  const fem = () => P().companion_gender === "f";

  function bubble(role, t) {
    const b = document.createElement("div");
    b.className = "bubble " + role; b.textContent = t;
    log.appendChild(b); log.scrollTop = log.scrollHeight;
    return b;
  }
  function note(t, button) {
    const b = bubble("note", t);
    if (button) { const x = document.createElement("button"); x.className = "btn primary"; x.textContent = button; x.onclick = () => openPaywall(false); b.append(document.createElement("br"), x); }
    return b;
  }

  async function openChat() {
    show("chat");
    const g = P().companion_gender;
    if (LOOK.isPhoto(P().look) && !LOOK.photo) await loadPhoto(P().look);
    ["c-av", "hero-av", "pw-av"].forEach((id) => { $(id).dataset.g = g; $(id).dataset.look = P().look || ""; });
    paintAvatars();
    $("c-name").textContent = P().companion_name;
    paintTime();
    if (!loaded) {
      loaded = true;
      try {
        const h = await fn("history");
        log.innerHTML = "";
        (h.messages || []).forEach((m) => bubble(m.role, m.content));
        if (!h.messages || !h.messages.length) greet();
      } catch (e) { greet(); }
    }
    if (welcomePremium) { welcomePremium = false; bubble("assistant", fem() ? "Che bello, adesso sono tutta tua, senza orologio. ✨ Di cosa parliamo?" : "Che bello, adesso sono tutto tuo, senza orologio. ✨ Di cosa parliamo?"); }
    if (outOfTime()) limitReached();
    xmas();
  }

  /* ---------- sorpresa di Natale: Babbo Natale saluta, una volta al giorno durante le feste ---------- */
  const XKEY = "elyou-natale";
  function xmas(force) {
    const day = new Date().toDateString();
    try { if (!force && (!LOOK.season() || localStorage.getItem(XKEY) === day)) return; localStorage.setItem(XKEY, day); } catch (e) { if (!force) return; }
    const box = $("xmas"), v = $("xmas-v"), snd = $("xmas-sound");
    stopVoice();
    if (!v.getAttribute("src")) v.src = "volti/v/natale-ciao.mp4";
    box.hidden = false;
    const go = (muted) => { v.muted = muted; v.currentTime = 0; return v.play(); };
    go(false).then(() => { snd.hidden = true; }).catch(() => { // il telefono blocca l'audio senza un tocco: parte muto
      go(true).catch(() => {});
      snd.hidden = false;
    });
  }
  function xmasSound() { $("xmas-sound").hidden = true; const v = $("xmas-v"); v.muted = false; v.currentTime = 0; v.play().catch(() => {}); }
  $("xmas-sound").onclick = xmasSound;
  $("xmas-v").onclick = xmasSound;
  $("xmas-again").onclick = xmasSound;
  $("xmas-close").onclick = () => { const v = $("xmas-v"); v.pause(); $("xmas").hidden = true; };
  $("xmas").addEventListener("click", (e) => { if (e.target.id === "xmas") $("xmas-close").onclick(); });
  function greet() {
    const n = P().user_name ? " " + P().user_name : "";
    const h = new Date().getHours();
    const saluto = h < 6 ? "Ancora in piedi a quest'ora" : h < 13 ? "Buongiorno" : h < 18 ? "Buon pomeriggio" : "Buonasera";
    if (LOOK.isSanta(P().look)) return bubble("assistant", `Oh oh oh! ${saluto}${n}! Sono proprio io, Babbo Natale. 🎅 Mi sono preso una pausa dal laboratorio degli elfi per fare due chiacchiere con te. Raccontami: come ti stai preparando alle feste?`);
    const t = h < 6 ? `${saluto}${n}? Allora teniamoci compagnia. Come stai, davvero?`
      : `${saluto}${n}! Sono ${P().companion_name}. Sono felice di conoscerti. Raccontami: com'è andata la tua giornata?`;
    bubble("assistant", t);
  }

  async function send(t) {
    if (busy || !t) return;
    if (outOfTime()) return limitReached();
    unlockVoice(); // iPhone: la voce parte solo se "sbloccata" durante un tocco
    busy = true; $("c-go").disabled = true; lastActivity = Date.now();
    bubble("user", t);
    text.value = ""; grow();
    const wait = document.createElement("div"); wait.className = "bubble assistant typing"; wait.innerHTML = "<i></i><i></i><i></i>";
    log.appendChild(wait); log.scrollTop = log.scrollHeight;
    $("hero-av").classList.add("thinking"); $("c-state").textContent = "sta scrivendo…";
    try {
      const r = await fn("chat", { text: t });
      noAI = false; st = r.status; wait.remove();
      await reveal(r.reply);
    } catch (e) {
      wait.remove();
      if (e.status === 402) { st = (e.data && e.data.status) || st; limitReached(); }
      else if (e.status === 401) { drop(); show("auth"); authMode("login"); }
      else if (e.status === 503) { noAI = true; note("Non posso ancora risponderti: il collegamento con l'intelligenza artificiale non è attivo. Il tuo tempo gratis non scorre. Riprova più tardi."); }
      else if (e.status === 429) note("C'è tanta gente che chiacchiera in questo momento: riprova tra qualche secondo.");
      else note("Non è arrivato il messaggio. Controlla la connessione e riprova.");
    } finally {
      busy = false; $("c-go").disabled = false;
      $("hero-av").classList.remove("thinking"); $("c-state").textContent = "online";
      paintTime(); lastActivity = Date.now();
    }
  }
  // la risposta compare un po' alla volta, mentre l'avatar "parla"
  async function reveal(t) {
    const b = bubble("assistant", "");
    $("hero-av").classList.add("talking");
    const voice = voiceOn ? say(t, false) : Promise.resolve(false); // la voce si prepara mentre compare il testo
    const step = Math.max(1, Math.round(t.length / 60));
    for (let i = 0; i < t.length; i += step) { b.textContent = t.slice(0, i + step); log.scrollTop = log.scrollHeight; await new Promise((r) => setTimeout(r, 18)); }
    b.textContent = t;
    const started = await Promise.race([voice, new Promise((r) => setTimeout(() => r(false), 9000))]);
    // senza voce, il volto "parla" per il tempo che servirebbe a dire la frase (fino a 9 s)
    if (!started) { stopVoice(); $("hero-av").classList.add("talking"); await new Promise((r) => setTimeout(r, Math.min(9000, Math.max(1200, t.length * 55 - 1100)))); $("hero-av").classList.remove("talking"); }
  }

  /* Ritratto interattivo: segue il dito o il mouse, e una carezza fa nascere dei cuori */
  (function () {
    const hero = $("hero-av"), stage = $("stage");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tilt = (x, y) => { hero.style.transform = `perspective(700px) rotateY(${x * 9}deg) rotateX(${-y * 7}deg)`; };
    const follow = (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / innerWidth * 2, y = (e.clientY - (r.top + r.height / 2)) / innerHeight * 2;
      tilt(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
    };
    $("chat").addEventListener("pointermove", follow);
    $("chat").addEventListener("pointerleave", () => tilt(0, 0));
    hero.addEventListener("click", (e) => {
      hero.classList.remove("caress"); void hero.offsetWidth; hero.classList.add("caress");
      for (let i = 0; i < 6; i++) {
        const h = document.createElement("span"); h.className = "heart"; h.textContent = "❤";
        h.style.left = (e.offsetX || hero.clientWidth / 2) + (Math.random() * 60 - 30) + "px";
        h.style.top = (e.offsetY || hero.clientHeight / 2) + "px";
        h.style.animationDelay = i * 0.08 + "s"; h.style.fontSize = 14 + Math.random() * 12 + "px";
        stage.appendChild(h); h.addEventListener("animationend", () => h.remove());
      }
      if (!hero.classList.contains("talking") && !busy) {
        hero.classList.add("talking"); setTimeout(() => { if (!busy && !speaking) hero.classList.remove("talking"); }, 1800);
      }
    });
  })();

  $("send").onsubmit = (e) => { e.preventDefault(); send(text.value.trim()); };
  text.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !matchMedia("(pointer:coarse)").matches) { e.preventDefault(); send(text.value.trim()); } });
  function grow() { text.style.height = "auto"; text.style.height = Math.min(140, text.scrollHeight) + "px"; }
  text.addEventListener("input", () => { grow(); lastActivity = Date.now(); });
  text.addEventListener("focus", () => $("chat").classList.add("compact"));
  text.addEventListener("blur", () => setTimeout(() => $("chat").classList.remove("compact"), 150));
  ["pointerdown", "keydown", "scroll"].forEach((ev) => document.addEventListener(ev, () => { lastActivity = Date.now(); }, { passive: true, capture: true }));

  /* ---------- tempo gratuito ---------- */
  let localUsed = 0;
  let noAI = false; // il servizio non risponde: il tempo gratis non scorre
  const active = () => !noAI && !$("chat").hidden && document.visibilityState === "visible" && (Date.now() - lastActivity < 120000 || speaking);
  function outOfTime() { return st && !st.premium && remaining() <= 0; }
  function remaining() { return st.premium ? Infinity : Math.max(0, st.remaining_seconds - localUsed); }
  function paintTime() {
    const c = $("c-time");
    if (!st) return;
    if (st.premium) { c.textContent = "Premium ✨"; c.className = "chip premium"; return; }
    const r = remaining(), m = Math.floor(r / 60), s = Math.floor(r % 60);
    c.textContent = r > 0 ? `Gratis ${m}:${String(s).padStart(2, "0")}` : "Minuti finiti";
    c.className = "chip" + (r < 120 ? " low" : "");
  }
  setInterval(() => {
    if (!st || st.premium || $("chat").hidden) return;
    if (active()) localUsed += 1; // stima locale tra un battito e l'altro
    paintTime();
    if (!busy && remaining() <= 0 && !limitShown) limitReached();
  }, 1000);
  // battito ogni 30 secondi mentre l'app è aperta e in uso: il server conta il tempo vero
  setInterval(async () => {
    if (!st || st.premium || !active() || busy) return;
    try { st = await fn("tick"); localUsed = 0; paintTime(); } catch (e) { /* riprova al prossimo battito */ }
  }, 30000);
  let limitShown = false;
  function limitReached() {
    paintTime();
    text.disabled = true; $("c-go").disabled = true; text.placeholder = "Ci sentiamo domani… o passa a Premium";
    if (!limitShown) {
      limitShown = true;
      note(`Per oggi i tuoi 10 minuti gratuiti sono finiti. ${P().companion_name} ti aspetta domani, oppure puoi continuare subito con Premium.`, "Continua con Premium");
      openPaywall(true);
    }
  }
  function unlock() { limitShown = false; text.disabled = false; $("c-go").disabled = false; text.placeholder = "Scrivi un messaggio…"; paintTime(); }

  /* ---------- Premium ---------- */
  function openPaywall(limit) {
    $("pw-title").textContent = limit ? "Restiamo ancora un po'?" : "ELYOU Premium";
    $("pw-text").textContent = limit ? `I 10 minuti gratuiti di oggi sono finiti. Con Premium puoi continuare a parlare con ${P().companion_name} senza limiti.` : `Parla con ${P().companion_name} quanto vuoi, quando vuoi.`;
    msg("pw-msg", "");
    if (!$("paywall").open) $("paywall").showModal();
  }
  $("c-time").onclick = () => (st.premium ? openSettings() : openPaywall(outOfTime()));
  $("pw-close").onclick = () => $("paywall").close();
  async function checkout(btn, out) {
    btn.disabled = true; msg(out, "Ti porto alla pagina di pagamento…", true);
    try {
      const r = await fn("checkout");
      if (r.url) location.href = r.url;
      else if (r.premium) { st = await fn("status"); unlock(); $("paywall").close(); }
    } catch (e) { msg(out, e.status === 503 ? "I pagamenti non sono ancora attivi. Riprova più tardi." : "Non riesco ad aprire il pagamento: " + e.message); }
    finally { btn.disabled = false; }
  }
  $("pw-buy").onclick = () => checkout($("pw-buy"), "pw-msg");

  /* ---------- impostazioni ---------- */
  function openSettings() {
    const d = st.renews_at ? new Date(st.renews_at).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" }) : "";
    $("st-plan").textContent = st.premium
      ? (st.cancel_at_period_end ? `Premium attivo fino al ${d}. Non si rinnoverà.` : `Premium attivo${d ? ", si rinnova il " + d : ""}.`)
      : `Piano gratuito: ${Math.ceil(remaining() / 60)} minuti rimasti oggi su 10.`;
    $("st-premium").hidden = st.premium;
    $("st-manage").hidden = !st.can_manage;
    $("settings").showModal();
  }
  $("c-menu").onclick = openSettings;
  $("st-close").onclick = () => $("settings").close();
  $("st-premium").onclick = () => { $("settings").close(); openPaywall(false); };
  $("st-manage").onclick = async () => {
    try { const r = await fn("portal"); if (r.url) location.href = r.url; } catch (e) { alert("Non riesco ad aprire la gestione dell'abbonamento: " + e.message); }
  };
  $("st-change").onclick = () => { $("settings").close(); stopVoice(); setup(); };
  $("st-clear").onclick = async () => {
    if (!confirm(`Cancellare tutta la conversazione? ${P().companion_name} non ricorderà più quello che vi siete detti.`)) return;
    try { await api("/rest/v1/compagnia_messages?user_id=eq." + sess.uid, { method: "DELETE", auth: true, headers: { Prefer: "return=minimal" } }); log.innerHTML = ""; greet(); $("settings").close(); }
    catch (e) { alert("Cancellazione non riuscita: " + e.message); }
  };
  $("st-out").onclick = async () => {
    try { await api("/auth/v1/logout", { method: "POST", auth: true }); } catch (e) { /* già uscito */ }
    forgetPhoto(); drop(); stopVoice(); loaded = false; log.innerHTML = ""; st = null; $("settings").close(); show("auth"); authMode("login");
  };

  /* ---------- voce: lettura ad alta voce e dettatura ---------- */
  let voiceOn = false, speaking = false;
  try { voiceOn = localStorage.getItem("elyou-voice") !== "0"; } catch (e) { /* niente */ }
  const canSpeak = "speechSynthesis" in window;
  function paintVoice() { $("c-voice").setAttribute("aria-pressed", String(voiceOn)); $("c-voice").textContent = voiceOn ? "🔊" : "🔈"; }
  paintVoice();
  $("c-voice").onclick = () => { voiceOn = !voiceOn; try { localStorage.setItem("elyou-voice", voiceOn ? "1" : "0"); } catch (e) { /* niente */ } if (!voiceOn) stopVoice(); else { unlockVoice(true); say("Eccomi, mi senti? Adesso ti leggo io le mie risposte.", true); } paintVoice(); };
  const FEMALE = /alice|elsa|federica|paola|isabella|chiara|bianca|carla|emma|gianna|giulia|female|donna|google italiano/i;
  const MALE = /luca|diego|cosimo|giorgio|roberto|giuseppe|matteo|pietro|male|uomo/i;
  function voiceFor() {
    const vs = speechSynthesis.getVoices().filter((v) => /^it/i.test(v.lang));
    const want = fem() ? FEMALE : MALE, avoid = fem() ? MALE : FEMALE;
    return vs.find((v) => want.test(v.name) && !avoid.test(v.name)) || vs.find((v) => !avoid.test(v.name)) || vs[0] || null;
  }
  function speak(t) {
    if (!canSpeak) return false;
    stopVoice();
    const u = new SpeechSynthesisUtterance(t.replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, ""));
    const v = voiceFor(); if (v) u.voice = v;
    u.lang = "it-IT"; u.rate = 1; u.pitch = fem() ? 1.08 : 0.92;
    u.onstart = () => { speaking = true; $("hero-av").classList.add("talking"); };
    u.onend = u.onerror = () => { if (!speaking) return; speaking = false; $("hero-av").classList.remove("talking"); };
    speechSynthesis.speak(u);
    return true;
  }
  // Voce naturale (ElevenLabs, dalla funzione «compagnia»): un solo elemento audio, "sbloccato" con un tocco (iPhone)
  const SILENT = "data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAABgAAAykAWlpaWlpaWlpaWlpaWlpaWnt7e3t7e3t7e3t7e3t7e3t7nJycnJycnJycnJycnJycnL29vb29vb29vb29vb29vb293t7e3t7e3t7e3t7e3t7e3t7/////////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQCowAAAAAAAAMpso+sIAAAAAAAAAAAAAAAAAD/80DEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsRbAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=";
  const player = new Audio();
  player.preload = "auto";
  let natural = true, playURL = "";
  player.addEventListener("playing", () => { if (player.src === SILENT) return; speaking = true; $("hero-av").classList.add("talking"); });
  const quiet = () => { if (player.src === SILENT) return; speaking = false; $("hero-av").classList.remove("talking"); };
  player.addEventListener("ended", quiet); player.addEventListener("pause", quiet); player.addEventListener("error", quiet);
  // legge t: prima con la voce naturale, altrimenti con quella del telefono. true se la voce è partita
  async function say(t, sample) {
    if (natural) {
      try {
        const res = await fetch(FN, { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + (await token()), "Content-Type": "application/json" }, body: JSON.stringify({ action: "voice", sample: !!sample }) });
        if (res.ok && /audio/.test(res.headers.get("content-type") || "")) {
          const blob = await res.blob();
          if (!voiceOn) return false;
          stopVoice();
          if (playURL) URL.revokeObjectURL(playURL);
          playURL = URL.createObjectURL(blob);
          player.src = playURL;
          await player.play();
          return true;
        }
        if (res.status === 503) natural = false; // voce naturale non ancora attiva: si usa quella del telefono
      } catch (e) { /* riprova con la voce del telefono */ }
    }
    if (!voiceOn || !speak(t)) return false;
    await new Promise((r) => setTimeout(r, 1200));
    return speaking;
  }
  let unlocked = false;
  function unlockVoice(force) {
    if (!voiceOn || (unlocked && !force)) return;
    try { player.src = SILENT; const r = player.play(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* niente */ }
    if (canSpeak) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; u.lang = "it-IT"; speechSynthesis.speak(u); }
    unlocked = true;
  }
  function stopVoice() {
    if (canSpeak) speechSynthesis.cancel();
    if (player.src && player.src !== SILENT && !player.paused) player.pause();
    speaking = false; $("hero-av").classList.remove("talking");
  }
  if (canSpeak) speechSynthesis.getVoices(); // alcuni browser caricano le voci solo dopo la prima richiesta

  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (Rec) {
    const mic = $("c-mic"); mic.hidden = false;
    let rec = null;
    mic.onclick = () => {
      unlockVoice();
      if (rec) { rec.stop(); return; }
      if (outOfTime()) return limitReached();
      stopVoice();
      rec = new Rec(); rec.lang = "it-IT"; rec.interimResults = true;
      mic.classList.add("on"); lastActivity = Date.now();
      rec.onresult = (e) => { text.value = Array.from(e.results).map((r) => r[0].transcript).join(""); grow(); lastActivity = Date.now(); };
      rec.onend = () => { mic.classList.remove("on"); rec = null; const t = text.value.trim(); if (t) send(t); };
      rec.onerror = () => { mic.classList.remove("on"); rec = null; };
      rec.start();
    };
  }

  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") stopVoice(); });
  if (notice && notice !== "recovery") { show("auth"); authMode("login"); msg("auth-msg", notice); notice = ""; }
  else start();
})();
