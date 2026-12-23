import {
  byId,
  drops,
  rarity,
  boxes,
  odds,
  titles,
  dropCount,
} from "./party.js";
import { tr, language } from "./locale.js";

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
  let opening = 0;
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
              (dropCount(a) === drops.length
                ? "Komplett"
                : count
                  ? chip("unpack", a.chests.indexOf(i), "Öffnen", true)
                  : "") +
              "</div>"
            );
          })
          .join("") +
        "</div><small>" +
        dropCount(a) +
        " / " +
        drops.length +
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
    const it = byId[id];
    const reveal = () => {
      if (screen() !== "unbox") return;
      panel(
        it.name,
        "<h3>" +
          it.desc +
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
    if (["try", "skip"].includes(action)) {
      clearTimeout(opening);
      return editor(n);
    }
    if (action === "titles") return titlesView();
    if (action === "title") return send("title", { title: titles[n] || "" });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-v]");
    if (b) dispatch(b.dataset.v, b.dataset.val);
  });
  document.addEventListener(
    "submit",
    (e) => {
      const id = e.target.id;
      if (id !== "credentials") return;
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
    },
    true,
  );
  return {
    dispatch,
    muted,
    drop,
    refresh() {
      if (screen() === "titles") titlesView();
      if (screen() === "social") social();
    },
  };
}
