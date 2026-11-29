import { useEffect, useState } from 'react';
import type { Cedolino, Profilo, SpesaMedica, Scadenza, Presenza } from '../types';
import { getProfilo, listaCedolini, listaSpeseMediche, listaScadenze, listaPresenze } from '../db';
import { calcolaDetrazioneSpeseMediche } from '../calc/detrazioniMediche';
import { prossimiReminder } from '../calc/scadenzario';
import { analizzaCedolino } from '../calc/anomalie';
import { calcolaOreStraordinarioAnno, calcolaProiezioneFiscaleAnnuale, LIMITE_STRAORDINARIO_ANNUO_OLTRE_200_DIP } from '../calc/proiezioneAnnuale';
import { calcolaRetribuzioneAttesa, confrontaPresenzeConCedolino, confrontaReperibilita } from '../calc/presenze';
import { TestoEspandibile } from '../components/TestoEspandibile';
import { IconBriefcase, IconDocument, IconShield, IconChecklist, IconHeart, IconWallet } from '../icons';

// Disegna un settore di una ciambella (donut chart) da angoloInizio a angoloFine (in radianti, 0 = ore 12).
function pathSettoreDonut(cx: number, cy: number, rEsterno: number, rInterno: number, angoloInizio: number, angoloFine: number): string {
  const punto = (raggio: number, angolo: number) => [cx + raggio * Math.sin(angolo), cy - raggio * Math.cos(angolo)];
  const grandeArco = angoloFine - angoloInizio > Math.PI ? 1 : 0;
  const [x1, y1] = punto(rEsterno, angoloInizio);
  const [x2, y2] = punto(rEsterno, angoloFine);
  const [x3, y3] = punto(rInterno, angoloFine);
  const [x4, y4] = punto(rInterno, angoloInizio);
  return `M ${x1} ${y1} A ${rEsterno} ${rEsterno} 0 ${grandeArco} 1 ${x2} ${y2} L ${x3} ${y3} A ${rInterno} ${rInterno} 0 ${grandeArco} 0 ${x4} ${y4} Z`;
}

const MESI = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
const MESI_ESTESI = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];

export function Dashboard() {
  const [profilo, setProfilo] = useState<Profilo | undefined>();
  const [cedolini, setCedolini] = useState<Cedolino[]>([]);
  const [spese, setSpese] = useState<SpesaMedica[]>([]);
  const [scadenze, setScadenze] = useState<Scadenza[]>([]);
  const [presenze, setPresenze] = useState<Presenza[]>([]);
  const [meseSelezionato, setMeseSelezionato] = useState<string | null>(null);
  const [dettaglioIrpefAperto, setDettaglioIrpefAperto] = useState(false);
  const [annoSelezionato, setAnnoSelezionato] = useState(new Date().getFullYear());

  useEffect(() => {
    Promise.all([getProfilo(), listaCedolini(), listaSpeseMediche(), listaScadenze(), listaPresenze()]).then(
      ([p, c, s, sc, pr]) => {
        setProfilo(p);
        setCedolini(c);
        setSpese(s);
        setScadenze(sc);
        setPresenze(pr);
      },
    );
  }, []);

  const annoCorrente = annoSelezionato;
  const anniDisponibili = Array.from(new Set([new Date().getFullYear(), ...cedolini.map((c) => c.anno)])).sort((a, b) => b - a);
  const cedoliniAnno = cedolini.filter((c) => c.anno === annoCorrente).sort((a, b) => a.mese - b.mese);

  const lordoCumulato = cedoliniAnno.reduce((acc, c) => acc + c.totaleCompetenze, 0);
  const lordoAtteso = profilo ? (profilo.ral / profilo.mensilita) * cedoliniAnno.length : 0;
  const irpefVersata = cedoliniAnno.reduce((acc, c) => acc + c.irpefTrattenuta, 0);
  const tfrCumulato = cedoliniAnno.length > 0 ? cedoliniAnno[cedoliniAnno.length - 1].tfrAccantonatoCumulato : 0;

  const proiezioneIrpefAnnua = cedoliniAnno.length > 0 && profilo ? (irpefVersata / cedoliniAnno.length) * profilo.mensilita : 0;

  const contributiInpsCumulati = cedoliniAnno.reduce((acc, c) => acc + c.contributiInps, 0);
  const pressioneFiscaleEffettiva = lordoCumulato > 0 ? ((irpefVersata + contributiInpsCumulati) / lordoCumulato) * 100 : 0;

  const speseMedicheAnno = spese.filter((s) => new Date(s.data).getFullYear() === annoCorrente);
  const nettoSpeseMedicheAnno = Math.max(
    0,
    speseMedicheAnno.reduce((a, s) => a + s.importo, 0) - speseMedicheAnno.reduce((a, s) => a + (s.rimborsatoDaFondoSanitario || 0), 0),
  );
  const detrazioneMediche = calcolaDetrazioneSpeseMediche(nettoSpeseMedicheAnno);

  const speseFisseMensili = (profilo?.affittoMensile ?? 0) + (profilo?.finanziamenti.reduce((a, f) => a + f.rataMensile, 0) ?? 0);

  const reminder = prossimiReminder(scadenze);

  const anomaliePerMese = cedoliniAnno.map((c, i) => ({
    cedolino: c,
    anomalie: analizzaCedolino(profilo, c, i > 0 ? cedoliniAnno[i - 1] : undefined),
  }));
  const anomaliePresenze: string[] = [];
  if (profilo) {
    for (const c of cedoliniAnno) {
      const presenzaMese = presenze.find((p) => p.mese === c.mese && p.anno === c.anno);
      if (!presenzaMese) continue;
      const attesa = calcolaRetribuzioneAttesa(profilo, presenzaMese);
      const confronto = confrontaPresenzeConCedolino(attesa, c.retribuzioneBase, c.straordinari);
      if (!confronto.entroTolleranza) anomaliePresenze.push(`${MESI_ESTESI[c.mese - 1]}: ${confronto.messaggio}`);
      if (presenzaMese.reperibilitaImportoComunicato > 0) {
        const confrontoRep = confrontaReperibilita(presenzaMese.reperibilitaImportoComunicato, c.indennita);
        if (confrontoRep.stato === 'da_verificare') anomaliePresenze.push(`${MESI_ESTESI[c.mese - 1]}: ${confrontoRep.messaggio}`);
      }
    }
  }
  const anomalieTotali = [...anomaliePerMese.flatMap((x) => x.anomalie), ...anomaliePresenze];

  const maxNetto = Math.max(1, ...cedoliniAnno.map((c) => c.nettoPagato));
  const nettoCumulato = cedoliniAnno.reduce((acc, c) => acc + c.nettoPagato, 0);
  const altroCumulato = Math.max(0, lordoCumulato - nettoCumulato - irpefVersata - contributiInpsCumulati);
  const fetteComposizione = [
    { etichetta: 'Netto in tasca', valore: nettoCumulato, colore: 'var(--ok)' },
    { etichetta: 'IRPEF', valore: irpefVersata, colore: 'var(--warn)' },
    { etichetta: 'Contributi INPS', valore: contributiInpsCumulati, colore: 'var(--accent)' },
    { etichetta: 'Altro (addizionali, ecc.)', valore: altroCumulato, colore: 'var(--text-dim)' },
  ].filter((f) => f.valore > 0.5);
  const cedolinoSelezionato = anomaliePerMese.find((x) => x.cedolino.id === meseSelezionato);

  const oreStraordinario = calcolaOreStraordinarioAnno(presenze, annoCorrente);
  const proiezioneFiscale = calcolaProiezioneFiscaleAnnuale(profilo, cedolini, presenze, annoCorrente);

  function selezionaMese(id: string) {
    setMeseSelezionato(meseSelezionato === id ? null : id);
  }

  return (
    <div>
      <div className="card">
        <div className="toolbar">
          <h2 style={{ margin: 0 }}>Riepilogo anno {annoCorrente}</h2>
          <select value={annoSelezionato} onChange={(e) => { setAnnoSelezionato(parseInt(e.target.value, 10)); setMeseSelezionato(null); }}>
            {anniDisponibili.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        {annoSelezionato !== new Date().getFullYear() && (
          <div className="card-sottotitolo">
            Stai guardando un anno passato: i dati restano qui per sempre, non serve archiviarli a mano.
            Quando inizia un anno nuovo, seleziona semplicemente l'anno corrente e carica il primo cedolino.
          </div>
        )}
        <div className="stat-grid-overview">
          <div className="stat-box">
            <div className="label"><span className="stat-icon"><IconBriefcase size={14} /></span>Lordo cumulato vs atteso</div>
            <div className="value">€{lordoCumulato.toFixed(0)} <span style={{ fontSize: 13, color: 'var(--text-dim)' }}>/ €{lordoAtteso.toFixed(0)}</span></div>
          </div>
          <div
            className="stat-box stat-box-cliccabile"
            onClick={() => setDettaglioIrpefAperto(!dettaglioIrpefAperto)}
            title="Clicca per vedere il dettaglio mese per mese"
          >
            <div className="label"><span className="stat-icon warn"><IconDocument size={14} /></span>IRPEF versata (proiezione annua: €{proiezioneIrpefAnnua.toFixed(0)}) ↕</div>
            <div className="value">€{irpefVersata.toFixed(0)}</div>
          </div>
          <div className="stat-box">
            <div className="label"><span className="stat-icon"><IconShield size={14} /></span>TFR maturato cumulato</div>
            <div className="value">€{tfrCumulato.toFixed(0)}</div>
          </div>
          <div className="stat-box" title="(IRPEF + contributi INPS) / totale competenze lorde">
            <div className="label"><span className="stat-icon warn"><IconChecklist size={14} /></span>Pressione fiscale e contributiva effettiva</div>
            <div className="value">{pressioneFiscaleEffettiva.toFixed(1)}%</div>
          </div>
          <div className="stat-box">
            <div className="label"><span className="stat-icon ok"><IconHeart size={14} /></span>Detrazione spese mediche recuperabile</div>
            <div className="value" style={{ color: 'var(--ok)' }}>€{detrazioneMediche.detrazioneSpettante.toFixed(0)}</div>
          </div>
          <div className="stat-box" title="Affitto + rate di finanziamenti attivi dal Profilo, al mese">
            <div className="label"><span className="stat-icon"><IconWallet size={14} /></span>Spese fisse mensili (affitto + rate)</div>
            <div className="value">€{speseFisseMensili.toFixed(0)}</div>
          </div>
        </div>

        {dettaglioIrpefAperto && (
          <table style={{ marginTop: 14 }}>
            <thead><tr><th>Mese</th><th>Imponibile</th><th>IRPEF trattenuta</th><th>IRPEF cumulata</th></tr></thead>
            <tbody>
              {cedoliniAnno.map((c) => (
                <tr key={c.id}>
                  <td>{MESI_ESTESI[c.mese - 1]}</td>
                  <td>€{c.imponibileFiscaleMese.toFixed(2)}</td>
                  <td>€{c.irpefTrattenuta.toFixed(2)}</td>
                  <td>€{c.irpefCumulata.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="grid-2col">
      <div className="card">
        <h2>Netto mensile {annoCorrente}</h2>
        <p className="card-sottotitolo">Clicca su una barra per vedere il dettaglio completo del mese.</p>
        {cedoliniAnno.length === 0 && <div className="empty-state">Nessun cedolino caricato per quest'anno.</div>}
        {cedoliniAnno.length > 0 && (
          <svg viewBox={`0 0 ${cedoliniAnno.length * 60} 200`} width="100%" height="200">
            {cedoliniAnno.map((c, i) => {
              const h = (c.nettoPagato / maxNetto) * 160;
              const selezionata = meseSelezionato === c.id;
              return (
                <g
                  key={c.id}
                  transform={`translate(${i * 60}, 0)`}
                  className="barra-dashboard"
                  onClick={() => selezionaMese(c.id)}
                >
                  <title>{`${MESI_ESTESI[c.mese - 1]}: netto €${c.nettoPagato.toFixed(2)} (clicca per il dettaglio)`}</title>
                  <rect x={10} y={180 - h} width={30} height={h} fill="var(--accent)" opacity={selezionata ? 1 : 0.8} rx={4} />
                  <text x={25} y={195} textAnchor="middle" fontSize="10" fill="var(--text-dim)" fontWeight={selezionata ? 700 : 400}>{MESI[c.mese - 1]}</text>
                  <text x={25} y={170 - h} textAnchor="middle" fontSize="10" fontWeight={600} fill="var(--text)">{c.nettoPagato.toFixed(0)}</text>
                </g>
              );
            })}
          </svg>
        )}
      </div>

      <div className="card">
        <h2>Composizione del lordo</h2>
        <p className="card-sottotitolo">Dove va il tuo stipendio lordo cumulato, a colpo d'occhio.</p>
        {fetteComposizione.length === 0 && <div className="empty-state">Nessun cedolino caricato per quest'anno.</div>}
        {fetteComposizione.length > 0 && (() => {
          let angolo = 0;
          const settori = fetteComposizione.map((f) => {
            const quota = f.valore / lordoCumulato;
            const inizio = angolo;
            angolo += quota * Math.PI * 2;
            return { ...f, quota, inizio, fine: angolo };
          });
          return (
            <>
              <svg viewBox="0 0 160 160" width="100%" height="180" style={{ maxWidth: 180, display: 'block', margin: '0 auto' }}>
                {settori.map((s) => (
                  <path key={s.etichetta} d={pathSettoreDonut(80, 80, 76, 48, s.inizio, s.fine)} fill={s.colore} />
                ))}
                <text x="80" y="76" textAnchor="middle" fontSize="11" fill="var(--text-dim)">Lordo</text>
                <text x="80" y="92" textAnchor="middle" fontSize="13" fontWeight={700} fill="var(--text)">€{lordoCumulato.toFixed(0)}</text>
              </svg>
              <div style={{ marginTop: 10 }}>
                {settori.map((s) => (
                  <div key={s.etichetta} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, padding: '3px 0' }}>
                    <span style={{ width: 9, height: 9, borderRadius: '50%', background: s.colore, flexShrink: 0 }} />
                    <span style={{ color: 'var(--text-dim)', flex: 1 }}>{s.etichetta}</span>
                    <span style={{ fontWeight: 600 }}>{(s.quota * 100).toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            </>
          );
        })()}
      </div>
      </div>

      {cedolinoSelezionato && (
        <div className="card">
          <div className="card" style={{ background: 'var(--bg-nested)', marginTop: 4, marginBottom: 0 }}>
            <div className="toolbar">
              <strong>{MESI_ESTESI[cedolinoSelezionato.cedolino.mese - 1]} {cedolinoSelezionato.cedolino.anno}</strong>
              <button className="secondary" onClick={() => setMeseSelezionato(null)}>Chiudi</button>
            </div>
            <div className="stat-grid">
              <div className="stat-box">
                <div className="label">Retribuzione base</div>
                <div className="value">€{cedolinoSelezionato.cedolino.retribuzioneBase.toFixed(2)}</div>
              </div>
              <div className="stat-box">
                <div className="label">Totale competenze</div>
                <div className="value">€{cedolinoSelezionato.cedolino.totaleCompetenze.toFixed(2)}</div>
              </div>
              <div className="stat-box">
                <div className="label">Contributi INPS</div>
                <div className="value">€{cedolinoSelezionato.cedolino.contributiInps.toFixed(2)}</div>
              </div>
              <div className="stat-box">
                <div className="label">IRPEF trattenuta</div>
                <div className="value">€{cedolinoSelezionato.cedolino.irpefTrattenuta.toFixed(2)}</div>
              </div>
              <div className="stat-box">
                <div className="label">Netto pagato</div>
                <div className="value">€{cedolinoSelezionato.cedolino.nettoPagato.toFixed(2)}</div>
              </div>
              <div className="stat-box">
                <div className="label">TFR maturato nel mese</div>
                <div className="value">€{cedolinoSelezionato.cedolino.tfrMaturatoMese.toFixed(2)}</div>
              </div>
            </div>
            {cedolinoSelezionato.anomalie.length === 0 && <div className="badge ok" style={{ marginTop: 10 }}>Nessuna anomalia questo mese</div>}
            {cedolinoSelezionato.anomalie.map((a, i) => (
              <TestoEspandibile key={i} testo={a} className="anomalia" />
            ))}
          </div>
        </div>
      )}

      <div className="grid-2col">
      <div className="card">
        <h2>Straordinari e proiezione fiscale {annoCorrente}</h2>
        <p className="card-sottotitolo">
          Per vedere l'effetto di straordinari futuri prima ancora che arrivi il cedolino, inserisci una
          presenza anche per un mese non ancora passato in "Presenze": questa proiezione la userà subito.
        </p>
        <div className="stat-grid">
          <div className="stat-box">
            <div className="label">Ore di straordinario nell'anno</div>
            <div className="value">{oreStraordinario.oreTotaliAnno.toFixed(1)} <span style={{ fontSize: 13, color: 'var(--text-dim)' }}>/ {LIMITE_STRAORDINARIO_ANNUO_OLTRE_200_DIP} limite CCNL</span></div>
          </div>
          {proiezioneFiscale.disponibile && (
            <div className="stat-box">
              <div className="label">Imponibile annuo stimato</div>
              <div className="value">€{proiezioneFiscale.imponibileAnnuoStimato.toFixed(0)}</div>
            </div>
          )}
        </div>
        <div
          className={
            oreStraordinario.esito === 'superato' ? 'anomalia'
              : oreStraordinario.esito === 'attenzione' ? 'anomalia'
              : 'badge ok'
          }
          style={{ marginTop: 10, display: 'block' }}
        >
          {oreStraordinario.messaggio}
        </div>
        {proiezioneFiscale.disponibile ? (
          <div
            className={proiezioneFiscale.direzioneConguaglio === 'debito' ? 'anomalia' : proiezioneFiscale.direzioneConguaglio === 'credito' ? 'badge ok' : 'badge ok'}
            style={{ marginTop: 10, display: 'block' }}
          >
            {proiezioneFiscale.messaggio}
          </div>
        ) : (
          <div className="empty-state">{proiezioneFiscale.messaggio}</div>
        )}
      </div>

      <div className="card">
        <h2>Alert attivi</h2>
        {reminder.length === 0 && anomalieTotali.length === 0 && <div className="badge ok">Nessun alert attivo</div>}
        {reminder.map(({ scadenza, giorniRimanenti }) => (
          <div key={scadenza.id} className="anomalia">Scadenza: {scadenza.titolo} ({giorniRimanenti >= 0 ? `${giorniRimanenti} giorni` : 'scaduta'})</div>
        ))}
        {anomalieTotali.slice(0, 10).map((a, i) => (
          <TestoEspandibile key={i} testo={a} className="anomalia" />
        ))}
      </div>
      </div>
    </div>
  );
}
