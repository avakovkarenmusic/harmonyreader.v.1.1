import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [
        react(),
        tailwindcss(),
        VitePWA({
          registerType: 'autoUpdate',
          includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'mask-icon.svg'],
          manifest: {
            name: 'HarmonyReader',
            short_name: 'HarmonyReader',
            description: 'A premium audiobook experience',
            theme_color: '#050505',
            background_color: '#050505',
            display: 'standalone',
            icons: [
              {
                src: 'https://drive.google.com/uc?export=view&id=1Z0Yle4pYO6zH1XbD7lf2dCnl7TIdyYSx',
                sizes: '192x192',
                type: 'image/png'
              },
              {
                src: 'https://drive.google.com/uc?export=view&id=1Z0Yle4pYO6zH1XbD7lf2dCnl7TIdyYSx',
                sizes: '512x512',
                type: 'image/png'
              }
            ]
          }
        })
      ],
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
