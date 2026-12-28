"use strict";
// Skill capes, and emotes: how each one moves, and what appears around it.

// In the order of CAPE_NAMES in characters.js. icon: seven rows of seven.
// pose is one from POSES. The cape's emote has its picture, or else its icon,
// go "round" you, "rise", "burst" out, "rain" down or hang "above" you.
const CAPES = {
  Attack: { color: "#8e2a20", trim: "#e0b83a", icon: "X.....X|XX...XX|.XX.XX.|..XXX..|.XXXXX.|XX...XX|X.....X", pose: "slash", picture: "melee", way: "round" },
  Strength: { color: "#1f7a4d", trim: "#d8e0d0", icon: "X.X.X.X|X.X.X.X|XXXXXXX|X....XX|XXXXXXX|.XXXXX.|..XXXX.", pose: "raise", picture: "boulder", way: "above" },
  Defence: { color: "#5f7fc0", trim: "#e9e4d4", icon: "XXXXXXX|X..X..X|X..X..X|XXXXXXX|X..X..X|.X.X.X.|..XXX..", pose: "guard", way: "round" },
  Ranged: { color: "#3f6b2a", trim: "#d9c08a", icon: "XXXX...|X...X..|X.X..X.|X..XXXX|X....X.|......X|.......", pose: "aim", picture: "ranged", way: "burst" },
  Prayer: { color: "#ddd8c8", trim: "#e0b83a", icon: "...X...|...X...|XXXXXXX|...X...|...X...|...X...|...X...", pose: "pray", way: "rise" },
  Magic: { color: "#3b3fa8", trim: "#6fd3ff", icon: "...X...|...XX..|.XXXXX.|..XXXX.|.XXXXXX|XXXXXXX|.......", pose: "raise", picture: "magic", way: "round" },
  Runecraft: { color: "#8f8a96", trim: "#e0903a", icon: ".XXXXX.|XX...XX|X.X.X.X|X..X..X|X.X.X.X|XX...XX|.XXXXX.", pose: "raise", way: "round" },
  Hitpoints: { color: "#c9c4b8", trim: "#c0392b", icon: ".XX.XX.|XXXXXXX|XXXXXXX|XXXXXXX|.XXXXX.|..XXX..|...X...", pose: "cheer", way: "rise" },
  Crafting: { color: "#7a5230", trim: "#d9b64c", icon: ".XXXXX.|X.....X|XXXXXXX|.XXXXX.|..XXX..|...X...|.......", pose: "juggle", way: "round" },
  Mining: { color: "#5a6f80", trim: "#c9a24c", icon: ".XXXX..|XX.XXX.|X..XXXX|..XX.XX|.XX...X|XX.....|X......", pose: "chop", picture: "ore", way: "burst" },
  Smithing: { color: "#4a4a52", trim: "#e0b83a", icon: "XXXXX..|XXXXXX.|XXXXXX.|..XX...|..XX...|..XX...|..XX...", pose: "chop", picture: "hammer", way: "above" },
  Fishing: { color: "#4f86b0", trim: "#f0e2b8", icon: ".......|..XXX.X|.XXXXXX|X.XXXX.|.XXXXXX|..XXX.X|.......", pose: "raise", picture: "shark", way: "above" },
  Cooking: { color: "#6b2f6b", trim: "#e67e22", icon: ".X..X..|..X..X.|.X..X..|.......|XXXXXXX|.XXXXX.|.XXXXX.", pose: "juggle", picture: "lobster", way: "round" },
  Firemaking: { color: "#c96a1e", trim: "#ffd23f", icon: "...X...|..XX...|..XXX..|.XXXXX.|XXX.XXX|XX...XX|.XXXXX.", pose: "raise", picture: "flame", way: "rise" },
  Woodcutting: { color: "#8a5f36", trim: "#5fae4a", icon: "..XXX..|.XXXXX.|XXXXXXX|.XXXXX.|...X...|...X...|..XXX..", pose: "chop", picture: "logs", way: "burst" },
  Agility: { color: "#2f3f86", trim: "#c0392b", icon: "....XX.|..X.XX.|.XXXX..|X.XXX.X|..XX.X.|.XX.X..|XX...X.", pose: "flip", way: "burst" },
  Herblore: { color: "#2c6a34", trim: "#f0e2b8", icon: "..XXX..|...X...|..XXX..|.X...X.|XXXXXXX|XXXXXXX|.XXXXX.", pose: "drink", way: "rise" },
  Thieving: { color: "#6a4a86", trim: "#2a2430", icon: ".......|.......|XXXXXXX|X.XXX.X|XXX.XXX|.X...X.|.......", pose: "sneak", way: "burst" },
  Fletching: { color: "#1f6f73", trim: "#e0b83a", icon: "...XXXX|....XXX|...X.XX|X.X...X|XX.....|XXX....|.XXX...", pose: "juggle", way: "rain" },
  Slayer: { color: "#2a2a30", trim: "#c0392b", icon: ".XXXXX.|XXXXXXX|X..X..X|X..X..X|XXX.XXX|.XXXXX.|.X.X.X.", pose: "slash", way: "round" },
  Farming: { color: "#3f8a3a", trim: "#d9b45a", icon: ".XX.XX.|XXX.XXX|XXXXXXX|.XXXXX.|...X...|...X...|..XXX..", pose: "raise", way: "rise" },
  Construction: { color: "#c2a878", trim: "#7a4f28", icon: "...X...|..XXX..|.XXXXX.|XXXXXXX|.XX.XX.|.XX.XX.|.XX.XX.", pose: "chop", way: "above" },
  Hunter: { color: "#7d6a4a", trim: "#e9e1cf", icon: "..X.X..|X.X.X.X|X.....X|..XXX..|.XXXXX.|.XXXXX.|..X.X..", pose: "sneak", way: "round" },
  Sailing: { color: "#26608f", trim: "#f4f1e8", icon: "...X...|...XX..|...XXX.|...XXXX|...X...|XXXXXXX|.XXXXX.", pose: "sway", way: "above" },
  "Max Cape": { color: "#1d1a26", trim: "#ffcf4a", hem: ["#e0463a", "#ff9a2e", "#ffe04a", "#5fd13a", "#4fc3ff", "#6d7dff", "#d06bff"], particles: "sparkles", icon: "X..X..X|XX.X.XX|XXXXXXX|XXXXXXX|.XXXXX.|.......|.XXXXX.", pose: "cheer", way: "round" },
  "Fire Cape": { color: "#a8280f", trim: "#ff9a2e", icon: "...X...|..XX...|..XXX..|.XXXXX.|XXX.XXX|XX...XX|.XX.XX.", pose: "raise", picture: "flame", way: "burst", molten: true, particles: "embers" },
  "Achievement Cape": { color: "#cbd4d2", trim: "#93a6c6", collar: "#1f7a3c", badge: { Y: "#dcd77a", G: "#2f9a3a", N: "#1d1a72" }, pose: "raise", way: "rise" },
  "Quest Cape": { color: "#9a99a6", trim: "#74737f", collar: "#4f7f9c", badge: { Y: "#d8cf5a", G: "#4a9ad8", N: "#1d1a72" }, pose: "cheer", way: "round" },
  // The gods' have torn hems. sign: the colour of their symbols.
  "Imbued Saradomin cape": { color: "#1d3496", trim: "#c9ccd6", collar: "#e4e6ec", torn: true, sign: "#eef0f6", icon: "...X...|...X...|..XXX..|XXXXXXX|..XXX..|...X...|...X...", pose: "pray", way: "rise" },
  "Imbued Guthix cape": { color: "#0f6a2e", trim: "#1f6f86", collar: "#2f8aa3", torn: true, sign: "#3aa3bd", icon: ".....X.|....XX.|...XXX.|..XXXX.|.XXXXX.|.XXXXX.|..XXX..", pose: "sway", way: "round" },
  "Imbued Zamorak cape": { color: "#2e2c30", trim: "#8f1a12", collar: "#b3241a", torn: true, sign: "#cf2c1e", icon: "X.....X|XX...XX|XX...XX|XXX.XXX|.XXXXX.|..XXX..|...X...", pose: "slash", way: "burst" },
  // From the PvP arena's own teacher, with the sign of Zaros
  "Pete Kayer cape": { color: "#302d30", trim: "#54337a", collar: "#6a4392", torn: true, sign: "#8a5cb8", icon: "X.....X|.XXXXX.|.XX.XX.|.X.X.X.|.XX.XX.|.XXXXX.|X.....X", pose: "guard", way: "round" },
  // A pack instead of a cape, which drawPack in characters.js draws
  "Ava's assembler": { color: "#86b0c4", trim: "#5a4326", collar: "#c4c2b6", pack: true, pose: "aim", way: "burst" },
  // A tear in the world, which drawVoidCape in characters.js draws
  "Void cape": { color: "#07040f", trim: "#c04bff", collar: "#7a18c4", rift: true, particles: "shards", pose: "raise", way: "round" },
  // Black rock with lava in every crack, which drawLava in characters.js draws
  "Infernal cape": { color: "#1b191a", trim: "#37332f", collar: "#4a4646", torn: true, lava: true, pose: "raise", picture: "flame", way: "burst", particles: "embers" },
  // On the back instead of a cape. drawQuiver in characters.js draws it.
  "Dizana's quiver": { color: "#2f6480", trim: "#5a3a30", collar: "#d9a92c", quiver: true, pose: "aim", way: "burst" },
};
const capeOf = (outfit) => CAPES[CAPE_NAMES[outfit.cape]];

function drawIcon({ box }, icon, color, x, y, size = 1) {
  icon.split("|").forEach((row, i) => [...row].forEach((on, j) => on === "X" && box(color, x + j * size, y + i * size, size, size)));
}

// The compass on the two finest: a gold rim, the colour behind, and a dark star
const BADGE = "...YYY...|.YYGNGYY.|.YNGNGNY.|YGGNNNGGY|YNNNNNNNY|YGGNNNGGY|.YNGNGNY.|.YYGNGYY.|...YYY...";
function drawBadge({ box }, colors, x, y, size = 1) {
  BADGE.split("|").forEach((row, i) => [...row].forEach((c, j) => c !== "." && box(colors[c], x + j * size, y + i * size, size, size)));
}

// The emotes anyone can do, as in EMOTES in game.py. "cape" comes after them.
const EMOTES = {
  wave: "Wave", bow: "Bow", cheer: "Cheer", clap: "Clap", laugh: "Laugh", cry: "Cry",
  think: "Think", angry: "Angry", dance: "Dance", jig: "Jig", spin: "Spin", headbang: "Headbang",
};

// The one with the energy drink goes through once: when, in seconds, the can is opened, is at their lips, is
// empty, is crushed against their forehead and is held up, and how long it all takes, as EMOTE_LENGTH in game.py
const ENERGY = { open: 0.9, drink: 1.8, empty: 3.8, crush: 4.3, up: 4.9, long: 6 };
// Where the can is: its top, and which way its bottom is from there
function canAt(seconds) {
  const { open, drink, empty, crush, up } = ENERGY;
  if (seconds < open + 0.4) return { top: [14, 17], down: [0, 1] };
  if (seconds < drink) return { top: [15, 17], down: [-0.35, 0.94] };
  if (seconds < empty) return { top: [16, 17], down: [-0.62, -0.78 + 0.04 * Math.sin(seconds * 4 * Math.PI)] };
  if (seconds < crush) return { top: [-1, 3], down: [0.2, 0.98] };
  if (seconds < up) return { top: [16, 5], down: [0, 1], crushed: true };
  return { top: [2 + Math.sin(seconds * 24) * 0.6, -3], down: [0, 1], crushed: true };
}
// The can itself, white with three grey claw marks, and its fizz. busy: with everything round it
function drawEnergy(c, seconds, x, y, size, busy = true) {
  const { box, poly, line } = pen(c);
  const { top, down, crushed } = canAt(seconds);
  const long = crushed ? 5 : 11;
  const at = (along, across) => [x + (top[0] + down[0] * along - down[1] * across) * size, y + (top[1] + down[1] * along + down[0] * across) * size];
  const slab = (color, a, b, l, r) => poly(color, at(a, l), at(a, r), at(b, r), at(b, l));
  slab("#17130f", -1, long + 1, -4.4, 4.4);
  slab("#aab1b7", 0, long, -2.8, 2.8);
  slab("#f6f6f3", 1, long - 1, -3.5, 3.5);
  slab("#cdd2d6", 1, long - 1, -3.5, -1.9);
  for (const across of [-1.9, 0, 1.9]) line("#7d868d", ...at(long * 0.27, across + 0.4), ...at(long * (across ? 0.68 : 0.8), across - 0.3), 0.9 * size);
  // Fingers round it
  if (!crushed) slab("#17130f", long * 0.52, long * 0.52 + 0.8, 1.4, 4.4);
  if (!busy) return;
  const dot = (color, a, b, s) => box(color, x + a * size, y + b * size, s * size, s * size);
  const say = (text, a, b) => {
    c.font = Math.round(13 * size) + "px Bold, sans-serif";
    c.textAlign = "center";
    for (const [color, off] of [["#000", 1], ["#ffff00", 0]]) (c.fillStyle = color), c.fillText(text, x + (a + off) * size, y + (b + off) * size);
  };
  const { open, drink, empty, crush, up } = ENERGY;
  const fizz = seconds - open;
  if (fizz > 0 && fizz < 0.8) {
    // Spray, up and out from the tab
    for (let i = 0; i < 14; i++) {
      const way = Math.sin(i * 2.4) * 15;
      const up = fizz * (26 + (i % 4) * 9) - fizz * fizz * 30;
      dot(i % 3 ? "#ffffff" : "#cfe6f2", top[0] + way * fizz * 1.4, top[1] - 2 - up, fizz < 0.5 ? 2 : 1);
    }
    say("Tssk!", 37, 6);
  }
  if (seconds > drink && seconds < empty) {
    const gulp = ((seconds - drink) % 1) / 1;
    say("Glug", gulp < 0.5 ? 36 : -8, 8 - (gulp % 0.5) * 12);
    dot("#e6f4fb", 18, 19 + (((seconds * 1.6) % 1) * 12), 1.4); // A drip off their chin
  }
  const hit = (seconds - crush) / (up - crush);
  if (hit >= 0 && hit < 1) {
    // Bits flying off their forehead
    for (let i = 0; i < 10; i++) {
      const turn = i * 0.63;
      const out = 6 + hit * 16;
      dot(i % 2 ? "#ffffff" : "#ffd23f", 16 + Math.cos(turn) * out, 8 + Math.sin(turn) * out * 0.8 + hit * hit * 8, hit < 0.6 ? 2 : 1);
    }
    say("Crunch!", 42, 2);
  }
  if (seconds > up) {
    // Full of energy
    say("Ahh!", 38, 2);
    for (let i = 0; i < 8; i++) {
      const rise = (seconds / 0.7 + i * 0.37) % 1;
      const [a, b] = [16 + (i % 2 ? 1 : -1) * (17 + (i % 3) * 4), 42 - rise * 46];
      for (const [color, wide] of [["#17130f", 2.6], ["#f4fbff", 1.2]]) {
        const bolt = [[a + 2, b], [a - 1.5, b + 4.5], [a + 1.5, b + 4.5], [a - 2, b + 9]].map(([p, q]) => [x + p * size, y + q * size]);
        for (let k = 0; k < 3; k++) line(color, ...bolt[k], ...bolt[k + 1], wide * size);
      }
    }
  }
}

// Where the body goes, for t from 0 to 1 through one go. Arms are the elbow and
// the hand on the left of the picture; the other side is a mirror image.
// reach: the same seen from the side, for each arm, from the shoulder.
// over: the arms pass in front of the face. lift: how far off the ground.
const wave2 = (t, times = 1) => Math.sin(t * times * 2 * Math.PI);
const REST = [5.5, 26, 5.5, 33];
const RAISED = [2, 12, 2, 4];
const HIPS = [0.5, 25, 7, 28];
const POSES = {
  wave: (t) => ({ arms: [REST, [1, 14, 1.5 + 2.5 * wave2(t, 2), 6]] }),
  bow(t) {
    const low = Math.min(1, Math.sin(Math.PI * t) * 1.6);
    return { arms: [[4, 25, 5.5 + 8 * low, 32 - 4 * low], REST], head: [0, 7 * low], over: false };
  },
  cheer: (t) => ({ arms: [[1.5, 13, 2, 5 + 3 * wave2(t, 2)], [1.5, 13, 2, 5 + 3 * wave2(t, 2)]], lift: 4 * Math.abs(wave2(t)) }),
  clap(t) {
    const apart = 3.5 + 3.5 * wave2(t, 2);
    return { arms: [[3, 26, 14 - apart, 25], [3, 26, 14 - apart, 25]] };
  },
  laugh: (t) => ({ arms: [[3, 26, 11, 29], [3, 26, 11, 29]], bob: wave2(t, 2) > 0 ? 1 : 0, head: [0, wave2(t, 2) > 0 ? -1 : 0] }),
  cry: (t) => ({ arms: [[3, 21, 11, 13 + wave2(t, 2)], [3, 21, 11, 13 + wave2(t, 2)]], head: [0, 2], over: true }),
  think: (t) => ({ arms: [[4, 27, 15, 28], [4, 26, 14, 18]], head: [t < 0.5 ? 1 : 0, 0], over: true }),
  angry: (t) => ({ arms: [[1, 24, 2, 30], [1, 24, 2, 30]], legs: t < 0.5 ? [4, 0] : [0, 4], head: [wave2(t, 2), 1] }),
  dance: (t) => ({ arms: t < 0.5 ? [RAISED, HIPS] : [HIPS, RAISED], head: [t < 0.5 ? -1 : 1, 0], legs: t < 0.5 ? [0, 3] : [3, 0], bob: Math.floor(t * 4) % 2 }),
  jig: (t) => ({ arms: [HIPS, HIPS], legs: t < 0.5 ? [6 * Math.sin(t * 2 * Math.PI), 0] : [0, -6 * Math.sin(t * 2 * Math.PI)], lift: 3 * Math.abs(wave2(t)) }),
  spin: (t) => ({ dir: ["down", "right", "up", "left"][Math.floor(t * 4) % 4], arms: [[1, 20, -1.5, 23], [1, 20, -1.5, 23]] }),
  headbang: (t) => ({ arms: [[1, 21, 2, 14], REST], head: [0, 3 + 3 * wave2(t, 2)], bob: wave2(t, 2) > 0 ? 1 : 0 }),
  // Only for the capes
  slash: (t) => ({ arms: [HIPS, t < 0.5 ? RAISED : [1, 24, -1, 30]], legs: t < 0.5 ? [0, 0] : [0, 2] }),
  raise: (t) => ({ arms: [[1.5, 12, 3, 4 + wave2(t)], [1.5, 12, 3, 4 + wave2(t)]] }),
  guard: (t) => ({ arms: [[3, 26, 17, 25], [3, 27, 17, 28]], bob: t < 0.5 ? 0 : 1 }),
  aim: (t) => ({ arms: [[1.5, 20, -2, 19], [2, 21, t < 0.6 ? 13 : 6, 21]] }),
  pray: (t) => ({ arms: [[4, 26, 14, 23], [4, 26, 14, 23]], head: [0, 2 + wave2(t)], lift: 3 + 2 * wave2(t) }),
  chop: (t) => ({ arms: t < 0.5 ? [[2, 15, 5, 6], [2, 15, 5, 6]] : [[3, 26, 13, 29], [3, 26, 13, 29]], bob: t < 0.5 ? 0 : 1 }),
  juggle: (t) => ({ arms: [[3, 26, 8, 25 + 3 * wave2(t, 2)], [3, 26, 8, 25 - 3 * wave2(t, 2)]] }),
  barrage: () => ({ arms: [[1, 21, 7, 13], [1, 21, 7, 13]] }), // Not one anybody can pick
  // Nor this: digging, for a clue scroll
  dig: (t) => ({ arms: t < 0.5 ? [[3, 25, 11, 25], [3, 26, 13, 31]] : [[3, 23, 11, 20], [3, 25, 13, 26]], bob: t < 0.5 ? 2 : 0, head: [0, t < 0.5 ? 2 : 0], over: true }),
  // Nor this: one claw, then the other, then both twice, towards where they face
  claws(t, dir) {
    const [high, low] = [[1, 13, 6, 5], dir === "up" ? [-0.5, 24, -1, 31] : [3, 25, 14, 30]]; // Not over their own back
    const [up, down] = [[[3, -6], [6, -12]], [[6, 3], [12, 5]]];
    const [a, b] = t < 0.12 ? [0, 0] : t < 0.3 ? [1, 0] : t < 0.5 ? [0, 1] : t < 0.58 ? [0, 0] : t < 0.72 ? [1, 1] : t < 0.8 ? [0, 0] : [1, 1];
    return { dir, arms: [a, b].map((on) => (on ? low : high)), reach: [a, b].map((on) => (on ? down : up)), bob: a && b ? 2 : 0, lift: t > 0.5 && !(a && b) ? 4 : 0, over: true };
  },
  // Two quick swipes with the dagger, down across and back up. lean: which way a weapon points then, as in gear.js.
  dds(t, dir) {
    const part = (from) => Math.max(0, Math.min(1, (t - from) / 0.14));
    const low = part(SWIPES[0]) - part(SWIPES[1]); // How far through the first, less the second
    const mix = (a, b) => a.map((n, i) => (Array.isArray(n) ? mix(n, b[i]) : n + (b[i] - n) * low));
    const main = mix([1, 14, 3, 9], dir === "up" ? [-0.5, 23, 1, 29] : [3, 25, 15, 27]);
    return withRight(dir, main, mix([[3, -5], [7, -10]], [[6, 3], [12, 7]]), {
      lean: 14 + ({ up: 125, down: 232 }[dir] ?? 126) * low,
      bob: low > 0.5 ? 1 : 0,
    });
  },
  // Osmumten's fang drawn right back, then driven in and held there
  fang: (t, dir) =>
    swingPose("fang", t, dir, { up: [[1, 25, 4, 27], [2, 12, 7, 5]], front: [[0, 21, 1, 15], [3, 26, 13, 32]], side: [[[-5, 4], [-4, 2]], [[7, 0], [15, 0]]], lean: { up: [0, 0], down: [180, 180], side: [88, 88] }, bob: 3, lift: 4 }),
  // The voidwaker held high, then brought down as the lightning strikes
  voidwaker(t, dir) {
    const down = t > 0.5;
    const main = !down ? [1, 12, 4, 3] : dir === "up" ? [-0.5, 22, -2, 28] : [3, 25, 12, 29];
    return withRight(dir, main, down ? [[6, 3], [12, 6]] : [[8, -3], [12, -11]], {
      lean: (down ? { up: 60, down: 138 }[dir] ?? 108 : { up: 8, down: 8 }[dir] ?? -8) + (down ? 0 : Math.round(t * 20) % 2 ? 3 : 0),
      bob: down ? 2 : 0,
      lift: !down && t > 0.3 ? 4 : 0,
    });
  },
  // The godsword: from a crouch, spinning right round and up, with it swiping from the ground to overhead
  godsword(t, towards) {
    const u = spun(t);
    const spinning = u > 0 && u < 1;
    const dir = spinning ? AROUND[(AROUND.indexOf(towards) + Math.floor(u * 4) + 1) % 4] : towards;
    const pose = withRight(dir, [0, 26 - 11 * u, 3, 31 - 21 * u], [[5, 4 - 7 * u], [11, 9 - 18 * u]], {
      lean: 128 - 112 * u,
      bob: t < SPIN[0] ? 3 : 0,
      lift: leap(t),
    });
    // The other hand, on the grip below it
    const i = dir === "up" || dir === "left" ? 0 : 1;
    pose.arms[i] = [3, 25 - 3 * u, 21 + 5 * u, 28 - 12 * u];
    pose.reach[i] = [[3, 6 - 4 * u], [8, 7 - 12 * u]];
    return pose;
  },
  // The scythe, drawn back over the shoulder and swept right across in front
  scythe(t, dir) {
    const u = REAP(t);
    const mix = (a, b) => a.map((n, i) => (Array.isArray(n) ? mix(n, b[i]) : n + (b[i] - n) * u));
    const [from, to] = { up: [-50, 95], down: [50, 215] }[dir] ?? [-40, 112];
    const main = dir === "up" ? mix([5, 15, 13, 12], [0, 21, -1, 22]) : mix([1, 15, 2, 11], [6, 25, 20, 26]);
    const pose = withRight(dir, main, mix([[-3, -4], [1, -10]], [[6, 3], [12, 5]]), { lean: from + (to - from) * u, bob: u > 0.4 ? 2 : 0 });
    const i = dir === "up" || dir === "left" ? 0 : 1;
    pose.arms[i] = mix([4, 23, 23, 20], [3, 25, 8, 29]);
    pose.reach[i] = mix([[4, 0], [6, -3]], [[4, 5], [8, 8]]);
    return pose;
  },
  // The shadow, held up as a dark sun gathers on it, then thrust out to send that off
  shadow(t, dir) {
    const cast = t > SHOT.shadow && t < 0.85;
    const main = cast ? (dir === "up" ? [2, 14, 6, 8] : [3, 24, 9, 27]) : [2, 21, 6, 18];
    const pose = withRight(dir, main, cast ? [[6, 1], [12, 1]] : [[4, 1], [8, -4]], {
      lean: cast ? { up: 12, down: 150 }[dir] ?? 66 : { up: 8, down: 8 }[dir] ?? -6,
      lift: cast ? 0 : Math.round(4 * Math.sin(Math.PI * Math.min(1, t / SHOT.shadow))),
      bob: cast ? 2 : 0,
    });
    const i = dir === "up" || dir === "left" ? 0 : 1;
    pose.arms[i] = cast && dir !== "up" ? [4, 24, 19, 22] : [4, 24, 24, 26];
    pose.reach[i] = cast ? [[3, 5], [6, 5]] : [[4, 4], [8, 4]];
    return pose;
  },
  // The twisted bow, raised, drawn back and let go. pull: how far back the string is.
  twistedbow(t, dir) {
    return archer(dir, drawnBack(t, 0.12, SHOT.twistedbow));
  },
  // The dark bow's special attack: aimed high, brought down over a long, slow draw, and two let go at once
  darkbow(t, dir) {
    const up = 1 - Math.max(0, Math.min(1, (t - 0.2) / 0.2));
    return archer(dir, drawnBack(t, 0.1, SHOT.darkbow), { up: t > 0.05 ? up : 0, bob: t > SHOT.darkbow && t < SHOT.darkbow + 0.12 ? 2 : 0 });
  },
  // The magic shortbow's: two shots from the hip, one straight after the other
  shortbow(t, dir) {
    const [one, two] = SNAPS;
    return archer(dir, t <= one ? drawnBack(t, 0.04, one) : drawnBack(t, one + 0.05, two), { hip: t < 0.8, bob: 1 });
  },
  // The Bowfa is drawn the same way.
  bowfa: (t, dir) => POSES.twistedbow(t, dir),
  // The whip, swung back overhead and cracked forward. pull: drawLash has the lash.
  whip(t, dir) {
    const out = t > LASH[0] && t < LASH[1];
    if (t < 0.08 || t > 0.78) return withRight(dir, [2, 25, 5, 30], [[2, 6], [5, 11]], { lean: 0 });
    const back = t < LASH[0];
    const main = back ? [0.5, 14, 4, 6] : dir === "up" ? [2, 14, 5, 9] : [3, 24, 10, 27];
    return withRight(dir, main, back ? [[-4, -5], [-2, -12]] : [[7, 1], [13, 1]], {
      lean: back ? { up: 20, down: 20 }[dir] ?? -50 : { up: 10, down: 165 }[dir] ?? 85,
      pull: out ? 1 : 0,
      lift: back && t > 0.2 ? 2 : 0,
      bob: back ? 0 : 2,
    });
  },
  // The dragon scimitar, drawn back over the shoulder, then one wide sweep down across them
  scimitar(t, dir) {
    const u = SEVER(t);
    const mix = (a, b) => a.map((n, i) => (Array.isArray(n) ? mix(n, b[i]) : n + (b[i] - n) * u));
    const [from, to] = { up: [-60, 80], down: [-20, 225] }[dir] ?? [-62, 122];
    const main = dir === "up" ? mix([1, 14, 4, 8], [0, 22, 0, 27]) : mix([1, 14, 5, 8], [4, 25, 17, 28]);
    return withRight(dir, main, mix([[-3, -4], [2, -9]], [[6, 4], [11, 8]]), { lean: from + (to - from) * u, bob: Math.round(2 * u), head: [0, u > 0.5 ? 1 : 0] });
  },
  // The blowpipe, brought up to the lips in both hands: a breath in, then a sharp puff
  blowpipe(t, dir) {
    const up = t > 0.08 && t < 0.86;
    const breath = up && t < SHOT.blowpipe ? -1 : 0;
    const puff = t >= SHOT.blowpipe && t < SHOT.blowpipe + 0.14 ? 1 : 0;
    if (!up) return withRight(dir, [2, 25, 5, 30], [[2, 6], [5, 11]], { lean: { up: 20, down: 150 }[dir] ?? 60 });
    const pose = withRight(dir, dir === "up" ? [5, 12, 15, 7] : [4, 25, 16, 22 + puff], [[6, 2], [10 + puff, -4]], {
      lean: { up: 0, down: 180 }[dir] ?? 90,
      head: dir === "up" || dir === "down" ? [0, breath + puff] : [breath + puff, 0],
      bob: puff,
    });
    const i = dir === "up" || dir === "left" ? 0 : 1;
    pose.arms[i] = dir === "up" ? [4, 13, 15, 10] : [4, 26, 15, 27 + puff];
    pose.reach[i] = [[7, 4], [14 + puff, -3]];
    return pose;
  },
  // The trident, drawn back, then thrust at them as the spell leaves it
  trident(t, dir) {
    const cast = t > SHOT.trident && t < 0.82;
    const wound = !cast && t > 0.08 && t < 0.82;
    const main = cast ? (dir === "up" ? [2, 14, 6, 8] : [3, 24, 10, 28]) : wound ? [0.5, 20, 3, 14] : [2, 25, 5, 31];
    return withRight(dir, main, cast ? [[7, 0], [14, 0]] : wound ? [[-4, 5], [1, 1]] : [[2, 6], [5, 11]], {
      lean: cast ? { up: 6, down: 200 }[dir] ?? 84 : wound ? { up: -14, down: -14 }[dir] ?? 30 : 12,
      lift: wound ? 3 : 0,
      bob: cast ? 2 : 0,
    });
  },
  // The Zaryte crossbow, levelled, and let go with a kick
  zaryte(t, dir) {
    const up = t > 0.06 && t < 0.84;
    if (!up) return withRight(dir, [2, 25, 5, 30], [[2, 6], [5, 11]], {});
    const kick = t >= SHOT.zaryte && t < SHOT.zaryte + 0.1 ? 2 : 0;
    const pose = withRight(dir, dir === "up" ? [5, 13, 13, 9 + kick] : [4, 25, 13, 26 - kick], [[5, 2], [9 - kick, 0]], { lean: { up: -2, down: 182 }[dir] ?? 90 - kick * 3, bob: kick ? 1 : 0 });
    const i = dir === "up" || dir === "left" ? 0 : 1;
    pose.arms[i] = dir === "up" ? [4, 15, 17, 8 + kick] : [4, 26, 17, 30 - kick];
    pose.reach[i] = [[5, 4], [14 - kick, 2]];
    return pose;
  },
  sneak: (t) => ({ dir: t < 0.5 ? "right" : "left", bob: 1 }),
  flip: (t) => ({ ...POSES.spin(t), lift: 12 * Math.sin(Math.PI * t) }),
  // Holds the can and pulls the tab, puts it to their lips with their head back,
  // crushes it against their forehead, and throws both arms up
  energy(t) {
    const seconds = t * ENERGY.long + 0.001; // So as not to fall just short of a time above
    const { open, drink, empty, crush, up } = ENERGY;
    const tab = seconds < open ? [3, 25, 14, 20] : [3, 24, 9, 18];
    if (seconds < open + 0.4) return { arms: [[3, 26, 11, 24], tab], head: [0, 1], over: true };
    if (seconds < drink) return { arms: [[2, 25, 11, 22], REST], over: true };
    if (seconds < empty) return { arms: [[1, 18, 9, 11], HIPS], head: [0, -2], bob: wave2(seconds, 2) > 0 ? 1 : 0, over: true };
    if (seconds < crush) return { arms: [[0, 18, 1, 10], HIPS], head: [1, 0], over: true };
    if (seconds < up) return { arms: [[1, 15, 11, 9], HIPS], head: [0, seconds < crush + 0.2 ? 2 : 0], bob: seconds < crush + 0.2 ? 1 : 0, over: true };
    return { arms: [[1.5, 12, 2, 2], [1.5, 12, 2, 2 + wave2(seconds, 2)]], lift: 4 * Math.abs(wave2(seconds)) };
  },
  drink: (t) => ({ arms: [REST, [2, 23, 14, t < 0.7 ? 16 : 24]], head: [0, t < 0.7 ? -1 : 0], over: true }),
  sway: (t) => ({ arms: [[1, 20, -2, 21 + 3 * wave2(t)], [1, 20, -2, 21 - 3 * wave2(t)]], head: [2 * wave2(t), 0] }),
};
const SPEC_SECONDS = 1.2; // For a special attack, as SPEC_LENGTH in game.py
// When each hit of one lands, out of 1, by the weapon
const SPEC_HITS = { maul: [0.22, 0.44], warhammer: [0.52], zaryte: [0.6], darkbow: [0.68, 0.8], shortbow: [0.38, 0.6], dinhs: [0.46], claws: [0.12, 0.3, 0.58, 0.8], dds: [0.22, 0.54], voidwaker: [0.52], fang: [0.46], godsword: [0.46], scythe: [0.4, 0.44, 0.48], shadow: [0.76], twistedbow: [0.62], bowfa: [0.62], blowpipe: [0.5], trident: [0.66], whip: [0.46], scimitar: [0.44] };
const JUST_ATTACKS = ["scythe", "shadow", "twistedbow", "bowfa", "blowpipe", "trident"]; // The ones without a special attack
const SHOT = { darkbow: 0.46, shortbow: 0.18, zaryte: 0.4, shadow: 0.42, twistedbow: 0.42, bowfa: 0.42, blowpipe: 0.34, trident: 0.36 }; // When what they shoot sets off
const SNAPS = [SHOT.shortbow, 0.4]; // When each arrow of the magic shortbow's does
const LASH = [0.36, 0.66]; // When the whip is out straight
// How far through its sweep the scimitar is
function SEVER(t) {
  const u = Math.max(0, Math.min(1, (t - 0.32) / 0.18));
  return u * u * (3 - 2 * u);
}
// How far through its sweep the scythe is
function REAP(t) {
  const u = Math.max(0, Math.min(1, (t - 0.26) / 0.24));
  return u * u * (3 - 2 * u);
}
const SWIPES = [0.14, 0.46]; // When each swipe of the dagger starts
// The godsword's rising spin: when it starts and ends, how much of it is done, and how far up they are
const SPIN = [0.12, 0.56];
const AROUND = ["down", "left", "up", "right"];
const spun = (t) => Math.max(0, Math.min(1, (t - SPIN[0]) / (SPIN[1] - SPIN[0])));
const leap = (t) => (t > SPIN[0] && t < 0.72 ? Math.round(18 * Math.sin(((t - SPIN[0]) / (0.72 - SPIN[0])) * Math.PI)) : 0);
// How far back a bow is, from when it starts being drawn until it is let go
const drawnBack = (t, from, shot) => (t < from || t > shot ? 0 : Math.min(1, (t - from) / ((shot - from) * 0.8)));
// Someone with a bow. up: how much they aim over their target. hip: whether they hold it low and tilted.
function archer(dir, pull, { up = 0, hip = false, ...more } = {}) {
  if (dir === "up") pull *= 0.3; // Hidden behind them
  const low = hip ? 4 : 0;
  const main = dir === "up" ? [6, 12 + low, 16, 6 + 2 * low] : [4, 25 + low / 2, 16, 27 + low - 11 * up];
  const pose = withRight(dir, main, [[6, 1 + low - 5 * up], [13 - 2 * up, 1 + low * 1.4 - 10 * up]], { pull, lean: ({ up: -90, down: 90 }[dir] ?? 0) + (hip ? (dir === "up" || dir === "down" ? 18 : 34) : -32 * up), ...more });
  const i = dir === "up" || dir === "left" ? 0 : 1;
  pose.arms[i] = dir === "up" ? [3, 17 + low, 16, 14 + low + 8 * pull] : [3, 23 + low / 2, 16, 21 + low - 8 * pull - 11 * up];
  pose.reach[i] = [[1 - 5 * pull, 3 + low / 2], [7 - 8 * pull, 1 + low * 1.4 - 7 * up]];
  return pose;
}
// A pose with one arm moving, the one with the weapon in it
function withRight(dir, main, reach, more) {
  const i = dir === "up" || dir === "left" ? 1 : 0;
  const pair = (one, other) => (i ? [other, one] : [one, other]);
  return { dir, arms: pair(main, REST), reach: pair(reach, [[1, 7], [2, 14]]), over: true, ...more };
}
const POSE_SPEED = { bow: 0.4, think: 0.6, spin: 1.6, flip: 1.2, pray: 0.5, sneak: 0.6, sway: 0.6, dance: 1.2, dig: 1.1, drink: 0.6 }; // Goes a second

const poseName = (outfit, kind) => (kind === "cape" ? (capeOf(outfit)?.pose ?? "cheer") : kind);

// Someone doing an emote, seconds after it began, with how far up they are
const FRAMES = 12;
function emoting(outfit, kind, seconds, dir) {
  // It takes both hands to dig, or to open a can.
  if ((kind === "dig" || kind === "energy") && outfit.base !== undefined) outfit = dress(outfit.base, { weapon: null, shield: null, hat: outfit.headgear, body: outfit.robes, boots: outfit.boots, gloves: outfit.gloves, neck: outfit.neck, cape: outfit.cape, packColor: outfit.packColor, crystalColor: outfit.crystalColor });
  const name = poseName(outfit, kind);
  const spec = name in MOVES; // Only once through, and in finer steps
  const once = kind === "energy" ? ENERGY.long * 10 : spec ? 50 : 0;
  const frame = kind === "energy" ? Math.floor(Math.min(0.99, seconds / ENERGY.long) * once) : spec ? Math.floor(Math.min(0.99, seconds / SPEC_SECONDS) * 50) : Math.floor(((seconds * (POSE_SPEED[name] ?? 1)) % 1) * FRAMES);
  const pose = POSES[name](frame / (once || FRAMES), dir);
  return { sprite: poseSprite(outfit, name, frame, pose), lift: pose.lift ?? 0 };
}

// What appears around someone, whose 32 by 48 picture is at x, y.
function drawAround(c, outfit, kind, seconds, x, y, size) {
  const { box, oval, line } = pen(c);
  const at = (color, a, b, w, h) => box(color, x + a * size, y + b * size, w * size, h * size);
  const loop = (every, offset = 0) => (seconds / every + offset) % 1;
  if (kind === "energy") return drawEnergy(c, seconds, x, y, size);
  if (kind === "barrage") {
    // Frost gathering round their hands
    for (let i = 0; i < 12; i++) {
      const out = loop(0.6, i * 0.31);
      const turn = i * 2.4 + seconds * 3;
      at(i % 2 ? "#e8faff" : "#7fd0f5", (i % 2 ? 7 : 25) + Math.cos(turn) * (9 - out * 7), 13 + Math.sin(turn) * (9 - out * 7), 2, 2);
    }
  } else if (kind === "dig") {
    // A spade, going in and coming up with earth
    const down = loop(1 / 1.1) < 0.5 ? 6 : 0;
    line("#000", x + 16 * size, y + (17 + down) * size, x + 16 * size, y + (38 + down) * size, 4 * size);
    line("#96673a", x + 16 * size, y + (18 + down) * size, x + 16 * size, y + (37 + down) * size, 2 * size);
    at("#000", 11, 15 + down, 10, 4), at("#96673a", 12, 16 + down, 8, 2);
    at("#000", 11, 35 + down, 10, down ? 6 : 11);
    at("#8b8b98", 12, 36 + down, 8, down ? 4 : 9), at("#dfe3e8", 12, 36 + down, 2, down ? 4 : 8);
    for (let i = 0; i < 7; i++) {
      const up = loop(1 / 1.1, 0.5 + i * 0.02);
      at(i % 2 ? "#6b4a2a" : "#4a3219", 16 + (i - 3) * (2 + up * 5), 44 - Math.sin(up * Math.PI) * (10 + (i % 3) * 5), 3, 3);
    }
    at("#4a3219", 6, 45, 20, 3), at("#6b4a2a", 9, 44, 14, 2);
  } else if (kind === "cry") {
    for (const [a, o] of [[9, 0], [21, 0.5]]) at("#8fd3ff", a, 14 + loop(0.7, o) * 24, 3, 4), at("#ffffff", a, 14 + loop(0.7, o) * 24, 1, 1);
  } else if (kind === "angry") {
    const on = loop(0.5) < 0.6;
    if (on) for (const [a, b, w, h] of [[24, -10, 2, 5], [21, -7, 4, 2], [29, -10, 2, 5], [30, -7, 4, 2], [24, -2, 2, 5], [21, -1, 4, 2], [29, -2, 2, 5], [30, -1, 4, 2]]) at("#ff4a3a", a, b, w, h);
  } else if (kind === "dance" || kind === "jig") {
    for (const [a, o, color] of [[-7, 0, "#ffd23f"], [33, 0.35, "#6fd3ff"], [30, 0.7, "#ff8ac0"]]) {
      const up = loop(1.6, o);
      const [nx, ny] = [a + Math.sin(up * 7) * 2, 14 - up * 24];
      for (const [k, g] of [["#000", 1], [color, 0]]) at(k, nx - g, ny + 6 - g, 4 + 2 * g, 3 + 2 * g), at(k, nx + 3 - g, ny - g, 1 + 2 * g, 7 + 2 * g), at(k, nx + 3 - g, ny - g, 4 + 2 * g, 2 + 2 * g);
    }
  } else if (kind === "laugh" || kind === "think") {
    c.font = Math.round(16 * size) + "px Bold, sans-serif";
    c.textAlign = "center";
    const words = kind === "think" ? [["?", 33, -2, 0]] : [["Ha", -3, 0, 0], ["Ha", 35, -6, 0.5]];
    for (const [text, a, b, o] of words) {
      if (kind === "laugh" && loop(0.8, o) > 0.6) continue;
      const up = kind === "think" ? Math.round(Math.sin(seconds * 3) * 2) : 0;
      c.fillStyle = "#000";
      c.fillText(text, x + (a + 1) * size, y + (b + up + 1) * size);
      c.fillStyle = "#ffff00";
      c.fillText(text, x + a * size, y + (b + up) * size);
    }
  } else if (kind === "cape") {
    const cape = capeOf(outfit);
    if (!cape) return;
    const image = capePicture(cape, outfit.packColor);
    const put = (a, b, s = 20, see = 1) => {
      c.globalAlpha *= see;
      c.drawImage(image, Math.round(x + (a - s / 2) * size), Math.round(y + (b - s / 2) * size), Math.round(s * size), Math.round(s * size));
      c.globalAlpha /= see;
    };
    const grown = Math.min(1, seconds / 0.4);
    if (cape.way === "round") {
      for (let i = 0; i < 4; i++) {
        const turn = seconds * 2.6 + (i * Math.PI) / 2;
        put(16 + Math.cos(turn) * 30 * grown, 20 + Math.sin(turn) * 28 * grown, 18);
      }
    } else if (cape.way === "rise") {
      for (let i = 0; i < 5; i++) put(BESIDE[i] + Math.sin(seconds * 3 + i) * 2, 42 - loop(1.5, (i * 0.37) % 1) * 56, 16, 1 - loop(1.5, (i * 0.37) % 1) * 0.8);
    } else if (cape.way === "burst") {
      for (let i = 0; i < 6; i++) {
        const out = loop(1.1);
        const turn = (i / 6) * 2 * Math.PI - 0.5;
        put(16 + Math.cos(turn) * (24 + out * 18), 20 + Math.sin(turn) * (28 + out * 14), 16, Math.min(1, out * 5) * (1 - out ** 3));
      }
    } else if (cape.way === "rain") {
      for (let i = 0; i < 6; i++) put([...BESIDE, 16][i], (i === 5 ? -46 : -24) + loop(0.9, (i * 0.41) % 1) * (i === 5 ? 26 : 68), 16, 1 - loop(0.9, (i * 0.41) % 1) ** 4);
    } else put(16, -19 + Math.sin(seconds * 4) * 2, 34 * grown);
    // Sparks in the cape's colours
    for (let i = 0; i < 10; i++) {
      const up = loop(1.2, (i * 0.29) % 1);
      at(i % 2 ? cape.trim : "#ffffff", 16 + Math.sin(i * 2.4) * 26, 44 - up * 50, up > 0.7 ? 1 : 2, up > 0.7 ? 1 : 2);
    }
  }
}
// The red streaks of a claw spec, by someone whose 32 by 48 picture is at x, y.
// They go on after everyone, so as to show over whoever is being clawed.
function drawClawing(c, seconds, x, y, size, dir) {
  const { line } = pen(c);
  // Three red streaks after each slash, on the side they face
  const [ahead, down] = { left: [-20, 0], right: [20, 0], up: [0, -20], down: [0, 8] }[dir] ?? [0, 8];
  SPEC_HITS.claws.forEach((at, i) => {
    const age = (seconds / SPEC_SECONDS - at) / 0.17;
    if (age < 0 || age >= 1) return;
    const see = c.globalAlpha;
    for (const way of i < 2 ? [i ? -1 : 1] : [1, -1]) {
      for (const gap of [-5, 0, 5]) {
        // From the top on one side to the bottom on the other, bulging outwards
        const point = (t) => [x + (16 + ahead + gap + way * (11 - 22 * t) + Math.sin(t * Math.PI) * 5 * way) * size, y + (24 + down + (t - 0.5) * 32 - gap * way * 0.5) * size];
        for (let k = 0; k < 8; k++) {
          const t = k / 8;
          if (t > age * 2.5) break;
          c.globalAlpha = see * (1 - age) * (0.35 + 0.65 * t);
          line(gap ? "#e0301c" : "#ffb09a", ...point(t), ...point(t + 0.125), (gap ? 1.6 : 1.2) * size);
        }
      }
    }
    c.globalAlpha = see;
  });
}
// The dagger's two swipes: a pale crescent each way, with flecks of its poison
function drawSwipes(c, seconds, x, y, size, dir) {
  const { line, box } = pen(c);
  const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir] ?? [0, 1];
  const [from, to] = { right: [-75, 55], left: [255, 125], up: [340, 200], down: [200, -5] }[dir] ?? [200, -5];
  const see = c.globalAlpha;
  SWIPES.forEach((start, i) => {
    const age = (seconds / SPEC_SECONDS - start) / 0.3;
    if (age < 0 || age >= 1) return;
    const swept = Math.min(1, age * 2.2);
    const fade = 1 - Math.max(0, age - 0.45) / 0.55;
    const point = (n, r) => {
      const along = i ? 1 - n : n; // The second goes back the other way, a little higher.
      const turn = ((from + (to - from) * along) * Math.PI) / 180;
      return [x + (16 + dx * 8 + Math.cos(turn) * r) * size, y + (25 - i * 5 + dy * 2 + Math.sin(turn) * r * (dy ? 0.8 : 1)) * size];
    };
    for (const [r, color, wide] of [[29, "#3fd13a", 1.5], [27, "#fff3b0", 2.5], [25, "#ffffff", 1.5]]) {
      for (let k = 0; k < 14 * swept; k++) {
        const [n, m] = [k / 14, Math.min(swept, (k + 1) / 14)];
        c.globalAlpha = see * fade * (0.15 + 0.85 * (n / swept));
        line(color, ...point(n, r), ...point(m, r), wide * size * (0.4 + 0.6 * Math.sin(Math.PI * Math.min(1, n + 0.15))));
      }
    }
    c.globalAlpha = see * fade;
    for (let k = 0; k < 6; k++) {
      const [a, b] = point(swept * (0.3 + k * 0.13), 30 + age * (6 + (k % 3) * 4));
      box(k % 2 ? "#3fd13a" : "#b6ff8a", a, b + age * 8 * size, 2 * size, 2 * size);
    }
  });
  c.globalAlpha = see;
}
// The godsword's blue trail, winding up round them from the ground to over
// their head, and a flash rising off whoever it hits
function drawJudgement(c, seconds, x, y, size, dir) {
  const { line, box } = pen(c);
  const see = c.globalAlpha;
  const t = seconds / SPEC_SECONDS;
  const u = spun(t);
  const fade = Math.max(0, 1 - Math.max(0, t - SPIN[1]) / 0.26); // It hangs in the air a moment.
  const start = { down: 90, left: 180, up: 270, right: 0 }[dir] ?? 90;
  if (u > 0 && fade > 0) {
    const steps = 48;
    const point = (n, r) => {
      const turn = ((start + 40 + n * 360) * Math.PI) / 180;
      return [16 + Math.cos(turn) * r, 45 - n * 62 + Math.sin(turn) * r * 0.3];
    };
    for (let k = 0; k < steps * u; k++) {
      const [n, m] = [k / steps, Math.min(u, (k + 1) / steps)];
      const turn = ((start + 40 + n * 360) * Math.PI) / 180;
      if (Math.sin(turn) < 0 && Math.abs(Math.cos(turn)) < 0.42 && n < 0.75) continue; // Behind them
      c.globalAlpha = see * fade * (0.25 + 0.75 * (n / u) ** 1.5);
      for (const [r, color, wide] of [[41, "#1f4fb0", 4], [38, "#4aa3ff", 4], [35, "#d8f0ff", 2]]) {
        const [[a, b], [e, f]] = [point(n, r), point(m, r)];
        line(color, x + a * size, y + b * size, x + e * size, y + f * size, wide * size);
      }
    }
  }
  const age = (t - SPEC_HITS.godsword[0]) / 0.36;
  if (age >= 0 && age < 1) {
    const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir] ?? [0, 1];
    c.globalAlpha = see * (1 - age);
    for (let i = 0; i < 20; i++) {
      const across = Math.sin(i * 2.4) * (8 + age * 12);
      const up = age * (20 + (i % 5) * 9);
      box(["#ffffff", "#8fd0ff", "#2f74d8"][i % 3], x + (16 + dx * 32 + across) * size, y + (36 + dy * 32 - (i % 7) * 3 - up) * size, 2 * size, (i % 2 ? 5 : 3) * size);
    }
  }
  c.globalAlpha = see;
}
// The scythe's sweep: a wide crescent low across the front, pale and blood red
function drawReap(c, seconds, x, y, size, dir) {
  const t = seconds / SPEC_SECONDS;
  const swept = REAP(t);
  const fade = 1 - Math.max(0, t - 0.5) / 0.3;
  if (swept <= 0 || fade <= 0) return;
  const { poly } = pen(c);
  const see = c.globalAlpha;
  const middle = { right: 0, down: 90, left: 180, up: 270 }[dir] ?? 90;
  // The way the blade goes, as seen: from the right hand across
  const way = dir === "down" || dir === "left" ? -1 : 1;
  const point = (n, r) => {
    const turn = ((middle + way * (n * 210 - 105)) * Math.PI) / 180;
    return [x + (16 + Math.cos(turn) * r) * size, y + (28 + Math.sin(turn) * r * 0.55) * size];
  };
  const steps = 26;
  for (const [out, thick, color] of [[48, 17, "#7d1420"], [47, 12, "#d0404a"], [46, 6, "#ffe9e6"]]) {
    for (let k = 0; k < steps * swept; k++) {
      const [n, m] = [k / steps, Math.min(swept, (k + 1) / steps)];
      const wide = (at) => thick * Math.sin(Math.PI * Math.min(1, (at / swept) * 0.92)) ** 0.7;
      c.globalAlpha = see * fade * (0.15 + 0.7 * (n / swept));
      poly(color, point(n, out), point(m, out), point(m, out - wide(m)), point(n, out - wide(n)));
    }
  }
  c.globalAlpha = see;
}
// The scimitar's: a wide arc, thin and pale red
function drawSever(c, seconds, x, y, size, dir) {
  const t = seconds / SPEC_SECONDS;
  const swept = SEVER(t);
  const fade = 1 - Math.max(0, t - 0.48) / 0.3;
  if (swept <= 0 || fade <= 0) return;
  const { poly } = pen(c);
  const see = c.globalAlpha;
  const middle = { right: 0, down: 90, left: 180, up: 270 }[dir] ?? 90;
  const way = dir === "down" || dir === "left" ? -1 : 1;
  const point = (n, r) => {
    const turn = ((middle + way * (n * 190 - 120)) * Math.PI) / 180;
    // It dips towards the end, as the blade does.
    return [x + (16 + Math.cos(turn) * r) * size, y + (22 + Math.sin(turn) * r * 0.42 + n * 9) * size];
  };
  const steps = 26;
  for (const [out, thick, color] of [[42, 12, "#7d2a2a"], [42, 6, "#e88a80"], [42, 2.5, "#ffe4de"]]) {
    for (let k = 0; k < steps * swept; k++) {
      const [n, m] = [k / steps, Math.min(swept, (k + 1) / steps)];
      const wide = (at) => thick * Math.sin(Math.PI * Math.min(1, (at / swept) * 0.94));
      c.globalAlpha = see * fade * (0.1 + 0.75 * (n / swept));
      poly(color, point(n, out), point(m, out), point(m, out - wide(m)), point(n, out - wide(n)));
    }
  }
  c.globalAlpha = see;
}
// The whip's: its lash going out to them, and a pale coil winding up around them
function drawLash(c, seconds, x, y, tx, ty, size, dir, coil = true) {
  const { line, poly } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const see = c.globalAlpha;
  const [mx, my] = [tx + 16 * size, ty + 25 * size];
  if (t > LASH[0] && t < LASH[1]) {
    const [a, b] = { right: [31, 23], left: [1, 23], up: [27, 8] }[dir] ?? [10, 32];
    const [hx, hy] = [x + a * size, y + b * size];
    const reach = Math.min(1, (t - LASH[0]) / 0.09) * Math.min(1, (LASH[1] - t) / 0.12);
    const far = Math.hypot(mx - hx, my - hy) || 1;
    const loose = (1 - reach) * 12 + 3;
    const spots = Array.from({ length: 19 }, (_, i) => {
      const n = i / 18;
      const off = Math.sin(n * Math.PI * 2 + t * 22) * loose * Math.sin(Math.PI * n) * size;
      return [hx + (mx - hx) * n * reach - ((my - hy) / far) * off, hy + (my - hy) * n * reach + ((mx - hx) / far) * off];
    });
    spots.slice(1).forEach((to, i) => line(i % 2 ? "#4a2a28" : "#a23c42", ...spots[i], ...to, (i < 9 ? 2.4 : 1.7) * size));
    const [ex, ey] = spots.at(-1);
    poly("#a23c42", [ex - 3 * size, ey - 3 * size], [ex + 3 * size, ey], [ex - 3 * size, ey + 3 * size]);
  }
  const up = (t - 0.3) / 0.36;
  const fade = Math.min(1, Math.max(0, (t - 0.3) / 0.12)) * Math.min(1, Math.max(0, (0.98 - t) / 0.24));
  if (coil && fade > 0) {
    // Two turns, rising and spreading as they go. The near side is over them.
    const grown = Math.min(1, up);
    const steps = 40;
    const at = (n, dy) => {
      const turn = n * 4 * Math.PI + t * 5;
      return [mx + Math.cos(turn) * (19 + n * 3) * size, ty + (44 - n * 26 * grown + Math.sin(turn) * 6 + dy) * size];
    };
    for (let k = 0; k < steps; k++) {
      const [n, m] = [k / steps, (k + 1) / steps];
      const near = Math.sin(((n + m) / 2) * 4 * Math.PI + t * 5) > 0;
      c.globalAlpha = see * fade * (near ? 0.9 : 0.35);
      const thick = 5 * Math.sin(Math.PI * Math.min(1, n * 0.9 + 0.12));
      poly(near ? "#a9cdb4" : "#7fa08a", at(n, 0), at(m, 0), at(m, thick), at(n, thick));
      if (near) poly("#e6f7ea", at(n, 0), at(m, 0), at(m, thick * 0.35), at(n, thick * 0.35));
    }
  }
  c.globalAlpha = see;
}
// Where something shot from x, y towards tx, ty is. Both are like x and y above. up: how high its path curves.
// sets and lands: when it does, for the second of two.
function flying(kind, t, x, y, tx, ty, size, dir, up, sets = SHOT[kind], lands = MOVES[kind][0]) {
  const starts = { zaryte: { right: [44, 20], left: [-12, 20], up: [19, -8], down: [13, 46] }, shadow: { right: [46, 14], left: [-14, 14], up: [31, -14], down: [0, 50] }, twistedbow: { right: [40, 20], left: [-8, 20], up: [16, 0], down: [16, 44] }, bowfa: { right: [40, 20], left: [-8, 20], up: [16, 0], down: [16, 44] }, blowpipe: { right: [41, 16], left: [-9, 16], up: [15, -7], down: [16, 44] }, trident: { right: [50, 17], left: [-18, 17], up: [28, -16], down: [20, 52] }, cast: { right: [48, 10], left: [-16, 10], up: [28, -14], down: [14, 50] } };
  starts.bolt = starts.zaryte;
  starts.hex = starts.cast;
  starts.darkbow = starts.loose = starts.nip = starts.twistedbow;
  starts.shortbow = { right: [38, 27], left: [-6, 27], up: [16, 8], down: [16, 48] };
  const [a, b] = starts[kind][dir] ?? starts[kind].down;
  const [from, to] = [[x + a * size, y + b * size], [tx + 16 * size, ty + 24 * size]];
  const u = (t - sets) / (lands - sets);
  const far = Math.hypot(to[0] - from[0], to[1] - from[1]) / size;
  up *= Math.min(1, far / 200) ** 2; // Nearly flat from close by
  const at = (n) => [from[0] + (to[0] - from[0]) * n, from[1] + (to[1] - from[1]) * n - Math.sin(Math.PI * n) * up * size];
  return { u, at, to, far };
}
// The shadow's dark sun: gathering on the staff, flying over, and bursting
function drawSun(c, seconds, x, y, tx, ty, size, dir) {
  const { box, oval, line } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const see = c.globalAlpha;
  const disc = (color, px, py, r) => oval(color, px - r * size, py - r * size, 2 * r * size, 2 * r * size);
  const sun = (px, py, r) => {
    for (let i = 0; i < 10; i++) {
      const turn = i * 0.628 + t * 9;
      const far = r * (i % 2 ? 1.9 : 1.5);
      line(i % 2 ? "#ffd23f" : "#e8641a", px, py, px + Math.cos(turn) * far * size, py + Math.sin(turn) * far * size, 1.6 * size);
    }
    disc("#e8641a", px, py, r * 1.25);
    disc("#ffd23f", px, py, r * 1.1);
    disc("#160d14", px, py, r * 0.85);
  };
  const { u, at, to } = flying("shadow", t, x, y, tx, ty, size, dir, 7);
  if (t > 0.08 && u < 0) {
    // Motes drawn in to the head of the staff
    const near = (t - 0.08) / (SHOT.shadow - 0.08);
    const [hx, hy] = { left: [11, -12], right: [21, -12], up: [29, -9] }[dir] ?? [2, -9];
    for (let i = 0; i < 14; i++) {
      const left = 1 - ((near * 2 + i / 14) % 1);
      const turn = i * 2.4 + near * 3;
      c.globalAlpha = see * near;
      box(["#ffd23f", "#e8641a", "#3a1a40"][i % 3], x + (hx + Math.cos(turn) * left * 24) * size, y + (hy + Math.sin(turn) * left * 24) * size, 2 * size, 2 * size);
    }
    c.globalAlpha = see;
    sun(x + hx * size, y + hy * size, 1 + near * 4);
  } else if (u >= 0 && u < 1) {
    for (let k = 9; k > 0; k--) {
      const [px, py] = at(Math.max(0, u - k * 0.045));
      c.globalAlpha = see * (1 - k / 10) * 0.7;
      disc(k % 2 ? "#e8641a" : "#3a1a40", px, py, 5 - k * 0.4);
    }
    c.globalAlpha = see;
    sun(...at(u), 5.5);
  } else if (u >= 1) {
    const age = (t - SPEC_HITS.shadow[0]) / 0.3;
    if (age >= 1) return;
    const [px, py] = to;
    c.globalAlpha = see * (1 - age);
    for (let i = 0; i < 12; i++) {
      const turn = i * 0.5236;
      const [near, far] = [6 + age * 14, 12 + age * (i % 2 ? 24 : 17)];
      line(i % 2 ? "#ffd23f" : "#e8641a", px + Math.cos(turn) * near * size, py + Math.sin(turn) * near * size, px + Math.cos(turn) * far * size, py + Math.sin(turn) * far * size, 2 * size);
    }
    const r = 9 * (1 - age);
    disc("#ffd23f", px, py, r * 1.2);
    disc("#160d14", px, py, r);
    c.globalAlpha = see;
  }
}
// The Bowfa's arrow: a splinter of crystal that trails light, and shatters
function drawCrystalArrow(c, seconds, x, y, tx, ty, size, dir) {
  const { box, line, poly, oval } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const { u, at, to, far: whole } = flying("bowfa", t, x, y, tx, ty, size, dir, 3);
  const see = c.globalAlpha;
  if (u >= 0 && u < 1) {
    const [px, py] = at(u);
    const [qx, qy] = at(u - 0.02);
    const far = Math.hypot(px - qx, py - qy) || 1;
    const [dx, dy] = [((px - qx) / far) * size, ((py - qy) / far) * size];
    for (let k = 1; k < 12 && 12 + k * 6 < u * whole + 16; k++) {
      c.globalAlpha = see * (1 - k / 12) * 0.75;
      line(k % 2 ? "#5fd8cc" : "#d8fffa", px - dx * (8 + k * 6), py - dy * (8 + k * 6), px - dx * (14 + k * 6), py - dy * (14 + k * 6), (4 - k * 0.25) * size);
      if (k % 3 === 0) box("#ffffff", px - dx * k * 7 - dy * 4 * Math.sin(k * 2 + t * 30), py - dy * k * 7 + dx * 4 * Math.sin(k * 2 + t * 30), size, size);
    }
    c.globalAlpha = see;
    poly("#1f6f6a", [px + dx * 8, py + dy * 8], [px - dy * 4, py + dx * 4], [px - dx * 18, py - dy * 18], [px + dy * 4, py - dx * 4]);
    poly("#8ff0e4", [px + dx * 6, py + dy * 6], [px - dy * 2.5, py + dx * 2.5], [px - dx * 14, py - dy * 14], [px + dy * 2.5, py - dx * 2.5]);
    line("#ffffff", px - dx * 10, py - dy * 10, px + dx * 4, py + dy * 4, size);
  } else if (u >= 1) {
    const age = (t - SPEC_HITS.bowfa[0]) / 0.26;
    if (age >= 1) return;
    c.globalAlpha = see * (1 - age) * 0.5;
    const r = (6 + age * 15) * size;
    oval("#b8fff4", to[0] - r, to[1] - r, 2 * r, 2 * r);
    c.globalAlpha = see * (1 - age);
    for (let i = 0; i < 12; i++) {
      const turn = i * 2.4;
      const out = (4 + age * (14 + (i % 3) * 6)) * size;
      const [sx, sy] = [to[0] + Math.cos(turn) * out, to[1] + Math.sin(turn) * out];
      poly(["#5fd8cc", "#ffffff", "#a8f0e6"][i % 3], [sx, sy - 3 * size], [sx + 2 * size, sy], [sx, sy + 3 * size], [sx - 2 * size, sy]);
    }
  }
  c.globalAlpha = see;
}
// A dart from the blowpipe, dripping venom, and the puff it leaves behind
function drawDart(c, seconds, x, y, tx, ty, size, dir) {
  const { box, line, oval } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const { u, at, to } = flying("blowpipe", t, x, y, tx, ty, size, dir, 3);
  const see = c.globalAlpha;
  const puff = (t - SHOT.blowpipe) / 0.2;
  if (puff >= 0 && puff < 1) {
    const [px, py] = at(0);
    c.globalAlpha = see * (1 - puff) * 0.8;
    for (let i = 0; i < 6; i++) {
      const r = (2 + puff * 4) * size;
      oval(i % 2 ? "#dff7c8" : "#9be05a", px + Math.cos(i * 2.4) * puff * 9 * size - r, py + Math.sin(i * 2.4) * puff * 7 * size - r, 2 * r, 2 * r);
    }
  }
  if (u >= 0 && u < 1) {
    const [px, py] = at(u);
    const [qx, qy] = at(u - 0.02);
    const far = Math.hypot(px - qx, py - qy) || 1;
    const [dx, dy] = [((px - qx) / far) * size, ((py - qy) / far) * size];
    for (let k = 1; k < 7; k++) {
      c.globalAlpha = see * (1 - k / 7) * 0.8;
      const [ax, ay] = at(Math.max(0, u - k * 0.05));
      box(k % 2 ? "#6fd02a" : "#c8ff7a", ax, ay + Math.sin(k * 2 + t * 40) * 2 * size, 2.5 * size, 2.5 * size);
    }
    c.globalAlpha = see;
    line("#20b89e", px - dx * 9, py - dy * 9, px - dx * 5, py - dy * 5, 4 * size);
    line("#d8dce6", px - dx * 6, py - dy * 6, px, py, 2 * size);
    line("#8fe03a", px, py, px + dx * 3, py + dy * 3, 2 * size);
  } else if (u >= 1) {
    const age = (t - SPEC_HITS.blowpipe[0]) / 0.22;
    c.globalAlpha = see * Math.max(0, 1 - age);
    if (age < 1) for (let i = 0; i < 9; i++) box(i % 2 ? "#6fd02a" : "#c8ff7a", to[0] + Math.cos(i * 0.7) * age * 15 * size, to[1] + (Math.sin(i * 0.7) * age * 12 + age * age * 8) * size, 3 * size, 3 * size);
  }
  c.globalAlpha = see;
}
// The trident's spell: a swirl of venom and purple light
function drawSwampBolt(c, seconds, x, y, tx, ty, size, dir) {
  const { box, oval } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const { u, at, to } = flying("trident", t, x, y, tx, ty, size, dir, 5);
  const see = c.globalAlpha;
  const disc = (color, px, py, r) => oval(color, px - r * size, py - r * size, 2 * r * size, 2 * r * size);
  const colors = ["#3f9a1e", "#a6e83a", "#8a34c4"];
  if (t > 0.1 && u < 0) {
    const near = (t - 0.1) / (SHOT.trident - 0.1);
    const [px, py] = [x + ({ left: 8, right: 24 }[dir] ?? 0) * size, y + (dir === "up" || dir === "down" ? -18 : -14) * size];
    for (let i = 0; i < 10; i++) {
      const left = 1 - ((near * 1.6 + i / 10) % 1);
      c.globalAlpha = see * near;
      box(colors[i % 3], px + Math.cos(i * 2.4 + near * 4) * left * 16 * size, py + Math.sin(i * 2.4 + near * 4) * left * 16 * size, 2 * size, 2 * size);
    }
  } else if (u >= 0 && u < 1) {
    for (let k = 8; k > 0; k--) {
      const [px, py] = at(Math.max(0, u - k * 0.045));
      const off = Math.sin(k * 1.1 + t * 30) * 4 * size;
      c.globalAlpha = see * (1 - k / 9) * 0.8;
      disc(colors[k % 3], px, py + off, 4 - k * 0.3);
    }
    c.globalAlpha = see;
    const [px, py] = at(u);
    disc("#5b1f8a", px, py, 6.5), disc("#6fd02a", px, py, 5), disc("#e6ffb0", px, py, 2.4);
  } else if (u >= 1) {
    const age = (t - SPEC_HITS.trident[0]) / 0.3;
    c.globalAlpha = see * Math.max(0, 1 - age);
    if (age < 1) {
      for (let i = 0; i < 14; i++) box(colors[i % 3], to[0] + Math.cos(i * 0.449) * (5 + age * (i % 2 ? 24 : 15)) * size, to[1] + Math.sin(i * 0.449) * (5 + age * (i % 2 ? 20 : 13)) * size, 3.5 * size, 3.5 * size);
      disc("#a6e83a", ...to, 8 * (1 - age));
    }
  }
  c.globalAlpha = see;
}
// The twisted bow's arrow, with a green streak behind it
function drawTwistedArrow(c, seconds, x, y, tx, ty, size, dir) {
  const { box, line } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const { u, at, to, far: whole } = flying("twistedbow", t, x, y, tx, ty, size, dir, 5);
  const see = c.globalAlpha;
  if (u >= 0 && u < 1) {
    const [px, py] = at(u);
    const [qx, qy] = at(u - 0.02);
    const far = Math.hypot(px - qx, py - qy) || 1;
    const [dx, dy] = [((px - qx) / far) * size, ((py - qy) / far) * size];
    for (let k = 1; k < 9 && 11 + k * 5 < u * whole + 16; k++) {
      c.globalAlpha = see * (1 - k / 9) * 0.8;
      line(k % 2 ? "#8fd12a" : "#dff7a8", px - dx * (6 + k * 5), py - dy * (6 + k * 5), px - dx * (11 + k * 5), py - dy * (11 + k * 5), 2 * size);
    }
    c.globalAlpha = see;
    line("#8a5a2c", px - dx * 16, py - dy * 16, px, py, 1.5 * size);
    line("#8fd12a", px - dx * 16, py - dy * 16, px - dx * 12, py - dy * 12, 3 * size);
    line("#c0281c", px, py, px + dx * 4, py + dy * 4, 3 * size);
  } else if (u >= 1) {
    const age = (t - SPEC_HITS.twistedbow[0]) / 0.22;
    if (age >= 1) return;
    c.globalAlpha = see * (1 - age);
    for (let i = 0; i < 10; i++) {
      const turn = i * 2.4;
      const out = 4 + age * (10 + (i % 3) * 5);
      box(["#8fd12a", "#ffffff", "#c9c6cd"][i % 3], to[0] + Math.cos(turn) * out * size, to[1] + Math.sin(turn) * out * size, 2 * size, 2 * size);
    }
    c.globalAlpha = see;
  }
}
// One plain arrow, for the usual shots of the dark bow and the magic shortbow
const ARROWS = { loose: ["#4a4550", "#c0281c", "#241f28"], nip: ["#8a5a2c", "#4fc3c8", "#e9e1cf"] };
function drawPlainArrow(c, kind, seconds, x, y, tx, ty, size, dir) {
  const { line, box } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const { u, at, to } = flying(kind, t, x, y, tx, ty, size, dir, kind === "loose" ? 7 : 3);
  const [shaft, head, feather] = ARROWS[kind];
  const see = c.globalAlpha;
  if (u >= 0 && u < 1) {
    const [px, py, dx, dy] = heading(at, u, size);
    line(shaft, px - dx * 15, py - dy * 15, px, py, 1.6 * size);
    line(feather, px - dx * 15, py - dy * 15, px - dx * 11, py - dy * 11, 3 * size);
    line(head, px, py, px + dx * 4, py + dy * 4, 3 * size);
  } else if (u >= 1) {
    const age = (t - BASIC_HITS[kind][0]) / 0.18;
    c.globalAlpha = see * Math.max(0, 1 - age);
    if (age < 1) for (let i = 0; i < 7; i++) box(i % 2 ? head : "#ffffff", to[0] + Math.cos(i * 0.9) * (3 + age * 11) * size, to[1] + Math.sin(i * 0.9) * (3 + age * 11) * size, 2 * size, 2 * size);
  }
  c.globalAlpha = see;
}
// Where something in flight is, and one step of the way it is heading
function heading(at, u, size) {
  const [px, py] = at(u);
  const [qx, qy] = at(u - 0.02);
  const far = Math.hypot(px - qx, py - qy) || 1;
  return [px, py, ((px - qx) / far) * size, ((py - qy) / far) * size];
}
// Descent of Dragons: two black dragons' heads out of a shroud of smoke, one on a
// low path and one on a high path that lands after it
function drawDragonArrows(c, seconds, x, y, tx, ty, size, dir) {
  const { box, poly, oval, line } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const see = c.globalAlpha;
  const disc = (color, px, py, r) => oval(color, px - r * size, py - r * size, 2 * r * size, 2 * r * size);
  if (t > 0.08 && t < SHOT.darkbow) {
    // Darkness drawn in to the arrow
    const near = (t - 0.08) / (SHOT.darkbow - 0.08);
    const [px, py] = flying("darkbow", t, x, y, tx, ty, size, dir, 0).at(0);
    for (let i = 0; i < 16; i++) {
      const left = 1 - ((near * 2 + i / 16) % 1);
      c.globalAlpha = see * near * 0.9;
      box(["#17131b", "#3a3042", "#7d1a12"][i % 3], px + Math.cos(i * 2.4 + near * 3) * left * 24 * size, py + Math.sin(i * 2.4 + near * 3) * left * 24 * size, 3 * size, 3 * size);
    }
    c.globalAlpha = see;
  }
  [[-3, 0], [26, 0.03]].forEach(([up, late], i) => {
    const lands = SPEC_HITS.darkbow[i];
    const { u, at, to } = flying("darkbow", t, x, y, tx, ty, size, dir, up, SHOT.darkbow + late, lands);
    if (u >= 0 && u < 1) {
      for (let k = 11; k > 0; k--) {
        const [ax, ay] = at(Math.max(0, u - k * 0.04));
        c.globalAlpha = see * (1 - k / 12) * 0.75;
        disc(k % 3 ? "#17131b" : "#3a3042", ax + Math.sin(k * 2.1 + t * 25) * 3 * size, ay + Math.cos(k * 1.7 + t * 25) * 3 * size, 7.5 - k * 0.4);
      }
      c.globalAlpha = see;
      const [px, py, dx, dy] = heading(at, u, size);
      const way = dx < 0 ? -1 : 1; // The right way up, whichever way it goes
      const point = ([a, b]) => [px + dx * a - dy * b * way, py + dy * a + dx * b * way];
      const face = (color, ...points) => poly(color, ...points.map(point));
      const jaw = 2 + 2 * Math.sin(t * 40); // Snapping as it goes
      face("#0d0b10", [-13, -7], [-3, -10], [6, -7], [17, -3], [17, 1], [5, 2], [14, 5 + jaw], [12, 8 + jaw], [-2, 8], [-13, 7]);
      face("#36313c", [-11, -5], [-3, -8], [5, -5.4], [15, -2], [14, -0.4], [3, 0], [-11, 2]);
      face("#232028", [-10, 2], [3, 3], [12, 5.6 + jaw], [11, 6.8 + jaw], [-2, 6.4]);
      face("#8f1a12", [3, 0.8], [13, 0.4], [11, 3 + jaw], [3, 3]);
      // Horns, teeth and an eye
      for (const [a, b, e, f] of [[-4, -8, -17, -15], [-8, -5, -20, -7]]) face("#e6dfcc", [a, b], [a - 4, b + 3], [e, f]);
      for (const a of [6, 9, 12]) face("#f4efe0", [a, 0], [a + 2, 0], [a + 1, 3]), face("#f4efe0", [a - 1, 4 + jaw * (a / 14)], [a + 1, 4 + jaw * (a / 14)], [a, 1.6 + jaw * (a / 14)]);
      face("#ff3a2a", [1, -5.4], [5, -4], [1, -3]);
    } else if (u >= 1) {
      const age = (t - lands) / 0.2;
      if (age >= 1) return;
      c.globalAlpha = see * (1 - age) * 0.85;
      for (let k = 0; k < 9; k++) disc(k % 2 ? "#17131b" : "#3a3042", to[0] + Math.cos(k * 0.7) * (4 + age * 17) * size, to[1] + Math.sin(k * 0.7) * (4 + age * 15) * size, 6 * (1 - age * 0.6));
      c.globalAlpha = see * (1 - age);
      for (let k = 0; k < 8; k++) {
        const turn = k * 0.785 + i * 0.4;
        line(k % 2 ? "#ff5a36" : "#8f1a12", to[0] + Math.cos(turn) * (4 + age * 12) * size, to[1] + Math.sin(turn) * (4 + age * 12) * size, to[0] + Math.cos(turn) * (9 + age * 20) * size, to[1] + Math.sin(turn) * (9 + age * 20) * size, 2 * size);
      }
    }
    c.globalAlpha = see;
  });
}
// Snapshot: sparks round the bow, and two arrows in a row, flat and fast
function drawSnapshot(c, seconds, x, y, tx, ty, size, dir) {
  const { box, line } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const see = c.globalAlpha;
  const colors = ["#fff3b0", "#5fd0b8", "#ffffff"];
  if (t < 0.56) {
    // They drift off the bow until just after the second shot.
    const [px, py] = flying("shortbow", t, x, y, tx, ty, size, dir, 0).at(0);
    for (let i = 0; i < 16; i++) {
      const age = (t * 3.4 + i * 0.618) % 1;
      c.globalAlpha = see * (1 - age) * Math.min(1, t * 12, (0.56 - t) * 12);
      const s = i % 3 ? 1.5 : 2.5;
      box(colors[i % 3], px + (Math.sin(i * 2.4) * (6 + age * 11)) * size, py + (Math.cos(i * 1.7) * 7 + age * 9) * size, s * size, s * size);
    }
    c.globalAlpha = see;
  }
  SNAPS.forEach((sets, i) => {
    const lands = SPEC_HITS.shortbow[i];
    const { u, at, to, far: whole } = flying("shortbow", t, x, y, tx, ty, size, dir, 2, sets, lands);
    if (u >= 0 && u < 1) {
      const [px, py, dx, dy] = heading(at, u, size);
      for (let k = 1; k < 8 && 14 + k * 6 < u * whole + 16; k++) {
        c.globalAlpha = see * (1 - k / 8) * 0.7;
        line(k % 2 ? "#fff3b0" : "#5fd0b8", px - dx * (9 + k * 6), py - dy * (9 + k * 6), px - dx * (14 + k * 6), py - dy * (14 + k * 6), 1.5 * size);
      }
      c.globalAlpha = see;
      line("#8a5a2c", px - dx * 14, py - dy * 14, px, py, 1.5 * size);
      line("#e9e1cf", px - dx * 14, py - dy * 14, px - dx * 10, py - dy * 10, 3 * size);
      line("#4fc3c8", px, py, px + dx * 4, py + dy * 4, 3 * size);
    } else if (u >= 1) {
      const age = (t - lands) / 0.18;
      if (age >= 1) return;
      c.globalAlpha = see * (1 - age);
      for (let k = 0; k < 8; k++) {
        const turn = k * 0.785 + i * 0.4;
        line(colors[k % 3], to[0] + Math.cos(turn) * (3 + age * 9) * size, to[1] + Math.sin(turn) * (3 + age * 9) * size, to[0] + Math.cos(turn) * (6 + age * 14) * size, to[1] + Math.sin(turn) * (6 + age * 14) * size, 1.5 * size);
      }
    }
    c.globalAlpha = see;
  });
}
// The voidwaker's purple lightning, on whoever it is used on
function drawVoid(c, seconds, x, y, size) {
  const { line, box, oval } = pen(c);
  const t = seconds / SPEC_SECONDS;
  const see = c.globalAlpha;
  const at = SPEC_HITS.voidwaker[0];
  if (t < at) {
    // It gathers over them
    for (let i = 0; i < 10; i++) {
      const turn = i * 2.4 + seconds * 6;
      const out = (1 - t / at) * 20 + 3;
      box(i % 2 ? "#e07bff" : "#8a2fd0", x + (16 + Math.cos(turn) * out) * size, y + (-14 + Math.sin(turn) * out * 0.5) * size, 2 * size, 2 * size);
    }
    return;
  }
  const age = (t - at) / 0.42;
  if (age >= 1) return;
  if (age < 0.7) {
    const random = numbers(Math.floor(age * 9) + 5);
    c.globalAlpha = see * (1 - age / 0.7);
    for (const start of [-12, 0, 12]) {
      const bolt = [[16 + start, -70]];
      for (let k = 1; k < 7; k++) bolt.push([16 + start * (1 - k / 6) + random(15) - 7, -70 + k * 17]);
      bolt.push([16, 44]);
      for (const [color, wide] of [["#5c1784", 5], ["#c04dff", 3], ["#ffe6ff", 1]]) {
        bolt.slice(1).forEach(([a, b], k) => line(color, x + bolt[k][0] * size, y + bolt[k][1] * size, x + a * size, y + b * size, wide * size * (start ? 0.6 : 1)));
      }
    }
  }
  c.globalAlpha = see * (1 - age) * 0.5;
  const wide = 20 + age * 34;
  oval("#8a2fd0", x + (16 - wide / 2) * size, y + (44 - wide / 6) * size, wide * size, (wide / 3) * size);
  c.globalAlpha = see * (1 - age);
  for (let i = 0; i < 18; i++) {
    const turn = i * 2.4;
    const out = 6 + age * (14 + (i % 4) * 6);
    box(["#5c1784", "#c04dff", "#ffd6ff"][i % 3], x + (16 + Math.cos(turn) * out) * size, y + (26 + Math.sin(turn) * out - age * 16) * size, 3 * size, 3 * size);
  }
  c.globalAlpha = see;
}
// Ice barrage where it lands, over someone whose 32 by 48 picture is at x, y.
// seconds since then. A block of ice shoots up around all of them, and stays.
function drawIce(c, seconds, x, y, size) {
  const { poly, line } = pen(c);
  const see = c.globalAlpha;
  const grown = Math.min(1, 0.15 + seconds / 0.22);
  const at = ([a, b]) => [x + a * size, y + (50 - (50 - b) * grown) * size];
  const face = (color, ...points) => poly(color, ...points.map(at));
  // Rough edges, down the left, the corner nearest you, and the right
  const left = [[-6, -9], [-7, 5], [-4, 13], [-7, 24], [-5, 35], [-7, 46]];
  const corner = [[23, -4], [22, 9], [25, 20], [22, 31], [24, 41], [23, 52]];
  const right = [[38, -10], [39, 4], [36, 12], [39, 25], [36, 34], [38, 45]];
  const top = [[-6, -9], [10, -15], [38, -10], [23, -4]];
  c.globalAlpha = see * 0.9;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const edge = [left[0], top[1], right[0], ...right.slice(1), corner.at(-1), ...left.slice(1).reverse()].map(([a, b]) => [a + dx, b + dy]);
    for (let i = 0; i < edge.length; i++) line("#4f6880", ...at(edge[i]), ...at(edge[(i + 1) % edge.length]), size);
  }
  // Clear enough to tell who is in it
  c.globalAlpha = see * 0.62;
  face("#cfdbe8", ...left, ...[...corner].reverse());
  face("#93a7bd", ...corner, ...[...right].reverse());
  face("#f4f9fd", ...top);
  // Where the light catches it
  c.globalAlpha = see * 0.6;
  face("#eef5fb", left[0], [6, -7], [1, 12], left[2], left[1]);
  face("#eef5fb", left[3], [5, 20], [9, 34], left[4]);
  face("#b3c5d8", [10, -6], corner[0], corner[1], [15, 12]);
  face("#b3c5d8", [12, 30], corner[3], corner[4], corner[5], [10, 48]);
  face("#7489a2", corner[2], [31, 16], right[3], [30, 33]);
  face("#aebfd1", corner[0], right[0], right[1], [29, 8]);
  // Crystals in it
  c.globalAlpha = see * 0.85;
  for (const [a, b, r] of [[2, 27, 4], [15, 1, 3], [30, 24, 3], [17, 40, 4], [31, 42, 3], [0, 6, 2]]) {
    face("#ffffff", [a, b - r * 1.5], [a + r, b], [a, b]);
    face("#dbe8f3", [a, b - r * 1.5], [a, b], [a - r, b]);
    face("#8fa6bf", [a - r, b], [a + r, b], [a, b + r * 1.5]);
  }
  // Shards flying off as it lands
  if (seconds < 0.6) {
    c.globalAlpha = see * (1 - seconds / 0.6);
    for (let i = 0; i < 12; i++) {
      const turn = (i / 12) * 2 * Math.PI;
      const out = 16 + seconds * 46;
      const [a, b] = [16 + Math.cos(turn) * out, 18 + Math.sin(turn) * out * 1.2];
      poly(i % 2 ? "#ffffff" : "#a9cdea", [x + a * size, y + (b - 4) * size], [x + (a + 2) * size, y + b * size], [x + a * size, y + (b + 4) * size], [x + (a - 2) * size, y + b * size]);
    }
  }
  c.globalAlpha = see;
}
// One that missed: spray flying up and falling back
const SPLASH_SHOWS = 0.9; // Seconds
function drawSplash(c, seconds, x, y, size) {
  const { box, oval } = pen(c);
  const age = seconds / SPLASH_SHOWS;
  const see = c.globalAlpha;
  c.globalAlpha = see * Math.min(1, 2 * (1 - age));
  const wide = 14 + age * 26;
  oval("#8fc9e8", x + (16 - wide / 2) * size, y + 41 * size, wide * size, 7 * size);
  for (let i = 0; i < 16; i++) {
    const way = Math.sin(i * 2.4);
    const [a, b] = [16 + way * 26 * age, 40 - (26 + (i % 4) * 7) * 4 * age * (1 - age)];
    box(i % 3 ? "#4aa3d8" : "#e8faff", x + a * size, y + b * size, 3 * size, 3 * size);
  }
  c.globalAlpha = see;
}
// What drifts off the finest capes, all the time. dir is the way they face, and
// seconds only has to keep going up.
function drawParticles(c, outfit, dir, seconds, x, y, size) {
  const { particles, hem } = capeOf(outfit) ?? {};
  if (!particles) return;
  const see = c.globalAlpha;
  const { box } = pen(c);
  const at = (color, a, b, w, h) => box(color, x + a * size, y + b * size, w * size, h * size);
  // Off the whole cape from behind, or either side of you from the front
  const [middle, wide] = { up: [16, 13], down: [16, 17], left: [23, 7], right: [9, 7] }[dir];
  const drift = { left: 7, right: -7 }[dir] ?? 0;
  const embers = particles === "embers";
  const shards = particles === "shards";
  for (let i = 0; i < (embers ? 22 : shards ? 16 : 14); i++) {
    const age = (seconds / (embers ? 1.7 : 2.2) + i * 0.618) % 1;
    let across = Math.sin(i * i * 1.3 + i + 0.6); // -1 to 1, the same each time round
    // As many shards on the left as on the right, and as many stars, and likewise the infernal cape's embers
    if (shards || capeOf(outfit).lava) across = (i & 2 ? 1 : -1) * (0.25 + 0.75 * ((i * 0.618) % 1));
    if (dir === "down") across = Math.sign(across) * (0.65 + Math.abs(across) * 0.35); // Not over your face
    const a = middle + across * (wide + (embers ? 3 : 0)) + drift * age;
    if (embers) {
      // Rising, swaying, and cooling as they go
      const s = age < 0.7 && i % 4 ? 2 : 1;
      c.globalAlpha = see * Math.min(1, (1 - age) * 2);
      at(["#fff3a0", "#ffd23f", "#ff8a1f", "#d8401a"][Math.floor(age * 4)], a + Math.sin(seconds * 4 + i) * 1.5, 41 - age * 46 + Math.sin(i * 5) * 4, s, s);
    } else if (shards && i % 2) {
      // Splinters of the void, edged like the three kinds of it
      const b = 40 - age * 26 + Math.sin(i * 5) * 5;
      c.globalAlpha = see * Math.sin(age * Math.PI);
      const edge = ["#c04bff", "#c04bff", "#2ee6a0", "#28c4ee"][(i >> 1) % 4];
      at(edge, a + 1, b - 2, 1, 6);
      at(edge, a, b - 1, 3, 3);
      at("#07040f", a + 1, b - 1, 1, 3);
    } else {
      // Twinkling stars in the colours of the hem
      const b = 18 + ((i * 7) % 25) - age * 8;
      const bright = Math.sin(age * Math.PI);
      const color = i % 3 && hem ? hem[i % hem.length] : "#ffffff";
      c.globalAlpha = see * bright;
      at(color, a, b, 1, 1);
      if (bright > 0.55) at(color, a - 1, b, 3, 1), at(color, a, b - 1, 1, 3);
    }
  }
  c.globalAlpha = see;
}
const BESIDE = [-14, 34, -4, 46, -9]; // Places clear of your face, for things that rise or fall
const capePictures = new Map();
function capePicture(cape, packColor) {
  const key = cape.pack ? packColor : cape;
  if (!capePictures.has(key)) {
    capePictures.set(key, cape.picture ? picture(cape.picture) : drawing(32, 32, (p) => {
      if (cape.pack) return drawPack(p, 2, 5, 1, packColor);
      if (cape.quiver) return drawQuiver(p, [10, 11], [25, 27], 6);
      if (cape.rift) {
        p.poly("#7a18c4", [18, 0], [21, 9], [31, 6], [24, 17], [26, 22], [15, 25], [8, 32], [10, 22], [1, 20], [8, 13], [6, 7], [14, 9]);
        p.poly("#c04bff", [17.5, 3], [20, 11], [27, 8.5], [22, 17], [23, 21], [14, 23], [10, 28], [12, 20.5], [4, 19], [10, 14], [8.5, 9], [15, 11]);
        return p.poly("#07040f", [17, 7], [19, 13], [23, 12], [20, 17], [20, 19.5], [13.5, 21], [13, 19], [8, 18], [12, 15], [11.5, 12], [15, 13]);
      }
      if (cape.badge) return drawBadge(p, cape.badge, 2, 2, 3);
      drawIcon(p, cape.icon, shade(cape.trim, 0.6), 3, 3, 4);
      drawIcon(p, cape.icon, cape.trim, 2, 2, 4);
    }));
  }
  return capePictures.get(key);
}
