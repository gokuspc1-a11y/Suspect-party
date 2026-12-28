import { cue } from "./audio.js";
import { byId, groups, rarity, boxes, titles } from "./party.js";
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
    const p = profile();
    panel(
      "Schatzkammer",
      '<div class="vault">◆ ' +
        p.coins +
        ' Gold</div><div class="grid">' +
        boxes
          .map((name, i) => {
            const n = p.chests.filter((k) => k === i).length;
            return (
              '<div class="field chestCard"><div class="coffer type' +
              i +
              '"><i></i><b>◆</b></div><h2>' +
              name +
              " × " +
              n +
              "</h2><small>" +
              [
                "Alle Kategorien",
                "Kleidung",
                "Erhöhte Seltenheitschance",
                "Tiere & Rassen",
              ][i] +
              "</small>" +
              (n ? chip("unpack", p.chests.indexOf(i), "Öffnen", true) : "") +
              "</div>"
            );
          })
          .join("") +
        "</div><small>Spielen, gewinnen und aufsteigen. Jede Kiste enthält etwas Neues, bei vollständiger Sammlung Gold.</small>",
      "crates",
    );
  }
  let finish;
  function drop(id, coins) {
    const it = byId[id],
      stages = [];
    const still = () => screen() === "unbox" && box.isConnected;
    const after = (ms, fn) =>
      stages.push(
        setTimeout(() => {
          if (still()) fn();
        }, ms),
      );
    panel(
      "Schatzkammer",
      '<section class="unlock"><div class="coffer"><i></i><b>◆</b></div><h2>Was steckt drin?</h2>' +
        chip("skip", id, "Überspringen") +
        "</section>",
      "unbox",
    );
    const box = document.querySelector(".unlock");
    cue("mark");
    after(550, () => {
      box.classList.add("burst");
      cue("door");
    });
    after(970, () => {
      box.querySelector("h2").textContent = it ? groups[it.slot] : "Gold";
      cue("beam");
    });
    after(1760, () => {
      box.style.setProperty("--prize-tone",["#c1c3d0","#68eba0","#66bbff","#cd8aff","#ffcd59"][it?.tier??4]);
      box.querySelector("h2").textContent = it
        ? rarity[it.tier]
        : "Sammlung komplett";
      cue("chime");
    });
    finish = () => {
      if (!still()) return;
      stages.forEach(clearTimeout);
      cue("Zivilisten");
      panel(
        it ? it.name : "+" + coins + " Gold",
        '<div class="prize">' +
          (it
            ? '<img src="' +
              it.image +
              '" ><h3>' +
              groups[it.slot] +
              " · " +
              rarity[it.tier] +
              "</h3><p>" +
              it.desc +
              "</p>" +
              chip("equipDrop", id, "Direkt ausrüsten", true) +
              chip("try", id, "Anprobieren")
            : "<p>Du besitzt bereits alle Inhalte dieser Kiste.</p>") +
          chip("crates", 0, "Fertig") +
          "</div>",
        "drop",
      );
    };
    after(2540, finish);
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
    if (action === "unpack") {
      document
        .querySelectorAll("[data-v=unpack]")
        .forEach((b) => (b.disabled = true));
      return send("open", { index: n, seq: a.crateSeq });
    }
    if (action === "skip") return finish?.();
    if (action === "try") return editor(n);
    if (action === "equipDrop" && a.inventory.includes(n)) {
      const slot = byId[n].slot,
        gear = { ...a.gear };
      if (slot < 3 && gear[13]) {
        Object.assign(gear, [245, 248, 251]);
        delete gear[13];
      }
      if (slot === 13) for (let i = 0; i < 3; i++) delete gear[i];
      gear[slot] = n;
      send("edit", { gear });
      close();
      return;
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
