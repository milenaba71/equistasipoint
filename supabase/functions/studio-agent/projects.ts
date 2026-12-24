// Progetti di Equistasi Studio: schede di stile condivise e «Regole Equistasi». Il ruolo si controlla sempre qui.
// Ruoli (news_editors.progetti): nessuno | usa | modifica. I super admin modificano tutto e sono gli unici a cambiare le regole.
// deno-lint-ignore-file no-explicit-any
type Any = any;
export type Who = { email: string; role: "nessuno" | "usa" | "modifica"; boss: boolean };
const BUCKET = "studio-progetti", UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, HEX = /^#[0-9a-f]{6}$/i;
const EXT: Record<string, string> = { "image/jpeg": "jpg", "video/mp4": "mp4", "video/quicktime": "mov", "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/wav": "wav", "audio/x-wav": "wav" };
const str = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
const one = (v: Any, list: string[], d: string) => list.includes(v) ? v : d;
const pic = (v: unknown) => typeof v === "string" && v.length < 40_000 && v.startsWith("data:image/jpeg;base64,") ? v : "";

function clean(c: Any, rules: boolean) {
  c = c && typeof c === "object" ? c : {};
  if (rules) return { style: str(c.style, 3000), say: str(c.say, 3000), never: str(c.never, 3000) };
  return {
    tone: str(c.tone, 2000), emotions: str(c.emotions, 1000), pace: str(c.pace, 1000), avoid: str(c.avoid, 2000), music: str(c.music, 1000), script: str(c.script, 3000),
    accent: HEX.test(c.accent) ? c.accent : "#FADC00", card: HEX.test(c.card) ? c.card : "#23266f",
    format: one(c.format, ["9:16", "4:5", "1:1", "16:9"], "9:16"), seconds: Math.min(180, Math.max(5, Math.round(Number(c.seconds) || 20))),
    voice: one(c.voice, ["julian_emozionale", "julian_normale", "registrata", "nessuna"], "julian_normale"),
    material: (Array.isArray(c.material) ? c.material : []).slice(0, 60).map((m: Any) => ({
      id: str(m.id, 40), kind: one(m.kind, ["image", "video", "music"], "image"), name: str(m.name, 80), note: str(m.note, 300),
      ...(UUID.test(m.job_id) ? { job_id: m.job_id } : { path: str(m.path, 120) }), thumb: pic(m.thumb),
    })).filter((m: Any) => m.id && (m.job_id || m.path)),
    examples: (Array.isArray(c.examples) ? c.examples : []).slice(0, 10).map((x: Any) => ({ id: str(x.id, 40), title: str(x.title, 80), at: str(x.at, 10), text: str(x.text, 4000), sheet: pic(x.sheet) })).filter((x: Any) => x.id && x.text),
  };
}

export function projects(admin: Any, Fail: new (s: number, m: string) => Error) {
  const ok = (r: { data: Any; error: Any }) => { if (r.error) { console.error("progetti", r.error.message || r.error); throw new Fail(500, "Non riesco a leggere o salvare i progetti: riprova."); } return r.data; };
  const enter = (w: Who) => { if (w.role === "nessuno") throw new Fail(409, "Il tuo utente non può entrare nei Progetti: chiedi a un super admin."); };
  const write = (w: Who) => { if (w.role !== "modifica") throw new Fail(409, "Puoi usare i progetti ma non modificarli."); };
  const get = async (id: Any) => UUID.test(id) ? ok(await admin.from("studio_projects").select("*").eq("id", id).is("deleted_at", null).maybeSingle()) : null;
  const log = (w: Who, azione: string, p: Any) => admin.from("admin_log").insert({ email: w.email, azione, tabella: "studio_projects", n: 1, dettaglio: [{ rif: p.id, titolo: p.name }] });
  return {
    async who(email: string): Promise<Who | null> {
      const e = ok(await admin.from("news_editors").select("super, progetti").ilike("email", email.replace(/[\\%_]/g, "\\$&")).maybeSingle());
      return e && { email, boss: !!e.super, role: e.super ? "modifica" : one(e.progetti, ["nessuno", "usa", "modifica"], "nessuno") as Who["role"] };
    },
    async list(w: Who) {
      if (w.role === "nessuno") return { role: w.role, projects: [] };
      const rows: Any[] = ok(await admin.from("studio_projects").select("id, regole, name, card, updated_at, updated_by").is("deleted_at", null).order("name"));
      return { role: w.role, boss: w.boss, rules: rows.find((r) => r.regole) || null, projects: rows.filter((r) => !r.regole) };
    },
    async save(w: Who, b: Any) {
      enter(w); write(w);
      const rules = !!b.regole; if (rules && !w.boss) throw new Fail(409, "Le Regole Equistasi le cambia solo un super admin.");
      const name = rules ? "Regole Equistasi" : str(b.name, 80); if (!name) throw new Fail(400, "Dai un nome al progetto.");
      const row = { name, card: clean(b.card, rules), updated_at: new Date().toISOString(), updated_by: w.email };
      let out: Any;
      if (b.id) {
        // si salva solo se nel frattempo nessun altro ha cambiato la scheda
        out = UUID.test(b.id) ? ok(await admin.from("studio_projects").update(row).eq("id", b.id).eq("regole", rules).eq("updated_at", String(b.updated_at || "")).is("deleted_at", null).select().maybeSingle()) : null;
        if (!out) throw new Fail(409, "Un’altra persona ha appena cambiato o tolto questa scheda: chiudi e riapri i Progetti, poi rifai la modifica.");
      } else out = ok(await admin.from("studio_projects").insert({ ...row, regole: rules }).select().single());
      await log(w, b.id ? "modifica" : "crea", out);
      return out;
    },
    async remove(w: Who, id: string) {
      enter(w); write(w); const p = await get(id); if (!p || p.regole) throw new Fail(404, "Progetto non trovato.");
      ok(await admin.from("studio_projects").update({ deleted_at: new Date().toISOString(), updated_by: w.email }).eq("id", id)); await log(w, "elimina", p);
      return { ok: true };
    },
    async upload(w: Who, type: string, body: ArrayBuffer) {
      enter(w); write(w); if (!EXT[type]) throw new Fail(415, "Formato non adatto: usa foto, video MP4 o musica MP3.");
      const path = crypto.randomUUID() + "." + EXT[type];
      ok(await admin.storage.from(BUCKET).upload(path, body, { contentType: type })); return { path };
    },
    // il percorso del file viene dalla scheda salvata, mai dalla richiesta
    async material(w: Who, project: string, item: string) {
      enter(w); const m = (await get(project))?.card?.material?.find((x: Any) => x.id === item);
      if (!m) throw new Fail(404, "Questo materiale non è più nel progetto."); return m as { job_id?: string; path?: string };
    },
    async file(path: string): Promise<Blob> { return ok(await admin.storage.from(BUCKET).download(path)); },
    // Testo per l'agente: le regole valgono per tutti, la scheda solo per chi può entrare nei progetti
    async brief(w: Who, id?: string) {
      const rules = ok(await admin.from("studio_projects").select("card").eq("regole", true).is("deleted_at", null).maybeSingle())?.card;
      let t = rules ? "\n\n<regole_equistasi>\n" + JSON.stringify({ stile: rules.style, da_dire: rules.say, mai: rules.never }) + "\n</regole_equistasi>" : "";
      if (id) {
        enter(w); const p = await get(id); if (!p || p.regole) throw new Fail(409, "Il progetto scelto non esiste più: scegline un altro dal menu.");
        const c = p.card;
        t += "\n\n<scheda_progetto>\n" + JSON.stringify({ nome: p.name, tono: c.tone, emozioni: c.emotions, ritmo: c.pace, evitare: c.avoid, colore_risalto: c.accent, colore_scena_logo: c.card, formato: c.format, durata_secondi: c.seconds, voce: c.voice, musica: c.music, copione_modello: c.script,
          materiale: (c.material || []).map((m: Any) => ({ id: m.id, tipo: m.kind, nome: m.name, note: m.note })), esempi_approvati: (c.examples || []).map((x: Any) => ({ titolo: x.title, reel: x.text })) }) + "\n</scheda_progetto>";
      }
      return t;
    },
  };
}
