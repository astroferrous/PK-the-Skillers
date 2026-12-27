"use strict";
// The Barrows: the brothers, their mounds, the tunnels, and the winner's scene.
// barrows.py has the rules.

// They are spirits, so all of them are red and you can see a little way through
// them. style is as for any character, and weapon draws what is in their hands,
// with the grip at 0, 0 and up being less than it.
const BROTHERS = {
  Ahrim: {
    name: "Ahrim the Blighted", prayer: "magic", says: "magic",
    style: { hat: "hood", hatMain: "#4c4a58", hatTrim: "#6d6a7c", torso: "Trimmed", main: "#56536a", trim: "#8f8a6a", legs: "Robe", leg: "#4a4759", hands: "Gloves", glove: "#3a3846" },
    // A long staff, forked at both ends
    weapon({ line, poly }) {
      line("#4a3a2c", 0, -34, 0, 14, 3);
      line("#7d6650", 0, -34, 0, 14, 1);
      for (const [end, way] of [[-34, -1], [14, 1]]) {
        poly("#8f8a6a", [-1, end], [-7, end + way * 4], [-6, end + way * 10], [-3, end + way * 5], [2, end + way * 3], [6, end + way * 11], [7, end + way * 4], [4, end]);
      }
    },
  },
  Dharok: {
    name: "Dharok the Wretched", prayer: "melee", says: "melee",
    style: { hat: "helm", crest: "ridge", hatMain: "#7a6a52", hatTrim: "#a08c68", torso: "Platebody", arms: "Shoulder guards", guard: "#7a6a52", spikes: true, main: "#6e604c", trim: "#a08c68", hands: "Gloves", glove: "#54493a", leg: "#5a4e40", feet: "Boots", shoe: "#4a4036" },
    // A greataxe with one huge blade
    weapon({ line, poly }) {
      line("#4a3526", 0, -26, 0, 15, 3);
      line("#7d5c40", 0, -26, 0, 15, 1);
      poly("#8d8a92", [2, -32], [-9, -38], [-16, -30], [-17, -20], [-12, -11], [2, -19]);
      poly("#c2bfc8", [-9, -38], [-16, -30], [-17, -20], [-12, -11], [-13, -20], [-12, -29]);
      poly("#6d6a72", [3, -30], [9, -27], [3, -22]);
    },
  },
  Guthan: {
    name: "Guthan the Infested", prayer: "melee", says: "melee",
    style: { hat: "horned", hatMain: "#6f7460", hatTrim: "#a8a888", torso: "Platebody", main: "#666b58", trim: "#a8a888", arms: "Bare", hands: "Bracers", bracer: "#7d8268", leg: "#565a4a", legs: "Skirt", feet: "Boots", shoe: "#4a4c40", skin: "#b08a70" },
    // A warspear
    weapon({ line, poly }) {
      line("#54402c", 0, -34, 0, 17, 3);
      line("#8a6c4c", 0, -34, 0, 17, 1);
      poly("#9a9a94", [1, -50], [6, -39], [4, -34], [-2, -34], [-4, -39]);
      poly("#d0d0ca", [1, -50], [1, -34], [-2, -34], [-4, -39]);
    },
  },
  Karil: {
    name: "Karil the Tainted", prayer: "ranged", says: "a crossbow",
    style: { hat: "bandana", hatMain: "#5c4a38", hatTrim: "#5c4a38", torso: "Belted", main: "#5a4634", trim: "#8a6c4a", belt: "#3a2c20", arms: "Shoulder guards", guard: "#6a5440", spikes: true, legs: "Skirt", leg: "#4c3b2c", hands: "Long gloves", glove: "#3f3126", feet: "Boots", shoe: "#3a2d22" },
    // A crossbow, pointing down
    weapon({ line, poly, box }) {
      box("#4a3526", -1, -5, 4, 17);
      box("#7d5c40", -1, -5, 1, 17);
      poly("#6a6660", [1, 8], [-10, 3], [-12, -2], [-8, 0], [1, 4], [10, 0], [14, -2], [12, 3]);
      line("#d8d2c0", -11, -1, 1, -3);
      line("#d8d2c0", 13, -1, 1, -3);
      box("#c2bfc8", 0, 10, 2, 5);
    },
  },
  Torag: {
    name: "Torag the Corrupted", prayer: "melee", says: "melee", both: true,
    style: { hat: "helm", crest: "none", hatMain: "#6a6870", hatTrim: "#918e98", torso: "Platebody", arms: "Shoulder guards", guard: "#75727c", main: "#605e68", trim: "#918e98", hands: "Gloves", glove: "#4a4850", leg: "#54525c", feet: "Boots", shoe: "#44424a" },
    // One of a pair of hammers, hanging head down
    weapon({ line, slab }) {
      line("#4a3526", 0, -7, 0, 6, 3);
      line("#7d5c40", 0, -7, 0, 6, 1);
      slab("#8d8a92", -7, 5, 11, 9);
      slab("#6d6a72", -9, 7, 3, 5);
      slab("#6d6a72", 3, 7, 3, 5);
    },
  },
  Verac: {
    name: "Verac the Defiled", prayer: "melee", says: "melee, sometimes right through prayer",
    style: { hat: "helm", crest: "cone", hatMain: "#7d7460", hatTrim: "#a89c7c", torso: "Trimmed", main: "#6e6654", trim: "#a89c7c", arms: "Shoulder guards", guard: "#7d7460", legs: "Robe", leg: "#5c5546", hands: "Bracers", bracer: "#8d846c", feet: "Boots", shoe: "#4c463a" },
    // A flail, its spiked head swinging from a chain
    weapon({ line, ball, box }) {
      line("#4a3526", 0, -15, 0, 8, 3);
      line("#7d5c40", 0, -15, 0, 8, 1);
      for (const [x, y] of [[-3, -17], [-6, -16], [-8, -13], [-9, -10]]) box("#a8a5ae", x, y, 2, 2);
      for (const [x, y] of [[-10, -9], [-4, -5], [-16, -5], [-10, 1]]) box("#c2bfc8", x, y, 3, 3);
      ball("#8d8a92", -14, -8, 11, 10);
    },
  },
};

const brotherSprites = new Map();
function brotherSprite(key, dir = "down", stride = null) {
  const n = stride === null ? null : Math.floor(stride * STEPS) % STEPS;
  const id = [key, dir, n].join();
  if (brotherSprites.has(id)) return brotherSprites.get(id);
  const canvas = newCanvas(32 + 2 * ROOM_LEFT, 48 + ROOM_TOP + ROOM_BELOW);
  const c = canvas.getContext("2d");
  const { style, weapon, both } = BROTHERS[key];
  const plain = { hatMain: "#666666", hatTrim: "#888888", hairStyle: "Bald", hair: "#554444", jaw: "Clean-shaven", skin: "#a08474", eyes: "#ffffff", arms: "Long sleeves", hands: "Bare", legs: "Trousers", feet: "Shoes", shoe: "#4a4038" };
  const hold = (x, back) => {
    const held = newCanvas(canvas.width, canvas.height);
    const h = held.getContext("2d");
    h.save();
    h.translate(ROOM_LEFT + x, ROOM_TOP + 32);
    if (back) h.scale(-1, 1);
    weapon(pen(h));
    h.restore();
    outline(held);
    c.drawImage(held, 0, 0);
  };
  // Left and right of the picture, as each hand hangs there. Seen from the
  // side, the near one is in the middle.
  const side = dir === "left" || dir === "right";
  const grips = side ? [[dir === "right" ? 18 : 14, dir === "right"]] : dir === "down" ? [[5, false], [27, true]] : [[27, true], [5, false]];
  const shown = grips.slice(0, both ? 2 : 1);
  if (dir === "up") shown.forEach((grip) => hold(...grip));
  const body = newCanvas(canvas.width, canvas.height);
  drawBody(body, { ...plain, ...style }, dir, n === null ? null : n / STEPS);
  c.drawImage(body, 0, 0);
  if (dir !== "up") shown.forEach((grip) => hold(...grip));
  // The red of a spirit, over whatever has been drawn
  c.globalCompositeOperation = "source-atop";
  c.fillStyle = "#d0305c78";
  c.fillRect(0, 0, canvas.width, canvas.height);
  brotherSprites.set(id, canvas);
  return canvas;
}

// How much health someone has left, over their head
function drawHealthBar(c, percent, x, y, unit) {
  const wide = Math.round(30 * unit);
  c.fillStyle = "#000";
  c.fillRect(x - wide / 2 - unit, y - unit, wide + 2 * unit, 5 * unit + 2 * unit);
  c.fillStyle = "#b3160c";
  c.fillRect(x - wide / 2, y, wide, 5 * unit);
  c.fillStyle = "#2fae2a";
  c.fillRect(x - wide / 2, y, Math.round((wide * percent) / 100), 5 * unit);
}

const SHOT_FLIES = 0.35; // Seconds that a spell or a bolt takes
function drawBrotherShot(c, key, x0, y0, x1, y1, unit, age) {
  const t = Math.min(1, age / SHOT_FLIES);
  const at = (n) => [x0 + (x1 - x0) * n, y0 + (y1 - y0) * n - Math.sin(n * Math.PI) * 8 * unit];
  const { box, oval, line } = pen(c);
  if (key === "Karil") {
    const [[ax, ay], [bx, by]] = [at(Math.max(0, t - 0.16)), at(t)];
    line("#3a2c20", ax, ay, bx, by, 2 * unit);
    box("#d8d2c0", bx - unit, by - unit, 3 * unit);
    return;
  }
  for (let i = 5; i >= 0; i--) {
    const [x, y] = at(Math.max(0, t - i * 0.05));
    const wide = (11 - i * 1.6) * unit;
    c.globalAlpha = 1 - i * 0.14;
    oval(i ? "#8a3ad0" : "#c98aff", x - wide / 2, y - wide / 2, wide);
  }
  c.globalAlpha = 1;
  const [x, y] = at(t);
  oval("#ffffff", x - 2 * unit, y - 2 * unit, 4 * unit);
}

// ---------- The mounds and the tunnels ----------

// A grassy hill, built up from the outside in and lit from the top left, with
// old stones round its foot
function drawMound(c, x, y, seed) {
  const { oval, box, line, slab } = pen(c, (x - 5) * 32, (y - 4) * 32);
  const random = numbers(seed);
  oval("#00000048", 14, 34, 330, 246);
  const tiers = [["#2f3a1c", 0, 0], ["#3a4722", 9, -7], ["#46552a", 26, -16], ["#526331", 46, -26], ["#5f7139", 70, -36], ["#6b7d42", 98, -45]];
  tiers.forEach(([color, inside, up], i) => {
    const [wide, high] = [312 - inside * 2, 226 - inside * 1.5];
    const [left, top] = [20 + inside, 26 + inside * 0.75 + up * 0.55];
    if (i) oval(shade(color, 0.8), left, top + 6, wide, high);
    oval(color, left, top, wide, high);
  });
  for (let i = 0; i < 520; i++) {
    const [angle, far] = [(random(628) / 100), Math.sqrt(random(1000) / 1000) * 0.93];
    const [a, b] = [176 + Math.cos(angle) * far * 154, 128 + Math.sin(angle) * far * 106];
    const color = random(2) ? "#7d8f4e" : "#36421f";
    if (random(3)) box(color, a, b, 1 + random(3), 1);
    else line(color, a, b, a + 1, b - 4);
  }
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2;
    if (random(5) === 0) continue; // Some have sunk away.
    const [a, b] = [176 + Math.cos(angle) * 158, 141 + Math.sin(angle) * 113];
    slab(shade("#7d7a68", 0.8 + random(5) / 10), a - 7, b - 5, 11 + random(6), 8 + random(4));
  }
  // Bare earth on top, where people dig
  oval("#3f3322", 142, 76, 68, 40);
  oval("#5a4a30", 145, 76, 62, 36);
  for (let i = 0; i < 26; i++) box(random(2) ? "#6d5a3c" : "#443722", 154 + random(44), 82 + random(24), 2 + random(4), 1 + random(2));
}

// Rough olive stone with a black top, as the crypt walls are
function drawCryptWall({ box, slab }, random, beside) {
  box("#0b0a08", 0, 0, 32, 32);
  for (const [dx, dy, ...at] of [[0, -1, 0, 0, 32, 2], [-1, 0, 0, 0, 2, 32], [1, 0, 30, 0, 2, 32]]) if (!beside(dx, dy)) box("#6a6440", ...at);
  if (beside(0, 1)) return;
  box("#1d1b10", 0, 4, 32, 28);
  for (let row = 0; row < 4; row++) {
    for (let i = row % 2 ? -7 : 0; i < 32; i += 14) {
      const from = Math.max(0, i);
      slab(shade("#5e5836", [1, 1.12, 0.86][random(3)]), from, 5 + row * 7, Math.min(32, i + 13) - from, 6);
    }
  }
  box("#7d7650", 0, 3, 32, 1);
}

// A locked door across a tile of a passage, or one with a puzzle, which glows
function drawLockedDoor(c, left, top, unit, sideways, puzzle) {
  const { box, slab } = pen(c);
  const part = (kind, color, x, y, w, h) => kind(color, left + x * unit, top + y * unit, w * unit, h * unit);
  if (sideways) {
    // Across a passage that runs left and right, so seen edge on
    part(box, "#1c1610", 9, -20, 14, 52);
    part(slab, "#5a4028", 10, -18, 12, 49);
    for (const y of [-10, 6, 22]) part(slab, "#3f4440", 9, y, 14, 4);
    if (puzzle) {
      part(box, "#0f2f38", 11, -4, 10, 8);
      part(box, "#5fe0ff", 13, -2, 6, 4);
    }
    return;
  }
  part(box, "#1c1610", 0, -14, 32, 46);
  for (const x of [1, 11, 21]) part(slab, "#5a4028", x, -13, 10, 44);
  for (const y of [-6, 18]) part(slab, "#3f4440", 0, y, 32, 5);
  for (const x of [5, 15, 25]) for (const y of [-5, 19]) part(box, "#7d8780", x, y, 2, 2);
  if (puzzle) {
    part(box, "#0f2f38", 8, 0, 16, 16);
    for (const [x, y, w, h] of [[14, 2, 4, 3], [12, 5, 8, 3], [10, 8, 12, 3], [10, 12, 3, 2], [15, 12, 3, 2], [20, 12, 2, 2]]) part(box, "#5fe0ff", x, y, w, h);
  }
}

// One picture of a door's puzzle: a shape or an arrow, light or dark, over
// some dots. doors.py makes them up.
function drawDoorPicture(canvas, { sides, turn, dots, dark }) {
  const c = canvas.getContext("2d");
  c.clearRect(0, 0, 32, 32);
  const { poly, box } = pen(c);
  const spin = turn === undefined ? 0 : (turn * Math.PI) / 4;
  const round = (r) => Array.from({ length: sides }, (_, i) => {
    const a = ((i + (sides === 4 ? 0.5 : 0)) * 2 * Math.PI) / sides - Math.PI / 2;
    return [16 + r * Math.cos(a), 13 + r * Math.sin(a)];
  });
  const arrow = (grow) => [[0, -10 - grow], [8 + grow, -1 + grow / 2], [2.5 + grow, -1 + grow / 2], [2.5 + grow, 9 + grow], [-2.5 - grow, 9 + grow], [-2.5 - grow, -1 + grow / 2], [-8 - grow, -1 + grow / 2]]
    .map(([x, y]) => [16 + x * Math.cos(spin) - y * Math.sin(spin), 13 + x * Math.sin(spin) + y * Math.cos(spin)]);
  const outlineOf = (grow) => (sides ? round(10 + grow) : arrow(grow));
  poly("#f3e6b8", ...outlineOf(2));
  poly(dark ? "#241d12" : "#e0a030", ...outlineOf(0));
  for (let i = 0; i < dots; i++) box("#5fe0ff", 16 - dots * 2.5 + i * 5 + 1, 28, 3, 3);
}
function doorPictureName({ sides, turn, dots, dark }) {
  const shape = sides ? ["triangle", "square", "pentagon", "hexagon"][sides - 3] : "arrow pointing " + ["up", "up and right", "right", "down and right", "down", "down and left", "left", "up and left"][turn];
  return (dark ? "Dark " : "Light ") + shape + ", " + dots + (dots === 1 ? " dot" : " dots");
}

// A loose slab in a crypt floor, with a secret passage under it
function drawPassage(c, left, top, unit) {
  const { box, slab } = pen(c);
  const part = (kind, color, x, y, w, h) => kind(color, left + x * unit, top + y * unit, w * unit, h * unit);
  part(box, "#1d1b10", 2, 3, 28, 27);
  part(slab, "#6f6846", 4, 5, 24, 22);
  part(box, "#867e58", 6, 7, 20, 2);
  for (const [x, y, w, h] of [[15, 5, 2, 7], [13, 11, 3, 2], [12, 13, 2, 6], [17, 11, 4, 2], [20, 13, 2, 5]]) part(box, "#35321f", x, y, w, h);
}

// Fallen rock, over the top of a mound or a staircase
function drawRubble(c, left, top, unit) {
  const { box, slab } = pen(c);
  const part = (kind, color, x, y, w, h) => kind(color, left + x * unit, top + y * unit, w * unit, h * unit);
  part(box, "#00000060", -14, 20, 60, 12);
  for (const [x, y, w, h, color] of [[-12, 8, 20, 18, "#6d6a5c"], [22, 6, 21, 20, "#5f5c50"], [2, -4, 26, 20, "#7d7a68"], [-4, 16, 18, 14, "#8d8a78"], [14, 14, 22, 16, "#736e52"]]) part(slab, color, x, y, w, h);
}

// ---------- The winner ----------

// Whoever got to the chest first throws their loot about, and everyone else
// has to stand and clap.
function drawRaceVictory(canvas, winner, others, t) {
  const { c, width, height, box, oval, slab, poly, line } = stage(canvas, 340);
  const ground = Math.round(height * 0.56);
  const middle = Math.round(width / 2);
  backdrop(c, "barrows", width, height, (p) => {
    p.box("#0b0a08", 0, 0, width, height);
    const random = numbers(3);
    for (let row = 0; row * 12 < ground - 40; row++) {
      for (let i = row % 2 ? -14 : 0; i < width; i += 28) p.slab(shade("#4c472c", [1, 1.14, 0.84][random(3)]), i, 40 + row * 12, 27, 11);
    }
    p.box("#3c3824", 0, ground, width, height);
    for (let i = 0; i < 90; i++) p.box(random(2) ? "#48442c" : "#302d1c", random(width), ground + 4 + random(Math.max(1, height - ground)), 6 + random(16), 2);
    for (let i = 0; i < 3; i++) p.slab(shade("#6a6440", 1 + i * 0.12), middle - 92 + i * 12, ground + 10 - i * 9, 184 - i * 24, 12);
  });
  // Candles that never quite stay still
  for (const x of [middle - 128, middle + 118]) {
    const flick = Math.sin(t * 11 + x) * 1.5;
    c.globalAlpha = 0.16 + 0.03 * Math.sin(t * 9 + x);
    oval("#ffb13d", x - 45, ground - 92, 100, 90);
    c.globalAlpha = 1;
    slab("#3f3022", x, ground - 40, 6, 62);
    poly("#ff8a2b", [x - 2, ground - 40], [x + 3 + flick, ground - 58], [x + 8, ground - 40]);
    poly("#ffe27a", [x + 1, ground - 40], [x + 3 + flick / 2, ground - 50], [x + 6, ground - 40]);
  }
  // The chest, opening
  const open = Math.min(1, Math.max(0, (t - 0.4) / 0.5));
  const base = ground - 14;
  if (open) {
    c.globalAlpha = 0.35 * open;
    poly("#ffe27a", [middle - 26, base - 24], [middle - 80, base - 110], [middle + 80, base - 110], [middle + 26, base - 24]);
    c.globalAlpha = 1;
  }
  slab("#6d6a5c", middle - 32, base - 27 - 22 * open, 64, 12 + 10 * open);
  slab("#8d8a78", middle - 28, base - 24 - 22 * open, 56, 5 + 10 * open);
  slab("#6d6a5c", middle - 32, base - 24, 64, 26);
  slab("#7d7a68", middle - 28, base - 20, 56, 18);
  if (open) for (let i = 0; i < 6; i++) drawCoins({ oval, box }, middle - 23 + i * 9, base - 18, 1 + (i % 3), i);
  // Coins fly out of it
  for (let i = 0; i < 60 && open; i++) {
    const age = (t - 0.8 - i * 0.09) % 2.4;
    if (age < 0 || t < 0.8 + i * 0.09) continue;
    const [x, y] = [middle + (((i * 53) % 200) - 100) * age, base - 24 - 190 * age + 130 * age * age];
    const wide = [7, 5, 2, 5][Math.floor(t * 8 + i) % 4];
    oval("#a87a12", x - wide / 2, y, wide, 7);
    oval("#ffd23f", x - wide / 2, y, wide, 6);
  }
  // The brothers look on from the wall
  Object.keys(BROTHERS).forEach((key, i, all) => {
    c.globalAlpha = 0.5 + 0.1 * Math.sin(t * 2 + i);
    const x = middle + (i - (all.length - 1) / 2) * 46 + (i < 3 ? -26 : 26);
    drawPerson(c, brotherSprite(key), Math.round(x - 16), Math.round(ground - 62 + Math.sin(t * 1.6 + i * 1.3) * 3));
  });
  c.globalAlpha = 1;
  const jump = Math.abs(Math.sin(t * 5)) * 16;
  oval("#00000060", middle - 12, ground + 62, 26, 6);
  drawPerson(c, spriteOf(winner, "down", jump > 6 ? 0.5 : null, true), middle - 32, Math.round(ground - 32 - jump), 2);
  const each = Math.min(40, (width - 24) / Math.max(1, others.length));
  others.forEach((outfit, i) => {
    const x = middle + (i - (others.length - 1) / 2) * each - 16;
    const y = Math.min(height - 54, ground + 92);
    oval("#00000050", x + 5, y + 42, 22, 6);
    const { sprite } = emoting(outfit, "clap", t + i * 0.13, "down");
    drawPerson(c, sprite, Math.round(x), y);
  });
  c.setTransform(1, 0, 0, 1, 0, 0);
}
