// Processo principale di Electron: apre una finestra desktop che carica l'app FiscAI già compilata
// (dist/index.html). Nessun server, nessuna rete esterna: i dati restano nell'archivio locale di
// questa finestra (una porzione dedicata del profilo Electron dell'app, gestita in automatico da
// Chromium/Electron), esattamente come l'IndexedDB di un browser.
const { app, BrowserWindow } = require('electron');
const path = require('node:path');

function creaFinestra() {
  const finestra = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 900,
    minHeight: 600,
    title: 'FiscAI',
    backgroundColor: '#161b26',
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  finestra.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

app.whenReady().then(() => {
  creaFinestra();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) creaFinestra();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
