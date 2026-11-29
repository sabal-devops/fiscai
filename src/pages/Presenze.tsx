import { useEffect, useState } from 'react';
import type { Presenza, Profilo, Cedolino } from '../types';
import { getProfilo, listaPresenze, salvaPresenza, eliminaPresenza, trovaPresenzaPerPeriodo, listaCedolini, nuovoId } from '../db';
import { calcolaRetribuzioneAttesa, confrontaPresenzeConCedolino, confrontaReperibilita, aggregaGiorni } from '../calc/presenze';
import { TestoEspandibile } from '../components/TestoEspandibile';
import { CalendarioPresenze } from '../components/CalendarioPresenze';

const MESI = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];

function presenzaVuota(): Presenza {
  const ora = new Date();
  return {
    id: nuovoId(),
    mese: ora.getMonth() + 1,
    anno: ora.getFullYear(),
    oreOrdinarieLavorate: 0,
    giorniAssenzaMalattia: 0,
    giorniFerie: 0,
    oreRol: 0,
    oreStraordinarioFeriale: 0,
    oreStraordinarioFestivo: 0,
    oreStraordinarioNotturno: 0,
    reperibilitaImportoComunicato: 0,
    reperibilitaRiferimento: '',
    note: '',
    giorni: [],
  };
}

export function Presenze() {
  const [profilo, setProfilo] = useState<Profilo | undefined>();
  const [presenze, setPresenze] = useState<Presenza[]>([]);
  const [cedolini, setCedolini] = useState<Cedolino[]>([]);
  const [form, setForm] = useState<Presenza | null>(null);
  const [guidaAperta, setGuidaAperta] = useState(false);

  async function ricarica() {
    const [p, lp, lc] = await Promise.all([getProfilo(), listaPresenze(), listaCedolini()]);
    setProfilo(p);
    setPresenze(lp);
    setCedolini(lc);
  }

  useEffect(() => { ricarica(); }, []);

  function aggiorna<K extends keyof Presenza>(campo: K, valore: Presenza[K]) {
    if (!form) return;
    setForm({ ...form, [campo]: valore });
  }

  function aggiornaGiorni(nuoviGiorni: Presenza['giorni']) {
    if (!form) return;
    const totali = aggregaGiorni(nuoviGiorni, form.mese, form.anno);
    setForm({ ...form, giorni: nuoviGiorni, ...totali });
  }

  async function salva() {
    if (!form) return;
    const duplicata = await trovaPresenzaPerPeriodo(form.mese, form.anno, form.id);
    if (duplicata) {
      const sovrascrivi = confirm(
        `Esistono già presenze per ${MESI[form.mese - 1]} ${form.anno}. Vuoi sovrascriverle con questi dati? (Annulla per tornare indietro senza salvare)`,
      );
      if (!sovrascrivi) return;
      await eliminaPresenza(duplicata.id);
    }
    await salvaPresenza(form);
    setForm(null);
    ricarica();
  }

  async function elimina(id: string) {
    if (!confirm('Eliminare questa presenza?')) return;
    await eliminaPresenza(id);
    ricarica();
  }

  if (!profilo) {
    return <div className="card"><div className="empty-state">Completa prima il Profilo contribuente (serve la RAL per calcolare la retribuzione attesa).</div></div>;
  }

  return (
    <div>
      {!form && (
        <div className="card">
          <div className="toolbar">
            <h2 style={{ margin: 0 }}>Presenze mensili</h2>
            <button className="primary" onClick={() => setForm(presenzaVuota())}>+ Nuovo mese</button>
          </div>
          <div style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--text-dim)', margin: '4px 0 10px' }}>
            A cosa serve, in 3 passi:
            <ol style={{ margin: '4px 0 0', paddingLeft: 18 }}>
              <li>Clicca <strong>"+ Nuovo mese"</strong> e scegli il mese.</li>
              <li>Scrivi le ore che hai fatto (o prevedi di fare, anche per un mese futuro): ordinarie, straordinarie, ferie.</li>
              <li>Quando carichi il cedolino di quel mese, FiscAI confronta automaticamente i due e ti avvisa se non coincidono.</li>
            </ol>
          </div>
          <p className="card-sottotitolo" onClick={() => setGuidaAperta(!guidaAperta)} style={{ cursor: 'pointer' }}>
            {guidaAperta ? '▲' : 'ⓘ'} Dettaglio sulla reperibilità
          </p>
          {guidaAperta && (
            <p className="card-sottotitolo">
              La reperibilità <strong>attiva</strong> (ore effettivamente lavorate quando vieni richiamato) va
              registrata come straordinario qui sopra. La reperibilità <strong>passiva</strong> (il compenso per
              la sola disponibilità) ha un campo a parte più sotto: inserisci l'importo che ti comunica l'azienda
              via email, non va stimato.
            </p>
          )}
          {presenze.length === 0 && <div className="empty-state">Nessuna presenza inserita. Clicca "+ Nuovo mese" per iniziare.</div>}
          {presenze.map((p) => {
            const cedolinoMese = cedolini.find((c) => c.mese === p.mese && c.anno === p.anno);
            const attesa = calcolaRetribuzioneAttesa(profilo, p);
            const confronto = cedolinoMese
              ? confrontaPresenzeConCedolino(attesa, cedolinoMese.retribuzioneBase, cedolinoMese.straordinari)
              : undefined;
            const confrontoRep = cedolinoMese && p.reperibilitaImportoComunicato > 0
              ? confrontaReperibilita(p.reperibilitaImportoComunicato, cedolinoMese.indennita)
              : undefined;
            return (
              <div key={p.id} className="card" style={{ background: 'var(--bg-nested)' }}>
                <div className="toolbar">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <strong>{MESI[p.mese - 1]} {p.anno}</strong>
                    {confronto && (confronto.entroTolleranza ? <span className="badge ok">Coerente</span> : <span className="badge warn">Da verificare</span>)}
                  </div>
                  <div className="row-actions">
                    <button className="secondary" onClick={() => setForm(p)}>Modifica</button>
                    <button className="danger-text" onClick={() => elimina(p.id)}>Elimina</button>
                  </div>
                </div>
                <div className="stat-grid">
                  <div className="stat-box">
                    <div className="label">Retribuzione attesa dalle presenze</div>
                    <div className="value">€{attesa.totaleAtteso.toFixed(2)}</div>
                  </div>
                  <div className="stat-box">
                    <div className="label">Cedolino dello stesso mese</div>
                    <div className="value">{cedolinoMese ? `€${(cedolinoMese.retribuzioneBase + cedolinoMese.straordinari).toFixed(2)}` : 'non caricato'}</div>
                  </div>
                  <div className="stat-box">
                    <div className="label">Netto pagato</div>
                    <div className="value" style={{ color: 'var(--ok)' }}>{cedolinoMese ? `€${cedolinoMese.nettoPagato.toFixed(2)}` : 'non caricato'}</div>
                  </div>
                  {p.reperibilitaImportoComunicato > 0 && (
                    <div className="stat-box">
                      <div className="label">Reperibilità comunicata{p.reperibilitaRiferimento ? ` (${p.reperibilitaRiferimento})` : ''}</div>
                      <div className="value">€{p.reperibilitaImportoComunicato.toFixed(2)}</div>
                    </div>
                  )}
                </div>
                <div className="formula">{attesa.formula}</div>
                {confronto && !confronto.entroTolleranza && <TestoEspandibile testo={confronto.messaggio} className="anomalia" />}
                {confrontoRep && confrontoRep.stato === 'da_verificare' && <TestoEspandibile testo={confrontoRep.messaggio} className="anomalia" />}
                {confrontoRep && confrontoRep.stato === 'ok' && <div className="badge ok" style={{ marginTop: 8 }}>Reperibilità coerente col cedolino</div>}
              </div>
            );
          })}
        </div>
      )}

      {form && (
        <div className="card">
          <h2>Presenze {MESI[form.mese - 1]} {form.anno}</h2>
          <div className="form-grid">
            <div className="field">
              <label>Mese</label>
              <select value={form.mese} onChange={(e) => aggiorna('mese', parseInt(e.target.value, 10))}>
                {MESI.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Anno</label>
              <input type="number" value={form.anno} onChange={(e) => aggiorna('anno', parseInt(e.target.value, 10) || form.anno)} />
            </div>
          </div>

          <h2 style={{ marginTop: 16, fontSize: 15 }}>Calendario del mese</h2>
          <p className="card-sottotitolo">
            Clicca su un giorno per aggiungere cosa hai fatto (ordinario, straordinario e a che ora, ferie,
            reperibilità...): i totali qui sotto si calcolano da soli.
          </p>
          <CalendarioPresenze mese={form.mese} anno={form.anno} giorni={form.giorni} onChange={aggiornaGiorni} />

          <h2 style={{ marginTop: 20, fontSize: 15 }}>Totali del mese</h2>
          {form.giorni.length > 0 && (
            <p className="card-sottotitolo">Calcolati dal calendario qui sopra. Per modificarli a mano, rimuovi prima i turni dal calendario.</p>
          )}
          <div className="form-grid">
            <div className="field">
              <label>Ore ordinarie lavorate</label>
              <input type="number" disabled={form.giorni.length > 0} value={form.oreOrdinarieLavorate} onChange={(e) => aggiorna('oreOrdinarieLavorate', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Giorni assenza/malattia</label>
              <input type="number" disabled={form.giorni.length > 0} value={form.giorniAssenzaMalattia} onChange={(e) => aggiorna('giorniAssenzaMalattia', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Giorni ferie usate</label>
              <input type="number" disabled={form.giorni.length > 0} value={form.giorniFerie} onChange={(e) => aggiorna('giorniFerie', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Ore ROL usate</label>
              <input type="number" disabled={form.giorni.length > 0} value={form.oreRol} onChange={(e) => aggiorna('oreRol', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Ore straordinario feriale (+25%)</label>
              <input type="number" disabled={form.giorni.length > 0} value={form.oreStraordinarioFeriale} onChange={(e) => aggiorna('oreStraordinarioFeriale', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Ore straordinario festivo (+50%)</label>
              <input type="number" disabled={form.giorni.length > 0} value={form.oreStraordinarioFestivo} onChange={(e) => aggiorna('oreStraordinarioFestivo', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Ore straordinario notturno (+35%)</label>
              <input type="number" disabled={form.giorni.length > 0} value={form.oreStraordinarioNotturno} onChange={(e) => aggiorna('oreStraordinarioNotturno', parseFloat(e.target.value) || 0)} />
            </div>
          </div>
          <h2 style={{ marginTop: 20, fontSize: 15 }}>Reperibilità passiva</h2>
          <p className="card-sottotitolo">
            L'importo esatto che l'azienda ti ha comunicato via email per questo mese di competenza (non va
            stimato). Spesso viene pagato nel cedolino del mese successivo: lo verifichiamo quando arriva.
          </p>
          <div className="form-grid">
            <div className="field">
              <label>Importo comunicato (€)</label>
              <input type="number" disabled={form.giorni.some((g) => g.tipo === 'reperibilita_passiva')} value={form.reperibilitaImportoComunicato} onChange={(e) => aggiorna('reperibilitaImportoComunicato', parseFloat(e.target.value) || 0)} />
            </div>
            <div className="field">
              <label>Riferimento (facoltativo, es. progetto/WBS)</label>
              <input value={form.reperibilitaRiferimento} onChange={(e) => aggiorna('reperibilitaRiferimento', e.target.value)} />
            </div>
          </div>
          <div className="field" style={{ marginTop: 12 }}>
            <label>Note</label>
            <textarea value={form.note} onChange={(e) => aggiorna('note', e.target.value)} rows={2} />
          </div>
          <div className="toolbar" style={{ marginTop: 16 }}>
            <button className="secondary" onClick={() => setForm(null)}>Annulla</button>
            <button className="primary" onClick={salva}>Salva presenze</button>
          </div>
        </div>
      )}
    </div>
  );
}
