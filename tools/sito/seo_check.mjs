// Controllo SEO automatico delle pagine di /sito/: gira alla fine di prerender.mjs (quindi a ogni build) e scrive
// sito/seo.json, che l'ufficio vede in /admin/ → Gestione del sito → SEO del sito.
// Uso anche da solo: node tools/sito/seo_check.mjs   (dopo build.py e prerender.mjs)
// Controlla, pagina per pagina: titolo e descrizione (lunghezza), un solo H1, ordine dei titoli, canonical, dati strutturati
// (JSON-LD valido), immagini senza testo alternativo o senza dimensioni, link interni rotti, testo troppo scarno, indicizzazione.
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIR = path.join(ROOT, 'sito');
const PRIVATE = ['carrello', 'grazie', 'newsletter']; // pagine che non devono mai finire su Google
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

export async function seoCheck() {
  const server = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const port = server.address().port;
  const browser = await chromium.launch();
  const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.html')).sort();
  const pages = [];
  for (const file of files) {
    const name = file.replace(/\.html$/, '');
    const page = await browser.newPage();
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    await page.route(/\.(js)(\?|$)/, (r) => r.abort()); // si controlla l'HTML che legge Google, non quello disegnato dagli script
    await page.goto(`http://127.0.0.1:${port}/sito/${file}`, { waitUntil: 'domcontentloaded' });
    const d = await page.evaluate(() => {
      const q = (s) => document.querySelector(s);
      const txt = (document.querySelector('main') || document.body).innerText.replace(/\s+/g, ' ').trim();
      const heads = [...document.querySelectorAll('h1,h2,h3,h4')].map((h) => +h.tagName[1]);
      let salti = 0; for (let i = 1; i < heads.length; i++) if (heads[i] > heads[i - 1] + 1) salti++;
      const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => { try { const j = JSON.parse(s.textContent); return (j['@graph'] || [j]).map((x) => [].concat(x['@type']).join('/')); } catch (e) { return null; } });
      return {
        title: document.title, desc: q('meta[name=description]')?.content || '', robots: q('meta[name=robots]')?.content || '',
        canonical: q('link[rel=canonical]')?.href || '', ogImage: q('meta[property="og:image"]')?.content || '', lang: document.documentElement.lang,
        h1: [...document.querySelectorAll('h1')].map((h) => h.innerText.trim()), salti,
        noAlt: [...document.querySelectorAll('img')].filter((i) => !i.hasAttribute('alt')).map((i) => i.getAttribute('src')),
        noSize: [...document.querySelectorAll('main img')].filter((i) => !(i.getAttribute('width') && i.getAttribute('height')) && !/aspect-ratio/.test(i.getAttribute('style') || '')).length,
        links: [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => h && !/^(https?:|mailto:|tel:|#$|javascript:)/.test(h)),
        ids: [...document.querySelectorAll('[id]')].map((e) => e.id),
        ld, parole: txt ? txt.split(' ').length : 0,
      };
    });
    await page.close();
    const probs = []; const avvisi = [];
    const priv = PRIVATE.includes(name);
    if (!d.title) probs.push('Manca il titolo'); else if (d.title.length > 65) avvisi.push(`Titolo lungo (${d.title.length} caratteri, Google ne mostra circa 60)`); else if (d.title.length < 25 && !priv) avvisi.push(`Titolo corto (${d.title.length} caratteri)`);
    if (!d.desc) probs.push('Manca la descrizione'); else if (d.desc.length > 165) avvisi.push(`Descrizione lunga (${d.desc.length} caratteri, ideale 120–160)`); else if (d.desc.length < 70 && !priv) avvisi.push(`Descrizione corta (${d.desc.length} caratteri, ideale 120–160)`);
    if (d.h1.length !== 1) probs.push(d.h1.length ? `${d.h1.length} titoli H1 (deve essercene uno)` : 'Manca il titolo principale H1');
    if (d.salti) avvisi.push(`${d.salti} salti nell’ordine dei titoli (es. da H2 a H4)`);
    if (!d.canonical) probs.push('Manca il link canonical');
    if (d.lang !== 'it') probs.push('Lingua della pagina non impostata su italiano');
    if (!d.ogImage) avvisi.push('Manca l’immagine di anteprima per i social');
    if (d.ld.some((x) => x === null)) probs.push('Dati strutturati (JSON-LD) non validi');
    if (!d.ld.length && !priv) avvisi.push('Nessun dato strutturato');
    if (d.noAlt.length) probs.push(`${d.noAlt.length} immagini senza testo alternativo`);
    if (d.noSize) avvisi.push(`${d.noSize} immagini senza larghezza/altezza (la pagina “salta” durante il caricamento)`);
    const rotti = [...new Set(d.links.filter((h) => {
      const [f, a] = h.split('#'); const target = f ? path.join(DIR, f) : path.join(DIR, file);
      if (f && !fs.existsSync(target)) return !f.startsWith('../') || !fs.existsSync(path.resolve(DIR, f));
      if (a && (!f || f === file)) return !d.ids.includes(a) && !/^(n-|p-)/.test(a); // ancore create dagli script (novità, prodotti)
      return false;
    }))];
    if (rotti.length) probs.push(`Link interni rotti: ${rotti.slice(0, 5).join(', ')}`);
    if (d.parole < 250 && !priv) avvisi.push(`Poco testo leggibile da Google (${d.parole} parole)`);
    const indicizzata = !/noindex/i.test(d.robots);
    if (priv && indicizzata) probs.push('Pagina privata indicizzabile: deve restare noindex');
    const punteggio = Math.max(0, 100 - probs.length * 20 - avvisi.length * 5);
    pages.push({ pagina: name, url: d.canonical, titolo: d.title, descrizione: d.desc, h1: d.h1[0] || '', indicizzata, privata: priv,
      dati_strutturati: [...new Set(d.ld.flat().filter(Boolean))], parole: d.parole, punteggio, problemi: probs, avvisi });
  }
  await browser.close(); server.close();
  const pub = pages.filter((p) => !p.privata);
  const report = { generato: new Date().toISOString(), aperto_a_google: pub.some((p) => p.indicizzata),
    punteggio: Math.round(pub.reduce((a, p) => a + p.punteggio, 0) / (pub.length || 1)), pagine: pages };
  fs.writeFileSync(path.join(DIR, 'seo.json'), JSON.stringify(report, null, 1) + '\n');
  return report;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const r = await seoCheck();
  for (const p of r.pagine) console.log(`${String(p.punteggio).padStart(3)}  ${p.pagina}${p.problemi.length ? '  ✗ ' + p.problemi.join(' · ') : ''}${p.avvisi.length ? '  ! ' + p.avvisi.join(' · ') : ''}`);
  console.log(`SEO medio ${r.punteggio}/100 · ${r.aperto_a_google ? 'aperto a Google' : 'escluso da Google (noindex)'}`);
}
