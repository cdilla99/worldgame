import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import { dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contentSecurityPolicy, securityHeaders } from '../../security-headers.mjs';
import { sampleAccount } from '../../tests/e2e/helpers/santa-account.mjs';
import { installReviewStorage, installReviewBehaviour, installReviewGoogle } from './browser-fixture.mjs';

const directory = dirname(fileURLToPath(import.meta.url));
export const scenarios = Object.freeze(['guest', 'new-account', 'near-hard', 'near-expert', 'hard-unlocked', 'expert-unlocked', 'all-earned', 'sync-error']);
const scriptHashes = contentSecurityPolicy.split('; ').find(value => value.startsWith('script-src ')).split(' ').filter(value => /^'sha256-/.test(value));
export const reviewPolicy = [
  "default-src 'self'", "script-src 'self' " + scriptHashes.join(' '), "style-src 'self' 'unsafe-inline'",
  "connect-src 'self'", "img-src 'self' data: blob: https://flagcdn.com", "font-src 'self'", "media-src 'self' blob:",
  "frame-src 'self'", "worker-src 'self' blob:", "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'self'"
].join('; ');
const mime = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg' };
const inside = (root, file) => { const path = relative(root, file); return path !== '..' && !path.startsWith('..' + sep) && !isAbsolute(path); };

export function reviewOptions(url) {
  const scenario = url.searchParams.get('scenario') || 'guest';
  const language = url.searchParams.get('language') || 'en';
  const game = url.searchParams.get('game') || 'sprint';
  const session = url.searchParams.get('session');
  if (!scenarios.includes(scenario) || !['en', 'fr', 'es'].includes(language) || !['sprint', 'hunt'].includes(game) || !/^[\da-f-]{36}$/i.test(session || '')) throw new Error('Invalid local review options. Reset the sample from the review page.');
  return { scenario, language, game, session, signedIn: scenario !== 'guest' };
}

function progress(options) {
  const medium = ['near-expert', 'expert-unlocked', 'all-earned'].includes(options.scenario) ? 3 : ['near-hard', 'hard-unlocked'].includes(options.scenario) ? 2 : 0;
  const hard = options.scenario === 'all-earned' ? 3 : ['near-expert', 'expert-unlocked'].includes(options.scenario) ? 2 : 0;
  const runs = [];
  // Accounts progress independently in each game; only the chosen game is seeded.
  for (const [level, count] of [['explorer', medium], ['earthling', hard]]) for (let i = 0; i < count; i++) runs.push({
    id: '55555555-1111-4111-8111-' + String(runs.length + 1).padStart(12, '0'), mode: options.game,
    level, score: options.game === 'hunt' ? 5 : 30, correct: 5, total: 6, duration: 60
  });
  return runs;
}

async function fixture(options) {
  let install, values;
  await sampleAccount({ route: async () => {}, addInitScript: async (fn, args) => { install = fn; values = args; } }, {
    language: options.language, signedIn: options.signedIn, progression: progress(options)
  });
  return `(function () { const options = ${JSON.stringify(options)}; const overrides = (${installReviewStorage.toString()})(options); (${install.toString()})({ ...${JSON.stringify(values)}, ...overrides }); (${installReviewBehaviour.toString()})(options); })();`;
}

export async function createLocalReviewServer({ distDir = resolve(directory, '../../dist'), port = 4174 } = {}) {
  let dist;
  try { dist = await realpath(distDir); await stat(resolve(dist, 'index.html')); }
  catch { throw new Error('Build the app first: npm run build'); }
  const server = createServer(async (request, response) => {
    const headers = { ...securityHeaders(), 'Content-Security-Policy': reviewPolicy, 'X-Frame-Options': 'SAMEORIGIN', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
    const send = (status, body, type = 'text/plain') => { response.writeHead(status, { ...headers, 'Content-Type': type + (type.startsWith('text/') || type === 'application/javascript' ? '; charset=utf-8' : '') }); response.end(request.method === 'HEAD' ? undefined : body); };
    try {
      if (!['GET', 'HEAD'].includes(request.method)) { send(405, 'The local review server accepts read-only requests.'); return; }
      const url = new URL(request.url, 'http://127.0.0.1');
      const path = decodeURIComponent(url.pathname);
      if (path === '/') { send(200, await readFile(resolve(directory, 'index.html')), 'text/html'); return; }
      if (path === '/__review/controls.js') { send(200, await readFile(resolve(directory, 'controls.js')), 'application/javascript'); return; }
      if (path === '/__review/fixture.js') { send(200, await fixture(reviewOptions(url)), 'application/javascript'); return; }
      if (path === '/google-signin.js') { send(200, '(' + installReviewGoogle.toString() + ')();', 'application/javascript'); return; }
      if (/^\/vendor\/supabase-[\w.-]+\.js$/.test(path)) { send(200, '/* Local review: the sample client is installed before app scripts. */', 'application/javascript'); return; }
      if (path === '/play.html' || path === '/index.html') {
        const options = reviewOptions(url);
        const query = new URLSearchParams(options);
        let html = await readFile(resolve(dist, 'index.html'), 'utf8');
        if (!/<head\b[^>]*>/i.test(html)) throw new Error('Missing review document head');
        html = html.replace(/<head\b[^>]*>/i, head => head + '\n<script src="/__review/fixture.js?' + query.toString().replaceAll('&', '&amp;') + '"></script>');
        send(200, html, 'text/html'); return;
      }
      const candidate = resolve(dist, '.' + path);
      if (!inside(dist, candidate) || path.includes('\0')) { send(403, 'Outside the review build.'); return; }
      const actual = await realpath(candidate);
      if (!inside(dist, actual) || !(await stat(actual)).isFile()) { send(404, 'Not found.'); return; }
      send(200, await readFile(actual), mime[extname(actual).toLowerCase()] || 'application/octet-stream');
    } catch (error) {
      if (error.code === 'ENOENT' || error.code === 'ENOTDIR') send(404, 'Not found.');
      else if (error.message.startsWith('Invalid local review')) send(400, error.message);
      else send(500, 'The local review could not load this file. Restart npm run review:local.');
    }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  return {
    server, url: 'http://127.0.0.1:' + server.address().port,
    close: () => new Promise((resolve, reject) => { server.close(error => error ? reject(error) : resolve()); server.closeIdleConnections(); })
  };
}
