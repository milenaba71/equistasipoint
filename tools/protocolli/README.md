# Protocolli per i pazienti (PDF)

I PDF in `protocolli/` sono generati da `gen.py` (testi IT/EN) con il foglio di stile `template.css`.

1. Copia accanto a `gen.py`: `fonts.css` + `fonts/` (Open Sans), `logo.png`, `applicazione.jpg`, `qr.png`
   (QR di https://app.equistasi.com) e le figure `fig_*.jpg` (tavole 3D di `img/anatomy` con i punti numerati, create da `figs.py`).
2. `python3 gen.py` crea `<protocollo>-<lingua>.html`.
3. Converti in PDF A4 con Chromium (Playwright `page.pdf({format:'A4', printBackground:true, margin:0})`).
4. Controlla che ogni pagina contenga il piè di pagina ("Rev. …"): se manca, il contenuto è troppo lungo.

I contenuti seguono i protocolli originali Equistasi (tempi di applicazione inclusi); la nota
"rivolta ai professionisti sanitari" è sostituita dall'avviso per il paziente.

La mappa dei dermatomeri (`fig_dermatomi.jpg`) è la tavola fornita da Equistasi, con la fonte indicata nel PDF (F.H. Netter, Atlante di anatomia umana, Elsevier).

## Protocollo per professionisti sanitari

`pro.py` crea `pro-dolore-it.html` (dolore muscoloscheletrico cronico, per fisioterapisti); `pro_pdf.js` lo converte in PDF A4 a impaginazione
continua con intestazione e numero di pagina: `PW=<percorso playwright> CHROMIUM=<chromium> node pro_pdf.js pro-dolore-it.html protocollo.pdf`.
Usa anche `fig_knee_meta.jpg` (creata da `figs.py`). Il PDF non è pubblicato nell'app (che contiene solo materiale per i pazienti).

## Schede Equistasi® Academy · Easy Start (professionisti)

`academy.py` crea `academy-<id>.html` (MSD, MSD ginocchio, MSD spalla, FPF, FPF ginocchio, FPF spalla, FPF muscolo-tendine-entesi, MTP) con i testi dei video Academy e lo stile di `pro.py`.
Servono `logo.png` e la cartella `img/` con le tavole dei video (`msd_*`, `msds_*`, `fpf_*`, `fpfs_*`, `gin_*`, `ent_*`, `mtp_*`). PDF:
`HEADER="EQUISTASI® ACADEMY · EASY START · PROTOCOLLO MTP" REV="Rev. 1 – dicembre 2026" node pro_pdf.js academy-mtp.html out.pdf`.
I PDF sono in `docs/academy/` e compaiono nell'app in Strumenti per il professionista › Protocolli.
