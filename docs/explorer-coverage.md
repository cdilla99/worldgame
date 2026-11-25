# Explorer coverage

Reviewed 17 November 2026.

Explorer accounts for all 249 ISO 3166-1 country-and-area codes, plus the existing
Kosovo entry. Its 253 selectable entities consist of the unchanged 197-country
quiz pool, 55 Explorer-only territory/area records, and Antarctica. The territory
category also contains associated states, constituent countries, dependencies,
and special administrative regions; it does not imply a uniform political status.

Bonaire, Sint Eustatius, and Saba have three records under BQ. Svalbard and
Jan Mayen have two under SJ. Every other code has one record. Areas remain
searchable individually, with aliases for names such as Macau, Curacao,
Chagos Archipelago, and US Virgin Islands. Territory records do not display
country economics or enter country quizzes.

Explorer opens with **All places** selected. The **Countries** filter covers the
197-country game pool; **Territories & regions** covers the 55 Explorer-only area
records and Antarctica. Search includes aliases within the selected filter.
The globe keeps other land visible in a muted colour, but it cannot be selected
through the map in that filter. Switching filters clears an incompatible
selection and retains a compatible one. Country Hunt uses countries regardless
of the discovery filter and restores the chosen filter when the hunt ends.

## How the omission happened

The original geometry builder iterated the configured country and territory
records. It rejected a configured place without geometry but silently discarded
source features with no configured record. Tests verified the selected territory
list's length and a few sample locations, rather than checking an independent
coverage inventory. Greenland was absent from that selected list.

## Coverage decisions

`data/explorer-coverage.json` is an independently maintained reference inventory,
not generated from the application's place records. Do not remove reference codes
to make an incomplete application dataset pass validation. Review this snapshot
when ISO assignments change.

All 265 identities in the bundled Natural Earth 1:50m map-unit input are accounted
for by a selectable entity or the following explicit exclusions:

| Map unit | Decision |
| --- | --- |
| Somaliland (SOL) | No separate Explorer record under the current ISO-based policy. The map source separates it from Somalia. |
| Northern Cyprus (CYN) | No separate Explorer record under the current ISO-based policy. The map source separates it from Cyprus. |
| Siachen Glacier (KAS) | No ISO country-or-area code; no assignment to a claimant. |

These source polygons are not rendered as separate selectable entities and are
not merged into a claimant's geometry. The decisions do not express a position
on sovereignty. Adding separate support requires a reviewed policy change,
appropriate status text, and an explicit non-ISO identifier.

Gibraltar, Bouvet Island, and the United States Minor Outlying Islands have no
outlines in this map input. They have explicit point records, without invented
polygons. The US Minor Outlying Islands use a representative point at Palmyra
Atoll; the detail panel explains that the islands span the Pacific and Caribbean.
Point markers remain visible at high zoom. The other 52 territory records have
polygon geometry.

New records leave population and area estimates, landmarks, and additional
trivia unset where they have not been verified. Null detail values display a dash;
they must not be copied from a parent country or inferred from polygon size.

### Territory detail audit — 23 November 2026

The Isle of Man and Åland reports were data omissions: both records contained
`population_hint: null`, `area_hint: null` and an empty `landmarks` array.
`globe-explorer.js` reads those fields directly, displays a dash for empty values,
and cannot request a landmark image without a landmark name. No detail-panel
rendering change is needed. Landmark photos still depend on Wikipedia availability.

The two records now use the following verified values:

| Place | Population | Area | Landmark |
| --- | --- | --- | --- |
| Isle of Man | 84,069 residents, 2021 census | 572 km² | Castle Rushen |
| Åland Islands | 30,836 residents, 31 December 2025 | 1,556 km² of land, 1 January 2026 | Kastelholm Castle |

Sources: [Isle of Man census release](https://www.gov.im/news/2022/feb/02/first-details-of-2021-census-report-published/),
[UNData Isle of Man surface area](https://data.un.org/legacy/en/iso/im.html),
[Manx National Heritage](https://manxnationalheritage.im/our-sites/castle-castletown/),
[Statistics Åland population](https://www.asub.ax/en/facts-about-aland),
[Åland in Figures 2026, Population and Environment / Geographical data](https://www.asub.ax/sites/default/files/media/document/ALSIFF26%20ENG.pdf),
and [Visit Åland's Kastelholm Castle listing](https://book.visitaland.com/en/kastelholm-castle-prison-museum-vita-bjorn-entrance).
Population dates are shown in the app so older census counts are not presented
as current estimates. Åland's area is explicitly land area, excluding its large
marine territory.

That audit found all three fields missing in 41 of 55 territory records before
those corrections; 39 remained for the subsequent audit. Their ISO codes are MP, VI, GU, AS, PR,
GS, IO, SH, PN, AI, FK, KY, BM, VG, TC, MS, JE, GG, NU, TK, CK, AW, CW, PM, WF,
MF, BL, PF, NC, TF, FO, MO, HK, HM, NF, SX, GI, BV and UM. This count concerns
fact completeness, separate from the geometry and search coverage checks.

### Territory detail audit — 24 November 2026

Sint Maarten exposed the same source-data omissions. The 39 remaining incomplete
records now have population wording, area or an explicit area exception, a
landmark, and a fact. All 55 territory records pass completeness checks. This
does not mean every field is a current-year estimate: dates and census/estimate
qualifiers are retained in the data and population title attributes. Previously
populated records were checked for completeness; this is not a fresh census
verification of every existing value.

[Territory detail sources](../data/territory-detail-sources.json) records the
review date, references, and scope caveats for the 44 changed records. Primary
sources include national statistical offices, the UN Demographic Yearbook,
territorial governments, UNESCO, park authorities, and tourism authorities.
The canonical 197-country game pool, identifiers, and geometry are unchanged.

Sint Maarten uses 42,449 residents at 1 January 2025, 34 km², Philipsburg, Dutch
and English, Caribbean guilder, and Fort Amsterdam. Its border with Saint Martin
is reciprocal in the two cards. Hong Kong and Macao correctly have no separate
capital and share a land border with China; Gibraltar lists Spain.

Important scope distinctions:

- Guernsey's available population covers Guernsey and Herm, not Alderney and
  Sark. Its population and area labels explicitly state their narrower scope.
- Saint Helena, Ascension and Tristan da Cunha use rounded, separately dated
  2025 island estimates. The area includes uninhabited outlying islands.
- French Southern Territories exclude the Antarctic territorial claim from
  the rounded land area. Their administrative headquarters are in Réunion.
- Uninhabited or staffed territories describe the lack of permanent residents,
  rather than imply that nobody is present or invent a civilian capital.
- US Minor Outlying Islands retain a null aggregate area. The card explicitly
  says the combined area has not been verified; it does not substitute Palmyra's
  area or one of the conflicting lagoon/land totals.
- Bonaire, Sint Eustatius and Saba use CBS's 1 January 2026 populations:
  27,611, 3,348 and 2,270. Saba's Mount Scenery fact refers to the Kingdom of the
  Netherlands, correcting the previous reference to the European Netherlands.

Economics remain country-only. No parent-country salaries or food prices are
substituted for territories. Landmark names and facts work offline; photos
still depend on external Wikipedia availability.

## Validation

- `npm run check:coverage` checks the independent area inventory, permitted
  shared codes, unique IDs, card-to-geometry identity, closed polygon rings,
  coordinates, explicit point exceptions, and the source map-unit inventory.
- `npm run build` runs that coverage check before Vite.
- `npm test` includes regression tests that remove each territory in turn and
  verify that validation fails. It also rejects a missing outline and an unknown
  map unit.
- `node scripts/build-globe-country-data.mjs <map-units.geojson>` validates
  coverage against the actual input before writing either geometry asset. New
  unaccounted source units fail the build with their names and identifiers.
- `node scripts/check-explorer-coverage.mjs <map-units.geojson>` audits another
  input without regenerating assets.

The small `tests/fixtures/natural-earth-map-units.json` fixture retains source
identities only, allowing ordinary CI to check coverage without downloading
large geometry inputs. When updating Natural Earth, review and update this
fixture from the new input as well as running the builder's full input audit.

## References

- [ISO 3166 country codes](https://www.iso.org/iso-3166-country-codes.html)
- [UN M49 country and area list](https://unstats.un.org/unsd/methodology/m49/overview/)
- [Natural Earth Admin 0 map units](https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/)
- [UNdata country profiles](https://data.un.org/en/index.html)
- [New Zealand MFAT: Cook Islands](https://www.mfat.govt.nz/en/countries-and-regions/australia-and-pacific/cook-islands)
- [New Zealand MFAT: Niue](https://www.mfat.govt.nz/en/countries-and-regions/australia-and-pacific/niue)
- [UK Parliament: Chagos legal status](https://commonslibrary.parliament.uk/research-briefings/cbp-10512/)
- [Central Bank of Curaçao and Sint Maarten: Caribbean guilder](https://www.centralbank.cw/functions/banknotes-coins/caribbean-guilder)
- [Gibraltar government: geographic location](https://www.gibraltar.gov.gi/gibraltar-tourist-board/geography)
- [Norwegian Polar Institute: Bouvet Island](https://npolar.no/en/themes/bouvetoya/)
- [USGS: Palmyra Atoll location](https://pubs.usgs.gov/fs/2012/3002/)
