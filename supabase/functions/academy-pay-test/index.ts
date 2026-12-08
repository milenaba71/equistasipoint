// Equistasi Academy: pagina di pagamento di PROVA (Stripe in modalità test), solo per gli editor e gli indirizzi @equistasi.com.
// Non sblocca nessun corso: serve a provare i metodi di pagamento (carta, PayPal, Klarna…) senza soldi veri.
// Segreto in Supabase (Edge Functions → Secrets):
//   STRIPE_TEST_SECRET_KEY   chiave segreta di TEST (sk_test_… o rk_test_…); se manca si usa STRIPE_SECRET_KEY, solo se è di test
// POST JSON con il token dell'utente: {course?: "easy"|"neuro", lang?: "it"|"en"} → {url}
//   {action:"mode"} → {main, test}  dice solo se le chiavi sono di test o live (mai la chiave)
// Deploy con verify_jwt = false: l'utente è verificato qui dentro.
import { createClient } from "npm:@supabase/supabase-js@2";

const env = (k: string) => Deno.env.get(k) || "";
const SITE = "https://app.equistasi.com/academy/";
const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const kind = (k: string) => (!k ? "mancante" : /^(sk|rk)_test_/.test(k) ? "test" : /^(sk|rk)_live_/.test(k) ? "live" : "sconosciuta");
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await admin.auth.getUser(token);
  const email = u?.user?.email || "";
  if (!email) return json({ error: "login" }, 401);
  const { data: ed } = await admin.from("news_editors").select("email").ilike("email", email).maybeSingle();
  if (!ed && !/@equistasi\.com$/i.test(email)) return json({ error: "solo editor" }, 403);

  let body: { action?: string; course?: string; lang?: string } = {};
  try { body = await req.json(); } catch { /* vuoto */ }
  if (body.action === "mode") return json({ main: kind(env("STRIPE_SECRET_KEY")), test: kind(env("STRIPE_TEST_SECRET_KEY")) });

  const key = kind(env("STRIPE_TEST_SECRET_KEY")) === "test" ? env("STRIPE_TEST_SECRET_KEY") : env("STRIPE_SECRET_KEY");
  if (kind(key) !== "test") return json({ error: "nessuna chiave Stripe di test" }, 503);
  const neuro = body.course === "neuro";
  const en = body.lang === "en";
  const p = new URLSearchParams({
    mode: "payment",
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": "5900",
    "line_items[0][price_data][product_data][name]": "PROVA · Equistasi Academy – " + (neuro ? "Neuroriabilitazione" : "Easy Start"),
    "line_items[0][quantity]": "1",
    "metadata[prodotto]": "academy-prova",
    locale: en ? "en" : "it",
    success_url: SITE + (neuro ? "neuro/" : "") + "?prova=ok",
    cancel_url: SITE + (neuro ? "neuro/" : "") + "?prova=annullata",
  });
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/x-www-form-urlencoded" }, body: p,
  });
  const s = await r.json();
  if (!r.ok) return json({ error: s?.error?.message || "stripe" }, 502);
  return json({ url: s.url, methods: s.payment_method_types });
});
