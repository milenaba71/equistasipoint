// GENERATO da tools/sito/build.py a partire da sito/js/catalogo.js: non modificare a mano.
type V = { label: string; cents: number; titolo: string };
type P = { id: string; nome: string; noleggio: boolean; spedire: boolean; varianti: Record<string, V> };
export const CATALOGO: Record<string, P> = {
 "noleggio": {
  "id": "noleggio",
  "nome": "Noleggio Equistasi® · 4 dispositivi Silicon",
  "noleggio": true,
  "spedire": true,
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
   },
   "roll": {
    "label": "3 rocchetti da 5 m",
    "cents": 1299,
    "titolo": "Cerotti in TNT · 3 rocchetti da 5 m"
   }
  }
 },
 "taschine": {
  "id": "taschine",
  "nome": "Taschine di protezione Pro_Gel",
  "noleggio": false,
  "spedire": true,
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
  "varianti": {
   "1": {
    "label": "Custodia",
    "cents": 1249,
    "titolo": "Custodia in plastica con vani"
   }
  }
 },
 "equicare": {
  "id": "equicare",
  "nome": "EQUICARE",
  "noleggio": false,
  "spedire": true,
  "varianti": {
   "1": {
    "label": "Opzione",
    "cents": 7000,
    "titolo": "EQUICARE"
   }
  }
 },
 "ritiro": {
  "id": "ritiro",
  "nome": "Ritiro a domicilio",
  "noleggio": false,
  "spedire": true,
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
  "varianti": {
   "1": {
    "label": "Accesso",
    "cents": 1500,
    "titolo": "Tutor Virtuale Equistasi®"
   }
  }
 },
 "reset": {
  "id": "reset",
  "nome": "Reset termico dispositivi a noleggio",
  "noleggio": false,
  "spedire": true,
  "varianti": {
   "1": {
    "label": "Per dispositivo",
    "cents": 9760,
    "titolo": "Reset termico dispositivi a noleggio"
   }
  }
 }
};
export const SPEDIZIONE = {"label": "Spedizione in Italia", "cents": 0};
