import * as T from "three";
import { cue } from "./audio.js";
const steel = new T.MeshStandardMaterial({
  color: 0x40415a,
  metalness: 0.37,
  roughness: 0.27,
});
const gilt = new T.MeshStandardMaterial({
  color: 0xffbd53,
  metalness: 0.49,
  roughness: 0.25,
});
const enamel = 0x9c2743,
  walnut = 0x673428,
  ivory = 0xffedc4;
export function workshop({ group, oval, drum, box, band, geometry, mesh }) {
  function prop(parent, v) {
    const root = group(parent),
      finish = v === 3 ? gilt : steel;
    const tube = (c, y, z, r, h, flare = 1, x = 0) => {
      const o = drum(root, c, x, y, z, r, h, flare, 24);
      o.rotation.x = Math.PI / 2;
      return o;
    };
    if (v <= 4) {
      const length = v === 4 ? 0.94 : v === 2 ? 0.66 : 0.51;
      box(root, walnut, 0, 0, 0, 0.149, 0.38, 0.174, 0.042).rotation.x = 0.26;
      box(root, finish, 0, 0.188, 0.09, 0.19, 0.207, 0.421, 0.047);
      for (const x of [-0.079, 0.079]) {
        oval(root, gilt, x, -0.093, -0.036, 0.014, 0.028, 0.028);
        for (let i = 0; i < 4; i++)
          box(
            root,
            finish,
            x,
            0.195,
            -0.078 + 0.032 * i,
            0.046,
            0.092,
            0.012,
            0.005,
          ).rotation.x = -0.19;
      }
      band(root, gilt, 0, 0.032, 0.15, 0.086, 0.016).rotation.y = Math.PI / 2;
      if (v === 2) {
        tube(gilt, 0.186, 0.166, 0.149, 0.234);
        for (let j = 0; j < 6; j++)
          tube(
            steel,
            0.186 + 0.118 * Math.sin((j * Math.PI) / 3),
            0.17,
            0.034,
            0.17,
            1,
            0.118 * Math.cos((j * Math.PI) / 3),
          );
      }
      if (v === 4) {
        oval(root, walnut, 0, 0.104, -0.25, 0.134, 0.18, 0.27);
        oval(root, 0x68dccc, 0, 0.347, 0.12, 0.064, 0.097, 0.074);
        tube(walnut, 0.095, 0.46, 0.085, 0.38);
      }
      for (const x of v === 4 ? [-0.1, 0.1] : [0]) {
        tube(finish, 0.199, length / 2 + 0.102, 0.089, length, 1, x);
        for (const z of [0.32, length + 0.064])
          tube(gilt, 0.199, z, 0.101, 0.054, 1, x);
        tube(0x261a27, 0.199, length + 0.107, 0.061, 0.013, 1, x);
      }
      box(root, gilt, 0, 0.3, length + 0.05, 0.028, 0.05, 0.058, 0.01);
    } else if (v === 5) {
      tube(steel, 0, 0, 0.064, 0.49);
      for (let i = 0; i < 7; i++)
        tube(enamel, 0, -0.196 + i * 0.056, 0.071, 0.023);
      tube(gilt, 0, 0.238, 0.16, 0.042);
      const blade = geometry("sabre", () => {
        const shape = new T.Shape();
        shape.moveTo(0.24, -0.05);
        shape.quadraticCurveTo(1, -0.04, 1.58, 0.22);
        shape.lineTo(1.42, 0.235);
        shape.quadraticCurveTo(0.8, 0.054, 0.24, 0.055);
        return new T.ExtrudeGeometry(shape, {
          depth: 0.027,
          bevelThickness: 0.006,
          bevelSize: 0.008,
          bevelSegments: 2,
        });
      });
      mesh(root, blade, 0xbadbe4, 0.015, 0, 0).rotation.y = -Math.PI / 2;
    } else if (v === 6) {
      tube(gilt, 0, 0, 0.108, 0.34);
      for (let i = 0; i < 6; i++)
        tube(
          [enamel, ivory, 0x207476][i % 3],
          0,
          0.22 + i * 0.119,
          0.112 + i * 0.022,
          0.121,
          1.17,
        );
      tube(gilt, 0, 0.898, 0.26, 0.07);
      tube(steel, 0, 0.936, 0.199, 0.015);
    } else if (v === 7) {
      tube(walnut, 0, 0.218, 0.065, 0.89);
      tube(gilt, 0, 0.19, 0.08, 0.063);
      for (let j = -2; j <= 2; j++)
        drum(
          root,
          j === 0 ? ivory : enamel,
          0,
          0.16 * j,
          0.63,
          j % 2 ? 0.226 : 0.245,
          0.164,
        );
      for (let s of [-1, 1])
        oval(root, 0xffab97, 0, 0.39 * s, 0.63, 0.242, 0.067, 0.242);
    } else {
      oval(root, 0x72aab2, 0, 0, 0.36, 0.13, 0.215, 0.49);
      oval(root, ivory, 0, -0.089, 0.41, 0.122, 0.138, 0.37);
      for (const s of [-1, 1]) {
        oval(
          root,
          0x386074,
          0,
          s * 0.088,
          -0.078,
          0.06,
          0.133,
          0.216,
        ).rotation.x = s * 0.65;
        oval(root, ivory, s * 0.09, 0.03, 0.644, 0.045, 0.067, 0.067);
        oval(root, steel, s * 0.12, 0.028, 0.659, 0.024, 0.038, 0.038);
      }
    }
    return root;
  }
  function rig(parent, v) {
    if (!v) return () => {};
    const handle = group(parent, 0, -0.55, 0.064);
    const item = prop(handle, v);
    item.scale.setScalar(0.85);
    const flash = group(
      handle,
      0,
      v <= 4 ? 0.2 : 0,
      v === 5 ? 1.27 : v === 4 ? 0.94 : 0.74,
    );
    for (let i = 0; i < 9; i++) {
      const bit = box(
        flash,
        [gilt, enamel, ivory, 0x4ab6bc][i % 4],
        0,
        0,
        0,
        0.045,
        0.08,
        0.025,
      );
      bit.rotation.set(i, i * 0.8, i * 0.3);
    }
    let previous;
    return (arm, on, inspect, age, key) => {
      handle.visible = !!on;
      if (!on) return;
      const hit = age >= 0 && age < 0.55;
      if (hit && key !== previous) {
        cue("prop" + v);
        previous = key;
      }
      const kick = hit ? Math.sin(age * 12) * Math.exp(-age * 6) : 0;
      const swing = hit ? Math.sin((Math.PI * age) / 0.55) : 0;
      const hefty = v === 4 || v === 7;
      arm.rotation.x =
        -1.38 - 0.12 * Math.sin(inspect) - kick * (hefty ? 0.72 : 0.46);
      arm.rotation.z = (hefty ? 0.52 : 0.33) + (v === 5 ? 0.56 : 0) * swing;
      item.rotation.y = v === 8 && hit ? 0.46 * Math.sin(age * 31) * swing : 0;
      item.rotation.x = v === 7 ? -0.87 * swing : 0;
      item.scale.z = 0.85 - (v === 6 ? 0.15 : 0) * kick;
      handle.rotation.set(
        1.38 - (v >= 5 ? 0.31 : 0) - kick * (v >= 5 ? 1.15 : 0.3),
        0.12 + 0.32 * Math.sin(inspect) + (v === 5 ? 0.9 : 0) * swing,
        -0.28 + inspect + (v === 2 ? 0.8 : 0) * kick,
      );
      flash.visible = hit;
      if (hit)
        flash.children.forEach((bit, i) => {
          bit.position.set(
            Math.sin(7 * i) * age,
            Math.cos(7 * i) * age - age * age,
            0.1 + i * 0.36 * age,
          );
          bit.scale.setScalar(1 - age / 0.55);
        });
    };
  }
  function burst(parent, style) {
    const node = group(parent);
    for (let i = 0; i < 24; i++) {
      const c = [0xffc15e, 0xffffda, 0xe47582, 0x69c5bc][i % 4];
      if (style === 2 || style === 4)
        oval(
          node,
          style === 2 ? 0xa9a3ad : 0xc2eceb,
          0,
          0,
          0,
          0.14,
          0.18,
          0.135,
        );
      else if (style === 5)
        mesh(
          node,
          geometry("exitStar", () => {
            const shape = new T.Shape();
            for (let j = 0; j < 10; j++) {
              const a = (j * Math.PI) / 5,
                r = j % 2 ? 0.048 : 0.12;
              shape[j ? "lineTo" : "moveTo"](r * Math.sin(a), r * Math.cos(a));
            }
            return new T.ExtrudeGeometry(shape, {
              depth: 0.025,
              bevelEnabled: false,
            });
          }),
          gilt,
          0,
          0,
          0,
        );
      else
        box(
          node,
          c,
          0,
          0,
          0,
          0.087,
          style === 3 ? 0.087 : 0.17,
          style === 3 ? 0.087 : 0.023,
        );
    }
    return node;
  }
  return { prop, rig, burst };
}
export function scatter(node, style, t) {
  if (!node) return;
  node.visible = t >= 0 && t < 1.65;
  if (!node.visible) return;
  node.children.forEach((m, i) => {
    const a = i * 2.4,
      r = (style === 4 ? 0.38 : 1.55) * Math.sqrt(t) * (1 + (i % 4) * 0.11);
    m.position.set(
      Math.cos(a) * r,
      1.3 + ((i % 6) * 0.31 + 1.9) * t - (style === 4 ? 0 : 1.95) * t * t,
      Math.sin(a) * r,
    );
    m.rotation.set(i + t * 3, a, t * 4 + i);
    const k = Math.min(1, (1.65 - t) * 2);
    if (style === 2 || style === 4) m.scale.setScalar((0.1 + 0.13 * t) * k);
    else m.scale.setScalar(k);
  });
}
