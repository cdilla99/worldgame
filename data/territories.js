/* Explorer-only geographic territories and dependencies. These do not change the canonical country game. */
(function installExplorerTerritories(global) {
  'use strict';

  function flagFor(code) {
    return Array.from(code.toUpperCase(), letter =>
      String.fromCodePoint(0x1F1E6 + letter.charCodeAt(0) - 65)
    ).join('');
  }

  const territories = [
    {
      id: 1001, name: 'French Guiana', iso2: 'GF', countryCode: 'GF', geometryCode: 'GUF',
      kind: 'territory', parentId: 7, parentName: 'France', status: 'Overseas department and region of France',
      flagNote: 'Regional flag shown. The French tricolour is the official national flag.',
      continent: 'South America', subregion: 'South America', capital: 'Cayenne',
      population_hint: 'about 300,000 people', area_hint: 'around 83,500 square kilometers',
      main_languages: ['French', 'French Guianese Creole'], currency: 'Euro',
      neighbors: ['Brazil', 'Suriname'], landmarks: ['Guiana Space Centre'],
      fun_facts: ['A South American territory that is also an outermost region of the European Union']
    },
    {
      id: 1002, name: 'Guadeloupe', iso2: 'GP', countryCode: 'GP', geometryCode: 'GLP',
      kind: 'territory', parentId: 7, parentName: 'France', status: 'Overseas department and region of France',
      flagNote: 'Local flag shown. The French tricolour is the official national flag.',
      continent: 'North America', subregion: 'Caribbean', capital: 'Basse-Terre',
      population_hint: 'about 380,000 people', area_hint: 'around 1,630 square kilometers',
      main_languages: ['French', 'Guadeloupean Creole'], currency: 'Euro', neighbors: [],
      landmarks: ['La Soufrière volcano'], fun_facts: ['Its butterfly-shaped main islands sit in the Lesser Antilles']
    },
    {
      id: 1003, name: 'Martinique', iso2: 'MQ', countryCode: 'MQ', geometryCode: 'MTQ',
      kind: 'territory', parentId: 7, parentName: 'France', status: 'Territorial collectivity of France',
      flagNote: 'Martinique’s territorial flag is shown.',
      continent: 'North America', subregion: 'Caribbean', capital: 'Fort-de-France',
      population_hint: 'about 350,000 people', area_hint: 'around 1,130 square kilometers',
      main_languages: ['French', 'Martinican Creole'], currency: 'Euro', neighbors: [],
      landmarks: ['Mount Pelée'], fun_facts: ['Mount Pelée rises above an island shaped by volcanic activity']
    },
    {
      id: 1004, name: 'Réunion', iso2: 'RE', countryCode: 'RE', geometryCode: 'REU',
      kind: 'territory', parentId: 7, parentName: 'France', status: 'Overseas department and region of France',
      flagNote: 'Local flag shown. The French tricolour is the official national flag.',
      continent: 'Africa', subregion: 'Indian Ocean', capital: 'Saint-Denis',
      population_hint: 'about 880,000 people', area_hint: 'around 2,510 square kilometers',
      main_languages: ['French', 'Réunion Creole'], currency: 'Euro', neighbors: [],
      landmarks: ['Piton de la Fournaise'], fun_facts: ['One of the world’s most active volcanoes rises from this Indian Ocean island']
    },
    {
      id: 1005, name: 'Mayotte', iso2: 'YT', countryCode: 'YT', geometryCode: 'MYT',
      kind: 'territory', parentId: 7, parentName: 'France', status: 'Overseas department and region of France',
      flagNote: 'Local emblem shown. The French tricolour is the official national flag.',
      continent: 'Africa', subregion: 'Indian Ocean', capital: 'Mamoudzou',
      population_hint: 'about 320,000 people', area_hint: 'around 374 square kilometers',
      main_languages: ['French', 'Shimaore', 'Kibushi'], currency: 'Euro', neighbors: [],
      landmarks: ['Mount Choungui'], fun_facts: ['A vast coral lagoon surrounds much of the island group']
    },
    {
      id: 1006, name: 'Bonaire', iso2: 'BQ', countryCode: 'BQ', geometryCode: 'NLY',
      geometryBounds: [-69.0, 11.8, -67.8, 12.6], kind: 'territory', parentName: 'Netherlands',
      status: 'Caribbean public body of the Netherlands', flagNote: 'A shared Caribbean Netherlands flag asset is shown; Bonaire also has a distinct island flag.',
      continent: 'North America', subregion: 'Caribbean', capital: 'Kralendijk',
      population_hint: "27,611 people (1 January 2026)", area_hint: 'around 288 square kilometers',
      main_languages: ['Dutch', 'Papiamentu'], currency: 'US dollar', neighbors: [],
      landmarks: ['Washington Slagbaai National Park'], fun_facts: ['Protected reefs make the island a renowned shore-diving destination']
    },
    {
      id: 1007, name: 'Sint Eustatius', iso2: 'BQ', countryCode: 'BQ', geometryCode: 'NLY',
      geometryBounds: [-63.1, 17.4, -62.8, 17.7], kind: 'territory', parentName: 'Netherlands',
      status: 'Caribbean public body of the Netherlands', flagNote: 'A shared Caribbean Netherlands flag asset is shown; Sint Eustatius also has a distinct island flag.',
      continent: 'North America', subregion: 'Caribbean', capital: 'Oranjestad',
      population_hint: "3,348 people (1 January 2026)", area_hint: 'around 21 square kilometers',
      main_languages: ['Dutch', 'English'], currency: 'US dollar', neighbors: [],
      landmarks: ['The Quill volcano'], fun_facts: ['The island was once one of the Caribbean’s busiest trading ports']
    },
    {
      id: 1008, name: 'Saba', iso2: 'BQ', countryCode: 'BQ', geometryCode: 'NLY',
      geometryBounds: [-63.4, 17.5, -63.1, 17.8], kind: 'territory', parentName: 'Netherlands',
      status: 'Caribbean public body of the Netherlands', flagNote: 'A shared Caribbean Netherlands flag asset is shown; Saba also has a distinct island flag.',
      continent: 'North America', subregion: 'Caribbean', capital: 'The Bottom',
      population_hint: "2,270 people (1 January 2026)", area_hint: 'around 13 square kilometers',
      main_languages: ['Dutch', 'English'], currency: 'US dollar', neighbors: [],
      landmarks: ['Mount Scenery'], fun_facts: ["Mount Scenery is the highest point in the Kingdom of the Netherlands."]
    },
    {
      id: 1009, name: 'Christmas Island', iso2: 'CX', countryCode: 'CX', geometryCode: 'CXR',
      kind: 'territory', parentName: 'Australia', status: 'External territory of Australia',
      flagNote: 'Christmas Island’s territory flag is shown.', continent: 'Asia', subregion: 'Indian Ocean',
      capital: 'Flying Fish Cove', population_hint: 'about 1,700 people', area_hint: 'around 135 square kilometers',
      main_languages: ['English', 'Malay', 'Mandarin Chinese'], currency: 'Australian dollar', neighbors: [],
      landmarks: ['Christmas Island National Park'], fun_facts: ['Millions of red crabs migrate from the forest to the sea each year']
    },
    {
      id: 1010, name: 'Cocos (Keeling) Islands', iso2: 'CC', countryCode: 'CC', geometryCode: 'CCK',
      kind: 'territory', parentName: 'Australia', status: 'External territory of Australia',
      flagNote: 'The Cocos (Keeling) Islands territory flag is shown.', continent: 'Asia', subregion: 'Indian Ocean',
      capital: 'West Island', population_hint: 'about 600 people', area_hint: 'around 14 square kilometers',
      main_languages: ['Cocos Malay', 'English'], currency: 'Australian dollar', neighbors: [],
      landmarks: ['Direction Island lagoon'], fun_facts: ['Two coral atolls contain 27 islands, but only two are inhabited']
    },
    {
      id: 1011, name: 'Svalbard', iso2: 'SJ', countryCode: 'NO', geometryCode: 'NSV',
      kind: 'territory', parentName: 'Norway', status: 'Norwegian Arctic archipelago under the Svalbard Treaty',
      flagNote: 'Svalbard uses the Norwegian flag.', continent: 'Europe', subregion: 'Arctic',
      capital: 'Longyearbyen', population_hint: 'about 2,500 residents', area_hint: 'around 61,000 square kilometers',
      main_languages: ['Norwegian', 'Russian'], currency: 'Norwegian krone', neighbors: [],
      landmarks: ['Svalbard Global Seed Vault'], fun_facts: ['Polar night and midnight sun divide the year at this High Arctic archipelago']
    },
    {
      id: 1012, name: 'Jan Mayen', iso2: 'SJ', countryCode: 'NO', geometryCode: 'NJM',
      kind: 'territory', parentName: 'Norway', status: 'Norwegian volcanic island in the Arctic Ocean',
      flagNote: 'Jan Mayen uses the Norwegian flag.', continent: 'Europe', subregion: 'Arctic',
      capital: 'Olonkinbyen', population_hint: 'a rotating staff of about 20 people', area_hint: 'around 377 square kilometers',
      main_languages: ['Norwegian'], currency: 'Norwegian krone', neighbors: [],
      landmarks: ['Beerenberg volcano'], fun_facts: ['The world’s northernmost active volcano dominates this remote island']
    },
    {
      id: 1013, name: 'Western Sahara', iso2: 'EH', countryCode: 'EH', geometryCode: 'SAH',
      kind: 'territory', parentName: null, status: 'Disputed, UN-listed Non-Self-Governing Territory',
      flagNote: 'The Sahrawi flag is shown; sovereignty remains disputed.', continent: 'Africa', subregion: 'Northern Africa',
      capital: 'El Aaiún / Laayoune (disputed)', population_hint: 'about 600,000 people',
      area_hint: 'around 266,000 square kilometers', main_languages: ['Arabic', 'Hassaniya Arabic', 'Spanish'],
      currency: 'Moroccan dirham and Sahrawi peseta', neighbors: ['Morocco', 'Algeria', 'Mauritania'],
      landmarks: ['Atlantic Sahara coast'], fun_facts: ['A long sand berm crosses much of this disputed desert territory']
    },
    {
      id: 1014, aliases: ['Kalaallit Nunaat'], name: 'Greenland', iso2: 'GL', countryCode: 'GL', geometryCode: 'GRL',
      kind: 'territory', parentId: 60, parentName: 'Denmark',
      status: 'Self-governing territory within the Kingdom of Denmark',
      flagNote: 'Greenland\u2019s own flag is shown.',
      continent: 'North America', subregion: 'Arctic', capital: 'Nuuk',
      population_hint: 'about 57,000 people', area_hint: 'around 2,166,000 square kilometers',
      main_languages: ['Greenlandic (Kalaallisut)', 'Danish'], currency: 'Danish krone',
      neighbors: ['Canada'], landmarks: ['Ilulissat Icefjord', 'Greenland ice sheet'],
      fun_facts: ['The world\u2019s largest island, with most of its surface covered by an ice sheet']
    },
    {
      id: 1015, name: "Northern Mariana Islands", iso2: "MP", countryCode: "MP", geometryCode: "MNP",
      kind: "territory", parentId: 1, parentName: "United States",
      status: "Commonwealth in political union with the United States",
      flagNote: "The territory or regional flag is shown.",
      continent: "Oceania", subregion: "Micronesia", capital: "Saipan",
      population_hint: "47,329 people (2020 census)", area_hint: "457 square kilometers",
      main_languages: ["English","Chamorro","Carolinian"], currency: "US dollar", neighbors: [],
      landmarks: ["American Memorial Park"], fun_facts: ["American Memorial Park on Saipan commemorates the people affected by the World War II Marianas campaign."]
    },
    {
      id: 1016, name: "United States Virgin Islands", iso2: "VI", countryCode: "VI", geometryCode: "VIR",
      kind: "territory", parentId: 1, parentName: "United States",
      status: "US territory in the Caribbean",
      flagNote: "The territory or regional flag is shown.",
      continent: "North America", subregion: "Caribbean", capital: "Charlotte Amalie",
      population_hint: "87,146 people (2020 census)", area_hint: "347 square kilometers",
      main_languages: ["English"], currency: "US dollar", neighbors: [],
      landmarks: ["Trunk Bay"], fun_facts: ["Trunk Bay lies within Virgin Islands National Park on the island of Saint John."],
      aliases: ["US Virgin Islands","U.S. Virgin Islands"]
    },
    {
      id: 1017, name: "Guam", iso2: "GU", countryCode: "GU", geometryCode: "GUM",
      kind: "territory", parentId: 1, parentName: "United States",
      status: "US territory in Micronesia",
      flagNote: "The territory or regional flag is shown.",
      continent: "Oceania", subregion: "Micronesia", capital: "Hagåtña",
      population_hint: "153,836 people (2020 census)", area_hint: "541 square kilometers",
      main_languages: ["English","Chamorro"], currency: "US dollar", neighbors: [],
      landmarks: ["War in the Pacific National Historical Park"], fun_facts: ["The Asan Beach unit preserves a coastal landscape associated with the 1944 Battle of Guam."]
    },
    {
      id: 1018, name: "American Samoa", iso2: "AS", countryCode: "AS", geometryCode: "ASM",
      kind: "territory", parentId: 1, parentName: "United States",
      status: "US territory in Polynesia",
      flagNote: "The territory or regional flag is shown.",
      continent: "Oceania", subregion: "Polynesia", capital: "Pago Pago",
      population_hint: "49,710 people (2020 census)", area_hint: "199 square kilometers",
      main_languages: ["Samoan","English"], currency: "US dollar", neighbors: [],
      landmarks: ["National Park of American Samoa"], fun_facts: ["Its national park protects areas on three islands: Tutuila, Taʻu and Ofu."]
    },
    {
      id: 1019, name: "Puerto Rico", iso2: "PR", countryCode: "PR", geometryCode: "PRI",
      kind: "territory", parentId: 1, parentName: "United States",
      status: "US territory in the Caribbean",
      flagNote: "The territory or regional flag is shown.",
      continent: "North America", subregion: "Caribbean", capital: "San Juan",
      population_hint: "3,285,874 people (2020 census)", area_hint: "8,868 square kilometers",
      main_languages: ["Spanish","English"], currency: "US dollar", neighbors: [],
      landmarks: ["Castillo San Felipe del Morro"], fun_facts: ["El Morro overlooks the entrance to San Juan Bay."]
    },
    {
      id: 1020, name: "South Georgia and the South Sandwich Islands", iso2: "GS", countryCode: "GS", geometryCode: "SGS",
      kind: "territory", parentName: null,
      status: "UK-administered territory claimed by Argentina",
      flagNote: "The territory or regional flag is shown.",
      continent: "South America", subregion: "South Atlantic", capital: "King Edward Point (administrative station)",
      population_hint: "No permanent population; research and government staff are present", area_hint: "about 3,800 square kilometers",
      main_languages: ["English (administration)"], currency: "Pound sterling", neighbors: [],
      landmarks: ["Grytviken"], fun_facts: ["Grytviken is a former whaling station preserved for its heritage value."]
    },
    {
      id: 1021, name: "British Indian Ocean Territory", iso2: "IO", countryCode: "IO", geometryCode: "IOT",
      kind: "territory", parentName: null,
      status: "Chagos Archipelago, administered by the UK and claimed by Mauritius; sovereignty arrangements remain contested",
      flagNote: "The territory or regional flag is shown.",
      continent: "Asia", subregion: "Indian Ocean", capital: "No permanent civilian capital",
      population_hint: "No permanent civilian population; base personnel and contractors are present", area_hint: "60 square kilometers of land",
      main_languages: ["English (administration)"], currency: "No permanent civilian economy", neighbors: [],
      landmarks: ["Diego Garcia"], fun_facts: ["Diego Garcia is the largest island in the Chagos Archipelago."],
      aliases: ["Chagos Islands","Chagos Archipelago"]
    },
    {
      id: 1022, name: "Saint Helena, Ascension and Tristan da Cunha", iso2: "SH", countryCode: "SH", geometryCode: "SHN",
      kind: "territory", parentId: 6, parentName: "United Kingdom",
      status: "British Overseas Territory in the South Atlantic",
      flagNote: "The territory or regional flag is shown.",
      continent: "Africa", subregion: "South Atlantic", capital: "Jamestown",
      population_hint: "about 5,100 people (combined 2025 island estimates)", area_hint: "394 square kilometers (including outlying islands)",
      main_languages: ["English"], currency: "Saint Helena pound and pound sterling", neighbors: [],
      landmarks: ["Jacob’s Ladder (Saint Helena)"], fun_facts: ["Saint Helena, Ascension and Tristan da Cunha are three widely separated island groups in the South Atlantic."]
    },
    {
      id: 1023, name: "Pitcairn Islands", iso2: "PN", countryCode: "PN", geometryCode: "PCN",
      kind: "territory", parentId: 6, parentName: "United Kingdom",
      status: "British Overseas Territory in the Pacific",
      flagNote: "The territory or regional flag is shown.",
      continent: "Oceania", subregion: "Polynesia", capital: "Adamstown",
      population_hint: "40 people (2021, inhabited Pitcairn Island)", area_hint: "47 square kilometers (four-island group)",
      main_languages: ["English","Pitkern"], currency: "New Zealand dollar", neighbors: [],
      landmarks: ["Henderson Island"], fun_facts: ["Henderson Island is a UNESCO World Heritage site and one of the four Pitcairn Islands."]
    },
    {
      id: 1024, name: "Anguilla", iso2: "AI", countryCode: "AI", geometryCode: "AIA",
      kind: "territory", parentId: 6, parentName: "United Kingdom",
      status: "British Overseas Territory in the Caribbean",
      flagNote: "The territory or regional flag is shown.",
      continent: "North America", subregion: "Caribbean", capital: "The Valley",
      population_hint: "about 16,000 people (2024 estimate)", area_hint: "91 square kilometers",
      main_languages: ["English"], currency: "East Caribbean dollar", neighbors: [],
      landmarks: ["Shoal Bay East"], fun_facts: ["Shoal Bay East is one of Anguilla’s white-sand beaches."]
    },
    {
      id: 1025, name: "Falkland Islands (Malvinas)", iso2: "FK", countryCode: "FK", geometryCode: "FLK",
      kind: "territory", parentName: null,
      status: "UK-administered islands claimed by Argentina",
      flagNote: "The territory or regional flag is shown.",
      continent: "South America", subregion: "South America", capital: "Stanley",
      population_hint: "about 3,700 people (2021 estimated usual residents)", area_hint: "12,173 square kilometers",
      main_languages: ["English"], currency: "Falkland Islands pound", neighbors: [],
      landmarks: ["Gypsy Cove"], fun_facts: ["Gypsy Cove is a coastal wildlife site near Stanley."]
    },
    {
      id: 1026, name: "Cayman Islands", iso2: "KY", countryCode: "KY", geometryCode: "CYM",
      kind: "territory", parentId: 6, parentName: "United Kingdom",
      status: "British Overseas Territory in the Caribbean",
      flagNote: "The territory or regional flag is shown.",
      continent: "North America", subregion: "Caribbean", capital: "George Town",
      population_hint: "about 88,000 people (2024 estimate)", area_hint: "264 square kilometers",
      main_languages: ["English"], currency: "Cayman Islands dollar", neighbors: [],
      landmarks: ["Queen Elizabeth II Botanic Park"], fun_facts: ["The botanic park on Grand Cayman supports conservation of the island’s blue iguanas."]
    },
    {
      id: 1027, name: "Bermuda", iso2: "BM", countryCode: "BM", geometryCode: "BMU",
      kind: "territory", parentId: 6, parentName: "United Kingdom",
      status: "British Overseas Territory in the North Atlantic",
      flagNote: "The territory or regional flag is shown.",
      continent: "North America", subregion: "Northern America", capital: "Hamilton",
      population_hint: "about 64,000 people (2024 estimate)", area_hint: "54 square kilometers",
      main_languages: ["English"], currency: "Bermudian dollar", neighbors: [],
      landmarks: ["St. George’s, Bermuda"], fun_facts: ["The historic town of St. George and its fortifications are a UNESCO World Heritage site."]
    },
    {
      id: 1028, name: "British Virgin Islands", iso2: "VG", countryCode: "VG", geometryCode: "VGB",
      kind: "territory", parentId: 6, parentName: "United Kingdom",
      status: "British Overseas Territory in the Caribbean",
      flagNote: "The territory or regional flag is shown.",
      continent: "North America", subregion: "Caribbean", capital: "Road Town",
      population_hint: "about 37,000 people (2020 estimate)", area_hint: "151 square kilometers",
      main_languages: ["English"], currency: "US dollar", neighbors: [],
      landmarks: ["The Baths"], fun_facts: ["The Baths on Virgin Gorda are known for their large granite boulders and sheltered pools."]
    },
    {
      id: 1029, name: "Turks and Caicos Islands", iso2: "TC", countryCode: "TC", geometryCode: "TCA",
      kind: "territory", parentId: 6, parentName: "United Kingdom",
      status: "British Overseas Territory in the Caribbean",
      flagNote: "The territory or regional flag is shown.",
      continent: "North America", subregion: "Caribbean", capital: "Cockburn Town",
      population_hint: "about 51,000 people (2024 estimate)", area_hint: "948 square kilometers (territorial surface area)",
      main_languages: ["English"], currency: "US dollar", neighbors: [],
      landmarks: ["Chalk Sound National Park"], fun_facts: ["Chalk Sound National Park is on the island of Providenciales."]
    },
    {
      id: 1030, name: "Montserrat", iso2: "MS", countryCode: "MS", geometryCode: "MSR",
      kind: "territory", parentId: 6, parentName: "United Kingdom",
      status: "British Overseas Territory in the Caribbean",
      flagNote: "The territory or regional flag is shown.",
      continent: "North America", subregion: "Caribbean", capital: "Plymouth (Brades is the seat of government)",
      population_hint: "about 4,000 people (2024 estimate)", area_hint: "103 square kilometers",
      main_languages: ["English"], currency: "East Caribbean dollar", neighbors: [],
      landmarks: ["Soufrière Hills volcano"], fun_facts: ["Soufrière Hills is Montserrat’s active volcanic centre."]
    },
    {
      id: 1031, name: "Jersey", iso2: "JE", countryCode: "JE", geometryCode: "JEY",
      kind: "territory", parentName: null,
      status: "Self-governing British Crown Dependency",
      flagNote: "The territory or regional flag is shown.",
      continent: "Europe", subregion: "Northern Europe", capital: "Saint Helier",
      population_hint: "103,267 people (2021 census)", area_hint: "116 square kilometers",
      main_languages: ["English","French"], currency: "Pound sterling and Jersey pound", neighbors: [],
      landmarks: ["Mont Orgueil Castle"], fun_facts: ["Mont Orgueil is a medieval castle whose present construction began in 1204."]
    },
    {
      id: 1032, name: "Guernsey", iso2: "GG", countryCode: "GG", geometryCode: "GGY",
      kind: "territory", parentName: null,
      status: "Self-governing British Crown Dependency",
      flagNote: "The territory or regional flag is shown.",
      continent: "Europe", subregion: "Northern Europe", capital: "Saint Peter Port",
      population_hint: "Guernsey and Herm: 64,421 (June 2023; Alderney and Sark counted separately)", area_hint: "64 square kilometers (Guernsey and nearby islets; excludes Alderney and Sark)",
      main_languages: ["English"], currency: "Pound sterling and Guernsey pound", neighbors: [],
      landmarks: ["Castle Cornet"], fun_facts: ["Castle Cornet stands beside the harbour of Saint Peter Port."]
    },
    {
      id: 1033, name: "Isle of Man", iso2: "IM", countryCode: "IM", geometryCode: "IMN",
      kind: "territory", parentName: null,
      status: "Self-governing British Crown Dependency",
      flagNote: "The territory or regional flag is shown.",
      continent: "Europe", subregion: "Northern Europe", capital: "Douglas",
      population_hint: '84,069 people (2021 census)', area_hint: '572 square kilometers',
      main_languages: ["English","Manx"], currency: "Pound sterling and Manx pound", neighbors: [],
      landmarks: ['Castle Rushen'], fun_facts: ["Castle Rushen stands in Castletown, the island’s ancient capital."]
    },
    {
      id: 1034, name: "Niue", iso2: "NU", countryCode: "NU", geometryCode: "NIU",
      kind: "territory", parentId: 13, parentName: "New Zealand",
      status: "Self-governing state in free association with New Zealand",
      flagNote: "The territory or regional flag is shown.",
      continent: "Oceania", subregion: "Polynesia", capital: "Alofi",
      population_hint: "1,681 people (2022 census)", area_hint: "260 square kilometers",
      main_languages: ["Niuean","English"], currency: "New Zealand dollar", neighbors: [],
      landmarks: ["Talava Arches"], fun_facts: ["Niue’s coastal limestone scenery includes the natural Talava Arches."]
    },
    {
      id: 1035, name: "Tokelau", iso2: "TK", countryCode: "TK", geometryCode: "TKL",
      kind: "territory", parentId: 13, parentName: "New Zealand",
      status: "Non-Self-Governing Territory administered by New Zealand",
      flagNote: "The territory or regional flag is shown.",
      continent: "Oceania", subregion: "Polynesia", capital: "No single capital; government rotates among the atolls",
      population_hint: "1,499 people (2016 usual-resident census)", area_hint: "12 square kilometers of land",
      main_languages: ["Tokelauan","English"], currency: "New Zealand dollar", neighbors: [],
      landmarks: ["Fakaofo atoll"], fun_facts: ["Tokelau consists of three atolls: Atafu, Nukunonu and Fakaofo."]
    },
    {
      id: 1036, name: "Cook Islands", iso2: "CK", countryCode: "CK", geometryCode: "COK",
      kind: "territory", parentId: 13, parentName: "New Zealand",
      status: "Self-governing state in free association with New Zealand",
      flagNote: "The territory or regional flag is shown.",
      continent: "Oceania", subregion: "Polynesia", capital: "Avarua",
      population_hint: "15,040 people (2021 census)", area_hint: "236 square kilometers",
      main_languages: ["Cook Islands Māori","English"], currency: "New Zealand dollar", neighbors: [],
      landmarks: ["Te Rua Manga"], fun_facts: ["Te Rua Manga, also called the Needle, rises in the mountainous interior of Rarotonga."]
    },
    {
      id: 1037, name: "Aruba", iso2: "AW", countryCode: "AW", geometryCode: "ABW",
      kind: "territory", parentId: 61, parentName: "Netherlands",
      status: "Constituent country within the Kingdom of the Netherlands",
      flagNote: "The territory or regional flag is shown.",
      continent: "North America", subregion: "Caribbean", capital: "Oranjestad",
      population_hint: "about 108,000 people (2024 estimate)", area_hint: "180 square kilometers",
      main_languages: ["Dutch","Papiamento"], currency: "Aruban florin", neighbors: [],
      landmarks: ["Arikok National Park"], fun_facts: ["Arikok National Park protects roughly one-fifth of Aruba’s land area."]
    },
    {
      id: 1038, name: "Curaçao", iso2: "CW", countryCode: "CW", geometryCode: "CUW",
      kind: "territory", parentId: 61, parentName: "Netherlands",
      status: "Constituent country within the Kingdom of the Netherlands",
      flagNote: "The territory or regional flag is shown.",
      continent: "North America", subregion: "Caribbean", capital: "Willemstad",
      population_hint: "155,826 people (2023 census)", area_hint: "444 square kilometers",
      main_languages: ["Dutch","Papiamentu","English"], currency: "Caribbean guilder", neighbors: [],
      landmarks: ["Historic area of Willemstad"], fun_facts: ["Willemstad’s historic districts developed around a natural harbour and are a UNESCO World Heritage site."],
      aliases: ["Curacao"]
    },
    {
      id: 1039, name: "Saint Pierre and Miquelon", iso2: "PM", countryCode: "PM", geometryCode: "SPM",
      kind: "territory", parentId: 7, parentName: "France",
      status: "Overseas collectivity of France",
      flagNote: "The territory or regional flag is shown.",
      continent: "North America", subregion: "Northern America", capital: "Saint-Pierre",
      population_hint: "5,873 people (2021 census)", area_hint: "242 square kilometers",
      main_languages: ["French"], currency: "Euro", neighbors: [],
      landmarks: ["L’Arche Museum and Archives"], fun_facts: ["L’Arche in Saint-Pierre combines a museum with the territory’s archives."]
    },
    {
      id: 1040, name: "Wallis and Futuna", iso2: "WF", countryCode: "WF", geometryCode: "WLF",
      kind: "territory", parentId: 7, parentName: "France",
      status: "Overseas collectivity of France",
      flagNote: "The territory or regional flag is shown.",
      continent: "Oceania", subregion: "Polynesia", capital: "Mata Utu",
      population_hint: "11,151 people (2023 census)", area_hint: "142 square kilometers",
      main_languages: ["French","Wallisian","Futunan"], currency: "CFP franc", neighbors: [],
      landmarks: ["Mata-Utu Cathedral"], fun_facts: ["The cathedral of Notre-Dame-de-l’Assomption stands in Mata Utu on Wallis."]
    },
    {
      id: 1041, name: "Saint Martin", iso2: "MF", countryCode: "FR", geometryCode: "MAF",
      kind: "territory", parentId: 7, parentName: "France",
      status: "French overseas collectivity on the northern part of Saint Martin island",
      flagNote: "The French flag is shown.",
      continent: "North America", subregion: "Caribbean", capital: "Marigot",
      population_hint: "31,477 people (2021 census)", area_hint: "53 square kilometers",
      main_languages: ["French"], currency: "Euro", neighbors: ["Sint Maarten"],
      landmarks: ["Fort Louis (Saint Martin)"], fun_facts: ["Fort Louis overlooks Marigot on the French part of the island shared with Sint Maarten."],
      aliases: ["Saint-Martin"]
    },
    {
      id: 1042, name: "Saint Barthélemy", iso2: "BL", countryCode: "BL", geometryCode: "BLM",
      kind: "territory", parentId: 7, parentName: "France",
      status: "Overseas collectivity of France",
      flagNote: "The territory or regional flag is shown.",
      continent: "North America", subregion: "Caribbean", capital: "Gustavia",
      population_hint: "10,464 people (2021 census)", area_hint: "22 square kilometers",
      main_languages: ["French"], currency: "Euro", neighbors: [],
      landmarks: ["Gustavia harbour"], fun_facts: ["The name Gustavia reflects the island’s period under Swedish rule."],
      aliases: ["Saint Barthelemy","St Barts"]
    },
    {
      id: 1043, name: "French Polynesia", iso2: "PF", countryCode: "PF", geometryCode: "PYF",
      kind: "territory", parentId: 7, parentName: "France",
      status: "Overseas collectivity of France",
      flagNote: "The territory or regional flag is shown.",
      continent: "Oceania", subregion: "Polynesia", capital: "Papeete",
      population_hint: "278,786 people (2022 census)", area_hint: "3,687 square kilometers of land",
      main_languages: ["French","Tahitian"], currency: "CFP franc", neighbors: [],
      landmarks: ["Taputapuātea"], fun_facts: ["Taputapuātea on Raiatea is a Polynesian ceremonial landscape recognised by UNESCO."]
    },
    {
      id: 1044, name: "New Caledonia", iso2: "NC", countryCode: "NC", geometryCode: "NCL",
      kind: "territory", parentId: 7, parentName: "France",
      status: "French Pacific territory with a special constitutional status",
      flagNote: "The territory or regional flag is shown.",
      continent: "Oceania", subregion: "Melanesia", capital: "Nouméa",
      population_hint: "264,596 people (2025 census)", area_hint: "18,576 square kilometers",
      main_languages: ["French","Kanak languages"], currency: "CFP franc", neighbors: [],
      landmarks: ["Lagoons of New Caledonia"], fun_facts: ["Six marine areas form the UNESCO-listed Lagoons of New Caledonia."]
    },
    {
      id: 1045, name: "French Southern Territories", iso2: "TF", countryCode: "TF", geometryCode: "ATF",
      kind: "territory", parentId: 7, parentName: "France",
      status: "French Southern and Antarctic Lands; Antarctic claims are subject to the Antarctic Treaty System",
      flagNote: "The territory or regional flag is shown.",
      continent: "Antarctica", subregion: "Southern Indian Ocean", capital: "Saint-Pierre, Réunion (administrative headquarters)",
      population_hint: "No permanent population; rotating research and support staff", area_hint: "about 7,700 square kilometers (excludes Antarctic claim)",
      main_languages: ["French (administration)"], currency: "Euro", neighbors: [],
      landmarks: ["Kerguelen Islands"], fun_facts: ["The territory has no permanent population and includes several widely separated island districts."],
      aliases: ["French Southern and Antarctic Lands"]
    },
    {
      id: 1046, name: "Åland Islands", iso2: "AX", countryCode: "AX", geometryCode: "ALD",
      kind: "territory", parentId: 59, parentName: "Finland",
      status: "Autonomous region of Finland",
      flagNote: "The territory or regional flag is shown.",
      continent: "Europe", subregion: "Northern Europe", capital: "Mariehamn",
      population_hint: '30,836 people (end of 2025)', area_hint: '1,556 square kilometers of land (2026)',
      main_languages: ["Swedish"], currency: "Euro", neighbors: [],
      landmarks: ['Kastelholm Castle'], fun_facts: ["Kastelholm Castle is one of Åland’s principal medieval historic buildings."],
      aliases: ["Aland Islands"]
    },
    {
      id: 1047, name: "Faroe Islands", iso2: "FO", countryCode: "FO", geometryCode: "FRO",
      kind: "territory", parentId: 60, parentName: "Denmark",
      status: "Self-governing territory within the Kingdom of Denmark",
      flagNote: "The territory or regional flag is shown.",
      continent: "Europe", subregion: "Northern Europe", capital: "Tórshavn",
      population_hint: "54,684 people (1 January 2025)", area_hint: "1,393 square kilometers",
      main_languages: ["Faroese","Danish"], currency: "Danish krone", neighbors: [],
      landmarks: ["Tinganes"], fun_facts: ["Tinganes is the historic waterfront government quarter of Tórshavn."],
      aliases: ["Faeroe Islands"]
    },
    {
      id: 1048, name: "Macao", iso2: "MO", countryCode: "MO", geometryCode: "MAC",
      kind: "territory", parentId: 15, parentName: "China",
      status: "Special Administrative Region of China",
      flagNote: "The territory or regional flag is shown.",
      continent: "Asia", subregion: "Eastern Asia", capital: "No separate capital",
      population_hint: "688,300 people (end of 2024)", area_hint: "33.3 square kilometers of land (2024)",
      main_languages: ["Chinese","Portuguese"], currency: "Macanese pataca", neighbors: ["China"],
      landmarks: ["Historic Centre of Macao"], fun_facts: ["Macao’s historic centre reflects centuries of Chinese and Portuguese cultural exchange."],
      aliases: ["Macau"]
    },
    {
      id: 1049, name: "Hong Kong", iso2: "HK", countryCode: "HK", geometryCode: "HKG",
      kind: "territory", parentId: 15, parentName: "China",
      status: "Special Administrative Region of China",
      flagNote: "The territory or regional flag is shown.",
      continent: "Asia", subregion: "Eastern Asia", capital: "No separate capital",
      population_hint: "7,510,800 people (end of 2025 provisional estimate)", area_hint: "about 1,115 square kilometers of land (2025)",
      main_languages: ["Chinese","English"], currency: "Hong Kong dollar", neighbors: ["China"],
      landmarks: ["Victoria Peak"], fun_facts: ["Victoria Peak overlooks Victoria Harbour and the surrounding city."]
    },
    {
      id: 1050, name: "Heard Island and McDonald Islands", iso2: "HM", countryCode: "HM", geometryCode: "HMD",
      kind: "territory", parentId: 12, parentName: "Australia",
      status: "Uninhabited Australian external territory in the southern Indian Ocean",
      flagNote: "The territory or regional flag is shown.",
      continent: "Antarctica", subregion: "Southern Indian Ocean", capital: "None (uninhabited)",
      population_hint: "No permanent population; occasional expedition visits", area_hint: "about 371 square kilometers (island areas change with volcanic activity)",
      main_languages: ["No permanent resident community"], currency: "No permanent civilian economy", neighbors: [],
      landmarks: ["Big Ben (Heard Island)"], fun_facts: ["Big Ben is an active volcano capped by Mawson Peak on Heard Island."]
    },
    {
      id: 1051, name: "Norfolk Island", iso2: "NF", countryCode: "NF", geometryCode: "NFK",
      kind: "territory", parentId: 12, parentName: "Australia",
      status: "Australian external territory in the Pacific",
      flagNote: "The territory or regional flag is shown.",
      continent: "Oceania", subregion: "Australia and New Zealand", capital: "Kingston",
      population_hint: "2,188 people (2021 census)", area_hint: "36 square kilometers",
      main_languages: ["English","Norfuk"], currency: "Australian dollar", neighbors: [],
      landmarks: ["Kingston and Arthur’s Vale Historic Area"], fun_facts: ["Kingston and Arthur’s Vale is part of the UNESCO-listed Australian Convict Sites."]
    },
    {
      id: 1052, name: "Sint Maarten", iso2: "SX", countryCode: "SX", geometryCode: "SXM",
      kind: "territory", parentId: 61, parentName: "Netherlands",
      status: "Constituent country within the Kingdom of the Netherlands on the southern part of Saint Martin island",
      flagNote: "The territory or regional flag is shown.",
      continent: "North America", subregion: "Caribbean", capital: "Philipsburg",
      population_hint: "42,449 people (1 January 2025 estimate)", area_hint: "34 square kilometers",
      main_languages: ["Dutch","English"], currency: "Caribbean guilder", neighbors: ["Saint Martin"],
      landmarks: ["Fort Amsterdam (Sint Maarten)"], fun_facts: ["Sint Maarten shares its island with the French collectivity of Saint Martin."]
    },
    {
      id: 1053, name: "Gibraltar", iso2: "GI", countryCode: "GI",
      kind: "territory", parentName: null,
      status: "British Overseas Territory claimed by Spain",
      flagNote: "The territory or regional flag is shown.",
      continent: "Europe", subregion: "Southern Europe", capital: "Gibraltar",
      population_hint: "37,936 people (2022 usual-resident census)", area_hint: "6.8 square kilometers (2026)",
      main_languages: ["English"], currency: "Gibraltar pound", neighbors: ["Spain"],
      landmarks: ["Rock of Gibraltar"], fun_facts: ["The Rock of Gibraltar overlooks the strait linking the Atlantic Ocean and the Mediterranean Sea."],
      geometryPoint: [-5.35,36.117], geometryNote: "Location shown as a point."
    },
    {
      id: 1054, name: "Bouvet Island", iso2: "BV", countryCode: "NO",
      kind: "territory", parentId: 58, parentName: "Norway",
      status: "Uninhabited Norwegian dependency in the South Atlantic",
      flagNote: "The Norwegian flag is shown.",
      continent: "Antarctica", subregion: "South Atlantic", capital: "None (uninhabited)",
      population_hint: "No permanent population", area_hint: "49 square kilometers",
      main_languages: ["No permanent resident community"], currency: "No permanent civilian economy", neighbors: [],
      landmarks: ["Olavtoppen"], fun_facts: ["This isolated volcanic island is largely covered by glaciers and protected as a nature reserve."],
      geometryPoint: [3.333,-54.417], geometryNote: "Location shown as a point."
    },
    {
      id: 1055, name: "United States Minor Outlying Islands", iso2: "UM", countryCode: "US",
      kind: "territory", parentId: 1, parentName: "United States",
      status: "Dispersed US islands in the Pacific and Caribbean",
      flagNote: "The US flag is shown.",
      continent: "Oceania", subregion: "Pacific and Caribbean", capital: "No single capital (dispersed islands)",
      detail_notes: {"area":"Combined land area not verified; islands reported separately"},
      population_hint: "No permanent civilian population; temporary personnel on some islands", area_hint: null,
      main_languages: ["English (administration)"], currency: "US dollar", neighbors: [],
      landmarks: ["Palmyra Atoll"], fun_facts: ["This statistical grouping comprises nine widely separated US island areas in the Pacific and Caribbean."],
      aliases: ["US Minor Outlying Islands","Palmyra Atoll"],
      geometryPoint: [-162.083,5.883], geometryNote: "Representative point at Palmyra Atoll; the islands are dispersed across the Pacific and Caribbean."
    }
  ].map(territory => Object.freeze({ ...territory, flag: flagFor(territory.countryCode || territory.iso2) }));

  global.GeoWarsExplorerTerritories = Object.freeze(territories);
}(window));
