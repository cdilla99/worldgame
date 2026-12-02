# Agent Guide

## Communication
- Be direct and results-first. Omit pleasantries and repeated plans.
- Report changed files, validation results, failures, and decisions concisely.
- Do not compress code, commands, errors, accessibility text, or safety warnings.

## Architecture
- Design mobile first: start with touch controls and short phone viewports, then adapt to tablet and desktop. Verify phone portrait and landscape layouts before considering UI work complete.
- Vite builds the app, but most runtime files remain ordered classic scripts.
- Preserve the script order in `index.html` unless migrating all affected globals.
- `data/countries.js` is the canonical 197-country model.
- `data/country-economics-2026.min.json` is the sole economics data source. Never paste, regenerate, normalize, or duplicate it.
- Use `data/country-economics.ts` for economics access and preserve `null` values.
- Explorer-only territories must not display country economics.

## UI copy
- Use visible text only for actions, identifiers, rules, data, feedback, and actionable errors.
- Avoid slogans, motivational sentences, repeated headings, and descriptions of obvious controls.
- Keep accessible descriptions and country facts. Use short, consistent wording suitable for translation.
- Register new or changed UI components in `scripts/translation-components.json`, including their HTML scopes, dynamic-message scripts, and data fields. `npm run check:translations` must pass; add focused French/Spanish browser coverage for their interactive states when browser testing is authorized. Limit unchanged-text exceptions to proper names or brands.

## Validation
- Install reproducibly with `npm ci`.
- Run `npm run typecheck`, `npm test`, and `npm run build` after source changes.
- Run end-to-end/browser tests only when the user explicitly requests or approves them. Do not push changes that trigger browser-test CI without that approval.
- Keep tool output and progress updates concise to minimize token usage.
- Keep generated `dist`, reports, screenshots, and dependencies out of Git.

## Change discipline
- Prefer small, dependency-aware edits over rewrites.
- Preserve compatibility facades and existing global APIs.
- Never expose secrets or connect tests to production services.
- Treat Supabase RLS and migration changes as security-sensitive.
