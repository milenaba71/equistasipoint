// Aggiunge a un protocollo per professionisti la pagina finale «Video del protocollo» con il QR code ai video dell'Academy.
// Uso:  npm i pdf-lib@1.17.1 qrcode@1.5.4
//       node qr_video.mjs <protocollo.pdf> <chiave> <uscita.pdf>
// Chiavi (pagine video dell'Academy, file videos.json nel bucket privato «academy»): msd, mtp, fpf, fpf-entesi.
// Il PDF finale va caricato in Supabase → Storage → academy → docs/ (NON nel repository: è riservato agli iscritti).
import * as PDFLib from "pdf-lib";
import QRCode from "qrcode";
import fs from "fs";
import { stamp } from "./qr_video_stamp.mjs";
const P = {
  msd: ["Protocollo MSD – Modulazione segmentaria del dolore", ["Protocollo MSD – Modulazione segmentaria del dolore", "Caso clinico MSD: dolore al ginocchio"]],
  mtp: ["Protocollo MTP – Modulazione dei trigger point miofasciali", ["Protocollo MTP – Modulazione dei trigger point miofasciali"]],
  fpf: ["Metodo FPF – Facilitazione propriocettiva funzionale", ["Metodo FPF – Facilitazione propriocettiva funzionale", "Caso clinico FPF: dolore al ginocchio"]],
  "fpf-entesi": ["FPF · Muscolo, tendine ed entesi", ["Caso clinico FPF: dolore al ginocchio", "Metodo FPF – Facilitazione propriocettiva funzionale"]],
};
const [, , input, key, output] = process.argv;
if (!input || !P[key] || !output) { console.error("uso: node qr_video.mjs <protocollo.pdf> <" + Object.keys(P).join("|") + "> <uscita.pdf>"); process.exit(1); }
const [title, videos] = P[key];
fs.writeFileSync(output, await stamp(PDFLib, QRCode, fs.readFileSync(input), "https://app.equistasi.com/academy/#/video/" + key, title, videos));
console.log("creato", output);
