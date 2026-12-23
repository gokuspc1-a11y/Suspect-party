import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import WebSocket from "ws";

const dir = mkdtempSync(join(tmpdir(), "sp2-"));
let server;
async function start() {
  server = spawn(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      "const epoch=Date.now(),now=Date.now;Date.now=()=>epoch+18*(now()-epoch);await import('./server.js')",
    ],
    {
      env: {
        ...process.env,
        PARTY_SUPABASE_URL: "",
        PARTY_SUPABASE_SECRET: "",
        HOST: "127.0.0.1",
        PORT: "34747",
        DATA_DIR: dir,
      },
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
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
  const ws = new WebSocket("ws://127.0.0.1:34747");
  const c = { ws, send: (type, o) => ws.send(JSON.stringify({ type, ...o })) };
  ws.on("message", (raw) => Object.assign(c, JSON.parse(raw)));
  await once(ws, "open");
  c.send("hello", { token, resume });
  await wait(() => c.profile);
  return c;
}

// Only the child process clock is accelerated. Gameplay uses production actions.
try {
  await start();
  const team = await Promise.all(Array.from({ length: 5 }, () => client()));
  const [a, b] = team;
  a.send("create");
  await wait(() => a.room);
  for (const t of team.slice(1)) t.send("join", { code: a.room.code });
  await wait(() => a.room.players.length === 5);
  a.send("transfer", { id: b.profile.id });
  await wait(() => a.room.host === b.profile.id);
  team.forEach((c) => c.send("ready"));
  await wait(() => b.room.players.every((p) => p.ready));
  a.send("start");
  await delay(60);
  assert.equal(b.room.phase, "lobby");
  b.send("start");
  const all = (phase) => wait(() => team.every((c) => c.room.phase === phase));
  await all("role");
  const spy = team.find((c) => c.room.role === "Impostor"),
    crew = team.filter((c) => c !== spy);
  const first = crew[0],
    afk = crew[1];
  for (let j = 1; j <= 2; j++) {
    await all("hint");
    while (b.room.phase === "hint") {
      const { turn, seq } = b.room;
      const c = team.find((c) => c.profile.id === turn);
      if (c !== afk) c.send("hint", { seq, text: "Hinweis" });
      await wait(() => team.every((c) => c.room.seq !== seq));
    }
    await all("discuss");
    assert(b.room.until - b.room.since === 30000);
    if (j === 2) {
      assert(b.room.players.find((q) => q.id === first.profile.id).out);
      assert(b.room.players.find((q) => q.id === afk.profile.id).out);
      assert.equal(b.room.clues.length, 4);
      first.send("chat", { text: "Ausgeschieden" });
      await delay(60);
      assert(!b.room.chat.length);
    }
    await all("vote");
    const target = j === 1 ? first : spy;
    for (const c of team)
      c.send("vote", {
        seq: b.room.seq,
        id: c === target ? "skip" : target.profile.id,
      });
    await all("reveal");
    assert.equal(b.room.votes.length, j === 1 ? 5 : 3);
    if (j === 1) {
      await all("verdict");
      assert.equal(b.room.removed, first.profile.id);
    } else {
      // Leaving as an eliminated spectator must not replace the voted player.
      first.send("leave");
      await wait(() => first.left);
      assert.equal(spy.room.phase, "reveal");
    }
  }
  await wait(() => team.every((c) => c === first || c.room.phase === "end"));
  assert.equal(spy.room.removed, spy.profile.id);
  assert.equal(spy.room.winner, "Zivilisten");
  console.log(
    "Host control, civilian elimination, inactive player and voting permissions OK",
  );
} finally {
  await stop();
  rmSync(dir, { recursive: true, force: true });
}
