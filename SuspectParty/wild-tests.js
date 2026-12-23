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
      "const epoch=Date.now(),now=Date.now;Date.now=()=>epoch+8*(now()-epoch);await import('./server.js')",
    ],
    {
      env: {
        ...process.env,
        PARTY_SUPABASE_URL: "",
        PARTY_SUPABASE_SECRET: "",
        HOST: "127.0.0.1",
        PORT: "34749",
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
  const ws = new WebSocket("ws://127.0.0.1:34749");
  const c = { ws, send: (type, o) => ws.send(JSON.stringify({ type, ...o })) };
  ws.on("message", (raw) => Object.assign(c, JSON.parse(raw)));
  await once(ws, "open");
  c.send("hello", { token, resume });
  await wait(() => c.profile);
  return c;
}

try {
  await start();
  const [a, b, c] = await Promise.all([client(), client(), client()]);
  const script = await (await fetch("http://127.0.0.1:34749/party.js")).text();
  assert(!script.includes("Mondhase"));
  assert.deepEqual(
    a.profile.owned.map((i) => i.id),
    a.profile.inventory,
  );
  assert(!a.profile.inventory.includes(286));
  for (const it of a.profile.owned)
    assert((await fetch("http://127.0.0.1:34749" + it.image)).ok);
  for (let i = 0; i < 5; i++) {
    a.send("edit", {
      outfit: "Set" + i,
      gear: { 3: 264, 7: 277, 8: 280, 9: 283 },
    });
    await wait(() => a.profile.outfits.length === i + 1);
  }
  a.send("edit", { outfit: "Extra" });
  await wait(() => a.error);
  assert.equal(a.profile.outfits.length, 5);
  a.send("edit", { replace: "Set2", outfit: "Wuff" });
  await wait(() => a.profile.outfits.some((o) => o.name === "Wuff"));
  a.send("edit", { removeSet: "Set3" });
  await wait(() => a.profile.outfits.length === 4);
  a.send("create");
  await wait(() => a.room);
  const code = a.room.code;
  for (const x of [b, c]) x.send("join", { code });
  await wait(() => a.room.players.length === 3);
  a.send("category", { value: "Anime · Figuren" });
  a.send("gesture", { id: 287 });
  a.send("gesture", { id: 277 });
  await wait(() => b.room.players[0].gesture?.id === 277);
  assert.equal(b.room.models[264], 2);
  for (const x of [a, b, c]) x.send("ready");
  await wait(() => a.room.players.every((p) => p.ready));
  a.send("start");
  await wait(() => a.room.phase === "hint");
  const team = [a, b, c];
  while (a.room.phase === "hint") {
    const { seq, turn } = a.room;
    team
      .find((x) => x.profile.id === turn)
      .send("hint", { text: "Zeichnung", seq });
    await wait(() => a.room.seq !== seq);
  }
  assert.equal(a.room.category, "Anime · Figuren");
  a.send("react", { index: 3 });
  a.send("react", { index: 2 });
  await wait(() => b.room.players[0].reaction);
  assert.equal(b.room.players[0].reaction.icon, "👀");
  await wait(() => a.room.phase === "vote");
  const seq = a.room.seq,
    role = a.room.role,
    word = a.room.word;
  a.send("vote", { seq, id: b.profile.id });
  await wait(() => b.room.players[0].voted);
  a.ws.close();
  await wait(() => !b.room.players[0].online);
  const back = await client(a.token);
  await wait(() => back.room);
  assert.equal(back.room.code, code);
  assert.equal(back.room.role, role);
  assert.equal(back.room.word, word);
  assert.equal(back.room.players.length, 3);
  assert(back.room.players[0].voted);
  assert.equal(back.room.players[0].gear[3], 264);
  back.send("vote", { seq, id: c.profile.id });
  b.send("vote", { seq, id: "skip" });
  c.send("vote", { seq, id: b.profile.id });
  await wait(() => back.room.phase === "reveal");
  assert.equal(back.room.votes[0].to, b.profile.id);
  assert(!back.room.solution);
  await wait(() => back.room.phase === "end");
  assert(back.room.solution);
  assert(back.room.gained > 0);
  const xp = back.profile.xp;
  back.ws.close();
  await wait(() => !b.room.players[0].online);
  const restored = await client(a.token);
  await wait(() => restored.room);
  assert.equal(restored.profile.xp, xp);
  assert.equal(restored.profile.stats[0].games, 1);
  console.log(
    "Owned previews, 5 sets, Anime, gesture, reaction cooldown, reconnect, single vote and settlement OK",
  );
} finally {
  await stop();
  rmSync(dir, { recursive: true, force: true });
}
