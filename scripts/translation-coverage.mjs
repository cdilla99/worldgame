import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { parseAst } from 'vite';

const attributes = new Set(['aria-label', 'placeholder', 'title', 'alt']);
const normalize = value => value.replace(/\s+/gu, ' ').trim();
const hasWords = value => /\p{L}/u.test(value);
const decode = value => value.replace(/&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt|nbsp);/gi, (_, entity) => {
  if (entity.startsWith('#')) return String.fromCodePoint(parseInt(entity.slice(entity[1].toLowerCase() === 'x' ? 2 : 1), entity[1].toLowerCase() === 'x' ? 16 : 10));
  return { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' }[entity.toLowerCase()];
});
function message(value, source) {
  const text = normalize(value);
  return hasWords(text) ? { text, source } : null;
}

// Source HTML only: retain hidden form/error labels, but exclude identities and decoration.
export function htmlMessages(html, ids, file = 'component.html') {
  const root = { children: [] }, stack = [root], found = new Map();
  const voidTags = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
  for (const match of html.matchAll(/<!--[\s\S]*?-->|<(?:[^>"']|"[^"]*"|'[^']*')*>|[^<]+/g)) {
    const token = match[0];
    if (token.startsWith('<!')) continue;
    if (token.startsWith('</')) {
      const tag = token.match(/^<\/\s*([\w-]+)/)?.[1]?.toLowerCase();
      const index = stack.findLastIndex(node => node.tag === tag);
      if (index > 0) stack.length = index;
    } else if (token.startsWith('<')) {
      const tagMatch = token.match(/^<\s*([\w-]+)/);
      const tag = tagMatch?.[1]?.toLowerCase();
      if (!tag) continue;
      const attrs = {};
      for (const part of token.slice(tagMatch[0].length).matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
        attrs[part[1].toLowerCase()] = decode(part[2] ?? part[3] ?? part[4] ?? '');
      }
      const node = { tag, attrs, children: [], source: `${file}:${html.slice(0, match.index).split('\n').length}` };
      stack.at(-1).children.push(node);
      if (attrs.id) found.set(attrs.id, node);
      if (!voidTags.has(tag) && !token.endsWith('/>')) stack.push(node);
    } else stack.at(-1).children.push({ text: decode(token), source: `${file}:${html.slice(0, match.index).split('\n').length}` });
  }
  const messages = [];
  function visit(node) {
    if (['script', 'style', 'code', 'pre', 'textarea'].includes(node.tag) || node.attrs?.translate === 'no' || node.attrs?.['aria-hidden'] === 'true') return;
    if (node.text !== undefined) { const entry = message(node.text, node.source); if (entry) messages.push(entry); }
    for (const [key, value] of Object.entries(node.attrs || {})) if (attributes.has(key)) { const entry = message(value, node.source); if (entry) messages.push(entry); }
    if (node.tag === 'meta' && /^(?:description|og:(?:title|description|image:alt)|twitter:(?:title|description|image:alt))$/.test(node.attrs.name || node.attrs.property || '')) {
      const entry = message(node.attrs.content || '', node.source); if (entry) messages.push(entry);
    }
    node.children?.forEach(visit);
  }
  for (const id of ids) {
    if (!found.has(id)) throw new Error(`${file}: registered translation scope #${id} is missing`);
    visit(found.get(id));
  }
  return messages;
}

// Parse actual JavaScript, so comments, selectors, regexes, and personal-name arrays are not UI copy.
export function scriptMessages(code, file = 'component.js') {
  const ast = parseAst(code), messages = [];
  const member = node => node?.type === 'MemberExpression' ? (node.computed ? node.property.value : node.property.name) : node?.name;
  function extract(node) {
    if (!node) return;
    const location = `${file}:${code.slice(0, node.start).split('\n').length}`;
    if (node.type === 'Literal' && typeof node.value === 'string') {
      const entry = message(node.value, location); if (entry) messages.push(entry);
    } else if (node.type === 'TemplateLiteral') {
      if (node.expressions.length) throw new Error(`${location}: interpolated UI copy needs a complete translation message and a focused test`);
      const entry = message(node.quasis[0].value.cooked, location); if (entry) messages.push(entry);
    } else if (node.type === 'ConditionalExpression') { extract(node.consequent); extract(node.alternate); }
    else if (node.type === 'LogicalExpression') { extract(node.left); extract(node.right); }
    else if (node.type === 'BinaryExpression' && node.operator === '+') throw new Error(`${location}: concatenated UI copy needs a complete translation message and a focused test`);
  }
  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (node.type === 'AssignmentExpression' && ['textContent', 'placeholder', 'title', 'alt', 'ariaLabel'].includes(member(node.left))) extract(node.right);
    if (['CallExpression', 'NewExpression'].includes(node.type)) {
      if (['feedback', 'text', 'Error'].includes(member(node.callee))) extract(node.arguments[0]);
      if (member(node.callee) === 'setAttribute' && attributes.has(node.arguments[0]?.value)) extract(node.arguments[1]);
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) value.forEach(visit);
      else if (value && typeof value === 'object' && typeof value.type === 'string') visit(value);
    }
  }
  visit(ast);
  return messages;
}

export function loadCatalogs(root) {
  const context = { window: {} };
  for (const file of ['french.js', 'spanish.js']) vm.runInNewContext(readFileSync(resolve(root, file), 'utf8'), context, { timeout: 1000, filename: file });
  return { fr: context.window.EarthlingFrench, es: context.window.EarthlingSpanish };
}

export function collectComponent(root, component) {
  const messages = [];
  for (const scope of component.html || []) messages.push(...htmlMessages(readFileSync(resolve(root, scope.file), 'utf8'), scope.ids, scope.file));
  for (const file of component.scripts || []) messages.push(...scriptMessages(readFileSync(resolve(root, file), 'utf8'), file));
  for (const scope of component.data || []) {
    const context = { window: {} };
    vm.runInNewContext(readFileSync(resolve(root, scope.file), 'utf8'), context, { timeout: 1000, filename: scope.file });
    const record = context.window[scope.global]?.find(record => record.id === scope.id);
    if (!record) throw new Error(`${scope.file}: missing registered record ${scope.id}`);
    for (const field of scope.fields) {
      const value = field.split('.').reduce((value, key) => value?.[key], record);
      if (value === undefined) throw new Error(`${scope.file}: missing registered field ${field}`);
      for (const text of Array.isArray(value) ? value : [value]) {
        if (typeof text !== 'string') throw new Error(`${scope.file}: ${field} must contain text`);
        const entry = message(text, `${scope.file}:${field}`); if (entry) messages.push(entry);
      }
    }
  }
  return messages;
}

export function coverageErrors(messages, catalogs, unchanged = []) {
  const allowed = new Set(unchanged), errors = [];
  for (const { text, source } of messages) for (const [language, catalog] of Object.entries(catalogs)) {
    if (allowed.has(text)) continue; // Explicit proper names/brands, never an English fallback baseline.
    const translated = Object.hasOwn(catalog, text) ? catalog[text] : undefined;
    if (typeof translated !== 'string' || !translated.trim() || translated.includes('\uFFFD') || translated === text) errors.push(`${source}: ${language} translation missing or untranslated: ${JSON.stringify(text)}`);
  }
  return [...new Set(errors)];
}
