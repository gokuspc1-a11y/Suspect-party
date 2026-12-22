import { classic, games, categories, items, odds } from "./party.js";
import { randomInt } from "node:crypto";
export function rules(input = {}) {
  const safe = { ...classic };
  for (const [k, min, max] of [
    ["mode", 0, 10],
    ["map", 0, 8],
    ["duration", 15, 300],
    ["voting", 10, 180],
    ["capacity", 3, 12],
    ["speed", 50, 175],
    ["spies", 0, 5],
    ["difficulty", 0, 3],
    ["language", 0, 2],
    ["source", 0, 2],
    ["quiz", 0, 2],
    ["rounds", 1, 100],
  ]) {
    if (Number.isInteger(input[k]))
      safe[k] = Math.max(min, Math.min(max, input[k]));
  }
  for (const k of ["powers", "filter", "teams"])
    if (typeof input[k] === "boolean") safe[k] = input[k];
  if (Array.isArray(input.topics))
    safe.topics = categories.filter((c) => input.topics.includes(c));
  if (
    Array.isArray(input.enabled) &&
    input.enabled.some((g) => games.includes(g))
  )
    safe.enabled = games.filter((g) => input.enabled.includes(g));
  if (Array.isArray(input.order))
    safe.order = input.order
      .filter((g) => safe.enabled.includes(g))
      .slice(0, safe.rounds);
  if (games.includes(safe.mode) && !safe.enabled.includes(safe.mode))
    safe.mode = safe.enabled[0];
  return safe;
}
export function unpack(p, index) {
  const kind = p.chests[index];
  if (!Number.isInteger(index) || kind === undefined) return;
  const pool = items.filter((c) => !p.inventory.includes(c.id));
  if (!pool.length) return;
  const weights = odds[kind].map((w, i) =>
    pool.some((c) => c.tier === i) ? w : 0,
  );
  let roll = randomInt(weights.reduce((a, b) => a + b, 0));
  const tier = weights.findIndex((w) => (roll -= w) < 0);
  const options = pool.filter((it) => it.tier === tier);
  const id = options[randomInt(options.length)].id;
  p.chests.splice(index, 1);
  p.inventory.push(id);
  return id;
}
export function equip(p, input) {
  const result = {};
  if (input && typeof input === "object")
    for (const v of Object.values(input)) {
      if (Number.isInteger(v) && items[v] && p.inventory.includes(v))
        result[items[v].slot] = v;
    }
  return result;
}
export function schedule(settings) {
  const { mode, enabled, rounds, order } = settings;
  if (mode !== 8 && mode !== 10) return [mode];
  const list = [];
  let pool = [];
  for (let i = 0; i < rounds; i++) {
    if (!pool.length) pool = enabled.slice();
    const game =
      (mode === 10 ? order[i] : undefined) ?? pool[randomInt(pool.length)];
    pool = pool.filter((g) => g !== game);
    list.push(game);
  }
  return list;
}
export function winners(players, teams) {
  const scores = players.map((p) =>
    teams
      ? players
          .filter((q) => q.team === p.team)
          .reduce((sum, q) => sum + q.score, 0)
      : p.score,
  );
  return players
    .filter((p, i) => scores[i] === Math.max(...scores))
    .map((p) => p.id);
}
