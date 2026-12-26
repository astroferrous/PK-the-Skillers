"use strict";
// Pictures for the task windows, 32 pixels square. Some are on the map too.

const WOOD = "#96673a";
const STEEL = "#8b8b98";
const BLADE = "#dfe3e8";

const fish = (body, belly) => ({ box, oval, poly }) => {
  const dark = shade(body, 0.66);
  poly(dark, [22, 16], [30, 7], [29, 16], [30, 26]);
  poly(body, [22, 16], [28, 9], [27, 16], [28, 23]);
  poly(dark, [10, 11], [16, 5], [20, 11]);
  oval(dark, 2, 9, 23, 15);
  oval(body, 2, 9, 23, 12);
  oval(belly, 4, 16, 18, 6);
  box(shade(body, 1.3), 8, 11, 9, 1);
  for (const [x, y] of [[12, 13], [16, 13], [14, 15], [18, 15], [20, 13]]) box(dark, x, y, 2, 1);
  box(dark, 9, 12, 1, 7);
  box("#ffffff", 5, 13, 3, 3);
  box(OUTLINE, 6, 14, 2, 2);
  box(dark, 3, 18, 3, 1);
  poly(dark, [12, 18], [17, 18], [16, 22]);
};

const rock = ({ poly, box, specks }, main = "#6f6050") => {
  poly(shade(main, 0.6), [3, 29], [1, 20], [6, 9], [14, 4], [23, 6], [30, 16], [30, 27], [26, 30]);
  poly(main, [4, 26], [3, 19], [7, 10], [14, 5], [21, 8], [24, 17], [20, 26]);
  poly(shade(main, 1.25), [6, 17], [8, 11], [14, 6], [18, 9], [13, 14]);
  poly(shade(main, 0.8), [20, 26], [24, 17], [29, 18], [28, 27]);
  specks(shade(main, 0.62), 6, 14, 16, 12, 10, 3, 2);
  specks(shade(main, 1.4), 8, 9, 10, 8, 6, 5);
  box(shade(main, 0.6), 13, 17, 1, 5);
};
const vein = ({ poly, box }, color, spots) => {
  for (const [x, y, s] of spots) {
    poly(shade(color, 0.65), [x, y + s], [x + s / 2, y - 1], [x + s + 1, y + s / 2], [x + s, y + s + 2]);
    poly(color, [x + 1, y + s], [x + s / 2, y], [x + s, y + s / 2], [x + s - 1, y + s]);
    box("#e2fbff", x + s / 2 - 1, y + 2, 2, 2);
  }
};

const blade = ({ line, box, round }, color = BLADE) => {
  line(shade(color, 0.7), 10, 21, 26, 5, 4);
  line(color, 9, 20, 25, 4, 3);
  line("#ffffff", 10, 19, 25, 4);
  line("#a87a12", 5, 16, 13, 24, 3);
  line("#e8c95a", 5, 16, 12, 23, 1);
  line("#54351a", 3, 27, 8, 22, 3);
  round("#e0b83a", 1, 27, 4, 4, 1);
};

const PICTURES = {
  raw: fish("#8fa9b8", "#dbe6ea"),
  cooked(p) {
    fish("#d9802a", "#ffc46a")(p);
    for (const x of [9, 13, 17]) p.line("#8a4312", x, 11, x + 4, 19);
  },
  burnt(p) {
    fish("#3a3330", "#524945")(p);
    for (const [x, y] of [[9, 6], [17, 3], [22, 7]]) p.oval("#8a807a", x, y, 4, 4);
  },
  taken({ oval }) {
    oval("#00000033", 4, 13, 24, 9);
  },
  rock,
  ore(p) {
    rock(p);
    vein(p, "#4aa3b8", [[8, 9, 7], [18, 17, 8], [8, 21, 5]]);
  },
  melee: blade,
  ranged({ line, box, poly }) {
    const bow = [[9, 2], [16, 4], [21, 9], [23, 16], [21, 23], [16, 28], [9, 30]];
    bow.slice(1).forEach(([x, y], i) => line("#6b4524", bow[i][0], bow[i][1], x, y, 3));
    bow.slice(1).forEach(([x, y], i) => line("#b58754", bow[i][0], bow[i][1], x, y, 1));
    box("#e9e1cf", 9, 3, 1, 27);
    box("#54351a", 22, 13, 4, 7);
    box("#d9b45a", 3, 16, 23, 1);
    poly(BLADE, [25, 13], [31, 16.5], [25, 20]);
    for (const y of [14, 18]) line("#4f8f3c", 2, y, 6, 16, 2);
  },
  magic({ poly, oval, box, line }) {
    oval("#1b245e", 1, 22, 30, 8);
    oval("#3d4fc4", 1, 21, 30, 7);
    poly("#3d4fc4", [7, 24], [12, 11], [17, 3], [25, 1], [22, 7], [25, 24]);
    poly("#26327f", [20, 24], [20, 9], [22, 7], [25, 24]);
    line("#6d7de8", 10, 20, 16, 6);
    box("#e8d36b", 8, 20, 17, 3);
    box("#a8923a", 19, 20, 6, 3);
    for (const [x, y] of [[13, 14], [19, 10]]) box("#e8d36b", x, y - 1, 1, 3), box("#e8d36b", x - 1, y, 3, 1);
  },
  shrimps({ oval, line, poly, box }) {
    const [dark, pink, light] = ["#b85a44", "#e88a70", "#f9cbbb"];
    // Curled round from the head at the left to the tail
    const curl = [[7, 11, 12], [12, 7, 12], [17, 8, 11], [21, 12, 10], [21, 17, 9], [17, 21, 8], [13, 22, 7]];
    for (const [x, y, s] of curl) oval(dark, x - s / 2, y - s / 2 + 2, s + 1, s);
    for (const [x, y, s] of curl) oval(pink, x - s / 2, y - s / 2 + 1, s, s - 1);
    for (const [x, y, s] of curl.slice(1)) line(dark, x, y - s / 2 + 2, x - 3, y + 3);
    for (const [x, y] of curl.slice(0, 4)) oval(light, x - 3, y - 3, 5, 3);
    poly(pink, [12, 22], [4, 20], [6, 25], [3, 29], [12, 27]);
    line(dark, 6, 23, 11, 24);
    for (const x of [8, 12, 15]) line(dark, x, 16, x - 1, 19);
    box(OUTLINE, 5, 10, 2, 3);
    line(pink, 4, 8, 0, 1);
    line(pink, 7, 6, 5, 0);
  },
  anchovies({ oval, poly, box }) {
    for (const y of [3, 12, 21]) {
      poly("#3f6079", [23, y + 4], [30, y], [29, y + 4], [30, y + 8]);
      oval("#3f6079", 2, y, 24, 8);
      oval("#6f97b0", 2, y, 24, 6);
      oval("#e1ebef", 5, y + 4, 17, 3);
      box("#ffffff", 5, y + 2, 2, 2);
      box(OUTLINE, 6, y + 2, 1, 2);
      box("#3f6079", 9, y + 2, 1, 4);
    }
  },
  lobster({ oval, line, box, poly }) {
    const [dark, red, light] = ["#7c1f14", "#c8402c", "#ec7a62"];
    for (const s of [1, -1]) {
      const x = (n) => 16 + s * n;
      line(dark, x(4), 13, x(10), 10, 2);
      for (const y of [16, 19, 22]) line(dark, x(4), y, x(10), y + 3);
      oval(dark, x(11) - 4, 1, 9, 11);
      oval(red, x(11) - 4, 1, 8, 10);
      poly("#3a3023", [x(10), 0], [x(13), 0], [x(11), 7]);
      line(red, x(1), 6, x(5), 0);
    }
    oval(dark, 11, 6, 11, 13);
    oval(red, 11, 6, 10, 12);
    oval(light, 13, 8, 4, 5);
    for (let i = 0; i < 4; i++) box(i % 2 ? red : dark, 12 + (i > 2), 18 + i * 2, 9 - (i > 2) * 2, 2);
    for (const x of [9, 14, 19]) oval(red, x, 25, 5, 6);
    box(OUTLINE, 13, 8, 2, 2);
    box(OUTLINE, 18, 8, 2, 2);
  },
  trout(p) {
    fish("#8a9a4a", "#e6e2b8")(p);
    for (const [x, y] of [[11, 11], [15, 12], [19, 11], [13, 16], [17, 17]]) p.box("#c0563a", x, y, 2, 2);
  },
  tuna(p) {
    fish("#3f5f86", "#c9d8df")(p);
    p.poly("#e0c040", [12, 9], [15, 4], [16, 10]);
  },
  swordfish(p) {
    fish("#6d5fa8", "#cfc6ea")(p);
    p.line("#dfe3e8", 0, 15, 4, 16, 2);
    p.poly("#4a3f7a", [8, 10], [13, 1], [17, 10]);
  },
  shark(p) {
    fish("#7d868e", "#eef1f3")(p);
    p.poly("#565e66", [11, 10], [17, 1], [18, 11]);
    for (const x of [3, 5, 7]) p.box("#ffffff", x, 19, 1, 1);
    for (const x of [10, 12]) p.box("#565e66", x, 12, 1, 6);
  },
  net({ line, box, oval }) {
    line("#6b4524", 15, 20, 15, 30, 3);
    line("#b58754", 15, 20, 15, 30, 1);
    for (let i = 0; i < 7; i++) {
      line("#e9e1cf", 5 + i * 3, 3, 9 + i * 2, 19);
      if (i < 6) line("#cfc4aa", 4 + i * 0.6, 4 + i * 3, 27 - i * 0.6, 4 + i * 3);
    }
    for (const [a, b] of [[[3, 2], [7, 19]], [[27, 2], [23, 19]], [[3, 2], [27, 2]], [[7, 19], [23, 19]]]) line(WOOD, ...a, ...b, 2);
  },
  pot({ slab, box, line, oval }) {
    line("#e9e1cf", 15, 0, 15, 7, 2);
    slab("#6b4524", 3, 7, 26, 21);
    for (let x = 6; x < 28; x += 4) slab("#c08a4c", x, 9, 2, 17);
    box("#6b4524", 3, 16, 26, 2);
    oval(OUTLINE, 11, 12, 10, 9);
    oval("#3a2714", 12, 13, 8, 7);
  },
  harpoon({ line, poly, box }) {
    line("#6b4524", 3, 28, 20, 11, 3);
    line("#b58754", 3, 28, 20, 11, 1);
    poly(BLADE, [18, 11], [30, 1], [22, 15]);
    poly("#a3a3b0", [22, 15], [30, 1], [25, 15]);
    poly(BLADE, [16, 8], [21, 9], [17, 14]);
    line("#e9e1cf", 5, 22, 10, 28, 2);
  },
  up({ oval, specks, box }) {
    oval("#1f4568", 1, 20, 30, 10);
    oval("#55504a", 3, 10, 26, 16);
    oval("#8d8679", 3, 8, 26, 13);
    oval("#b3ab9c", 6, 9, 17, 7);
    specks("#6f6a60", 7, 10, 18, 9, 9, 2, 2);
    box("#6fae4a", 22, 16, 4, 2);
    box("#cfe6f7", 4, 27, 8, 1);
  },
  sinking({ oval, box }) {
    oval("#1f4568", 1, 20, 30, 10);
    oval("#55504a", 4, 16, 24, 9);
    oval("#8d8679", 4, 15, 24, 7);
    oval("#b3ab9c", 8, 16, 12, 3);
    for (const [x, y, w] of [[1, 24, 9], [20, 25, 10], [10, 28, 11]]) box("#cfe6f7", x, y, w, 1);
  },
  sunk({ oval, box }) {
    oval("#1f4568", 5, 18, 22, 9);
    oval("#2a5a84", 8, 19, 15, 5);
    for (const [x, y] of [[9, 15], [18, 13], [21, 17]]) box("#9cc6e6", x, y, 2, 2);
    box("#5f95c4", 11, 17, 9, 1);
  },
  empty: (p) => brazier(p),
  out(p) {
    p.line("#6b4524", 6, 14, 24, 11, 4);
    p.line("#3f2812", 8, 11, 25, 15, 3);
    brazier(p);
    for (const [x, y, s] of [[15, 6, 5], [18, 2, 4], [13, 0, 3]]) p.oval("#8a807a", x, y, s, s);
  },
  broken({ poly, line, box }) {
    poly("#6a6a72", [2, 16], [13, 18], [11, 25], [5, 24]);
    poly("#4a4a50", [17, 20], [30, 22], [26, 28], [19, 27]);
    line(STEEL, 2, 15, 13, 17);
    line(STEEL, 17, 19, 30, 21);
    line("#4a4a50", 7, 29, 24, 30, 2);
    for (const [x, y] of [[14, 12], [18, 15], [15, 22]]) box("#ff8a2b", x, y, 2, 2);
  },
  burning(p) {
    flames(p);
    brazier(p);
  },
  logs({ round, oval }) {
    for (const [x, y] of [[8, 4], [2, 17], [15, 17]]) {
      round("#54351a", x, y, 15, 11, 3);
      round("#7a4f28", x + 1, y, 13, 7, 3);
      oval("#e9c98f", x, y + 1, 8, 9);
      oval("#b58754", x + 1, y + 3, 5, 5);
      oval("#e9c98f", x + 2, y + 4, 3, 3);
    }
  },
  flame({ poly }) {
    poly("#c93412", [16, 1], [22, 10], [27, 19], [23, 29], [9, 29], [5, 20], [10, 13]);
    poly("#ff8a2b", [15, 8], [20, 15], [24, 22], [20, 29], [11, 29], [8, 21], [13, 16]);
    poly("#ffd23f", [15, 15], [20, 23], [18, 29], [12, 29], [11, 23]);
    poly("#fff6c8", [15, 21], [18, 27], [13, 28]);
  },
  hammer({ slab, box, line }) {
    line("#6b4524", 15, 12, 15, 30, 4);
    line("#b58754", 15, 12, 15, 30, 1);
    slab("#6a6a72", 4, 3, 25, 11);
    box("#a3a3b0", 5, 4, 23, 3);
    box("#4a4a50", 8, 4, 1, 9);
    box("#4a4a50", 23, 4, 1, 9);
  },
  coldSword: (p) => onAnvil(p, "#8b8b98", "#c9ccd6"),
  hotSword(p) {
    onAnvil(p, "#ff7a2b", "#ffe27a");
    for (const [x, y] of [[9, 5], [16, 3], [24, 6], [20, 8]]) p.box("#ffd23f", x, y, 1, 2);
  },
  water: (p) => bottle(p, "#4a88c4"),
  vial: (p) => bottle(p, "#5fd13a"),
  "eye of newt"({ ball, oval, box, line }) {
    ball("#f1ecdf", 3, 4, 26, 24);
    oval("#3f7a2d", 9, 8, 14, 16);
    oval("#7fcf4f", 10, 9, 12, 13);
    oval(OUTLINE, 14, 9, 4, 14);
    box("#ffffff", 12, 11, 3, 3);
    line("#c0392b", 4, 14, 8, 16);
    line("#c0392b", 24, 21, 27, 18);
  },
  "limpwurt root"({ ball, line }) {
    line("#6b4524", 13, 16, 5, 29, 3);
    line("#6b4524", 18, 16, 26, 30, 3);
    line("#96673a", 15, 18, 15, 30, 3);
    ball("#c08a4c", 7, 4, 18, 16);
    line("#7a4f28", 10, 12, 21, 11);
    line("#7a4f28", 11, 16, 20, 15);
    line("#4f8f3c", 15, 5, 12, 0, 2);
    line("#7fcf4f", 17, 5, 20, 0, 2);
  },
  "red spiders' eggs"({ ball, line }) {
    line("#e9e1cf", 1, 28, 31, 20);
    line("#e9e1cf", 2, 8, 28, 30);
    for (const [x, y] of [[11, 3], [3, 13], [17, 15]]) ball("#c8321f", x, y, 12, 14);
  },
  "snape grass"({ line, round }) {
    for (const [x, top, lean] of [[5, 9, -3], [10, 2, -1], [15, 5, 0], [20, 1, 2], [25, 10, 4]]) {
      line("#3f7a2d", x + 1, 28, x + lean + 1, top, 2);
      line("#8fdc5c", x, 28, x + lean, top);
    }
    round("#6b4a2c", 4, 27, 24, 4, 1);
  },
};

const brazier = ({ box, oval, poly, line }) => {
  line("#3a3a40", 15, 22, 7, 30, 2);
  line("#3a3a40", 16, 22, 24, 30, 2);
  poly("#4a4a50", [3, 17], [29, 17], [23, 25], [9, 25]);
  poly("#6a6a72", [4, 17], [22, 17], [18, 24], [9, 24]);
  oval(STEEL, 3, 14, 26, 5);
  oval("#2a2523", 5, 15, 22, 3);
  for (const x of [9, 15, 21]) box("#a3a3b0", x, 20, 1, 2);
};
const flames = ({ poly }) => {
  poly("#c93412", [16, 0], [20, 7], [24, 5], [27, 16], [5, 16], [8, 6], [12, 9]);
  poly("#ff8a2b", [15, 4], [19, 11], [23, 11], [24, 17], [8, 17], [10, 10], [13, 12]);
  poly("#ffd23f", [15, 8], [19, 17], [11, 17]);
  poly("#fff6c8", [15, 12], [17, 17], [13, 17]);
};
const onAnvil = ({ box, slab, poly, round }, color, shine) => {
  poly("#4a4a50", [9, 26], [23, 26], [26, 31], [6, 31]);
  slab("#6a6a72", 3, 20, 26, 6);
  poly("#6a6a72", [3, 20], [0, 21], [3, 24]);
  poly(color, [10, 12], [26, 12], [31, 15.5], [26, 19], [10, 19]);
  box(shine, 10, 12, 17, 2);
  box(shade(color, 0.75), 10, 15, 18, 1);
  slab("#d9b64c", 7, 9, 3, 13);
  box("#54351a", 1, 14, 6, 4);
  round("#d9b64c", 0, 13, 2, 6, 0);
};
const bottle = ({ box, oval, round }, color) => {
  box("#b58754", 13, 0, 6, 4);
  box("#c9dbe6", 12, 3, 8, 8);
  oval("#c9dbe6", 4, 9, 24, 21);
  oval(shade(color, 0.72), 6, 13, 20, 15);
  oval(color, 6, 13, 18, 13);
  oval(shade(color, 1.35), 7, 13, 18, 4);
  round("#ffffff", 8, 16, 2, 6, 0);
  box("#ffffff", 13, 5, 1, 5);
  for (const [x, y] of [[15, 21], [19, 18], [17, 24]]) box(shade(color, 1.4), x, y, 2, 2);
};

const treePicture = (leaves, trunk) => ({ box, ball, line }) => {
  box("#54351a", 12, 17, 8, 14);
  box("#7a4f28", 12, 17, 4, 14);
  line("#3f2812", 17, 20, 17, 29);
  line("#54351a", 8, 30, 23, 30, 2);
  for (const [x, y, s] of [[1, 7, 15], [16, 7, 15], [6, 10, 18], [7, 0, 18]]) ball(leaves, x, y, s, Math.min(s, 14));
  trunk?.();
};
// Herbs differ in shape as well as colour.
const herb = (draw) => (p) => {
  p.line("#2f5c24", 15, 13, 15, 31, 3);
  p.line("#5fa03a", 15, 13, 15, 31);
  draw(p);
};
const leaf = ({ poly, line }, color, x0, y0, x1, y1, fat = 4) => {
  const [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const long = Math.hypot(x1 - x0, y1 - y0);
  const [nx, ny] = [((y0 - y1) / long) * fat, ((x1 - x0) / long) * fat];
  poly(shade(color, 0.7), [x0, y0], [mx + nx, my + ny], [x1, y1], [mx - nx, my - ny]);
  poly(color, [x0, y0], [mx + nx * 0.8, my + ny * 0.8], [x1, y1]);
  line(shade(color, 1.35), x0, y0, x1, y1);
};
Object.assign(PICTURES, {
  tree: treePicture("#c4651d"),
  stirring(p) {
    treePicture("#c4651d")(p);
    for (const x of [9, 18]) p.box(OUTLINE, x, 11, 5, 4), p.box("#ffd23f", x + 1, 13, 3, 1);
  },
  ent(p) {
    p.line("#54351a", 9, 18, 1, 11, 3);
    p.line("#54351a", 22, 18, 30, 11, 3);
    treePicture("#8a2f1d")(p);
    for (const x of [7, 18]) p.oval(OUTLINE, x, 8, 7, 7), p.oval("#ff3030", x + 1, 9, 5, 5), p.box("#fff0a0", x + 3, 10, 1, 3);
    p.poly(OUTLINE, [9, 17], [23, 17], [20, 23], [12, 23]);
    for (const x of [11, 15, 19]) p.poly("#e9e1cf", [x, 17], [x + 3, 17], [x + 1.5, 20]);
  },
  // Broad leaves, a red-flowered stem, a round bush, and a spiky one
  guam: herb((p) => {
    leaf(p, "#4f8f3c", 15, 17, 1, 9, 6);
    leaf(p, "#4f8f3c", 17, 17, 31, 9, 6);
    leaf(p, "#6fb84a", 16, 17, 16, 1, 5);
  }),
  tarromin: herb((p) => {
    leaf(p, "#4f8f3c", 15, 22, 4, 17, 3);
    leaf(p, "#4f8f3c", 17, 26, 28, 20, 3);
    for (const [x, y] of [[8, 5], [18, 5], [13, 0], [13, 10]]) p.ball("#d2402c", x, y, 8, 8);
    p.oval("#ffd23f", 13, 6, 7, 7);
  }),
  harralander: herb((p) => {
    for (const [x, y, s] of [[3, 7, 13], [16, 7, 13], [8, 1, 16], [9, 10, 14]]) p.ball("#c99f2e", x, y, s, s - 2);
    p.specks("#fff0a0", 7, 4, 18, 14, 9, 4);
  }),
  ranarr: herb((p) => {
    for (const s of [-1, 1]) {
      leaf(p, "#7cc4de", 16, 20, 16 + s * 14, 12, 3);
      leaf(p, "#7cc4de", 16, 16, 16 + s * 10, 3, 3);
    }
    leaf(p, "#a5e0f2", 16, 16, 16, 0, 3);
  }),
});

// ---------- Pictures for the combat, magic and other newer skills ----------

const RUNE_COLORS = { air: "#dfe9ee", water: "#3f7fd0", earth: "#8a5a2c", fire: "#e2491e", nature: "#3f9a3a", law: "#3f4fd8" };
const RUNE_MARKS = {
  air: ({ line }, k) => [10, 15, 20].forEach((y, i) => (line(k, 9, y, 20 - i, y, 2), line(k, 21 - i, y - 2, 21 - i, y, 2))),
  water: ({ poly }, k) => poly(k, [16, 7], [22, 17], [19, 23], [13, 23], [10, 17]),
  earth: ({ poly }, k) => poly(k, [8, 22], [14, 10], [17, 16], [20, 12], [24, 22]),
  fire: ({ poly }, k) => poly(k, [16, 6], [18, 12], [22, 11], [22, 20], [18, 24], [13, 24], [9, 19], [11, 12], [14, 14]),
  nature: ({ line, oval }, k) => (oval(k, 10, 8, 12, 10), line(k, 15, 16, 15, 24, 2)),
  law: ({ line }, k) => (line(k, 9, 11, 22, 11, 2), line(k, 15, 8, 15, 23, 2), line(k, 9, 11, 9, 17, 2), line(k, 22, 11, 22, 17, 2), line(k, 11, 23, 20, 23, 2)),
};
const slate = ({ round, specks, box }) => {
  round("#6d675d", 3, 3, 26, 26, 5);
  round("#9b9485", 3, 3, 24, 24, 5);
  box("#bdb5a4", 9, 4, 11, 1);
  specks("#7d766a", 6, 6, 18, 18, 12, 7, 2);
};
for (const [rune, color] of Object.entries(RUNE_COLORS)) {
  PICTURES[rune + " rune"] = (p) => {
    slate(p);
    p.round(shade(color, 0.6), 7, 5, 19, 22, 4);
    p.round(color, 7, 5, 17, 20, 4);
    RUNE_MARKS[rune](p, rune === "air" ? "#5c7f96" : "#fff6dc");
  };
}

const shield = ({ poly, box, oval }, color = "#4f7fb8") => {
  poly(shade(color, 0.6), [3, 4], [16, 1], [29, 4], [28, 18], [16, 31], [4, 18]);
  poly(color, [5, 6], [16, 3], [16, 29], [6, 17]);
  poly(shade(color, 0.8), [16, 3], [27, 6], [26, 17], [16, 29]);
  box("#d9b64c", 15, 3, 2, 25);
  box("#d9b64c", 5, 12, 22, 2);
  oval("#f0d070", 12, 9, 8, 8);
};
const arrowSign = ({ poly, box }, way, color = "#ffd23f") => {
  if (way === "up") poly(color, [16, 3], [27, 15], [20, 15], [20, 28], [12, 28], [12, 15], [5, 15]);
  else {
    const x = (n) => (way === "left" ? n : 32 - n);
    poly(color, [x(3), 16], [x(15), 5], [x(15), 12], [x(28), 12], [x(28), 20], [x(15), 20], [x(15), 27]);
  }
};
const chinchompa = ({ ball, oval, box, line, poly }, top = 0) => {
  line("#a8481c", 24, top + 22, 30, top + 8, 4);
  oval("#c9602a", 25, top + 4, 7, 9);
  for (const x of [6, 14]) poly("#c9602a", [x, top + 9], [x + 2, top + 1], [x + 5, top + 9]), poly("#f2c8a0", [x + 1, top + 9], [x + 2, top + 4], [x + 4, top + 9]);
  ball("#c9602a", 6, top + 12, 21, 17);
  ball("#d97038", 3, top + 7, 17, 14);
  oval("#f2dcc0", 4, top + 14, 9, 7);
  oval("#f2dcc0", 11, top + 21, 11, 8);
  for (const x of [6, 13]) box(OUTLINE, x, top + 11, 2, 3), box("#ffffff", x, top + 11, 1, 1);
  box(OUTLINE, 8, top + 15, 2, 1);
  box("#ffffff", 8, top + 18, 3, 2);
  for (const x of [9, 19]) oval("#8a3a14", x, top + 27, 6, 3);
};
const bushPicture = ({ ball, specks }) => {
  for (const [x, y, s] of [[0, 14, 16], [16, 14, 16], [4, 6, 15], [14, 5, 14], [8, 14, 17]]) ball("#3f8f33", x, y, s, s - 1);
  specks("#8fdc5c", 5, 9, 22, 18, 12, 9, 2);
  for (const [x, y] of [[8, 13], [20, 11], [14, 21], [24, 22]]) ball("#d2402c", x, y, 3, 3);
};
const boulder = (p) => {
  p.ball("#857b6c", 2, 2, 28, 27);
  p.specks("#5f574b", 6, 8, 20, 18, 16, 5, 2);
  p.line("#5f574b", 13, 5, 17, 13);
  p.line("#5f574b", 17, 13, 14, 20);
  p.box("#6fae4a", 6, 22, 5, 2);
};
const ghostly = ({ poly, oval }, robe, x = 0) => {
  poly(shade(robe, 0.7), [8, 14], [24, 14], [29, 30], [24, 27], [20, 31], [15, 27], [10, 31], [7, 27], [3, 30]);
  poly(robe, [9, 13], [20, 13], [23, 28], [15, 26], [10, 29], [5, 27]);
  oval("#cfe0d2", 9, 3, 14, 14);
};
Object.assign(PICTURES, {
  guard: shield,
  boulder,
  knight(p) {
    p.oval("#4a5a78", 7, 1, 18, 19);
    p.oval("#7f95b8", 7, 1, 15, 17);
    p.box("#c0392b", 14, 0, 4, 6);
    p.box(OUTLINE, 9, 9, 14, 4);
    for (const x of [11, 18]) p.box("#ffd23f", x, 10, 3, 2);
    for (const y of [14, 16]) p.box("#33415c", 13, y, 6, 1);
    p.poly("#4a5a78", [3, 31], [6, 20], [26, 20], [29, 31]);
    p.box("#d9b64c", 6, 20, 20, 2);
  },
  fromLeft: (p) => (p.box("#dfe3e8", 14, 14, 15, 4), p.poly("#ffffff", [29, 13], [32, 16], [29, 19]), p.slab("#d9b64c", 11, 9, 3, 14), p.box("#54351a", 5, 14, 6, 4), [6, 25].forEach((y) => p.box("#ffb13d", 2, y, 10, 2))),
  fromRight: (p) => (p.box("#dfe3e8", 3, 14, 15, 4), p.poly("#ffffff", [3, 13], [0, 16], [3, 19]), p.slab("#d9b64c", 18, 9, 3, 14), p.box("#54351a", 21, 14, 6, 4), [6, 25].forEach((y) => p.box("#ffb13d", 20, y, 10, 2))),
  fromAbove: (p) => (p.box("#dfe3e8", 14, 14, 4, 15), p.poly("#ffffff", [13, 29], [19, 29], [16, 32]), p.slab("#d9b64c", 9, 11, 14, 3), p.box("#54351a", 14, 5, 4, 6), [6, 25].forEach((x) => p.box("#ffb13d", x, 2, 2, 10))),
  patient({ slab, round, box, oval }) {
    slab("#96673a", 1, 6, 30, 24);
    round("#f4f1e8", 3, 4, 26, 24, 2);
    round("#ffffff", 7, 4, 18, 11, 2);
    oval("#e8b88a", 10, 5, 12, 12);
    oval("#5b3a1e", 10, 4, 12, 5);
    box("#e9e1cf", 10, 8, 12, 2);
    for (const x of [12, 17]) box(OUTLINE, x, 11, 3, 1);
    box("#c06a5a", 14, 14, 4, 1);
    round("#c0392b", 3, 17, 26, 12, 1);
    box("#e0604f", 3, 17, 26, 2);
    box("#ffffff", 14, 20, 4, 8);
    box("#ffffff", 12, 22, 8, 4);
  },
  target({ oval, box, line }) {
    line("#6b4524", 8, 26, 5, 31, 2);
    line("#6b4524", 23, 26, 26, 31, 2);
    [["#d9c08a", 28], ["#f4f1e8", 25], ["#3f7fd0", 20], ["#d2402c", 13], ["#ffd23f", 6]].forEach(([color, s]) => oval(color, 16 - s / 2, 14.5 - s / 2, s, s));
    box("#ffffff", 7, 6, 4, 1);
  },
  hit(p) {
    PICTURES.target(p);
    stuckArrow(p);
  },
  missed(p) {
    PICTURES.turf(p);
    stuckArrow(p);
  },
  turf({ line, oval }) {
    oval("#3f6b2a", 3, 23, 26, 7);
    for (const [x, lean] of [[6, -2], [11, 1], [16, -1], [21, 2], [26, 1]]) line("#7fb84a", x, 27, x + lean, 19 + (x % 3));
  },
  stone(p) {
    slate(p);
    p.oval("#7d766a", 10, 10, 12, 12);
    p.oval("#9b9485", 12, 12, 8, 8);
  },
  pinDown: (p) => pin(p, 14, "#8b8b98"),
  pinSet: (p) => pin(p, 5, "#5fd13a"),
  left: (p) => arrowSign(p, "left"),
  up2: (p) => arrowSign(p, "up"),
  right: (p) => arrowSign(p, "right"),
  cloth: (p) => cloth(p),
  sewn(p) {
    cloth(p);
    for (const [a, b] of [[5, 24], [24, 5]]) p.line("#7d2219", a + 1, 6, b + 1, 25, 3), p.line("#e0483a", a, 5, b, 24, 2);
  },
  gargoyle(p) {
    for (const s of [1, -1]) p.poly("#4d5358", [16 + s * 5, 12], [16 + s * 15, 1], [16 + s * 14, 21], [16 + s * 6, 22]), p.line("#7d868e", 16 + s * 6, 12, 16 + s * 14, 3);
    p.ball("#7d868e", 8, 13, 16, 18);
    p.ball("#929ba3", 9, 4, 14, 13);
    for (const x of [9, 20]) p.poly("#4d5358", [x, 6], [x + 1.5, 0], [x + 3, 6]);
    for (const x of [11, 18]) p.box("#ff5a3a", x, 9, 3, 2);
    for (const x of [12, 18]) p.box("#e9e1cf", x, 13, 2, 3);
    for (const x of [8, 19]) p.box("#4d5358", x, 28, 5, 3);
  },
  rockslug(p) {
    p.oval("#5a4a38", 1, 22, 30, 8);
    p.oval("#a88f6a", 2, 19, 28, 9);
    p.ball("#a88f6a", 1, 10, 11, 15);
    for (const x of [3, 8]) p.line("#a88f6a", x, 12, x - 1, 4, 2), p.box(OUTLINE, x - 1, 3, 3, 3);
    for (const [x, y, s] of [[10, 9, 11], [18, 11, 11], [15, 5, 9]]) p.ball("#6f6a60", x, y, s, s);
    p.line("#5a4a38", 3, 20, 8, 20);
  },
  "desert lizard"(p) {
    p.line("#a87a2a", 22, 20, 31, 12, 4);
    p.line("#a87a2a", 30, 11, 26, 6, 2);
    for (const x of [8, 19]) p.line("#8a6420", x, 22, x - 3, 29, 3);
    p.ball("#d9a83f", 5, 13, 21, 12);
    p.ball("#d9a83f", 0, 9, 14, 11);
    for (let x = 6; x < 25; x += 4) p.poly("#c0563a", [x, 14], [x + 2, 8 + (x > 18) * 2], [x + 4, 14]);
    p.box(OUTLINE, 5, 12, 3, 3);
    p.box("#fff0a0", 5, 12, 1, 1);
    p.line("#7a5a12", 1, 17, 8, 17);
    p.line("#d2402c", 0, 18, 0, 22, 1);
  },
  banshee(p) {
    ghostly(p, "#5f7a8a");
    p.poly("#e8e4d8", [7, 18], [9, 2], [16, 0], [23, 2], [26, 18], [21, 14], [21, 6], [11, 6], [11, 14]);
    for (const x of [11, 18]) p.oval(OUTLINE, x, 7, 4, 4);
    p.oval(OUTLINE, 13, 11, 6, 7);
  },
  basilisk(p) {
    p.line("#3f7a4a", 20, 24, 31, 27, 4);
    p.ball("#4f9a5c", 8, 13, 19, 17);
    p.ball("#4f9a5c", 3, 4, 17, 15);
    for (const x of [6, 10, 14]) p.poly("#d2402c", [x, 6], [x + 2, 0], [x + 4, 6]);
    p.oval("#fff0a0", 6, 8, 6, 6);
    p.box(OUTLINE, 8, 8, 2, 6);
    p.box("#e9e1cf", 5, 16, 2, 3);
    p.oval("#c9c46a", 11, 18, 9, 11);
    for (const x of [10, 19]) p.box("#2f5c38", x, 28, 5, 3);
  },
  "dust devil"(p) {
    // A whirlwind, wide at the top, with a face
    [[27, 6], [24, 9], [20, 13], [16, 18], [11, 22], [6, 25], [1, 27]].forEach(([y, w], i) => {
      const x = 16 - w / 2 + [2, 0, -2, 1, 2, 0, -1][i];
      p.oval("#8a6f3c", x, y + 1, w, 7);
      p.oval(i % 2 ? "#dcc48a" : "#c9ab66", x, y, w, 5);
      p.box("#f2e2b4", x + w * 0.25, y + 1, w * 0.3, 1);
    });
    for (const x of [8, 18]) p.oval(OUTLINE, x, 7, 6, 6), p.box("#ff5a3a", x + 2, 9, 3, 2);
    p.poly(OUTLINE, [10, 15], [22, 15], [16, 20]);
  },
  "rock hammer"(p) {
    PICTURES.hammer(p);
    p.poly("#6a6a72", [29, 3], [32, 8], [29, 13]);
    p.box("#c0392b", 14, 22, 6, 5);
  },
  "bag of salt"({ poly, oval, box, specks }) {
    poly("#8f7a55", [9, 9], [23, 9], [30, 26], [25, 31], [7, 31], [2, 26]);
    poly("#c9b184", [9, 9], [20, 9], [25, 25], [21, 30], [7, 30], [3, 25]);
    oval("#ffffff", 8, 3, 16, 9);
    specks("#c9d8df", 9, 4, 14, 6, 7, 3);
    box("#6b4524", 9, 11, 14, 2);
    box("#ffffff", 11, 18, 9, 2);
    box("#ffffff", 11, 22, 9, 2);
  },
  "ice cooler"({ slab, box, poly }) {
    slab("#3f7fd0", 3, 12, 26, 18);
    box("#ffffff", 3, 17, 26, 3);
    for (const [x, y] of [[5, 6], [13, 3], [20, 7]]) slab("#bfe8f7", x, y, 8, 8), box("#ffffff", x + 2, y + 2, 2, 2);
    slab("#5f97e0", 2, 12, 28, 4);
    poly("#8fd3ea", [14, 22], [18, 22], [16, 28]);
  },
  earmuffs({ line, ball, poly }) {
    const arch = [[6, 18], [6, 10], [10, 4], [16, 2], [22, 4], [26, 10], [26, 18]];
    arch.slice(1).forEach(([x, y], i) => line("#6a6a72", arch[i][0] - 1, arch[i][1], x - 1, y, 3));
    for (const x of [0, 20]) ball("#c0392b", x, 13, 12, 16);
  },
  "mirror shield"(p) {
    shield(p, "#8fb4c8");
    p.poly("#ffffff", [8, 9], [12, 7], [8, 17]);
    p.line("#ffffff", 20, 10, 23, 7);
    p.line("#ffffff", 19, 22, 24, 16);
  },
  facemask({ poly, line, box, oval }) {
    line("#6b4524", 1, 8, 6, 13, 2);
    line("#6b4524", 30, 8, 25, 13, 2);
    poly("#8f8672", [4, 11], [28, 11], [26, 22], [19, 28], [13, 28], [6, 22]);
    poly("#e9e1cf", [4, 11], [26, 11], [22, 21], [17, 26], [13, 26], [6, 21]);
    for (const y of [15, 19]) box("#b5aa90", 8, y, 15, 1);
    oval("#6a6a72", 12, 18, 8, 7);
    oval("#a3a3b0", 13, 19, 5, 5);
  },
  bush: bushPicture,
  chinchompa,
  trapped(p) {
    chinchompa(p, 1);
    p.slab("#96673a", 0, 0, 32, 4);
    p.slab("#96673a", 0, 28, 32, 4);
    for (const x of [1, 8, 15, 22, 29]) p.box("#54351a", x, 4, 2, 24);
  },
  smashing(p) {
    boulder(p);
    for (const [a, b] of [[16, 0], [4, 4], [28, 5]]) p.line("#ffd23f", a, b, 16 + (a - 16) * 0.5, 9, 2);
  },
  stall: ({ slab }) => slab(WOOD, 2, 8, 28, 20),
});
const stuckArrow = ({ line, box }) => {
  line("#54351a", 16, 14, 27, 3, 2);
  line("#d9b45a", 16, 14, 27, 3);
  line("#d2402c", 25, 2, 30, 2, 2);
  line("#d2402c", 28, 1, 28, 6, 2);
  box(OUTLINE, 15, 14, 2, 2);
};
const pin = ({ slab, box }, top, color) => {
  slab("#54351a", 2, 1, 28, 30);
  box(OUTLINE, 10, 2, 12, 28);
  slab(color, 12, top, 8, 9);
  for (let y = top + 9; y < 28; y += 3) box("#d9b64c", 13, y, 6, 1);
  box("#ffffff", 13, top + 1, 2, 5);
};
const cloth = ({ box }) => {
  box("#c99f6a", 1, 1, 30, 30);
  for (let i = 1; i < 31; i += 4) {
    box("#b58754", 1, i, 30, 1);
    box("#b98d5e", i, 1, 1, 30);
  }
  for (const [x, y] of [[4, 4], [26, 4], [4, 26], [26, 26]]) box("#54351a", x, y, 2, 2);
};

const pictureCache = new Map();
function picture(name) {
  if (!pictureCache.has(name)) pictureCache.set(name, drawing(32, 32, PICTURES[name]));
  return pictureCache.get(name);
}
// Puts drawn pixels on a canvas on the page, which is cleared first
function show(canvas, source) {
  const c = canvas.getContext("2d");
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.drawImage(source, 0, 0);
}
const drawPicture = (canvas, name) => show(canvas, picture(name));

// A plank whose top edge has notches, or the hole one like it fits in
function drawPlank(canvas, shape, isHole) {
  show(canvas, drawing(32, 32, ({ box, slab }) => {
    const wide = 7;
    if (isHole) {
      slab(WOOD, 0, 0, 32, 32);
      for (const y of [7, 25]) box("#6b4524", 0, y, 32, 1);
    }
    shape.forEach((height, i) => {
      const tall = 8 + height * 6;
      const [x, y] = [2 + i * wide, isHole ? 28 - tall : 29 - tall];
      box(isHole ? "#1f4568" : "#c08a4c", x, y, wide, tall);
      if (!isHole) box("#e9c98f", x, y, wide, 2);
      else box("#122c44", x, y, wide, 2);
    });
    if (!isHole) for (const y of [23, 26]) box("#8a5c33", 4, y, 24, 1);
  }));
}

// An arrow, from 1 to 8 long
function drawArrow(canvas, length) {
  show(canvas, drawing(32, 32, ({ box, poly }) => {
    const tall = 5 + length * 2;
    const top = 26 - tall;
    box("#6b4524", 15, top, 3, tall);
    box("#c08a4c", 15, top, 1, tall);
    poly(BLADE, [12, top + 2], [16.5, top - 5], [21, top + 2]);
    for (const x of [11, 18]) box("#d2402c", x, 24, 4, 6), box("#f08a7a", x, 24, 4, 1);
  }));
}

function drawPattern(canvas, cells) {
  show(canvas, drawing(32, 32, ({ box, line }) => {
    box("#e9e1cf", 0, 0, 32, 32);
    for (let i = 0; i < 9; i++) {
      const [x, y] = [2 + (i % 3) * 10, 2 + Math.floor(i / 3) * 10];
      box("#cfc4aa", x, y, 8, 8);
      if (cells.includes(i)) line("#c0392b", x + 1, y + 1, x + 5, y + 5, 2), line("#c0392b", x + 5, y + 1, x + 1, y + 5, 2);
    }
  }));
}

const boatFromAbove = ({ poly, box, line }, x, y) => {
  poly("#54351a", [x + 16, y], [x + 25, y + 11], [x + 23, y + 30], [x + 9, y + 30], [x + 7, y + 11]);
  poly("#96673a", [x + 16, y + 3], [x + 23, y + 12], [x + 21, y + 28], [x + 11, y + 28], [x + 9, y + 12]);
  for (const dy of [15, 20, 25]) box("#6b4524", x + 10, y + dy, 12, 1);
  poly("#ffffff", [x + 3, y + 15], [x + 16, y + 9], [x + 29, y + 15], [x + 16, y + 18]);
  line("#c9c2b0", x + 4, y + 16, x + 28, y + 16);
};
// The sea ahead, with the nearest row at the bottom and your boat below it
function drawSea(canvas, { sea, lanes, lane }, crashed) {
  const c = canvas.getContext("2d");
  const { width, height } = canvas;
  const tools = pen(c);
  const { box, specks } = tools;
  box("#3b78b5", 0, 0, width, height);
  specks("#5f9bd0", 0, 0, width, height, 60, 4 + (sea.findIndex((r) => r.length) + 1), 5);
  for (let x = 1; x < lanes; x++) for (let y = 4; y < height; y += 12) box("#6aa5d8", x * 32, y, 1, 5);
  [...sea].reverse().forEach((rocks, row) => {
    for (const x of rocks) {
      box("#cfe6f7", x * 32 + 1, row * 32 + 25, 30, 3);
      c.drawImage(picture("rock"), x * 32, row * 32);
    }
  });
  const y = sea.length * 32;
  box("#cfe6f7", lane * 32 + 5, y + 28, 22, 2);
  boatFromAbove(tools, lane * 32, y);
  if (crashed) {
    c.fillStyle = "#ff303050";
    c.fillRect(0, 0, width, height);
  }
}
