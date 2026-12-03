import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  // GitHub Pages serves the site from https://shikharsharmachd-coder.github.io/Dr-Wallet/
  // so the production build (and `npm run preview`) live under /Dr-Wallet/.
  // Locally, `npm run dev` stays at http://localhost:5173/.
  base: command === 'build' || isPreview ? '/Dr-Wallet/' : '/',
}))
