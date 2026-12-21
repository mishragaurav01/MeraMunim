import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

function localNeonApiPlugin(): Plugin {
  const routes: Record<string, string> = {
    '/api/shop/create': '/api/shop/create.ts',
    '/api/shop/verify': '/api/shop/verify.ts',
    '/api/sync': '/api/sync.ts',
  };

  return {
    name: 'local-neon-api',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '');
      if (env.DATABASE_URL && !process.env.DATABASE_URL) {
        process.env.DATABASE_URL = env.DATABASE_URL;
      }

      server.middlewares.use(async (req, res, next) => {
        const urlPath = req.url?.split('?')[0];
        if (!urlPath || !(urlPath in routes)) {
          return next();
        }
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }

        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const bodyText = Buffer.concat(chunks).toString('utf8');
          const mod = (await server.ssrLoadModule(routes[urlPath])) as {
            POST: (request: Request) => Promise<Response>;
          };
          const webReq = new Request(`http://localhost${req.url}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: bodyText,
          });
          const webRes = await mod.POST(webReq);
          res.statusCode = webRes.status;
          webRes.headers.forEach((value, key) => res.setHeader(key, value));
          res.end(await webRes.text());
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Local API error',
            }),
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [
    localNeonApiPlugin(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'ShopLens — Daily Shop Tracker',
        short_name: 'ShopLens',
        description: 'See your shop. Understand your business. Offline-first daily sales and expense tracker.',
        theme_color: '#1E3A8A',
        background_color: '#F8F9FA',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        icons: [
          {
            src: 'pwa-192x192.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any'
          },
          {
            src: 'pwa-512x512.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//]
      }
    })
  ]
});
