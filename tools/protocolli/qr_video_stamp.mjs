// Aggiunge in fondo al protocollo una pagina «Video del protocollo» con il QR code che apre i video nell'Equistasi Academy.
// Il contenuto originale del PDF non viene toccato.
export async function stamp(PDFLib, QRCode, bytes, url, title, videos) {
  const { PDFDocument, StandardFonts, rgb, PDFName, PDFString } = PDFLib;
  const doc = await PDFDocument.load(bytes);
  const { width, height } = doc.getPage(0).getSize();
  const page = doc.addPage([width, height]);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const indigo = rgb(41 / 255, 35 / 255, 92 / 255), yellow = rgb(250 / 255, 220 / 255, 0);
  const blue = rgb(29 / 255, 113 / 255, 184 / 255), muted = rgb(0.37, 0.36, 0.49), soft = rgb(0.957, 0.965, 0.973);
  const mx = 32, cx = width / 2;
  const center = (t, y, size, font, color) => page.drawText(t, { x: cx - font.widthOfTextAtSize(t, size) / 2, y, size, font, color });
  // a capo semplice entro una larghezza
  const wrap = (t, size, font, maxW) => {
    const out = []; let line = "";
    for (const w of t.split(" ")) { const s = line ? line + " " + w : w; if (font.widthOfTextAtSize(s, size) > maxW && line) { out.push(line); line = w; } else line = s; }
    if (line) out.push(line); return out;
  };

  // fascia indaco con l'onda gialla, come l'app
  const band = 120;
  page.drawRectangle({ x: 0, y: height - band, width, height: band, color: indigo });
  page.drawRectangle({ x: 0, y: height - band - 5, width, height: 5, color: yellow });
  page.drawText("EQUISTASI ACADEMY  ·  VIDEO", { x: mx, y: height - 40, size: 8, font: bold, color: yellow });
  page.drawText("Video del protocollo", { x: mx, y: height - 68, size: 22, font: bold, color: rgb(1, 1, 1) });
  let ty = height - 88;
  for (const l of wrap(title, 10, reg, width - 2 * mx).slice(0, 2)) { page.drawText(l, { x: mx, y: ty, size: 10, font: reg, color: rgb(0.85, 0.84, 0.93) }); ty -= 13; }

  // QR grande, vettoriale
  const q = 170, qx = cx - q / 2, qy = height - band - 40 - q;
  page.drawRectangle({ x: qx - 10, y: qy - 10, width: q + 20, height: q + 20, color: rgb(1, 1, 1), borderColor: rgb(0.9, 0.906, 0.933), borderWidth: 1 });
  const qr = QRCode.create(url, { errorCorrectionLevel: "M" });
  const n = qr.modules.size, cell = q / n;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (qr.modules.get(r, c)) page.drawRectangle({ x: qx + c * cell, y: qy + q - (r + 1) * cell, width: cell + 0.05, height: cell + 0.05, color: indigo });
  }

  let y = qy - 34;
  center("Inquadra il QR code con la fotocamera del telefono", y, 11, bold, indigo); y -= 15;
  center("I video si aprono nell'Equistasi Academy, riservata agli iscritti al corso.", y, 8.5, reg, muted); y -= 26;

  // elenco dei video
  const boxH = 22 + videos.length * 16;
  page.drawRectangle({ x: mx, y: y - boxH + 12, width: width - 2 * mx, height: boxH, color: soft });
  page.drawRectangle({ x: mx, y: y - boxH + 12, width: 3, height: boxH, color: yellow });
  page.drawText("CONTENUTI VIDEO", { x: mx + 14, y: y - 4, size: 7.5, font: bold, color: blue }); y -= 20;
  for (const v of videos) {
    page.drawRectangle({ x: mx + 15, y: y + 2, width: 4, height: 4, color: blue });
    page.drawText(v, { x: mx + 26, y, size: 9, font: reg, color: indigo }); y -= 16;
  }

  page.drawText("Oppure apri: " + url.replace(/^https:\/\//, ""), { x: mx, y: 46, size: 7.5, font: reg, color: muted });
  page.drawRectangle({ x: mx, y: 36, width: width - 2 * mx, height: 0.6, color: rgb(0.9, 0.906, 0.933) });
  page.drawText("Equistasi® · Materiale per professionisti sanitari", { x: mx, y: 24, size: 7, font: reg, color: muted });

  // QR e indirizzo cliccabili
  const ann = (rect) => doc.context.register(doc.context.obj({ Type: "Annot", Subtype: "Link", Rect: rect, Border: [0, 0, 0], A: { Type: "Action", S: "URI", URI: PDFString.of(url) } }));
  page.node.set(PDFName.of("Annots"), doc.context.obj([ann([qx - 10, qy - 10, qx + q + 10, qy + q + 10]), ann([mx, 42, width - mx, 56])]));
  return await doc.save();
}
