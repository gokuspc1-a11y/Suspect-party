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
  [20, 35, 27, 15, 3],
];
export const boxes = ["Standard", "Atelier", "Royal", "Tierwelt"];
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
  [262, 3, 0, "Hauskatze", 0, "Wähle deine eigene Fellfarbe.", true],
  [263, 3, 1, "Britisch Kurzhaar", 1, "Runde Wangen und blaugraues Fell."],
  [264, 3, 2, "Shiba Inu", 1, "Spitze Ohren und eine eingerollte Rute."],
  [265, 3, 3, "Dalmatiner", 2, "Schlappohren und Lakritzflecken.", false],
  [266, 3, 4, "Siamkatze", 2, "Dunkle Maske und samtige Ohren.", false],
  [267, 3, 5, "Husky", 3, "Schneemaske und buschiger Schwanz.", false],
  [268, 3, 6, "Rotfuchs", 4, "Große Lauscher und weiße Schwanzspitze.", false],
  [
    269,
    0,
    12,
    "Polarclub",
    2,
    "Collegejacke mit gesticktem Sternabzeichen.",
    false,
  ],
  [270, 1, 8, "Trail", 1, "Cargo mit Riemen und Messingschließen.", false],
  [
    271,
    2,
    6,
    "Courtside",
    2,
    "Court-Sneaker mit petrolfarbenen Seitenstreifen.",
    false,
  ],
  [272, 5, 4, "Hafen", 1, "Strickmütze mit Umschlag und Bommel.", false],
  [273, 6, 4, "Solstice", 3, "Runde Rauchgläser in gebürstetem Gold.", false],
  [274, 13, 2, "Gala", 4, "Noir mit goldener Ansteckblume und Kette.", false],
  [275, 7, 3, "Hallo!", 0, "Ein Winken für die Runde."],
  [276, 7, 1, "Freudensprung", 0, "Beide Pfoten in die Luft."],
  [277, 7, 15, "Echt jetzt?", 1, "Ein skeptisches Kopfschütteln."],
  [278, 7, 2, "Pirouette", 2, "Eine schwungvolle Drehung.", false],
  [279, 7, 16, "Disco", 3, "Pfoten hoch im Wechsel.", false],
  [280, 8, 1, "Jubelsprung", 0, "Ein Sprung aufs Siegertreppchen."],
  [281, 8, 17, "Applaus", 2, "Eine tiefe Verbeugung.", false],
  [282, 8, 7, "Champion", 3, "Die große Siegerpose.", false],
  [283, 9, 0, "Vorhang zu", 0, "Mit einer Verbeugung abtreten."],
  [284, 9, 1, "Abflug", 2, "Mit Schwung Richtung Decke.", false],
  [285, 9, 2, "Wirbelwind", 3, "Eine letzte Runde im Schnelldurchlauf.", false],
  [
    286,
    3,
    7,
    "Mondhase",
    4,
    "Lange Ohren und ein flauschiger Puschel.",
    false,
    true,
  ],
  [287, 7, 18, "Moonwalk", 4, "Schwerelos über den Boden.", false, true],
  [288, 8, 2, "Drehmoment", 4, "Die Ehrenrunde auf einer Pfote.", false, true],
  [
    289,
    9,
    3,
    "Seifenblase",
    4,
    "Davonschweben in einer schillernden Blase.",
    false,
    true,
  ],
].map(([id, slot, v, name, tier, desc, free = true, secret = false]) => ({
  id,
  slot,
  v,
  name,
  tier,
  desc,
  free,
  secret,
}));
export const byId = Object.fromEntries(items.map((it) => [it.id, it]));
export const freeIds = items.filter((it) => it.free).map((it) => it.id);
export const drops = items.filter((it) => !it.free && !it.secret);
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
    (p.retired || 0) >= 10 ||
      [257, 258, 259, 260, 261].every((id) => p.inventory.includes(id)),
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
export const groups = {
  0: "Oberteile",
  1: "Hosen",
  2: "Schuhe",
  3: "Tiere & Rassen",
  5: "Kopfbedeckungen",
  6: "Brillen",
  7: "Emotes & Tänze",
  8: "Siegesanimationen",
  9: "Niederlagenanimationen",
  13: "Komplettoutfits",
  20: "Fellfarbe",
};
export const reactions = ["🤨", "😂", "🤔", "👀", "😱"];
export const poolFor = (kind) =>
  drops.filter((it) =>
    kind === 1
      ? [0, 1, 2, 5, 6, 13].includes(it.slot)
      : kind === 3
        ? it.slot === 3
        : true,
  );
