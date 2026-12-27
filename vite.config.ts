import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// base './' lets one build work on GitHub Pages (/repo/), Cloudflare Pages (/) and inside the iOS app.
export default defineConfig({
  base: './',
  plugins: [react(), tailwind(), VitePWA({
    registerType: 'prompt', injectRegister: false, manifest: {
      id: './', name: 'YZ Race Coach', short_name: 'Race Coach', description: 'استعداد خمسة أيام لسباق مشي وجري 10 كم، بدون إنترنت',
      lang: 'ar', dir: 'rtl', start_url: './', scope: './', display: 'standalone', orientation: 'portrait',
      background_color: '#EEF1F4', theme_color: '#C2371D', categories: ['fitness', 'health', 'sports'],
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
    },
    workbox: { globPatterns: ['**/*.{js,css,html,png,svg,woff2}'], navigateFallback: 'index.html', cleanupOutdatedCaches: true },
  })],
  build: { outDir: 'dist', target: 'es2022', chunkSizeWarningLimit: 700 },
  server: { port: 5175, strictPort: true },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' },
});
