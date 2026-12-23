import * as T from "three";
import { RoundedBoxGeometry } from "./RoundedBoxGeometry.js";
import {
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
} from "./noir.js";
const silver = 0xd9e1ef,
  red = 0xcc233c,
  denim = 0x3967a3;
const pad = (x, y, z, w, h, d, r) =>
  new RoundedBoxGeometry(w, h, d, 2, r).translate(x, y, z);
const stitch = (add, c, path, r = 0.006, m = wool) => add(m, c, cord(path, r));
const stripe = (add, c, y, w, d, h) =>
  add(
    wool,
    c,
    loft([
      [y, w, d],
      [y + h, w, d],
    ]),
  );
export const isTee = (t) => t === 8 || t === 10;
const cotton = (t) =>
  ({ 8: 0x34c7b3, 9: 0xfff5dd, 10: 0xc44269, 11: 0x17637a })[t];
const edge = (t) => new T.Color(cotton(t)).multiplyScalar(0.62).getHex();
export const pantColor = (p) =>
  [0, 0, 0, black, denim, 0x181a24, 0x66687c, 0x242345, 0x354742][p];
function jacket(add, t) {
  const hoodie = t === 3,
    biker = t === 4,
    knit = t === 5,
    varsity = t === 6;
  const col = cotton(t) ?? (varsity ? pearl : biker ? 0x20232e : black),
    fabric = biker ? leather : wool;
  const ease = hoodie ? 0.041 : 0;
  const rows = [
    [0.45, 0.43, 0.35],
    [0.48, 0.5, 0.412],
    [0.55, 0.508, 0.425],
    [0.58, 0.523, 0.441],
    [0.61, 0.515, 0.44],
    [0.65, 0.528, 0.455],
    [0.71, 0.518, 0.45],
    [0.79, 0.511, 0.458],
    [0.89, 0.519, 0.45],
    [1.04, 0.531, 0.43],
    [1.12, 0.523, 0.416],
    [1.19, 0.483, 0.383],
    [1.24, 0.427, 0.345],
    [1.29, 0.34, 0.286],
    [1.32, 0.236, 0.21],
  ];
  add(
    fabric,
    col,
    loft(rows, 48, (a, y, w, d, z, j) => {
      const pleat = 0.005 * Math.cos(a * 12 + y * 6) * (j < 10 ? 1 : 0.2);
      return [
        (w + ease + pleat) * Math.sin(a),
        y + (j >= 3 && j <= 6 ? 0.014 * Math.sin(a * 3 + j * 0.6) : 0),
        (d + ease + pleat) * Math.cos(a),
      ];
    }),
  );
  if (t >= 8) {
    const hem = edge(t);
    for (const y of [0.498, 0.535]) stripe(add, hem, y, 0.515, 0.435, 0.009);
    const at = (x, y) => front(x, y, 0.019);
    if (isTee(t)) {
      stitch(
        add,
        hem,
        [
          [-0.38, 1.22, 0.19],
          [-0.25, 1.153, 0.36],
          [0, 1.098, 0.431],
          [0.25, 1.153, 0.36],
          [0.38, 1.22, 0.19],
        ],
        0.034,
      );
      stitch(
        add,
        pearl,
        [
          [0.158, 0.99, 0.43],
          [0.222, 0.948, 0.416],
          [0.305, 1.049, 0.359],
        ],
        0.017,
      );
    } else {
      panel(
        add,
        wool,
        hem,
        [
          [0.556, -0.042, 0.042],
          [0.75, -0.042, 0.042],
          [0.91, -0.042, 0.042],
          [1.1, -0.042, 0.042],
          [1.26, -0.042, 0.042],
        ],
        0.012,
        0.008,
      );
      for (const y of [0.638, 0.774, 0.91, 1.046, 1.18])
        add(trim, pearl, bead(...front(0, y, 0.036), 0.023, 0.023, 0.012));
      for (const s of [-1, 1])
        panel(
          add,
          wool,
          col,
          [
            [1.011, 0.166, 0.178],
            [1.095, 0.071, 0.232],
            [1.188, 0.017, 0.326],
            [1.261, 0.135, 0.305],
          ],
          0.039,
          0.019,
          s,
        );
      panel(
        add,
        wool,
        col,
        [
          [0.772, 0.217, 0.227],
          [0.812, 0.119, 0.335],
          [0.947, 0.119, 0.335],
        ],
        0.014,
        0.009,
      );
      stitch(
        add,
        hem,
        [at(0.119, 0.945), at(0.23, 0.945), at(0.335, 0.945)],
        0.011,
      );
    }
    return;
  }
  stripe(add, seam, 0.483, 0.519 + ease, 0.436 + ease, 0.077);
  for (const y of [0.5, 0.534])
    stripe(
      add,
      varsity ? pearl : charcoal,
      y,
      0.522 + ease,
      0.44 + ease,
      0.011,
    );
  const line = (x, y, o = 0.018) => front(x, y, o + ease);
  if (knit) {
    add(
      wool,
      0x292c39,
      loft([
        [1.085, 0.45, 0.403],
        [1.136, 0.502, 0.439],
        [1.162, 0.49, 0.43],
        [1.18, 0.498, 0.436],
        [1.23, 0.456, 0.398],
        [1.27, 0.39, 0.33],
      ]),
    );
    for (let i = -16; i <= 16; i++) {
      const x = i * 0.029;
      stitch(
        add,
        0x292d3a,
        [0.66, 0.73, 0.79, 0.89, 1.04, 1.105].map((y) => line(x, y, 0.006)),
        0.004,
      );
    }
    for (let i = 0; i < 60; i++) {
      const a = (i * Math.PI) / 30;
      stitch(
        add,
        0x373a49,
        [
          [0.5, 1.135, 0.44],
          [0.49, 1.16, 0.43],
          [0.498, 1.18, 0.436],
          [0.456, 1.23, 0.398],
        ].map(([w, y, d]) => [w * Math.sin(a), y, d * Math.cos(a)]),
        0.005,
      );
    }
    return;
  }
  if (hoodie) {
    add(wool, black, bead(0, 1.025, -0.316, 0.578, 0.309, 0.32));
    panel(
      add,
      wool,
      0x282b38,
      [
        [0.627, -0.37, 0.37],
        [0.712, -0.36, 0.36],
        [0.845, -0.224, 0.224],
        [0.871, -0.211, 0.211],
      ],
      0.07,
      0.009,
    );
    for (const s of [-1, 1]) {
      stitch(
        add,
        charcoal,
        [
          [0.366, 0.685],
          [0.299, 0.75],
          [0.218, 0.844],
        ].map(([x, y]) => line(s * x, y, 0.043)),
        0.014,
      );
      stitch(
        add,
        0x303441,
        [
          [s * 0.449, 1.12, -0.33],
          [s * 0.478, 1.14, 0.11],
          [s * 0.299, 1.138, 0.389],
          [0, 1.09, 0.486],
        ],
        0.064,
      );
      add(trim, silver, bead(s * 0.144, 1.116, 0.526, 0.036, 0.034, 0.014));
      const end = s === 1 ? 0.872 : 0.906;
      stitch(
        add,
        pearl,
        [
          [s * 0.144, 1.116, 0.54],
          [s * 0.166, 1.026, 0.552],
          [s * 0.151, end, 0.538],
        ],
        0.014,
      );
      add(trim, silver, pad(s * 0.151, end, 0.539, 0.034, 0.062, 0.032, 0.014));
    }
    return;
  }
  if (biker)
    panel(
      add,
      wool,
      pearl,
      [
        [0.565, -0.066, 0.066],
        [0.8, -0.091, 0.091],
        [1.022, -0.137, 0.137],
        [1.21, -0.217, 0.217],
      ],
      0.023,
      0.008,
    );
  else {
    panel(
      add,
      wool,
      black,
      [
        [0.56, -0.027, 0.027],
        [0.79, -0.027, 0.027],
        [1.04, -0.027, 0.027],
        [1.21, -0.027, 0.027],
      ],
      0.022,
    );
    for (let i = 0; i < 5; i++)
      add(
        trim,
        silver,
        bead(...line(0, 0.614 + i * 0.124, 0.04), 0.024, 0.024, 0.016),
      );
    // Raised chenille V patch
    for (const s of [-1, 1])
      stitch(
        add,
        black,
        [
          line(0.238 + s * 0.086, 1.08, 0.035),
          line(0.238 + s * 0.04, 1, 0.038),
          line(0.238, 0.941, 0.035),
        ],
        0.028,
      );
  }
  for (const s of [-1, 1]) {
    const pocket = [
      [0.293, 0.643],
      [0.347, 0.722],
      [0.393, 0.797],
    ].map(([x, y]) => line(s * x, y, 0.034));
    stitch(add, seam, pocket, 0.026);
    if (biker) {
      stitch(
        add,
        silver,
        pocket.map(([x, y, z]) => [x, y, z + 0.024]),
        0.007,
        trim,
      );
      const zip = [
        [0.071, 0.573],
        [0.094, 0.8],
        [0.138, 1.02],
        [0.2, 1.177],
      ].map(([x, y]) => line(x * s, y, 0.049));
      stitch(add, seam, zip, 0.025, leather);
      stitch(
        add,
        silver,
        zip.map(([x, y, z]) => [x, y, z + 0.022]),
        0.009,
        trim,
      );
      for (let i = 0; i < 16; i++) {
        const f = i / 16;
        add(
          trim,
          silver,
          bead(
            ...line(s * (0.071 + 0.063 * f), 0.605 + 0.392 * f, 0.074),
            0.016,
            0.005,
            0.009,
          ),
        );
      }
      panel(
        add,
        leather,
        charcoal,
        [
          [0.919, 0.123, 0.14],
          [1.074, 0.159, 0.344],
          [1.107, 0.172, 0.295],
          [1.19, 0.202, 0.361],
          [1.213, 0.21, 0.33],
        ],
        0.064,
        0.014,
        s,
      );
      add(trim, silver, bead(...line(0.268 * s, 1.063, 0.089), 0.021));
    } else
      stitch(
        add,
        black,
        [
          [0, 1.114, 0.447],
          [s * 0.269, 1.167, 0.335],
          [s * 0.4, 1.215, 0.147],
        ],
        0.047,
      );
  }
}
export function top(body, type, color) {
  if (type === 12) {
    top(body, 6, color);
    attach(body, "club patch", (add) => {
      add(
        wool,
        0x273350,
        bead(...front(0.241, 0.91, 0.032), 0.127, 0.128, 0.03).rotateY(0),
      );
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        stitch(
          add,
          0xffc460,
          [
            [0.241, 0.91, 0.467],
            [0.241 + 0.081 * Math.sin(a), 0.91 + 0.081 * Math.cos(a), 0.465],
          ],
          0.016,
          satin,
        );
      }
    });
    return;
  }
  if (type === 7)
    attach(body, "separates " + color, (add) => tailor(add, color));
  else {
    attach(body, "waist " + color, (add) => yoke(add, color));
    attach(body, "top " + type, (add) => jacket(add, type));
  }
}
export function armwear(arm, t) {
  if (t === 12) return armwear(arm, 6);
  if (t >= 8)
    return attach(arm, "cotton " + t, (add) => {
      const y = isTee(t) ? -0.183 : -0.39;
      add(
        wool,
        cotton(t),
        loft(
          [
            [y, 0.161],
            [y + 0.009, 0.188],
            [y + 0.055, 0.187],
            [y + 0.067, 0.175],
            ...(isTee(t)
              ? []
              : [
                  [-0.297, 0.192],
                  [-0.266, 0.175],
                  [-0.238, 0.189],
                  [-0.205, 0.18],
                ]),
            [-0.097, 0.203],
            [0.016, 0.205],
            [0.102, 0.161],
            [0.144, 0.079],
            [0.153, 0.001],
          ],
          32,
        ),
      );
      stripe(add, edge(t), y + 0.041, 0.19, 0.19, 0.011);
      if (!isTee(t)) add(trim, pearl, bead(0, y + 0.024, 0.188, 0.016));
    });
  attach(arm, "cuff " + t, (add) => sleeve(add, t));
}
export function legwear(leg, p, s) {
  if (p === 5) return attach(leg, "pressed", trouser);
  const cargo = p === 3 || p === 8,
    c = pantColor(p),
    thread = cargo ? 0x484c59 : 0xe9b379;
  attach(leg, "leg " + p + " " + s, (add) => {
    add(
      wool,
      c,
      loft(
        [
          [-0.224, 0.166],
          [-0.194, 0.218],
          [-0.169, 0.22],
          [-0.146, 0.21],
          [-0.108, 0.228],
          [-0.084, 0.218],
          [-0.045, 0.23],
          [0.075, 0.23],
          [0.169, 0.19],
          [0.208, 0.081],
        ],
        32,
        (a, y, w, d, z, j) => [
          w * Math.sin(a),
          y + (j > 2 && j < 7 ? 0.023 * Math.sin(2 * a + j) : 0),
          w * 1.12 * Math.cos(a),
        ],
      ),
    );
    if (p === 6 || p === 7) {
      stripe(add, p === 6 ? 0x494959 : 0x191936, -0.215, 0.221, 0.248, 0.055);
      for (const z of [0.046, 0.09])
        stitch(
          add,
          p === 6 ? pearl : 0xffc460,
          [
            [0.212 * s, 0.121, z],
            [0.226 * s, 0.024, z],
            [0.218 * s, -0.091, z],
            [0.21 * s, -0.168, z],
          ],
          0.012,
        );
      return;
    }
    stripe(add, cargo ? seam : 0x294e84, -0.186, 0.224, 0.251, 0.021);
    for (const x of [0.145, 0.161])
      stitch(
        add,
        thread,
        [
          [x * s, 0.104, 0.184],
          [x * s, -0.052, 0.199],
          [x * s, -0.168, 0.181],
        ],
        0.005,
      );
    if (cargo) {
      const pocket = (y, w, h, d, r) =>
        pad(0, y, 0.304, w, h, d, r).rotateY(s * 0.65);
      add(wool, charcoal, pocket(-0.017, 0.227, 0.162, 0.123, 0.027));
      add(wool, 0x161921, pocket(0.002, 0.242, 0.074, 0.14, 0.019));
      if (p === 8) {
        add(
          leather,
          0x965036,
          pad(0, -0.013, 0.377, 0.055, 0.139, 0.018, 0.006).rotateY(s * 0.65),
        );
        add(
          trim,
          0xffc574,
          pad(0, 0.01, 0.39, 0.069, 0.046, 0.017, 0.007).rotateY(s * 0.65),
        );
      } else add(trim, silver, bead(0, 0.002, 0.377, 0.018).rotateY(s * 0.65));
    } else
      stitch(
        add,
        0x6790c4,
        [
          [-0.12, -0.052, 0.222],
          [0, -0.076, 0.248],
          [0.107, -0.097, 0.226],
        ],
        0.009,
      );
  });
}
export function footwear(leg, n) {
  if (n === 5) return attach(leg, "oxford", oxford);
  if (n === 6) {
    footwear(leg, 3);
    attach(leg, "court", (add) => {
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const z = 0.035 + i * 0.047;
          stitch(
            add,
            0x168484,
            [
              [0.217 * s, -0.33, z],
              [0.219 * s, -0.28, z - 0.038],
              [0.211 * s, -0.234, z - 0.068],
            ],
            0.013,
            leather,
          );
        }
      add(leather, 0x168484, pad(0, -0.26, -0.252, 0.259, 0.095, 0.044, 0.02));
    });
    return;
  }
  const high = n === 4;
  attach(leg, "trainer " + n, (add) => {
    add(wool, 0x292632, pad(0, -0.439, 0.067, 0.428, 0.059, 0.632, 0.028));
    add(satin, pearl, pad(0, -0.388, 0.068, 0.444, 0.105, 0.661, 0.05));
    add(
      leather,
      high ? black : 0xe4e9f2,
      pad(0, -0.283, 0.06, 0.432, 0.228, 0.637, 0.102),
    );
    add(
      leather,
      high ? red : pearl,
      pad(0, -0.303, 0.267, 0.43, 0.154, 0.255, 0.073),
    );
    add(
      satin,
      high ? red : 0xbac7d9,
      pad(0, -0.271, -0.204, 0.389, 0.166, 0.126, 0.055),
    );
    add(
      satin,
      high ? charcoal : 0xb8c3d6,
      pad(0, 0, 0, 0.248, 0.085, 0.19, 0.031)
        .rotateX(0.56)
        .translate(0, -0.196, 0.295),
    );
    if (high) {
      add(leather, black, pad(0, -0.166, -0.044, 0.435, 0.194, 0.446, 0.09));
      stripe(add, red, -0.135, 0.221, 0.219, 0.034);
    }
    for (const side of [-1, 1]) {
      stitch(
        add,
        high ? red : 0xb0bccd,
        [
          [side * 0.21, -0.242, -0.12],
          [side * 0.219, -0.303, 0.015],
          [side * 0.209, -0.236, 0.195],
        ],
        0.018,
        leather,
      );
    }
    for (let i = 0; i < 3; i++) {
      const y = -0.174 + i * 0.025,
        z = 0.368 - i * 0.04;
      stitch(
        add,
        pearl,
        [
          [-0.109, y, z],
          [0, y + 0.008, z + 0.007],
          [0.109, y, z],
        ],
        0.012,
      );
      for (const side of [-1, 1])
        add(trim, silver, bead(0.108 * side, y, z, 0.016));
    }
  });
}
export function shades(head, v = 3) {
  if (v === 4)
    return attach(head, "solstice", (add) => {
      for (const s of [-1, 1]) {
        add(satin, 0x303047, bead(0.35 * s, 0.134, 0.804, 0.283, 0.271, 0.045));
        add(
          trim,
          0xfacd79,
          new T.TorusGeometry(0.278, 0.018, 8, 36).translate(
            0.35 * s,
            0.134,
            0.806,
          ),
        );
        stitch(
          add,
          0xfacd79,
          [
            [0.62 * s, 0.16, 0.805],
            [0.86 * s, 0.19, 0.531],
            [0.925 * s, 0.222, 0.081],
          ],
          0.022,
          trim,
        );
        stitch(
          add,
          0x9293b6,
          [
            [0.38 * s, 0.329, 0.838],
            [0.456 * s, 0.298, 0.839],
            [0.49 * s, 0.259, 0.842],
          ],
          0.012,
          satin,
        );
      }
      stitch(
        add,
        0xfacd79,
        [
          [-0.08, 0.165, 0.81],
          [0, 0.195, 0.818],
          [0.08, 0.165, 0.81],
        ],
        0.022,
        trim,
      );
    });
  attach(head, "onyx", (add) => {
    for (const s of [-1, 1]) {
      add(
        leather,
        seam,
        pad(s * 0.355, 0.142, 0.768, 0.656, 0.385, 0.088, 0.043),
      );
      add(
        satin,
        0x242837,
        pad(s * 0.355, 0.142, 0.812, 0.574, 0.304, 0.03, 0.014),
      );
      stitch(
        add,
        0x62697c,
        [
          [s * 0.565, 0.239, 0.829],
          [s * 0.46, 0.239, 0.829],
          [s * 0.322, 0.239, 0.829],
        ],
        0.009,
        satin,
      );
      add(trim, silver, bead(s * 0.625, 0.276, 0.816, 0.018));
      stitch(
        add,
        seam,
        [
          [s * 0.659, 0.211, 0.769],
          [s * 0.863, 0.217, 0.536],
          [s * 0.918, 0.21, 0.122],
        ],
        0.031,
        leather,
      );
    }
    stitch(
      add,
      seam,
      [
        [-0.09, 0.196, 0.775],
        [0, 0.222, 0.77],
        [0.09, 0.196, 0.775],
      ],
      0.038,
      leather,
    );
  });
}

export function cap(head, v) {
  if (v === 4)
    return attach(head, "beanie", (add) => {
      const shape = (a, y, w, d) => {
        const q = (x) => Math.sign(x) * Math.abs(x) ** 0.72;
        return [w * q(Math.sin(a)), y, d * q(Math.cos(a))];
      };
      add(
        wool,
        0x176563,
        loft(
          [
            [0.52, 0.865, 0.725],
            [0.73, 0.816, 0.686],
            [0.91, 0.612, 0.55],
            [1.046, 0.39, 0.353],
            [1.095, 0.01, 0.01],
          ],
          48,
          shape,
        ),
      );
      add(
        wool,
        0x27837c,
        loft(
          [
            [0.461, 0.84, 0.702],
            [0.48, 0.897, 0.753],
            [0.639, 0.875, 0.733],
            [0.663, 0.829, 0.691],
          ],
          56,
          shape,
        ),
      );
      for (let i = 0; i < 60; i++) {
        let a = (i * Math.PI) / 30;
        stitch(
          add,
          0x42958c,
          [
            shape(a, 0.492, 0.897, 0.753),
            shape(a, 0.55, 0.894, 0.749),
            shape(a, 0.634, 0.876, 0.735),
          ],
          0.009,
        );
      }
      add(wool, pearl, bead(0, 1.15, 0, 0.165));
      add(leather, 0xaf5d3d, pad(0, 0.554, 0.755, 0.207, 0.132, 0.035, 0.01));
    });

  attach(head, "cap " + v, (add) => {
    const cloth = [0, 0x9a2545, 0x1d1b2b, 0x5d33b4][v],
      thread = v === 1 ? pearl : 0xffc35c;
    const rows = [
      [0.49, 0.847, 0.691],
      [0.539, 0.858, 0.712],
      [0.632, 0.827, 0.682],
      [0.743, 0.721, 0.61],
      [0.878, 0.596, 0.526],
      [0.967, 0.421, 0.36],
      [1.015, 0.233, 0.198],
      [1.031, 0.003, 0.003],
    ];
    // Follow the rounded-square skull at the sweatband and blend to a circular crown.
    const crown = (a, y, w, d) => {
      const exponent = 0.74 + 0.26 * T.MathUtils.smoothstep(y, 0.53, 0.85);
      const shape = (v) => Math.sign(v) * Math.pow(Math.abs(v), exponent);
      return [w * shape(Math.sin(a)), y, d * shape(Math.cos(a))];
    };
    add(wool, cloth, loft(rows, 64, crown));
    add(
      wool,
      cloth,
      loft(
        [
          [0.485, 0.83, 0.68],
          [0.493, 0.856, 0.716],
          [0.564, 0.865, 0.721],
          [0.572, 0.836, 0.696],
        ],
        64,
        crown,
      ),
    );
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) * Math.PI) / 3;
      stitch(
        add,
        v === 3 ? thread : seam,
        rows.slice(1).map(([y, w, d]) => crown(a, y, w, d)),
        0.009,
      );
    }
    add(satin, cloth, bead(0, 1.034, 0, 0.076, 0.036, 0.076));
    const brim = (a, y, w, d) => {
      const x = w * Math.sin(a);
      return [x, y - 0.079 * x * x, 0.566 + d * Math.cos(a)];
    };
    add(
      wool,
      cloth,
      loft(
        [
          [0.528, 0.001, 0.001],
          [0.533, 0.676, 0.474],
          [0.545, 0.703, 0.495],
          [0.576, 0.707, 0.498],
          [0.59, 0.671, 0.476],
          [0.594, 0.001, 0.001],
        ],
        64,
        brim,
      ),
    );
    for (const d of [0.423, 0.452])
      stitch(
        add,
        thread,
        Array.from({ length: 25 }, (_, i) =>
          brim((i - 12) * 0.115, 0.595, 0.64, d),
        ),
        0.005,
      );
    stitch(
      add,
      thread,
      [
        [0, 0.646, 0.69],
        [-0.104, 0.736, 0.629],
        [0, 0.852, 0.565],
        [0.104, 0.736, 0.629],
        [0, 0.646, 0.69],
      ],
      0.018,
      satin,
    );
    add(trim, thread, bead(0, 0.747, 0.623, 0.037));
  });
}
export function boutonniere(body) {
  attach(body, "camellia", (add) => {
    for (let i = 0; i < 7; i++) {
      const a = (i * Math.PI * 2) / 7;
      add(
        satin,
        0xf2a342,
        bead(
          ...front(
            0.274 + 0.058 * Math.sin(a),
            0.982 + 0.058 * Math.cos(a),
            0.107,
          ),
          0.05,
          0.05,
          0.041,
        ),
      );
    }
    add(trim, pearl, bead(...front(0.274, 0.982, 0.139), 0.045));
    stitch(
      add,
      0xfed178,
      [
        front(0.257, 0.912, 0.1),
        front(0.241, 0.756, 0.1),
        front(0.36, 0.708, 0.125),
        front(0.394, 0.885, 0.132),
      ],
      0.011,
      trim,
    );
  });
}
