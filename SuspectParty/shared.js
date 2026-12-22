export const modes = [
  [
    "Das geheime Wort",
    "Gib einen Hinweis, ohne das Wort zu verraten. Entlarve den Gast ohne Wort.",
    "?",
  ],
  [
    "Die falsche Frage",
    "Eine Person beantwortet eine andere Frage. Wer fällt auf?",
    "⁈",
  ],
  [
    "Zahlenchaos",
    "Eine Person kennt nur die Skala. Vergleicht eure Zahlen.",
    "#",
  ],
  [
    "Undercover",
    "Zwei verwandte Begriffe. Wählt ein Mitglied der kleineren Gruppe.",
    "◈",
  ],
  ["Wer lügt?", "Formuliere deine Info um. Findet die erfundene Aussage.", "!"],
  [
    "Chaos Arena",
    "Schubs die anderen von der Bühne. Spring über den Rotor.",
    "✹",
  ],
  [
    "Versteckspiel",
    "Versteck dich in den Büschen oder fang als Jäger alle Gäste.",
    "◎",
  ],
  [
    "Verräter",
    "Aktiviert vier Stationen oder entlarvt den Verräter vor Ablauf der Zeit.",
    "⚡",
  ],
  [
    "Party Roulette",
    "Drei zufällige Spiele. Jeder Sieg zählt einen Punkt.",
    "★",
  ],
  [
    "Anime-Quiz",
    "Errate den Titel in drei Hinweisen. Schnelle Treffer zählen mehr.",
    "✧",
  ],
  ["Turnier", "Stell deine eigene Serie zusammen. Solo oder in Teams.", "♛"],
];
export const maps = [
  "Hotel Disco",
  "Korallenbucht",
  "Mondlabor",
  "Neo Tokyo",
  "Geistervilla",
  "Aquapark",
  "Chaosschule",
  "Midnight Mall",
  "Ninjadorf",
];
export const colors = [
  "#ff903b",
  "#44dbcb",
  "#f96298",
  "#a083ff",
  "#ffd345",
  "#579cff",
  "#faf0db",
  "#596079",
];
export const cosmetics = [
  ["Fell", "Einfarbig", "Tiger", "Sommersprossen", "Panda", "Waschbär"],
  ["Frisur", "Natur", "Tolle", "Punk"],
  ["Gesicht", "Grinsen", "Erstaunt", "Zwinkern"],
  ["Hut", "Ohne", "Kopfhörer", "Krone", "Zylinder"],
  ["Brille", "Ohne", "Sonnenbrille", "Rund"],
  ["Maske", "Ohne", "Ninja", "Bonbon"],
  ["Oberteil", "College", "Hoodie", "Matrose"],
  ["Hose", "Denim", "Beere", "Minze"],
  ["Schuhe", "Sneaker", "Gold", "Lila"],
  ["Accessoire", "Ohne", "Schleife", "Flügel"],
  ["Kostüm", "Eigenes", "Disco", "König · 100 XP", "Kosmos · 250 XP"],
  ["Emote", "Groove", "Hüpftanz", "Wirbel", "Disco-Pose", "Winken"],
];
export const defaultLook = [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0];
export const stations = [
  [-6, -5],
  [6, -5],
  [-6, 5],
  [6, 5],
];
export const portals = [
  [-8, 0],
  [8, 0],
];
export const pads = [
  [-5, -0.4],
  [5, 0.4],
];
export const padNames = [
  "Sprungfeder",
  "Strömung",
  "Beschleuniger",
  "Magnetspur",
  "Geheimgang",
  "Rutsche",
  "Trampolin",
  "Rollband",
  "Windsprung",
];
export const bushes = [
  [-3, -5],
  [3, -5],
  [-3, 5],
  [3, 5],
  [-6, 2],
  [6, -2],
];
// The same footprints drive the server collision tests and the visible props.
const furniture = [
  [
    [-4, -2.55, 1.08],
    [4, 2.55, 1.08],
    [-1.85, 3.55, 0.94],
    [1.85, -3.55, 0.94],
  ],
  [
    [-3.5, -2.55, 1.2],
    [3.5, 2.55, 1.2],
    [-7.4, -3, 0.82],
    [7.4, 3, 0.82],
    [-2.8, 2.35, 0.76],
    [2.8, -2.35, 0.76],
  ],
  [
    [-4, 2.84, 0.85],
    [4, -2.84, 0.85],
    [-4, -2.84, 0.85],
    [4, 2.84, 0.85],
    [-7.5, -2, 0.7],
    [7.5, 2, 0.7],
  ],
];
export function obstacles(map, t) {
  const slide = Math.sin(0.85 * t);
  const moving =
    map === 0
      ? [slide * 3, 0, 0.8]
      : map === 1
        ? [0, slide * 3.65, 0.96]
        : [slide * 2.15, Math.cos(0.85 * t) * 2.15, 0.84];
  if (map === -1) return [];
  const layouts = [
    [
      [-5, -3],
      [5, 3],
      [-1, 3],
      [1, -3],
      [6, -3],
      [-6, 3],
    ],
    [
      [-3, -3],
      [3, 3],
      [-3, 3],
      [3, -3],
      [-7, -2],
      [7, 2],
    ],
    [
      [-5, 3],
      [5, -3],
      [-2, -3],
      [2, 3],
    ],
    [
      [-4, -3],
      [4, -3],
      [0, -3],
      [-4, 3],
      [4, 3],
      [0, 3],
    ],
    [
      [-6, -3],
      [-2, -3],
      [2, 3],
      [6, 3],
      [-3, 3],
      [3, -3],
    ],
    [
      [-6, 3],
      [6, -3],
      [3, 3],
      [-3, -3],
      [-7, -3],
      [7, 3],
    ],
  ];
  if (map > 2)
    return [
      ...layouts[map - 3].map(([x, z]) => [x, z, 0.88]),
      [slide * 0.85, Math.sin(t * 1.23) * 1.12, 0.84],
    ];
  return [...furniture[map], moving];
}
export function floats(t) {
  return [-1, 1].map((s) => [s * 6.6, s * (2.88 + 1.65 * Math.sin(t * 1.72))]);
}
export function arena(t, map) {
  const angle = t * (1.15 + (map % 3) * 0.18);
  return {
    x: Math.sin(t * 0.7) * 1.6,
    z: Math.cos(t * 0.6),
    radius: Math.max(3, 8 - t * 0.09),
    angle,
  };
}
