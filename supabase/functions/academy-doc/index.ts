// PDF dei protocolli gratis per chi ha il Noleggio Prof, senza account Academy.
// POST {serial, phone, file} → {url}  link firmato (10 minuti) a docs/<file> nel bucket privato «academy».
// Controllo sul server: il seriale è un dispositivo Noleggio Prof ed è abbinato a questo telefono (phone_links),
// come in pair_device; i codici demo privati (devices.demo) non serve abbinarli. Il corso completo in PDF resta solo nell'Academy.
// Deploy con verify_jwt = false: l'app non ha un account utente, la verifica è sul dispositivo.
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = ["https://app.equistasi.com", "capacitor://localhost", "https://localhost", "http://localhost", "http://localhost:8765", "http://localhost:8000"];
const env = (k: string) => Deno.env.get(k) || "";
const admin = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

const cors = (o: string | null) => ({
  "Access-Control-Allow-Origin": o && ORIGINS.includes(o) ? o : ORIGINS[0],
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Vary": "Origin",
});
const reply = (b: unknown, s: number, o: string | null) => new Response(JSON.stringify(b), { status: s, headers: { ...cors(o), "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  const o = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(o) });
  if (req.method !== "POST") return reply({ error: "method" }, 405, o);
  let b: { serial?: string; phone?: string; file?: string };
  try { b = await req.json(); } catch { return reply({ error: "json" }, 400, o); }
  const serial = String(b.serial || "").replace(/\s/g, "").toUpperCase();
  const phone = String(b.phone || "").slice(0, 80);
  const file = String(b.file || "");
  if (!/^[\w.-]+\.pdf$/.test(file) || file.startsWith("Equistasi-Academy-")) return reply({ error: "file" }, 400, o);
  if (!serial || phone.length < 8) return reply({ error: "prof" }, 403, o);

  const { data: d } = await admin.from("devices").select("tipo, pro, demo").eq("serial", serial).maybeSingle();
  const prof = !!d && (d.pro === true || String(d.tipo || "").trim().toUpperCase() === "NOLEGGIO PROF");
  if (!prof) return reply({ error: "prof" }, 403, o);
  // Codice demo privato (devices.demo, non scritto nel codice pubblico): apre i PDF senza abbinamento.
  // Noleggio Prof vero: il seriale deve essere abbinato a questo telefono (phone_links, come in pair_device).
  // I codici di prova pubblici (DEMO2026, DEMOPRO2026) non si abbinano a nessun telefono: non aprono i PDF.
  if (d.demo !== true) {
    const { data: l } = await admin.from("phone_links").select("phone_id, blocked").eq("serial", serial).maybeSingle();
    if (!l || l.blocked || l.phone_id !== phone) return reply({ error: "prof" }, 403, o);
  }
  const { data: s, error } = await admin.storage.from("academy").createSignedUrl("docs/" + file, 600);
  if (error || !s) return reply({ error: "file" }, 404, o);
  return reply({ url: s.signedUrl }, 200, o);
});
