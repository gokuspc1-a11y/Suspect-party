import { controls, moves } from "./mansion.js";
import { colors, cosmetics, defaultLook } from "./shared.js";
import { preview, quality, update, groove, elapsed, shot } from "./world.js";
import { mix, unlock, cue } from "./audio.js";
import { voiceChat } from "./voice.js";
import { mount } from "./expansion.js";
import { items, boxes, tuxedo } from "./party.js";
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
  draftGear,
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
      $("status").classList.add("offline");
      $("status").textContent = "Verbindung wird wiederhergestellt …";
      setTimeout(connect, 1250);
    }
  };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);

    if (m.moves) return moves(room, m.moves);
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
      drawRoom();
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

  $("overlay").hidden = false;
  $("overlay").className = kind === "edit" ? "editor" : "";
  $("panel").innerHTML =
    '<div class="list">' +
    row("<h1>" + title + "</h1>", btn("close", "×", "compact")) +
    content +
    "</div>";
}
function suitButton() {
  const on = draftGear[13] === tuxedo;
  const label = [
    "Schwarzer Dreiteiler",
    "Black three-piece suit",
    "Traje negro de tres piezas",
  ][language];
  return (
    '<button type="button" class="noir" data-a="noir" aria-pressed="' +
    on +
    '"><svg viewBox="0 0 42 44" width="38" height="40" aria-hidden="true"><path fill="#eeeef8" d="M12 3h18L21 33Z"/><path fill="#10111e" d="M17 5h8l-2 5 2 12-4 9-4-9 2-12Z"/><path fill="#303345" stroke="#adaece" d="M2 41V10l10-6 9 25 9-25 10 6v31L21 38Z"/><path fill="#686c86" d="M12 3l9 26L8 14l4-2-5-2ZM30 3l-9 26 13-15-4-2 5-2Z"/><circle fill="#eec580" cx="21" cy="33" r="1.7"/></svg><span>Noir<small>' +
    label +
    "</small></span><b>" +
    (on
      ? "✓ " + ["Angelegt", "On", "Puesto"][language]
      : ["Gratis", "Free", "Gratis"][language]) +
    "</b></button>"
  );
}
const layers = { 2: 3, 4: 5, 5: 6, 6: 9, 7: 0, 8: 1, 9: 2, 10: 12, 11: 13 };
function syncClothes() {
  const full = draftGear[13] === tuxedo;
  for (const [k, slot] of Object.entries(layers)) {
    const el = $("look" + k);
    el.querySelector('[value="-1"]')?.remove();
    const part = +k >= 7 && +k <= 9;
    const item = items[draftGear[slot]];
    if (full && part) el.value = k === "7" ? 7 : 5;
    else if (item || (part && draftGear[13] != null)) {
      const opt = new Option(
        (item || items[draftGear[13]]).name,
        "-1",
        false,
        true,
      );
      opt.disabled = true;
      el.add(opt);
      el.value = "-1";
    } else el.value = draft[k];
  }
  document.querySelector('[data-a="noir"]').outerHTML = suitButton();
}
function chooseLayer(i, v) {
  if (i >= 7 && i <= 9) {
    if (draftGear[13] === tuxedo) {
      draft.splice(7, 3, 7, 5, 5);
      for (const slot of [0, 1, 2]) delete draftGear[slot];
    }
    delete draftGear[13];
    draft[11] = 0;
  }
  if (i === 11 && v) {
    for (const slot of [0, 1, 2, 5, 6, 12]) delete draftGear[slot];
  }
  if (i === 2) delete draftGear[4];
  if (i in layers) delete draftGear[layers[i]];
  draft[i] = v;
  syncClothes();
}
function editor() {
  panel(
    "Umkleide",
    suitButton() +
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
      [7, 8, 9, 4, 10, 5, 11, 6, 1, 2, 3, 12]
        .map((k) => {
          const [name, ...list] = cosmetics[k - 1],
            i = k - 1;
          return (
            "<label>" +
            name +
            select("look" + (i + 1), list, draft[i + 1]) +
            "</label>"
          );
        })
        .join("") +
      "</div><small>Zum Drehen die Figur ziehen · " +
      profile.xp +
      ' XP</small><div class="pair">' +
      btn("dance", "Tanzen") +
      btn("save", "Speichern", "primary") +
      "</div>",
    "edit",
  );
  syncClothes();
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
let selected = "",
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
      '<button data-v="titles">Titel auswählen</button>' +
      btn("edit", "Umkleide"),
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
    '<label class="toggle">Öffentlich sichtbar<input id="access" type="checkbox"></label><small>3–12 Spieler · Ein Impostor · Ein geheimes Wort</small>' +
      btn("new", "Lobby öffnen", "primary"),
  );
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
    '<div class="manorBrand">◆　IMPOSTOR</div><div class="row"><b>Kategorie</b>' +
    (owns() ? btn("categories", esc(r.topic) + "　⌄", "minor") : esc(r.topic)) +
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
    btn("edit", "Umkleide") +
    '<button data-v="wheel">Emotes</button></div><div class="pair">' +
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
    esc(room.word || "Du kennst nur die Kategorie.") +
    "</strong></div>"
  );
}
const hints = () =>
  '<aside class="clues glass"><small class="caps">Hinweise</small>' +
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
  const r = room;
  if (!r) return;
  const key = r.code + "-" + r.seq,
    changed = key !== phaseKey;
  const p = mine(),
    name = r.phase;
  if (changed) {
    lastIntro = "";
    phaseKey = key;
    selected = "";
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
  if (name === "lobby") html = roster();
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
        ? "<small>Du schaust zu</small>"
        : '<form id="chat"><input placeholder="Diskutieren …" maxlength="150" autocomplete="off" required><button aria-label="Senden">➤</button></form>') +
      "</section>";
  if (name === "vote")
    html =
      top("Abstimmung") +
      hints() +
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
              : "<span>Figur wählen</span>") +
            btn("skipVote", "Überspringen")) +
      "</div>";
  if (["hint", "discuss", "vote"].includes(name))
    html += '<button class="peek" data-a="peek">Meine Rolle</button>';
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
      " · " +
      r.round +
      " Rd." +
      (p.reward != null ? " · +" + (p.reward ? 35 : 15) + " XP" : "") +
      (p.reward != null ? "　·　" + boxes[p.reward] + "-Kiste" : "") +
      "</span>" +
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
  const scroll = hud.querySelector(".roster")?.scrollTop || 0;
  if (hud.dataset.markup !== html || changed) {
    hud.innerHTML = html;
    hud.dataset.markup = html;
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
    ms > 2390 &&
    room.players.filter((q) => !q.out).length > 2
  )
    $("story").innerHTML = "<h2>Der Impostor ist noch unter euch</h2>";
  if (room.phase === "end") hud.classList.toggle("finale", ms > 3000);
  else hud.classList.remove("finale");
}
setInterval(timeline, 60);

function doAction(a, id) {
  switch (a) {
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
      draft = [...profile.look];
      draftGear = { ...profile.gear };
      preview(draft, draftGear);
      return editor();
    case "noir":
      if (draftGear[13] === tuxedo) {
        if (profile.gear[13] != null && profile.gear[13] !== tuxedo)
          draftGear[13] = profile.gear[13];
        else delete draftGear[13];
      } else draftGear[13] = tuxedo;
      syncClothes();
      preview(draft, draftGear);
      return;
    case "save":
      send("edit", { look: draft, gear: draftGear, name: $("nick").value });
      return close();
    case "dance":
      groove();
      return send("dance");
    case "color":
      draft[0] = +id;
      document
        .querySelectorAll(".swatch")
        .forEach((el, i) => el.classList.toggle("active", i === +id));
      return preview(draft, draftGear);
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
        '<label>Kameraempfindlichkeit<input type="range" min=".25" max="2.5" step=".05" id="sensitivity" value="' +
          (storage.sensitivity || 1) +
          '"></label>' +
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
  if (id.startsWith("look")) {
    chooseLayer(+id.slice(4), +value);
    preview(draft, draftGear);
    if (id === "look12") groove();
  }
  if (id === "volume") {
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
  if (e.target.id === "hint") send("hint", { text: value, seq: room.seq });
  if (e.target.id === "chat") {
    send("chat", { text: value });
    input.value = "";
  }
});
quality(storage.graphics === "0");
preview(defaultLook);
connect();
