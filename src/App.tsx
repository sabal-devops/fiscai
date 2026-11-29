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
  IconSun, IconMoon, IconChevronsLeft,
} from './icons';
import { isOrigineLocaleOLan } from './ambiente';
import { LandingPubblica } from './LandingPubblica';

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
    titolo: 'Spese',
    voci: [
      { id: 'spese', label: 'Spese mediche', Icon: IconHeart },
      { id: 'spesefisse', label: 'Bollo e assicurazioni', Icon: IconWallet },
    ],
  },
  {
    titolo: 'Detrazioni',
    voci: [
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

function sidebarCollassataSalvata(): boolean {
  try {
    return localStorage.getItem('fiscai-sidebar-collassata') === '1';
  } catch {
    return false;
  }
}

function App() {
  const [pagina, setPagina] = useState<Pagina>('dashboard');
  const [tema, setTema] = useState<Tema>(temaSalvato);
  const [collassata, setCollassata] = useState<boolean>(sidebarCollassataSalvata);

  useEffect(() => {
    document.documentElement.setAttribute('data-tema', tema);
    try { localStorage.setItem('fiscai-tema', tema); } catch { /* localStorage non disponibile: va bene lo stesso */ }
  }, [tema]);

  function cambiaCollassata() {
    const nuovo = !collassata;
    setCollassata(nuovo);
    try { localStorage.setItem('fiscai-sidebar-collassata', nuovo ? '1' : '0'); } catch { /* va bene lo stesso */ }
  }

  const suSitoPubblico = !isOrigineLocaleOLan();
  const sezioneCorrente = SEZIONI.find((s) => s.voci.some((v) => v.id === pagina));
  const voceCorrente = sezioneCorrente?.voci.find((v) => v.id === pagina);

  if (suSitoPubblico) {
    return <LandingPubblica />;
  }

  return (
    <div className="app-shell">
      <aside className={collassata ? 'sidebar collassata' : 'sidebar'}>
        <div className="sidebar-brand">
          <div className="logo">FA</div>
          {!collassata && (
            <div className="sidebar-text">
              <h1>FiscAI</h1>
              <div className="sottotitolo">Gestione fiscale personale</div>
            </div>
          )}
        </div>
        <nav>
          {SEZIONI.map((sezione) => (
            <div key={sezione.titolo} className="nav-sezione">
              {!collassata && <div className="nav-sezione-titolo">{sezione.titolo}</div>}
              {sezione.voci.map((v) => (
                <button key={v.id} className={pagina === v.id ? 'active' : ''} onClick={() => setPagina(v.id)} title={v.label}>
                  <v.Icon />
                  {!collassata && <span className="sidebar-text">{v.label}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-azioni">
          <button
            className="sidebar-icon-btn"
            title={tema === 'scuro' ? 'Passa al tema chiaro' : 'Passa al tema scuro'}
            onClick={() => setTema(tema === 'scuro' ? 'chiaro' : 'scuro')}
          >
            {tema === 'scuro' ? <IconSun size={16} /> : <IconMoon size={16} />}
          </button>
          <button
            className="sidebar-icon-btn"
            title={collassata ? 'Espandi il menu' : 'Comprimi il menu'}
            onClick={cambiaCollassata}
          >
            <span className={collassata ? 'icon-flip' : ''}><IconChevronsLeft size={16} /></span>
          </button>
        </div>
        <div className="sidebar-footer">
          <span className="dot" />
          {!collassata && <span className="sidebar-text">Dati salvati solo su questo PC</span>}
        </div>
      </aside>
      <main className="main-content">
        <div className="page-header">
          <div className="breadcrumb">{sezioneCorrente?.titolo ?? 'FiscAI'}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {voceCorrente && <span className="page-header-icon"><voceCorrente.Icon size={18} /></span>}
            <h2>{voceCorrente?.label ?? ''}</h2>
          </div>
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
  );
}

export default App;
