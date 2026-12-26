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
};
const capeOf = (outfit) => CAPES[CAPE_NAMES[outfit.cape]];

function drawIcon({ box }, icon, color, x, y, size = 1) {
  icon.split("|").forEach((row, i) => [...row].forEach((on, j) => on === "X" && box(color, x + j * size, y + i * size, size, size)));
}

// The emotes anyone can do, as in EMOTES in game.py. "cape" comes after them.
const EMOTES = {
  wave: "Wave", bow: "Bow", cheer: "Cheer", clap: "Clap", laugh: "Laugh", cry: "Cry",
  think: "Think", angry: "Angry", dance: "Dance", jig: "Jig", spin: "Spin", headbang: "Headbang",
};

// Where the body goes, for t from 0 to 1 through one go. Arms are the elbow and
// the hand on the left of the picture; the other side is a mirror image.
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
  sneak: (t) => ({ dir: t < 0.5 ? "right" : "left", bob: 1 }),
  flip: (t) => ({ ...POSES.spin(t), lift: 12 * Math.sin(Math.PI * t) }),
  drink: (t) => ({ arms: [REST, [2, 23, 14, t < 0.7 ? 16 : 24]], head: [0, t < 0.7 ? -1 : 0], over: true }),
  sway: (t) => ({ arms: [[1, 20, -2, 21 + 3 * wave2(t)], [1, 20, -2, 21 - 3 * wave2(t)]], head: [2 * wave2(t), 0] }),
};
const POSE_SPEED = { bow: 0.4, think: 0.6, spin: 1.6, flip: 1.2, pray: 0.5, sneak: 0.6, sway: 0.6, dance: 1.2, drink: 0.6 }; // Goes a second

const poseName = (outfit, kind) => (kind === "cape" ? (capeOf(outfit)?.pose ?? "cheer") : kind);

// Someone doing an emote, seconds after it began, with how far up they are
const FRAMES = 12;
function emoting(outfit, kind, seconds) {
  const name = poseName(outfit, kind);
  const frame = Math.floor(((seconds * (POSE_SPEED[name] ?? 1)) % 1) * FRAMES);
  const pose = POSES[name](frame / FRAMES);
  return { sprite: poseSprite(outfit, name, frame, pose), lift: pose.lift ?? 0 };
}

// What appears around someone, whose 32 by 48 picture is at x, y.
function drawAround(c, outfit, kind, seconds, x, y, size) {
  const { box, oval, line } = pen(c);
  const at = (color, a, b, w, h) => box(color, x + a * size, y + b * size, w * size, h * size);
  const loop = (every, offset = 0) => (seconds / every + offset) % 1;
  if (kind === "barrage") {
    // Frost gathering round their hands
    for (let i = 0; i < 12; i++) {
      const out = loop(0.6, i * 0.31);
      const turn = i * 2.4 + seconds * 3;
      at(i % 2 ? "#e8faff" : "#7fd0f5", (i % 2 ? 7 : 25) + Math.cos(turn) * (9 - out * 7), 13 + Math.sin(turn) * (9 - out * 7), 2, 2);
    }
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
    const image = capePicture(cape);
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
// Ice barrage where it lands, over someone whose 32 by 48 picture is at x, y.
// seconds since then. It bursts out of the ground, then stays round their legs.
function drawIce(c, seconds, x, y, size) {
  const { poly } = pen(c);
  const see = c.globalAlpha;
  const grown = Math.min(1, seconds / 0.25);
  const settled = Math.max(0, Math.min(1, (seconds - 0.7) / 0.4)); // The tall ones sink again.
  // Where each stands, how wide and tall it is, and how far it leans
  const spikes = [[2, 7, 34, -7], [30, 7, 32, 7], [16, 8, 40, 0], [9, 8, 27, -4], [24, 8, 29, 4], [-3, 6, 17, -6], [35, 6, 16, 6], [13, 7, 17, -1], [20, 7, 15, 2]];
  spikes.forEach(([a, wide, tall, lean], i) => {
    const up = tall * grown * (1 - settled * (i < 5 ? 0.45 : 0));
    const foot = i < 5 ? 45 : 48;
    const at = (p, q) => [x + p * size, y + q * size];
    const tip = at(a + lean * grown, foot - up);
    c.globalAlpha = see * 0.78;
    poly("#1d5f8f", at(a - wide / 2 - 1, foot + 1), [tip[0], tip[1] - 2 * size], at(a + wide / 2 + 1, foot + 1));
    poly("#6cc4ee", at(a - wide / 2, foot), tip, at(a + wide / 2, foot));
    poly("#dff7ff", at(a - wide / 2, foot), tip, at(a - wide / 6, foot));
  });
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
  for (let i = 0; i < (embers ? 22 : 14); i++) {
    const age = (seconds / (embers ? 1.7 : 2.2) + i * 0.618) % 1;
    let across = Math.sin(i * i * 1.3 + i + 0.6); // -1 to 1, the same each time round
    if (dir === "down") across = Math.sign(across) * (0.65 + Math.abs(across) * 0.35); // Not over your face
    const a = middle + across * (wide + (embers ? 3 : 0)) + drift * age;
    if (embers) {
      // Rising, swaying, and cooling as they go
      const s = age < 0.7 && i % 4 ? 2 : 1;
      c.globalAlpha = see * Math.min(1, (1 - age) * 2);
      at(["#fff3a0", "#ffd23f", "#ff8a1f", "#d8401a"][Math.floor(age * 4)], a + Math.sin(seconds * 4 + i) * 1.5, 41 - age * 46 + Math.sin(i * 5) * 4, s, s);
    } else {
      // Twinkling stars in the colours of the hem
      const b = 18 + ((i * 7) % 25) - age * 8;
      const bright = Math.sin(age * Math.PI);
      const color = i % 3 ? hem[i % hem.length] : "#ffffff";
      c.globalAlpha = see * bright;
      at(color, a, b, 1, 1);
      if (bright > 0.55) at(color, a - 1, b, 3, 1), at(color, a, b - 1, 1, 3);
    }
  }
  c.globalAlpha = see;
}
const BESIDE = [-14, 34, -4, 46, -9]; // Places clear of your face, for things that rise or fall
const capePictures = new Map();
function capePicture(cape) {
  if (!capePictures.has(cape)) {
    capePictures.set(cape, cape.picture ? picture(cape.picture) : drawing(32, 32, (p) => {
      drawIcon(p, cape.icon, shade(cape.trim, 0.6), 3, 3, 4);
      drawIcon(p, cape.icon, cape.trim, 2, 2, 4);
    }));
  }
  return capePictures.get(cape);
}
