// Account Higgsfield condiviso: chi lo possiede autorizza una volta (OAuth con PKCE), poi l'agente dell'ufficio usa i suoi strumenti creativi.
// Regola: gli strumenti in FREE partono subito; tutti gli altri aspettano la conferma della persona; quelli in BLOCKED non passano mai.
// Usa il server MCP ufficiale di Higgsfield. Password mai richiesta; token solo nel Vault, mai inviati al browser.
import { Client } from "npm:@modelcontextprotocol/sdk@1.32.3/client/index.js";
import { StreamableHTTPClientTransport } from "npm:@modelcontextprotocol/sdk@1.32.3/client/streamableHttp.js";

// deno-lint-ignore no-explicit-any
type Any = any;
const HOST = "https://mcp.higgsfield.ai", MCP = HOST + "/mcp";
const REDIRECTS: Record<string, string> = {
  "https://app.equistasi.com": "https://app.equistasi.com/admin/studio.html",
  "http://localhost:8765": "http://localhost:8765/admin/studio.html",
};
// Sola lettura o preventivi: nessuna spesa e nessuna modifica
const FREE = new Set(["models_explore", "balance", "transactions", "list_voices", "show_medias", "show_generations", "job_display", "jobs_wait", "get_presets", "get_preset_instructions",
  "estimate_image_cost", "estimate_video_cost", "estimate_audio_cost", "search_sound_effects", "list_projects", "list_folders", "get_folder", "search_folders", "get_project", "list_project_assets",
  "elements_search", "elements_get", "list_liked_generations", "ads_studio_quote", "ads_studio_get_brand", "ads_studio_get_product", "ads_studio_get_run", "ads_studio_list_avatars", "ads_studio_list_brands",
  "ads_studio_list_products", "ads_studio_list_runs", "ads_studio_story_presets", "ai_influencer_get_options", "ai_influencer_get_settings", "ai_influencer_list_presets", "video_analysis_status", "video_analysis_jobs",
  "editing_room_get_prices", "show_marketing_studio_generations", "apps_search", "apps_describe", "tiktok_music_trending"]);
// Cancellare, pubblicare, condividere, abbonamenti, conto, social, siti, comandi su computer remoti, memoria personale, finestre interattive
const BLOCKED = /delete|remove_project|archive|publish|publication|shar(e|ing)|trial|plans|season|contest|arena|workspace|usage_limits|group_limit|preferences|memory|meta_ads|tiktok_(?!music_trending)|website|playable|^gpu_|sandbox|canvas|wizard|widget|^open_|get_more_tools|register_result|python|^media_|review|^move_|^rename_|comment/;
const GEN = /^generate_(image|video|audio)$/;
const DONE = ["completed", "failed", "nsfw", "ip_detected", "cancelled", "canceled", "error", "not_found"];
const clip = (t: string, n: number) => t.length > n ? t.slice(0, n) + "\n[… tagliato]" : t;
const show = (r: Any) => clip(r.text || JSON.stringify(r.data), 30_000);
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
function jobIds(r: Any, sent: Any, gen: boolean): string[] {       // le risposte cambiano da strumento a strumento: prima i campi che nominano un lavoro
  const t = JSON.stringify(r.data ?? null) + "\n" + r.text, out: string[] = [];
  for (const m of t.matchAll(new RegExp(`\\\\?"?job_ids?\\\\?"?\\s*[:=]\\s*\\[?((?:[\\s,\\\\"]*${UUID})+)`, "g"))) out.push(...(m[1].match(new RegExp(UUID, "g")) || []));
  const list = r.data?.results || r.data?.jobs || r.data?.items || [];
  if (!out.length && Array.isArray(list)) for (const x of list) if (new RegExp(`^${UUID}$`).test(x?.id || "")) out.push(x.id);
  // forma compatta a tabella «jobs[1]{index,job_id}: 0,…»: per le creazioni bastano i codici che non avevamo mandato noi
  if (!out.length && (gen || /job_id/.test(r.text))) out.push(...(r.text.replace(/https?:\S+/g, "").match(new RegExp(UUID, "g")) || []));
  const mine = JSON.stringify(sent); return [...new Set(out)].filter((x) => !mine.includes(x)).slice(0, 12);
}
const cost = (d: Any) => { const n = Number(d?.cost?.credits_exact ?? d?.cost?.credits ?? d?.credits_exact ?? d?.credits ?? (typeof d?.cost === "number" ? d.cost : NaN)); return Number.isFinite(n) && n >= 0 ? n : null; };
const b64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const rnd = () => b64url(crypto.getRandomValues(new Uint8Array(32)));

export function higgsfield(db: Any, Fail: new (status: number, msg: string) => Error) {
  const must = ({ data, error }: Any) => { if (error) throw new Error(error.message); return data; };
  const conf = async () => must(await db.from("studio_hf").select("*").eq("id", 1).single());
  const load = async () => { const t = must(await db.rpc("studio_hf_token_get")); return t ? JSON.parse(t) : null; };
  const again = () => new Fail(409, "Il collegamento con Higgsfield è scaduto: chi possiede l’account deve ricollegarlo.");

  async function exchange(form: Record<string, string>) {
    const r = await fetch(HOST + "/oauth2/token", { method: "POST", signal: AbortSignal.timeout(20_000), headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: new URLSearchParams({ ...form, resource: MCP }) });
    const d: Any = await r.json().catch(() => ({}));
    if (!r.ok || !d.access_token) { console.error("higgsfield token", r.status, d.error); if (r.status >= 500 || r.status === 429) throw new Fail(503, "Higgsfield non risponde: riprova tra poco."); throw again(); }
    return d;
  }
  const store = async (d: Any, old = "") => {
    const t = { at: d.access_token, rt: d.refresh_token || old, exp: Date.now() + (d.expires_in || 3600) * 1000 };
    must(await db.rpc("studio_hf_token_set", { p_value: JSON.stringify(t) })); return t;
  };
  async function token(): Promise<string> {
    for (let i = 0; i < 25; i++) {
      const t = await load(); if (!t) throw new Fail(409, "Higgsfield non è collegato.");
      if (Date.now() < t.exp - 60_000) return t.at;
      if (!t.rt) throw again();
      if (must(await db.rpc("studio_hf_lock"))) {
        try {
          const c = await load(); if (!c) throw again();                 // forse l'ha già rinnovato un'altra richiesta
          if (Date.now() < c.exp - 60_000) return c.at;
          return (await store(await exchange({ grant_type: "refresh_token", refresh_token: c.rt, client_id: (await conf()).client_id }), c.rt)).at;
        } finally { await db.from("studio_hf").update({ lock_until: null }).eq("id", 1); }
      }
      await new Promise((r) => setTimeout(r, 1000));
    }
    throw new Fail(503, "Higgsfield è occupato: riprova.");
  }

  // Esegue più strumenti nella stessa connessione
  async function session<T>(f: (call: (name: string, args: Any) => Promise<Any>, c: Client) => Promise<T>): Promise<T> {
    const c = new Client({ name: "equistasi-studio", version: "1.0.0" });
    const tr = new StreamableHTTPClientTransport(new URL(MCP), { requestInit: { headers: { Authorization: "Bearer " + await token() } } });
    try {
      try { await c.connect(tr); } catch (e) { console.error("higgsfield connect", String(e)); throw /401|unauthorized/i.test(String(e)) ? again() : new Fail(503, "Higgsfield non risponde: riprova tra poco."); }
      return await f(async (name, args) => {
        const r: Any = await c.callTool({ name, arguments: args }, undefined, { timeout: 60_000 });
        const text = (r.content || []).filter((x: Any) => x.type === "text").map((x: Any) => x.text).join("\n");
        if (r.isError) { console.error("higgsfield", name, text.slice(0, 500)); throw new Fail(502, /credit|balance|billing/i.test(text) ? "Crediti Higgsfield insufficienti." : "Higgsfield non ha accettato la richiesta: " + text.slice(0, 200)); }
        let data = r.structuredContent; if (!data) try { data = JSON.parse(text); } catch { data = {}; }
        return { data, text };
      }, c);
    } finally { await c.close().catch(() => {}); }
  }

  let catalog: { t: number; v: Any[] } = { t: 0, v: [] };
  async function tools(): Promise<Any[]> {
    if (Date.now() - catalog.t < 600_000) return catalog.v;
    const v = await session(async (_call, c) => { const out: Any[] = []; let cursor: string | undefined; do { const r: Any = await c.listTools(cursor ? { cursor } : {}); out.push(...r.tools); cursor = r.nextCursor; } while (cursor && out.length < 1000); return out; });
    catalog = { t: Date.now(), v: v.filter((t) => !BLOCKED.test(t.name) && !(t.annotations?.destructiveHint && !FREE.has(t.name) && /cancel|reset|set_|update/.test(t.name))) };
    return catalog.v;
  }
  const left = async () => Math.max(0, (await conf()).daily_limit - Number(must(await db.rpc("studio_hf_used"))));

  return {
    async status(email: string) {
      const [c, t, used] = [await conf(), await load(), must(await db.rpc("studio_hf_used"))];
      return { connected: !!t, by: t ? c.connected_by : null, mine: !!t && c.connected_by === email, limit: c.daily_limit, used: Number(used) };
    },
    async connect(email: string, origin: string) {
      const redirect = REDIRECTS[origin]; if (!redirect) throw new Fail(400, "Apri la pagina dal sito dell’ufficio.");
      if (await load() && (await conf()).connected_by !== email) throw new Fail(403, "È già collegato l’account di un’altra persona: solo lei può cambiarlo.");
      const r = await fetch(HOST + "/oauth2/register", { method: "POST", signal: AbortSignal.timeout(20_000), headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ client_name: "Equistasi Studio", redirect_uris: [redirect], grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none" }) });
      const d: Any = await r.json().catch(() => ({})); if (!d.client_id) throw new Fail(502, "Higgsfield non ha accettato il collegamento: riprova più tardi.");
      const state = rnd(), verifier = rnd();
      await db.from("studio_hf_oauth").delete().lt("created_at", new Date(Date.now() - 3600_000).toISOString());
      must(await db.from("studio_hf_oauth").insert({ state, verifier, client_id: d.client_id, email }));
      const challenge = b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
      return { url: HOST + "/oauth2/authorize?" + new URLSearchParams({ response_type: "code", client_id: d.client_id, redirect_uri: redirect, scope: "openid email offline_access", state, code_challenge: challenge, code_challenge_method: "S256", resource: MCP }) };
    },
    async finish(email: string, origin: string, code: string, state: string) {
      const s = must(await db.from("studio_hf_oauth").delete().eq("state", state).eq("email", email).gt("created_at", new Date(Date.now() - 900_000).toISOString()).select().maybeSingle());
      if (!s) throw new Fail(400, "Il collegamento è scaduto: premi di nuovo «Collega Higgsfield».");
      if (await load() && (await conf()).connected_by !== email) throw new Fail(403, "È già collegato l’account di un’altra persona.");
      const d = await exchange({ grant_type: "authorization_code", code, redirect_uri: REDIRECTS[origin] || "", client_id: s.client_id, code_verifier: s.verifier });
      must(await db.from("studio_hf").update({ client_id: s.client_id, connected_by: email, connected_at: new Date().toISOString() }).eq("id", 1));
      await store(d); return { ok: true };
    },
    async owner(email: string, change: { limit?: number; disconnect?: boolean }) {
      if (!await load() || (await conf()).connected_by !== email) throw new Fail(403, "Può farlo solo chi ha collegato l’account Higgsfield.");
      if (change.disconnect) { must(await db.rpc("studio_hf_token_set", { p_value: "" })); must(await db.from("studio_hf").update({ connected_by: null, connected_at: null, client_id: null }).eq("id", 1)); }
      else { const l = Math.round(Number(change.limit)); if (!(l >= 0 && l <= 5000)) throw new Fail(400, "Il tetto deve essere tra 0 e 5000 crediti."); must(await db.from("studio_hf").update({ daily_limit: l }).eq("id", 1)); }
      return { ok: true };
    },
    // Elenco degli strumenti, oppure la scheda completa di uno
    async tools(b: Any) {
      const all = await tools(), name = String(b.name || "").trim();
      if (name) { const t = all.find((x) => x.name === name); if (!t) throw new Fail(404, `Lo strumento «${name}» non esiste o non è disponibile per l’ufficio.`); return { text: clip(JSON.stringify({ name, description: t.description, input_schema: t.inputSchema }), 30_000) }; }
      const q = String(b.query || "").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
      const hit = all.map((t) => ({ t, n: q.reduce((n, w) => n + (t.name.includes(w) ? 3 : 0) + ((t.description || "").toLowerCase().includes(w) ? 1 : 0), 0) })).filter((x) => !q.length || x.n).sort((x, y) => y.n - x.n).slice(0, q.length ? 12 : 200);
      return { text: hit.map(({ t }) => `${t.name}${FREE.has(t.name) ? "" : " (chiede conferma)"}: ${(t.description || "").slice(0, q.length ? 260 : 90)}`).join("\n") || "Nessuno strumento trovato: prova con altre parole in inglese." };
    },
    // Porta sul conto Higgsfield un file del progetto
    async upload(type: string, bytes: ArrayBuffer) {
      const kind = type.split("/")[0], ext = ({ "image/jpeg": "jpg", "video/mp4": "mp4", "audio/wav": "wav", "audio/mpeg": "mp3" } as Record<string, string>)[type]; if (!ext || !bytes.byteLength) throw new Fail(400, "Tipo di file non previsto.");
      return await session(async (call) => {
        const u = (await call("media_upload", { filename: "equistasi." + ext, content_type: type })).data.uploads?.[0];
        if (!u?.upload_url || !u.media_id || !/^https:\/\/([\w-]+\.)*higgsfield\.ai\//.test(u.upload_url)) throw new Fail(502, "Higgsfield non ha accettato il file.");
        const p = await fetch(u.upload_url, { method: "PUT", signal: AbortSignal.timeout(90_000), headers: { "Content-Type": type }, body: bytes });
        if (!p.ok) throw new Fail(502, "Il file non è arrivato a Higgsfield: riprova.");
        await call("media_confirm", { type: kind, media_id: u.media_id }); return { media_id: u.media_id };
      });
    },
    // Letture: risposta subito. Tutto il resto: preventivo in attesa di conferma, senza spendere nulla
    async call(email: string, b: Any) {
      const tool = String(b.tool || ""), args = b.arguments && typeof b.arguments === "object" ? b.arguments : {};
      if (/^generate_(image|video|audio)_batch$/.test(tool)) throw new Fail(400, "Usa generate_image, generate_video o generate_audio, una richiesta alla volta.");
      if (BLOCKED.test(tool) || !(await tools()).some((t) => t.name === tool)) throw new Fail(403, `Lo strumento «${tool}» non esiste o non è disponibile per l’ufficio.`);
      return await session(async (call) => {
        if (FREE.has(tool)) return { text: show(await call(tool, args)) };
        let run = args, credits: number | null = null, ref: string | null = null, send = tool;
        const gen = tool.match(GEN);
        if (gen) {
          const { context: _c, ...rest } = args, r = await call(`estimate_${gen[1]}_cost`, { params: rest.params ?? rest, context: "Office reel production" });
          credits = cost(r.data); ref = r.data.quote_ref || null;
          if (credits === null || !ref) return { text: "Nessun preventivo, non è partito nulla. Risposta di Higgsfield: " + show(r) };
          // un solo risultato: la versione «batch» restituisce sempre il codice del lavoro
          run = { params: { ref } }; if ((Number((rest.params ?? rest)?.count) || 1) === 1) { run = { requests: [{ index: 0, params: { ref } }] }; send = tool + "_batch"; }
        } else if (JSON.stringify((await tools()).find((t) => t.name === tool)?.inputSchema || {}).includes('"get_cost"')) {
          run = structuredClone(args); if (run.params && typeof run.params === "object") delete run.params.get_cost; else delete run.get_cost;
          try { credits = cost((await call(tool, run.params ? { ...run, params: { ...run.params, get_cost: true } } : { ...run, get_cost: true })).data); } catch (e) { if (!(e instanceof Fail)) throw e; }
        }
        const row = must(await db.from("studio_hf_jobs").insert({ email, credits: credits ?? 0, quote_ref: ref, tool: send, args: { run, unknown: credits === null } }).select("id").single());
        const p = args.params ?? args;
        return { confirm: { id: row.id, tool, credits, left: await left(), detail: clip(typeof p?.prompt === "string" ? p.prompt : JSON.stringify(p), 400), model: typeof p?.model === "string" ? p.model : "", seconds: Number(p?.duration) || 0, count: Number(p?.count) || 1 } };
      });
    },
    // Parte solo dopo la conferma della persona, con i parametri salvati nel preventivo
    async start(email: string, id: string) {
      const q = must(await db.from("studio_hf_jobs").select("tool, args").eq("id", id).eq("email", email).maybeSingle()); if (!q?.tool) throw new Fail(404, "Preventivo non trovato.");
      return await session(async (call) => {
        const balance = async () => { try { const n = Number((await call("balance", {})).data.credits); return Number.isFinite(n) ? n : null; } catch { return null; } };
        const unknown = !!q.args.unknown;
        if (unknown && await left() <= 0) throw new Fail(429, "Tetto giornaliero di crediti raggiunto: lo può alzare chi ha collegato l’account.");
        const before = unknown ? await balance() : null;
        const ok = must(await db.rpc("studio_hf_start", { p_id: id, p_email: email }));
        if (ok === "limit") throw new Fail(429, "Tetto giornaliero di crediti raggiunto: lo può alzare chi ha collegato l’account.");
        if (ok !== "ok") throw new Fail(409, "Preventivo scaduto o già usato: chiedi di nuovo.");
        let r: Any;
        try { r = await call(q.tool, q.args.run); }
        catch (e) {                 // rifiuto esplicito: nessuna spesa. Se invece la risposta non è arrivata, i crediti restano contati
          if (e instanceof Fail) { await db.from("studio_hf_jobs").update({ status: "failed" }).eq("id", id); throw e; }
          console.error("higgsfield start", q.tool, String(e)); throw new Fail(504, "Higgsfield non ha confermato l’avvio: controlla sull’account Higgsfield prima di riprovare, potrebbe essere partito.");
        }
        const jobs = jobIds(r, q.args, GEN.test(q.tool) || /_batch$/.test(q.tool)), set: Any = { status: jobs.length ? "started" : "done", job_ids: jobs };
        if (before !== null) { set.balance_before = before; const now = await balance(); if (now !== null) set.credits = Math.max(0, before - now); }
        must(await db.from("studio_hf_jobs").update(set).eq("id", id));
        if (!jobs.length && q.tool.startsWith("generate_")) console.error("higgsfield senza job", show(r).slice(0, 800));
        return { jobs: jobs.length, text: show(r) };
      });
    },
    async jobs(email: string, id: string) {
      const j = must(await db.from("studio_hf_jobs").select("*").eq("id", id).eq("email", email).maybeSingle()); if (!j?.job_ids?.length) throw new Fail(404, "Lavoro non trovato.");
      return await session(async (call) => {
        const list: Any[] = (await call("jobs_wait", { jobs: j.job_ids.map((job_id: string, index: number) => ({ index, job_id })), timeout_seconds: 10 })).data.jobs || [];
        const end = list.length > 0 && list.every((x) => x.result_url || DONE.includes(x.status));
        if (end && j.status === "started") {
          const good = list.some((x) => x.result_url), set: Any = { status: good ? "done" : "failed" };
          if (j.args.unknown && !Number(j.credits) && j.balance_before !== null) { const n = Number((await call("balance", {})).data.credits); if (Number.isFinite(n)) set.credits = Math.max(0, j.balance_before - n); }
          await db.from("studio_hf_jobs").update(set).eq("id", id);
        }
        return { done: end, jobs: list.map((x, i) => ({ job_id: x.job_id || j.job_ids[x.index ?? i], status: x.status, ready: !!x.result_url, error: x.error ? String(x.error).slice(0, 300) : undefined })) };
      });
    },
    // Scarica un risultato, anche uno creato in passato sull'account collegato
    async file(job: string): Promise<Response> {
      if (!new RegExp(`^${UUID}$`).test(job)) throw new Fail(400, "Codice del lavoro non valido.");
      const s = (await session((call) => call("jobs_wait", { jobs: [{ index: 0, job_id: job }], timeout_seconds: 5 }))).data.jobs?.[0] || {};
      if (!s.result_url) throw new Fail(409, "Questo lavoro non ha ancora un risultato" + (s.error ? ": " + String(s.error).slice(0, 200) : "."));
      const u = new URL(s.result_url); if (u.protocol !== "https:" || !/(^|\.)(cloudfront\.net|higgsfield\.ai)$/.test(u.hostname)) throw new Fail(502, "Risultato non riconosciuto.");
      const type = ({ mp4: "video/mp4", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", mp3: "audio/mpeg", wav: "audio/wav" } as Record<string, string>)[u.pathname.split(".").pop()!.toLowerCase()];
      if (!type) throw new Fail(415, "Questo tipo di risultato si apre solo su Higgsfield.");
      const v = await fetch(u, { redirect: "error", signal: AbortSignal.timeout(100_000) }); if (!v.ok) throw new Fail(502, "Il file non si scarica: riprova.");
      return new Response(v.body, { headers: { "Content-Type": type } });
    },
  };
}
