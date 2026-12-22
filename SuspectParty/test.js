import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { once } from "node:events";
import WebSocket from "ws";
const data = mkdtempSync(join(tmpdir(), "party-"));
const proc = spawn(process.execPath, ["server.js"], {
  env: {
    ...process.env,
    PARTY_SUPABASE_URL: "",
    PARTY_SUPABASE_SECRET: "",
    HOST: "127.0.0.1",
    PORT: "34371",
    DATA_DIR: data,
  },
  stdio: ["ignore", "pipe", "inherit"],
});
const wait = async (f) => {
  for (let i = 0; i < 5000; i++) {
    if (f()) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw Error("Timeout " + f);
};
async function client(token, resume) {
  const s = new WebSocket("ws://127.0.0.1:34371");
  s.do = (type, props) => s.send(JSON.stringify({ type, ...props }));
  s.on("message", (raw) => Object.assign(s, JSON.parse(raw)));
  await once(s, "open");
  s.do("hello", { token, resume });
  await wait(() => s.profile);
  return s;
}
try {
  await once(proc.stdout, "data");
  const team = await Promise.all([client(), client(), client()]);
  const host = team[0];
  host.do("create", { public: true });
  await wait(() => host.room);
  const code = host.room.code;
  for (const s of team.slice(1)) s.do("join", { code });
  await wait(() => host.room.players.length === 3);
  for (const mode of [0, 1, 2, 3, 4, 5, 6, 8, 7]) {
    host.do("config", { mode, map: mode % 3, duration: mode === 8 ? 15 : 30 });
    await wait(() => team.every((s) => s.room?.mode === mode));
    for (const s of team) s.do("ready");
    await wait(() => host.room.players.every((p) => p.ready));
    host.do("start");
    await wait(() => team.every((s) => s.room.phase !== "lobby"));
    if (mode === 8) {
      const played = new Set();
      for (let i = 1; i <= 3; i++) {
        await wait(() =>
          team.every(
            (s) =>
              s.room.round === i &&
              ["write", "play", "quiz"].includes(s.room.phase),
          ),
        );
        const g = host.room.game;
        played.add(g);
        if (g === 9) {
          const { series } = await import("./anime.js");
          const guesses = series.filter(
            (c) => c.clues[0][0] === host.room.hints[0],
          );
          if (guesses.length === 1)
            team.forEach((s) => s.do("quiz", { text: guesses[0].names[0] }));
        } else if (g < 5) {
          for (const s of team) s.do("answer", { text: "4" });
          await wait(() => team.every((s) => s.room.phase === "vote"));
          team.forEach((s, j) =>
            s.do("vote", { id: team[(j + 1) % 3].profile.id }),
          );
        } else if (g === 5) for (const s of team) s.do("move", { x: 1, z: 0 });
        await wait(() => host.room.phase === "result");
        console.log("Roulette", i, g);
      }
      await wait(() => host.room.phase === "podium");
      assert.equal(played.size, 3);
      await wait(() => team.every((s) => s.room.phase === "lobby"));
      continue;
    }
    for (const s of team) {
      assert.equal(s.room.spies, null);
      assert.equal(s.room.question, null);
    }
    if (mode === 5 || mode === 6) {
      if (mode === 5) {
        team[0].do("move", { x: 1, z: 1 });
        team[1].do("move", { x: -1, z: -1 });
      } else {
        const hunter = team.find((s) => s.room.prompt.startsWith("Jäger"));
        await wait(() => hunter.poses.length === 1);
        hunter.do("move", { x: 1, z: 0 });
        const x = hunter.poses[0][1];
        await new Promise((r) => setTimeout(r, 300));
        assert.equal(hunter.poses[0][1], x);
        hunter.do("move", { x: 0, z: 0 });
      }
      await wait(() => host.room.phase === "result");
      assert.equal(host.profile.stats[mode].games, 1);
      console.log("OK", mode);
      await wait(() => team.every((s) => s.room.phase === "lobby"));
      continue;
    }
    if (mode === 7) {
      const spy = team.find((s) => s.room.prompt.startsWith("Verräter"));
      const crew = team.find((s) => s !== spy);
      crew.do("kill");
      crew.do("jam");
      crew.do("use");
      await new Promise((r) => setTimeout(r, 200));
      assert(!host.room.jam && !host.room.tasks.length);
      spy.do("jump");
      await wait(() => host.poses.some((p) => p[3] > 0));
      break;
    }
    host.do("answer", { text: "7" });
    await wait(() => host.room.submitted);
    assert(team[1].room.players.every((p) => !p.answer));
    for (const s of team.slice(1)) s.do("answer", { text: "4" });
    await wait(() => team.every((s) => s.room.phase === "vote"));
    const target =
      mode === 0
        ? team.find((s) => s.room.prompt.startsWith("Du bluffst"))
        : host;
    for (const s of team)
      s.do("vote", {
        id: (s === target ? team.find((t) => t !== s) : target).profile.id,
      });
    if (mode === 0) {
      await wait(() => target.room.phase === "guess");
      target.do("guess", { text: team.find((s) => s !== target).room.prompt });
    }
    await wait(() => team.every((s) => s.room.phase === "result"));
    assert.equal(host.profile.stats[mode].games, 1);
    if (mode === 0) assert.deepEqual(host.room.winners, [target.profile.id]);
    console.log("OK", mode);
    await wait(() => team.every((s) => s.room.phase === "lobby"));
  }
  host.close();
  await once(host, "close");
  await wait(() => team[1].room.host !== host.profile.id);
  const back = await client(host.token, code);
  await wait(() => back.room?.phase === "play");
  assert.equal(back.profile.id, host.profile.id);
  console.log("OK host migration, reconnect, role checks");
  const extra = await Promise.all(Array.from({ length: 9 }, () => client()));
  extra.forEach((s) => s.do("join", { code }));
  await wait(() => back.room.players.length === 12);
  let frames = 0;
  back.on("message", (raw) => {
    if (JSON.parse(raw).poses) frames++;
  });
  await new Promise((r) => setTimeout(r, 3000));
  console.log("12 clients, frames/s", frames / 3);
  assert(frames >= 30);
} finally {
  proc.kill();
  await once(proc, "exit");
  rmSync(data, { recursive: true, force: true });
}
