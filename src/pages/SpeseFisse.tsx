import { useEffect, useRef, useState } from 'react';
import type { SpesaFissa, ImpostazioniApp } from '../types';
import { listaSpeseFisse, salvaSpesaFissa, eliminaSpesaFissa, nuovoId, getImpostazioni } from '../db';
import { estraiCampiSpesaFissa, type CampiSpesaFissaSuggeriti } from '../calc/assistente';
import { estraiTestoPdf } from '../calc/pdfParser';
import { isOrigineLocaleOLan } from '../ambiente';

const ETICHETTA_TIPO: Record<SpesaFissa['tipo'], string> = {
  bollo_auto: 'Bollo auto',
  assicurazione_auto: 'Assicurazione auto',
  assicurazione_casa: 'Assicurazione casa',
  altro: 'Altro',
};

function spesaFissaVuota(): SpesaFissa {
  return {
    id: nuovoId(),
    tipo: 'bollo_auto',
    descrizione: '',
    importo: 0,
    dataScadenza: new Date().toISOString().slice(0, 10),
    pagato: false,
    ricorrenzaAnnuale: true,
    note: '',
  };
}

export function SpeseFisse() {
  const [spese, setSpese] = useState<SpesaFissa[]>([]);
  const [form, setForm] = useState<SpesaFissa | null>(null);
  const [impostazioni, setImpostazioni] = useState<ImpostazioniApp | null>(null);
  const [aiAperta, setAiAperta] = useState(false);
  const [testoDaAnalizzare, setTestoDaAnalizzare] = useState('');
  const [analizzando, setAnalizzando] = useState(false);
  const [suggerimentoAi, setSuggerimentoAi] = useState<CampiSpesaFissaSuggeriti | null>(null);
  const [fileDocumento, setFileDocumento] = useState<File | null>(null);
  const inputFileRef = useRef<HTMLInputElement>(null);

  async function ricarica() {
    setSpese(await listaSpeseFisse());
  }
  useEffect(() => { ricarica(); getImpostazioni().then(setImpostazioni); }, []);

  const assistenteDisponibile = !!impostazioni?.assistenteAbilitato && isOrigineLocaleOLan();

  function aggiorna<K extends keyof SpesaFissa>(campo: K, valore: SpesaFissa[K]) {
    if (!form) return;
    setForm({ ...form, [campo]: valore });
  }

  async function salva() {
    if (!form) return;
    await salvaSpesaFissa(form);
    setForm(null);
    ricarica();
  }

  async function elimina(id: string) {
    if (!confirm('Eliminare questa voce?')) return;
    await eliminaSpesaFissa(id);
    ricarica();
  }

  function apriNuova() {
    setForm(spesaFissaVuota());
    setFileDocumento(null);
    setTestoDaAnalizzare('');
    setSuggerimentoAi(null);
  }

  async function leggiTestoDalFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileDocumento(file);
    try {
      const testo = await estraiTestoPdf(file);
      setTestoDaAnalizzare(testo);
    } catch {
      alert('Non riesco a leggere il testo da questo file. Incolla il testo a mano, oppure compila i campi manualmente.');
    } finally {
      if (inputFileRef.current) inputFileRef.current.value = '';
    }
  }

  async function analizzaConAi() {
    if (!impostazioni || !testoDaAnalizzare.trim()) return;
    setAnalizzando(true);
    setSuggerimentoAi(null);
    const risultato = await estraiCampiSpesaFissa(testoDaAnalizzare, impostazioni.assistenteEndpoint, impostazioni.assistenteModello);
    setSuggerimentoAi(risultato);
    setAnalizzando(false);
  }

  function applicaSuggerimentoAi() {
    if (!suggerimentoAi || !form) return;
    setForm({
      ...form,
      descrizione: suggerimentoAi.descrizione || form.descrizione,
      importo: suggerimentoAi.importo ?? form.importo,
      dataScadenza: suggerimentoAi.dataScadenza || form.dataScadenza,
    });
    setSuggerimentoAi(null);
  }

  const oggi = new Date().toISOString().slice(0, 10);
  const nonPagate = spese.filter((s) => !s.pagato);
  const scadute = nonPagate.filter((s) => s.dataScadenza < oggi);

  return (
    <div>
      <div className="card">
        <div className="toolbar">
          <h2 style={{ margin: 0 }}>Bollo, assicurazioni e altre spese fisse</h2>
          <button className="primary" onClick={apriNuova}>+ Aggiungi voce</button>
        </div>
        <p className="card-sottotitolo">
          Spese ricorrenti legate a casa/veicolo (bollo auto, assicurazioni...). Non danno detrazione nel 730,
          ma qui tieni traccia di quanto devi pagare ed entro quando.
        </p>
        {spese.length === 0 && <div className="empty-state">Nessuna voce registrata. Clicca "+ Aggiungi voce" per iniziare.</div>}
        {nonPagate.length > 0 && (
          <div className={scadute.length > 0 ? 'anomalia' : 'badge warn'} style={{ marginBottom: 10, display: scadute.length > 0 ? 'block' : 'inline-block' }}>
            {nonPagate.length} voce/i da pagare{scadute.length > 0 ? `, di cui ${scadute.length} con scadenza già passata` : ''}.
          </div>
        )}
        {spese.length > 0 && (
          <div className="spesa-grid">
            {spese.map((s) => (
              <div key={s.id} className="spesa-card">
                <div className="spesa-card-top">
                  <span className="spesa-card-categoria">{ETICHETTA_TIPO[s.tipo]}</span>
                  {s.pagato
                    ? <span className="badge ok">Pagato</span>
                    : s.dataScadenza < oggi ? <span className="badge danger">Scaduto</span> : <span className="badge warn">Da pagare</span>}
                </div>
                <div className="spesa-card-importo">€{s.importo.toFixed(2)}</div>
                <div className="spesa-card-descrizione">{s.descrizione || '(nessuna descrizione)'}</div>
                <div className="spesa-card-data">Scadenza: {new Date(s.dataScadenza).toLocaleDateString('it-IT')}</div>
                <div className="spesa-card-azioni">
                  <button className="secondary" onClick={() => { setForm(s); setFileDocumento(null); setTestoDaAnalizzare(''); setSuggerimentoAi(null); }}>Modifica</button>
                  {!s.pagato && <button className="secondary" onClick={() => salvaSpesaFissa({ ...s, pagato: true }).then(ricarica)}>Segna pagato</button>}
                  <button className="danger-text" onClick={() => elimina(s.id)}>Elimina</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {form && (
        <div className="card">
          <h2>Voce spesa fissa</h2>
          <div className="form-grid">
            <div className="field">
              <label>Tipo</label>
              <select value={form.tipo} onChange={(e) => aggiorna('tipo', e.target.value as SpesaFissa['tipo'])}>
                {Object.entries(ETICHETTA_TIPO).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Descrizione</label>
              <input value={form.descrizione} onChange={(e) => aggiorna('descrizione', e.target.value)} placeholder="es. Fiat Panda targa XX000XX" />
            </div>
            <div className="field">
              <label>Importo (€)</label>
              <input type="number" value={form.importo} onChange={(e) => aggiorna('importo', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Scadenza</label>
              <input type="date" value={form.dataScadenza} onChange={(e) => aggiorna('dataScadenza', e.target.value)} />
            </div>
            <div className="field">
              <label>
                <input type="checkbox" checked={form.ricorrenzaAnnuale} onChange={(e) => aggiorna('ricorrenzaAnnuale', e.target.checked)} style={{ marginRight: 6 }} />
                Si ripresenta ogni anno
              </label>
            </div>
            <div className="field">
              <label>
                <input type="checkbox" checked={form.pagato} onChange={(e) => aggiorna('pagato', e.target.checked)} style={{ marginRight: 6 }} />
                Già pagato
              </label>
            </div>
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label>Note</label>
            <textarea value={form.note} onChange={(e) => aggiorna('note', e.target.value)} rows={2} />
          </div>

          <div style={{ marginTop: 16 }}>
            <p className="card-sottotitolo" onClick={() => setAiAperta(!aiAperta)} style={{ cursor: 'pointer' }}>
              {aiAperta ? '▲' : 'ⓘ'} Compila da un documento con l'assistente IA (sperimentale)
            </p>
            {aiAperta && !assistenteDisponibile && (
              <div className="empty-state">
                Non disponibile da qui: abilita l'assistente e usa FiscAI in locale (vedi pagina "Assistente IA").
              </div>
            )}
            {aiAperta && assistenteDisponibile && (
              <div style={{ background: 'var(--bg-nested)', borderRadius: 8, padding: 12 }}>
                <p className="card-sottotitolo" style={{ marginTop: 0 }}>
                  Carica il PDF del bollo/della polizza, o incolla il testo: l'assistente propone
                  descrizione/importo/scadenza, tu rivedi prima di applicare.
                </p>
                <input ref={inputFileRef} type="file" accept="application/pdf" style={{ display: 'none' }} onChange={leggiTestoDalFile} />
                <div className="row-actions" style={{ marginBottom: 8 }}>
                  <button className="secondary" onClick={() => inputFileRef.current?.click()}>Carica PDF</button>
                  {fileDocumento && <span style={{ fontSize: 13, color: 'var(--text-dim)', alignSelf: 'center' }}>{fileDocumento.name}</span>}
                </div>
                <textarea value={testoDaAnalizzare} onChange={(e) => setTestoDaAnalizzare(e.target.value)} rows={4} placeholder="Oppure incolla qui il testo del documento..." />
                <button className="primary" style={{ marginTop: 8 }} disabled={analizzando || !testoDaAnalizzare.trim()} onClick={analizzaConAi}>
                  {analizzando ? 'Sto leggendo...' : 'Analizza con AI'}
                </button>
                {suggerimentoAi && !suggerimentoAi.ok && <div className="anomalia" style={{ marginTop: 10 }}>{suggerimentoAi.errore}</div>}
                {suggerimentoAi && suggerimentoAi.ok && (
                  <div className="card" style={{ marginTop: 10 }}>
                    <strong>Proposta dell'assistente</strong>
                    <p style={{ fontSize: 13, margin: '6px 0' }}>
                      Descrizione: {suggerimentoAi.descrizione || '(non trovata)'}<br />
                      Importo: {suggerimentoAi.importo !== undefined ? `€${suggerimentoAi.importo.toFixed(2)}` : '(non trovato)'}<br />
                      Scadenza: {suggerimentoAi.dataScadenza || '(non trovata)'}
                    </p>
                    <button className="primary" onClick={applicaSuggerimentoAi}>Applica ai campi sopra</button>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="toolbar" style={{ marginTop: 16 }}>
            <button className="secondary" onClick={() => setForm(null)}>Annulla</button>
            <button className="primary" onClick={salva}>Salva</button>
          </div>
        </div>
      )}
    </div>
  );
}
