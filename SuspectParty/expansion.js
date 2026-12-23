import {
  items,
  itemGroups,
  rarity,
  boxes,
  odds,
  titles,
  dropCount,
} from "./party.js";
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
  let kit = {},
    filter = 0,
    tier = -1,
    anime = false,
    slot = 0,
    opening = 0;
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
        dropCount(a) +
        " / " +
        items.filter((it) => !it.free).length +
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
    const list = items
      .slice()
      .sort((a, b) => Number(!!b.free) - Number(!!a.free))
      .filter(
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
                (it.free
                  ? [" · Gratis", " · Free", " · Gratis"][language]
                  : "") +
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
  function dispatch(action, value) {
    const n = Number(value),
      a = profile();
    if (!a) return;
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
      else {
        if (item.slot <= 2) delete kit[13];
        kit[item.slot] = n;
      }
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
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-v]");
    if (b) dispatch(b.dataset.v, b.dataset.val);
  });
  document.addEventListener(
    "submit",
    (e) => {
      const id = e.target.id;
      if (!["credentials", "outfit"].includes(id)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const values = [...e.target.querySelectorAll("input")].map((i) =>
        i.value.trim(),
      );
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
      if (screen() === "wheel") wheel();
      if (screen() === "titles") titlesView();
      if (screen() === "social") social();
    },
  };
}
