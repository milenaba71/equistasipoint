"use strict";
/* Aspetto del personaggio di ELYOU: ritratti fotografici (persone generate con l'IA, non esistenti),
   uno per ogni combinazione di caratteristiche, nella cartella volti/.
   Codice dell'aspetto: "f-35-castani-lunghi-azzurri" (donna) o "m-50-neri-corti-barba-verdi" (uomo).
   I codici salvati prima dell'età ("f-castani-lunghi-azzurri") valgono come 35 anni. */
(function () {
  const OPT = {
    f: {
      eta: [["25", "25"], ["35", "35"], ["50", "50"]],
      capelli: [["castani", "Castani"], ["biondi", "Biondi"], ["neri", "Neri"], ["rossi", "Rossi"]],
      lunghezza: [["corti", "Corti"], ["medi", "Medi"], ["lunghi", "Lunghi"]],
      occhi: [["azzurri", "Azzurri"], ["verdi", "Verdi"], ["marroni", "Marroni"]],
    },
    m: {
      eta: [["25", "25"], ["35", "35"], ["50", "50"]],
      capelli: [["castani", "Castani"], ["biondi", "Biondi"], ["neri", "Neri"], ["brizzolati", "Brizzolati"]],
      lunghezza: [["corti", "Corti"], ["medi", "Medi"]],
      viso: [["rasato", "Rasato"], ["barba", "Barba"], ["baffi", "Baffi"]],
      occhi: [["azzurri", "Azzurri"], ["verdi", "Verdi"], ["marroni", "Marroni"]],
    },
  };
  const LABELS = { eta: "Età", capelli: "Capelli", lunghezza: "Lunghezza", viso: "Barba e baffi", occhi: "Occhi" };
  const DEFAULT = { f: "f-35-castani-lunghi-azzurri", m: "m-35-castani-corti-barba-marroni" };

  // codice → {g, capelli, lunghezza, viso?, occhi}; codici non validi → aspetto predefinito
  function parse(code, g) {
    const p = String(code || "").split("-");
    if (p.length > 1 && !/^\d+$/.test(p[1])) p.splice(1, 0, "35"); // codice senza età
    const gg = p[0] === "m" || p[0] === "f" ? p[0] : (g === "m" ? "m" : "f");
    const keys = Object.keys(OPT[gg]);
    const d = DEFAULT[gg].split("-");
    const out = { g: gg };
    keys.forEach((k, i) => {
      const v = p[0] === gg ? p[i + 1] : undefined;
      out[k] = OPT[gg][k].some((o) => o[0] === v) ? v : d[i + 1];
    });
    return out;
  }
  const code = (o) => [o.g].concat(Object.keys(OPT[o.g]).map((k) => o[k])).join("-");
  const url = (c, g) => "volti/" + code(parse(c, g)) + ".jpg";

  // Descrizione in italiano per il prompt del personaggio
  function describe(c, g) {
    const o = parse(c, g), f = o.g === "f";
    const len = { corti: "corti", medi: f ? "di media lunghezza" : "un po' lunghi e mossi", lunghi: "lunghi" }[o.lunghezza];
    const viso = { rasato: "il viso ben rasato", barba: "la barba curata", baffi: "i baffi" }[o.viso];
    const anni = o.capelli === "brizzolati" && o.eta === "35" ? "45" : o.eta;
    return `circa ${anni} anni, capelli ${o.capelli} ${len}, occhi ${o.occhi}` + (viso ? ", " + viso : "");
  }

  const vurl = (c, g, k) => "volti/v/" + code(parse(c, g)) + "-" + k + ".mp4";
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Ritratto vivo (elementi con data-live): due brevi video in loop sopra la foto,
  // «a» = in ascolto (respira, sbatte le palpebre, sorride), «p» = mentre parla.
  // Si passa da uno all'altro quando l'elemento ha la classe .talking; se i video
  // non ci sono o non partono, resta la foto.
  function live(n, src) {
    if (still) return;
    let box = n.querySelector(".live");
    if (!box) {
      box = document.createElement("span"); box.className = "live";
      box.innerHTML = '<video class="va" muted playsinline loop preload="auto"></video><video class="vp" muted playsinline loop preload="auto"></video>';
      n.appendChild(box);
      box.querySelectorAll("video").forEach((v) => {
        v.addEventListener("playing", () => v.classList.add("ok"));
        v.addEventListener("error", () => v.classList.remove("ok"));
      });
      new MutationObserver(() => sync(n)).observe(n, { attributes: true, attributeFilter: ["class"] });
    }
    const [va, vp] = box.querySelectorAll("video");
    if (va.getAttribute("src") !== src.a) {
      va.classList.remove("ok"); vp.classList.remove("ok");
      va.src = src.a; vp.src = src.p;
    }
    sync(n);
  }
  function sync(n) {
    const box = n.querySelector(".live"); if (!box) return;
    const [va, vp] = box.querySelectorAll("video");
    const talk = n.classList.contains("talking");
    n.classList.toggle("speaking", talk);
    const play = (v) => { const r = v.play(); if (r && r.catch) r.catch(() => {}); };
    if (talk) { vp.currentTime = 0; play(vp); } else { vp.pause(); }
    play(va);
  }

  // Foto caricata dall'utente: codice "foto-f-<versione>" o "foto-m-<versione>".
  // L'immagine (un URL blob/data) la imposta l'app in LOOK.photo; senza, si vede il volto predefinito.
  const isPhoto = (c) => /^foto-/.test(String(c || ""));
  const photoG = (c, g) => (String(c).split("-")[1] === "m" ? "m" : (g === "m" ? "m" : "f"));

  // Babbo Natale: codice "natale", un volto suo (volti/natale.jpg, volti/v/natale-a.mp4 e -p.mp4).
  // Si può scegliere solo nel periodo delle feste (dal 1° dicembre al 6 gennaio); chi l'ha già scelto lo tiene.
  const SANTA = "natale";
  const isSanta = (c) => c === SANTA;
  const season = (d) => { d = d || new Date(); return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6); };

  window.LOOK = { OPT, LABELS, DEFAULT, parse, code, url, describe, isPhoto, SANTA, isSanta, season, photo: "" };
  // riempie tutti gli elementi .av[data-g] con la foto (data-look facoltativo)
  window.paintAvatars = function (root) {
    (root || document).querySelectorAll(".av[data-g]").forEach((n) => {
      let c = n.dataset.look || DEFAULT[n.dataset.g];
      if (isSanta(c)) {
        n.classList.remove("own");
        let im = n.querySelector("img");
        if (!im) { im = document.createElement("img"); im.alt = ""; im.decoding = "async"; n.appendChild(im); }
        if (im.getAttribute("src") !== "volti/natale.jpg") im.src = "volti/natale.jpg";
        const bx = n.querySelector(".live"); if (bx) bx.hidden = false;
        if ("live" in n.dataset) live(n, { a: "volti/v/natale-a.mp4", p: "volti/v/natale-p.mp4" });
        return;
      }
      const own = isPhoto(c) && !!window.LOOK.photo;
      if (isPhoto(c) && !own) c = DEFAULT[photoG(c, n.dataset.g)];
      n.classList.toggle("own", own);
      const src = own ? window.LOOK.photo : url(c, n.dataset.g);
      let img = n.querySelector("img");
      if (!img) { img = document.createElement("img"); img.alt = ""; img.decoding = "async"; n.appendChild(img); }
      if (img.getAttribute("src") !== src) img.src = src;
      const box = n.querySelector(".live");
      if (own) { if (box) box.hidden = true; n.classList.toggle("speaking", n.classList.contains("talking")); }
      else if ("live" in n.dataset) { if (box) box.hidden = false; live(n, { a: vurl(c, n.dataset.g, "a"), p: vurl(c, n.dataset.g, "p") }); }
    });
  };
})();
