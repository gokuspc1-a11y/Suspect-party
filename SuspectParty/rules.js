import { items, odds, byId, freeIds, drops } from "./party.js";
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
      if (Number.isInteger(v) && byId[v] && p.inventory.includes(v))
        result[byId[v].slot] = v;
    }
  return result;
}
export function migrate(p) {
  const ids = [
    ...new Set(Array.isArray(p.inventory) ? p.inventory : []),
  ].filter(Number.isInteger);
  const old = ids.filter((id) => id >= 0 && id < 240);
  p.retired = (p.retired || 0) + old.length;
  const owned = new Set([...freeIds, ...ids.filter((id) => byId[id])]);
  for (const it of drops.filter((i) => !owned.has(i.id)).slice(0, old.length))
    owned.add(it.id);
  p.inventory = [...owned];
  delete p.wheel;
  p.outfits = Array.isArray(p.outfits)
    ? p.outfits.filter(
        (o) => o && typeof o === "object" && typeof o.name === "string",
      )
    : [];
  for (const kit of [p, ...p.outfits]) {
    const look = kit.look || [],
      gear = equip(p, kit.gear);
    for (const [slot, index, max] of [
      [0, 7, 7],
      [1, 8, 5],
      [2, 9, 5],
      [6, 5, 3],
    ]) {
      const v = look[index];
      if (gear[slot] == null && v >= 3 && v <= max) {
        const it = items.find((i) => i.slot === slot && i.v === v);
        if (it) gear[slot] = it.id;
      }
    }
    kit.gear = gear;
    kit.look = Array(13).fill(0);
    if (Number.isInteger(look[0]) && look[0] >= 0 && look[0] < 8)
      kit.look[0] = look[0];
  }
}
