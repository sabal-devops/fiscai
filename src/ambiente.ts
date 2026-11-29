// Distingue "sono servito da un indirizzo privato/del mio PC" da "sono servito dal sito pubblico
// (GitHub Pages)". Usato per: (1) sapere se l'assistente IA può provare a contattare Ollama (i browser
// bloccano sempre i siti pubblici che contattano una rete privata, per sicurezza - Private Network
// Access); (2) mostrare un avviso quando si è sul sito pubblico, dove i dati inseriti restano SOLO
// in quel browser e non si uniscono mai a quelli della versione locale sul PC.
export function isOrigineLocaleOLan(): boolean {
  if (typeof window === 'undefined') return false;
  // L'app installata (Electron) carica la pagina da file:// (hostname vuoto): è sempre "locale".
  if (window.location.protocol === 'file:') return true;
  const host = window.location.hostname;
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local')) return true;
  // Indirizzi IP privati standard (RFC 1918): raggiungibili solo dalla propria rete Wi-Fi/LAN di casa.
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(host)) return true;
  return false;
}
