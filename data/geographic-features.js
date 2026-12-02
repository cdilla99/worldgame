/* Explorer-only geographic features; never part of the country quiz pool. */
(function (root) {
  'use strict';
  root.GeoWarsExplorerFeatures = Object.freeze([Object.freeze({
    id: 2001, name: 'Antarctica', kind: 'continent',
    aliases: ['South Pole', 'Antarctic'],
    continent: 'Antarctica', subregion: 'Southern polar region',
    status: 'A continent governed through the Antarctic Treaty System.',
    capital: null, population_hint: 'No permanent population',
    area_hint: 'about 14 million square kilometers', main_languages: [], currency: null, neighbors: [],
    landmarks: ['Geographic South Pole · 90°S'],
    fun_facts: ['The geographic South Pole is where every line of longitude meets in the Southern Hemisphere.'],
    flag: null, flagNote: 'Antarctica has no national flag.'
  }), Object.freeze({
    id: 2002, name: 'North Pole', kind: 'pole',
    aliases: ['Geographic North Pole', 'Santa', 'Santa Claus', "Santa's workshop", 'Arctic'],
    continent: 'Arctic', subregion: 'Arctic Ocean',
    status: "The geographic North Pole is at 90°N, in the Arctic Ocean. In Christmas stories, Santa's workshop is here.",
    capital: null, population_hint: 'No permanent population', area_hint: null,
    main_languages: [], currency: null, neighbors: [],
    landmarks: [],
    fun_facts: ['Unlike the South Pole, the North Pole is on shifting sea ice above an ocean, rather than on a continent.'],
    // Christmas-story figures, never part of the country economics dataset.
    workshop: Object.freeze({
      estimatedElves: 12000, annualSalaryUsd: 999999, bigMacPrice: 'Free', cocaColaPrice: 'Free',
      funFacts: Object.freeze([
        'The gift-wrapping department measures ribbon in reindeer-lengths.',
        'Elf lunch breaks come with unlimited hot chocolate.',
        'Eight reindeer pull the sleigh. Rudolph makes nine when his bright nose is needed.',
        // Historical context: https://faith.nd.edu/saint/st-nicholas/
        'St. Nicholas was a bishop in Myra, in present-day Turkey, during the fourth century.'
      ])
    }),
    flag: null, flagNote: '',
    geometryPoint: Object.freeze([0, 90]),
    geometryNote: 'An exact geographic point at 90°N; it has no land outline.'
  })]);
})(window);
