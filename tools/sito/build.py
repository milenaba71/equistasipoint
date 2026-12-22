#!/usr/bin/env python3
"""Costruisce le pagine del sito Equistasi in /sito/ partendo da head.html, foot.html e pages/*.html.

Uso (dalla cartella principale del repository):
    python3 tools/sito/build.py

Scrive anche supabase/functions/sito-checkout/catalogo.ts (prezzi usati da Stripe): dopo una modifica
a sito/js/catalogo.js va ripubblicata la funzione sito-checkout.

Poi `node tools/sito/prerender.mjs` scrive nell'HTML le schede prodotto e le pubblicazioni
(già visibili ai motori di ricerca senza JavaScript).

BASE è l'indirizzo pubblico del sito: va cambiato qui se il sito viene spostato su un altro dominio
(per esempio https://www.equistasi.it/), poi si rilancia il build.
"""
import json
import pathlib
import re
import subprocess

BASE = 'https://app.equistasi.com/sito/'
# Google: False = sito escluso dai motori di ricerca (noindex) finché non è pronto per il pubblico.
# Per aprirlo mettere True, rilanciare il build e togliere il # davanti a «Sitemap:» in robots.txt.
# Carrello e pagina «grazie» restano sempre noindex.
INDEX = False
PRIVATE = ('carrello', 'grazie', 'newsletter')
ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = pathlib.Path(__file__).resolve().parent
OUT = ROOT / 'sito'
SUPA = 'https://lxnntieqcumhjnvfbbgu.supabase.co'
SUPA_KEY = 'sb_publishable_TYFg4ICPgE_FSTCCYPf4Zg_AyvuPXrO'  # chiave pubblica, la stessa del sito

ORG = {
    '@type': 'Organization', '@id': 'https://equistasi.com/#org', 'name': 'Equistasi',
    'url': 'https://equistasi.com/', 'logo': 'https://app.equistasi.com/img/logo.png',
    'email': 'info@equistasi.com', 'telephone': '+39 02 95138354',
    'address': {'@type': 'PostalAddress', 'streetAddress': 'Via C. Porta, 16', 'postalCode': '20064',
                'addressLocality': 'Gorgonzola', 'addressRegion': 'MI', 'addressCountry': 'IT'},
    'sameAs': ['https://www.facebook.com/equistasi', 'https://www.instagram.com/equistasi_srl/',
               'https://www.linkedin.com/company/equistasi/'],
}
SITE = {'@type': 'WebSite', '@id': BASE + '#site', 'url': BASE, 'name': 'Equistasi', 'inLanguage': 'it-IT', 'publisher': {'@id': ORG['@id']}}

FAQ = [
    ('Che cos’è Equistasi®?', 'Equistasi® è un dispositivo medico indossabile di 1×2 cm e 0,17 grammi. Al suo interno un nucleo di nanoparticelle converte le variazioni di temperatura della pelle in una vibrazione meccanica focale che stimola la propriocezione. Non contiene farmaci e non scade.'),
    ('A cosa serve Equistasi®?', 'È utilizzato nella riabilitazione di condizioni neurologiche come malattia di Parkinson, sclerosi multipla e atassie, nel dolore muscolare e nello sport, per supportare equilibrio, controllo posturale e qualità del movimento. Gli studi pubblicati sono elencati nell’area professionisti.'),
    ('Come capisco dove applicarlo?', 'Con l’app Equistasi Point indichi dove senti dolore e l’app ti mostra il punto su cui applicare il dispositivo. Per un protocollo personalizzato rivolgiti al medico, al fisioterapista o a un product specialist Equistasi al numero 02 95138354.'),
    ('Per quanto tempo si tiene?', '2 ore al mattino e 2 ore al pomeriggio, per 5 giorni di seguito, poi 2 giorni di riposo. Toglilo prima se avverti fastidio; se il fastidio non passa, rivolgiti al medico o al farmacista.'),
    ('Che differenza c’è tra Silicon e Pro_Gel?', 'Silicon ha durata illimitata, è resistente all’acqua e agli urti e la prima calibrazione è gratuita entro un anno. Pro_Gel è più accessibile e morbido, è soggetto a usura, non è resistente all’acqua e si usa con le apposite taschine di protezione.'),
    ('Posso provarlo prima di acquistarlo?', 'Sì: il noleggio comprende 4 dispositivi modello Silicon e 10 cerotti impermeabili in omaggio, per 10, 30, 41, 60 o 90 giorni. Al termine basta restituire i dispositivi prima della data di rinnovo.'),
    ('Quanti dispositivi servono?', 'Si consiglia di usare almeno 3 dispositivi contemporaneamente, seguendo un protocollo personalizzato in base alla condizione o agli obiettivi.'),
    ('Come avviene il pagamento?', 'Scegli i prodotti, controlli il riepilogo e premi «Paga in modo sicuro»: si apre la pagina di pagamento protetta di Stripe, dove inserisci indirizzo di spedizione e dati per la fattura e paghi con carta, Apple Pay o Google Pay. I dati della carta non passano dal sito Equistasi.'),
    ('Come funziona il pagamento del noleggio?', 'Il noleggio si paga in anticipo per il periodo scelto e si rinnova automaticamente allo stesso prezzo alla fine di ogni periodo, finché non restituisci i dispositivi. Per chiuderlo contatta Equistasi prima della data di rinnovo.'),
]


def products():
    js = (OUT / 'js' / 'catalogo.js').read_text()
    code = 'const window={};' + js + ';console.log(JSON.stringify(window.PRODUCTS))'
    return json.loads(subprocess.run(['node', '-e', code], capture_output=True, text=True, check=True).stdout)


def pubs():
    js = (OUT / 'js' / 'pubblicazioni.js').read_text()
    code = 'const window={};const document={addEventListener(){}};' + js + ';console.log(JSON.stringify(window.EQ_PUBS))'
    return json.loads(subprocess.run(['node', '-e', code], capture_output=True, text=True, check=True).stdout)


def server_catalog(prods):
    """Catalogo della funzione sito-checkout: prezzi in centesimi, dal catalogo del sito."""
    js = (OUT / 'js' / 'catalogo.js').read_text()
    ship = json.loads(subprocess.run(['node', '-e', 'const window={};' + js + ';console.log(JSON.stringify(window.SITE.shipping))'],
                                     capture_output=True, text=True, check=True).stdout)
    cat = {}
    for p in prods:
        multi = len(p['variants']) > 1
        cat[p['id']] = {'id': p['id'], 'nome': p['name'], 'noleggio': bool(p.get('rent')), 'spedire': p.get('ship', True) is not False,
                        'sped': p.get('sped', 'standard'),
                        'varianti': {v['key']: {'label': v['label'], 'cents': round(v['price'] * 100),
                                                'titolo': f"{p['name']} · {v['label']}" if multi else p['name']} for v in p['variants']}}
    out = ROOT / 'supabase' / 'functions' / 'sito-checkout' / 'catalogo.ts'
    out.write_text('// GENERATO da tools/sito/build.py a partire da sito/js/catalogo.js: non modificare a mano.\n'
                   'type V = { label: string; cents: number; titolo: string };\n'
                   'type P = { id: string; nome: string; noleggio: boolean; spedire: boolean; sped: string; varianti: Record<string, V> };\n'
                   'export const CATALOGO: Record<string, P> = ' + json.dumps(cat, ensure_ascii=False, indent=1) + ';\n'
                   '// Spese di spedizione: una riga per ogni tipo di spedizione presente nell ordine\n'
                   'export const SPEDIZIONE: Record<string, { label: string; cents: number }> = ' + json.dumps(
                       {k: {'label': t['label'], 'cents': round(t['price'] * 100)} for k, t in ship['tariffe'].items()}, ensure_ascii=False, indent=1) + ';\n')


def azienda():
    """Contenuti della pagina «L'azienda»: quelli salvati in admin (se il database risponde), altrimenti i predefiniti."""
    import urllib.request
    rows = []
    try:
        req = urllib.request.Request(SUPA + '/rest/v1/azienda_sections?select=kind,eyebrow,title,body,images,position&published=eq.true&order=position.asc',
                                     headers={'apikey': SUPA_KEY})
        rows = json.loads(urllib.request.urlopen(req, timeout=8).read())
    except Exception as e:  # senza rete resta il testo predefinito; la pagina si aggiorna comunque nel browser
        print('azienda: contenuti predefiniti (' + type(e).__name__ + ')')
    js = (OUT / 'js' / 'azienda.js').read_text()
    code = 'const window={};' + js + ';const rows=JSON.parse(process.argv[1]);' \
           'console.log(JSON.stringify({html: window.renderAzienda(rows), rows: rows.length ? rows : window.AZIENDA_DEFAULT}))'
    return json.loads(subprocess.run(['node', '-e', code, json.dumps(rows)], capture_output=True, text=True, check=True).stdout)


def img_sizes(html):
    try:
        from PIL import Image
    except ImportError:
        return html

    def fix(m):
        tag = m.group(0)
        if ' width=' in tag or ' height=' in tag:
            return tag
        src = re.search(r'src="(\.\./img/[^"?#]+)"', tag)
        f = OUT / src.group(1) if src else None
        if not f or not f.exists():
            return tag
        try:
            w, h = Image.open(f).size
        except Exception:
            return tag
        return tag[:-2].rstrip() + f' width="{w}" height="{h}" />' if tag.endswith('/>') else tag[:-1] + f' width="{w}" height="{h}">'
    return re.sub(r'<img\b[^>]*>', fix, html)


def news_rows():
    """Novità pubblicate per il sito (le stesse che mostra dati.js), scritte nell'HTML perché Google le legga."""
    import urllib.request
    try:
        req = urllib.request.Request(SUPA + '/rest/v1/news?select=id,title,body,image_url,link_url,link_label,publish_at&audience=cs.{sito}&order=publish_at.desc&limit=60',
                                     headers={'apikey': SUPA_KEY})
        return json.loads(urllib.request.urlopen(req, timeout=8).read())
    except Exception as e:
        print('novità: non lette (' + type(e).__name__ + ')')
        return None


def news_html(rows, big):
    import datetime
    import html as H
    mesi = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre']
    out = []
    for n in rows:
        d = datetime.datetime.fromisoformat(n['publish_at'].replace('Z', '+00:00'))
        img = n.get('image_url') or ''
        link = n.get('link_url') or ''
        out.append(f'<article class="card news{" big" if big else ""}" id="n-{H.escape(str(n["id"]))}">'
                   + (f'<img src="{H.escape(img)}" alt="" loading="lazy" />' if img.startswith('https://') else '')
                   + f'<div class="body"><time class="small muted" datetime="{H.escape(n["publish_at"])}">{d.day} {mesi[d.month - 1]} {d.year}</time>'
                   + f'<h3>{H.escape(n["title"])}</h3>' + (f'<p class="muted">{H.escape(n["body"])}</p>' if n.get('body') else '')
                   + (f'<a class="btn dark" href="{H.escape(link)}" target="_blank" rel="noopener">{H.escape(n.get("link_label") or "Scopri di più")} ↗</a>' if link.startswith('https://') else '')
                   + '</div></article>')
    return ''.join(out)


def crumbs(name, url):
    return {'@type': 'BreadcrumbList', 'itemListElement': [
        {'@type': 'ListItem', 'position': 1, 'name': 'Home', 'item': BASE},
        {'@type': 'ListItem', 'position': 2, 'name': name, 'item': url}]}


def absimg(src):
    return src if src.startswith('http') else 'https://app.equistasi.com/' + src.replace('../', '')


def product_ld(p):
    offers = [{'@type': 'Offer', 'name': v['label'], 'price': f"{v['price']:.2f}", 'priceCurrency': 'EUR',
               'availability': 'https://schema.org/InStock',
               'url': BASE + 'prodotti.html#' + p['id'], 'seller': {'@id': ORG['@id']}} for v in p['variants']]
    return {'@type': 'Product', 'name': p['name'], 'description': p['short'], 'image': absimg(p['img']),
            'brand': {'@type': 'Brand', 'name': 'Equistasi'}, 'sku': p['id'],
            'offers': offers[0] if len(offers) == 1 else {'@type': 'AggregateOffer', 'priceCurrency': 'EUR',
                     'lowPrice': min((o['price'] for o in offers), key=float), 'highPrice': max((o['price'] for o in offers), key=float),
                     'offerCount': len(offers), 'offers': offers}}


def pub_ld(p):
    d = {'@type': 'ScholarlyArticle', 'headline': p['t'][:110], 'name': p['t'], 'inLanguage': 'en',
         'about': 'Equistasi' if p.get('eq') else 'Proprioception'}
    if p.get('y'):
        d['datePublished'] = str(p['y'])
    if p.get('a'):
        d['author'] = [{'@type': 'Person', 'name': n.strip()} for n in re.split(r',\s*(?=[A-Z][a-z]+ [A-Z]{1,3}\b)', p['a'].rstrip('.').replace(', et al', ''))]
    if p.get('j'):
        d['isPartOf'] = {'@type': 'Periodical', 'name': p['j'].split('.')[0]}
    if p.get('doi'):
        d['sameAs'] = 'https://doi.org/' + p['doi']
    elif p.get('url'):
        d['sameAs'] = p['url']
    return d


def faq_html():
    return '\n'.join(f'        <details><summary>{q}</summary><div class="a">{a}</div></details>' for q, a in FAQ)


def build():
    prods = products()
    server_catalog(prods)
    pp = pubs()
    head = (SRC / 'head.html').read_text()
    foot = (SRC / 'foot.html').read_text()
    pages = [
        ('index', 'Equistasi® – Dispositivo medico per equilibrio e dolore',
         'Equistasi® è il dispositivo medico a vibrazione meccanica focale per Parkinson, sclerosi multipla, atassie, dolore e sport. Noleggio e acquisto online.',
         '', 0, '../img/coppia.jpg', 1.0),
        ('prodotti', 'Prodotti Equistasi®: noleggio, Silicon, Pro_Gel e accessori',
         'Noleggia 4 dispositivi Equistasi® da 134 € o acquista Silicon e Pro_Gel, singoli o in kit da 3. Cerotti, taschine, custodie e servizi. Pagamento sicuro.',
         '', 2, '../img/dispositivo.jpg', 0.9),
        ('carrello', 'Il tuo ordine – Equistasi®', 'Riepilogo dell’ordine Equistasi® e pagamento sicuro con Stripe.',
         '', 0, '../img/logo.png', None),
        ('grazie', 'Grazie per il tuo ordine – Equistasi®', 'Conferma dell’ordine Equistasi®.',
         '', 0, '../img/logo.png', None),
        ('newsletter', 'Newsletter – Equistasi®', 'Iscrizione e disiscrizione dalla newsletter di Equistasi®.',
         '', 0, '../img/logo.png', None),
        ('negozi', 'Dove acquistare Equistasi®: farmacie e negozi sulla mappa',
         'Trova la farmacia, la sanitaria o il centro più vicino dove acquistare Equistasi®. Cerca per città o CAP, oppure usa la tua posizione.',
         '', 4, '../img/kit.jpg', 0.8),
        ('novita', 'Novità Equistasi®: eventi, studi e aggiornamenti',
         'Le ultime novità di Equistasi®: eventi, nuovi studi, corsi e aggiornamenti su dispositivi e app.',
         '', 5, '../img/laboratorio.jpg', 0.7),
        ('azienda', 'L’azienda Equistasi®: chi siamo, laboratorio e ricerca',
         'Chi è Equistasi: il laboratorio dove i dispositivi vengono controllati e calibrati, la ricerca con clinici e università, la sede di Gorgonzola (MI).',
         '', 6, '../img/laboratorio.jpg', 0.6),
        ('professionisti', 'Equistasi® per professionisti: studi, protocolli, corsi',
         '17 studi su Equistasi® (Parkinson, sclerosi multipla, atassie, dolore, sport), meccanismo d’azione, protocolli FPF, MSD, MTP, Academy e Noleggio Prof.',
         'Professionisti', 3, '../img/percorso-fpf.jpg', 0.9),
    ]
    sitemap = []
    for name, title, desc, badge, nav, hero, prio in pages:
        url = BASE if name == 'index' else BASE + name + '.html'
        graph = [ORG, SITE, {'@type': 'WebPage', '@id': url, 'url': url, 'name': title, 'description': desc,
                             'inLanguage': 'it-IT', 'isPartOf': {'@id': SITE['@id']}}]
        body = (SRC / 'pages' / f'{name}.html').read_text()
        if name == 'index':
            graph.append({'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in FAQ]})
            graph.append({'@type': 'ItemList', 'name': 'Dispositivi Equistasi', 'itemListElement': [
                {'@type': 'ListItem', 'position': i + 1, 'item': product_ld(p)} for i, p in enumerate(x for x in prods if x['group'] == 'dispositivi')]})
            body = body.replace('{{FAQ}}', faq_html())
        elif name == 'azienda':
            az = azienda()
            body = body.replace('{{AZIENDA}}', az['html'])
            graph[2]['@type'] = ['WebPage', 'AboutPage']
            graph[2]['about'] = {'@id': ORG['@id']}
            imgs = [absimg(i['url']) for r in az['rows'] for i in (r.get('images') or []) if i.get('url')]
            if imgs:
                graph[2]['image'] = imgs[:10]
            graph.append(crumbs('L’azienda', url))
        elif name in ('negozi', 'novita'):
            graph.append(crumbs('Dove acquistare' if name == 'negozi' else 'Novità', url))
            if name == 'novita':
                rows = news_rows()
                if rows:
                    body = body.replace('<div class="grid g3" data-news="0"><p class="muted">Caricamento delle novità…</p></div>',
                                        '<div class="grid g3" data-news="0">' + news_html(rows, True) + '</div>')
                    graph.append({'@type': 'ItemList', 'name': 'Novità Equistasi', 'itemListElement': [
                        {'@type': 'ListItem', 'position': i + 1, 'item': {'@type': 'NewsArticle', 'headline': n['title'][:110], 'datePublished': n['publish_at'],
                                                                         'url': url + '#n-' + str(n['id']), **({'image': n['image_url']} if (n.get('image_url') or '').startswith('https://') else {}),
                                                                         **({'articleBody': n['body']} if n.get('body') else {}), 'publisher': {'@id': ORG['@id']}}}
                        for i, n in enumerate(rows)]})
        elif name == 'prodotti':
            graph.append(crumbs('Prodotti', url))
            graph.append({'@type': 'ItemList', 'name': 'Prodotti Equistasi', 'itemListElement': [
                {'@type': 'ListItem', 'position': i + 1, 'item': product_ld(p)} for i, p in enumerate(x for x in prods if x['group'] != 'pro')]})
        elif name == 'professionisti':
            graph[2]['@type'] = ['WebPage', 'MedicalWebPage']
            graph[2]['audience'] = {'@type': 'MedicalAudience', 'audienceType': 'Clinician'}
            graph[2]['about'] = {'@type': 'MedicalTherapy', 'name': 'Stimolazione propriocettiva focale (vibrazione meccanica focale)'}
            graph.append(crumbs('Area professionisti', url))
            graph.append({'@type': 'ItemList', 'name': 'Pubblicazioni scientifiche su Equistasi', 'itemListElement': [
                {'@type': 'ListItem', 'position': i + 1, 'item': pub_ld(p)} for i, p in enumerate(x for x in pp if x['area'] != 'base')]})
        body = body.replace('{{PUBS}}', '')
        ld = json.dumps({'@context': 'https://schema.org', '@graph': graph}, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
        robots = 'index,follow,max-image-preview:large,max-snippet:-1' if INDEX and name not in PRIVATE else 'noindex,nofollow'
        h = head.replace('{{ROBOTS}}', robots).replace('{{TITLE}}', title).replace('{{DESC}}', desc).replace('{{BADGE}}', badge) \
                .replace('{{URL}}', url).replace('{{LD}}', ld).replace('{{HEROIMG}}', hero)
        for k in (1, 2, 3, 4, 5, 6):
            h = h.replace('{{N%d}}' % k, ' aria-current="page"' if nav == k else '')
        if name == 'professionisti':
            h = h.replace('<a href="index.html" class="brand"', '<a href="professionisti.html" class="brand"')
        LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/'
        h = h.replace('{{HEADEXTRA}}', f'  <link rel="stylesheet" href="{LEAFLET}leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="" />\n' if name == 'negozi' else '')
        extra = {'professionisti': '  <script src="js/pubblicazioni.js"></script>\n',
                 'negozi': f'  <script src="{LEAFLET}leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>\n  <script src="js/dati.js"></script>\n',
                 'index': '  <script src="js/dati.js"></script>\n', 'azienda': '  <script src="js/azienda.js"></script>\n', 'novita': '  <script src="js/dati.js"></script>\n'}.get(name, '')
        (OUT / f'{name}.html').write_text(img_sizes(h + body + foot.replace('{{EXTRA}}\n', extra)))
        if prio:
            sitemap.append((url, prio))
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + \
          ''.join(f'  <url><loc>{u}</loc><lastmod>{__import__("datetime").date.today().isoformat()}</lastmod><changefreq>monthly</changefreq><priority>{p}</priority></url>\n' for u, p in sitemap) + '</urlset>\n'
    (OUT / 'sitemap.xml').write_text(xml)
    print('ok:', ', '.join(p[0] for p in pages), '+ sitemap.xml')


if __name__ == '__main__':
    build()
