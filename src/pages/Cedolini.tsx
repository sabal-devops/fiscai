import { useEffect, useRef, useState } from 'react';
import type { Cedolino, Profilo, ImpostazioniApp } from '../types';
import { getProfilo, listaCedolini, salvaCedolino, eliminaCedolino, trovaCedolinoPerPeriodo, nuovoId, getImpostazioni } from '../db';
import { estraiTestoPdf, estraiCampiCedolino } from '../calc/pdfParser';
import { estraiCampiCedolinoConAi } from '../calc/assistente';
import { analizzaCedolino } from '../calc/anomalie';
import { TestoEspandibile } from '../components/TestoEspandibile';
import { isOrigineLocaleOLan } from '../ambiente';

// Unici campi numerici del cedolino che ha senso chiedere all'assistente IA come ripiego: gli altri
// campi mancanti segnalati dal parser (es. "anno (trovato...)") non sono chiavi dirette di Cedolino.
const CAMPI_NUMERICI_RICHIEDIBILI_AD_AI = [
  'retribuzioneBase', 'totaleCompetenze', 'contributiInps', 'irpefTrattenuta', 'nettoPagato',
  'tfrMaturatoMese', 'imponibileFiscaleMese', 'imponibileContributivoMese', 'imponibileFiscaleCumulato',
  'irpefCumulata', 'addizionaliRegionaliComunali',
] as const;

const MESI = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

function cedolinoVuoto(): Cedolino {
  const ora = new Date();
  return {
    id: nuovoId(),
    mese: ora.getMonth() + 1,
    anno: ora.getFullYear(),
    retribuzioneBase: 0,
    straordinari: 0,
    indennita: 0,
    buoniPasto: { numero: 0, valoreUnitario: 0, tipo: 'elettronico' },
    totaleCompetenze: 0,
    contributiInps: 0,
    irpefTrattenuta: 0,
    addizionaliRegionaliComunali: 0,
    altreRitenute: 0,
    nettoPagato: 0,
    tfrMaturatoMese: 0,
    tfrAccantonatoCumulato: 0,
    tfrDestinazione: 'non_specificato',
    tfrFondoNome: '',
    imponibileFiscaleCumulato: 0,
    imponibileFiscaleMese: 0,
    imponibileContributivoMese: 0,
    irpefCumulata: 0,
    vociGrezze: [],
    fontePdf: false,
    caricatoIl: new Date().toISOString(),
    anomalie: [],
  };
}

export function Cedolini() {
  const [profilo, setProfilo] = useState<Profilo | undefined>();
  const [cedolini, setCedolini] = useState<Cedolino[]>([]);
  const [form, setForm] = useState<Cedolino | null>(null);
  const [campiMancanti, setCampiMancanti] = useState<string[]>([]);
  const [selezionato, setSelezionato] = useState<string | null>(null);
  const inputFileRef = useRef<HTMLInputElement>(null);
  const [testoPdfCorrente, setTestoPdfCorrente] = useState<string | null>(null);
  const [impostazioni, setImpostazioni] = useState<ImpostazioniApp | null>(null);
  const [aiCaricando, setAiCaricando] = useState(false);
  const [aiErrore, setAiErrore] = useState<string | null>(null);

  async function ricarica() {
    const [p, lista] = await Promise.all([getProfilo(), listaCedolini()]);
    setProfilo(p);
    setCedolini(lista);
  }

  useEffect(() => {
    ricarica();
    getImpostazioni().then(setImpostazioni);
  }, []);

  const assistenteDisponibile = !!impostazioni?.assistenteAbilitato && isOrigineLocaleOLan();
  const campiMancantiPerAi = campiMancanti.filter((c) =>
    (CAMPI_NUMERICI_RICHIEDIBILI_AD_AI as readonly string[]).includes(c),
  );

  async function completaConAi() {
    if (!impostazioni || !testoPdfCorrente || campiMancantiPerAi.length === 0) return;
    setAiCaricando(true);
    setAiErrore(null);
    const risultato = await estraiCampiCedolinoConAi(testoPdfCorrente, campiMancantiPerAi, impostazioni.assistenteEndpoint, impostazioni.assistenteModello);
    setAiCaricando(false);
    if (!risultato.ok) {
      setAiErrore(risultato.errore ?? 'Errore sconosciuto.');
      return;
    }
    const chiaviTrovate = Object.keys(risultato.campi);
    if (chiaviTrovate.length === 0) {
      setAiErrore('L\'assistente non ha trovato con certezza nessuno dei campi mancanti in questo documento.');
      return;
    }
    setForm((f) => (f ? { ...f, ...risultato.campi } : f));
    setCampiMancanti((prec) => prec.filter((c) => !chiaviTrovate.includes(c)));
  }

  async function gestisciUploadPdf(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const testo = await estraiTestoPdf(file);
      setTestoPdfCorrente(testo);
      setAiErrore(null);
      const campi = estraiCampiCedolino(testo);
      const nuovo = cedolinoVuoto();
      nuovo.fontePdf = true;
      if (campi.mese) nuovo.mese = campi.mese;
      if (campi.anno) nuovo.anno = campi.anno;
      if (campi.retribuzioneBase !== undefined) nuovo.retribuzioneBase = campi.retribuzioneBase;
      if (campi.totaleCompetenze !== undefined) nuovo.totaleCompetenze = campi.totaleCompetenze;
      if (campi.contributiInps !== undefined) nuovo.contributiInps = campi.contributiInps;
      if (campi.irpefTrattenuta !== undefined) nuovo.irpefTrattenuta = campi.irpefTrattenuta;
      if (campi.nettoPagato !== undefined) nuovo.nettoPagato = campi.nettoPagato;
      if (campi.tfrMaturatoMese !== undefined) nuovo.tfrMaturatoMese = campi.tfrMaturatoMese;
      if (campi.imponibileFiscaleMese !== undefined) nuovo.imponibileFiscaleMese = campi.imponibileFiscaleMese;
      if (campi.imponibileContributivoMese !== undefined) nuovo.imponibileContributivoMese = campi.imponibileContributivoMese;
      if (campi.imponibileFiscaleCumulato !== undefined) nuovo.imponibileFiscaleCumulato = campi.imponibileFiscaleCumulato;
      if (campi.irpefCumulata !== undefined) nuovo.irpefCumulata = campi.irpefCumulata;
      if (campi.addizionaliRegionaliComunali !== undefined) nuovo.addizionaliRegionaliComunali = campi.addizionaliRegionaliComunali;
      setCampiMancanti(campi.campiNonTrovati);
      setForm(nuovo);
    } catch (err) {
      alert('Impossibile leggere il PDF: ' + (err as Error).message + '. Puoi inserire i dati manualmente.');
      setForm(cedolinoVuoto());
    } finally {
      if (inputFileRef.current) inputFileRef.current.value = '';
    }
  }

  function apriNuovoManuale() {
    setCampiMancanti([]);
    setTestoPdfCorrente(null);
    setAiErrore(null);
    setForm(cedolinoVuoto());
  }

  function aggiornaForm<K extends keyof Cedolino>(campo: K, valore: Cedolino[K]) {
    if (!form) return;
    setForm({ ...form, [campo]: valore });
  }

  async function salva() {
    if (!form) return;
    const duplicato = await trovaCedolinoPerPeriodo(form.mese, form.anno, form.id);
    if (duplicato) {
      const sovrascrivi = confirm(
        `Esiste già un cedolino per ${MESI[form.mese - 1]} ${form.anno}. Vuoi sovrascriverlo con questi dati? (Annulla per tornare indietro senza salvare)`,
      );
      if (!sovrascrivi) return;
      await eliminaCedolino(duplicato.id);
    }
    await salvaCedolino(form);
    setForm(null);
    setCampiMancanti([]);
    ricarica();
  }

  async function elimina(id: string) {
    if (!confirm('Eliminare questo cedolino?')) return;
    await eliminaCedolino(id);
    ricarica();
  }

  const cedolinoSelezionato = cedolini.find((c) => c.id === selezionato);
  const indiceSelezionato = cedolinoSelezionato ? cedolini.findIndex((c) => c.id === cedolinoSelezionato.id) : -1;
  const precedente = indiceSelezionato > 0 ? cedolini[indiceSelezionato - 1] : undefined;
  const anomalieSelezionato = cedolinoSelezionato ? analizzaCedolino(profilo, cedolinoSelezionato, precedente) : [];

  return (
    <div>
      {!form && (
        <div className="card">
          <div className="toolbar">
            <h2 style={{ margin: 0 }}>Cedolini caricati</h2>
            <div className="row-actions">
              <input ref={inputFileRef} type="file" accept="application/pdf" style={{ display: 'none' }} onChange={gestisciUploadPdf} />
              <button className="secondary" onClick={() => inputFileRef.current?.click()}>Carica PDF</button>
              <button className="primary" onClick={apriNuovoManuale}>+ Inserisci manualmente</button>
            </div>
          </div>
          {cedolini.length === 0 && <div className="empty-state">Nessun cedolino caricato finora.</div>}
          {cedolini.length > 0 && (
            <div className="timeline">
              {[...cedolini].reverse().map((c) => (
                <div
                  key={c.id}
                  className={selezionato === c.id ? 'timeline-item timeline-item-attivo' : 'timeline-item'}
                  onClick={() => setSelezionato(selezionato === c.id ? null : c.id)}
                >
                  <div className="timeline-item-header">
                    <div>
                      <div className="timeline-item-mese">{MESI[c.mese - 1]} {c.anno}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                        Lordo €{c.totaleCompetenze.toFixed(2)} · {c.fontePdf ? 'da PDF' : 'inserito a mano'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                      <div className="timeline-item-netto">€{c.nettoPagato.toFixed(2)}</div>
                      <div className="row-actions">
                        <button className="secondary" onClick={(e) => { e.stopPropagation(); setForm(c); }}>Modifica</button>
                        <button className="danger-text" onClick={(e) => { e.stopPropagation(); elimina(c.id); }}>Elimina</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {cedolinoSelezionato && !form && (
        <div className="card">
          <h2>Verifica {MESI[cedolinoSelezionato.mese - 1]} {cedolinoSelezionato.anno}</h2>
          {anomalieSelezionato.length === 0 && <div className="badge ok">Nessuna anomalia rilevata</div>}
          {anomalieSelezionato.map((a, i) => (
            <TestoEspandibile key={i} testo={a} className="anomalia" />
          ))}
          <button className="secondary" style={{ marginTop: 12 }} onClick={() => setSelezionato(null)}>Chiudi</button>
        </div>
      )}

      {form && (
        <div className="card">
          <h2>{form.fontePdf ? 'Dati estratti dal PDF (verifica e completa)' : 'Inserisci cedolino'}</h2>
          {campiMancanti.length > 0 && (
            <div className="anomalia">
              Campi non trovati automaticamente nel PDF, da inserire manualmente: {campiMancanti.join(', ')}
            </div>
          )}
          {campiMancantiPerAi.length > 0 && assistenteDisponibile && (
            <div style={{ margin: '8px 0' }}>
              <button className="secondary" onClick={completaConAi} disabled={aiCaricando}>
                {aiCaricando ? 'Sto leggendo...' : `Prova a completare con l'AI (${campiMancantiPerAi.length} campi)`}
              </button>
              {aiErrore && <div className="anomalia" style={{ marginTop: 8 }}>{aiErrore}</div>}
            </div>
          )}
          {campiMancantiPerAi.length > 0 && !assistenteDisponibile && (
            <p className="card-sottotitolo">
              Suggerimento: abilitando l'assistente IA locale (pagina "Assistente IA") puoi provare a fargli
              completare questi campi mancanti.
            </p>
          )}
          <div className="form-grid">
            <div className="field">
              <label>Mese</label>
              <select value={form.mese} onChange={(e) => aggiornaForm('mese', parseInt(e.target.value, 10))}>
                {MESI.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Anno</label>
              <input type="number" value={form.anno} onChange={(e) => aggiornaForm('anno', parseInt(e.target.value, 10) || form.anno)} />
            </div>
            <div className="field">
              <label>Retribuzione base (€)</label>
              <input type="number" value={form.retribuzioneBase} onChange={(e) => aggiornaForm('retribuzioneBase', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Straordinari (€)</label>
              <input type="number" value={form.straordinari} onChange={(e) => aggiornaForm('straordinari', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Totale competenze (€)</label>
              <input type="number" value={form.totaleCompetenze} onChange={(e) => aggiornaForm('totaleCompetenze', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Contributi INPS (€)</label>
              <input type="number" value={form.contributiInps} onChange={(e) => aggiornaForm('contributiInps', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>IRPEF trattenuta nel mese (€)</label>
              <input type="number" value={form.irpefTrattenuta} onChange={(e) => aggiornaForm('irpefTrattenuta', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>IRPEF cumulata da inizio anno (€)</label>
              <input type="number" value={form.irpefCumulata} onChange={(e) => aggiornaForm('irpefCumulata', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Imponibile fiscale del mese (€)</label>
              <input type="number" value={form.imponibileFiscaleMese} onChange={(e) => aggiornaForm('imponibileFiscaleMese', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Imponibile fiscale cumulato (€)</label>
              <input type="number" value={form.imponibileFiscaleCumulato} onChange={(e) => aggiornaForm('imponibileFiscaleCumulato', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Imponibile contributivo (INPS) del mese (€)</label>
              <input type="number" value={form.imponibileContributivoMese} onChange={(e) => aggiornaForm('imponibileContributivoMese', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Addizionali regionali/comunali trattenute (€)</label>
              <input type="number" value={form.addizionaliRegionaliComunali} onChange={(e) => aggiornaForm('addizionaliRegionaliComunali', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Netto pagato (€)</label>
              <input type="number" value={form.nettoPagato} onChange={(e) => aggiornaForm('nettoPagato', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>TFR maturato nel mese (€)</label>
              <input type="number" value={form.tfrMaturatoMese} onChange={(e) => aggiornaForm('tfrMaturatoMese', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>TFR accantonato cumulato (€)</label>
              <input type="number" value={form.tfrAccantonatoCumulato} onChange={(e) => aggiornaForm('tfrAccantonatoCumulato', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Destinazione del TFR di questo mese</label>
              <select value={form.tfrDestinazione} onChange={(e) => aggiornaForm('tfrDestinazione', e.target.value as Cedolino['tfrDestinazione'])}>
                <option value="non_specificato">Non indicato sul cedolino</option>
                <option value="tesoreria">Resta in azienda (Tesoreria)</option>
                <option value="fondo_complementare">Fondo di previdenza complementare</option>
              </select>
            </div>
            {form.tfrDestinazione === 'fondo_complementare' && (
              <div className="field">
                <label>Nome del fondo (es. Cometa)</label>
                <input value={form.tfrFondoNome} onChange={(e) => aggiornaForm('tfrFondoNome', e.target.value)} />
              </div>
            )}
            <div className="field">
              <label>Buoni pasto - numero</label>
              <input type="number" value={form.buoniPasto.numero} onChange={(e) => aggiornaForm('buoniPasto', { ...form.buoniPasto, numero: parseInt(e.target.value, 10) || 0 })} />
            </div>
            <div className="field">
              <label>Buoni pasto - valore unitario (€)</label>
              <input type="number" value={form.buoniPasto.valoreUnitario} onChange={(e) => aggiornaForm('buoniPasto', { ...form.buoniPasto, valoreUnitario: parseFloat(e.target.value) || 0 })} />
            </div>
            <div className="field">
              <label>Buoni pasto - tipo</label>
              <select value={form.buoniPasto.tipo} onChange={(e) => aggiornaForm('buoniPasto', { ...form.buoniPasto, tipo: e.target.value as 'cartaceo' | 'elettronico' })}>
                <option value="elettronico">Elettronico</option>
                <option value="cartaceo">Cartaceo</option>
              </select>
            </div>
          </div>
          <div className="toolbar" style={{ marginTop: 16 }}>
            <button className="secondary" onClick={() => { setForm(null); setCampiMancanti([]); }}>Annulla</button>
            <button className="primary" onClick={salva}>Salva cedolino</button>
          </div>
        </div>
      )}
    </div>
  );
}
