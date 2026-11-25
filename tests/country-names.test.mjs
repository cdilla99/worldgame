import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const context = { window: {} };
vm.runInNewContext(readFileSync(new URL('../country-names.js', import.meta.url), 'utf8'), context);
const names = context.window.EarthlingCountryNames;
test('country aliases accept common names, accents and punctuation without conflating neighbors', () => {
  for (const [alias, name] of [['USA','United States'],['UK','United Kingdom'],['U.A.E.','United Arab Emirates'],['DRC','Democratic Republic of the Congo'],['Czech Republic','Czechia'],["Côte d’Ivoire",'Ivory Coast'],['Republic of Korea','South Korea'],['St. Vincent and the Grenadines','Saint Vincent and the Grenadines']]) {
    assert.equal(names.equals(alias,name),true,alias);
    assert.equal(names.matches(name,alias),true,alias);
  }
  for (const [guess,name] of [['Congo','Republic of the Congo'],['Congo','Democratic Republic of the Congo'],['Korea','South Korea'],['South Korea','North Korea'],['DRC','Republic of the Congo'],['','United States']]) assert.equal(names.equals(guess,name),false,guess);
  assert.equal(names.matches('Saint Vincent and the Grenadines','st v'),true);
  assert.equal(names.matches('Uzbekistan','uzb'),true);
});
