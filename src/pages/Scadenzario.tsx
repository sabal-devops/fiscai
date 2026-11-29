import { useEffect, useState } from 'react';
import type { Scadenza } from '../types';
import { listaScadenze, salvaScadenza, eliminaScadenza, nuovoId } from '../db';
import { generaScadenzeStandard, prossimiReminder, annoDichiarazioneSuggerita } from '../calc/scadenzario';

function scadenzaVuota(): Scadenza {
  return {
    id: nuovoId(),
    titolo: '',
    descrizione: '',
    azione: '',
    destinatario: '',
    dataScadenza: new Date().toISOString().slice(0, 10),
    ricorrenzaAnnuale: false,
    anticipiGiorni: [7],
    completata: false,
    categoria: 'altro',
  };
}

export function Scadenzario() {
  const [scadenze, setScadenze] = useState<Scadenza[]>([]);
  const [form, setForm] = useState<Scadenza | null>(null);

  async function ricarica() {
    setScadenze(await listaScadenze());
  }
  useEffect(() => { ricarica(); }, []);

  async function generaStandard() {
    const anno = annoDichiarazioneSuggerita();
    if (!confirm(`Generare le scadenze per la campagna 730/${anno} (riguarda i redditi percepiti nel ${anno - 1})?`)) return;
    const nuove = generaScadenzeStandard(anno);
    for (const s of nuove) await salvaScadenza(s);
    ricarica();
  }

  async function toggleCompletata(s: Scadenza) {
    await salvaScadenza({ ...s, completata: !s.completata });
    ricarica();
  }

  async function elimina(id: string) {
    if (!confirm('Eliminare questa scadenza?')) return;
    await eliminaScadenza(id);
    ricarica();
  }

  function aggiorna<K extends keyof Scadenza>(campo: K, valore: Scadenza[K]) {
    if (!form) return;
    setForm({ ...form, [campo]: valore });
  }

  async function salva() {
    if (!form) return;
    await salvaScadenza(form);
    setForm(null);
    ricarica();
  }

  const reminder = prossimiReminder(scadenze);
  const scadenzeAttive = scadenze.filter((s) => !s.completata);
  const scadenzeCompletate = scadenze.filter((s) => s.completata);

  return (
    <div>
      {reminder.length > 0 && (
        <div className="card">
          <h2>Da fare a breve</h2>
          {reminder.map(({ scadenza, giorniRimanenti }) => (
            <div key={scadenza.id} className="anomalia">
              <strong>{scadenza.titolo}</strong> — {giorniRimanenti >= 0 ? `scade tra ${giorniRimanenti} giorni` : `scaduta da ${-giorniRimanenti} giorni`} ({new Date(scadenza.dataScadenza).toLocaleDateString('it-IT')})
              {scadenza.azione && <div style={{ marginTop: 4 }}><strong>Cosa fare:</strong> {scadenza.azione}</div>}
              {scadenza.destinatario && <div><strong>A chi/dove:</strong> {scadenza.destinatario}</div>}
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <div className="toolbar">
          <h2 style={{ margin: 0 }}>Scadenzario fiscale</h2>
          <div className="row-actions">
            <button className="secondary" onClick={generaStandard}>Genera scadenze per la prossima campagna 730</button>
            <button className="primary" onClick={() => setForm(scadenzaVuota())}>+ Aggiungi</button>
          </div>
        </div>
        {scadenze.length === 0 && (
          <div className="empty-state">
            Nessuna scadenza configurata. Genera le scadenze standard per un dipendente senza partita IVA
            e senza immobili diversi dalla prima casa.
          </div>
        )}

        {scadenzeAttive.map((s) => {
          const giorni = Math.round((new Date(s.dataScadenza).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
          const classeBadge = giorni < 0 ? 'badge danger' : giorni <= 14 ? 'badge warn' : 'badge ok';
          return (
          <div key={s.id} className="card" style={{ background: 'var(--bg-nested)', marginBottom: 10 }}>
            <div className="toolbar">
              <div>
                <input type="checkbox" checked={s.completata} onChange={() => toggleCompletata(s)} style={{ marginRight: 8 }} />
                <strong>{s.titolo}</strong>
                <span className={classeBadge} style={{ marginLeft: 8 }}>{new Date(s.dataScadenza).toLocaleDateString('it-IT')}</span>
              </div>
              <div className="row-actions">
                <button className="secondary" onClick={() => setForm(s)}>Modifica</button>
                <button className="danger-text" onClick={() => elimina(s.id)}>Elimina</button>
              </div>
            </div>
            {s.descrizione && <p style={{ fontSize: 13, color: 'var(--text-dim)', margin: '4px 0' }}>{s.descrizione}</p>}
            {s.azione && <p style={{ fontSize: 14, margin: '6px 0' }}><strong>Cosa fare:</strong> {s.azione}</p>}
            {s.destinatario && <p style={{ fontSize: 14, margin: '6px 0' }}><strong>A chi / dove:</strong> {s.destinatario}</p>}
          </div>
          );
        })}

        {scadenzeCompletate.length > 0 && (
          <details style={{ marginTop: 12 }}>
            <summary style={{ cursor: 'pointer', color: 'var(--text-dim)', fontSize: 13 }}>
              {scadenzeCompletate.length} scadenza/e completata/e
            </summary>
            {scadenzeCompletate.map((s) => (
              <div key={s.id} className="toolbar" style={{ opacity: 0.5, marginTop: 8 }}>
                <div>
                  <input type="checkbox" checked={s.completata} onChange={() => toggleCompletata(s)} style={{ marginRight: 8 }} />
                  {s.titolo} — {new Date(s.dataScadenza).toLocaleDateString('it-IT')}
                </div>
                <button className="danger-text" onClick={() => elimina(s.id)}>Elimina</button>
              </div>
            ))}
          </details>
        )}
      </div>

      {form && (
        <div className="card">
          <h2>Scadenza</h2>
          <div className="form-grid">
            <div className="field">
              <label>Titolo</label>
              <input value={form.titolo} onChange={(e) => aggiorna('titolo', e.target.value)} />
            </div>
            <div className="field">
              <label>Data scadenza</label>
              <input type="date" value={form.dataScadenza} onChange={(e) => aggiorna('dataScadenza', e.target.value)} />
            </div>
            <div className="field">
              <label>Categoria</label>
              <select value={form.categoria} onChange={(e) => aggiorna('categoria', e.target.value as Scadenza['categoria'])}>
                <option value="dichiarativo">Dichiarativo</option>
                <option value="versamento">Versamento</option>
                <option value="altro">Altro</option>
              </select>
            </div>
            <div className="field">
              <label>Anticipi reminder (giorni, separati da virgola)</label>
              <input
                value={form.anticipiGiorni.join(',')}
                onChange={(e) => aggiorna('anticipiGiorni', e.target.value.split(',').map((v) => parseInt(v.trim(), 10)).filter((n) => !isNaN(n)))}
              />
            </div>
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label>Descrizione</label>
            <textarea value={form.descrizione} onChange={(e) => aggiorna('descrizione', e.target.value)} rows={2} />
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label>Cosa fare (azione concreta)</label>
            <textarea value={form.azione} onChange={(e) => aggiorna('azione', e.target.value)} rows={2} placeholder="es. Scarica il documento X e caricalo in FiscAI" />
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label>A chi / dove va consegnato o eseguito</label>
            <input value={form.destinatario} onChange={(e) => aggiorna('destinatario', e.target.value)} placeholder="es. CAF di fiducia, Cassetto Fiscale, HR aziendale..." />
          </div>
          <div className="toolbar" style={{ marginTop: 16 }}>
            <button className="secondary" onClick={() => setForm(null)}>Annulla</button>
            <button className="primary" onClick={salva}>Salva scadenza</button>
          </div>
        </div>
      )}
    </div>
  );
}
