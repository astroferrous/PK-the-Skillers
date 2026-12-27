"use strict";
// The map: floors, walls, and everything standing on them.

const FLOORS = {
  g: ["#5f8f3a", "#74a84a", "#4c7a2e"],
  l: ["#7a9a3a", "#a5bf52", "#5f7d2a"], // Long grass
  p: ["#b39a68", "#c9b17e", "#9a8353"],
  b: ["#a59a86", "#b1a692", "#8d826f"],
  k: ["#b98d5e", "#c79d6e", "#9a7248"],
  c: ["#8f8aa0", "#9a95ab", "#767189"],
  m: ["#7d6a55", "#907b62", "#65533f"],
  d: ["#a87a48", "#bd8f5b", "#835c33"],
  a: ["#c2a36b", "#d3b680", "#a98b56"],
  r: ["#5f5a5a", "#696464", "#474343"], // Forge
  e: ["#6b4a2c", "#7f5b38", "#553920"], // Soil
  w: ["#a9a294", "#b4ad9f", "#8c8577"], // Tower top
  s: ["#8f887a", "#c2bbab", "#5f594e"], // Stairs
  y: ["#57498a", "#64559b", "#43376f"], // Rune tower
  n: ["#8a4a3c", "#985646", "#6c372c"], // Warriors' guild
  q: ["#9d927d", "#aea48e", "#7c725f"], // Market cobbles
  h: ["#d5dcd9", "#e4eae7", "#b3bfba"], // Infirmary
  x: ["#4b4550", "#5a5360", "#36313b"], // Slayer cave
  v: ["#4a4038", "#5a4e43", "#3a322c"], // Wilderness ash
  z: ["#7a6650", "#8b765d", "#665441"], // and its paths
  i: ["#4a5530", "#5d6a3c", "#38421f"], // Swamp grass
  j: ["#526331", "#6b7d42", "#3a4722"], // A burial mound
  t: ["#4a4630", "#565138", "#35321f"], // Crypt floor
  u: ["#6a6440", "#7a734c", "#4c4830"], // The step the chest is on
  o: ["#0b0a08", "#0b0a08", "#0b0a08"], // Solid rock
  f: ["#dfe8ee", "#f4f8fb", "#bccbd6"], // Snow
  1: ["#dfe6e2", "#edf3f0", "#b9c6c1"], // Elven marble
  2: ["#86d3c9", "#a6e6dc", "#5cb0a6"], // Crystal
  3: ["#4c8a4b", "#63a45a", "#39703a"], // Elven grass
  "*": ["#e8541c", "#ffb13d", "#a8280f"], // Lava
  "~": ["#3b78b5", "#5b97cf", "#2f6699"],
};

// Things taller than their tile. They are drawn in order with the players
// instead of being baked into the ground. 32 by 48, standing on the bottom 32.
const leafy = (leaves) => ({ box, oval, ball, line, specks }) => {
  oval("#00000040", 3, 39, 26, 8);
  box("#54351a", 13, 28, 7, 16);
  box("#7a4f28", 13, 28, 3, 16);
  line("#3f2812", 18, 31, 18, 41);
  line("#54351a", 10, 43, 22, 43, 2);
  for (const [x, y, w] of [[1, 13, 15], [16, 12, 15], [6, 18, 19], [3, 5, 16], [14, 5, 15], [8, 1, 16]]) ball(leaves, x, y, w, Math.round(w * 0.88));
  specks(shade(leaves, 1.5), 5, 4, 20, 24, 12, 6, 2);
  specks(shade(leaves, 0.55), 5, 12, 22, 18, 14, 8, 2);
};
// Moves a 32 pixel picture down, to stand on its tile
const standing = (name) => (p, c) => {
  p.oval("#00000040", 2, 40, 28, 7);
  c.drawImage(picture(name), 0, 13);
};
const coffin = (left) => ({ oval, box, slab, line }) => {
  // Half of a stone sarcophagus, two tiles wide
  oval("#00000050", left ? 1 : -4, 40, 35, 8);
  const [x, w] = left ? [2, 30] : [0, 30];
  slab("#5a5640", x, 25, w, 20);
  slab("#736e52", x + (left ? 3 : 0), 28, w - 3, 13);
  for (let i = left ? 7 : 3; i < 28; i += 9) box("#4a4632", i, 29, 3, 11);
  slab("#8a8464", x - (left ? 1 : 0), 15, w + 1, 11);
  box("#a39c78", x, 15, w, 2);
  line("#5a5640", left ? 6 : 0, 20, left ? 31 : 25, 20, 2);
};
const chest = (left) => ({ oval, box, slab }) => {
  oval("#00000050", left ? 1 : -4, 40, 35, 8);
  const [x, w] = left ? [3, 29] : [0, 29];
  slab("#6d6a5c", x, 27, w, 18);
  slab("#7d7a68", x + (left ? 3 : 0), 31, w - 3, 11);
  slab("#8d8a78", x - (left ? 1 : 0), 17, w + 1, 11);
  box("#aaa690", x, 17, w, 2);
  box("#4f4c40", left ? 7 : 22, 17, 3, 28);
  slab("#d9b64c", left ? 27 : 0, 24, 5, 9);
  if (!left) box(OUTLINE, 0, 28, 2, 3);
};
// A bank booth: a counter, and behind it a glass screen in a wooden frame, with a
// slot to pass things through. panel is what is set into the front of the counter.
const booth = ({ wood, board, top, panel }) => ({ box, slab, oval, poly, specks }, c) => {
  // The screen, with its two feet showing over the top. You can see through the glass.
  for (const x of [4, 23]) slab(shade(wood, 0.8), x, 1, 5, 3);
  slab(wood, 2, 2, 28, 28);
  box(shade(wood, 1.25), 3, 3, 26, 1);
  c.clearRect(6, 6, 20, 12);
  box("#b9d2e070", 6, 6, 20, 12);
  poly("#ffffff66", [11, 6], [15, 6], [8, 18], [6, 18], [6, 15]);
  poly("#ffffff44", [19, 6], [21, 6], [14, 18], [12, 18]);
  slab(board, 6, 19, 20, 9);
  box(shade(board, 1.3), 6, 19, 20, 1);
  oval(shade(board, 0.4), 11, 22, 10, 12);
  // The counter
  slab(wood, 0, 28, 32, 20);
  box(shade(wood, 1.3), 0, 28, 32, 1);
  slab(top, 3, 29, 26, 4);
  box(shade(wood, 1.15), 0, 34, 32, 1);
  box(shade(wood, 0.6), 0, 47, 32, 1);
  if (panel === "crystal") {
    slab("#e4eae7", 4, 36, 24, 10);
    poly("#5cb0a6", [16, 35], [22, 41], [16, 47], [10, 41]);
    poly("#c6fbf2", [16, 36], [16, 46], [11, 41]);
  } else {
    box(shade(wood, 0.55), 4, 36, 24, 10);
    slab(panel, 5, 37, 22, 8);
    specks(shade(panel, 1.25), 5, 37, 21, 7, 9, 3, 1);
    specks(shade(panel, 0.75), 5, 37, 21, 7, 9, 3, 1);
  }
};
const BOOTHS = {
  usual: { wood: "#80591c", board: "#a87c34", top: "#77716a", panel: "#827b74" },
  elven: { wood: "#8c7860", board: "#6f5d4c", top: "#cfd3dc", panel: "crystal" },
  swamp: { wood: "#50462e", board: "#645a3e", top: "#39321f", panel: "#5e5130" },
};

const TALL = {
  B: booth(BOOTHS.usual),
  1: coffin(true),
  2: coffin(false),
  // Steps going up into the dark, from a crypt
  3({ box, slab }) {
    box("#1d1b10", 1, 0, 30, 46);
    for (let i = 0; i < 7; i++) slab(shade("#8a8464", 0.45 + i * 0.1), 3 + (6 - i), 4 + i * 6, 26 - (6 - i) * 2, 6);
    slab("#5e5836", 0, 0, 4, 46);
    slab("#5e5836", 28, 0, 4, 46);
  },
  4: chest(true),
  5: chest(false),
  // A candle as tall as you are
  6({ oval, line, poly, box, slab }) {
    oval("#00000050", 8, 41, 16, 5);
    line("#3f3022", 15, 44, 15, 21, 3);
    line("#6b5238", 15, 44, 15, 21);
    slab("#3f3022", 11, 18, 11, 4);
    box("#e9e1cf", 13, 11, 6, 7);
    poly("#ff8a2b", [12, 12], [16, 1], [20, 12]);
    poly("#ffe27a", [14, 12], [16, 5], [18, 12]);
  },
  // A dead tree
  d({ oval, box, line }) {
    oval("#00000040", 5, 40, 22, 7);
    for (const [color, off] of [["#2a211b", 1], ["#5c4c40", 0]]) {
      line(color, 14 + off, 44, 15 + off, 18, 4);
      line(color, 15 + off, 26, 5 + off, 14, 2);
      line(color, 8 + off, 18, 9 + off, 8, 1);
      line(color, 17 + off, 22, 27 + off, 11, 2);
      line(color, 24 + off, 14, 23 + off, 4, 1);
      line(color, 16 + off, 19, 14 + off, 5, 2);
      line(color, 5 + off, 14, 2 + off, 12, 1);
    }
    line("#7d6a5a", 14, 40, 15, 20);
    for (const [x, y] of [[9, 42], [20, 42]]) box("#2a211b", x, y, 4, 2);
  },
  // A skull on a stake
  o({ oval, box, line }) {
    oval("#00000040", 7, 41, 18, 5);
    line("#54351a", 15, 44, 15, 24, 3);
    line("#7a4f28", 15, 44, 15, 24);
    oval("#b5aa90", 8, 10, 17, 15);
    oval("#f0ead8", 8, 9, 15, 14);
    box("#e3dbc4", 12, 21, 8, 5);
    for (const x of [11, 17]) box(OUTLINE, x, 15, 4, 4);
    box(OUTLINE, 15, 20, 2, 2);
    for (const x of [13, 15, 17]) box("#8b7f68", x, 23, 1, 3);
  },
  T: leafy("#3f7a2d"),
  // An elven tree, pale and slender
  k({ oval, box, ball, line, specks }) {
    oval("#00000040", 6, 40, 20, 7);
    box("#8d9a8c", 14, 22, 5, 22);
    box("#cfd9cc", 14, 22, 2, 22);
    line("#8d9a8c", 11, 44, 21, 44, 2);
    for (const [x, y, w] of [[4, 17, 13], [15, 16, 13], [8, 20, 16], [5, 8, 13], [14, 7, 13], [9, 1, 14]]) ball("#4fae93", x, y, w, Math.round(w * 0.9));
    specks("#a8f0da", 6, 4, 19, 22, 14, 5, 2);
    specks("#2c7763", 6, 14, 20, 15, 12, 6, 2);
  },
  // A spire of crystal
  s({ oval, poly, line }) {
    oval("#00000040", 5, 40, 22, 7);
    oval("#7ff0e030", 0, 32, 32, 14);
    poly("#3f9c92", [6, 43], [4, 30], [8, 24], [12, 31], [12, 44]);
    poly("#8fe6da", [6, 42], [5, 31], [8, 25], [8, 43]);
    poly("#3f9c92", [21, 44], [20, 33], [25, 26], [28, 33], [26, 43]);
    poly("#8fe6da", [22, 43], [21, 34], [25, 27], [24, 43]);
    poly("#2f857c", [10, 45], [9, 15], [16, 1], [23, 15], [22, 45]);
    poly("#6fd6ca", [11, 44], [10, 16], [16, 3], [16, 45]);
    poly("#c6fbf2", [12, 40], [11, 17], [15, 7], [14, 38]);
    line("#ffffff", 13, 18, 14, 10);
    line("#4fb3a8", 17, 6, 19, 43);
  },
  // An autumn tree with an axe in it, to tell it from the others
  W(p) {
    leafy("#c4651d")(p);
    p.line("#b58754", 20, 36, 30, 33, 2);
    p.poly(BLADE, [17, 31], [22, 33], [21, 41], [16, 39]);
    p.line("#ffffff", 17, 32, 17, 38);
  },
  // The bell
  // The magic ball, on a stand with a cloth
  g({ box, slab, oval, poly, round }) {
    oval("#00000040", 3, 41, 26, 6);
    slab("#54351a", 13, 32, 6, 11);
    slab("#6b4524", 8, 41, 16, 4);
    poly("#4a2a78", [4, 27], [28, 27], [30, 37], [24, 34], [19, 38], [13, 34], [8, 38], [2, 36]);
    slab("#6a3fa8", 4, 25, 24, 5);
    for (const x of [7, 14, 21]) box("#e0b83a", x, 27, 3, 1);
    round("#a87a12", 10, 22, 12, 4, 1);
    round("#e0b83a", 11, 21, 10, 3, 1);
    oval("#4b3a9c", 6, 3, 20, 20);
    oval("#7f6be0", 7, 4, 17, 17);
    oval("#b7a8ff", 9, 6, 11, 10);
    poly("#e9e2ff", [11, 16], [15, 11], [19, 14], [22, 10], [20, 17], [14, 18]);
    oval("#ffffff", 10, 6, 5, 4);
  },
  G({ box, slab, oval, poly, ball }) {
    oval("#00000040", 1, 42, 30, 5);
    for (const x of [2, 26]) slab("#6b4524", x, 9, 4, 37);
    slab("#855a31", 0, 6, 32, 5);
    poly("#54351a", [1, 6], [16, 0], [31, 6]);
    poly("#7a4f28", [4, 6], [16, 1], [18, 6]);
    box("#4a4a50", 15, 11, 2, 4);
    oval("#a87a12", 9, 14, 14, 14);
    box("#a87a12", 9, 20, 14, 9);
    oval("#e0b83a", 9, 14, 11, 13);
    box("#e0b83a", 9, 20, 11, 9);
    box("#fff0a0", 11, 17, 2, 10);
    slab("#e0b83a", 7, 28, 18, 3);
    ball("#7a5a12", 14, 31, 5, 5);
  },
  // A ballista, aimed at the sky
  Q({ box, slab, line, poly, oval }) {
    oval("#00000040", 1, 41, 30, 6);
    line("#54351a", 14, 30, 5, 45, 3);
    line("#54351a", 17, 30, 25, 45, 3);
    slab("#6b4524", 6, 34, 20, 4);
    for (const x of [4, 23]) {
      oval("#3f2812", x, 38, 7, 7);
      oval("#96673a", x + 1, 39, 4, 4);
    }
    slab("#855a31", 13, 12, 6, 24);
    for (const s of [1, -1]) {
      line("#54351a", 16, 20, 16 + s * 13, 14, 3);
      line("#b58754", 16, 19, 16 + s * 13, 13, 1);
      line("#e9e1cf", 16 + s * 14, 14, 16, 29);
    }
    box("#c9ccd6", 15, 6, 2, 23);
    poly(BLADE, [11, 9], [16, 0], [21, 9]);
    box("#d9b64c", 13, 30, 6, 2);
  },
  Z: standing("burning"), // A lit brazier
  // Attack: a straw dummy. Strength: a boulder. Defence: a suit of armour.
  D({ oval, box, slab, ball, line, poly }) {
    oval("#00000040", 5, 41, 22, 6);
    slab("#6b4524", 14, 28, 4, 17);
    slab("#54351a", 8, 43, 16, 3);
    slab("#855a31", 2, 20, 28, 4);
    ball("#d9b45a", 8, 17, 16, 18);
    ball("#e2c06a", 9, 4, 14, 14);
    for (const x of [1, 27]) line("#d9b45a", x, 19, x + 2, 25, 2);
    box("#54351a", 8, 25, 16, 2);
    for (const [x, y] of [[12, 9], [18, 9]]) line(OUTLINE, x, y, x + 2, y + 2), line(OUTLINE, x + 2, y, x, y + 2);
    box(OUTLINE, 13, 14, 6, 1);
    oval("#d2402c", 12, 19, 8, 5);
    poly("#7d1b12", [20, 28], [23, 30], [19, 32]);
  },
  // A sturdier dummy by the bank, in a dented helmet, with a target on its chest
  h({ oval, box, slab, round, ball, line }) {
    oval("#00000040", 4, 41, 24, 6);
    slab("#6b4524", 13, 30, 6, 15);
    slab("#54351a", 6, 42, 20, 4);
    slab("#855a31", 1, 19, 30, 5);
    for (const x of [1, 28]) box("#c0392b", x, 18, 3, 7);
    ball("#c9a878", 6, 16, 20, 19);
    for (const y of [21, 30]) line("#8a6a42", 7, y, 25, y);
    [["#f4f1e8", 14], ["#d2402c", 10], ["#f4f1e8", 6], ["#d2402c", 3]].forEach(([color, s]) => oval(color, 16 - s / 2, 26 - s / 2, s, s));
    ball("#d9bd8c", 9, 4, 14, 14);
    round("#7f8796", 8, 2, 16, 8, 3);
    box("#a9b2c2", 10, 3, 6, 2);
    box("#4d5462", 8, 9, 16, 2);
    box("#7f8796", 15, 10, 2, 5);
    for (const x of [11, 19]) box(OUTLINE, x, 12, 3, 2);
  },
  S: standing("boulder"),
  K({ oval, box, slab, round, line, poly }) {
    oval("#00000040", 4, 41, 24, 6);
    slab("#54351a", 6, 42, 20, 4);
    for (const x of [10, 17]) slab("#5f7497", x, 31, 6, 12);
    round("#5f7497", 7, 18, 18, 15, 2);
    round("#8aa0c4", 8, 19, 11, 11, 2);
    round("#5f7497", 9, 5, 14, 14, 3);
    box("#a8bbda", 11, 7, 2, 8);
    box(OUTLINE, 11, 11, 11, 2);
    round("#c0392b", 14, 1, 4, 7, 1);
    for (const x of [4, 24]) round("#7f95b8", x, 18, 5, 12, 1);
    line(BLADE, 27, 6, 27, 34, 2);
    box("#d9b64c", 24, 30, 7, 2);
    poly("#4f7fb8", [1, 22], [11, 22], [10, 31], [6, 36], [2, 31]);
    box("#d9b64c", 5, 23, 2, 11);
  },
  // Ranged: a target
  I(p) {
    p.oval("#00000040", 3, 41, 26, 6);
    p.line("#54351a", 10, 24, 4, 45, 3);
    p.line("#54351a", 20, 24, 26, 45, 3);
    [["#d9c08a", 28], ["#f4f1e8", 24], ["#3f7fd0", 18], ["#d2402c", 12], ["#ffd23f", 6]].forEach(([color, s]) => p.oval(color, 16 - s / 2, 19 - s / 2, s, s));
    p.line("#c08a4c", 18, 19, 26, 11, 2);
    p.line("#d2402c", 25, 9, 29, 11, 2);
  },
  // Magic: a spell book on a stand
  Y({ oval, slab, poly, box, line }) {
    oval("#00000040", 5, 41, 22, 6);
    slab("#4a3222", 13, 26, 6, 17);
    slab("#4a3222", 8, 42, 16, 4);
    poly("#6b4524", [3, 18], [29, 18], [27, 28], [5, 28]);
    poly("#f4ecd2", [4, 14], [15, 17], [15, 26], [5, 24]);
    poly("#e2d6b0", [28, 14], [17, 17], [17, 26], [27, 24]);
    for (const y of [18, 20, 22]) line("#6a5a8a", 7, y - 1, 13, y + 1), line("#6a5a8a", 19, y + 1, 25, y - 1);
    for (const [x, y] of [[8, 7], [16, 3], [23, 8], [13, 10]]) box("#8fe3ff", x, y, 2, 2), box("#ffffff", x, y, 1, 1);
  },
  // Runecraft: a standing stone
  U({ oval, poly, box, line, specks }) {
    oval("#00000040", 2, 40, 28, 7);
    poly("#5c5668", [4, 45], [7, 8], [15, 2], [25, 9], [28, 45]);
    poly("#847d92", [5, 44], [8, 9], [15, 3], [18, 10], [19, 44]);
    specks("#6d667a", 8, 12, 12, 30, 14, 5, 2);
    for (const [a, b, d, e] of [[11, 16, 20, 16], [15, 12, 15, 28], [11, 16, 11, 23], [20, 16, 20, 23], [12, 30, 19, 30]]) {
      line("#2f8fb8", a, b, d, e, 2);
      line("#b8f4ff", a, b, d, e);
    }
    box("#6fae4a", 6, 41, 7, 2);
  },
  // Thieving: a market stall with a cash box
  i({ oval, slab, box, poly, ball }) {
    oval("#00000040", 1, 42, 30, 5);
    for (const x of [2, 27]) slab("#6b4524", x, 14, 3, 31);
    for (let i = 0; i < 4; i++) poly(i % 2 ? "#f4f1e8" : "#c0392b", [i * 8 + 2, 5], [i * 8 + 8, 5], [i * 8 + 8, 15], [i * 8, 15]);
    for (let i = 0; i < 4; i++) oval(i % 2 ? "#d9d4c5" : "#922a1f", i * 8, 12, 8, 6);
    slab("#96673a", 1, 29, 30, 5);
    slab("#7a4f28", 3, 34, 26, 11);
    for (const x of [9, 16, 23]) box("#54351a", x, 35, 1, 9);
    slab("#4a4a50", 10, 22, 12, 8);
    box("#d9b64c", 14, 24, 4, 4);
    for (const x of [3, 6, 24]) ball("#e0b83a", x, 25, 5, 5);
  },
  // Slayer: something horrible
  X: standing("gargoyle"),
  // Sailing: a raft at anchor
  N({ poly, box, line, oval, slab }) {
    oval("#1f456880", 0, 37, 32, 10);
    for (let x = 1; x < 30; x += 6) slab("#96673a", x, 33, 6, 11);
    for (const y of [35, 41]) box("#e9e1cf", 1, y, 30, 1);
    slab("#54351a", 15, 1, 3, 33);
    poly("#cfc6ad", [18, 4], [30, 9], [29, 26], [18, 29]);
    poly("#f4f1e8", [18, 4], [27, 8], [25, 25], [18, 28]);
    poly("#f4f1e8", [14, 6], [3, 26], [14, 28]);
    line("#c0392b", 19, 13, 28, 15, 2);
    poly("#c0392b", [18, 0], [25, 2], [18, 4]);
    for (const x of [0, 20]) box("#cfe6f7", x, 45, 10, 1);
  },
};
// Gravestones appear during play, so they are drawn like the tall objects.
// Wider than a character, so nobody can hide one by standing on it.
TALL.grave = ({ oval, round, box, line, specks }) => {
  oval("#00000040", 0, 41, 32, 7);
  round("#4a463f", 1, 14, 30, 31, 8);
  round("#8b8478", 1, 14, 27, 30, 8);
  round("#a39b8d", 3, 16, 22, 25, 7);
  box("#5c564b", 13, 20, 4, 16);
  box("#5c564b", 9, 24, 12, 4);
  box("#c4bcab", 9, 15, 11, 1);
  line("#6d675d", 22, 18, 19, 24);
  specks("#6d675d", 5, 32, 20, 10, 9, 4, 2);
  oval("#5a3d22", 0, 42, 32, 6);
  for (const x of [2, 8, 23, 28]) line("#6fae4a", x, 44, x + 1, 39);
};
const tallSprite = (draw) => {
  const canvas = newCanvas(32, 48);
  const c = canvas.getContext("2d");
  draw(pen(c), c);
  outline(canvas);
  return canvas;
};
const tallSprites = Object.fromEntries(Object.entries(TALL).map(([kind, draw]) => [kind, tallSprite(draw)]));
// The booths on the maps that have their own
const boothSprites = { elven: tallSprite(booth(BOOTHS.elven)), swamp: tallSprite(booth(BOOTHS.swamp)) };
const tallSpriteOf = (map, kind) => (kind === "B" && boothSprites[map.barrows ? "swamp" : map.look]) || tallSprites[kind];

const trapdoor = ({ slab, box, round }) => {
  round("#2a2018", 1, 1, 30, 30, 2);
  slab("#6b4524", 3, 3, 26, 26);
  for (const x of [9, 15, 21]) box("#3f2812", x, 4, 1, 24), box("#855a31", x + 1, 4, 1, 24);
  for (const y of [7, 22]) {
    slab(STEEL, 3, y, 26, 3);
    for (const x of [6, 16, 25]) box("#3a3a40", x, y + 1, 1, 1);
  }
  round("#d9b64c", 20, 13, 7, 6, 2);
  box("#6b4524", 22, 15, 3, 2);
};
const bench = ({ slab, box, oval }) => {
  oval("#00000033", 0, 26, 32, 6);
  slab("#6b4524", 0, 12, 32, 17);
  slab("#b58754", 0, 5, 32, 11);
  for (const y of [8, 12]) box("#96673a", 0, y, 32, 1);
};

// Flat or tile-high objects, drawn once into the ground picture. 32 square.
const OBJECTS = {
  R({ slab, box, oval, poly }) {
    slab("#4a4a50", 1, 1, 30, 30);
    slab("#6a6a72", 2, 2, 28, 10);
    for (const x of [5, 18]) oval("#2b2b30", x, 3, 9, 7), oval("#8a2f1d", x + 2, 5, 5, 3);
    box(OUTLINE, 6, 15, 20, 13);
    poly("#e8481c", [8, 28], [10, 20], [13, 23], [16, 17], [20, 23], [22, 20], [24, 28]);
    poly("#ffd23f", [12, 28], [16, 22], [20, 28]);
    for (let x = 8; x < 26; x += 5) box("#6a6a72", x, 15, 1, 13);
    box("#a3a3b0", 6, 13, 20, 1);
  },
  t({ slab, box, oval }) {
    slab("#6b4524", 0, 5, 32, 24);
    slab(WOOD, 1, 3, 30, 19);
    for (const y of [9, 15]) box("#7a4f28", 1, y, 30, 1);
    oval("#b5aa90", 9, 6, 14, 12);
    oval("#f4f1e8", 9, 5, 14, 11);
    oval("#d9d4c5", 12, 7, 8, 6);
  },
  C({ slab, box, line }) {
    slab("#6b4524", 2, 2, 28, 28);
    for (let y = 5; y < 27; y += 6) slab(WOOD, 5, y, 22, 5);
    line("#54351a", 5, 5, 25, 25, 3);
    line("#855a31", 5, 5, 25, 25, 1);
    for (const x of [3, 27]) for (const y of [3, 27]) box("#d0d0da", x, y, 1, 1);
  },
  A({ slab, box, oval }) {
    slab("#c9c3b2", 0, 4, 32, 26);
    slab("#f2efe6", 0, 2, 32, 12);
    box("#a9a290", 0, 14, 32, 1);
    box("#922a1f", 9, 2, 14, 28);
    box("#c0392b", 10, 2, 11, 27);
    for (const x of [9, 22]) box("#f0c530", x, 2, 1, 28);
    box("#f0c530", 14, 17, 4, 9);
    box("#f0c530", 12, 19, 8, 3);
    oval("#f0c530", 13, 4, 6, 7);
    oval("#fff3c4", 14, 5, 3, 4);
  },
  P({ slab, box }) {
    slab("#54351a", 0, 7, 32, 22);
    slab("#7a4f28", 0, 6, 32, 9);
    slab(WOOD, 0, 18, 32, 7);
    box("#b58754", 0, 19, 32, 1);
    for (const x of [7, 23]) box("#54351a", x, 8, 1, 6);
  },
  O(p, c) {
    p.oval("#00000033", 1, 22, 30, 9);
    c.drawImage(picture("ore"), 0, 0);
  },
  F({ oval, box, poly }) {
    oval("#cfe6f7", 4, 8, 24, 15);
    oval("#3b78b5", 6, 10, 20, 11);
    oval("#a9d3ee", 9, 12, 14, 7);
    oval("#3b78b5", 11, 13, 10, 5);
    poly("#7f9fb4", [14, 16], [18, 8], [21, 6], [20, 11], [23, 14], [18, 14]);
    for (const [x, y] of [[7, 6], [23, 5], [26, 10]]) box("#ffffff", x, y, 2, 2);
  },
  L({ box, slab, oval, line }) {
    box("#00000033", 0, 24, 32, 4);
    slab("#7a4f28", 0, 10, 32, 14);
    box("#a87a48", 0, 11, 32, 4);
    line("#54351a", 0, 18, 31, 18);
    line("#54351a", 6, 21, 18, 21);
    oval("#54351a", 20, 13, 6, 5);
    oval("#96673a", 21, 14, 3, 3);
  },
  // A furnace
  f({ box, slab, poly }) {
    box("#3a3633", 0, 0, 32, 32);
    for (let y = 1; y < 28; y += 6) for (let x = (y % 4) * 2 - 6; x < 32; x += 11) slab("#7a6c64", x, y, 10, 5);
    box("#2a2523", 5, 9, 22, 19);
    box(OUTLINE, 7, 11, 18, 16);
    poly("#e8481c", [7, 27], [9, 16], [13, 20], [16, 13], [20, 19], [23, 16], [25, 27]);
    poly("#ffb13d", [10, 27], [13, 21], [16, 18], [20, 27]);
    poly("#fff0a0", [13, 27], [16, 22], [18, 27]);
    box("#4a4340", 0, 28, 32, 4);
  },
  // A bookcase
  b({ box, slab }) {
    box("#00000030", 1, 27, 30, 5);
    slab("#5a6f63", 0, 0, 32, 29);
    box("#26322c", 3, 3, 26, 23);
    const spines = ["#b0473f", "#3f6fb0", "#d8b24a", "#4f9f86", "#7a62b0", "#e8e4d4", "#8c4a52"];
    for (const [y, start] of [[3, 0], [15, 3]]) {
      for (let i = 0, x = 4; x < 27; i++) {
        const [wide, high] = [i % 3 ? 3 : 2, 9 - ((i * 5 + start) % 3)];
        const color = spines[(i * 3 + start) % 7];
        box(color, x, y + 10 - high, wide, high);
        box(shade(color, 1.3), x, y + 10 - high, 1, high);
        if (i % 2) box("#f0dc9a", x, y + 13 - high, wide, 1);
        x += wide + (i % 4 === 3 ? 1 : 0);
      }
      box("#8fa99a", 3, y + 10, 26, 2);
    }
  },
  // An anvil, a herb patch and a cauldron
  V({ oval, slab, poly, box }) {
    oval("#00000033", 2, 24, 28, 7);
    slab("#6b4524", 8, 21, 16, 9);
    poly("#4a4a50", [12, 15], [20, 15], [23, 22], [9, 22]);
    slab("#6a6a72", 6, 8, 23, 8);
    poly("#6a6a72", [6, 8], [0, 9], [6, 14]);
    box("#b4b4c0", 5, 8, 23, 2);
    slab("#ff7a2b", 11, 5, 14, 3);
    box("#ffe27a", 11, 5, 9, 1);
  },
  H({ round, box, line, specks }) {
    round("#4a2f18", 1, 4, 30, 27, 2);
    for (const y of [6, 14, 22]) round("#6f4d2c", 2, y, 28, 6, 1), box("#8a6238", 4, y, 24, 1);
    specks("#3f2812", 3, 6, 26, 22, 14, 3, 2);
    for (const [x, y] of [[6, 5], [16, 3], [26, 6], [11, 13], [22, 13], [6, 21], [16, 20], [26, 22]]) {
      line("#3f8f33", x, y + 5, x - 3, y + 1, 2);
      line("#3f8f33", x, y + 5, x + 3, y + 1, 2);
      line("#8fdc5c", x, y + 5, x, y, 1);
      box("#8fdc5c", x - 3, y + 1, 1, 1);
    }
  },
  M({ oval, box, line }) {
    oval("#00000033", 2, 24, 28, 7);
    for (const x of [6, 23]) line("#2b2b30", x, 24, x, 30, 3);
    oval("#1f1f24", 3, 7, 26, 22);
    oval("#3a3a42", 4, 9, 20, 17);
    oval("#5a5a64", 2, 4, 28, 10);
    oval("#2f7a1e", 5, 6, 22, 7);
    oval("#5fd13a", 6, 7, 18, 5);
    for (const [x, y, s] of [[10, 5, 4], [17, 7, 3], [21, 4, 2]]) oval("#b5f49a", x, y, s, s);
    box("#7a7a88", 7, 15, 2, 7);
  },
  // Construction: a saw bench. Fletching and crafting: benches too.
  J(p) {
    bench(p);
    p.poly(BLADE, [6, 5], [25, 7], [25, 11], [8, 12]);
    for (let x = 8; x < 25; x += 3) p.box("#8b8b98", x, 11, 1, 2);
    p.slab("#c0392b", 23, 5, 6, 8);
    p.specks("#f0d9a8", 1, 24, 30, 6, 16, 2, 2);
  },
  E(p) {
    bench(p);
    for (const y of [6, 9, 12]) {
      p.box("#6b4524", 5, y, 20, 1);
      p.box("#d2402c", 4, y - 1, 4, 3);
      p.poly(BLADE, [24, y - 1], [29, y + 0.5], [24, y + 2]);
    }
    p.specks("#e9e1cf", 2, 20, 28, 9, 9, 3, 2);
  },
  c(p) {
    bench(p);
    p.round("#a8632f", 3, 3, 15, 12, 2);
    p.round("#c9824a", 4, 4, 11, 8, 2);
    for (let x = 6; x < 16; x += 3) p.box("#f4f1e8", x, 9, 2, 1);
    p.oval("#c0392b", 21, 5, 8, 8);
    p.box("#e0604f", 23, 6, 2, 5);
    p.line(BLADE, 17, 14, 22, 9);
  },
  // The map table
  a(p) {
    p.oval("#00000040", 0, 26, 32, 6);
    p.slab("#54351a", 0, 8, 32, 20);
    p.slab("#7a4f28", 0, 2, 32, 21);
    p.box("#cfe0b0", 2, 4, 28, 16);
    p.box("#3b78b5", 2, 13, 9, 7);
    p.box("#8b8478", 5, 6, 7, 5);
    p.box("#a03a30", 18, 6, 9, 6);
    p.box("#57498a", 15, 14, 8, 5);
    for (const [x, y] of [[8, 8], [21, 8], [24, 9], [18, 16]]) p.box("#ffd23f", x, y, 2, 2), p.box("#fff6c0", x, y, 1, 1);
  },
  // Hitpoints: a sickbed
  "+"(p) {
    p.slab("#6b4524", 3, 0, 26, 32);
    p.round("#f4f1e8", 5, 2, 22, 28, 1);
    p.round("#ffffff", 8, 3, 16, 9, 2);
    p.box("#d5cfbe", 9, 11, 14, 1);
    p.round("#c0392b", 5, 15, 22, 15, 1);
    p.box("#e0604f", 5, 15, 22, 2);
    p.box("#ffffff", 14, 19, 4, 9);
    p.box("#ffffff", 11, 22, 10, 3);
  },
  // Hunter: a box trap
  j({ slab, box, oval, line, ball }) {
    oval("#00000033", 1, 24, 30, 7);
    slab("#7a4f28", 4, 14, 24, 14);
    slab(WOOD, 4, 12, 24, 4);
    box(OUTLINE, 8, 18, 16, 9);
    line("#b58754", 6, 13, 24, 2, 3);
    line("#e9e1cf", 24, 4, 24, 13);
    ball("#e67e22", 14, 21, 5, 5);
    line("#4f8f3c", 16, 21, 18, 18);
    for (const x of [1, 28]) line("#5f7d2a", x, 30, x + 1, 22, 2);
  },
  "="({ slab, box, poly }) {
    for (const y of [9, 19]) slab("#855a31", 0, y, 32, 5);
    slab("#96673a", 12, 5, 8, 25);
    poly("#b58754", [12, 5], [16, 1], [20, 5]);
    for (const y of [11, 21]) box("#3a3a40", 15, y, 2, 1);
  },
};
for (const letter of "xyzuvw") OBJECTS[letter] = trapdoor;
// An energy pool: a ring of stones, with dim water until you can use it
OBJECTS.e = ({ oval, box }) => {
  oval("#00000040", 0, 5, 32, 26);
  oval("#4c4a52", 0, 2, 32, 27);
  oval("#8d8a94", 1, 2, 30, 24);
  for (const [x, y] of [[6, 5], [15, 2], [24, 6], [28, 14], [23, 22], [14, 25], [5, 21], [2, 13]]) box("#5f5c66", x, y, 1, 4);
  oval("#2f2d36", 4, 5, 24, 19);
  oval("#5a4a1c", 5, 7, 22, 16);
  oval("#75622a", 7, 9, 18, 11);
};
// The same one lit up, drawn over it. s is the size of one of its 32 pixels.
function drawPool(c, left, top, s, t) {
  const { oval, box } = pen(c);
  c.save();
  c.translate(left, top);
  c.scale(s, s);
  c.globalAlpha = 0.18 + 0.07 * Math.sin(t * 2.5);
  oval("#ffe14d", -5, -3, 42, 36);
  c.globalAlpha = 1;
  oval("#c98a12", 5, 7, 22, 16);
  oval("#f5c52a", 6, 8, 20, 13);
  oval("#fff3a0", 9 + Math.round(Math.sin(t * 1.7)), 10, 13, 6);
  for (let i = 0; i < 6; i++) {
    const up = (t * 0.55 + i / 6) % 1;
    c.globalAlpha = 1 - up;
    box(i % 2 ? "#ffffff" : "#fff3a0", 8 + ((i * 7) % 16), Math.round(17 - up * 20), 2, 2);
  }
  c.restore();
}
const FLAT = Object.fromEntries(
  Object.entries(OBJECTS).map(([kind, draw]) => {
    const canvas = newCanvas(32, 32);
    const c = canvas.getContext("2d");
    draw(pen(c), c);
    if ("OVMjH".includes(kind)) outline(canvas);
    return [kind, canvas];
  }),
);

function drawFloor({ box, line, slab, oval, specks }, kind, x, y, random, same) {
  if (kind === "j") kind = "i"; // The mound itself goes on top.
  const [base, light, dark] = FLOORS[kind];
  box(base, 0, 0, 32, 32);
  if (kind === "s") {
    for (let i = 0; i < 32; i += 8) {
      box(light, 0, i, 32, 3);
      box("#e2dccd", 0, i, 32, 1);
      box(dark, 0, i + 6, 32, 2);
    }
  } else if (kind === "o") {
    // Nothing to see
  } else if ("bkcrwynhtu12".includes(kind)) {
    // Tiles, each a little different
    if ((x + y) % 2) box(light, 0, 0, 32, 32);
    box(shade(base, 1.18), 0, 0, 31, 1);
    box(shade(base, 1.18), 0, 0, 1, 31);
    box(dark, 0, 31, 32, 1);
    box(dark, 31, 0, 1, 32);
    for (let i = 0; i < 4; i++) box(random(2) ? dark : shade(base, 1.12), 3 + random(24), 3 + random(25), 1 + random(3), 1);
    if (!random(23)) {
      const [a, b, lean] = [6 + random(16), 4 + random(12), random(2) ? 5 : -4];
      line(dark, a, b, a + lean, b + 6);
      line(dark, a + lean, b + 6, a + lean - 2, b + 9 + random(4));
    }
    if (kind === "y" && (x + y) % 2) for (const [a, b] of [[15, 13], [15, 17], [13, 15], [17, 15]]) box("#8d7cc8", a, b, 2, 2);
    if (kind === "2") {
      // Facets that catch the light
      if (!random(3)) line("#c6f7ee", 6, 22, 14, 8), line("#6fc4b9", 15, 8, 24, 20);
      if (!random(4)) for (const [a, b, w] of [[21, 5, 1], [20, 6, 3], [21, 7, 1]]) box("#ffffff", a, b, w, 1);
    }
  } else if (kind === "d") {
    for (let i = 0; i < 32; i += 8) {
      box(random(3) ? base : light, 0, i, 32, 7);
      box(light, 0, i, 32, 1);
      box(dark, 0, i + 7, 32, 1);
      const end = ((i / 8 + y) % 2) * 16 + 4;
      box(dark, end, i, 1, 7);
      for (const nail of [-3, 3]) box("#54351a", end + nail, i + 3, 1, 1);
      box(dark, random(22), i + 4, 6, 1);
    }
  } else if (kind === "q") {
    box(dark, 0, 0, 32, 32);
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 4; i++) {
        const tone = [base, light, shade(base, 0.92)][random(3)];
        slab(tone, i * 8 + (row % 2 ? 0 : 1), row * 8 + 1, 7, 6);
      }
    }
  } else if (kind === "*") {
    for (let i = 0; i < 4; i++) {
      const [a, b, w] = [random(22), random(26), 5 + random(8)];
      oval(light, a, b, w, 4);
      oval("#ffe27a", a + 2, b + 1, w - 4, 2);
    }
    for (let i = 0; i < 3; i++) oval(dark, random(24), random(27), 5 + random(6), 4);
    // A scorched shore
    for (const [dx, dy, at] of [[0, -1, [0, 0, 32, 5]], [0, 1, [0, 28, 32, 4]], [-1, 0, [0, 0, 4, 32]], [1, 0, [28, 0, 4, 32]]]) {
      if (!same(dx, dy)) box("#2a1c16", ...at);
    }
  } else if (kind === "~") {
    for (let i = 0; i < 5; i++) {
      const [a, b, w] = [random(24), random(31), 4 + random(6)];
      box(random(3) ? light : dark, a, b, w, 1);
      if (random(2)) box(light, a + 2, b - 1, w - 3, 1);
    }
    // Foam along the shore
    for (const [dx, dy, at] of [[0, -1, [0, 0, 32, 3]], [0, 1, [0, 30, 32, 2]], [-1, 0, [0, 0, 2, 32]], [1, 0, [30, 0, 2, 32]]]) {
      if (!same(dx, dy)) box("#a9d3ee", ...at);
    }
  } else if ("glij3".includes(kind)) {
    for (let i = 0; i < 14; i++) box(random(2) ? light : dark, random(30), random(31), 1 + random(2), 1);
    for (let i = 0; i < (kind === "l" ? 9 : 3); i++) {
      const [a, b] = [2 + random(27), 5 + random(25)];
      const tall = kind === "l" ? 5 : 3;
      line(dark, a, b, a - 1, b - tall + 1);
      line(light, a + 1, b, a + 2, b - tall);
    }
    if ("g3".includes(kind) && !random(11)) {
      const [a, b, color] = [5 + random(20), 6 + random(18), (kind === "g" ? ["#f4f0e4", "#ffd23f", "#e77fb0"] : ["#f4f0e4", "#9fe8ff", "#c9a4ff"])[random(3)]];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) box(color, a + dx, b + dy, 1, 1);
      box("#e0a020", a, b, 1, 1);
    }
  } else {
    for (let i = 0; i < 16; i++) box(random(2) ? light : dark, random(30), random(31), 1 + random(3), 1);
    for (let i = 0; i < 2; i++) {
      const [a, b] = [random(27), random(27)];
      oval(dark, a, b + 1, 5, 4);
      oval(light, a, b, 4, 3);
    }
    if (kind === "e") for (const row of [7, 15, 23, 31]) box(dark, 0, row, 32, 1);
    if (kind === "x" && !random(7)) line("#7a4fb8", 8, 20, 14, 12, 2), line("#c49af0", 9, 19, 13, 13);
  }
}

// Zamorak's horns, with their middle at x, y. size 1 is 24 wide.
function drawHorns({ poly }, color, x, y, size) {
  const half = [[0, 0.5], [2.5, -1], [6, 1.5], [7.5, -1], [7, -4.5], [5.5, -9.5], [8.5, -6], [10.5, 0], [12, 4.5], [10.5, 7.5], [7.5, 8], [5, 6], [3, 4], [0, 6.5]];
  const at = (way) => half.map(([a, b]) => [x + way * a * size, y + b * size]);
  poly(color, ...at(1));
  poly(color, ...at(-1));
}
// The Wilderness has an altar to Zamorak instead, two tiles wide.
const DARK_TEMPLE = "Chaos temple";
const isDarkAltar = (map, x, y) =>
  map.objects[y][x] === "A" && map.rooms.some((r) => r.name === DARK_TEMPLE && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
function drawDarkAltar(tools) {
  const { box, slab, oval, poly } = tools;
  oval("#00000050", 0, 25, 64, 8);
  // Black stone, wider at the top and the foot
  slab("#1d1a20", 2, 24, 60, 7);
  slab("#2c2830", 5, 12, 54, 13);
  slab("#4a4450", 0, 1, 64, 12);
  box("#645c6c", 1, 2, 62, 1);
  box("#141216", 0, 13, 64, 1);
  // A red cloth over the middle, edged in gold
  poly("#5a0d10", [15, 1], [49, 1], [49, 29], [32, 31], [15, 29]);
  poly("#a01a1c", [17, 1], [47, 1], [47, 27], [32, 29], [17, 27]);
  box("#c22a28", 17, 1, 30, 11);
  box("#7c1214", 17, 12, 30, 1);
  for (const x of [15, 48]) box("#d9a92c", x, 1, 1, 28);
  box("#d9a92c", 15, 28, 34, 1);
  drawHorns(tools, "#1a0507", 32, 21, 0.95);
  drawHorns(tools, "#ff3a2a", 32, 20, 0.85);
  // A bowl of blood
  oval("#d9a92c", 26, 2, 12, 8);
  oval("#5a0d10", 28, 3, 8, 5);
  oval("#d8231c", 29, 4, 5, 3);
  // Black candles, dripping
  for (const x of [5, 55]) {
    oval("#ff7a1f40", x - 5, -15, 14, 16);
    oval("#b8871c", x - 2, 5, 8, 4);
    box("#1d1a20", x, -6, 4, 13);
    box("#4a4450", x, -6, 1, 13);
    poly("#ff5a1a", [x, -7], [x + 2, -14], [x + 4, -7]);
    box("#ffd23f", x + 1, -9, 2, 3);
  }
}

// White stone with a rail of crystal along the top, and pointed arches in front
function drawElvenWall({ box, poly }, beside) {
  box("#e6eeea", 0, 0, 32, 32);
  box("#ffffff", 0, 0, 32, beside(0, -1) ? 0 : 2);
  if (beside(-1, 0) || beside(1, 0)) box("#7fd6cb", beside(-1, 0) ? 0 : 6, 5, beside(-1, 0) && beside(1, 0) ? 32 : 26, 2);
  if (beside(0, -1) || beside(0, 1)) box("#7fd6cb", 15, beside(0, -1) ? 0 : 5, 2, beside(0, 1) ? 32 : 6);
  if (!beside(-1, 0)) box("#ffffff", 0, 0, 2, 32);
  if (!beside(1, 0)) box("#b4c3be", 30, 0, 2, 32);
  if (beside(0, 1)) return;
  box("#cbd8d3", 0, 11, 32, 21);
  box("#ffffff", 0, 10, 32, 1);
  box("#9fb1ab", 0, 30, 32, 2);
  for (const x of [2, 18]) {
    poly("#8fa39c", [x, 30], [x, 20], [x + 6, 13], [x + 12, 20], [x + 12, 30]);
    poly("#4fa99f", [x + 2, 30], [x + 2, 21], [x + 6, 16], [x + 10, 21], [x + 10, 30]);
    poly("#8fe6da", [x + 2, 29], [x + 2, 21], [x + 6, 16], [x + 6, 22]);
  }
}

function drawGround(map) {
  const height = map.floor.length;
  const width = map.floor[0].length;
  const canvas = newCanvas(width * 32, height * 32);
  const c = canvas.getContext("2d");
  // Same speckles every time, so the ground looks alike to everyone.
  const random = numbers(1);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const kind = map.floor[y][x];
      const at = (dx, dy) => map.floor[y + dy]?.[x + dx] ?? kind;
      drawFloor(pen(c, x * 32, y * 32), kind, x, y, random, (dx, dy) => at(dx, dy) === kind);
    }
  }
  // Grass, ash and snow spread over the edges of barer ground: each of these
  // over the ones before it.
  const spreads = "paezxvig3lf";
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const rank = spreads.indexOf(map.floor[y][x]);
      if (rank < 0) continue;
      const { box } = pen(c, x * 32, y * 32);
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
        const edge = map.floor[y + dy]?.[x + dx];
        if (!edge || !"gvilf3".includes(edge) || spreads.indexOf(edge) <= rank) continue;
        for (let i = 0; i < 32; i += 2) {
          const deep = 1 + random(4);
          const color = FLOORS[edge][random(3)];
          if (dy) box(color, i, dy < 0 ? 0 : 32 - deep, 2, deep);
          else box(color, dx < 0 ? 0 : 32 - deep, i, deep, 2);
        }
      }
    }
  }
  if (map.barrows) {
    Object.values(map.barrows.brothers).forEach(({ mound: [x, y] }, i) => drawMound(c, x, y, i + 2));
    // Candlelight on the floor
    map.objects.forEach((row, y) =>
      [...row].forEach((kind, x) => {
        if (kind !== "6") return;
        for (const size of [190, 140, 90]) pen(c).oval("#ffb13d12", x * 32 + 16 - size / 2, y * 32 + 24 - size / 2, size);
      }),
    );
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const object = map.objects[y][x];
      const { box, slab } = pen(c, x * 32, y * 32);
      if (object === "#" && map.floor[y][x] === "o") {
        drawCryptWall(pen(c, x * 32, y * 32), random, (dx, dy) => !"tu".includes(map.floor[y + dy]?.[x + dx] ?? "o"));
      } else if (object === "#") {
        const beside = (dx, dy) => map.objects[y + dy]?.[x + dx] === "#";
        if (map.look === "elven") {
          drawElvenWall(pen(c, x * 32, y * 32), beside);
          continue;
        }
        box("#8b8478", 0, 0, 32, 32);
        for (let i = 0; i < 7; i++) box(random(2) ? "#979081" : "#7d766a", random(28), random(30), 3, 1);
        box("#b8b0a0", 0, 0, 32, beside(0, -1) ? 0 : 2);
        if (!beside(-1, 0)) box("#aaa292", 0, 0, 2, 32);
        if (!beside(1, 0)) box("#6d675d", 30, 0, 2, 32);
        if (!beside(0, 1)) {
          // The front of the wall
          box("#4d483f", 0, 11, 32, 21);
          for (let row = 0; row < 4; row++) {
            for (let i = row % 2 ? -8 : 0; i < 32; i += 16) {
              const from = Math.max(0, i);
              slab(["#6d675d", "#756f64", "#665f55"][random(3)], from, 12 + row * 5, Math.min(32, i + 15) - from, 4);
            }
          }
          box("#c4bcab", 0, 10, 32, 1);
        }
      } else if (object === "^") {
        // The parapet around the top of a tower, low enough to see over
        box("#6d675d", 0, 0, 32, 32);
        for (const a of [1, 17]) for (const b of [1, 17]) slab("#d0cabb", a, b, 14, 14), box("#e6e1d4", a + 2, b + 2, 6, 1);
      } else if (object === "_") {
        // The front of the tower, going down to the ground
        box("#4d483f", 0, 0, 32, 32);
        for (let row = 0; row < 6; row++) {
          for (let i = row % 2 ? -8 : 0; i < 32; i += 16) {
            const from = Math.max(0, i);
            slab(["#6d675d", "#756f64", "#665f55"][random(3)], from, 3 + row * 5, Math.min(32, i + 15) - from, 4);
          }
        }
        box("#3f3a33", 0, 0, 32, 3);
        slab("#8b8478", 12, 10, 8, 13);
        box(OUTLINE, 14, 12, 4, 10); // An arrow slit
        box("#3f3a33", 0, 30, 32, 2);
      } else if (isDarkAltar(map, x, y)) {
        if (map.objects[y][x - 1] === "A") drawDarkAltar(pen(c, (x - 1) * 32, y * 32));
      } else if (FLAT[object]) c.drawImage(FLAT[object], x * 32, y * 32);
    }
  }
  return canvas;
}

function drawMinimap(map, scale) {
  const canvas = newCanvas(map.floor[0].length * scale, map.floor.length * scale);
  const c = canvas.getContext("2d");
  map.floor.forEach((row, y) =>
    [...row].forEach((kind, x) => {
      const object = map.objects[y][x];
      c.fillStyle = kind === "o" ? "#0b0a08" : "#^_".includes(object) ? "#fff3da" : object === "k" ? "#3f8f78" : object === "s" ? "#c6fbf2" : object === "T" || object === "W" ? "#2c5a20" : object === "d" ? "#2a211b" : object === "=" ? "#6b4524" : FLOORS[kind][0];
      c.fillRect(x * scale, y * scale, scale, scale);
    }),
  );
  return canvas;
}

// ---------- Roofs ----------

const FINE_ROOF = 2; // Roof pixels to a map pixel
const ROOF_EDGE = 3; // How far a roof sticks out at the sides
const ROOFS = {
  Kitchen: { color: "#b5533a", top: "chimney" },
  Chapel: { color: "#5a6f94", top: "cross" },
  Mine: { color: "#7d6a55", rock: true },
  Bank: { color: "#8f8672", top: "coin" },
  Forge: { color: "#5b5560", top: "chimney" },
  "Herb garden": { color: "#9fd6c8", glass: true },
  Apothecary: { color: "#3f8a5c", top: "chimney" },
  Workshop: { color: "#a8743c" },
  Infirmary: { color: "#d8d4c8", top: "red cross" },
  "Slayer cave": { color: "#4b4550", rock: true },
  "Wizards' tower": { color: "#5b46a8", top: "star" },
  "Rune altar": { color: "#2f7f98", top: "rune" },
  "Warriors' guild": { color: "#9a3b2e", top: "swords" },
  "Duel arena": { color: "#c2954a", top: "swords" },
  "Fletcher's hut": { color: "#6f8a3a" },
  Lighthouse: { color: "#c8402f", top: "lamp" },
  Sawmill: { color: "#96673a" },
  "Ferox Enclave": { color: "#8f8672", top: "coin" },
  "Lava forge": { color: "#7a3a26", top: "chimney" },
  "Pirates' hideout": { color: "#3f4a5c", top: "skull" },
  "Chaos temple": { color: "#7a2a3a", top: "horns" },
  "Watch room": { color: "#4a7f86", top: "eye" },
  "Rogues' castle": { color: "#4a5a48" },
  "Dark fortress": { color: "#3f3a48", top: "swords" },
  "Fletcher's camp": { color: "#6f8a3a" },
  "Cook's tent": { color: "#b5533a", top: "chimney" },
  "Healer's tent": { color: "#d8d4c8", top: "red cross" },
  "Callisto's den": { color: "#5f5145", rock: true },
  "Hag's garden": { color: "#9fd6c8", glass: true },
  "Revenant caves": { color: "#4b4550", rock: true },
  "Alchemist's hut": { color: "#3f8a5c", top: "chimney" },
  "Black Knight outpost": { color: "#2f2f38", top: "swords" },
  "Map room": { color: "#4a7f86", top: "eye" },
  "Tower of Voices": { color: "#4f9f86", top: "crystal" },
  "Trahaearn mine": { color: "#6d7a78", rock: true },
  "Trahaearn forge": { color: "#4d7f7a", top: "chimney" },
  "Hefin cathedral": { color: "#58b0a4", top: "crystal" },
  "Crwys lodge": { color: "#5f9a4a" },
  "Elven kitchen": { color: "#4a9a72", top: "chimney" },
  "Grand Library": { color: "#3f8f8a", top: "eye" },
  "Meilyr garden": { color: "#9fd6c8", glass: true },
  "Meilyr apothecary": { color: "#3f8a5c", top: "chimney" },
  "Iorwerth armoury": { color: "#8c4a52", top: "swords" },
  "Iorwerth barracks": { color: "#7a4450" },
  "Elven market": { color: "#69a856", top: "coin" },
  "Ithell pottery": { color: "#7f9fc4" },
  "Iorwerth dungeon": { color: "#4b4550", rock: true },
  "Healer's house": { color: "#d8e4de", top: "red cross" },
  "Cadarn magic hall": { color: "#5a62b0", top: "star" },
  "Ithell workshop": { color: "#6f8fb8" },
  "Amlodd shrine": { color: "#7a62b0", top: "rune" },
  "Iorwerth guardhouse": { color: "#7f404c", top: "swords" },
};
const ROOF_TOPS = {
  crystal({ oval, poly }) {
    oval("#b8fff440", -24, -24, 48, 46);
    poly("#2f857c", [0, -20], [12, -5], [8, 15], [-8, 15], [-12, -5]);
    poly("#6fd6ca", [0, -18], [-10, -5], [-7, 13], [0, 14]);
    poly("#c6fbf2", [-1, -14], [-7, -4], [-5, 8], [-2, 8]);
    poly("#4fb3a8", [2, -14], [10, -4], [6, 13], [2, 13]);
  },
  skull({ oval, box }) {
    oval("#8b7f68", -12, -13, 26, 23);
    oval("#f0ead8", -12, -14, 24, 22);
    box("#f0ead8", -6, 5, 12, 8);
    for (const x of [-8, 2]) box(OUTLINE, x, -6, 6, 6);
    box(OUTLINE, -1, 2, 2, 3);
    for (const x of [-3, 0, 3]) box("#8b7f68", x, 9, 1, 4);
  },
  chimney({ slab, box, oval }) {
    slab("#6d675d", -7, -14, 14, 18);
    box("#2a2523", -4, -12, 8, 4);
    for (const [x, y, s] of [[-3, -22, 8], [2, -29, 9]]) oval("#e9e5dc90", x, y, s, s - 1);
  },
  cross({ slab }) {
    slab("#f0c530", -2, -14, 5, 24);
    slab("#f0c530", -8, -8, 17, 5);
  },
  horns(tools) {
    drawHorns(tools, "#2a0a0c", 0, 1, 1.35);
    drawHorns(tools, "#ff3a2a", 0, 0, 1.15);
  },
  "red cross"({ round, box }) {
    round("#ffffff", -13, -13, 26, 26, 3);
    box("#c0392b", -3, -10, 6, 20);
    box("#c0392b", -10, -3, 20, 6);
  },
  coin({ oval, box }) {
    oval("#97761a", -13, -11, 27, 25);
    oval("#e0b83a", -13, -13, 26, 25);
    oval("#f3d566", -9, -10, 18, 18);
    box("#97761a", -2, -7, 4, 13);
    box("#97761a", -5, -5, 10, 3);
    box("#97761a", -5, 2, 10, 3);
  },
  star({ poly }) {
    poly("#ffe27a", [0, -14], [4, -4], [14, -3], [6, 4], [9, 14], [0, 8], [-9, 14], [-6, 4], [-14, -3], [-4, -4]);
  },
  rune({ oval, line }) {
    oval("#5c5668", -12, -11, 25, 23);
    oval("#a79fb6", -12, -12, 24, 22);
    for (const [a, b, d, e] of [[-5, -7, -5, 6], [5, -7, 5, 6], [-5, -1, 5, -1], [0, -7, 0, 6]]) line("#1d6f92", a, b, d, e, 2);
  },
  swords({ line, box }) {
    for (const s of [1, -1]) {
      line(OUTLINE, s * -11, -11, s * 11, 11, 5);
      line(BLADE, s * -11, -11, s * 8, 8, 3);
      line("#d9b64c", s * 3, 9, s * 9, 3, 2);
    }
    box("#ffffff", -1, -1, 2, 2);
  },
  lamp({ oval, slab }) {
    oval("#ffd23f50", -20, -20, 40, 38);
    slab("#3a3a40", -9, -11, 18, 20);
    oval("#ffb13d", -7, -9, 14, 15);
    oval("#fff6c0", -4, -6, 8, 9);
  },
  eye({ poly, oval }) {
    poly("#f4f1e8", [-14, 0], [-6, -7], [6, -7], [14, 0], [6, 7], [-6, 7]);
    oval("#2f6699", -6, -6, 12, 12);
    oval(OUTLINE, -3, -3, 6, 6);
  },
};

// A roof over a whole building, down to the top of its front wall. It leaves
// gaps where there are doors in the back and side walls.
function drawRoof({ name, left, top, right, bottom }, doors) {
  const { color, glass, rock, top: sign } = ROOFS[name] ?? { color: "#96673a" };
  const width = (right - left + 1) * 32 + 2 * ROOF_EDGE;
  const height = (bottom - top) * 32 + 12;
  const canvas = newCanvas(width, height);
  const c = canvas.getContext("2d");
  const { box, line, oval } = pen(c);
  const random = numbers(name.length * 7 + left);
  const mid = Math.floor(Math.min(width, height) / 2);
  // The four slopes, as corners, brightness, and whether the tiles run sideways
  const slopes = [
    [[[0, 0], [width, 0], [width - mid, mid], [mid, mid]], 1.08, true],
    [[[0, 0], [mid, mid], [mid, height - mid], [0, height]], 1, false],
    [[[width, 0], [width, height], [width - mid, height - mid], [width - mid, mid]], 0.8, false],
    [[[0, height], [mid, height - mid], [width - mid, height - mid], [width, height]], 0.9, true],
  ];
  if (rock) {
    box(color, 0, 0, width, height);
    for (let i = 0; i < (width * height) / 260; i++) {
      const [x, y, s] = [random(width), random(height), 8 + random(16)];
      oval(shade(color, 0.72), x, y + 2, s, s * 0.7);
      oval(shade(color, 0.95 + random(5) / 14), x, y, s, s * 0.65);
    }
    for (let i = 0; i < width / 10; i++) box("#5f8f3a", random(width), random(height), 4 + random(5), 2);
  } else {
    for (const [corners, light, sideways] of slopes) {
      c.save();
      c.beginPath();
      for (const [x, y] of corners) c.lineTo(x, y);
      c.clip();
      const base = shade(color, light);
      box(base, 0, 0, width, height);
      const [long, deep] = glass ? [0, 0] : sideways ? [width, height] : [height, width];
      const put = (paint, along, across, w, h) => (sideways ? box(paint, along, across, w, h) : box(paint, across, along, h, w));
      for (let row = 0; row * 9 < deep; row++) {
        for (let at = row % 2 ? -7 : 0; at < long; at += 14) {
          if (!random(3)) put(shade(base, 0.92 + random(3) * 0.08), at, row * 9, 14, 9);
          put(shade(base, 0.72), at, row * 9, 1, 9);
        }
        put(shade(base, 1.22), 0, row * 9, long, 1);
        put(shade(base, 0.62), 0, row * 9 + 8, long, 1);
      }
      c.restore();
    }
    // Along the ridges
    const ridge = shade(color, 1.35);
    const ends = [[mid, mid], [width - mid, height - mid]];
    for (const [[x, y], [to, down]] of [[[0, 0], ends[0]], [[width, 0], [width - mid, mid]], [[0, height], [mid, height - mid]], [[width, height], ends[1]], ends]) {
      line(shade(color, 0.6), x, y + 2, to, down + 2, 3);
      line(ridge, x, y, to, down, 3);
    }
  }
  if (glass) {
    // Panes to see the plants through
    c.globalCompositeOperation = "destination-out";
    box("#00000090", 0, 0, width, height);
    c.globalCompositeOperation = "source-over";
    for (let x = 0; x <= width; x += 32) box("#e8f4f0", Math.min(x, width - 3), 0, 3, height);
    for (let y = 0; y <= height; y += 32) box("#e8f4f0", 0, Math.min(y, height - 3), width, 3);
  }
  // The edge all round, darkest at the front
  box(shade(color, 0.5), 0, height - 3, width, 3);
  box(shade(color, 0.6), 0, 0, 2, height);
  box(shade(color, 0.6), width - 2, 0, 2, height);
  box(shade(color, 0.6), 0, 0, width, 2);
  if (sign) ROOF_TOPS[sign](pen(c, Math.floor(width / 2), Math.floor(height / 2)));
  for (const [x, y] of doors) {
    if (y < bottom) c.clearRect(x === left ? 0 : (x - left) * 32 + ROOF_EDGE, (y - top) * 32 - 16, x === left || x === right ? 32 + ROOF_EDGE : 32, 48);
  }
  return canvas;
}
