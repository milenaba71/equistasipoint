// Equistasi Academy: salva le chiavi Stripe nella Vault di Supabase (cifrate) dalla pagina academy/chiavi.html,
// senza passare dalla dashboard di Supabase. Solo per gli editor (news_editors) e info@equistasi.com.
// POST JSON con il token dell'utente:
//   {action:"status"}                         → {keys: {NOME: "live"|"test"|"impostata"|"vuota"}}  mai i valori
//   {action:"set", values: {NOME: valore}}    → {ok, keys}   valore vuoto = cancella
// Nomi ammessi: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_ID, STRIPE_PRICE_ID_NEURO.
// Deploy con verify_jwt = false: l'utente è verificato qui dentro.
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = ["https://app.equistasi.com", "http://localhost:8765", "http://localhost:8000"];
const env = (k: string) => Deno.env.get(k) || "";
const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const RULES: Record<string, RegExp> = {
  STRIPE_SECRET_KEY: /^(sk|rk)_(live|test)_\S{20,}$/,
  STRIPE_WEBHOOK_SECRET: /^whsec_\S{20,}$/,
  STRIPE_PRICE_ID: /^(price|prod)_[A-Za-z0-9]{8,}$/,
  STRIPE_PRICE_ID_NEURO: /^(price|prod)_[A-Za-z0-9]{8,}$/,
};
const kind = (v: string) => (!v ? "vuota" : /_live_/.test(v) ? "live" : /_test_/.test(v) ? "test" : "impostata");

function cors(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin && ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
    "Vary": "Origin",
  };
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  const reply = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors(origin), "Content-Type": "application/json" } });
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(origin) });
  if (req.method !== "POST") return reply({ error: "method" }, 405);
  if (!origin || !ORIGINS.includes(origin)) return reply({ error: "origin" }, 403);

  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await admin.auth.getUser(token);
  const email = (u?.user?.email || "").toLowerCase();
  if (!email) return reply({ error: "login" }, 401);
  const { data: ed } = await admin.from("news_editors").select("email").ilike("email", email).maybeSingle();
  if (!ed && email !== "info@equistasi.com") return reply({ error: "non autorizzato" }, 403);

  let body: { action?: string; values?: Record<string, string> } = {};
  try { body = await req.json(); } catch { return reply({ error: "json" }, 400); }

  const status = async () => {
    const { data, error } = await admin.rpc("academy_keys_get");
    if (error) throw new Error(error.message);
    const m = Object.fromEntries((data || []).map((r: { name: string; value: string }) => [r.name, r.value]));
    return Object.fromEntries(Object.keys(RULES).map((k) => [k, kind(m[k] || "")]));
  };

  try {
    if (body.action === "status") return reply({ keys: await status() });
    if (body.action === "set") {
      const vals = body.values || {};
      const errors: string[] = [];
      for (const [k, raw] of Object.entries(vals)) {
        if (!RULES[k]) { errors.push(k + ": nome non ammesso"); continue; }
        const v = String(raw ?? "").replace(/[\s\u200B-\u200D\uFEFF]/g, "");
        if (v && !RULES[k].test(v)) errors.push(k + ": formato non valido (inizio " + v.slice(0, 8) + "…, " + v.length + " caratteri)");
      }
      if (errors.length) return reply({ error: errors.join("; ") }, 400);
      for (const [k, raw] of Object.entries(vals)) {
        const { error } = await admin.rpc("academy_key_set", { p_name: k, p_value: String(raw ?? "").replace(/[\s\u200B-\u200D\uFEFF]/g, "") });
        if (error) throw new Error(error.message);
      }
      return reply({ ok: true, keys: await status() });
    }
    return reply({ error: "action" }, 400);
  } catch (e) {
    console.error(e);
    return reply({ error: "server" }, 500);
  }
});
