"use strict";
// The usual attack of each weapon whose own move in emotes.js is a special one,
// or that has none there: how they stand for it, and what is drawn around it.

const BASICS = { dds: "stab", claws: "rake", voidwaker: "hack", godsword: "heave", whip: "flick", scimitar: "slice", greataxe: "cleave", pickaxe: "peck", staff: "cast", maul: "pound", warhammer: "clobber", zaryte: "bolt", dinhs: "shove", dragonaxe: "hew", harpoon: "jab", darkbow: "loose", shortbow: "nip", fang: "pierce", warspear: "lunge", hammers: "batter", flail: "thresh", ahrimstaff: "hex", karilbow: "bolt", cracker: "slice" };
const BASIC_HITS = { stab: [0.3], rake: [0.32], hack: [0.34], heave: [0.42], flick: [0.4], slice: [0.3], cleave: [0.46], peck: [0.36], cast: [0.62], pound: [0.38], clobber: [0.38], bolt: [0.54], shove: [0.34], hew: [0.36], jab: [0.3], loose: [0.64], nip: [0.42], pierce: [0.3], lunge: [0.3], batter: [0.34], thresh: [0.4], hex: [0.62] };
const MOVES = { ...SPEC_HITS, ...BASIC_HITS };
// When each starts and finishes its swing, out of 1
const SWINGS = { stab: [0.2, 0.3], rake: [0.18, 0.32], hack: [0.2, 0.36], heave: [0.26, 0.44], slice: [0.18, 0.34], cleave: [0.32, 0.48], peck: [0.24, 0.38], cast: [0.3, 0.36], clobber: [0.22, 0.39], shove: [0.2, 0.34], hew: [0.22, 0.38], jab: [0.2, 0.3], pierce: [0.2, 0.3], fang: [0.34, 0.45], warhammer: [0.38, 0.52], dinhs: [0.32, 0.46], lunge: [0.2, 0.3], batter: [0.2, 0.36], thresh: [0.24, 0.42], hex: [0.3, 0.36] };
SHOT.cast = 0.36;
SHOT.hex = 0.36;
SHOT.bolt = 0.36;
SHOT.loose = 0.42;
SHOT.nip = 0.24;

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
// When each sweep of the granite maul starts and finishes. It hits halfway, as it passes them.
const SWEEPS = { pound: [[0.28, 0.48]], maul: [[0.14, 0.3], [0.36, 0.52]] };
// How far round it is, from 0 on their right to 1 on their left
function sweptBy(kind, t) {
  return SWEEPS[kind].reduce((at, [from, to], i) => {
    const u = Math.max(0, Math.min(1, (t - from) / (to - from)));
    return at + (i % 2 ? -1 : 1) * u * u * (3 - 2 * u);
  }, 0);
}
// Which way across the screen something held out level points then: right and
// down, each up to 1. The ground is seen at a slant, so less up and down.
function levelOut(dir, u) {
  const facing = { right: 0, left: 0, down: 90, up: 270 }[dir] ?? 90; // Left is right in a mirror.
  const turn = ((facing + 110 - 220 * u) * Math.PI) / 180;
  return [Math.cos(turn), Math.sin(turn) * 0.55 - 0.12];
}
function sweep(kind, t, dir) {
  if (t < 0.05 || t > 0.74) return withRight(dir, [2, 25, 5, 30], [[2, 6], [5, 11]], {});
  const u = sweptBy(kind, t);
  const [right, down] = levelOut(dir, u);
  const way = dir === "down" ? -1 : 1;
  const along = (...stops) => (u < 0.5 ? between(stops[0], stops[1], u * 2) : between(stops[1], stops[2], u * 2 - 1));
  const main = dir === "up" ? along([-0.5, 22, -1, 27], [2, 18, 9, 17], [3, 20, 15, 20]) : along([1, 23, 2, 27], [3, 25, 12, 29], [4, 24, 18, 26]);
  const reach = along([[0, 6], [3, 10]], [[6, 4], [12, 7]], [[5, 3], [10, 4]]);
  const pose = withRight(dir, main, reach, {
    lean: (Math.atan2(right * way, -down) * 180) / Math.PI,
    long: Math.max(0.5, Math.hypot(right, down)),
    bob: 1 + Math.round(Math.sin(Math.PI * u)),
  });
  // The other hand is on the haft too.
  const i = dir === "up" || dir === "left" ? 0 : 1;
  pose.arms[i] = [3, main[1], 24 - main[2], main[3] + 1];
  pose.reach[i] = [[4, 5], [reach[1][0] - 3, reach[1][1] + 1]];
  return pose;
}
// Facing away, it comes up and over instead, so as to end on whoever is ahead.
// Both hands behind the bulwark, moved that far across, down and ahead of where it is carried
function bulwark(dir, across, down, ahead, lift, bob) {
  const pose = withRight(dir, [3, 25, 8 + across, 29 + down], [[4, 4], [8 + ahead, 8 + (dir === "up" || dir === "down" ? 0 : down)]], { lean: { up: 5, down: 5 }[dir] ?? 4, lift, bob });
  const i = dir === "up" || dir === "left" ? 0 : 1;
  pose.arms[i] = [3, 25, 17 - across, 29 + down];
  pose.reach[i] = [[4, 5], [6 + ahead, 9 + (dir === "up" || dir === "down" ? 0 : down)]];
  return pose;
}
const OVERHEAD = { up: [[-0.5, 21, -1, 26], [2, 14, 6, 7]], front: [[1, 13, 5, 5], [3, 25, 13, 29]], side: [[[-2, -6], [2, -12]], [[6, 3], [12, 6]]] };
Object.assign(POSES, {
  stab: (t, dir) => swingPose("stab", t, dir, { up: [[1, 23, 4, 23], [2, 14, 7, 8]], front: [[0.5, 22, 2, 18], [3, 25, 12, 30]], side: [[[-4, 5], [-1, 5]], [[7, 1], [14, 1]]], lean: { up: [0, 0], down: [180, 180], side: [88, 88] } }),
  jab: (t, dir) => POSES.stab(t, dir),
  pierce: (t, dir) => POSES.stab(t, dir),
  hew: (t, dir) => swingPose("hew", t, dir, { ...OVERHEAD, lean: { up: [110, 0], down: [-15, 185], side: [-45, 106] } }),
  loose: (t, dir) => archer(dir, drawnBack(t, 0.08, SHOT.loose)),
  nip: (t, dir) => archer(dir, drawnBack(t, 0.04, SHOT.nip)),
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
  hex: (t, dir) => POSES.cast(t, dir),
  // Held nearer the middle, as a spear is long
  lunge: (t, dir) => ({ ...POSES.stab(t, dir), long: t < 0.05 || t > 0.72 ? 1 : 0.55 }),
  thresh: (t, dir) => swingPose("thresh", t, dir, { ...OVERHEAD, lean: { up: [125, 0], down: [-30, 190], side: [-60, 100] }, bob: 3 }),
  // Both of Torag's hammers, up and down together
  batter(t, dir) {
    const u = swungBy("batter", t);
    if (t < 0.05 || t > 0.66) return { dir };
    const arm = between([1, 13, 5, 5], dir === "up" ? [-0.5, 24, -1, 31] : [3, 25, 12, 30], u);
    const reach = between([[2, -6], [4, -13]], [[6, 3], [12, 6]], u);
    return { dir, arms: [arm, arm], reach: [reach, reach], bob: Math.round(3 * u), lift: u < 0.5 ? 2 : 0, over: true };
  },
  flick: (t, dir) => POSES.whip(t, dir),
  bolt: (t, dir) => POSES.zaryte(t + SHOT.zaryte - SHOT.bolt, dir),
  // The granite maul: one wide sweep from side to side, and as its special attack
  // two back to back, there and straight back again
  pound: (t, dir) => sweep("pound", t, dir),
  maul: (t, dir) => sweep("maul", t, dir),
  clobber: (t, dir) => swingPose("clobber", t, dir, { ...OVERHEAD, lean: { up: [110, 0], down: [-18, 188], side: [-45, 104] }, bob: 3 }),
  // The warhammer's: whirled right round overhead first, then brought down
  warhammer(t, dir) {
    if (t < 0.05 || t > 0.76) return withRight(dir, [2, 25, 5, 30], [[2, 6], [5, 11]], {});
    const whirl = Math.max(0, Math.min(1, (t - 0.06) / 0.32));
    if (whirl < 1) {
      const sway = Math.sin(whirl * 2 * Math.PI);
      return withRight(dir, [1, 12, 5 + 2 * sway, 4], [[1 + sway, -6], [2 + 3 * sway, -13]], { lean: (dir === "up" ? 110 : -45) + (dir === "up" ? -360 : 360) * whirl, lift: Math.round(4 * whirl) });
    }
    return swingPose("warhammer", t, dir, { ...OVERHEAD, lean: { up: [110, -2], down: [-45, 192], side: [-45, 112] }, bob: 5, lift: 4 });
  },
  shove(t, dir) {
    const out = swungBy("shove", t) * (1 - Math.max(0, Math.min(1, (t - 0.5) / 0.14)));
    return bulwark(dir, 1.5 * out, dir === "up" ? -4 * out : 5 * out, 10 * out, 0, out > 0.5 ? 1 : 0);
  },
  // Dinh's: heaved up, then slammed into the ground so that it shakes everyone near
  dinhs(t, dir) {
    const up = Math.max(0, Math.min(1, (t - 0.06) / 0.2)) * (1 - swungBy("dinhs", t));
    const down = swungBy("dinhs", t) * (1 - Math.max(0, Math.min(1, (t - 0.66) / 0.12)));
    return bulwark(dir, 0, -13 * up + 4 * down, 3 * down, up > 0.6 ? 5 : 0, down > 0.6 ? 4 : 0);
  },
});

// What the blade leaves in the air: how wide, how thick, its colours, and
// whether it comes down from overhead or goes across
const TRAILS = {
  batter: { out: 36, thick: 13, colors: ["#45453f", "#a3a39b", "#f0f0ea"] },
  thresh: { out: 38, thick: 8, colors: ["#3f3c28", "#a8a590", "#f4f2e2"] },
  clobber: { out: 36, thick: 11, colors: ["#6e0f08", "#d1301c", "#ffd9cc"] },
  warhammer: { out: 40, thick: 15, colors: ["#7d1209", "#ff5a36", "#ffe9b0"] },
  hack: { out: 37, thick: 8, colors: ["#5c1784", "#c04dff", "#ffe6ff"] },
  slice: { out: 36, thick: 7, colors: ["#6a6a76", "#d8dce6", "#ffffff"], across: true },
  heave: { out: 43, thick: 11, colors: ["#7a5a1c", "#e6c65a", "#fff8d8"] },
  cleave: { out: 44, thick: 14, colors: ["#2c3a30", "#8fae98", "#f2fff4"] },
  hew: { out: 36, thick: 10, colors: ["#5e0f08", "#d1402a", "#ffd9cc"] },
  peck: { out: 34, thick: 6, colors: ["#5f5a3a", "#d9cf9a", "#fffbe0"] },
};
function drawBasic(c, kind, seconds, x, y, size, dir) {
  if (kind === "rake") drawRake(c, seconds, x, y, size, dir);
  if (kind in SWEEPS) drawSweeps(c, kind, seconds, x, y, size, dir);
  if (kind === "warhammer") drawShatter(c, seconds, x, y, size, dir);
  if (kind === "dinhs") drawBash(c, seconds, x, y, size);
  if (kind === "shove") drawShove(c, seconds, x, y, size, dir);
  if (kind === "stab") drawStab(c, seconds, x, y, size, dir);
  if (kind === "jab") drawStab(c, seconds, x, y, size, dir, ["#8c170b", "#f0c0b4", "#d1402a", "#ffd9cc"]);
  if (kind === "pierce") drawStab(c, seconds, x, y, size, dir, ["#3c4a42", "#c9d6cc", "#d8b23c", "#fff0b0"]);
  if (kind === "lunge") drawStab(c, seconds, x, y, size, dir, ["#2f3a3a", "#b9c6c4", "#c2a950", "#f2ecd0"]);
  if (kind === "fang") drawFangs(c, seconds, x, y, size, dir);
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
  if (["cleave", "peck", "clobber", "hew", "batter", "thresh"].includes(kind) && since >= 0 && since < 1) {
    const [dx, dy] = { left: [-34, 38], right: [34, 38], up: [6, -12], down: [-4, 52] }[dir] ?? [-4, 52];
    c.globalAlpha = see * (1 - since);
    for (let i = 0; i < 12; i++) {
      const off = (i - 5.5) * (1.5 + since * 3);
      const high = Math.sin(Math.min(1, since * 1.2) * Math.PI) * (5 + (i % 4) * 4);
      box((kind !== "peck" ? ["#8a7a5c", "#c9b48a", "#5f5240"] : ["#ffd23f", "#fff6c0", "#ff9a2e"])[i % 3], x + (16 + dx + off) * size, y + (dy - high) * size, (kind !== "peck" ? 3 : 2) * size, (kind !== "peck" ? 3 : 2) * size);
    }
  }
  c.globalAlpha = see;
}
// The dagger's stab: a streak straight ahead, with a drop of its poison. The harpoon's has other colours.
function drawStab(c, seconds, x, y, size, dir, [edge, middle, drop, light] = ["#2c8a28", "#e6f0d8", "#3fd13a", "#b6ff8a"]) {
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
  for (const [wide, color] of [[4, edge], [2.6, middle], [1.2, "#ffffff"]]) poly(color, at(near, 0), at((near + far) / 2, -wide), at(far, 0), at((near + far) / 2, wide));
  for (let i = 0; i < 6; i++) box(i % 2 ? drop : light, ...at(far + age * (4 + (i % 3) * 4), Math.sin(i * 2.4) * (2 + age * 8)), 2 * size, 2 * size);
  c.globalAlpha = see;
}
// Osmumten's fang: a wavy golden streak, and two great fangs that close on whoever is ahead
function drawFangs(c, seconds, x, y, size, dir) {
  const { poly, box } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const [from, lands] = SWINGS.fang;
  const see = c.globalAlpha;
  const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir] ?? [0, 1];
  const shut = Math.max(0, Math.min(1, (t - from + 0.12) / (lands - from + 0.12)));
  const fade = 1 - Math.max(0, (t - lands) / 0.24);
  if (shut <= 0 || fade <= 0) return;
  // Above and below them, whichever way they are
  const [mx, my] = [x + (16 + dx * 32) * size, y + (22 + dy * 32) * size];
  c.globalAlpha = see * fade * Math.min(1, shut * 2);
  for (const way of [-1, 1]) {
    const at = (a, b) => [mx + a * size, my + way * (b + 20 * (1 - shut * shut)) * size];
    for (const side of [-1, 1]) {
      poly("#6b4a10", at(side * 4, 25), at(side * 15, 23), at(side * 13, 10), at(side * 6, -3), at(side * 6, 10));
      poly("#e2bc4a", at(side * 5.5, 23), at(side * 13.4, 21.6), at(side * 11.6, 10), at(side * 6.6, 0), at(side * 7.4, 10));
      poly("#fff3c4", at(side * 10, 21), at(side * 13, 20.5), at(side * 11, 10), at(side * 7.5, 2), at(side * 9.6, 10));
    }
  }
  const age = (t - from) / 0.3;
  if (age > 0 && age < 1) {
    const [ox, oy] = { left: [2, 24], right: [30, 24], up: [25, 8], down: [10, 36] }[dir] ?? [10, 36];
    const point = (along, off) => [x + (ox + dx * along - dy * off) * size, y + (oy + dy * along + dx * off) * size];
    const far = 40 * Math.min(1, age * 3);
    c.globalAlpha = see * (1 - age);
    for (const [wide, color] of [[5, "#6b4a10"], [3.2, "#e2bc4a"], [1.4, "#ffffff"]]) {
      const edge = [0, 0.2, 0.4, 0.6, 0.8].map((n, i) => [n * far, (i % 2 ? 2.6 : -2.6) * (far / 40)]);
      poly(color, ...edge.map(([a, w]) => point(a, w - wide * (1 - a / 60))), point(far, 0), ...edge.reverse().map(([a, w]) => point(a, w + wide * (1 - a / 60))));
    }
  }
  const since = (t - lands) / 0.24;
  if (since >= 0) {
    c.globalAlpha = see * (1 - since);
    for (let i = 0; i < 12; i++) {
      const turn = (i / 12) * 2 * Math.PI;
      const out = 5 + since * (14 + (i % 3) * 5);
      box(["#ffe9a0", "#e2bc4a", "#a83232"][i % 3], mx + Math.cos(turn) * out * size, my + Math.sin(turn) * out * size, 2.5 * size, 2.5 * size);
    }
  }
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
// The ancient staff's bolt of ice, which breaks over them, or the dark one from Ahrim's
function drawIceBolt(c, seconds, x, y, tx, ty, size, dir, special, kind = "cast") {
  const { box, poly } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const { u, at, to } = flying(kind, t, x, y, tx, ty, size, dir, 4);
  const see = c.globalAlpha;
  const dark = kind === "hex";
  const colors = dark ? ["#e2c6ff", "#9a4fd8", "#4d1f7a"] : ["#e8faff", "#7fd0f5", "#3f8fd0"];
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
    for (const [grow, color] of [[1.25, dark ? "#35105c" : "#2a6fb0"], [1, dark ? "#a862e0" : "#9fe0ff"], [0.5, "#ffffff"]]) poly(color, [px + dx * 11 * grow, py + dy * 11 * grow], [px - dy * 4 * grow, py + dx * 4 * grow], [px - dx * 8 * grow, py - dy * 8 * grow], [px + dy * 4 * grow, py - dx * 4 * grow]);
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

// Where a blow lands, in the picture's own pixels, by the way they face
const STRUCK = { left: [-16, 30], right: [48, 30], up: [16, -2], down: [16, 62] };
// The maul: the air it sweeps aside, then a crack of stone on whoever it meets
function drawSweeps(c, kind, seconds, x, y, size, dir) {
  const { poly, box, line } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const see = c.globalAlpha;
  const hard = kind === "maul";
  const mirror = dir === "left" ? -1 : 1;
  const point = (u, r) => {
    const [right, down] = levelOut(dir, u);
    return [x + (16 + right * mirror * r) * size, y + (27 + down * r) * size];
  };
  SWEEPS[kind].forEach(([from, to], i) => {
    const swept = Math.abs(sweptBy(kind, Math.min(t, to)) - (i % 2));
    const fade = t < from ? 0 : 1 - Math.max(0, t - to) / 0.12;
    if (swept > 0 && fade > 0) {
      const steps = 24;
      (hard ? ["#4a4a46", "#c6c6c0", "#ffffff"] : ["#4a4a46", "#a9a9a3", "#f0f0ea"]).forEach((color, k) => {
        const thick = (hard ? 15 : 11) * [1, 0.6, 0.25][k];
        const wide = (n) => thick * Math.sin(Math.PI * Math.min(1, (n / swept) * 0.92));
        for (let s = 0; s < steps * swept; s++) {
          const [n, m] = [s / steps, Math.min(swept, (s + 1) / steps)];
          const [a, b] = i % 2 ? [1 - n, 1 - m] : [n, m];
          c.globalAlpha = see * fade * (0.1 + 0.7 * (n / swept));
          poly(color, point(a, 38), point(b, 38), point(b, 38 - wide(m)), point(a, 38 - wide(n)));
        }
      });
    }
    const age = (t - MOVES[kind][i]) / (hard ? 0.3 : 0.22);
    if (age < 0 || age >= 1) return;
    // A flash where it lands, and chips knocked on in the way it was going
    const [a, b] = STRUCK[dir] ?? STRUCK.down;
    const [px, py] = [x + a * size, y + b * size];
    const on = { right: [0, -1], left: [0, -1], up: [-1, 0], down: [1, 0] }[dir] ?? [1, 0];
    const push = i % 2 ? -1 : 1;
    if (age < 0.4) {
      c.globalAlpha = see * (1 - age / 0.4);
      for (let k = 0; k < 8; k++) {
        const turn = (k * Math.PI) / 4 + 0.2;
        const [near, far] = [3 + age * 14, (hard ? 9 : 6) + age * (hard ? 34 : 22)];
        line(k % 2 ? "#ffffff" : "#c6c6c0", px + Math.cos(turn) * near * size, py + Math.sin(turn) * near * size, px + Math.cos(turn) * far * size, py + Math.sin(turn) * far * size, (hard ? 2.2 : 1.5) * size);
      }
    }
    c.globalAlpha = see * (1 - age);
    for (let k = 0; k < (hard ? 12 : 6); k++) {
      const spread = Math.cos(k * 2.4) * (4 + age * 14);
      const flown = age * (10 + (k % 4) * 6) * push;
      const up = Math.sin(Math.min(1, age * 1.2) * Math.PI) * (5 + (k % 5) * 4);
      const big = 2 + (k % 2);
      const [cx, cy] = [px + (spread + on[0] * flown) * size, py + (on[1] * flown * 0.5 - up) * size];
      box("#2a2a28", cx - 0.7 * size, cy - 0.7 * size, (big + 1.4) * size, (big + 1.4) * size);
      box(["#a9a9a3", "#7a7a75", "#d8d8d2"][k % 3], cx, cy, big * size, big * size);
    }
  });
  c.globalAlpha = see;
}
// The warhammer: sparks drawn to it as it whirls, then armour flying to pieces
function drawShatter(c, seconds, x, y, size, dir) {
  const { box, poly, line } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const see = c.globalAlpha;
  const hit = SPEC_HITS.warhammer[0];
  if (t > 0.06 && t < 0.4) {
    // A ring of fire round their head, following the whirl
    const turned = (t - 0.06) / 0.32;
    const way = dir === "up" || dir === "left" ? -1 : 1;
    for (let k = 0; k < 16; k++) {
      const turn = (-2.2 + turned * 6.28 - k * 0.12) * way;
      c.globalAlpha = see * (1 - k / 16);
      box(k % 2 ? "#ff5a36" : "#ffcf4a", x + (16 + Math.cos(turn) * 27) * size, y + (2 + Math.sin(turn) * 12) * size, (4 - k * 0.15) * size, (4 - k * 0.15) * size);
    }
  }
  const age = (t - hit) / 0.42;
  if (age >= 0 && age < 1) {
    const [a, b] = STRUCK[dir] ?? STRUCK.down;
    const at = (dx, dy) => [x + (a + dx) * size, y + (b - 4 + dy) * size];
    if (age < 0.4) {
      c.globalAlpha = see * (1 - age / 0.4);
      for (let i = 0; i < 10; i++) {
        const turn = (i * Math.PI) / 5;
        line(i % 2 ? "#ffcf4a" : "#ff5a36", ...at(Math.cos(turn) * (5 + age * 30), Math.sin(turn) * (5 + age * 30)), ...at(Math.cos(turn) * (13 + age * 50), Math.sin(turn) * (13 + age * 50)), 2.4 * size);
      }
    }
    c.globalAlpha = see * (1 - age ** 2);
    for (let i = 0; i < 11; i++) {
      // Plates, tumbling as they fall
      const turn = i * 2.4 + age * 7;
      const [px, py] = at(Math.cos(i * 2.4) * (4 + age * 27), Math.sin(i * 1.7) * 9 - Math.sin(Math.min(1, age * 1.2) * Math.PI) * 14 + age * age * 20);
      const corner = (d, r) => [px + Math.cos(turn + d) * r * size, py + Math.sin(turn + d) * r * size];
      poly("#2c2c33", corner(0, 5.4), corner(1.9, 4.4), corner(3.4, 5), corner(4.9, 3.6));
      poly(["#c9c9d6", "#8f8fa2", "#e0b84a"][i % 3], corner(0, 4), corner(1.9, 3.2), corner(3.4, 3.7), corner(4.9, 2.5));
    }
  }
  c.globalAlpha = see;
}
// Dinh's: its eye lights up, then a wave goes out along the ground all round
function drawBash(c, seconds, x, y, size) {
  const { box, line } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const see = c.globalAlpha;
  if (t > 0.1 && t < 0.4) {
    c.globalAlpha = see * Math.min(1, (t - 0.1) / 0.15);
    for (let i = 0; i < 10; i++) {
      const left = 1 - (((t - 0.1) * 5 + i / 10) % 1);
      box(i % 2 ? "#b8dc5c" : "#e6ffb0", x + (16 + Math.cos(i * 2.4) * left * 24) * size, y + (12 + Math.sin(i * 2.4) * left * 22) * size, 2 * size, 2 * size);
    }
  }
  const age = (t - SPEC_HITS.dinhs[0]) / 0.46;
  if (age >= 0 && age < 1) {
    for (const [late, color, wide] of [[0, "#4d5c5d", 6], [0, "#b8dc5c", 3.4], [0.14, "#e6ffb0", 2]]) {
      const out = (age - late) * 58;
      if (out <= 4) continue;
      c.globalAlpha = see * (1 - age) ** 0.8;
      const at = (i) => [x + (16 + Math.cos((i * Math.PI) / 14) * out) * size, y + (45 + Math.sin((i * Math.PI) / 14) * out * 0.55) * size];
      for (let i = 0; i < 28; i++) line(color, ...at(i), ...at(i + 1), wide * size);
    }
    c.globalAlpha = see * (1 - age);
    for (let i = 0; i < 20; i++) {
      const turn = (i / 20) * 2 * Math.PI;
      const out = 10 + age * 40;
      box(["#6f8285", "#8a7a5c", "#c9b48a"][i % 3], x + (16 + Math.cos(turn) * out) * size, y + (45 + Math.sin(turn) * out * 0.55 - Math.sin(age * Math.PI) * (6 + (i % 4) * 5)) * size, 3 * size, 3 * size);
    }
  }
  c.globalAlpha = see;
}
// And just a push with it: a few short lines ahead of it
function drawShove(c, seconds, x, y, size, dir) {
  const { line } = pen(c);
  const age = (seconds / SPEC_SECONDS - SWINGS.shove[1] + 0.04) / 0.22;
  if (age < 0 || age >= 1) return;
  const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir] ?? [0, 1];
  const [ox, oy] = { left: [-12, 24], right: [44, 24], up: [16, -4], down: [16, 52] }[dir] ?? [16, 52];
  const see = c.globalAlpha;
  c.globalAlpha = see * (1 - age);
  for (const off of [-11, -4, 4, 11]) {
    const at = (along) => [x + (ox + dx * along - dy * off) * size, y + (oy + dy * along + dx * off) * size];
    line("#d8e4e4", ...at(age * 9), ...at(4 + age * 15 - Math.abs(off) * 0.3), 2 * size);
  }
  c.globalAlpha = see;
}
// A crossbow bolt. The special one is wrapped in purple, and bursts in a cross.
function drawBolt(c, seconds, x, y, tx, ty, size, dir, special) {
  const { box, line, poly, oval } = pen(c);
  const kind = special ? "zaryte" : "bolt";
  const t = seconds / SPEC_SECONDS;
  const { u, at, to, far: whole } = flying(kind, t, x, y, tx, ty, size, dir, 2);
  const see = c.globalAlpha;
  if (special && t > 0.08 && u < 0) {
    const near = (t - 0.08) / (SHOT.zaryte - 0.08);
    const [px, py] = at(0);
    c.globalAlpha = see * near;
    for (let i = 0; i < 14; i++) {
      const left = 1 - ((near * 1.8 + i / 14) % 1);
      box(["#d06be8", "#8a2fb0", "#ffffff"][i % 3], px + Math.cos(i * 2.4 + near * 5) * left * 22 * size, py + Math.sin(i * 2.4 + near * 5) * left * 22 * size, 2 * size, 2 * size);
    }
    const r = near * 4 * size;
    oval("#d06be8", px - r, py - r, 2 * r, 2 * r);
  } else if (u >= 0 && u < 1) {
    const [px, py] = at(u);
    const [qx, qy] = at(u - 0.02);
    const far = Math.hypot(px - qx, py - qy) || 1;
    const [dx, dy] = [((px - qx) / far) * size, ((py - qy) / far) * size];
    if (special) {
      // Two strands winding round it
      for (let k = 1; k < 16 && k * 4 < u * whole + 8; k++) {
        c.globalAlpha = see * (1 - k / 16);
        for (const way of [-1, 1]) {
          const off = Math.sin(k * 0.9 + t * 40) * 6 * way;
          box(way > 0 ? "#d06be8" : "#7a26a0", px - dx * k * 4 - dy * off, py - dy * k * 4 + dx * off, 3 * size, 3 * size);
        }
      }
      c.globalAlpha = see;
      line("#8a2fb0", px - dx * 16, py - dy * 16, px, py, 6 * size);
    }
    line("#3a3440", px - dx * 13, py - dy * 13, px, py, 3 * size);
    line("#b9b2c0", px - dx * 12, py - dy * 12, px, py, 1.2 * size);
    poly(special ? "#ffe6ff" : "#d8d2e0", [px + dx * 7, py + dy * 7], [px - dy * 3, py + dx * 3], [px + dy * 3, py - dx * 3]);
  } else if (u >= 1) {
    const age = (t - MOVES[kind][0]) / (special ? 0.36 : 0.2);
    c.globalAlpha = see * Math.max(0, 1 - age);
    if (age < 1 && special) {
      for (let i = 0; i < 8; i++) {
        const turn = (i * Math.PI) / 4;
        const out = (i % 2 ? 14 : 27) * Math.min(1, age * 3) * size;
        poly(i % 2 ? "#8a2fb0" : "#d06be8", [to[0] + Math.cos(turn) * out, to[1] + Math.sin(turn) * out], [to[0] + Math.cos(turn + 1.57) * 4 * size, to[1] + Math.sin(turn + 1.57) * 4 * size], [to[0] - Math.cos(turn + 1.57) * 4 * size, to[1] - Math.sin(turn + 1.57) * 4 * size]);
      }
      const r = 6 * (1 - age) * size;
      oval("#ffe6ff", to[0] - r, to[1] - r, 2 * r, 2 * r);
    } else if (age < 1) for (let i = 0; i < 8; i++) box(i % 2 ? "#d8d2e0" : "#8d8498", to[0] + Math.cos(i * 0.785) * age * 13 * size, to[1] + Math.sin(i * 0.785) * age * 13 * size, 2 * size, 2 * size);
  }
  c.globalAlpha = see;
}
