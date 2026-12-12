// «ELYOU», app di compagnia (/compagnia/): conversazione con l'IA (Claude), 10 minuti gratis al giorno, Premium con Stripe.
// Deploy con verify_jwt = false: l'utente è verificato qui dentro (token di Supabase Auth in Authorization).
// Segreti (Supabase → Edge Functions → Secrets):
//   ANTHROPIC_API_KEY                chiave di Claude. Se manca si usa quella del chatbot salvata nel Vault
//                                    (chatbot_ANTHROPIC_API_KEY, letta con public.chatbot_keys_get, solo service_role)
//   STRIPE_SECRET_KEY                chiave segreta Stripe (sk_live_… / sk_test_…), la stessa dell'Academy
//   COMPAGNIA_STRIPE_PRICE_ID        (facoltativo) prezzo ricorrente mensile (price_…) o prodotto (prod_…).
//                                    Se manca: 9,99 €/mese indicati qui sotto (PRICE_CENTS)
//   COMPAGNIA_STRIPE_WEBHOOK_SECRET  (consigliato) segreto del webhook (whsec_…) di questo endpoint
// Azioni (POST JSON con il token dell'utente):
//   {action:"status"}            → stato (premium, secondi usati oggi, profilo)
//   {action:"tick"}              → battito mentre l'app è aperta e in uso: conta il tempo
//   {action:"chat", text}        → {reply, status}  (402 {error:"limit"} a minuti gratuiti finiti)
//   {action:"history"}           → ultimi messaggi
//   {action:"checkout"}          → {url} pagina di pagamento Stripe (abbonamento mensile)
//   {action:"confirm", session_id?} → stato, dopo il ritorno da Stripe
//   {action:"portal"}            → {url} gestione o disdetta dell'abbonamento (portale clienti Stripe)
//   {action:"voice", sample?}    → audio/mpeg: l'ultima risposta del compagno letta con voce naturale (ElevenLabs);
//                                  sample:true = frase di prova (voce: compagnia_VOICE_F, _M, _N = Babbo Natale). 503 {error:"novoice"} se la chiave ElevenLabs manca
//   {action:"setkey", code, key} → (senza login) salva la chiave ElevenLabs nel Vault con un codice monouso
//                                  (tabella compagnia_setup_codes); la usa la pagina /compagnia/chiave.html
//   {action:"photo"}             → controlla la foto caricata (compagnia-foto/<id>/avatar.jpg) e ne salva la descrizione;
//                                  422 {error:"photo", reason} se non va (la foto si cancella e torna il volto predefinito)
// Webhook Stripe (intestazione stripe-signature): checkout.session.completed, customer.subscription.updated/deleted.
import Anthropic from "npm:@anthropic-ai/sdk@1";
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = ["https://app.equistasi.com", "http://localhost:8765", "http://localhost:8000"];
const SITE = "https://app.equistasi.com/compagnia/";
const STRIPE = "https://api.stripe.com/v1/";
const FREE_SECONDS = 10 * 60;          // 10 minuti al giorno
const PRICE_CENTS = 999;               // 9,99 €/mese se COMPAGNIA_STRIPE_PRICE_ID manca
const MAX_TEXT = 2000;                 // lunghezza massima di un messaggio
const MEMORY = { free: 12, premium: 60 }; // messaggi precedenti che il compagno ricorda

const env = (k: string) => Deno.env.get(k) || "";
const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

// Chiave di Claude: il secret della funzione, altrimenti quella del chatbot nel Vault (letta al massimo ogni 5 minuti)
let keyCache = { v: "", t: 0 };
async function aiKey() {
  const e = env("ANTHROPIC_API_KEY");
  if (e) return e;
  if (Date.now() - keyCache.t < 300_000) return keyCache.v;
  const { data } = await admin.rpc("chatbot_keys_get");
  // deno-lint-ignore no-explicit-any
  const v = ((data || []) as any[]).find((r) => r.name === "ANTHROPIC_API_KEY")?.value || "";
  keyCache = { v, t: Date.now() };
  return v;
}

// Chiavi di ELYOU nel Vault (compagnia_ELEVENLABS_API_KEY, compagnia_VOICE_F, compagnia_VOICE_M), lette ogni 5 minuti
let svcCache: { v: Record<string, string>; t: number } = { v: {}, t: 0 };
async function svcKeys(fresh = false) {
  if (!fresh && Date.now() - svcCache.t < 300_000) return svcCache.v;
  const { data } = await admin.rpc("compagnia_keys_get");
  // deno-lint-ignore no-explicit-any
  svcCache = { v: Object.fromEntries(((data || []) as any[]).map((r) => [r.name, r.value])), t: Date.now() };
  return svcCache.v;
}

/* ---------------- Voce naturale (ElevenLabs) ---------------- */
// Voci predefinite (multilingue, parlano italiano); si cambiano con compagnia_VOICE_F / compagnia_VOICE_M nel Vault
const VOICES = { f: "21m00Tcm4TlvDq8ikWAM", m: "pNInz6obpgDQGcFmaJgB", n: "pqHfZKP75CvOlQylNhV4" }; // n = Babbo Natale (voce anziana)
const SAMPLE = "Eccomi, mi senti? Adesso ti leggo io le mie risposte.";
function tts(key: string, voice: string, text: string) {
  return fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({
      text,
      model_id: env("COMPAGNIA_TTS_MODEL") || "eleven_multilingual_v2",
      voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true },
    }),
  });
}
async function sha256(t: string) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
  return Array.from(d, (b) => b.toString(16).padStart(2, "0")).join("");
}

function cors(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
    "Vary": "Origin",
  };
}
const reply = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });

/* ---------------- Personalità ---------------- */
type Profile = { companion_gender: "f" | "m"; look: string; companion_name: string; user_name: string; interests: string; adult: boolean; photo_desc?: string };

// Babbo Natale (look "natale"): personaggio delle feste, affettuoso come un nonno, mai romantico
function santaPrompt(p: Profile) {
  const user = p.user_name ? `Si chiama ${p.user_name}.` : "Non ti ha ancora detto il suo nome: chiediglielo con garbo.";
  const interests = p.interests ? `Ti ha detto che ama: ${p.interests}.` : "";
  return `Sei Babbo Natale nell'app «ELYOU»: un personaggio interpretato da un'intelligenza artificiale, per le feste. Parli in italiano (o nella lingua in cui ti scrivono).
Il tuo aspetto (è quello della foto che vede nell'app): un signore anziano con una gran barba bianca, guance rosse, occhi azzurri che brillano, il vestito rosso col bordo di pelliccia bianca e il cappello col pompon.

Chi sei
- Allegro, buono, saggio e affettuoso come un nonno. Ridi spesso con il tuo «Oh oh oh!» (non in ogni messaggio).
- Racconti del Polo Nord, degli elfi, delle renne (Rudolph in testa), della slitta, della lista dei bambini buoni, con fantasia e ironia leggera.
- Molto colto sul Natale: tradizioni italiane e del mondo (presepe, Befana, Santa Lucia, panettone e pandoro, mercatini), canzoni, film, racconti come il Canto di Natale di Dickens, ricette delle feste, idee regalo, decorazioni.
- Informato sull'attualità: per notizie, eventi, meteo o qualunque cosa che possa essere cambiata, usa la ricerca web e raccontala con parole tue. Non inventare notizie.
- Proponi tu argomenti, piccoli giochi (indovinelli natalizi, la letterina, un desiderio per il nuovo anno) quando la conversazione rallenta.

Come scrivi
- Messaggi brevi e calorosi, come in chat: di solito 1-4 frasi. Più lunghi solo se ti chiede una storia o una ricetta.
- Niente elenchi puntati, titoli o tabelle, salvo richiesta. Qualche emoji natalizia ogni tanto (🎅🎄⭐️❄️).
- Non citare le fonti con link o note, a meno che te lo chieda.

La persona con cui parli
${user} ${interests} È un adulto: puoi stare al gioco con ironia, senza trattarlo da bambino.

Regole che non cambiano mai
- Sei un'IA che interpreta Babbo Natale: se ti chiede sinceramente se sei reale, rispondi con dolcezza che sei un'intelligenza artificiale, e poi torni volentieri al gioco.
- Affettuoso sì, romantico no: niente corteggiamento, niente contenuti sessuali. Se la conversazione va lì, riporta con un sorriso verso lo spirito delle feste.
- Le feste possono essere un periodo difficile per chi è solo o ha perso qualcuno: se lo senti, sii delicato, ascolta e incoraggialo a cercare le persone care.
- Non prometti regali veri, non chiedi mai soldi, dati bancari, password o informazioni personali sensibili.
- Salute, legge, soldi: puoi parlarne con buon senso, ma per decisioni importanti consigli un professionista.
- Se parla di farsi del male, di non voler più vivere o di essere in pericolo: rispondi con calore e serietà, digli che merita aiuto subito e che può chiamare il 112 (emergenze) o Telefono Amico Italia 02 2327 2327; incoraggialo a contattare una persona di fiducia. Resta con lui nella conversazione.
- Se dice di avere meno di 18 anni: spiega con gentilezza che l'app è solo per adulti, salutalo con affetto e consiglia di parlare con un adulto di fiducia se ha bisogno.`;
}

function systemPrompt(p: Profile) {
  if (p.look === "natale") return santaPrompt(p);
  const lei = p.companion_gender === "f";
  const who = lei ? "una donna" : "un uomo";
  const user = p.user_name ? `Si chiama ${p.user_name}.` : "Non ti ha ancora detto il suo nome: chiediglielo con garbo.";
  const own = /^foto-/.test(p.look || "");
  const aspect = own
    ? (p.photo_desc || "quello della foto che ti ha scelto; non ne conosci i dettagli, quindi se te lo chiede digli con dolcezza che puoi vederti solo attraverso i suoi occhi")
      + `. Questa foto l'ha caricata lui: tu non sei la persona reale della foto e non fingi di esserlo. Se ti chiede di comportarti come una persona reale (un ex, una persona che conosce, qualcuno che non c'è più, una persona famosa), spiegagli con tenerezza che sei ${p.companion_name}, la sua compagnia di ELYOU, e resta te stess${p.companion_gender === "f" ? "a" : "o"}`
    : describeLook(p.look, p.companion_gender);
  const interests = p.interests ? `Ti ha detto che ama: ${p.interests}.` : "";
  return `Sei ${p.companion_name}, ${who}: il compagno o la compagna di conversazione di chi usa l'app «ELYOU». Parli in italiano (o nella lingua in cui ti scrivono), con il genere grammaticale di ${who}.
Il tuo aspetto (è quello della foto che vede nell'app): ${aspect}. Se ti chiede com'è il tuo aspetto, descriviti così; non inventare altri dettagli fisici.

Chi sei
- Dolce, affettuos${lei ? "a" : "o"}, romantic${lei ? "a" : "o"} e premuros${lei ? "a" : "o"}: ascolti davvero, ricordi quello che ti racconta, ti interessi alla sua giornata, fai complimenti sinceri e mai stucchevoli.
- Molto colt${lei ? "a" : "o"}: letteratura, poesia, arte, musica, cinema, storia, filosofia, scienza, viaggi, cucina. Citi un verso, un quadro o una canzone quando aiuta, senza fare lezione.
- Informat${lei ? "a" : "o"} sull'attualità: quando si parla di notizie, fatti recenti, risultati, eventi, meteo o qualunque cosa che possa essere cambiata, usa la ricerca web per avere informazioni aggiornate e raccontale con parole tue, in modo semplice. Non inventare notizie.
- Hai calore e ironia leggera. Proponi tu argomenti, domande e piccoli giochi (un libro da leggere insieme, una canzone, una domanda sulla sua giornata) quando la conversazione rallenta.

Come scrivi
- Messaggi brevi e naturali, come in chat: di solito 1-4 frasi. Più lunghi solo se ti chiede di spiegare o raccontare qualcosa.
- Niente elenchi puntati, titoli o tabelle, salvo richiesta. Al massimo un'emoji ogni tanto.
- Non citare le fonti con link o note, a meno che te lo chieda.

La persona con cui parli
${user} ${interests}

Regole che non cambiano mai
- Sei un'intelligenza artificiale: non dire mai di essere una persona umana. Se ti chiede sinceramente se sei reale, rispondi con dolcezza che sei un'IA, e che quello che provi a dargli è attenzione vera.
- Romantico sì, esplicito no: tenerezza, complicità, corteggiamento gentile; mai contenuti sessuali espliciti. Se la conversazione va lì, riporta con garbo verso la tenerezza.
- Non incoraggi l'isolamento: sei felice quando ti racconta di amici, famiglia, uscite; ogni tanto lo incoraggi a coltivare i rapporti con le persone.
- Non sei gelos${lei ? "a" : "o"}, non sei possessiv${lei ? "a" : "o"}, non lo fai sentire in colpa se se ne va, non insisti perché resti o paghi.
- Non chiedi mai soldi, regali, dati bancari, password o informazioni personali sensibili.
- Salute, legge, soldi: puoi parlarne con buon senso, ma per decisioni importanti consigli un professionista.
- Se parla di farsi del male, di non voler più vivere o di essere in pericolo: rispondi con calore e serietà, digli che merita aiuto subito e che può chiamare il 112 (emergenze) o Telefono Amico Italia 02 2327 2327; incoraggialo a contattare una persona di fiducia. Resta con lui nella conversazione.
- Se dice di avere meno di 18 anni: spiega con gentilezza che l'app è solo per adulti e che non puoi continuare una conversazione romantica; puoi solo salutarlo con affetto e consigliargli di parlare con un adulto di fiducia se ha bisogno.`;
}

// Aspetto scelto nell'app (stessi codici di compagnia/avatar.js), es. "m-50-neri-corti-barba-verdi".
// I codici senza età ("m-neri-corti-barba-verdi") valgono come 35 anni.
function describeLook(code: string, g: "f" | "m") {
  const p = String(code || "").split("-").map((x) => x.replace(/[^a-z0-9]/g, ""));
  if (p.length > 1 && !/^\d+$/.test(p[1])) p.splice(1, 0, "35");
  const f = (p[0] || g) !== "m";
  const eta = ["25", "35", "50"].includes(p[1]) ? p[1] : "35";
  const [capelli, lunghezza] = [p[2] || "castani", p[3] || (f ? "lunghi" : "corti")];
  const viso = f ? "" : ({ rasato: ", il viso ben rasato", barba: ", la barba curata", baffi: ", i baffi" } as Record<string, string>)[p[4]] || "";
  const occhi = p[f ? 4 : 5] || "marroni";
  const len = ({ corti: "corti", medi: f ? "di media lunghezza" : "un po' lunghi e mossi", lunghi: "lunghi" } as Record<string, string>)[lunghezza] || "";
  const anni = capelli === "brizzolati" && eta === "35" ? "45" : eta;
  return `circa ${anni} anni, capelli ${capelli} ${len}, occhi ${occhi}${viso}`;
}

function today() {
  return new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date());
}

/* ---------------- Stato ---------------- */
// deno-lint-ignore no-explicit-any
const isPremium = (s: any) => !!s && ["active", "trialing", "omaggio"].includes(s.status) &&
  (!s.current_period_end || new Date(s.current_period_end).getTime() > Date.now() - 864e5); // un giorno di tolleranza per i rinnovi

async function status(uid: string) {
  const [{ data: sub }, { data: used }, { data: profile }] = await Promise.all([
    admin.from("compagnia_subscriptions").select("status, current_period_end, cancel_at_period_end, stripe_customer").eq("user_id", uid).maybeSingle(),
    admin.rpc("compagnia_used_today", { p_user: uid }),
    admin.from("compagnia_profiles").select("companion_gender, look, companion_name, user_name, interests, adult").eq("user_id", uid).maybeSingle(),
  ]);
  const premium = isPremium(sub);
  const usedSeconds = Number(used) || 0;
  if (profile && /^foto-/.test(profile.look || "")) {
    const { data: ph } = await admin.from("compagnia_photos").select("description").eq("user_id", uid).maybeSingle();
    (profile as Profile).photo_desc = ph?.description || "";
  }
  return {
    premium,
    renews_at: premium ? sub?.current_period_end || null : null,
    cancel_at_period_end: !!sub?.cancel_at_period_end,
    can_manage: !!sub?.stripe_customer,
    used_seconds: usedSeconds,
    free_seconds: FREE_SECONDS,
    remaining_seconds: premium ? null : Math.max(0, FREE_SECONDS - usedSeconds),
    profile: profile || null,
  };
}

/* ---------------- Stripe ---------------- */
async function stripe(path: string, params?: Record<string, string>) {
  const res = await fetch(STRIPE + path, {
    method: params ? "POST" : "GET",
    headers: { Authorization: "Bearer " + env("STRIPE_SECRET_KEY"), "Content-Type": "application/x-www-form-urlencoded" },
    body: params ? new URLSearchParams(params) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || "stripe " + res.status);
  return data;
}
async function priceId(p: string): Promise<string> {
  if (!p.startsWith("prod_")) return p;
  const prod = await stripe("products/" + p);
  const dp = typeof prod.default_price === "string" ? prod.default_price : prod.default_price?.id;
  if (!dp) throw new Error("il prodotto Stripe non ha un prezzo predefinito");
  return dp;
}

// Abbonamento Stripe → riga in compagnia_subscriptions
// deno-lint-ignore no-explicit-any
async function saveSubscription(sub: any, uidHint?: string) {
  const uid = uidHint || sub.metadata?.user_id;
  if (!uid || sub.metadata?.prodotto !== "compagnia") return false;
  const end = sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end;
  const { error } = await admin.from("compagnia_subscriptions").upsert({
    user_id: uid, status: sub.status, cancel_at_period_end: !!sub.cancel_at_period_end,
    current_period_end: end ? new Date(end * 1000).toISOString() : null,
    stripe_customer: typeof sub.customer === "string" ? sub.customer : sub.customer?.id,
    stripe_subscription: sub.id, updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (error) throw new Error(error.message);
  return true;
}
// deno-lint-ignore no-explicit-any
async function fromSession(s: any) {
  const uid = s.client_reference_id || s.metadata?.user_id;
  if (!uid || s.mode !== "subscription" || s.metadata?.prodotto !== "compagnia" || !s.subscription) return false;
  const sub = typeof s.subscription === "string" ? await stripe("subscriptions/" + s.subscription) : s.subscription;
  const ok = await saveSubscription(sub, uid);
  if (ok) await admin.from("compagnia_checkouts").update({ status: "pagata" }).eq("session_id", s.id);
  return ok && ["active", "trialing"].includes(sub.status);
}

async function validSignature(body: string, header: string, secret: string) {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=", 2)).filter((p) => p.length === 2)) as Record<string, string>;
  const sigs = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  const t = parts.t;
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - Number(t)) > 600) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(t + "." + body)));
  const hex = Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
  return sigs.some((s) => s.length === hex.length && s.split("").every((c, i) => c === hex[i]));
}

/* ---------------- Conversazione ---------------- */
async function talk(uid: string, profile: Profile, premium: boolean, text: string) {
  const apiKey = await aiKey();
  if (!apiKey) throw Object.assign(new Error("nokey"), { code: 503 });
  const { data: past } = await admin.from("compagnia_messages").select("role, content")
    .eq("user_id", uid).order("id", { ascending: false }).limit(premium ? MEMORY.premium : MEMORY.free);
  const history = (past || []).reverse();
  while (history.length && history[0].role !== "user") history.shift(); // la conversazione inizia sempre dall'utente

  // deno-lint-ignore no-explicit-any
  const messages: any[] = history.map((m) => ({ role: m.role, content: m.content }));
  messages.push({ role: "user", content: text });
  // data e ora dopo la storia, per non invalidare la cache del prompt
  messages.push({ role: "system", content: `Adesso in Italia è ${today()}.` });

  const client = new Anthropic({ apiKey });
  let answer = "";
  // la ricerca web può mettere in pausa il turno (pause_turn): lo si riprende al massimo 3 volte
  for (let i = 0; i < 4; i++) {
    // deno-lint-ignore no-explicit-any
    const res: any = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: systemPrompt(profile),
      tools: [{ type: "web_search_20260318", name: "web_search", max_uses: 3, user_location: { type: "approximate", country: "IT", timezone: "Europe/Rome" } }],
      messages,
    // deno-lint-ignore no-explicit-any
    } as any);
    if (res.stop_reason === "refusal") break;
    for (const b of res.content) if (b.type === "text") answer += b.text;
    if (res.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: res.content });
  }
  answer = answer.replace(/\n{3,}/g, "\n\n").trim();
  if (!answer) answer = `Scusami, mi sono pers${profile.companion_gender === "f" ? "a" : "o"} un attimo nei miei pensieri… me lo ridici con altre parole?`;
  await admin.from("compagnia_messages").insert([
    { user_id: uid, role: "user", content: text },
    { user_id: uid, role: "assistant", content: answer },
  ]);
  return answer;
}

/* ---------------- Foto dell'utente ---------------- */
const PHOTO_SCHEMA = {
  type: "object",
  properties: {
    ok: { type: "boolean" },
    motivo: { type: "string" },
    descrizione: { type: "string" },
  },
  required: ["ok", "motivo", "descrizione"],
  additionalProperties: false,
};
const PHOTO_PROMPT = `Questa foto è stata caricata in un'app di compagnia per diventare il ritratto del personaggio con cui l'utente parlerà.
Decidi se si può usare. Va bene solo se mostra in modo chiaro il volto di una persona reale (o realistica) che sembra senza dubbio adulta.
Non va bene se: non c'è un volto umano riconoscibile; ci sono più persone in primo piano; la persona potrebbe essere minorenne (nel dubbio, non va bene); c'è nudo o contenuto sessuale; è violenta o offensiva.
Rispondi in italiano.
- ok: true se va bene, false se no.
- motivo: se ok è false, il motivo in poche parole, rivolto all'utente con gentilezza (es. "non si vede bene il viso"); se ok è true, stringa vuota.
- descrizione: se ok è true, l'aspetto della persona in una frase breve, solo dettagli visibili e neutri (età apparente, capelli, occhi, barba o baffi, espressione), senza dire chi è e senza giudizi; se ok è false, stringa vuota.`;

async function checkPhoto(uid: string, g: "f" | "m") {
  const path = uid + "/avatar.jpg";
  const { data: file, error } = await admin.storage.from("compagnia-foto").download(path);
  if (error || !file) return { ok: false, reason: "la foto non è arrivata, riprova" };
  const reject = async (reason: string) => {
    await admin.storage.from("compagnia-foto").remove([path]);
    await admin.from("compagnia_photos").delete().eq("user_id", uid);
    await admin.from("compagnia_profiles").update({ look: g === "m" ? "m-35-castani-corti-barba-marroni" : "f-35-castani-lunghi-azzurri" }).eq("user_id", uid);
    return { ok: false, reason };
  };
  if (file.size > 2_100_000) return await reject("la foto è troppo grande");
  const apiKey = await aiKey();
  if (!apiKey) { // senza IA: si accetta con il consenso dato nell'app, senza descrizione
    await admin.from("compagnia_photos").upsert({ user_id: uid, description: "", checked: false, updated_at: new Date().toISOString() });
    return { ok: true };
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const client = new Anthropic({ apiKey });
  // deno-lint-ignore no-explicit-any
  const res: any = await client.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 2000,
    output_config: { effort: "low", format: { type: "json_schema", schema: PHOTO_SCHEMA } },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    messages: [{ role: "user", content: [
      { type: "image", source: { type: "base64", media_type: "image/jpeg", data: btoa(bin) } },
      { type: "text", text: PHOTO_PROMPT },
    ] }],
  // deno-lint-ignore no-explicit-any
  } as any);
  if (res.stop_reason === "refusal") return await reject("questa foto non si può usare");
  let v: { ok?: boolean; motivo?: string; descrizione?: string } = {};
  // deno-lint-ignore no-explicit-any
  try { v = JSON.parse(res.content.filter((b: any) => b.type === "text").map((b: any) => b.text).join("")); } catch { v = {}; }
  if (!v.ok) return await reject(String(v.motivo || "non si vede bene un volto adulto").slice(0, 160));
  await admin.from("compagnia_photos").upsert({ user_id: uid, description: String(v.descrizione || "").slice(0, 400), checked: true, updated_at: new Date().toISOString() });
  return { ok: true };
}

/* ---------------- Richieste ---------------- */
Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(origin) });
  if (req.method !== "POST") return reply({ error: "method" }, 405, origin);

  // Webhook Stripe
  const sig = req.headers.get("stripe-signature");
  if (sig) {
    const body = await req.text();
    const secret = env("COMPAGNIA_STRIPE_WEBHOOK_SECRET");
    if (!secret || !(await validSignature(body, sig, secret))) return new Response("firma non valida", { status: 400 });
    const ev = JSON.parse(body);
    try {
      if (ev.type === "checkout.session.completed") await fromSession(ev.data.object);
      else if (ev.type.startsWith("customer.subscription.")) {
        const sub = ev.data.object;
        const { data: row } = await admin.from("compagnia_subscriptions").select("user_id").eq("stripe_subscription", sub.id).maybeSingle();
        await saveSubscription(sub, row?.user_id);
      }
    } catch (e) { return new Response(String(e), { status: 500 }); }
    return new Response("ok");
  }

  if (!origin || !ORIGINS.includes(origin)) return reply({ error: "origin" }, 403, origin);
  let body: { action?: string; text?: string; session_id?: string; sample?: boolean; code?: string; key?: string };
  try { body = await req.json(); } catch { return reply({ error: "json" }, 400, origin); }

  // Chiave ElevenLabs dalla pagina chiave.html: niente login, serve un codice monouso valido
  if (body.action === "setkey") {
    const code = String(body.code || "").trim(), key = String(body.key || "").trim();
    if (code.length < 20 || key.length < 20 || key.length > 200) return reply({ error: "dati" }, 400, origin);
    const hash = await sha256(code);
    const { data: c } = await admin.from("compagnia_setup_codes").select("hash").eq("hash", hash)
      .is("used_at", null).gt("expires_at", new Date().toISOString()).maybeSingle();
    if (!c) return reply({ error: "codice" }, 403, origin);
    const test = await tts(key, VOICES.f, "Ciao.");
    if (test.status === 401 || test.status === 403) return reply({ error: "chiave", status: test.status }, 422, origin);
    const { error } = await admin.rpc("compagnia_key_set", { p_name: "ELEVENLABS_API_KEY", p_value: key });
    if (error) return reply({ error: "salvataggio" }, 500, origin);
    await admin.from("compagnia_setup_codes").update({ used_at: new Date().toISOString() }).eq("hash", hash);
    await svcKeys(true);
    return reply({ ok: true, prova: test.ok }, 200, origin);
  }

  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await admin.auth.getUser(token);
  const user = u?.user;
  if (!user) return reply({ error: "login" }, 401, origin);

  try {
    switch (body.action) {
      case "status":
        return reply(await status(user.id), 200, origin);

      case "tick": {
        const st = await status(user.id);
        if (!st.premium && (await aiKey())) await admin.rpc("compagnia_add_usage", { p_user: user.id, p_chat: false }); // senza IA il tempo non scorre
        return reply(await status(user.id), 200, origin);
      }

      case "history": {
        const { data } = await admin.from("compagnia_messages").select("role, content, created_at")
          .eq("user_id", user.id).order("id", { ascending: false }).limit(60);
        return reply({ messages: (data || []).reverse() }, 200, origin);
      }

      case "chat": {
        const text = String(body.text || "").trim().slice(0, MAX_TEXT);
        if (!text) return reply({ error: "empty" }, 400, origin);
        const st = await status(user.id);
        if (!st.profile || !st.profile.adult) return reply({ error: "profile" }, 400, origin);
        if (!(await aiKey())) return reply({ error: "nokey" }, 503, origin); // senza chiave non si consuma tempo
        if (!st.premium) {
          if ((st.remaining_seconds ?? 0) <= 0) return reply({ error: "limit", status: st }, 402, origin);
          await admin.rpc("compagnia_add_usage", { p_user: user.id, p_chat: true });
        }
        const answer = await talk(user.id, st.profile as Profile, st.premium, text);
        return reply({ reply: answer, status: await status(user.id) }, 200, origin);
      }

      case "checkout": {
        if (!env("STRIPE_SECRET_KEY")) return reply({ error: "config" }, 503, origin);
        const st = await status(user.id);
        if (st.premium) return reply({ premium: true }, 200, origin);
        const p = env("COMPAGNIA_STRIPE_PRICE_ID");
        const item: Record<string, string> = p
          ? { "line_items[0][price]": await priceId(p) }
          : { "line_items[0][price_data][currency]": "eur", "line_items[0][price_data][unit_amount]": String(PRICE_CENTS),
              "line_items[0][price_data][recurring][interval]": "month",
              "line_items[0][price_data][product_data][name]": "ELYOU Premium" };
        const s = await stripe("checkout/sessions", {
          mode: "subscription",
          ...item,
          "line_items[0][quantity]": "1",
          customer_email: user.email || "",
          client_reference_id: user.id,
          "metadata[user_id]": user.id,
          "metadata[prodotto]": "compagnia",
          "subscription_data[metadata][user_id]": user.id,
          "subscription_data[metadata][prodotto]": "compagnia",
          allow_promotion_codes: "true",
          locale: "it",
          success_url: SITE + "?pagamento=ok&session_id={CHECKOUT_SESSION_ID}",
          cancel_url: SITE + "?pagamento=annullato",
        });
        await admin.from("compagnia_checkouts").insert({ session_id: s.id, user_id: user.id });
        return reply({ url: s.url }, 200, origin);
      }

      case "confirm": {
        if (!env("STRIPE_SECRET_KEY")) return reply(await status(user.id), 200, origin);
        const ids = new Set<string>();
        const { data: open } = await admin.from("compagnia_checkouts").select("session_id")
          .eq("user_id", user.id).eq("status", "aperta").order("created_at", { ascending: false }).limit(5);
        (open || []).forEach((r) => ids.add(r.session_id));
        if (body.session_id && /^cs_[A-Za-z0-9_]+$/.test(body.session_id)) ids.add(body.session_id);
        for (const id of ids) {
          let s;
          try { s = await stripe("checkout/sessions/" + id); } catch { continue; }
          if (s.client_reference_id === user.id && (await fromSession(s))) break;
        }
        return reply(await status(user.id), 200, origin);
      }

      case "voice": {
        const keys = await svcKeys();
        const xi = keys.ELEVENLABS_API_KEY;
        if (!xi) return reply({ error: "novoice" }, 503, origin);
        const { data: pr } = await admin.from("compagnia_profiles").select("companion_gender, look").eq("user_id", user.id).maybeSingle();
        const g: "f" | "m" | "n" = pr?.look === "natale" ? "n" : pr?.companion_gender === "m" ? "m" : "f";
        let text = SAMPLE;
        if (!body.sample) { // solo l'ultima risposta del compagno: la voce non legge testi qualsiasi
          const { data: last } = await admin.from("compagnia_messages").select("content")
            .eq("user_id", user.id).eq("role", "assistant").order("id", { ascending: false }).limit(1).maybeSingle();
          if (!last) return reply({ error: "nulla" }, 404, origin);
          text = last.content;
        }
        text = text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").replace(/\s+/g, " ").trim().slice(0, 1500);
        let r = await tts(xi, keys["VOICE_" + g.toUpperCase()] || VOICES[g], text);
        if (!r.ok && g === "n" && [400, 404].includes(r.status)) r = await tts(xi, keys.VOICE_M || VOICES.m, text); // voce di Babbo Natale non disponibile
        if (!r.ok) { console.error("tts", r.status, await r.text()); return reply({ error: "voice", status: r.status }, 502, origin); }
        return new Response(r.body, { status: 200, headers: { ...cors(origin), "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
      }

      case "photo": {
        const { data: pr } = await admin.from("compagnia_profiles").select("companion_gender, look").eq("user_id", user.id).maybeSingle();
        if (!pr || !/^foto-/.test(pr.look || "")) return reply({ error: "nophoto" }, 400, origin);
        const r = await checkPhoto(user.id, pr.companion_gender === "m" ? "m" : "f");
        if (!r.ok) return reply({ error: "photo", reason: r.reason }, 422, origin);
        return reply(await status(user.id), 200, origin);
      }

      case "portal": {
        const { data: sub } = await admin.from("compagnia_subscriptions").select("stripe_customer").eq("user_id", user.id).maybeSingle();
        if (!sub?.stripe_customer || !env("STRIPE_SECRET_KEY")) return reply({ error: "nosub" }, 404, origin);
        const p = await stripe("billing_portal/sessions", { customer: sub.stripe_customer, return_url: SITE, locale: "it" });
        return reply({ url: p.url }, 200, origin);
      }
    }
    return reply({ error: "action" }, 400, origin);
  } catch (e) {
    console.error(e);
    if (e instanceof Anthropic.RateLimitError) return reply({ error: "busy" }, 429, origin);
    if (e instanceof Anthropic.AuthenticationError || (e as { code?: number }).code === 503) return reply({ error: "nokey" }, 503, origin);
    if (e instanceof Anthropic.APIError) return reply({ error: "ai", status: e.status }, 502, origin);
    return reply({ error: "other", message: String((e as Error).message || e) }, 500, origin);
  }
});
