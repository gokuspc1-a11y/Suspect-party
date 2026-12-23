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
      PORT: "34745",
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
  for (let i = 0; i < 2000; i++) {
    if (test()) return;
    await delay(30);
  }
  throw Error("Timeout " + test);
}
async function client(token, resume) {
  const ws = new WebSocket("ws://127.0.0.1:34745");
  const c = { ws, send: (type, o) => ws.send(JSON.stringify({ type, ...o })) };
  ws.on("message", (raw) => Object.assign(c, JSON.parse(raw)));
  await once(ws, "open");
  c.send("hello", { token, resume });
  await wait(() => c.profile);
  return c;
}
const ready = () => new Promise((r) => setTimeout(r, 140));
const words = JSON.parse(
  (await import("node:fs")).readFileSync("words.json", "utf8"),
);
const terms = Object.values(words).flat();
assert(terms.length >= 500);
assert.equal(
  new Set(terms.map((w) => w.trim().normalize("NFC").toLowerCase())).size,
  terms.length,
);
async function match(size) {
  const team = await Promise.all(Array.from({ length: size }, () => client()));
  let host = team[0];
  host.send("create");
  await wait(() => host.room);
  const code = host.room.code;
  host.send("category", { value: "Essen" });
  host.send("start");
  await wait(() => host.error);
  assert.equal(host.room.phase, "lobby");
  host.send("edit", { gear: { 13: tuxedo } });
  team.slice(1).forEach((c) => c.send("join", { code }));
  await wait(() => team.every((c) => c.room?.players.length === size));
  team.forEach((c) => c.send("ready"));
  await wait(() => host.room.players.every((p) => p.ready));
  host.send("start");
  const all = (phase) => wait(() => team.every((c) => c.room?.phase === phase));
  await all("arrival");
  assert(
    team.every(
      (c) =>
        !c.room.role && !c.room.word && c.room.until - c.room.since === 8000,
    ),
  );
  await all("intro");
  assert(team.every((c) => !c.room.word && !c.room.role));
  assert(team.every((c) => c.room.players[0].gear[13] === tuxedo));
  await all("role");
  const spy = team.filter((c) => c.room.role === "Impostor");
  assert.equal(spy.length, 1);
  const crew = team.filter((c) => c !== spy[0]);
  const word = crew[0].room.word;
  assert(crew.every((c) => c.room.word === word));
  assert(words.Essen.includes(word) && spy[0].room.category === "Essen");
  const spyID = spy[0].profile.id;
  const check = () =>
    assert(!("word" in team.find((c) => c.profile.id === spyID).room));
  check();
  console.log(size, "private roles and synchronised intro OK");
  for (let round = 1; round <= (size === 12 ? 1 : 2); round++) {
    await all("hint");
    const order = new Set();
    for (let n = 0; n < size; n++) {
      const { turn, seq } = host.room;
      const c = team.find((c) => c.profile.id === turn);
      assert(!order.has(turn));
      order.add(turn);
      if (!n) {
        team.find((q) => q !== c).send("hint", { seq, text: "Fremd" });
        c.send("hint", { seq, text: "zwei Worte" });
        await ready();
        assert.equal(host.room.clues.length, 0);
      }
      c.send("hint", { seq, text: "Abend" });
      c.send("hint", { seq, text: "Doppelt" });
      await wait(() => team.every((c) => c.room.seq > seq));
      assert.equal(host.room.clues.length, n + 1);
      check();
    }
    await all("discuss");
    assert.equal(host.room.until - host.room.since, 30000);
    if (size === 6 && round === 1) {
      const id = host.profile.id,
        token = host.token;
      host.ws.close();
      await wait(() => team[1].room.host !== id);
      team[0] = await client(token, code);
      await wait(() => team[0].room?.phase === "discuss");
      host = team.find((c) => c.profile.id === team[1].room.host);
      assert.equal(team[0].profile.id, id);
      console.log("reconnect + host change OK");
    }
    host.send("chat", { text: "Was meint ihr?" });
    await wait(() => team.every((c) => c.room.chat.length));
    await all("vote");
    const seq = host.room.seq,
      target = size === 3 && round === 2 ? crew[0].profile.id : spyID;
    const choice = (c, i) =>
      round === 1 && size === 3
        ? "skip"
        : round === 1 && size === 6
          ? team[(i + 1) % size].profile.id
          : c.profile.id === target
            ? "skip"
            : target;
    host.send("vote", { seq, id: host.profile.id });
    host.send("vote", { seq: seq - 1, id: "skip" });
    await ready();
    assert(!host.room.players.some((p) => p.voted));
    for (let i = 0; i < size; i++) {
      const c = team[i];
      c.send("vote", { seq, id: choice(c, i) });
      c.send("vote", { seq, id: "skip" });
      if (!i) {
        await wait(() => host.room.players.some((p) => p.voted));
        assert(!("votes" in host.room));
        assert(host.room.players.every((p) => !("vote" in p)));
      }
    }
    await all("reveal");
    if (size === 12) {
      const last = team[11];
      last.ws.close();
      await wait(() => !host.room.players[11].online);
      team[11] = await client(last.token, code);
      await all("reveal");
      assert.equal(team[11].room.since, host.room.since);
      console.log("Mid-showdown resume OK");
    }
    assert(
      team.every(
        (c) =>
          !("impostor" in c.room) &&
          !("caught" in c.room) &&
          !("winner" in c.room),
      ),
    );
    assert.equal(host.room.votes.length, size);
    team.forEach((c, i) =>
      assert.equal(
        host.room.votes.find((v) => v.from === c.profile.id).to,
        choice(c, i),
      ),
    );
    if (round === 1 && size !== 12) {
      await all("verdict");
      assert.equal(host.room.reason, size === 3 ? "skip" : "tie");
      assert(!host.room.players.some((p) => p.out));
      console.log(size, "skip / tie OK");
    } else {
      await all("verdict");
      assert.equal(host.room.caught, size !== 3);
      assert(team.every((c) => !("winner" in c.room)));
      await all("victory");
      host.send("again");
      host.send("lobby");
      await ready();
      assert.equal(host.room.phase, "victory");
      await all("end");
      check();
      assert.equal(host.room.winner, size === 3 ? "Impostor" : "Zivilisten");
      assert(
        team.every(
          (c) =>
            c.profile.chests.length === 4 + c.room.prizes.length &&
            c.room.solution === word,
        ),
      );
      console.log(size, "winner", host.room.winner);
      if (size === 3) {
        host.send("again");
        await all("role");
        assert.notEqual(team.find((c) => c.room.word).room.word, word);
        console.log("rematch + no repeat OK");
      } else {
        host.send("lobby");
        await all("lobby");
        assert(team.every((c) => !c.room.word));
      }
    }
  }
}
try {
  await start();
  await Promise.all([3, 6, 12].map(match));
} finally {
  await stop();
  rmSync(dir, { recursive: true, force: true });
}
