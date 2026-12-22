import { items, tints, steps, lobbySpots } from "./party.js";
import { maps, floats } from "./shared.js";
import * as T from "three";
import { RoundedBoxGeometry } from "./RoundedBoxGeometry.js";
import {
  colors,
  arena,
  stations,
  portals,
  bushes,
  obstacles,
  pads,
} from "./shared.js";
const canvas = document.querySelector("canvas"),
  renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-10, 10, 5, -5, 0.1, 150);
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
  let fur = colors[color],
    coat = [0x26bcb9, 0xff496a, 0xfff4da][shirt],
    shoe = [pink, gold, 0x904dee][shoes];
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
  coat = paint(13, paint(0, coat));
  shoe = paint(2, shoe);
  if (has(6)) glasses = 0;
  if (has(5)) hat = 0;
  if (has(3) || has(4)) hair = 0;
  if (has(9)) mask = 0;
  if (has(20)) emote = variant(20) + 5;
  const root = group(parent),
    body = group(root),
    head = group(body, 0, 1.73, 0),
    legs = [],
    arms = [];
  const shade = shadow(root, 0.87),
    ears = [],
    eyes = [];
  const markings = skin === 3 || skin === 4;
  const stripe = new T.Color(fur).multiplyScalar(0.47).getHex();
  const dark = markings ? 0x34284c : stripe;
  const phase = parent === stage ? 0 : parent.children.length * 1.73;
  oval(
    body,
    paint(1, [navy, 0x892850, 0x177573][pants]),
    0,
    0.55,
    0,
    0.49,
    0.33,
    0.41,
  );
  oval(body, coat, 0, 0.91, 0, 0.54, 0.56, 0.45);
  drum(body, white, 0, 0.648, 0, 0.492, 0.085);
  box(body, white, 0, 0.911, 0.443, 0.06, 0.52, 0.045, 0.02);
  for (let i = 0; i < 3; i++)
    oval(body, gold, 0.061, 0.79 + i * 0.14, 0.45, 0.028);
  band(body, shirt === 2 ? navy : gold, 0, 1.22, 0, 0.39, 0.066).rotation.x =
    pi / 2;
  const tail = group(body, 0.35, 0.55, -0.26);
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
    drum(leg, navy, 0, -0.107, 0, 0.159, 0.26);
    box(leg, white, 0, -0.395, 0.063, 0.409, 0.133, 0.62, 0.06);
    box(leg, shoe, 0, -0.284, 0.06, 0.407, 0.233, 0.594, 0.108);
    box(leg, white, 0, -0.285, 0.294, 0.4, 0.19, 0.197, 0.085);
    for (let i = 0; i < 2; i++)
      box(leg, white, 0, -0.159, 0.083 + i * 0.078, 0.197, 0.025, 0.038, 0.011);
    const arm = group(body, s * 0.442, 1.129, 0);
    arms.push(arm);
    oval(arm, coat, 0, -0.201, 0, 0.172, 0.31, 0.191);
    drum(arm, white, 0, -0.383, 0, 0.171, 0.101);
    oval(arm, fur, 0, -0.505, 0, 0.165, 0.19, 0.181);
    drum(arm, shirt === 2 ? navy : gold, 0, -0.326, 0, 0.175, 0.038);
    oval(arm, fur, -s * 0.104, -0.46, 0.11, 0.086, 0.093, 0.092);
    if (extra === 1)
      oval(body, pink, s * 0.109, 1.149, 0.436, 0.158, 0.099, 0.063);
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
  if (glasses)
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
  if (has(12))
    for (const s of [-1, 1])
      oval(
        body,
        paint(12),
        s * 0.138,
        1.071,
        0.485,
        0.166,
        0.076 + 0.011 * variant(12),
        0.049,
      ).rotation.z = s * 0.18;
  if (has(13)) {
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
      stride += dt * (8 + motion * (6 + style * 0.64));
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
      }
    },
  };
}
const stage = group(scene),
  field = group(scene),
  actors = group(scene);
scene.add(new T.HemisphereLight(0xfff3ff, 0xd4a5ff, 1.85));
const key = new T.DirectionalLight(0xffe6c6, 2.14);
key.position.set(-5, 9, 7);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
key.shadow.normalBias = 0.025;
scene.add(key);
const rim = new T.DirectionalLight(0xff8fbd, 2.48);
rim.position.set(6, 4, -6);
scene.add(rim);
// Scenic objects outside the playable footprint share the map lighting and camera.
const water = new T.ShaderMaterial({
  uniforms: { time: { value: 0 } },
  vertexShader: `varying vec3 worldPos;
 void main(){
 vec4 pos=modelMatrix*vec4(position,1.);
 worldPos=pos.xyz;
 gl_Position=projectionMatrix*viewMatrix*pos;
 }`,
  fragmentShader: `varying vec3 worldPos;
 uniform float time;
 void main(){
 vec2 p=worldPos.xz;
 float waves=sin(2.4*p.x+time+sin(p.y*2.))+sin(3.2*p.y-time*1.2+sin(p.x*2.7));
 vec2 edge=abs(p)-vec2(8.35,5.9);
 float dist=length(max(edge,0.))-1.+waves*.09;
 vec3 col=mix(vec3(.021,.825,.755),vec3(.012,.175,.587),smoothstep(0.,6.,dist));
 col+=vec3(.135,.16,.13)*smoothstep(1.47,1.98,waves);
 float foam=1.-smoothstep(.035,.12,abs(dist-.31-.14*sin(time*1.65+p.x*.72+p.y*.77)));
 gl_FragColor=vec4(mix(col,vec3(.9,1.,1.),foam*.74),1.);
 #include <colorspace_fragment>
 }`,
});
function halo(parent, x, y, z, color, size) {
  const id = "halo" + color;
  if (!materials.has(id))
    materials.set(
      id,
      new T.SpriteMaterial({
        map: soft,
        color,
        opacity: 0.6,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
  const sprite = new T.Sprite(materials.get(id));
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(size);
  parent.add(sprite);
  return sprite;
}
function frond(p, color) {
  const geo = geometry("frond", () => {
    const points = [],
      indices = [];
    for (let i = 0; i <= 20; i++) {
      const u = i / 20,
        arch = 0.51 * Math.sin(u * pi) - 1.21 * u * u;
      const w =
        0.41 * Math.pow(Math.sin(pi * u), 0.7) * (i % 4 === 2 ? 0.66 : 1);
      points.push(
        2.47 * u,
        arch,
        -w,
        2.47 * u,
        arch + 0.24 * w,
        0,
        2.47 * u,
        arch,
        w,
      );
      const j = 3 * i;
      if (i)
        indices.push(
          j - 3,
          j - 2,
          j,
          j,
          j - 2,
          j + 1,
          j - 2,
          j - 1,
          j + 1,
          j + 1,
          j - 1,
          j + 2,
        );
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  });
  const leaf = mesh(p, geo, color, 0, 0, 0);
  leaf.material.side = T.DoubleSide;
  return leaf;
}
function lanterns(p, y, z, span) {
  const positions = [];
  for (let i = -12; i <= 12; i++) {
    const x = (i * span) / 12,
      h = y + 0.65 * (1 - Math.cos(i * 0.32));
    positions.push([x, h, z]);
    drum(p, ink, x, h - 0.056, z, 0.039, 0.127);
    const color = [0xffe6a3, 0xff85bf, 0x70fffb][(i + 12) % 3];
    oval(p, flat(color), x, h - 0.17, z, 0.079, 0.114, 0.079);
    halo(p, x, h - 0.17, z, color, 0.86);
  }
  stroke(p, ink, positions, 0.019);
}
let floating = [];
function floatProp(obj, amplitude, speed, rotate = 0) {
  floating.push({ obj, amplitude, speed, rotate, base: obj.position.y });
}
function scenery(decor, map, game) {
  const isArena = game === 5;
  const depth = isArena ? -2.25 : -0.39;
  if (map === 1) {
    const sea = box(field, water, 0, depth - 0.2, 0, 95, 0.4, 75);
    sea.castShadow = false;
    sea.receiveShadow = false;
    for (const s of [-1, 1]) {
      const raft = group(field, s * 11.74, depth + 0.13, -2.36 * s);
      raft.rotation.y = s * 0.52;
      floatProp(raft, 0.107, 1.87);
      oval(raft, 0x8e4955, 0, 0, 0, 1.21, 0.36, 0.594);
      oval(raft, white, 0, 0.165, 0, 1.22, 0.192, 0.611);
      drum(raft, 0x9b6246, 0, 1.19, 0, 0.054, 2.16);
      const sail = geometry("sail", () => {
        const shape = new T.Shape();
        shape.moveTo(0.08, 0.51);
        shape.lineTo(0.08, 2.36);
        shape.quadraticCurveTo(0.83, 1.27, 1.08, 0.51);
        shape.closePath();
        return new T.ExtrudeGeometry(shape, {
          depth: 0.045,
          bevelEnabled: false,
        });
      });
      mesh(raft, sail, s === 1 ? pink : gold, 0, 0, 0);
      mesh(raft, sail, white, 0, 0.17, 0).scale.set(-0.71, 0.78, 1);
      for (let i = 0; i < 6; i++) {
        const float = group(
          field,
          s * (10 + Math.cos(i * 0.84) * 0.34),
          depth + 0.07,
          i * 2.2 - 5.3,
        );
        floatProp(float, 0.11, 1.72);
        band(float, i % 2 ? pink : gold, 0, 0, 0, 0.276, 0.108).rotation.x =
          pi / 2;
      }
    }
  } else if (map === 2) {
    box(decor, flat(0x161635), 0, -3.95, 0, 90, 0.32, 75);
    for (let i = 0; i < 240; i++) {
      const star = oval(
        decor,
        flat(i % 4 ? 0xb7dcff : 0x9878fa),
        Math.sin(i * 12.3) * 21,
        -3.57,
        Math.sin(i * 4.31) * 19,
        0.012 + (i % 4) * 0.009,
      );
      star.castShadow = false;
    }
    for (const s of [-1, 1]) {
      const planet = group(field, s * 12.1, -0.82, -s * 4.4);
      floatProp(planet, 0.29, 0.55, 0.13);
      planet.rotation.z = s * 0.39;
      oval(planet, s === 1 ? 0x8061ed : 0xff784d, 0, 0, 0, 1.43);
      for (const r of [1.73, 2.09, 2.24])
        band(
          planet,
          flat(s === 1 ? 0x85e2ff : 0xffcc62),
          0,
          0,
          0,
          r,
          0.059,
        ).rotation.x = pi / 2;
      for (let j = 0; j < 4; j++)
        oval(planet, 0xb198ff, j * 0.39 - 0.65, 0.7, 0.95, 0.18 + j * 0.033);
    }
  } else {
    box(decor, 0x24103d, 0, -3.22, 0, 90, 0.32, 75);
    for (let i = 0; i < 32; i++) {
      const x = Math.cos(i * 1.3) * 15,
        z = Math.sin(i * 2.12) * 13;
      const color = i % 2 ? 0x9a3e98 : 0x4c3393;
      drum(decor, color, x, -3, z, 1.34, 0.1, 1, 6);
    }
    for (const s of [-1, 1]) {
      const rig = group(decor, s * 10.54, -0.22, -5.7);
      rig.scale.setScalar(0.81);
      speaker(rig, 0, 0);
      for (let j = 0; j < 7; j++) {
        const lamp = box(
          field,
          flat(j % 2 ? pink : aqua),
          s * (9.95 + j * 0.254),
          0.28,
          -7.77,
          0.172,
          0.51,
          0.137,
        );
        floatProp(lamp, 0.24, 5.12 + j * 0.53);
      }
      const globe = group(field, s * 10.54, 2.57, -5.7);
      floatProp(globe, 0.213, 1.43, 1.11);
      oval(globe, 0x885ecb, 0, 0, 0, 0.659);
      for (let i = 0; i < 7; i++) {
        const lat = (i - 3) * 0.361;
        for (let j = 0; j < 14; j++) {
          const a = (j * pi) / 7;
          const tile = box(
            globe,
            [0xd3c5ff, 0xd66ce0, 0x74d9fa, 0xb679ff][(j + 3 * i) % 4],
            0.66 * Math.sin(a) * Math.cos(lat),
            0.66 * Math.sin(lat),
            0.66 * Math.cos(a) * Math.cos(lat),
            0.26 * Math.cos(lat),
            0.2,
            0.047,
          );
          tile.rotation.set(-lat, a, 0, "YXZ");
        }
      }
      batch(globe);
      halo(globe, 0, 0.24, 0.55, 0xffb7da, 1.93);
    }
  }
}
function marker(p, x, z, c) {
  const marker = group(p, x, 1.69, z);
  const gem = drum(marker, flat(c), 0, 0, 0, 0.01, 0.329, 23, 4);
  floatProp(marker, 0.112, 3.8, 1.24);
  halo(marker, 0, 0, 0, c, 0.66);
  return gem;
}
function palm(p, x, y, z, scale) {
  const tree = group(p, x, y, z);
  tree.scale.setScalar(scale);
  drum(tree, 0x97495b, 0, 2, 0, 0.178, 4, 0.64, 9);
  for (let i = 0; i < 10; i++) {
    const branch = group(tree, 0, 4, 0);
    branch.rotation.y = i * 2.4;
    const leaf = group(branch);
    leaf.rotation.z = 0.087 + (i % 3) * 0.255;
    frond(leaf, [0x119391, 0x24bd93, 0x4bd882][i % 3]);
  }
  for (let i = -1; i <= 1; i++)
    oval(tree, 0x7d3b53, i * 0.21, 3.83, 0.12, 0.231);
}
function speaker(p, x, z) {
  const rig = group(p, x, 0, z);
  rig.rotation.y = -Math.sign(x) * 0.32;
  box(rig, ink, 0, 1.23, 0, 1.49, 2.46, 0.98, 0.14);
  box(rig, 0x503489, 0, 1.23, 0.46, 1.341, 2.28, 0.157, 0.069);
  for (const [y, r] of [
    [0.779, 0.56],
    [1.874, 0.34],
  ]) {
    oval(rig, ink, 0, y, 0.576, r, r, 0.134);
    band(rig, flat(aqua), 0, y, 0.646, r * 0.889, 0.033);
    oval(rig, 0xa24cef, 0, y, 0.704, r * 0.499, r * 0.499, 0.064);
  }
}
for (let i = 0; i < 4; i++)
  drum(
    stage,
    [ink, 0x7342ba, 0xff57aa, 0x59389a][i],
    0,
    -0.83 + i * 0.223,
    0,
    3.48 - i * 0.08,
    0.23,
  );
drum(stage, 0x7355c5, 0, -0.064, 0, 3.24, 0.125);
for (const r of [2.83, 3.04])
  band(stage, flat(r > 3 ? aqua : 0xff9dda), 0, 0.009, 0, r, 0.032).rotation.x =
    pi / 2;
for (let i = 0; i < 40; i++) {
  const a = (i * pi) / 20;
  box(
    stage,
    flat(i % 2 ? gold : pink),
    Math.sin(a) * 3.376,
    -0.38,
    Math.cos(a) * 3.376,
    0.204,
    0.097,
    0.083,
  ).rotation.y = a;
}
for (const s of [-1, 1]) {
  speaker(stage, s * 3.667, -1.55);
  palm(stage, s * 5.25, -1.1, -3, 1.42);
}
box(stage, 0x563697, 0, -1.14, 0, 50, 0.29, 15);
for (let i = -12; i <= 12; i++) {
  box(stage, flat(0x9951c6), i * 1.5, -0.99, 0, 0.028, 0.022, 15);
  if (Math.abs(i) < 6)
    box(stage, flat(0x9951c6), 0, -0.99, i * 1.5, 50, 0.022, 0.028);
}
lanterns(stage, 5.08, -5, 12);
const backdrop = group(scene);
for (let i = 0; i < 35; i++) {
  const h = 1 + Math.sin(i * 37) * 1.03 + Math.cos(i * 21) * 0.58;
  const x = (i - 17) * 1.42;
  box(backdrop, flat(i % 2 ? 0x7742a4 : 0x603e98), x, h - 6, -10, 1.405, 9, 1);
  for (let j = 0; j < 8; j++)
    box(
      backdrop,
      flat(j % 3 ? 0xff94af : 0xffdc91),
      x + ((j % 3) - 1) * 0.369,
      h - 1.89 - Math.floor(j / 3) * 0.455,
      -9.489,
      0.154,
      0.199,
      0.023,
    );
}
const confetti = group(stage);
for (let i = 0; i < 80; i++) {
  const m = box(
    confetti,
    flat([aqua, pink, gold, white][i % 4]),
    Math.sin(i * 43) * 10,
    i % 9,
    -2 - Math.cos(i * 54) * 1.75,
    0.084,
    0.219,
    0.031,
  );
  m.rotation.z = i;
}
let hero,
  turn = -0.23,
  drag = false,
  room = null,
  poses = [],
  clock = 0,
  stamp = "",
  low = false;
export function preview(look, gear = {}) {
  if (hero) stage.remove(hero.root);
  hero = cat(stage, look, gear);
  hero.root.scale.setScalar(1.92);
}
canvas.onpointerdown = (e) => {
  drag = true;
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (drag) turn += e.movementX * 0.012;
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
batch(backdrop);
stage.remove(confetti);
batch(stage);
stage.add(confetti);
let platform,
  rotor,
  mover,
  signals = [],
  cast = new Map(),
  me = "",
  dancing = 0,
  previewRun = 0,
  previewAction;
export function groove(slot = 20, variant) {
  previewRun = slot === 16 || slot === 17 ? performance.now() + 2400 : 0;
  previewAction = slot === 19 ? 5 + variant : undefined;
  dancing = performance.now() + 2400;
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
function mapArt(id) {
  const key = "map" + id;
  if (!materials.has(key)) {
    const tex = new T.TextureLoader().load("/map" + id + ".jpg");
    tex.colorSpace = T.SRGBColorSpace;
    materials.set(key, new T.MeshBasicMaterial({ map: tex }));
  }
  return materials.get(key);
}
function lounge(p, map) {
  themeBackground.setHex(0x301455);
  box(p, 0x463689, 0, -0.32, 0, 20, 0.61, 15, 0.29);
  for (let i = -9; i <= 9; i++)
    box(p, flat(0x694a9c), i, 0, 0, 0.017, 0.007, 14.4);
  for (let i = -7; i <= 7; i++)
    box(p, flat(0x694a9c), 0, 0, i, 19.5, 0.008, 0.017);
  for (const s of [-1, 1]) {
    box(p, ink, s * 9.81, 0.32, 0, 0.39, 0.62, 14.7, 0.1);
    box(p, flat(aqua), s * 9.81, 0.65, 0, 0.12, 0.07, 14.66);
    speaker(p, s * 3.93, -6.45);
    palm(p, s * 9.92, 0, -7, 0.82);
  }
  box(p, ink, 0, 2.1, -7.3, 6.52, 3.8, 0.46, 0.17);
  box(p, mapArt(map), 0, 2.09, -7.04, 6.05, 3.38, 0.05);
  sign(p, maps[map], 0, 3.76, -6.97, 4.14, 0.67, "#291758", "#ffdd55");
  box(p, 0x23154d, 0, 0.49, -5.7, 2.35, 0.96, 0.93, 0.14);
  box(p, ink, 0, 1.33, -5.8, 1.95, 1.07, 0.2, 0.08);
  sign(p, "PLAY ▶", 0, 1.38, -5.66, 1.8, 0.81, "#7c3df1");
  box(p, flat(aqua), 0, 1.024, -5.37, 1.73, 0.062, 0.27);
  const mirror = group(p, -7, 0, -5.6);
  box(mirror, gold, 0, 1.49, 0, 2.12, 3, 0.33, 0.15);
  box(mirror, 0xb7e6ff, 0, 1.49, 0.18, 1.94, 2.81, 0.1, 0.047);
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++)
      oval(mirror, flat(white), s * 1, 0.4 + i * 0.55, 0.21, 0.091);
  sign(mirror, "STYLE", 0, 2.99, 0.23, 1.86, 0.47, "#d53979");
  for (let j = 0; j < 2; j++) {
    const cabinet = group(p, 5 + j * 2, 0, -5.32);
    box(cabinet, j ? pink : 0x8345ff, 0, 1, 0, 1.51, 2, 1.04, 0.138);
    box(cabinet, ink, 0, 1.39, 0.53, 1.26, 0.94, 0.13, 0.06);
    sign(
      cabinet,
      j ? "★ HIT" : "GO!",
      0,
      1.45,
      0.64,
      1.15,
      0.62,
      "#1c1739",
      j ? "#ffd554" : "#6dffe4",
    );
    box(cabinet, navy, 0, 0.91, 0.7, 1.51, 0.19, 0.56);
    oval(cabinet, gold, 0.253, 1.07, 0.72, 0.137);
    drum(cabinet, white, -0.34, 1.09, 0.79, 0.06, 0.33);
    oval(cabinet, pink, -0.34, 1.24, 0.79, 0.1);
  }
  for (let x = -2; x <= 2; x++)
    for (let z = -2; z <= 2; z++) {
      const tile = box(
        field,
        flat([0x9555f7, 0x16bfb9, 0xfc4fa9, 0x704be5][(x + 2 * z + 8) % 4]),
        x * 0.88,
        0.013,
        z * 0.88,
        0.83,
        0.03,
        0.83,
      );
      floatProp(tile, 0.009, 3 + x * 0.5);
    }
  sign(p, "DANCE", 0, 0.066, 2.52, 2.52, 0.62, "#2e2059").rotation.x = -pi / 2;
  box(p, 0xe34980, -7, 0.33, 4.7, 4, 0.65, 1.25, 0.236);
  box(p, 0xbb286e, -7, 0.824, 4.16, 4, 1.19, 0.367, 0.16);
  for (const [x, z, h] of steps) {
    box(p, 0x8d52fb, x, h / 2, z, 1.45, h, 1.5, 0.113);
    box(p, flat(gold), x, h, z, 1.38, 0.039, 1.38);
  }
  sparkle(p, 7.4, 1.89, 4.7, 0.435, gold);
  batch(p);
}
const palettes = [
  [0x190f36, 0x423473, 0xff38aa, 0x51e9ff],
  [0x170e27, 0x61405d, 0xdb84ff, 0xff9e4c],
  [0x1098cd, 0x67deda, 0xffc42c, 0xefffff],
  [0x426fa7, 0xefaf6d, 0xff554e, 0x327068],
  [0x18152e, 0x60669f, 0x6dffe5, 0xff82b6],
  [0x223946, 0x89b66d, 0xdb403e, 0xffdca1],
];
let liftMeshes = [];
function district(p, map, game) {
  const [sky, floor, a, b] = palettes[map - 3];
  themeBackground.setHex(sky);
  if (map === 5) scenery(p, 1, game);
  else box(p, sky, 0, -2.61, 0, 56, 0.3, 48);
  for (let i = -3; i <= 3; i++) {
    const x = i * 3.35,
      z = game === 5 ? -11 : -8.48;
    if (map === 3) {
      const h = 3 + Math.sin(i * 2.7) * 1.51;
      box(p, 0x312952, x, h / 2, z, 3.29, h, 2);
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 4; k++)
          box(
            p,
            flat((j + k) % 3 ? a : b),
            x + j * 0.7 - 1.09,
            ((k + 0.5) * h) / 4,
            z + 1.01,
            0.44,
            h * 0.12,
            0.058,
          );
      sign(
        p,
        ["夜", "東京", "すし", "NEO", "ゲーム", "東京", "星"][i + 3],
        x,
        h + 0.35,
        z,
        2.44,
        0.77,
        i % 2 ? "#fa3093" : "#2055cb",
      );
    } else if (map === 4) {
      box(p, 0x493655, x, 1.34, z, 3.34, 3.3, 1);
      drum(p, ink, x, 3.73, z, 2.42, 1.9, 0.05, 4).rotation.y = pi / 4;
      box(p, ink, x, 1.46, z + 0.55, 1.29, 2.47, 0.2, 0.08);
      for (let n = 0; n < 2; n++)
        box(p, flat(b), x + (n - 0.5) * 0.51, 1.9, z + 0.66, 0.4, 0.85, 0.047);
      halo(p, x, 1.8, z + 0.87, b, 2.4);
    } else if (map === 5) {
      if (i % 2) palm(p, x, 0, z, 1.11);
      else {
        stroke(
          p,
          i ? a : pink,
          [
            [x, 3, z],
            [x + 0.91, 2.47, z + 0.31],
            [x - 0.76, 1.32, z + 0.83],
            [x, 0, z + 1.41],
          ],
          0.49,
        );
        drum(p, b, x, 1.39, z, 0.128, 3);
      }
    } else if (map === 6) {
      box(p, 0xffd38c, x, 1.34, z, 3.35, 2.79, 1);
      if (Math.abs(i) < 2) {
        box(p, b, x, 1.54, z + 0.51, 3.35, 1.85, 0.137);
        sign(
          p,
          ["ABC", "2 + 2", "x = ?"][i + 1],
          x,
          1.59,
          z + 0.61,
          2.72,
          1.16,
          "#245d57",
        );
      } else
        for (let j = -1; j <= 1; j++) {
          box(
            p,
            j ? a : 0x3780bc,
            x + j,
            1.2,
            z + 0.76,
            0.96,
            2.48,
            0.65,
            0.065,
          );
          box(p, ink, x + j + 0.26, 1.25, z + 1.125, 0.083, 0.24, 0.1);
        }
    } else if (map === 7) {
      box(p, 0x2d2448, x, 1.38, z, 3.34, 3, 1);
      box(p, 0x9092d4, x, 1.06, z + 0.52, 3, 2, 0.07);
      sign(
        p,
        ["POP", "KICKS", "STAR", "MALL", "YUM", "BEAT", "LUX"][i + 3],
        x,
        2.67,
        z + 0.628,
        3,
        0.734,
        i % 2 ? "#6937df" : "#cc347d",
      );
      for (const s of [-1, 1])
        box(
          p,
          flat(s < 0 ? a : b),
          x + s * 1.526,
          1.21,
          z + 0.64,
          0.087,
          2.37,
          0.1,
        );
    } else {
      if (i === 0) {
        for (const s of [-1, 1]) drum(p, a, s * 1.38, 1.68, z, 0.19, 3.46);
        box(p, a, 0, 2.76, z, 4.28, 0.197, 0.26);
        box(p, ink, 0, 3.48, z, 4.82, 0.42, 0.71, 0.13);
      } else {
        box(p, 0xb1774a, x, 1.1, z, 3.29, 2.21, 1);
        for (let j = -1; j <= 1; j++)
          box(p, b, x + j, 1.15, z + 0.522, 0.78, 1.62, 0.08);
        drum(p, ink, x, 2.52, z, 2.49, 0.83, 0.4, 4).rotation.y = pi / 4;
      }
    }
  }
  if (game === 5) return;
  if (map === 5) {
    liftMeshes = floats(0).map(([x, z]) => {
      const lift = group(field, x, 0.187, z);
      drum(lift, 0xff6694, 0, 0, 0, 0.961, 0.272);
      band(lift, white, 0, 0.136, 0, 0.811, 0.054).rotation.x = pi / 2;
      return lift;
    });
  }
  if (map === 4)
    for (const s of [-1, 1]) {
      const secret = group(p, 11.38 * s, 0, 0);
      box(secret, 0x552f64, 0, -0.116, 0, 3.54, 0.27, 4.14, 0.12);
      box(secret, 0x41204d, 0, 0.756, -1.96, 3.56, 1.52, 0.234);
      box(secret, 0x311637, s * 1.71, 0.78, 0, 0.2, 1.6, 4);
      for (let j = -1; j <= 1; j++) {
        drum(secret, gold, j, 0.5, -1.7, 0.094, 0.95);
        oval(secret, flat(0xffaf52), j, 1.09, -1.7, 0.094, 0.155, 0.095);
      }
      sign(
        secret,
        s === 1 ? "◀ EXIT" : "EXIT ▶",
        -s * 1.07,
        0.079,
        0,
        1.21,
        0.57,
        "#682c8a",
      ).rotation.x = -pi / 2;
    }
  for (const s of [-1, 1]) {
    box(p, flat(a), s * 9.37, 0.12, 0, 0.126, 0.22, 13.87);
    for (let i = -2; i <= 2; i++) {
      const x = 10.16 * s,
        z = i * 3;
      if (map === 4 && i === 0) continue;
      if (map === 8) {
        for (let j = 0; j < 3; j++)
          drum(
            p,
            0x3f9252,
            x + 0.17 * j,
            1,
            z + j * 0.32,
            0.103,
            2.37 + j * 0.57,
          );
      } else if (map === 5)
        band(p, flat(b), x, 0.041, z, 0.6, 0.155).rotation.x = pi / 2;
      else {
        box(p, ink, x, 0.74, z, 1.13, 1.55, 2.76, 0.11);
        box(p, flat(b), x, 1.54, z, 0.74, 0.104, 2.29);
      }
    }
  }
  for (let i = -4; i <= 4; i++)
    for (let j = -3; j <= 3; j++) {
      box(
        p,
        (i + j) % 2 ? floor : new T.Color(floor).multiplyScalar(0.86).getHex(),
        i * 2.062,
        0.018,
        j * 1.955,
        2.032,
        0.04,
        1.925,
      );
    }
  if (map === 4)
    for (const s of [-1, 1]) {
      box(p, 0x36213d, s * 7.9, 0.048, 0, 2.8, 0.02, 3.38);
      sign(p, "?", s * 5, 0.078, s * 0.4, 1.5, 1.1, "#481861").rotation.x =
        -pi / 2;
    }
}
function cityProp(item, map, r) {
  const [, floor, a, b] = palettes[map - 3];
  if (map === 3) {
    box(item, 0x342850, 0, 0.59, 0, 1.39, 1.25, 1.31, 0.153);
    sign(item, "夜", 0, 0.655, 0.706, 1.14, 0.88, "#f52691");
    box(item, flat(b), 0, 1.23, 0, 1.39, 0.09, 1.34);
  } else if (map === 4) {
    drum(item, 0x583f59, 0, 0.5, 0, r, 0.96, 0.8, 8);
    oval(item, white, 0, 1.26, 0, 0.583, 0.55, 0.55);
    for (const s of [-1, 1])
      oval(item, ink, s * 0.22, 1.29, 0.49, 0.068, 0.134, 0.042);
  } else if (map === 5) {
    for (let j = 0; j < 3; j++)
      band(
        item,
        j % 2 ? a : pink,
        0,
        0.21 + j * 0.39,
        0,
        0.655,
        0.211,
      ).rotation.x = pi / 2;
  } else if (map === 6) {
    for (const s of [-1, 1])
      for (const k of [-1, 1])
        drum(item, ink, 0.56 * s, 0.5, k * 0.51, 0.068, 1);
    box(item, 0x924e37, 0, 1.04, 0, 1.55, 0.18, 1.36, 0.084);
    box(item, a, 0.15, 1.21, 0, 0.76, 0.14, 0.56, 0.056).rotation.y = 0.35;
    oval(item, 0x7cc33f, -0.41, 1.34, 0.19, 0.226);
  } else if (map === 7) {
    box(item, ink, 0, 0.56, 0, 1.34, 1.12, 1.36, 0.16);
    for (const s of [-1, 1]) {
      box(item, s > 0 ? a : b, 0.28 * s, 1.34, 0, 0.53, 0.66, 0.68, 0.054);
      band(item, white, 0.28 * s, 1.62, 0, 0.158, 0.03);
    }
  } else {
    drum(item, 0x874838, 0, 0.48, 0, 0.84, 0.98, 1, 8);
    drum(item, a, 0, 1.17, 0, 0.798, 0.56, 0.19, 8);
    oval(item, flat(b), 0, 1.513, 0, 0.157);
  }
}

function level(map, game) {
  field.traverse((m) => {
    if (m.isInstancedMesh) m.dispose();
  });
  field.clear();
  signals = [];
  floating = [];
  const decor = group(field);
  if (game == null) return lounge(decor, map);
  const city = map >= 3;
  const floor = city
    ? palettes[map - 3][1]
    : [0x574085, 0xe4ac67, 0x36466d][map];
  if (city) district(decor, map, game);
  else {
    themeBackground.setHex([0x331953, 0x189fcf, 0x141436][map]);
    scenery(decor, map, game);
    for (let i = -2; i <= 2; i++) {
      for (const s of [-1, 1]) {
        const x = i * 5,
          z = s * (game === 5 ? 11.8 : 9);
        if (map === 1) {
          if (s === 1 && i === 0) continue;
          const islandZ = z + (s === 1 ? 2.8 : -0.2) + Math.cos(i * 23);
          oval(decor, 0xe5b573, x, -0.41, islandZ, 2, 0.54, 1.6);
          palm(decor, x, 0, islandZ, 0.88 + Math.sin(i * 17) * 0.21);
        } else if (map === 0) {
          box(decor, navy, x, 1, z, 4.96, 2.4, 0.62, 0.105);
          box(decor, gold, x, 2.18, z, 4.99, 0.09, 0.74);
          for (let j = -1; j <= 1; j++) {
            box(
              decor,
              flat(j ? gold : pink),
              x + j * 1.47,
              1.16,
              z - s * 0.34,
              1.09,
              1.45,
              0.1,
            );
            box(decor, ink, x + j * 1.47, 1.16, z - s * 0.41, 0.05, 1.45, 0.08);
          }
        } else {
          drum(decor, ink, x, 1, z, 1, 2.8, 0.66, 8);
          band(decor, flat(aqua), x, 2, z, 0.79, 0.087).rotation.x = pi / 2;
          oval(decor, flat(0x9feaff), x, 2.48, z, 0.51);
        }
      }
    }
  }
  if (game === 5) {
    platform = group(field);
    drum(platform, ink, 0, -0.52, 0, 0.974, 0.39);
    band(platform, flat(aqua), 0, -0.49, 0, 0.975, 0.013).rotation.x = pi / 2;
    for (let i = 0; i < 8; i++) {
      const mark = group(platform);
      mark.rotation.y = (i * pi) / 4;
      for (const s of [-1, 1])
        box(
          mark,
          flat(map === 1 ? white : 0xb498e8),
          s * 0.034,
          0.022,
          0.658,
          0.094,
          0.014,
          0.017,
        ).rotation.y = -s * 0.69;
    }
    drum(platform, floor, 0, -0.254, 0, 1, 0.51);
    for (const r of [0.24, 0.49, 0.74, 0.93]) {
      band(
        platform,
        flat(map === 1 ? white : 0xb98bf5),
        0,
        0.015,
        0,
        r,
        0.004,
      ).rotation.x = pi / 2;
    }
    for (let i = 0; i < 32; i++) {
      const a = (i * pi) / 16;
      box(
        platform,
        flat(i % 2 ? aqua : gold),
        Math.sin(a) * 0.87,
        0.016,
        Math.cos(a) * 0.87,
        0.025,
        0.02,
        0.065,
      ).rotation.y = a;
    }
    band(platform, flat(pink), 0, 0.022, 0, 0.98, 0.014).rotation.x = pi / 2;
    batch(platform);
    rotor = group(platform);
    box(rotor, pink, 0, 0.32, 0, 2, 0.37, 0.056);
    for (let i = -8; i <= 8; i++)
      box(rotor, white, i * 0.117, 0.32, 0, 0.034, 0.38, 0.057);
    drum(platform, ink, 0, 0.38, 0, 0.116, 0.81);
    drum(platform, gold, 0, 0.81, 0, 0.09, 0.08);
  } else {
    box(decor, floor, 0, -0.31, 0, 19, 0.62, 14, 0.264);
    if (!city) {
      if (map === 0) {
        box(decor, 0x382157, 0, -0.624, 0, 24, 0.97, 18);
        for (const side of [-1, 1]) {
          box(decor, gold, side * 9.61, -0.098, 0, 0.097, 0.14, 17);
          for (let i = -4; i <= 4; i++) {
            box(
              decor,
              navy,
              side * 11.52,
              0.484,
              i * 1.94,
              0.83,
              1.44,
              1.72,
              0.18,
            );
            box(
              decor,
              flat(0xff9f65),
              side * 11.52,
              1.229,
              i * 1.94,
              0.54,
              0.097,
              1.3,
            );
          }
        }
        // Inlaid dance floor with a red carpet and brass borders.
        for (let i = -6; i <= 6; i++)
          for (let j = -4; j <= 4; j++) {
            box(
              decor,
              Math.abs(i) <= 1 ? 0xc02e66 : (i + j) % 2 ? 0x745ba7 : 0x6a519c,
              i * 1.42,
              0.006,
              j * 1.49,
              1.399,
              0.025,
              1.47,
            );
          }
        for (const s of [-1, 1]) {
          for (const d of [1.92, 2.08])
            box(decor, gold, d * s, 0.026, 0, 0.047, 0.014, 13.4);
          for (let j = -2; j <= 2; j++) {
            const gem = box(
              decor,
              0xe44f7e,
              0,
              0.023,
              j * 2.7,
              1.44,
              0.016,
              1.44,
            );
            gem.rotation.y = pi / 4;
          }
          for (const j of [-1, 1]) {
            const couch = group(decor, s * 8.98, 0, j * 4.85);
            box(couch, 0xae2259, 0, 0.392, 0, 1.15, 0.78, 2.6, 0.24);
            box(couch, 0xe8427b, s * 0.397, 0.89, 0, 0.45, 0.93, 2.54, 0.18);
            for (const k of [-1, 1])
              box(
                couch,
                0xff6497,
                -s * 0.14,
                0.786,
                k * 0.58,
                0.712,
                0.294,
                1.12,
                0.125,
              );
          }
        }
      } else if (map === 1) {
        box(decor, 0xfddd91, 0, -0.38, 0, 19.5, 0.51, 14.48, 0.247);
        for (let i = 0; i < 20; i++) {
          const s = i % 2 ? 1 : -1;
          const shell = group(
            decor,
            Math.cos(i * 3.22) * 8.73,
            0.049,
            s * (6.1 + 0.64 * Math.sin(i * 1.52)),
          );
          shell.rotation.x = -pi / 2;
          shell.rotation.z = i * 2.7;
          sparkle(
            shell,
            0,
            0,
            0,
            0.114 + (i % 4) * 0.042,
            i % 3 ? 0xff704f : white,
          );
        }
        for (let i = 0; i < 72; i++) {
          const x = Math.sin(i * 42) * 8.85,
            z = Math.cos(i * 17) * 6.45;
          oval(
            decor,
            i % 2 ? 0xffdc92 : 0xc78753,
            x,
            0.004,
            z,
            0.05 + (i % 3) * 0.04,
            0.013,
            0.067,
          );
        }
        for (const s of [-1, 1])
          for (const k of [-1, 1]) {
            const tent = group(decor, s * 8.35, 0, k * 5.2);
            drum(tent, white, 0, 1, 0, 0.066, 2);
            drum(tent, s === k ? pink : aqua, 0, 2.05, 0, 1.19, 0.66, 0.05, 10);
            for (let j = 0; j < 5; j++)
              oval(
                tent,
                white,
                Math.cos((j * 2 * pi) / 5) * 0.81,
                1.807,
                Math.sin((j * 2 * pi) / 5) * 0.81,
                0.273,
                0.114,
                0.273,
              );
          }
      } else {
        box(decor, 0x1d254e, 0, -0.551, 0, 19.39, 0.59, 14.32, 0.25);
        for (const s of [-1, 1]) {
          for (let i = 0; i < 2; i++)
            box(
              decor,
              flat(i ? 0x996afa : aqua),
              0,
              0.072,
              s * (6.59 + i * 0.16),
              18.86,
              0.03,
              0.048,
            );
          for (let i = -1; i <= 1; i++) {
            const console = group(decor, 5.7 * i, 0.13, s * 7.52);
            box(console, 0x302c56, 0, 0.35, 0, 2.77, 0.7, 0.84, 0.143);
            box(console, 0x131833, 0, 0.74, 0, 2.41, 0.138, 0.72, 0.061);
            for (let j = 0; j < 7; j++)
              box(
                console,
                flat(j % 3 ? aqua : pink),
                j * 0.288 - 0.87,
                0.838,
                0,
                0.187,
                0.055,
                0.32,
              );
          }
        }
        for (let i = -4; i <= 4; i++)
          for (let j = -3; j <= 3; j++) {
            const x = i * 2.06,
              z = j * 1.956;
            box(decor, 0x506691, x, 0.018, z, 2.016, 0.063, 1.91, 0.031);
            box(
              decor,
              flat(aqua),
              x - 0.65,
              0.058,
              z - 0.77,
              0.46,
              0.015,
              0.047,
            );
          }
        for (const s of [-1, 1])
          for (let i = -2; i <= 2; i++) {
            box(decor, navy, s * 9.39, 0.38, i * 2.78, 0.53, 0.76, 2.74, 0.094);
            box(decor, flat(aqua), s * 9.39, 0.778, i * 2.78, 0.09, 0.08, 2.51);
          }
      }
    }
    for (const [x, z] of pads) {
      const pad = group(decor, x, 0.084, z);
      drum(pad, ink, 0, 0, 0, 0.83, 0.082);
      band(pad, flat(aqua), 0, 0.045, 0, 0.74, 0.042).rotation.x = pi / 2;
      pad.rotation.y = map === 2 ? (Math.sign(x) * pi) / 2 : x < 0 ? pi : 0;
      for (const s of [-1, 1])
        for (const d of [-0.2, 0.2])
          box(
            pad,
            flat(gold),
            s * 0.17,
            0.054,
            d,
            0.461,
            0.018,
            0.13,
          ).rotation.y = -s * 0.69;
    }
    for (const [x, z, r] of obstacles(map, 0)) {
      const item = group(decor, x, 0, z);
      mover = item;
      shadow(item, r * 1.69).position.y = 0.071;
      if (city) {
        cityProp(item, map, r);
        continue;
      }
      drum(item, ink, 0, 0.53, 0, r, 1.06, 1, 12);
      drum(
        item,
        [0xe14279, 0x31a77d, 0x7051ac][map],
        0,
        1.04,
        0,
        r,
        0.353,
        1,
        12,
      );
      if (map === 0) {
        for (let i = 0; i < 8; i++) {
          const a = (i * pi) / 4;
          drum(
            item,
            gold,
            Math.cos(a) * r,
            0.56,
            Math.sin(a) * r,
            0.047,
            0.865,
          );
        }
        drum(item, gold, 0, 1.256, 0, r * 0.576, 0.053);
        drum(item, ink, 0, 1.296, 0, r * 0.534, 0.045);
        const star = sparkle(item, 0, 1.346, 0, r * 0.396, gold);
        star.rotation.x = -pi / 2;
      } else if (map === 1) {
        for (let i = 0; i < 6; i++) {
          const fan = group(item, 0, 1.51, 0);
          fan.rotation.y = (pi * i) / 3;
          const leaf = frond(fan, i % 2 ? 0x61d565 : 0x26aa72);
          leaf.scale.set(0.421, 0.31, 0.74);
          oval(fan, i % 2 ? pink : gold, 0.57, 0.047, 0.061, 0.118);
        }
        for (let i = 0; i < 7; i++)
          oval(
            item,
            i % 2 ? 0x18a882 : 0x47c579,
            Math.cos(i * 7) * r * 0.62,
            1.27,
            Math.sin(i * 7) * r * 0.62,
            0.44,
            0.37,
            0.44,
          );
      } else {
        for (let j = 0; j < 6; j++) {
          const a = (j * pi) / 3;
          box(
            item,
            flat(aqua),
            Math.cos(a) * r,
            0.63,
            Math.sin(a) * r,
            0.082,
            0.64,
            0.082,
          );
        }
        drum(item, 0x242b52, 0, 1.29, 0, r * 0.56, 0.23, 1, 6);
        oval(item, flat(aqua), 0, 1.41, 0, 0.33, 0.23, 0.33);
      }
      band(
        item,
        flat(map === 1 ? gold : aqua),
        0,
        1.213,
        0,
        r * 0.88,
        0.045,
      ).rotation.x = pi / 2;
    }
    field.attach(mover);
    if (game === 6) {
      for (const [x, z] of bushes) {
        const hedge = group(decor, x, 0, z);
        shadow(hedge, 1.52).position.y = 0.079;
        for (let i = -1; i <= 1; i++)
          oval(
            hedge,
            [0x09ad83, 0x2da998, 0x23876d][i + 1],
            i * 0.53,
            0.623,
            0,
            0.781,
            1 - i * i * 0.21,
            0.977,
          );
        for (let j = 0; j < 7; j++) {
          const a = j * 2.4;
          const leaf = oval(
            hedge,
            j % 2 ? 0x59d88c : 0x20c69d,
            0.76 * Math.sin(a),
            1.281,
            0.544 * Math.cos(a),
            0.34,
            0.213,
            0.31,
          );
          leaf.rotation.z = a;
          if (j % 2 === 0)
            oval(
              hedge,
              [pink, gold, aqua][map % 3],
              leaf.position.x,
              1.489,
              leaf.position.z,
              0.114,
            );
        }
      }
    }
    if (game === 7) {
      drum(decor, pink, 0, 0.073, 0, 1.46, 0.138);
      for (const [x, z] of stations) {
        drum(decor, ink, x, 0.451, z, 0.65, 0.899);
        const lamp = drum(field, flat(gold), x, 0.974, z, 0.622, 0.173);
        const pointer = marker(field, x, z, gold);
        signals.push({ lamp, pointer });
        for (let i = 0; i < 4; i++)
          band(
            decor,
            flat(aqua),
            x,
            0.194 + i * 0.157,
            z,
            0.658,
            0.023,
          ).rotation.x = pi / 2;
      }
    }
    if (game === 6 || game === 7)
      for (const [x, z] of portals) {
        const vortex = group(field, x, 0.178, z);
        floatProp(vortex, 0.032, 2.82, 1.53);
        for (let i = 0; i < 3; i++) {
          const a = (i * pi * 2) / 3;
          oval(
            vortex,
            flat(white),
            Math.cos(a) * 0.646,
            0,
            Math.sin(a) * 0.646,
            0.091,
          );
        }
        drum(decor, ink, x, 0.066, z, 1, 0.116);
        band(decor, flat(aqua), x, 0.178, z, 0.88, 0.089).rotation.x = pi / 2;
      }
  }
  batch(decor);
}
export function update(r, id) {
  if (room?.phase !== r?.phase) {
    sceneStart = performance.now();
    focusId = "";
  }
  room = r;
  me = id;
  const sceneId = r ? [r.map, r.game].join("/") : "";
  if (sceneId !== stamp) {
    stamp = sceneId;
    if (r) level(r.map, r.game);
  }
  for (const [key, c] of cast)
    if (
      !r?.players.some(
        (p) =>
          p.id === key &&
          c.signature === JSON.stringify([p.look, p.name, p.gear, p.title]),
      )
    ) {
      actors.remove(c.root);
      c.tag.remove();
      cast.delete(key);
    }
  if (!r) {
    scene.background = null;
    key.color.setHex(0xffe6c6);
    rim.color.setHex(0xff8fbd);
    poses = [];
    return;
  }
  for (const p of r.players)
    if (!cast.has(p.id)) {
      const c = cat(actors, p.look, p.gear);
      c.signature = JSON.stringify([p.look, p.name, p.gear, p.title]);
      c.tag = document.createElement("span");
      c.tag.className = "tag" + (p.id === me ? " self" : "");
      c.tag.textContent = p.name;
      c.tag.dataset.title = p.title || "";
      if (p.gear?.[23] != null)
        c.tag.style.border = "2px solid " + items[p.gear[23]].color;
      document.querySelector("#tags").append(c.tag);
      c.root.scale.setScalar(0.68);
      cast.set(p.id, c);
    }
  if (r.game !== 6 || r.phase !== "play") {
    const own = cast.get(me);
    const name = r.players.find((p) => p.id === me)?.name;
    if (own && own.tag.textContent !== name) own.tag.textContent = name;
  }
  signals.forEach(({ lamp, pointer }, i) => {
    const done = r.tasks.includes(i);
    lamp.material = pointer.material = flat(r.jam ? pink : done ? aqua : gold);
    pointer.parent.visible = r.jam || !done;
  });
}
export function nearestSpot() {
  const pose = poses.find((v) => v[0] === me);
  return (
    pose &&
    lobbySpots.find(([, x, z]) => Math.hypot(x - pose[1], z - pose[2]) < 1.78)
  );
}
export function snapshot(m) {
  poses = m.poses;
  clock = lastStamp = m.t;
}
let prev = 0,
  lastStamp = 0,
  sceneStart = 0,
  focusId = "";
const themeBackground = new T.Color();
document.addEventListener("pointerover", (e) => {
  focusId = e.target.closest('[data-a="vote"]')?.dataset.id || "";
});
const target = new T.Vector3(),
  label = new T.Vector3();
function render(ms) {
  const dt = Math.min(0.09, (ms - prev) / 1000),
    t = ms * 0.001;
  prev = ms;
  const aspect = innerWidth / innerHeight,
    menu = !room || !!document.querySelector("#overlay.editor:not([hidden])"),
    vertical = aspect < 1.09;
  const show = !menu && room && !["lobby", "play"].includes(room.phase);
  const onStage = menu || show;
  stage.visible = backdrop.visible = onStage;
  field.visible = !onStage;
  actors.visible = !menu;
  if (hero) hero.root.visible = menu;
  scene.background = onStage ? null : themeBackground;
  key.color.setHex(
    onStage
      ? 0xffe6c6
      : [
          0xffcc98, 0xffefd0, 0xabc8ff, 0xd4b2ff, 0xb5a6fa, 0xfff0cc, 0xffebb2,
          0xdbbcff, 0xffdfa5,
        ][room.map],
  );
  rim.color.setHex(
    onStage ? 0xff8fbd : [0xff72db, 0x86fff9, 0xc17eff][room.map % 3],
  );
  let height = vertical
    ? Math.max(11, 10 / aspect)
    : Math.max(9.4, 12.9 / aspect);
  let cx = vertical ? 0 : -height * aspect * 0.185,
    cy = vertical ? 0.31 : 2.86,
    cz = 0,
    tilt = 0.214;
  if (onStage) {
    if (show) {
      const celebrating = room.phase === "result" || room.phase === "podium";
      const featured =
        celebrating && room.winners.length
          ? room.winners
          : room.phase === "guess"
            ? [room.guess]
            : room.phase === "vote" && focusId && cast.has(focusId)
              ? [focusId]
              : [me];
      const slot =
        featured[Math.floor((ms - sceneStart) / 2100) % featured.length] ||
        featured[0];
      cx = vertical ? 0 : -height * aspect * 0.251;
      for (const [id, c] of cast) {
        c.root.visible = id === slot;
        if (!c.root.visible) continue;
        c.root.position.set(0, 0, 0);
        c.root.rotation.y = -0.29 + Math.sin(t * 1.35) * 0.138;
        c.root.scale.setScalar(vertical ? 1.39 : 1.75);
        const outfit = room.players.find((p) => p.id === id).gear;
        c.animate(
          t,
          false,
          celebrating,
          false,
          dt,
          0,
          0,
          0,
          outfit?.[19] != null ? (outfit[19] % 10) + 5 : undefined,
        );
      }
    }
    if (menu && hero) {
      hero.root.rotation.y = turn + Math.sin(t) * 0.083;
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
    confetti.children.forEach((m, i) => {
      m.position.y = 9 - ((t * 0.65 + i * 7.3) % 10);
      m.rotation.x = t + i;
      m.rotation.y = t * 1.73 + i;
    });
  } else {
    water.uniforms.time.value = t;
    for (const { obj, amplitude, speed, rotate, base } of floating) {
      obj.position.y = base + Math.sin(t * speed + obj.position.x) * amplitude;
      if (rotate) obj.rotation.y = t * rotate;
    }
    const own = poses.find((a) => a[0] === me);
    const overview =
      room.camera ||
      !own ||
      own[5] ||
      room.players.find((p) => p.id === me)?.watch ||
      room.game === 5;
    height = overview ? Math.max(18, 23 / aspect) : Math.max(12.4, 15 / aspect);
    tilt = overview ? 1.07 : 0.79;
    cx = overview ? 0 : own[1] * 0.77;
    cy = 0.6;
    cz = overview ? 0 : own[2] * 0.74;
    if (!overview && Math.abs(own[1]) > 9.75) cx = own[1];
    if (room.phase === "lobby" && !vertical) {
      height = 16.8;
      cx = -2.3;
      cz = 0;
    }
    if (room.phase === "play") clock = Math.min(lastStamp + 0.08, clock + dt);
    if (room.game === 5) {
      const a = arena(clock, room.map);
      platform.position.set(a.x, 0, a.z);
      platform.scale.set(a.radius, 1, a.radius);
      rotor.rotation.y = -a.angle;
    } else if (room.game != null) {
      const [x, z] = obstacles(room.map, clock).at(-1);
      mover.position.set(x, 0, z);
      if (room.map === 5)
        floats(clock).forEach(([x, z], i) =>
          liftMeshes[i].position.set(x, 0.187, z),
        );
    }
    for (const [id, c] of cast) {
      const pose = poses.find((a) => a[0] === id);
      c.root.visible = !!pose && !room.players.find((p) => p.id === id)?.watch;
      if (!c.root.visible) continue;
      if (room.game === 6 && id === me) {
        const name = room.players.find((p) => p.id === id).name;
        const title = pose[8] ? name + " · in Deckung" : name;
        if (c.tag.textContent !== title) c.tag.textContent = title;
      }
      c.root.scale.setScalar(0.68);
      const [, x, z, y, dance, dead] = pose,
        pos = c.root.position;
      const dx = x - pos.x,
        dz = z - pos.z,
        run = Math.hypot(dx, dz) > 0.075;
      if (run) {
        const diff = Math.atan2(dx, dz) - c.root.rotation.y;
        c.root.rotation.y +=
          Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-18 * dt));
      }
      const fell = dead && room.game === 5;
      pos.lerp(
        label.set(x, fell ? -16 : y, z),
        1 - Math.exp(-(fell ? 2 : 19) * dt),
      );
      c.animate(
        t,
        run,
        dance,
        dead,
        dt,
        y,
        pose[6],
        pose[7],
        pose[9],
        pose[10],
      );
      if (fell && pos.y < -11) c.root.visible = false;
    }
  }
  camera.left = (-height * aspect) / 2;
  camera.right = -camera.left;
  camera.top = height / 2;
  camera.bottom = -height / 2;
  target.lerp(label.set(cx, cy, cz), onStage ? 1 : 1 - Math.exp(-9 * dt));
  camera.position.set(
    target.x,
    target.y + Math.sin(tilt) * 32,
    target.z + Math.cos(tilt) * 32,
  );
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  const rect = canvas.getBoundingClientRect();
  for (const c of cast.values()) {
    c.tag.hidden = menu || !c.root.visible;
    if (!c.root.visible) continue;
    c.head.getWorldPosition(label);
    label.y += c.root.scale.y * 1.35;
    label.project(camera);
    const x = ((label.x + 1) * rect.width) / 2 + rect.left;
    const y = ((1 - label.y) * rect.height) / 2 + rect.top;
    c.tag.style.transform =
      "translate3d(" + x + "px," + y + "px,0) translate(-50%,-100%)";
  }
  renderer.render(scene, camera);
  requestAnimationFrame(render);
}
requestAnimationFrame(render);
