import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectComponent, coverageErrors, loadCatalogs } from './translation-coverage.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
try {
  const components = JSON.parse(readFileSync(resolve(root, 'scripts/translation-components.json'), 'utf8'));
  const args = process.argv.slice(2);
  if (args.length && (args.length !== 2 || args[0] !== '--component')) throw new Error('Usage: npm run check:translations -- [--component name]');
  const selected = args[1] ? [args[1]] : Object.keys(components);
  const catalogs = loadCatalogs(root), errors = [];
  for (const name of selected) {
    if (!components[name]) throw new Error(`Unknown translation component: ${name}`);
    const messages = collectComponent(root, components[name]);
    if (!messages.length) throw new Error(`${name}: no translation messages found`);
    const failures = coverageErrors(messages, catalogs, components[name].unchanged);
    errors.push(...failures.map(error => `${name}: ${error}`));
    console.log(`${name}: ${new Set(messages.map(message => message.text)).size} messages checked in French and Spanish`);
  }
  if (errors.length) throw new Error(errors.join('\n'));
} catch (error) { console.error(error.message); process.exitCode = 1; }
