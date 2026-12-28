export const stations = [
  [-12.6, 6],
  [12.6, 6],
  [7, -9.6],
];
// Rectangles in world units. The same floor plan drives camera and walking.
export const furniture = [
  ...stations.map(([x, z], i) => [
    x,
    z,
    i === 2 ? 0.94 : 0.25,
    i === 2 ? 0.23 : 0.96,
    3.8,
  ]),
  [-9, -12, 3.55, 1.3, 6],
  [-9, -4, 3.45, 1.1, 2.4],
  [-9, -8, 1.9, 1, 1.1],
  [9, -12, 3.7, 1.4, 6],
  [11, 1, 1.75, 1.45, 2.6],
  [-11, 2, 1.55, 1.42, 3.6],
  [0, 12, 4, 1.25, 5],
  [7.7, 13.33, 2.25, 0.78, 8.6],
  [-7.7, 13.33, 2.25, 0.78, 8.6],
  [4.4, -12, 1, 1.35, 6],
  [-4.4, -12, 1, 1.35, 6],
  ...[-1, 1].flatMap((s) => [
    [11 * s, 10, 1.5, 1.5, 4],
    [12 * s, -7, 1, 1, 4],
  ]),
];
export const seats = [-11, -9, -7];
export function spawn(team) {
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI * 5) / 6,
      x = 4.5 * Math.sin(a),
      z = 4.5 * Math.cos(a);
    if (!team.some((p) => p.pos && Math.hypot(p.pos.x - x, p.pos.z - z) < 1.6))
      return { x, z, a: Math.PI + a, y: 0, vy: 0, seat: -1 };
  }
  return { x: 0, z: 0, a: Math.PI, y: 0, vy: 0, seat: -1 };
}
export function queueJump(p) {
  if (p.seat < 0) p.buffer = 0.135;
}
export function free(x, z) {
  return (
    Math.abs(x) <= 12.4 &&
    Math.abs(z) <= 12.4 &&
    !furniture.some(
      ([u, v, w, d]) =>
        Math.abs(x - u) < w + 0.75 && Math.abs(z - v) < d + 0.75,
    )
  );
}
// Keep input, collision and takeoff identical on both sides of the socket.
export function step(p, x, z, fast, dt, held = true) {
  if (p.seat >= 0) return;
  const speed = (fast ? 7 : 4.25) / Math.max(1, Math.hypot(x, z));
  if (x || z) p.a = Math.atan2(x, z);
  p.vx ??= 0;
  p.vz ??= 0;
  p.vy ??= 0;
  const count = Math.ceil(dt * 120),
    h = dt / count;
  for (let i = 0; i < count; i++) {
    if (p.buffer > 0 && !p.y) {
      p.vy = 8;
      p.buffer = 0;
    }
    p.buffer = Math.max(0, (p.buffer || 0) - h);
    const dx = x * speed - p.vx,
      dz = z * speed - p.vz;
    const gain = Math.min(
      1,
      (h * (p.y ? 21 : x || z ? 52 : 66)) / (Math.hypot(dx, dz) || 1),
    );
    p.vx += dx * gain;
    p.vz += dz * gain;
    if (p.vx || p.vz)
      for (const k of ["x", "z"]) {
        const v = k === "x" ? "vx" : "vz",
          old = p[k],
          next = old + h * p[v];
        p[k] = Math.max(-12.4, Math.min(12.4, next));
        for (const [u, w, a, b] of furniture) {
          if (Math.abs(p.x - u) < a + 0.75 && Math.abs(p.z - w) < b + 0.75) {
            p[k] = old;
            break;
          }
        }
        if (p[k] !== next) p[v] = 0;
      }
    const g = p.vy <= 0 ? 28 : held ? 22 : 43;
    p.y = Math.max(0, p.y + h * (p.vy - 0.5 * g * h));
    p.vy = p.y ? p.vy - g * h : 0;
  }
}
export function editPlan(votes) {
  const n = votes.length,
    counts = new Map();
  for (const { to } of votes) counts.set(to, (counts.get(to) || 0) + 1);
  const rank = [...counts].sort((a, b) => b[1] - a[1]);
  const tie = rank[0]?.[1] === rank[1]?.[1],
    skip = !tie && rank[0]?.[0] === "skip";
  const suspects = rank
    .filter((v) => v[0] !== "skip" && (!tie || v[1] === rank[0][1]))
    .map((v) => v[0]);
  const duel = suspects.length > 1 && rank[0][1] - counts.get(suspects[1]) <= 1;
  const beat = skip
    ? Math.min(550, 2900 / n)
    : tie
      ? Math.min(645, 4100 / n)
      : Math.min(830, 5700 / n);
  const first = skip ? 650 : tie ? 960 : 1700,
    cut = first + beat * n;
  const focus = skip
    ? []
    : tie
      ? suspects.slice(0, 3)
      : duel
        ? [suspects[0], suspects[1], suspects[0], suspects[1], suspects[0]]
        : suspects.slice(0, 1);
  const chase = skip
    ? 0
    : tie
      ? 1750
      : duel
        ? 5050
        : suspects.length > 1
          ? 2100
          : 1250;
  return {
    first,
    beat,
    cut,
    focus,
    chase,
    tie,
    skip,
    total: Math.round(cut + chase + (tie || skip ? 180 : 3350)),
  };
}
