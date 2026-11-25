import { cp, readFile, writeFile, readdir, mkdir, stat, rm } from 'node:fs/promises';
import { resolve, join, relative, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const source = join(root, 'dist');
const output = join(root, 'portal-build');

if (output !== resolve(root, 'portal-build') || !output.startsWith(root + sep)) {
  throw new Error('Unexpected portal output path');
}
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(source, output, {
  recursive: true,
  filter: file => !['_headers', 'vendor', 'google-signin.js', 'owner.html', 'owner.js', 'owner.css'].includes(file.split(/[\\/]/).at(-1))
});
await cp(join(root, 'src'), join(output, 'src'), { recursive: true });

let html = await readFile(join(output, 'index.html'), 'utf8');
html = html.replace(/<script\b[^>]*src=["'][^"']*vendor\/supabase[^"']*["'][^>]*><\/script>/g, '');
html = html.replace(/<script\b[^>]*src=["']google-signin\.js[^"']*["'][^>]*><\/script>/g, '');
html = html.replace('<head>', '<head>\n<script src="portal-config.js"></script>\n<link rel="stylesheet" href="portal.css">');
html = html.replace(/((?:src|href)=["'])\/(?!\/)/g, '$1./');
await writeFile(join(output, 'index.html'), html);
await writeFile(join(output, 'portal-config.js'),
  'window.EarthlingDistribution = Object.freeze({portal:true,adsApproved:false});\n');
await writeFile(join(output, 'portal.css'), `
#btn-header-google, #player-cloud-options, #player-email-options, #save-progress,
[data-leaderboard-open], .activity-home-footer, #btn-save-with-google {
  display: none !important;
}
`);

for (const entry of await readdir(join(output, 'assets'))) {
  if (!entry.endsWith('.css')) continue;
  const file = join(output, 'assets', entry);
  const css = (await readFile(file, 'utf8')).replace(/url\((['"]?)\/(?!\/)/g, 'url($1../');
  await writeFile(file, css);
}

let files = 0;
let bytes = 0;
async function scan(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) await scan(file);
    else {
      files++;
      bytes += (await stat(file)).size;
    }
  }
}
await scan(output);
if (files > 1500 || bytes > 20_000_000) {
  throw new Error('Portal mobile packaging limit exceeded');
}
const result = {
  output: relative(root, output), files, bytes,
  megabytes: Math.round(bytes / 1024 / 1024 * 100) / 100,
  portal: 'CrazyGames Basic Launch candidate',
  adsEnabled: false, externalAccounts: false, reviewedAt: new Date().toISOString()
};
await mkdir(join(root, '.scratch'), { recursive: true });
await writeFile(join(root, '.scratch/portal-build-manifest.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify(result));
