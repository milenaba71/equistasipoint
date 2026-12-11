// Equistasi Academy · accessi omaggio gestiti dall'ufficio (pagina admin/academy.html).
// Può usarla solo un account dell'ufficio presente in news_editors (per email).
// Azioni (POST JSON, token dell'ufficio in Authorization):
//   {action:"list"}                                   → {rows:[…]}  con nome, avanzamento e attestato (academy_progress)
//   {action:"create", email, full_name?, password?, note?, expires_at?, courses?} → {email, password?, existing}  crea l'account (email già confermata)
//        e lo abilita ai corsi indicati: "easy" (Easy Start), "neuro" (Neuroriabilitazione); senza corsi = tutti e due
//   {action:"password", user_id}                      → {email, password}  nuova password generata
//   {action:"revoke", user_id, course?}               → {ok}  toglie l'accesso a quel corso, o a tutti (l'account resta)
// Deploy con verify_jwt = false: l'utente è verificato qui dentro.
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = ["https://app.equistasi.com", "http://localhost:8765", "http://localhost:8000"];
const env = (k: string) => Deno.env.get(k) || "";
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

// password leggibile da dettare o copiare: 3 gruppi senza caratteri ambigui (es. Kp7m-x4Rt-9wQe)
function newPassword() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const b = crypto.getRandomValues(new Uint8Array(12));
  const s = Array.from(b, (x) => abc[x % abc.length]).join("");
  return s.slice(0, 4) + "-" + s.slice(4, 8) + "-" + s.slice(8, 12);
}
const isEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const COURSES = ["easy", "neuro"];

async function findUser(email: string) {
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    const u = data.users.find((x) => (x.email || "").toLowerCase() === email);
    if (u) return u;
    if (data.users.length < 200) return null;
  }
  return null;
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(origin) });
  if (req.method !== "POST") return reply({ error: "method" }, 405, origin);
  if (!origin || !ORIGINS.includes(origin)) return reply({ error: "origin" }, 403, origin);

  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await admin.auth.getUser(token);
  const me = u?.user;
  if (!me?.email) return reply({ error: "login" }, 401, origin);
  const { data: ed } = await admin.from("news_editors").select("email").ilike("email", me.email).maybeSingle();
  if (!ed) return reply({ error: "non autorizzato" }, 403, origin);

  // deno-lint-ignore no-explicit-any
  let b: any;
  try { b = await req.json(); } catch { return reply({ error: "json" }, 400, origin); }

  try {
    if (b.action === "list") {
      const { data, error } = await admin.from("academy_access").select("*").order("granted_at", { ascending: false });
      if (error) throw new Error(error.message);
      // avanzamento e attestato (academy_progress) e nome: quello dell'attestato, altrimenti quello della registrazione
      const { data: prog } = await admin.from("academy_progress").select("user_id, course, full_name, done, total, completed_at, certificate_at, updated_at");
      const P = new Map((prog || []).map((r) => [r.user_id + "|" + r.course, r]));
      const names = new Map<string, string>();
      for (let page = 1; page <= 50; page++) {
        const { data: us, error: ue } = await admin.auth.admin.listUsers({ page, perPage: 200 });
        if (ue) break;
        us.users.forEach((x) => { const n = String(x.user_metadata?.full_name || "").trim(); if (n) names.set(x.id, n); });
        if (us.users.length < 200) break;
      }
      const rows = (data || []).map((r) => {
        const p = P.get(r.user_id + "|" + r.course);
        return { ...r, full_name: p?.full_name || names.get(r.user_id) || "", done: p?.done ?? null, total: p?.total ?? null,
          completed_at: p?.completed_at || null, certificate_at: p?.certificate_at || null, progress_at: p?.updated_at || null };
      });
      return reply({ rows }, 200, origin);
    }

    if (b.action === "create") {
      const email = String(b.email || "").trim().toLowerCase();
      if (!isEmail(email)) return reply({ error: "Email non valida." }, 400, origin);
      const note = String(b.note || "").slice(0, 200);
      const fullName = String(b.full_name || "").trim().replace(/\s+/g, " ").slice(0, 120);
      const expires = b.expires_at ? new Date(b.expires_at) : null;
      if (expires && isNaN(expires.getTime())) return reply({ error: "Scadenza non valida." }, 400, origin);
      let user = await findUser(email), password = "", existing = !!user;
      if (!user) {
        password = String(b.password || "").trim() || newPassword();
        if (password.length < 8) return reply({ error: "La password deve avere almeno 8 caratteri." }, 400, origin);
        const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: fullName ? { full_name: fullName } : {} });
        if (error) throw new Error(error.message);
        user = data.user;
      } else if (fullName && !String(user.user_metadata?.full_name || "").trim()) {
        await admin.auth.admin.updateUserById(user.id, { user_metadata: { ...(user.user_metadata || {}), full_name: fullName } });
      }
      const want = Array.isArray(b.courses) ? b.courses.filter((c: string) => COURSES.includes(c)) : [];
      const courses = want.length ? want : COURSES;
      // un accesso già pagato non diventa omaggio: si aggiungono solo i corsi che la persona non ha comprato
      const { data: paid } = await admin.from("academy_access").select("course").eq("user_id", user!.id).eq("source", "stripe");
      const skip = new Set((paid || []).map((r) => r.course));
      const rows = courses.filter((c: string) => !skip.has(c)).map((course: string) => ({
        user_id: user!.id, course, email, source: "omaggio", note, expires_at: expires ? expires.toISOString() : null,
        created_by: me.email, granted_at: new Date().toISOString(), stripe_session: null, amount: null, currency: null,
      }));
      if (rows.length) {
        const { error } = await admin.from("academy_access").upsert(rows, { onConflict: "user_id,course" });
        if (error) throw new Error(error.message);
      }
      return reply({ email, password, existing }, 200, origin);
    }

    const id = String(b.user_id || "");
    if (!/^[0-9a-f-]{36}$/.test(id)) return reply({ error: "utente" }, 400, origin);

    if (b.action === "password") {
      const password = newPassword();
      const { data, error } = await admin.auth.admin.updateUserById(id, { password });
      if (error) throw new Error(error.message);
      return reply({ email: data.user.email, password }, 200, origin);
    }
    if (b.action === "revoke") {
      let q = admin.from("academy_access").delete().eq("user_id", id);
      if (COURSES.includes(b.course)) q = q.eq("course", b.course);
      const { error } = await q;
      if (error) throw new Error(error.message);
      return reply({ ok: true }, 200, origin);
    }
    return reply({ error: "action" }, 400, origin);
  } catch (e) {
    console.error(e);
    return reply({ error: String((e as Error).message || e) }, 500, origin);
  }
});
