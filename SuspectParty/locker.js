import { items, byId, rarity, tuxedo } from "./party.js";
import { colors } from "./shared.js";
import { fillTiles } from "./world.js";
const tabs = [
  [0, "Oberteile"],
  [1, "Hosen"],
  [2, "Schuhe"],
  [5, "Kopfbedeckungen"],
  [6, "Brillen"],
  [13, "Komplettoutfits"],
  [20, "Charakterfarben"],
];
const tones = ["#c1c3d0", "#68eba0", "#66bbff", "#cd8aff", "#ffcd59"];
const base = [253, 247, 249],
  noir = [245, 248, 251];
const swatches = [
  "Mandarine",
  "Minze",
  "Himbeere",
  "Flieder",
  "Honig",
  "Azur",
  "Vanille",
  "Schiefer",
].map((name, i) => ({
  name,
  id: 300 + i,
  slot: 20,
  tier: 0,
  desc: "Fellfarbe · mit jedem Outfit kombinierbar.",
}));
const worn = (gear, look, slot) =>
  slot === 20
    ? 300 + look[0]
    : slot < 3 && gear[13] === tuxedo
      ? noir[slot]
      : (gear[slot] ?? base[slot]);
export function openLocker(
  { profile: p, preview, panel, send, esc, close },
  start,
) {
  let gear = { ...p.gear },
    look = [...p.look],
    slot = byId[start]?.slot ?? 0,
    tier = -1,
    status = 0,
    selected;
  const owns = (id) => id >= 300 || p.inventory.includes(id);
  const current = () => worn(gear, look, slot);
  function choose(id) {
    selected = id;
    if (slot === 20) look[0] = id - 300;
    else {
      if (slot < 3 && gear[13]) {
        Object.assign(gear, noir);
        delete gear[13];
      }
      if (slot === 13) for (let i = 0; i < 3; i++) delete gear[i];
      gear[slot] = id;
    }
    preview(look, gear);
  }
  if (start) choose(start);
  else preview(look, gear);
  panel(
    "Spind",
    '<div id="locker"><nav></nav><section></section><footer><button id="applyKit">Ausrüsten</button><button id="undoKit">Zurücksetzen</button></footer><details><summary>Sets & Spielername</summary><div id="sets"></div><input id="nick" maxlength="16" aria-label="Spielername" value="' +
      esc(p.name) +
      '" ' +
      (p.login ? "disabled" : "") +
      '><input id="setName" maxlength="24" placeholder="Als Set speichern …"></details></div><div class="turnHint">↔　Zum Drehen ziehen</div>',
    "edit",
  );
  const root = document.getElementById("locker"),
    area = root.querySelector("section"),
    apply = root.querySelector("#applyKit");
  const btn = (key, v, label, on) =>
    "<button data-" +
    key +
    '="' +
    v +
    '" aria-pressed="' +
    !!on +
    '">' +
    label +
    "</button>";
  root.querySelector("#sets").innerHTML = p.outfits
    .map((o, i) => btn("set", i, esc(o.name)))
    .join("");
  function draw() {
    root.querySelector("nav").innerHTML = tabs
      .map(([i, n]) => btn("tab", i, n, slot === i))
      .join("");
    const list = (
      slot === 20 ? swatches : items.filter((i) => i.slot === slot)
    ).filter(
      (i) =>
        (tier === -1 || tier === i.tier) &&
        (!status || owns(i.id) === (status === 1)),
    );
    const focus = list.find((i) => i.id === (selected ?? current())) ?? list[0];
    const equipped = worn(p.gear, p.look, slot);
    area.innerHTML =
      '<div class="tools">' +
      btn(
        "owned",
        0,
        ["Besitz · alle", "Im Besitz", "Gesperrt"][status] + " ↻",
        status,
      ) +
      "<div>" +
      [-1, 0, 1, 2, 3, 4]
        .map(
          (t) =>
            '<button data-tier="' +
            t +
            '" title="' +
            (rarity[t] || "Alle Seltenheiten") +
            '" aria-pressed="' +
            (tier === t) +
            '" style="--tone:' +
            (tones[t] || "white") +
            '">' +
            (t === -1 ? "Alle" : "◆") +
            "</button>",
        )
        .join("") +
      "</div></div>" +
      '<div class="tiles">' +
      list
        .map(
          (i) =>
            '<button data-pick="' +
            i.id +
            '" style="--tone:' +
            tones[i.tier] +
            '" aria-pressed="' +
            (i.id === current()) +
            '">' +
            (slot === 20
              ? '<i style="--swatch:' + colors[i.id - 300] + '"></i>'
              : '<img alt="" data-photo="' + i.id + '">') +
            "<span>" +
            i.name +
            "</span><b>" +
            (i.id === equipped ? "✓" : owns(i.id) ? "" : "🔒") +
            "</b></button>",
        )
        .join("") +
      "</div>" +
      (focus
        ? '<article style="--tone:' +
          tones[focus.tier] +
          '"><strong>' +
          focus.name +
          "</strong>　<small>" +
          rarity[focus.tier] +
          " · " +
          (focus.id === equipped
            ? "Ausgerüstet"
            : owns(focus.id)
              ? "Im Besitz"
              : "Gesperrt") +
          "</small><div>" +
          focus.desc +
          "</div></article>"
        : "<p>Keine Treffer. Filter ändern oder zurücksetzen.</p>") +
      (current() != null && current() !== (slot === 20 ? 300 : base[slot])
        ? btn("remove", 0, "Ablegen")
        : "");
    apply.disabled = !Object.values(gear).every(owns);
    apply.textContent = apply.disabled
      ? "Gesperrt · nur Vorschau"
      : "Ausrüsten & speichern";
    fillTiles(area);
  }
  root.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (b === apply) {
      const outfit = root.querySelector("#setName").value.trim();
      if (
        outfit &&
        p.outfits.length >= 12 &&
        !p.outfits.some((o) => o.name === outfit)
      ) {
        root.querySelector("#setName").value = "";
        root.querySelector("#setName").placeholder =
          "12 Sets · Namen wiederverwenden";
        return;
      }
      send("edit", {
        gear,
        look,
        outfit,
        name: root.querySelector("#nick").value,
      });
      close();
      return;
    }
    if ("tab" in d) {
      slot = +d.tab;
      selected = null;
      tier = -1;
      status = 0;
    }
    if ("pick" in d) choose(+d.pick);
    if ("tier" in d) tier = +d.tier;
    if ("owned" in d) status = (status + 1) % 3;
    if ("remove" in d) {
      if (slot === 20) look[0] = 0;
      else {
        if (slot < 3 && gear[13]) {
          Object.assign(gear, noir);
          delete gear[13];
        }
        delete gear[slot];
      }
      selected = null;
      preview(look, gear);
    }
    if ("set" in d || b.id === "undoKit") {
      const o = p.outfits[d.set] || p;
      gear = { ...o.gear };
      look = [...o.look];
      selected = null;
      status = 0;
      tier = -1;
      preview(look, gear);
    }
    draw();
    if ("pick" in d)
      area.querySelector("article")?.scrollIntoView({ block: "nearest" });
  };
  draw();
}
