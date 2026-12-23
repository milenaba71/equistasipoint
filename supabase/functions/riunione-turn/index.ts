// Server «ponte» (TURN di Cloudflare) per le videochiamate del pannello: serve quando la rete non lascia
// collegare direttamente i browser (router dell'ufficio, Wi-Fi ospiti, firewall).
// POST { codice } dalla pagina della riunione (ufficio o ospite con il codice segreto della riunione aperta).
// Risponde { iceServers } con credenziali temporanee (12 ore). Senza chiavi risponde solo i server STUN.
//   CF_TURN_KEY_ID     «Turn Token ID» del server TURN creato su Cloudflare (Realtime → TURN Server)
//   CF_TURN_API_TOKEN  «API Token» dello stesso server TURN
// In alternativa ai secret, le chiavi si inseriscono dal pannello (Videochiamate e chat → Ponte video, solo super admin):
// finiscono nel Vault (riunione_turn_set) e qui si leggono con riunione_turn_keys_get.
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGINS = ["https://app.equistasi.com", "http://localhost:8765", "http://localhost:8000"];
const admin = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", { auth: { persistSession: false } });
const cors = (o: string | null) => ({
  "Access-Control-Allow-Origin": o && ORIGINS.includes(o) ? o : ORIGINS[0],
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
  "Vary": "Origin",
});
const reply = (b: unknown, status: number, o: string | null) => new Response(JSON.stringify(b), { status, headers: { ...cors(o), "Content-Type": "application/json" } });
const STUN = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }];

Deno.serve(async (req) => {
  const o = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(o) });
  if (req.method !== "POST") return reply({ error: "method" }, 405, o);
  let body: { codice?: string };
  try { body = await req.json(); } catch { return reply({ error: "json" }, 400, o); }
  const codice = String(body.codice || "");
  if (!/^[0-9a-f]{32}$/.test(codice)) return reply({ error: "codice" }, 400, o);
  const { data: m } = await admin.from("meetings").select("id").eq("codice", codice).eq("stato", "aperta")
    .gte("creato_il", new Date(Date.now() - 2 * 864e5).toISOString()).maybeSingle();
  if (!m) return reply({ error: "riunione" }, 404, o);

  let id = Deno.env.get("CF_TURN_KEY_ID"), tok = Deno.env.get("CF_TURN_API_TOKEN");
  if (!id || !tok) {
    // chiavi inserite dal pannello (super admin), cifrate nel Vault
    const { data } = await admin.rpc("riunione_turn_keys_get");
    // deno-lint-ignore no-explicit-any
    const k = Object.fromEntries(((data || []) as any[]).map((r) => [r.name, r.value]));
    id = id || k.CF_TURN_KEY_ID; tok = tok || k.CF_TURN_API_TOKEN;
  }
  if (!id || !tok) return reply({ iceServers: STUN, turn: false }, 200, o);
  try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`, {
      method: "POST", headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json" }, body: JSON.stringify({ ttl: 43200 }),
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.iceServers) throw new Error("HTTP " + r.status);
    return reply({ iceServers: d.iceServers, turn: true }, 200, o);
  } catch (e) {
    console.error("TURN", e);
    return reply({ iceServers: STUN, turn: false }, 200, o);
  }
});
