// Interpretazione delle misure con l'IA (Claude). Solo prova: risponde soltanto al seriale DEMO2026.
// La chiave ANTHROPIC_API_KEY è un secret di Supabase (Edge Functions → Secrets): non sta mai nell'app.
import Anthropic from "npm:@anthropic-ai/sdk";

const ORIGINS = ["https://app.equistasi.com", "http://localhost:8765"];
const MAX_CHARS = 20000;

const SYSTEM = `Sei un assistente per fisioterapisti che usano l'app Equistasi Point.
Ricevi un riepilogo di misure fatte con i sensori e la fotocamera del telefono: equilibrio e postura, analisi del cammino da video (tempi di appoggio, simmetria, cadenza, angoli), analisi del movimento di ginocchio e spalla, test a tempo, scoliometro, dolore, test sportivi. Spesso le misure sono confrontate senza e con il dispositivo Equistasi (stimolazione meccanica focale per il sistema propriocettivo). Nel riepilogo possono esserci anche «schemi riconosciuti dalle regole dell'app»: usali come punto di partenza, verificali contro i numeri e dì se i dati li sostengono poco.

Scrivi per un professionista sanitario, in modo chiaro e concreto, con questi titoletti e in quest'ordine. Salta un titoletto solo se nel riepilogo non c'è nessun dato che lo riguarda.

## Sintesi
3-5 frasi: il quadro generale e le due o tre cose più rilevanti.

## Analisi del movimento
Per ogni area presente nei dati (cammino, movimento articolare, equilibrio e postura): cosa si osserva nei numeri, citando i valori; che cosa significa dal punto di vista biomeccanico; come i reperti delle diverse aree si collegano tra loro (per esempio un'asimmetria dell'appoggio con una caduta del bacino o con una riduzione dell'ampiezza articolare dallo stesso lato). Presenta i collegamenti come ipotesi di lavoro.

## Come leggere questo report
Spiega al professionista come interpretare le misure principali: quali sono più affidabili con un telefono e quali meno, quali differenze sono abbastanza grandi da meritare attenzione e quali rientrano nell'errore di misura (un fotogramma di video dura circa 33 ms; gli angoli da video senza marcatori hanno una precisione di circa ±5°), quanto contano il numero di prove e le condizioni della ripresa.

## Senza e con Equistasi
Dove c'è una differenza e quanto è grande. Se le prove sono poche o non confrontabili, dillo. Una differenza osservata non dimostra da sola un effetto del dispositivo.

## Da verificare nella valutazione clinica
Elenco puntato: per ogni reperto rilevante, quale esame o test clinico lo conferma o lo esclude.

## Prossimo controllo
Quali test ripetere, in quali condizioni (stessa velocità, stessa inquadratura, stesse condizioni con o senza dispositivo) e che cosa osservare nel tempo.

Regole: sono stime indicative fatte con il telefono, non un'analisi medica. Non fare diagnosi, non nominare patologie che non sono nei dati, non prevedere infortuni e non dare percentuali di rischio, non promettere effetti del dispositivo. Se un dato manca non inventarlo. Frasi semplici, niente tabelle; elenchi puntati con il trattino. Chiudi con una riga che ricorda che la valutazione resta del professionista.`;

function cors(origin: string | null) {
  const o = origin && ORIGINS.includes(origin) ? origin : ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": o,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info",
    "Vary": "Origin",
  };
}

function reply(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(origin) });
  if (req.method !== "POST") return reply({ error: "method" }, 405, origin);
  if (!origin || !ORIGINS.includes(origin)) return reply({ error: "origin" }, 403, origin);

  let body: { serial?: string; summary?: string; lang?: string };
  try { body = await req.json(); } catch { return reply({ error: "json" }, 400, origin); }
  const serial = String(body.serial || "").trim().toUpperCase();
  const summary = String(body.summary || "").slice(0, MAX_CHARS);
  if (serial !== "DEMO2026") return reply({ error: "notallowed" }, 403, origin);
  if (summary.trim().length < 20) return reply({ error: "nodata" }, 400, origin);

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) return reply({ error: "nokey" }, 503, origin);
  const client = new Anthropic({ apiKey });

  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 6000,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM + (body.lang === "en" ? "\n\nWrite the whole answer in English, translating the section headings." : "\n\nScrivi in italiano."),
      messages: [{ role: "user", content: "Misure del paziente (riepilogo dall'app):\n\n" + summary }],
    } as any);
    if (response.stop_reason === "refusal") return reply({ error: "refusal" }, 422, origin);
    let text = "";
    for (const block of response.content) if (block.type === "text") text += block.text;
    if (!text.trim()) return reply({ error: "empty" }, 502, origin);
    return reply({ text }, 200, origin);
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return reply({ error: "busy" }, 429, origin);
    if (error instanceof Anthropic.AuthenticationError) return reply({ error: "nokey" }, 503, origin);
    if (error instanceof Anthropic.APIError) return reply({ error: "api", status: error.status }, 502, origin);
    return reply({ error: "other" }, 500, origin);
  }
});
