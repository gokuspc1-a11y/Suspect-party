// Noir • original procedural tailoring for the Suspect Party cat.
// Modelled in rig units (+Z faces the viewer). No external textures or models.
// Geometry is baked once per joint, then shared by every wearer.
import * as T from "three";
import { mergeGeometries } from "./BufferGeometryUtils.js";

const { PI, sin, cos, pow, abs } = Math;
const material = (roughness, metalness = 0) =>
  new T.MeshStandardMaterial({ roughness, metalness, vertexColors: true });
const wool = material(0.79),
  satin = material(0.45),
  leather = material(0.305),
  trim = material(0.32, 0.54);
const black = 0x1d202c,
  charcoal = 0x333746,
  seam = 0x10121b,
  lapel = 0x393e50,
  pearl = 0xfffaf3,
  brass = 0xe0b675;
const cache = new Map();

// All static pieces on a joint with the same finish share one draw call.
function attach(parent, key, design) {
  if (!cache.has(key)) {
    const bins = new Map();
    function add(finish, color, geo) {
      if (!bins.has(finish)) bins.set(finish, []);
      const g = geo.index ? geo.toNonIndexed() : geo;
      g.deleteAttribute("uv");
      const rgb = new T.Color(color),
        n = g.getAttribute("position").count;
      const pigment = new T.BufferAttribute(new Float32Array(3 * n), 3);
      for (let i = 0; i < n; i++) pigment.setXYZ(i, rgb.r, rgb.g, rgb.b);
      g.setAttribute("color", pigment);
      bins.get(finish).push(g);
    }
    design(add);
    cache.set(
      key,
      [...bins].map(([m, pieces]) => [m, mergeGeometries(pieces)]),
    );
  }
  for (const [m, g] of cache.get(key)) {
    const piece = new T.Mesh(g, m);
    piece.name = "Noir / " + key;
    piece.castShadow = piece.receiveShadow = true;
    parent.add(piece);
  }
}
// Rings run from hem to shoulder. Shared indices give smooth folds, while
// separate pressed edges preserve a sharp roll line even in the overhead camera.
function grid(cols, rows, point, loop = false, reverse = false) {
  const positions = [],
    indices = [],
    width = loop ? cols : cols + 1;
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < width; i++) {
      positions.push(...point(i / cols, j));
      if (j === 0 || i === cols) continue;
      const a = (j - 1) * width + i,
        b = (j - 1) * width + ((i + 1) % width);
      indices.push(a, b, a + width, b, b + width, a + width);
    }
  if (reverse) indices.reverse();
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}
function loft(rows, steps = 24, shape = null) {
  return grid(
    steps,
    rows.length,
    (u, j) => {
      const [y, rx, rz = rx, z = 0] = rows[j],
        a = u * 2 * PI;
      return shape
        ? shape(a, y, rx, rz, z, j)
        : [rx * sin(a), y, z + rz * cos(a)];
    },
    true,
  );
}
function bead(x, y, z, w, h = w, d = w) {
  return new T.SphereGeometry(1, 12, 8).scale(w, h, d).translate(x, y, z);
}
function cord(points, r, segments = 12) {
  return new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
    segments,
    r,
    6,
    false,
  );
}
// Radii are defined at the same levels for vest, jacket and raised details.
const block = [
  [0.37, 0.465, 0.362],
  [0.43, 0.527, 0.414],
  [0.54, 0.522, 0.434],
  [0.64, 0.502, 0.45],
  [0.79, 0.511, 0.458],
  [0.89, 0.519, 0.45],
  [1.04, 0.531, 0.43],
  [1.12, 0.523, 0.416],
  [1.19, 0.483, 0.383],
  [1.24, 0.427, 0.345],
  [1.29, 0.34, 0.286],
  [1.32, 0.236, 0.21],
];
function front(x, y, offset = 0) {
  const i = Math.max(
    1,
    block.findIndex((row) => row[0] >= y),
  );
  const [lo, w, d] = block[i - 1],
    [hi, W, D] = block[i];
  const f = (y - lo) / (hi - lo),
    r = w + (W - w) * f;
  return [
    x,
    y,
    (d + (D - d) * f) * Math.sqrt(Math.max(0.01, 1 - (x / r) ** 2)) + offset,
  ];
}
// Front panels follow the doubly curved torso. Each row gives y, left edge,
// right edge, and optional additional roll. Turn under all four raw edges.
function panel(add, finish, color, rows, depth, roll = 0, side = 1, tilt = 0) {
  const at = (u, j) => {
    const [y, a, b, d = 0] = rows[j];
    return front(
      (a + (b - a) * u) * side,
      y + tilt * (u - 0.5),
      depth + d + roll * sin(PI * u),
    );
  };
  const n = 10;
  add(finish, color, grid(n, rows.length, at, false, side < 0));
  const edge = (u, j) => {
    const p = at(u, j);
    return [p[0], p[1], p[2] - 0.024];
  };
  for (const end of [0, 1]) {
    const j = end * (rows.length - 1);
    add(
      finish,
      color,
      grid(
        n,
        2,
        (u, k) => (k ? at(u, j) : edge(u, j)),
        false,
        !!end !== side < 0,
      ),
    );
    add(
      finish,
      color,
      grid(
        1,
        rows.length,
        (u, j) => (u ? at(end, j) : edge(end, j)),
        false,
        !!end === side < 0,
      ),
    );
  }
}
function yoke(add, color = 0x181a24) {
  // Seated trouser yoke underneath a cutaway waistcoat.
  add(wool, color, bead(0, 0.307, 0, 0.235, 0.05, 0.22));
  add(
    wool,
    color,
    loft([
      [0.274, 0.14, 0.12],
      [0.322, 0.354, 0.267],
      [0.397, 0.45, 0.359],
      [0.49, 0.491, 0.397],
      [0.62, 0.45, 0.38],
    ]),
  );
}
function tailor(add, color) {
  yoke(add, color);
  add(
    wool,
    charcoal,
    loft(
      block.map(([y, w, d], i) => [
        i === 0 ? 0.406 : y,
        i === 0 ? 0.4 : w,
        i === 0 ? 0.33 : d,
      ]),
      40,
      (a, y, w, d, z, j) => [
        w * sin(a),
        y +
          (j < 2
            ? 0.074 * Math.max(0, 1 - abs(sin(a)) * 4) * Math.max(0, cos(a))
            : 0),
        d * cos(a),
      ],
    ),
  );
  // Flared jacket, open at the chest. Double ring at the hem and centre vent.
  const shell = [
    [0.401, 0.41, 0.335, 0.47],
    [0.394, 0.529, 0.438, 0.47],
    [0.411, 0.555, 0.458, 0.45],
    [0.478, 0.551, 0.471, 0.414],
    [0.618, 0.538, 0.48, 0.354],
    [0.75, 0.54, 0.489, 0.351],
    [0.87, 0.556, 0.483, 0.406],
    [1.025, 0.562, 0.462, 0.478],
    [1.113, 0.55, 0.44, 0.535],
    [1.187, 0.505, 0.41, 0.6],
    [1.236, 0.451, 0.375, 0.63],
    [1.275, 0.372, 0.315, 0.68],
    [1.296, 0.284, 0.244, 0.72],
  ];
  const cut = (u, j) => {
    const [y, w, d, opening] = shell[j],
      a = opening + u * (2 * PI - 2 * opening);
    const vent = Math.max(0, 1 - abs(a - PI) * 8) * Math.max(0, 0.54 - y);
    const fold = 0.007 * sin(a * 8 + 0.4) * Math.max(0, 1.05 - y);
    return [
      (w + fold) * sin(a),
      y + vent + 0.037 * Math.max(0, cos(a)) * Math.max(0, 1 - (y - 0.4) * 6),
      (d + fold) * cos(a),
    ];
  };
  add(wool, black, grid(54, shell.length, cut));
  for (const side of [-1, 1]) {
    const line = shell.map((_, j) => cut(side === 1 ? 0 : 1, j));
    add(
      wool,
      seam,
      grid(
        1,
        shell.length,
        (u, j) => {
          const [x, y, z] = line[j];
          return [x - side * u * 0.012, y, z - u * 0.075];
        },
        false,
        side < 0,
      ),
    );
    add(satin, 0x2d303d, cord(line.slice(1, 9), 0.008));
  }
  // Satin-faced lapels with a cut notch, collar seam and slim rolled edge.
  panel(
    add,
    wool,
    0xe2e4ec,
    [
      [0.824, -0.018, 0.018],
      [0.974, -0.125, 0.125],
      [1.105, -0.206, 0.206],
      [1.192, -0.239, 0.239],
      [1.242, -0.222, 0.222],
    ],
    0.014,
    0.006,
  );
  for (const side of [-1, 1]) {
    panel(
      add,
      wool,
      0x45495b,
      [
        [0.789, 0.003, 0.026],
        [0.873, 0.042, 0.084],
        [1.019, 0.151, 0.192],
        [1.169, 0.223, 0.275],
        [1.201, 0.238, 0.286],
      ],
      0.029,
      0.008,
      side,
    );
    panel(
      add,
      satin,
      lapel,
      [
        [0.605, 0.163, 0.176],
        [0.738, 0.168, 0.251],
        [0.863, 0.186, 0.33],
        [1.008, 0.217, 0.408],
        [1.04, 0.225, 0.417],
        [1.082, 0.238, 0.338],
        [1.174, 0.268, 0.321],
        [1.219, 0.281, 0.306],
      ],
      0.065,
      0.017,
      side,
    );
    panel(
      add,
      satin,
      0x424759,
      [
        [1.065, 0.247, 0.302],
        [1.104, 0.246, 0.402],
        [1.174, 0.254, 0.362],
        [1.236, 0.246, 0.307],
      ],
      0.073,
      0.013,
      side,
    );
    panel(
      add,
      wool,
      0xb7bacb,
      [
        [1.003, 0.097, 0.114],
        [1.098, 0.041, 0.19],
        [1.169, 0.015, 0.21],
        [1.211, 0.11, 0.203],
      ],
      0.047,
      0.01,
      side,
    );
    panel(
      add,
      wool,
      0xfefeff,
      [
        [1.017, 0.099, 0.111],
        [1.104, 0.05, 0.187],
        [1.17, 0.029, 0.21],
        [1.209, 0.11, 0.203],
      ],
      0.052,
      0.014,
      side,
    );
    // Slanted hip flap.
    panel(
      add,
      wool,
      seam,
      [
        [0.522, 0.291, 0.447],
        [0.592, 0.268, 0.452],
      ],
      0.068,
      0,
      side,
      -0.029,
    );
    panel(
      add,
      wool,
      0x2e3140,
      [
        [0.536, 0.281, 0.446],
        [0.557, 0.268, 0.454],
        [0.603, 0.272, 0.449],
      ],
      0.081,
      0.006,
      side,
      -0.029,
    );
    for (const y of [0.498, 0.607]) {
      const [x, , z] = front(side * 0.231, y, 0.052);
      add(satin, 0x0d101a, bead(x, y, z, 0.026, 0.027, 0.014));
      add(trim, 0x717481, bead(x, y, z + 0.012, 0.015, 0.015, 0.007));
    }
  }
  // Black silk knot and blade sit proud of the white shirt.
  panel(
    add,
    satin,
    0x0d0e17,
    [
      [0.848, -0.009, 0.009],
      [0.905, -0.071, 0.071],
      [1.042, -0.037, 0.037],
      [1.082, -0.032, 0.032],
    ],
    0.041,
    0.014,
  );
  panel(
    add,
    satin,
    0x171925,
    [
      [1.05, -0.036, 0.036],
      [1.117, -0.076, 0.076],
      [1.15, -0.062, 0.062],
    ],
    0.067,
    0.019,
  );
  for (const y of [0.54, 0.659, 0.777]) {
    const [x, , z] = front(0, y, 0.009);
    add(satin, 0x10111b, bead(x, y, z, 0.032, 0.032, 0.019));
    add(trim, 0x857a66, bead(x, y, z + 0.016, 0.017, 0.017, 0.007));
  }
  // Welt pocket and two folds of an ivory handkerchief.
  panel(
    add,
    wool,
    pearl,
    [
      [0.85, 0.315, 0.447],
      [0.921, 0.333, 0.427],
      [0.97, 0.377, 0.389],
    ],
    0.088,
    0,
    1,
    0.022,
  );
  panel(
    add,
    wool,
    0xd4d8e6,
    [
      [0.872, 0.365, 0.442],
      [0.944, 0.42, 0.431],
    ],
    0.099,
    0,
    1,
    0.018,
  );
  panel(
    add,
    wool,
    seam,
    [
      [0.837, 0.287, 0.454],
      [0.905, 0.28, 0.458],
    ],
    0.105,
    0,
    1,
    0.024,
  );
  panel(
    add,
    wool,
    0x323545,
    [
      [0.847, 0.28, 0.455],
      [0.894, 0.277, 0.461],
    ],
    0.117,
    0.005,
    1,
    0.024,
  );
  // Small pocket watch chain and pin, echoing the supplied tailoring reference.
  add(
    trim,
    brass,
    cord(
      [
        [0.018, 0.647, 0.49],
        [0.09, 0.575, 0.499],
        [0.165, 0.565, 0.49],
        [0.226, 0.614, 0.479],
        [0.294, 0.746, 0.465],
      ],
      0.009,
      20,
    ),
  );
  add(trim, brass, bead(0.294, 0.746, 0.465, 0.023, 0.023, 0.016));
  // Pressed back seam.
  add(
    wool,
    0x141722,
    cord(
      shell.slice(3, -1).map((r, i) => cut(0.5, i + 3)),
      0.005,
    ),
  );
}
function sleeve(add, type = 7) {
  // Elbow compression folds are angled rather than stacked horizontal bands.
  const rows = [
    [-0.392, 0.139],
    [-0.385, 0.181],
    [-0.366, 0.18],
    [-0.317, 0.165],
    [-0.291, 0.173],
    [-0.27, 0.166],
    [-0.238, 0.177],
    [-0.22, 0.169],
    [-0.14, 0.185],
    [-0.047, 0.204],
    [0.035, 0.199],
    [0.108, 0.158],
    [0.139, 0.093],
    [0.148, 0.015],
  ];
  add(
    type === 4 ? leather : wool,
    type === 6 ? 0x202431 : black,
    loft(rows, 24, (a, y, w, d, z, j) => [
      sin(a) * w * (type === 3 ? 1.09 : 1),
      y + (j >= 3 && j <= 7 ? 0.026 * sin(a + j * 0.17) : 0),
      cos(a) * d * 1.04,
    ]),
  );
  add(
    wool,
    type === 7 ? pearl : seam,
    loft([
      [-0.443, 0.135],
      [-0.44, 0.165],
      [-0.425, 0.169],
      [-0.366, 0.17],
    ]),
  );
  if (type !== 7) {
    for (const y of [-0.411, -0.38])
      add(
        wool,
        type === 6 ? pearl : charcoal,
        loft([
          [y, 0.183],
          [y + 0.013, 0.183],
        ]),
      );
    if (type === 4) add(trim, 0xb7bdca, bead(0, -0.35, 0.181, 0.019));
    return;
  }
  for (let k = 0; k < 2; k++)
    add(
      trim,
      k ? 0xa38d65 : 0xc2a571,
      bead(0, -0.353 + k * 0.047, 0.178 - k * 0.006, 0.018, 0.018, 0.013),
    );
}
function trouser(add) {
  const rows = [
    [-0.245, 0.172],
    [-0.223, 0.188],
    [-0.195, 0.191],
    [-0.169, 0.174],
    [-0.141, 0.186],
    [-0.108, 0.177],
    [-0.043, 0.193],
    [0.041, 0.213],
    [0.145, 0.187],
    [0.182, 0.096],
  ];
  add(
    wool,
    0x242631,
    loft(rows, 24, (a, y, w, d, z, j) => [
      w * sin(a),
      y + (j > 1 && j < 6 ? 0.019 * sin(a + j * 0.57) : 0),
      cos(a) * d * 1.12 + 0.011 * pow(abs(cos(a)), 18),
    ]),
  );
}
function shoe(add) {
  trouser(add);
  oxford(add);
}
function oxford(add) {
  // Oxford shoe last with a wider forefoot, low heel and rolled sole.
  const last = (a, y, w, d, z, j) => {
    const toe = cos(a),
      wid = w * (1 + 0.11 * toe);
    return [sin(a) * wid, y, z + toe * d];
  };
  // Close the soles so high kicks and seated poses also read from below.
  add(
    wool,
    0x100f19,
    new T.CircleGeometry(0.032, 18).rotateX(PI / 2).translate(0, -0.467, 0.058),
  );
  add(
    wool,
    0x100f19,
    loft(
      [
        [-0.468, 0.012, 0.017, 0.058],
        [-0.465, 0.195, 0.309, 0.058],
        [-0.452, 0.204, 0.323, 0.058],
        [-0.408, 0.205, 0.325, 0.058],
        [-0.391, 0.199, 0.32, 0.058],
      ],
      32,
      last,
    ),
  );
  add(
    satin,
    0x523d34,
    loft(
      [
        [-0.411, 0.204, 0.324, 0.058],
        [-0.396, 0.207, 0.326, 0.058],
        [-0.388, 0.198, 0.32, 0.058],
      ],
      32,
      last,
    ),
  );
  add(
    leather,
    0x171824,
    loft(
      [
        [-0.405, 0.2, 0.315, 0.058],
        [-0.357, 0.204, 0.32, 0.059],
        [-0.311, 0.196, 0.306, 0.057],
        [-0.273, 0.176, 0.269, 0.044],
        [-0.242, 0.168, 0.199, 0.007],
        [-0.199, 0.158, 0.165, -0.006],
      ],
      32,
      last,
    ),
  );
  add(
    satin,
    0x343542,
    cord(
      [
        [-0.186, -0.357, 0.218],
        [-0.14, -0.27, 0.218],
        [0, -0.237, 0.224],
        [0.14, -0.27, 0.218],
        [0.186, -0.357, 0.218],
      ],
      0.006,
    ),
  );
  for (let j = 0; j < 3; j++) {
    const y = -0.245 + 0.018 * j,
      z = 0.209 - 0.017 * j;
    add(
      wool,
      0x46454e,
      cord(
        [
          [-0.09, y - 0.004, z - 0.01],
          [0, y + 0.017, z + 0.017],
          [0.09, y - 0.004, z - 0.01],
        ],
        0.008,
        6,
      ),
    );
  }
}
export function dressBody(body) {
  attach(body, "jacket", tailor);
}
export function dressLimbs(arm, leg) {
  attach(arm, "sleeve", sleeve);
  attach(leg, "trousers and oxford", shoe);
}
// Keep the padded cuff outside the oversized head on high gestures. Sweep
// the paw outward at the end of the raise instead of rotating through the ear.
export function fitPose(arm, leg, side) {
  const lift = Math.max(0.43, side * arm.rotation.z);
  const reach =
    lift > 1.45 ? 1.45 + 0.32 * Math.tanh((lift - 1.45) / 0.55) : lift;
  arm.rotation.z = side * reach;
  arm.position.x = side * (0.489 + 0.057 * Math.sin(reach));
  arm.position.y = 1.054 - 0.069 * Math.max(0, reach - 1.22);
  // The hip is short relative to the shoe last. Drop it slightly when the
  // foot swings out and away from the jacket and open up the seated pose.
  const swing = abs(leg.rotation.x);
  const flex = Math.max(0, swing - 0.43);
  leg.position.y -= flex * 0.14;
  leg.position.z = leg.rotation.x < 0 ? flex * 0.134 : -flex * 0.056;
  leg.rotation.x = T.MathUtils.clamp(leg.rotation.x, -1.36, 1.04);
  leg.rotation.z *= 0.64;
  // Project excessive backward reaches into a forward flourish.
  arm.rotation.x = T.MathUtils.clamp(
    arm.rotation.x,
    -1.53,
    side === 1 ? 0.49 : 1.29,
  );
}

export {
  attach,
  wool,
  satin,
  leather,
  trim,
  black,
  charcoal,
  seam,
  pearl,
  loft,
  bead,
  cord,
  panel,
  front,
  sleeve,
  yoke,
  trouser,
  oxford,
  tailor,
};
