import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { createHash } from 'node:crypto';
import { firebaseConfig } from './src/firebase-config';
import { SITE } from './src/lib/site';
import { sitePages } from './scripts/pages';

const site = process.env.SITE_URL || SITE;

/**
 * Tells the browser to run only our own code and to talk only to us and, once accounts are on, to Firebase.
 * If you switch on reCAPTCHA in Firebase, allow https://www.google.com and https://www.gstatic.com here too.
 */
const policy = () => ({
  name: 'content-security-policy',
  apply: 'build' as const,
  transformIndexHtml: { order: 'post' as const, handler(html: string) {
    const emulator = process.env.VITE_AUTH_EMULATOR ?? '';
    const on = !!firebaseConfig.apiKey || !!emulator;
    const own = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
    const rules = [
      "default-src 'self'",
      ['script-src', "'self'", "'wasm-unsafe-eval'", ...own, on && 'https://apis.google.com'],
      "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "font-src 'self' data:", "worker-src 'self' blob:",
      ['connect-src', "'self'", on && 'https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://apis.google.com', emulator],
      ['frame-src', on ? `https://${firebaseConfig.authDomain || 'localhost'}` : "'none'", emulator],
      "object-src 'none'", "base-uri 'self'", "form-action 'self'",
    ].map((r) => (Array.isArray(r) ? r.filter(Boolean).join(' ') : r)).join('; ');
    return html.replace('<meta charset="utf-8" />', `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${rules}" />\n    <meta name="referrer" content="strict-origin-when-cross-origin" />`);
  } },
});

// The live address decides the paths. SITE_URL=./ builds one page with relative paths, for a folder or a phone app.
export default defineConfig({
  base: site === './' ? './' : new URL(site).pathname,
  // The course text gets its own file, so browsers can cache it apart from the app.
  build: { chunkSizeWarningLimit: 1500, rollupOptions: { output: { manualChunks: (id: string) => (id.includes('courses.json') ? 'courses' : undefined) } } },
  plugins: [
    react(),
    policy(),
    site !== './' && sitePages(site),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'icon-180.png'],
      manifest: {
        name: 'Trapline: chess openings and traps',
        short_name: 'Trapline',
        description: 'Learn chess openings and their traps by playing them on the board. Completely free.',
        theme_color: '#191b1b',
        background_color: '#191b1b',
        display: 'standalone',
        start_url: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,svg,png,webp,woff2,json,wasm}', site === './' ? 'index.html' : 'app.html'],
        navigateFallback: site === './' ? 'index.html' : 'app.html',
        maximumFileSizeToCacheInBytes: 4_000_000,
      },
    }),
  ],
});
