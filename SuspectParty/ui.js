import {
  modes,
  maps,
  colors,
  cosmetics,
  defaultLook,
  padNames,
} from "./shared.js";
import {
  preview,
  quality,
  update,
  snapshot,
  groove,
  nearestSpot,
} from "./world.js";
import { voiceChat } from "./voice.js";
import { mount } from "./expansion.js";
import { items, boxes } from "./party.js";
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
  draft,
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
let tune = storage.tune === "yes",
  beatIndex = 0;
const bass = [
  147, 0, 220, 294, 0, 220, 165, 0, 131, 0, 196, 262, 0, 196, 165, 196,
];
setInterval(() => {
  if (!tune || !context || document.hidden || (room && room.phase !== "lobby"))
    return;
  const f = bass[beatIndex++ % bass.length];
  if (f) beep(f, 0.29, 0, 0.32);
  if (beatIndex % 4 === 1) beep(f * 4, 0.31, 0.13, 0.11);
}, 230);
const send = (type, props = {}) => {
  if (ws?.readyState === 1) ws.send(JSON.stringify({ type, ...props }));
};
function beep(f = 550, length = 0.12, delay = 0, level = 1) {
  if (!context || !sound) return;
  const osc = context.createOscillator(),
    gain = context.createGain(),
    now = context.currentTime + delay;
  osc.type = "sine";
  osc.frequency.value = f;
  osc.connect(gain);
  gain.connect(context.destination);
  gain.gain.setValueAtTime(sound * sound * 0.24 * level, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
  osc.start(now);
  osc.stop(now + length);
}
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
  pickMode: (i) => {
    mode = i;
    create();
  },
  refresh: () => {
    lastChat = "";
    drawRoom();
  },
});
const voice = voiceChat(send, notice, extras.muted);
$("voice").onclick = voice.toggle;
$("fold").onclick = () => $("room").classList.toggle("fold");
function drawProfile() {
  $("avatar").textContent = items[profile.gear[22]]?.name || "★";
  document.querySelector(".user").style.background =
    items[profile.gear[21]]?.color || "";
  $("loot").textContent = "▣ " + tr("Kisten") + " · " + profile.chests.length;
  extras.refresh();
  $("name").textContent = profile.name;
  $("avatar").style.background = colors[profile.look[0]];
  $("level").textContent = "Lvl. " + (1 + Math.floor(profile.xp / 100));
  if (!room && !["wardrobe", "edit"].includes(screen))
    preview(profile.look, profile.gear);
  if (screen === "friends") friends();
}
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
      $("status").textContent = "Verbindung wird wiederhergestellt …";
      setTimeout(connect, 1250);
    }
  };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.imported != null) notice(m.imported + " Figuren importiert");
    if (m.drop != null) extras.drop(m.drop);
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
      $("status").classList.remove("offline");
      if (guest) {
        guest = sessionStorage.guest = m.token;
      } else storage.token = m.token;
      $("status").textContent = guest ? "Online · Gast" : "Online";
    }
    if (m.profile) {
      profile = m.profile;
      drawProfile();
    }
    if (m.error) {
      notice(m.error);
      if (m.error === "Raum nicht gefunden") {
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
              esc(q.name) +
                " · " +
                modes[q.mode][0] +
                " · " +
                q.count +
                "/" +
                q.capacity,
              "",
              q.code,
            ),
          )
          .join("") ||
        "<small>Gerade ist keine öffentliche Lobby frei.</small>";
    if (m.room) {
      if (!room) {
        close();
        history.replaceState(null, "", location.pathname);
      }
      if (room?.phase === "lobby" && m.room.phase !== "lobby") close();
      room = m.room;
      resume = sessionStorage.room = room.code;
      drawRoom();
    }
    if (m.poses) {
      snapshot(m);
      if (room?.phase === "lobby") {
        const spot = nearestSpot();
        $("interact").hidden = !spot;
        if (spot) $("interact").textContent = "E · " + spot[0];
      } else $("interact").hidden = true;
    }
    if (m.left) exitRoom();
  };
}
function exitRoom() {
  voice.stop();
  room = null;
  resume = null;
  sessionStorage.removeItem("room");
  history.replaceState(null, "", location.pathname);
  $("room").hidden = true;
  $("menu").hidden = false;
  lastPanel = lastPhase = lastChat = "";
  $("messages").replaceChildren();
  update(null);
  drawProfile();
  close();
}
function close() {
  if (["edit", "wardrobe"].includes(screen))
    preview(profile.look, profile.gear);
  $("panel").className = "";
  screen = "";
  $("overlay").hidden = true;
  $("overlay").className = "";
  $("panel").replaceChildren();
}
function panel(title, content, kind = "") {
  $("panel").className = "";
  screen = kind;
  release();
  $("overlay").hidden = false;
  $("overlay").className = kind === "edit" ? "editor" : "";
  $("panel").innerHTML =
    '<div class="list">' +
    row("<h1>" + title + "</h1>", btn("close", "×", "compact")) +
    content +
    "</div>";
}
function editor() {
  panel(
    "Umkleide",
    '<button data-v="catalog">✦ Inventar · ' +
      profile.inventory.length +
      " / " +
      items.length +
      '</button><input id="nick" aria-label="Spielername" maxlength="16" value="' +
      esc(profile.name) +
      '"><div class="wrap">' +
      colors
        .map(
          (c, i) =>
            '<button aria-label="Farbe ' +
            i +
            '" style="background:' +
            c +
            '" data-a="color" data-id="' +
            i +
            '" class="swatch ' +
            (i === draft[0] ? "active" : "") +
            '"></button>',
        )
        .join("") +
      '</div><div class="grid">' +
      cosmetics
        .map(
          ([name, ...list], i) =>
            "<label>" +
            name +
            select("look" + (i + 1), list, draft[i + 1]) +
            "</label>",
        )
        .join("") +
      "</div><small>Zum Drehen die Figur ziehen · " +
      profile.xp +
      ' XP</small><div class="pair">' +
      btn("dance", "Tanzen") +
      btn("save", "Speichern", "primary") +
      "</div>",
    "edit",
  );
  $("nick").disabled = !!profile.login;
  for (const opt of $("look11").options)
    opt.disabled = profile.xp < [0, 0, 100, 250][opt.value];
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
function stats() {
  const games = Object.values(profile.stats).reduce((n, s) => n + s.games, 0);
  const wins = Object.values(profile.stats).reduce((n, s) => n + s.wins, 0);
  panel(
    "Statistiken",
    '<div class="pair"><button data-v="account">Konto</button><button data-v="titles">Titel</button></div><h2>' +
      esc(profile.name) +
      " · " +
      profile.xp +
      ' XP</h2><progress max="100" value="' +
      (profile.xp % 100) +
      '"></progress><p>' +
      games +
      " Spiele · " +
      wins +
      " Siege</p>" +
      modes
        .slice(0, 10)
        .map(([v], i) =>
          row(
            v,
            (profile.stats[i]?.wins || 0) +
              " / " +
              (profile.stats[i]?.games || 0) +
              " gewonnen",
          ),
        )
        .join("") +
      "<h3>Erfolge</h3>" +
      [
        [games, "Premiere · Eine Partie spielen"],
        [wins, "Glückskatze · Erster Sieg"],
        [
          Object.keys(profile.stats).length >= 5,
          "Allrounder · Fünf Modi spielen",
        ],
        [profile.xp >= 100, "Königskostüm · 100 XP"],
        [profile.xp >= 250, "Kosmoskostüm · 250 XP"],
      ]
        .map(
          ([yes, v]) =>
            '<span class="' +
            (yes ? "ok" : "small") +
            '">' +
            (yes ? "★ " : "☆ ") +
            v +
            "</span>",
        )
        .join(""),
  );
}
function play() {
  panel(
    "Spielen",
    '<div class="pair">' +
      btn("create", "Lobby erstellen", "primary") +
      btn("join", "Code eingeben") +
      "</div>" +
      row(
        "<h3>Öffentliche Lobbys</h3>",
        btn("refresh", "Aktualisieren", "compact"),
      ) +
      '<div class="list" id="rooms"></div>',
    "play",
  );
  send("list");
}
function create() {
  panel(
    "Lobby erstellen",
    "<h2>" +
      tr(modes[mode][0]) +
      '</h2><label class="toggle"><span>Öffentlich</span><input id="access" type="checkbox"></label>' +
      "<small>3–12 Spieler · Weitere Regeln in der Lobby</small>" +
      btn("new", "Lobby öffnen", "primary"),
  );
}
function doAction(a, id) {
  switch (a) {
    case "close":
      return close();
    case "play":
      return play();
    case "create":
      return create();
    case "new":
      return send("create", {
        mode,
        public: $("access").checked,
      });
    case "refresh":
      return send("list");
    case "enter":
      return send("join", { code: id });
    case "accept":
      return send("join", { code: invite });
    case "join":
      panel(
        "Lobby beitreten",
        '<form id="joinForm"><input required minlength="6" maxlength="6" placeholder="Raumcode" class="code"><button class="primary">Beitreten</button></form><label><input id="watch" type="checkbox" style="width:auto"> Als Zuschauer</label>',
      );
      $("joinForm").firstChild.focus();
      return;
    case "edit":
      draft = [...profile.look];
      return editor();
    case "save":
      send("edit", { look: draft, name: $("nick").value });
      return close();
    case "dance":
      groove();
      return send("dance");
    case "color":
      draft[0] = +id;
      document
        .querySelectorAll(".swatch")
        .forEach((el, i) => el.classList.toggle("active", i === +id));
      return preview(draft, profile.gear);
    case "stats":
      return stats();
    case "friends":
      friends();
      return send("profile");
    case "friend":
    case "invite":
    case "vote":
      return send(a, { id });
    case "settings":
      panel(
        "Einstellungen",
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
          '"></label><label>Sound<input id="volume" type="range" min="0" max="1" step=".05" value="' +
          sound +
          '"></label><label>Musik' +
          select("tune", ["Aus", "An"], +tune) +
          "</label><small>WASD · Leertaste · E · G Emotes · T Tanz · Enter Chat</small>",
      );
      return;
    case "modes":
      return extras.dispatch("showModes");
    case "pick":
      mode = +id;
      return create();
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
  context ??= new AudioContext();
  context.resume();
  beep();
  if (b.dataset.a === "guest") {
    sessionStorage.guest = "new";
    location.reload();
    return;
  }
  if (b.dataset.a && profile) doAction(b.dataset.a, b.dataset.id);
});
const durations = [30, 45, 60, 90];
document.addEventListener("change", (e) => {
  const { id, value } = e.target;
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
  if (id.startsWith("look")) {
    draft[+id.slice(4)] = +value;
    preview(draft, profile.gear);
    if (id === "look12") groove();
  }
  if (id === "quality") {
    low = value === "1";
    storage.low = low ? "yes" : "no";
    quality(low);
  }
  if (id === "volume") {
    sound = +value;
    storage.volume = sound;
    beep();
  }
  if (id === "tune") {
    tune = value === "1";
    storage.tune = tune ? "yes" : "no";
  }
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const input = e.target.querySelector("input"),
    text = input.value.trim();
  if (!text) return;
  switch (e.target.id) {
    case "joinForm":
      send("join", { code: text, watch: $("watch").checked });
      break;
    case "friend":
      send("friend", { id: text });
      break;
    case "chatForm":
      send("chat", { text });
      input.blur();
      break;
    case "quiz":
    case "answer":
    case "guess":
      send(e.target.id, { text });
      break;
  }
  input.value = "";
});
function lobby(r, p) {
  const host = r.host === p.id,
    team = r.players.filter((q) => !q.watch),
    rules = r.rules;
  const roster = r.players
    .map(
      (q) =>
        '<span class="' +
        (q.ready ? "ok" : "") +
        '">' +
        (!q.online ? "○ " : q.watch ? "◉ " : q.ready ? "✓ " : "· ") +
        (q.id === r.host ? "★ " : "") +
        esc(q.name) +
        (q.ballot ? " ⚑" : "") +
        "</span>",
    )
    .join("");
  return (
    '<div class="panel lobby list">' +
    row('<h2 class="code">' + r.code + "</h2>", btn("copy", "Link kopieren")) +
    '<div class="next"><img src="/map' +
    r.map +
    '.jpg"><div><strong>' +
    tr(modes[r.mode][0]) +
    "</strong><br>" +
    maps[r.map] +
    "</div></div>" +
    '<div class="pair"><button data-v="computer">⚙ ' +
    tr("Terminal") +
    '</button><button data-v="social">☻ ' +
    tr("Spieler") +
    "</button></div>" +
    '<div class="pair">' +
    btn("friends", "Freunde") +
    '<button data-v="wheel">G · Emotes</button></div>' +
    "<small>" +
    team.length +
    "/" +
    rules.capacity +
    " · " +
    rules.duration +
    " s · " +
    rules.speed +
    "% · " +
    (rules.spies || tr("Geheim")) +
    " Imp. · " +
    ["DE", "EN", "ES"][rules.language] +
    "</small>" +
    '<div class="roster">' +
    roster +
    "</div>" +
    '<div class="pair">' +
    btn("watch", p.watch ? "Mitspielen" : "Zuschauen") +
    (p.watch
      ? ""
      : btn(
          "ready",
          p.ready ? "✓ Bereit" : "Bereit",
          p.ready ? "" : "primary",
        )) +
    "</div>" +
    (host
      ? btn(
          "start",
          team.length < 3 ? "Ab 3 Spielern starten" : "Spiel starten",
          team.length >= 3 && team.every((q) => q.ready) ? "primary" : "",
        )
      : "") +
    "</div>"
  );
}
function roundPanel(r, p) {
  const list = (ids) =>
    r.players
      .filter((q) => ids.includes(q.id))
      .map((q) => esc(q.name))
      .join(", ");
  const title = r.phase === "podium" ? "Siegerehrung" : modes[r.game][0];
  let content = "";
  const waiting = "<p>Warte auf die anderen …</p>";
  const readOnly = p.watch || p.dead;
  switch (r.phase) {
    case "quiz":
      content =
        r.hints
          .map(
            (text, i) => "<h3>" + (3 - i) + " ★" + " · " + esc(text) + "</h3>",
          )
          .join("") +
        (r.solved
          ? "<h2>✓ " + r.points + " ★</h2>"
          : p.watch
            ? ""
            : '<form id="quiz"><input maxlength="110" autocomplete="off" required><button>Raten</button></form>');
      break;
    case "write":
      content =
        "<small>" +
        modes[r.game][1] +
        "</small><h2 data-user>" +
        esc(r.prompt) +
        "</h2>" +
        (readOnly
          ? ""
          : r.submitted
            ? waiting
            : '<form id="answer"><input required maxlength="70" ' +
              (r.game === 2 ? 'type="number" min="0" max="10"' : "") +
              ' placeholder="' +
              ([0, 3].includes(r.game)
                ? ["Dein Hinweis", "Your clue", "Tu pista"][language]
                : ["Deine Antwort", "Your answer", "Tu respuesta"][language]) +
              '"><button class="primary">Senden</button></form>');
      break;
    case "vote":
      content =
        "<h3>" +
        esc(r.question || "Wer blufft?") +
        "</h3><small>" +
        (r.submitted
          ? "Stimme abgegeben"
          : readOnly
            ? "Zuschauer"
            : "Diskutiert im Chat und stimmt ab.") +
        '</small><div class="grid">' +
        r.players
          .filter((q) => !q.watch && !q.dead)
          .map((q) => {
            const text =
              "<span data-user><strong>" +
              esc(q.name) +
              "</strong>" +
              esc(q.answer) +
              "</span>";
            return q.id === p.id || readOnly || r.submitted
              ? '<div class="tile">' + text + "</div>"
              : btn("vote", text, "tile", q.id);
          })
          .join("") +
        "</div>";
      break;
    case "guess":
      content =
        r.guess === p.id
          ? '<h2>Deine letzte Chance</h2><form id="guess"><input required placeholder="Geheimes Wort"><button>Raten</button></form>'
          : "<h2>" + list([r.guess]) + " darf das Wort erraten.</h2>";
      break;
    default:
      content =
        "<h1>" +
        (r.phase === "podium"
          ? "★ " + list(r.winners)
          : p.watch
            ? "Ergebnis"
            : r.winners.includes(p.id)
              ? "Gewonnen!"
              : "Verloren") +
        "</h1><p>" +
        esc(r.summary) +
        (r.reward != null ? " · ▣ " + boxes[r.reward] : "") +
        (r.mode === 10 && r.rules.teams
          ? "<br>Team 1 · " +
            r.players
              .filter((q) => q.team === 1)
              .reduce((s, q) => s + q.score, 0) +
            " ★ / Team 2 · " +
            r.players
              .filter((q) => q.team === 2)
              .reduce((s, q) => s + q.score, 0) +
            " ★"
          : "") +
        "</p>" +
        (r.phase === "podium"
          ? ""
          : (r.spies.length
              ? "<p>Geheime Rolle · " + list(r.spies) + "</p>"
              : "") +
            "<p>Sieger · " +
            (list(r.winners) || "Niemand") +
            "</p>") +
        r.players
          .filter((q) => !q.watch)
          .sort((a, b) => b.score - a.score)
          .map((q) =>
            row(
              (q.team ? "T" + q.team + " · " : "") + esc(q.name),
              r.phase === "podium" || [8, 9, 10].includes(r.mode)
                ? q.score +
                    " ★" +
                    (r.phase === "podium" ? " · " + q.roundWins + " 🏆" : "")
                : r.game === 5 || r.game === 6
                  ? r.winners.includes(q.id)
                    ? "★"
                    : "–"
                  : q.votes + (q.votes === 1 ? " Stimme" : " Stimmen"),
            ),
          )
          .join("");
  }
  return (
    '<div class="panel center list">' +
    row(
      "<h2>" +
        ([8, 10].includes(r.mode)
          ? r.round + "/" + r.rules.rounds + " · "
          : "") +
        tr(title) +
        "</h2>",
      '<b id="timer" class="accent"></b>',
    ) +
    content +
    "</div>"
  );
}

function drawRoom() {
  const r = room,
    p = r.players.find((q) => q.id === profile.id);
  update(r, profile.id);
  voice.sync(r, p.id);
  $("voice").textContent = p.voice ? "Mic · On" : "Mic · Off";
  $("fold").hidden = r.phase !== "lobby";
  if (r.phase !== "lobby") $("room").classList.remove("fold");
  for (const button of $("touch").querySelectorAll("[data-cmd]")) {
    const cmd = button.dataset.cmd;
    button.hidden = !(
      cmd === "jump" ||
      cmd === "use" ||
      (cmd === "portal" && [6, 7].includes(r.game)) ||
      (r.game === 7 &&
        (["cam", "meeting"].includes(cmd) ||
          (r.spies == null && /^(Verräter|Traitor|Traidor)/.test(r.prompt))))
    );
  }
  $("room").hidden = false;
  $("menu").hidden = true;
  const play = r.phase === "play",
    idle = r.phase === "lobby";
  const key = JSON.stringify({ ...r, chat: [], seconds: 0 });
  if (lastPhase !== r.phase) {
    lastPhase = r.phase;
    beep(659, 0.25);
    beep(880, 0.3, 0.11);
    if (r.phase === "result") beep(1175, 0.4, 0.21);
  }
  if (lastPanel !== key) {
    lastPanel = key;
    const typing = $("hud").querySelector("form input");
    const inputForm = typing?.form?.id;
    const restoreFocus = typing && document.activeElement === typing;
    $("hud").innerHTML = idle
      ? lobby(r, p)
      : play
        ? '<div class="card">' +
          row(
            "<h2>" + modes[r.game][0] + "</h2>",
            '<b class="accent" id="timer"></b>',
          ) +
          "<p>" +
          (p.dead ? "Ausgeschieden · Zuschauer" : esc(r.prompt)) +
          "</p>" +
          (r.delay ? "Vorsprung · " + r.delay + " s" : "") +
          (r.game === 7
            ? r.jam
              ? "Störung! E an einer Säule"
              : "Stationen · " + r.tasks.length + "/4"
            : "") +
          (r.cool ? " · Pause " + r.cool + " s" : "") +
          "</div>"
        : roundPanel(r, p);
    if (inputForm) {
      const replacement = document.querySelector("#" + inputForm + " input");
      if (replacement) {
        replacement.value = typing.value;
        if (restoreFocus) {
          replacement.focus();
          if (typing.type === "text")
            replacement.setSelectionRange(
              typing.selectionStart,
              typing.selectionEnd,
            );
        }
      }
    }
    const extra = idle
      ? "E Interaktion · G Emotes"
      : r.game === 5
        ? "E Schubsen"
        : r.game === 6
          ? "E Fangen · R Tunnel"
          : r.game === 7
            ? "E Säule · R Tunnel · C Kamera" +
              (r.meeting ? "" : " · M Treffen in der Mitte")
            : "T Tanzen · " + padNames[r.map];
    $("actions").hidden = !play && !idle;
    $("actions").textContent =
      p.dead || p.watch
        ? "Zuschauer"
        : "WASD Laufen · Leertaste Springen · " + extra;
  }
  if ($("timer")) $("timer").textContent = r.seconds + " s";
  $("chat").hidden = ["write", "guess", "quiz"].includes(r.phase);
  $("interact").hidden = !idle || !nearestSpot();
  $("touch").hidden = !idle && !play;

  const messages = JSON.stringify(r.chat);
  if (messages !== lastChat) {
    lastChat = messages;
    $("messages").innerHTML = r.chat
      .filter((line) => !extras.muted.has(line[2]))
      .map(
        ([name, text]) =>
          '<div><b class="accent">' +
          esc(name) +
          "</b> " +
          esc(text) +
          "</div>",
      )
      .join("");
    $("messages").scrollTop = $("messages").scrollHeight;
  }
}
const keys = new Set();
function move() {
  const axis = (a, b) => Number(keys.has(a) || keys.has(b));
  send("move", {
    x: axis("KeyD", "ArrowRight") - axis("KeyA", "ArrowLeft"),
    z: axis("KeyS", "ArrowDown") - axis("KeyW", "ArrowUp"),
  });
}
function release() {
  keys.clear();
  if (room) move();
}
window.addEventListener("blur", release);
document.addEventListener("focusin", (e) => {
  if (e.target.matches("input,select")) release();
});
document.addEventListener("keydown", (e) => {
  if (e.code === "Escape" && !duplicate) {
    close();
    document.activeElement.blur();
    return;
  }
  if (
    !room ||
    !$("overlay").hidden ||
    e.target.matches("input,select") ||
    e.repeat
  )
    return;
  if (e.code === "Enter" && !$("chat").hidden) {
    e.preventDefault();
    $("chatText").focus();
    return;
  }
  if (e.code === "KeyG" && ["lobby", "play"].includes(room.phase))
    return extras.dispatch("wheel");
  if (e.code === "KeyE" && room.phase === "lobby") return interact();
  const cmd = {
    Space: "jump",
    KeyT: "dance",
    KeyE: "use",
    KeyQ: "jam",
    KeyF: "kill",
    KeyM: "meeting",
    KeyC: "cam",
    KeyR: "portal",
  }[e.code];
  if (cmd) {
    e.preventDefault();
    send(cmd);
    if (cmd === "jump") beep(415);
    return;
  }
  keys.add(e.code);
  move();
});
document.addEventListener("keyup", (e) => {
  if (keys.delete(e.code)) move();
});
function interact() {
  const spot = nearestSpot();
  if (!spot) return;
  const action = spot[3];
  if (action === "edit") return doAction("edit");
  if (["dance", "sit", "jump"].includes(action)) return send(action);
  extras.dispatch(action === "terminal" ? "computer" : action);
}
$("interact").onclick = interact;
for (const button of $("touch").querySelectorAll("button")) {
  button.onpointerdown = (e) => {
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    const key = button.dataset.key;
    if (key) {
      keys.add(key);
      move();
    } else if (button.dataset.cmd === "use" && room.phase === "lobby")
      interact();
    else send(button.dataset.cmd);
  };
  button.onlostpointercapture = () => {
    if (keys.delete(button.dataset.key)) move();
  };
}
quality(low);
preview(defaultLook);
connect();
