import { useEffect, useState } from 'react';
import './App.css';
import { Profilo } from './pages/Profilo';
import { Cedolini } from './pages/Cedolini';
import { Presenze } from './pages/Presenze';
import { Contratto } from './pages/Contratto';
import { SpeseMediche } from './pages/SpeseMediche';
import { SpeseFisse } from './pages/SpeseFisse';
import { Checklist730 } from './pages/Checklist730';
import { Routine } from './pages/Routine';
import { Assistente } from './pages/Assistente';
import { Scadenzario } from './pages/Scadenzario';
import { Dashboard } from './pages/Dashboard';
import { Export } from './pages/Export';
import {
  IconHome, IconChecklist, IconUser, IconDocument, IconClock, IconBriefcase,
  IconHeart, IconShield, IconCalendar, IconMessage, IconDownload, IconWallet,
} from './icons';
import { isOrigineLocaleOLan } from './ambiente';

type Pagina = 'dashboard' | 'routine' | 'profilo' | 'cedolini' | 'presenze' | 'contratto' | 'spese' | 'spesefisse' | 'checklist' | 'scadenzario' | 'assistente' | 'export';

interface VoceMenu { id: Pagina; label: string; Icon: (p: { size?: number }) => React.JSX.Element; }
interface SezioneMenu { titolo: string; voci: VoceMenu[]; }

const SEZIONI: SezioneMenu[] = [
  {
    titolo: 'Oggi',
    voci: [
      { id: 'dashboard', label: 'Panoramica', Icon: IconHome },
      { id: 'routine', label: 'Cosa devo fare', Icon: IconChecklist },
    ],
  },
  {
    titolo: 'I miei dati',
    voci: [
      { id: 'profilo', label: 'Profilo', Icon: IconUser },
      { id: 'cedolini', label: 'Cedolini', Icon: IconDocument },
      { id: 'presenze', label: 'Presenze', Icon: IconClock },
      { id: 'contratto', label: 'Contratto', Icon: IconBriefcase },
    ],
  },
  {
    titolo: 'Spese e detrazioni',
    voci: [
      { id: 'spese', label: 'Spese mediche', Icon: IconHeart },
      { id: 'spesefisse', label: 'Bollo e assicurazioni', Icon: IconWallet },
      { id: 'checklist', label: 'Documenti per il 730', Icon: IconShield },
    ],
  },
  {
    titolo: 'Scadenze',
    voci: [
      { id: 'scadenzario', label: 'Scadenzario', Icon: IconCalendar },
    ],
  },
  {
    titolo: 'Strumenti',
    voci: [
      { id: 'assistente', label: 'Assistente IA', Icon: IconMessage },
      { id: 'export', label: 'Esporta dati', Icon: IconDownload },
    ],
  },
];

type Tema = 'scuro' | 'chiaro';

function temaSalvato(): Tema {
  try {
    const v = localStorage.getItem('fiscai-tema');
    return v === 'chiaro' ? 'chiaro' : 'scuro';
  } catch {
    return 'scuro';
  }
}

function App() {
  const [pagina, setPagina] = useState<Pagina>('dashboard');
  const [tema, setTema] = useState<Tema>(temaSalvato);

  useEffect(() => {
    document.documentElement.setAttribute('data-tema', tema);
    try { localStorage.setItem('fiscai-tema', tema); } catch { /* localStorage non disponibile: va bene lo stesso */ }
  }, [tema]);

  const suSitoPubblico = !isOrigineLocaleOLan();
  const sezioneCorrente = SEZIONI.find((s) => s.voci.some((v) => v.id === pagina));
  const voceCorrente = sezioneCorrente?.voci.find((v) => v.id === pagina);

  return (
    <div className="app-shell" style={{ flexDirection: 'column' }}>
      {suSitoPubblico && (
        <div style={{ background: 'var(--warn)', color: '#1a1200', padding: '8px 16px', fontSize: 13, textAlign: 'center' }}>
          Stai usando la versione pubblica dimostrativa di FiscAI: quello che inserisci qui resta solo in
          questo browser e <strong>non si unisce ai tuoi dati reali</strong>. Per i tuoi dati veri, usa il
          collegamento "FiscAI (con assistente)" sul tuo Desktop.
        </div>
      )}
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
      <aside className="sidebar">
        <div className="toolbar" style={{ padding: '0 16px' }}>
          <h1 style={{ margin: 0 }}>FiscAI</h1>
          <button
            className="secondary"
            title={tema === 'scuro' ? 'Passa al tema chiaro' : 'Passa al tema scuro'}
            onClick={() => setTema(tema === 'scuro' ? 'chiaro' : 'scuro')}
          >
            {tema === 'scuro' ? 'Chiaro' : 'Scuro'}
          </button>
        </div>
        <nav>
          {SEZIONI.map((sezione) => (
            <div key={sezione.titolo} className="nav-sezione">
              <div className="nav-sezione-titolo">{sezione.titolo}</div>
              {sezione.voci.map((v) => (
                <button key={v.id} className={pagina === v.id ? 'active' : ''} onClick={() => setPagina(v.id)}>
                  <v.Icon />
                  <span>{v.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <main className="main-content">
        <div className="page-header">
          <div className="breadcrumb">{sezioneCorrente?.titolo ?? 'FiscAI'}</div>
          <h2>{voceCorrente?.label ?? ''}</h2>
        </div>
        {pagina === 'dashboard' && <Dashboard />}
        {pagina === 'routine' && <Routine />}
        {pagina === 'profilo' && <Profilo />}
        {pagina === 'cedolini' && <Cedolini />}
        {pagina === 'presenze' && <Presenze />}
        {pagina === 'contratto' && <Contratto />}
        {pagina === 'spese' && <SpeseMediche />}
        {pagina === 'spesefisse' && <SpeseFisse />}
        {pagina === 'checklist' && <Checklist730 />}
        {pagina === 'scadenzario' && <Scadenzario />}
        {pagina === 'assistente' && <Assistente />}
        {pagina === 'export' && <Export />}
      </main>
      </div>
    </div>
  );
}

export default App;
