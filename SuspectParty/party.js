const games = [0, 1, 2, 3, 4, 5, 6, 7, 9];
export const rarity = [
  "Gewöhnlich",
  "Ungewöhnlich",
  "Selten",
  "Episch",
  "Legendär",
];
export const odds = [
  [52, 26, 13, 6, 3],
  [32, 30, 20, 11, 7],
  [13, 22, 25, 20, 20],
];
export const boxes = ["Basic", "Deluxe", "Royal"];
export const tuxedo = 240;
export const items = [
  [
    240,
    13,
    1,
    "Noir",
    4,
    "Dreiteiler mit Satinrevers, Weste und polierten Oxfords.",
  ],
  [241, 0, 3, "Midnight", 2, "Oversize-Hoodie mit Kordeln und Kängurutasche."],
  [242, 0, 4, "Racer", 3, "Schwarzes Leder über weißem Jersey."],
  [243, 0, 5, "Studio", 1, "Feiner Strick mit hohem Rollkragen."],
  [244, 0, 6, "Campus", 2, "Collegejacke mit Kontrastbündchen."],
  [245, 0, 7, "Noir · Sakko", 4, "Tailliertes Sakko mit Weste und Krawatte."],
  [246, 1, 3, "Utility", 2, "Dunkle Cargo mit aufgesetzten Taschen."],
  [247, 1, 4, "Blue Hour", 1, "Weite Jeans mit hellen Kontrastnähten."],
  [248, 1, 5, "Noir · Hose", 3, "Anzughose mit Bügelfalte."],
  [249, 2, 3, "Cloud", 0, "Weiße Sneaker mit profilierter Sohle."],
  [250, 2, 4, "Redline", 2, "Hohe Sneaker in Schwarz und Rot."],
  [251, 2, 5, "Noir · Oxford", 3, "Glänzendes Leder und feine Schnürung."],
  [252, 6, 3, "Eclipse", 2, "Getönte Gläser mit schmalem Metallsteg."],
  [253, 0, 8, "Mint", 0, "Rundhals-Shirt aus Mint-Jersey."],
  [254, 0, 9, "Ivory", 1, "Hemd mit Kentkragen und Brusttasche."],
  [255, 1, 6, "Ash", 0, "Jogger mit Seitenstreifen und Rippbund."],
  [256, 5, 1, "Bordeaux", 1, "Sechsteilige Cap mit gebogenem Schirm."],
  [257, 0, 10, "Berry", 0, "Beerenrotes T-Shirt mit Doppelnaht.", false],
  [258, 1, 7, "Track", 1, "Nachtblaue Jogger mit goldener Paspel.", false],
  [259, 0, 11, "Lagoon", 2, "Petrolfarbenes Hemd mit Perlmuttknöpfen.", false],
  [260, 5, 2, "After Dark", 3, "Tintenschwarze Cap mit Goldstickerei.", false],
  [261, 5, 3, "Royale", 4, "Violetter Samt und goldene Ziernähte.", false],
].map(([id, slot, v, name, tier, desc, free = true]) => ({
  id,
  slot,
  v,
  name,
  tier,
  desc,
  free,
}));
export const byId = Object.fromEntries(items.map((it) => [it.id, it]));
export const freeIds = items.filter((it) => it.free).map((it) => it.id);
export const drops = items.filter((it) => !it.free);
export const dropCount = (p) =>
  drops.filter((it) => p.inventory.includes(it.id)).length;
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
    (p.retired || 0) >= 10 || dropCount(p) === drops.length,
    p.xp >= 1000,
  ];
  return titles.filter((_, i) => checks[i]);
}
export const defaults = () => ({
  gear: {},
  inventory: [...freeIds],
  chests: [0, 1, 2],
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
