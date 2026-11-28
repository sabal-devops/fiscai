import { useState } from 'react';
import type { TurnoGiornaliero } from '../types';
import { nuovoId } from '../db';

const ETICHETTA_TIPO: Record<TurnoGiornaliero['tipo'], string> = {
  ordinario: 'Ordinario',
  straordinario_feriale: 'Straordinario feriale (+25%)',
  straordinario_festivo: 'Straordinario festivo (+50%)',
  straordinario_notturno: 'Straordinario notturno (+35%)',
  reperibilita_passiva: 'Reperibilità passiva (indennità)',
  ferie: 'Ferie',
  rol: 'ROL',
  malattia: 'Malattia/assenza',
};

const COLORE_TIPO: Record<TurnoGiornaliero['tipo'], string> = {
  ordinario: '#2b3a55',
  straordinario_feriale: '#7a5a1e',
  straordinario_festivo: '#7a3a1e',
  straordinario_notturno: '#4a2a6e',
  reperibilita_passiva: '#1e6e5a',
  ferie: '#1e5a7a',
  rol: '#3a5a1e',
  malattia: '#7a1e3a',
};

const RICHIEDE_ORARIO: TurnoGiornaliero['tipo'][] = ['ordinario', 'straordinario_feriale', 'straordinario_festivo', 'straordinario_notturno', 'rol'];

function turnoVuoto(data: string): TurnoGiornaliero {
  return { id: nuovoId(), data, tipo: 'ordinario', oraInizio: '09:00', oraFine: '18:00', importoComunicato: 0, note: '' };
}

export function CalendarioPresenze({
  mese,
  anno,
  giorni,
  onChange,
}: {
  mese: number;
  anno: number;
  giorni: TurnoGiornaliero[];
  onChange: (giorni: TurnoGiornaliero[]) => void;
}) {
  const [giornoSelezionato, setGiornoSelezionato] = useState<number | null>(null);
  const [bozza, setBozza] = useState<TurnoGiornaliero | null>(null);

  const numGiorni = new Date(anno, mese, 0).getDate();
  const primoGiornoSettimana = (new Date(anno, mese - 1, 1).getDay() + 6) % 7; // 0 = lunedì

  function turniDelGiorno(giorno: number): TurnoGiornaliero[] {
    const isoGiorno = `${anno}-${String(mese).padStart(2, '0')}-${String(giorno).padStart(2, '0')}`;
    return giorni.filter((g) => g.data === isoGiorno);
  }

  function apriGiorno(giorno: number) {
    setGiornoSelezionato(giorno);
    const isoGiorno = `${anno}-${String(mese).padStart(2, '0')}-${String(giorno).padStart(2, '0')}`;
    setBozza(turnoVuoto(isoGiorno));
  }

  function aggiungiTurno() {
    if (!bozza) return;
    onChange([...giorni, bozza]);
    setBozza(turnoVuoto(bozza.data));
  }

  function rimuoviTurno(id: string) {
    onChange(giorni.filter((g) => g.id !== id));
  }

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
        {['L', 'M', 'M', 'G', 'V', 'S', 'D'].map((g, i) => (
          <div key={i} style={{ textAlign: 'center', fontSize: 11, color: 'var(--text-dim)' }}>{g}</div>
        ))}
        {Array.from({ length: primoGiornoSettimana }).map((_, i) => <div key={`vuoto-${i}`} />)}
        {Array.from({ length: numGiorni }).map((_, i) => {
          const giorno = i + 1;
          const turni = turniDelGiorno(giorno);
          const selezionato = giornoSelezionato === giorno;
          return (
            <div
              key={giorno}
              onClick={() => apriGiorno(giorno)}
              style={{
                cursor: 'pointer',
                borderRadius: 6,
                padding: '6px 4px',
                minHeight: 44,
                background: selezionato ? '#1b2436' : 'var(--bg-nested)',
                border: selezionato ? '1px solid var(--accent, #4a7aff)' : '1px solid transparent',
                fontSize: 12,
              }}
            >
              <div>{giorno}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2, marginTop: 2 }}>
                {turni.map((t) => (
                  <span key={t.id} title={ETICHETTA_TIPO[t.tipo]} style={{ width: 8, height: 8, borderRadius: '50%', background: COLORE_TIPO[t.tipo], display: 'inline-block' }} />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {giornoSelezionato !== null && bozza && (
        <div className="card" style={{ background: 'var(--bg-nested)', marginTop: 12 }}>
          <div className="toolbar">
            <strong>Giorno {giornoSelezionato}</strong>
            <button className="secondary" onClick={() => setGiornoSelezionato(null)}>Chiudi</button>
          </div>

          {turniDelGiorno(giornoSelezionato).map((t) => (
            <div key={t.id} className="toolbar" style={{ fontSize: 13, padding: '4px 0' }}>
              <span>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: COLORE_TIPO[t.tipo], display: 'inline-block', marginRight: 6 }} />
                {ETICHETTA_TIPO[t.tipo]}
                {RICHIEDE_ORARIO.includes(t.tipo) && ` · ${t.oraInizio}–${t.oraFine}`}
                {t.tipo === 'reperibilita_passiva' && t.importoComunicato > 0 && ` · €${t.importoComunicato.toFixed(2)}`}
              </span>
              <button className="danger-text" onClick={() => rimuoviTurno(t.id)}>Rimuovi</button>
            </div>
          ))}

          <div className="form-grid" style={{ marginTop: 8 }}>
            <div className="field">
              <label>Tipo</label>
              <select value={bozza.tipo} onChange={(e) => setBozza({ ...bozza, tipo: e.target.value as TurnoGiornaliero['tipo'] })}>
                {Object.entries(ETICHETTA_TIPO).map(([valore, etichetta]) => <option key={valore} value={valore}>{etichetta}</option>)}
              </select>
            </div>
            {RICHIEDE_ORARIO.includes(bozza.tipo) && (
              <>
                <div className="field">
                  <label>Dalle</label>
                  <input type="time" value={bozza.oraInizio} onChange={(e) => setBozza({ ...bozza, oraInizio: e.target.value })} />
                </div>
                <div className="field">
                  <label>Alle</label>
                  <input type="time" value={bozza.oraFine} onChange={(e) => setBozza({ ...bozza, oraFine: e.target.value })} />
                </div>
              </>
            )}
            {bozza.tipo === 'reperibilita_passiva' && (
              <div className="field">
                <label>Importo comunicato (€)</label>
                <input type="number" value={bozza.importoComunicato} onChange={(e) => setBozza({ ...bozza, importoComunicato: parseFloat(e.target.value) || 0 })} />
              </div>
            )}
          </div>
          <button className="primary" style={{ marginTop: 8 }} onClick={aggiungiTurno}>+ Aggiungi al giorno {giornoSelezionato}</button>
        </div>
      )}
    </div>
  );
}
