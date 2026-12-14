// GENERATO da tools/sito/build.py a partire da sito/js/catalogo.js: non modificare a mano.
type V = { label: string; cents: number; titolo: string };
type P = { id: string; nome: string; noleggio: boolean; spedire: boolean; sped: string; varianti: Record<string, V> };
export const CATALOGO: Record<string, P> = {
 "noleggio": {
  "id": "noleggio",
  "nome": "Noleggio Equistasi® · 4 dispositivi Silicon",
  "noleggio": true,
  "spedire": true,
  "sped": "noleggio",
  "varianti": {
   "10": {
    "label": "10 giorni",
    "cents": 13400,
    "titolo": "Noleggio Equistasi® · 4 dispositivi Silicon · 10 giorni"
   },
   "30": {
    "label": "30 giorni",
    "cents": 28500,
    "titolo": "Noleggio Equistasi® · 4 dispositivi Silicon · 30 giorni"
   },
   "41": {
    "label": "41 giorni",
    "cents": 38950,
    "titolo": "Noleggio Equistasi® · 4 dispositivi Silicon · 41 giorni"
   },
   "60": {
    "label": "60 giorni",
    "cents": 52500,
    "titolo": "Noleggio Equistasi® · 4 dispositivi Silicon · 60 giorni"
   },
   "90": {
    "label": "90 giorni",
    "cents": 66600,
    "titolo": "Noleggio Equistasi® · 4 dispositivi Silicon · 90 giorni"
   }
  }
 },
 "silicon": {
  "id": "silicon",
  "nome": "Equistasi® Silicon",
  "noleggio": false,
  "spedire": true,
  "sped": "assicurata",
  "varianti": {
   "1": {
    "label": "1 dispositivo",
    "cents": 59800,
    "titolo": "Equistasi® Silicon · 1 dispositivo"
   },
   "3": {
    "label": "Kit da 3",
    "cents": 179400,
    "titolo": "Equistasi® Silicon · Kit da 3"
   }
  }
 },
 "progel": {
  "id": "progel",
  "nome": "Equistasi® Pro_Gel",
  "noleggio": false,
  "spedire": true,
  "sped": "assicurata",
  "varianti": {
   "1": {
    "label": "1 dispositivo",
    "cents": 23500,
    "titolo": "Equistasi® Pro_Gel · 1 dispositivo"
   },
   "3": {
    "label": "Kit da 3",
    "cents": 70500,
    "titolo": "Equistasi® Pro_Gel · Kit da 3"
   }
  }
 },
 "cerotti": {
  "id": "cerotti",
  "nome": "Cerotti impermeabili",
  "noleggio": false,
  "spedire": true,
  "sped": "standard",
  "varianti": {
   "25": {
    "label": "25 pezzi",
    "cents": 900,
    "titolo": "Cerotti impermeabili · 25 pezzi"
   },
   "50": {
    "label": "50 pezzi",
    "cents": 1500,
    "titolo": "Cerotti impermeabili · 50 pezzi"
   },
   "300": {
    "label": "6 × 50 pezzi",
    "cents": 9000,
    "titolo": "Cerotti impermeabili · 6 × 50 pezzi"
   }
  }
 },
 "tnt": {
  "id": "tnt",
  "nome": "Cerotti in TNT",
  "noleggio": false,
  "spedire": true,
  "sped": "standard",
  "varianti": {
   "25": {
    "label": "25 pezzi",
    "cents": 900,
    "titolo": "Cerotti in TNT · 25 pezzi"
   },
   "150": {
    "label": "6 × 25 pezzi",
    "cents": 5400,
    "titolo": "Cerotti in TNT · 6 × 25 pezzi"
   }
  }
 },
 "tnt-rocchetti": {
  "id": "tnt-rocchetti",
  "nome": "Cerotti in rocchetto TNT",
  "noleggio": false,
  "spedire": true,
  "sped": "standard",
  "varianti": {
   "3": {
    "label": "3 rocchetti",
    "cents": 1299,
    "titolo": "Cerotti in rocchetto TNT"
   }
  }
 },
 "taschine": {
  "id": "taschine",
  "nome": "Taschine di protezione Pro_Gel",
  "noleggio": false,
  "spedire": true,
  "sped": "standard",
  "varianti": {
   "1": {
    "label": "120 taschine",
    "cents": 1160,
    "titolo": "Taschine di protezione Pro_Gel"
   }
  }
 },
 "custodia-pelle": {
  "id": "custodia-pelle",
  "nome": "Custodia in pelle",
  "noleggio": false,
  "spedire": true,
  "sped": "standard",
  "varianti": {
   "1": {
    "label": "Custodia",
    "cents": 2460,
    "titolo": "Custodia in pelle"
   }
  }
 },
 "custodia-plastica": {
  "id": "custodia-plastica",
  "nome": "Custodia in plastica con vani",
  "noleggio": false,
  "spedire": true,
  "sped": "standard",
  "varianti": {
   "1": {
    "label": "Custodia",
    "cents": 1249,
    "titolo": "Custodia in plastica con vani"
   }
  }
 },
 "equicare-acquisto": {
  "id": "equicare-acquisto",
  "nome": "EquiCare+ Acquisto",
  "noleggio": false,
  "spedire": false,
  "sped": "standard",
  "varianti": {
   "gel": {
    "label": "Kit Pro_Gel",
    "cents": 7000,
    "titolo": "EquiCare+ Acquisto · Kit Pro_Gel"
   },
   "silicon": {
    "label": "Kit Silicon",
    "cents": 9900,
    "titolo": "EquiCare+ Acquisto · Kit Silicon"
   }
  }
 },
 "equicare": {
  "id": "equicare",
  "nome": "EquiCare+ Noleggio",
  "noleggio": false,
  "spedire": false,
  "sped": "standard",
  "varianti": {
   "1": {
    "label": "Per tutto il noleggio",
    "cents": 7000,
    "titolo": "EquiCare+ Noleggio"
   }
  }
 },
 "ritiro": {
  "id": "ritiro",
  "nome": "Ritiro a domicilio",
  "noleggio": false,
  "spedire": false,
  "sped": "standard",
  "varianti": {
   "1": {
    "label": "Ritiro",
    "cents": 2699,
    "titolo": "Ritiro a domicilio"
   }
  }
 },
 "calibrazione": {
  "id": "calibrazione",
  "nome": "Servizio di calibrazione",
  "noleggio": false,
  "spedire": true,
  "sped": "calibrazione",
  "varianti": {
   "1": {
    "label": "Per cliente",
    "cents": 9760,
    "titolo": "Servizio di calibrazione"
   }
  }
 },
 "corso-primary": {
  "id": "corso-primary",
  "nome": "Corso Primary Equistasi®",
  "noleggio": false,
  "spedire": false,
  "sped": "standard",
  "varianti": {
   "1": {
    "label": "Corso",
    "cents": 11000,
    "titolo": "Corso Primary Equistasi®"
   }
  }
 },
 "tutor": {
  "id": "tutor",
  "nome": "Tutor Virtuale Equistasi®",
  "noleggio": false,
  "spedire": false,
  "sped": "standard",
  "varianti": {
   "1": {
    "label": "Accesso",
    "cents": 1500,
    "titolo": "Tutor Virtuale Equistasi®"
   }
  }
 }
};
// Spese di spedizione: una riga per ogni tipo di spedizione presente nell ordine
export const SPEDIZIONE: Record<string, { label: string; cents: number }> = {
 "noleggio": {
  "label": "Spedizione del noleggio (corriere espresso 24/48 ore)",
  "cents": 2290
 },
 "assicurata": {
  "label": "Spedizione assicurata dei dispositivi",
  "cents": 2699
 },
 "standard": {
  "label": "Spedizione standard degli accessori",
  "cents": 899
 },
 "calibrazione": {
  "label": "Ritiro per la calibrazione e spedizione dopo la calibrazione",
  "cents": 5398
 }
};
