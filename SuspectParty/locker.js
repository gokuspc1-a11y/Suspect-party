import { items, byId, rarity, groups } from "./party.js";
import { colors } from "./shared.js";
const tabs = [3, 20, 0, 1, 2, 5, 6, 13, 10, 11, 7, 8, 9].map((i) => [
  i,
  groups[i],
]);
const tones = ["#c1c3d0", "#68eba0", "#66bbff", "#cd8aff", "#ffcd59"];
const base = { 0: 253, 1: 247, 2: 249, 3: 262, 7: 275, 8: 280, 9: 283 },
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
  desc: "Farbe für die Hauskatze · wechselt beim Auswählen zur Hauskatze.",
}));
const worn = (gear, look, slot) =>
  slot === 20
    ? gear[3] && gear[3] !== 262
      ? null
      : 300 + look[0]
    : slot < 3 && gear[13]
      ? noir[slot]
      : (gear[slot] ?? base[slot]);
export function openLocker(
  { profile: p, preview, panel, send, esc, close },
  start,
) {
  let gear = { ...p.gear },
    look = [...p.look],
    slot = byId[start]?.slot ?? 3,
    tier = -1,
    replace = "",
    selected;
  const owns = (id) =>
    swatches.some((i) => i.id === id) || p.inventory.includes(id);
  const current = () => worn(gear, look, slot);
  function choose(id) {
    if (!owns(id)) return;
    selected = id;
    if (slot === 20) {
      look[0] = id - 300;
      gear[3] = 262;
    } else {
      if (slot < 3 && gear[13]) {
        Object.assign(gear, noir);
        delete gear[13];
      }
      if (slot === 13) for (let i = 0; i < 3; i++) delete gear[i];
      gear[slot] = id;
    }
    preview(look, gear, slot);
  }
  if (start && owns(start)) choose(start);
  else preview(look, gear, slot);
  panel(
    "Spind",
    '<div id="locker"><nav></nav><section></section><footer><button id="applyKit">Ausrüsten</button><button id="undoKit">Zurücksetzen</button></footer><details><summary>Sets & Spielername</summary><div id="sets"></div><input id="nick" maxlength="16" aria-label="Spielername" value="' +
      esc(p.name) +
      '" ' +
      (p.login ? "disabled" : "") +
      '><input id="setName" maxlength="24" placeholder="Als Set speichern …"></details></div><div class="turnHint">Ziehen · Drehen　Rad oder zwei Finger · Zoom</div>',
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
    .map(
      (o, i) =>
        '<div class="setRow">' +
        btn("wear", i, esc(o.name)) +
        btn("set", i, "Ändern") +
        btn("erase", i, "Löschen") +
        "</div>",
    )
    .join("");
  if (p.archive?.length)
    root.querySelector("#sets").innerHTML +=
      "<small>Archiv · Alte Sets übernehmen</small>" +
      p.archive.map((o, i) => btn("archive", i, esc(o.name))).join("");
  function draw() {
    root.querySelector("nav").innerHTML = tabs
      .map(([i, n]) => btn("tab", i, n, slot === i))
      .join("");
    root
      .querySelector("nav [aria-pressed=true]")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    const list = (
      slot === 20 ? swatches : items.filter((i) => i.slot === slot)
    ).filter((i) => (tier === -1 || tier === i.tier) && owns(i.id));
    const focus = list.find((i) => i.id === (selected ?? current())) ?? list[0];
    const equipped = worn(p.gear, p.look, slot);
    area.innerHTML =
      '<div class="tools">' +
      "<strong>" +
      groups[slot] +
      "</strong><div>" +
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
              : '<img alt="" data-photo="' +
                i.id +
                '" src="' +
                i.image +
                '">') +
            "<span>" +
            i.name +
            "</span><b>" +
            (i.id === equipped ? "✓" : "") +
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
          (focus.id === equipped ? "Ausgerüstet" : "Im Besitz") +
          "</small><div>" +
          focus.desc +
          "</div></article>"
        : "<p>Hier ist noch nichts. Prüfe deinen Filter oder öffne eine Kiste.</p>") +
      (current() != null && current() !== (slot === 20 ? 300 : base[slot])
        ? btn("remove", 0, "Ablegen")
        : "");
    apply.disabled = !Object.values(gear).every(owns);
    apply.textContent = "Ausrüsten & speichern";
  }
  root.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if (b === apply) {
      const outfit = root.querySelector("#setName").value.trim();
      if (
        outfit &&
        !replace &&
        p.outfits.length >= 5 &&
        !p.outfits.some((o) => o.name === outfit)
      ) {
        root.querySelector("#setName").value = "";
        root.querySelector("#setName").placeholder =
          "5 Sets · Namen wiederverwenden";
        return;
      }
      send("edit", {
        gear,
        look,
        outfit,
        replace,
        name: root.querySelector("#nick").value,
      });
      close();
      return;
    }
    if ("tab" in d) {
      slot = +d.tab;
      preview(look, gear, slot);
      selected = null;
      tier = -1;
    }
    if ("wear" in d) {
      const { gear, look } = p.outfits[d.wear];
      send("edit", { gear, look });
      close();
      return;
    }
    if ("erase" in d) {
      const o = p.outfits[d.erase];
      if (b.textContent !== "Sicher?") {
        b.textContent = "Sicher?";
        return;
      }
      send("edit", { removeSet: o.name });
      close();
      return;
    }
    if ("archive" in d) {
      const o = p.archive[d.archive];
      gear = { ...o.gear };
      look = [...o.look];
      preview(look, gear);
      selected = null;
    }
    if ("pick" in d) choose(+d.pick);
    if ("tier" in d) tier = +d.tier;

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
      preview(look, gear, slot);
    }
    if ("set" in d || b.id === "undoKit") {
      const o = p.outfits[d.set] || p;
      root.querySelector("#setName").value = replace =
        d.set != null ? o.name : "";
      gear = { ...o.gear };
      look = [...o.look];
      selected = null;

      tier = -1;
      preview(look, gear, slot);
    }
    draw();
    if ("pick" in d)
      area.querySelector("article")?.scrollIntoView({ block: "nearest" });
  };
  draw();
}
