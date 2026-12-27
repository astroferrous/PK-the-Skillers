"use strict";
// The bosses: how the King Black Dragon, TzTok-Jad, Zulrah and the Hunllef look, attack, get hit and die.

const BOSS_NAMES = { kbd: "King Black Dragon", jad: "TzTok-Jad", zulrah: "Zulrah", hunllef: "Crystalline Hunllef" };
// left and floor are where his three tiles start and end, and over is room for his wings to beat.
const KBD = { width: 200, height: 150, left: 58, floor: 140, over: 20 };
const KBD_LANDS = 1.1; // Seconds he takes to come down
const BREATH_COLORS = {
  crystal: ["#1f9c90", "#b8fff4", "#ffffff"],
  fire: ["#ff5a1a", "#ffd23f", "#fff3c0"],
  ice: ["#5fb8ff", "#c4ecff", "#ffffff"],
  shock: ["#a35bff", "#e3c2ff", "#ffffff"],
  tail: ["#a0522a", "#ffb05a", "#fff0c8"],
  venom: ["#3f9a1e", "#a6e83a", "#e8ffb0"],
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

// Where the end of Jad's nose is with his head down and up
const JAD_MOUTH = [[22, 76], [20, 48]];

// Jad faces left too. rear lifts his front half off the ground, from 0 to 1,
// and roar does his head, with his mouth open and glow in it.
function drawJad({ box, line, poly }, { sway = 0, rear = 0, roar = 0, glow = null }) {
  const [deep, dark, hide, mid, light] = ["#2e0812", "#4e0d1b", "#701424", "#8c1c2a", "#b03036"];
  const [spike, spikeLight, tooth] = ["#33202f", "#6b4a5c", "#efe6d0"];
  const floor = KBD.floor;
  // His front half turns about his hips.
  const turn = rear * 0.36;
  const lift = ([x, y]) => {
    const [dx, dy] = [x - 142, y - 112];
    return [142 + dx * Math.cos(turn) - dy * Math.sin(turn), 112 + dx * Math.sin(turn) + dy * Math.cos(turn) + sway * 0.5];
  };
  const body = (color, ...points) => poly(color, ...points.map(lift));
  const horn = (base, tip, wide = 7) => {
    const [[x, y], [a, b]] = [lift(base), lift(tip)];
    const long = Math.hypot(a - x, b - y);
    const [nx, ny] = [(-(b - y) / long) * wide, ((a - x) / long) * wide];
    poly(spike, [x + nx, y + ny], [a, b], [x - nx, y - ny]);
    poly(spikeLight, [x + nx * 0.7, y + ny * 0.7], [a, b], [x, y]);
  };
  const claws = (x, y, wide, count) => {
    for (let i = 0; i < count; i++) {
      const at = x + (i * wide) / (count - 1);
      poly(spike, [at - 5, y - 9], [at + 4, y - 9], [at - 4, y + 2]);
      line(spikeLight, at - 3, y - 7, at - 4, y - 1, 1);
    }
  };
  // Hind legs, which stay on the ground
  const hind = (dx, dy, main, edge) => {
    poly(edge, [128 + dx, 88], [160 + dx, 84], [172 + dx, 108], [166 + dx, 122], [174 + dx, floor - 2 + dy], [134 + dx, floor - 2 + dy], [140 + dx, 122]);
    poly(main, [131 + dx, 90], [156 + dx, 88], [165 + dx, 108], [156 + dx, 121], [164 + dx, floor - 5 + dy], [138 + dx, floor - 5 + dy], [143 + dx, 121]);
    claws(138 + dx, floor + dy, 28, 4);
  };
  hind(-16, -9, dark, deep);
  // Front legs like tree trunks, wider at the wrist. swing is how far one is raised.
  const front = (dx, dy, main, edge, shine) => {
    const [sx, sy] = lift([88 + dx, 62]);
    const swing = rear * 0.75;
    const at = ([x, y]) => {
      const [a, b] = [x - 88, y - 62];
      return [sx + a * Math.cos(swing) - b * Math.sin(swing) * 0.8, sy + dy + a * Math.sin(swing) * 0.5 + b * (1 - rear * 0.3)];
    };
    const leg = (color, ...points) => poly(color, ...points.map(at));
    const end = floor;
    leg(edge, [68, 54], [104, 50], [114, 74], [108, 98], [120, 104], [122, end - 2], [74, end - 2], [70, 106], [80, 98], [72, 78]);
    leg(main, [72, 57], [100, 54], [109, 75], [102, 99], [115, 107], [117, end - 5], [79, end - 5], [75, 108], [85, 99], [77, 78]);
    leg(shine, [76, 58], [90, 56], [88, 78], [91, 98], [84, 98], [79, 78]);
    leg(shine, [78, 109], [92, 107], [94, end - 8], [83, end - 8]);
    leg(edge, [74, 104], [118, 102], [116, 107], [76, 110]);
    const [px, py] = at([112, 103]);
    poly(spike, [px - 9, py + 2], [px + 7, py + 3], [px + 6, py - 16]);
    poly(spikeLight, [px - 5, py + 1], [px + 1, py + 2], [px + 6, py - 16]);
    const [cx, cy] = at([80, end]);
    claws(cx, cy, 33, 4);
  };
  front(-42, -8, dark, deep, hide);
  // A humped back
  body(deep, [44, 62], [54, 40], [78, 24], [108, 20], [136, 32], [158, 54], [172, 84], [170, 108], [146, 116], [104, 108], [66, 98]);
  body(dark, [47, 62], [57, 43], [80, 27], [108, 23], [134, 35], [155, 56], [168, 85], [166, 104], [144, 112], [104, 104], [68, 95]);
  body(hide, [50, 60], [60, 44], [82, 30], [107, 26], [130, 38], [150, 58], [160, 82], [140, 92], [104, 88], [70, 84]);
  body(mid, [62, 46], [83, 32], [106, 29], [124, 38], [112, 50], [84, 54], [66, 62]);
  body(light, [84, 34], [104, 31], [114, 37], [96, 42]);
  for (const [a, b, c, d] of [[92, 58, 118, 62], [118, 62, 132, 80], [132, 80, 156, 84], [84, 78, 112, 88], [118, 62, 136, 46]]) line(dark, ...lift([a, b]), ...lift([c, d]), 1);
  for (const [base, tip] of [[[66, 38], [60, 18]], [[86, 28], [84, 4]], [[108, 25], [114, 0]], [[130, 34], [142, 12]], [[148, 50], [165, 33]], [[162, 72], [181, 62]]]) horn(base, tip);
  hind(4, 0, hide, deep);
  front(14, 0, hide, deep, mid);
  body(mid, [84, 48], [104, 42], [116, 52], [112, 66], [92, 70], [82, 60]);
  horn([112, 52], [124, 34], 6);
  // His head, with a horn on the nose. It tips back as he roars.
  const [neckX, neckY] = lift([64, 62]);
  const back = roar * 0.5;
  const head = ([x, y]) => {
    const [a, b] = [x - 64, y - 62];
    return [neckX + a * Math.cos(back) - b * Math.sin(back), neckY + a * Math.sin(back) + b * Math.cos(back) - roar * 6 + sway];
  };
  const face = (color, ...points) => poly(color, ...points.map(head));
  const jaw = roar * 14 + (glow ? 0 : 1);
  face(deep, [20, 77], [58, 80], [72, 78], [70, 94 + jaw * 0.6], [44, 98 + jaw], [24, 90 + jaw]);
  face(hide, [24, 84 + jaw], [58, 84 + jaw * 0.5], [68, 82], [67, 91 + jaw * 0.6], [44, 95 + jaw], [27, 88 + jaw]);
  face("#1c0407", [21, 74], [60, 74], [60, 82 + jaw * 0.5], [25, 84 + jaw]);
  if (glow) {
    face(glow[0], [24, 75], [56, 76], [54, 82 + jaw * 0.4], [27, 82 + jaw]);
    face(glow[1], [28, 77], [48, 78], [46, 81 + jaw * 0.3], [30, 80 + jaw * 0.8]);
  }
  for (const x of [25, 33, 41, 49]) face(tooth, [x, 85 + jaw * (1 - (x - 25) / 60)], [x + 5, 85 + jaw * (1 - (x - 25) / 60)], [x + 2, 78 + jaw * (1 - (x - 25) / 60)]);
  face(deep, [16, 62], [28, 50], [48, 40], [70, 40], [80, 56], [74, 78], [56, 77], [18, 77]);
  face(hide, [19, 63], [30, 53], [49, 43], [68, 43], [76, 57], [71, 74], [56, 73], [21, 73]);
  face(mid, [21, 63], [31, 54], [49, 45], [62, 46], [54, 58], [34, 64], [22, 69]);
  face(light, [33, 54], [48, 46], [57, 47], [46, 53]);
  for (const x of [20, 29, 38, 47]) face(tooth, [x, 74], [x + 6, 74], [x + 2, 82]);
  face(spike, [22, 62], [34, 54], [22, 34]);
  face(spikeLight, [23, 60], [28, 57], [22, 34]);
  face(deep, [40, 54], [58, 52], [56, 62], [44, 61]);
  face("#ff8a1a", [42, 57], [56, 54], [53, 60], [45, 60]);
  const [ex, ey] = head([48, 58]);
  box("#ffe04a", ex - 1, ey - 2, 4, 3);
  const [nx, ny] = head([20, 67]);
  box(deep, nx, ny, 3, 2);
}

// Zulrah, rearing up out of a pool. It faces left. Its colour is its form.
const ZULRAH_COLORS = {
  green: { main: "#56751f", dark: "#26380f", light: "#8bab30", belly: "#dfe2cb", bellyDark: "#a7ad8e", frill: "#c4dc22", rib: "#6f8a14", crest: "#b8281c", glow: ["#5fae1e", "#c8f03a", "#f4ffc8"] },
  red: { main: "#a63418", dark: "#54150c", light: "#dc6a2c", belly: "#f2d9b0", bellyDark: "#c49a68", frill: "#ff9a2a", rib: "#b8481a", crest: "#ffd23f", glow: ["#ff6a1a", "#ffd23f", "#fff3c0"] },
  blue: { main: "#2b6fa3", dark: "#133654", light: "#58b0dc", belly: "#d5e4ec", bellyDark: "#95b2c4", frill: "#5fdcea", rib: "#2688a8", crest: "#8a4ae0", glow: ["#2f7ae8", "#7fd8ff", "#ffffff"] },
};
const ZULRAH_MOUTH = [70, 53];
const ZULRAH_DIVES = 0.9; // Seconds it takes to go down, or to come up
function drawZulrah({ box, oval, line, poly }, { form = "green", sway = 0, open = 0, lash = 0 }) {
  const { main, dark, light, belly, bellyDark, frill, rib, crest, glow } = ZULRAH_COLORS[form];
  const dot = (color, x, y, r) => oval(color, x - r, y - r, 2 * r, 2 * r);
  // Points spread evenly along a curve through some others
  const along = (points, count) =>
    Array.from({ length: count }, (_, i) => {
      const at = (i / (count - 1)) * (points.length - 1);
      const n = Math.min(points.length - 2, Math.floor(at));
      const t = at - n;
      const [p, q, r, s] = [points[Math.max(0, n - 1)], points[n], points[n + 1], points[Math.min(points.length - 1, n + 2)]];
      return [0, 1].map((k) => 0.5 * (2 * q[k] + (r[k] - p[k]) * t + (2 * p[k] - 5 * q[k] + 4 * r[k] - s[k]) * t * t + (3 * q[k] - p[k] - 3 * r[k] + s[k]) * t ** 3));
    });
  // The tail, up out of the water behind it and hooked over. It winds back before it lashes out.
  const back = lash * 16;
  const tail = along([[141, 142], [152, 122], [163 + back / 2, 98 - back / 2], [160 + back, 70 - back], [145 + back, 57 - back], [131 + back, 64 - back]], 34);
  const thick = (i) => 9.5 - i * 0.24;
  tail.forEach(([x, y], i) => dot(dark, x, y, thick(i)));
  tail.forEach(([x, y], i) => dot(i % 6 < 3 ? main : shade(main, 0.72), x - 1, y - 1, thick(i) - 1.6));
  tail.forEach(([x, y], i) => i % 6 < 2 && i < 30 && dot(light, x - 2.5, y - 2, 1.6));

  // The body: a thick column, pale in front, with a green back
  const lean = sway * 1.5;
  const spine = along([[104, 142], [102, 124], [108, 104], [115 + lean / 3, 84], [112 + lean, 66], [98 + lean, 54]], 40);
  const wide = (i) => 16 - i * 0.16;
  // A fan of webbing on each side of the neck, the far one first
  const fan = (x, y, way, tone) => {
    const tips = [[-6, -46], [20, -40], [38, -22], [40, 2], [27, 18]].map(([a, b]) => [x + way * a, y + b + sway]);
    poly(shade(rib, tone), [x - way * 4, y], ...tips, [x, y + 12]);
    tips.slice(1).forEach((tip, i) => {
      const last = tips[i];
      const dip = [(last[0] + tip[0]) / 2 + (x - (last[0] + tip[0]) / 2) * 0.22, (last[1] + tip[1]) / 2 + (y - (last[1] + tip[1]) / 2) * 0.22];
      poly(shade(frill, tone), [x, y + 4], [last[0], last[1] + 2], dip, [tip[0], tip[1]]);
    });
    for (const tip of tips) line(shade(dark, tone), x, y + 4, ...tip, 2);
  };
  const [nx, ny] = spine[31];
  fan(nx + 4, ny - 2, 1, 0.8);
  spine.forEach(([x, y], i) => dot(dark, x, y, wide(i)));
  spine.forEach(([x, y], i) => dot(i % 5 < 3 ? main : shade(main, 0.75), x + 1, y - 1, wide(i) - 1.5));
  spine.forEach(([x, y], i) => i % 5 < 2 && box(light, x + wide(i) * 0.45, y - 3, 3, 3));
  spine.slice(0, 34).forEach(([x, y], i) => dot(bellyDark, x - 5, y, wide(i) - 6));
  spine.slice(0, 34).forEach(([x, y], i) => i % 5 < 4 && dot(belly, x - 6, y - 1, wide(i) - 7.5));
  fan(nx - 2, ny + 1, -1, 1);

  // The head: a long skull, a jaw that drops, and red spines swept back
  const [hx, hy] = [spine.at(-1)[0] - 98, spine.at(-1)[1] - 54];
  const head = (points) => points.map(([x, y]) => [x + hx, y + hy]);
  for (const [a, b] of [[[104, 44], [120, 22]], [[99, 42], [108, 17]], [[94, 41], [97, 20]]]) {
    poly(shade(crest, 0.65), ...head([[a[0] - 5, a[1] + 3], [b[0] + 1, b[1]], [a[0] + 6, a[1] + 4]]));
    poly(crest, ...head([[a[0] - 4, a[1] + 2], b, [a[0] + 2, a[1] + 3]]));
  }
  const drop = open * 9;
  poly(dark, ...head([[106, 58], [92, 60 + drop * 0.6], [76, 57 + drop], [73, 59 + drop], [79, 64 + drop], [98, 68], [108, 66]]));
  poly(bellyDark, ...head([[104, 62], [80, 62 + drop], [98, 66]]));
  if (open > 0.3) {
    poly(glow[0], ...head([[100, 57], [78, 55], [76, 57 + drop], [94, 61 + drop * 0.4]]));
    dot(glow[1], 82 + hx, 56 + drop / 2 + hy, 3.5 * open);
    dot(glow[2], 82 + hx, 56 + drop / 2 + hy, 1.8 * open);
  }
  poly(dark, ...head([[112, 50], [106, 41], [94, 39], [82, 45], [70, 50], [69, 56], [78, 58], [96, 59], [111, 62]]));
  poly(main, ...head([[109, 50], [104, 43], [94, 41], [83, 47], [72, 51], [72, 55], [80, 56], [97, 57], [108, 58]]));
  poly(light, ...head([[103, 44], [94, 42], [83, 48], [73, 51.5], [84, 51], [96, 47]]));
  for (const x of [73, 78, 84]) poly("#fff8e0", ...head([[x, 56], [x + 3, 56], [x + 1.5, 61]]));
  poly("#14100c", ...head([[89, 48], [98, 45], [97, 51], [90, 51]]));
  box("#ffe14d", 92 + hx, 47 + hy, 4, 3);
  box("#14100c", 93 + hx, 47 + hy, 1, 3);
  box(dark, 74 + hx, 51 + hy, 2, 2);
}

// The pool it comes out of, which stays while it is under. up: how far out it is.
function drawSwamp(c, unit, seconds, up) {
  const { oval, box } = pen(c);
  const pool = (color, w, h, dy = 0) => oval(color, -w * unit, (-6 + dy - h) * unit, 2 * w * unit, 2 * h * unit);
  pool("#1c2413", 62, 22), pool("#2f4420", 59, 20), pool("#456030", 54, 16, -1);
  for (let i = 0; i < 3; i++) {
    const out = (seconds * 0.45 + i / 3) % 1;
    const see = c.globalAlpha;
    c.globalAlpha = see * (1 - out) * 0.8;
    for (let k = 0; k < 40; k++) {
      const turn = (k / 40) * 2 * Math.PI;
      box("#a9c96a", Math.cos(turn) * (20 + out * 34) * unit, (-7 + Math.sin(turn) * (6 + out * 10)) * unit, 3 * unit, 1.5 * unit);
    }
    c.globalAlpha = see;
  }
  if (up <= 0) for (let i = 0; i < 7; i++) {
    const age = (seconds * 1.3 + i * 0.37) % 1;
    const r = (2 + (i % 3)) * (1 - age * 0.4);
    oval(age > 0.85 ? "#e8ffb0" : "#8fb84a", (Math.sin(i * 2.4) * 36 - r) * unit, (-8 + Math.cos(i * 1.7) * 9 - age * 7 - r) * unit, 2 * r * unit, 2 * r * unit);
  }
}

// Venom lying on three by three tiles from x, y. left: ticks before it is gone.
function drawVenom(c, x, y, size, unit, seconds, left) {
  const { oval } = pen(c);
  const see = c.globalAlpha;
  const fade = Math.min(1, left / 2);
  const edge = Math.max(1, Math.round(size / 48));
  c.globalAlpha = see * fade * 0.45;
  c.fillStyle = "#4f9a1c";
  c.fillRect(x, y, size, size);
  c.globalAlpha = see * fade * 0.9;
  c.fillStyle = "#b6f04a";
  for (const [a, b, w, h] of [[0, 0, size, edge], [0, size - edge, size, edge], [0, 0, edge, size], [size - edge, 0, edge, size]]) c.fillRect(x + a, y + b, w, h);
  for (let i = 0; i < 13; i++) {
    const swell = 0.5 + 0.5 * Math.sin(seconds * 2.4 + i * 1.9);
    const r = (7 + swell * 6) * unit;
    const [px, py] = [x + size * (0.5 + 0.36 * Math.sin(i * 2.4)), y + size * (0.5 + 0.34 * Math.cos(i * 1.7)) - swell * 5 * unit];
    c.globalAlpha = see * fade * 0.42;
    oval(i % 2 ? "#7fd02a" : "#3f8a1e", px - r, py - r * 0.8, 2 * r, 1.6 * r);
    c.globalAlpha = see * fade * 0.6;
    oval("#dcff9a", px - r * 0.5, py - r * 0.5, r * 0.5, r * 0.35);
  }
  c.globalAlpha = see;
}

// Its tail coming down on the marked tiles, whose middle is at tx, ty. age is in seconds.
function drawTailSlam(c, { x, y, unit, flip, form }, tx, ty, age) {
  if (age < 0 || age > 1.1) return;
  const { main, dark, light } = ZULRAH_COLORS[form] ?? ZULRAH_COLORS.red;
  const { oval } = pen(c);
  const see = c.globalAlpha;
  c.globalAlpha = see * Math.min(1, (1.1 - age) / 0.35);
  const [ax, ay] = [x + (48 + (flip ? -30 : 30)) * unit, y + 84 * unit];
  const down = Math.min(1, age / 0.14) ** 2;
  const spots = Array.from({ length: 30 }, (_, i) => {
    const t = i / 29;
    return [ax + (tx - ax) * t, ay + (ty - ay) * t - Math.sin(Math.PI * Math.min(1, t * (0.5 + down * 0.5) + (1 - down) * 0.1)) * (30 + (1 - down) * 70) * unit, (11 - t * 7) * unit];
  });
  const dot = (color, px, py, r) => oval(color, px - r, py - r, 2 * r, 2 * r);
  for (const [px, py, r] of spots) dot(dark, px, py, r + unit);
  spots.forEach(([px, py, r], i) => dot(i % 6 < 3 ? main : shade(main, 0.72), px, py, r));
  spots.forEach(([px, py, r], i) => i % 6 < 2 && dot(light, px - r * 0.3, py - r * 0.4, r * 0.3));
  c.globalAlpha = see;
}

const kbdFrames = new Map();
function kbdFrame(pose, draw = drawKbd) {
  const key = draw.name + JSON.stringify(pose);
  if (!kbdFrames.has(key)) {
    if (kbdFrames.size > 300) kbdFrames.clear();
    const canvas = newCanvas(KBD.width, KBD.height + KBD.over);
    draw(pen(canvas.getContext("2d"), 0, KBD.over), pose);
    outline(canvas);
    kbdFrames.set(key, canvas);
  }
  return kbdFrames.get(key);
}

// Draws him on his tiles. x and y are where they start on the canvas, and unit
// how big one of a picture's pixels is there. age and ending are in seconds.
function drawBoss(c, { kind, x, y, unit, seconds, age, flip, breathing, attack, leaving, ending, form, up: risen = 1, lash = 0 }) {
  if (kind === "zulrah") {
    const { left } = attack ?? {};
    const open = left === undefined ? (breathing === "venom" ? 1 : 0) : Math.round(Math.max(0, Math.min(1, left > 0.3 ? (1.6 - left) / 0.5 : (left + 0.3) / 0.4)) * 4) / 4;
    const out = leaving ? Math.max(0, 1 - Math.max(0, ending - (leaving === "slain" ? 0.8 : 0)) / 1.2) : risen;
    c.save();
    c.translate(x + 48 * unit, y + 96 * unit);
    c.globalAlpha *= leaving ? Math.max(0, Math.min(1, (2.8 - ending) / 0.7)) : 1;
    drawSwamp(c, unit, seconds, out);
    if (out > 0) {
      c.beginPath(); // Whatever is below the water is hidden.
      c.rect(-120 * unit, -190 * unit, 240 * unit, 186 * unit);
      c.clip();
      const wobble = leaving === "slain" ? Math.sin(ending * 30) * 2 * unit : 0;
      c.scale(flip ? -1 : 1, 1);
      const frame = kbdFrame({ form, sway: Math.round(Math.sin(seconds * 2.4) * 2), open, lash: Math.round(lash * 4) / 4 }, drawZulrah);
      c.drawImage(frame, (-48 - KBD.left) * unit + wobble, (-KBD.floor - KBD.over - 2 + (1 - out) * 142) * unit, KBD.width * unit, (KBD.height + KBD.over) * unit);
    }
    c.restore();
    return;
  }
  const landing = Math.min(1, age / KBD_LANDS);
  const gone = leaving === "gone" ? Math.min(1, ending / 2.4) : 0;
  const aloft = landing < 1 || gone > 0;
  const beat = Math.sin(seconds * (aloft ? 14 : 2.2));
  const crystal = kind === "hunllef";
  const casting = crystal && attack ? Math.round(Math.max(0, Math.min(1, attack.left > 0 ? (1.8 - attack.left) / 0.5 : (attack.left + 0.4) / 0.4)) * 5) / 5 : 0;
  const pose = kind === "jad" ? jadPose(beat, attack) : crystal ? { form, sway: Math.round(Math.sin(seconds * 2.2) * 2), roar: casting, tail: Math.round(Math.sin(seconds * 1.7) * 2) } : { sway: Math.round(beat * (aloft ? 1 : 2)), flap: Math.round(beat * (aloft ? 7 : 1)), glow: breathing ? BREATH_COLORS[breathing] : null, aloft };
  const up = crystal ? 0 : (1 - landing) ** 2 * 260 + gone ** 2 * 420; // The Hunllef takes shape where it is.
  const fall = leaving === "slain" ? Math.min(1, ending / 0.9) : 0;
  c.save();
  c.globalAlpha *= Math.min(1, leaving === "slain" ? Math.max(0, (3 - ending) / 1.2) : crystal ? landing * (1 - gone) : 1 - gone * 0.6);
  c.translate(x + 48 * unit, y + 96 * unit);
  c.fillStyle = "#0005";
  const wide = 46 * (1 - Math.min(0.6, up / 500));
  for (let row = -9; row < 9; row++) {
    const half = Math.round(Math.sqrt(1 - (row / 9) ** 2) * wide);
    c.fillRect(-half * unit, (row - 6) * unit, 2 * half * unit, unit);
  }
  c.scale(flip ? -1 : 1, 1 - fall * 0.62); // He sinks down as he dies.
  const frame = kbdFrame(pose, { jad: drawJad, hunllef: drawHunllef }[kind] ?? drawKbd);
  c.drawImage(frame, (-48 - KBD.left) * unit, (-KBD.floor - KBD.over - 2 - Math.round(up)) * unit, KBD.width * unit, (KBD.height + KBD.over) * unit);
  c.restore();
}

// How Jad stands. attack: what it is, and seconds until it lands, less than 0 after.
// The Crystalline Hunllef, crouched and facing left. Its crystals glow in the colour of its form.
const HUNLLEF_COLORS = {
  ranged: { glow: ["#1fbf62", "#7dffa0", "#e6ffe0"], lit: "#3df08a", dim: "#1c9c5c" },
  magic: { glow: ["#5a48e0", "#a49cff", "#f0ecff"], lit: "#8f86ff", dim: "#5546c0" },
};
const HUNLLEF_MOUTH = [30, 84];
const BOSS_MOUTHS = { zulrah: ZULRAH_MOUTH, hunllef: HUNLLEF_MOUTH };
const shotColors = (kind, form) => (kind === "zulrah" ? ZULRAH_COLORS[form].glow : kind === "hunllef" ? HUNLLEF_COLORS[form].glow : undefined);
function drawHunllef({ box, line, poly }, { form = "magic", sway = 0, roar = 0, tail = 0 }) {
  const [deep, dark, hide, mid, light, pale] = ["#0f3f42", "#1f6466", "#378c8a", "#55aaa4", "#86d0c6", "#d2fbf2"];
  const { lit, dim, glow } = HUNLLEF_COLORS[form];
  const floor = KBD.floor;
  const down = sway * 0.5;
  const body = (color, ...points) => poly(color, ...points.map(([x, y]) => [x, y + down]));
  // A crystal, light on one side: its base from a to b, and its tip
  const shard = ([ax, ay], [bx, by], [tx, ty], one = mid, two = pale) => {
    const middle = [(ax + bx) / 2, (ay + by) / 2 + down];
    poly(deep, [ax - 1, ay + down + 1], [tx, ty + down - 2], [bx + 1, by + down + 1]);
    poly(two, [ax, ay + down], [tx, ty + down], middle);
    poly(one, middle, [tx, ty + down], [bx, by + down]);
  };
  const claws = (x, y, count, main) => {
    for (let i = 0; i < count; i++) {
      const at = x + i * 8;
      poly(deep, [at + 7, y - 9], [at + 11, y - 2], [at - 10, y + 2 - i]);
      poly(main, [at + 7, y - 7], [at + 9, y - 3], [at - 7, y + 1 - i]);
    }
  };
  // The tail, over its back and down to a barb
  const [tx, ty] = [tail * 3, -Math.abs(tail)];
  for (const [color, wide] of [[deep, 11], [hide, 7], [mid, 3]]) {
    const path = [[154, 52], [167, 45 + ty], [178 + tx * 0.5, 54 + ty], [182 + tx, 76]];
    path.slice(1).forEach((to, i) => line(color, path[i][0], path[i][1] + down, to[0], to[1] + down, wide));
  }
  poly(deep, [174 + tx, 70 + down], [189 + tx, 74 + down], [188 + tx * 1.4, 94 + down], [180 + tx * 1.8, 112 + down], [172 + tx, 90 + down]);
  poly(lit, [177 + tx, 74 + down], [182 + tx, 76 + down], [180 + tx * 1.8, 107 + down], [175 + tx, 89 + down]);
  poly(mid, [182 + tx, 76 + down], [187 + tx, 78 + down], [185 + tx * 1.4, 93 + down], [180 + tx * 1.8, 107 + down]);
  // The legs on the far side
  poly(deep, [142, 80], [170, 84], [176, 104], [165, 118], [170, floor - 9], [146, floor - 7], [152, 118], [144, 102]);
  poly(dark, [146, 82], [167, 87], [172, 103], [161, 118], [165, floor - 11], [150, floor - 10], [156, 118], [149, 102]);
  claws(142, floor - 7, 3, mid);
  poly(deep, [66, 80], [94, 84], [92, 108], [84, floor - 10], [58, floor - 9], [70, 112]);
  poly(dark, [70, 82], [90, 87], [88, 107], [80, floor - 12], [63, floor - 12], [74, 112]);
  claws(48, floor - 9, 3, mid);
  // The body: heavy shoulders, narrow at the waist
  body(deep, [54, 72], [60, 48], [78, 28], [104, 20], [130, 28], [152, 40], [170, 58], [172, 84], [150, 90], [128, 82], [112, 100], [86, 106], [64, 94]);
  body(dark, [57, 72], [63, 50], [80, 31], [104, 23], [129, 31], [150, 43], [167, 60], [169, 81], [150, 86], [127, 78], [110, 96], [87, 102], [67, 92]);
  body(hide, [60, 70], [66, 51], [82, 34], [104, 26], [128, 34], [148, 46], [158, 62], [138, 70], [120, 68], [106, 84], [84, 88], [66, 82]);
  body(mid, [66, 54], [82, 36], [104, 28], [116, 34], [104, 50], [84, 60], [68, 68]);
  body(lit, [70, 50], [84, 34], [106, 27], [94, 42], [80, 54]);
  body(light, [106, 28], [122, 33], [116, 46], [104, 50], [96, 44]);
  body(dim, [84, 62], [106, 52], [112, 66], [100, 82], [86, 78]);
  body(lit, [86, 64], [104, 55], [102, 68], [92, 74]);
  for (const [a, b, d, e] of [[118, 44, 124, 72], [128, 42, 136, 70], [139, 48, 147, 68]]) line(dark, a, b + down, d, e + down, 2);
  for (const [a, b, d, e] of [[116, 38, 128, 42], [127, 42, 138, 48]]) line(light, a, b + down, d, e + down, 1);
  // Crystals over its hips, like folded wings
  shard([150, 58], [162, 66], [184, 12], mid, light);
  shard([138, 62], [154, 70], [164, 4], dim, lit);
  shard([130, 56], [142, 64], [143, 18], mid, light);
  // The legs on the near side
  poly(deep, [130, 58 + down], [160, 58 + down], [168, 84], [154, 102], [164, 118], [162, floor], [130, floor], [142, 118], [132, 98]);
  poly(hide, [134, 61 + down], [157, 61 + down], [163, 84], [149, 102], [159, 119], [157, floor - 3], [136, floor - 3], [147, 118], [137, 97]);
  poly(mid, [136, 62 + down], [148, 62 + down], [150, 82], [143, 98], [137, 92]);
  poly(lit, [140, 64 + down], [147, 64 + down], [146, 86], [141, 92]);
  poly(light, [149, 104], [156, 118], [153, floor - 8], [147, floor - 6], [150, 118]);
  claws(126, floor, 4, pale);
  poly(deep, [80, 66 + down], [110, 70 + down], [116, 96], [108, 118], [110, floor], [76, floor], [90, 116], [84, 96]);
  poly(hide, [84, 69 + down], [107, 73 + down], [112, 96], [103, 118], [105, floor - 3], [82, floor - 3], [95, 116], [88, 95]);
  poly(mid, [86, 70 + down], [98, 72 + down], [100, 94], [97, 114], [90, 95]);
  poly(light, [97, 118], [103, 119], [101, floor - 7], [93, floor - 6]);
  shard([104, 84], [112, 96], [128, 92], dim, lit); // At the elbow
  claws(68, floor, 4, pale);
  // The head, low in front, which comes up to cast
  const turn = roar * 0.3;
  const head = ([x, y]) => {
    const [a, b] = [x - 72, y - 68];
    return [72 + a * Math.cos(turn) - b * Math.sin(turn), 68 + a * Math.sin(turn) + b * Math.cos(turn) - roar * 5 + sway];
  };
  const face = (color, ...points) => poly(color, ...points.map(head));
  // A great blade of a horn
  face(deep, [48, 62], [38, 36], [22, 39], [4, 42], [17, 22], [19, -2], [32, 16], [46, 32], [66, 54]);
  face(light, [50, 58], [40, 34], [24, 36], [9, 39], [20, 22], [21, 4], [31, 18], [44, 33], [62, 54]);
  face(mid, [54, 57], [42, 34], [31, 27], [21, 4], [31, 18], [44, 33], [62, 54]);
  face(pale, [9, 39], [20, 22], [21, 5], [24, 24], [22, 34]);
  const jaw = 3 + roar * 13;
  face(deep, [32, 84], [62, 82], [72, 88], [60, 98 + jaw * 0.6], [44, 100 + jaw], [36, 95 + jaw]);
  face(hide, [38, 88 + jaw * 0.6], [62, 86], [68, 88], [59, 95 + jaw * 0.6], [45, 97 + jaw], [40, 94 + jaw]);
  face(pale, [40, 94 + jaw], [46, 92 + jaw * 0.8], [38, 86 + jaw * 0.7]);
  face("#2a1252", [30, 80], [62, 80], [62, 88 + jaw * 0.2], [40, 89 + jaw * 0.6]);
  if (roar > 0.2) {
    face(glow[0], [32, 81], [58, 81], [56, 87 + jaw * 0.3], [40, 87 + jaw * 0.6]);
    face(glow[1], [36, 82], [52, 82], [48, 86 + jaw * 0.3], [41, 85 + jaw * 0.5]);
  }
  face(deep, [18, 80], [26, 66], [44, 54], [64, 50], [84, 58], [84, 76], [70, 86], [52, 83], [36, 84], [26, 94]);
  face(hide, [21, 79], [29, 67], [45, 57], [64, 53], [80, 60], [80, 75], [69, 83], [52, 80], [35, 81], [26, 89]);
  face(mid, [21, 79], [29, 67], [45, 57], [64, 53], [58, 66], [40, 74], [30, 80]);
  face(light, [30, 67], [46, 57], [62, 54], [50, 63], [36, 70]);
  face(pale, [21, 79], [31, 75], [35, 81], [26, 90]); // Its beak
  face(lit, [62, 66], [80, 62], [79, 74], [68, 80]);
  for (const x of [41, 49, 57]) face(pale, [x, 80], [x + 5, 80], [x + 2, 87]);
  face(deep, [38, 71], [54, 64], [54, 71], [42, 75]);
  face(glow[1], [42, 71], [52, 67], [51, 71], [44, 74]);
  const [ex, ey] = head([47, 71]);
  box(glow[2], ex - 1, ey - 1, 3, 2);
  const ear = [[66, 60], [78, 62], [82, 24]].map(head);
  poly(deep, [ear[0][0] - 2, ear[0][1]], [ear[2][0], ear[2][1] - 3], [ear[1][0] + 2, ear[1][1]]);
  poly(pale, ear[0], ear[2], [(ear[0][0] + ear[1][0]) / 2, ear[0][1] + 1]);
  poly(mid, [(ear[0][0] + ear[1][0]) / 2, ear[0][1] + 1], ear[2], ear[1]);
}

// Crystals bursting out of the ground, on the tiles from x, y. age is in seconds.
function drawSpikes(c, x, y, size, unit, age) {
  if (age > 1.2) return;
  const { poly, box } = pen(c);
  const see = c.globalAlpha;
  const up = Math.min(1, age / 0.12) * (age > 0.75 ? Math.max(0, 1 - (age - 0.75) / 0.4) : 1);
  const random = numbers(11);
  const spots = Array.from({ length: 14 }, (_, i) => [(((i * 9) % 14) + 0.5 + random(9) / 10) / 15, (i + 1) / 15, 0.6 + random(5) / 10]);
  for (const [a, b, tall] of spots) {
    const [px, py, h, w] = [x + a * size, y + b * size + 4 * unit, 34 * tall * up * unit, 5 * unit];
    poly("#0f3f42", [px - w - unit, py + unit], [px + unit, py - h - 3 * unit], [px + w + unit, py + unit]);
    poly("#c6fbf2", [px - w, py], [px + unit, py - h], [px, py]);
    poly("#4fb3a8", [px, py], [px + unit, py - h], [px + w, py]);
  }
  c.globalAlpha = see * Math.max(0, 1 - age / 0.6);
  for (let i = 0; i < 18; i++) box(i % 2 ? "#e8fffb" : "#6fd6ca", x + size / 2 + Math.cos(i * 2.4) * age * (50 + (i % 4) * 22) * unit, y + size / 2 + (Math.sin(i * 2.4) * age * 60 - Math.sin(Math.min(1, age / 0.6) * Math.PI) * 26) * unit, 3 * unit, 3 * unit);
  c.globalAlpha = see;
}

// A tornado on the tile from x, y
function drawTornado(c, x, y, unit, seconds, seen = 1) {
  const { oval, box } = pen(c);
  const see = c.globalAlpha;
  c.globalAlpha = see * 0.35 * seen;
  oval("#000", x + 7 * unit, y + 24 * unit, 18 * unit, 7 * unit);
  for (let i = 0; i < 13; i++) {
    const wide = 3 + i * 1.25;
    const [px, py] = [x + (16 + Math.sin(seconds * 9 - i * 0.55) * (1 + i * 0.28)) * unit, y + (27 - i * 3.6) * unit];
    c.globalAlpha = see * 0.62 * seen;
    oval(i % 3 === 0 ? "#e6fffb" : i % 3 === 1 ? "#8fd8d0" : "#5fb0ac", px - wide * unit, py - 2.5 * unit, 2 * wide * unit, 5 * unit);
    c.globalAlpha = see * 0.8 * seen;
    const around = seconds * 13 + i * 1.9;
    box("#ffffff", px + Math.cos(around) * wide * unit, py + Math.sin(around) * 1.5 * unit, 2 * unit, unit);
  }
  c.globalAlpha = see;
}

const JAD_FIRE = ["#ff6a1a", "#ffe04a", "#fff6c8"];
const JAD_THROW = 0.6; // Seconds before it lands that it leaves him
function jadPose(beat, attack) {
  const pose = { sway: Math.round(beat), rear: 0, roar: 0, glow: null };
  if (!attack) return pose;
  const { kind, left } = attack;
  const near = (from, to) => Math.round(Math.max(0, Math.min(1, (left - from) / (to - from))) * 5) / 5; // In steps
  if (kind === "magic") {
    // Head back, with fire welling up in his mouth
    pose.roar = left > 0 ? near(2.4, 1.9) : near(-0.5, 0);
    if (left > 0.2 && left < 2.1) pose.glow = JAD_FIRE;
  } else {
    // Up on his hind legs, then down with a slam
    pose.rear = left > JAD_THROW + 0.15 ? near(2.4, 1.8) : near(JAD_THROW, JAD_THROW + 0.15);
  }
  return pose;
}

// Dust from under his feet as he slams them down. age is in seconds.
function drawSlam(c, { x, y, unit, flip }, age) {
  if (age < 0 || age > 0.7) return;
  const { box } = pen(c);
  const see = c.globalAlpha;
  c.globalAlpha = see * (1 - age / 0.7);
  const middle = x + (48 + (flip ? 1 : -1) * 38) * unit;
  for (let i = 0; i < 22; i++) {
    const out = Math.sin(i * 2.4) * (24 + age * 70);
    box(i % 3 ? "#a08a68" : "#6d5a40", middle + out * unit, y + (92 - Math.sin(Math.min(1, age / 0.7) * Math.PI) * (8 + (i % 5) * 5)) * unit, 5 * unit, 4 * unit);
  }
  c.globalAlpha = see;
}

// What Jad sends at someone whose middle is at tx, ty: a ball of fire from his
// mouth, or a boulder from above. left: seconds until it lands, less than 0 after.
function drawJadShot(c, kind, jad, tx, ty, left, colors = kind === "magic" ? JAD_FIRE : ["#6b4a3a", "#94694e", "#ff7a1a"]) {
  const { unit, x, y, flip } = jad;
  const { oval, box } = pen(c);
  const t = 1 - left / JAD_THROW;
  const see = c.globalAlpha;
  const ball = (color, px, py, r) => oval(color, px - r * unit, py - r * unit, 2 * r * unit, 2 * r * unit);
  if (t >= 0 && t < 1) {
    if (kind === "magic" || jad.form) {
      const [mx, my] = BOSS_MOUTHS[jad.kind] ?? JAD_MOUTH[1];
      const from = [x + (48 + (flip ? -1 : 1) * (mx - 48 - KBD.left)) * unit, y + (94 + my - KBD.floor) * unit];
      for (let i = 5; i >= 0; i--) {
        const at = Math.max(0, t - i * 0.05);
        c.globalAlpha = see * (1 - i * 0.15);
        const [px, py] = [from[0] + (tx - from[0]) * at, from[1] + (ty - from[1]) * at - Math.sin(at * Math.PI) * 14 * unit];
        ball(colors[0], px, py, 9 - i);
        if (i < 3) ball(colors[1], px, py, 6 - i);
        if (!i) ball(colors[2], px, py, 3);
      }
    } else {
      c.globalAlpha = see * 0.35 * t;
      oval("#000", tx - 11 * unit, ty + 14 * unit, 22 * unit, 8 * unit);
      c.globalAlpha = see;
      const py = ty - (1 - t * t) * 190 * unit;
      ball("#2a1c18", tx, py, 11);
      ball("#6b4a3a", tx - unit, py - unit, 9);
      ball("#94694e", tx - 3 * unit, py - 4 * unit, 4);
      for (const [a, b, w, h] of [[-5, 2, 6, 2], [2, -3, 2, 6], [3, 4, 4, 2]]) box("#ff7a1a", tx + a * unit, py + b * unit, w * unit, h * unit);
    }
  } else if (left <= 0 && left > -0.5) {
    const age = -left / 0.5;
    c.globalAlpha = see * (1 - age);
    for (let i = 0; i < 16; i++) {
      const way = (i / 16) * 2 * Math.PI;
      const out = 6 + age * (18 + (i % 3) * 5);
      box(colors[i % 3], tx + Math.cos(way) * out * unit, ty + (Math.sin(way) * out * 0.8 - (kind === "magic" || jad.form ? 0 : Math.sin(age * Math.PI) * 10)) * unit, 4 * unit, 4 * unit);
    }
  }
  c.globalAlpha = see;
}

// The protection prayer over someone's head, with its middle at x, y
function drawOverhead(c, prayer, x, y, unit) {
  const { oval } = pen(c);
  const disc = (color, r) => oval(color, x - r * unit, y - r * unit, 2 * r * unit, 2 * r * unit);
  disc("#4a3d1e", 11);
  disc("#f3ead0", 10);
  c.drawImage(picture(prayer), Math.round(x - 7 * unit), Math.round(y - 7 * unit), Math.round(14 * unit), Math.round(14 * unit));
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

// The splat for as hard a hit as there can be: brighter, with fiery spikes all round
let bestSplat = null;
function bestHitSplat() {
  if (bestSplat) return bestSplat;
  bestSplat = newCanvas(28, 28);
  const { box } = pen(bestSplat.getContext("2d"));
  const random = numbers(7);
  for (let y = 0; y < 28; y++) {
    for (let x = 0; x < 28; x++) {
      const [a, b] = [Math.abs(x - 13.5), Math.abs(y - 13.5)];
      const out = Math.hypot(a, b) * 0.55 + Math.max(a, b) * 0.45 + random(20) / 10 - 1; // Between round and square
      const color =
        out < 6.5 ? "#f00a0a"
        : out < 8.5 ? (random(3) ? "#d00606" : "#a80000")
        : out < 10.6 ? ["#a80000", "#d83a08", "#c01000"][random(3)]
        : out < 12 ? ["#ff7a12", "#ffb01e", "#d83a08"][random(3)]
        : out < 13.6 && !random(3) ? ["#ffc832", "#ff8a1a"][random(2)]
        : null;
      if (color) box(color, x, y, 1, 1);
    }
  }
  return bestSplat;
}

// A splat, as in the game: red for a hit and blue for none
function drawHit(c, amount, x, y, unit, age, best = false, color = amount ? "#a3140c" : "#1f4fb0") {
  const size = 22 * unit;
  c.save();
  c.globalAlpha = Math.max(0, Math.min(1, (1.2 - age) / 0.3));
  c.fillStyle = color;
  if (best) c.drawImage(bestHitSplat(), Math.round(x - 14 * unit), Math.round(y - 14 * unit), Math.round(28 * unit), Math.round(28 * unit));
  else for (let i = 0; i < 4; i++) {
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
