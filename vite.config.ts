import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  // Caminho relativo: o mesmo build roda na raiz de um domínio ou dentro de uma subpasta.
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icones/*.png', 'icones/*.svg'],
      manifest: {
        id: 'projeto-thor',
        name: 'Projeto Thor',
        short_name: 'Thor',
        description: 'Treino em 3D, alimentação e progresso. Tudo no aparelho, sem internet.',
        lang: 'pt-BR',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0b1017',
        theme_color: '#0b1017',
        categories: ['health', 'fitness', 'lifestyle'],
        icons: [
          { src: 'icones/icone-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icones/icone-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icones/icone-mascara-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icones/icone-mascara-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Treino de hoje', short_name: 'Treino', url: './#/treino', icons: [{ src: 'icones/icone-192.png', sizes: '192x192' }] },
          { name: 'Alimentação', short_name: 'Comida', url: './#/comida', icons: [{ src: 'icones/icone-192.png', sizes: '192x192' }] },
          { name: 'Registrar peso', short_name: 'Peso', url: './#/progresso?acao=peso', icons: [{ src: 'icones/icone-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,bin,json,txt,webmanifest}'],
        maximumFileSizeToCacheInBytes: 12 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        clientsClaim: true,
      },
    }),
  ],
  server: {
    // Espera o arquivo terminar de ser gravado antes de reler.
    watch: { awaitWriteFinish: { stabilityThreshold: 100, pollInterval: 25 } },
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
