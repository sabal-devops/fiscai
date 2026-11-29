// Pagina mostrata SOLO sul sito pubblico (GitHub Pages). Qui non si inserisce nessun dato: spiega cos'è
// FiscAI e come scaricarlo per usarlo in locale, dove vivono davvero i dati di chi lo usa (mai su questo
// sito, mai su un server di nessuno). Ogni persona che lo scarica parte con un'app completamente vuota:
// non esiste nessun account condiviso, nessun login, perché non c'è nessun dato da proteggere qui.

const REPO_URL = 'https://github.com/sabal-devops/fiscai';
const RELEASE_URL = `${REPO_URL}/releases/latest/download/FiscAI-Setup.exe`;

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
        <h2>Installala sul tuo PC (Windows)</h2>
        <p>
          Un vero programma installabile: scarichi, apri il file, segui l'installazione come per qualsiasi
          altro programma. Nessun terminale, nessun requisito da installare a parte.
        </p>
        <a href={RELEASE_URL}>
          <button className="primary" style={{ marginTop: 4 }}>Scarica FiscAI per Windows</button>
        </a>
        <p style={{ color: 'var(--text-dim)', fontSize: 13, marginTop: 14 }}>
          Al primo avvio Windows potrebbe mostrare "Windows ha protetto il tuo PC" (non è firmato
          digitalmente): clicca <strong>"Ulteriori informazioni" → "Esegui comunque"</strong>, è normale per
          software non commerciale.
        </p>
      </div>

      <div className="card">
        <h2>In alternativa: avvio da browser</h2>
        <p className="card-sottotitolo">
          Scarica questo file e fai doppio clic: controlla da solo se hai già Git e Node.js (e ti dice dove
          scaricarli se mancano), poi scarica FiscAI, installa tutto il necessario e la avvia nel browser.
          Utile se preferisci restare aggiornato automaticamente a ogni nuova versione.
        </p>
        <a href={`${import.meta.env.BASE_URL}Avvia-FiscAI.bat`} download>
          <button className="secondary" style={{ marginTop: 4 }}>Scarica Avvia-FiscAI.bat</button>
        </a>
        <p style={{ color: 'var(--text-dim)', fontSize: 13, marginTop: 14 }}>
          Una volta avviata, apri <code className="formula" style={{ padding: '1px 6px' }}>http://localhost:5180</code>:
          da lì puoi anche aprirla dal telefono, se è sulla stessa rete Wi-Fi di casa.
        </p>
        <details style={{ marginTop: 10 }}>
          <summary style={{ cursor: 'pointer', color: 'var(--text-dim)', fontSize: 13 }}>Preferisci farlo a mano da terminale?</summary>
          <div className="formula" style={{ padding: 12, lineHeight: 1.8, marginTop: 8 }}>
            git clone {REPO_URL}.git<br />
            cd fiscai<br />
            npm install<br />
            npm run dev
          </div>
        </details>
        <a href={REPO_URL} target="_blank" rel="noreferrer">
          <button className="secondary" style={{ marginTop: 10 }}>Vai al codice su GitHub</button>
        </a>
      </div>

      <p style={{ color: 'var(--text-dim)', fontSize: 12 }}>
        Nota sui dati: la versione installata e quella avviata da browser tengono i dati in due posti
        separati (il proprio archivio locale). Usane una sola come copia principale; con "Esporta dati"
        puoi comunque spostare i dati da una all'altra.
      </p>

      <p style={{ color: 'var(--text-dim)', fontSize: 12, textAlign: 'center', marginTop: 32 }}>
        Codice sorgente libero e consultabile. Nessun dato personale, di nessuno, è mai presente in questo repository.
      </p>
    </div>
  );
}
