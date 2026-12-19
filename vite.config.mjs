import { cp, copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { securityHeaders } from './security-headers.mjs';

const rootDir = import.meta.dirname;
const outDir = resolve(rootDir, 'dist');
const sdkVersion = '2.119.0';
const sdkUrl = `/vendor/supabase-${sdkVersion}.js`;
const sdkPath = resolve(rootDir, 'node_modules/@supabase/supabase-js/dist/umd/supabase.js');
const headers = securityHeaders(process.env.EARTHLING_CSP_REPORT_ONLY === '1');

function preserveClassicRuntime() {
  return {
    name: 'preserve-classic-runtime',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const pathname = request.url?.split('?')[0];
        // A local review route uses isolated sample data without loading auth.
        // Neither this route nor its fixture exists in a production build.
        if (pathname === '/owner-preview.html') {
          const source = await readFile(resolve(rootDir, 'owner.html'), 'utf8');
          const preview = source.replace(
            /<script src="\/(?:player-profiles|supabase-client|google-signin)\.js"><\/script>/g,
            ''
          ).replace('  <script src="/owner-report.js', '  <script src="/__owner-preview.js"></script>\n  <script src="/owner-report.js');
          response.setHeader('Content-Type', 'text/html; charset=utf-8');
          response.setHeader('Cache-Control', 'no-store');
          response.end(preview);
          return;
        }
        if (pathname === '/__owner-preview.js') {
          response.setHeader('Content-Type', 'text/javascript; charset=utf-8');
          response.setHeader('Cache-Control', 'no-store');
          response.end(await readFile(resolve(rootDir, 'tests/fixtures/owner-preview.js')));
          return;
        }
        // These are ordered classic scripts, not Vite modules. Serving their
        // original source avoids multi-megabyte inline development sourcemaps.
        if (pathname && /^\/(?:[\w-]+\.js|assets\/globe-[\w-]+\.js|data\/(?:countries|territories|geographic-features)\.js)$/.test(pathname)) {
          try {
            const source = await readFile(resolve(rootDir, pathname.slice(1)));
            response.setHeader('Content-Type', 'text/javascript; charset=utf-8');
            response.setHeader('Cache-Control', 'no-cache');
            response.end(source);
            return;
          } catch { return next(); }
        }
        if (pathname !== sdkUrl) return next();
        response.setHeader('Content-Type', 'text/javascript; charset=utf-8');
        response.end(await readFile(sdkPath));
      });
    },
    transformIndexHtml: {
      order: 'pre',
      handler() {
        return [{
          tag: 'script',
          attrs: { type: 'module', src: '/data/country-economics-entry.ts' },
          injectTo: 'body'
        }];
      }
    },
    async closeBundle() {
      await mkdir(outDir, { recursive: true });
      await mkdir(resolve(outDir, 'vendor'), { recursive: true });
      await copyFile(sdkPath, resolve(outDir, sdkUrl.slice(1)));
      await copyFile(resolve(rootDir, 'node_modules/@supabase/supabase-js/LICENSE'), resolve(outDir, 'vendor/supabase-LICENSE'));
      await writeFile(resolve(outDir, '_headers'), '/*\n' + Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`).join('\n') + '\n' + ['/owner.html', '/owner'].map(path => `${path}\n  Cache-Control: no-store\n  X-Robots-Tag: noindex, nofollow, noarchive\n`).join(''));
      await Promise.all(['about.html', 'about.css', 'robots.txt', 'sitemap.xml', 'privacy.html', 'privacy.css', 'delete-account.html', 'owner.html', 'owner.css', 'color-separation.css', 'theme.css', 'retro-theme.css', 'mobile-native.css', 'player-settings.css', 'santa-scroll.css'].map(file =>
        copyFile(resolve(rootDir, file), resolve(outDir, file))
      ));
      const entries = await readdir(rootDir, { withFileTypes: true });
      await Promise.all(entries
        .filter(entry => entry.isFile() && entry.name.endsWith('.js') && entry.name !== 'vite.config.js')
        .map(entry => copyFile(resolve(rootDir, entry.name), resolve(outDir, entry.name))));
      await Promise.all(['assets', 'sounds', '.well-known'].map(directory =>
        cp(resolve(rootDir, directory), resolve(outDir, directory), { recursive: true })
      ));
      await mkdir(resolve(outDir, 'data'), { recursive: true });
      await Promise.all(['countries.js', 'territories.js', 'geographic-features.js'].map(file =>
        copyFile(resolve(rootDir, 'data', file), resolve(outDir, 'data', file))
      ));
    }
  };
}

export default defineConfig({
  publicDir: false,
  server: { headers },
  preview: { headers },
  build: { cssMinify: true },
  plugins: [preserveClassicRuntime()]
});
