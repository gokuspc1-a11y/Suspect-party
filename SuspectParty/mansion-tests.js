import {
  editPlan,
  queueJump,
  step,
  spawn,
  seats,
  furniture,
} from "./motion.js";
import assert from "node:assert/strict";
import { spawn as launch } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import WebSocket from "ws";
import { setTimeout as delay } from "node:timers/promises";
// Same movement envelope on fast and slow displays, including early releases.
for (const fps of [30, 60, 144]) {
  const dt = 1 / fps;
  const p = spawn([]);
  step(p, 1, 1, true, dt);
  assert(Math.hypot(p.vx, p.vz) < 7);
  for (let i = 1; i < fps; i++) step(p, 1, 1, true, dt);
  assert(Math.abs(Math.hypot(p.vx, p.vz) - 7) < 0.001);
  const x = p.x;
  for (let i = 0; i < fps / 5; i++) step(p, 0, 0, false, dt);
  assert.equal(p.vx, 0);
  assert(p.x - x < 0.3);
  for (const held of [true, false]) {
    const b = spawn([]);
    queueJump(b);
    let peak = 0,
      buffered = false,
      jumps = 0;
    for (let i = 0; i < fps * 2; i++) {
      const previous = b.vy;
      step(b, 0, 0, false, dt, held);
      if (previous <= 0 && b.vy > 0) jumps++;
      peak = Math.max(peak, b.y);
      if (!buffered && b.vy < 0 && b.y > 0 && b.y < 0.46) {
        queueJump(b);
        buffered = true;
      }
    }
    assert.equal(jumps, 2);
    assert.equal(b.y, 0);
    assert(Math.abs(peak - (held ? 1.455 : 0.744)) < 0.025);
  }
}
console.log(
  "30/60/144 Hz acceleration, braking, diagonal speed, jump heights and buffer OK",
);
const team = [];
for (let i = 0; i < 12; i++) {
  const pos = spawn(team);
  assert(team.every((q) => Math.hypot(pos.x - q.pos.x, pos.z - q.pos.z) > 1.6));
  team.push({ pos });
}
for (let i = 0; i < 650; i++)
  for (const { pos } of team) {
    const a = pos.a + Math.sin(i * 0.05) * 0.19;
    step(pos, Math.sin(a), Math.cos(a), true, 0.035);
    assert(Math.max(Math.abs(pos.x), Math.abs(pos.z)) <= 12.4);
    for (const [x, z, w, d] of furniture)
      assert(
        Math.abs(pos.x - x) >= w + 0.75 || Math.abs(pos.z - z) >= d + 0.75,
      );
  }
const plan = (...ids) => editPlan(ids.map((to) => ({ to })));
for (let n = 3; n <= 12; n++) {
  let q = plan(...Array(n).fill("a"));
  assert.deepEqual(q.focus, ["a"]);
  assert(q.total >= 7000 && q.total <= 12000);
  assert(plan(...Array(n).fill("skip")).skip);
}
assert.deepEqual(plan("a", "b", "a", "b", "a", "c").focus, [
  "a",
  "b",
  "a",
  "b",
  "a",
]);
assert(plan("a", "b", "c").tie && plan("a", "a", "b", "b").tie);
console.log("12 spawns, bounds, 7800 collision steps and reveal paths OK");
const data = mkdtempSync(join(tmpdir(), "mansion-"));
const proc = launch(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    PORT: "35240",
    HOST: "127.0.0.1",
    PARTY_SUPABASE_URL: "",
    PARTY_SUPABASE_SECRET: "",
    DATA_DIR: data,
  },
  stdio: ["ignore", "pipe", "inherit"],
});
const wait = async (f) => {
  for (let i = 0; i < 300; i++) {
    if (f()) return;
    await delay(20);
  }
  throw Error("Timeout " + f);
};
async function client(token, resume) {
  const w = new WebSocket("ws://127.0.0.1:35240");
  const c = { w, send: (type, o) => w.send(JSON.stringify({ type, ...o })) };
  w.on("message", (d) => Object.assign(c, JSON.parse(d)));
  await once(w, "open");
  c.send("hello", { token, resume });
  await wait(() => c.profile);
  return c;
}
try {
  await once(proc.stdout, "data");
  const a = await client(),
    b = await client();
  a.send("create");
  await wait(() => a.room);
  const code = a.room.code;
  b.send("join", { code });
  await wait(() => b.moves?.length === 2);
  a.send("edit", {
    gear: { 0: 241, 1: 255, 2: 250, 5: 256, 6: 252, 8: 84, 10: 261 },
    look: [4],
  });
  await wait(
    () => b.room.players.find((q) => q.id === a.profile.id)?.gear[0] === 241,
  );
  const model = b.room.players.find((q) => q.id === a.profile.id);
  assert.deepEqual(model.gear, { 0: 241, 1: 255, 2: 250, 5: 256, 6: 252 });
  assert.equal(model.look[0], 4);
  const pos = () => b.moves.find((m) => m[0] === a.profile.id);
  a.send("walk", { x: 40, z: -400 });
  await delay(160);
  assert.equal(pos()[1], 0);
  a.send("walk", { x: -1, z: 0, fast: true, jump: true });
  await wait(() => pos()[4] > 0.18);
  async function drive(x, z, until) {
    for (let i = 0; i < 90 && !until(); i++) {
      a.send("walk", { x, z, fast: true });
      await delay(60);
    }
    a.send("walk", { x: 0, z: 0 });
    await delay(145);
    assert(until());
  }
  await drive(-0.72, 0, () => pos()[1] < -7.65);
  await drive(0, -1, () => pos()[2] < -1.42);
  a.send("sit");
  await wait(() => pos()[5] >= 0);
  assert.equal(pos()[1], seats[pos()[5]]);
  a.w.close();
  await wait(() => b.room.host === b.profile.id);
  const c = await client(a.token, code);
  await wait(() => c.room);
  assert(c.room.players[0].pos.seat >= 0);
  c.send("sit");
  await wait(() => pos()[5] === -1);
  b.send("say", { text: "Hallo" });
  await wait(() => c.room.chat.length);
  console.log("Input validation, jump, remote walk, sofa, reconnect, chat OK");
} finally {
  proc.kill();
  await once(proc, "exit");
  rmSync(data, { recursive: true, force: true });
}
