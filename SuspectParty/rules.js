import { items, odds } from "./party.js";
import { randomInt } from "node:crypto";
export function unpack(p, index) {
  const kind = p.chests[index];
  if (!Number.isInteger(index) || kind === undefined) return;
  const pool = items.filter((c) => !c.free && !p.inventory.includes(c.id));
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
