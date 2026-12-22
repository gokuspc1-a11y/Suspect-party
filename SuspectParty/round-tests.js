import assert from "node:assert/strict";
import { once } from "node:events";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import WebSocket from "ws";
import { statements } from "./deck.js";
const facts = statements.map((c) => c.data[0][0]),
  lies = statements.map((c) => c.data[1][0]);

const data = mkdtempSync(join(tmpdir(), "party-rounds-"));
const proc = spawn(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    PARTY_SUPABASE_URL: "",
    PARTY_SUPABASE_SECRET: "",
    HOST: "127.0.0.1",
    PORT: "34375",
    DATA_DIR: data,
  },
  stdio: ["ignore", "pipe", "inherit"],
});
async function wait(check) {
  for (let tries = 0; tries < 500; tries++) {
    if (check()) return;
    await delay(25);
  }
  throw Error("Zeitüberschreitung bei " + check);
}
async function connect() {
  const ws = new WebSocket("ws://127.0.0.1:34375");
  const player = {
    send: (type, props) => ws.send(JSON.stringify({ type, ...props })),
  };
  ws.on("message", (raw) => Object.assign(player, JSON.parse(raw)));
  await once(ws, "open");
  player.send("hello");
  await wait(() => player.profile);
  player.id = player.profile.id;
  return player;
}
async function create(mode, size = 3, map = 0) {
  const team = await Promise.all(Array.from({ length: size }, connect));
  const [host, ...others] = team;
  host.send("create", { mode });
  await wait(() => host.room);
  // Spawn positions follow join order, independent of OS socket scheduling.
  for (const [i, p] of others.entries()) {
    p.send("join", { code: host.room.code });
    await wait(() => host.room.players.length === i + 2);
  }
  await wait(() => host.room.players.length === size);
  host.send("config", { mode, map, duration: 30, spies: mode === 3 ? 2 : 1 });
  await wait(() => team.every((p) => p.room?.duration === 30));
  team.forEach((p) => p.send("ready"));
  await wait(() => host.room.players.every((p) => p.ready));
  host.send("start");
  await wait(() => team.every((p) => p.room.phase !== "lobby"));
  return team;
}
async function conversation(mode, scenario) {
  const team = await create(mode, mode === 3 ? 6 : 3);
  const { room } = team[0];
  const hints = team.map((p) => p.room.prompt);
  const spies = team.filter((p) =>
    mode === 0
      ? p.room.prompt.includes("bluffst")
      : mode === 4
        ? lies.includes(p.room.prompt)
        : hints.filter((h) => h === p.room.prompt).length ===
          (mode === 3 ? 2 : 1),
  );
  assert.equal(spies.length, mode === 3 ? 2 : 1);
  if (mode === 4)
    assert(hints.every((h) => facts.includes(h) || lies.includes(h)));
  assert(
    team.every((p) => !p.room.spies && !p.room.question && !p.room.summary),
  );
  const spectator = await connect();
  spectator.send("join", { code: room.code });
  await wait(() => spectator.room);
  assert.equal(spectator.room.prompt, "Zuschauer");
  spectator.send("answer", { text: "1" });
  const spy = spies[0];
  if (mode === 2) {
    spy.send("answer", { text: "99" });
    await wait(() => spy.error);
    assert.equal(spy.room.submitted, false);
  }
  spy.send("answer", { text: "3" });
  spy.send("answer", { text: "7" });
  await wait(() => spy.room.submitted);
  const crew = team.filter((p) => !spies.includes(p));
  assert(crew.every((p) => p.room.players.every((q) => q.answer === null)));
  for (const p of team) if (p !== spy) p.send("answer", { text: "6" });
  await wait(() => team.every((p) => p.room.phase === "vote"));
  assert.equal(spy.room.players.find((q) => q.id === spy.id).answer, "3");
  if (mode === 1 || mode === 2)
    assert.equal(spy.room.question, crew[0].room.prompt);
  spectator.send("vote", { id: spy.id });
  spy.send("vote", { id: spy.id });
  for (const [i, p] of team.entries()) {
    const target =
      scenario === "tie"
        ? team[(i + 1) % team.length]
        : p === spy
          ? crew[0]
          : spy;
    p.send("vote", { id: target.id });
    p.send("vote", { id: crew[0].id });
  }
  if (mode === 0 && scenario !== "tie") {
    await wait(() => spy.room.phase === "guess");
    crew[0].send("guess", { text: crew[0].room.prompt });
    await delay(120);
    assert.equal(spy.room.phase, "guess");
    spy.send("guess", { text: "falscher Versuch" });
  }
  await wait(() => team.every((p) => p.room.phase === "result"));
  const expected = scenario === "tie" ? spies : crew;
  assert.deepEqual(
    spy.room.winners.slice().sort(),
    expected.map((p) => p.id).sort(),
  );
  for (const p of team)
    assert.equal(p.profile.xp, expected.includes(p) ? 35 : 15);
  assert.equal(spectator.profile.xp, 0);
  console.log("OK", mode, scenario);
}
const position = (p) => p.poses.find((q) => q[0] === p.id);
async function walk(p, x, z, tolerance = 0.44) {
  const start = Date.now();
  while (Date.now() - start < 5500) {
    const [, px, pz] = position(p);
    const dx = x - px,
      dz = z - pz;
    if (Math.hypot(dx, dz) < tolerance) {
      p.send("move", { x: 0, z: 0 });
      await delay(100);
      return;
    }
    p.send("move", {
      x: Math.abs(dx) < 0.24 ? 0 : dx,
      z: Math.abs(dz) < 0.24 ? 0 : dz,
    });
    await delay(76);
  }
  throw Error("Route " + position(p) + " -> " + [x, z]);
}
async function specialPad(map) {
  const team = await create(7, 3, map);
  const p = team[1];
  await wait(() => p.poses && p.t > 0 && p.t < 1);
  await walk(p, 3.55, 0.4, 0.36);
  p.send("move", { x: 1, z: 0 });
  const trigger = () => {
    const [, x, z, y] = position(p);
    if ([0, 6, 8].includes(map)) return y > 0.55;
    if ([1, 5, 7].includes(map)) return z < -0.65;
    if ([2, 3].includes(map)) return x < 3.1;
    return x > 10;
  };
  await wait(trigger);
  p.send("move", { x: 0, z: 0 });
  if (map === 4) {
    p.send("move", { x: -1, z: 0 });
    await wait(() => position(p)[1] < -5);
    p.send("move", { x: 0, z: 0 });
  }
  console.log("OK special pad", map);
}
async function tasks() {
  const team = await create(7, 3, 2);
  const spy = team.find((p) => p.room.prompt.startsWith("Verräter"));
  const crew = team.find((p) => p !== spy);
  crew.send("cam");
  await wait(() => crew.room.camera);
  assert(!spy.room.camera);
  await wait(() => spy.room.cool === 0);
  spy.send("jam");
  await wait(() => crew.room.jam);
  const sign = position(crew)[2] < 0 ? -1 : 1;
  await walk(crew, position(crew)[1], sign * 5.6);
  for (const [x, z] of [
    [6, sign * 5.6],
    [-6, sign * 5.6],
    [-6, -sign * 5.6],
    [6, -sign * 5.6],
  ]) {
    if (position(crew)[2] * z < 0) await walk(crew, -6.5, position(crew)[2]);
    await walk(crew, x, z, 0.85);
    if (crew.room.jam) {
      crew.send("use");
      await wait(() => !crew.room.jam);
      assert.equal(crew.room.tasks.length, 0);
    }
    crew.send("use");
    await delay(180);
  }
  await wait(() => crew.room.phase === "result");
  assert(
    crew.room.winners.includes(crew.id) && !crew.room.winners.includes(spy.id),
  );
  console.log("OK camera, sabotage, repair, four stations");
}
async function hunt() {
  const team = await create(6, 3, 0);
  const hunter = team.find((p) => p.room.prompt.startsWith("Jäger"));
  await wait(() => hunter.poses.length === 1);
  await wait(() => hunter.room.delay === 0);
  for (const target of team.filter((p) => p !== hunter)) {
    const [, x, z] = position(target);
    await walk(hunter, x, z, 1.56);
    hunter.send("use");
    await wait(() => hunter.room.players.find((p) => p.id === target.id).dead);
  }
  assert.deepEqual(hunter.room.winners, [hunter.id]);
  console.log("OK catches, hunter victory");
}
async function concealment() {
  const team = await create(6, 3, 2);
  const hunter = team.find((p) => p.room.prompt.startsWith("Jäger"));
  const hider = team.find((p) => p !== hunter);
  await wait(() => hunter.room.delay === 0);
  const [, x, z] = position(hider);
  const side = x < 0 ? -1 : 1,
    depth = z < 0 ? -1 : 1;
  await walk(hider, side * 2.7, depth * 5, 0.53);
  await wait(() => !hunter.poses.some((p) => p[0] === hider.id));
  await walk(hider, side * 6.35, depth * 5);
  await wait(() => hunter.poses.some((p) => p[0] === hider.id));
  await walk(hider, side * 6.42, depth * 1.21, 0.57);
  await walk(hider, side * 8, 0, 0.68);
  hider.send("portal");
  await wait(() => position(hider)[1] * side < 0);
  console.log("OK hidden coordinates, reappearance and tunnel");
}
async function arenaRound() {
  const [first, second, third] = await create(5);
  first.send("move", { x: 1, z: -1 });
  second.send("move", { x: -1, z: 1 });
  await wait(
    () =>
      Math.hypot(
        position(first)[1] - position(second)[1],
        position(first)[2] - position(second)[2],
      ) < 2,
  );
  first.send("move", { x: 0, z: 0 });
  second.send("move", { x: 0, z: 0 });
  first.send("use");
  await wait(() => first.room.cool > 0);
  await wait(() => position(second)[6] > 0 && position(first)[7] > 0);
  first.send("move", { x: 1, z: 0 });
  second.send("move", { x: -1, z: 1 });
  third.send("move", { x: -1, z: 0 });
  await wait(() => first.room.phase === "result");
  assert(first.room.winners.length <= 1);
  console.log("OK shove, cooldown, ring out");
}
try {
  await once(proc.stdout, "data");
  const runs = await Promise.allSettled([
    ...[0, 1, 2, 3, 4].flatMap((mode) =>
      ["caught", "tie"].map((s) => conversation(mode, s)),
    ),

    hunt(),
    tasks(),
    arenaRound(),
    concealment(),
  ]);
  runs.push(
    ...(await Promise.allSettled(
      Array.from({ length: 9 }, (_, i) => specialPad(i)),
    )),
  );
  const failures = runs.filter((result) => result.status === "rejected");
  if (failures.length)
    throw new AggregateError(
      failures.map((f) => f.reason),
      "Rundentests",
    );
} finally {
  proc.kill();
  await once(proc, "exit");
  rmSync(data, { recursive: true, force: true });
}
