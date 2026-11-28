import { useEffect, useState } from 'react';
import type { ImpostazioniApp } from '../types';
import { getImpostazioni, salvaImpostazioni } from '../db';
import { chiediAssistente, verificaOllama, type StatoOllama } from '../calc/assistente';
import { isOrigineLocaleOLan } from '../ambiente';

export function Assistente() {
  const [impostazioni, setImpostazioni] = useState<ImpostazioniApp | null>(null);
  const [domanda, setDomanda] = useState('');
  const [risposta, setRisposta] = useState<{ ok: boolean; testo: string } | null>(null);
  const [caricando, setCaricando] = useState(false);
  const [dettagliAperti, setDettagliAperti] = useState(false);
  const [statoOllama, setStatoOllama] = useState<StatoOllama | null>(null);
  const [verificando, setVerificando] = useState(false);

  useEffect(() => {
    getImpostazioni().then((imp) => {
      setImpostazioni(imp);
      if (imp.assistenteAbilitato && isOrigineLocaleOLan()) verifica(imp.assistenteEndpoint);
    });
  }, []);

  async function verifica(endpoint: string) {
    setVerificando(true);
    const stato = await verificaOllama(endpoint);
    setStatoOllama(stato);
    setVerificando(false);
  }

  function aggiorna<K extends keyof ImpostazioniApp>(campo: K, valore: ImpostazioniApp[K]) {
    if (!impostazioni) return;
    const nuove = { ...impostazioni, [campo]: valore };
    setImpostazioni(nuove);
    salvaImpostazioni(nuove);
  }

  async function invia() {
    if (!impostazioni || !domanda.trim()) return;
    setCaricando(true);
    setRisposta(null);
    const r = await chiediAssistente(domanda, impostazioni.assistenteEndpoint, impostazioni.assistenteModello);
    setRisposta(r);
    setCaricando(false);
  }

  if (!impostazioni) return <div className="empty-state">Caricamento...</div>;

  const suPaginaPubblicata = !isOrigineLocaleOLan();

  return (
    <div>
      <div className="card">
        <div className="toolbar">
          <h2 style={{ margin: 0 }}>Assistente IA</h2>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-dim)' }}>
            <input
              type="checkbox"
              checked={impostazioni.assistenteAbilitato}
              onChange={(e) => aggiorna('assistenteAbilitato', e.target.checked)}
            />
            Abilitato
          </label>
        </div>
        <p className="card-sottotitolo">
          Fai domande su detrazioni, cedolini o scadenze. Risponde un'IA che gira sul tuo PC (Ollama):
          gratis, nessun dato esce dal dispositivo.
        </p>

        {!impostazioni.assistenteAbilitato && (
          <div className="empty-state">Abilita l'assistente qui sopra per iniziare.</div>
        )}

        {impostazioni.assistenteAbilitato && suPaginaPubblicata && (
          <div className="anomalia">
            Da qui (versione online) l'assistente non può funzionare: il browser blocca sempre i siti pubblici
            che provano a contattare il tuo PC, per sicurezza. Apri il collegamento <strong>"FiscAI (con
            assistente)"</strong> sul Desktop: lì funziona normalmente.
          </div>
        )}

        {impostazioni.assistenteAbilitato && !suPaginaPubblicata && (
          <>
            <div className="toolbar" style={{ marginBottom: 10 }}>
              {verificando && <span className="badge warn">Verifica in corso...</span>}
              {!verificando && statoOllama?.raggiungibile && (
                <span className="badge ok">Ollama connesso · {statoOllama.modelli.length} modelli disponibili</span>
              )}
              {!verificando && statoOllama && !statoOllama.raggiungibile && (
                <span className="badge danger">Ollama non raggiungibile</span>
              )}
              <button className="secondary" onClick={() => verifica(impostazioni.assistenteEndpoint)} disabled={verificando}>
                Verifica connessione
              </button>
            </div>
            {statoOllama && !statoOllama.raggiungibile && (
              <div className="anomalia">{statoOllama.errore}</div>
            )}
            {statoOllama?.raggiungibile && !statoOllama.modelli.includes(impostazioni.assistenteModello) && (
              <div className="anomalia">
                Il modello impostato ("{impostazioni.assistenteModello}") non risulta tra quelli scaricati.
                Scegline uno qui sotto in "Impostazioni e dettagli tecnici".
              </div>
            )}
            <div className="field">
              <textarea
                value={domanda}
                onChange={(e) => setDomanda(e.target.value)}
                rows={3}
                placeholder='Es. "Ho comprato delle lenti a contatto con fattura, sono detraibili?"'
              />
            </div>
            <button className="primary" style={{ marginTop: 8 }} onClick={invia} disabled={caricando || !domanda.trim()}>
              {caricando ? 'Sto pensando...' : 'Chiedi'}
            </button>
            {risposta && (
              <div className={risposta.ok ? 'card' : 'anomalia'} style={risposta.ok ? { background: 'var(--bg-nested)', marginTop: 12 } : { marginTop: 12 }}>
                {risposta.testo}
              </div>
            )}
          </>
        )}
      </div>

      <div className="card">
        <div className="toolbar">
          <h2 style={{ margin: 0, fontSize: 14 }}>Impostazioni e dettagli tecnici</h2>
          <button className="secondary" onClick={() => setDettagliAperti(!dettagliAperti)}>
            {dettagliAperti ? 'Nascondi' : 'Mostra'}
          </button>
        </div>
        {dettagliAperti && (
          <>
            <p className="card-sottotitolo">
              Serve avere <strong>Ollama</strong> installato e avviato (<a href="https://ollama.com" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>ollama.com</a>)
              con almeno un modello scaricato (es. <code className="formula" style={{ padding: '1px 6px' }}>ollama pull llama3.2:3b</code>). Il nome del modello deve
              corrispondere esattamente a quello scaricato, versione/dimensione inclusa: usa il menu "Verifica
              connessione" qui sopra per scegliere tra quelli che hai già, senza doverli scrivere a mano.
              Funziona solo in locale (collegamento "FiscAI (con assistente)" sul Desktop, o <code className="formula" style={{ padding: '1px 6px' }}>npm run dev</code>):
              i browser bloccano per sicurezza (Private Network Access) i siti pubblici che contattano `localhost`, e questo non si può configurare diversamente.
            </p>
            <p className="card-sottotitolo">
              Se apri FiscAI dal telefono mentre sei sulla stessa rete Wi-Fi di casa (vedi la guida sul PC per
              l'indirizzo da usare), ricordati di cambiare qui sotto "Indirizzo Ollama" da <code className="formula" style={{ padding: '1px 6px' }}>http://localhost:11434</code> all'indirizzo
              del PC sulla rete (es. <code className="formula" style={{ padding: '1px 6px' }}>http://192.168.1.50:11434</code>): dal telefono "localhost" indicherebbe il telefono stesso, non il PC.
            </p>
            <div className="form-grid">
              <div className="field">
                <label>Indirizzo Ollama</label>
                <input value={impostazioni.assistenteEndpoint} onChange={(e) => aggiorna('assistenteEndpoint', e.target.value)} />
              </div>
              <div className="field">
                <label>Modello</label>
                {statoOllama?.raggiungibile && statoOllama.modelli.length > 0 ? (
                  <select value={impostazioni.assistenteModello} onChange={(e) => aggiorna('assistenteModello', e.target.value)}>
                    {!statoOllama.modelli.includes(impostazioni.assistenteModello) && (
                      <option value={impostazioni.assistenteModello}>{impostazioni.assistenteModello} (non trovato)</option>
                    )}
                    {statoOllama.modelli.map((m) => <option key={m} value={m}>{m}</option>)}
                  </select>
                ) : (
                  <input value={impostazioni.assistenteModello} onChange={(e) => aggiorna('assistenteModello', e.target.value)} />
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
