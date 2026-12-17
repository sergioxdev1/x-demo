import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['x-demo-logo.png', 'x-demo-apple.png', 'pixcomp.svg'],
      manifest: {
        id: './',
        name: 'X Demo',
        short_name: 'X Demo',
        lang: 'es',
        description: 'Tus ideas en escena. Presentaciones para la web, online y offline.',
        theme_color: '#d60083',
        background_color: '#fff7fb',
        display: 'standalone',
        start_url: './',
        scope: './',
        categories: ['productivity', 'education'],
        icons: [
          { src: 'x-demo-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'x-demo-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'x-demo-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
