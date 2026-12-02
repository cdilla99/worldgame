import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {parseAst}from'vite';
function load(language){const root={localStorage:{getItem:()=>language}};const ctx={window:root,Intl};for(const f of ['data/territories.js','french.js','spanish.js','i18n.js'])vm.runInNewContext(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),ctx);return root;}
test('legacy authentication, owner dynamic labels and composed territory descriptions resolve in both languages',()=>{
 for(const language of ['fr','es']){const root=load(language),t=root.EarthlingI18n.text;
  for(const s of ['Cannot reach the player service. Check your connection and retry.','Google sign-in did not complete. Your device profile is safe. Please try again.','Player directory unavailable. Use Search to retry.','Page 2 of 8','1–25 of 184 players','Last 7 UTC dates','Updated 12:45','Games started by UTC date','Page loads: 12. Daily trend unavailable'])assert.notEqual(t(s),s,language+': '+s);
  for(const r of root.GeoWarsExplorerTerritories){const s=r.status+' '+r.flagNote+(r.geometryNote?' '+r.geometryNote:'');const translated=t(s);assert.notEqual(translated,s,language+': '+r.id);assert.ok(!translated.includes(r.status),language+': untranslated status '+r.id);}
 }
});
test('owner labels and authentication messages are covered from their actual source',()=>{
 const technical=new Set(['Earthling','UTC','EARTHLING','Page','Last','Updated','Owner']);
 for(const lang of ['fr','es']){const root=load(lang),catalog=lang==='fr'?root.EarthlingFrench:root.EarthlingSpanish;
  const ast=parseAst(fs.readFileSync(new URL('../owner.js',import.meta.url),'utf8'));
  function walk(n){if(!n||typeof n!=='object')return;if(n.type==='Literal'&&typeof n.value==='string'&&/^[A-Z][A-Za-z ’]+[.!?…]?$/u.test(n.value)&&n.value.length>2&&!technical.has(n.value.trim()))assert.ok(Object.hasOwn(catalog,n.value.trim()),lang+': '+n.value);for(const v of Object.values(n)){if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object'&&v.type)walk(v)}}walk(ast);
 }
});
