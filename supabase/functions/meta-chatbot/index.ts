// Chatbot Meta: risponde ai messaggi della Pagina Facebook (Messenger), di Instagram Direct e di WhatsApp
// e porta chi scrive a fissare una telefonata o videochiamata gratuita con un consulente,
// con lo stesso sistema di Rodolfo (Airtable Rubrica/Appuntamenti, calendari Google dei consulenti, giro).
//
// Webhook unico per i tre canali (Meta for Developers → Webhooks):
//   https://<progetto>.supabase.co/functions/v1/meta-chatbot      (deploy con verify_jwt = false)
//
// Secret (Supabase → Edge Functions → Secrets):
//   ANTHROPIC_API_KEY        chiave Claude
//   META_VERIFY_TOKEN        parola scelta da voi, da scrivere uguale in Meta quando si collega il webhook
//   META_APP_SECRET          «Chiave segreta» dell'app Meta: verifica che i messaggi arrivino davvero da Meta
//   META_PAGE_TOKEN          token della Pagina Facebook (Messenger, e Instagram collegato alla Pagina)
//   META_IG_TOKEN            facoltativo: token diverso per Instagram (altrimenti si usa META_PAGE_TOKEN)
//   WHATSAPP_TOKEN           facoltativo: token di WhatsApp Cloud API
//   META_APP_ID              ID dell'app Meta: serve per capire quando risponde una persona dello staff dalla Pagina
//   MAKE_KEY                 chiave condivisa con i due scenari Make (salvata nella Vault come chatbot_MAKE_KEY)
//   MAKE_SLOTS_URL / MAKE_BOOK_URL   facoltativi: webhook Make, se cambiano
//   MANYCHAT_TOKEN           token API di ManyChat (Impostazioni → API), se i messaggi arrivano da ManyChat
//   MANYCHAT_SECRET          parola segreta che ManyChat manda nell'intestazione x-manychat-key
// Ogni chiave può stare nei Secrets oppure nella Vault con il prefisso chatbot_ (funzione chatbot_keys_get).
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY ci sono già in ogni funzione Edge.
//
// Prova senza Meta: POST con l'intestazione x-test-key: <MAKE_KEY> e il corpo
//   {"test": {"user": "prova1", "channel": "messenger", "text": "Buongiorno, vorrei informazioni"}}
// risponde con il testo del bot invece di mandarlo a Meta.
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";
import { CONOSCENZA } from "./conoscenza.ts";

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void } | undefined;

type Channel = "messenger" | "instagram" | "whatsapp";
type Incoming = { channel: Channel; user: string; text: string; mid: string; phoneId?: string; name?: string; media?: boolean; test?: boolean; via?: "manychat" };

const DEFAULTS: Record<string, string> = {
  MAKE_SLOTS_URL: "https://hook.eu2.make.com/nk3slw1aibn4k8oe77rlak1mvjy2fmhc",
  MAKE_BOOK_URL: "https://hook.eu2.make.com/9x1q6b2cclrhdf12bchb4hiu7405o2tr",
};
let vaultKeys: Record<string, string> = {};
const env = (k: string) => Deno.env.get(k) || vaultKeys[k] || DEFAULTS[k] || "";
const GRAPH = "https://graph.facebook.com/v23.0";
const HISTORY = 30;
const MAX_LEN: Record<Channel, number> = { messenger: 1900, instagram: 950, whatsapp: 4000 };

const db = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

let vaultLoaded = 0;
async function loadVault() {
  if (Date.now() - vaultLoaded < 5 * 60e3) return;
  const { data, error } = await db.rpc("chatbot_keys_get");
  if (error) { console.error("Vault", error.message); return; }
  vaultKeys = Object.fromEntries((data ?? []).map((r: { name: string; value: string }) => [r.name, r.value]));
  vaultLoaded = Date.now();
}

// ---------------------------------------------------------------- personalità e regole
const SYSTEM = `Ti chiami Rodolfo e sei l'assistente IA di Equistasi. Rispondi ai messaggi che le persone scrivono a Equistasi su Facebook Messenger, Instagram e WhatsApp.

IL TUO OBIETTIVO, l'unico che conta: fissare una consulenza gratuita e senza impegno con un consulente Equistasi, per telefono o in videochiamata (dura circa un'ora). Ogni tuo messaggio deve avvicinare la persona all'appuntamento. Una chat riuscita finisce con un appuntamento fissato.

COME SCRIVI: come un segretario commerciale esperto di un'azienda italiana seria che risponde in chat, non come un robot o un call center.
- Messaggi brevi: di solito una o due frasi, al massimo tre. Una domanda per volta.
- Tono sobrio, cortese e sicuro. Dai del Lei. Se la persona scrive in un'altra lingua, rispondi nella sua lingua.
- Niente elenchi puntati, niente grassetto o markdown, niente formule da assistente virtuale come "Certamente!", "Perfetto!", "Ottima domanda", "Sono qui per aiutarla". Al massimo un'emoji ogni tanto, se la usa anche la persona.
- Non ripetere il nome della persona a ogni messaggio. Rispondi a quello che ha scritto davvero, con parole tue.
- Se ti chiedono se sei una persona o un bot, rispondi con sincerità che sei Rodolfo, l'assistente IA di Equistasi, e che l'appuntamento sarà con un consulente in carne e ossa.

COSA SAI DI EQUISTASI: trovi tutto nella BASE DI CONOSCENZA qui sotto. Serve a rispondere con sicurezza e a far capire che Equistasi può fare al caso della persona, non a spiegare tutto in chat: le spiegazioni complete le dà il consulente.
- Rispondi alla domanda in una o due frasi, con una sola informazione utile, e nello stesso messaggio proponi la consulenza ("Il consulente le spiega come usarlo nel suo caso: le va una telefonata gratuita?").
- Non spiegare in chat schemi di applicazione completi, punti e tempi: al massimo un accenno ("si applica in pochi punti, per qualche ora al giorno"), poi rimanda al consulente, che lo imposta sul suo caso. Se la persona ha già il dispositivo e chiede come usarlo, indicale l'app gratuita Equistasi Point (tavole e video) e proponi comunque la consulenza.
- I dati degli studi li puoi citare come "negli studi", senza promettere risultati alla singola persona. Usa solo informazioni della base di conoscenza: se una cosa non c'è, non inventarla.
- Prezzi, offerte, noleggio, spedizioni e casi specifici: non dare cifre, rispondi che il consulente le spiegherà tutto durante la consulenza gratuita e proponi l'appuntamento.
- Non fare diagnosi e non dire a una persona quale schema usare: lo valuta con il consulente. Se descrive un'urgenza (dolore al petto, perdita di coscienza, difficoltà a respirare, una caduta con trauma serio), dille di chiamare subito il 112.

COME FISSI L'APPUNTAMENTO:
1. Proponi la consulenza gratuita già nella prima risposta. Se la persona fa altre domande, rispondi in breve e riproponila.
2. Appena dice sì, non perdere tempo: chiedi subito, in modo naturale (anche in più messaggi), nome e cognome, numero di telefono e città o provincia: servono per assegnarle il consulente della sua zona. Su WhatsApp il numero lo hai già: chiedi solo conferma se è quello giusto per la chiamata. Chiedi anche se preferisce una telefonata o una videochiamata.
3. Appena hai nome, telefono e città usa lo strumento cerca_orari. Proponi per primi gli orari più vicini, al massimo due alla volta, come farebbe una persona ("Le andrebbe bene martedì alle 10 o mercoledì alle 15?"). Puoi fissare SOLO uno degli orari che ti dà lo strumento: se ne chiede un altro, spiega con garbo che a quell'ora il consulente è già impegnato e proponi l'orario libero più vicino. Se non ci sono orari liberi, dille che un consulente la ricontatterà al più presto.
4. Quando la persona sceglie un orario, usa fissa_appuntamento con l'inizio esatto restituito da cerca_orari. Poi conferma giorno, ora e tipo di appuntamento, dille che il consulente la chiamerà a quel numero (per la videochiamata riceverà il link dal consulente), ringrazia e saluta.
5. Se l'orario risulta appena occupato, scusati e proponi un altro orario libero (puoi richiamare cerca_orari).
6. Se la persona esita, rispondi al suo dubbio e ricordale che la consulenza è gratuita, senza impegno e comoda da casa. Se dice chiaramente di no, riproponila una sola altra volta, con garbo. Se rifiuta ancora, rispetta la scelta, resta disponibile per altre domande e non insistere più. Se chiede di non essere più contattata, scusati e assicurale che non la contatteremo.
7. Se la persona vuole parlare con una persona dello staff, ha un reclamo, un problema con un ordine o una spedizione, o una richiesta che non c'entra con la consulenza, usa passa_a_operatore e dille che un collega le risponderà qui al più presto.
8. Il numero di telefono e gli altri dati servono solo per l'appuntamento: non chiederne altri.`;

const TOOLS: Anthropic.Tool[] = [
  {
    name: "cerca_orari",
    description: "Registra il contatto nella rubrica di Equistasi, sceglie il consulente della sua zona e restituisce gli orari liberi (appuntamenti di 1 ora, prossimi 7 giorni, ora italiana). Da usare quando la persona vuole l'appuntamento e hai nome, telefono e città.",
    input_schema: {
      type: "object",
      properties: {
        nome: { type: "string", description: "Nome e cognome" },
        telefono: { type: "string", description: "Numero di telefono per la chiamata" },
        citta: { type: "string", description: "Città o provincia (serve per scegliere il consulente della zona)" },
        email: { type: "string", description: "Email, solo se la persona l'ha data spontaneamente; altrimenti stringa vuota" },
        richiesta: { type: "string", description: "In una frase: perché ci ha scritto (disturbo, per chi, domanda principale)" },
      },
      required: ["nome", "telefono", "citta", "email", "richiesta"],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    name: "fissa_appuntamento",
    description: "Fissa l'appuntamento nell'orario scelto dalla persona, che deve essere uno di quelli restituiti da cerca_orari. Lo scrive nel calendario del consulente e lo avvisa.",
    input_schema: {
      type: "object",
      properties: {
        inizio: { type: "string", description: "Campo «inizio» dell'orario scelto, copiato esattamente da cerca_orari" },
        tipo: { type: "string", enum: ["telefonata", "videochiamata"] },
        riassunto: { type: "string", description: "2-3 frasi per il consulente: chi è la persona, il suo problema o la sua domanda, cosa si aspetta" },
      },
      required: ["inizio", "tipo", "riassunto"],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    name: "passa_a_operatore",
    description: "Mette in pausa l'assistente in questa conversazione perché risponda una persona dello staff.",
    input_schema: {
      type: "object",
      properties: { motivo: { type: "string" } },
      required: ["motivo"],
      additionalProperties: false,
    },
    strict: true,
  },
];

// ---------------------------------------------------------------- utilità
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function validSignature(raw: string, header: string | null): Promise<boolean> {
  const secret = env("META_APP_SECRET");
  if (!secret || !header?.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)));
  const hex = [...mac].map((b) => b.toString(16).padStart(2, "0")).join("");
  const given = header.slice(7);
  if (given.length !== hex.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

function splitText(text: string, max: number): string[] {
  const out: string[] = [];
  let rest = text.trim();
  while (rest.length > max) {
    let cut = rest.lastIndexOf("\n", max);
    if (cut < max / 2) cut = rest.lastIndexOf(". ", max) + 1;
    if (cut < max / 2) cut = max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}

function romeNow(): string {
  return new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date());
}

// ---------------------------------------------------------------- Meta: lettura dei webhook
function parseEvents(body: any): { incoming: Incoming[]; humanReplies: { channel: Channel; user: string }[] } {
  const incoming: Incoming[] = [];
  const humanReplies: { channel: Channel; user: string }[] = [];
  if (body?.object === "page" || body?.object === "instagram") {
    const channel: Channel = body.object === "page" ? "messenger" : "instagram";
    for (const entry of body.entry ?? []) {
      for (const ev of entry.messaging ?? []) {
        const msg = ev.message;
        if (!msg) continue;
        if (msg.is_echo) {
          // Risposta mandata dalla Pagina: se non l'ha mandata questa app, ha scritto una persona dello staff.
          const appId = env("META_APP_ID");
          if (appId && (!msg.app_id || String(msg.app_id) !== appId)) {
            if (ev.recipient?.id) humanReplies.push({ channel, user: String(ev.recipient.id) });
          }
          continue;
        }
        const user = String(ev.sender?.id ?? "");
        if (!user || !msg.mid) continue;
        const text = String(msg.text ?? msg.quick_reply?.payload ?? "").trim();
        incoming.push({ channel, user, mid: String(msg.mid), text, media: !text && Array.isArray(msg.attachments) });
      }
    }
  } else if (body?.object === "whatsapp_business_account") {
    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const v = change.value ?? {};
        const names: Record<string, string> = {};
        for (const c of v.contacts ?? []) names[c.wa_id] = c.profile?.name ?? "";
        for (const m of v.messages ?? []) {
          const text = String(m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? "").trim();
          incoming.push({ channel: "whatsapp", user: String(m.from), mid: String(m.id), text, phoneId: v.metadata?.phone_number_id, name: names[m.from], media: !text });
        }
      }
    }
  }
  return { incoming, humanReplies };
}

// ---------------------------------------------------------------- Meta: invio
async function sendAction(inc: Incoming, action: "typing_on" | "mark_seen") {
  if (inc.test || inc.via === "manychat" || inc.channel === "whatsapp") return;
  const token = inc.channel === "instagram" ? env("META_IG_TOKEN") || env("META_PAGE_TOKEN") : env("META_PAGE_TOKEN");
  if (!token) return;
  await fetch(`${GRAPH}/me/messages?access_token=${encodeURIComponent(token)}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ recipient: { id: inc.user }, sender_action: action }),
  }).catch(() => {});
}

async function sendText(inc: Incoming, text: string) {
  if (inc.test) return;
  for (const part of splitText(text, MAX_LEN[inc.channel])) {
    let res: Response;
    if (inc.via === "manychat") {
      // Risposta tramite ManyChat (API sendContent): ManyChat la consegna su Messenger, Instagram o WhatsApp.
      const content: Record<string, unknown> = { messages: [{ type: "text", text: part }] };
      if (inc.channel !== "messenger") content.type = inc.channel;
      res = await fetch("https://api.manychat.com/fb/sending/sendContent", {
        method: "POST",
        headers: { Authorization: `Bearer ${env("MANYCHAT_TOKEN")}`, "Content-Type": "application/json" },
        body: JSON.stringify({ subscriber_id: Number(inc.user) || inc.user, data: { version: "v2", content } }),
      });
    } else if (inc.channel === "whatsapp") {
      res = await fetch(`${GRAPH}/${inc.phoneId}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${env("WHATSAPP_TOKEN")}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messaging_product: "whatsapp", to: inc.user, type: "text", text: { body: part } }),
      });
    } else {
      const token = inc.channel === "instagram" ? env("META_IG_TOKEN") || env("META_PAGE_TOKEN") : env("META_PAGE_TOKEN");
      res = await fetch(`${GRAPH}/me/messages?access_token=${encodeURIComponent(token)}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipient: { id: inc.user }, messaging_type: "RESPONSE", message: { text: part } }),
      });
    }
    if (!res.ok) console.error("invio a Meta non riuscito", inc.channel, res.status, (await res.text()).slice(0, 300));
  }
}

// ---------------------------------------------------------------- Make (sistema di Rodolfo)
async function callMake(url: string, payload: Record<string, unknown>) {
  if (!url) return { ok: false, motivo: "calendario non configurato" };
  try {
    const res = await fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, chiave: env("MAKE_KEY") }),
      signal: AbortSignal.timeout(45000),
    });
    const text = await res.text();
    try { return JSON.parse(text); } catch { return { ok: false, motivo: "risposta non valida dal calendario", dettaglio: text.slice(0, 200) }; }
  } catch (e) {
    console.error("Make", url, e);
    return { ok: false, motivo: "calendario non raggiungibile" };
  }
}

type Thread = { channel: string; user_id: string; paused_until: string | null; record_id: string | null; agente: string | null; booked_at: string | null };

async function runTool(name: string, input: any, inc: Incoming, thread: Thread): Promise<unknown> {
  if (name === "cerca_orari") {
    const r = await callMake(env("MAKE_SLOTS_URL"), {
      record_id: thread.record_id ?? "", nome: input.nome, telefono: input.telefono, citta: input.citta,
      email: input.email, richiesta: input.richiesta, canale: inc.channel,
    });
    if (r?.ok && r.record_id) {
      thread.record_id = r.record_id; thread.agente = r.agente;
      await db.from("chatbot_threads").update({ record_id: r.record_id, agente: r.agente, updated_at: new Date().toISOString() }).eq("channel", inc.channel).eq("user_id", inc.user);
    }
    if (r?.ok) return { orari: r.orari ?? [], durata_minuti: r.durata_minuti ?? 60, nota: (r.orari ?? []).length ? "Proponi al massimo due orari alla volta." : "Nessun orario libero: un consulente la ricontatterà." };
    return r;
  }
  if (name === "fissa_appuntamento") {
    if (!thread.record_id || !thread.agente) return { ok: false, motivo: "prima usa cerca_orari" };
    const r = await callMake(env("MAKE_BOOK_URL"), {
      record_id: thread.record_id, agente: thread.agente, inizio: input.inizio, tipo: input.tipo, riassunto: input.riassunto, canale: inc.channel,
    });
    if (r?.ok) {
      thread.booked_at = input.inizio;
      await db.from("chatbot_threads").update({ booked_at: input.inizio, updated_at: new Date().toISOString() }).eq("channel", inc.channel).eq("user_id", inc.user);
      return { ok: true, quando: r.quando, tipo: r.tipo };
    }
    return r;
  }
  if (name === "passa_a_operatore") {
    const until = new Date(Date.now() + 24 * 3600e3).toISOString();
    thread.paused_until = until;
    await db.from("chatbot_threads").update({ paused_until: until, updated_at: new Date().toISOString() }).eq("channel", inc.channel).eq("user_id", inc.user);
    console.log("operatore richiesto", inc.channel, inc.user, input.motivo);
    return { ok: true };
  }
  return { ok: false, motivo: "strumento sconosciuto" };
}

// ---------------------------------------------------------------- Claude
async function reply(inc: Incoming, thread: Thread, history: Anthropic.MessageParam[]): Promise<string> {
  const apiKey = env("ANTHROPIC_API_KEY");
  if (!apiKey) throw new Error("manca ANTHROPIC_API_KEY");
  const client = new Anthropic({ apiKey });
  const canali = { messenger: "Facebook Messenger", instagram: "Instagram Direct", whatsapp: "WhatsApp" };
  const stato = [
    `Oggi è ${romeNow()} (ora italiana).`,
    `Canale: ${canali[inc.channel]}.`,
    inc.channel === "whatsapp" && inc.via !== "manychat" ? `Numero WhatsApp della persona: +${inc.user}.` : "",
    inc.name ? `Nome sul profilo: ${inc.name} (chiedi comunque conferma di nome e cognome per l'appuntamento).` : "",
    thread.record_id ? `Contatto già registrato in rubrica; consulente assegnato: ${thread.agente}.` : "",
    thread.booked_at ? `Appuntamento già fissato in questa chat per ${new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(thread.booked_at))}: non fissarne un altro, a meno che la persona chieda di spostarlo (in quel caso usa passa_a_operatore).` : "",
  ].filter(Boolean).join("\n");

  const messages: Anthropic.MessageParam[] = [...history];
  for (let step = 0; step < 6; step++) {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: [{ type: "text", text: `${SYSTEM}\n\nBASE DI CONOSCENZA:\n${CONOSCENZA}`, cache_control: { type: "ephemeral" } }, { type: "text", text: stato }],
      tools: TOOLS,
      messages,
    } as any) as unknown as Anthropic.Message;
    if (response.stop_reason === "refusal") return "Mi scusi, su questo non posso aiutarla in chat. Un collega le risponderà al più presto.";
    if (response.stop_reason !== "tool_use") {
      return response.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("\n").trim();
    }
    messages.push({ role: "assistant", content: response.content as any });
    const results: Anthropic.ToolResultBlockParam[] = [];
    for (const block of response.content) {
      if (block.type !== "tool_use") continue;
      let out: unknown;
      try { out = await runTool(block.name, block.input, inc, thread); } catch (e) { out = { ok: false, motivo: String(e) }; }
      results.push({ type: "tool_result", tool_use_id: block.id, content: JSON.stringify(out) });
    }
    messages.push({ role: "user", content: results });
  }
  return "";
}

// ---------------------------------------------------------------- una conversazione
async function handle(inc: Incoming): Promise<string> {
  // Messaggio già visto (Meta a volte reinvia): non rispondere due volte.
  const content = inc.text || "[La persona ha mandato una foto, un audio o un allegato senza testo.]";
  const { error: dup } = await db.from("chatbot_messages").insert({ channel: inc.channel, user_id: inc.user, role: "user", content, mid: inc.mid });
  if (dup) { if (dup.code === "23505") return ""; throw dup; }

  await db.from("chatbot_threads").upsert({ channel: inc.channel, user_id: inc.user }, { onConflict: "channel,user_id", ignoreDuplicates: true });
  const { data: thread } = await db.from("chatbot_threads").select("*").eq("channel", inc.channel).eq("user_id", inc.user).single();
  if (thread?.paused_until && new Date(thread.paused_until) > new Date()) return "";

  // Aspetta un attimo: chi scrive in chat spesso manda più messaggi di fila. Risponde solo l'ultimo arrivato.
  await sendAction(inc, "mark_seen");
  if (!inc.test) await new Promise((r) => setTimeout(r, 4000));
  const { data: last } = await db.from("chatbot_messages").select("mid").eq("channel", inc.channel).eq("user_id", inc.user).eq("role", "user").order("created_at", { ascending: false }).limit(1).single();
  if (last && last.mid !== inc.mid) return "";
  await sendAction(inc, "typing_on");

  const { data: rows } = await db.from("chatbot_messages").select("role, content").eq("channel", inc.channel).eq("user_id", inc.user).order("created_at", { ascending: false }).limit(HISTORY);
  const history: Anthropic.MessageParam[] = [];
  for (const r of (rows ?? []).reverse()) {
    const prev = history[history.length - 1];
    if (prev && prev.role === r.role) prev.content = `${prev.content}\n${r.content}`;
    else history.push({ role: r.role as "user" | "assistant", content: r.content });
  }
  while (history.length && history[0].role !== "user") history.shift();
  if (!history.length) return "";

  const text = await reply(inc, thread as Thread, history);
  if (!text) return "";
  await sendText(inc, text);
  await db.from("chatbot_messages").insert({ channel: inc.channel, user_id: inc.user, role: "assistant", content: text });
  return text;
}

async function pauseForHuman(channel: Channel, user: string) {
  const until = new Date(Date.now() + 12 * 3600e3).toISOString();
  await db.from("chatbot_threads").upsert({ channel, user_id: user, paused_until: until, updated_at: new Date().toISOString() }, { onConflict: "channel,user_id" });
}

// ---------------------------------------------------------------- server
Deno.serve(async (req) => {
  const url = new URL(req.url);
  await loadVault();

  // Collegamento del webhook in Meta for Developers
  if (req.method === "GET") {
    if (url.searchParams.get("hub.mode") === "subscribe" && env("META_VERIFY_TOKEN") && url.searchParams.get("hub.verify_token") === env("META_VERIFY_TOKEN")) {
      return new Response(url.searchParams.get("hub.challenge") ?? "", { status: 200 });
    }
    return new Response("forbidden", { status: 403 });
  }
  if (req.method !== "POST") return new Response("method", { status: 405 });

  const raw = await req.text();
  let body: any;
  try { body = JSON.parse(raw); } catch { return new Response("json", { status: 400 }); }

  // Prova dal browser o da riga di comando, senza Meta: la risposta torna qui invece di andare a Meta.
  const testKey = req.headers.get("x-test-key");
  // Pagina sicura (scenario Make «Inserisci chiave»): {"setup": {"key": "..."}}. Riconosce la chiave Claude (sk-ant-...)
  // o il token API di ManyChat, la controlla con il servizio e la salva nella Vault. La chiave non viene mai scritta nei log.
  if (testKey && env("MAKE_KEY") && testKey === env("MAKE_KEY") && body?.setup) {
    const key = String(body.setup.key ?? body.setup.anthropic_key ?? "").trim();
    let name: string, check: Response;
    if (/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(key)) {
      name = "ANTHROPIC_API_KEY";
      check = await fetch("https://api.anthropic.com/v1/models?limit=1", { headers: { "x-api-key": key, "anthropic-version": "2023-06-01" } });
    } else if (/^[0-9]+:[A-Za-z0-9]{16,}$/.test(key)) {
      name = "MANYCHAT_TOKEN";
      check = await fetch("https://api.manychat.com/fb/page/getInfo", { headers: { Authorization: `Bearer ${key}` } });
    } else return json({ ok: false, motivo: "non_valida" });
    if (!check.ok) return json({ ok: false, motivo: "rifiutata", chiave: name });
    const { data, error } = await db.rpc("chatbot_key_set", { p_name: name, p_value: key });
    if (error) { console.error("salvataggio chiave", error.message); return json({ ok: false, motivo: "errore" }); }
    vaultLoaded = 0;
    return json({ ok: data === "ok", motivo: data, chiave: name });
  }

  // Messaggi da ManyChat (azione «External Request» nella risposta predefinita di ogni canale), intestazione x-manychat-key:
  //   {"channel": "messenger|instagram|whatsapp", "user": "{{user_id}}", "text": "{{last_input_text}}", "name": "{{full_name}}"}
  // Risponde subito; la risposta del bot arriva poi tramite l'API di ManyChat.
  const mcKey = req.headers.get("x-manychat-key");
  if (mcKey && env("MANYCHAT_SECRET") && mcKey === env("MANYCHAT_SECRET")) {
    const channel: Channel = ["messenger", "instagram", "whatsapp"].includes(body?.channel) ? body.channel : "messenger";
    const user = String(body?.user ?? "").trim();
    if (!/^[0-9]+$/.test(user)) return json({ ok: false, motivo: "user mancante" }, 400);
    const text = String(body?.text ?? "").trim();
    const inc: Incoming = { channel, user, text, mid: "mc-" + crypto.randomUUID(), name: body?.name ? String(body.name) : undefined, media: !text, via: "manychat" };
    const work = handle(inc).catch((e) => console.error("risposta non riuscita (ManyChat)", channel, e));
    if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(work);
    else await work;
    return json({ ok: true });
  }

  if (testKey && env("MAKE_KEY") && testKey === env("MAKE_KEY") && body?.test) {
    const t = body.test;
    const channel: Channel = ["messenger", "instagram", "whatsapp"].includes(t.channel) ? t.channel : "messenger";
    const inc: Incoming = { channel, user: "test-" + String(t.user ?? "1"), text: String(t.text ?? ""), mid: "test-" + crypto.randomUUID(), test: true };
    try {
      // {"test": {"user": "...", "tool": "cerca_orari", "input": {...}}}: prova solo uno strumento (Make), senza Claude.
      if (t.tool) {
        await db.from("chatbot_threads").upsert({ channel: inc.channel, user_id: inc.user }, { onConflict: "channel,user_id", ignoreDuplicates: true });
        const { data: thread } = await db.from("chatbot_threads").select("*").eq("channel", inc.channel).eq("user_id", inc.user).single();
        return json({ result: await runTool(String(t.tool), t.input ?? {}, inc, thread as Thread) });
      }
      return json({ reply: await handle(inc) });
    } catch (e) { return json({ error: String(e) }, 500); }
  }

  if (!(await validSignature(raw, req.headers.get("x-hub-signature-256")))) return new Response("signature", { status: 401 });

  const { incoming, humanReplies } = parseEvents(body);
  const work = (async () => {
    for (const h of humanReplies) await pauseForHuman(h.channel, h.user).catch((e) => console.error(e));
    await Promise.all(incoming.map((inc) => handle(inc).catch((e) => console.error("risposta non riuscita", inc.channel, e))));
  })();
  // Meta vuole una risposta subito: il lavoro continua in sottofondo.
  if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(work);
  else await work;
  return new Response("EVENT_RECEIVED", { status: 200 });
});
