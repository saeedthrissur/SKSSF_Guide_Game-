import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'assets/favicon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'sw-notifications.js',
        ],
        manifest: {
          id: './',
          name: 'SKSSF ഗൈഡ് ഗെയിം',
          short_name: 'SKSSF ഗൈഡ്',
          description:
            'സമസ്തയുടെ പൈതൃകവും SKSSF ഘടനയും 17 വിങ്ങുകളും 62 പാഠങ്ങളിലൂടെയും ചെറു ഗെയിമുകളിലൂടെയും പഠിക്കാനുള്ള ഇന്ററാക്ടീവ് ഗൈഡ് ഗെയിം.',
          theme_color: '#047857',
          background_color: '#F8FAFC',
          display: 'standalone',
          orientation: 'portrait-primary',
          start_url: './',
          scope: './',
          lang: 'ml',
          icons: [
            {
              src: './pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: './pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          importScripts: ['./sw-notifications.js'],
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
          navigateFallbackDenylist: [
            /^\/api\//,
            /\/assets\//,
            /\.(?:js|mjs|css|map|png|jpg|jpeg|webp|svg|ico|mp3|wav|woff2|json)$/i,
          ],
          globPatterns: ['**/*.{html,css,ico,svg,woff2}'],
          globIgnores: [
            '**/assets/voice-gemini/**',
            '**/assets/audio/**',
            '**/assets/aistudio/**',
            '**/assets/*vendor-three*',
            '**/assets/*game-3d-*',
            '**/*.pdf',
          ],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /\/assets\/.*\.js$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'skssf-js-chunks-v2',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 14,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/assets\/(?:audio|voice-gemini)\/.*\.mp3$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'skssf-audio-cache-v2',
                expiration: {
                  maxEntries: 90,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\.(?:png|jpg|jpeg|webp)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'skssf-image-cache-v2',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: process.env.DISABLE_HMR !== 'true',
          type: 'module',
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." still resolve in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.rmSync(distAssets, { recursive: true, force: true });
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            includeDependenciesRecursively: false,
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules\/(react|react-dom)\//,
                priority: 40,
              },
              {
                name: 'vendor-motion',
                test: /node_modules\/motion\//,
                priority: 35,
              },
              {
                name: 'vendor-icons',
                test: /node_modules\/lucide-react\//,
                priority: 35,
              },
              {
                name: 'vendor-three',
                test: /node_modules\/three\//,
                priority: 35,
              },
              {
                name: 'game-3d-scene',
                test: (id: string) => {
                  const isPureSpec =
                    id.includes('careerCampaignConfig') ||
                    id.includes('missionOverrides') ||
                    id.includes('hudControlRegistry') ||
                    id.includes('gameWorldCalendar') ||
                    id.includes('dubaiHubSpec') ||
                    id.includes('rescue-helicopter/winch');
                  if (isPureSpec) return false;
                  return (
                    id.includes('AnnouncementJeep3DScene') ||
                    id.includes('cityVehicleModels3D') ||
                    id.includes('/src/world/') ||
                    id.includes('/src/vehicles/')
                  );
                },
                priority: 25,
              },
              {
                name: 'game-3d-engine',
                test: (id: string) => {
                  const isPureSpec =
                    id.includes('careerCampaignConfig') ||
                    id.includes('missionOverrides') ||
                    id.includes('hudControlRegistry') ||
                    id.includes('gameWorldCalendar') ||
                    id.includes('dubaiHubSpec') ||
                    id.includes('rescue-helicopter/winch');
                  if (isPureSpec) return false;
                  return (
                    id.includes('AnnouncementVehicleGame') ||
                    id.includes('VehicleSimulationHost') ||
                    id.includes('/src/controls/') ||
                    id.includes('/src/ui/maps/') ||
                    id.includes('/src/ui/hud/') ||
                    id.includes('/components/vehicleGame/')
                  );
                },
                priority: 20,
              },
            ],
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
