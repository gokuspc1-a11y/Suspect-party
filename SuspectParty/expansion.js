import {
  classic,
  templates,
  games,
  categories,
  items,
  itemGroups,
  rarity,
  boxes,
  odds,
  titles,
} from "./party.js";
import { maps, modes } from "./shared.js";
import { tr, language } from "./locale.js";
import { preview, groove } from "./world.js";
const $ = (id) => document.getElementById(id);
const group = (s) => '<div class="pills">' + s + "</div>";
const chip = (action, value, label, selected = false) =>
  '<button type="button" class="chip ' +
  (selected ? "chosen" : "") +
  '" data-v="' +
  action +
  '" data-val="' +
  value +
  '">' +
  label +
  "</button>";
const field = (label, content) =>
  '<section class="field"><h3>' + label + "</h3>" + content + "</section>";
const pick = (key, values, selected) =>
  group(
    values.map((v, i) => chip("set-" + key, i, v, selected === i)).join(""),
  );
const range = (key, title, min, max, step, v, suffix = "") =>
  '<label class="meter"><span>' +
  title +
  "</span><b>" +
  v +
  suffix +
  '</b><input type="range" min="' +
  min +
  '" max="' +
  max +
  '" step="' +
  step +
  '" value="' +
  v +
  '" data-range="' +
  key +
  '" data-unit="' +
  suffix +
  '"></label>';
const toggle = (key, title, v) =>
  '<label class="toggle"><span>' +
  title +
  '</span><input data-toggle="' +
  key +
  '" type="checkbox" ' +
  (v ? "checked" : "") +
  "></label>";
const img = (i) => '<img alt="" src="/map' + i + '.jpg">';
const badge = (s) => '<b class="accent">' + s + "</b>";
const available = (a, i) => a.inventory.includes(i);
export function mount(api) {
  const {
    panel,
    close,
    send,
    esc,
    btn,
    notice,
    profile,
    room,
    screen,
    editor,
    stats,
  } = api;
  let r,
    tab = 0,
    kit = {},
    saved = "",
    filter = 0,
    tier = -1,
    anime = false,
    slot = 0,
    modeIndex = 0,
    opening = 0;
  const artCard = (key, i, label, desc, picture, selected) =>
    '<button class="art ' +
    (selected ? "chosen" : "") +
    '" data-v="' +
    key +
    '" data-val="' +
    i +
    '">' +
    img(picture) +
    "<strong>" +
    label +
    "</strong><small>" +
    desc +
    "</small></button>";
  const modeCards = (action, active) =>
    '<div class="artgrid">' +
    modes
      .map(([label, txt, icon], i) =>
        artCard(
          action,
          i,
          icon + " " + tr(label),
          txt,
          [0, 3, 6, 8, 4, 2, 5, 7, 1, 8, 0][i],
          active === i,
        ),
      )
      .join("") +
    "</div>";
  const mapCards = () =>
    '<div class="artgrid">' +
    maps
      .map((name, i) =>
        artCard(
          "set-map",
          i,
          name,
          [
            "Disco",
            "Beach",
            "Lab",
            "Neon",
            "Geheimtür",
            "Rutsche",
            "Trampolin",
            "Rollband",
            "Parkour",
          ][i],
          i,
          r.map === i,
        ),
      )
      .join("") +
    "</div>";
  function terminal(fresh = false) {
    const lobby = room(),
      host = lobby.host === profile().id,
      a = profile();
    if (fresh) {
      r = structuredClone(lobby.rules);
      tab = 0;
      saved = "";
    }
    const tabs = [
      "Modi",
      "Karten",
      "Regeln",
      "Themen",
      "Turnier",
      "Vorlagen",
      "Eigene Inhalte",
    ];
    const bar =
      '<div class="tabs">' +
      tabs.map((name, i) => chip("tab", i, name, tab === i)).join("") +
      "</div>";
    const summary =
      badge(tr(modes[r.mode][0])) +
      "  ·  " +
      maps[r.map] +
      "  ·  " +
      r.duration +
      " s";
    let body = "";
    if (tab === 0) body = modeCards("set-mode", r.mode);
    if (tab === 1) body = mapCards();
    if (tab === 2)
      body =
        '<div class="cols">' +
        field(
          "Spieler",
          range("capacity", "Spielerlimit", 3, 12, 1, r.capacity) +
            range("speed", "Tempo", 50, 175, 5, r.speed, "%") +
            toggle("powers", "Spezialfähigkeiten", r.powers),
        ) +
        field(
          "Zeit",
          range("duration", "Rundendauer", 15, 300, 5, r.duration, " s") +
            range("voting", "Abstimmungszeit", 10, 180, 5, r.voting, " s"),
        ) +
        "</div>" +
        field(
          "Imposter",
          pick("spies", ["Geheim", "1", "2", "3", "4", "5"], r.spies) +
            "<small>Geheim lost jede Runde neu aus. Die geheime Seite bleibt in der Minderheit. Bei 3–4 Gästen ist eine Person möglich.</small>",
        ) +
        field(
          "Aktive Modi",
          group(
            games
              .map((i) =>
                chip("enable", i, tr(modes[i][0]), r.enabled.includes(i)),
              )
              .join(""),
          ),
        );
    if (tab === 3)
      body =
        field(
          "Sprache",
          pick("language", ["Deutsch", "English", "Español"], r.language),
        ) +
        field(
          "Schwierigkeit",
          pick(
            "difficulty",
            ["Alle", "Leicht", "Mittel", "Schwer"],
            r.difficulty,
          ),
        ) +
        field(
          "Kategorien",
          toggle("filter", "Themen verwenden", r.filter) +
            (r.filter
              ? group(
                  categories
                    .map((v, i) => chip("topic", i, v, r.topics.includes(v)))
                    .join(""),
                )
              : "") +
            "<small>Für Wort, Undercover, Fragen und Zahlen. Fakten nutzen die Welt-Datenbank. Eigene Einträge behalten ihre Sprache.</small>",
        ) +
        field(
          "Quelle",
          pick("source", ["Katalog", "Eigene", "Gemischt"], r.source),
        ) +
        field(
          "Anime-Quiz",
          pick("quiz", ["Titel", "Figuren", "Gemischt"], r.quiz) +
            "<small>Figuren aus dem eigenen, freigegebenen Kartensatz des Hosts.</small>",
        );
    if (tab === 4)
      body =
        group(
          [8, 10]
            .map((i) => chip("set-mode", i, tr(modes[i][0]), r.mode === i))
            .join(""),
        ) +
        range("rounds", "Runden", 1, 100, 1, r.rounds) +
        (r.mode === 10
          ? toggle("teams", "Teams", r.teams) +
            field(
              "Reihenfolge",
              "<small>Modi antippen, um sie anzuhängen. Freie Plätze werden ausgelost. Zum Entfernen eine Runde antippen.</small>" +
                group(
                  r.enabled
                    .map((i) => chip("append", i, "+ " + tr(modes[i][0])))
                    .join(""),
                ) +
                group(
                  r.order
                    .map((g, i) =>
                      chip(
                        "pop",
                        i,
                        i + 1 + " · " + tr(modes[g][0]) + " ×",
                        true,
                      ),
                    )
                    .join(""),
                ) +
                badge(r.rounds - r.order.length + " × " + tr("Zufällig")),
            )
          : "<small>Party Roulette spielt eine zufällige Reihenfolge aus den aktiven Modi.</small>");
    if (tab === 5)
      body =
        field(
          "Vorlagen",
          '<div class="grid">' +
            Object.keys(templates)
              .map((name, i) =>
                chip("template", i, "✦ " + name, saved === name),
              )
              .join("") +
            "</div>",
        ) +
        field(
          "Eigene",
          a.presets
            .map(
              (o, i) =>
                '<div class="row">' +
                chip("preset", i, esc(o.name)) +
                chip("remove-presets", i, "×") +
                "</div>",
            )
            .join("") +
            '<form id="preset"><input required maxlength="32" placeholder="Name" value="' +
            esc(saved) +
            '"><button>Speichern</button></form><small>Zum Bearbeiten laden und unter gleichem Namen speichern.</small>',
        );
    if (tab === 6)
      body =
        field(
          "Eigene Inhalte",
          pick("kind", ["Wort", "Fragen", "Zahl", "Figur"], modeIndex) +
            '<form class="list" id="custom"><input required maxlength="70" placeholder="' +
            ["Wort", "Hauptfrage", "Frage von 0 bis 10", "Name, Alias"][
              modeIndex
            ] +
            '">' +
            (modeIndex < 2
              ? '<input maxlength="70" placeholder="' +
                (modeIndex ? "Andere Frage" : "Zweites Wort für Undercover") +
                '">'
              : modeIndex === 3
                ? '<input placeholder="Hinweis 1" required><input placeholder="Hinweis 2" required><input placeholder="Hinweis 3" required><small>Nur eigene oder freigegebene Inhalte.</small><label>JSON-Import · max. 1000<input id="pack" type="file" accept=".json,application/json"></label>'
                : "") +
            "<button>Speichern</button></form>",
        ) +
        ["custom", "characters"]
          .map((key) =>
            a[key]
              .map((c, i) =>
                chip("remove-" + key, i, esc((c.values || c.names)[0]) + " ×"),
              )
              .join(""),
          )
          .join("");
    const scroll = $("scroll")?.scrollTop || 0;
    panel(
      "Terminal",
      bar +
        '<div id="scroll" class="list">' +
        body +
        '</div><div class="row footer"><span>' +
        summary +
        "</span>" +
        chip("apply", 0, host ? "Übernehmen" : "Abstimmen", true) +
        "</div>",
      "terminal",
    );
    $("panel").classList.add("wide");
    $("scroll").scrollTop = scroll;
  }
  function account() {
    const a = profile();
    panel(
      "Konto",
      a.login
        ? "<h2>" + esc(a.login) + "</h2>" + chip("logout", 0, "Abmelden")
        : '<form class="list" id="credentials"><input required autocomplete="username" minlength="3" maxlength="20" placeholder="Username"><input type="password" required autocomplete="current-password" minlength="10" maxlength="128" placeholder="Passwort · 10+"><div class="pair"><button value="login">Anmelden</button><button class="primary" value="register">Registrieren</button></div></form><small>Registrieren übernimmt dein Gastprofil. Bei der Anmeldung wechselst du zum gespeicherten Profil.</small>',
      "account",
    );
  }
  function social() {
    const a = profile();
    panel(
      "Spieler",
      room()
        .players.filter((q) => q.id !== a.id)
        .map((q) =>
          field(
            esc(q.name),
            group(
              chip("mute", q.id, muted.has(q.id) ? "Ton an" : "Stummschalten") +
                chip(
                  "block",
                  q.id,
                  a.blocked.includes(q.id) ? "Freigeben" : "Blockieren",
                ) +
                chip("report", q.id, "Melden"),
            ),
          ),
        )
        .join("") || "<small>Noch keine anderen Gäste.</small>",
      "social",
    );
  }
  const muted = new Set();
  function crates() {
    const a = profile();
    panel(
      "Kisten",
      '<div class="grid">' +
        boxes
          .map((kind, i) => {
            const count = a.chests.filter((v) => v === i).length;
            return (
              '<div class="field"><div class="treasure tier' +
              i +
              '">★</div><h2>' +
              kind +
              " × " +
              count +
              "</h2>" +
              (count
                ? chip("unpack", a.chests.indexOf(i), "Öffnen", true)
                : "") +
              "</div>"
            );
          })
          .join("") +
        "</div><small>" +
        a.inventory.length +
        " / " +
        items.length +
        " · Keine Duplikate. Bei vollständigen Stufen verteilen sich die Chancen proportional auf die übrigen.</small><table><tr><th></th><th>Basic</th><th>Deluxe</th><th>Royal</th></tr>" +
        rarity
          .map(
            (n, i) =>
              "<tr><td>" +
              n +
              "</td>" +
              odds.map((o) => "<td>" + o[i] + " %</td>").join("") +
              "</tr>",
          )
          .join("") +
        "</table>",
      "crates",
    );
  }
  function drop(id) {
    const it = items[id];
    const reveal = () => {
      if (screen() !== "unbox") return;
      panel(
        it.name,
        "<h3>" +
          it.group +
          " · " +
          rarity[it.tier] +
          "</h3>" +
          chip("try", id, "Anprobieren", true) +
          chip("crates", 0, "Kisten"),
        "drop",
      );
    };
    panel(
      "Kisten",
      '<div class="treasure opening">★</div>' +
        chip("skip", id, "Überspringen"),
      "unbox",
    );
    clearTimeout(opening);
    opening = setTimeout(reveal, 1450);
  }
  function wardrobe(fresh = false) {
    const a = profile();
    if (fresh) {
      kit = { ...a.gear };
      filter = 0;
      tier = -1;
      anime = false;
    }
    const list = items.filter(
      (it) =>
        (anime ? it.anime : it.slot === filter) &&
        (tier === -1 || it.tier === tier),
    );
    const y = $("panel").scrollTop;
    panel(
      "Umkleide",
      group(
        btn("edit", "Basis") +
          chip("anime", 0, "Anime", anime) +
          chip("wheel", 0, "Emotes"),
      ) +
        '<div class="row" data-user style="justify-content:center;padding:.5rem;border-radius:1rem;background:' +
        (items[kit[21]]?.color || "#412a7a") +
        '"><strong style="background:#231637;padding:.36rem .9rem;border-radius:.9rem;border:3px solid ' +
        (items[kit[23]]?.color || "#fdf1ff") +
        '">' +
        (items[kit[22]]?.name || "★") +
        " " +
        esc(a.name) +
        "</strong></div>" +
        '<div class="catalog">' +
        itemGroups
          .map(([name], i) => chip("filter", i, name, !anime && i === filter))
          .join("") +
        "</div>" +
        group(
          ["Alle", ...rarity]
            .map((t, i) => chip("tier", i - 1, t, i - 1 === tier))
            .join(""),
        ) +
        '<div class="grid">' +
        list
          .map((it) =>
            chip(
              "try",
              it.id,
              '<span class="dot" style="background:' +
                it.color +
                '"></span>' +
                esc(it.name) +
                (available(a, it.id) ? "" : " · ◇"),
              kit[it.slot] === it.id,
            ),
          )
          .join("") +
        "</div>" +
        "<small>◇ Vorschau · Freischaltung über Kisten</small>" +
        group(
          chip("clear", 0, "Zurücksetzen") +
            chip("saveKit", 0, "Speichern", true),
        ) +
        '<form id="outfit"><input required maxlength="24" placeholder="Outfit"><button>+</button></form>' +
        group(a.outfits.map((o, i) => chip("outfit", i, esc(o.name))).join("")),
      "wardrobe",
    );
    $("overlay").className = "editor";
    $("panel").scrollTop = fresh ? 0 : y;
    preview(a.look, kit);
  }
  function wheel() {
    const a = profile();
    const labels = [
      "Groove",
      "Hüpftanz",
      "Wirbel",
      "Disco",
      "Winken",
      ...itemGroups[20][1].split("|"),
    ];
    panel(
      "Emotes",
      '<div class="wheel">' +
        a.wheel
          .map(
            (v, i) =>
              '<button style="--i:' +
              i +
              '" data-v="slot" data-val="' +
              i +
              '" class="' +
              (slot === i ? "chosen" : "") +
              '">' +
              (i + 1) +
              " " +
              labels[v] +
              "</button>",
          )
          .join("") +
        "</div>" +
        field(
          "Platz " + (slot + 1),
          group(
            labels
              .map((label, i) =>
                i < 5 || available(a, 195 + i)
                  ? chip("assign", i, label, a.wheel[slot] === i)
                  : "",
              )
              .join(""),
          ),
        ) +
        (room() ? chip("perform", 0, "Tanzen", true) : ""),
      "wheel",
    );
  }
  function titlesView() {
    const a = profile();
    panel(
      "Titel",
      group(
        chip("title", -1, "Ohne") +
          titles
            .map((t, i) =>
              a.earned.includes(t)
                ? chip("title", i, t, t === a.title)
                : "<small>◇ " + t + "</small>",
            )
            .join(""),
      ),
      "titles",
    );
  }
  function saveKit(outfit) {
    if (Object.values(kit).some((v) => !available(profile(), v)))
      return notice("Vorschau enthält gesperrte Teile");
    send("edit", { gear: kit, outfit });
    close();
  }
  let gameTimer;
  function arcade(type) {
    let score = 0,
      started = false,
      time = 0;
    const react = type === "reaction";
    panel(
      "Arcade",
      "<h2>" +
        (react ? "Bei Grün tippen" : "10 Sekunden · Sterne antippen") +
        '</h2><div class="mini"><button id="hit">' +
        (react ? "Warte …" : "★") +
        '</button></div><h2 id="score">0</h2>',
      "arcade",
    );
    const target = $("hit");
    clearTimeout(gameTimer);
    const end = (text) => {
      if (screen() === "arcade") {
        $("score").textContent = text;
        target.disabled = true;
      }
    };
    gameTimer = setTimeout(
      () => {
        if (react) {
          started = true;
          time = performance.now();
          target.className = "chosen";
          target.textContent = "JETZT";
        } else end(score + " ★");
      },
      react ? 1000 + Math.random() * 2400 : 10000,
    );
    target.onclick = () => {
      if (react) {
        end(
          started ? Math.round(performance.now() - time) + " ms" : "Zu früh!",
        );
        return;
      }
      $("score").textContent = ++score;
      target.style.left = Math.random() * 76 + "%";
      target.style.top = Math.random() * 66 + "%";
    };
  }
  function dispatch(action, value) {
    const n = Number(value),
      a = profile();
    if (!a) return;
    if (action === "computer") return terminal(true);
    if (action === "account") return account();
    if (action === "logout") return send("logout");
    if (action === "social") return social();
    if (action === "mute") {
      muted.has(value) ? muted.delete(value) : muted.add(value);
      api.refresh();
      return social();
    }
    if (action === "report") {
      const text = prompt("Grund der Meldung");
      if (text) send("report", { id: value, text });
      return;
    }
    if (action === "block") return send("block", { id: value });
    if (action === "crates") return crates();
    if (action === "unpack") return send("open", { index: n });
    if (action === "skip") {
      clearTimeout(opening);
      filter = items[n].slot;
      return dispatch("try", value);
    }
    if (action === "catalog") return wardrobe(true);
    if (action === "titles") return titlesView();
    if (action === "title") return send("title", { title: titles[n] || "" });
    if (action === "wheel") return wheel();
    if (action === "slot") {
      slot = n;
      return wheel();
    }
    if (action === "perform") {
      send("dance", { slot });
      return close();
    }
    if (action === "assign") {
      const w = [...a.wheel];
      w[slot] = n;
      return send("wheel", { wheel: w });
    }
    if (action === "try") {
      const item = items[n];
      if (screen() !== "wardrobe") {
        kit = { ...a.gear };
        filter = item.slot;
        anime = false;
        tier = -1;
      }
      if (kit[item.slot] === n) delete kit[item.slot];
      else kit[item.slot] = n;
      wardrobe();
      if (item.slot >= 16 && item.slot <= 20) groove(item.slot, item.v);
      if (item.slot >= 21) notice(item.group + " · " + item.name);
      return;
    }
    if (action === "anime") {
      anime = !anime;
      return wardrobe();
    }
    if (action === "filter") {
      filter = n;
      anime = false;
      return wardrobe();
    }
    if (action === "tier") {
      tier = n;
      return wardrobe();
    }
    if (action === "outfit") {
      kit = { ...a.outfits[n].gear };
      send("edit", { gear: kit, look: a.outfits[n].look });
      return close();
    }
    if (action === "clear") {
      kit = {};
      return wardrobe();
    }
    if (action === "saveKit") return saveKit();
    if (action === "arcade" || action === "reaction") return arcade(action);
    if (action === "showModes") {
      panel("Spielmodi", modeCards("preselect", -1), "cards");
      $("panel").classList.add("wide");
      return;
    }
    if (action === "preselect") return api.pickMode(n);
    if (action === "apply") {
      if (r.filter && !r.topics.length)
        return notice("Wähle mindestens ein Thema");
      send(room().host === a.id ? "config" : "ballot", r);
      return close();
    }
    if (action === "tab") {
      tab = n;
      if ($("scroll")) $("scroll").scrollTop = 0;
    } else if (action === "set-kind") modeIndex = n;
    else if (action.startsWith("set-")) {
      const key = action.slice(4);
      r[key] = n;
      if (key === "mode" && games.includes(n) && !r.enabled.includes(n))
        r.enabled.push(n);
    } else if (action === "topic") {
      const c = categories[n];
      r.topics = r.topics.includes(c)
        ? r.topics.filter((x) => x !== c)
        : [...r.topics, c];
    } else if (action === "enable") {
      if (r.enabled.includes(n) && r.enabled.length === 1) return;
      r.enabled = r.enabled.includes(n)
        ? r.enabled.filter((x) => x !== n)
        : [...r.enabled, n];
      r.order = r.order.filter((v) => r.enabled.includes(v));
      if (games.includes(r.mode) && !r.enabled.includes(r.mode))
        r.mode = r.enabled[0];
    } else if (action === "append" && r.order.length < r.rounds)
      r.order.push(n);
    else if (action === "pop") r.order.splice(n, 1);
    else if (action === "template") {
      saved = Object.keys(templates)[n];
      r = structuredClone(templates[saved]);
    } else if (action === "preset") {
      saved = a.presets[n].name;
      r = structuredClone(a.presets[n].rules);
    } else if (action.startsWith("remove-"))
      return send("remove", { list: action.slice(7), index: n });
    else return;
    terminal();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-v]");
    if (b) dispatch(b.dataset.v, b.dataset.val);
  });
  document.addEventListener("change", async (e) => {
    if (e.target.id !== "pack") return;
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 950000) throw Error();
      const rows = JSON.parse(await file.text());
      if (
        !Array.isArray(rows) ||
        !rows.every(
          (c) =>
            c &&
            typeof c.names === "string" &&
            Array.isArray(c.hints) &&
            c.hints.length === 3,
        )
      )
        throw Error();
      send("importCharacters", { rows });
    } catch {
      notice("Figurenpaket prüfen · Format siehe README");
    }
  });
  document.addEventListener("input", (e) => {
    const el = e.target,
      k = el.dataset.range;
    if (!k) return;
    r[k] = +el.value;
    el.previousElementSibling.textContent = el.value + el.dataset.unit;
  });
  document.addEventListener("change", (e) => {
    const k = e.target.dataset.toggle;
    if (k) {
      r[k] = e.target.checked;
      terminal();
    }
    if (e.target.dataset.range === "rounds") {
      r.order = r.order.slice(0, r.rounds);
      terminal();
    }
  });
  document.addEventListener(
    "submit",
    (e) => {
      const id = e.target.id;
      if (!["preset", "custom", "credentials", "outfit"].includes(id)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const values = [...e.target.querySelectorAll("input")].map((i) =>
        i.value.trim(),
      );
      if (id === "preset") {
        saved = values[0];
        send("preset", { name: saved, rules: r });
      }
      if (id === "custom") {
        if (modeIndex === 3)
          send("character", {
            names: values[0],
            hints: values.slice(1),
            level: r.difficulty || 1,
          });
        else send("custom", { kind: modeIndex, values });
      }
      if (id === "credentials")
        send(e.submitter?.value || "login", {
          login: values[0],
          password: e.target.querySelector("[type=password]").value,
        });
      if (id === "outfit") saveKit(values[0]);
    },
    true,
  );
  return {
    dispatch,
    muted,
    drop,
    refresh() {
      if (screen() === "terminal") terminal();
      if (screen() === "wheel") wheel();
      if (screen() === "titles") titlesView();
      if (screen() === "social") social();
    },
  };
}
