// Verbale di una riunione del pannello admin.
// POST { id } con il login di un utente ufficio (news_editors).
// Legge trascrizione e chat della riunione (meeting_lines), chiede a Claude il verbale,
// crea il PDF (verbale + trascrizione completa) nel bucket privato «riunioni» e aggiorna «meetings».
//   ANTHROPIC_API_KEY  chiave di Claude; se manca si usa quella del chatbot nel Vault (chatbot_keys_get)
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";
import { PDFDocument, StandardFonts, rgb } from "npm:pdf-lib@1.17.1";

const ORIGINS = ["https://app.equistasi.com", "http://localhost:8765", "http://localhost:8000"];
const admin = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", { auth: { persistSession: false } });
const cors = (o: string | null) => ({
  "Access-Control-Allow-Origin": o && ORIGINS.includes(o) ? o : ORIGINS[0],
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Vary": "Origin",
});
const reply = (b: unknown, status: number, o: string | null) => new Response(JSON.stringify(b), { status, headers: { ...cors(o), "Content-Type": "application/json" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let keyCache = { v: "", t: 0 };
async function aiKey() {
  const e = Deno.env.get("ANTHROPIC_API_KEY");
  if (e) return e;
  if (Date.now() - keyCache.t < 300_000) return keyCache.v;
  const { data } = await admin.rpc("chatbot_keys_get");
  // deno-lint-ignore no-explicit-any
  const v = ((data || []) as any[]).find((r) => r.name === "ANTHROPIC_API_KEY")?.value || "";
  keyCache = { v, t: Date.now() };
  return v;
}

const SYSTEM = `Sei la segretaria di Equistasi (dispositivi per equilibrio e postura). Ricevi la trascrizione automatica di una riunione in videochiamata (riconoscimento vocale del browser, quindi con errori di parole e di punteggiatura) e i messaggi della chat della riunione.
Scrivi il verbale in italiano, chiaro e concreto, con questi titoletti e in quest'ordine:

## Sintesi
3-6 frasi sul senso della riunione.

## Argomenti discussi
Un punto per argomento, con quello che è emerso.

## Decisioni prese
Elenco puntato. Se non ci sono decisioni chiare, scrivi "Nessuna decisione esplicita".

## Cose da fare
Elenco puntato nel formato: Chi – cosa – entro quando (se detto). Se non ci sono, scrivi "Nessuna".

## Punti aperti
Domande rimaste senza risposta o argomenti da riprendere.

Regole: usa solo quello che c'è nella trascrizione; correggi le parole riconosciute male solo quando il senso è evidente; non inventare nomi, date, cifre o impegni. Elenchi con il trattino, niente tabelle, niente emoji, niente grassetto.`;

// Helvetica di pdf-lib usa WinAnsi: niente emoji né caratteri fuori da Latin-1 (gli apostrofi tipografici restano)
const pulisci = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/\u2026/g, "...")
  .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u20AC]/g, "");

async function creaPdf(titolo: string, info: string[], verbale: string, trascrizione: string[]) {
  const pdf = await PDFDocument.create();
  const f = await pdf.embedFont(StandardFonts.Helvetica), fb = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 595, H = 842, M = 50, larg = W - 2 * M;
  let page = pdf.addPage([W, H]), y = H - M;
  const nuova = () => { page = pdf.addPage([W, H]); y = H - M; };
  const scrivi = (testo: string, size = 10.5, bold = false, colore = rgb(0.09, 0.1, 0.2), rientro = 0) => {
    const font = bold ? fb : f;
    for (const par of pulisci(testo).split("\n")) {
      const parole = par.split(/\s+/).filter(Boolean);
      let riga = "";
      const out: string[] = [];
      for (const p of parole) {
        const prova = riga ? riga + " " + p : p;
        if (font.widthOfTextAtSize(prova, size) > larg - rientro && riga) { out.push(riga); riga = p; } else riga = prova;
      }
      out.push(riga);
      for (const r of out) {
        if (y < M + size) nuova();
        page.drawText(r, { x: M + rientro, y, size, font, color: colore });
        y -= size * 1.4;
      }
    }
  };
  scrivi("Equistasi - Verbale di riunione", 9, true, rgb(0.36, 0.39, 0.5));
  y -= 4;
  scrivi(titolo, 17, true, rgb(0.14, 0.15, 0.44));
  y -= 4;
  for (const r of info) scrivi(r, 10, false, rgb(0.36, 0.39, 0.5));
  y -= 10;
  for (const r of verbale.split("\n")) {
    const t = r.trim();
    if (!t) { y -= 5; continue; }
    if (t.startsWith("## ")) { y -= 6; scrivi(t.slice(3), 13, true, rgb(0.14, 0.15, 0.44)); y -= 2; }
    else if (/^[-*] /.test(t)) scrivi("- " + t.slice(2), 10.5, false, rgb(0.09, 0.1, 0.2), 10);
    else scrivi(t.replace(/\*\*/g, ""));
  }
  nuova();
  scrivi("Trascrizione completa", 13, true, rgb(0.14, 0.15, 0.44));
  scrivi("Testo riconosciuto automaticamente dal browser durante la riunione: può contenere errori.", 9, false, rgb(0.36, 0.39, 0.5));
  y -= 6;
  for (const r of trascrizione) scrivi(r, 9.5);
  const n = pdf.getPageCount();
  pdf.getPages().forEach((p, i) => p.drawText(`Pagina ${i + 1} di ${n}`, { x: W - M - 70, y: 25, size: 8, font: f, color: rgb(0.5, 0.5, 0.6) }));
  return await pdf.save();
}

const ora = (d: string) => new Date(d).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" });
const data = (d: string) => new Date(d).toLocaleString("it-IT", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Rome" });

Deno.serve(async (req) => {
  const o = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(o) });
  if (req.method !== "POST") return reply({ error: "method" }, 405, o);

  // solo utenti ufficio
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = token ? await admin.auth.getUser(token) : { data: null };
  const email = (u?.user?.email || "").toLowerCase();
  if (!email) return reply({ error: "login" }, 401, o);
  const { data: ed } = await admin.from("news_editors").select("email").ilike("email", email).maybeSingle();
  if (!ed) return reply({ error: "notallowed" }, 403, o);

  let body: { id?: string };
  try { body = await req.json(); } catch { return reply({ error: "json" }, 400, o); }
  const id = String(body.id || "");
  if (!UUID.test(id)) return reply({ error: "id" }, 400, o);

  const { data: m } = await admin.from("meetings").select("*").eq("id", id).maybeSingle();
  if (!m) return reply({ error: "notfound" }, 404, o);
  const { data: righe } = await admin.from("meeting_lines").select("at,chi,tipo,testo").eq("meeting_id", id).order("at").limit(5000);
  const lines = (righe || []) as { at: string; chi: string; tipo: string; testo: string }[];
  const parlato = lines.filter((r) => r.tipo !== "evento");
  await admin.from("meetings").update({ stato: "chiusa", finita: m.finita || new Date().toISOString() }).eq("id", id);
  if (!parlato.length) {
    await admin.from("meetings").update({ errore: "Nessuna frase trascritta: verbale non creato." }).eq("id", id);
    return reply({ error: "vuota" }, 400, o);
  }

  const testo = lines.map((r) => `[${ora(r.at)}] ${r.tipo === "chat" ? "(chat) " : r.tipo === "evento" ? "(evento) " : ""}${r.chi}: ${r.testo}`);
  let verbale = "";
  try {
    const key = await aiKey();
    if (!key) throw new Error("Chiave di Claude mancante");
    const client = new Anthropic({ apiKey: key });
    // deno-lint-ignore no-explicit-any
    const res: any = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 6000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      messages: [{ role: "user", content: `Riunione: ${m.titolo}\nData: ${data(m.iniziata || m.creato_il)}\nPartecipanti: ${(m.partecipanti || []).join(", ") || "non indicati"}\n\nTrascrizione e chat:\n` + testo.join("\n").slice(0, 400000) }],
    // deno-lint-ignore no-explicit-any
    } as any);
    // deno-lint-ignore no-explicit-any
    verbale = (res.content || []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("\n").trim();
    if (!verbale) throw new Error("Claude non ha risposto");
  } catch (e) {
    const msg = "Verbale non creato: " + (e instanceof Error ? e.message : String(e));
    await admin.from("meetings").update({ stato: "errore", errore: msg }).eq("id", id);
    return reply({ error: msg }, 502, o);
  }

  const info = [
    "Data: " + data(m.iniziata || m.creato_il) + (m.finita ? " - fine " + ora(m.finita) : ""),
    "Partecipanti: " + ((m.partecipanti || []).join(", ") || "-"),
    "Organizzata da: " + m.creato_da,
  ];
  const bytes = await creaPdf(m.titolo, info, verbale, testo);
  const path = `${id}/verbale.pdf`;
  const up = await admin.storage.from("riunioni").upload(path, bytes, { contentType: "application/pdf", upsert: true });
  if (up.error) {
    await admin.from("meetings").update({ stato: "errore", verbale, errore: "PDF non salvato: " + up.error.message }).eq("id", id);
    return reply({ error: up.error.message }, 500, o);
  }
  await admin.from("meetings").update({ stato: "verbale", verbale, pdf_path: path, errore: null }).eq("id", id);
  return reply({ ok: true, pdf_path: path }, 200, o);
});
