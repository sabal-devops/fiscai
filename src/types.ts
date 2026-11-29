// Tipi condivisi dell'applicazione FiscAI

export interface FamiliareACarico {
  id: string;
  relazione: 'coniuge' | 'figlio' | 'altro';
  mesiACarico: number; // 1-12, per calcolo detrazioni pro-rata
}

export interface Immobile {
  id: string;
  descrizione: string;
  uso: 'abitazione_principale' | 'altro';
  rendita: number;
}

export interface Mutuo {
  attivo: boolean;
  interessiAnnui: number;
  tipo: 'prima_casa' | 'altro';
}

export interface Finanziamento {
  id: string;
  descrizione: string; // es. "Finanziamento auto"
  rataMensile: number;
  importoTotaleFinanziato: number;
  dataInizio: string; // ISO date
  dataFinePrevista: string; // ISO date, quando finisce di pagare le rate
  note: string;
}

export interface Profilo {
  // Anagrafica
  nome: string;
  cognome: string;
  codiceFiscale: string;
  comuneResidenza: string;

  // Contratto di lavoro
  datoreLavoro: string;
  ccnl: string; // es. "Metalmeccanici Industria"
  livello: string; // es. "B3"
  dataAssunzione: string; // ISO date
  ral: number; // retribuzione annua lorda
  mensilita: number; // 12, 13, 14
  buoniPastoAttesiAlGiorno: number; // quanti buoni pasto ti aspetti di maturare per ogni giorno lavorato (es. 1); 0 se non previsti

  // Familiari e immobili (per detrazioni/scadenzario)
  familiariACarico: FamiliareACarico[];
  immobili: Immobile[];
  mutuo: Mutuo;
  affittoMensile: number; // 0 se non in affitto; utile per avere un quadro completo delle spese fisse, non dà detrazioni dirette nel regime ordinario
  finanziamenti: Finanziamento[]; // rate di prestiti/finanziamenti (es. auto): solo per tenerne traccia, non ha effetti fiscali diretti
  // Fondo sanitario integrativo (es. welfare aziendale, "Blue Assistance"): se impostato, FiscAI ricorda
  // di fare richiesta di rimborso per ogni spesa medica non ancora richiesta (vedi SpesaMedica.rimborsoRichiesto).
  fondoSanitarioNome: string;

  // Aliquote addizionali IRPEF (facoltative, dipendono dal comune/regione di domicilio fiscale).
  // Se non conosciute, lasciare a 0: la verifica sulle addizionali verrà saltata e segnalata come non disponibile.
  addizionaleRegionalePct: number;
  addizionaleComunalePct: number;


  aggiornatoIl: string;
}

export interface VoceCedolino {
  codice: string;
  descrizione: string;
  natura: 'competenza' | 'ritenuta' | 'informativa';
  importo: number;
}

export interface Cedolino {
  id: string;
  mese: number; // 1-12
  anno: number;
  // Voci principali riconosciute
  retribuzioneBase: number;
  straordinari: number;
  indennita: number;
  buoniPasto: { numero: number; valoreUnitario: number; tipo: 'cartaceo' | 'elettronico' };
  totaleCompetenze: number;
  contributiInps: number;
  irpefTrattenuta: number;
  addizionaliRegionaliComunali: number;
  altreRitenute: number;
  nettoPagato: number;
  tfrMaturatoMese: number;
  tfrAccantonatoCumulato: number;
  // Dove va il TFR maturato questo mese: in azienda (Tesoreria) o verso un fondo di previdenza
  // complementare (es. Cometa per i metalmeccanici). Si legge direttamente dal cedolino quando
  // compare la relativa voce; finché non compare, lasciare 'non_specificato'.
  tfrDestinazione: 'tesoreria' | 'fondo_complementare' | 'non_specificato';
  tfrFondoNome: string; // es. "Cometa", vuoto se tfrDestinazione non è 'fondo_complementare'
  imponibileFiscaleCumulato: number; // da inizio anno
  imponibileFiscaleMese: number;
  imponibileContributivoMese: number; // base INPS del mese: spesso diversa dall'imponibile fiscale (es. per il F.do sanitario)
  irpefCumulata: number; // trattenuta cumulata da inizio anno
  vociGrezze: VoceCedolino[]; // tutte le voci letti dal PDF o inserite manualmente
  fontePdf: boolean;
  caricatoIl: string;
  anomalie: string[]; // calcolate, non salvate manualmente
}

// Un singolo turno/evento su un giorno preciso: modo più semplice e naturale di inserire le presenze,
// giorno per giorno, invece di dover sommare a mente i totali del mese. I totali mensili di Presenza
// vengono poi calcolati automaticamente da questi turni (vedi calc/presenze.ts, aggregaGiorni).
export interface TurnoGiornaliero {
  id: string;
  data: string; // ISO date del giorno specifico
  tipo:
    | 'ordinario'
    | 'straordinario_feriale'
    | 'straordinario_festivo'
    | 'straordinario_notturno'
    | 'reperibilita_passiva'
    | 'ferie'
    | 'rol'
    | 'malattia';
  oraInizio: string; // "HH:MM", usato per ordinario/straordinario/rol per calcolare le ore
  oraFine: string;
  importoComunicato: number; // solo per 'reperibilita_passiva': l'importo esatto comunicato dall'azienda
  note: string;
}

export interface Presenza {
  id: string;
  mese: number;
  anno: number;
  oreOrdinarieLavorate: number;
  giorniAssenzaMalattia: number;
  giorniFerie: number;
  oreRol: number;
  oreStraordinarioFeriale: number;
  oreStraordinarioFestivo: number;
  oreStraordinarioNotturno: number;
  // Reperibilità: l'azienda comunica via email l'importo esatto spettante per il mese (non va stimato con
  // una formula). "riferimento" è facoltativo, utile per ritrovare l'email originale (es. progetto/WBS).
  reperibilitaImportoComunicato: number;
  reperibilitaRiferimento: string;
  note: string;
  // Se valorizzato, i campi sopra (ore/giorni) vengono calcolati automaticamente da questi turni
  // giorno per giorno tramite il calendario, invece di essere inseriti a mano.
  giorni: TurnoGiornaliero[];
}

export interface DocumentoContrattuale {
  id: string;
  tipo: 'contratto_individuale' | 'ccnl' | 'cu' | 'altro';
  nomeFile: string;
  caricatoIl: string;
  testoEstratto: string; // testo grezzo estratto dal PDF, per riferimento/ricerca
  note: string;
}

export interface SpesaMedica {
  id: string;
  data: string; // ISO date
  importo: number;
  descrizione: string;
  categoria: string;
  rimborsatoDaFondoSanitario: number; // importo già rimborsato da un fondo sanitario integrativo (es. welfare aziendale):
  // la parte rimborsata NON è detraibile nel 730, solo l'eventuale residuo pagato di tasca propria.
  rimborsoRichiesto: boolean; // hai già fatto la richiesta di rimborso al fondo sanitario per questa spesa?
}

// Spese fisse/ricorrenti non legate al lavoro (bollo auto, assicurazioni...): tenute separate dalle
// spese mediche perché non danno detrazione 730, ma vanno comunque monitorate e pagate per tempo.
export interface SpesaFissa {
  id: string;
  tipo: 'bollo_auto' | 'assicurazione_auto' | 'assicurazione_casa' | 'altro';
  descrizione: string;
  importo: number;
  dataScadenza: string; // ISO date: entro quando va pagata
  pagato: boolean;
  ricorrenzaAnnuale: boolean; // es. il bollo auto si ripresenta ogni anno
  note: string;
}

export interface Scadenza {
  id: string;
  titolo: string;
  descrizione: string;
  azione: string; // cosa fare esattamente, in modo operativo (es. "Scarica la CU dal portale aziendale")
  destinatario: string; // a chi/dove va consegnato o dove si esegue (es. "CAF di fiducia", "Cassetto Fiscale AdE")
  dataScadenza: string; // ISO date
  ricorrenzaAnnuale: boolean;
  anticipiGiorni: number[]; // es. [30, 15, 7]
  completata: boolean;
  categoria: 'dichiarativo' | 'versamento' | 'altro';
}

export interface ImpostazioniApp {
  id: 'singleton';
  annoFiscaleCorrente: number;
  // Assistente IA locale (opzionale, via Ollama in esecuzione sul PC dell'utente).
  // Nessuna chiamata lascia il dispositivo: va solo verso http://localhost, mai verso un servizio esterno.
  assistenteAbilitato: boolean;
  assistenteEndpoint: string; // es. http://localhost:11434
  assistenteModello: string; // es. llama3.2
}
