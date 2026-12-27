"use strict";
// The usual attack of each weapon whose own move in emotes.js is a special one,
// or that has none there: how they stand for it, and what is drawn around it.

const BASICS = { dds: "stab", claws: "rake", voidwaker: "hack", godsword: "heave", whip: "flick", scimitar: "slice", greataxe: "cleave", pickaxe: "peck", staff: "cast" };
const BASIC_HITS = { stab: [0.3], rake: [0.32], hack: [0.34], heave: [0.42], flick: [0.4], slice: [0.3], cleave: [0.46], peck: [0.36], cast: [0.62] };
const MOVES = { ...SPEC_HITS, ...BASIC_HITS };
// When each starts and finishes its swing, out of 1
const SWINGS = { stab: [0.2, 0.3], rake: [0.18, 0.32], hack: [0.2, 0.36], heave: [0.26, 0.44], slice: [0.18, 0.34], cleave: [0.32, 0.48], peck: [0.24, 0.38], cast: [0.3, 0.36] };
SHOT.cast = 0.36;

const swungBy = (kind, t) => {
  const [from, to] = SWINGS[kind];
  const u = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return u * u * (3 - 2 * u);
};
const between = (a, b, u) => a.map((n, i) => (Array.isArray(n) ? between(n, b[i], u) : n + (b[i] - n) * u));

// The arm and the weapon in it, from drawn back to swung. lean: which way it
// points in each, by where they face. other: where the second hand goes.
function swingPose(kind, t, dir, { up, front, side, lean, other, bob = 2, lift = 0 }) {
  if (t < 0.05 || t > 0.72) return withRight(dir, [2, 25, 5, 30], [[2, 6], [5, 11]], {});
  const u = swungBy(kind, t);
  const [from, to] = lean[dir] ?? lean.side;
  const pose = withRight(dir, between(...(dir === "up" ? up : front), u), between(...side, u), { lean: from + (to - from) * u, bob: Math.round(bob * u), lift: u < 0.5 ? lift : 0 });
  if (other) {
    const i = dir === "up" || dir === "left" ? 0 : 1;
    pose.arms[i] = between([4, 22, 25, 14], [3, 25, 20, 28], dir === "up" ? 1 - u : u);
    pose.reach[i] = between([[0, -4], [3, -10]], [[4, 5], [9, 7]], u);
  }
  return pose;
}
// Facing away, it comes up and over instead, so as to end on whoever is ahead.
const OVERHEAD = { up: [[-0.5, 21, -1, 26], [2, 14, 6, 7]], front: [[1, 13, 5, 5], [3, 25, 13, 29]], side: [[[-2, -6], [2, -12]], [[6, 3], [12, 6]]] };
Object.assign(POSES, {
  stab: (t, dir) => swingPose("stab", t, dir, { up: [[1, 23, 4, 23], [2, 14, 7, 8]], front: [[0.5, 22, 2, 18], [3, 25, 12, 30]], side: [[[-4, 5], [-1, 5]], [[7, 1], [14, 1]]], lean: { up: [0, 0], down: [180, 180], side: [88, 88] } }),
  rake(t, dir) {
    const u = swungBy("rake", t);
    if (t < 0.05 || t > 0.6) return { dir };
    const arm = between([1, 13, 5, 5], dir === "up" ? [-0.5, 24, -1, 31] : [3, 25, 14, 30], u);
    const reach = between([[2, -6], [5, -12]], [[6, 3], [12, 5]], u);
    return { dir, arms: [arm, arm], reach: [reach, reach], bob: Math.round(2 * u), over: true };
  },
  hack: (t, dir) => swingPose("hack", t, dir, { ...OVERHEAD, lean: { up: [115, 0], down: [-15, 200], side: [-45, 112] } }),
  slice: (t, dir) => swingPose("slice", t, dir, { up: [[-0.5, 20, -1, 24], [2, 14, 5, 9]], front: [[1, 19, 1, 15], [4, 25, 18, 24]], side: [[[-3, 0], [-1, -5]], [[6, 2], [12, 2]]], lean: { up: [100, -38], down: [70, 235], side: [-30, 98] }, bob: 1 }),
  heave: (t, dir) => swingPose("heave", t, dir, { ...OVERHEAD, lean: { up: [120, 0], down: [-12, 188], side: [-35, 108] }, other: true, lift: 3 }),
  cleave: (t, dir) => swingPose("cleave", t, dir, { ...OVERHEAD, lean: { up: [125, -4], down: [-30, 196], side: [-65, 118] }, other: true, lift: 5, bob: 4 }),
  peck: (t, dir) => swingPose("peck", t, dir, { ...OVERHEAD, lean: { up: [100, 0], down: [-10, 178], side: [-40, 98] } }),
  cast: (t, dir) => swingPose("cast", t, dir, { up: [[2, 20, 5, 15], [2, 14, 6, 8]], front: [[2, 21, 5, 17], [3, 24, 10, 28]], side: [[[2, 2], [5, -4]], [[7, 0], [13, 0]]], lean: { up: [4, 10], down: [4, 165], side: [4, 70] }, lift: 2 }),
  flick: (t, dir) => POSES.whip(t, dir),
});

// What the blade leaves in the air: how wide, how thick, its colours, and
// whether it comes down from overhead or goes across
const TRAILS = {
  hack: { out: 37, thick: 8, colors: ["#5c1784", "#c04dff", "#ffe6ff"] },
  slice: { out: 36, thick: 7, colors: ["#6a6a76", "#d8dce6", "#ffffff"], across: true },
  heave: { out: 43, thick: 11, colors: ["#7a5a1c", "#e6c65a", "#fff8d8"] },
  cleave: { out: 44, thick: 14, colors: ["#2c3a30", "#8fae98", "#f2fff4"] },
  peck: { out: 34, thick: 6, colors: ["#5f5a3a", "#d9cf9a", "#fffbe0"] },
};
function drawBasic(c, kind, seconds, x, y, size, dir) {
  if (kind === "rake") drawRake(c, seconds, x, y, size, dir);
  if (kind === "stab") drawStab(c, seconds, x, y, size, dir);
  if (!TRAILS[kind]) return;
  const { poly, box } = pen(c);
  const { out, thick, colors, across } = TRAILS[kind];
  const t = seconds / SPEC_SECONDS;
  const swept = swungBy(kind, t);
  const fade = 1 - Math.max(0, t - SWINGS[kind][1]) / 0.2;
  if (swept <= 0 || fade <= 0) return;
  const see = c.globalAlpha;
  const ahead = { left: -1, right: 1 }[dir] ?? 0;
  const middle = { right: 0, down: 90, left: 180, up: 270 }[dir] ?? 90;
  const way = dir === "down" || dir === "left" ? -1 : 1;
  const point = (n, r) => {
    if (across) {
      const turn = ((middle + way * (n * 150 - 75)) * Math.PI) / 180;
      return [x + (16 + Math.cos(turn) * r) * size, y + (25 + Math.sin(turn) * r * 0.4) * size];
    }
    const turn = ((dir === "up" ? 15 - n * 115 : n * 155 - 115) * Math.PI) / 180;
    // Seen from the front or behind it comes nearly straight down, past their shoulder.
    const wide = ahead || (dir === "up" ? 0.75 : -0.35);
    return [x + (16 + Math.cos(turn) * r * wide) * size, y + (21 + Math.sin(turn) * r * (ahead ? 1 : 0.85) + (dir === "down" ? 8 : dir === "up" ? -8 : 0)) * size];
  };
  const steps = 22;
  colors.forEach((color, i) => {
    const deep = thick * [1, 0.6, 0.25][i];
    const wide = (at) => deep * Math.sin(Math.PI * Math.min(1, (at / swept) * 0.92));
    for (let k = 0; k < steps * swept; k++) {
      const [n, m] = [k / steps, Math.min(swept, (k + 1) / steps)];
      c.globalAlpha = see * fade * (0.1 + 0.75 * (n / swept));
      poly(color, point(n, out), point(m, out), point(m, out - wide(m)), point(n, out - wide(n)));
    }
  });
  // Dust off the ground for the axe, and sparks off the pickaxe
  const since = (t - SWINGS[kind][1]) / 0.24;
  if ((kind === "cleave" || kind === "peck") && since >= 0 && since < 1) {
    const [dx, dy] = { left: [-34, 38], right: [34, 38], up: [6, -12], down: [-4, 52] }[dir] ?? [-4, 52];
    c.globalAlpha = see * (1 - since);
    for (let i = 0; i < 12; i++) {
      const off = (i - 5.5) * (1.5 + since * 3);
      const high = Math.sin(Math.min(1, since * 1.2) * Math.PI) * (5 + (i % 4) * 4);
      box((kind === "cleave" ? ["#8a7a5c", "#c9b48a", "#5f5240"] : ["#ffd23f", "#fff6c0", "#ff9a2e"])[i % 3], x + (16 + dx + off) * size, y + (dy - high) * size, (kind === "cleave" ? 3 : 2) * size, (kind === "cleave" ? 3 : 2) * size);
    }
  }
  c.globalAlpha = see;
}
// The dagger's stab: a streak straight ahead, with a drop of its poison
function drawStab(c, seconds, x, y, size, dir) {
  const { poly, box } = pen(c);
  const age = (seconds / SPEC_SECONDS - SWINGS.stab[0]) / 0.26;
  if (age < 0 || age >= 1) return;
  const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir] ?? [0, 1];
  const [ox, oy] = { left: [2, 24], right: [30, 24], up: [25, 8], down: [10, 36] }[dir] ?? [10, 36];
  const see = c.globalAlpha;
  const far = 28 * Math.min(1, age * 3);
  const near = 28 * Math.max(0, age - 0.35) * 1.5;
  const at = (along, off) => [x + (ox + dx * along - dy * off) * size, y + (oy + dy * along + dx * off) * size];
  c.globalAlpha = see * (1 - age);
  for (const [wide, color] of [[4, "#2c8a28"], [2.6, "#e6f0d8"], [1.2, "#ffffff"]]) poly(color, at(near, 0), at((near + far) / 2, -wide), at(far, 0), at((near + far) / 2, wide));
  for (let i = 0; i < 6; i++) box(i % 2 ? "#3fd13a" : "#b6ff8a", ...at(far + age * (4 + (i % 3) * 4), Math.sin(i * 2.4) * (2 + age * 8)), 2 * size, 2 * size);
  c.globalAlpha = see;
}
// Both claws down at once: three streaks for each
function drawRake(c, seconds, x, y, size, dir) {
  const { line } = pen(c);
  const age = (seconds / SPEC_SECONDS - SWINGS.rake[0]) / 0.3;
  if (age < 0 || age >= 1) return;
  const [ahead, down] = { left: [-20, 0], right: [20, 0], up: [0, -20], down: [0, 8] }[dir] ?? [0, 8];
  const see = c.globalAlpha;
  for (const gap of [-9, -5, -1, 3, 7, 11]) {
    const point = (n) => [x + (15 + ahead + gap + Math.sin(n * Math.PI) * (gap < 1 ? -2 : 2)) * size, y + (12 + down + n * 27) * size];
    for (let k = 0; k < 6; k++) {
      if (k / 6 > age * 2.6) break;
      c.globalAlpha = see * (1 - age) * (0.3 + 0.7 * (k / 6));
      line("#c0281c", ...point(k / 6), ...point((k + 1) / 6), 2 * size);
      line("#ffd9cc", ...point(k / 6), ...point((k + 1) / 6), 0.8 * size);
    }
  }
  c.globalAlpha = see;
}
// The ancient staff's bolt of ice, which breaks over them
function drawIceBolt(c, seconds, x, y, tx, ty, size, dir) {
  const { box, poly } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const { u, at, to } = flying("cast", t, x, y, tx, ty, size, dir, 4);
  const see = c.globalAlpha;
  const colors = ["#e8faff", "#7fd0f5", "#3f8fd0"];
  if (t > 0.06 && u < 0) {
    const near = (t - 0.06) / (SHOT.cast - 0.06);
    const [hx, hy] = { left: [8, -10], right: [24, -10], up: [28, -8] }[dir] ?? [4, -8];
    c.globalAlpha = see * near;
    for (let i = 0; i < 12; i++) {
      const left = 1 - ((near * 1.6 + i / 12) % 1);
      box(colors[i % 3], x + (hx + Math.cos(i * 2.4) * left * 17) * size, y + (hy + Math.sin(i * 2.4) * left * 17) * size, 2 * size, 2 * size);
    }
  } else if (u >= 0 && u < 1) {
    const [px, py] = at(u);
    const [qx, qy] = at(u - 0.02);
    const far = Math.hypot(px - qx, py - qy) || 1;
    const [dx, dy] = [((px - qx) / far) * size, ((py - qy) / far) * size];
    for (let k = 1; k < 9; k++) {
      const [ax, ay] = at(Math.max(0, u - k * 0.05));
      c.globalAlpha = see * (1 - k / 9) * 0.8;
      box(colors[k % 3], ax + Math.sin(k * 2.2 + t * 30) * 4 * size, ay + Math.cos(k * 2.2 + t * 30) * 4 * size, 3 * size, 3 * size);
    }
    c.globalAlpha = see;
    for (const [grow, color] of [[1.25, "#2a6fb0"], [1, "#9fe0ff"], [0.5, "#ffffff"]]) poly(color, [px + dx * 11 * grow, py + dy * 11 * grow], [px - dy * 4 * grow, py + dx * 4 * grow], [px - dx * 8 * grow, py - dy * 8 * grow], [px + dy * 4 * grow, py - dx * 4 * grow]);
  } else if (u >= 1) {
    const age = (t - BASIC_HITS.cast[0]) / 0.28;
    if (age < 1) {
      c.globalAlpha = see * (1 - age);
      for (let i = 0; i < 12; i++) {
        const out = (4 + age * (13 + (i % 3) * 6)) * size;
        const [a, b] = [to[0] + Math.cos(i * 2.4) * out, to[1] + (Math.sin(i * 2.4) * out + age * age * 10 * size)];
        poly(colors[i % 3], [a, b - 4 * size], [a + 2 * size, b], [a, b + 3 * size], [a - 2 * size, b]);
      }
    }
  }
  c.globalAlpha = see;
}
