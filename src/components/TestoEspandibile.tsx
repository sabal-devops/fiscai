import { useState } from 'react';

// Molti messaggi di anomalia sono scritti come "titolo breve. spiegazione estesa del perché e
// cosa controllare". Questo componente mostra solo la prima frase e nasconde il resto dietro un
// "altro" cliccabile, per evitare pagine piene di paragrafi quando basta un'occhiata veloce.
const LUNGHEZZA_MINIMA_PER_COLLASSARE = 90;

function dividiPrimaFrase(testo: string): { prima: string; resto: string } {
  const indice = testo.indexOf('. ');
  if (indice === -1 || indice > testo.length - 15) return { prima: testo, resto: '' };
  return { prima: testo.slice(0, indice + 1), resto: testo.slice(indice + 1).trim() };
}

export function TestoEspandibile({ testo, className }: { testo: string; className?: string }) {
  const [aperto, setAperto] = useState(false);
  if (testo.length < LUNGHEZZA_MINIMA_PER_COLLASSARE) {
    return <div className={className}>{testo}</div>;
  }
  const { prima, resto } = dividiPrimaFrase(testo);
  if (!resto) return <div className={className}>{testo}</div>;
  return (
    <div className={className} onClick={() => setAperto(!aperto)} style={{ cursor: 'pointer' }}>
      {aperto ? testo : <>{prima} <span style={{ textDecoration: 'underline', opacity: 0.8 }}>altro</span></>}
    </div>
  );
}
