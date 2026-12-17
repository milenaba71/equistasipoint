// Noleggio Prof: protocolli e corsi dell'Academy gratis con il seriale del dispositivo, senza account.
// POST {serial, phone, file[, lang]} → {url}  link firmato (10 minuti) a docs/<file> (lang "en": en/docs/<file>) nel bucket privato «academy» (PDF dall'app)
// POST {serial, phone, path} → {url}  file dei corsi: [neuro/][en/]course.js, [neuro/][en/]videos.json, [neuro/][en/]docs/<file>.pdf (en/ = versione inglese)
// POST {serial, phone, progress:{course, done, total, cert?, name?}} → {ok}  avanzamento e attestato (nome) di chi entra con il seriale
// Ogni apertura (corso o PDF dei protocolli) si registra in academy_prof_uses: la vede l'ufficio in admin/academy.html.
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
  let b: { serial?: string; phone?: string; file?: string; path?: string; lang?: string; progress?: { course?: string; done?: number; total?: number; cert?: boolean; name?: string } };
  try { b = await req.json(); } catch { return reply({ error: "json" }, 400, o); }
  const serial = String(b.serial || "").replace(/\s/g, "").toUpperCase();
  const phone = String(b.phone || "").slice(0, 80);
  const file = String(b.file || ""), path = String(b.path || "");
  const pr = b.progress && typeof b.progress === "object" ? b.progress : null;
  let target = "";
  if (pr) {
    if (pr.course !== "easy" && pr.course !== "neuro") return reply({ error: "course" }, 400, o);
  } else if (path) {
    if (!/^(neuro\/)?((en\/)?(course\.js|videos\.json|docs\/[\w.-]+\.pdf))$/.test(path)) return reply({ error: "file" }, 400, o);
    target = path;
  } else {
    if (!/^[\w.-]+\.pdf$/.test(file) || file.startsWith("Equistasi-Academy-")) return reply({ error: "file" }, 400, o);
    target = (b.lang === "en" ? "en/docs/" : "docs/") + file;
  }
  if (!serial || phone.length < 8) return reply({ error: "prof" }, 403, o);

  const { data: d } = await admin.from("devices").select("tipo, pro, demo").eq("serial", serial).maybeSingle();
  const prof = !!d && (d.pro === true || String(d.tipo || "").trim().toUpperCase() === "NOLEGGIO PROF");
  if (!prof) return reply({ error: "prof" }, 403, o);
  // Codice demo privato (devices.demo, non scritto nel codice pubblico): apre protocolli e corsi senza abbinamento.
  // Noleggio Prof vero: il seriale deve essere abbinato a questo telefono (phone_links, come in pair_device).
  // I codici di prova pubblici (DEMO2026, DEMOPRO2026) non si abbinano a nessun telefono: non aprono né PDF né corsi.
  if (d.demo !== true) {
    const { data: l } = await admin.from("phone_links").select("phone_id, blocked").eq("serial", serial).maybeSingle();
    if (!l || l.blocked || l.phone_id !== phone) return reply({ error: "prof" }, 403, o);
  }
  // i codici demo non entrano nelle statistiche; un errore qui non deve mai bloccare il corso
  const log = async (kind: string, open: boolean, done = 0, total = 0) => {
    if (d.demo === true) return;
    try {
      const { error: le } = await admin.rpc("academy_prof_log", { p_serial: serial, p_kind: kind, p_open: open, p_done: done, p_total: total });
      if (le) console.error("academy_prof_log", le.message);
    } catch (e) { console.error(e); }
  };
  if (pr) {
    const int = (v: unknown) => Math.max(0, Math.min(100, Math.trunc(Number(v)) || 0));
    await log(String(pr.course), false, int(pr.done), int(pr.total));
    if (pr.cert === true && d.demo !== true) {
      const { error: ce } = await admin.rpc("academy_prof_cert", { p_serial: serial, p_course: pr.course, p_name: String(pr.name || "").slice(0, 200) });
      if (ce) { console.error("academy_prof_cert", ce.message); return reply({ error: "db" }, 500, o); }
    }
    return reply({ ok: true }, 200, o);
  }
  const { data: s, error } = await admin.storage.from("academy").createSignedUrl(target, 600);
  if (error || !s) return reply({ error: "file" }, 404, o);
  if (!path) await log("pdf", true);
  else if (path.endsWith("course.js")) await log(path.startsWith("neuro/") ? "neuro" : "easy", true);
  return reply({ url: s.signedUrl }, 200, o);
});
