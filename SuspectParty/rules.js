import { items, odds, byId, freeIds, drops, poolFor } from "./party.js";
import { randomInt } from "node:crypto";
export function unpack(p, index) {
  const kind = p.chests[index];
  if (!Number.isInteger(index) || kind === undefined) return;
  const pool = poolFor(kind).filter((c) => !p.inventory.includes(c.id));
  if (!pool.length) {
    p.chests.splice(index, 1);
    p.coins = (p.coins || 0) + [30, 50, 100, 60][kind];
    return -1;
  }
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
  p.coins ??= 0;
  p.streak ??= 0;
  p.crateSeq ??= 0;
  if (!p.wild) {
    p.wild = true;
    p.chests ??= [];
    p.chests.push(3);
  }
  p.honours ??= [];
  p.outfits = Array.isArray(p.outfits)
    ? p.outfits.filter(
        (o) => o && typeof o === "object" && typeof o.name === "string",
      )
    : [];
  p.archive ??= [];
  if (p.outfits.length > 5) p.archive.push(...p.outfits.splice(5));
  for (const kit of [p, ...p.outfits, ...p.archive]) {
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
export function milestones(p) {
  const unlocked = [];
  for (const [id, ok] of [
    [286, p.stats?.[0]?.games >= 50],
    [287, p.bluffs >= 10],
    [288, p.streak >= 5],
    [289, p.xp >= 900],
  ]) {
    if (ok && !p.inventory.includes(id)) {
      p.inventory.push(id);
      unlocked.push(id);
      p.honours.push(id);
    }
  }
  return unlocked;
}
export function earn(p, player, win, spy) {
  const before = Math.floor(p.xp / 100);
  player.gained = win ? 35 : 15;
  p.xp += player.gained;
  if (spy && win) p.bluffs++;
  if (win && !spy && player.correct) p.caught++;
  player.reward = win ? (spy ? 2 : 1) : 0;
  player.prizes = [player.reward];
  if (Math.floor(p.xp / 100) > before) player.prizes.push(3);
  if (player.correct && !spy) player.prizes.push(0);
  p.chests.push(...player.prizes);
  player.unlocks = milestones(p);
  player.labels = [
    spy && win && "Meisterlügner",
    !spy && player.removedByVote && "Falschbeschuldigt",
    !spy && player.correct && "Sherlock",
    player.ballots > 0 && !player.received && "Undercover",
    player.closeCall && "Knapp entkommen",
  ].filter(Boolean);
}
