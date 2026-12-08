// Equistasi Academy: pagamento una tantum con Stripe Checkout.
// Segreti da impostare in Supabase (Edge Functions → Secrets), oppure dalla pagina academy/chiavi.html (Vault):
//   STRIPE_SECRET_KEY      chiave segreta Stripe (sk_live_… / sk_test_…)
//   STRIPE_PRICE_ID        (facoltativo) prezzo (price_…) o prodotto (prod_…) del corso. Se manca vale PRODUCT qui sotto (solo test; in live 59 €):
//                          si usa il prezzo predefinito del prodotto, quindi il prezzo si cambia da Stripe, non dal codice
//   STRIPE_PRICE_ID_NEURO  (facoltativo) prezzo o prodotto del corso Neuroriabilitazione. Se manca: 59 € indicati qui sotto
//   STRIPE_WEBHOOK_SECRET  (consigliato) segreto del webhook (whsec_…) per l'evento checkout.session.completed
// Corsi: "easy" (Easy Start, predefinito) e "neuro" (Neuroriabilitazione · Protocollo MRS), ognuno con il suo accesso.
// Azioni (POST JSON, con il token dell'utente in Authorization; course facoltativo, predefinito "easy"):
//   {action:"checkout", course?}  → {url}   pagina di pagamento Stripe
//   {action:"confirm", course?, session_id?} → {access}  controlla su Stripe i pagamenti dell'utente e sblocca l'accesso
//   {action:"prof", serial, phone, course?} → {access}  Noleggio Prof: tutti i corsi inclusi (30 giorni, si rinnovano da soli)
// Webhook Stripe: POST con l'intestazione stripe-signature (senza token utente).
// Deploy con verify_jwt = false: l'utente è verificato qui dentro.
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = ["https://app.equistasi.com", "http://localhost:8765", "http://localhost:8000"];
const SITE = "https://app.equistasi.com/academy/";
const STRIPE = "https://api.stripe.com/v1/";
// Chiavi Stripe: se nella Vault di Supabase c'è STRIPE_SECRET_KEY (salvata dalla pagina academy/chiavi.html),
// le quattro chiavi Stripe si leggono solo dalla Vault; altrimenti dai Secrets delle Edge Functions.
const VAULT_KEYS = ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRICE_ID", "STRIPE_PRICE_ID_NEURO"];
let VK: Record<string, string> = {};
let VKat = 0;
const env = (k: string) => (VAULT_KEYS.includes(k) && VK.STRIPE_SECRET_KEY ? VK[k] || "" : Deno.env.get(k) || "");
async function loadKeys() {
  if (Date.now() - VKat < 30000) return;
  const { data, error } = await admin.rpc("academy_keys_get");
  if (error) { console.error(error); return; }
  VK = Object.fromEntries((data || []).map((r: { name: string; value: string }) => [r.name, r.value]));
  VKat = Date.now();
}
// Prodotto Stripe «Equistasi Academy – Easy Start» (59 €, modalità test)
const PRODUCT = "prod_VlHKeNvt6lsrME";
// per ogni corso: prezzo/prodotto Stripe (env) oppure prezzo indicato qui, e la pagina dell'Academy
const COURSES: Record<string, { price: () => string; amount?: number; name: string; site: string }> = {
  // il prodotto qui sopra esiste solo in modalità test: con la chiave live, senza STRIPE_PRICE_ID, si usano i 59 € indicati qui
  easy: { price: () => env("STRIPE_PRICE_ID") || (env("STRIPE_SECRET_KEY").includes("_test_") ? PRODUCT : ""), amount: 5900, name: "Equistasi Academy – Easy Start", site: SITE },
  neuro: { price: () => env("STRIPE_PRICE_ID_NEURO"), amount: 5900, name: "Equistasi Academy – Neuroriabilitazione · Protocollo MRS", site: SITE + "neuro/" },
};
const courseOf = (c: unknown) => (typeof c === "string" && COURSES[c] ? c : "easy");
const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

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

// prod_… → prezzo predefinito del prodotto; price_… → usato così com'è
async function priceId(p: string): Promise<string> {
  if (!p.startsWith("prod_")) return p;
  const prod = await stripe("products/" + p);
  const dp = typeof prod.default_price === "string" ? prod.default_price : prod.default_price?.id;
  if (!dp) throw new Error("il prodotto Stripe non ha un prezzo predefinito");
  return dp;
}

// Sessione pagata → riga in academy_access
// deno-lint-ignore no-explicit-any
async function grant(s: any): Promise<boolean> {
  const uid = s.client_reference_id || s.metadata?.user_id;
  if (!uid || s.payment_status !== "paid" || s.metadata?.prodotto !== "academy") return false;
  const { error } = await admin.from("academy_access").upsert({
    user_id: uid, course: courseOf(s.metadata?.corso), email: s.customer_details?.email || s.customer_email || "", source: "stripe",
    stripe_session: s.id, amount: s.amount_total, currency: s.currency, expires_at: null, note: "", granted_at: new Date().toISOString(),
  }, { onConflict: "user_id,course" });
  if (error) throw new Error(error.message);
  await admin.from("academy_checkouts").update({ status: "pagata" }).eq("session_id", s.id);
  return true;
}

// Verifica della firma del webhook (schema v1 di Stripe: HMAC-SHA256 di "t.body")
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

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(origin) });
  await loadKeys();
  if (req.method !== "POST") return reply({ error: "method" }, 405, origin);

  // Webhook Stripe
  const sig = req.headers.get("stripe-signature");
  if (sig) {
    const body = await req.text();
    if (!env("STRIPE_WEBHOOK_SECRET") || !(await validSignature(body, sig, env("STRIPE_WEBHOOK_SECRET")))) {
      return new Response("firma non valida", { status: 400 });
    }
    const ev = JSON.parse(body);
    if (ev.type === "checkout.session.completed" || ev.type === "checkout.session.async_payment_succeeded") {
      try { await grant(ev.data.object); } catch (e) { return new Response(String(e), { status: 500 }); }
    }
    return new Response("ok");
  }

  if (!origin || !ORIGINS.includes(origin)) return reply({ error: "origin" }, 403, origin);
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await admin.auth.getUser(token);
  const user = u?.user;
  if (!user) return reply({ error: "login" }, 401, origin);

  let body: { action?: string; session_id?: string; serial?: string; phone?: string; course?: string; lang?: string };
  try { body = await req.json(); } catch { return reply({ error: "json" }, 400, origin); }
  const course = courseOf(body.course);
  const C = COURSES[course];
  const valid = (r: { expires_at: string | null } | null, margin = 0) => !!r && (!r.expires_at || new Date(r.expires_at) > new Date(Date.now() + margin));

  // Noleggio Prof: l'Academy è inclusa. Seriale Noleggio Prof abbinato a questo telefono (come pair_device)
  // → accesso di 30 giorni, rinnovato da solo ogni volta che scade e il noleggio è ancora attivo.
  if (body.action === "prof") {
    const serial = String(body.serial || "").replace(/\s/g, "").toUpperCase();
    const phone = String(body.phone || "").slice(0, 80);
    if (!serial || phone.length < 8) return reply({ access: false }, 200, origin);
    const { data: d } = await admin.from("devices").select("tipo, pro").eq("serial", serial).maybeSingle();
    const prof = !!d && (d.pro === true || String(d.tipo || "").trim().toUpperCase() === "NOLEGGIO PROF");
    if (!prof) return reply({ access: false }, 200, origin);
    // anche i seriali di prova (DEMO…) devono essere abbinati al telefono: sono pubblici, non aprono l'Academy
    const { data: l } = await admin.from("phone_links").select("phone_id, blocked").eq("serial", serial).maybeSingle();
    if (!l || l.blocked || l.phone_id !== phone) return reply({ access: false }, 200, origin);
    // tutti i corsi: rinnova solo quelli senza un accesso valido per almeno un altro giorno (un acquisto non si tocca)
    const { data: rows } = await admin.from("academy_access").select("course, expires_at").eq("user_id", user.id);
    const keep = new Set((rows || []).filter((r) => valid(r, 864e5)).map((r) => r.course));
    const add = Object.keys(COURSES).filter((c) => !keep.has(c)).map((c) => ({
      user_id: user.id, course: c, email: user.email || "", source: "noleggio", note: "Noleggio Prof " + serial,
      expires_at: new Date(Date.now() + 30 * 864e5).toISOString(), granted_at: new Date().toISOString(),
      stripe_session: null, amount: null, currency: null,
    }));
    if (add.length) {
      const { error } = await admin.from("academy_access").upsert(add, { onConflict: "user_id,course" });
      if (error) return reply({ error: "db" }, 500, origin);
    }
    return reply({ access: true }, 200, origin);
  }

  if (!env("STRIPE_SECRET_KEY")) return reply({ error: "config" }, 503, origin);

  try {
    const { data: has } = await admin.from("academy_access").select("expires_at").eq("user_id", user.id).eq("course", course).maybeSingle();
    if (valid(has)) return reply({ access: true }, 200, origin);

    if (body.action === "checkout") {
      const p = C.price();
      const item: Record<string, string> = p
        ? { "line_items[0][price]": await priceId(p) }
        : { "line_items[0][price_data][currency]": "eur", "line_items[0][price_data][unit_amount]": String(C.amount),
            "line_items[0][price_data][product_data][name]": C.name };
      const s = await stripe("checkout/sessions", {
        mode: "payment",
        ...item,
        "line_items[0][quantity]": "1",
        customer_email: user.email || "",
        client_reference_id: user.id,
        "metadata[user_id]": user.id,
        "metadata[prodotto]": "academy",
        "metadata[corso]": course,
        "payment_intent_data[metadata][prodotto]": "academy",
        "payment_intent_data[metadata][corso]": course,
        "invoice_creation[enabled]": "true",
        allow_promotion_codes: "true",
        locale: body.lang === "en" ? "en" : "it", // pagina Stripe nella lingua dell'Academy
        success_url: C.site + "?pagamento=ok&session_id={CHECKOUT_SESSION_ID}",
        cancel_url: C.site + "?pagamento=annullato",
      });
      await admin.from("academy_checkouts").insert({ session_id: s.id, user_id: user.id, course });
      return reply({ url: s.url }, 200, origin);
    }

    if (body.action === "confirm") {
      // la sessione indicata (se è dell'utente) e le ultime sessioni aperte dall'utente
      const ids = new Set<string>();
      const { data: open } = await admin.from("academy_checkouts").select("session_id")
        .eq("user_id", user.id).eq("course", course).eq("status", "aperta").order("created_at", { ascending: false }).limit(5);
      (open || []).forEach((r) => ids.add(r.session_id));
      if (body.session_id && /^cs_[A-Za-z0-9_]+$/.test(body.session_id)) ids.add(body.session_id);
      for (const id of ids) {
        // una sessione che Stripe non trova (es. creata in modalità test prima del passaggio al live) si salta
        let s;
        try { s = await stripe("checkout/sessions/" + id); } catch { continue; }
        if (s.client_reference_id === user.id && courseOf(s.metadata?.corso) === course && (await grant(s))) return reply({ access: true }, 200, origin);
      }
      return reply({ access: false }, 200, origin);
    }
    return reply({ error: "action" }, 400, origin);
  } catch (e) {
    console.error(e);
    return reply({ error: "stripe", message: String((e as Error).message || e) }, 502, origin);
  }
});
