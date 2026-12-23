import { DatabaseSync } from "node:sqlite";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import WebSocket from "ws";

import { items, tuxedo } from "./party.js";
import { unpack } from "./rules.js";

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
assert.equal(new Set(collection.inventory).size, 240);
assert(!collection.inventory.includes(tuxedo));
try {
  await start();
  const first = await client();
  assert.deepEqual(first.profile.inventory, [tuxedo]);
  assert.equal(first.profile.xp, 0);
  first.send("edit", { gear: { 13: tuxedo } });
  await wait(() => first.profile.gear[13] === tuxedo);
  assert.deepEqual(first.profile.chests, [0, 1, 2]);
  const legacyGuest = await client();
  const account = { login: "TestCat", password: "test-password-only" };
  const id = first.profile.id;
  first.send("register", account);
  await wait(() => first.authenticated);
  assert.equal(first.profile.id, id);
  first.send("open", { index: 1 });
  await wait(() => first.drop != null);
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
  assert.deepEqual(resumed.profile.inventory, [tuxedo]);
  const other = await client();
  other.send("login", { ...account, password: "incorrect-data-123" });
  await wait(() => other.error);
  assert.notEqual(other.profile.id, id);
  await delay(1600);
  other.send("login", account);
  await wait(() => other.profile.id === id);
  assert.deepEqual(other.profile.inventory, [item, tuxedo]);
  other.send("edit", { gear: { 13: tuxedo }, outfit: "Noir" });
  await wait(() => other.profile.outfits.length === 2);
  assert.equal(other.profile.outfits[1].gear[13], tuxedo);
  console.log(
    "Noir: zero XP, legacy guest and account, no crate, saved outfit OK",
  );
  assert.equal(other.profile.outfits[0].name, "Alpha");
  assert.equal(other.profile.inventory.length, 2);
  console.log("Legacy profiles, login, inventory, crate pool OK");
} finally {
  if (server.exitCode === null && !server.killed) await stop();
  rmSync(dir, { recursive: true, force: true });
}
