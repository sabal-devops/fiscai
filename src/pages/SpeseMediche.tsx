import { useEffect, useRef, useState } from 'react';
import type { SpesaMedica, ImpostazioniApp, Profilo } from '../types';
import { listaSpeseMediche, salvaSpesaMedica, eliminaSpesaMedica, nuovoId, salvaAllegatoSpesa, getAllegatoSpesa, eliminaAllegatoSpesa, getImpostazioni, getProfilo } from '../db';
import { calcolaDetrazioneSpeseMediche } from '../calc/detrazioniMediche';
import { estraiCampiSpesaMedica, type CampiSpesaSuggeriti } from '../calc/assistente';
import { estraiTestoPdf } from '../calc/pdfParser';
import { isOrigineLocaleOLan } from '../ambiente';

const CATEGORIE_DETRAIBILI = [
  'Visita specialistica',
  'Esami diagnostici/analisi',
  'Farmaci (con scontrino parlante)',
  'Dispositivo medico con marcatura CE',
  'Prestazione odontoiatrica',
  'Ticket SSN',
  'Intervento chirurgico/degenza',
  'Altro (verificare detraibilità)',
];

function spesaVuota(): SpesaMedica {
  return {
    id: nuovoId(),
    data: new Date().toISOString().slice(0, 10),
    importo: 0,
    descrizione: '',
    categoria: 'Visita specialistica',
    rimborsatoDaFondoSanitario: 0,
    rimborsoRichiesto: false,
  };
}

export function SpeseMediche() {
  const [spese, setSpese] = useState<SpesaMedica[]>([]);
  const [form, setForm] = useState<SpesaMedica | null>(null);
  const [guidaAperta, setGuidaAperta] = useState(false);
  const [allegatiPresenti, setAllegatiPresenti] = useState<Set<string>>(new Set());
  const [allegatoFormNome, setAllegatoFormNome] = useState<string | null>(null);
  const [allegatoFormFile, setAllegatoFormFile] = useState<File | null>(null);
  const inputAllegatoRef = useRef<HTMLInputElement>(null);
  const [impostazioni, setImpostazioni] = useState<ImpostazioniApp | null>(null);
  const [profilo, setProfilo] = useState<Profilo | undefined>();
  const [aiAperta, setAiAperta] = useState(false);
  const [testoDaAnalizzare, setTestoDaAnalizzare] = useState('');
  const [analizzando, setAnalizzando] = useState(false);
  const [suggerimentoAi, setSuggerimentoAi] = useState<CampiSpesaSuggeriti | null>(null);

  async function ricarica() {
    const lista = await listaSpeseMediche();
    setSpese(lista);
    const presenti = new Set<string>();
    for (const s of lista) {
      if (await getAllegatoSpesa(s.id)) presenti.add(s.id);
    }
    setAllegatiPresenti(presenti);
  }
  useEffect(() => { ricarica(); getImpostazioni().then(setImpostazioni); getProfilo().then(setProfilo); }, []);

  const assistenteDisponibile = !!impostazioni?.assistenteAbilitato && isOrigineLocaleOLan();

  async function apriAllegato(spesaId: string) {
    const allegato = await getAllegatoSpesa(spesaId);
    if (!allegato) return;
    const url = URL.createObjectURL(allegato.blob);
    window.open(url, '_blank');
  }

  async function gestisciUploadAllegato(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !form) return;
    await salvaAllegatoSpesa(form.id, file);
    setAllegatoFormNome(file.name);
    setAllegatoFormFile(file);
  }

  async function rimuoviAllegatoForm() {
    if (!form) return;
    await eliminaAllegatoSpesa(form.id);
    setAllegatoFormNome(null);
    setAllegatoFormFile(null);
  }

  async function leggiTestoDalPdfAllegato() {
    if (!allegatoFormFile) return;
    try {
      const testo = await estraiTestoPdf(allegatoFormFile);
      setTestoDaAnalizzare(testo);
    } catch {
      alert('Non riesco a leggere il testo da questo file (probabilmente è una scansione/immagine senza testo selezionabile). Incolla il testo a mano, se lo hai altrove, oppure compila i campi manualmente.');
    }
  }

  async function analizzaConAi() {
    if (!impostazioni || !testoDaAnalizzare.trim()) return;
    setAnalizzando(true);
    setSuggerimentoAi(null);
    const risultato = await estraiCampiSpesaMedica(testoDaAnalizzare, CATEGORIE_DETRAIBILI, impostazioni.assistenteEndpoint, impostazioni.assistenteModello);
    setSuggerimentoAi(risultato);
    setAnalizzando(false);
  }

  function applicaSuggerimentoAi() {
    if (!suggerimentoAi || !form) return;
    setForm({
      ...form,
      data: suggerimentoAi.data || form.data,
      importo: suggerimentoAi.importo ?? form.importo,
      descrizione: suggerimentoAi.descrizione || form.descrizione,
      categoria: suggerimentoAi.categoria || form.categoria,
    });
    setSuggerimentoAi(null);
  }

  function aggiorna<K extends keyof SpesaMedica>(campo: K, valore: SpesaMedica[K]) {
    if (!form) return;
    setForm({ ...form, [campo]: valore });
  }

  async function salva() {
    if (!form) return;
    await salvaSpesaMedica(form);
    setForm(null);
    ricarica();
  }

  async function elimina(id: string) {
    if (!confirm('Eliminare questa spesa?')) return;
    await eliminaSpesaMedica(id);
    ricarica();
  }

  const annoCorrente = new Date().getFullYear();
  const speseAnnoCorrente = spese.filter((s) => new Date(s.data).getFullYear() === annoCorrente);
  const totalePagato = speseAnnoCorrente.reduce((acc, s) => acc + s.importo, 0);
  const totaleRimborsato = speseAnnoCorrente.reduce((acc, s) => acc + (s.rimborsatoDaFondoSanitario || 0), 0);
  const totaleNettoDetraibile = Math.max(0, totalePagato - totaleRimborsato);
  const risultato = calcolaDetrazioneSpeseMediche(totaleNettoDetraibile);

  return (
    <div>
      <div className="card">
        <div className="toolbar">
          <h2 style={{ margin: 0 }}>Cosa puoi detrarre (guida rapida)</h2>
          <button className="secondary" onClick={() => setGuidaAperta(!guidaAperta)}>
            {guidaAperta ? 'Nascondi' : 'Mostra'}
          </button>
        </div>
        {guidaAperta && (
          <div style={{ fontSize: 13, lineHeight: 1.6 }}>
            <p><strong style={{ color: 'var(--ok)' }}>Sì, detraibili (19%)</strong> — pagamento sempre tracciabile (bancomat/carta/bonifico), tranne farmaci e ticket SSN dove vanno bene anche i contanti:</p>
            <ul style={{ marginTop: 4, paddingLeft: 20 }}>
              <li>Visite specialistiche private</li>
              <li>Esami diagnostici e analisi di laboratorio</li>
              <li>Farmaci, anche da banco: serve lo scontrino "parlante" (con codice fiscale e natura del farmaco) o la fattura</li>
              <li>Dispositivi medici con marcatura CE (occhiali, lenti, apparecchi acustici, tutori, termometri...): la marcatura CE deve risultare sullo scontrino/fattura</li>
              <li>Prestazioni odontoiatriche e ticket SSN</li>
              <li>Interventi chirurgici, degenze ospedaliere</li>
            </ul>
            <p><strong style={{ color: 'var(--danger)' }}>No, non detraibili</strong>:</p>
            <ul style={{ marginTop: 4, paddingLeft: 20 }}>
              <li>Prodotti cosmetici o di bellezza</li>
              <li>Integratori generici non prescritti e non registrati come dispositivo medico</li>
              <li>Trattamenti estetici non terapeutici</li>
              <li>Spese pagate in contanti dove serve la tracciabilità (es. visite private pagate cash)</li>
            </ul>
            <p style={{ color: 'var(--text-dim)' }}>
              Se hai un fondo sanitario integrativo aziendale (es. welfare, Blue Assistance/ASFALISIS): la parte
              che ti rimborsa il fondo <strong>non</strong> è detraibile, solo l'eventuale residuo pagato di tasca
              propria. Usa il campo "Rimborsato dal fondo sanitario" qui sotto per ogni spesa.
            </p>
          </div>
        )}
      </div>

      <div className="card">
        <h2>Riepilogo detrazione {annoCorrente}</h2>
        <div className="stat-grid">
          <div className="stat-box">
            <div className="label">Totale speso</div>
            <div className="value">€{totalePagato.toFixed(2)}</div>
          </div>
          <div className="stat-box">
            <div className="label">Rimborsato dal fondo sanitario</div>
            <div className="value">€{totaleRimborsato.toFixed(2)}</div>
          </div>
          <div className="stat-box">
            <div className="label">Netto detraibile</div>
            <div className="value">€{totaleNettoDetraibile.toFixed(2)}</div>
          </div>
          <div className="stat-box">
            <div className="label">Detrazione spettante nel 730</div>
            <div className="value" style={{ color: 'var(--ok)' }}>€{risultato.detrazioneSpettante.toFixed(2)}</div>
          </div>
        </div>
        <div className="formula">
          netto detraibile = totale speso - rimborsato dal fondo; {risultato.formula}
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <h2 style={{ margin: 0 }}>Spese mediche</h2>
          <button className="primary" onClick={() => { setForm(spesaVuota()); setAllegatoFormNome(null); setAllegatoFormFile(null); setTestoDaAnalizzare(''); setSuggerimentoAi(null); }}>+ Aggiungi spesa</button>
        </div>
        {spese.length === 0 && (
          <div className="empty-state">
            Nessuna spesa registrata. Clicca <strong>"+ Aggiungi spesa"</strong> qui sopra: ti basta inserire
            data, importo pagato e una breve descrizione (es. "visita dentista").
          </div>
        )}
        {profilo?.fondoSanitarioNome && spese.some((s) => !s.rimborsoRichiesto) && (
          <div className="anomalia">
            Hai {spese.filter((s) => !s.rimborsoRichiesto).length} spesa/e per cui non risulta ancora fatta
            la richiesta di rimborso a {profilo.fondoSanitarioNome}. Apri la spesa e spunta "Richiesta di
            rimborso già fatta" quando l'avrai inviata.
          </div>
        )}
        {spese.length > 0 && (
          <div className="spesa-grid">
            {spese.map((s) => (
              <div key={s.id} className="spesa-card">
                <div className="spesa-card-top">
                  <span className="spesa-card-categoria">{s.categoria}</span>
                  {profilo?.fondoSanitarioNome && (
                    s.rimborsoRichiesto ? <span className="badge ok">Rimborso fatto</span> : <span className="badge warn">Da richiedere</span>
                  )}
                </div>
                <div className="spesa-card-importo">€{s.importo.toFixed(2)}</div>
                <div className="spesa-card-descrizione">{s.descrizione || '(nessuna descrizione)'}</div>
                <div className="spesa-card-data">{new Date(s.data).toLocaleDateString('it-IT')}</div>
                {s.rimborsatoDaFondoSanitario > 0 && (
                  <div style={{ fontSize: 12, color: 'var(--ok)', marginTop: 4 }}>Rimborsato: €{s.rimborsatoDaFondoSanitario.toFixed(2)}</div>
                )}
                <div className="spesa-card-azioni">
                  {allegatiPresenti.has(s.id) && <button className="secondary" onClick={() => apriAllegato(s.id)}>Apri allegato</button>}
                  <button className="secondary" onClick={async () => { setForm(s); setAllegatoFormNome(allegatiPresenti.has(s.id) ? (await getAllegatoSpesa(s.id))?.nomeFile ?? null : null); setAllegatoFormFile(null); setTestoDaAnalizzare(''); setSuggerimentoAi(null); }}>Modifica</button>
                  <button className="danger-text" onClick={() => elimina(s.id)}>Elimina</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {form && (
        <div className="card">
          <h2>Spesa medica</h2>
          <div className="form-grid">
            <div className="field">
              <label>Data</label>
              <input type="date" value={form.data} onChange={(e) => aggiorna('data', e.target.value)} />
            </div>
            <div className="field">
              <label>Importo pagato (€)</label>
              <input type="number" value={form.importo} onChange={(e) => aggiorna('importo', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Descrizione</label>
              <input value={form.descrizione} onChange={(e) => aggiorna('descrizione', e.target.value)} />
            </div>
            <div className="field">
              <label>Categoria</label>
              <select value={form.categoria} onChange={(e) => aggiorna('categoria', e.target.value)}>
                {CATEGORIE_DETRAIBILI.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Rimborsato dal fondo sanitario (€)</label>
              <input type="number" value={form.rimborsatoDaFondoSanitario} onChange={(e) => aggiorna('rimborsatoDaFondoSanitario', parseFloat(e.target.value) || 0)} />
            </div>
            {profilo?.fondoSanitarioNome && (
              <div className="field">
                <label>
                  <input type="checkbox" checked={form.rimborsoRichiesto} onChange={(e) => aggiorna('rimborsoRichiesto', e.target.checked)} style={{ marginRight: 6 }} />
                  Richiesta di rimborso a {profilo.fondoSanitarioNome} già fatta
                </label>
              </div>
            )}
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label>Scontrino/fattura (facoltativo, resta solo nel tuo browser)</label>
            <input ref={inputAllegatoRef} type="file" accept="image/*,application/pdf" style={{ display: 'none' }} onChange={gestisciUploadAllegato} />
            <div className="row-actions">
              <button className="secondary" onClick={() => inputAllegatoRef.current?.click()}>
                {allegatoFormNome ? 'Sostituisci file' : 'Allega foto/PDF'}
              </button>
              {allegatoFormNome && (
                <>
                  <span style={{ fontSize: 13, color: 'var(--text-dim)', alignSelf: 'center' }}>{allegatoFormNome}</span>
                  <button className="danger-text" onClick={rimuoviAllegatoForm}>Rimuovi allegato</button>
                </>
              )}
            </div>
          </div>
          <div style={{ marginTop: 16 }}>
            <p className="card-sottotitolo" onClick={() => setAiAperta(!aiAperta)} style={{ cursor: 'pointer' }}>
              {aiAperta ? '▲' : 'ⓘ'} Compila con l'assistente IA (sperimentale)
            </p>
            {aiAperta && !assistenteDisponibile && (
              <div className="empty-state">
                Non disponibile da qui: serve abilitare l'assistente e usare FiscAI in locale (collegamento
                "FiscAI (con assistente)" sul Desktop). Vedi la pagina "Assistente IA" per i dettagli.
              </div>
            )}
            {aiAperta && assistenteDisponibile && (
              <div style={{ background: 'var(--bg-nested)', borderRadius: 8, padding: 12 }}>
                <p className="card-sottotitolo" style={{ marginTop: 0 }}>
                  Incolla qui il testo dello scontrino/fattura (o leggilo dal PDF allegato, se ne hai caricato uno),
                  poi lascia che l'assistente proponga data/importo/categoria: li rivedi prima di applicarli.
                </p>
                <div className="row-actions" style={{ marginBottom: 8 }}>
                  <button className="secondary" disabled={!allegatoFormFile} onClick={leggiTestoDalPdfAllegato}>Leggi testo dal PDF allegato</button>
                </div>
                <textarea
                  value={testoDaAnalizzare}
                  onChange={(e) => setTestoDaAnalizzare(e.target.value)}
                  rows={4}
                  placeholder="Es. FARMACIA ROSSI - scontrino parlante - 15/11/2026 - totale 23,40 euro..."
                />
                <button className="primary" style={{ marginTop: 8 }} disabled={analizzando || !testoDaAnalizzare.trim()} onClick={analizzaConAi}>
                  {analizzando ? 'Sto leggendo...' : 'Analizza con AI'}
                </button>
                {suggerimentoAi && !suggerimentoAi.ok && (
                  <div className="anomalia" style={{ marginTop: 10 }}>{suggerimentoAi.errore}</div>
                )}
                {suggerimentoAi && suggerimentoAi.ok && (
                  <div className="card" style={{ marginTop: 10 }}>
                    <strong>Proposta dell'assistente</strong>
                    <p style={{ fontSize: 13, margin: '6px 0' }}>
                      Data: {suggerimentoAi.data || '(non trovata)'} · Importo: {suggerimentoAi.importo !== undefined ? `€${suggerimentoAi.importo.toFixed(2)}` : '(non trovato)'}<br />
                      Descrizione: {suggerimentoAi.descrizione || '(non trovata)'}<br />
                      Categoria: {suggerimentoAi.categoria || '(non riconosciuta)'}
                    </p>
                    <button className="primary" onClick={applicaSuggerimentoAi}>Applica ai campi sopra</button>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="toolbar" style={{ marginTop: 16 }}>
            <button className="secondary" onClick={() => setForm(null)}>Annulla</button>
            <button className="primary" onClick={salva}>Salva spesa</button>
          </div>
        </div>
      )}
    </div>
  );
}
