import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon.svg'],
      manifest: {
        name: 'Ежедневник',
        short_name: 'Ежедневник',
        description: 'Ежедневник: планы на день, неделю, месяц и год, задачи по часам',
        lang: 'ru',
        start_url: '/',
        display: 'standalone',
        background_color: '#e7dfcd',
        theme_color: '#2f5d8a',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        // кэшируем для офлайна только нужные шрифты (кириллица и латиница, woff2)
        globPatterns: ['**/*.{js,css,html,svg,webmanifest}', 'assets/*-{cyrillic,latin}-[0-9]*.woff2'],
        navigateFallback: '/index.html',
      },
    }),
  ],
});
