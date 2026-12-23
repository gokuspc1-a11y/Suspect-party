import { build, walk, reset } from "./mansion.js";
import { editPlan } from "./motion.js";
import {
  top as tailoredTop,
  armwear,
  legwear,
  footwear,
  shades,
  necklace,
} from "./wardrobe.js";
import { dressBody, dressLimbs, fitPose } from "./noir.js";
import { items, tints, tuxedo } from "./party.js";
import { colors } from "./shared.js";
import * as T from "three";
import { RoundedBoxGeometry } from "./RoundedBoxGeometry.js";
const canvas = document.querySelector("canvas"),
  renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(32, 1, 0.05, 110);
const { sin, cos } = Math;
const pi = Math.PI,
  ink = 0x24173e,
  white = 0xfff5dc,
  navy = 0x37235e,
  aqua = 0x40f6e1,
  pink = 0xff487c,
  gold = 0xffbf22;
const geometries = new Map(),
  materials = new Map();
function group(parent, x = 0, y = 0, z = 0) {
  const obj = new T.Group();
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function mat(color, lit = true) {
  const key = color + ":" + lit;
  if (!materials.has(key))
    materials.set(
      key,
      lit
        ? new T.MeshStandardMaterial({ color, roughness: 0.65 })
        : new T.MeshBasicMaterial({ color }),
    );
  return materials.get(key);
}
function mesh(parent, geo, c, x, y, z) {
  const m = new T.Mesh(geo, c.isMaterial ? c : mat(c));
  parent.add(m);
  m.position.set(x, y, z);
  m.castShadow = !m.material.isMeshBasicMaterial;
  m.receiveShadow = true;
  return m;
}
function geometry(id, build) {
  if (!geometries.has(id)) geometries.set(id, build());
  return geometries.get(id);
}
function box(p, c, x, y, z, w, h, d, r = 0) {
  const geo = r
    ? geometry([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 2, r))
    : geometry("cube", () => new T.BoxGeometry());
  const o = mesh(p, geo, c, x, y, z);
  if (!r) o.scale.set(w, h, d);
  return o;
}
function oval(p, c, x, y, z, w, h = w, d = w) {
  const o = mesh(
    p,
    geometry("ball", () => new T.SphereGeometry(1, 24, 16)),
    c,
    x,
    y,
    z,
  );
  o.scale.set(w, h, d);
  return o;
}
function drum(p, c, x, y, z, r, h, top = 1, n = 48) {
  const o = mesh(
    p,
    geometry("c" + top + ":" + n, () => new T.CylinderGeometry(top, 1, 1, n)),
    c,
    x,
    y,
    z,
  );
  o.scale.set(r, h, r);
  return o;
}
function band(p, c, x, y, z, r, t) {
  const o = mesh(
    p,
    geometry("t" + r + " " + t, () => new T.TorusGeometry(r, t, 8, 48)),
    c,
    x,
    y,
    z,
  );
  return o;
}
function flat(c) {
  return mat(c, false);
}
function stroke(parent, color, points, width) {
  const key = "path" + width + JSON.stringify(points);
  const path = geometry(
    key,
    () =>
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v))),
        16,
        width,
        8,
        false,
      ),
  );
  return mesh(parent, path, color, 0, 0, 0);
}
function radialTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d"),
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "#fff");
  gradient.addColorStop(0.42, "#ffffffaa");
  gradient.addColorStop(1, "#ffffff00");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}
const soft = radialTexture();
const contact = new T.MeshBasicMaterial({
  map: soft,
  color: 0x160d36,
  opacity: 0.58,
  transparent: true,
  depthWrite: false,
});
function shadow(p, w) {
  const shade = mesh(
    p,
    geometry("plane", () => new T.PlaneGeometry()),
    contact,
    0,
    0.03,
    0,
  );
  shade.rotation.x = -pi / 2;
  shade.scale.set(w * 2, w * 1.35, 1);
  return shade;
}
function sparkle(parent, x, y, z, size, color) {
  const star = geometry("star", () => {
    const shape = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * pi) / 5,
        r = i % 2 ? 0.51 : 1;
      if (i === 0) shape.moveTo(0, 1);
      else shape.lineTo(Math.sin(a) * r, Math.cos(a) * r);
    }
    shape.closePath();
    return new T.ExtrudeGeometry(shape, {
      depth: 0.12,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
  });
  const obj = mesh(parent, star, color, x, y, z);
  obj.scale.setScalar(size);
  return obj;
}
function cat(parent, look, gear = {}) {
  const has = (slot) => gear[slot] != null;
  const variant = (slot) => items[gear[slot]]?.v ?? 0;
  const paint = (slot, fallback) => items[gear[slot]]?.color ?? fallback;
  let [
    color,
    skin,
    hair,
    face,
    hat,
    glasses,
    mask,
    shirt,
    pants,
    shoes,
    extra,
    suit,
    emote,
  ] = look;
  if (has(13) || has(0) || suit) shirt = shirt > 2 ? 0 : shirt;
  if (has(1)) pants = 0;
  if (has(2) || suit) shoes = shoes > 2 ? 0 : shoes;

  let fur = colors[color],
    coat = [0x26bcb9, 0xff496a, 0xfff4da][shirt],
    shoe = [pink, gold, 0x904dee][shoes];
  const formal = gear[13] === tuxedo;
  const custom = formal || shirt >= 3;
  const fabric = paint(
    1,
    [navy, 0x892850, 0x177573, 0x1d202c, 0x3967a3, 0x181a24][pants],
  );
  if (formal) suit = 0;
  if (suit === 1) {
    coat = 0xa547ff;
    hat = 1;
    glasses = 1;
    shoe = gold;
  }
  if (suit === 2) {
    coat = 0xc52556;
    hat = 2;
    extra = 1;
  }
  if (suit === 3) {
    coat = white;
    hat = 1;
    extra = 2;
    glasses = 2;
    shoe = aqua;
  }
  if (has(12)) extra = variant(12) === 7 ? 2 : variant(12) === 5 ? 3 : 0;
  coat = paint(13, paint(0, coat));
  shoe = paint(2, shoe);
  if (has(6)) glasses = 0;
  if (has(5)) hat = 0;
  if (has(3) || has(4)) hair = 0;
  if (has(9)) mask = 0;
  if (has(20)) emote = variant(20) + 5;
  const root = group(parent),
    body = group(root),
    head = group(body, 0, custom ? 1.84 : 1.73, 0),
    legs = [],
    arms = [];
  const shade = shadow(root, 0.87),
    ears = [],
    eyes = [];
  const markings = skin === 3 || skin === 4;
  const stripe = new T.Color(fur).multiplyScalar(0.47).getHex();
  const dark = markings ? 0x34284c : stripe;
  const phase = parent === stage ? 0 : parent.children.length * 1.73;
  if (formal) dressBody(body);
  else if (custom) tailoredTop(body, shirt, fabric);
  else {
    oval(body, fabric, 0, 0.55, 0, 0.49, 0.33, 0.41);
    oval(body, coat, 0, 0.91, 0, 0.54, 0.56, 0.45);
    drum(body, white, 0, 0.648, 0, 0.492, 0.085);
    box(body, white, 0, 0.911, 0.443, 0.06, 0.52, 0.045, 0.02);
    for (let i = 0; i < 3; i++)
      oval(body, gold, 0.061, 0.79 + i * 0.14, 0.45, 0.028);
    band(body, shirt === 2 ? navy : gold, 0, 1.22, 0, 0.39, 0.066).rotation.x =
      pi / 2;
  }
  const tail = group(
    body,
    custom ? 0.284 : 0.35,
    custom ? 0.645 : 0.55,
    custom ? -0.415 : -0.26,
  );
  const curve = [
    [0, 0, 0],
    [0.4, 0.03, -0.21],
    [0.75, 0.28, -0.34],
    [0.79, 0.67, -0.36],
    [0.66, 0.84, -0.36],
  ];
  const tailCurve = new T.CatmullRomCurve3(
    curve.map((point) => new T.Vector3(...point)),
  );
  const tailGeo = geometry("tail" + skin + fur, () => {
    const g = new T.TubeGeometry(tailCurve, 52, 0.131, 12, false);
    const shades = [];
    for (let i = 0; i < g.attributes.position.count; i++) {
      const u = g.attributes.uv.getX(i);
      const ring =
        (skin === 1 || skin === 4) &&
        ((u > 0.44 && u < 0.51) || (u > 0.59 && u < 0.67));
      const c = new T.Color(
        u > 0.78
          ? white
          : ring
            ? skin === 4
              ? fur
              : stripe
            : markings
              ? dark
              : fur,
      );
      shades.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
    return g;
  });
  if (!materials.has("tail"))
    materials.set("tail", new T.MeshStandardMaterial({ vertexColors: true }));
  mesh(tail, tailGeo, materials.get("tail"), 0, 0, 0);
  oval(tail, white, 0.66, 0.84, -0.36, 0.131);
  box(head, fur, 0, 0.08, 0, 1.83, 1.45, 1.42, 0.61);
  if (skin === 1)
    for (let i = -1; i <= 1; i++) {
      const mark = oval(
        head,
        stripe,
        i * 0.191,
        0.64,
        0.493,
        0.068,
        i ? 0.206 : 0.278,
        0.063,
      );
      mark.rotation.x = -0.838;
      mark.rotation.z = i * -0.17;
    }
  if (skin === 4) oval(head, dark, 0, 0.119, 0.659, 0.81, 0.234, 0.083);
  if (!custom) {
    if (shirt === 1) {
      oval(body, coat, 0, 1, -0.369, 0.532, 0.431, 0.234);
      box(body, coat, 0, 0.824, 0.407, 0.533, 0.188, 0.09, 0.04);
    } else if (shirt === 2) {
      stroke(
        body,
        navy,
        [
          [-0.32, 1.18, 0.337],
          [0, 0.904, 0.472],
          [0.32, 1.18, 0.337],
        ],
        0.03,
      );
      oval(body, pink, 0, 0.898, 0.49, 0.064, 0.109, 0.04);
    } else {
      const patch = group(body, -0.249, 1, 0.4);
      patch.rotation.y = -0.43;
      oval(patch, navy, 0, 0, 0, 0.114, 0.114, 0.029);
      sparkle(patch, 0, 0.005, 0.033, 0.086, gold);
    }
  }
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.593, 0.74, 0);
    ear.rotation.z = -s * 0.32;
    ears.push(ear);
    if (skin === 3) {
      oval(ear, dark, 0, 0.106, 0, 0.307, 0.297, 0.205);
      oval(ear, 0xeb7992, 0, 0.127, 0.146, 0.19, 0.183, 0.076);
    } else {
      const earShape = geometry("ear", () => {
        const shape = new T.Shape();
        shape.moveTo(-0.255, -0.115);
        shape.quadraticCurveTo(-0.184, 0.152, -0.05, 0.347);
        shape.quadraticCurveTo(0, 0.412, 0.055, 0.342);
        shape.quadraticCurveTo(0.218, 0.087, 0.257, -0.115);
        shape.closePath();
        return new T.ExtrudeGeometry(shape, {
          depth: 0.145,
          bevelThickness: 0.082,
          bevelSize: 0.079,
          bevelSegments: 5,
        });
      });
      mesh(ear, earShape, skin === 4 ? dark : fur, 0, 0, -0.077);
      mesh(ear, earShape, 0xff8493, 0, 0.047, 0.125).scale.set(
        0.616,
        0.643,
        0.387,
      );
    }
    oval(head, white, s * 0.165, -0.188, 0.66, 0.28, 0.214, 0.093);
    oval(head, 0xff7566, s * 0.58, -0.135, 0.605, 0.137, 0.067, 0.048);
    if (skin === 1 && !hat)
      for (let i = 0; i < 2; i++) {
        const sideMark = oval(
          head,
          stripe,
          s * 0.812,
          0.176 * i,
          0.411,
          0.061,
          0.048,
          0.173,
        );
        sideMark.rotation.y = s * 0.624;
      }
    if (skin === 2)
      for (let i = 0; i < 3; i++)
        oval(
          head,
          ink,
          s * (0.42 + 0.061 * i),
          -0.15 + (i % 2) * 0.055,
          0.692 - i * 0.017,
          0.018,
        );
    if (skin === 3)
      oval(
        head,
        dark,
        s * 0.364,
        0.122,
        0.667,
        0.223,
        0.267,
        0.079,
      ).rotation.z = s * 0.31;
    const eye = group(head, s * 0.36, 0.127, markings ? 0.75 : 0.707);
    eyes.push(eye);
    if (face === 2 && s === 1)
      stroke(
        eye,
        ink,
        [
          [-0.101, 0, 0],
          [0, 0.056, 0],
          [0.101, 0, 0],
        ],
        0.026,
      );
    else {
      oval(eye, ink, 0, 0, 0, 0.111, 0.166, 0.057);
      oval(eye, 0x6a4383, 0, -0.079, 0.041, 0.067, 0.053, 0.014);
      oval(eye, white, -0.026, 0.061, 0.052, 0.041);
      oval(eye, white, 0.038, -0.049, 0.057, 0.015);
    }
    if (!glasses)
      oval(
        head,
        markings ? white : dark,
        s * 0.365,
        0.399,
        0.657,
        0.098,
        0.032,
        0.029,
      ).rotation.z = s * -0.22;
    for (let j = 0; j < 2; j++)
      stroke(
        head,
        ink,
        [
          [s * 0.65, -0.119 - j * 0.086, 0.551],
          [s * 0.824, -0.1 - j * 0.129, 0.562],
          [s * 1.001, -0.07 - j * 0.181, 0.495],
        ],
        0.009,
      );
    if (glasses === 1) {
      box(
        head,
        ink,
        s * 0.372,
        0.154,
        0.709,
        0.685,
        0.47,
        0.151,
        0.12,
      ).rotation.z = s * 0.07;
      box(
        head,
        0x39265e,
        s * 0.372,
        0.161,
        0.77,
        0.573,
        0.352,
        0.067,
        0.102,
      ).rotation.z = s * 0.07;
      for (let i = 0; i < 2; i++)
        box(
          head,
          flat(i ? aqua : 0x938cff),
          s * 0.366 + i * 0.089 - 0.039,
          0.174,
          0.806,
          0.036,
          0.257,
          0.012,
        ).rotation.z = -0.49;
    }
    if (glasses === 2) band(head, gold, s * 0.341, 0.134, 0.744, 0.246, 0.035);
    if (hat === 1) {
      oval(head, ink, s * 0.908, 0.073, -0.03, 0.184, 0.396, 0.39);
      oval(head, 0x9445ef, s * 0.984, 0.073, -0.03, 0.187, 0.345, 0.339);
      oval(head, flat(aqua), s * 1.152, 0.073, -0.03, 0.031, 0.208, 0.207);
    }
    const leg = group(body, s * 0.235, 0.48, 0);
    legs.push(leg);
    const arm = group(body, s * 0.442, 1.129, 0);
    arms.push(arm);
    if (formal) dressLimbs(arm, leg);
    if (custom) {
      if (!formal) armwear(arm, shirt);
      oval(arm, fur, 0, -0.534, 0, 0.151, 0.171, 0.154);
      oval(arm, fur, -s * 0.098, -0.515, 0.087, 0.07, 0.07, 0.068);
    }
    if (!formal) {
      if (pants >= 3) legwear(leg, pants, s);
      else drum(leg, fabric, 0, -0.107, 0, 0.159, 0.26);
      if (shoes >= 3) footwear(leg, shoes);
      else {
        box(leg, white, 0, -0.395, 0.063, 0.409, 0.133, 0.62, 0.06);
        box(leg, shoe, 0, -0.284, 0.06, 0.407, 0.233, 0.594, 0.108);
        box(leg, white, 0, -0.285, 0.294, 0.4, 0.19, 0.197, 0.085);
        for (let i = 0; i < 2; i++)
          box(
            leg,
            white,
            0,
            -0.159,
            0.083 + i * 0.078,
            0.197,
            0.025,
            0.038,
            0.011,
          );
      }
    }
    if (!custom) {
      oval(arm, coat, 0, -0.201, 0, 0.172, 0.31, 0.191);
      drum(arm, white, 0, -0.383, 0, 0.171, 0.101);
      oval(arm, fur, 0, -0.505, 0, 0.165, 0.19, 0.181);
      drum(arm, shirt === 2 ? navy : gold, 0, -0.326, 0, 0.175, 0.038);
      oval(arm, fur, -s * 0.104, -0.46, 0.11, 0.086, 0.093, 0.092);
    }
    if (extra === 1)
      oval(
        body,
        pink,
        s * 0.109,
        custom ? 1.107 : 1.149,
        custom ? 0.55 : 0.436,
        0.158,
        0.099,
        0.063,
      );
    if (extra === 2)
      for (let i = 0; i < 3; i++)
        oval(
          body,
          white,
          s * (0.78 - i * 0.04),
          1.11 - i * 0.15,
          -0.35,
          0.49,
          0.109,
          0.13,
        ).rotation.z = s * 0.52;
  }
  if (extra === 3) necklace(body, formal ? 7 : shirt);
  if (glasses === 3) shades(head);
  else if (glasses)
    box(head, glasses === 1 ? ink : gold, 0, 0.165, 0.754, 0.239, 0.063, 0.06);
  oval(head, ink, 0, -0.115, 0.764, 0.085, 0.057, 0.042);
  oval(head, 0xffabb8, -0.012, -0.093, 0.795, 0.039, 0.015, 0.011);
  if (face === 1) oval(head, ink, 0, -0.264, 0.754, 0.076, 0.094, 0.033);
  else {
    oval(head, ink, 0, -0.271, 0.751, 0.12, 0.099, 0.034);
    oval(head, pink, 0, -0.313, 0.777, 0.076, 0.044, 0.014);
    for (const s of [-1, 1])
      stroke(
        head,
        ink,
        [
          [0, -0.148, 0.774],
          [s * 0.097, -0.219, 0.781],
          [s * 0.191, -0.193, 0.762],
        ],
        0.018,
      );
  }
  if (mask)
    box(
      head,
      mask === 1 ? ink : pink,
      0,
      -0.233,
      0.756,
      0.99,
      0.397,
      0.136,
      0.066,
    );
  if (hair)
    for (let i = -1; i <= 1; i++)
      oval(
        head,
        hair === 1 ? 0x682e53 : pink,
        i * 0.173,
        0.735,
        0.42,
        0.154,
        hair === 1 ? 0.22 : 0.345,
        0.188,
      ).rotation.z = -0.4;
  if (hat === 1) band(head, 0x713dd4, 0, 0.083, -0.146, 0.935, 0.084);
  if (hat === 2) {
    drum(head, gold, 0, 0.907, 0, 0.371, 0.244, 1.13);
    for (let i = 0; i < 6; i++)
      drum(
        head,
        gold,
        0.307 * Math.cos((i * pi) / 3),
        1.085,
        0.307 * Math.sin((i * pi) / 3),
        0.116,
        0.255,
        0.03,
        5,
      );
  }
  if (hat === 3) {
    drum(head, ink, 0, 0.84, 0, 0.55, 0.09);
    drum(head, ink, 0, 1.07, 0, 0.339, 0.438, 1.16);
    drum(head, pink, 0, 0.979, 0, 0.363, 0.094);
  }
  const buddy = group(root, 1.08, 0.56, 0.27),
    aura = group(root),
    tracks = group(root);
  if (has(3) || has(4)) {
    const v = variant(3),
      tint = paint(4, 0x552338);
    if (v === 0)
      for (const s of [-1, 1])
        for (let i = 0; i < 7; i++)
          oval(
            head,
            tint,
            s * (0.63 + 0.055 * Math.sin(i * 2)),
            0.73 - i * 0.13,
            0.47,
            0.105,
          );
    else if (v === 1)
      for (let i = 0; i < 13; i++)
        oval(
          head,
          tint,
          0.565 * Math.cos(i * 2.4),
          0.746 + 0.18 * Math.sin(i * 2.4),
          i % 2 ? 0.28 : -0.09,
          0.301,
        );
    else if (v === 3 || v === 7)
      for (const s of v === 3 ? [-1, 1] : [0])
        oval(head, tint, s * 0.515, 0.935, 0, 0.298);
    else
      for (let j = 0; j < 5; j++)
        oval(
          head,
          tint,
          (j - 2) * 0.164,
          0.735,
          0.401,
          0.118 + (v % 3) * 0.035,
          0.157 + v * 0.025,
          0.156,
        ).rotation.z = (v - 5) * 0.24 + j * 0.065;
  }
  if (has(5)) {
    const c = paint(5),
      v = variant(5);
    if (v === 7) band(head, c, 0, 1.175, 0, 0.475, 0.052).rotation.x = pi / 2;
    else if (v === 3 || v === 8) {
      drum(head, c, 0, 0.84, 0, 0.589, 0.086);
      drum(head, c, 0, 1.115, 0, 0.396, 0.61, v === 3 ? 0.025 : 0.617);
    } else if (v === 4 || v === 9) {
      drum(head, c, 0, 0.957, 0, 0.076, 0.42);
      for (const s of [-1, 1])
        oval(head, c, 0.15 * s, 1.11, 0, 0.191, 0.099, 0.085).rotation.z =
          s * 0.48;
    } else {
      drum(head, c, 0, 0.807, 0, 0.48 + v * 0.031, 0.127);
      oval(head, c, 0, 0.85, 0, 0.45, 0.22 + v * 0.022, 0.41);
      sparkle(head, 0, 0.883, 0.421, 0.11, gold);
    }
  }
  if (has(6))
    for (const s of [-1, 1]) {
      const v = variant(6);
      if (v === 5 && s === 1) continue;
      if (v % 3 === 0)
        box(
          head,
          paint(6),
          s * 0.334,
          0.141,
          0.796,
          0.624,
          0.264,
          0.098,
          0.047,
        );
      else
        band(head, paint(6), s * 0.36, 0.142, 0.801, 0.194 + 0.009 * v, 0.036);
    }
  if (has(7)) {
    const v = variant(7);
    for (const s of [-1, 1])
      oval(
        head,
        paint(7),
        s * 0.394,
        0.321,
        0.687,
        0.109,
        0.029,
        0.035,
      ).rotation.z = s * (v - 4) * 0.17;
    oval(
      head,
      ink,
      0,
      -0.268,
      0.8,
      0.053 + v * 0.011,
      0.023 + 0.026 * (v % 4),
      0.019,
    );
  }
  if (has(9))
    box(
      head,
      paint(9),
      0,
      -0.248,
      0.818,
      0.858 + 0.042 * variant(9),
      0.337,
      0.121,
      0.06,
    );
  if (has(10)) {
    box(body, paint(10), 0, 0.951, -0.505, 0.832, 0.791, 0.422, 0.155);
    box(body, white, 0, 0.863, -0.733, 0.611, 0.357, 0.132, 0.064);
    for (const s of [-1, 1])
      box(body, paint(10), s * 0.286, 1.05, 0.369, 0.088, 0.48, 0.073, 0.031);
  }
  if (has(11)) {
    box(body, gold, 0.456, 0.82, -0.523, 0.026, 0.325, 0.026);
    sparkle(body, 0.456, 0.62, -0.52, 0.134, paint(11));
  }
  if (has(12) && [0, 3].includes(variant(12)))
    for (const s of [-1, 1])
      oval(
        body,
        paint(12),
        s * 0.138,
        1.071,
        custom ? 0.552 : 0.485,
        0.166,
        0.076 + 0.011 * variant(12),
        0.049,
      ).rotation.z = s * 0.18;
  // Formerly every neck accessory was drawn as the same bow.
  if (has(12)) {
    const v = variant(12),
      c = paint(12),
      z = custom ? 0.55 : 0.481;
    if (v === 1) {
      band(body, c, 0, 1.094, 0, 0.49, 0.078).rotation.x = pi / 2;
      box(body, c, 0.156, 0.923, z, 0.133, 0.336, 0.057, 0.024).rotation.z =
        0.15;
    } else if (v === 4) {
      oval(body, c, 0, 1.08, z, 0.066, 0.059, 0.042);
      oval(body, c, 0, 0.915, z, 0.071, 0.149, 0.032);
    } else if (v === 6) {
      stroke(
        body,
        c,
        [
          [-0.36, 1.147, 0.334],
          [0, 0.908, z],
          [0.369, 0.626, 0.35],
        ],
        0.059,
      );
    } else if ([2, 8, 9].includes(v)) {
      stroke(
        body,
        v === 2 ? c : gold,
        [
          [-0.279, 1.139, z - 0.117],
          [0, 0.89, z],
          [0.279, 1.139, z - 0.117],
        ],
        0.016,
      );
      if (v === 9)
        for (let i = 0; i < 4; i++)
          oval(
            body,
            c,
            0.055 * Math.sin((i * pi) / 2),
            0.843 + 0.055 * Math.cos((i * pi) / 2),
            z,
            0.055,
            0.055,
            0.025,
          );
      else {
        oval(body, gold, 0, 0.833, z, 0.109, 0.109, 0.03);
        oval(body, c, 0, 0.833, z + 0.023, 0.085, 0.085, 0.023);
        sparkle(body, 0, 0.833, z + 0.046, 0.059, gold);
      }
    }
  }
  if (has(13) && !formal) {
    const v = variant(13);
    if (v === 6) sign(body, "67", 0, 0.91, 0.472, 0.45, 0.213, "#352655");
    else if (v === 4 || v === 9) {
      drum(head, 0x478e48, 0, 0.95, 0, 0.061, 0.34);
      oval(head, 0x88cc51, 0.19, 1.12, 0, 0.26, 0.124, 0.08).rotation.z = 0.39;
    } else {
      band(body, paint(13), 0, 1.134, 0, 0.522, 0.098).rotation.x = pi / 2;
      sparkle(head, 0, 0.609, 0.584, 0.164, paint(13));
    }
  }
  if (has(14)) {
    const v = variant(14);
    oval(buddy, paint(14), 0, 0, 0, 0.28, 0.234 + v * 0.012, 0.26);
    for (const s of [-1, 1]) {
      oval(buddy, ink, 0.096 * s, 0, 0.24, 0.029, 0.06, 0.021);
      oval(
        buddy,
        paint(14),
        0.158 * s,
        0.219,
        0,
        0.069,
        0.061 + 0.021 * v,
        0.086,
      );
    }
  }
  if (has(15))
    for (let i = 0; i < 7; i++) {
      const a = (i * pi * 2) / 7;
      sparkle(
        aura,
        Math.sin(a),
        0.384 + i * 0.263,
        Math.cos(a),
        0.069,
        flat(paint(15)),
      );
    }
  if (has(16))
    for (let i = 0; i < 6; i++)
      oval(
        tracks,
        flat(paint(16)),
        i % 2 ? 0.184 : -0.184,
        0.077,
        -0.35 - i * 0.281,
        0.11,
        0.015,
        0.153,
      );
  const born = performance.now() / 1000;

  let stride = 0,
    motion = 0,
    airborne = 0,
    impact = 0,
    previousY = 0,
    danceMix = 0,
    spin = 0,
    tumble = 0;
  return {
    root,
    ears,
    eyes,
    head,
    body,
    animate(
      t,
      run,
      dance,
      fall,
      dt,
      y = 0,
      hit = 0,
      push = 0,
      activeEmote = emote,
      sitting = false,
      speed = 0,
    ) {
      const entry = has(18) ? Math.max(0, 1 - (t - born) / 1.2) : 0;
      const style = variant(17);
      const action = entry ? variant(18) + 5 : (activeEmote ?? emote);
      dance = dance || entry > 0;
      buddy.position.y = 0.57 + 0.13 * Math.sin(4 * t);
      aura.rotation.y = t * 1.9;
      tracks.visible = run;

      const ease = 1 - Math.exp(-14 * dt);
      motion += (Number(run) - motion) * ease;
      danceMix += (Number(dance) - danceMix) * ease;
      tumble += (Number(fall) - tumble) * ease;
      if (previousY > 0.06 && y <= 0.06) impact = 1;
      previousY = y;
      impact *= Math.exp(-9 * dt);
      airborne += (Number(y > 0.06) - airborne) * ease;
      stride +=
        dt *
        (speed ? Math.min(1.43, 0.48 + speed * 0.13) : 1) *
        (8 + motion * (6 + style * 0.64));
      const walk = Math.sin(stride) * motion * (1 - airborne);
      const breathe = Math.sin(t * 3.4 + phase);
      const beat = Math.sin(t * (8 + (action % 4) * 1.3) + phase),
        hop = danceMix * Math.abs(beat) * (action === 1 ? 0.37 : 0.11);
      const stretch =
        0.046 * airborne - 0.169 * impact + 0.014 * breathe - 0.064 * hit;
      body.scale.set(1 - stretch * 0.46, 1 + stretch, 1 - stretch * 0.46);
      body.position.y = 0.003 + 0.083 * Math.abs(walk) + hop + 0.47 * tumble;
      body.rotation.x =
        0.175 * motion - 0.23 * airborne - 0.42 * hit + 0.245 * push;
      body.rotation.z = 1.53 * tumble + 0.065 * walk + beat * danceMix * 0.135;
      if (sitting) body.position.y += 0.31;
      if (entry) body.position.y += Math.sin(entry * pi) * 0.48;
      body.rotation.z += motion * Math.sin(stride) * style * 0.021;
      if (dance && action === 2) spin += dt * 6.28;
      else spin += Math.atan2(-Math.sin(spin), Math.cos(spin)) * ease;
      body.rotation.y = spin + 0.126 * walk;
      head.rotation.z = 0.041 * breathe - 0.08 * walk + beat * danceMix * 0.137;
      head.rotation.x =
        -0.096 * motion + 0.069 * danceMix * beat + 0.073 * impact;
      head.rotation.y = 0.095 * Math.sin(t * 1.72 + phase);
      tail.rotation.z = 0.28 * Math.sin(t * 4 + phase) + 0.23 * motion;
      tail.rotation.y = 0.31 * Math.sin(t * 3 + phase);
      if (custom) {
        tail.rotation.z = 0.155 * Math.sin(t * 4 + phase) - 0.057;
        tail.rotation.y = 0.142 * Math.sin(t * 3 + phase);
      }
      shade.position.y = (0.08 - y) / root.scale.y;
      shade.scale.x = 1.77 - 0.54 * airborne + 0.17 * impact;
      shade.visible = !fall;
      const blink =
        1 - 0.92 * Math.pow(Math.max(0, Math.cos((t + phase) * 1.62)), 185);
      for (let i = 0; i < 2; i++) {
        const s = i === 0 ? -1 : 1,
          arm = arms[i],
          leg = legs[i];
        ears[i].rotation.z =
          -s * (0.32 + 0.045 * breathe + 0.257 * impact + 0.09 * walk);
        eyes[i].scale.y = blink * (has(8) ? 0.49 + variant(8) * 0.119 : 1);
        if (has(8)) eyes[i].rotation.z = s * (variant(8) - 4) * 0.088;
        leg.rotation.x = s * (walk * 0.94 + airborne * 0.67) - 0.19 * airborne;
        leg.position.y = 0.48 + 0.126 * Math.max(0, s * walk);
        leg.rotation.z =
          s * (0.092 + 0.21 * airborne + 0.084 * danceMix * beat);
        arm.rotation.x = -s * walk * 0.87 - 1.42 * push;
        let pose = 1.72 + beat * s * 0.87;
        if (action === 3) pose = i ? 2.54 + 0.33 * beat : 0.67;
        if (action === 4) pose = i ? 0.34 : 2.33 + 0.47 * Math.sin(16 * t);
        if (sitting) leg.rotation.x = -1.42;
        if (action >= 5) {
          const style = action - 5;
          pose =
            [
              1.21 + beat * s,
              1.3 + Math.sign(beat) * 0.6,
              2.77,
              0.62 + Math.abs(beat) * 1.35,
              1.54,
              i ? 1.38 + beat : 1.75,
              i ? 0.54 : 2.43,
              1.52 + beat * 0.9,
              2.2 + beat * s * 0.48,
              0.29 + Math.abs(beat),
            ][style] ?? 1;
          arm.rotation.x += danceMix * (style % 2 ? beat * s : -1.07);
          leg.rotation.x += danceMix * beat * s * 0.36;
        }
        arm.rotation.z =
          s *
          ((0.312 + 0.084 * breathe) * (1 - danceMix) +
            pose * danceMix +
            1.44 * airborne +
            hit * 0.92);
        if (custom) fitPose(arm, leg, s);
      }
    },
  };
}
const stage = group(scene),
  field = group(scene),
  actors = group(scene);
const ambient = new T.HemisphereLight(0xfff3ff, 0xbb9fcf, 1.48);
scene.add(ambient);
const key = new T.DirectionalLight(0xffe6c6, 2.14);
key.position.set(-5, 9, 7);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
key.shadow.normalBias = 0.025;
scene.add(key);
const rim = new T.DirectionalLight(0xf784aa, 1.74);
rim.position.set(6, 4, -6);
scene.add(rim);
function batch(root) {
  const bins = new Map();
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  root.traverse((m) => {
    if (!m.isMesh) return;
    const id = m.geometry.uuid + m.material.uuid;
    if (!bins.has(id)) bins.set(id, []);
    bins.get(id).push(m);
  });
  for (const list of bins.values()) {
    if (list.length < 3) continue;
    const src = list[0],
      merged = new T.InstancedMesh(src.geometry, src.material, list.length);
    list.forEach((m, i) => {
      merged.setMatrixAt(
        i,
        new T.Matrix4().multiplyMatrices(inverse, m.matrixWorld),
      );
      m.removeFromParent();
    });
    merged.castShadow = src.castShadow;
    merged.receiveShadow = true;
    root.add(merged);
  }
}
function sign(p, text, x, y, z, w, h, bg, fg = "#fff") {
  const id = "sign" + text + bg + fg;
  if (!materials.has(id)) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 144;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "900 88px Arial";
    ctx.fillText(text, 256, 75, 488);
    const texture = new T.CanvasTexture(c);
    texture.colorSpace = T.SRGBColorSpace;
    materials.set(id, new T.MeshBasicMaterial({ map: texture }));
  }
  return box(p, materials.get(id), x, y, z, w, h, 0.063);
}
// The Meridian Room. A single shared set, with the player models in a separate
// group so camera transitions never replace a skin or reset an animation.
const hall = group(scene),
  table = group(scene),
  chairs = group(scene);
const V = (...v) => new T.Vector3(...v);
const brass = new T.MeshStandardMaterial({
  color: 0xe9aa56,
  metalness: 0.36,
  roughness: 0.36,
});
const goldLight = flat(0xffda8b),
  felt = 0x311f49,
  oak = 0x442236;
const ring = (p, c, y, r, w) => {
  const a = band(p, c, 0, y, 0, r, w);
  a.rotation.x = pi / 2;
  return a;
};
function glow(p, x, y, z, c, size, opacity = 0.56) {
  const id = "glow" + c + opacity;
  if (!materials.has(id))
    materials.set(
      id,
      new T.SpriteMaterial({
        map: soft,
        color: c,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        opacity,
      }),
    );
  const g = new T.Sprite(materials.get(id));
  g.position.set(x, y, z);
  g.scale.setScalar(size);
  p.add(g);
}
function medallion(p, r, y) {
  const disk = group(p, 0, y, 0);
  for (const ratio of [0.34, 0.38, 0.77, 0.94, 1])
    ring(disk, brass, 0, ratio * r, 0.012);
  for (let i = 0; i < 24; i++) {
    const spoke = group(disk);
    spoke.rotation.y = (i * pi) / 12;
    box(spoke, brass, 0, 0, r * 0.87, 0.022, 0.018, r * (i % 3 ? 0.07 : 0.162));
    if (i % 3 === 0) {
      const q = group(spoke, 0, 0, 0.59 * r);
      for (const s of [-1, 1])
        box(q, brass, s * r * 0.054, 0, 0, 0.024, 0.021, 0.39 * r).rotation.y =
          -s * 0.32;
      box(spoke, brass, 0, 0.01, r * 0.83, 0.105, 0.025, 0.105).rotation.y =
        pi / 4;
    }
  }
  // Inlaid eye and four-point pupil.
  for (const s of [-1, 1])
    stroke(
      disk,
      brass,
      [
        [-r * 0.293, 0.018, 0],
        [0, 0.018, s * r * 0.15],
        [r * 0.293, 0.018, 0],
      ],
      0.02,
    );
  oval(disk, goldLight, 0, 0.015, 0, 0.055 * r, 0.02, 0.126 * r);
}
function buildHall() {
  drum(hall, 0x21172c, 0, -0.17, 0, 29, 0.3, 1, 80);
  for (let i = 0; i < 32; i++) {
    const g = group(hall);
    g.rotation.y = (i * pi) / 16;
    box(g, 0x553950, 0, 0, 10, 0.036, 0.014, 7);
  }
  for (let r of [6.82, 7, 8.85, 9.17, 11.38, 11.6])
    ring(hall, r === 7 || r === 9.17 ? brass : 0x49334a, 0.01, r, 0.035);
  drum(hall, 0x291832, 0, 0.013, 0, 6.83, 0.03, 1, 80);
  const wall = mesh(
    hall,
    new T.CylinderGeometry(13, 13, 16, 64, 1, true),
    new T.MeshStandardMaterial({ color: 0x251930, side: T.BackSide }),
    0,
    7,
    0,
  );
  wall.castShadow = false;
  for (let i = 0; i < 16; i++) {
    const pivot = group(hall);
    pivot.rotation.y = (i * pi) / 8;
    const alcove = group(pivot, 0, 0, -12.25);
    for (const [w, h, y, d, c] of [
      [4.83, 10, 5, 0.25, 0x2a1b37],
      [4.32, 8.25, 4.76, 0.29, 0x171326],
      [4.1, 8, 4.72, 0.32, 0x472443],
      [3.91, 7.88, 4.72, 0.35, 0x19112b],
    ])
      box(alcove, c, 0, y, 0, w, h, d);
    for (const s of [-1, 1]) {
      box(alcove, 0x5c3756, 2.24 * s, 4.5, 0.18, 0.28, 9, 0.56);
      box(alcove, brass, s * 1.94, 4.68, 0.22, 0.038, 7.9, 0.05);
      box(alcove, brass, s * 1.16, 6.67, 0.24, 0.055, 2.9, 0.055).rotation.z =
        s * 0.635;
    }
    for (const y of [0.5, 0.74, 8.63])
      box(alcove, brass, 0, y, 0.31, 4.88, 0.085, 0.12);
    if (i % 2 === 0) {
      box(alcove, flat(0x362956), 0, 4, 0.21, 2.78, 4.95, 0.055);
      for (let k = -2; k <= 2; k++)
        box(alcove, brass, k * 0.65, 4, 0.255, 0.035, 4.98, 0.034);
      for (let k = 0; k < 12; k++)
        oval(
          alcove,
          flat(0xb590fb),
          sin(k * 4) * 1.1,
          2.5 + cos(k * 3.4) * 0.69 + k * 0.17,
          0.26,
          0.024,
        );
      for (const r of [0.86, 1.02])
        band(alcove, brass, 0, 5.05, 0.31, r, 0.033);
      oval(alcove, flat(0xf4c985), 0, 5.05, 0.33, 0.68, 0.68, 0.045);
      oval(alcove, flat(0x362956), 0.26, 5.18, 0.385, 0.627, 0.62, 0.034);
    } else {
      for (let k = -4; k <= 4; k++)
        box(
          alcove,
          k % 2 ? 0x661838 : 0x460f2a,
          k * 0.38,
          4.56,
          0.271,
          0.46,
          7.52,
          0.343,
          0.142,
        );
      box(alcove, brass, 0, 4.4, 0.61, 1.34, 1.34, 0.075).rotation.z = pi / 4;
      box(alcove, 0x2e1729, 0, 4.4, 0.68, 1.18, 1.18, 0.075).rotation.z =
        pi / 4;
      sparkle(alcove, 0, 4.4, 0.748, 0.416, goldLight);
    }
    const lamp = group(alcove, 2.26, 3.8, 0.98);
    drum(lamp, brass, 0, 0, 0, 0.16, 2);
    drum(lamp, flat(0xffd18a), 0, 0.22, 0, 0.193, 1.18, 1, 8);
    for (let y of [-0.42, 0.87]) drum(lamp, brass, 0, y, 0, 0.269, 0.116);
    glow(lamp, 0, 0.18, 0.25, 0xff7843, 3.96);
  }
  batch(hall);
}
buildHall();
const radius = 4.98;
function buildTable() {
  drum(table, 0x24101c, 0, 0.74, 0, 2.56, 1.42, 0.81, 64);
  for (const [y, r, d, c] of [
    [0.14, 2.92, 0.17, brass],
    [1.33, 4, 0.28, oak],
    [1.44, 4.13, 0.09, brass],
    [1.56, 4.21, 0.19, 0x351627],
    [1.667, 4.21, 0.036, brass],
    [1.689, 3.94, 0.035, felt],
  ])
    drum(table, c, 0, y, 0, r, d, 1, 96);
  ring(table, oak, 1.71, 4.06, 0.144);
  for (const r of [3.86, 3.76, 3.14, 3.095, 2.48])
    ring(table, brass, 1.707, r, 0.012);
  for (let k = 0; k < 48; k++) {
    const g = group(table);
    g.rotation.y = (k * pi) / 24;
    box(
      g,
      k % 4 ? 0x98633f : goldLight,
      0,
      1.711,
      3.56,
      0.047,
      0.018,
      k % 4 ? 0.116 : 0.232,
    ).rotation.y = k % 4 ? 0 : pi / 4;
  }
  medallion(table, 2.28, 1.723);
  batch(table);
}
buildTable();
table.position.y = -0.168;
function seat(parent) {
  const g = group(parent);
  for (const s of [-1, 1]) {
    box(g, oak, s * 0.98, 0.73, 0, 0.125, 1.48, 1.3, 0.048);
    box(g, brass, s * 0.98, 1.406, 0, 0.171, 0.091, 1.39);
    box(g, brass, s * 0.93, 2.057, -0.846, 0.104, 2.845, 0.11);
    oval(g, brass, s * 0.93, 3.525, -0.846, 0.127);
  }
  box(g, 0x5b1228, 0, 0.91, -0.054, 2.04, 0.36, 1.71, 0.16);
  box(g, brass, 0, 2.282, -0.996, 1.974, 2.75, 0.34, 0.154);
  box(g, 0x8c2145, 0, 2.26, -0.826, 1.803, 2.626, 0.34, 0.168);
  for (const x of [-0.54, 0, 0.54])
    for (const y of [1.71, 2.28, 2.85, 3.37])
      oval(g, brass, x, y, -0.643, 0.048);
  box(g, 0x561530, 0, 2.27, -1.153, 1.768, 2.52, 0.092, 0.044);
  box(g, brass, 0, 2.27, -1.216, 0.83, 0.83, 0.035).rotation.z = pi / 4;
  box(g, 0x351128, 0, 2.27, -1.242, 0.72, 0.72, 0.035).rotation.z = pi / 4;
  sparkle(g, 0, 2.27, -1.285, 0.208, goldLight);
  shadow(g, 1.64);
}
const dust = new T.BufferGeometry(),
  grains = [];
for (let i = 0; i < 260; i++)
  grains.push(sin(i * 47) * 10, 1 + ((i * 73) % 2191) / 287, cos(i * 19) * 10);
dust.setAttribute("position", new T.Float32BufferAttribute(grains, 3));
const motes = new T.Points(
  dust,
  new T.PointsMaterial({
    color: 0xffcb82,
    size: 0.06,
    map: soft,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  }),
);
scene.add(motes);
const markerLight = new T.PointLight(0xffcb71, 0, 4);
scene.add(markerLight);
const spot = new T.SpotLight(0xffe6bc, 0, 15, 0.39, 0.62, 1.2);
scene.add(spot, spot.target);
const fill = new T.DirectionalLight(0xc9d2ff, 0.8);
scene.add(fill);
const beam = mesh(
  scene,
  new T.CylinderGeometry(0.036, 0.036, 1, 10),
  goldLight,
  0,
  0,
  0,
);
beam.visible = false;
beam.castShadow = false;
const startPad = group(stage);
drum(startPad, oak, 0, -0.22, 0, 1.94, 0.42, 1, 64);
ring(startPad, brass, 0, 1.893, 0.055);
ring(startPad, goldLight, -0.184, 1.94, 0.025);
medallion(startPad, 1.68, 0.01);
batch(startPad);
let hero,
  turn = -0.18,
  drag = false,
  room = null,
  low = false,
  cast = new Map(),
  me = "",
  picked = "",
  onPick,
  stamped = 0;

export function preview(look, gear = {}) {
  if (hero) stage.remove(hero.root);
  hero = cat(stage, look, gear);
  hero.root.scale.setScalar(1.1);
}
canvas.onpointerdown = (e) => {
  drag = true;
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (
    drag &&
    (room?.phase !== "lobby" || document.querySelector("#overlay.editor"))
  )
    turn += e.movementX * 0.012;
};
canvas.onlostpointercapture = () => (drag = false);
export function quality(reduced) {
  low = reduced;
  renderer.shadowMap.enabled = localStorage.shadows
    ? localStorage.shadows === "on"
    : !low;
  const resolution = [512, 768, 1024, 2048][Number(localStorage.graphics ?? 2)];
  if (key.shadow.mapSize.x !== resolution) {
    key.shadow.map?.dispose();
    key.shadow.map = null;
    key.shadow.mapSize.set(resolution, resolution);
  }
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  resize();
}
function resize() {
  renderer.setPixelRatio(
    Math.min(
      devicePixelRatio,
      [0.78, 1, 1.4, 2][Number(localStorage.graphics ?? 2)] || 1,
    ) * Number(localStorage.scale || 1),
  );
  renderer.setSize(innerWidth, innerHeight, false);
}
window.addEventListener("resize", resize);
resize();
let dancing = 0,
  previewRun = 0,
  previewAction;
export function groove(slot = 20, variant) {
  previewRun = slot === 16 || slot === 17 ? performance.now() + 2400 : 0;
  previewAction = slot === 19 ? 5 + variant : undefined;
  dancing = performance.now() + 2400;
}
function clearSeats() {
  chairs.traverse((m) => {
    if (m.isInstancedMesh) m.dispose();
  });
  chairs.clear();
}
let nowOffset = 0;
export function elapsed() {
  return room ? Math.max(0, Date.now() + nowOffset - room.since) : 0;
}
const faceAngle = (i) => (2 * pi * i) / room.players.length;
const eyeAt = (a, r, y) => V(-Math.sin(a) * r, y, -Math.cos(a) * r);
export function update(next, id, select = "", pick) {
  const prevRoom = room;
  room = next;
  if (
    !room ||
    room.code !== prevRoom?.code ||
    (room.phase === "lobby" && prevRoom?.phase !== "lobby")
  )
    reset();
  me = id;
  picked = select;
  onPick = pick;
  if (!room) {
    zoom = 0;
    yaw = 0;
    cast.clear();
    clearSeats();
    actors.clear();
    document.querySelector("#tags").replaceChildren();
    return;
  }
  if (prevRoom !== room) nowOffset = room.now - Date.now();
  const stamp =
    String(["arrival", "lobby"].includes(room.phase)) +
    JSON.stringify(
      room.players.map((p) => [p.id, p.look, p.gear, p.name, p.title]),
    );
  if (stamp === stamped && cast.size) return;
  stamped = stamp;
  clearSeats();
  actors.clear();
  document.querySelector("#tags").replaceChildren();
  cast.clear();
  room.players.forEach((p, i) => {
    const a = faceAngle(i);
    const holder = group(chairs);
    holder.position.copy(eyeAt(a, radius, 0));
    holder.rotation.y = a;
    seat(holder);
    const c = cat(actors, p.look, p.gear);
    c.root.position.copy(eyeAt(a, radius, 0.403));
    c.root.rotation.y = a;
    const tag = document.createElement("button");
    tag.className = "seat";
    tag.type = "button";
    tag.dataset.seat = p.id;
    tag.onclick = () => onPick?.(p.id);
    if (p.gear[23] != null) tag.style.borderColor = items[p.gear[23]].color;
    document.querySelector("#tags").append(tag);
    c.tag = tag;
    c.angle = a;
    cast.set(p.id, c);
  });
  batch(chairs);
}
export function shot() {
  if (!room) return {};
  const ms = elapsed(),
    i = Math.floor((ms - 2450) / 1820);
  if (room.phase === "arrival")
    return { fade: Math.max(0, Math.min(1, (ms - 7330) / 570)) };
  if (room.phase === "intro")
    return {
      focus: room.players[i]?.id,
      end: i >= room.players.length,
      fade: Math.max(
        0,
        Math.min(1, room.round === 1 ? 1 : ms / 680, (1950 - ms) / 890),
      ),
    };
  if (room.phase === "hint") return { focus: room.turn };
  if (room.phase === "verdict") return { focus: room.removed };
  if (["victory", "end"].includes(room.phase))
    return { focus: room.winner === "Impostor" ? room.impostor : null };
  if (room.phase === "reveal") {
    const a = editPlan(room.votes),
      u = ms - a.cut,
      i = Math.floor((ms - a.first) / a.beat);
    const index = Math.min(
      a.focus.length - 1,
      Math.floor(
        Math.pow(Math.max(0, u) / Math.max(1, a.chase), 1.37) * a.focus.length,
      ),
    );
    return {
      plan: a,
      vote: room.votes[i],
      visible: Math.min(room.votes.length, Math.max(0, i + 1)),
      focus: u >= 0 ? a.focus[index] : null,
      question: u >= a.chase && !a.tie && !a.skip,
    };
  }
  return {};
}
const ray = new T.Raycaster();
canvas.addEventListener("click", (e) => {
  if (room?.phase !== "vote" || !onPick) return;
  const b = canvas.getBoundingClientRect();
  ray.setFromCamera(
    {
      x: (2 * (e.clientX - b.left)) / b.width - 1,
      y: 1 - (2 * (e.clientY - b.top)) / b.height,
    },
    camera,
  );
  const hit = ray.intersectObjects(actors.children, true)[0];
  if (!hit) return;
  let q = hit.object;
  while (q.parent !== actors) q = q.parent;
  const match = [...cast].find(([, v]) => v.root === q);
  if (match) onPick(match[0]);
});
const aim = V(),
  eye = V(),
  up = V(0, 1, 0),
  point = V();
let last = 0,
  mode = "",
  yaw = 0,
  zoom = 0;
const approach = (a, b, k) => a + (b - a) * k;
let exposure = 0;
let mansion, previousSuspect;
const embers = new T.Points(
  dust,
  new T.PointsMaterial({
    color: 0xff9b58,
    size: 0.116,
    map: soft,
    transparent: true,
    depthWrite: false,
  }),
);
scene.add(embers);
const confetti = new T.InstancedMesh(
  new T.BoxGeometry(0.091, 0.173, 0.016),
  new T.MeshBasicMaterial(),
  240,
);
const fleck = new T.Object3D();
for (let i = 0; i < 240; i++)
  confetti.setColorAt(
    i,
    new T.Color([0xffc442, 0xffe6af, 0xffb779, 0xc799ff][i % 4]),
  );
confetti.frustumCulled = false;
scene.add(confetti);
const mist = group(scene);
const mistMat = new T.SpriteMaterial({
  map: soft,
  color: 0x100718,
  transparent: true,
  opacity: 0.73,
  depthWrite: false,
});
for (let i = 0; i < 24; i++) mist.add(new T.Sprite(mistMat));
const revealEyes = group(scene);
for (const s of [-1, 1]) {
  oval(
    revealEyes,
    flat(0xff192b),
    s * 0.36,
    0.116,
    0.847,
    0.114,
    0.046,
    0.017,
  ).rotation.z = s * 0.33;
  glow(revealEyes, s * 0.36, 0.116, 0.87, 0xff1212, 0.61, 1);
}
function frame(ms) {
  const dt = Math.min(0.09, (ms - last) / 1000);
  last = ms;
  const a = canvas.clientWidth / canvas.clientHeight,
    edit = !!document.querySelector("#overlay.editor:not([hidden])");
  const menu = !room || edit,
    info = shot(),
    focus = cast.get(info.focus);
  camera.near = 0.05;
  camera.fov = 32;
  camera.aspect = a;
  const roaming = !menu && ["lobby", "arrival"].includes(room.phase);
  hall.visible = !roaming;
  if (mansion) mansion.root.visible = roaming;
  confetti.visible = mist.visible = revealEyes.visible = embers.visible = false;
  const verdict = room?.phase === "verdict",
    final = ["victory", "end"].includes(room?.phase),
    bad = final && room.winner === "Impostor",
    red = (verdict && room.caught) || bad;
  const accent = red ? 0xff273b : verdict ? 0x75baff : 0xffdb81;
  key.color.setHex(0xffe6c6);
  ambient.color.setHex(red ? 0xff6381 : verdict ? 0x93bdff : 0xfff3ff);
  rim.color.setHex(red ? 0xff1837 : final ? 0xffc248 : 0xf784aa);

  const home = menu ? "home" : "game",
    snap = home !== mode;
  mode = home;
  stage.visible = menu;
  chairs.visible = actors.visible = table.visible = !menu;
  motes.rotation.y = (0.017 * ms) / 1000;
  const t = ms / 1000;
  const t0 = elapsed() / 1000;
  const draw = info.vote;
  beam.visible = false;
  const selection = cast.get(
    draw?.to ?? (room?.phase === "vote" ? picked : ""),
  );
  markerLight.intensity = selection ? 4.8 + 0.6 * Math.sin(t * 7) : 0;
  if (selection) markerLight.position.copy(eyeAt(selection.angle, 3.54, 3.05));
  exposure = approach(
    exposure,
    focus && !menu ? 1 : 0,
    1 - Math.exp(-5.4 * dt),
  );
  ambient.intensity = 1.48 - exposure * 0.98;
  key.intensity = 2.14 - exposure * 1.67;
  fill.intensity = 0.8 - exposure * 0.49;
  rim.intensity = 1.74 - exposure * 0.78;
  spot.intensity = exposure * 33;
  canvas.style.setProperty("--focus", exposure.toFixed(2));
  document
    .querySelector(".vignette")
    .style.setProperty("--focus", exposure.toFixed(2));
  if (roaming) {
    mansion ??= build({
      scene,
      group,
      box,
      oval,
      drum,
      band,
      ring,
      glow,
      brass,
      flat,
      sign,
      medallion,
      batch,
      shadow,
      sparkle,
    });
    scene.fog.density = 0.024;
    table.visible = chairs.visible = false;
    walk({
      room,
      me,
      cast,
      t,
      dt,
      ms: elapsed(),
      model: mansion,
      camera,
      aim,
      eye,
    });
    fill.position.copy(camera.position);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
    return;
  }
  if (room?.phase === "reveal") {
    const intensity = 1 - 0.56 * Math.min(1, t0 / 1.5);
    ambient.intensity *= intensity;
    key.intensity *= intensity;
    rim.intensity *= intensity;
    fill.intensity *= intensity;
  }
  if (red) {
    key.intensity *= 0.4;
    rim.intensity = 3;
  }
  if (menu) {
    scene.fog.density = 0.021;
    if (hero) {
      hero.root.rotation.y = turn + Math.sin(t * 0.8) * 0.076;
      hero.animate(
        t,
        ms < previewRun,
        ms < dancing && ms >= previewRun,
        false,
        dt,
        0,
        0,
        0,
        previewAction,
      );
    }
    const tight = a < 1.09;
    const dist = tight ? Math.max(14.55, 5.4 / a) : 8.98;
    // Portrait framing can put the eye behind the near wall of the salon.
    // Only the podium and the far side of the room belong in this shot.
    camera.near = Math.max(0.05, dist - 6);
    const offset = tight ? 0 : -dist * 0.131 * a;
    const height = tight
      ? edit
        ? 1.52 - dist * 0.133
        : 1.55 - dist * 0.085
      : 1.47;
    eye.set(offset, height + 0.99, dist);
    aim.set(offset, height, 0);
  } else {
    const fast = 1 - Math.exp(-4.25 * dt);
    // Across the table, a cut is easier to read than a rapid orbit.
    if (info.plan && focus && previousSuspect && previousSuspect !== info.focus)
      yaw = focus.angle;
    previousSuspect = info.plan && info.focus;
    const delta = focus ? focus.angle - yaw : 0;
    yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * fast;
    zoom = approach(zoom, focus ? 1 : 0, fast);
    if (zoom < 0.0001) zoom = 0;
    // Elevate the path over near seats as it travels from above to table level.
    const distance = Math.max(
      canvas.clientHeight < 560 ? 22 : 20.55,
      (a >= 1.09 ? 32.8 : 18.9) / a,
    );
    scene.fog.density = 0.016 * Math.min(1, 20 / distance);
    const intro = room.phase === "intro" ? Math.max(0, 1 - t0 / 2.5) : 0;
    const wide = V(0, distance * 1.12 + 1.23, distance * 0.79);
    wide.y -= intro * 4;
    wide.z += intro * 3;
    const closeDist = Math.max(
      bad
        ? 7.9
        : verdict
          ? 5.86 + Math.min(t0, 3) * 0.42
          : info.question
            ? 6.7 -
              0.85 * Math.min(1, (elapsed() - info.plan.total + 3350) / 3100)
            : 6.7,
      4.55 / a,
    );
    // On narrow screens the close-up camera can cross the opposite seat.
    camera.near = Math.max(0.05, (closeDist - 6) * zoom);
    const follow = eyeAt(
      yaw,
      radius - closeDist,
      2.96 + 0.09 * Math.sin(t * 0.89),
    );
    const mid = eyeAt(yaw, radius, bad ? 3.4 : 2.52);
    eye.copy(wide).lerp(follow, zoom);
    eye.y += Math.sin(pi * zoom) * 2;
    aim.set(0, 1.34, 0).lerp(mid, zoom);
    if (final && !bad) {
      const f = room.phase === "end" ? 1 : Math.min(1, t0 / 6.2);
      eye.applyAxisAngle(up, 0.79 * f);
      eye.multiplyScalar(1.05 - 0.07 * f);
      rim.intensity = 2.3;
      key.color.setHex(0xffdf9a);
      if (room.phase === "victory") {
        confetti.visible = true;
        for (let i = 0; i < confetti.count; i++) {
          const a = i * 13.53,
            r = 2 + ((i * 37) % 69) * 0.075,
            h = 9 - ((t0 * (1.9 + (i % 11) * 0.093) + i * 0.73) % 10);
          fleck.position.set(
            sin(a) * r + 0.34 * sin(t0 * 2 + a),
            h,
            cos(a) * r,
          );
          fleck.rotation.set(t0 * 3 + a, 4 * t0 - a, t0 + a);
          fleck.scale.setScalar(
            Math.min(1, (6.2 - t0) * 2) > 0 ? Math.min(1, (6.2 - t0) * 2) : 0,
          );
          fleck.updateMatrix();
          confetti.setMatrixAt(i, fleck.matrix);
        }
        confetti.instanceMatrix.needsUpdate = true;
      }
    }
    if (bad) {
      const rise =
        room.phase === "end" ? 1 : T.MathUtils.smoothstep(t0, 0, 1.39);
      eye.copy(eyeAt(yaw, radius * (1 - rise) - closeDist, 2.76));
      aim.copy(eyeAt(yaw, radius * (1 - rise), 2.56 + 0.8 * rise));
    }
    if (focus) {
      spot.position.copy(eyeAt(yaw, 1.02, 6.45));
      spot.target.position.copy(bad ? aim : mid);
      spot.target.position.y = bad ? 3 : 2.31;
      if (bad) {
        spot.position.copy(eyeAt(yaw, -2, 7.77));
        spot.intensity = 44;
      }
      spot.color.setHex(verdict || final ? accent : 0xffedda);
    }
    if (draw && draw.to !== "skip") {
      const from = cast.get(draw.from),
        dest = cast.get(draw.to);
      if (from && dest) {
        const x = eyeAt(from.angle, 3.8, 1.92),
          z = eyeAt(dest.angle, 3.8, 1.92);
        beam.position.copy(x).lerp(z, 0.5);
        beam.scale.y = x.distanceTo(z);
        beam.quaternion.setFromUnitVectors(up, z.sub(x).normalize());
        beam.visible = true;
      }
    }
  }
  camera.position.copy(eye);
  camera.aspect = a;
  camera.lookAt(aim);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  fill.position.copy(camera.position);
  for (const p of room?.players || []) {
    const c = cast.get(p.id),
      tag = c.tag;
    const voting = room.phase === "vote";
    const high = p.id === info.focus,
      removed = room.removed === p.id && room.phase === "verdict";
    const spy = (final && room.impostor === p.id) || (removed && room.caught);
    const win = final && (room.winner === "Impostor") === spy;
    const d = (room.since + elapsed() - (p.at || 0)) / 1000;
    const gesture = d < 2 || win || removed || spy || draw?.to === p.id;
    const em = win
      ? p.gear[19] != null
        ? 5 + (p.gear[19] % 10)
        : Math.round(c.angle * 7) % 4
      : spy
        ? 11
        : removed
          ? 4
          : draw?.to === p.id
            ? 3
            : p.emote;
    c.root.visible = !menu && (!p.out || removed || win || spy);
    if (!c.root.visible) {
      tag.hidden = true;
      continue;
    }
    c.root.position.copy(eyeAt(c.angle, radius, 0.49));
    c.animate(t, false, gesture, false, dt, 0, 0, 0, em, !(spy && bad));
    c.root.scale.setScalar(p.out && !spy && !removed && !win ? 0.74 : 1);
    c.root.position.y =
      (win && !spy
        ? 0.495 + 0.29 * Math.max(0, Math.sin(t * 5 + c.angle))
        : 0.495) +
      (high ? 0.055 : 0) +
      (spy && win ? 0.11 * Math.sin(t0 * 4) : 0);
    if (!menu && room.phase === "vote" && p.id === picked)
      c.root.position.y += 0.13;
    c.head.rotation.y += 0.13 * Math.sin(0.82 * t + c.angle);
    if (spy && !win) c.head.rotation.x += 0.21 * Math.min(1, t0);
    c.head.rotation.x +=
      0.057 * Math.sin(t * 1.85 + c.angle) +
      (p.out && !spy ? 0.26 : 0) +
      (p.voted && voting ? 0.075 : 0);
    c.body.rotation.z += 0.02 * Math.sin(t + c.angle);
    c.root.rotation.y = c.angle + 0.056 * Math.sin(t * 0.77 + c.angle);
    if (room.phase === "reveal" && high) {
      c.head.rotation.y += 0.21 * sin(t0 * 4);
      c.body.rotation.z += 0.028 * sin(35 * t0);
      c.ears.forEach((ear, i) => (ear.rotation.z += (i ? 1 : -1) * 0.19));
    }
    if (removed && !spy) {
      c.head.rotation.y += 0.34 * sin(t0 * 7);
      c.head.rotation.x += 0.22;
      c.ears.forEach((ear, i) => (ear.rotation.z += (i ? 1 : -1) * 0.42));
      c.root.scale.setScalar(1 - T.MathUtils.smoothstep(t0, 2.12, 3.74));
    }
    if (spy && bad) {
      const u = room.phase === "end" ? 1 : T.MathUtils.smoothstep(t0, 0, 1.39);
      c.root.position.copy(
        eyeAt(
          c.angle,
          radius * (1 - u),
          0.5 + 1.08 * u + Math.sin(u * pi) * 1.8,
        ),
      );
      c.root.rotation.y = c.angle + 0.22 * sin(t0 * 2);
    }
    if (spy && red) {
      if (revealEyes.parent !== c.head) c.head.add(revealEyes);
      revealEyes.visible = bad || t0 > 0.42;
      c.head.rotation.x += 0.23 * Math.cos(Math.min(1, t0) * pi);
      mist.visible = true;
      mist.position.copy(c.root.position);
      mist.rotation.y = c.angle;
      mist.children.forEach((f, i) => {
        const u = (t * 0.54 + i * 0.123) % 1;
        f.position.set(
          (i % 2 ? 1 : -1) * (0.78 + u * 0.88 + sin(i) * 0.35),
          0.45 + u * 2.7,
          cos(i) * 0.38,
        );
        f.scale.setScalar(Math.sin(u * pi) * 1.61);
      });
    }
    if (removed || (spy && bad) || (win && !bad)) {
      embers.visible = true;
      embers.material.color.setHex(accent);
      embers.position.copy(c.root.position);
      embers.position.y -= 1;
      embers.scale.setScalar(final && !bad ? 1 : 0.27);
      if (final && !bad) embers.position.set(0, -(t0 * 1.35) % 3, 0);
      embers.rotation.y = t * 0.66;
    }
    tag.style.scale = "";
    point.copy(c.root.position);
    point.y += 3.83 * c.root.scale.y;
    point.project(camera);
    tag.hidden =
      menu ||
      p.out ||
      zoom > 0.06 ||
      !["lobby", "vote", "discuss", "reveal", "verdict"].includes(room.phase);
    if (tag.hidden) continue;
    const count = info.plan
      ? room.votes.slice(0, info.visible).filter((v) => v.to === p.id).length
      : 0;
    const label =
      (count ? "♦ " + count + "  " : "") +
      (p.out
        ? "× "
        : !p.online
          ? "○ "
          : voting && p.voted
            ? "✓ "
            : room.phase === "lobby" && p.ready
              ? "✓ "
              : "") +
      p.name;
    if (tag.textContent !== label) tag.textContent = label;
    tag.classList.toggle("selected", picked === p.id || p.id === draw?.to);
    tag.classList.toggle(
      "voted",
      voting ? p.voted : room.phase === "lobby" && p.ready,
    );
    tag.disabled = !voting || p.out || p.id === me;
    const x = ((point.x + 1) * canvas.clientWidth) / 2,
      y = ((1 - point.y) * canvas.clientHeight) / 2;
    tag.style.left =
      Math.max(
        tag.offsetWidth / 2 + 2,
        Math.min(canvas.clientWidth - tag.offsetWidth / 2 - 2, x),
      ) + "px";
    tag.style.top = y + "px";
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
scene.background = new T.Color(0x110e21);
scene.fog = new T.FogExp2(0x150f23, 0.022);
requestAnimationFrame(frame);
