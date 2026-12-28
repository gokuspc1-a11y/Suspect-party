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
      "const epoch=Date.now(),now=Date.now;Date.now=()=>epoch+13*(now()-epoch);await import('./server.js')",
    ],
    {
      env: {
        ...process.env,
        PARTY_SUPABASE_URL: "",
        PARTY_SUPABASE_SECRET: "",
        HOST: "127.0.0.1",
        PORT: "34753",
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
  const ws = new WebSocket("ws://127.0.0.1:34753");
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
  const team = [a, b, c];
  const db = JSON.parse(
    (await import("node:fs")).readFileSync("questions.json"),
  );
  const pairs = Object.values(db).flat();
  assert.equal(pairs.length, 400);
  assert.equal(new Set(pairs.flat()).size, 800);
  assert.equal(
    (await fetch("http://127.0.0.1:34753/questions.json")).status,
    404,
  );
  for (const x of team)
    x.send("edit", { gear: { 10: 315, 11: 319, 3: 286 }, outfit: "Abend" });
  await wait(() => team.every((x) => x.profile.gear[10] === 315));
  assert(!b.profile.gear[3]);
  a.send("create");
  await wait(() => a.room);
  const code = a.room.code;
  for (const x of [b, c]) x.send("join", { code });
  await wait(() => a.room.players.length === 3);
  a.send("setup", {
    mode: "double",
    lastWords: true,
    first: "Dein Lieblingsort?",
    second: "Wo bist du selten?",
  });
  await wait(() => c.room.mode === "double");
  b.send("setup", { mode: "classic" });
  a.send("prop", { kind: "use" });
  await wait(() => b.room.players[0].action?.kind === "use");
  for (const x of team) x.send("ready");
  await wait(() => a.room.players.every((p) => p.ready));
  a.send("start");
  await wait(() => team.every((x) => x.room.phase === "answer"));
  const seq = a.room.seq;
  assert.equal(new Set(team.map((x) => x.room.question)).size, 2);
  for (const x of team) {
    assert.equal(x.room.role, null);
    assert(!x.room.word && !x.room.solution && !x.room.publicQuestion);
    assert(
      !JSON.stringify(x.room).includes(
        team.find((y) => x.room.question !== y.room.question).room.question,
      ),
    );
  }
  b.send("answer", { seq, text: "Palermo" });
  await wait(() => b.room.submitted);
  assert(!JSON.stringify(a.room).includes("Palermo"));
  b.send("answer", { seq, text: "Trick" });
  b.ws.close();
  await wait(() => !a.room.players[1].online);
  const back = await client(b.token);
  await wait(() => back.room?.submitted);
  team[1] = back;
  assert.equal(back.profile.outfits[0].gear[11], 319);
  for (const x of [a, c]) x.send("answer", { seq, text: "Berlin" });
  await wait(() => team.every((x) => x.room.phase === "discuss"));
  assert(a.room.clues.some((c) => c.text === "Palermo"));
  const spy = team.find((x) => x.room.role === "Impostor");
  assert(spy.room.publicQuestion);
  await wait(() => a.room.phase === "vote");
  for (const x of team)
    x.send("vote", {
      seq: a.room.seq,
      id: x === spy ? "skip" : spy.profile.id,
    });
  await wait(() => a.room.phase === "last");
  assert(a.room.performer && a.room.performer !== spy.profile.id);
  spy.send("farewell", { seq: a.room.seq, text: "Bis bald" });
  await wait(() => a.room.farewell === "Bis bald");
  await wait(() => a.room.phase === "end");
  assert.equal(a.room.winner, "Zivilisten");
  assert.equal(a.room.history.length, 1);
  a.send("lobby");
  await wait(() => a.room.phase === "lobby");
  a.send("setup", {
    mode: "double",
    topic: "Essen",
    known: true,
    chaos: true,
    showTools: false,
  });
  for (const x of team) x.send("ready");
  await wait(() => a.room.players.every((p) => p.ready));
  a.send("start");
  await wait(() => team.every((x) => x.room.phase === "answer"));
  assert.equal(team.filter((x) => x.room.role === "Impostor").length, 1);
  const first = a.room.question;
  await wait(() => a.room.phase === "vote");
  assert(a.room.clues.every((c) => !c.text));
  team.forEach((x, i) =>
    x.send("vote", { seq: a.room.seq, id: team[(i + 1) % 3].profile.id }),
  );
  await wait(() => a.room.phase === "answer" && a.room.round === 2);
  assert.notEqual(a.room.question, first);
  assert.equal(a.room.history[0].reason, "tie");
  console.log(
    "400 pairs, secrecy, host, reconnect, timeout, prop, sealed answer, last words, victory, tie and fresh round OK",
  );
} finally {
  await stop();
  rmSync(dir, { recursive: true, force: true });
}
