import { openLocker } from "./locker.js";
import { controls, moves } from "./mansion.js";
import { colors, defaultLook } from "./shared.js";
import { preview, quality, update, elapsed, shot } from "./world.js";
import { mix, unlock, cue } from "./audio.js";
import { voiceChat } from "./voice.js";
import { mount } from "./expansion.js";
import { boxes, byId, reactions, items } from "./party.js";
import { language, tr } from "./locale.js";

const $ = (id) => document.getElementById(id);
const paths = {
  play: "M6 4L20 12 6 20Z",
  plus: "M4 12H20M12 4V20",
  enter: "M3 12H16M10 6L16 12 10 18M16 3H21V21H16",
  exit: "M10 4H4V20H10M9 12H21M15 6L21 12 15 18",
  friends:
    "M3 20Q3 14 9 14T15 20 M9 11a4 4 0 1 1 .01 0M16 4Q22 8 16 11M17 14Q21 15 21 20",
  chart: "M5 19V13M12 19V5M19 19V9",
  settings:
    "M4 6H8M12 6H20M4 17H13M17 17H20M10 9a3 3 0 1 1 .01 0M15 20a3 3 0 1 1 .01 0",
  shirt: "M8 4L2 7 5 12 8 11V21H16V11L19 12 22 7 16 4Q12 10 8 4Z",
  note: "M9 17V6L20 3V15M6 15a3 3 0 1 1 -.01 0M17 13a3 3 0 1 1 -.01 0",
  pad: "M7 6H17Q21 6 22 17Q21 22 16 16H8Q3 22 2 17Q3 6 7 6ZM6 11H10M8 9V13M16 10H16.1M18 12H18.1",
};
for (const b of document.querySelectorAll("[data-icon]")) {
  b.insertAdjacentHTML(
    "afterbegin",
    '<svg viewBox="0 0 24 24" fill="' +
      (b.dataset.icon === "play" ? "currentColor" : "none") +
      '" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="' +
      paths[b.dataset.icon] +
      '"/></svg>',
  );
}
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const btn = (a, t, c = "", id = "") =>
  '<button type="button" class="' +
  c +
  '" data-a="' +
  a +
  '" data-id="' +
  id +
  '">' +
  t +
  "</button>";
const row = (a, b) => '<div class="row">' + a + b + "</div>";
const select = (id, list, value) =>
  '<select id="' +
  id +
  '">' +
  list
    .map(
      (v, i) =>
        '<option value="' +
        i +
        '" ' +
        (i === value ? "selected" : "") +
        ">" +
        v +
        "</option>",
    )
    .join("") +
  "</select>";
const storage = localStorage;
let ws,
  profile,
  room,
  screen = "",
  mode = 0,
  invite,
  toastTimer,
  duplicate = false,
  context,
  lastPanel = "",
  lastChat = "",
  lastPhase = "",
  sound = Number(storage.volume ?? 0.42),
  low = storage.low === "yes";
const params = new URLSearchParams(location.search);
let resume = params.get("room") || sessionStorage.room;
let guest = sessionStorage.getItem("guest");
let tune = storage.tune !== "no";
const send = (type, props = {}) => {
  if (ws?.readyState === 1) ws.send(JSON.stringify({ type, ...props }));
};
controls(document.querySelector("canvas"), send, doAction);
function notice(msg) {
  $("notice").textContent = msg;
  $("notice").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("notice").hidden = true), 3200);
}
const extras = mount({
  panel,
  close,
  send,
  esc,
  btn,
  notice,
  profile: () => profile,
  room: () => room,
  screen: () => screen,
  editor,
  stats,
  refresh: () => drawRoom(),
});
const voice = voiceChat(send, notice, extras.muted);
$("voice").onclick = voice.toggle;
$("fold").onclick = () => {
  const folded = $("room").classList.toggle("fold");
  $("fold").setAttribute("aria-expanded", !folded);
};
function drawProfile() {
  $("avatar").textContent = "★";
  $("loot").textContent = "▣ " + tr("Kisten") + " · " + profile.chests.length;
  extras.refresh();
  $("name").textContent = profile.name;
  $("avatar").style.background = colors[profile.look[0]];
  $("level").textContent = "Lvl. " + (1 + Math.floor(profile.xp / 100));
  if (!room && screen !== "edit") preview(profile.look, profile.gear);
  if (screen === "friends") friends();
}
let retries = 0;
function connect() {
  ws = new WebSocket(location.origin.replace(/^http/, "ws"));
  ws.onopen = () => send("hello", { token: guest || storage.token, resume });
  ws.onerror = () => {
    $("status").classList.add("offline");
    $("status").textContent = "Server offline · Neuer Verbindungsversuch …";
  };
  ws.onclose = () => {
    voice.stop();
    if (!duplicate) {
      $("status").classList.add("offline");
      $("status").textContent = "Verbindung wird wiederhergestellt …";
      setTimeout(connect, 1250);
    }
  };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);

    if (m.moves) return moves(room, m.moves);
    if (m.drop != null) extras.drop(m.drop, m.coins);
    if (m.gifts?.length)
      notice(
        "✦ Geheimnis gelüftet · " +
          m.gifts
            .map((id) => byId[id]?.name)
            .filter(Boolean)
            .join(", "),
      );
    if (m.authenticated) {
      close();
      notice("✓ " + tr("Konto"));
    }
    if (m.loggedOut) {
      delete storage.token;
      delete sessionStorage.guest;
      location.reload();
      return;
    }
    if (
      m.duplicate &&
      (resume || storage.hasSeat) &&
      !duplicate &&
      retries++ < 12
    ) {
      return;
    }
    if (m.duplicate) {
      duplicate = true;
      panel(
        "Profil aktiv",
        "Dieses Profil spielt schon in einem anderen Tab. Du kannst hier mit einem eigenen Gastprofil mitspielen." +
          btn("guest", "Als Gast spielen", "primary"),
      );
      return;
    }
    if (m.signal) voice.signal(m.signal);
    if (m.token) {
      retries = 0;
      $("status").classList.remove("offline");
      if (guest) {
        guest = sessionStorage.guest = m.token;
      } else storage.token = m.token;
      $("status").textContent = guest ? "Online · Gast" : "Online";
    }
    if (m.profile) {
      profile = m.profile;
      items.splice(0, items.length, ...profile.owned);
      for (const it of items) byId[it.id] = it;
      drawProfile();
    }
    if (m.error) {
      notice(m.error);
      if (
        resume &&
        [
          "Raum nicht gefunden",
          "Die Partie läuft bereits",
          "Platz nicht verfügbar",
          "Raum voll",
        ].includes(m.error)
      ) {
        resume = null;
        sessionStorage.removeItem("room");
        exitRoom();
      }
    }
    if (m.invite) {
      invite = m.invite;
      notice(m.from + " lädt dich ein · " + invite);
      if (!room)
        panel(
          "Einladung",
          esc(m.from) + " · " + invite + btn("accept", "Beitreten", "primary"),
        );
    }
    if (m.list && screen === "play")
      $("rooms").innerHTML =
        m.list
          .map((q) =>
            btn(
              "enter",
              esc(q.name) + " · " + q.count + "/12",
              "",
              "" + q.code,
            ),
          )
          .join("") || "<small>Keine öffentliche Lobby verfügbar.</small>";
    if (m.room) {
      if (!room) {
        $("room").classList.toggle("fold", innerWidth / innerHeight < 1.09);
        close();
        history.replaceState(null, "", location.pathname);
      }
      if (room?.phase === "lobby" && m.room.phase !== "lobby") close();
      room = m.room;
      resume = sessionStorage.room = room.code;
      if (!guest) storage.hasSeat = "yes";
      drawRoom();
    }
    if (m.left) exitRoom();
  };
}
function exitRoom() {
  voice.stop();
  room = null;
  if (!guest) delete storage.hasSeat;
  resume = null;
  sessionStorage.removeItem("room");
  history.replaceState(null, "", location.pathname);
  $("room").hidden = true;
  $("menu").hidden = false;
  $("fade").style.opacity = 0;
  lastPanel = lastPhase = lastChat = "";
  $("hud").innerHTML = "";
  $("hud").dataset.markup = "";
  phaseKey = "";
  mix("home");
  update(null);
  drawProfile();
  close();
}
function close() {
  if (screen === "edit") preview(profile.look, profile.gear);
  $("panel").className = "";
  screen = "";
  $("overlay").hidden = true;
  $("overlay").className = "";
  $("panel").replaceChildren();
}
function panel(title, content, kind = "") {
  if (document.pointerLockElement) document.exitPointerLock();
  $("panel").className = "";
  screen = kind;

  $("overlay").hidden = false;
  $("overlay").className = kind === "edit" ? "editor" : "";
  $("panel").innerHTML =
    '<div class="list">' +
    row("<h1>" + title + "</h1>", btn("close", "×", "compact")) +
    content +
    "</div>";
}
function editor(id) {
  openLocker({ profile, preview, panel, send, esc, close }, id);
}
function friends() {
  panel(
    "Freunde",
    '<div>Deine ID <b class="code accent">' +
      profile.id +
      '</b></div><form id="friend"><input required maxlength="10" placeholder="Freundes-ID"><button>Anfragen</button></form>' +
      profile.contacts
        .map((c) =>
          row(
            "<span>" +
              esc(c.name) +
              (c.online ? " · online" : " · offline") +
              "</span>",
            profile.requests.includes(c.id)
              ? btn("friend", "Annehmen", "primary", c.id)
              : room && c.online
                ? btn("invite", "Einladen", "", c.id)
                : "",
          ),
        )
        .join("") +
      (!profile.contacts.length
        ? "<small>Mit einer Freundes-ID kannst du eine Anfrage senden.</small>"
        : ""),
    "friends",
  );
}
let lost = false;
const board = document.querySelector("canvas");
board.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  lost = true;
  if (room?.phase === "vote") drawRoom();
});
board.addEventListener("webglcontextrestored", () => {
  lost = false;
  if (room?.phase === "vote") drawRoom();
});
let showList = false,
  selected = "",
  phaseKey = "",
  lastCue = "",
  lastTick = "",
  lastIntro = "",
  privatelyShown = false;
const find = (id) => room?.players.find((q) => q.id === id);
const playerName = (id) => esc(find(id)?.name || "–");
const mine = () => find(profile.id);
const owns = () => room.host === profile.id;
const hud = $("hud");
window.addEventListener("resize", () => {
  if (room?.phase === "vote") drawRoom();
});
function pick(id) {
  if (
    room?.phase !== "vote" ||
    mine().voted ||
    mine().out ||
    !find(id) ||
    find(id).out ||
    id === profile.id
  )
    return;
  selected = id;
  cue("mark");
  drawRoom();
}
function stats() {
  const stat = profile.stats[0] || {};
  panel(
    "Profil",
    "<h2>" +
      esc(profile.name) +
      "</h2>" +
      row("Erfahrung", profile.xp + " XP") +
      row("Partien", stat.games || 0) +
      row("Siege", stat.wins || 0) +
      (profile.stats.double
        ? row(
            "Double Question",
            profile.stats.double.wins +
              " / " +
              profile.stats.double.games +
              " gewonnen",
          )
        : "") +
      '<button data-v="titles">Titel auswählen</button>' +
      btn("edit", "Spind"),
  );
}
function play() {
  panel(
    "Öffentliche Lobbys",
    '<div class="list" id="rooms">Suche …</div>' +
      btn("refresh", "Aktualisieren"),
    "play",
  );
  send("list");
}
function create() {
  panel(
    "Lobby erstellen",
    '<label class="toggle">Öffentlich sichtbar<input id="access" type="checkbox"></label><small>3–12 Spieler · Modus und Regeln wählst du in der Lobby.</small>' +
      btn("new", "Lobby öffnen", "primary"),
  );
}
function settingsForRound() {
  const r = room;
  const topics = ["Alle", ...r.topics, ...(r.customCount ? ["Eigene"] : [])];
  const toggle = (id, title, checked) =>
    `<label class="toggle"><span>${title}</span><input type="checkbox" id="${id}" ${checked ? "checked" : ""}></label>`;
  panel(
    "Spielregeln",
    `<div id="rules6">
 <div class="pair"><button data-mode="classic">♠ Impostor</button><button data-mode="double">♢ Double Question</button></div>
 <div id="questionRules">
 <p>Alle antworten gleichzeitig. Eine Person bekommt eine andere Frage.</p>
 <label>Thema ${select("qTheme", topics, topics.indexOf(r.topicQ))}</label>
 ${toggle("qKnown", "Rolle sofort erfahren", r.known)}
 <details><summary>Eigenes Paar hinzufügen (${r.customCount}/50)</summary>
 <p>Die Seiten wechseln zufällig. Beide Fragen brauchen denselben Antworttyp.</p>
 <input id="qFirst" placeholder="Erste Frage" maxlength="130"><input id="qSecond" placeholder="Zweite Frage" maxlength="130"></details>
 </div>
 ${toggle("qFinal", "Requisiten im Finale", r.showTools)}
 ${toggle("qLast", "Letzte Worte · 6 Sekunden", r.lastWords)}
 ${toggle("qChaos", "Chaos · kurze Antwortzeit", r.chaos)}
 <button class="primary" data-a="saveRules">Übernehmen</button></div>`,
    "rules6",
  );
  const choose = (mode) => {
    $("questionRules").hidden = mode !== "double";
    for (const button of document.querySelectorAll("[data-mode]")) {
      button.setAttribute("aria-pressed", button.dataset.mode === mode);
      button.onclick = () => choose(button.dataset.mode);
    }
  };
  choose(r.mode);
}
function boardView() {
  const r = room,
    rounds = [...(r.history || [])];
  if (!rounds.some((v) => v.round === r.round))
    rounds.push({
      round: r.round,
      question: r.publicQuestion,
      clues: r.clues,
      votes: [],
    });
  const records = rounds
    .map(
      (
        v,
      ) => `<section class="record"><h3>Runde ${v.round} · ${esc(v.question || "Hinweise")}</h3>
 ${v.clues.map((c) => row(playerName(c.id), "<b>" + esc(c.text || "–") + "</b>")).join("")}
 ${v.votes.length ? "<h4>Stimmen</h4>" + v.votes.map((c) => row(playerName(c.from), c.to === "skip" ? "Enthaltung" : "→ " + playerName(c.to))).join("") : ""}</section>`,
    )
    .join("");
  let summary = "";
  if (r.phase === "end") {
    const votes = rounds.flatMap((v) => v.votes),
      hits = votes.filter((v) => v.to === r.impostor);
    const ranking = r.players
      .map((p) => ({ p, n: votes.filter((v) => v.to === p.id).length }))
      .sort((a, b) => b.n - a.n);
    const longest = rounds
      .flatMap((v) => v.clues)
      .filter((c) => c.text)
      .sort((a, b) => b.text.length - a.text.length)[0];
    const detectives = [...new Set(hits.map((hit) => playerName(hit.from)))];
    summary = `<article class="record"><h3>Partie in Zahlen</h3>${detectives.length ? "<p>Richtig ermittelt · " + detectives.join(", ") + "</p>" : ""}<p>${hits.length} richtige Stimmen · ${rounds.filter((v) => v.reason === "tie").length} Gleichstände</p>
 ${
   ranking[0].n
     ? "<p>Am häufigsten verdächtigt · " +
       ranking
         .filter((q) => q.n === ranking[0].n)
         .map((q) => esc(q.p.name))
         .join(", ") +
       " (" +
       ranking[0].n +
       ")</p>"
     : ""
 }
 ${longest ? "<p>Längste Antwort · " + playerName(longest.id) + " „" + esc(longest.text) + "“</p>" : ""}</article>`;
  }
  panel("Detektivtafel", summary + records, "records");
}
function roster() {
  const r = room;
  const ready = r.players.filter((p) => p.ready && p.online).length;

  return (
    '<aside class="lobby glass"><small class="caps">Raumcode</small><div class="row"><strong class="code">' +
    r.code +
    "</strong>" +
    btn("copy", "Link kopieren", "minor") +
    "</div>" +
    '<div class="row"><b>' +
    (r.mode === "double" ? "♢ Double Question" : "♠ Impostor") +
    "</b>" +
    (owns() ? btn("rules6", "Modus & Regeln", "minor") : "") +
    '</div><div class="row"><b>Kategorie</b>' +
    (r.mode === "double"
      ? esc(r.topicQ)
      : owns()
        ? btn("categories", esc(r.topic) + "　⌄", "minor")
        : esc(r.topic)) +
    "</div>" +
    '<div class="row"><small>' +
    ready +
    " / " +
    r.players.length +
    " bereit</small><small>" +
    r.players.length +
    " / 12 Plätze</small></div>" +
    '<div class="roster">' +
    r.players
      .map(
        (q) =>
          '<div class="row"><span class="player"><i style="background:' +
          colors[q.look[0]] +
          '"></i>' +
          esc(q.name) +
          (q.id === r.host ? ' <b title="Host">♛</b>' : "") +
          "</span>" +
          (!q.online
            ? "offline"
            : q.ready
              ? '<b class="ready">✓</b>'
              : "<small>…</small>") +
          "</div>",
      )
      .join("") +
    "</div>" +
    '<div class="pair">' +
    btn("edit", "Spind") +
    btn("settings", "Kamera") +
    '</div><div class="pair">' +
    btn("friends", "Freunde") +
    btn("manage", "Spieler") +
    '</div></aside><form class="glass" id="lobbyChat"><div>' +
    r.chat
      .slice(-2)
      .map(([n, t]) => "<p><b>" + esc(n) + "</b> " + esc(t) + "</p>")
      .join("") +
    '</div><input id="lobbyText" placeholder="Enter · Chat" maxlength="110"></form>' +
    '<div class="dock glass">' +
    btn(
      "ready",
      mine().ready ? "✓ Bereit" : "Bereit",
      mine().ready ? "" : "primary",
    ) +
    (owns()
      ? '<button data-a="start" ' +
        (ready === r.players.length && ready >= 3
          ? 'class="primary"'
          : "disabled") +
        ">" +
        (r.players.length < 3 ? "Ab 3 Spielern" : "Spiel starten") +
        "</button>"
      : "") +
    "</div>"
  );
}
function secret() {
  return (
    '<div class="identity ' +
    (room.role === "Impostor" ? "red" : "") +
    '"><small class="caps">Nur für dich</small><div class="seal">' +
    (room.role === "Impostor" ? "♠" : "♢") +
    "</div><h1>" +
    room.role +
    "</h1><p>" +
    esc(room.category) +
    "</p><strong>" +
    esc(room.publicQuestion || room.word || "Du kennst nur die Kategorie.") +
    "</strong></div>"
  );
}
const hints = () =>
  '<aside class="clues glass">' +
  (room.publicQuestion
    ? "<strong>" + esc(room.publicQuestion) + "</strong>"
    : '<small class="caps">Hinweise</small>') +
  room.clues
    .map(
      (c) =>
        '<div class="row"><span>' +
        playerName(c.id) +
        "</span><b>" +
        esc(c.text || "–") +
        "</b></div>",
    )
    .join("") +
  "</aside>";
function drawRoom() {
  if (room?.phase !== "lobby" && document.pointerLockElement)
    document.exitPointerLock();
  const r = room;
  if (!r) return;
  const key = r.code + "-" + r.seq,
    changed = key !== phaseKey;
  const p = mine(),
    name = r.phase;
  if (changed) {
    if (name === "victory" && r.unlocks?.some((i) => byId[i]?.name))
      notice(
        "✦ Geheimnis gelüftet · " +
          r.unlocks.map((id) => byId[id].name).join(", "),
      );
    lastIntro = "";
    phaseKey = key;
    selected = "";
    showList = false;
    lastCue = "";
    privatelyShown = false;
    if (screen) close();
    mix(name);
    cue(
      name === "verdict" && r.caught
        ? "caught"
        : name === "verdict" && !r.removed
          ? "relief"
          : name === "role" && r.role === "Impostor"
            ? "Impostor"
            : name === "victory"
              ? r.winner
              : name,
    );
  }
  $("menu").hidden = true;
  $("room").hidden = false;
  $("room").dataset.phase = name;
  $("fold").setAttribute(
    "aria-expanded",
    !$("room").classList.contains("fold"),
  );
  $("fold").hidden = name !== "lobby";
  $("tools").hidden = [
    "role",
    "arrival",
    "victory",
    "intro",
    "verdict",
    "reveal",
  ].includes(name);
  $("voice").textContent = p.voice
    ? p.speaking
      ? "Mic · An"
      : "Mic · Pause"
    : "Mic · Aus";
  voice.sync(r, p.id);
  update(r, p.id, selected, pick);
  const top = (title) =>
    '<div class="phase glass"><small>RUNDE ' +
    r.round +
    "</small><b>" +
    title +
    '</b><strong id="timer"></strong></div>';
  let html = "";
  if (name === "lobby")
    html = roster() + btn("gestures", "G · Emotes", "gestureBtn");
  if (name === "lobby" && p.gear[10])
    html +=
      '<div class="props6">' +
      btn("prop", p.drawn ? "Q · Ablegen" : "Q · Ziehen", "", "draw") +
      btn("prop", "F · Einsatz", "", "use") +
      btn("prop", "I · Prüfen", "", "inspect") +
      '<small id="range6"></small></div>';
  if (name === "answer") {
    html =
      top("Double Question") +
      `<section class="envelope glass">
    <small>${p.out ? "Zuschauer" : r.role ? esc(r.role) : "Nur für dich"}</small>
    <h2>${esc(r.question || "Die anderen antworten …")}</h2>
    ${p.out ? "" : r.submitted ? "<p>Antwort versiegelt · Wir warten auf die anderen</p>" : '<form id="answer"><input required maxlength="80" autocomplete="off" placeholder="Deine Antwort"><button class="primary">Abgeben</button></form>'}
    </section>`;
  }
  if (name === "last")
    html =
      top("Letzte Worte") +
      '<div class="dock glass goodbye">' +
      playerName(r.removed) +
      (r.farewell
        ? " „" + esc(r.farewell) + "“"
        : r.removed === p.id
          ? '<form id="farewell"><input maxlength="90" placeholder="Letzte Worte …"><button>Senden</button></form>'
          : " hat das Wort") +
      "</div>";
  if (name === "arrival")
    html = '<div class="intro"><div id="caption"></div></div>';
  if (name === "intro")
    html = '<div class="intro"><div id="caption"></div></div>';
  if (name === "role") html = '<div class="veil">' + secret() + "</div>";
  if (name === "hint") {
    const turn = r.turn === p.id;
    html =
      top(turn ? "Dein Hinweis" : "Hinweis") +
      '<div class="starName"><small class="caps">' +
      esc(r.category) +
      "</small><h2>" +
      playerName(r.turn) +
      "</h2></div>" +
      (turn
        ? '<form class="dock glass" id="hint"><input maxlength="32" autocomplete="off" placeholder="Ein Wort" required><button class="primary">Senden</button></form>'
        : '<div class="dock glass">' +
          (p.out ? "Du schaust zu" : "Warte auf den Hinweis …") +
          "</div>") +
      (r.clues.length ? hints() : "");
  }
  if (name === "discuss")
    html =
      top("Diskussion") +
      hints() +
      '<section class="conversation glass"><div id="messages"></div>' +
      (p.out
        ? ""
        : '<div class="reactions">' +
          reactions.map((x, i) => btn("react", x, "", i)).join("") +
          "</div>") +
      (p.out
        ? "<small>Du schaust zu</small>"
        : '<form id="chat"><input placeholder="Diskutieren …" maxlength="150" autocomplete="off" required><button aria-label="Senden">➤</button></form>') +
      "</section>";
  if (name === "vote") {
    const list =
      lost ||
      showList ||
      matchMedia("(pointer:coarse),(max-width:900px),(max-height:550px)")
        .matches;
    html =
      top("Abstimmung") +
      (list && !p.voted && !p.out
        ? '<div class="ballot glass">' +
          r.players
            .map((q, i) =>
              q.id === p.id || q.out
                ? ""
                : '<button data-a="candidate" aria-pressed="' +
                  (q.id === selected) +
                  '" data-id="' +
                  q.id +
                  '"><b style="color:' +
                  colors[q.look[0]] +
                  '">' +
                  (i + 1) +
                  "</b><span>" +
                  esc(q.name) +
                  "<small>" +
                  esc(r.clues.find((c) => c.id === q.id)?.text || "–") +
                  "</small></span></button>",
            )
            .join("") +
          "</div>"
        : hints()) +
      '<div class="dock glass">' +
      (p.out
        ? "Du schaust zu"
        : p.voted
          ? "✓ Stimme abgegeben"
          : (selected
              ? "<strong>" +
                playerName(selected) +
                "</strong>" +
                btn("confirmVote", "Bestätigen", "primary")
              : list
                ? ""
                : btn("votelist", "Spielerliste")) +
            btn("skipVote", "Überspringen")) +
      "</div>";
  }
  if (["hint", "discuss", "vote"].includes(name)) {
    const label =
      name === "discuss" && r.mode === "double" ? r.role : "Meine Rolle";
    html += btn("peek", esc(label), "peek");
  }
  if (name === "discuss")
    html += '<button class="case6" data-a="board">Detektivtafel</button>';
  if (name === "reveal")
    html =
      '<aside class="clues glass" id="ballots"></aside><div class="dock glass" id="reveal"></div><div id="story"></div>';
  if (name === "verdict" || name === "victory") {
    const red =
      (name === "verdict" && r.caught) ||
      (name === "victory" && r.winner === "Impostor");
    const title =
      name === "victory"
        ? r.winner === "Impostor"
          ? "Impostor gewinnt"
          : "Zivilisten gewinnen"
        : r.removed
          ? r.caught
            ? "Impostor"
            : "Zivilist"
          : r.reason === "tie"
            ? "Gleichstand"
            : "Keine Entscheidung";
    const sub =
      name === "victory"
        ? r.winner === "Impostor"
          ? playerName(r.impostor) + " hat euch getäuscht"
          : "Gemeinsam habt ihr den Impostor entlarvt"
        : r.removed
          ? r.caught
            ? "Ihr habt ihn entlarvt!"
            : "Ihr habt einen Unschuldigen gewählt."
          : "Niemand scheidet aus.";
    html =
      '<div class="intro"><div id="story" class="' +
      (red ? "crimson" : name === "verdict" ? "blue" : "") +
      '"><h2>' +
      title +
      "</h2>" +
      sub +
      "</div></div>";
  }
  if (name === "end")
    html =
      '<div class="winner ' +
      (r.winner === "Impostor" ? "red" : "") +
      '"><small class="caps">Partie beendet</small><h1>' +
      r.winner +
      (r.winner === "Impostor" ? " gewinnt" : " gewinnen") +
      "</h1>" +
      (r.removed && r.removed !== r.impostor
        ? "<p>" + playerName(r.removed) + " · Zivilist</p>"
        : "") +
      '</div><div class="dock glass outcome"><span>Impostor　<b>' +
      playerName(r.impostor) +
      "</b>" +
      " · " +
      esc(r.category) +
      " · <b>" +
      (r.mode === "double" ? "Impostor-Frage · " : "") +
      esc(r.solution) +
      "</b>" +
      " · " +
      r.round +
      " Rd." +
      (r.gained ? " · +" + r.gained + " XP" : "") +
      "</span>" +
      '<div class="xpLine">Level ' +
      (1 + Math.floor(profile.xp / 100)) +
      " · " +
      (profile.xp % 100) +
      ' / 100 XP<progress max="100" value="' +
      (profile.xp % 100) +
      '"></progress></div>' +
      (r.prizes?.length
        ? "<small>▣ " + r.prizes.map((i) => boxes[i]).join(" · ") + "</small>"
        : "") +
      (r.unlocks?.some((i) => byId[i]?.name)
        ? "<b>✦ " +
          r.unlocks
            .map((i) => byId[i]?.name)
            .filter(Boolean)
            .join(" · ") +
          "</b>"
        : "") +
      (r.labels?.length
        ? '<div class="awards">' +
          r.labels.map((t) => "<span>" + esc(t) + "</span>").join("") +
          "</div>"
        : "") +
      btn("board", "Highlights & Tafel", "minor") +
      (r.votes?.length ? btn("results", "Stimmen ansehen", "minor") : "") +
      (owns()
        ? '<div class="pair">' +
          btn("again", "Revanche", "primary") +
          btn("lobby", "Zur Lobby") +
          "</div>"
        : "<small>Der Host entscheidet über die Revanche.</small>") +
      "</div>";
  const input = hud.querySelector("input"),
    draftText = changed ? "" : input?.value,
    focus = input && input === document.activeElement;
  const ballotY = hud.querySelector(".ballot")?.scrollTop || 0;
  const scroll = hud.querySelector(".roster")?.scrollTop || 0;
  if (hud.dataset.markup !== html || changed) {
    hud.innerHTML = html;
    hud.dataset.markup = html;
    if (hud.querySelector(".ballot"))
      hud.querySelector(".ballot").scrollTop = ballotY;
    const next = hud.querySelector("input");
    if (next && draftText) next.value = draftText;
    if (
      next &&
      (focus ||
        (changed && name === "hint" && !matchMedia("(pointer:coarse)").matches))
    )
      next.focus({ preventScroll: true });
    if (hud.querySelector(".roster"))
      hud.querySelector(".roster").scrollTop = scroll;
  }
  if (name === "discuss") {
    const m = $("messages");
    m.innerHTML = r.chat
      .map(([n, t]) => "<p><b>" + esc(n) + "</b> " + esc(t) + "</p>")
      .join("");
    m.scrollTop = m.scrollHeight;
  }
  timeline();
}
function timeline() {
  if (!room) return;
  const ms = elapsed(),
    info = shot();
  const remaining = Math.max(
    0,
    Math.ceil((room.until - room.since - ms) / 1000),
  );
  if (room.phase === "verdict" && room.performer && $("story")) {
    const story = $("story");
    if (ms < 2000 && !story.dataset.verdict) {
      story.dataset.verdict = story.innerHTML;
      story.innerHTML =
        "<h2>" +
        playerName(room.performer) +
        "</h2>" +
        esc(byId[find(room.performer)?.gear[10]]?.name || "Finale");
    } else if (ms >= 2000 && story.dataset.verdict) {
      story.innerHTML = story.dataset.verdict;
      delete story.dataset.verdict;
    }
  }
  if (room.phase === "discuss") {
    const disabled = room.since + ms - mine().reaction?.at < 4000;
    document
      .querySelectorAll(".reactions button")
      .forEach((b) => (b.disabled = disabled));
  }
  if ($("timer")) {
    $("timer").textContent = remaining + " s";
    if (remaining > 0 && remaining <= 5 && lastTick !== phaseKey + remaining) {
      cue("tick");
      lastTick = phaseKey + remaining;
    }
  }
  $("fade").style.opacity = info.fade || 0;
  if (room.phase === "arrival") {
    const i = Math.floor(ms / 1000);
    if (lastCue !== String(i)) {
      lastCue = String(i);
      if (i <= 2) cue("tick");
      if (i === 3) cue("chime");
      if (i === 5) cue("door");
      $("caption").innerHTML =
        i < 3
          ? '<small class="caps">Der Salon öffnet</small><h1>' +
            (3 - i) +
            "</h1>"
          : "";
    }
  }
  if (room.phase === "intro") {
    const id = info.focus;
    const value = id
      ? '<small class="caps">Am Tisch</small><h1>' + playerName(id) + "</h1>"
      : info.end
        ? '<small class="caps">Suspect Party</small><h1>Das Spiel beginnt</h1>'
        : "";
    if (value !== lastIntro) {
      $("caption").innerHTML = value;
      lastIntro = value;
    }
  }
  if (room.phase === "reveal") {
    const a = info.plan,
      story = $("story"),
      b = info.vote;
    $("ballots").hidden = !info.visible || !!info.focus;
    $("reveal").hidden = !b;
    const line = (v) =>
      playerName(v.from) +
      "　→　" +
      (v.to === "skip" ? "Enthaltung" : playerName(v.to));
    const key = info.question ? "decision" : info.focus || b?.from || "wait";
    if (lastCue !== key) {
      lastCue = key;
      story.innerHTML = info.question
        ? "<h2>" +
          playerName(info.focus) +
          " wurde gewählt</h2>War es die richtige Entscheidung?"
        : info.focus
          ? "<h2>" + playerName(info.focus) + "</h2>"
          : ms < a.first
            ? "<h2>Die Entscheidung ist gefallen</h2>"
            : "";
      story.hidden = !story.innerHTML;
      if (b) {
        cue("beam");
        $("reveal").innerHTML = line(b);
      }
      $("ballots").innerHTML = room.votes
        .slice(0, info.visible)
        .map((v) => "<p>" + line(v) + "</p>")
        .join("");
      $("ballots").scrollTop = $("ballots").scrollHeight;
    }
    if (ms < a.total - 1520 && ms > +(story.dataset.next || 0)) {
      cue("heart");
      story.dataset.next = ms + 950 - (560 * ms) / a.total;
    }
  }
  if (
    room.phase === "verdict" &&
    room.removed &&
    !room.caught &&
    ms > (room.performer ? 4180 : 2390) &&
    room.players.filter((q) => !q.out).length > 2
  )
    $("story").innerHTML = "<h2>Der Impostor ist noch unter euch</h2>";
  if (room.phase === "end") hud.classList.toggle("finale", ms > 3000);
  else hud.classList.remove("finale");
}
setInterval(timeline, 60);

function doAction(a, id) {
  switch (a) {
    case "rules6":
      return settingsForRound();
    case "board":
      return boardView();
    case "prop":
      return send("prop", { kind: id });
    case "saveRules": {
      const double = !$("questionRules").hidden;
      const first = double ? $("qFirst").value.trim() : "",
        second = double ? $("qSecond").value.trim() : "";
      if ((first || second) && (!first || !second || first === second))
        return notice("Bitte beide Fragen unterschiedlich ausfüllen");
      send("setup", {
        mode: double ? "double" : "classic",
        topic: $("qTheme").selectedOptions[0].textContent,
        known: $("qKnown").checked,
        lastWords: $("qLast").checked,
        showTools: $("qFinal").checked,
        chaos: $("qChaos").checked,
        first,
        second,
      });
      return close();
    }
    case "react":
      return send("react", { index: +id });
    case "gestures": {
      if (room?.phase !== "lobby") return;
      const fav = profile.gear[7] ?? 275,
        choices = profile.inventory
          .filter((i) => byId[i]?.slot === 7)
          .sort((a, b) => Number(b === fav) - Number(a === fav));
      panel(
        "Emotes",
        '<div class="orbit">' +
          choices
            .map(
              (i, n) =>
                '<button data-a="perform" data-id="' +
                i +
                '" style="--a:' +
                (n * 360) / choices.length +
                'deg"><img src="' +
                byId[i].image +
                '" >' +
                (fav === i ? "★ " : "") +
                byId[i].name +
                "</button>",
            )
            .join("") +
          "</div>",
        "gestures",
      );
      return;
    }
    case "perform":
      send("gesture", { id: +id });
      return close();
    case "close":
      return close();
    case "play":
      return play();
    case "create":
      return create();
    case "new":
      return send("create", { public: $("access").checked });
    case "refresh":
      return send("list");
    case "enter":
      return send("join", { code: id });
    case "accept":
      return send("join", { code: invite });
    case "join":
      panel(
        "Lobby beitreten",
        '<form id="joinForm"><input required maxlength="6" minlength="6" placeholder="Raumcode" class="code" autocomplete="off"><button class="primary">Beitreten</button></form>',
      );
      $("joinForm").firstChild.focus();
      return;
    case "edit":
      return editor();
    case "results":
      if (room?.phase === "end")
        panel(
          "Letzte Abstimmung",
          room.votes
            .map((v) =>
              row(
                playerName(v.from),
                v.to === "skip" ? "Enthaltung" : "→ " + playerName(v.to),
              ),
            )
            .join(""),
        );
      return;
    case "stats":
      return stats();
    case "friends":
      friends();
      return send("profile");
    case "friend":
    case "invite":
    case "transfer":
      send(a, { id });
      return close();
    case "categories":
      return panel(
        "Kategorie",
        '<div class="grid">' +
          ["Alle", ...Object.keys(profile.totals)]
            .map((t) =>
              btn("topic", esc(t), room.topic === t ? "primary" : "", t),
            )
            .join("") +
          "</div>",
      );
    case "topic":
      send("category", { value: id });
      return close();
    case "manage":
      return panel(
        "Spieler",
        room.players
          .map((q) =>
            row(
              esc(q.name),
              owns() && q.id !== profile.id && q.online
                ? btn("transfer", "Host übergeben", "", q.id)
                : q.id === room.host
                  ? "♛"
                  : "",
            ),
          )
          .join("") + '<button data-v="social">Stummschalten & melden</button>',
      );
    case "peek":
      return panel("Meine Rolle", secret());
    case "candidate":
      return pick(id);
    case "votelist":
      showList = true;
      return drawRoom();
    case "confirmVote":
    case "skipVote":
      return send("vote", {
        seq: room.seq,
        id: a === "skipVote" ? "skip" : selected,
      });
      return send(a, { id });
    case "settings":
      panel(
        "Einstellungen",
        '<label>Mausempfindlichkeit<input type="range" min=".25" max="2.5" step=".05" id="sensitivity" value="' +
          (storage.sensitivity || 1) +
          '"></label>' +
          `<label>Sichtfeld · Lobby<input type="range" min="-6" max="10" id="viewAngle" value="${+storage.viewAngle || 0}"></label>
          <label class="toggle"><span>Ruhige Kamera</span><input type="checkbox" id="comfort" ${storage.comfort === "on" ? "checked" : ""}></label>` +
          "<label>Sprache" +
          select("language", ["Deutsch", "English", "Español"], language) +
          "</label><label>Grafik" +
          select(
            "graphics",
            ["Niedrig", "Mittel", "Hoch", "Ultra"],
            Number(storage.graphics ?? 2),
          ) +
          '</label><label class="toggle"><span>Schatten</span><input type="checkbox" id="shadows" ' +
          (storage.shadows !== "off" ? "checked" : "") +
          '></label><label>Renderauflösung<input type="range" min=".5" max="1.25" step=".05" id="scale" value="' +
          (storage.scale || 1) +
          '"></label><label>Effekte<input id="volume" type="range" min="0" max="1" step=".05" value="' +
          sound +
          `"></label><label>Musiklautstärke<input id="scoreVolume" type="range" min="0" max="1" step=".05" value="${Number(storage.scoreVolume ?? sound)}"></label><label>Sprachchat<input id="voiceVolume" type="range" min="0" max="1" step=".05" value="${Number(storage.voiceVolume ?? 1)}"></label><label>Musik` +
          select("tune", ["Aus", "An"], +tune) +
          "</label>",
      );
      return;
    case "copy": {
      const link = location.origin + "/?room=" + room.code;
      if (navigator.clipboard)
        return navigator.clipboard
          .writeText(link)
          .then(() => notice("Link kopiert"))
          .catch(() => prompt("Einladungslink", link));
      return prompt("Einladungslink", link);
    }
    case "leave":
      return panel("Raum verlassen?", btn("confirm", "Verlassen", "primary"));
    case "confirm":
      close();
      return send("leave");
    default:
      send(a);
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.a === "guest") {
    sessionStorage.guest = "new";
    location.reload();
    return;
  }
  if (b.dataset.a && profile) doAction(b.dataset.a, b.dataset.id);
});
document.addEventListener("change", (e) => {
  const { id, value } = e.target;
  if (id === "comfort") storage.comfort = e.target.checked ? "on" : "off";
  if (id === "scoreVolume" || id === "voiceVolume" || id === "viewAngle") {
    storage[id] = value;
    mix();
    if (id === "voiceVolume")
      for (const a of document.querySelectorAll("audio.voicePeer"))
        a.volume = +value;
  }
  if (id === "sensitivity") storage.sensitivity = value;
  if (id === "language") {
    storage.language = value;
    location.reload();
    return;
  }
  if (["scale", "graphics", "shadows"].includes(id)) {
    storage[id] = id === "shadows" ? (e.target.checked ? "on" : "off") : value;
    if (id === "graphics") {
      storage.shadows = value === "0" ? "off" : "on";
      $("shadows").checked = value !== "0";
    }
    quality(storage.graphics === "0");
  }

  if (id === "volume") {
    storage.scoreVolume ??= String(sound);
    sound = +value;
    storage.volume = sound;
    mix();
    cue("mark");
  }
  if (id === "tune") {
    tune = value === "1";
    storage.tune = tune ? "yes" : "no";
    mix();
  }
});
document.addEventListener("pointerdown", unlock, { capture: true });
document.addEventListener("keydown", (e) => {
  unlock();
  if (
    room?.phase === "lobby" &&
    !e.repeat &&
    !screen &&
    !e.target.matches("input,textarea,select") &&
    mine()?.gear[10]
  ) {
    const kind = { KeyQ: "draw", KeyF: "use", KeyI: "inspect" }[e.code];
    if (kind) send("prop", { kind });
  }
  if (
    e.code === "KeyG" &&
    !e.repeat &&
    !screen &&
    room?.phase === "lobby" &&
    !e.target.matches("input,textarea,select")
  )
    doAction("gestures");
  if (e.key === "Escape" && !duplicate) close();
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const input = e.target.querySelector("input");
  const value = input.value.trim();
  if (e.target.id === "lobbyChat") {
    send("say", { text: value });
    input.blur();
  }
  if (e.target.id === "friend") send("friend", { id: value });
  if (e.target.id === "joinForm") send("join", { code: value });
  if (["answer", "farewell"].includes(e.target.id))
    send(e.target.id, { text: value, seq: room.seq });
  if (e.target.id === "hint") send("hint", { text: value, seq: room.seq });
  if (e.target.id === "chat") {
    send("chat", { text: value });
    input.value = "";
  }
});
quality(storage.graphics === "0");
preview(defaultLook);
connect();
