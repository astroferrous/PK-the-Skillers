"use strict";
// The King Black Dragon: how he looks, breathes, gets hit and dies.

const KBD_NAME = "King Black Dragon";
// left and floor are where his three tiles start and end, and over is room for his wings to beat.
const KBD = { width: 200, height: 150, left: 58, floor: 140, over: 20 };
const KBD_LANDS = 1.1; // Seconds he takes to come down
const BREATH_COLORS = {
  fire: ["#ff5a1a", "#ffd23f", "#fff3c0"],
  ice: ["#5fb8ff", "#c4ecff", "#ffffff"],
  shock: ["#a35bff", "#e3c2ff", "#ffffff"],
};
// Where his three heads are, the far one first: the tip of each nose
const KBD_HEADS = [[34, 58], [6, 80], [36, 104]];

// He faces left. sway moves the necks, flap the wings, and glow is the colour
// in his open mouths.
function drawKbd({ box, oval, line, poly }, { sway = 0, flap = 0, glow = null, aloft = false }) {
  const [black, dark, hide, light] = ["#14160f", "#1f2219", "#2f3327", "#4a503c"];
  const [web, webLight, horn, hornDark] = ["#3a3a1e", "#55532b", "#ece6d6", "#a8a08c"];
  // Tail, curling up behind him to a barb
  const tail = [[138, 92], [152, 94], [166, 88], [176, 76], [181, 62], [179, 48], [170, 39]];
  tail.slice(1).forEach(([x, y], i) => {
    const [a, b] = tail[i];
    line(dark, a - 1, b, x - 1, y + 1, 12 - i * 1.7);
    line(hide, a, b - 1, x, y - 1, 9 - i * 1.4);
  });
  for (const [x, y] of [[152, 91], [168, 82], [178, 68]]) poly(black, [x, y], [x + 6, y - 7], [x + 7, y + 3]);
  poly(black, [174, 42], [156, 40], [150, 30], [162, 31], [168, 24], [176, 36]);
  poly(hide, [171, 38], [159, 37], [156, 33], [164, 34], [168, 29]);
  // Wings, the far one first
  const wing = (dx, up, color, bone) => {
    const tip = [118 + dx, 4 - up + flap * 2];
    const ends = [[146 + dx, 22 + flap * 2], [160 + dx, 46 + flap * 1.5], [150 + dx, 66 + flap]];
    const root = [98 + dx, 74];
    poly(color, root, [96 + dx, 34 + flap], tip, [128 + dx, 20 + flap * 2], ends[0], [141 + dx, 38 + flap], ends[1], [140 + dx, 54 + flap], ends[2], [122 + dx, 74]);
    for (const [x, y] of ends) line(bone, 98 + dx, 36 + flap, x, y, 2);
    line(bone, ...root, 96 + dx, 34 + flap, 5);
    line(bone, 96 + dx, 34 + flap, ...tip, 4);
    poly(horn, [94 + dx, 36 + flap], [89 + dx, 25 + flap], [99 + dx, 31 + flap]);
  };
  wing(-20, 0, "#2a2a16", dark);
  // Legs on the far side
  const leg = (x, y, color, edge) => {
    if (aloft) {
      poly(edge, [x, y], [x + 18, y], [x + 24, y + 18], [x + 12, y + 20]);
      return;
    }
    poly(edge, [x - 2, y], [x + 21, y], [x + 18, y + 18], [x + 16, KBD.floor - 2], [x - 2, KBD.floor - 2], [x + 5, y + 18]);
    poly(color, [x, y], [x + 16, y], [x + 13, y + 18], [x + 11, KBD.floor - 5], [x, KBD.floor - 5], [x + 7, y + 18]);
    for (const claw of [-6, 0, 6]) poly(horn, [x + claw + 2, KBD.floor - 6], [x + claw + 7, KBD.floor - 6], [x + claw, KBD.floor]);
  };
  leg(80, 100, dark, black);
  leg(124, 100, dark, black);
  // Body
  oval(dark, 68, 66, 84, 52);
  oval(hide, 68, 65, 80, 44);
  oval(light, 82, 68, 48, 11);
  oval("#5c5a3c", 76, 98, 58, 16);
  for (let i = 0; i < 7; i++) line("#3f3e28", 84 + i * 7, 101, 82 + i * 7, 111);
  for (let i = 0; i < 46; i++) box(i % 3 ? dark : light, 76 + ((i * 23) % 64), 74 + ((i * 13) % 26), 3, 1);
  for (let i = 0; i < 7; i++) poly(black, [84 + i * 9, 68 - Math.sin(i / 2) * 3], [92 + i * 9, 55 - Math.sin(i / 2) * 3], [94 + i * 9, 68 - Math.sin(i / 2) * 3]);
  leg(66, 96, hide, dark);
  leg(118, 96, hide, dark);
  wing(6, 0, web, webLight);
  // Three heads on long necks
  KBD_HEADS.forEach(([hx, hy], i) => {
    const y = hy + [sway, -sway, sway][i];
    const from = [[82, 72], [76, 82], [80, 92]][i];
    const to = [hx + 26, y - 6];
    const bend = [(from[0] + to[0]) / 2 - 2, Math.min(from[1], to[1]) - [10, 8, 2][i]];
    const neck = Array.from({ length: 15 }, (_, k) => {
      const t = k / 14;
      return [0, 1].map((axis) => (1 - t) ** 2 * from[axis] + 2 * t * (1 - t) * bend[axis] + t * t * to[axis]);
    });
    for (const [k, [x, ny]] of neck.entries()) oval(black, x - 10 + k * 0.2, ny - 9 + k * 0.2, 20 - k * 0.4, 20 - k * 0.4);
    for (const [k, [x, ny]] of neck.entries()) {
      oval(hide, x - 8 + k * 0.2, ny - 8 + k * 0.2, 16 - k * 0.4, 15 - k * 0.4);
      if (k % 3 === 1) poly(black, [x - 2, ny - 7], [x + 5, ny - 14], [x + 6, ny - 5]);
      if (k % 2) box(light, x - 3, ny - 5, 5, 1);
      box("#5c5a3c", x - 6, ny + 4, 5, 2);
    }
    // The far horn, the jaw, whatever is in his mouth, then the head
    const at = (...points) => points.map(([x, py]) => [hx + x, y + py]);
    const open = glow ? 6 : 1;
    poly(hornDark, ...at([21, -9], [24, -27], [27, -9]));
    poly(black, ...at([5, 1], [26, -2], [27, 8 + open], [8, 5 + open], [2, 3 + open]));
    poly(hide, ...at([7, 2], [24, 0], [25, 5 + open], [9, 3 + open]));
    if (glow) {
      poly(glow[0], ...at([4, 0], [22, -1], [22, 6], [6, 6]));
      poly(glow[1], ...at([4, 1], [17, 1], [17, 4], [6, 5]));
    }
    poly(black, ...at([-1, -5], [8, -10], [16, -14], [30, -12], [34, -2], [28, 5], [14, 3], [0, 2]));
    poly(hide, ...at([1, -4], [9, -8], [17, -12], [28, -10], [31, -2], [27, 2], [14, 1], [2, 0]));
    poly(light, ...at([9, -7], [17, -11], [26, -9], [16, -7]));
    for (const x of [4, 9, 14]) poly(horn, ...at([x, 1], [x + 3, 1], [x + 1, 5]));
    box(black, hx + 2, y - 4, 2, 1); // Nostril
    poly("#ff3a24", ...at([13, -7], [20, -8], [19, -4], [15, -4]));
    box("#ffd23f", hx + 16, y - 7, 2, 2);
    poly(hornDark, ...at([25, -9], [30, -28], [33, -7]));
    poly(horn, ...at([25, -9], [30, -28], [30, -7]));
    poly(black, ...at([29, -4], [40, -7], [33, 2]));
  });
}

const kbdFrames = new Map();
function kbdFrame(pose) {
  const key = JSON.stringify(pose);
  if (!kbdFrames.has(key)) {
    const canvas = newCanvas(KBD.width, KBD.height + KBD.over);
    drawKbd(pen(canvas.getContext("2d"), 0, KBD.over), pose);
    outline(canvas);
    kbdFrames.set(key, canvas);
  }
  return kbdFrames.get(key);
}

// Draws him on his tiles. x and y are where they start on the canvas, and unit
// how big one of a picture's pixels is there. age and ending are in seconds.
function drawBoss(c, { x, y, unit, seconds, age, flip, breathing, leaving, ending }) {
  const landing = Math.min(1, age / KBD_LANDS);
  const gone = leaving === "gone" ? Math.min(1, ending / 2.4) : 0;
  const aloft = landing < 1 || gone > 0;
  const beat = Math.sin(seconds * (aloft ? 14 : 2.2));
  const pose = { sway: Math.round(beat * (aloft ? 1 : 2)), flap: Math.round(beat * (aloft ? 7 : 1)), glow: breathing ? BREATH_COLORS[breathing] : null, aloft };
  const up = (1 - landing) ** 2 * 260 + gone ** 2 * 420;
  const fall = leaving === "slain" ? Math.min(1, ending / 0.9) : 0;
  c.save();
  c.globalAlpha *= Math.min(1, leaving === "slain" ? Math.max(0, (3 - ending) / 1.2) : 1 - gone * 0.6);
  c.translate(x + 48 * unit, y + 96 * unit);
  c.fillStyle = "#0005";
  const wide = 46 * (1 - Math.min(0.6, up / 500));
  for (let row = -9; row < 9; row++) {
    const half = Math.round(Math.sqrt(1 - (row / 9) ** 2) * wide);
    c.fillRect(-half * unit, (row - 6) * unit, 2 * half * unit, unit);
  }
  c.scale(flip ? -1 : 1, 1 - fall * 0.62); // He sinks down as he dies.
  const frame = kbdFrame(pose);
  c.drawImage(frame, (-48 - KBD.left) * unit, (-KBD.floor - KBD.over - 2 - Math.round(up)) * unit, KBD.width * unit, (KBD.height + KBD.over) * unit);
  c.restore();
}

// The end of each nose on the canvas, the same way
const kbdMouths = ({ x, y, unit, flip }) =>
  KBD_HEADS.map(([hx, hy]) => [x + (48 + (flip ? -1 : 1) * (hx - 48 - KBD.left)) * unit, y + (94 + hy + 3 - KBD.floor) * unit]);

// The tiles his breath is about to land on. left counts down to 0.
function drawBreathWarning(c, kind, x, y, size, seconds) {
  const [color, bright] = BREATH_COLORS[kind];
  c.save();
  c.globalAlpha = 0.28 + 0.16 * Math.sin(seconds * 14);
  c.fillStyle = color;
  c.fillRect(x, y, size, size);
  c.globalAlpha = 0.9;
  c.fillStyle = bright;
  const edge = Math.max(1, Math.round(size / 48));
  for (const [a, b, w, h] of [[0, 0, size, edge], [0, size - edge, size, edge], [0, 0, edge, size], [size - edge, 0, edge, size]]) c.fillRect(x + a, y + b, w, h);
  c.restore();
}

// The breath itself, from his mouths to the middle of those tiles
function drawBreath(c, kind, mouths, x, y, size, unit, age) {
  const colors = BREATH_COLORS[kind];
  const random = numbers(Math.floor(age * 20) + 3);
  const dot = (color, px, py, wide) => {
    c.fillStyle = color;
    c.fillRect(Math.round(px - wide / 2), Math.round(py - wide / 2), Math.round(wide), Math.round(wide));
  };
  c.save();
  c.globalAlpha = Math.max(0, Math.min(1, (1.25 - age) / 0.4));
  if (age < 0.8) {
    for (const [mx, my] of mouths) {
      for (let i = 0; i < 26; i++) {
        const t = (i + random(100) / 100) / 26;
        const wild = t * size * 0.3 * (random(200) / 100 - 1);
        dot(colors[random(3)], mx + (x - mx) * t + wild, my + (y - my) * t + wild * 0.6, unit * (3 + t * 9));
      }
    }
  }
  for (let i = 0; i < 70; i++) {
    const [a, b, lift] = [random(100) / 100 - 0.5, random(100) / 100 - 0.5, random(16)];
    dot(colors[random(3)], x + a * size, y + b * size - lift * unit, unit * (2 + random(6)));
  }
  c.restore();
}

// A splat, as in the game: red for a hit and blue for none
function drawHit(c, amount, x, y, unit, age) {
  const size = 22 * unit;
  c.save();
  c.globalAlpha = Math.max(0, Math.min(1, (1.2 - age) / 0.3));
  c.fillStyle = amount ? "#a3140c" : "#1f4fb0";
  for (let i = 0; i < 4; i++) {
    const [w, h] = [[1, 0.5], [0.5, 1], [0.8, 0.8], [0.9, 0.65]][i];
    c.fillRect(x - (size * w) / 2, y - (size * h) / 2, size * w, size * h);
  }
  c.font = Math.round(15 * unit) + "px RS, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#000";
  c.fillText(amount, x + unit, y + unit);
  c.fillStyle = "#fff";
  c.fillText(amount, x, y);
  c.restore();
}
