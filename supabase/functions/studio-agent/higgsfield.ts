// Account Higgsfield condiviso: chi lo possiede autorizza una volta (OAuth con PKCE), poi l'ufficio anima le foto con i suoi crediti.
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
const MODELS = {      // «economica» circa 1 credito al secondo, «alta» circa 7
  economica: { model: "grok_video_v15_lite", extra: {} },
  alta: { model: "auto", extra: { mode: "omni_reference", generate_audio: false } },
};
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
  async function session<T>(f: (call: (name: string, args: Any) => Promise<Any>) => Promise<T>): Promise<T> {
    const c = new Client({ name: "equistasi-studio", version: "1.0.0" });
    const tr = new StreamableHTTPClientTransport(new URL(MCP), { requestInit: { headers: { Authorization: "Bearer " + await token() } } });
    try {
      try { await c.connect(tr); } catch (e) { console.error("higgsfield connect", String(e)); throw /401|unauthorized/i.test(String(e)) ? again() : new Fail(503, "Higgsfield non risponde: riprova tra poco."); }
      return await f(async (name, args) => {
        const r: Any = await c.callTool({ name, arguments: args }, undefined, { timeout: 60_000 });
        const text = (r.content || []).filter((x: Any) => x.type === "text").map((x: Any) => x.text).join("\n");
        if (r.isError) { console.error("higgsfield", name, text.slice(0, 500)); throw new Fail(502, /credit|balance|billing/i.test(text) ? "Crediti Higgsfield insufficienti." : "Higgsfield non ha accettato la richiesta: " + text.slice(0, 200)); }
        if (r.structuredContent) return r.structuredContent;
        try { return JSON.parse(text); } catch { return { text }; }
      });
    } finally { await c.close().catch(() => {}); }
  }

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
    // Carica la foto e chiede il prezzo: qui non si spende nulla
    async quote(email: string, b: Any) {
      const M = MODELS[b.quality as keyof typeof MODELS] || MODELS.economica;
      const prompt = String(b.prompt || "").trim().slice(0, 1500), image = String(b.image || ""); if (!prompt || !image) throw new Fail(400, "Mancano la foto o il movimento.");
      const duration = Math.min(10, Math.max(4, Math.round(Number(b.duration) || 5))), ratio = ["9:16", "3:4", "1:1", "16:9"].includes(b.ratio) ? b.ratio : "9:16";
      const bytes = Uint8Array.from(atob(image), (c) => c.charCodeAt(0));
      return await session(async (call) => {
        const u = (await call("media_upload", { filename: "foto.jpg", content_type: "image/jpeg" })).uploads?.[0];
        if (!u?.upload_url || !u.media_id || !/^https:\/\/([\w-]+\.)*higgsfield\.ai\//.test(u.upload_url)) throw new Fail(502, "Higgsfield non ha accettato la foto.");
        const p = await fetch(u.upload_url, { method: "PUT", signal: AbortSignal.timeout(60_000), headers: { "Content-Type": "image/jpeg" }, body: bytes });
        if (!p.ok) throw new Fail(502, "La foto non è arrivata a Higgsfield: riprova.");
        await call("media_confirm", { type: "image", media_id: u.media_id });
        const q = await call("estimate_video_cost", { params: { model: M.model, prompt, duration, aspect_ratio: ratio, resolution: "720p", ...M.extra, medias: [{ value: u.media_id, role: "start_image" }] } });
        const credits = Number(q.cost?.credits_exact ?? q.cost?.credits); if (!(credits >= 0) || !q.quote_ref) throw new Fail(502, "Higgsfield non ha dato un prezzo: animazione non avviata.");
        const row = must(await db.from("studio_hf_jobs").insert({ email, credits, quote_ref: q.quote_ref }).select("id").single());
        const [c, used] = [await conf(), Number(must(await db.rpc("studio_hf_used")))];
        return { id: row.id, credits, left: Math.max(0, c.daily_limit - used) };
      });
    },
    // Parte solo dopo la conferma della persona
    async start(email: string, id: string) {
      const q = must(await db.from("studio_hf_jobs").select("quote_ref").eq("id", id).eq("email", email).maybeSingle()); if (!q) throw new Fail(404, "Preventivo non trovato.");
      return await session(async (call) => {
        const ok = must(await db.rpc("studio_hf_start", { p_id: id, p_email: email }));
        if (ok === "limit") throw new Fail(429, "Tetto giornaliero di crediti raggiunto: lo può alzare chi ha collegato l’account.");
        if (ok !== "ok") throw new Fail(409, "Preventivo scaduto o già usato: chiedi di nuovo l’animazione.");
        let r: Any;
        try { r = await call("generate_video_batch", { requests: [{ index: 0, params: { ref: q.quote_ref } }] }); }
        catch (e) {                 // rifiuto esplicito: nessuna spesa. Se invece la risposta non è arrivata, i crediti restano contati
          if (e instanceof Fail) { await db.from("studio_hf_jobs").update({ status: "failed" }).eq("id", id); throw e; }
          console.error("higgsfield start", String(e)); throw new Fail(504, "Higgsfield non ha confermato l’avvio: controlla sul tuo account Higgsfield prima di riprovare, potrebbe essere partita.");
        }
        const job = JSON.stringify(r).match(/"(?:job_id|id)":"([0-9a-f]{8}-[0-9a-f-]{27})"/)?.[1];
        if (!job) { console.error("higgsfield batch", JSON.stringify(r).slice(0, 800)); throw new Fail(502, "Higgsfield non ha confermato l’avvio: controlla sul tuo account Higgsfield prima di riprovare."); }
        must(await db.from("studio_hf_jobs").update({ status: "started", job_id: job }).eq("id", id));
        return { ok: true };
      });
    },
    // null finché non è pronta; poi il video
    async result(email: string, id: string): Promise<Response | null> {
      const j = must(await db.from("studio_hf_jobs").select("job_id").eq("id", id).eq("email", email).maybeSingle()); if (!j?.job_id) throw new Fail(404, "Animazione non trovata.");
      const s = (await session((call) => call("jobs_wait", { jobs: [{ index: 0, job_id: j.job_id }], timeout_seconds: 10 }))).jobs?.[0] || {};
      if (s.result_url) {
        const u = new URL(s.result_url); if (u.protocol !== "https:" || !/(^|\.)(cloudfront\.net|higgsfield\.ai)$/.test(u.hostname)) throw new Fail(502, "Risultato non riconosciuto.");
        const v = await fetch(u, { signal: AbortSignal.timeout(100_000) }); if (!v.ok) throw new Fail(502, "Il video non si scarica: riprova.");
        await db.from("studio_hf_jobs").update({ status: "done" }).eq("id", id); return v;
      }
      if (["failed", "nsfw", "ip_detected", "cancelled", "canceled"].includes(s.status)) {
        await db.from("studio_hf_jobs").update({ status: "failed" }).eq("id", id);
        throw new Fail(422, "Higgsfield non ha potuto creare l’animazione" + (s.error ? ": " + String(s.error).slice(0, 200) : "."));
      }
      return null;
    },
  };
}
