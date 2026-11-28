// Pagina mostrata SOLO sul sito pubblico (GitHub Pages). Qui non si inserisce nessun dato: spiega cos'è
// FiscAI e come scaricarlo per usarlo in locale, dove vivono davvero i dati di chi lo usa (mai su questo
// sito, mai su un server di nessuno). Ogni persona che lo scarica parte con un'app completamente vuota:
// non esiste nessun account condiviso, nessun login, perché non c'è nessun dato da proteggere qui.

const REPO_URL = 'https://github.com/sabal-devops/fiscai';

export function LandingPubblica() {
  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: '48px 24px', lineHeight: 1.7 }}>
      <h1 style={{ fontSize: 32, marginBottom: 4 }}>FiscAI</h1>
      <p style={{ color: 'var(--text-dim)', fontSize: 16, marginTop: 0 }}>
        Il tuo commercialista digitale personale: cedolini, presenze, spese mediche, scadenze fiscali e un
        assistente IA locale, tutto in un'unica app che gira sul tuo computer.
      </p>

      <div className="card">
        <h2>Come funziona</h2>
        <p>
          FiscAI è pensata per girare <strong>solo sul tuo computer</strong>: nessun dato viene mai inviato a
          un server, nessun account, nessun login. Ogni persona che la scarica parte da zero e costruisce la
          propria situazione importando i propri documenti (cedolini, contratto, spese...): non esiste nessun
          dato condiviso tra chi la usa, perché semplicemente non viene mai salvato da nessuna parte se non sul
          tuo PC.
        </p>
      </div>

      <div className="card">
        <h2>Cosa fa</h2>
        <ul style={{ paddingLeft: 20, margin: 0 }}>
          <li>Analizza i tuoi cedolini (anche da PDF) e verifica minimi CCNL, INPS, TFR, buoni pasto</li>
          <li>Calendario presenze giorno per giorno: ore ordinarie, straordinari, reperibilità</li>
          <li>Spese mediche e detrazione 730, bollo auto, assicurazioni e altre spese fisse</li>
          <li>Scadenzario fiscale e proiezione di eventuali conguagli IRPEF a fine anno</li>
          <li>Un assistente IA opzionale (via Ollama) che gira anch'esso in locale, zero cloud</li>
        </ul>
      </div>

      <div className="card">
        <h2>Come scaricarla e avviarla</h2>
        <p>Serve avere <a href="https://nodejs.org" target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>Node.js</a> installato. Poi, da terminale:</p>
        <div className="formula" style={{ padding: 12, lineHeight: 1.8 }}>
          git clone {REPO_URL}.git<br />
          cd fiscai<br />
          npm install<br />
          npm run dev
        </div>
        <p style={{ color: 'var(--text-dim)', fontSize: 13 }}>
          In alternativa, su GitHub: pulsante verde "Code" → "Download ZIP", poi gli stessi comandi
          <code className="formula" style={{ padding: '1px 6px', marginLeft: 4 }}>npm install</code> e
          <code className="formula" style={{ padding: '1px 6px', marginLeft: 4 }}>npm run dev</code> dentro la cartella estratta.
        </p>
        <p style={{ color: 'var(--text-dim)', fontSize: 13 }}>
          Una volta avviata, apri l'indirizzo che compare nel terminale (di solito <code className="formula" style={{ padding: '1px 6px' }}>http://localhost:5173</code>):
          da lì puoi anche aprirla dal telefono, se è sulla stessa rete Wi-Fi di casa.
        </p>
        <a href={REPO_URL} target="_blank" rel="noreferrer">
          <button className="primary" style={{ marginTop: 8 }}>Vai al codice su GitHub</button>
        </a>
      </div>

      <p style={{ color: 'var(--text-dim)', fontSize: 12, textAlign: 'center', marginTop: 32 }}>
        Codice sorgente libero e consultabile. Nessun dato personale, di nessuno, è mai presente in questo repository.
      </p>
    </div>
  );
}
