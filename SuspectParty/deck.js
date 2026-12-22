import { readFileSync } from "node:fs";
import { randomInt } from "node:crypto";
import { series } from "./anime.js";

const terms = JSON.parse(readFileSync("terms.json", "utf8"));
const countries = JSON.parse(readFileSync("geo.json", "utf8"));
const fillers = [
  [
    "Was würdest du mit „@“ kombinieren?",
    "What would you pair with “@”?",
    "¿Con qué combinarías «@»?",
  ],
  [
    "Was passt überhaupt nicht zu „@“?",
    "What clashes with “@”?",
    "¿Qué no encaja con «@»?",
  ],
  [
    "Wer würde bei „@“ sofort mitmachen?",
    "Who would say yes to “@”?",
    "¿Quién diría que sí a «@»?",
  ],
  [
    "Wer würde „@“ sofort verbieten?",
    "Who would ban “@”?",
    "¿Quién prohibiría «@»?",
  ],
  [
    "Welche Farbe verbindest du mit „@“?",
    "What colour represents “@”?",
    "¿Qué color representa «@»?",
  ],
  [
    "Welche Farbe wäre für „@“ überraschend?",
    "What colour would be surprising for “@”?",
    "¿Qué color sería sorprendente para «@»?",
  ],
  [
    "Wie heißt der Held im Film „@“?",
    "Name the hero of a film called “@”.",
    "¿Cómo se llama el héroe de la película «@»?",
  ],
  [
    "Wie heißt der Bösewicht im Film „@“?",
    "Name the villain of a film called “@”.",
    "¿Cómo se llama el villano de la película «@»?",
  ],
  [
    "Welcher Ort ist ideal für das Foto „@“?",
    "Where would you shoot a photo called “@”?",
    "¿Dónde sacarías una foto titulada «@»?",
  ],
  [
    "Wo wäre das Foto „@“ besonders peinlich?",
    "Where would a photo called “@” be embarrassing?",
    "¿Dónde daría vergüenza una foto titulada «@»?",
  ],
  [
    "Welchen Song würdest du zu „@“ spielen?",
    "Which song would you play for “@”?",
    "¿Qué canción pondrías para «@»?",
  ],
  [
    "Welcher Song ruiniert „@“?",
    "Which song would ruin “@”?",
    "¿Qué canción arruinaría «@»?",
  ],
  [
    "Welche Superkraft hilft bei der Mission „@“?",
    "Which superpower helps in mission “@”?",
    "¿Qué superpoder ayuda en la misión «@»?",
  ],
  [
    "Was geht bei der Mission „@“ schief?",
    "What goes wrong in mission “@”?",
    "¿Qué sale mal en la misión «@»?",
  ],
  [
    "Welches Tier wäre das Maskottchen von „@“?",
    "Which animal would be the mascot for “@”?",
    "¿Qué animal sería la mascota de «@»?",
  ],
  [
    "Welches Tier wäre der Erzfeind von „@“?",
    "Which animal would be the nemesis of “@”?",
    "¿Qué animal sería el enemigo de «@»?",
  ],
];
const scales = [
  [
    "Wie gut könntest du „@“ pantomimisch darstellen?",
    "How well could you mime “@”?",
    "¿Qué tal representarías «@» con mímica?",
  ],
  [
    "Wie gerne würdest du einen Film namens „@“ sehen?",
    "How keen are you to see a film called “@”?",
    "¿Cuánto te gustaría ver una película titulada «@»?",
  ],
  [
    "Wie schwer wäre es, „@“ in zehn Sekunden zu zeichnen?",
    "How hard is “@” to draw in ten seconds?",
    "¿Qué tan difícil es dibujar «@» en diez segundos?",
  ],
  [
    "Wie gut passt „@“ zu deinem Wochenende?",
    "How well does “@” describe your weekend?",
    "¿Cuánto se parece «@» a tu fin de semana?",
  ],
  [
    "Wie gut wäre „@“ als Bandname?",
    "How good is “@” as a band name?",
    "¿Qué tal sería «@» como nombre de banda?",
  ],
  [
    "Wie peinlich wäre ein Tattoo zum Thema „@“?",
    "How embarrassing would a tattoo of “@” be?",
    "¿Qué vergüenza te daría un tatuaje sobre «@»?",
  ],
  [
    "Wie gut wäre eine Mottoparty zu „@“?",
    "How much fun would a party themed around “@” be?",
    "¿Cómo sería una fiesta temática sobre «@»?",
  ],
  [
    "Wie sehr magst du den Gedanken an „@“?",
    "How much do you like the idea of “@”?",
    "¿Cuánto te gusta la idea de «@»?",
  ],
];
const fill = (pattern, values) =>
  values.map((v, l) => pattern[l].replace("@", v));
const cards = [];
const add = (type, category, level, data) =>
  cards.push({ type, category, level, data, id: cards.length });
const groups = Object.groupBy(terms, (x) => x[0]);
terms.forEach(([category, word], index) => {
  const list = groups[category],
    i = list.findIndex((a) => a[1] === word);
  const level = 1 + Math.min(2, Math.floor(word[0].length / 7));
  add(0, category, level, [word, list[(i + 1) % list.length][1]]);
  const n = 2 * (index % (fillers.length / 2));
  add(1, category, 1 + (index % 3), [
    fill(fillers[n], word),
    fill(fillers[n + 1], word),
  ]);
  add(2, category, 1 + (index % 3), [
    fill(scales[(index * 5 + Math.floor(index / 8)) % scales.length], word),
  ]);
});
// Distinct factual claims and matched decoys use the same country and metric.
countries.forEach(([name, code, long, area, locked, count, capital], i) => {
  const other = countries[(i + 1) % countries.length];
  const info = (d, e, s, yes, no, level) =>
    add(
      4,
      "Welt",
      level,
      [yes, no].map((v) =>
        fill([d, e, s], name).map((str) => str.replace("%", v)),
      ),
    );
  info(
    "ISO-Länderkürzel für @ (2 Zeichen) · %",
    "ISO country code for @ (2 letters) · %",
    "Código ISO de @ (2 letras) · %",
    code,
    other[1],
    1,
  );
  info(
    "ISO-Länderkürzel für @ (3 Zeichen) · %",
    "ISO country code for @ (3 letters) · %",
    "Código ISO de @ (3 letras) · %",
    long,
    other[2],
    2,
  );
  if (
    capital &&
    other[6] &&
    capital !== other[6] &&
    !["BOL", "ISR", "LKA", "IDN", "KAZ", "PSE", "NLD", "TZA"].includes(long)
  )
    info(
      "Hauptstadt · @ → %",
      "Capital · @ → %",
      "Capital · @ → %",
      capital,
      other[6],
      1,
    );
  const order = 10 ** Math.floor(Math.log10(area));
  if (area > 0)
    info(
      "Fläche von @ · ungefähr % km²",
      "Area of @ · about % km²",
      "Superficie de @ · unos % km²",
      String((Math.round((area / order) * 10) * order) / 10),
      String(Math.round((area / order) * 10) * order),
      3,
    );
});
export const statements = cards.filter((c) => c.type === 4);
export const totals = Object.fromEntries(
  [0, 1, 2, 4].map((type) => [
    type,
    cards.filter((c) => c.type === type).length,
  ]),
);
const localized = (r, items) => items[r.rules.language];
export function prepareDeck(r, owner) {
  const { topics, filter, difficulty, source, quiz } = r.rules;
  const selected = (c) =>
    (!filter || topics.includes(c.category)) &&
    (!difficulty || c.level === difficulty);
  const available = cards.filter(selected);
  const custom = owner.custom.map((c, id) => ({
    type: c.type,
    id: "c" + id,
    data: c.values.map((v) => [v, v, v]),
  }));
  const bank =
    source === 1
      ? custom
      : source === 2
        ? [...available, ...custom]
        : available;
  const decks = {
    0: bank.filter((c) => c.type === 0),
    1: bank.filter((c) => c.type === 1),
    2: bank.filter((c) => c.type === 2),
    4: cards.filter(
      (c) => c.type === 4 && (!difficulty || c.level === difficulty),
    ),
  };
  decks[3] = decks[0].filter((c) => c.data.length > 1);
  const targets =
    quiz === 1
      ? owner.characters
      : quiz === 2
        ? [...series, ...owner.characters]
        : series;
  decks[9] = targets
    .map((c, i) => ({ ...c, id: "a" + c.names[0], level: c.difficulty }))
    .filter((c) => !difficulty || c.level === difficulty);
  r.decks = decks;
  return [r.game, ...r.queue].every((g) => !decks[g] || decks[g].length > 0);
}
export function draw(r, type) {
  const pool = r.decks[type];
  const used = (r.seen[type] ??= new Set());
  let fresh = pool.filter((x) => !used.has(x.id));
  if (!fresh.length) {
    used.clear();
    fresh = pool;
  }
  const card = fresh[randomInt(fresh.length)];
  used.add(card.id);
  return type === 9 ? card : card.data.map((v) => localized(r, v));
}
export function clues(r) {
  const step = Math.min(
    2,
    Math.floor(((r.duration - r.left) * 3) / r.duration),
  );
  return r.target.clues.slice(0, step + 1).map((v) => localized(r, v));
}
export function roundContent(r) {
  const g = r.game;
  if (g === 9) {
    r.target = draw(r, 9);
    r.solution = r.target.names[0];
  }
  if (g === 4) {
    const [, fiction] = draw(r, 4);
    const real = [];
    while (real.length < 12) {
      const [next] = draw(r, 4);
      if (!real.includes(next)) real.push(next);
    }
    return { real, fiction };
  }
  if (g <= 3) {
    const [ordinary, alternate] = draw(r, g);
    if (g === 0 || g === 3)
      r.solution = ordinary + (g === 3 ? " / " + alternate : "");
    else r.question = ordinary + (g === 2 ? " (0–10)" : "");
    return { ordinary, alternate };
  }
  return {};
}
