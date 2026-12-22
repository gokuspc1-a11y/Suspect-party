export const categories = [
  "Gaming",
  "Anime",
  "Fußball",
  "Filme",
  "Essen",
  "Memes",
  "Gefühle",
  "Menschen",
  "Natur",
  "Reisen",
  "Freizeit",
  "Dinge",
  "Welt",
];
export const games = [0, 1, 2, 3, 4, 5, 6, 7, 9];
export const classic = {
  mode: 0,
  map: 0,
  duration: 45,
  voting: 45,
  capacity: 12,
  speed: 100,
  powers: true,
  spies: 1,
  language: 0,
  difficulty: 0,
  filter: false,
  topics: [],
  source: 0,
  quiz: 0,
  rounds: 3,
  teams: false,
  enabled: games,
  order: [],
};
export const templates = {
  Classic: { ...classic },
  Hardcore: { ...classic, difficulty: 3, voting: 20, speed: 120, spies: 0 },
  Chaos: { ...classic, mode: 8, speed: 140, spies: 0, rounds: 5 },
  "Speed Party": { ...classic, mode: 8, duration: 20, voting: 15, speed: 125 },
  Mystery: { ...classic, mode: 8, spies: 0, enabled: [0, 1, 2, 3, 4, 7] },
  Custom: { ...classic, mode: 10 },
};
export const venues = [
  ["Club Neon", "Tokyo", "🏮"],
  ["Villa Nocturna", "Spuk", "🕯"],
  ["Splash Bay", "Wasser", "🌊"],
  ["Chaos High", "Schule", "📚"],
  ["After Hours", "Mall", "🛍"],
  ["Bambushain", "Dorf", "⛩"],
];
export const lobbySpots = [
  ["Terminal", 0, -5.7, "terminal"],
  ["Spiegel", -7, -4.7, "edit"],
  ["Tanzfläche", 0, 0, "dance"],
  ["Arcade", 7, -4.7, "arcade"],
  ["Reaktion", 5, -4.7, "reaction"],
  ["Sofa", -7, 4.7, "sit"],
  ["Parkour", 5, 4.7, "jump"],
];
export const steps = [
  [4.1, 4.7, 0.34],
  [5.75, 4.7, 0.74],
  [7.4, 4.7, 1.14],
];
export const rarity = [
  "Gewöhnlich",
  "Ungewöhnlich",
  "Selten",
  "Episch",
  "Legendär",
  "Mythisch",
];
export const odds = [
  [52, 26, 13, 6, 2, 1],
  [32, 30, 20, 11, 5, 2],
  [13, 22, 25, 20, 13, 7],
];
export const boxes = ["Basic", "Deluxe", "Royal"];
export const tints = [
  "#f4467c",
  "#2ac8ff",
  "#ffc631",
  "#8952fa",
  "#3edeab",
  "#f97939",
  "#283057",
  "#fef1d4",
  "#bf47d5",
  "#539143",
];
export const itemGroups = [
  [
    "Oberteile",
    "College|Blitz|Jersey|Nachtjacke|Matcha|Flamme|Streetwear|Schneepulli|Sternenrobe|Camo",
  ],
  ["Hosen", "Himbeere|Welle|Sonne|Nacht|Lagune|Mango|Tinte|Wolke|Pflaume|Moos"],
  ["Schuhe", "Skates|Sprint|Goldsohle|Orbit|Minze|Feuer|Onyx|Eis|Plasma|Trail"],
  [
    "Frisuren",
    "Braids|Afro|Iro|Doppelzopf|Locken|Pilzkopf|Blitzsträhne|Dutt|Wilder Pony|Stachel",
  ],
  [
    "Haarfarbe",
    "Kirschrot|Azur|Honig|Lavendel|Jade|Kupfer|Mitternacht|Silber|Orchidee|Wald",
  ],
  [
    "Kopfbedeckung",
    "Barett|Pilot|Krone|Zauberhut|Blatt|Kürbis|Panama|Halo|Sternpilz|Kaktus",
  ],
  [
    "Brillen",
    "Herzblick|Aviator|Sonnenblende|Retro|Neon|Monokel|Agent|Schneebrille|Orbit|Frosch",
  ],
  [
    "Mimik",
    "Schmollmund|Staunen|Freude|Schlafmütze|Pfeifen|Frech|Grimmig|Kuss|Kichern|Verblüfft",
  ],
  ["Augen", "Punkt|Groß|Stern|Schmal|Kuller|Schräg|Müde|Glitzer|Hypnose|Klein"],
  [
    "Masken",
    "Bandit|Blase|Tiger|Geist|Matcha|Fuchs|Nacht|Alpin|Mystik|Dschungel",
  ],
  [
    "Rucksäcke",
    "Schulweg|Taucher|Jetpack|Kosmos|Bambus|Delivery|Koffer|Engel|Festival|Feldlager",
  ],
  [
    "Anhänger",
    "Beere|Tropfen|Stern|Planet|Apfel|Orange|Mond|Perle|Diamant|Blatt",
  ],
  [
    "Accessoires",
    "Fliege|Schal|Medaille|Schleife|Krawatte|Kette|Gurt|Flügel|Amulett|Klee",
  ],
  [
    "Kostüme",
    "Erdbeere|Meer|König|Galaxie|Matcha|Mandarine|Street 67|Schneemann|Magier|Spross",
  ],
  ["Haustiere", "Pip|Bubbles|Sunny|Nova|Mint|Fizz|Raven|Snow|Plum|Kiwi"],
  ["Auren", "Liebe|Wasser|Sonne|Schatten|Jade|Glut|Nebel|Frost|Kosmos|Natur"],
  [
    "Spuren",
    "Rosen|Regen|Funken|Magie|Wellen|Feuer|Kohle|Schnee|Konfetti|Gras",
  ],
  [
    "Laufstil",
    "Wippen|Gleiten|Marsch|Sprint|Feder|Seitwärts|Schleichen|Schweben|Tänzeln|Stampfen",
  ],
  [
    "Einzug",
    "Sprung|Welle|Pirouette|Salut|Hopser|Wirbel|Ninja|Engel|Show|Verbeugung",
  ],
  [
    "Siegespose",
    "Jubel|Surfer|Pokal|Verbeugung|Herz|Rakete|Cool|Winken|Disco|Heldenpose",
  ],
  [
    "Emotes",
    "Shuffle|Pop|Fanfare|Power-Up|Robot|Sprinkler|Spott|Welle|Idol|Floss",
  ],
  [
    "Banner",
    "Koralle|Ozean|Sonnenaufgang|Dämmerung|Mint|Lava|Graphit|Nordlicht|Party|Blätter",
  ],
  ["Profilbild", "♥|☂|★|☽|◆|☀|♟|❄|✦|♣"],
  ["Namensschild", "Rose|Strom|Gold|Violett|Jade|Flamme|Tinte|Eis|Neon|Wald"],
];
export const items = itemGroups.flatMap(([group, names], slot) =>
  names
    .split("|")
    .map((name, v) => ({
      id: slot * 10 + v,
      slot,
      group,
      v,
      name,
      color: tints[v],
      tier: (v + slot) % 6,
      anime:
        [0, 3, 5, 12, 15, 19, 20, 23].includes(slot) &&
        [3, 4, 6, 8].includes(v),
    })),
);
export const titles = [
  "Debüt",
  "Meisterlügner",
  "Detektiv",
  "Tanzmaschine",
  "Unantastbar",
  "Chaos-König",
  "Wortakrobat",
  "Fragezeichen",
  "Zahlenjongleur",
  "Doppelagent",
  "Faktenfuchs",
  "Bühnenstar",
  "Spürnase",
  "Schatten",
  "Quizprofi",
  "Sammler",
  "Veteran",
];
export function earned(p) {
  const wins = (i) => p.stats[i]?.wins || 0;
  const checks = [
    p.xp > 0,
    p.bluffs >= 2,
    p.caught >= 2,
    p.dances >= 10,
    wins(6) >= 3,
    wins(5) >= 3,
    ...games.map((i) => wins(i) > 0),
    p.inventory.length >= 10,
    p.xp >= 1000,
  ];
  return titles.filter((_, i) => checks[i]);
}
export const defaults = () => ({
  gear: {},
  inventory: [],
  chests: [0, 1, 2],
  wheel: [0, 1, 2, 3, 4, 0, 1, 2],
  outfits: [],
  custom: [],
  characters: [],
  presets: [],
  blocked: [],
  title: "",
  dances: 0,
  caught: 0,
  bluffs: 0,
});
