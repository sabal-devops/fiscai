import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// base: '/fiscai/' per la build GitHub Pages (servita sotto questo sottopercorso), './' per la build
// Electron (caricata da file:// locale, dove un percorso assoluto non funzionerebbe), '/' in sviluppo.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? (process.env.ELECTRON_BUILD ? './' : '/fiscai/') : '/',
  plugins: [react()],
}))
