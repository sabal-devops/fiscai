// Pagina mostrata SOLO sul sito pubblico (GitHub Pages). Qui non si inserisce nessun dato: spiega cos'è
// FiscAI e come scaricarlo per usarlo in locale, dove vivono davvero i dati di chi lo usa (mai su questo
// sito, mai su un server di nessuno). Ogni persona che lo scarica parte con un'app completamente vuota:
// non esiste nessun account condiviso, nessun login, perché non c'è nessun dato da proteggere qui.
import {
  IconDocument, IconClock, IconHeart, IconWallet, IconCalendar, IconMessage,
  IconShield, IconChecklist,
} from './icons';

const REPO_URL = 'https://github.com/sabal-devops/fiscai';
const RELEASE_URL = `${REPO_URL}/releases/latest/download/FiscAI-Setup.exe`;

const FUNZIONALITA = [
  { Icon: IconDocument, titolo: 'Cedolini sotto controllo', testo: 'Carica il PDF: FiscAI verifica da sola minimi CCNL, INPS, TFR e buoni pasto, e ti segnala cosa non torna.' },
  { Icon: IconClock, titolo: 'Presenze giorno per giorno', testo: 'Calendario con orari e tipo di turno: ordinario, straordinario, reperibilità. I totali si calcolano da soli.' },
  { Icon: IconHeart, titolo: 'Spese mediche e 730', testo: 'Registra le spese, FiscAI calcola la detrazione spettante e ti ricorda di chiedere il rimborso al fondo sanitario.' },
  { Icon: IconWallet, titolo: 'Bollo, assicurazioni, rate', testo: 'Tutte le spese fisse ricorrenti in un unico posto, con promemoria prima delle scadenze.' },
  { Icon: IconCalendar, titolo: 'Scadenzario fiscale', testo: 'CU, 730, versamenti: FiscAI calcola le date giuste per te, non quelle generiche di un calendario qualunque.' },
  { Icon: IconMessage, titolo: 'Assistente IA locale', testo: 'Fai domande in linguaggio naturale a un\'IA che gira sul tuo PC (Ollama): gratis, per sempre, zero cloud.' },
];

const PERCHE = [
  { Icon: IconShield, titolo: '100% locale', testo: 'Ogni dato resta sul tuo computer. Nessun server, nessun account, nessuna fuga di dati perché non c\'è un posto da cui possano uscire.' },
  { Icon: IconWallet, titolo: 'Gratis, per sempre', testo: 'Nessun abbonamento, nessuna versione premium a pagamento. Il codice è pubblico e lo rimarrà.' },
  { Icon: IconChecklist, titolo: 'Formule trasparenti', testo: 'Ogni calcolo mostra la formula usata e la fonte: mai un numero "calato dall\'alto" senza spiegazione.' },
];

export function LandingPubblica() {
  return (
    <div style={{ lineHeight: 1.7 }}>
      {/* Hero */}
      <section style={{
        background: 'linear-gradient(180deg, var(--bg-elevated) 0%, var(--bg) 100%)',
        borderBottom: '1px solid var(--border)',
        padding: '64px 24px 56px',
      }}>
        <div className="landing-hero-grid" style={{ maxWidth: 1040, margin: '0 auto' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
              <div style={{ width: 36, height: 36, borderRadius: 9, background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#06101f', fontWeight: 800, fontSize: 16 }}>FA</div>
              <strong style={{ fontSize: 18 }}>FiscAI</strong>
            </div>
            <h1 style={{ fontSize: 40, lineHeight: 1.15, margin: '0 0 16px' }}>
              Il tuo commercialista digitale, <span style={{ color: 'var(--accent)' }}>sul tuo computer</span>
            </h1>
            <p style={{ color: 'var(--text-dim)', fontSize: 17, margin: '0 0 28px' }}>
              Cedolini, presenze, spese mediche, scadenze fiscali e un assistente IA. Nessun dato lascia mai
              il tuo PC: niente account, niente abbonamenti, niente cloud.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
              <a href={RELEASE_URL}><button className="primary" style={{ fontSize: 15, padding: '11px 22px' }}>Scarica per Windows</button></a>
              <a href="#download"><button className="secondary" style={{ fontSize: 15, padding: '11px 22px' }}>Altri modi per installarla</button></a>
            </div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13, color: 'var(--text-dim)' }}>
              <span>100% locale</span>
              <span>· Gratuito</span>
              <span>· Open source</span>
            </div>
          </div>
          <div style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            borderRadius: 14,
            padding: 10,
            boxShadow: '0 20px 60px rgba(0,0,0,0.35)',
          }}>
            <div style={{ display: 'flex', gap: 6, padding: '4px 6px 10px' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--danger)' }} />
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--warn)' }} />
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--ok)' }} />
            </div>
            <img
              src={`${import.meta.env.BASE_URL}screenshot-dashboard.jpg`}
              alt="Panoramica di FiscAI"
              style={{ width: '100%', borderRadius: 8, display: 'block' }}
            />
          </div>
        </div>
      </section>

      {/* Funzionalità */}
      <section style={{ padding: '56px 24px', maxWidth: 1040, margin: '0 auto' }}>
        <h2 style={{ fontSize: 26, textAlign: 'center', marginBottom: 8 }}>Tutto quello che serve, in un posto solo</h2>
        <p style={{ color: 'var(--text-dim)', textAlign: 'center', maxWidth: 560, margin: '0 auto 36px' }}>
          Non solo il 730: una gestione fiscale completa, pensata per un dipendente privato senza partita IVA.
        </p>
        <div className="landing-grid-3">
          {FUNZIONALITA.map((f) => (
            <div key={f.titolo} className="card" style={{ margin: 0 }}>
              <div className="stat-icon" style={{ width: 34, height: 34, marginBottom: 12 }}><f.Icon size={18} /></div>
              <h2 style={{ fontSize: 15 }}>{f.titolo}</h2>
              <p style={{ color: 'var(--text-dim)', fontSize: 13, margin: 0 }}>{f.testo}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Perché è diverso */}
      <section style={{ padding: '0 24px 56px', maxWidth: 1040, margin: '0 auto' }}>
        <div className="landing-grid-3">
          {PERCHE.map((f) => (
            <div key={f.titolo} style={{ textAlign: 'center', padding: '0 12px' }}>
              <div className="stat-icon ok" style={{ width: 40, height: 40, margin: '0 auto 14px' }}><f.Icon size={20} /></div>
              <h2 style={{ fontSize: 16 }}>{f.titolo}</h2>
              <p style={{ color: 'var(--text-dim)', fontSize: 13 }}>{f.testo}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Download */}
      <section id="download" style={{ padding: '56px 24px', background: 'var(--bg-elevated)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ maxWidth: 1040, margin: '0 auto' }}>
          <h2 style={{ fontSize: 26, textAlign: 'center', marginBottom: 36 }}>Scaricala e inizia</h2>
          <div className="landing-grid-2">
            <div className="card" style={{ margin: 0, borderColor: 'var(--accent)' }}>
              <span className="badge ok" style={{ marginBottom: 10 }}>Consigliato</span>
              <h2>Installer per Windows</h2>
              <p className="card-sottotitolo">
                Un vero programma installabile: scarichi, apri il file, segui l'installazione come per
                qualsiasi altro programma. Nessun terminale, nessun requisito da installare a parte.
              </p>
              <a href={RELEASE_URL}><button className="primary">Scarica FiscAI per Windows</button></a>
              <p style={{ color: 'var(--text-dim)', fontSize: 12, marginTop: 14 }}>
                Al primo avvio Windows potrebbe mostrare "Windows ha protetto il tuo PC" (non è firmato
                digitalmente): clicca <strong>"Ulteriori informazioni" → "Esegui comunque"</strong>.
              </p>
            </div>

            <div className="card" style={{ margin: 0 }}>
              <h2>Avvio da browser</h2>
              <p className="card-sottotitolo">
                Scarica questo file e fai doppio clic: verifica da solo Git e Node.js (e ti dice dove
                scaricarli se mancano), poi scarica FiscAI e la avvia nel browser. Si aggiorna da solo a ogni
                avvio.
              </p>
              <a href={`${import.meta.env.BASE_URL}Avvia-FiscAI.bat`} download><button className="secondary">Scarica Avvia-FiscAI.bat</button></a>
              <p style={{ color: 'var(--text-dim)', fontSize: 12, marginTop: 14 }}>
                Una volta avviata, apri <code className="formula" style={{ padding: '1px 6px' }}>http://localhost:5180</code> —
                raggiungibile anche dal telefono, sulla stessa rete Wi-Fi di casa.
              </p>
            </div>
          </div>

          <details style={{ marginTop: 20, textAlign: 'center' }}>
            <summary style={{ cursor: 'pointer', color: 'var(--text-dim)', fontSize: 13 }}>Preferisci farlo a mano da terminale?</summary>
            <div className="formula" style={{ padding: 12, lineHeight: 1.8, marginTop: 8, maxWidth: 420, margin: '8px auto 0', textAlign: 'left' }}>
              git clone {REPO_URL}.git<br />
              cd fiscai<br />
              npm install<br />
              npm run dev
            </div>
          </details>

          <p style={{ color: 'var(--text-dim)', fontSize: 12, textAlign: 'center', marginTop: 24 }}>
            Nota sui dati: l'installer e l'avvio da browser tengono i dati in due archivi locali separati.
            Usane uno solo come copia principale; con "Esporta dati" puoi comunque spostarli da uno all'altro.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ padding: '32px 24px', textAlign: 'center' }}>
        <a href={REPO_URL} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)', fontSize: 13 }}>Codice sorgente su GitHub</a>
        <p style={{ color: 'var(--text-dim)', fontSize: 12, marginTop: 10 }}>
          Nessun dato personale, di nessuno, è mai presente in questo repository.
        </p>
      </footer>
    </div>
  );
}
