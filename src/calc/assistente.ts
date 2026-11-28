// Assistente IA locale, opzionale: parla con Ollama (https://ollama.com) in esecuzione sul PC dell'utente.
// Nessuna chiamata esce dal dispositivo: va solo verso l'endpoint locale (es. http://localhost:11434).
// FiscAI non manda MAI dati a un servizio cloud: questo modulo non fa eccezione, è solo un client verso
// un server che gira sulla stessa macchina.

export interface RispostaAssistente {
  ok: boolean;
  testo: string;
}

export interface StatoOllama {
  raggiungibile: boolean;
  modelli: string[];
  errore?: string;
}

// Verifica se Ollama è raggiungibile su questo endpoint e quali modelli ha già scaricati: così l'app
// può proporre un elenco reale invece di far scrivere a mano il nome esatto del modello (sbagliarlo,
// anche solo per la versione/dimensione, es. "llama3.2" invece di "llama3.2:3b", dà un errore 404).
export async function verificaOllama(endpoint: string): Promise<StatoOllama> {
  const url = endpoint.replace(/\/$/, '') + '/api/tags';
  try {
    const risposta = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!risposta.ok) {
      return { raggiungibile: false, modelli: [], errore: `Risposta ${risposta.status} da Ollama.` };
    }
    const dati = await risposta.json();
    const modelli: string[] = (dati.models ?? []).map((m: { name: string }) => m.name);
    return { raggiungibile: true, modelli };
  } catch (err) {
    return {
      raggiungibile: false,
      modelli: [],
      errore: `Impossibile contattare Ollama su ${endpoint}. Verifica che sia avviato (icona nella barra delle applicazioni) e riprova. Dettaglio: ${(err as Error).message}`,
    };
  }
}

const PROMPT_SISTEMA = `Sei l'assistente di FiscAI, un'app che aiuta un dipendente privato italiano (senza partita IVA)
a capire cedolini, detrazioni fiscali e scadenze. Rispondi in italiano, in modo breve e concreto.
Se la domanda riguarda la detraibilità di una spesa medica, ricorda: sono detraibili al 19% (oltre la franchigia
di 129,11€ annui) le visite specialistiche, gli esami diagnostici, i farmaci con scontrino parlante, i dispositivi
medici con marcatura CE, le prestazioni odontoiatriche, i ticket SSN, gli interventi chirurgici - sempre con
pagamento tracciabile (tranne farmaci e ticket SSN). NON sono detraibili cosmetici, integratori generici non
prescritti, trattamenti estetici non terapeutici. Se non sei sicuro di una risposta, dillo esplicitamente e
consiglia di verificare con un CAF o un commercialista: non inventare risposte categoriche su casi dubbi.`;

export interface CampiSpesaSuggeriti {
  ok: boolean;
  errore?: string;
  data?: string; // ISO date
  importo?: number;
  descrizione?: string;
  categoria?: string;
}

// Chiede all'assistente locale di leggere il testo di uno scontrino/fattura (estratto da un PDF o
// incollato a mano) e di proporre i campi della spesa medica. L'utente rivede sempre prima di salvare:
// l'IA propone, non inserisce da sola nulla di definitivo.
export async function estraiCampiSpesaMedica(
  testoDocumento: string,
  categorieValide: string[],
  endpoint: string,
  modello: string,
): Promise<CampiSpesaSuggeriti> {
  const url = endpoint.replace(/\/$/, '') + '/api/generate';
  const prompt = `Leggi questo testo di uno scontrino o fattura medica italiana e restituisci SOLO un oggetto
JSON (nessun testo prima o dopo), con questi campi esatti:
{"data": "AAAA-MM-GG oppure stringa vuota se non trovata", "importo": numero (0 se non trovato),
"descrizione": "breve descrizione, es. nome della prestazione o del negozio", "categoria": "una di queste: ${categorieValide.join(' | ')}"}

Testo del documento:
"""
${testoDocumento.slice(0, 4000)}
"""`;
  try {
    const risposta = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modello, prompt, stream: false, format: 'json' }),
    });
    if (!risposta.ok) {
      return { ok: false, errore: `Ollama ha risposto con errore ${risposta.status}. Verifica che il modello "${modello}" sia installato.` };
    }
    const dati = await risposta.json();
    const testoRisposta: string = dati.response ?? '';
    const match = testoRisposta.match(/\{[\s\S]*\}/);
    if (!match) return { ok: false, errore: 'La risposta dell\'assistente non conteneva dati riconoscibili. Riprova o inserisci i campi a mano.' };
    const campi = JSON.parse(match[0]);
    return {
      ok: true,
      data: typeof campi.data === 'string' && campi.data ? campi.data : undefined,
      importo: typeof campi.importo === 'number' ? campi.importo : undefined,
      descrizione: typeof campi.descrizione === 'string' ? campi.descrizione : undefined,
      categoria: categorieValide.includes(campi.categoria) ? campi.categoria : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      errore: `Impossibile contattare Ollama su ${endpoint}. Verifica che Ollama sia avviato sul tuo PC. Dettaglio: ${(err as Error).message}`,
    };
  }
}

export interface CampiCedolinoSuggeriti {
  ok: boolean;
  errore?: string;
  campi: Record<string, number>;
}

// Prova a trovare nel testo del cedolino i campi che il parser automatico (basato su pattern/parole
// chiave) non è riuscito a riconoscere. Usato SOLO come ripiego sui campi mancanti: non sovrascrive mai
// un campo che il parser ha già trovato, per non rischiare di correggere un dato corretto con uno sbagliato.
export async function estraiCampiCedolinoConAi(
  testoPdf: string,
  campiRichiesti: string[],
  endpoint: string,
  modello: string,
): Promise<CampiCedolinoSuggeriti> {
  if (campiRichiesti.length === 0) return { ok: true, campi: {} };
  const url = endpoint.replace(/\/$/, '') + '/api/generate';
  const prompt = `Leggi questo testo (estratto da un cedolino paga italiano, l'impaginazione del PDF originale
può risultare disordinata) e trova SOLO questi valori numerici: ${campiRichiesti.join(', ')}.
Rispondi SOLO con un oggetto JSON (nessun testo prima o dopo) con esattamente queste chiavi, valore 0 se non
trovato con certezza (non indovinare un numero a caso): {${campiRichiesti.map((c) => `"${c}": numero`).join(', ')}}

Testo del cedolino:
"""
${testoPdf.slice(0, 6000)}
"""`;
  try {
    const risposta = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modello, prompt, stream: false, format: 'json' }),
    });
    if (!risposta.ok) {
      return { ok: false, errore: `Ollama ha risposto con errore ${risposta.status}. Verifica che il modello "${modello}" sia installato.`, campi: {} };
    }
    const dati = await risposta.json();
    const testoRisposta: string = dati.response ?? '';
    const match = testoRisposta.match(/\{[\s\S]*\}/);
    if (!match) return { ok: false, errore: 'La risposta dell\'assistente non conteneva dati riconoscibili.', campi: {} };
    const grezzo = JSON.parse(match[0]);
    const campi: Record<string, number> = {};
    for (const chiave of campiRichiesti) {
      if (typeof grezzo[chiave] === 'number' && grezzo[chiave] !== 0) campi[chiave] = grezzo[chiave];
    }
    return { ok: true, campi };
  } catch (err) {
    return {
      ok: false,
      errore: `Impossibile contattare Ollama su ${endpoint}. Verifica che Ollama sia avviato sul tuo PC. Dettaglio: ${(err as Error).message}`,
      campi: {},
    };
  }
}

export interface CampiSpesaFissaSuggeriti {
  ok: boolean;
  errore?: string;
  descrizione?: string;
  importo?: number;
  dataScadenza?: string;
}

// Come estraiCampiSpesaMedica, ma per documenti di spese fisse (bollo auto, polizze assicurative...):
// propone descrizione/importo/scadenza da un testo, l'utente rivede sempre prima di salvare.
export async function estraiCampiSpesaFissa(
  testoDocumento: string,
  endpoint: string,
  modello: string,
): Promise<CampiSpesaFissaSuggeriti> {
  const url = endpoint.replace(/\/$/, '') + '/api/generate';
  const prompt = `Leggi questo testo (bollo auto, polizza assicurativa o documento di spesa simile) e
restituisci SOLO un oggetto JSON (nessun testo prima o dopo) con questi campi:
{"descrizione": "breve descrizione, es. nome della compagnia o del veicolo", "importo": numero (0 se non trovato),
"dataScadenza": "AAAA-MM-GG oppure stringa vuota se non trovata"}

Testo del documento:
"""
${testoDocumento.slice(0, 4000)}
"""`;
  try {
    const risposta = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modello, prompt, stream: false, format: 'json' }),
    });
    if (!risposta.ok) {
      return { ok: false, errore: `Ollama ha risposto con errore ${risposta.status}. Verifica che il modello "${modello}" sia installato.` };
    }
    const dati = await risposta.json();
    const testoRisposta: string = dati.response ?? '';
    const match = testoRisposta.match(/\{[\s\S]*\}/);
    if (!match) return { ok: false, errore: 'La risposta dell\'assistente non conteneva dati riconoscibili.' };
    const campi = JSON.parse(match[0]);
    return {
      ok: true,
      descrizione: typeof campi.descrizione === 'string' ? campi.descrizione : undefined,
      importo: typeof campi.importo === 'number' ? campi.importo : undefined,
      dataScadenza: typeof campi.dataScadenza === 'string' && campi.dataScadenza ? campi.dataScadenza : undefined,
    };
  } catch (err) {
    return {
      ok: false,
      errore: `Impossibile contattare Ollama su ${endpoint}. Verifica che Ollama sia avviato sul tuo PC. Dettaglio: ${(err as Error).message}`,
    };
  }
}

export async function chiediAssistente(
  domanda: string,
  endpoint: string,
  modello: string,
): Promise<RispostaAssistente> {
  const url = endpoint.replace(/\/$/, '') + '/api/generate';
  try {
    const risposta = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modello,
        prompt: `${PROMPT_SISTEMA}\n\nDomanda dell'utente: ${domanda}`,
        stream: false,
      }),
    });
    if (!risposta.ok) {
      return {
        ok: false,
        testo: `Ollama ha risposto con errore ${risposta.status}. Verifica che il modello "${modello}" sia installato (comando: ollama pull ${modello}).`,
      };
    }
    const dati = await risposta.json();
    return { ok: true, testo: dati.response ?? '(risposta vuota)' };
  } catch (err) {
    return {
      ok: false,
      testo:
        `Impossibile contattare Ollama su ${endpoint}. Verifica che: (1) Ollama sia avviato sul tuo PC; ` +
        `(2) se usi la versione online dell'app, che la variabile d'ambiente OLLAMA_ORIGINS includa ` +
        `l'indirizzo del sito (es. OLLAMA_ORIGINS=https://sabal-devops.github.io), poi riavvia Ollama. ` +
        `Dettaglio tecnico: ${(err as Error).message}`,
    };
  }
}
