"use strict";
/* Aspetto del personaggio di Anima: ritratti fotografici (persone generate con l'IA, non esistenti),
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

  window.LOOK = { OPT, LABELS, DEFAULT, parse, code, url, describe };
  // riempie tutti gli elementi .av[data-g] con la foto (data-look facoltativo)
  window.paintAvatars = function (root) {
    (root || document).querySelectorAll(".av[data-g]").forEach((n) => {
      const src = url(n.dataset.look || DEFAULT[n.dataset.g], n.dataset.g);
      let img = n.querySelector("img");
      if (!img) { img = document.createElement("img"); img.alt = ""; img.decoding = "async"; n.appendChild(img); }
      if (img.getAttribute("src") !== src) img.src = src;
    });
  };
})();
