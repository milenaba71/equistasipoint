// Equistasi Studio (admin/studio.html): agente che monta i reel. Può usarlo solo l'ufficio (news_editors).
// Ogni richiesta «step» è UN passo del modello: gli strumenti li esegue il browser, che poi richiama con i risultati.
// Deploy con verify_jwt = false: l'utente è verificato qui dentro.
// Segreti (Supabase → Edge Functions → Secrets):
//   ANTHROPIC_API_KEY   Claude (se manca, quella del chatbot nel Vault, come ELYOU)
//   OPENAI_API_KEY      ChatGPT (facoltativa)      STUDIO_OPENAI_MODEL  per cambiare modello
//   XAI_API_KEY         Grok (facoltativa)         STUDIO_XAI_MODEL     per cambiare modello
//   ElevenLabs: la chiave di ELYOU nel Vault (compagnia_ELEVENLABS_API_KEY) o ELEVENLABS_API_KEY
// POST ?action=
//   status                → {providers:{claude,openai,grok}, voice}
//   step  JSON {provider, history, text?, images?, results?} → {append, text, calls:[{id,name,input}]}
//         history = le voci «append» già ricevute, rimandate INVARIATE e in ordine
//         project = id del progetto scelto (facoltativo): scheda di stile aggiunta alle istruzioni
//   p_list | p_save {id?,updated_at?,name,card,regole?} | p_delete {id} | p_upload corpo file | p_file {project,item}    Progetti (projects.ts)
//   tts   JSON {text, voice}  → audio/mpeg
//   isolate     corpo audio   → audio/mpeg (voce ripulita)
//   transcribe  corpo audio   → {words:[{text,start,end}]}
//   hf_status | hf_connect | hf_finish {code,state} | hf_limit {limit} | hf_disconnect    account Higgsfield condiviso
//   hf_tools {query|name} → {text}; hf_upload corpo file → {media_id}; hf_call {tool,arguments} → {text} o {confirm}
//   hf_start {id} (dopo la conferma) → {jobs,text}; hf_jobs {id} → {done,jobs}; hf_file {job_id} → il file
import Anthropic from "npm:@anthropic-ai/sdk@1";
import { createClient } from "npm:@supabase/supabase-js@2";
import { SYSTEM, TOOLS } from "./tools.ts";
import { higgsfield } from "./higgsfield.ts";
import { projects } from "./projects.ts";

const ORIGINS = ["https://app.equistasi.com", "http://localhost:8765", "http://localhost:8000"];
const MAX_JSON = 15_000_000, MAX_AUDIO = 25_000_000;
const env = (k: string) => Deno.env.get(k) || "";
const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

// deno-lint-ignore no-explicit-any
type Any = any;
type Image = { data: string; label?: string };                      // JPEG in base64
type Result = { id: string; content: string; error?: boolean; image?: string };
type Input = { text?: string; images?: Image[]; results?: Result[] };
type Step = { append: Any[]; text: string; calls: { id: string; name: string; input: Any }[] };

class Fail extends Error { constructor(public status: number, msg: string) { super(msg); } }

function cors(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
    "Vary": "Origin",
  };
}
const HF = higgsfield(admin, Fail), PR = projects(admin, Fail);
const reply = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });

let cache: { v: Record<string, string>; t: number } = { v: {}, t: 0 };
async function vault() {
  if (Date.now() - cache.t < 300_000) return cache.v;
  const [a, b] = await Promise.all([admin.rpc("chatbot_keys_get"), admin.rpc("compagnia_keys_get")]);
  cache = { v: Object.fromEntries([...(a.data || []), ...(b.data || [])].map((r: Any) => [r.name, r.value])), t: Date.now() };
  return cache.v;
}
async function keys() {
  const v = await vault();
  return {
    claude: env("ANTHROPIC_API_KEY") || v.ANTHROPIC_API_KEY || "",
    openai: env("OPENAI_API_KEY"),
    grok: env("XAI_API_KEY"),
    eleven: env("ELEVENLABS_API_KEY") || v.ELEVENLABS_API_KEY || "",
    voiceF: v.VOICE_F || "21m00Tcm4TlvDq8ikWAM",
    voiceM: v.VOICE_M || "pNInz6obpgDQGcFmaJgB",
  };
}

/* ---------------- Claude ---------------- */
async function claude(key: string, history: Any[], inp: Input, system: string): Promise<Step> {
  const img = (d: string) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: d } });
  const content: Any[] = (inp.results || []).map((r) => ({
    type: "tool_result", tool_use_id: r.id, ...(r.error ? { is_error: true } : {}),
    content: [{ type: "text", text: r.content }, ...(r.image ? [img(r.image)] : [])],
  }));
  for (const i of inp.images || []) content.push({ type: "text", text: i.label || "Foto" }, img(i.data));
  if (inp.text) content.push({ type: "text", text: inp.text });
  const user = { role: "user", content };
  const client = new Anthropic({ apiKey: key, timeout: 130_000, maxRetries: 1 });
  let res: Any;
  try {
    res = await client.beta.messages.create({
      model: "claude-opus-5-6",
      max_tokens: 16000,
      output_config: { effort: "medium" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      cache_control: { type: "ephemeral" },
      system,
      tools: TOOLS.map((t) => ({ name: t.name, description: t.description, input_schema: t.schema })),
      messages: [...history, user],
    } as Any);
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new Fail(502, "La chiave di Claude non è valida.");
    if (e instanceof Anthropic.RateLimitError) throw new Fail(503, "Claude ha ricevuto troppe richieste: riprova tra un minuto.");
    if (e instanceof Anthropic.APIConnectionError) throw new Fail(504, "Claude non ha risposto in tempo: riprova.");
    if (e instanceof Anthropic.APIError) { console.error("claude", e.status, e.message); throw new Fail(502, "Claude ha risposto con un errore (" + e.status + ")."); }
    throw e;
  }
  if (res.stop_reason === "refusal") throw new Fail(422, "Claude non può aiutare con questa richiesta. Prova a scriverla in un altro modo.");
  if (res.stop_reason === "max_tokens") throw new Fail(502, "La risposta era troppo lunga: prova con una richiesta più semplice.");
  const blocks: Any[] = res.content || [];
  return {
    append: [user, { role: "assistant", content: blocks }],
    text: blocks.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim(),
    calls: res.stop_reason === "tool_use" ? blocks.filter((b) => b.type === "tool_use").map((b) => ({ id: b.id, name: b.name, input: b.input })) : [],
  };
}

/* ---------------- ChatGPT e Grok (stessa «Responses API») ---------------- */
const OTHERS = {
  openai: { name: "ChatGPT", url: "https://api.openai.com/v1/responses", model: () => env("STUDIO_OPENAI_MODEL") || "gpt-6.2-astra" },
  grok: { name: "Grok", url: "https://api.x.ai/v1/responses", model: () => env("STUDIO_XAI_MODEL") || "grok-4.7" },
};
async function responses(who: keyof typeof OTHERS, key: string, history: Any[], inp: Input, system: string): Promise<Step> {
  const P = OTHERS[who];
  const img = (d: string) => ({ type: "input_image", image_url: "data:image/jpeg;base64," + d });
  const items: Any[] = (inp.results || []).map((r) => ({ type: "function_call_output", call_id: r.id, output: (r.error ? "ERRORE: " : "") + r.content }));
  const content: Any[] = [];
  // i risultati sono solo testo: i fotogrammi arrivano subito dopo come messaggio
  for (const r of inp.results || []) if (r.image) content.push({ type: "input_text", text: "Fotogrammi richiesti:" }, img(r.image));
  for (const i of inp.images || []) content.push({ type: "input_text", text: i.label || "Foto" }, img(i.data));
  if (inp.text) content.push({ type: "input_text", text: inp.text });
  if (content.length) items.push({ role: "user", content });
  let r: Response;
  try {
    r = await fetch(P.url, {
      method: "POST", signal: AbortSignal.timeout(130_000),
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: P.model(), instructions: system, input: [...history, ...items], store: false,
        include: ["reasoning.encrypted_content"], max_output_tokens: 16000,
        tools: TOOLS.map((t) => ({ type: "function", name: t.name, description: t.description, parameters: t.schema, strict: false })),
      }),
    });
  } catch { throw new Fail(504, P.name + " non ha risposto in tempo: riprova."); }
  const d: Any = await r.json().catch(() => ({}));
  if (!r.ok) {
    console.error(who, r.status, d?.error?.message || d?.error);
    if (r.status === 401) throw new Fail(502, `La chiave di ${P.name} non è valida.`);
    if (r.status === 404) throw new Fail(502, `Il modello «${P.model()}» di ${P.name} non è disponibile: va cambiato nelle impostazioni.`);
    if (r.status === 429) throw new Fail(503, `${P.name}: troppe richieste o credito finito.`);
    throw new Fail(502, `${P.name} ha risposto con un errore (${r.status}).`);
  }
  if (d.status === "incomplete") throw new Fail(502, "La risposta era troppo lunga: prova con una richiesta più semplice.");
  const out: Any[] = d.output || [];
  return {
    append: [...items, ...out],
    text: out.filter((o) => o.type === "message").flatMap((o) => o.content || []).map((c: Any) => c.text || c.refusal || "").join("\n").trim(),
    calls: out.filter((o) => o.type === "function_call").map((o) => {
      let input: Any = null;                    // null = argomenti illeggibili: il browser risponde con un errore al modello
      try { input = JSON.parse(o.arguments || "{}"); } catch { /* resta null */ }
      return { id: o.call_id, name: o.name, input };
    }),
  };
}

/* ---------------- Voce (ElevenLabs) ---------------- */
async function eleven(key: string, path: string, body: BodyInit, json = false) {
  if (!key) throw new Fail(503, "La chiave di ElevenLabs non è configurata.");
  const r = await fetch("https://api.elevenlabs.io/v1/" + path, {
    method: "POST", signal: AbortSignal.timeout(130_000), body,
    headers: { "xi-api-key": key, ...(json ? { "Content-Type": "application/json" } : {}) },
  });
  if (!r.ok) {
    console.error("elevenlabs", path.split("?")[0], r.status, (await r.text()).slice(0, 300));
    throw new Fail(502, r.status === 401 || r.status === 403 ? "La chiave di ElevenLabs non è valida o non ha il permesso per questa funzione." : "ElevenLabs ha risposto con un errore (" + r.status + ").");
  }
  return r;
}

async function readBody(req: Request, max: number) {
  if (Number(req.headers.get("content-length") || 0) > max) throw new Fail(413, "Il file è troppo grande.");
  const b = await req.arrayBuffer();
  if (b.byteLength > max) throw new Fail(413, "Il file è troppo grande.");
  return b;
}

Deno.serve(async (req) => {
  const o = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(o) });
  if (req.method !== "POST") return reply({ error: "method" }, 405, o);
  if (!o || !ORIGINS.includes(o)) return reply({ error: "origin" }, 403, o);
  const { data: u } = await admin.auth.getUser((req.headers.get("authorization") || "").replace(/^Bearer\s+/i, ""));
  const email = u?.user?.email?.toLowerCase();
  if (!email) return reply({ error: "login" }, 401, o);
  const me = await PR.who(email).catch(() => null);
  if (!me) return reply({ error: "non autorizzato" }, 403, o);

  const audio = (r: Response) => new Response(r.body, { headers: { ...cors(o), "Content-Type": "audio/mpeg" } });
  try {
    const K = await keys();
    const action = new URL(req.url).searchParams.get("action");
    if (action === "status") return reply({ providers: { claude: !!K.claude, openai: !!K.openai, grok: !!K.grok }, voice: !!K.eleven }, 200, o);

    if (action === "isolate" || action === "transcribe") {
      const file = new File([await readBody(req, MAX_AUDIO)], "voce.wav", { type: "audio/wav" });
      const f = new FormData();
      if (action === "isolate") { f.append("audio", file); return audio(await eleven(K.eleven, "audio-isolation", f)); }
      f.append("file", file);
      f.append("model_id", env("STUDIO_STT_MODEL") || "scribe_v1");
      f.append("language_code", "it");
      f.append("timestamps_granularity", "word");
      const d: Any = await (await eleven(K.eleven, "speech-to-text", f)).json();
      return reply({ words: (d.words || []).filter((w: Any) => w.type === "word").map((w: Any) => ({ text: w.text, start: w.start, end: w.end })) }, 200, o);
    }

    if (action === "hf_upload") return reply(await HF.upload((req.headers.get("content-type") || "").split(";")[0], await readBody(req, MAX_AUDIO)), 200, o);

    if (action === "p_upload") return reply(await PR.upload(me, (req.headers.get("content-type") || "").split(";")[0], await readBody(req, MAX_AUDIO)), 200, o);

    let b: Any;
    try { b = JSON.parse(new TextDecoder().decode(await readBody(req, MAX_JSON))); }
    catch (e) { if (e instanceof Fail) throw e; return reply({ error: "json" }, 400, o); }

    switch (action) {
      case "hf_status": return reply(await HF.status(email), 200, o);
      case "hf_connect": return reply(await HF.connect(email, o), 200, o);
      case "hf_finish": return reply(await HF.finish(email, o, String(b.code || ""), String(b.state || "")), 200, o);
      case "hf_limit": return reply(await HF.owner(email, { limit: b.limit }), 200, o);
      case "hf_disconnect": return reply(await HF.owner(email, { disconnect: true }), 200, o);
      case "hf_tools": return reply(await HF.tools(b), 200, o);
      case "hf_call": return reply(await HF.call(email, b), 200, o);
      case "hf_start": return reply(await HF.start(email, String(b.id || "")), 200, o);
      case "hf_jobs": return reply(await HF.jobs(email, String(b.id || "")), 200, o);
      case "p_list": return reply(await PR.list(me), 200, o);
      case "p_save": return reply(await PR.save(me, b), 200, o);
      case "p_delete": return reply(await PR.remove(me, String(b.id || "")), 200, o);
      case "p_file": {
        const m = await PR.material(me, String(b.project || ""), String(b.item || ""));
        if (m.path) { const f = await PR.file(m.path); return new Response(f, { headers: { ...cors(o), "Content-Type": f.type } }); }
        const v = await HF.file(m.job_id!); return new Response(v.body, { headers: { ...cors(o), "Content-Type": v.headers.get("Content-Type")! } });
      }
      case "hf_file": { const v = await HF.file(String(b.job_id || "")); return new Response(v.body, { headers: { ...cors(o), "Content-Type": v.headers.get("Content-Type")! } }); }
    }
    if (action === "tts") {
      const text = String(b.text || "").trim();
      if (!text || text.length > 3000) throw new Fail(400, "Il copione è vuoto o troppo lungo (massimo 3000 caratteri).");
      return audio(await eleven(K.eleven, `text-to-speech/${encodeURIComponent(b.voice === "maschile" ? K.voiceM : K.voiceF)}?output_format=mp3_44100_128`,
        JSON.stringify({ text, model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.45, similarity_boost: 0.8, style: 0.25, use_speaker_boost: true } }), true));
    }
    if (action === "step") {
      const h = Array.isArray(b.history) ? b.history : [];
      if (!b.text && !b.results?.length) throw new Fail(400, "Messaggio vuoto.");
      const p = b.provider as "claude" | "openai" | "grok";
      if (!["claude", "openai", "grok"].includes(p)) throw new Fail(400, "Intelligenza artificiale sconosciuta.");
      if (!K[p]) throw new Fail(503, "Manca la chiave per usare questa intelligenza artificiale.");
      const system = SYSTEM + await PR.brief(me, b.project ? String(b.project) : undefined);
      return reply(p === "claude" ? await claude(K.claude, h, b, system) : await responses(p, K[p], h, b, system), 200, o);
    }
    return reply({ error: "action" }, 400, o);
  } catch (e) {
    if (e instanceof Fail) return reply({ error: e.message }, e.status, o);
    console.error(e);
    return reply({ error: "Errore imprevisto: riprova." }, 500, o);
  }
});
