import { migrate, earn, milestones } from "./rules.js";
import { stations, spawn, queueJump, step, seats, editPlan } from "./motion.js";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { randomBytes, randomInt } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdirSync } from "node:fs";
import { WebSocketServer } from "ws";
import { defaultLook, introLength } from "./shared.js";
import { scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import {
  earned,
  defaults,
  byId,
  reactions,
  boxes,
  rarity,
  groups,
  titles,
} from "./party.js";
import { unpack, equip } from "./rules.js";
const words = JSON.parse(readFileSync("words.json", "utf8"));
words.Anime.push(...words["Anime · Serien"], ...words["Anime · Figuren"]);
const totals = Object.fromEntries(
  Object.entries(words).map(([k, a]) => [k, a.length]),
);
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
  // Runs on both token resume and password login, including pre-gift accounts.
  migrate(p);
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
  "audio.js",
  "index.html",
  "ui.js",
  "voice.js",

  "locale.js",
  "expansion.js",
  "world.js",
  "motion.js",
  "atelier.js",
  "paw.wav",
  "mansion.js",
  "noir.js",
  "wardrobe.js",
  "locker.js",
  "wild.css",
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
// The full catalogue stays on the server. Only send descriptions and image links for owned items.
files.set(
  "/party.js",
  Buffer.from(
    "export const byId={}, items=[];" +
      Object.entries({ boxes, rarity, groups, titles, reactions })
        .map(([k, v]) => "export const " + k + "=" + JSON.stringify(v) + ";")
        .join(""),
  ),
);
const questions = JSON.parse(readFileSync("questions.json", "utf8"));
const topics = Object.keys(questions);
const tiles = new Map();
for (const [id, png] of Object.entries(
  JSON.parse(readFileSync("previews.json", "utf8")),
)) {
  const path = "/tile/" + randomBytes(12).toString("hex") + ".png";
  tiles.set(+id, path);
  files.set(path, Buffer.from(png, "base64"));
}
for (const id of Object.keys(byId))
  if (!tiles.has(+id)) throw Error("Missing preview " + id);
const server = createServer((req, res) => {
  let path = req.url.split("?")[0];
  if (path === "/") path = "/index.html";
  if (!files.has(path)) return res.writeHead(404).end();
  res.writeHead(200, {
    "Content-Type": path.endsWith(".wav")
      ? "audio/wav"
      : path.endsWith(".png")
        ? "image/png"
        : path.endsWith(".jpg")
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
      Object.assign(a, { ...defaults(), ...a });
      if (online.has(a.id) && online.get(a.id) !== s)
        return error(s, "Konto ist auf einem anderen Gerät aktiv");
      online.delete(s.profile.id);
      a.token = randomBytes(32).toString("hex");
      save(a);
      s.profile = a;
      online.set(a.id, s);
    }
    send(s, { token: s.profile.token, authenticated: true });
    const gifts = milestones(s.profile);
    if (gifts.length) save(s.profile);
    profile(s);
    if (gifts.length) send(s, { gifts });
    resumeSeat(s);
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
    if (m.seq !== a.crateSeq) return error(s, "Kiste bereits verarbeitet");
    const before = a.coins,
      item = unpack(a, m.index);
    if (item === undefined) return error(s, "Keine ungeöffneten Gegenstände");
    a.crateSeq++;
    save(a);
    profile(s);
    return send(s, { drop: item, coins: a.coins - before });
  }

  if (k === "title") a.title = earned(a).includes(m.title) ? m.title : "";
  if (k === "edit") {
    const setName = clean(m.outfit, 24),
      old = clean(m.replace, 24);
    if (m.removeSet) {
      a.outfits = a.outfits.filter((o) => o.name !== m.removeSet);
      save(a);
      return profile(s);
    }
    if (
      setName &&
      a.outfits.length >= 5 &&
      !a.outfits.some((o) => o.name === old || o.name === setName)
    )
      return error(s, "Maximal fünf Sets");
    if (!a.login) a.name = clean(m.name, 16) || a.name;
    if (
      Array.isArray(m.look) &&
      Number.isInteger(m.look[0]) &&
      m.look[0] >= 0 &&
      m.look[0] < 8
    )
      a.look = [m.look[0], ...defaultLook.slice(1)];
    if (m.gear) a.gear = equip(a, m.gear);
    const name = clean(m.outfit, 24);
    if (name) {
      a.outfits = a.outfits.filter((o) => o.name !== name && o.name !== old);
      if (a.outfits.length < 5)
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
function profile(s) {
  const { token, ...p } = s.profile;
  send(s, {
    profile: {
      ...p,
      owned: p.inventory.map((id) => ({ ...byId[id], image: tiles.get(id) })),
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
const active = (r) => r.players.filter((p) => !p.out);
const current = (r) => r.order?.[r.step];
const norm = (v) =>
  v
    .normalize("NFKC")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/[^\p{L}]/gu, "");
const talks = (r, p) =>
  !p.out &&
  ((r.phase === "last" && r.removed === p.id) ||
    r.phase === "lobby" ||
    r.phase === "discuss" ||
    (r.phase === "hint" && current(r) === p.id));
function state(r) {
  const results = ["victory", "end"].includes(r.phase),
    shown = ["reveal", "verdict", "victory", "end"].includes(r.phase);
  const models = Object.fromEntries(
    r.players.flatMap((q) =>
      [...Object.values(q.gear), q.gesture?.id]
        .filter((id) => byId[id])
        .map((id) => [id, byId[id].v]),
    ),
  );
  for (const p of connected(r)) {
    const priv = !["lobby", "arrival", "intro"].includes(r.phase);
    const impostor = p.id === r.impostor;
    const asking = r.phase === "answer";
    const double = r.mode === "double";
    const identify = priv && (!asking || r.known);
    const published = double && r.pair && priv && !asking;
    const blocked = (q) =>
      p.s.profile.blocked.includes(q.id) || q.s?.profile.blocked.includes(p.id);
    const message = {
      code: r.code,
      models,
      host: r.host,
      phase: r.phase,
      seq: r.seq,
      round: r.round,
      now: Date.now(),
      since: r.since,
      until: r.until,
      mode: r.mode,
      known: r.known,
      topicQ: r.topicQ,
      lastWords: r.lastWords,
      showTools: r.showTools,
      chaos: r.chaos,
      ...(r.phase === "lobby" ? { topics, customCount: r.custom.length } : {}),
      ...(asking && !p.out
        ? { question: r.pair[+impostor], submitted: !!p.answer }
        : {}),
      ...(published ? { publicQuestion: r.pair[0] } : {}),
      history: r.history,
      ...(["last", "verdict"].includes(r.phase)
        ? { performer: r.performer, removed: r.removed, farewell: r.farewell }
        : {}),
      topic: r.topic,
      public: r.public,
      category: priv ? r.category : null,
      role: identify ? (impostor ? "Impostor" : "Zivilist") : null,
      ...(priv && !double && !impostor ? { word: r.word } : {}),
      turn: r.phase === "hint" ? current(r) : null,
      clues: r.clues,
      chat: r.chat.filter((line) => !p.s.profile.blocked.includes(line[2])),
      players: r.players.map((q) => ({
        id: q.id,
        ...(["arrival", "lobby"].includes(r.phase) ? { pos: q.pos } : {}),
        name: q.name,
        look: q.look,
        gear: q.gear,
        title: q.title,
        ready: q.ready,
        online: !!q.s,
        voice: q.voice && !blocked(q),
        speaking: talks(r, q),
        out: q.out,
        voted: q.vote != null,
        gesture: q.gesture,
        ...(r.phase === "lobby"
          ? { drawn: q.drawn, action: q.action, score: q.score }
          : {}),
        reaction: q.reaction,
      })),
      ...(shown ? { votes: r.ballots } : {}),
      ...(["verdict", "victory", "end"].includes(r.phase)
        ? {
            removed: r.removed,
            reason: r.reason,
            caught: r.removed === r.impostor,
          }
        : {}),
      ...(results
        ? {
            impostor: r.impostor,
            winner: r.winner,
            reward: p.reward,
            gained: p.gained,
            solution: double ? r.pair?.[1] || "–" : r.word,
            prizes: p.prizes,
            unlocks: p.unlocks,
            labels: p.labels,
          }
        : {}),
    };
    send(p.s, { room: message });
  }
}
function phase(r, name, duration = 0) {
  r.phase = name;
  r.since = Date.now();
  r.until = duration ? r.since + duration : 0;
  r.seq++;
  state(r);
}
function lobby(r) {
  r.players = connected(r);
  Object.assign(r, {
    clues: [],
    history: [],
    round: 0,
    order: [],
    word: null,
    category: null,
    impostor: null,
    chat: [],
    ballots: [],
    winner: null,
  });
  for (const p of r.players)
    Object.assign(p, { out: false, ready: false, vote: null, miss: 0 });
  for (const p of r.players) {
    p.pos = null;
    p.control = null;
  }
  for (const p of r.players) p.pos = spawn(r.players);
  phase(r, "lobby");
}
function start(r) {
  const categories =
    r.topic === "Alle"
      ? Object.keys(words).filter((k) => !k.startsWith("Anime ·"))
      : [r.topic];
  const category = categories[randomInt(categories.length)];
  let bag = r.bags.get(category);
  if (!bag?.length) {
    bag = shuffle(words[category]);
    if (bag.at(-1) === r.last.get(category)) bag.unshift(bag.pop());
    r.bags.set(category, bag);
  }
  const word = bag.pop();
  r.last.set(category, word);
  for (const p of r.players)
    Object.assign(p, {
      out: false,
      miss: 0,
      ready: false,
      vote: null,
      reward: null,
      gained: 0,
      correct: false,
      received: 0,
      ballots: 0,
      closeCall: false,
      removedByVote: false,
      labels: [],
      prizes: [],
      unlocks: [],
      drawn: false,
      action: null,
      reaction: null,
      gesture: null,
    });
  Object.assign(r, {
    category,
    word,
    impostor: r.players[randomInt(r.players.length)].id,
    history: [],
    pair: null,
    round: 1,
    chat: [],
    clues: [],
    ballots: [],
    removed: null,
    winner: null,
  });
  if (r.phase === "lobby") phase(r, "arrival", 8000);
  else phase(r, "intro", introLength(r.players.length));
}
function newRound(r) {
  r.order = shuffle(active(r).map((q) => q.id));
  r.step = 0;
  r.ballots = [];
  r.clues = [];
  r.chat = [];
  for (const p of r.players) p.reaction = null;
  r.removed = null;
  for (const p of r.players) p.vote = null;
  r.farewell = "";
  r.performer = null;
  if (r.mode === "double") {
    const pool =
      r.topicQ === "Eigene"
        ? r.custom
        : r.topicQ === "Alle"
          ? Object.values(questions).flat()
          : questions[r.topicQ];
    const key = "double/" + r.topicQ;
    let bag = r.bags.get(key);
    if (!bag?.length) {
      bag = shuffle(pool);
      if (bag.length > 1 && bag.at(-1) === r.last.get(key))
        bag.unshift(bag.pop());
      r.bags.set(key, bag);
    }
    const pair = bag.pop();
    r.last.set(key, pair);
    r.pair = randomInt(2) ? [pair[1], pair[0]] : pair;
    r.category =
      r.topicQ === "Alle"
        ? topics.find((k) => questions[k].includes(pair))
        : r.topicQ;
    for (const p of r.players) p.answer = null;
    return phase(r, "answer", r.chaos ? 13000 : 30000);
  }
  phase(r, "hint", r.chaos ? 10000 : 20000);
}
function answers(r) {
  r.clues = active(r).map((p) => ({ id: p.id, text: p.answer }));
  phase(r, "discuss", r.chaos ? 16000 : 35000);
}
function verdict(r) {
  const target = r.players.find((q) => q.id === r.removed);
  if (target) target.out = true;
  phase(r, "verdict", target ? (r.performer ? 5600 : 3900) : 2300);
}
function clue(r, text) {
  const p = r.players.find((q) => q.id === current(r));
  if (!p.out) {
    p.miss = text ? 0 : p.miss + 1;
    r.clues.push({ id: p.id, text });
    if (p.miss >= 2) {
      p.out = true;
      r.removed = p.id;
      r.reason = "inactive";
      if (checkWin(r)) return;
    }
  }
  do {
    r.step++;
  } while (
    r.step < r.order.length &&
    !active(r).some((q) => q.id === current(r))
  );
  if (r.step === r.order.length) phase(r, "discuss", 30000);
  else phase(r, "hint", r.chaos ? 10000 : 20000);
}
function reveal(r) {
  const alive = active(r);
  r.ballots = alive.map((p) => ({
    from: p.id,
    to: alive.some((q) => q.id === p.vote) ? p.vote : "skip",
  }));
  const counts = new Map();
  for (const b of r.ballots) counts.set(b.to, (counts.get(b.to) || 0) + 1);
  const tally = [...counts].sort((a, b) => b[1] - a[1]);
  const top = tally[0];
  r.reason =
    !top || top[1] === tally[1]?.[1]
      ? "tie"
      : top[0] === "skip"
        ? "skip"
        : "out";
  r.removed = r.reason === "out" ? top[0] : null;
  for (const p of alive) {
    p.ballots++;
    const count = counts.get(p.id) || 0;
    p.received += count;
    if (p.id === r.removed) p.removedByVote = true;
    else if (r.removed && count && count === top[1] - 1) p.closeCall = true;
    const a = p.s?.profile || lookup(p.id);
    if (p.vote === r.impostor) {
      p.correct = true;
      a.streak = (a.streak || 0) + 1;
    } else a.streak = 0;
    save(a);
  }
  phase(r, "reveal", editPlan(r.ballots).total);
}
function checkWin(r) {
  if (r.phase === "victory" || r.phase === "end" || r.phase === "lobby")
    return false;
  const left = active(r);
  const won = !left.some((q) => q.id === r.impostor)
    ? "Zivilisten"
    : left.length <= 2
      ? "Impostor"
      : null;
  if (!won) return false;
  r.winner = won;
  for (const p of r.players) {
    if (p.gone || p.miss >= 2) continue;
    const a = p.s?.profile || lookup(p.id);
    const spy = p.id === r.impostor,
      win = spy === (won === "Impostor");
    if (r.mode === "double") {
      const extra = (a.stats.double ??= { games: 0, wins: 0 });
      extra.games++;
      extra.wins += +win;
    }
    const stat = (a.stats[0] ??= { games: 0, wins: 0 });
    stat.games++;
    stat.wins += +win;
    earn(a, p, win, spy);
    save(a);
    if (p.s) profile(p.s);
  }
  phase(r, "victory", 6200);
  return true;
}
function advance(r) {
  switch (r.phase) {
    case "victory":
      return phase(r, "end");
    case "arrival":
      return phase(r, "intro", introLength(r.players.length));
    case "answer":
      return answers(r);
    case "intro":
      if (r.mode === "double") return newRound(r);
      return phase(r, "role", 7000);
    case "role":
      return newRound(r);
    case "hint":
      return clue(r, null);
    case "discuss":
      return phase(r, "vote", 25000);
    case "vote":
      return reveal(r);
    case "reveal": {
      r.history.push({
        round: r.round,
        question: r.mode === "double" ? r.pair[0] : null,
        clues: r.clues,
        votes: r.ballots,
        reason: r.reason,
        removed: r.removed,
      });
      const actors = active(r).filter(
        (p) => p.s && p.id !== r.removed && p.gear[10],
      );
      if (r.showTools && r.removed && actors.length)
        r.performer = actors[randomInt(actors.length)].id;
      if (r.lastWords && r.removed) return phase(r, "last", 6000);
      return verdict(r);
    }
    case "last":
      return verdict(r);
    case "verdict":
      if (checkWin(r)) return;
      r.round++;
      return newRound(r);
  }
}
function depart(r, p) {
  if (p.gone) return;
  p.gone = true;
  if (r.phase === "lobby") r.players = r.players.filter((q) => q !== p);
  else if (["victory", "end"].includes(r.phase)) {
    state(r);
    return;
  } else {
    p.out = true;
    // The sealed result must survive departures during the reveal.
    // Resolve both the departure and the vote at the end of the animation.
    if (["reveal", "last", "verdict"].includes(r.phase)) return state(r);
    if (r.phase !== "verdict") {
      r.removed = p.id;
      r.reason = "left";
    }
    if (checkWin(r)) return;
    if (r.phase === "answer" && active(r).every((q) => q.answer))
      return answers(r);
    if (r.phase === "hint" && current(r) === p.id) return clue(r, null);
    if (r.phase === "vote" && active(r).every((q) => q.vote != null))
      return reveal(r);
  }
  state(r);
}
function leave(s, explicit) {
  const r = s.room,
    p = s.player;
  if (!r || p.s !== s) return;
  p.control = null;
  p.s = null;
  p.voice = false;
  p.expire = Date.now() + 45000;
  s.room = null;
  s.player = null;
  if (r.host === p.id) r.host = connected(r)[0]?.id;
  if (explicit) {
    send(s, { left: true });
    depart(r, p);
  } else state(r);
  if (!r.players.length) rooms.delete(r.code);
}
function resumeSeat(s, code) {
  const pending = [...rooms.values()].find((r) =>
    r.players.some(
      (x) => x.id === s.profile.id && !x.gone && x.expire > Date.now(),
    ),
  );
  if (pending || code) join(s, pending || rooms.get(code));
}
function join(s, r) {
  if (!r || s.room) return error(s, "Raum nicht gefunden");
  const a = s.profile;
  let p = r.players.find((q) => q.id === a.id);
  if (!p) {
    if (r.phase !== "lobby") return error(s, "Die Partie läuft bereits");
    if (r.players.length >= 12) return error(s, "Raum voll");
    p = {
      id: a.id,
      name: a.name,
      look: a.look,
      gear: a.gear,
      title: a.title,
      ready: false,
      out: false,
    };
    p.pos = spawn(r.players);
    r.players.push(p);
  }
  if (p.expire && p.expire <= Date.now()) depart(r, p);
  if (p.gone || p.s) return error(s, "Platz nicht verfügbar");
  r.host ??= a.id;
  s.room = r;
  s.player = p;
  p.s = s;
  p.expire = 0;
  state(r);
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
    migrate(p);
    const gifts = milestones(p);
    save(p);
    online.set(p.id, s);
    send(s, { token: p.token });
    profile(s);
    if (gifts.length) send(s, { gifts });
    resumeSeat(s, m.resume);
    return;
  }
  const r = s.room,
    p = s.player,
    k = m.type;
  if (s.auth) return;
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
  if (["edit", "title", "open"].includes(k) && (!r || r.phase === "lobby"))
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
            (q) => q.public && q.phase === "lobby" && q.players.length < 12,
          )
          .map((q) => ({
            code: q.code,
            count: q.players.length,
            name: connected(q)[0]?.name,
          })),
      });
    if (k === "join") return join(s, rooms.get(clean(m.code, 6).toUpperCase()));
    if (k === "create") {
      let code;
      do {
        code = randomBytes(3).toString("hex").toUpperCase();
      } while (rooms.has(code));
      const r = {
        code,
        players: [],
        public: !!m.public,
        topic: "Alle",
        mode: "classic",
        topicQ: "Alle",
        custom: [],
        known: false,
        lastWords: false,
        showTools: true,
        chaos: false,
        seq: 0,
        bags: new Map(),
        last: new Map(),
      };
      rooms.set(code, r);
      lobby(r);
      join(s, r);
    }
    return;
  }
  if (r.phase === "lobby" && k === "setup" && p.id === r.host) {
    const first = clean(m.first, 130),
      second = clean(m.second, 130);
    if (first || second) {
      if (
        !first ||
        !second ||
        first.toLocaleLowerCase() === second.toLocaleLowerCase() ||
        r.custom.length >= 50
      )
        return error(s, "Zwei verschiedene Fragen eingeben · maximal 50 Paare");
      r.custom.push([first, second]);
      r.bags.delete("double/Eigene");
    }
    r.mode = m.mode === "double" ? "double" : "classic";
    r.topicQ = first
      ? "Eigene"
      : topics.includes(m.topic) || (m.topic === "Eigene" && r.custom.length)
        ? m.topic
        : "Alle";
    r.known = m.known === true;
    r.lastWords = m.lastWords === true;
    r.showTools = m.showTools !== false;
    r.chaos = m.chaos === true;
    return state(r);
  }
  if (k === "prop" && r.phase === "lobby" && Date.now() > (p.nextProp || 0)) {
    if (!p.gear[10] || !["draw", "inspect", "use"].includes(m.kind)) return;
    const now = Date.now();
    p.nextProp = now + (m.kind === "use" ? 950 : 450);
    p.drawn = m.kind === "draw" ? !p.drawn : true;
    const b = p.pos;
    let target = null;
    if (m.kind === "use") {
      target = stations.findIndex(
        ([x, z]) => Math.hypot(x - b.x, z - b.z) < 4.4,
      );
      if (target >= 0) {
        const [x, z] = stations[target],
          angle = Math.atan2(x - b.x, z - b.z);
        const points = Math.round(
          10 *
            Math.max(
              0,
              1 -
                Math.abs(
                  Math.atan2(Math.sin(angle - b.a), Math.cos(angle - b.a)),
                ) /
                  0.62,
            ),
        );
        p.score = (p.score || 0) + points;
        p.action = {
          at: now,
          kind: m.kind,
          target,
          points,
          start: { x: b.x, z: b.z },
        };
        return state(r);
      }
    }
    p.action = { at: now, kind: m.kind };
    return state(r);
  }
  if (
    k === "answer" &&
    r.phase === "answer" &&
    !p.out &&
    m.seq === r.seq &&
    !p.answer &&
    Date.now() < r.until
  ) {
    const text = clean(m.text, 80);
    if (!text) return error(s, "Bitte eine Antwort eingeben");
    p.answer = text;
    if (active(r).every((q) => q.answer)) return answers(r);
    return state(r);
  }
  if (
    k === "farewell" &&
    r.phase === "last" &&
    r.removed === p.id &&
    !r.farewell &&
    m.seq === r.seq
  ) {
    r.farewell = clean(m.text, 90);
    return state(r);
  }
  if (
    k === "gesture" &&
    r.phase === "lobby" &&
    byId[m.id]?.slot === 7 &&
    a.inventory.includes(m.id) &&
    Date.now() - (p.gesture?.at || 0) > 2600
  ) {
    p.gesture = { id: m.id, at: Date.now() };
    a.dances++;
    save(a);
    return state(r);
  }
  if (
    k === "react" &&
    r.phase === "discuss" &&
    Number.isInteger(m.index) &&
    reactions[m.index] &&
    Date.now() - (p.reaction?.at || 0) > 4000
  ) {
    p.reaction = { icon: p.out ? "👻" : reactions[m.index], at: Date.now() };
    return state(r);
  }
  if (r.phase === "lobby" && k === "walk") {
    if (
      !Number.isFinite(m.x) ||
      !Number.isFinite(m.z) ||
      Math.hypot(m.x, m.z) > 1.01
    )
      return;
    p.control = {
      x: m.x,
      z: m.z,
      held: m.held !== false,
      fast: m.fast === true,
      time: Date.now(),
    };
    if (m.jump === true) queueJump(p.pos);
    return;
  }
  if (r.phase === "lobby" && k === "sit") {
    const b = p.pos;
    if (b.seat >= 0) Object.assign(b, { seat: -1, z: -1.9, a: 0 });
    else {
      const i = seats.findIndex(
        (x, i) =>
          Math.hypot(b.x - x, b.z + 4) < 3.3 &&
          !r.players.some((q) => q.pos.seat === i),
      );
      if (i < 0) return error(s, "Kein freier Platz in Reichweite");
      Object.assign(b, {
        seat: i,
        x: seats[i],
        z: -4.38,
        a: Math.PI,
        y: 0,
        vy: 0,
      });
    }
    Object.assign(b, { vx: 0, vz: 0, vy: 0, buffer: 0 });
    p.control = null;
    return state(r);
  }
  if (r.phase === "lobby" && k === "say" && Date.now() > (p.lastChat || 0)) {
    const text = clean(m.text, 110);
    if (!text) return;
    p.lastChat = Date.now() + 500;
    r.chat.push([p.name, text, p.id]);
    r.chat = r.chat.slice(-5);
    return state(r);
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
  if (
    k === "transfer" &&
    r.phase === "lobby" &&
    r.host === p.id &&
    connected(r).some((q) => q.id === m.id)
  ) {
    r.host = m.id;
    return state(r);
  }
  if (
    k === "category" &&
    r.phase === "lobby" &&
    r.host === p.id &&
    typeof m.value === "string" &&
    (m.value === "Alle" || Object.hasOwn(words, m.value))
  ) {
    r.topic = m.value;
    return state(r);
  }
  if (k === "ready" && r.phase === "lobby") {
    p.ready = !p.ready;
    return state(r);
  }
  if (k === "lobby" && r.phase === "end" && r.host === p.id) return lobby(r);
  if (
    r.host === p.id &&
    ((k === "start" && r.phase === "lobby") ||
      (k === "again" && r.phase === "end"))
  ) {
    if (r.phase === "end") {
      if (connected(r).length < 3)
        return error(s, "Mindestens drei Spieler erforderlich.");
      r.players = connected(r);
    }
    if (
      r.players.length < 3 ||
      r.players.some((q) => !q.s || (r.phase === "lobby" && !q.ready))
    )
      return error(s, "Mindestens drei Spieler müssen bereit sein.");
    return start(r);
  }
  if (p.out) return;
  if (k === "chat" && r.phase === "discuss" && Date.now() > (p.lastChat || 0)) {
    const text = clean(m.text, 150);
    // Never let an impostor probe the answer by testing word-filter errors.
    if (
      !text ||
      (r.mode !== "double" &&
        p.id !== r.impostor &&
        norm(text).includes(norm(r.word)))
    )
      return error(s, "Bitte anders formulieren.");
    p.lastChat = Date.now() + 450;
    r.chat.push([p.name, text, p.id]);
    r.chat = r.chat.slice(-35);
    return state(r);
  }
  if (
    k === "hint" &&
    r.phase === "hint" &&
    p.id === current(r) &&
    m.seq === r.seq
  ) {
    const text =
      typeof m.text === "string" ? m.text.normalize("NFC").trim() : "";
    if (
      !/^\p{L}{1,32}$/u.test(text) ||
      (p.id !== r.impostor && norm(text) === norm(r.word))
    )
      return error(
        s,
        "Genau ein Hinweiswort ohne Leerzeichen oder Sonderzeichen.",
      );
    return clue(r, text);
  }
  if (k === "vote" && r.phase === "vote" && m.seq === r.seq && p.vote == null) {
    if (m.id !== "skip" && !active(r).some((q) => q !== p && q.id === m.id))
      return;
    p.vote = m.id;
    if (active(r).every((q) => q.vote != null)) return reveal(r);
    state(r);
  }
}
setInterval(() => {
  const now = Date.now();
  for (const r of rooms.values()) {
    if (r.phase === "lobby") {
      const dt = Math.min(0.09, (now - (r.walkTime || now)) / 1000);
      r.walkTime = now;
      for (const p of r.players) {
        const v =
          p.control && now - p.control.time < 350 ? p.control : { x: 0, z: 0 };
        step(p.pos, v.x, v.z, v.fast, dt, v.held);
      }
      if (now >= (r.broadcast || 0)) {
        const moves = r.players.map(({ id, pos: b }) => [
          id,
          ...[b.x, b.z, b.a, b.y].map((x) => Math.round(x * 100) / 100),
          b.seat,
          ...[b.vx, b.vz, b.vy].map((v) => Math.round((v || 0) * 100) / 100),
        ]);
        const key = JSON.stringify(moves);
        if (key !== r.motionKey || now - r.lastSync > 1200) {
          r.motionKey = key;
          r.lastSync = now;
          for (const q of connected(r)) send(q.s, { moves });
        }
        r.broadcast = now + 50;
      }
    }
    for (const p of [...r.players]) if (!p.s && p.expire <= now) depart(r, p);
    if (!connected(r).length && r.players.every((p) => p.gone)) {
      rooms.delete(r.code);
      continue;
    }
    if (r.until && now >= r.until) advance(r);
  }
}, 30);
sockets.on("connection", (s) => {
  let count = 0,
    time = Date.now();
  s.on("message", (raw) => {
    if (Date.now() - time >= 1000) {
      count = 0;
      time = Date.now();
    }
    if (++count > 65) return;
    if (raw.length > 16384) return;
    let m;
    try {
      m = JSON.parse(raw);
    } catch {
      return;
    }
    if (m && typeof m === "object") {
      if (s.room?.until && Date.now() >= s.room.until) advance(s.room);
      action(s, m);
    }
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
}, 7000);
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
