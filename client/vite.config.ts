import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

/* The preview sends the same security headers as the live site, so a blocked script shows up before it ships. */
const headers = Object.fromEntries(JSON.parse(readFileSync('../vercel.json', 'utf8')).headers[0].headers.map((h: { key: string; value: string }) => [h.key, h.value]));

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Our own service worker: offline files, notifications and pictures shared from other apps.
      strategies: 'injectManifest', srcDir: 'src', filename: 'sw.ts',
      injectManifest: { globPatterns: ['**/*.{js,css,html,svg,woff2,wasm}'] },
      includeAssets: [],
      manifest: {
        id: '/', name: 'PassVault', short_name: 'PassVault', description: 'Passwords, passes and documents, encrypted on your device. Scan any code.',
        lang: 'en', start_url: '/dashboard', scope: '/', display: 'standalone', background_color: '#100E0D', theme_color: '#100E0D', categories: ['utilities', 'productivity', 'security'],
        launch_handler: { client_mode: 'navigate-existing' },
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Scan a code', short_name: 'Scan', url: '/scan', icons: [{ src: '/shortcut-scan.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'My passes', short_name: 'Passes', url: '/dashboard/passes', icons: [{ src: '/shortcut-pass.png', sizes: '192x192', type: 'image/png' }] },
          { name: 'Passwords', url: '/dashboard/passwords', icons: [{ src: '/shortcut-password.png', sizes: '192x192', type: 'image/png' }] },
        ],
        share_target: { action: '/scan', method: 'POST', enctype: 'multipart/form-data', params: { files: [{ name: 'image', accept: ['image/*'] }] } },
        screenshots: [
          { src: '/screens/passes.jpg', sizes: '780x1688', type: 'image/jpeg', form_factor: 'narrow', label: 'Your passes' },
          { src: '/screens/scan.jpg', sizes: '780x1688', type: 'image/jpeg', form_factor: 'narrow', label: 'Scan any code' },
          { src: '/screens/desktop.jpg', sizes: '1440x900', type: 'image/jpeg', form_factor: 'wide', label: 'The vault on a computer' },
        ],
      },
    }),
  ],
  server: { proxy: { '/api': 'http://localhost:5000' } },
  preview: { headers, proxy: { '/api': 'http://localhost:5000' } },
});
