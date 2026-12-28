import { voiceLevel } from "./voice.js";
import { byId } from "./party.js";
import * as T from "three";
import { stations, furniture, free, queueJump, step } from "./motion.js";
import { cue } from "./audio.js";
const { sin, cos, PI } = Math,
  clamp = T.MathUtils.clamp;
const smooth = (x) => T.MathUtils.smoothstep(x, 0, 1);
export function build({
  scene,
  group,
  box,
  oval,
  drum,
  band,
  ring,
  glow,
  brass: g,
  flat,
  sign,
  medallion,
  batch,
  shadow,
  sparkle,
}) {
  const root = group(scene),
    base = group(root),
    wood = 0x532638,
    dark = 0x28182a,
    maroon = 0x751938,
    plum = 0x402242,
    light = flat(0xffdb94),
    ink = 0x161530;
  function surface(w, h, paint, lit = true) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    paint(c.getContext("2d"));
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return lit
      ? new T.MeshStandardMaterial({ map, roughness: 0.55 })
      : new T.MeshBasicMaterial({ map });
  }
  const floor = surface(2048, 2048, (c) => {
    c.fillStyle = "#241427";
    c.fillRect(0, 0, 2048, 2048);
    c.translate(1024, 1024);
    c.rotate(0.785);
    for (let i = -27; i < 27; i++)
      for (let j = -7; j < 7; j++) {
        const x = j * 256 + (i % 2) * 128,
          y = i * 64;
        c.fillStyle = ["#773935", "#683236", "#804235", "#5d2c32", "#753437"][
          Math.abs(3 * i + j) % 5
        ];
        c.fillRect(x, y, 254, 62);
        for (let k = 0; k < 55; k++) {
          c.fillStyle = k % 2 ? "#ffbf9614" : "#260d221c";
          c.fillRect(
            x + Math.random() * 159,
            y + Math.random() * 61,
            Math.random() * 94,
            1,
          );
        }
        c.fillStyle = "#ffcb932f";
        c.fillRect(x, y, 254, 1);
      }
  });
  floor.roughness = 0.38;
  floor.metalness = 0.08;
  box(base, floor, 0, -0.12, 0, 28, 0.24, 28);
  box(base, ink, 0, 11.1, 0, 28, 0.2, 28);
  const city = surface(
    384,
    768,
    (c) => {
      const sky = c.createLinearGradient(0, 0, 0, 768);
      sky.addColorStop(0, "#111639");
      sky.addColorStop(0.66, "#9557ad");
      sky.addColorStop(1, "#ed997b");
      c.fillStyle = sky;
      c.fillRect(0, 0, 384, 768);
      c.fillStyle = "#ffecc2";
      for (let i = 0; i < 95; i++)
        c.fillRect(Math.random() * 384, Math.random() * 455, 2, 2);
      for (let l = 0; l < 3; l++)
        for (let x = 0; x < 384; x += 42) {
          let y = 390 + l * 102 - 120 * Math.random();
          c.fillStyle = ["#513778", "#302659", "#181837"][l];
          c.fillRect(x, y, 46, 600);
          c.fillRect(x + 13, y - 17, 17, 22);
          for (let a = 5; a < 40; a += 10)
            for (let b = y + 7; b < 768; b += 18)
              if (Math.random() < 0.39) {
                c.fillStyle = Math.random() < 0.5 ? "#ffc383" : "#af91f5";
                c.fillRect(x + a, b, 4, 8);
              }
        }
    },
    false,
  );
  function framed(p, x, y, z, w, h, color) {
    box(p, dark, x, y, z, w + 0.14, h + 0.14, 0.14, 0.05);
    box(p, g, x, y, z + 0.08, w, h, 0.05);
    box(p, color, x, y, z + 0.115, w - 0.1, h - 0.1, 0.055);
  }
  const doors = [];
  for (let i = 0; i < 4; i++) {
    const pivot = group(base);
    pivot.rotation.y = (i * PI) / 2;
    const b = group(pivot, 0, 0, -14);
    box(b, plum, 0, 5.5, -0.25, 28, 11, 0.48);
    for (const y of [0.22, 1.94, 9.52, 10.66]) {
      box(b, wood, 0, y, 0, 28, 0.36, 0.48);
      box(b, g, 0, y + 0.116, 0.25, 28, 0.052, 0.06);
    }
    for (let x = -13; x <= 13; x += 2) framed(b, x, 1.06, 0, 1.78, 1.34, dark);
    for (const x of [-13, -6.5, 6.5, 13]) {
      box(b, wood, x, 5, 0.3, 0.85, 10, 0.63, 0.1);
      for (const y of [0.44, 1.88, 8.85, 9.29])
        box(b, g, x, y, 0.3, 1.02, 0.16, 0.89, 0.06);
      for (const s of [-1, 1])
        box(b, g, x + s * 0.3, 5.5, 0.62, 0.045, 7, 0.035);
      oval(b, g, x, 4.56, 0.68, 0.38, 0.72, 0.125);
      oval(b, light, x, 4.66, 0.84, 0.215, 0.5, 0.21);
      glow(b, x, 4.7, 1, 0xff983a, 3.8, 0.56);
    }
    for (const x of [-9.75, -3.25, 3.25, 9.75]) {
      if (i % 2 === 0 && Math.abs(x) < 4) continue;
      framed(b, x, 5.58, 0.04, 4.7, 6.46, city);
      for (const d of [-1, 0, 1])
        box(b, g, x + d * 1.07, 5.6, 0.24, 0.064, 6.4, 0.066);
      for (const y of [4.1, 7.5]) box(b, g, x, y, 0.24, 4.68, 0.068, 0.07);
      for (const s of [-1, 1])
        for (let j = 0; j < 4; j++)
          oval(
            b,
            j % 2 ? maroon : 0x581331,
            x + s * (2.08 + j * 0.193),
            5.58,
            0.33,
            0.23,
            3.89,
            0.242,
          );
      for (let j = -1; j < 2; j++)
        oval(b, maroon, x + j * 1.46, 8.934, 0.32, 1.59, 0.66, 0.28);
    }
    if (i === 2) {
      framed(b, 0, 6, 0.1, 10.6, 6.2, city);
      oval(b, light, 0, 7, 0.32, 1.05, 1.05, 0.05);
      glow(b, 0, 7, 0.44, 0xffdf9f, 5, 0.42);
      for (let x = -4; x <= 4; x += 2) box(b, g, x, 6, 0.4, 0.07, 6, 0.12);
    }
  }
  // Twin libraries with inlaid rails, cloth bindings and two house portraits.
  for (const s of [-1, 1]) {
    const shelf = group(base, s * 7.7, 0, 13.43);
    shelf.rotation.y = PI;
    box(shelf, dark, 0, 2.77, 0, 4.2, 5.55, 0.65, 0.065);
    for (let row = 0; row < 5; row++) {
      const y = 0.44 + row * 0.88;
      box(shelf, wood, 0, y, 0.27, 4.19, 0.14, 0.82, 0.055);
      box(shelf, g, 0, y, 0.69, 4.11, 0.038, 0.024);
      for (let k = 0; k < 14; k++) {
        const x = k * 0.269 - 1.74,
          h = 0.476 + 0.061 * ((k * 3 + row) % 5);
        box(
          shelf,
          [0x803448, 0x296067, 0x98472a, 0x593668, 0x202542][(row + k * 3) % 5],
          x,
          y + 0.067 + h / 2,
          0.436,
          0.254,
          h,
          0.41,
          0.026,
        );
        box(shelf, g, x, y + h - 0.062, 0.646, 0.173, 0.027, 0.02);
      }
    }
    box(shelf, wood, 0, 4.92, 0.17, 4.49, 0.21, 0.97, 0.061);
    framed(shelf, 0, 6.85, 0.1, 3.54, 3.51, ink);
    band(shelf, g, 0, 6.88, 0.34, 1.36, 0.042);
    const fur = s < 0 ? 0xd77742 : 0x9d87cc;
    for (const d of [-1, 1])
      drum(shelf, fur, 0.62 * d, 7.53, 0.39, 0.39, 0.786, 0.06, 8).rotation.z =
        -0.29 * d;
    oval(shelf, fur, 0, 6.99, 0.53, 0.993, 0.782, 0.21);
    for (const d of [-1, 1]) {
      oval(shelf, dark, 0.37 * d, 7, 0.75, 0.115, 0.187, 0.055);
      oval(shelf, light, 0.37 * d - 0.035, 7.07, 0.813, 0.031);
      oval(shelf, 0xffdba5, 0.14 * d, 6.684, 0.757, 0.209, 0.154, 0.055);
      oval(
        shelf,
        maroon,
        d * 0.198,
        6.117,
        0.63,
        0.235,
        0.133,
        0.044,
      ).rotation.z = d * 0.34;
    }
    oval(shelf, dark, 0, 6.756, 0.84, 0.092, 0.058, 0.044);
  }
  const pendulums = [],
    hands = [];
  // The gilded portal and the two clock towers.
  const passage = surface(
    512,
    640,
    (c) => {
      const haze = c.createRadialGradient(256, 345, 20, 256, 345, 396);
      haze.addColorStop(0, "#fffae2");
      haze.addColorStop(0.4, "#ffd182");
      haze.addColorStop(1, "#932e50");
      c.fillStyle = haze;
      c.fillRect(0, 0, 512, 640);
      for (let j = 0; j < 5; j++) {
        const r = 255 - j * 39;
        c.lineWidth = 6;
        c.strokeStyle = "rgba(255,244,185," + (0.78 - j * 0.12) + ")";
        c.beginPath();
        c.moveTo(256 - r, 640);
        c.arc(256, 302, r, Math.PI, 0);
        c.lineTo(256 + r, 640);
        c.stroke();
      }
      for (let i = 0; i < 330; i++) {
        c.fillStyle = "#fffee2ac";
        c.beginPath();
        c.arc(
          Math.random() * 512,
          Math.random() * 640,
          Math.random() * 2,
          0,
          7,
        );
        c.fill();
      }
    },
    false,
  );
  box(base, passage, 0, 3.61, -13.75, 6, 7.25, 0.25);
  const wash = new T.PointLight(0xffc15a, 0, 10);
  root.add(wash);
  wash.position.set(0, 3, -11);
  const rays = group(root);
  for (let j = 0; j < 6; j++)
    glow(rays, Math.sin(j * 2.7) * 1.3, 1 + j * 0.73, -12, 0xffdb94, 5, 0.45);
  for (const s of [-1, 1]) {
    const hinge = group(root, 3 * s, 0, -13.35);
    doors.push([hinge, s]);
    framed(hinge, -1.5 * s, 3.63, 0, 3, 7.27, wood);
    framed(hinge, -1.5 * s, 3.64, 0.18, 2.52, 6.75, dark);
    for (const y of [1.32, 5.95])
      box(hinge, g, -1.5 * s, y, 0.35, 1.08, 1.08, 0.065).rotation.z = PI / 4;
    for (const y of [1.32, 5.95])
      box(hinge, maroon, -1.5 * s, y, 0.4, 0.91, 0.91, 0.065).rotation.z =
        PI / 4;
    band(hinge, g, -1.5 * s, 3.7, 0.44, 0.97, 0.05);
    sparkle(hinge, -1.5 * s, 3.7, 0.46, 0.74, light);
    box(hinge, g, -0.36 * s, 3, 0.41, 0.13, 1.31, 0.2, 0.05);
    const x = s * 4.4;
    box(base, wood, x, 3, -12.84, 1.82, 6, 1.47, 0.16);
    framed(base, x, 2.32, -12.09, 1.35, 3.85, dark);
    const swing = group(root, x, 4.09, -11.84);
    pendulums.push(swing);
    box(swing, g, 0, -1.34, 0, 0.068, 2.7, 0.06);
    oval(swing, g, 0, -2.68, 0, 0.364, 0.364, 0.09);
    band(swing, dark, 0, -2.68, 0.083, 0.237, 0.023);
    sparkle(swing, 0, -2.68, 0.109, 0.174, light);
    oval(base, light, x, 5.13, -12, 0.749, 0.749, 0.098);
    band(base, g, x, 5.13, -11.91, 0.735, 0.076);
    for (let l = 0; l < 12; l++)
      oval(
        base,
        dark,
        x + 0.59 * sin((l * PI) / 6),
        5.13 + 0.59 * cos((l * PI) / 6),
        -11.9,
        0.038,
      );
    const hour = group(root, x, 5.13, -11.86),
      minute = group(root, x, 5.13, -11.81);
    box(hour, dark, 0, 0.146, 0, 0.073, 0.34, 0.04);
    box(minute, dark, 0, 0.231, 0, 0.048, 0.52, 0.035);
    oval(minute, g, 0, 0, 0.045, 0.066);
    hands.push([hour, minute]);
    oval(base, g, x, 6, -12.84, 0.95, 0.56, 0.74);
  }
  framed(base, 0, 7.94, -13.24, 6.6, 1.18, dark);
  sign(
    base,
    "S U S P E C T   ◆   M A N O R",
    0,
    7.94,
    -13.05,
    5.65,
    0.76,
    "#28182a",
    "#f7cb89",
  );
  for (let i = 0; i < 3; i++) {
    box(
      base,
      [g, maroon, 0x561833][i],
      0,
      0.015 + i * 0.009,
      -7,
      5.1 - i * 0.17,
      0.023,
      13,
    );
  }
  drum(base, 0x691333, 0, 0.048, 0, 6.76, 0.04, 1, 96);
  drum(base, 0x442041, 0, 0.067, 0, 6.21, 0.04, 1, 96);
  medallion(base, 6.07, 0.098);
  ring(base, g, 0.09, 6.57, 0.039);
  // Hearth, tufted seating and low table
  const flames = [];
  box(base, wood, -9, 2.2, -12.64, 6, 4.4, 1.65, 0.18);
  framed(base, -9, 1.5, -11.76, 4.53, 2.95, ink);
  for (const y of [0.17, 3.15, 3.43])
    box(base, y === 3.15 ? g : dark, -9, y, -12.1, 6.48, 0.24, 2.35, 0.083);
  for (let i = -3; i <= 3; i++) {
    oval(base, 0x341828, -9 + i * 0.441, 0.47, -11.25, 0.48, 0.21, 0.33);
    const spark = group(root, -9 + i * 0.44, 0.52, -11.38);
    flames.push(spark);
    for (const j of [0, 1]) {
      const tongue = drum(
        spark,
        flat(j ? 0xffe379 : i % 2 ? 0xff7432 : 0xffb039),
        0.05 * j,
        0.72 - j * 0.21,
        0.19 * j,
        0.374 - j * 0.13,
        1.58 - j * 0.52,
        0.032,
        12,
      );
      tongue.rotation.z = ((i % 3) - 1) * 0.19 + 0.13 * j;
      oval(
        spark,
        flat(j ? 0xffef99 : 0xff8634),
        0,
        0.19,
        j * 0.22,
        0.367 - j * 0.1,
        0.33,
        0.23,
      );
    }
  }
  const fire = new T.PointLight(0xff782e, 35, 10);
  fire.position.set(-9, 2, -10);
  root.add(fire);
  glow(base, -9, 1.56, -10.85, 0xff7622, 6, 0.89);
  box(base, wood, -9, 0.49, -4, 6.65, 0.63, 2.13, 0.22);
  box(base, maroon, -9, 1.46, -3.2, 6.69, 2, 0.56, 0.27);
  for (const x of [-11, -9, -7]) {
    box(base, 0xa2314b, x, 0.884, -4.21, 1.96, 0.406, 1.57, 0.189);
    for (let j = 0; j < 3; j++)
      for (const d of [-1, 0, 1])
        oval(base, g, x + d * 0.573, 1.4 + j * 0.38, -3.497, 0.052);
  }
  for (const x of [-12.17, -5.83])
    box(base, maroon, x, 1.19, -4, 0.59, 1.13, 2.39, 0.24);
  box(base, wood, -9, 0.84, -8, 3.66, 0.24, 1.85, 0.12);
  for (const x of [-10.45, -7.55])
    for (const z of [-8.65, -7.35]) drum(base, g, x, 0.41, z, 0.095, 0.8);
  for (let i = 0; i < 3; i++)
    box(
      base,
      [maroon, plum, wood][i],
      -9.62,
      1.05 + i * 0.13,
      -8,
      1,
      0.135,
      0.695,
      0.032,
    ).rotation.y = i * 0.26;
  for (const x of [-8.5, -8.1, -7.7]) {
    drum(base, 0xffe6c6, x, 1.21, -8, 0.113, 0.5);
    oval(base, light, x, 1.534, -8, 0.052, 0.12, 0.052);
  }
  // Dressing alcove, vault and horn gramophone
  framed(base, 9, 3.11, -12.32, 3.64, 5.94, 0x59517b);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      oval(base, light, 9 + s * 1.586, 0.8 + i * 0.65, -12.05, 0.107);
    box(base, wood, 9 + s * 2.83, 2.3, -12.84, 1.68, 4.6, 1.93, 0.12);
    for (let i = 0; i < 4; i++) {
      const x = 9 + s * 2.83 - 0.55 + i * 0.35;
      box(
        base,
        [maroon, ink, 0x277080, 0xc78351][i],
        x,
        2.64,
        -11.82,
        0.33,
        1.96,
        0.76,
        0.14,
      );
      band(base, g, x, 3.72, -11.86, 0.13, 0.025);
    }
    box(base, g, 9 + s * 2.83, 3.82, -11.86, 1.68, 0.071, 0.085);
  }
  for (let i = 0; i < 3; i++)
    box(
      base,
      0x9888ae,
      8.35 + i * 0.55,
      3.2,
      -12.124,
      0.126,
      2.27,
      0.033,
    ).rotation.z = -0.34;
  sign(base, "ATELIER", 9, 5.46, -12.07, 2.49, 0.52, "#311c35", "#ffd996");
  drum(base, maroon, 9, 0.145, -11.46, 1.66, 0.29);
  ring(base, g, 0.29, 1.5, 0.032).position.set(9, 0.29, -11.46);
  for (const s of [-1, 1]) {
    const p = group(base, 11 * s, 0, s === 1 ? 1 : 2);
    p.rotation.y = (-s * PI) / 2;
    drum(p, wood, 0, 0.48, 0, 1.41, 0.94);
    ring(p, g, 0.95, 1.38, 0.06);
    if (s === 1) {
      box(p, maroon, 0, 1.52, 0, 2.28, 1.1, 1.55, 0.18);
      box(p, maroon, 0, 2, 0, 2.3, 0.88, 1.59, 0.39);
      for (const x of [-0.85, 0.85])
        box(p, g, x, 1.667, 0, 0.156, 1.54, 1.66, 0.073);
      box(p, light, 0, 1.84, 0.8, 2.18, 0.068, 0.066);
      box(p, g, 0, 1.72, 0.845, 0.42, 0.48, 0.12, 0.036);
      sparkle(p, 0, 1.72, 0.92, 0.16, dark);
      glow(p, 0, 2, 0.9, 0xffba39, 3);
    } else {
      box(p, wood, 0, 1.26, 0, 1.85, 0.55, 1.46, 0.096);
      drum(p, ink, 0, 1.58, 0, 0.708, 0.07);
      drum(p, g, 0, 1.62, 0, 0.236, 0.05);
      drum(p, g, 0, 2, -0.54, 0.1, 1.46);
      drum(p, g, 0, 2.81, 0, 0.162, 1.46, 5.5).rotation.x = 1.09;
      oval(p, 0x954129, 0, 3.15, 0.66, 0.819, 0.819, 0.094).rotation.x = -0.48;
    }
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.06;
    box(base, wood, x, 1, 12, 0.98, 2, 1.56, 0.07);
    drum(base, g, x, 2.28, 12, 0.096, 0.65);
    drum(base, g, x, 2.86, 12, 0.17, 0.7, 2.43);
    sparkle(base, x, 3.674, 12, 0.34, light);
    for (const side of [-1, 1])
      band(base, g, x + side * 0.31, 2.95, 12, 0.21, 0.041);
    box(base, g, x, 1.39, 11.202, 0.72, 0.42, 0.045, 0.02);
    box(base, dark, x, 1.39, 11.17, 0.65, 0.36, 0.04);
    for (let k = 0; k < 1 + Math.abs(i); k++)
      oval(base, light, x + (k - Math.abs(i) / 2) * 0.123, 1.39, 11.13, 0.036);
  }
  for (const [x, z] of [
    [11, 10],
    [-11, 10],
    [12, -7],
    [-12, -7],
  ]) {
    drum(base, wood, x, 0.7, z, 0.72, 1.4, 1.2);
    ring(base, g, 0, 0.86, 0.066).position.set(x, 1.36, z);
    for (let i = 0; i < 11; i++) {
      const p = group(base, x, 1.25, z);
      p.rotation.y = i * 2.4;
      oval(
        p,
        i % 2 ? 0x256052 : 0x348067,
        0.464,
        1.01,
        0,
        0.263,
        1.34,
        0.173,
      ).rotation.z = -0.32 - i * 0.051;
    }
  }
  for (const [x, z, w, d] of furniture)
    shadow(group(base, x, 0.031, z), Math.max(w, d) * 1.3);
  for (let i = 0; i < 3; i++) {
    const r = 1 + i * 0.84,
      y = 7.76 + i * 0.76;
    ring(base, g, y, r, 0.087);
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6,
        x = r * sin(a),
        z = r * cos(a);
      drum(base, g, x, y + 0.237, z, 0.062, 0.5);
      oval(base, light, x, y + 0.56, z, 0.108, 0.216, 0.108);
      oval(base, light, x, y - 0.234, z, 0.057, 0.206, 0.057);
      if (i === 2 && j % 3 === 0) glow(base, x, y + 0.62, z, 0xffcc88, 2, 0.55);
    }
  }
  drum(base, g, 0, 9.24, 0, 0.102, 3.57);
  oval(base, light, 0, 7.47, 0, 0.379, 0.624, 0.379);
  for (const s of [-1, 1]) {
    const runner = group(base, s * 8, 0.043, -4.2);
    runner.rotation.y = s * 0.15;
    box(runner, maroon, 0, 0, 0, 4, 0.028, 5.75);
    for (const edge of [-1, 1]) {
      box(runner, g, edge * 1.84, 0.018, 0, 0.048, 0.009, 5.45);
      box(runner, g, 0, 0.018, edge * 2.7, 3.72, 0.009, 0.048);
    }
    for (let i = -2; i <= 2; i++)
      box(runner, 0x9b4950, 0, 0.017, i * 1.04, 0.68, 0.01, 0.68).rotation.y =
        PI / 4;
    for (const z of [-3, 6]) {
      const lamp = group(base, s * 13.53, 4.55, z);
      box(lamp, wood, 0, 0, 0, 0.29, 1.58, 0.79, 0.099);
      drum(lamp, light, -s * 0.34, 0.02, 0, 0.22, 0.85, 1.38);
      for (const k of [-1, 1])
        drum(lamp, g, -s * 0.34, k * 0.46, 0, 0.319, 0.08);
      glow(base, s * 13.01, 4.55, z, 0xffaa63, 2.6, 0.47);
    }
  }
  // Pools of warm light below the sconces share one baked falloff.
  const washMap = surface(
    128,
    128,
    (c) => {
      const gradient = c.createRadialGradient(64, 64, 1, 64, 64, 64);
      gradient.addColorStop(0, "#ffbd73");
      gradient.addColorStop(1, "#000");
      c.fillStyle = gradient;
      c.fillRect(0, 0, 128, 128);
    },
    false,
  );
  Object.assign(washMap, {
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const pool = new T.PlaneGeometry(5, 5);
  for (const x of [-11.9, 11.9])
    for (const z of [-3, 6]) {
      const plane = new T.Mesh(pool, washMap);
      plane.rotation.x = -PI / 2;
      plane.position.set(x, 0.012, z);
      base.add(plane);
    }
  const throws = new Map();
  stations.forEach(([x, z], i) => {
    const stand = group(base, x, 0, z);
    stand.rotation.y = i === 0 ? PI / 2 : i === 1 ? -PI / 2 : 0;
    drum(stand, wood, 0, 1.08, -0.14, 0.085, 2.2);
    drum(stand, g, 0, 0.07, 0, 0.53, 0.14, 0.8);
    if (i === 1) {
      box(stand, wood, 0, 2.68, 0, 2, 1.49, 0.18, 0.09);
      box(stand, light, 0, 2.68, 0.105, 1.8, 1.3, 0.04);
      box(stand, maroon, 0, 2.57, 0.14, 0.85, 0.67, 0.04);
      box(stand, light, 0, 2.57, 0.16, 0.75, 0.56, 0.04);
      band(stand, maroon, 0, 2.29, 0.58, 0.41, 0.044).rotation.x = PI / 2;
      for (let j = 0; j < 10; j++)
        drum(
          stand,
          light,
          0.35 * sin(j * 0.628),
          2.05,
          0.58 + 0.35 * cos(j * 0.628),
          0.015,
          0.48,
          1,
          6,
        );
    } else {
      for (let j = 0; j < 8; j++)
        drum(
          stand,
          [g, dark, maroon, light][j % 4],
          0,
          2,
          0.02 * j,
          0.92 - 0.115 * j,
          0.03,
        ).rotation.x = PI / 2;
      if (i === 0)
        for (let k = 0; k < 16; k++) {
          const segment = group(stand, 0, 2, 0.161);
          segment.rotation.z = (k * PI) / 8;
          box(segment, g, 0, 0.48, 0, 0.012, 0.78, 0.01);
        }
    }
    sign(
      stand,
      ["DARTS", "KORB", "TREFFER"][i],
      0,
      3.72,
      0,
      1.9,
      0.45,
      "#311929",
      "#f9d694",
    );
  });
  batch(base);
  return {
    root,
    flight(p, age) {
      let ball = throws.get(p.id);
      if (ball) ball.visible = false;
      const index = p.action?.target;
      if (index == null || age < 0 || age > 0.76) return;
      if (!ball) {
        if (throws.size >= 12) {
          const id = throws.keys().next().value;
          ball = throws.get(id);
          throws.delete(id);
          throws.set(p.id, ball);
        }
      }
      if (!ball) {
        ball = group(root);
        const basket = group(ball);
        oval(basket, 0xe47531, 0, 0, 0, 0.214);
        for (let i = 0; i < 3; i++)
          band(basket, ink, 0, 0, 0, 0.215, 0.012).rotation.y = (i * PI) / 3;
        const dart = group(ball);
        drum(dart, g, 0, 0, 0, 0.045, 0.36, 0.15).rotation.x = PI / 2;
        box(dart, maroon, 0, 0, -0.17, 0.12, 0.12, 0.1, 0.02);
        oval(ball, light, 0, 0, 0, 0.11);
        throws.set(p.id, ball);
      }
      ball.visible = true;
      ball.children.forEach((c, j) => (c.visible = j === [1, 0, 2][index]));
      const [x, z] = stations[index],
        u = Math.min(1, age / (index === 1 ? 0.7 : 0.39));
      const b = p.action.start;
      const off = 1 - p.action.points / 10;
      ball.position.set(
        b.x +
          (x - b.x - (index === 1 ? 0.58 : 0) + (index === 2 ? off : 0)) * u,
        1.54 +
          u * (index === 1 ? 0.77 : 0.46) +
          (index === 1 ? 6.6 : 0.8) * u * (1 - u),
        b.z + (z - b.z + (index === 2 ? 0 : off)) * u,
      );
      ball.rotation.y = Math.atan2(x - b.x, z - b.z);
    },
    animate(t, open) {
      for (const obj of throws.values()) obj.visible = false;
      for (const [p, s] of doors) p.rotation.y = s * open * 1.45;
      const minutes = Date.now() / 60000 - new Date().getTimezoneOffset();
      for (const [hour, minute] of hands) {
        hour.rotation.z = (-PI * (minutes % 720)) / 360;
        minute.rotation.z = (-PI * (minutes % 60)) / 30;
      }
      for (const clock of pendulums) clock.rotation.z = 0.105 * sin(t * PI);
      wash.intensity = open * 116;
      rays.visible = open > 0.29;
      fire.intensity = 34 + sin(t * 12) * 3 + sin(t * 24) * 2;
      flames.forEach((f, i) => {
        f.scale.y = 0.61 + 0.23 * sin(t * 7 + i) + 0.09 * sin(t * 13 + i);
        f.rotation.z = sin(t * 4 + i) * 0.16;
      });
    },
  };
}
let send,
  action,
  active = false,
  targetAngle = 0,
  targetPitch = 0.229,
  angle = 0,
  pitch = 0.229,
  distance = 8.5,
  current = 7.55,
  last = "",
  sent = 0,
  local,
  seatBlend = 0,
  station,
  clockSound = 0,
  fireSound = 0,
  walkSound = 0,
  arrival,
  joy = [0, 0],
  follow;
const keys = new Set(),
  fingers = new Map(),
  $ = (id) => document.getElementById(id);
const blocked = () =>
  !$("overlay").hidden ||
  document.activeElement?.matches("input,textarea,select");
let held = false,
  padId = null,
  sprint = 0,
  snapshot = null,
  errorX = 0,
  errorZ = 0;
function clear() {
  held = false;
  padId = null;
  keys.clear();
  joy = [0, 0];
  fingers.clear();
  if ($("stick")) $("stick").style.transform = "none";
}
function seatsNear(p) {
  return [-11, -9, -7].some((x) => Math.hypot(p.x - x, p.z + 4) < 3.3);
}
function interact() {
  if (!station) return;
  if (station === "sit") send("sit");
  else if (station === "music") action("settings");
  else if (station === "crates") $("loot").click();
  else action(station);
}
export function controls(canvas, net, doAction) {
  send = net;
  action = doAction;
  const release = () => {
    clear();
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  };
  window.addEventListener("blur", release);
  document.addEventListener("focusin", () => {
    if (blocked()) release();
  });
  document.addEventListener("pointerlockchange", () => {
    clear();
    if (document.pointerLockElement === canvas && (!active || blocked()))
      release();
  });
  let fallback = !canvas.requestPointerLock;
  canvas.addEventListener("click", async (e) => {
    if (
      !active ||
      blocked() ||
      document.pointerLockElement ||
      e.pointerType === "touch" ||
      !canvas.requestPointerLock
    )
      return;
    try {
      await canvas.requestPointerLock();
      fallback = false;
    } catch {
      fallback = true;
    }
  });
  document.addEventListener("pointerlockerror", () => {
    fallback = true;
  });
  const rotate = (x, y) => {
    const k = 0.004 * clamp(Number(localStorage.sensitivity) || 1, 0.25, 2.5);
    targetAngle -= x * k;
    targetPitch = clamp(targetPitch + y * k, -0.12, 0.96);
  };
  document.addEventListener("mousemove", (e) => {
    if (active && !blocked() && document.pointerLockElement === canvas)
      rotate(e.movementX, e.movementY);
  });

  // Consume jump on the next frame, even when keyup arrives before rendering.
  window.addEventListener("keyup", (e) => {
    if (e.code === "Space") held = false;
    else keys.delete(e.code);
  });
  window.addEventListener("keydown", (e) => {
    if (!active) return;
    if (e.key === "Escape") {
      release();
      document.activeElement?.blur();
      return;
    }
    if (blocked() || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.code === "Space") e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === "Space") held = true;
    if (e.code === "KeyE") interact();
    if (e.code === "Enter") {
      e.preventDefault();
      $("lobbyText")?.focus();
    }
  });
  const pinch = () => {
    const [a, b] = [...fingers.values()];
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (active && !blocked() && (e.pointerType !== "mouse" || fallback))
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  });
  canvas.addEventListener("lostpointercapture", (e) =>
    fingers.delete(e.pointerId),
  );
  canvas.addEventListener("pointermove", (e) => {
    let p = fingers.get(e.pointerId);
    if (!active || !p || blocked()) return;
    const before = pinch(),
      dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (before) distance = clamp(distance + (before - pinch()) * 0.026, 4, 11);
    else rotate(dx, dy);
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (active && !blocked()) {
        distance = clamp(distance + e.deltaY * 0.006, 4, 11);
        e.preventDefault();
      }
    },
    { passive: false },
  );
  const pad = $("pad");
  pad.onpointerdown = (e) => {
    if (padId !== null) return;
    padId = e.pointerId;
    pad.setPointerCapture(e.pointerId);
    pad.onpointermove(e);
  };
  pad.onpointermove = (e) => {
    if (padId !== e.pointerId || !pad.hasPointerCapture(e.pointerId)) return;
    const b = pad.getBoundingClientRect(),
      x = e.clientX - b.x - b.width / 2,
      z = e.clientY - b.y - b.height / 2,
      d = Math.hypot(x, z),
      g = clamp((d - 5) / 31, 0, 1) / (d || 1);
    joy = [x * g, z * g];
    $("stick").style.transform =
      "translate(" + joy[0] * 32 + "px," + joy[1] * 32 + "px)";
  };
  pad.onlostpointercapture = (e) => {
    if (e.pointerId !== padId) return;
    padId = null;
    joy = [0, 0];
    $("stick").style.transform = "none";
  };
  $("hop").onpointerdown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    held = true;
    keys.add("Space");
  };
  $("hop").onlostpointercapture = () => (held = false);
  $("use").onclick = interact;
}
export function reset() {
  if (document.pointerLockElement) document.exitPointerLock();
  clear();
  active = false;
  local = snapshot = null;
  errorX = errorZ = sprint = 0;
  seatBlend = 0;
  arrival = null;
  follow = null;
  targetAngle = angle = 0;
  targetPitch = pitch = 0.229;
  last = "";
  current = distance;
}
export function moves(room, list) {
  if (room?.phase !== "lobby") return;
  for (const [id, x, z, a, y, seat, vx = 0, vz = 0, vy = 0] of list) {
    const p = room.players.find((q) => q.id === id);
    if (p) p.pos = { x, z, a, y, seat, vx, vz, vy, at: performance.now() };
  }
}
const solids = furniture.map(
  ([x, z, w, d, h]) =>
    new T.Box3(
      new T.Vector3(x - w - 0.34, 0, z - d - 0.34),
      new T.Vector3(x + w + 0.34, h + 0.35, z + d + 0.34),
    ),
);
const ray = new T.Ray(),
  hit = new T.Vector3();
function limit(a, b) {
  const d = b.distanceTo(a);
  ray.set(a, b.clone().sub(a).normalize());
  let m = d;
  for (const box of solids)
    if (!box.containsPoint(a) && ray.intersectBox(box, hit))
      m = Math.min(m, a.distanceTo(hit) - 0.14);
  for (const k of ["x", "z", "y"])
    if (ray.direction[k])
      m = Math.min(
        m,
        ((ray.direction[k] > 0
          ? k === "y"
            ? 7.01
            : 12.96
          : k === "y"
            ? 0.32
            : -12.96) -
          a[k]) /
          ray.direction[k],
      );
  return Math.max(0.18, m);
}
export function walk({ room, me, cast, t, dt, ms, model, camera, aim, eye }) {
  active = room.phase === "lobby";
  const self = room.players.find((q) => q.id === me),
    pos = self.pos,
    paused = !active || blocked();
  if (paused) clear();
  const ease = 1 - Math.exp(-32 * dt);
  angle += (targetAngle - angle) * ease;
  pitch += (targetPitch - pitch) * ease;
  const side =
      joy[0] +
      (keys.has("KeyD") || keys.has("ArrowRight")) -
      (keys.has("KeyA") || keys.has("ArrowLeft")),
    fwd =
      joy[1] +
      (keys.has("KeyS") || keys.has("ArrowDown")) -
      (keys.has("KeyW") || keys.has("ArrowUp")),
    norm = Math.max(1, Math.hypot(side, fwd));
  const x = (side * cos(angle) + fwd * sin(angle)) / norm,
    z = (fwd * cos(angle) - side * sin(angle)) / norm,
    fast =
      keys.has("ShiftLeft") ||
      keys.has("ShiftRight") ||
      Math.hypot(...joy) > 0.9,
    jump = keys.delete("Space");
  const key = [x, z, fast, held].join();
  if (
    active &&
    (jump || ((x || z) && t - sent > 0.1) || (key !== last && t - sent > 0.032))
  ) {
    send("walk", { x, z, fast, jump, held });
    sent = t;
    last = key;
  }
  // Reconcile each server sample once. Never drag towards a stale packet.
  if (!local || pos.seat !== local.seat || !active) {
    local = { ...pos };
    snapshot = pos;
    errorX = errorZ = 0;
  } else if (snapshot !== pos) {
    snapshot = pos;
    errorX = pos.x + (pos.vx || 0) * 0.045 - local.x;
    errorZ = pos.z + (pos.vz || 0) * 0.045 - local.z;
    if (Math.hypot(errorX, errorZ) > 2.8) {
      local = { ...pos };
      errorX = errorZ = 0;
    } else if (pos.y > 0.45 && !local.y && pos.vy > 0) {
      local.y = pos.y;
      local.vy = pos.vy;
    }
  }
  const before = local.y;
  if (jump) queueJump(local);
  if (active && local.seat < 0) {
    const blend = 1 - Math.exp(-dt * (x || z ? 3 : 16));
    if (free(local.x + errorX * blend, local.z)) local.x += errorX * blend;
    if (free(local.x, local.z + errorZ * blend)) local.z += errorZ * blend;
    errorX *= 1 - blend;
    errorZ *= 1 - blend;
    step(local, x, z, fast, dt, held);
    if (!before && local.y) cue("takeoff");
    if (before && !local.y) cue("landing");
  }
  const at = (u, v, r) => Math.hypot(local.x - u, local.z - v) < r;
  if (active && at(-9, -11, 6) && t > fireSound) {
    cue("crackle");
    fireSound = t + 0.115 + Math.random() * 0.32;
  }
  if (active && at(0, -12, 8) && t > clockSound) {
    cue("clock");
    clockSound = t + 1;
  }
  station =
    local.seat >= 0 || seatsNear(local)
      ? "sit"
      : at(9, -12, 4.4)
        ? "edit"
        : at(11, 1, 3.9)
          ? "crates"
          : at(-11, 2, 4)
            ? "music"
            : at(0, 12, 4.7)
              ? "stats"
              : null;
  const use = $("use");
  use.hidden = !active || !station;
  if (station)
    use.textContent =
      "E · " +
      {
        sit: local.seat >= 0 ? "Aufstehen" : "Hinsetzen",
        edit: "Spind",
        crates: "Kisten",
        music: "Audio & Kamera",
        stats: "Statistik",
      }[station];
  const open = active ? 0 : smooth((ms - 4300) / 2450);
  model.animate(t, open);
  seatBlend +=
    ((local.seat >= 0 ? 1 : 0) - seatBlend) * (1 - Math.exp(-dt * 5));
  const orbit = angle + (PI - 0.31) * seatBlend;
  const target = new T.Vector3(
    local.x,
    2.1 + local.y * 0.36 + 0.53 * seatBlend,
    local.z,
  );
  if (!follow) follow = target.clone();
  follow.lerp(target, 1 - Math.exp(-dt * 17));
  aim.copy(follow);
  eye
    .set(sin(orbit) * cos(pitch), sin(pitch), cos(orbit) * cos(pitch))
    .multiplyScalar(distance * (1 - 0.23 * seatBlend))
    .add(aim);
  let stop = limit(aim, eye);
  if (stop < 5.25) {
    const lift = 1 - T.MathUtils.smoothstep(stop, 1.5, 5.25);
    eye
      .copy(ray.direction)
      .multiplyScalar(stop * (1 - 0.35 * lift))
      .add(aim);
    eye.y += 4.4 * lift;
    stop = limit(aim, eye);
  }
  current = Math.min(
    stop,
    current + (stop - current) * (1 - Math.exp(-dt * 6)),
  );
  eye.copy(ray.direction).multiplyScalar(current).add(aim);
  sprint +=
    (clamp((Math.hypot(local.vx || 0, local.vz || 0) - 4.25) / 2.75, 0, 1) -
      sprint) *
    (1 - Math.exp(-6 * dt));
  camera.fov =
    (camera.aspect < 0.74 ? 65 : 52) +
    clamp(+localStorage.viewAngle || 0, -6, 10) +
    (localStorage.comfort === "on" ? 0 : sprint * 3);
  if (!active) {
    if (!arrival) arrival = [eye.clone(), aim.clone()];
    const u = smooth((ms - 3000) / 2150),
      v = smooth((ms - 5000) / 3020);
    aim.copy(arrival[1]).lerp(new T.Vector3(0, 4 - v * 0.6, -13.6), u);
    eye
      .copy(arrival[0])
      .lerp(new T.Vector3(0, 4.9 - v * 1.5, 1.55 - v * 14.15), u);
    eye.y += sin(PI * u) * 2.5;
  } else arrival = null;
  camera.position.copy(eye);
  camera.lookAt(aim);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  for (const p of room.players) {
    const c = cast.get(p.id),
      o = c.root,
      b = p === self ? local : p.pos,
      sit = b.seat >= 0;
    if (!c.walking) {
      o.position.set(b.x, 0, b.z);
      o.rotation.y = b.a;
      c.walking = true;
      c.sit = sit;
    }
    if (c.sit !== sit) {
      c.sit = sit;
      c.settle = 0.28;
    }
    c.settle = Math.max(0, (c.settle || 0) - dt);
    const k = p === self && !c.settle ? 1 : 1 - Math.exp(-dt * 17);
    const lead =
      p !== self && b.at
        ? clamp((performance.now() - b.at) / 1000, 0, 0.068)
        : 0;
    o.position.lerp(
      new T.Vector3(
        b.x + (b.vx || 0) * lead,
        sit ? 0.78 : Math.max(0, b.y + (b.vy || 0) * lead) + 0.099,
        b.z + (b.vz || 0) * lead,
      ),
      k,
    );
    const speed = Math.hypot(b.vx || 0, b.vz || 0),
      turn = sin(b.a - o.rotation.y);
    o.rotation.y +=
      Math.atan2(sin(b.a - o.rotation.y), cos(b.a - o.rotation.y)) *
      (1 - Math.exp(-dt * 13));
    const age = (room.since + ms - (p.gesture?.at || 0)) / 1000,
      dance = active && age >= 0 && age < 2.55;
    c.animate(
      t,
      speed > 0.38 && !sit,
      dance,
      false,
      dt,
      b.y,
      0,
      0,
      dance ? byId[p.gesture.id]?.v : 0,
      sit,
      speed,
      dance ? age : 0,
      {
        drawn: active && p.drawn,
        inspect:
          p.action?.kind === "inspect"
            ? Math.min(1, (room.since + ms - p.action.at) / 1330) * PI * 2
            : 0,
        fire:
          p.action?.kind === "use"
            ? (room.since + ms - p.action.at) / 1000
            : -1,
        event: p.action?.at,
        turn,
        vertical: b.vy || 0,
        talk: p.speaking ? voiceLevel(p.id) : 0,
      },
    );
    model.flight(p, (room.since + ms - p.action?.at) / 1000);
    if (p === self && $("range6")) {
      const range = stations.findIndex(
        ([x, z]) => Math.hypot(x - p.pos.x, z - p.pos.z) < 4.4,
      );
      const label =
        range < 0
          ? ""
          : ["Darts", "Basketball", "Zielscheibe"][range] +
            " · " +
            (p.score || 0) +
            " Pkt." +
            (p.action?.target === range ? "　+" + p.action.points : "");
      if ($("range6").textContent !== label) $("range6").textContent = label;
    }
    if (p === self && speed > 0.7 && !sit && !b.y && t > walkSound) {
      cue(Math.hypot(b.x, b.z) < 6.8 ? "rug" : "floor");
      walkSound = t + clamp(1.35 / speed, 0.215, 0.49);
    }
    o.scale.setScalar(1);
    const pt = o.position.clone();
    pt.y += 1.8;
    const d = pt.distanceTo(eye);
    o.visible =
      p.online &&
      (active || ms < 4100) &&
      d > 1.46 &&
      !(
        p !== self &&
        d < current - 0.5 &&
        pt.clone().sub(eye).cross(aim.clone().sub(eye).normalize()).length() <
          1.25
      );
    const tag = c.tag;
    tag.hidden = true;
    if (!active || !o.visible || p === self) continue;
    pt.y += 1.83;
    if (limit(eye, pt) < eye.distanceTo(pt) - 0.2) continue;
    pt.project(camera);
    if (pt.z > 1 || pt.z < -1 || Math.abs(pt.x) > 0.92 || Math.abs(pt.y) > 0.94)
      continue;
    tag.hidden = false;
    tag.disabled = true;
    tag.classList.toggle("voted", p.ready);
    const label =
      (room.host === p.id ? "♛ " : "") +
      (p.ready ? "✓ " : "") +
      p.name +
      (p.voice ? " ♫" : "");
    if (tag.textContent !== label) tag.textContent = label;
    tag.style.left = (pt.x + 1) * 50 + "%";
    tag.style.top = (1 - pt.y) * 50 + "%";
    tag.style.scale = clamp(10 / d, 0.65, 1);
  }
}
