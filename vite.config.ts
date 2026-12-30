import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

/** GitHub Pages cannot send headers, so the policy is written into the page at build time. */
const policy = (supabase: string): Plugin => ({
  name: 'content-security-policy', apply: 'build',
  transformIndexHtml: html => {
    const host = supabase ? ` ${new URL(supabase).origin} ${new URL(supabase).origin.replace('https', 'wss')}` : ''
    const csp = `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob: https://upload.wikimedia.org; connect-src 'self'${host}; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'`
    return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`)
  },
})
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_'); const base = process.env.BASE_PATH ?? '/diamond-iq/'
  return {
    base, build: { sourcemap: false, target: 'es2022', chunkSizeWarningLimit: 800, rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'content', test: /src[\\/]content/ }, { name: 'vendor', test: /node_modules[\\/](react|react-dom|scheduler|zod|idb)[\\/]/ }] } } } },
    plugins: [react(), policy(env.VITE_SUPABASE_URL ?? ''), VitePWA({
      registerType: 'prompt', includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: { id: base, name: 'Diamond IQ', short_name: 'Diamond IQ', description: 'Baseball film study and development', lang: 'en-CA', start_url: `${base}#/`, scope: base, display: 'standalone', background_color: '#f6f3ea', theme_color: '#121c2b', categories: ['education', 'sports'], icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] },
      // Only files from this build are stored. Account requests and third-party video are never cached.
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png}', '**/*latin-w*.woff2'], runtimeCaching: [], navigateFallback: `${base}index.html`, cleanupOutdatedCaches: true, clientsClaim: false, skipWaiting: false },
    })],
    test: { include: ['tests/**/*.test.ts'], environment: 'node' },
  }
})
