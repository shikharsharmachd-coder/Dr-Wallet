import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => {
  // Vercel sets VERCEL=1 while it builds. There the site lives at the root
  // of its own domain (https://<project>.vercel.app/), so base is "/".
  const onVercel = Boolean(process.env.VERCEL)

  // GitHub Pages serves the site from https://shikharsharmachd-coder.github.io/Dr-Wallet/
  // so that production build (and `npm run preview`) live under /Dr-Wallet/.
  // Locally, `npm run dev` stays at http://localhost:5173/.
  const forGitHubPages = !onVercel && (command === 'build' || isPreview)

  return {
    plugins: [react()],
    base: forGitHubPages ? '/Dr-Wallet/' : '/',
  }
})
