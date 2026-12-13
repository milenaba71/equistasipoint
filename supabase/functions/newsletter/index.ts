// Newsletter Equistasi: iscrizione dal sito, disiscrizione, invio delle campagne preparate in /admin/ → Marketing → Newsletter.
// Segreti (come sito-checkout: Vault «academy_…» oppure Edge Functions → Secrets):
//   RESEND_API_KEY   chiave di Resend
//   MAIL_FROM        mittente su un dominio verificato in Resend, es. "Equistasi <newsletter@equistasi.com>"
// Azioni (POST JSON):
//   {action:"iscriviti", email, nome?, consenso:true, pagina?}      dal sito (modulo nel piè di pagina)
//   {action:"disiscriviti", t}                                     dalla pagina sito/newsletter.html?t=…
//   {action:"prova", campaign_id, to}            (login admin)     invia una copia di prova
//   {action:"invia", campaign_id}                (login admin)     prepara i destinatari e invia il blocco successivo;
//                                                                  l'admin richiama finché la risposta non dice finito
//   POST …/newsletter?u=<token> con corpo «List-Unsubscribe=One-Click»: disiscrizione con un clic dai programmi di posta
// Deploy con verify_jwt = false (il controllo dell'accesso è qui dentro).
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = ["https://app.equistasi.com", "http://localhost:8765", "http://localhost:8000"];
const SITO = "https://app.equistasi.com/sito/";
const FN = (Deno.env.get("SUPABASE_URL") || "") + "/functions/v1/newsletter";
const VAULT_KEYS = ["RESEND_API_KEY"];
const BATCH = 100;      // Resend: al massimo 100 email per chiamata batch
const PER_CALL = 4;     // blocchi per richiesta (resta lontano dal limite di tempo della funzione)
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
const cors = (o: string | null) => ({
  "Access-Control-Allow-Origin": o && origins().includes(o) ? o : ORIGINS[0],
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Vary": "Origin",
});
const reply = (b: unknown, status: number, o: string | null) => new Response(JSON.stringify(b), { status, headers: { ...cors(o), "Content-Type": "application/json" } });

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const CONSENSO = "Acconsento a ricevere la newsletter di Equistasi (novità, eventi, offerte). Posso disiscrivermi in ogni momento con il link in fondo a ogni email.";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const h = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

async function editore(req: Request) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await admin.auth.getUser(token);
  const email = (u?.user?.email || "").toLowerCase();
  if (!email) return "login";
  const { data: ed } = await admin.from("news_editors").select("email").ilike("email", email).maybeSingle();
  return ed || email === "info@equistasi.com" ? "" : "non autorizzato";
}

async function disiscrivi(token: string) {
  if (!UUID.test(token)) return false;
  const { data } = await admin.from("newsletter_contacts").update({ status: "disiscritto", unsubscribed_at: new Date().toISOString() })
    .eq("token", token).select("id").maybeSingle();
  return !!data;
}

// Email di un destinatario: link di disiscrizione personale e nome
export function personalizza(html: string, c: { token: string; name?: string | null }) {
  const url = SITO + "newsletter.html?t=" + c.token;
  const nome = (c.name || "").trim().split(" ")[0];
  // senza nome «Ciao {{NOME}},» diventa «Ciao,»
  return html.replaceAll("{{DISISCRIVITI}}", h(url)).replace(/ ?\{\{NOME\}\}/g, nome ? " " + h(nome) : "");
}
function messaggio(camp: { subject: string; html: string }, c: { email: string; token: string; name?: string | null }) {
  return {
    from: env("MAIL_FROM"), to: [c.email], subject: camp.subject, html: personalizza(camp.html, c),
    headers: { "List-Unsubscribe": `<${FN}?u=${c.token}>, <${SITO}newsletter.html?t=${c.token}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
  };
}
async function resend(path: string, body: unknown) {
  const r = await fetch("https://api.resend.com/" + path, {
    method: "POST", headers: { Authorization: "Bearer " + env("RESEND_API_KEY"), "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const t = await r.text();
  if (!r.ok) throw new Error("Resend " + r.status + ": " + t.slice(0, 200));
  return t;
}

async function invia(id: string) {
  const { data: camp } = await admin.from("newsletter_campaigns").select("*").eq("id", id).maybeSingle();
  if (!camp) return { error: "campagna" };
  if (camp.status === "inviata") return { finito: true, inviati: camp.sent, errori: camp.failed, totale: camp.recipients };
  if (!camp.subject || !camp.html) return { error: "vuota" };
  // un solo invio alla volta per campagna
  const lock = new Date(Date.now() + 90 * 1000).toISOString();
  const { data: got } = await admin.from("newsletter_campaigns").update({ lock_until: lock })
    .eq("id", id).or("lock_until.is.null,lock_until.lt." + new Date().toISOString()).select("id").maybeSingle();
  if (!got) return { occupato: true };
  try {
    if (camp.status === "bozza") {
      // destinatari fissati adesso: chi si iscrive dopo non riceve questa campagna, chi si disiscrive nel frattempo viene saltato
      const q = () => { const x = admin.from("newsletter_contacts").select("id, email").eq("status", "iscritto").order("id"); return camp.tag ? x.contains("tags", [camp.tag]) : x; };
      const all: { id: string; email: string }[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await q().range(from, from + 999);
        if (error) throw new Error(error.message);
        all.push(...(data || []));
        if (!data || data.length < 1000) break;
      }
      for (let i = 0; i < all.length; i += 1000) {
        const { error } = await admin.from("newsletter_recipients").upsert(all.slice(i, i + 1000).map((c) => ({ campaign_id: id, contact_id: c.id, email: c.email })), { ignoreDuplicates: true });
        if (error) throw new Error(error.message);
      }
      await admin.from("newsletter_campaigns").update({ status: "in_invio", recipients: all.length, started_at: new Date().toISOString() }).eq("id", id);
    }
    let sent = 0, failed = 0;
    for (let n = 0; n < PER_CALL; n++) {
      const { data: rows } = await admin.from("newsletter_recipients").select("contact_id, email, newsletter_contacts(token, name, status)")
        .eq("campaign_id", id).eq("status", "da_inviare").limit(BATCH);
      if (!rows?.length) break;
      // deno-lint-ignore no-explicit-any
      const ok = rows.filter((r: any) => r.newsletter_contacts?.status === "iscritto");
      const skip = rows.filter((r) => !ok.includes(r)).map((r) => r.contact_id);
      if (skip.length) await admin.from("newsletter_recipients").update({ status: "errore", error: "disiscritto prima dell'invio" }).eq("campaign_id", id).in("contact_id", skip);
      if (!ok.length) continue;
      const ids = ok.map((r) => r.contact_id);
      try {
        // deno-lint-ignore no-explicit-any
        await resend("emails/batch", ok.map((r: any) => messaggio(camp, { email: r.email, token: r.newsletter_contacts.token, name: r.newsletter_contacts.name })));
        await admin.from("newsletter_recipients").update({ status: "inviata", sent_at: new Date().toISOString() }).eq("campaign_id", id).in("contact_id", ids);
        sent += ids.length;
      } catch (e) {
        const msg = String((e as Error).message || e);
        // limite di invii raggiunto o chiave non valida: si ferma e si riprende più tardi, senza segnare errori sui contatti
        if (/ 429| 401| 403/.test(msg)) { await admin.from("newsletter_campaigns").update({ lock_until: null }).eq("id", id); return { error: "resend", dettaglio: msg }; }
        await admin.from("newsletter_recipients").update({ status: "errore", error: msg.slice(0, 300) }).eq("campaign_id", id).in("contact_id", ids);
        failed += ids.length;
      }
    }
    const { count: todo } = await admin.from("newsletter_recipients").select("contact_id", { count: "exact", head: true }).eq("campaign_id", id).eq("status", "da_inviare");
    const { count: ok } = await admin.from("newsletter_recipients").select("contact_id", { count: "exact", head: true }).eq("campaign_id", id).eq("status", "inviata");
    const { count: ko } = await admin.from("newsletter_recipients").select("contact_id", { count: "exact", head: true }).eq("campaign_id", id).eq("status", "errore");
    const finito = !todo;
    await admin.from("newsletter_campaigns").update({ sent: ok || 0, failed: ko || 0, lock_until: null, ...(finito ? { status: "inviata", sent_at: new Date().toISOString() } : {}) }).eq("id", id);
    const { data: c2 } = await admin.from("newsletter_campaigns").select("recipients").eq("id", id).single();
    return { finito, inviati: ok || 0, errori: ko || 0, totale: c2?.recipients || 0, ora: { sent, failed } };
  } catch (e) {
    await admin.from("newsletter_campaigns").update({ lock_until: null }).eq("id", id);
    throw e;
  }
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(origin) });
  if (req.method !== "POST") return reply({ error: "method" }, 405, origin);

  // disiscrizione con un clic (RFC 8058): la manda il programma di posta, senza Origin
  const u = new URL(req.url).searchParams.get("u");
  if (u) { await disiscrivi(u); return new Response("ok"); }

  if (!origin || !origins().includes(origin)) return reply({ error: "origin" }, 403, origin);
  // deno-lint-ignore no-explicit-any
  let body: any;
  try { body = await req.json(); } catch { return reply({ error: "json" }, 400, origin); }
  await loadKeys();
  try {
    if (body.action === "iscriviti") {
      if (body.sito) return reply({ ok: true }, 200, origin); // campo nascosto compilato: è un programma automatico
      const email = String(body.email || "").trim().toLowerCase();
      if (!EMAIL.test(email) || email.length > 200) return reply({ error: "email" }, 400, origin);
      if (body.consenso !== true) return reply({ error: "consenso" }, 400, origin);
      const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || null;
      const row = { email, status: "iscritto", source: "sito", consent_text: CONSENSO + (body.pagina ? " (pagina " + String(body.pagina).slice(0, 200) + ")" : ""),
        consent_at: new Date().toISOString(), ip, unsubscribed_at: null, ...(body.nome ? { name: String(body.nome).trim().slice(0, 120) } : {}) };
      const { error } = await admin.from("newsletter_contacts").upsert(row, { onConflict: "email" });
      if (error) throw new Error(error.message);
      return reply({ ok: true }, 200, origin); // stessa risposta anche se era già iscritto
    }
    if (body.action === "disiscriviti") {
      return reply({ ok: await disiscrivi(String(body.t || "")) }, 200, origin);
    }
    if (body.action === "prova" || body.action === "invia") {
      const no = await editore(req);
      if (no) return reply({ error: no }, no === "login" ? 401 : 403, origin);
      if (!env("RESEND_API_KEY") || !env("MAIL_FROM")) return reply({ error: "email_non_configurata" }, 503, origin);
      const id = String(body.campaign_id || "");
      if (!UUID.test(id)) return reply({ error: "campagna" }, 400, origin);
      if (body.action === "prova") {
        const to = String(body.to || "").trim().toLowerCase();
        if (!EMAIL.test(to)) return reply({ error: "email" }, 400, origin);
        const { data: camp } = await admin.from("newsletter_campaigns").select("subject, html").eq("id", id).maybeSingle();
        if (!camp?.subject || !camp.html) return reply({ error: "vuota" }, 400, origin);
        await resend("emails", { from: env("MAIL_FROM"), to: [to], subject: "[Prova] " + camp.subject, html: personalizza(camp.html, { token: "00000000-0000-0000-0000-000000000000", name: "Mario Rossi" }) });
        return reply({ ok: true }, 200, origin);
      }
      return reply(await invia(id), 200, origin);
    }
    return reply({ error: "action" }, 400, origin);
  } catch (e) {
    console.error(e);
    return reply({ error: "server", dettaglio: String((e as Error).message || e).slice(0, 200) }, 500, origin);
  }
});
