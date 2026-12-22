import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import WebSocket from "ws";
import { series, normalize } from "./anime.js";
import { items, classic, templates } from "./party.js";
import { rules, schedule, unpack } from "./rules.js";
import { draw, prepareDeck, totals } from "./deck.js";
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
const ids = new Set();
for (const x of series) {
  assert.equal(x.clues.length, 3);
  assert(x.clues.every((v) => v.length === 3 && v.every(Boolean)));
  assert(x.names.length >= 2);
  ids.add(normalize(x.names[0]));
}
assert.equal(ids.size, 50);
const count = Object.values(totals).reduce((a, b) => a + b);
assert(count >= 5000);
for (let language = 0; language < 3; language++) {
  const r = { game: 0, queue: [], seen: {}, rules: { ...classic, language } };
  prepareDeck(r, { custom: [] });
  for (const type of [0, 1, 2, 4]) {
    const seen = new Set();
    for (let i = 0; i < totals[type]; i++) {
      const [a, b] = draw(r, type);
      assert(typeof a === "string" && a.length);
      if (type !== 2) assert(a !== b && typeof b === "string");
      seen.add(a.toLowerCase());
    }
    assert.equal(seen.size, totals[type]);
  }
}
console.log(
  count,
  "distinct entries per language, no repeats, 50 anime titles",
);
const collection = { inventory: [], chests: Array(items.length).fill(0) };
for (const item of items) unpack(collection, 0);
assert.equal(new Set(collection.inventory).size, 240);
for (const preset of Object.values(templates))
  assert(schedule(rules(preset)).every((v) => preset.enabled.includes(v)));
console.log("Full collection, presets OK");
try {
  await start();
  const first = await client();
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
  first.send("preset", { name: "Bravo", rules: { ...classic, spies: 0 } });
  first.send("custom", { kind: 0, values: ["Rubin", "Saphir"] });
  first.send("character", {
    names: "Mochi, Mochi Cat",
    hints: ["Stern", "Jacke", "Hauskatze"],
  });
  await wait(() => first.profile.characters.length);
  const rows = Array.from({ length: 500 }, (_, i) => ({
    names: "Testname " + i,
    level: 3,
    hints: ["A" + i, "B" + i, "C" + i],
  }));
  first.send("importCharacters", { rows: [...rows, rows[0]] });
  await wait(() => first.profile.characters.length === 501);
  console.log("Batch: 500 imported, duplicate skipped");
  await stop();
  await start();
  const other = await client();
  other.send("login", { ...account, password: "incorrect-data-123" });
  await wait(() => other.error);
  assert.notEqual(other.profile.id, id);
  await delay(1600);
  other.send("login", account);
  await wait(() => other.profile.id === id);
  assert.equal(other.profile.characters.length, 501);
  assert.deepEqual(other.profile.inventory, [item]);
  assert(
    other.profile.presets[0].rules.spies === 0 &&
      other.profile.outfits[0].name === "Alpha" &&
      other.profile.custom.length,
  );
  console.log(
    "Registration, wrong password, restart, cross-device login, ownership, presets OK",
  );
  const team = [
    other,
    ...(await Promise.all(Array.from({ length: 5 }, () => client()))),
  ];
  other.send("create", { mode: 10 });
  await wait(() => other.room);
  for (const c of team.slice(1)) c.send("join", { code: other.room.code });
  await wait(() => other.room.players.length === 6);
  other.send("config", {
    mode: 10,
    map: 8,
    duration: 15,
    rounds: 2,
    teams: true,
    spies: 0,
    order: [9, 0],
    difficulty: 1,
    source: 1,
    quiz: 1,
  });
  await wait(() => team.every((c) => c.room?.rules.teams));
  team.forEach((c) => c.send("ready"));
  await wait(() => other.room.players.every((p) => p.ready));
  other.send("start");
  await wait(() => team.every((c) => c.room.phase === "quiz"));
  assert.equal(other.room.hints.length, 1);
  assert.equal(other.room.players.filter((p) => p.team === 1).length, 3);
  team[0].send("quiz", { text: "Mochi-Cat" });
  await wait(() => team[0].room.points === 3);
  await wait(() => team[1].room.hints?.length === 2);
  team[1].send("quiz", { text: "Mochi" });
  await wait(() => team[1].room.points === 2);
  await wait(() => team[2].room.hints?.length === 3);
  team.slice(2).forEach((c) => c.send("quiz", { text: "mochi" }));
  await wait(() => team.every((c) => c.room.phase === "result"));
  assert.equal(team[2].room.points, 1);
  await wait(() => team.every((c) => c.room.phase === "write"));
  const hidden = team.filter((c) => c.room.prompt.includes("bluffst"));
  assert(hidden.length > 0 && hidden.length < 3);
  assert(team.every((c) => !c.room.spies && c.room.rules.spies === 0));
  assert(team.some((c) => c.room.prompt === "Rubin"));
  team.forEach((c) => c.send("answer", { text: "Stein" }));
  await wait(() => team.every((c) => c.room.phase === "vote"));
  team.forEach((c, i) => c.send("vote", { id: team[(i + 1) % 6].profile.id }));
  await wait(() => team.every((c) => c.room.phase === "podium"));
  assert(
    team.every(
      (c) => c.profile.stats[0].games === 1 && c.profile.stats[9].games === 1,
    ),
  );
  assert.equal(other.profile.chests.length, 4);
  const scores = [1, 2].map((team) =>
    other.room.players
      .filter((p) => p.team === team)
      .reduce((n, p) => p.score + n, 0),
  );
  assert.deepEqual(
    other.room.winners,
    other.room.players
      .filter((p) => scores[p.team - 1] === Math.max(...scores))
      .map((p) => p.id),
  );
  console.log(
    "3/2/1 hints, alias, team scores, schedule, prizes, random roles OK",
  );
} finally {
  if (server.exitCode === null && !server.killed) await stop();
  rmSync(dir, { recursive: true, force: true });
}
