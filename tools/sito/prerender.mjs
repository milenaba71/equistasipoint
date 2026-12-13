// Scrive nell'HTML di /sito/ le schede prodotto e l'elenco delle pubblicazioni generati dal JavaScript,
// così i motori di ricerca li leggono anche senza eseguire gli script.
// Uso: node tools/sito/prerender.mjs   (dopo python3 tools/sito/build.py)
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch();
for (const name of ['index', 'prodotti', 'professionisti']) {
  const page = await browser.newPage();
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${port}/sito/${name}.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(300);
  const parts = await page.evaluate(() => [...document.querySelectorAll('[data-products], [data-group], #pub-list')].map((el) => el.innerHTML));
  const file = path.join(ROOT, 'sito', name + '.html');
  let html = fs.readFileSync(file, 'utf8'); let i = 0;
  html = html.replace(/(<div [^>]*(?:data-products|data-group|id="pub-list")[^>]*>)(<\/div>)/g, (m, open, close) => open + (parts[i++] ?? '') + close);
  fs.writeFileSync(file, html);
  console.log(name, i, 'blocchi');
  await page.close();
}
await browser.close(); server.close();

// Controllo SEO di tutte le pagine (scrive sito/seo.json per /admin/ → Gestione del sito → SEO)
const { seoCheck } = await import('./seo_check.mjs');
const seo = await seoCheck();
console.log(`SEO medio ${seo.punteggio}/100 · ${seo.aperto_a_google ? 'aperto a Google' : 'escluso da Google (noindex)'}` +
  seo.pagine.filter((x) => x.problemi.length).map((x) => `\n  ✗ ${x.pagina}: ${x.problemi.join(' · ')}`).join(''));
