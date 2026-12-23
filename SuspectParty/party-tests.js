import { DatabaseSync } from "node:sqlite";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import WebSocket from "ws";

import { items, tuxedo, drops, freeIds, poolFor } from "./party.js";
import { unpack, migrate, equip, milestones, earn } from "./rules.js";

// Existing saves may mix the indexed appearance array and the old crate slots.
const oldLook = [3, 1, 1, 1, 1, 3, 1, 4, 5, 4, 2, 2, 3];
const migrated = {
  xp: 137,
  name: "Cleo",
  inventory: [0, 0, 222, 239, 240, 900],
  gear: { 3: 30, 13: 240 },
  look: oldLook,
  wheel: [1],
  outfits: [{ name: "Set", look: oldLook, gear: { 0: 7, 9: 93 } }],
};
migrate(migrated);
assert.deepEqual(migrated.gear, { 0: 242, 1: 248, 2: 250, 6: 252, 13: 240 });
assert.deepEqual(migrated.outfits[0].gear, { 0: 242, 1: 248, 2: 250, 6: 252 });
assert.equal(migrated.look[0], 3);
assert.equal(migrated.retired, 3);
assert.equal(migrated.xp, 137);
assert(!("wheel" in migrated));
assert.deepEqual(migrated.inventory, [
  ...freeIds,
  ...drops.slice(0, 3).map((i) => i.id),
]);
assert.deepEqual(equip(migrated, { 0: 260, 99: 9, 7: 245 }), { 0: 245 });
const snapshot = structuredClone(migrated);
migrate(migrated);
assert.deepEqual(migrated, snapshot);
for (const kind of [0, 1, 2, 3]) {
  const drops = poolFor(kind);
  const p = {
    inventory: [...freeIds],
    chests: Array(drops.length + 1).fill(kind),
  };
  for (let i = 0; i < drops.length; i++) {
    const id = unpack(p, 0);
    assert(drops.some((it) => it.id === id));
  }
  assert.equal(unpack(p, 0), -1);
  assert(p.coins > 0);
  assert.equal(unpack(p, 0), undefined);
  assert.deepEqual(p.chests, []);
  assert.equal(new Set(p.inventory).size, freeIds.length + drops.length);
}
const achiever = {
  stats: { 0: { games: 50 } },
  inventory: [],
  honours: [],
  chests: [],
  bluffs: 9,
  streak: 5,
  xp: 890,
};
const award = {};
earn(achiever, award, true, true);
assert.deepEqual(award.unlocks, [286, 287, 288, 289]);
assert.deepEqual(milestones(achiever), []);
assert.deepEqual(award.prizes, [2, 3]);
const dir = mkdtempSync(join(tmpdir(), "sp2-"));
let server;
async function start() {
  server = spawn(process.execPath, ["server.js"], {
    env: {
      ...process.env,
      PARTY_SUPABASE_URL: "",
      PARTY_SUPABASE_SECRET: "",
      HOST: "127.0.0.1",
      PORT: "34744",
      DATA_DIR: dir,
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  await once(server.stdout, "data");
}
async function stop() {
  server.kill();
  await once(server, "exit");
}
async function wait(test) {
  for (let i = 0; i < 800; i++) {
    if (test()) return;
    await delay(30);
  }
  throw Error("Timeout " + test);
}
async function client(token, resume) {
  const ws = new WebSocket("ws://127.0.0.1:34744");
  const c = { ws, send: (type, o) => ws.send(JSON.stringify({ type, ...o })) };
  ws.on("message", (raw) => Object.assign(c, JSON.parse(raw)));
  await once(ws, "open");
  c.send("hello", { token, resume });
  await wait(() => c.profile);
  return c;
}
const collection = { inventory: [], chests: Array(items.length).fill(0) };
for (const item of items) unpack(collection, 0);
assert.equal(new Set(collection.inventory).size, drops.length);
assert(!collection.inventory.includes(tuxedo));
try {
  await start();
  const first = await client();
  assert.deepEqual(first.profile.inventory, freeIds);
  assert.equal(first.profile.xp, 0);
  first.send("edit", { gear: { 13: tuxedo } });
  await wait(() => first.profile.gear[13] === tuxedo);
  assert.deepEqual(first.profile.chests, [0, 1, 2, 3]);
  const legacyGuest = await client();
  const account = { login: "TestCat", password: "test-password-only" };
  const id = first.profile.id;
  first.send("register", account);
  await wait(() => first.authenticated);
  assert.equal(first.profile.id, id);
  first.send("open", { index: 1, seq: 0 });
  first.send("open", { index: 1, seq: 0 });
  await wait(() => first.drop != null);
  assert.equal(first.profile.crateSeq, 1);
  assert.equal(first.profile.chests.length, 3);
  const item = first.drop;
  first.send("edit", {
    outfit: "Alpha",
    gear: { 0: item, 1: (item + 1) % 240 },
  });
  await wait(() => first.profile.outfits.length);
  assert.deepEqual(Object.values(first.profile.gear), [item]);
  await stop();
  // Simulate pre-Noir inventories using this test's isolated database.
  const legacy = new DatabaseSync(join(dir, "party.db"));
  legacy.exec("UPDATE profiles SET body=json_remove(body,'$.inventory[0]')");
  legacy.close();
  await start();
  const resumed = await client(legacyGuest.token);
  assert.equal(resumed.profile.id, legacyGuest.profile.id);
  assert.deepEqual(resumed.profile.inventory, freeIds);
  const other = await client();
  other.send("login", { ...account, password: "incorrect-data-123" });
  await wait(() => other.error);
  assert.notEqual(other.profile.id, id);
  await delay(1600);
  other.send("login", account);
  await wait(() => other.profile.id === id);
  assert.deepEqual(other.profile.inventory, [...freeIds, item]);
  other.send("edit", { gear: { 13: tuxedo }, outfit: "Noir" });
  await wait(() => other.profile.outfits.length === 2);
  assert.equal(other.profile.outfits[1].gear[13], tuxedo);
  console.log(
    "Noir: zero XP, legacy guest and account, no crate, saved outfit OK",
  );
  assert.equal(other.profile.outfits[0].name, "Alpha");
  assert.equal(other.profile.inventory.length, freeIds.length + 1);
  console.log("Legacy profiles, login, inventory, crate pool OK");
} finally {
  if (server.exitCode === null && !server.killed) await stop();
  rmSync(dir, { recursive: true, force: true });
}
