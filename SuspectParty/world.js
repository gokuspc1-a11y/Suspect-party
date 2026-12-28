import { workshop, scatter } from "./atelier.js";
import { voiceLevel } from "./voice.js";
import { build, walk, reset } from "./mansion.js";
import { editPlan } from "./motion.js";
import {
  top as tailoredTop,
  armwear,
  legwear,
  footwear,
  shades,
  cap,
  boutonniere,
  isTee,
  pantColor,
} from "./wardrobe.js";
import { dressBody, fitPose, sleeve, attach } from "./noir.js";
import { byId } from "./party.js";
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
const studioProps = workshop({ group, oval, drum, box, band, geometry, mesh });
function pelt(color) {
  const key = "pelt" + color;
  if (!materials.has(key)) {
    const wool = mat(color).clone();
    wool.roughness = 0.94;
    wool.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 coat;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\ncoat=position;",
        );
      shader.fragmentShader =
        "varying vec3 coat;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
 float fiber=fract(sin(dot(floor(coat*vec3(240.,86.,180.)),vec3(41.2,17.1,26.8)))*2345.);
 diffuseColor.rgb*=.96+.07*fiber+.055*coat.y;`,
        );
    };
    materials.set(key, wool);
  }
  return materials.get(key);
}
// Extend fabric below the hip, leaving cuffs, pockets and shoe soles at their original thickness.
function tailoredLeg(leg, pants, shoes, side) {
  const length = 0.41;
  legwear(leg, pants, side);
  for (const piece of leg.children) {
    const source = piece.geometry;
    piece.geometry = geometry("long:" + source.uuid, () => {
      const result = source.clone(),
        vertices = result.attributes.position;
      for (let j = 0; j < vertices.count; j++) {
        const y = vertices.getY(j);
        vertices.setY(
          j,
          y - length * (1 - T.MathUtils.smoothstep(y, -0.16, 0.088)),
        );
      }
      return result;
    });
  }
  const foot = group(leg, 0, -length, 0);
  footwear(foot, shoes);
}
function cat(parent, look, gear = {}) {
  const breed = byId[gear[3]]?.v || 0,
    dog = [2, 3, 5, 6].includes(breed),
    rabbit = breed === 7,
    fur = [
      colors[look[0]] ?? colors[0],
      0x8692ab,
      0xe68836,
      0xfff8ee,
      0xe7ccb0,
      0x59667f,
      0xe85525,
      0xf2dadc,
    ][breed],
    formal = !!gear[13],
    glasses = byId[gear[6]]?.v,
    shirt = byId[gear[0]]?.v ?? 8,
    pants = byId[gear[1]]?.v ?? 4,
    shoes = byId[gear[2]]?.v ?? 3,
    fabric = pantColor(pants);
  const root = group(parent),
    body = group(root),
    head = group(body, 0, 1.84, 0),
    legs = [],
    arms = [];
  const shade = shadow(root, 0.87),
    ears = [],
    eyes = [],
    brows = [],
    cheeks = [];
  const dark = new T.Color(fur).multiplyScalar(0.47).getHex();
  const phase = parent === stage ? 0 : parent.children.length * 1.73;
  if (formal) dressBody(body);
  else tailoredTop(body, shirt, fabric);
  if (gear[13] === 274) boutonniere(body);
  const tail = group(body, 0.284, 0.645, -0.415);
  const curve = [
    [0, 0, 0],
    [0.4, 0.03, -0.21],
    [0.75, 0.28, -0.34],
    [0.79, 0.67, -0.36],
    [0.66, 0.84, -0.36],
  ];
  if (breed === 2)
    curve.splice(
      1,
      4,
      [0.38, 0.06, -0.21],
      [0.607, 0.414, -0.314],
      [0.357, 0.659, -0.31],
      [0.143, 0.427, -0.262],
      [0.31, 0.298, -0.287],
    );
  const tailCurve = new T.CatmullRomCurve3(
    curve.map((point) => new T.Vector3(...point)),
  );
  const tailGeo = geometry("tail" + breed + fur, () => {
    const g = new T.TubeGeometry(tailCurve, 52, 0.131, 12, false);
    const pos = g.attributes.position;
    if (dog)
      for (let i = 0; i < pos.count; i++) {
        const u = g.attributes.uv.getX(i),
          center = tailCurve.getPointAt(u),
          radius =
            breed === 6
              ? 1 + 1.06 * Math.sin(pi * u)
              : breed === 5
                ? 1.43
                : breed === 2
                  ? 1.22
                  : 0.71;
        const pt = new T.Vector3()
          .fromBufferAttribute(pos, i)
          .sub(center)
          .multiplyScalar(radius)
          .add(center);
        pos.setXYZ(i, pt.x, pt.y, pt.z);
      }
    const shades = [];
    for (let i = 0; i < g.attributes.position.count; i++) {
      const u = g.attributes.uv.getX(i);

      const c = new T.Color(breed === 4 ? 0x593d45 : u > 0.76 ? white : fur);
      shades.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(shades, 3));
    return g;
  });
  if (!materials.has("tail"))
    materials.set("tail", new T.MeshStandardMaterial({ vertexColors: true }));
  mesh(tail, tailGeo, materials.get("tail"), 0, 0, 0);
  oval(
    tail,
    breed === 4 ? 0x593d45 : white,
    ...curve.at(-1),
    breed === 3 ? 0.094 : breed === 5 ? 0.186 : 0.131,
  );
  if (rabbit) {
    tail.visible = false;
    oval(body, white, 0.19, 0.656, -0.482, 0.24);
  }
  head.scale.set(
    rabbit ? 0.63 : breed === 1 ? 0.73 : 0.66,
    dog ? 0.74 : 0.71,
    0.72,
  );
  head.position.y = 1.76;
  const skull = geometry("skull" + breed, () => {
    const geo = new RoundedBoxGeometry(1.83, 1.45, 1.42, 6, 0.63),
      v = geo.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i),
        y = v.getY(i),
        z = v.getZ(i);
      const jaw = Math.max(0, -y - 0.1);
      v.setXYZ(
        i,
        x * (1 - jaw * (dog ? 0.35 : rabbit ? 0.28 : 0.21)),
        y,
        z + Math.max(0, z) * jaw * (dog ? 0.12 : 0.05),
      );
    }
    return geo;
  });
  mesh(head, skull, pelt(fur), 0, 0.08, 0);
  oval(body, pelt(fur), 0, 1.315, 0.005, 0.281, 0.264, 0.259);

  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.593, 0.74, 0);
    ear.rotation.z = -s * 0.32;
    ears.push(ear);
    if (rabbit) {
      oval(ear, fur, 0, 0.24, 0, 0.187, 0.529, 0.144);
      oval(ear, 0xee8d9d, 0, 0.308, 0.085, 0.104, 0.364, 0.074);
    } else if (breed === 3) {
      ear.position.set(s * 0.786, 0.448, -0.084);
      oval(ear, 0x32283c, s * 0.21, -0.255, 0.02, 0.217, 0.437, 0.252);
      oval(head, ink, s * 0.542, 0.288, 0.573, 0.238, 0.243, 0.095);
      oval(head, ink, s * 0.844, -0.21, -0.092, 0.078, 0.147, 0.206);
    } else if (breed === 1) {
      oval(ear, fur, 0, 0.03, 0, 0.277, 0.261, 0.191);
      oval(ear, 0xe598ab, 0, 0.058, 0.139, 0.152, 0.144, 0.069);
      oval(head, fur, s * 0.53, -0.21, 0.257, 0.398, 0.341, 0.315);
    } else {
      if (dog) ear.scale.set(0.84, breed === 6 ? 1.42 : 1.13, 1.08);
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
      mesh(
        ear,
        earShape,
        breed === 4 || breed === 6 ? 0x422c3a : fur,
        0,
        0,
        -0.077,
      );
      mesh(ear, earShape, 0xff8493, 0, 0.047, 0.125).scale.set(
        0.616,
        0.643,
        0.387,
      );
    }
    if (breed === 4 || breed === 5) {
      const mask = breed === 4 ? 0x67454a : white;
      oval(
        head,
        mask,
        s * 0.294,
        0.077,
        0.633,
        0.374,
        0.331,
        0.101,
      ).rotation.z = s * 0.48;
      oval(head, mask, s * 0.136, -0.109, 0.682, 0.238, 0.19, 0.076);
    }
    if (dog) {
      oval(
        head,
        white,
        s * 0.373,
        -0.201,
        0.578,
        0.356,
        0.211,
        0.119,
      ).rotation.z = s * 0.25;
      if (!glasses && breed !== 3)
        brows.push(
          oval(head, white, s * 0.361, 0.386, 0.664, 0.111, 0.065, 0.044),
        );
    }
    oval(
      head,
      breed === 4 ? 0x896166 : white,
      s * 0.165,
      -0.188,
      dog ? 0.728 : 0.66,
      dog ? 0.251 : 0.28,
      0.214,
      dog ? 0.168 : 0.093,
    );
    cheeks.push(
      oval(head, 0xff7566, s * 0.58, -0.135, 0.605, 0.137, 0.067, 0.048),
    );

    const eye = group(
      head,
      s * 0.36,
      0.127,
      breed === 4 || breed === 5 ? 0.741 : 0.707,
    );
    eyes.push(eye);
    {
      oval(eye, ink, 0, 0, 0, 0.111, 0.166, 0.057);
      oval(eye, 0x6a4383, 0, -0.079, 0.041, 0.067, 0.053, 0.014);
      oval(eye, white, -0.026, 0.061, 0.052, 0.041);
      oval(eye, white, 0.038, -0.049, 0.057, 0.015);
    }
    if (!glasses && !dog)
      brows.push(
        oval(head, dark, s * 0.365, 0.399, 0.657, 0.098, 0.032, 0.029),
      );
    if (!dog && !rabbit)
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

    const leg = group(body, s * 0.235, 0.48, 0);
    legs.push(leg);
    const arm = group(body, s * 0.442, 1.129, 0);
    arms.push(arm);
    arm.scale.set(0.98, 1.21, 0.98);
    leg.scale.set(0.93, 1, 0.97);
    if (formal) attach(arm, "sleeve", sleeve);
    else {
      armwear(arm, shirt);
      if (isTee(shirt)) oval(arm, pelt(fur), 0, -0.309, 0, 0.148, 0.194, 0.15);
    }
    tailoredLeg(leg, formal ? 5 : pants, formal ? 5 : shoes, s);
    oval(arm, pelt(fur), 0, -0.52, 0, 0.142, 0.144, 0.139);
    for (let j = -1; j <= 1; j++)
      oval(
        arm,
        pelt(fur),
        j * 0.066,
        -0.599 + 0.017 * Math.abs(j),
        0.042,
        0.059,
        0.082,
        0.084,
      );
    oval(arm, fur, -s * 0.098, -0.515, 0.087, 0.07, 0.07, 0.068);
  }
  const useProp = studioProps.rig(arms[1], byId[gear[10]]?.v);
  const exitStyle = byId[gear[11]]?.v;
  const particles = exitStyle ? studioProps.burst(root, exitStyle) : null;
  if (particles) particles.visible = false;
  if (glasses) shades(head, glasses);
  if (gear[5]) cap(head, byId[gear[5]].v);
  const snout = group(head, 0, 0, dog ? 0.137 : 0);
  oval(
    snout,
    rabbit ? 0xd77789 : ink,
    0,
    -0.115,
    0.764,
    dog ? 0.132 : 0.085,
    dog ? 0.085 : 0.057,
    dog ? 0.081 : 0.042,
  );
  const tongue =
    dog && oval(snout, 0xff6680, 0, -0.349, 0.768, 0.082, 0.113, 0.053);
  oval(
    snout,
    0xffabb8,
    -0.012,
    -0.093,
    dog ? 0.838 : 0.795,
    0.039,
    0.015,
    0.011,
  );
  const mouth = oval(snout, ink, 0, -0.271, 0.751, 0.12, 0.099, 0.034);
  const lip = oval(snout, pink, 0, -0.313, 0.777, 0.076, 0.044, 0.014);
  {
    for (const s of [-1, 1])
      stroke(
        snout,
        ink,
        [
          [0, -0.148, 0.774],
          [s * 0.097, -0.219, 0.781],
          [s * 0.191, -0.193, 0.762],
        ],
        0.018,
      );
  }

  let gaze = 0,
    lookAt = 0,
    joy = 0,
    doubt = 0,
    alarm = 0,
    thinking = 0,
    scanning = 0,
    speech = 0,
    emphasis = 0,
    bank = 0,
    seat = 0;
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
    effect(age) {
      scatter(particles, exitStyle, age);
    },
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
      activeEmote = 0,
      sitting = false,
      speed = 0,
      clock = t,
      act = {},
    ) {
      const action = activeEmote ?? 0;

      const ease = 1 - Math.exp(-14 * dt);
      const pace = run ? Math.min(1, 0.2 + speed * 0.14) : 0;
      motion += (pace - motion) * ease;
      seat += (Number(sitting) - seat) * ease;
      bank += ((act.turn || 0) * motion - bank) * ease;
      thinking += (Number(act.icon === "🤔") - thinking) * ease;
      scanning += (Number(act.icon === "👀") - scanning) * ease;
      const glance =
        (act.look ?? 0.14 * sin(1.37 * t + phase)) * (1 - scanning) +
        scanning * 0.54 * Math.tanh(3 * sin(5 * t + phase));
      gaze += (glance - gaze) * (1 - Math.exp(-25 * dt));
      lookAt += (glance - lookAt) * (1 - Math.exp(-7 * dt));
      const cue = act.icon;
      joy +=
        (Number(
          act.win ||
            cue === "😂" ||
            (dance && [1, 2, 3, 16, 18].includes(action)),
        ) -
          joy) *
        ease;
      doubt +=
        (Number(
          act.question ||
            cue === "🤨" ||
            cue === "🤔" ||
            (dance && action === 15),
        ) -
          doubt) *
        ease;
      alarm += (Number(act.shock || cue === "😱") - alarm) * ease;
      speech += ((act.talk || 0) - speech) * (1 - Math.exp(-23 * dt));
      emphasis +=
        (Math.max(act.floor ? 0.48 : 0, speech) - emphasis) *
        (1 - Math.exp(-8 * dt));
      const nod = sin(6 * t + phase) * emphasis,
        fidget =
          seat *
          Math.pow(Math.max(0, cos(0.73 * t + phase)), 9) *
          (1 - emphasis);
      const open = Math.min(
        1.42,
        0.64 + speech * 0.92 + alarm * 0.61 + joy * 0.32 - doubt * 0.48,
      );
      mouth.scale.y = 0.099 * open;
      mouth.scale.x = 0.12 + 0.025 * joy - 0.043 * alarm;
      mouth.position.y = -0.21 - 0.061 * open;
      lip.position.y = -0.21 - 0.103 * open;
      lip.scale.y = 0.044 * open;
      lip.scale.x = 0.076 - 0.025 * alarm;
      if (tongue) {
        tongue.position.y = -0.25 - 0.099 * open;
        tongue.scale.y = 0.113 * open;
      }

      danceMix += (Number(dance) - danceMix) * ease;
      tumble += (Number(fall) - tumble) * ease;
      if (previousY > 0.06 && y <= 0.06) impact = 1;
      previousY = y;
      impact *= Math.exp(-9 * dt);
      airborne += (Number(y > 0.06) - airborne) * ease;
      stride += dt * Math.min(17, 2.38 * speed + 1.6) * (1 - airborne * 0.8);
      const walk = Math.sin(stride) * motion * (1 - airborne);
      const breathe = Math.sin(t * 3.4 + phase);
      const beat = Math.sin(clock * (8 + (action % 4) * 1.3)),
        hop = danceMix * Math.abs(beat) * (action === 1 ? 0.37 : 0.11);
      const stretch =
        0.046 * airborne - 0.169 * impact + 0.014 * breathe - 0.064 * hit;
      body.scale.set(1 - stretch * 0.46, 1 + stretch, 1 - stretch * 0.46);
      body.position.y = 0.003 + 0.083 * Math.abs(walk) + hop + 0.47 * tumble;
      body.rotation.x =
        0.175 * motion - 0.23 * airborne - 0.42 * hit + 0.245 * push;
      body.rotation.z = 1.53 * tumble + 0.065 * walk + beat * danceMix * 0.135;
      body.position.y += 0.377 - 0.067 * seat + 0.035 * nod;
      body.rotation.x +=
        0.103 * emphasis -
        0.105 * alarm +
        0.064 * fidget -
        0.035 * airborne * (act.vertical || 0);
      body.rotation.z += 0.14 * bank + 0.055 * fidget;

      if (dance && action === 2) spin = clock * pi * 2;
      else spin += Math.atan2(-Math.sin(spin), Math.cos(spin)) * ease;
      body.rotation.y = spin + 0.126 * walk + 0.2 * lookAt * seat;
      head.rotation.z = 0.041 * breathe - 0.08 * walk + beat * danceMix * 0.137;
      head.rotation.x =
        -0.096 * motion + 0.069 * danceMix * beat + 0.073 * impact;
      head.rotation.y = lookAt + 0.09 * bank;
      head.rotation.z +=
        0.155 * doubt - 0.28 * thinking - 0.09 * fidget + 0.107 * bank;
      head.rotation.x +=
        0.14 * thinking +
        0.08 * nod +
        seat *
          0.065 *
          sin(6 * t + phase) *
          Math.pow(Math.max(0, cos(0.94 * t + phase)), 8) *
          (1 - emphasis) -
        0.085 * alarm +
        0.11 * fidget -
        0.043 * joy * sin(t * 12);

      if (action === 15) {
        head.rotation.y += danceMix * 0.55 * sin(clock * 9);
        head.rotation.z += 0.16 * danceMix;
      }
      if (action === 17)
        body.rotation.x += 0.66 * danceMix * (1 - cos(clock * 3)) * 0.5;
      if (action === 18) {
        body.rotation.y += 0.86 * danceMix;
        body.position.x = 0.31 * sin(clock * 3) * danceMix;
      } else body.position.x = 0;
      tail.rotation.z = 0.155 * Math.sin(t * 4 + phase) - 0.057;
      tail.rotation.y =
        (0.142 + 0.25 * joy + 0.105 * motion) *
        sin(t * 3 + phase + stride * 0.33);

      shade.position.y = (0.08 - y) / root.scale.y;
      shade.scale.x = 1.77 - 0.54 * airborne + 0.17 * impact;
      shade.visible = !fall;
      const blink =
        1 -
        0.92 *
          Math.pow(
            Math.max(0, Math.cos(t * (1.46 + 0.2 * sin(phase)) + phase)),
            185,
          );
      for (let i = 0; i < 2; i++) {
        const s = i === 0 ? -1 : 1,
          arm = arms[i],
          leg = legs[i];
        ears[i].rotation.z =
          -s * (0.32 + 0.045 * breathe + 0.257 * impact + 0.09 * walk);
        ears[i].rotation.z +=
          s * (0.19 * alarm - 0.09 * joy - 0.11 * motion) +
          0.095 * nod +
          0.12 * bank +
          0.21 * fidget * sin(t * 14 + s);
        const eye = eyes[i];
        eye.position.x = 0.36 * s + 0.046 * gaze;
        eye.position.y = 0.127 + 0.025 * thinking + 0.019 * alarm + 0.012 * joy;
        eye.rotation.z = s * (0.17 * joy - 0.21 * doubt);
        eye.scale.y =
          blink *
          (1 +
            0.12 * scanning +
            0.18 * alarm -
            0.44 * joy -
            (i ? 0.07 : 0.36) * doubt);
        cheeks[i].scale.y = 0.067 + 0.035 * joy;
        if (brows[i]) {
          brows[i].position.y =
            (dog ? 0.386 : 0.399) +
            0.064 * alarm +
            0.06 * s * doubt +
            0.019 * nod +
            0.022 * joy;
          brows[i].rotation.z =
            s * (-0.17 - 0.22 * alarm + 0.31 * doubt) + 0.24 * doubt;
        }
        leg.rotation.x = s * (walk * 0.94 + airborne * 0.67) - 0.19 * airborne;
        leg.position.y = 0.48 + 0.126 * Math.max(0, s * walk);
        leg.rotation.z =
          s * (0.092 + 0.21 * airborne + 0.084 * danceMix * beat);
        arm.rotation.x = -s * walk * 0.87 - 1.42 * push;
        let pose = 1.72 + beat * s * 0.87;
        if (action === 3) pose = i ? 2.54 + 0.33 * beat : 0.67;
        if (action === 4) pose = i ? 0.34 : 2.33 + 0.47 * Math.sin(16 * t);
        leg.rotation.x +=
          (-1.42 - leg.rotation.x + 0.105 * sin(4 * t + phase + s) * fidget) *
          seat;
        arm.rotation.x -=
          seat *
          (1 - danceMix) *
          (0.69 +
            (i ? 0.63 : 0.28) * emphasis +
            0.18 * s * nod +
            (i ? 0.19 : 0.54) * fidget +
            0.31 * alarm +
            (i ? 0.34 : 0) * doubt +
            (!i ? 0.67 : 0) * thinking);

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
        if (action === 15) pose = 0.56 + s * 0.19;
        if (action === 16) pose = 1.53 + s * beat * 1.04;
        if (action === 17) pose = 0.58;
        if (action === 18) {
          pose = 1.1 + s * 0.4 * beat;
          leg.rotation.x += s * 0.62 * beat * danceMix;
        }
        arm.rotation.z =
          s *
          ((0.312 +
            0.084 * breathe +
            0.21 * seat +
            0.29 * fidget * (i ? 1 : 0) +
            0.28 * emphasis * (1 + s * nod) +
            0.22 * alarm) *
            (1 - danceMix) +
            pose * danceMix +
            1.44 * airborne +
            hit * 0.92);
        fitPose(arm, leg, s);
        leg.scale.y = 1 - 0.17 * seat;
      }
      useProp(arms[1], act.drawn, act.inspect || 0, act.fire ?? -1, act.event);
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
  felt = finishSurface(0x392340, true),
  oak = finishSurface(0x612d34, false);
function finishSurface(color, cloth) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#dedede";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    ctx.fillStyle = y % 2 ? "#00000012" : "#ffffff34";
    for (let x = 0; x < 256; x += cloth ? 3 : 16) {
      const grain = cloth
        ? Math.random()
        : Math.sin(x * 0.025 + y * 0.013) * 4 + Math.sin(y * 0.071);
      ctx.fillRect(x, y + grain, cloth ? 2 : 17, 1);
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(cloth ? 5 : 2, cloth ? 5 : 3);
  return new T.MeshStandardMaterial({
    color,
    map,
    roughness: cloth ? 0.92 : 0.34,
    bumpMap: map,
    bumpScale: 0.006,
  });
}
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
    for (const s of [-1, 1]) {
      box(alcove, brass, s * 2.22, 7.99, 0.53, 0.73, 0.11, 0.44, 0.03);
      box(alcove, brass, s * 2.22, 1.14, 0.53, 0.79, 0.14, 0.44, 0.04);
      box(alcove, brass, s * 1.52, 7.87, 0.47, 0.055, 1.13, 0.05).rotation.z =
        s * 0.78;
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
  for (let i = 0; i < 12; i++) {
    const pivot = group(table);
    pivot.rotation.y = (i * pi) / 6;
    for (let s of [-1, 1])
      box(pivot, brass, s * 0.14, 1.717, 2.88, 0.018, 0.012, 0.39).rotation.y =
        -s * 0.77;
    box(pivot, brass, 0, 1.721, 2.76, 0.097, 0.012, 0.097).rotation.y = pi / 4;
  }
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
  for (const s of [-1, 1]) {
    box(g, oak, s * 0.98, 1.38, 0.13, 0.2, 0.17, 1.15, 0.079);
    box(g, brass, s * 0.98, 1.38, 0.67, 0.213, 0.181, 0.105, 0.04);
  }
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

const bubble = new T.Mesh(
  new T.SphereGeometry(1.94, 28, 16),
  new T.MeshPhongMaterial({
    color: 0x91ddff,
    transparent: true,
    opacity: 0.27,
    depthWrite: false,
    shininess: 95,
  }),
);
function defeat(c, v, t) {
  const u = T.MathUtils.smoothstep(t, 0.18, 2.1);
  if (v === 0) c.body.rotation.x += u * 0.75;
  if (v === 1) {
    c.root.position.y += u * u * 5 - 0.3 * sin(u * pi);
    c.body.rotation.x -= u * 2 * pi;
  }
  if (v === 2) {
    c.root.rotation.y += u * pi * 6;
    c.root.position.y += 1.4 * u;
    c.body.rotation.z += 0.48 * sin(u * pi);
  }
  if (v === 3) {
    c.root.add(bubble);
    bubble.position.y = 1.68;
    bubble.visible = true;
    bubble.scale.setScalar(Math.min(1, u * 7));
    c.root.position.y += 2.6 * u;
    c.root.position.x += 0.55 * sin(t * 4) * u;
  }
  c.root.scale.multiplyScalar(
    1 - 0.999 * T.MathUtils.smoothstep(t, 1.74, 2.34),
  );
}
let demo,
  played,
  spinSpeed = 0,
  magnify = 1,
  manualUntil = 0;
const touches = new Map();
function spacing() {
  const [a, b] = [...touches.values()];
  return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
}
canvas.addEventListener(
  "wheel",
  (e) => {
    if (!document.querySelector("#overlay.editor:not([hidden])")) return;
    e.preventDefault();
    magnify = T.MathUtils.clamp(magnify + e.deltaY * 0.0007, 0.65, 1.16);
  },
  { passive: false },
);
export function preview(look, gear = {}, slot) {
  demo = byId[gear[slot]];
  if (slot == null) {
    magnify = 1;
    turn = -0.18;
    spinSpeed = 0;
  }
  played = performance.now() / 1000;

  if (hero) stage.remove(hero.root);
  hero = cat(stage, look, gear);
  hero.root.scale.setScalar(1.1);
}
canvas.onpointerdown = (e) => {
  if (room && !document.querySelector("#overlay.editor:not([hidden])")) return;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  spinSpeed = 0;
  drag = true;
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  const old = touches.get(e.pointerId);
  if (!old) return;
  const before = spacing(),
    dx = e.clientX - old.x;
  touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (before)
    magnify = T.MathUtils.clamp(
      magnify + (before - spacing()) * 0.003,
      0.65,
      1.16,
    );
  else {
    turn += dx * 0.012;
    spinSpeed = T.MathUtils.clamp(dx * 0.45, -5, 5);
  }
  manualUntil = performance.now() + 2400;
};
canvas.onlostpointercapture = (e) => {
  touches.delete(e.pointerId);
  drag = touches.size > 0;
};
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
  for (const [key, v] of Object.entries(next?.models || {}))
    byId[key] ??= { v };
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
  if (room.phase === "last") return { focus: room.removed };
  if (room.phase === "verdict")
    return {
      focus: room.performer && ms < 1900 ? room.performer : room.removed,
    };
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
  if (room?.phase !== "vote" || document.querySelector(".ballot") || !onPick)
    return;
  const b = canvas.getBoundingClientRect();
  ray.setFromCamera(
    {
      x: (2 * (e.clientX - b.left)) / b.width - 1,
      y: 1 - (2 * (e.clientY - b.top)) / b.height,
    },
    camera,
  );
  const hit = ray.intersectObjects(
    [...cast]
      .filter(
        ([id, c]) =>
          id !== me &&
          c.root.visible &&
          !room.players.find((q) => q.id === id)?.out,
      )
      .map(([, c]) => c.root),
    true,
  )[0];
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
// Shared attention is derived only from audible speech and public events.
let lastLine = "",
  lineUntil = 0,
  speaker = null,
  speakerUntil = 0;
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
  bubble.visible = false;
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
      if (edit && !drag) {
        spinSpeed *= Math.exp(-dt * 4.2);
        turn += dt * (spinSpeed + (ms > manualUntil ? 0.235 : 0));
      }
      if (edit) {
        rim.intensity = 2.65;
        fill.intensity = 1.14;
      }
      hero.root.rotation.y = turn + (!edit ? 0.07 * sin(t) : 0);
      const age = (ms / 1000 - played) % 3.1,
        show = demo?.slot === 7 || demo?.slot === 8;
      hero.root.position.set(0, 0, 0);
      const fitting = edit
        ? T.MathUtils.smoothstep(ms / 1000 - played, 0, 0.24)
        : 1;
      hero.root.scale.setScalar(1.06 + 0.04 * fitting);
      hero.animate(
        t,
        false,
        show && age < 2.6,
        false,
        dt,
        0,
        0,
        0,
        demo?.v || 0,
        false,
        0,
        age,
        { drawn: edit, inspect: demo?.slot === 10 ? age * 2.03 : 0 },
      );
      hero.effect(demo?.slot === 11 ? age : -1);
      if (demo?.slot === 9 && age < 2.48) defeat(hero, demo.v, age);
    }
    const tight = a < 1.09;
    const dist =
      (tight ? Math.max(15.1, 5.4 / a) : 9.18) *
      (edit ? magnify : 1) *
      (demo?.slot === 10 ? 1.12 : 1);
    // Portrait framing can put the eye behind the near wall of the salon.
    // Only the podium and the far side of the room belong in this shot.
    camera.near = Math.max(0.05, dist - 6);
    const offset = tight ? 0 : -dist * 0.131 * a;
    const height = tight
      ? edit
        ? 1.52 - dist * 0.133
        : 1.55 - dist * 0.085
      : 1.61;
    eye.set(offset, height + 0.99, dist);
    aim.set(offset, height, 0);
  } else {
    const fast = 1 - Math.exp(-4.25 * dt);
    // Across the table, a cut is easier to read than a rapid orbit.
    if (
      focus &&
      (room.phase === "intro" ||
        (verdict && room.performer && cos(focus.angle - yaw) < 0.5) ||
        (room.phase === "hint" &&
          (localStorage.comfort === "on" || cos(focus.angle - yaw) < 0.35)) ||
        (info.plan && previousSuspect && previousSuspect !== info.focus))
    )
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
      (verdict && room.performer && t0 < 1.9 ? 5.95 : 4.55) / a,
    );
    // On narrow screens the close-up camera can cross the opposite seat.
    camera.near = Math.max(0.05, (closeDist - 6) * zoom);
    const follow = eyeAt(
      yaw,
      radius - closeDist,
      2.96 + 0.09 * Math.sin(t * 0.89),
    );
    const mid = eyeAt(yaw, radius, bad ? 3.4 : 2.52);
    if (verdict && room.performer && t0 < 1.9) {
      mid.x += cos(yaw) * 0.34;
      mid.z -= sin(yaw) * 0.34;
    }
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
  const line = room?.chat?.at(-1),
    lineKey = line && room.chat.length + "|" + line.join("|");
  if (lineKey !== lastLine) {
    lastLine = lineKey;
    lineUntil = t + 1.6;
  }
  let loudest = 0.12;
  for (const p of room?.players || []) {
    const c = cast.get(p.id);
    c.level = p.voice && p.speaking ? voiceLevel(p.id) : 0;
    if (c.level > loudest) {
      loudest = c.level;
      speaker = p.id;
      speakerUntil = t + 0.48;
    }
  }
  const chatting =
    room?.phase === "discuss" && t < lineUntil ? line?.[2] : null;
  const lead =
    room?.phase === "hint"
      ? room.turn
      : room?.phase === "discuss"
        ? t < speakerUntil
          ? speaker
          : chatting
        : draw?.to || info.focus;
  const partner = cast.get(lead);
  for (const p of room?.players || []) {
    const c = cast.get(p.id),
      tag = c.tag;
    const voting = room.phase === "vote";
    const high = p.id === info.focus,
      removed = room.removed === p.id && room.phase === "verdict";
    const spy = (final && room.impostor === p.id) || (removed && room.caught);
    const win = final && (room.winner === "Impostor") === spy;
    const gesture = win || removed || spy;
    const em = win ? (byId[p.gear[8]]?.v ?? 1) : spy ? 11 : removed ? 4 : 0;
    c.root.visible = !menu && (!p.out || removed || win || spy);
    if (!c.root.visible) {
      tag.hidden = true;
      continue;
    }
    c.root.position.copy(eyeAt(c.angle, radius, 0.49));
    const delta =
      partner && partner !== c
        ? Math.atan2(
            sin(c.angle) - sin(partner.angle),
            cos(c.angle) - cos(partner.angle),
          ) - c.angle
        : 0;
    const floor = p.id === lead && ["discuss", "hint"].includes(room.phase);
    c.animate(t, false, gesture, false, dt, 0, 0, 0, em, !(spy && bad), 0, t0, {
      look: partner
        ? T.MathUtils.clamp(Math.atan2(sin(delta), cos(delta)), -0.62, 0.62)
        : undefined,
      talk: Math.max(
        c.level,
        chatting === p.id ? 0.38 + 0.31 * sin(t * 23) : 0,
      ),
      floor,
      drawn: verdict && room.performer === p.id,
      inspect:
        verdict && room.performer === p.id ? Math.min(1, t0 / 1.3) * 2 * pi : 0,
      fire: t0 - 1.6,
      event: room.seq,
      win,
      icon:
        room.since + elapsed() - p.reaction?.at < 2150 ? p.reaction.icon : null,
      question: (voting && !p.voted) || (!win && final),
      shock: removed || draw?.to === p.id || (room.phase === "reveal" && high),
    });
    c.root.scale.setScalar(p.out && !spy && !removed && !win ? 0.74 : 1);
    c.root.position.y =
      (win && !spy && em === 1
        ? 0.495 + 0.29 * Math.max(0, Math.sin(t0 * 5 + c.angle))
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
    if (room.phase === "last" && room.removed === p.id) {
      c.head.rotation.z += 0.09 * sin(3 * t0);
      c.body.rotation.x += 0.12 * sin(2 * t0);
    }
    if (room.phase === "reveal" && high) {
      c.head.rotation.y += 0.21 * sin(t0 * 4);
      if (localStorage.comfort !== "on")
        c.body.rotation.z += 0.028 * sin(35 * t0);
      c.ears.forEach((ear, i) => (ear.rotation.z += (i ? 1 : -1) * 0.19));
    }
    if (removed && !room.lastWords && !room.performer && t0 < 0.45)
      c.root.scale.multiplyScalar(
        0.001 + 0.999 * T.MathUtils.smoothstep(t0, 0, 0.45),
      );
    c.effect(removed ? t0 - (room.performer ? 2.1 : 0.7) : -1);
    if (removed && t0 > (room.performer ? 3.2 : 1.55))
      defeat(c, byId[p.gear[9]]?.v || 0, t0 - (room.performer ? 3.2 : 1.55));

    if (removed && !spy) {
      c.head.rotation.y += 0.34 * sin(t0 * 7);
      c.head.rotation.x += 0.22;
      c.ears.forEach((ear, i) => (ear.rotation.z += (i ? 1 : -1) * 0.42));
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
      (room.phase === "discuss" &&
      room.since + elapsed() - p.reaction?.at < 2350
        ? p.reaction.icon + " "
        : "") +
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
    tag.classList.toggle(
      "listeningFocus",
      room.phase === "discuss" && lead === p.id,
    );
    tag.classList.toggle(
      "reacting",
      room.phase === "discuss" &&
        room.since + elapsed() - p.reaction?.at < 2350,
    );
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
