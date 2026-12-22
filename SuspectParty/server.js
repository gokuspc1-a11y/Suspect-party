import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { randomBytes, randomInt } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdirSync } from "node:fs";
import { WebSocketServer } from "ws";
import {
  modes,
  maps,
  cosmetics,
  defaultLook,
  obstacles,
  bushes,
  portals,
  stations,
  floats,
  arena,
  pads,
} from "./shared.js";
import { scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { prepareDeck, roundContent, clues, totals } from "./deck.js";
import { normalize } from "./anime.js";
import {
  classic,
  games,
  earned,
  defaults,
  steps,
  lobbySpots,
} from "./party.js";
import { rules, unpack, equip, schedule, winners } from "./rules.js";
const dir = process.env.DATA_DIR || "data";
mkdirSync(dir, { recursive: true });
import { connectCloud } from "./cloud.js";
const useCloud = !!(
  process.env.PARTY_SUPABASE_URL || process.env.PARTY_SUPABASE_SECRET
);
const db = new DatabaseSync(useCloud ? ":memory:" : dir + "/party.db");
db.exec(
  "CREATE TABLE IF NOT EXISTS profiles(token TEXT PRIMARY KEY,id TEXT UNIQUE,body TEXT)",
);
function save(p) {
  db.prepare("INSERT OR REPLACE INTO profiles VALUES(?,?,?)").run(
    p.token,
    p.id,
    JSON.stringify(p),
  );
  cloud?.save(p);
}
const online = new Map(),
  rooms = new Map();
const lookup = (id) =>
  online.get(id)?.profile ||
  JSON.parse(
    db.prepare("SELECT body FROM profiles WHERE id=?").get(id)?.body || "null",
  );

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
const files = new Map();
for (const path of [
  "index.html",
  "ui.js",
  "voice.js",
  "party.js",
  "locale.js",
  "expansion.js",
  "world.js",
  "update.css",
  "shared.js",
  "style.css",
  "lilita-one.woff2",
  "nunito.woff2",
  "three.module.min.js",
  "three.core.min.js",
  "RoundedBoxGeometry.js",
  "BufferGeometryUtils.js",
]) {
  const prefix = path.startsWith("three.")
    ? "node_modules/three/build/"
    : path === "RoundedBoxGeometry.js"
      ? "node_modules/three/examples/jsm/geometries/"
      : path === "BufferGeometryUtils.js"
        ? "node_modules/three/examples/jsm/utils/"
        : "";
  files.set("/" + path, readFileSync(prefix + path));
}
for (let i = 0; i < 9; i++) {
  const path = "map" + i + ".jpg";
  try {
    files.set("/" + path, readFileSync(path));
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
}
const server = createServer((req, res) => {
  let path = req.url.split("?")[0];
  if (path === "/") path = "/index.html";
  if (!files.has(path)) return res.writeHead(404).end();
  res.writeHead(200, {
    "Content-Type": path.endsWith(".jpg")
      ? "image/jpeg"
      : path.endsWith(".js")
        ? "text/javascript"
        : path.endsWith(".woff2")
          ? "font/woff2"
          : path.endsWith(".css")
            ? "text/css"
            : "text/html",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(files.get(path));
});
const sockets = new WebSocketServer({
  server,
  maxPayload: 1024 * 1024,
  verifyClient: (info) =>
    !info.origin ||
    (/^https?:\/\//.test(info.origin) &&
      info.origin.split("/")[2] === info.req.headers.host),
});
const send = (s, data) => {
  if (s?.readyState === 1 && s.bufferedAmount < 200000)
    s.send(JSON.stringify(data));
};
const error = (s, msg) => send(s, { error: msg });
const clean = (v, n) =>
  typeof v === "string"
    ? v
        .replace(/[<>\u0000-\u001f]/g, "")
        .trim()
        .slice(0, n)
    : "";
db.exec(`CREATE TABLE IF NOT EXISTS accounts (login TEXT PRIMARY KEY COLLATE NOCASE, player TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, digest BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS reports (reporter TEXT, subject TEXT, message TEXT, created TEXT DEFAULT CURRENT_TIMESTAMP);`);
const cloud = await connectCloud(db);
if (cloud)
  process.once("SIGTERM", async () => {
    server.close();
    for (const s of sockets.clients) s.terminate();
    try {
      await cloud.flush();
      process.exit(0);
    } catch (e) {
      console.error(e.message);
      process.exit(1);
    }
  });
const derive = promisify(scrypt);
let hashing = 0;
async function authenticate(s, m) {
  const login = clean(m.login, 21),
    pass = m.password;
  if (
    !/^[a-zA-Z0-9_]{3,20}$/.test(login) ||
    typeof pass !== "string" ||
    pass.length < 10 ||
    pass.length > 128
  )
    return error(s, "Name 3–20 Zeichen (A–Z, 0–9, _), Passwort 10–128 Zeichen");
  if (s.room || s.auth || hashing >= 2 || Date.now() < s.authAfter)
    return error(s, "Bitte kurz warten");
  s.auth = true;
  s.authAfter = Date.now() + 1500;
  hashing++;
  try {
    const account = db
      .prepare("SELECT * FROM accounts WHERE login=?")
      .get(login);
    const register = m.type === "register";
    if (register && (account || s.profile.login))
      return error(s, "Name bereits vergeben oder bereits angemeldet");
    const salt = account?.salt || randomBytes(16).toString("hex");
    const digest = await derive(pass, salt, 64, {
      N: 131072,
      r: 8,
      p: 1,
      maxmem: 160 * 1024 * 1024,
    });
    if (s.readyState !== 1 || s.room) return;
    if (register) {
      const a = s.profile;
      const wrote = db
        .prepare("INSERT OR IGNORE INTO accounts VALUES(?,?,?,?)")
        .run(login, a.id, salt, digest);
      if (!wrote.changes) return error(s, "Name bereits vergeben");
      a.login = login;
      a.name = login;
      a.token = randomBytes(32).toString("hex");
      save(a);
    } else {
      if (!account || !timingSafeEqual(account.digest, digest))
        return error(s, "Zugangsdaten ungültig");
      const a = lookup(account.player);
      if (online.has(a.id) && online.get(a.id) !== s)
        return error(s, "Konto ist auf einem anderen Gerät aktiv");
      online.delete(s.profile.id);
      a.token = randomBytes(32).toString("hex");
      save(a);
      s.profile = a;
      online.set(a.id, s);
    }
    send(s, { token: s.profile.token, authenticated: true });
    profile(s);
  } catch (e) {
    console.error(e.message);
    error(s, "Konto konnte nicht geladen werden");
  } finally {
    s.auth = false;
    hashing--;
  }
}
function collection(s, m) {
  const a = s.profile,
    k = m.type;
  if (k === "open") {
    const item = unpack(a, m.index);
    if (item === undefined) return error(s, "Keine ungeöffneten Gegenstände");
    save(a);
    profile(s);
    return send(s, { drop: item });
  }
  if (k === "preset") {
    const name = clean(m.name, 32);
    if (!name || !m.rules) return error(s, "Name fehlt");
    a.presets = a.presets.filter((x) => x.name !== name);
    if (a.presets.length >= 20) return error(s, "Maximal 20 Vorlagen");
    a.presets.push({ name, rules: rules(m.rules) });
  }
  if (
    k === "remove" &&
    ["presets", "custom", "characters", "outfits"].includes(m.list) &&
    Number.isInteger(m.index) &&
    m.index >= 0
  )
    a[m.list].splice(m.index, 1);
  if (k === "custom") {
    if (
      ![0, 1, 2].includes(m.kind) ||
      !Array.isArray(m.values) ||
      a.custom.length >= 300
    )
      return error(s, "Eingabe prüfen");
    const values = m.values
      .map((v) => clean(v, 70))
      .filter(Boolean)
      .slice(0, m.kind === 2 ? 1 : 2);
    if (!values.length || (m.kind === 1 && values.length < 2))
      return error(s, "Beide Fragen ausfüllen");
    if (!a.custom.some((c) => c.type === m.kind && c.values[0] === values[0]))
      a.custom.push({ type: m.kind, values });
  }
  if (k === "character" || k === "importCharacters") {
    const rows =
      k === "character"
        ? [{ names: m.names, hints: m.hints, level: m.level }]
        : m.rows;
    if (!Array.isArray(rows) || !rows.length || rows.length > 1000)
      return error(s, "Ungültiges Paket");
    const parsed = [];
    const existing = new Set(
      a.characters.flatMap((c) => c.names.map(normalize)),
    );
    for (const row of rows) {
      const names = clean(row?.names, 180)
        .split(",")
        .map((x) => x.trim())
        .filter((x) => normalize(x));
      const hints = Array.isArray(row?.hints)
        ? row.hints.map((x) => clean(x, 90)).filter(Boolean)
        : [];
      if (!names.length || new Set(hints).size !== 3 || hints.length !== 3)
        return error(s, "Name und drei verschiedene Hinweise erforderlich");
      if (names.some((n) => existing.has(normalize(n)))) continue;
      names.forEach((n) => existing.add(normalize(n)));
      parsed.push({
        names,
        clues: hints.map((h) => [h, h, h]),
        difficulty: [1, 2, 3].includes(row.level) ? row.level : 1,
      });
    }
    if (a.characters.length + parsed.length > 1000)
      return error(s, "Maximal 1000 Figuren");
    a.characters.push(...parsed);
    if (k === "importCharacters") send(s, { imported: parsed.length });
  }
  if (
    k === "wheel" &&
    Array.isArray(m.wheel) &&
    m.wheel.length === 8 &&
    m.wheel.every(
      (i) =>
        Number.isInteger(i) &&
        i >= 0 &&
        (i < 5 || (i < 15 && a.inventory.includes(200 + i - 5))),
    )
  )
    a.wheel = m.wheel;
  if (k === "title") a.title = earned(a).includes(m.title) ? m.title : "";
  if (k === "edit") {
    if (!a.login) a.name = clean(m.name, 16) || a.name;
    if (
      Array.isArray(m.look) &&
      m.look.length === 13 &&
      m.look.every(
        (v, i) =>
          Number.isInteger(v) &&
          v >= 0 &&
          v < (i ? cosmetics[i - 1].length - 1 : 8),
      ) &&
      a.xp >= [0, 0, 100, 250][m.look[11]]
    )
      a.look = m.look;
    if (m.gear) a.gear = equip(a, m.gear);
    const name = clean(m.outfit, 24);
    if (name) {
      a.outfits = a.outfits.filter((o) => o.name !== name);
      if (a.outfits.length < 12)
        a.outfits.push({ name, look: a.look, gear: a.gear });
    }
  }
  if (s.room && s.room.phase === "lobby") {
    Object.assign(s.player, {
      look: a.look,
      name: a.name,
      gear: a.gear,
      title: a.title,
    });
    state(s.room);
  }
  save(a);
  profile(s);
}
function configure(r, input) {
  const config = rules(input);
  if (config.capacity < r.players.length)
    return error(online.get(r.host), "Zu viele Gäste für dieses Limit");
  r.rules = config;
  Object.assign(r, {
    mode: config.mode,
    map: config.map,
    duration: config.duration,
  });
  for (const q of r.players) {
    q.ready = false;
    q.ballot = null;
  }
  state(r);
}

function profile(s) {
  const { token, ...p } = s.profile;
  send(s, {
    profile: {
      ...p,
      earned: earned(p),
      totals,
      contacts: [...p.friends, ...p.requests].map((id) => ({
        id,
        name: lookup(id)?.name,
        online: online.has(id),
      })),
    },
  });
}
const connected = (r) => r.players.filter((p) => p.s);
const participants = (r) => r.players.filter((p) => !p.watch && !p.gone);
const alive = (r) => participants(r).filter((p) => !p.dead);
const bad = (r, p) => r.spies.includes(p.id);
const dist = (p, [x, z]) => Math.hypot(p.x - x, p.z - z);
const near = (p, list, d = 1.65) => list.findIndex((pos) => dist(p, pos) < d);
const publicPlayer = (p) => ({
  id: p.id,
  name: p.name,
  look: p.look,
  ready: p.ready,
  watch: p.watch,
  online: !!p.s,
  dead: p.dead,
  score: p.score,
  roundWins: p.roundWins || 0,
  gear: p.gear,
  title: p.title,
  team: p.team,
  ballot: p.ballot,
});
function state(r) {
  for (const p of connected(r)) {
    const result = ["result", "podium"].includes(r.phase);
    const reveal = result || ["vote", "guess"].includes(r.phase);
    send(p.s, {
      room: {
        code: r.code,
        host: r.host,
        public: r.public,
        mode: r.mode,
        map: r.map,
        duration: r.duration,
        game: r.game,
        round: r.round,
        phase: r.phase,
        seconds: Math.ceil(r.left),
        rules: r.rules,
        chat: r.chat.filter((line) => !p.s.profile.blocked.includes(line[2])),
        hints: r.phase === "quiz" ? clues(r) : null,
        solved: p.solved,
        points: p.points,
        reward: result ? p.reward : null,
        categories: r.rules.filter ? r.rules.topics : [],
        players: r.players.map((q) => ({
          ...publicPlayer(q),
          voice: !!(
            q.s &&
            q.voice &&
            !q.s.profile.blocked.includes(p.id) &&
            !p.s.profile.blocked.includes(q.id)
          ),
          done: !!(r.phase === "write" ? q.answer : q.vote),
          answer: reveal ? q.answer : null,
          votes: result ? q.votes : null,
        })),
        prompt: p.watch ? "Zuschauer" : p.prompt,
        question: reveal ? r.question : null,
        submitted: r.phase === "write" ? !!p.answer : !!p.vote,
        guess: r.phase === "guess" ? r.guessId : null,
        summary: result ? r.summary : null,
        winners: result ? r.winners : null,
        spies: result ? r.spies : null,
        tasks: r.tasks,
        jam: r.jam,
        meeting: r.meeting,
        delay: r.delay > 0 ? Math.ceil(r.delay) : 0,
        cool: Math.ceil(p.cool || 0),
        camera: p.camera,
      },
    });
  }
}
function frame(r) {
  const hide = r.game === 6 && r.phase === "play";
  const poses = r.players.map((p) => [
    p.id,
    +p.x.toFixed(2),
    +p.z.toFixed(2),
    +p.y.toFixed(2),
    p.dance > 0,
    p.dead,
    Math.max(0, 1 - (r.t - p.lastHit) * 2.8),
    Math.max(0, 1 - (r.t - p.lastPush) * 3.2),
    hide && !bad(r, p) && near(p, bushes, 1.1) >= 0,
    p.emote,
    p.sit,
  ]);
  for (const p of connected(r)) {
    let view = poses;
    if (r.game === 6 && r.map === 4 && bad(r, p)) {
      view = poses.filter(
        (a, i) =>
          p.id === a[0] ||
          (r.delay <= 0 &&
            r.players[i].chamber === p.chamber &&
            (!a[8] || dist(p, [a[1], a[2]]) < 1.6)),
      );
    } else if (hide && bad(r, p)) {
      view = poses.filter(
        (a) =>
          a[0] === p.id ||
          (r.delay <= 0 && (!a[8] || dist(p, [a[1], a[2]]) < 1.6)),
      );
    }
    send(p.s, { poses: view, t: r.t });
  }
}
function phase(r, name, duration) {
  r.phase = name;
  r.left = duration;
  state(r);
  if (["play", "result", "vote", "write"].includes(name)) frame(r);
}
function resetPosition(p, i, n) {
  const a = (2 * Math.PI * i) / n;
  Object.assign(p, {
    x: Math.sin(a) * 3,
    z: Math.cos(a) * 3,
    y: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    dx: 0,
    dz: 0,
    dance: 0,
    cool: 0,
    camera: false,
    padTime: 0,
    chamber: 0,
    lift: -1,
    lastHit: -1,
    lastPush: -1,
  });
}
function start(r) {
  r.game = r.queue.shift();
  r.round++;
  const team = shuffle(participants(r)),
    g = r.game;
  const max = Math.min(5, Math.floor((team.length - 1) / 2));
  const requested = r.rules.spies;
  const count =
    requested === 0 ? randomInt(1, max + 1) : Math.min(requested, max);
  Object.assign(r, {
    t: 0,
    chat: [],
    tasks: [],
    jam: false,
    meeting: false,
    delay: g === 6 ? 8 : 0,
    question: "",
    solution: "",
    guessId: null,
    spies: [5, 9].includes(g)
      ? []
      : team.slice(0, g === 6 ? 1 : count).map((p) => p.id),
  });
  const { ordinary, alternate, real, fiction } = roundContent(r);
  const language = r.rules.language;
  const phrase = (de, en, es) => [de, en, es][language];
  r.players.forEach((p, i) => {
    resetPosition(p, i, r.players.length);
    Object.assign(p, {
      answer: "",
      vote: "",
      votes: 0,
      dead: false,
      prompt: "",
      points: 0,
      solved: false,
      reward: null,
      sit: false,
    });
    if (p.watch) return;
    const spy = bad(r, p);
    if (g === 0)
      p.prompt = spy
        ? phrase(
            "Du bluffst! Du hast kein Wort.",
            "Bluff! You have no word.",
            "¡Finge! No tienes palabra.",
          )
        : ordinary;
    if (g === 1) p.prompt = spy ? alternate : ordinary;
    if (g === 2)
      p.prompt = spy
        ? phrase(
            "Bluffe mit einer Zahl von 0 bis 10",
            "Bluff with a number from 0 to 10",
            "Finge con un número del 0 al 10",
          )
        : r.question;
    if (g === 3) p.prompt = spy ? alternate : ordinary;
    if (g === 4) p.prompt = spy ? fiction : real.pop();
    if (g === 5)
      p.prompt = phrase(
        "Bleib auf der Bühne!",
        "Stay on stage!",
        "¡Quédate en la pista!",
      );
    if (g === 6)
      p.prompt = spy
        ? phrase(
            "Jäger · Fang alle mit E",
            "Hunter · Catch with E",
            "Cazador · Atrapa con E",
          )
        : phrase(
            "Versteck dich in den Büschen!",
            "Hide in the bushes!",
            "¡Escóndete en los arbustos!",
          );
    if (g === 7) {
      p.prompt = spy
        ? phrase(
            "Verräter · F Angriff · Q Sabotage",
            "Traitor · F Attack · Q Sabotage",
            "Traidor · F Ataque · Q Sabotaje",
          )
        : phrase(
            "Crew · Aktiviere alle vier Säulen mit E",
            "Crew · E to activate all four stations",
            "Equipo · Activa las cuatro estaciones con E",
          );
      p.cool = 6;
    }
  });
  phase(r, g === 9 ? "quiz" : g < 5 ? "write" : "play", r.duration);
}
function finish(r, ids, summary) {
  r.winners = ids;
  r.summary = summary + (r.solution ? " · " + r.solution : "");
  for (const p of participants(r)) {
    const won = ids.includes(p.id);
    if (p.gone) continue;
    if (r.game !== 9) p.points = +won;
    p.score += p.points;
    p.roundWins = (p.roundWins || 0) + Number(won);
    const a = p.s?.profile || lookup(p.id);
    const stat = (a.stats[r.game] ??= { games: 0, wins: 0 });
    stat.games++;
    stat.wins += +won;
    a.xp += won ? 35 : 15;
    p.reward = won ? (bad(r, p) || p.points >= 3 ? 2 : 1) : 0;
    a.chests.push(p.reward);
    if (won && bad(r, p)) a.bluffs = (a.bluffs || 0) + 1;
    if (won && r.spies.includes(p.vote)) a.caught = (a.caught || 0) + 1;
    save(a);
    if (p.s) profile(p.s);
  }
  phase(r, "result", 9);
}
function side(r, spy, msg) {
  finish(
    r,
    participants(r)
      .filter((p) => bad(r, p) === spy)
      .map((p) => p.id),
    msg,
  );
}
function lobby(r) {
  r.players = connected(r);
  Object.assign(r, {
    game: null,
    phase: "lobby",
    round: 0,
    left: 0,
    t: 0,
    chat: [],
    jam: false,
    delay: 0,
    meeting: false,
    tasks: [],
  });
  r.players.forEach((p, i) => {
    resetPosition(p, i, r.players.length);
    Object.assign(p, {
      ready: false,
      roundWins: 0,
      team: null,
      ballot: null,
      sit: false,
      points: 0,
      solved: false,
      reward: null,
      dead: false,
      score: 0,
      prompt: "",
      answer: "",
      vote: "",
    });
  });
  state(r);
}
function tally(r) {
  const team = alive(r);
  for (const p of team) p.votes = team.filter((q) => q.vote === p.id).length;
  team.sort((a, b) => b.votes - a.votes);
  const out =
    team[0]?.votes > 0 && team[0].votes !== team[1]?.votes ? team[0] : null;
  if (r.game === 7) {
    if (out) out.dead = true;
    if (!alive(r).some((p) => bad(r, p)))
      return side(r, false, "Verräter entlarvt");
    if (alive(r).filter((p) => bad(r, p)).length >= alive(r).length / 2)
      return side(r, true, "Der Verräter übernimmt");
    for (const p of team) {
      p.vote = "";
      p.votes = 0;
    }
    return phase(r, "play", r.remaining);
  }
  if (out && bad(r, out) && r.game === 0) {
    r.guessId = out.id;
    return phase(r, "guess", 20);
  }
  const caught = out && bad(r, out);
  side(
    r,
    !caught,
    caught
      ? "Erwischt!"
      : out
        ? "Falscher Verdacht!"
        : "Gleichstand · Bluff geglückt",
  );
}
function advance(r) {
  switch (r.phase) {
    case "quiz":
      return finish(
        r,
        participants(r)
          .filter((p) => p.solved)
          .map((p) => p.id),
        "Quiz",
      );
    case "write":
      return phase(r, "vote", r.rules.voting);
    case "vote":
      return tally(r);
    case "guess":
      return side(r, false, "Zeit abgelaufen");
    case "play":
      if (r.game === 7) return side(r, true, "Zeit abgelaufen");
      if (r.game === 6)
        return finish(
          r,
          alive(r)
            .filter((p) => !bad(r, p))
            .map((p) => p.id),
          "Entkommen!",
        );
      return finish(
        r,
        alive(r).map((p) => p.id),
        "Zeit überstanden",
      );
    case "result":
      if (![8, 10].includes(r.mode)) return lobby(r);
      if (r.queue.length) {
        // Only start the next round with present players, keeping their cumulative scores.
        const present = connected(r).filter((p) => !p.watch);
        if (
          present.length >= 3 &&
          (!(r.mode === 10 && r.rules.teams) ||
            new Set(present.map((p) => p.team)).size === 2)
        ) {
          r.players = connected(r);
          return start(r);
        }
        r.queue = [];
      }
      r.winners = winners(
        participants(r).filter((p) => !p.gone),
        r.mode === 10 && r.rules.teams,
      );
      r.summary =
        r.mode === 8
          ? "Party Roulette · Gesamtwertung"
          : "Turnier · Gesamtwertung";
      return phase(r, "podium", 14);
    case "podium":
      return lobby(r);
  }
}
function leave(s, explicit) {
  const r = s.room,
    p = s.player;
  if (!r || p.s !== s) return;
  s.room = null;
  p.s = null;
  p.voice = false;
  p.dx = p.dz = 0;
  if (explicit || (r.phase === "lobby" && p.watch)) {
    if (r.phase === "lobby") r.players = r.players.filter((q) => q !== p);
    else {
      p.gone = true;
      p.dead = true;
      p.watch = true;
    }
  }
  p.until = Date.now() + 45000;
  if (p.id === r.host) r.host = connected(r)[0]?.id;
  if (explicit) send(s, { left: true });
  if (!r.players.length) rooms.delete(r.code);
  else state(r);
}
function join(s, r, watch = false) {
  if (!r || s.room) return error(s, "Raum nicht gefunden");
  let p = r.players.find((q) => q.id === s.profile.id);
  if (p?.gone) return error(s, "Bitte warte bis zur nächsten Runde");
  if (!p) {
    if (r.players.length >= r.rules.capacity) return error(s, "Raum voll");
    const { id, name, look } = s.profile;
    p = {
      id,
      name,
      look,
      gear: s.profile.gear,
      title: s.profile.title,
      watch: watch || r.phase !== "lobby",
      ready: false,
      score: 0,
    };
    resetPosition(p, (r.players.length * 5) % 12, 12);
    r.players.push(p);
  }
  p.s = s;
  s.room = r;
  s.player = p;
  r.host ??= p.id;
  state(r);
  frame(r);
}
function action(s, m) {
  const a = s.profile;
  if (!a) {
    const token = /^[a-f0-9]{64}$/.test(m.token) ? m.token : "";
    const row = db
      .prepare("SELECT body FROM profiles WHERE token=?")
      .get(token);
    const initialLook = [...defaultLook];
    if (db.prepare("SELECT 1 FROM profiles LIMIT 1").get())
      initialLook[0] = randomInt(8);
    const p = row
      ? JSON.parse(row.body)
      : {
          token: randomBytes(32).toString("hex"),
          id: randomBytes(5).toString("hex"),
          name: "Mochi" + randomInt(100, 999),
          look: initialLook,
          xp: 0,
          stats: {},
          friends: [],
          requests: [],
        };
    if (online.has(p.id)) {
      send(s, { duplicate: true });
      s.close();
      return;
    }
    Object.assign(p, { ...defaults(), ...p });
    s.profile = p;
    save(p);
    online.set(p.id, s);
    send(s, { token: p.token });
    profile(s);
    if (m.resume) join(s, rooms.get(m.resume));
    return;
  }
  const r = s.room,
    p = s.player,
    k = m.type;
  if (s.auth) return;
  if (k === "wheel" && r?.phase === "play") return collection(s, m);
  if (k === "register" || k === "login") return authenticate(s, m);
  if (k === "logout" && !r) {
    a.token = randomBytes(32).toString("hex");
    save(a);
    send(s, { loggedOut: true });
    return;
  }
  if (k === "block" || k === "report") {
    const other = clean(m.id, 10);
    if (!other || other === a.id || !lookup(other)) return;
    if (k === "block") {
      a.blocked = a.blocked.includes(other)
        ? a.blocked.filter((id) => id !== other)
        : [...a.blocked, other];
      save(a);
      profile(s);
      if (r) state(r);
    } else {
      if (s.lastReport > Date.now()) return;
      s.lastReport = Date.now() + 10000;
      db.prepare(
        "INSERT INTO reports(reporter,subject,message) VALUES (?,?,?)",
      ).run(a.id, other, clean(m.text, 300));
      error(s, "Meldung gespeichert");
    }
    return;
  }
  if (
    [
      "edit",
      "title",
      "open",
      "preset",
      "wheel",
      "remove",
      "custom",
      "character",
      "importCharacters",
    ].includes(k) &&
    (!r || r.phase === "lobby")
  )
    return collection(s, m);
  if (k === "profile") return profile(s);
  if (k === "friend" || k === "invite") {
    const id = clean(m.id, 10),
      b = lookup(id);
    if (
      !b ||
      a.id === id ||
      b.blocked?.includes(a.id) ||
      a.blocked.includes(id)
    )
      return error(s, "Ungültige Freundes-ID");
    if (k === "invite") {
      if (!r || !a.friends.includes(id) || !online.has(id))
        return error(s, "Einladung nicht möglich");
      send(online.get(id), { invite: r.code, from: a.name });
      return error(s, "Eingeladen!");
    }
    if (a.friends.includes(id)) return error(s, "Schon befreundet");
    if (a.requests.includes(id)) {
      a.requests = a.requests.filter((x) => x !== id);
      a.friends.push(id);
      b.friends.push(a.id);
    } else if (!b.requests.includes(a.id) && b.requests.length < 50)
      b.requests.push(a.id);
    else return error(s, "Anfrage bereits gesendet oder Liste voll");
    save(a);
    save(b);
    profile(s);
    if (online.has(id)) profile(online.get(id));
    return error(s, "Gespeichert");
  }
  if (!r) {
    if (k === "list")
      return send(s, {
        list: [...rooms.values()]
          .filter(
            (q) =>
              q.public &&
              q.phase === "lobby" &&
              q.players.length < q.rules.capacity,
          )
          .map((q) => ({
            code: q.code,
            mode: q.mode,
            count: q.players.length,
            capacity: q.rules.capacity,
            name: connected(q)[0]?.name,
          })),
      });
    if (k === "join")
      return join(s, rooms.get(clean(m.code, 6).toUpperCase()), !!m.watch);
    if (k === "create") {
      let code;
      do {
        code = randomBytes(3).toString("hex").toUpperCase();
      } while (rooms.has(code));
      const room = {
        code,
        players: [],
        public: !!m.public,
        mode: Number.isInteger(m.mode) && modes[m.mode] ? m.mode : 0,
        map: 0,
        duration: 45,
        rules: rules({ mode: m.mode }),
        seen: {},
      };
      rooms.set(code, room);
      lobby(room);
      join(s, room);
    }
    return;
  }
  if (k === "voice") {
    p.voice = m.on === true;
    return state(r);
  }
  if (k === "signal" && p.voice) {
    const q = r.players.find((q) => q.id === m.id && q !== p);
    if (
      !q?.s ||
      !q.voice ||
      a.blocked.includes(q.id) ||
      q.s.profile.blocked.includes(a.id)
    )
      return;
    if (m.candidate || ["offer", "answer"].includes(m.description?.type))
      send(q.s, {
        signal: {
          from: a.id,
          candidate: m.candidate,
          description: m.description,
        },
      });
    return;
  }
  if (k === "leave") return leave(s, true);
  if (k === "chat" && Date.now() > (p.lastChat || 0) && clean(m.text, 150)) {
    if (
      r.phase === "quiz" ||
      r.phase === "write" ||
      r.phase === "guess" ||
      (r.phase !== "lobby" && (p.dead || p.watch))
    )
      return error(s, "Chat gerade gesperrt");
    p.lastChat = Date.now() + 450;
    r.chat.push([p.name, clean(m.text, 150), p.id]);
    r.chat = r.chat.slice(-25);
    return state(r);
  }
  if (k === "move") {
    p.dx = Number.isFinite(m.x) ? Math.sign(m.x) : 0;
    p.dz = Number.isFinite(m.z) ? Math.sign(m.z) : 0;
    return;
  }
  if (r.phase === "lobby") {
    if (k === "watch") {
      p.watch = !p.watch;
      p.ready = false;
    }
    if (k === "ready" && !p.watch) p.ready = !p.ready;
    if (k === "sit" && dist(p, [-7, 4.7]) < 2) {
      p.sit = !p.sit;
      p.dx = p.dz = 0;
    }
    if (
      k === "ballot" &&
      !p.watch &&
      Number.isInteger(m.mode) &&
      modes[m.mode] &&
      Number.isInteger(m.map) &&
      maps[m.map]
    ) {
      p.ballot = { mode: m.mode, map: m.map };
      const proposed = participants(r).filter(
        (q) => q.ballot?.mode === m.mode && q.ballot?.map === m.map,
      );
      if (proposed.length > participants(r).length / 2)
        return configure(r, { ...r.rules, ...p.ballot });
    }
    if (r.host === p.id) {
      if (k === "config") return configure(r, { ...r.rules, ...m });
      if (k === "start") {
        const group = participants(r);
        if (group.length < 3 || group.some((q) => !q.s || !q.ready))
          return error(s, "Mindestens 3 Gäste · alle müssen bereit sein");
        const queue = schedule(r.rules);
        r.game = queue[0];
        r.queue = queue;
        if (!prepareDeck(r, a)) {
          r.game = null;
          return error(
            s,
            "Für diese Auswahl fehlen Inhalte. Themen, Schwierigkeit oder Quelle ändern.",
          );
        }
        if (r.mode === 10 && r.rules.teams)
          shuffle(group).forEach((q, i) => (q.team = (i % 2) + 1));
        return start(r);
      }
    }
    state(r);
  }
  if (p.watch || p.dead) return;
  if (k === "quiz" && r.phase === "quiz" && !p.solved) {
    const guess = normalize(clean(m.text, 110));
    if (!guess || Date.now() < p.nextGuess) return;
    p.nextGuess = Date.now() + 650;
    if (!r.target.names.some((name) => normalize(name) === guess))
      return error(s, "Noch ein Versuch!");
    p.points = 4 - clues(r).length;
    p.solved = true;
    if (participants(r).every((q) => q.solved)) return advance(r);
    return state(r);
  }
  if (k === "answer" && r.phase === "write" && !p.answer) {
    const answer = clean(m.text, 70);
    if (!answer || (r.game === 2 && !/^(10|[0-9])$/.test(answer)))
      return error(s, "Gültige Antwort eingeben");
    p.answer = answer;
    if (alive(r).every((q) => q.answer)) return advance(r);
    state(r);
  }
  if (
    k === "vote" &&
    r.phase === "vote" &&
    !p.vote &&
    alive(r).some((q) => q.id === m.id && q !== p)
  ) {
    p.vote = m.id;
    if (alive(r).every((q) => q.vote)) return advance(r);
    state(r);
  }
  if (k === "guess" && r.phase === "guess" && r.guessId === p.id) {
    const ok = clean(m.text, 60).toLowerCase() === r.solution.toLowerCase();
    return side(r, ok, ok ? "Wort erraten!" : "Daneben!");
  }
  if (!["play", "lobby"].includes(r.phase)) return;
  if (k === "dance" && p.dance <= 0) {
    p.dance = 2;
    p.emote = Number.isInteger(m.slot)
      ? a.wheel[m.slot]
      : a.gear[20] != null
        ? 5 + (a.gear[20] % 10)
        : a.look[12];
    a.dances++;
    save(a);
  }
  if (k === "jump" && p.vy === 0) p.vy = 8;
  if (r.phase === "play") interact(s, r, p, k);
}

function interact(s, r, p, k) {
  const spy = bad(r, p);
  const target = alive(r)
    .filter(
      (q) =>
        q !== p &&
        !(r.game === 7 && spy && bad(r, q)) &&
        dist(q, [p.x, p.z]) < 2.1,
    )
    .sort((a, b) => dist(a, [p.x, p.z]) - dist(b, [p.x, p.z]))[0];
  if (k === "use" && r.game === 5 && !p.cool && target) {
    const d = dist(target, [p.x, p.z]) || 1;
    target.vx = ((target.x - p.x) / d) * 17;
    target.vz = ((target.z - p.z) / d) * 17;
    target.vy = 4;
    p.lastPush = r.t;
    target.lastHit = r.t;
    p.cool = 1.3;
  }
  if (k === "use" && r.game === 6 && spy && !r.delay && target) {
    p.lastPush = r.t;
    target.dead = true;
    if (alive(r).length === 1) return side(r, true, "Alle gefangen!");
  }
  if (r.game === 7) {
    if (!r.rules.powers && ["cam", "jam", "portal"].includes(k)) return;
    if (k === "cam") p.camera = !p.camera;
    if (k === "meeting" && !r.meeting && Math.hypot(p.x, p.z) < 2) {
      r.meeting = true;
      r.remaining = r.left;
      for (const q of r.players) q.camera = false;
      return phase(r, "vote", r.rules.voting);
    }
    if (k === "kill" && spy && !p.cool && target) {
      target.dead = true;
      p.cool = 14;
      if (alive(r).filter((q) => bad(r, q)).length >= alive(r).length / 2)
        return side(r, true, "Der Verräter übernimmt");
    }
    if (k === "jam" && spy && !p.cool && !r.jam) {
      r.jam = true;
      p.cool = 10;
    }
    if (k === "use" && !spy) {
      const i = near(p, stations);
      if (i >= 0) {
        if (r.jam) r.jam = false;
        else if (!r.tasks.includes(i)) r.tasks.push(i);
        if (r.tasks.length === 4)
          return side(r, false, "Alle Stationen aktiv!");
      }
    }
  }
  if (
    k === "portal" &&
    r.rules.powers &&
    [6, 7].includes(r.game) &&
    !(spy && r.delay)
  ) {
    const i = near(p, portals);
    if (i >= 0) {
      p.x = -portals[i][0] * 0.78;
      p.z = 0;
    }
  }
  if (["use", "cam", "kill", "jam", "portal"].includes(k)) state(r);
}
function tick(r) {
  const play = r.phase === "play",
    lobbyOpen = r.phase === "lobby",
    g = r.game;
  if (!play && !lobbyOpen) return;
  const dt = 1 / 30;
  r.t += dt;
  r.delay = Math.max(0, r.delay - dt);
  const disc = arena(r.t, r.map);
  for (const p of alive(r)) {
    p.cool = Math.max(0, p.cool - dt);
    p.dance -= dt;
    if (g === 6 && bad(r, p) && r.delay > 0) continue;
    if (p.sit) {
      if (!p.dx && !p.dz) continue;
      p.sit = false;
    }
    const speed =
      ((r.rules.speed / 100) * (g === 6 && bad(r, p) ? 6.7 : 5.3)) /
      Math.max(1, Math.hypot(p.dx, p.dz));
    if (play && r.map === 5 && g !== 5 && p.lift >= 0) {
      const now = floats(r.t)[p.lift],
        before = floats(r.t - dt)[p.lift];
      p.z += now[1] - before[1];
    }
    p.x += (p.dx * speed + p.vx) * dt;
    p.z += (p.dz * speed + p.vz) * dt;
    p.vx *= 0.91;
    p.vz *= 0.91;
    p.vy -= 20 * dt;
    p.y = Math.max(0, p.y + p.vy * dt);
    if (!p.y) p.vy = 0;
    if (g === 5) {
      const x = p.x - disc.x,
        z = p.z - disc.z,
        c = Math.cos(disc.angle),
        sin = Math.sin(disc.angle);
      if (
        p.y < 0.56 &&
        r.t - p.lastHit > 0.85 &&
        Math.abs(z * c - x * sin) < 0.44 &&
        Math.hypot(x, z) > 1 &&
        r.t > 2
      ) {
        const sign = x * c + z * sin > 0 ? 1 : -1;
        p.vx = -sin * sign * 12;
        p.vz = c * sign * 12;
        p.vy = 3;
        p.lastHit = r.t;
      }
      if (!p.y && Math.hypot(x, z) > disc.radius) p.dead = true;
    } else {
      p.padTime = Math.max(0, p.padTime - dt);
      const pad = play && r.rules.powers ? near(p, pads, 0.82) : -1;
      if (lobbyOpen) {
        if (dist(p, [0, 0]) < 1.6 && p.dance <= 0) p.dance = 0.35;
        const step = near(p, steps, 0.76);
        if (step >= 0 && p.y > steps[step][2] - 0.27 && p.vy <= 0) {
          p.y = steps[step][2];
          p.vy = 0;
        }
      }
      if (play && r.map === 5) {
        p.lift = near(p, floats(r.t), 0.92);
        if (p.lift >= 0 && p.y < 0.34 && p.vy <= 0) {
          p.y = 0.34;
          p.vy = 0;
        }
      }
      if (p.chamber) {
        p.x = p.chamber * Math.max(10.16, Math.min(12.64, p.chamber * p.x));
        p.z = Math.max(-1.6, Math.min(1.6, p.z));
        if (p.padTime === 0 && Math.abs(p.x) < 10.53) {
          p.x = -p.chamber * 6.32;
          p.chamber = 0;
          p.padTime = 1.5;
        }
        continue;
      }
      if (pad >= 0 && !p.padTime && !p.y) {
        p.padTime = 1.5;
        if ([0, 6, 8].includes(r.map)) p.vy = 11;
        if ([1, 5, 7].includes(r.map)) p.vz = pad === 0 ? 16 : -16;
        if (r.map === 4) {
          p.chamber = Math.sign(p.x);
          p.x = p.chamber * 11.7;
          p.z = 0;
          continue;
        }
        if ([2, 3].includes(r.map)) p.vx = pad === 0 ? 21 : -21;
      }
      for (const [x, z, radius] of obstacles(lobbyOpen ? -1 : r.map, r.t)) {
        if (p.y > 1.16) continue;
        const d = dist(p, [x, z]);
        if (d < radius + 0.37 && d > 0) {
          p.x = x + ((p.x - x) * (radius + 0.37)) / d;
          p.z = z + ((p.z - z) * (radius + 0.37)) / d;
        }
      }
      p.x = Math.max(-9, Math.min(9, p.x));
      p.z = Math.max(-6.5, Math.min(6.5, p.z));
    }
  }
  if (g === 5) separatePlayers(alive(r));
  if (g === 5 && alive(r).length <= 1)
    finish(
      r,
      alive(r).map((p) => p.id),
      "Letzte Runde auf der Bühne",
    );
}
function separatePlayers(players) {
  for (const [i, p] of players.entries()) {
    for (const q of players.slice(i + 1)) {
      if (Math.abs(p.y - q.y) > 1) continue;
      const dx = q.x - p.x,
        dz = q.z - p.z;
      const distance = Math.hypot(dx, dz);
      if (distance >= 1.12) continue;
      const angle = Math.atan2(dz, dx);
      const offset = (1.12 - distance) / 2;
      p.x -= Math.cos(angle) * offset;
      p.z -= Math.sin(angle) * offset;
      q.x += Math.cos(angle) * offset;
      q.z += Math.sin(angle) * offset;
    }
  }
}
let step = 0;
function simulate() {
  step++;
  for (const r of rooms.values()) {
    const before = r.players.length;
    if (r.phase === "lobby")
      r.players = r.players.filter((p) => p.s || p.until > Date.now());
    if (
      !r.players.length ||
      (!connected(r).length && r.players.every((p) => p.until < Date.now()))
    ) {
      rooms.delete(r.code);
      continue;
    }
    if (before !== r.players.length) state(r);
    if (r.phase !== "lobby") {
      const left = Math.ceil(r.left);
      r.left -= 1 / 30;
      if (r.left <= 0) advance(r);
      else if (Math.ceil(r.left) !== left) state(r);
    }
    tick(r);
    if (step % 2 === 0 && ["lobby", "play"].includes(r.phase)) frame(r);
  }
}
let lastTick = performance.now();
setInterval(() => {
  const now = performance.now();
  lastTick = Math.max(lastTick, now - 200);
  while (now - lastTick >= 1000 / 30) {
    simulate();
    lastTick += 1000 / 30;
  }
}, 8);
sockets.on("connection", (s) => {
  let count = 0,
    time = Date.now();
  s.on("message", (raw) => {
    if (Date.now() - time >= 1000) {
      count = 0;
      time = Date.now();
    }
    if (++count > 65) return;
    if (raw.length > 16384 && (!s.profile || s.nextImport > Date.now())) return;
    let m;
    try {
      m = JSON.parse(raw);
    } catch {
      return;
    }
    if (raw.length > 16384) {
      if (m?.type !== "importCharacters") return;
      s.nextImport = Date.now() + 5000;
    }
    if (m && typeof m === "object") action(s, m);
  });
  s.on("close", () => {
    if (s.profile) {
      online.delete(s.profile.id);
      leave(s, false);
    }
  });
  s.alive = true;
  s.on("pong", () => (s.alive = true));
});
setInterval(() => {
  for (const s of sockets.clients) {
    if (!s.alive) s.terminate();
    else {
      s.alive = false;
      s.ping();
    }
  }
}, 15000);
server.listen(
  Number(process.env.PORT || 3210),
  process.env.HOST || (process.env.RENDER ? "0.0.0.0" : "127.0.0.1"),
  () => {
    const url = "http://127.0.0.1:" + server.address().port + "/";
    console.log("Suspect Party · " + url);
    if (process.platform === "win32" && process.argv.includes("--open"))
      execFile("explorer.exe", [url], () => {});
  },
);
