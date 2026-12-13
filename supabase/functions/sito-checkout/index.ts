// Sito Equistasi: pagamento del carrello (acquisto e noleggio) con Stripe Checkout.
// Segreti (Edge Functions → Secrets, oppure Vault come per l'Academy):
//   STRIPE_SECRET_KEY            chiave segreta Stripe (la stessa dell'Academy)
//   STRIPE_WEBHOOK_SECRET_SITO   segreto (whsec_…) del webhook Stripe che punta a questa funzione, con gli eventi
//                                checkout.session.completed, checkout.session.async_payment_succeeded,
//                                checkout.session.async_payment_failed, checkout.session.expired, customer.subscription.deleted
//   SITO_ORIGINS                 (facoltativo) altri domini del sito, separati da virgola, es. https://www.equistasi.com
//   RESEND_API_KEY               chiave di Resend (resend.com) per l'email di ogni ordine pagato a ORDERS_EMAIL
//   ORDERS_EMAIL                 (facoltativo) destinatario degli ordini, predefinito info@equistasi.com
//   MAIL_FROM                    (facoltativo) mittente su un dominio verificato in Resend, es. "Equistasi <ordini@equistasi.com>":
//                                con questo il cliente riceve anche la copia dei consensi. Senza: onboarding@resend.dev, solo all'ufficio
// Contratti: il documento attivo (tabella contracts, caricato da /admin/) per «noleggio» o «vendita» e l'informativa «privacy».
// Il noleggio si paga solo se c'è un contratto di noleggio attivo. Ogni accettazione diventa una riga di public.consents con un
// ID digitale (EQ-AAAAMMGG-XXXXXX), l'impronta SHA-256 del PDF, il testo delle caselle, IP, browser e ora; poi i dati del cliente.
// Azioni (POST JSON, nessun login: il cliente compra come ospite):
//   {action:"checkout", items:[{id, v, qty}], back, promemoria, newsletter}  → {url}  (promemoria: casella facoltativa del carrello)  pagina di pagamento Stripe
//   {action:"status", session_id}                     → {paid, tipo, totale}  per la pagina «grazie»
//   {action:"terms", noleggio}                        → {contratto, privacy, caselle}  documenti da accettare e testo delle caselle
//   checkout con consenso: {..., consenso: {contratto_id, privacy_id, caselle: {contratto, clausole, privacy}}}
//   {action:"promemoria", order_id}  (login admin)  → {esito}  invia di nuovo l'email del carrello abbandonato
//   {action:"sconto", codice}                         → {codice, descrizione, percentuale | importo}  controlla un codice sconto
//   {action:"ricetta_upload", nome, tipo, size}       → {path, url}  link firmato per caricare la prescrizione (bucket privato)
//   checkout con {..., sconto, rif, ricetta: {path, nome}, ricetta_ok}: codice sconto, codice di riferimento, prescrizione
//   {action:"sconti_lista" | "sconto_crea" | "sconto_stato"}  (login admin)  codici sconto di Stripe gestiti da /admin/
// Carrelli abbandonati: la sessione Stripe scade dopo 2 ore; con l'evento checkout.session.expired l'ordine diventa
// «abbandonato» e, se il cliente ha spuntato nel carrello la casella del promemoria, parte un promemoria con il link per completare l'acquisto.
// I prezzi NON arrivano dal browser: si ricalcolano da catalogo.ts (generato da sito/js/catalogo.js con tools/sito/build.py).
// Acquisto → Checkout in modalità payment. Noleggio → modalità subscription: un abbonamento che si rinnova ogni N giorni
// (N = durata scelta) finché l'ufficio non lo chiude al rientro dei dispositivi; gli altri prodotti si pagano una volta sola.
// Ogni sessione crea una riga in public.orders, aggiornata dal webhook: l'ufficio la vede in /admin/ → Ordini.
// Deploy con verify_jwt = false.
import { createClient } from "npm:@supabase/supabase-js@2";
import { CATALOGO, SPEDIZIONE } from "./catalogo.ts";

const STRIPE = "https://api.stripe.com/v1/";
const ORIGINS = ["https://app.equistasi.com", "http://localhost:8765", "http://localhost:8000"];
const VAULT_KEYS = ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET_SITO", "RESEND_API_KEY"];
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

// Prezzi Stripe collegati ai prodotti del sito: usati solo se importo, valuta e tipo (una tantum o ricorrente) coincidono
async function prezziStripe(rs: Riga[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const { data } = await admin.from("sito_stripe_prices").select("prodotto, variante, price_id");
  for (const r of rs) {
    const m = (data || []).find((x: { prodotto: string; variante: string }) => x.prodotto === r.id && x.variante === r.v);
    if (!m) continue;
    try {
      const p = await stripe("prices/" + encodeURIComponent(m.price_id));
      if (p.active && p.currency === "eur" && p.unit_amount === r.prezzo && !!p.recurring === r.noleggio) out[r.id + "|" + r.v] = p.id;
      else console.warn("prezzo Stripe non coerente, uso il prezzo del sito", m.price_id);
    } catch (e) { console.warn("prezzo Stripe non leggibile", m.price_id, String(e)); }
  }
  return out;
}

// Elenco per /admin/: prodotti del sito, prezzi attivi su Stripe e collegamenti salvati
async function catalogoStripe() {
  const prezzi: unknown[] = [];
  let after = "";
  for (let n = 0; n < 10; n++) {
    const d = await stripe("prices?active=true&limit=100&expand[]=data.product" + (after ? "&starting_after=" + after : ""));
    for (const p of d.data) {
      if (p.product && typeof p.product === "object" && p.product.active === false) continue;
      prezzi.push({ id: p.id, prodotto: p.product?.name || "", importo: p.unit_amount, valuta: p.currency, nickname: p.nickname || "",
        ricorrente: p.recurring ? { ogni: p.recurring.interval_count, unita: p.recurring.interval } : null, lookup_key: p.lookup_key || "" });
    }
    if (!d.has_more || !d.data.length) break;
    after = d.data[d.data.length - 1].id;
  }
  const sito = Object.values(CATALOGO).flatMap((p) => Object.entries(p.varianti).map(([v, x]) => ({ prodotto: p.id, variante: v, titolo: x.titolo, importo: x.cents, noleggio: p.noleggio })));
  const { data: map } = await admin.from("sito_stripe_prices").select("prodotto, variante, price_id");
  return { sito, prezzi, collegati: map || [] };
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

export function speseSpedizione(rs: Riga[]): { label: string; cents: number }[] {
  const tipi = [...new Set(rs.filter((r) => r.spedire).map((r) => CATALOGO[r.id]?.sped || "standard"))];
  return tipi.map((t) => SPEDIZIONE[t] || SPEDIZIONE.standard).filter((t) => t && t.cents > 0);
}

// Parametri della sessione Stripe Checkout
export function sessione(rs: Riga[], back: string, orderId: string, consenso = "", prezzi: Record<string, string> = {}, promo = ""): Record<string, string> {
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
    ...(consenso ? { "metadata[consenso]": consenso } : {}),
    billing_address_collection: "required",
    "phone_number_collection[enabled]": "true",
    "tax_id_collection[enabled]": "true",
    // con un codice già inserito nel carrello si applica quello; altrimenti il cliente può inserirlo nella pagina di Stripe
    ...(promo ? { "discounts[0][promotion_code]": promo } : { allow_promotion_codes: "true" }),
    "custom_fields[0][key]": "codice_fiscale",
    "custom_fields[0][label][type]": "custom",
    "custom_fields[0][label][custom]": "Codice fiscale (per la fattura)",
    "custom_fields[0][type]": "text",
    "custom_fields[0][optional]": "false",
    "custom_fields[0][text][minimum_length]": "11",
    "custom_fields[0][text][maximum_length]": "16",
    "custom_fields[1][key]": "sdi_pec",
    "custom_fields[1][label][type]": "custom",
    "custom_fields[1][label][custom]": "Solo aziende: codice SDI o PEC per la fattura elettronica",
    "custom_fields[1][type]": "text",
    "custom_fields[1][optional]": "true",
    "custom_fields[1][text][maximum_length]": "80",
    // carrello abbandonato: dopo 2 ore la sessione scade e Stripe crea un link per riprendere il pagamento (valido 30 giorni)
    expires_at: String(Math.floor(Date.now() / 1000) + 2 * 3600),
    "after_expiration[recovery][enabled]": "true",
    "after_expiration[recovery][allow_promotion_codes]": "true",
  };
  if (ship) P["shipping_address_collection[allowed_countries][0]"] = "IT";
  let i = 0;
  for (const r of rs) {
    const k = `line_items[${i++}]`;
    P[k + "[quantity]"] = String(r.qty);
    // prezzo già creato su Stripe (collegato in /admin/ → Prezzi Stripe e controllato prima del pagamento)
    const pid = prezzi[r.id + "|" + r.v];
    if (pid) { P[k + "[price]"] = pid; continue; }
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
  // Spese di spedizione: una riga una tantum per ogni tipo di spedizione presente nell'ordine
  // (con il noleggio, cioè subscription, Stripe non accetta shipping_options)
  for (const t of speseSpedizione(rs)) {
    const k = `line_items[${i++}]`;
    P[k + "[quantity]"] = "1";
    P[k + "[price_data][currency]"] = "eur";
    P[k + "[price_data][unit_amount]"] = String(t.cents);
    P[k + "[price_data][product_data][name]"] = t.label;
  }
  if (rent) {
    P["subscription_data[metadata][origine]"] = "sito";
    P["subscription_data[metadata][ordine]"] = orderId;
    if (consenso) P["subscription_data[metadata][consenso]"] = consenso;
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

// ───────── Contratti e consensi ─────────
type Doc = { id: string; kind: string; title: string; version: string; file_url: string; sha256: string; clausole: string };
async function documenti(noleggio: boolean): Promise<{ contratto: Doc | null; privacy: Doc | null }> {
  const { data, error } = await admin.from("contracts").select("id, kind, title, version, file_url, sha256, clausole").eq("active", true);
  if (error) throw new Error(error.message);
  const by = (k: string) => (data || []).find((d: Doc) => d.kind === k) || null;
  return { contratto: by(noleggio ? "noleggio" : "vendita"), privacy: by("privacy") };
}
// Testo delle caselle: lo stesso che vede il cliente e che si salva nel consenso
export function caselle(c: Doc | null, p: Doc | null, noleggio: boolean) {
  const out: { key: string; text: string }[] = [];
  if (c) {
    out.push({ key: "contratto", text: `Ho letto e accetto le ${noleggio ? "condizioni del contratto di noleggio" : "condizioni di vendita"} «${c.title}» (versione ${c.version})${noleggio ? ", compreso il rinnovo automatico alla fine di ogni periodo finché non restituisco i dispositivi" : ""}.` });
    if (c.clausole.trim()) out.push({ key: "clausole", text: `Ai sensi degli artt. 1341 e 1342 del Codice civile approvo specificamente le seguenti clausole: ${c.clausole.trim()}` });
  }
  if (p) out.push({ key: "privacy", text: `Ho letto l’informativa sul trattamento dei dati personali «${p.title}» (versione ${p.version}) e acconsento al trattamento dei miei dati per la gestione dell’ordine${noleggio ? " e del noleggio" : ""}.` });
  return out;
}
const ALFA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function codice() {
  const r = crypto.getRandomValues(new Uint8Array(6));
  return "EQ-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + Array.from(r, (b) => ALFA[b % 32]).join("");
}

// ───────── Email dell'ordine (Resend) ─────────
const eur = (c: number | null) => (c == null ? "" : (c / 100).toLocaleString("it-IT", { style: "currency", currency: "EUR" }));
const h = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
// deno-lint-ignore no-explicit-any
const indirizzo = (a: any) => { a = a?.address || a; return a ? [a.line1, a.line2, [a.postal_code, a.city, a.state && "(" + a.state + ")"].filter(Boolean).join(" "), a.country].filter(Boolean).join(", ") : ""; };
async function mail(to: string, subject: string, html: string, from: string) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + env("RESEND_API_KEY"), "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject, html }),
  });
  if (!r.ok) throw new Error("email " + r.status + " " + (await r.text()).slice(0, 200));
}
// deno-lint-ignore no-explicit-any
export function emailOrdine(o: any, c: any) {
  const righe = (o.items || []).map((i: { qty: number; nome: string; variante: string; prezzo: number }) =>
    `<tr><td>${i.qty}×</td><td>${h(i.nome)}<br><small>${h(i.variante)}</small></td><td align="right">${eur(i.prezzo * i.qty)}</td></tr>`).join("");
  const tax = (o.tax_ids || []).map((t: { value: string }) => t.value).join(", ");
  const dash = o.stripe_payment_intent ? "payments/" + o.stripe_payment_intent : o.stripe_subscription ? "subscriptions/" + o.stripe_subscription : "";
  return `<div style="font-family:Arial,sans-serif;color:#29235C;max-width:640px">
<h2 style="margin:0 0 4px">Nuovo ordine dal sito · ${eur(o.amount_total)}</h2>
<p style="margin:0 0 16px;color:#555">${h(o.tipo)}${o.stripe_subscription ? " · noleggio con rinnovo automatico" : ""}</p>
<table cellpadding="6" style="border-collapse:collapse;width:100%;border-top:1px solid #ddd">${righe}
<tr><td></td><td><b>Totale pagato</b></td><td align="right"><b>${eur(o.amount_total)}</b></td></tr></table>
<h3>Cliente</h3><p>${h(o.name)}<br>${h(o.email)} · ${h(o.phone)}</p>
<h3>Spedizione</h3><p>${h(o.shipping?.name || "")}<br>${h(indirizzo(o.shipping))}</p>
<h3>Dati per la fattura</h3><p>${o.company ? "<b>" + h(o.company) + "</b><br>" : ""}${h(o.name)}<br>${h(indirizzo(o.billing))}${o.codice_fiscale ? "<br>Codice fiscale: " + h(o.codice_fiscale) : ""}${tax ? "<br>P. IVA: " + h(tax) : ""}${o.sdi_pec ? "<br>SDI / PEC: " + h(o.sdi_pec) : ""}</p>
${o.ref_code || o.discount_code || o.prescription_path ? `<h3>Altro</h3><p>${o.ref_code ? "Codice di riferimento: <b>" + h(o.ref_code) + "</b><br>" : ""}${o.discount_code ? "Codice sconto: <b>" + h(o.discount_code) + "</b><br>" : ""}${o.prescription_path ? "Prescrizione caricata: aprila dall’admin (Ordini)" : ""}</p>` : ""}
${c ? `<h3>Consensi</h3><p>ID digitale <b>${h(c.code)}</b> · accettato il ${new Date(c.accepted_at).toLocaleString("it-IT", { timeZone: "Europe/Rome" })}<br>
${c.contract_title ? `Contratto: <a href="${h(c.contract_url)}">${h(c.contract_title)}</a> v. ${h(c.contract_version)}<br>` : ""}
${c.privacy_version ? `Informativa privacy v. ${h(c.privacy_version)}<br>` : ""}IP ${h(c.ip)}</p>` : ""}
<p><a href="https://app.equistasi.com/admin/">Apri gli ordini in admin</a>${dash ? ` · <a href="https://dashboard.stripe.com/${dash}">Apri in Stripe</a>` : ""}</p></div>`;
}
// deno-lint-ignore no-explicit-any
export function emailCliente(o: any, c: any) {
  return `<div style="font-family:Arial,sans-serif;color:#29235C;max-width:640px">
<h2>Grazie per il tuo ordine Equistasi</h2>
<p>Abbiamo ricevuto il pagamento di ${eur(o.amount_total)}. Ti contatteremo per la spedizione.</p>
${c ? `<p>Copia dei consensi che hai dato (ID digitale <b>${h(c.code)}</b>, ${new Date(c.accepted_at).toLocaleString("it-IT", { timeZone: "Europe/Rome" })}):</p>
<ul>${(c.declarations || []).map((d: { text: string }) => `<li>${h(d.text)}</li>`).join("")}</ul>
${c.contract_url ? `<p>Contratto: <a href="${h(c.contract_url)}">${h(c.contract_title)} (v. ${h(c.contract_version)})</a><br>` : "<p>"}${c.privacy_url ? `Informativa privacy: <a href="${h(c.privacy_url)}">v. ${h(c.privacy_version)}</a>` : ""}</p>` : ""}
${o.stripe_subscription ? "<p>Il noleggio si rinnova automaticamente alla fine di ogni periodo finché non restituisci i dispositivi: per chiuderlo contattaci prima della data di rinnovo.</p>" : ""}
<p>Equistasi · +39 02 95138354 · info@equistasi.com</p></div>`;
}
async function inviaEmail(orderId: string) {
  if (!env("RESEND_API_KEY")) return;
  // una sola volta per ordine, anche se webhook e pagina «grazie» arrivano insieme
  const { data: o } = await admin.from("orders").update({ email_sent_at: new Date().toISOString() })
    .eq("id", orderId).eq("status", "pagato").is("email_sent_at", null).select("*").maybeSingle();
  if (!o) return;
  const { data: c } = o.consent_code ? await admin.from("consents").select("*").eq("code", o.consent_code).maybeSingle() : { data: null };
  const from = env("MAIL_FROM") || "Sito Equistasi <onboarding@resend.dev>";
  try {
    await mail(env("ORDERS_EMAIL") || "info@equistasi.com", `Ordine sito ${eur(o.amount_total)} · ${o.name || o.email || ""}${c ? " · " + c.code : ""}`, emailOrdine(o, c), from);
  } catch (e) {
    await admin.from("orders").update({ email_sent_at: null }).eq("id", orderId); // riprova al prossimo evento
    throw e;
  }
  if (env("MAIL_FROM") && o.email) await mail(o.email, "Il tuo ordine Equistasi", emailCliente(o, c), from).catch((e) => console.error(e));
}

// ───────── Carrelli abbandonati ─────────
// Sessione scaduta senza pagamento: si salvano email, link per riprendere il pagamento e consenso; poi il promemoria.
// deno-lint-ignore no-explicit-any
async function abbandonato(s: any) {
  const cd = s.customer_details || {};
  const { data: o } = await admin.from("orders").update({
    status: "abbandonato",
    email: cd.email || null, name: cd.name || null, phone: cd.phone || null,
    recovery_url: s.after_expiration?.recovery?.url || null,
  }).eq("stripe_session", s.id).eq("status", "aperto").select("id").maybeSingle();
  await admin.from("consents").update({ status: "non_concluso" }).eq("stripe_session", s.id).eq("status", "in_attesa");
  if (o?.id) await promemoria(o.id, false).catch((e) => console.error(e));
}
export function emailPromemoria(o: { items?: { qty: number; nome: string; variante: string; prezzo: number }[]; recovery_url: string; name?: string }) {
  const righe = (o.items || []).map((i) => `<li>${i.qty}× ${h(i.nome)}${i.variante && i.variante !== i.nome ? " · " + h(i.variante) : ""} — ${eur(i.prezzo * i.qty)}</li>`).join("");
  return `<div style="font-family:Arial,sans-serif;color:#29235C;max-width:640px">
<h2>${o.name ? h(String(o.name).split(" ")[0]) + ", h" : "H"}ai lasciato qualcosa nel carrello</h2>
<p>Il tuo ordine Equistasi non è stato completato. Puoi riprenderlo da dove eri rimasto:</p>
<ul>${righe}</ul>
<p><a href="${h(o.recovery_url)}" style="display:inline-block;background:#EDC16C;color:#29235C;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">Completa l’acquisto</a></p>
<p style="color:#555">Hai domande sul noleggio o su quale dispositivo scegliere? Rispondi a questa email o chiamaci al +39 02 95138354.</p>
<p style="color:#888;font-size:12px">Ricevi questa email perché nel carrello hai chiesto di ricevere un promemoria se non completavi l’acquisto. Il link resta valido 30 giorni.</p></div>`;
}
// Invia il promemoria: solo con email, link valido, consenso del cliente e un mittente verificato (MAIL_FROM)
async function promemoria(id: string, manuale: boolean): Promise<string> {
  const { data: o } = await admin.from("orders").select("*").eq("id", id).maybeSingle();
  if (!o) return "ordine";
  if (o.status !== "abbandonato") return "non_abbandonato";
  if (!o.email || !o.recovery_url) return "senza_email";
  if (!o.promo_consent) return "senza_consenso";
  if (!env("RESEND_API_KEY") || !env("MAIL_FROM")) return "email_non_configurata";
  if (o.recovery_sent_at && (!manuale || Date.now() - Date.parse(o.recovery_sent_at) < 24 * 3600 * 1000)) return "gia_inviato";
  try {
    await mail(o.email, "Hai lasciato qualcosa nel carrello Equistasi", emailPromemoria(o), env("MAIL_FROM"));
    await admin.from("orders").update({ recovery_sent_at: new Date().toISOString(), recovery_error: null }).eq("id", id);
    return "inviato";
  } catch (e) {
    await admin.from("orders").update({ recovery_error: String(e).slice(0, 300) }).eq("id", id);
    return "errore";
  }
}
// ───────── Codici sconto (promotion code di Stripe) ─────────
// deno-lint-ignore no-explicit-any
const couponDi = (p: any) => (p.coupon && typeof p.coupon === "object" ? p.coupon : p.promotion?.coupon && typeof p.promotion.coupon === "object" ? p.promotion.coupon : null);
// deno-lint-ignore no-explicit-any
function descriviSconto(c: any) {
  if (!c) return "";
  const v = c.percent_off ? `${String(c.percent_off).replace(".", ",")}%` : c.amount_off ? eur(c.amount_off) : "";
  return v ? `Sconto ${v}` : "Sconto";
}
const CODICE_OK = /^[A-Za-z0-9_-]{3,40}$/;
// codice attivo su Stripe, ancora utilizzabile adesso; null se non esiste o è scaduto
async function cercaCodice(codice: string) {
  if (!CODICE_OK.test(codice)) return null;
  const d = await stripe("promotion_codes?active=true&limit=1&code=" + encodeURIComponent(codice) + "&expand[]=data.coupon&expand[]=data.promotion.coupon")
    .catch(() => stripe("promotion_codes?active=true&limit=1&code=" + encodeURIComponent(codice) + "&expand[]=data.coupon"));
  const p = d?.data?.[0];
  const c = p && couponDi(p);
  if (!p || !c || c.valid === false) return null;
  if (p.expires_at && p.expires_at * 1000 < Date.now()) return null;
  if (p.max_redemptions && p.times_redeemed >= p.max_redemptions) return null;
  return { id: p.id as string, codice: p.code as string, coupon: c, minimo: p.restrictions?.minimum_amount || 0 };
}
async function scontiLista() {
  const out: unknown[] = [];
  let after = "";
  for (let n = 0; n < 5; n++) {
    const d = await stripe("promotion_codes?limit=100&expand[]=data.coupon" + (after ? "&starting_after=" + after : ""))
      .catch(() => stripe("promotion_codes?limit=100&expand[]=data.promotion.coupon" + (after ? "&starting_after=" + after : "")));
    for (const p of d.data) {
      const c = couponDi(p) || {};
      out.push({ id: p.id, codice: p.code, attivo: p.active, usi: p.times_redeemed, max: p.max_redemptions, scade: p.expires_at,
        primo: !!p.restrictions?.first_time_transaction, minimo: p.restrictions?.minimum_amount || 0,
        percentuale: c.percent_off || null, importo: c.amount_off || null, durata: c.duration || "", referente: p.metadata?.referente || "",
        creato: p.created, descrizione: descriviSconto(c) });
    }
    if (!d.has_more || !d.data.length) break;
    after = d.data[d.data.length - 1].id;
  }
  return { codici: out };
}
// deno-lint-ignore no-explicit-any
async function scontoCrea(b: any) {
  const codice = String(b.codice || "").trim().toUpperCase();
  if (!CODICE_OK.test(codice)) return { error: "codice" };
  const perc = Number(b.percentuale), imp = Math.round(Number(b.importo) * 100);
  const C: Record<string, string> = { duration: "once", name: codice.slice(0, 40), "metadata[origine]": "sito" };
  if (perc > 0 && perc <= 100) C.percent_off = String(perc);
  else if (imp > 0) { C.amount_off = String(imp); C.currency = "eur"; }
  else return { error: "valore" };
  const coupon = await stripe("coupons", C);
  const P: Record<string, string> = { code: codice, "metadata[origine]": "sito" };
  if (b.referente) P["metadata[referente]"] = String(b.referente).slice(0, 100);
  if (Number(b.max) > 0) P.max_redemptions = String(Math.floor(Number(b.max)));
  if (b.scade) { const t = Date.parse(String(b.scade) + "T23:59:59+01:00"); if (t > Date.now()) P.expires_at = String(Math.floor(t / 1000)); }
  if (b.primo) P["restrictions[first_time_transaction]"] = "true";
  if (Number(b.minimo) > 0) { P["restrictions[minimum_amount]"] = String(Math.round(Number(b.minimo) * 100)); P["restrictions[minimum_amount_currency]"] = "eur"; }
  try {
    await stripe("promotion_codes", { ...P, coupon: coupon.id });
  } catch (e) {
    // versioni recenti dell'API di Stripe: il coupon si indica come promotion[coupon]
    if (!/coupon|promotion/i.test(String(e))) throw e;
    await stripe("promotion_codes", { ...P, "promotion[type]": "coupon", "promotion[coupon]": coupon.id });
  }
  return { ok: true };
}

// ───────── Prescrizione (bucket privato «prescrizioni») ─────────
const RICETTA_TIPI: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/heic": "heic", "image/heif": "heif", "image/webp": "webp" };
const RICETTA_PATH = /^caricate\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]{36}\.(pdf|jpg|png|heic|heif|webp)$/;
async function ricettaEsiste(path: string) {
  if (!RICETTA_PATH.test(path)) return false;
  const i = path.lastIndexOf("/");
  const { data } = await admin.storage.from("prescrizioni").list(path.slice(0, i), { search: path.slice(i + 1), limit: 1 });
  return !!data?.some((f) => f.name === path.slice(i + 1));
}

async function editore(req: Request) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await admin.auth.getUser(token);
  const email = (u?.user?.email || "").toLowerCase();
  if (!email) return "login";
  const { data: ed } = await admin.from("news_editors").select("email").ilike("email", email).maybeSingle();
  return ed || email === "info@equistasi.com" ? "" : "non autorizzato";
}

// Sessione Stripe → aggiornamento della riga ordine (e del consenso)
// deno-lint-ignore no-explicit-any
async function aggiorna(s: any, stato?: string) {
  // un pagamento ripreso dal link del promemoria è una nuova sessione: si ritrova l'ordine da quella scaduta
  const sess = s.recovered_from ? [s.id, s.recovered_from] : [s.id];
  let id = s.metadata?.origine === "sito" ? (s.client_reference_id || s.metadata?.ordine) : "";
  if (!id && s.recovered_from) {
    const { data: o } = await admin.from("orders").select("id").eq("stripe_session", s.recovered_from).maybeSingle();
    id = o?.id || "";
  }
  if (!id) return;
  const cd = s.customer_details || {};
  const sh = s.collected_information?.shipping_details || s.shipping_details || null;
  const campo = (k: string) => (s.custom_fields || []).find((f: { key: string }) => f.key === k)?.text?.value || null;
  const cf = campo("codice_fiscale") ? String(campo("codice_fiscale")).toUpperCase().replace(/\s+/g, "") : null;
  const paid = s.payment_status === "paid" || s.payment_status === "no_payment_required";
  const st = stato || (paid ? "pagato" : "in_attesa");
  const { error } = await admin.from("orders").update({
    status: st,
    paid_at: paid ? new Date((s.created || Date.now() / 1000) * 1000).toISOString() : null,
    email: cd.email || null, name: cd.name || null, phone: cd.phone || null,
    billing: cd.address || null, shipping: sh, tax_ids: cd.tax_ids || null, codice_fiscale: cf,
    amount_total: s.amount_total, currency: s.currency,
    stripe_customer: typeof s.customer === "string" ? s.customer : s.customer?.id || null,
    stripe_subscription: typeof s.subscription === "string" ? s.subscription : s.subscription?.id || null,
    stripe_payment_intent: typeof s.payment_intent === "string" ? s.payment_intent : null,
    rent_status: s.mode === "subscription" ? "attivo" : null,
    company: cd.business_name || (cd.tax_ids?.length ? cd.name : null) || null,
    sdi_pec: campo("sdi_pec"),
    stripe_session: s.id,
  }).eq("id", id).in("stripe_session", sess);
  if (error) throw new Error(error.message);
  if (s.metadata?.consenso) {
    await admin.from("consents").update({
      status: st === "pagato" || st === "in_attesa" ? "confermato" : "non_concluso", confirmed_at: new Date().toISOString(),
      name: cd.name || null, email: cd.email || null, phone: cd.phone || null, codice_fiscale: cf, address: cd.address || null,
      stripe_session: s.id,
    }).eq("code", s.metadata.consenso).in("stripe_session", sess);
  }
  if (st === "pagato") {
    await iscriviNewsletter(id).catch((e) => console.error("newsletter", e));
    await inviaEmail(id);
  }
}

// Casella facoltativa del carrello «Iscrivimi alla newsletter»: a pagamento avvenuto l'email entra tra gli iscritti
const CONSENSO_NL = "Acconsento a ricevere la newsletter di Equistasi (novità, eventi, offerte). Posso disiscrivermi in ogni momento con il link in fondo a ogni email.";
async function iscriviNewsletter(id: string) {
  const { data: o } = await admin.from("orders").select("email,name,newsletter,created_at").eq("id", id).maybeSingle();
  if (!o?.newsletter || !o.email) return;
  const email = String(o.email).trim().toLowerCase();
  const { data: c } = await admin.from("newsletter_contacts").select("id,status,source").eq("email", email).maybeSingle();
  if (c?.status === "iscritto") return;
  const row = { email, name: o.name || null, status: "iscritto", source: c?.source || "ordine", consent_text: CONSENSO_NL + " (casella del carrello, ordine " + id + ")",
    consent_at: o.created_at, unsubscribed_at: null, last_error: null };
  const { error } = c ? await admin.from("newsletter_contacts").update(row).eq("id", c.id) : await admin.from("newsletter_contacts").insert(row);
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
      else if (ev.type === "checkout.session.expired") await abbandonato(o);
      else if (ev.type === "customer.subscription.deleted" && o.metadata?.origine === "sito") {
        await admin.from("orders").update({ rent_status: "chiuso" }).eq("stripe_subscription", o.id);
      }
    } catch (e) { console.error(e); return new Response(String(e), { status: 500 }); }
    return new Response("ok");
  }

  if (!origin || !origins().includes(origin)) return reply({ error: "origin" }, 403, origin);
  let body: { action?: string; items?: unknown; back?: string; session_id?: string; noleggio?: boolean; order_id?: string; promemoria?: boolean; newsletter?: boolean;
    codice?: string; sconto?: string; rif?: string; ricetta?: { path?: string; nome?: string }; ricetta_ok?: boolean; nome?: string; tipo?: string; size?: number;
    consenso?: { contratto_id?: string; privacy_id?: string; caselle?: Record<string, boolean> } };
  try { body = await req.json(); } catch { return reply({ error: "json" }, 400, origin); }

  try {
    if (body.action === "terms") {
      const noleggio = !!body.noleggio;
      const d = await documenti(noleggio);
      const pub = (x: Doc | null) => (x ? { id: x.id, title: x.title, version: x.version, url: x.file_url } : null);
      return reply({ contratto: pub(d.contratto), privacy: pub(d.privacy), caselle: caselle(d.contratto, d.privacy, noleggio), noleggio_possibile: !!d.contratto || !noleggio }, 200, origin);
    }

    if (!env("STRIPE_SECRET_KEY")) return reply({ error: "config" }, 503, origin);

    if (["stripe_catalogo", "promemoria", "sconti_lista", "sconto_crea", "sconto_stato"].includes(String(body.action))) {
      const no = await editore(req);
      if (no) return reply({ error: no }, no === "login" ? 401 : 403, origin);
      if (body.action === "promemoria") return reply({ esito: await promemoria(String(body.order_id || ""), true) }, 200, origin);
      if (body.action === "sconti_lista") return reply(await scontiLista(), 200, origin);
      if (body.action === "sconto_crea") {
        try { return reply(await scontoCrea(body), 200, origin); } catch (e) { return reply({ error: (e as Error).message }, 400, origin); }
      }
      if (body.action === "sconto_stato") {
        // deno-lint-ignore no-explicit-any
        const b = body as any;
        if (!/^promo_[A-Za-z0-9]+$/.test(String(b.id || ""))) return reply({ error: "id" }, 400, origin);
        await stripe("promotion_codes/" + b.id, { active: b.attivo ? "true" : "false" });
        return reply({ ok: true }, 200, origin);
      }
      return reply(await catalogoStripe(), 200, origin);
    }

    if (body.action === "sconto") {
      const c = await cercaCodice(String(body.codice || "").trim());
      if (!c) return reply({ error: "sconto" }, 404, origin);
      return reply({ codice: c.codice, descrizione: descriviSconto(c.coupon), percentuale: c.coupon.percent_off || null, importo: c.coupon.amount_off || null, minimo: c.minimo }, 200, origin);
    }

    if (body.action === "ricetta_upload") {
      const ext = RICETTA_TIPI[String(body.tipo || "")];
      if (!ext) return reply({ error: "ricetta_tipo" }, 400, origin);
      if (!(Number(body.size) > 0 && Number(body.size) <= 10 * 1024 * 1024)) return reply({ error: "ricetta_size" }, 400, origin);
      const path = `caricate/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
      const { data, error } = await admin.storage.from("prescrizioni").createSignedUploadUrl(path);
      if (error || !data) throw new Error(error?.message || "upload");
      return reply({ path, url: data.signedUrl }, 200, origin);
    }

    if (body.action === "checkout") {
      let rs: Riga[];
      try { rs = righe(body.items); } catch (e) { return reply({ error: (e as Error).message }, 400, origin); }
      // pagina di ritorno: la cartella del sito da cui arriva il cliente, solo sui domini ammessi
      let back = origin + "/sito/";
      let page = "";
      try {
        const u = new URL(String(body.back || ""));
        if (u.origin === origin) { back = u.origin + u.pathname.replace(/[^/]*$/, ""); page = u.origin + u.pathname; }
      } catch { /* resta il predefinito */ }
      const noleggio = rs.some((r) => r.noleggio);
      const tipo = noleggio ? (rs.every((r) => r.noleggio) ? "noleggio" : "noleggio+acquisto") : "acquisto";

      // documenti da accettare: devono essere quelli attivi adesso e tutte le caselle spuntate
      const d = await documenti(noleggio);
      if (noleggio && !d.contratto) return reply({ error: "contratto_mancante" }, 409, origin);
      const box = caselle(d.contratto, d.privacy, noleggio);
      const cs = body.consenso || {};
      if (box.length) {
        if ((d.contratto && cs.contratto_id !== d.contratto.id) || (d.privacy && cs.privacy_id !== d.privacy.id)) return reply({ error: "contratto_cambiato" }, 409, origin);
        if (!box.every((b) => cs.caselle?.[b.key] === true)) return reply({ error: "consenso" }, 400, origin);
      }

      // codice sconto inserito nel carrello: deve essere ancora valido
      let promo: Awaited<ReturnType<typeof cercaCodice>> = null;
      if (body.sconto) {
        promo = await cercaCodice(String(body.sconto).trim());
        if (!promo) return reply({ error: "sconto" }, 400, origin);
      }
      // prescrizione: già caricata nel bucket privato, con il consenso al trattamento dei dati sanitari
      const ricetta = body.ricetta?.path ? String(body.ricetta.path) : "";
      if (ricetta) {
        if (body.ricetta_ok !== true) return reply({ error: "ricetta_consenso" }, 400, origin);
        if (!(await ricettaEsiste(ricetta))) return reply({ error: "ricetta" }, 400, origin);
      }
      const rif = String(body.rif || "").trim().replace(/\s+/g, " ").slice(0, 60) || null;

      const { data: ord, error } = await admin.from("orders").insert({
        status: "aperto", tipo, promo_consent: body.promemoria === true, newsletter: body.newsletter === true,
        ref_code: rif, discount_code: promo?.codice || null,
        prescription_path: ricetta || null, prescription_name: ricetta ? String(body.ricetta?.nome || "").slice(0, 120) || null : null,
        prescription_consent_at: ricetta ? new Date().toISOString() : null,
        items: rs.map(({ id, v, qty, nome, variante, prezzo }) => ({ id, v, qty, nome, variante, prezzo })),
      }).select("id").single();
      if (error) throw new Error(error.message);

      let code = "";
      if (box.length) {
        code = codice();
        const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("cf-connecting-ip") || null;
        const { error: ce } = await admin.from("consents").insert({
          code, order_id: ord.id, tipo,
          contract_id: d.contratto?.id || null, contract_kind: d.contratto?.kind || null, contract_title: d.contratto?.title || null,
          contract_version: d.contratto?.version || null, contract_sha256: d.contratto?.sha256 || null, contract_url: d.contratto?.file_url || null,
          privacy_id: d.privacy?.id || null, privacy_version: d.privacy?.version || null, privacy_sha256: d.privacy?.sha256 || null, privacy_url: d.privacy?.file_url || null,
          accepted_contract: !!d.contratto, accepted_clausole: box.some((b) => b.key === "clausole") ? true : null, accepted_privacy: !!d.privacy,
          declarations: box, ip, user_agent: (req.headers.get("user-agent") || "").slice(0, 400), page_url: page || null,
        });
        if (ce) throw new Error(ce.message);
        await admin.from("orders").update({ consent_code: code }).eq("id", ord.id);
      }
      const P0 = sessione(rs, back, ord.id, code, await prezziStripe(rs), promo?.id || "");
      if (rif) P0["metadata[riferimento]"] = rif;
      const s = await stripe("checkout/sessions", P0);
      await admin.from("orders").update({ stripe_session: s.id }).eq("id", ord.id);
      if (code) await admin.from("consents").update({ stripe_session: s.id }).eq("code", code);
      return reply({ url: s.url, consenso: code || null }, 200, origin);
    }

    if (body.action === "status") {
      const id = String(body.session_id || "");
      if (!/^cs_[A-Za-z0-9_]+$/.test(id)) return reply({ error: "session" }, 400, origin);
      const s = await stripe("checkout/sessions/" + id);
      if (s.metadata?.origine !== "sito") return reply({ error: "session" }, 404, origin);
      // se il webhook non è ancora arrivato aggiorna subito l'ordine (idempotente)
      if (s.status === "complete") await aggiorna(s).catch((e) => console.error(e));
      const paid = s.payment_status === "paid" || s.payment_status === "no_payment_required";
      return reply({ paid, complete: s.status === "complete", noleggio: s.mode === "subscription", totale: s.amount_total, valuta: s.currency, consenso: s.metadata?.consenso || null }, 200, origin);
    }
    return reply({ error: "action" }, 400, origin);
  } catch (e) {
    console.error(e);
    return reply({ error: "stripe" }, 502, origin);
  }
});
