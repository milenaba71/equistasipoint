// Sito Equistasi: pagamento del carrello (acquisto e noleggio) con Stripe Checkout.
// Segreti (Edge Functions → Secrets, oppure Vault come per l'Academy):
//   STRIPE_SECRET_KEY            chiave segreta Stripe (la stessa dell'Academy)
//   STRIPE_WEBHOOK_SECRET_SITO   segreto (whsec_…) del webhook Stripe che punta a questa funzione, con gli eventi
//                                checkout.session.completed, checkout.session.async_payment_succeeded,
//                                checkout.session.async_payment_failed, checkout.session.expired, customer.subscription.deleted
//   SITO_ORIGINS                 (facoltativo) altri domini del sito, separati da virgola, es. https://www.equistasi.com
// Azioni (POST JSON, nessun login: il cliente compra come ospite):
//   {action:"checkout", items:[{id, v, qty}], back}  → {url}  pagina di pagamento Stripe
//   {action:"status", session_id}                     → {paid, tipo, totale}  per la pagina «grazie»
// I prezzi NON arrivano dal browser: si ricalcolano da catalogo.ts (generato da sito/js/catalogo.js con tools/sito/build.py).
// Acquisto → Checkout in modalità payment. Noleggio → modalità subscription: un abbonamento che si rinnova ogni N giorni
// (N = durata scelta) finché l'ufficio non lo chiude al rientro dei dispositivi; gli altri prodotti si pagano una volta sola.
// Ogni sessione crea una riga in public.orders, aggiornata dal webhook: l'ufficio la vede in /admin/ → Ordini.
// Deploy con verify_jwt = false.
import { createClient } from "npm:@supabase/supabase-js@2";
import { CATALOGO, SPEDIZIONE } from "./catalogo.ts";

const STRIPE = "https://api.stripe.com/v1/";
const ORIGINS = ["https://app.equistasi.com", "http://localhost:8765", "http://localhost:8000"];
const VAULT_KEYS = ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET_SITO"];
let VK: Record<string, string> = {};
let VKat = 0;
const env = (k: string) => (VAULT_KEYS.includes(k) && VK[k] ? VK[k] : Deno.env.get(k) || "");
const admin = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", { auth: { persistSession: false } });
async function loadKeys() {
  if (Date.now() - VKat < 30000) return;
  const { data, error } = await admin.rpc("academy_keys_get");
  if (error) { console.error(error); return; }
  VK = Object.fromEntries((data || []).map((r: { name: string; value: string }) => [r.name, r.value]));
  VKat = Date.now();
}
const origins = () => ORIGINS.concat((Deno.env.get("SITO_ORIGINS") || "").split(",").map((s) => s.trim()).filter(Boolean));

function cors(origin: string | null) {
  const o = origins();
  return {
    "Access-Control-Allow-Origin": origin && o.includes(origin) ? origin : o[0],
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

type Riga = { id: string; v: string; qty: number; nome: string; variante: string; prezzo: number; titolo: string; noleggio: boolean; spedire: boolean; giorni?: number };

// Carrello del browser → righe con prezzi del catalogo del server. Errore leggibile se qualcosa non torna.
export function righe(items: unknown): Riga[] {
  if (!Array.isArray(items) || !items.length || items.length > 30) throw new Error("carrello");
  const out: Riga[] = [];
  for (const it of items as { id?: unknown; v?: unknown; qty?: unknown }[]) {
    const p = Object.hasOwn(CATALOGO, String(it?.id)) ? CATALOGO[String(it?.id)] : undefined;
    const v = p && Object.hasOwn(p.varianti, String(it?.v)) ? p.varianti[String(it?.v)] : undefined;
    const qty = Number(it?.qty);
    if (!p || !v || !Number.isInteger(qty) || qty < 1 || qty > 20) throw new Error("prodotto");
    const giorni = p.noleggio ? Number(String(it.v)) : undefined;
    if (p.noleggio && !(giorni! >= 1 && giorni! <= 365)) throw new Error("prodotto");
    const r = out.find((x) => x.id === p.id && x.v === String(it.v));
    if (r) r.qty = Math.min(20, r.qty + qty);
    else out.push({ id: p.id, v: String(it.v), qty, nome: p.nome, variante: v.label, prezzo: v.cents, titolo: v.titolo, noleggio: !!p.noleggio, spedire: p.spedire !== false, giorni });
  }
  if (new Set(out.filter((r) => r.noleggio).map((r) => r.v)).size > 1) throw new Error("un_noleggio");
  return out;
}

// Parametri della sessione Stripe Checkout
export function sessione(rs: Riga[], back: string, orderId: string): Record<string, string> {
  const rent = rs.find((r) => r.noleggio);
  const ship = rs.some((r) => r.spedire);
  const P: Record<string, string> = {
    mode: rent ? "subscription" : "payment",
    locale: "it",
    success_url: back + "grazie.html?session_id={CHECKOUT_SESSION_ID}",
    cancel_url: back + "carrello.html?pagamento=annullato",
    client_reference_id: orderId,
    "metadata[origine]": "sito",
    "metadata[ordine]": orderId,
    billing_address_collection: "required",
    "phone_number_collection[enabled]": "true",
    "tax_id_collection[enabled]": "true",
    allow_promotion_codes: "true",
    "custom_fields[0][key]": "codice_fiscale",
    "custom_fields[0][label][type]": "custom",
    "custom_fields[0][label][custom]": "Codice fiscale (per la fattura)",
    "custom_fields[0][type]": "text",
    "custom_fields[0][optional]": "true",
    "custom_fields[0][text][maximum_length]": "16",
  };
  if (ship) P["shipping_address_collection[allowed_countries][0]"] = "IT";
  let i = 0;
  for (const r of rs) {
    const k = `line_items[${i++}]`;
    P[k + "[quantity]"] = String(r.qty);
    P[k + "[price_data][currency]"] = "eur";
    P[k + "[price_data][unit_amount]"] = String(r.prezzo);
    P[k + "[price_data][product_data][name]"] = r.titolo;
    P[k + "[price_data][product_data][metadata][id]"] = r.id;
    P[k + "[price_data][product_data][metadata][variante]"] = r.v;
    if (r.noleggio) {
      P[k + "[price_data][recurring][interval]"] = "day";
      P[k + "[price_data][recurring][interval_count]"] = String(r.giorni);
    }
  }
  if (ship && SPEDIZIONE.cents > 0) {
    // con il noleggio (subscription) Stripe non accetta shipping_options: la spedizione è una riga una tantum
    const k = `line_items[${i++}]`;
    P[k + "[quantity]"] = "1";
    P[k + "[price_data][currency]"] = "eur";
    P[k + "[price_data][unit_amount]"] = String(SPEDIZIONE.cents);
    P[k + "[price_data][product_data][name]"] = SPEDIZIONE.label;
  }
  if (rent) {
    P["subscription_data[metadata][origine]"] = "sito";
    P["subscription_data[metadata][ordine]"] = orderId;
    P["subscription_data[description]"] = `Noleggio Equistasi · rinnovo ogni ${rent.giorni} giorni`;
    P["custom_text[submit][message]"] =
      `Il noleggio si rinnova automaticamente ogni ${rent.giorni} giorni allo stesso prezzo finché non restituisci i dispositivi: ` +
      "per chiuderlo contatta Equistasi prima della data di rinnovo (+39 02 95138354 · info@equistasi.com).";
  } else {
    P["invoice_creation[enabled]"] = "true";
    P["customer_creation"] = "always";
    P["payment_intent_data[metadata][origine]"] = "sito";
    P["payment_intent_data[metadata][ordine]"] = orderId;
  }
  return P;
}

// Sessione Stripe → aggiornamento della riga ordine
// deno-lint-ignore no-explicit-any
async function aggiorna(s: any, stato?: string) {
  const id = s.client_reference_id || s.metadata?.ordine;
  if (!id || s.metadata?.origine !== "sito") return;
  const cd = s.customer_details || {};
  const sh = s.collected_information?.shipping_details || s.shipping_details || null;
  const cf = (s.custom_fields || []).find((f: { key: string }) => f.key === "codice_fiscale")?.text?.value || null;
  const paid = s.payment_status === "paid" || s.payment_status === "no_payment_required";
  const { error } = await admin.from("orders").update({
    status: stato || (paid ? "pagato" : "in_attesa"),
    paid_at: paid ? new Date().toISOString() : null,
    email: cd.email || null, name: cd.name || null, phone: cd.phone || null,
    billing: cd.address || null, shipping: sh, tax_ids: cd.tax_ids || null, codice_fiscale: cf,
    amount_total: s.amount_total, currency: s.currency,
    stripe_customer: typeof s.customer === "string" ? s.customer : s.customer?.id || null,
    stripe_subscription: typeof s.subscription === "string" ? s.subscription : s.subscription?.id || null,
    stripe_payment_intent: typeof s.payment_intent === "string" ? s.payment_intent : null,
    rent_status: s.mode === "subscription" ? "attivo" : null,
  }).eq("id", id).eq("stripe_session", s.id);
  if (error) throw new Error(error.message);
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(origin) });
  if (req.method !== "POST") return reply({ error: "method" }, 405, origin);
  await loadKeys();

  // Webhook Stripe
  const sig = req.headers.get("stripe-signature");
  if (sig) {
    const body = await req.text();
    const secret = env("STRIPE_WEBHOOK_SECRET_SITO");
    if (!secret || !(await validSignature(body, sig, secret))) return new Response("firma non valida", { status: 400 });
    const ev = JSON.parse(body);
    const o = ev.data?.object || {};
    try {
      if (ev.type === "checkout.session.completed" || ev.type === "checkout.session.async_payment_succeeded") await aggiorna(o);
      else if (ev.type === "checkout.session.async_payment_failed") await aggiorna(o, "fallito");
      else if (ev.type === "checkout.session.expired") {
        await admin.from("orders").update({ status: "abbandonato" }).eq("stripe_session", o.id).eq("status", "aperto");
      } else if (ev.type === "customer.subscription.deleted" && o.metadata?.origine === "sito") {
        await admin.from("orders").update({ rent_status: "chiuso" }).eq("stripe_subscription", o.id);
      }
    } catch (e) { console.error(e); return new Response(String(e), { status: 500 }); }
    return new Response("ok");
  }

  if (!origin || !origins().includes(origin)) return reply({ error: "origin" }, 403, origin);
  let body: { action?: string; items?: unknown; back?: string; session_id?: string };
  try { body = await req.json(); } catch { return reply({ error: "json" }, 400, origin); }
  if (!env("STRIPE_SECRET_KEY")) return reply({ error: "config" }, 503, origin);

  try {
    if (body.action === "checkout") {
      let rs: Riga[];
      try { rs = righe(body.items); } catch (e) { return reply({ error: (e as Error).message }, 400, origin); }
      // pagina di ritorno: la cartella del sito da cui arriva il cliente, solo sui domini ammessi
      let back = origin + "/sito/";
      try {
        const u = new URL(String(body.back || ""));
        if (u.origin === origin) back = u.origin + u.pathname.replace(/[^/]*$/, "");
      } catch { /* resta il predefinito */ }
      const tipo = rs.some((r) => r.noleggio) ? (rs.every((r) => r.noleggio) ? "noleggio" : "noleggio+acquisto") : "acquisto";
      const { data: ord, error } = await admin.from("orders").insert({
        status: "aperto", tipo,
        items: rs.map(({ id, v, qty, nome, variante, prezzo }) => ({ id, v, qty, nome, variante, prezzo })),
      }).select("id").single();
      if (error) throw new Error(error.message);
      const s = await stripe("checkout/sessions", sessione(rs, back, ord.id));
      await admin.from("orders").update({ stripe_session: s.id }).eq("id", ord.id);
      return reply({ url: s.url }, 200, origin);
    }

    if (body.action === "status") {
      const id = String(body.session_id || "");
      if (!/^cs_[A-Za-z0-9_]+$/.test(id)) return reply({ error: "session" }, 400, origin);
      const s = await stripe("checkout/sessions/" + id);
      if (s.metadata?.origine !== "sito") return reply({ error: "session" }, 404, origin);
      // se il webhook non è ancora arrivato aggiorna subito l'ordine (idempotente)
      if (s.status === "complete") await aggiorna(s).catch((e) => console.error(e));
      const paid = s.payment_status === "paid" || s.payment_status === "no_payment_required";
      return reply({ paid, complete: s.status === "complete", noleggio: s.mode === "subscription", totale: s.amount_total, valuta: s.currency }, 200, origin);
    }
    return reply({ error: "action" }, 400, origin);
  } catch (e) {
    console.error(e);
    return reply({ error: "stripe" }, 502, origin);
  }
});
