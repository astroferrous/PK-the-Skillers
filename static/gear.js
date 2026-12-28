"use strict";
// What people wield: weapons, shields, hats, robes, and how to put them on any outfit.
// progress.py says how each is unlocked.

// An outfit with gear on. The same one is always the same object.
const BANDOS_SIGN = ".XX....|.X.XXX.|X.XX...|..X....|.XXXX..|..XX...|...X...";
const dressed = new Map();
function dress(outfit, gear) {
  // A browser can still have something saved that is no longer in the game.
  if (gear) gear = { ...gear, weapon: GEAR[gear.weapon] ? gear.weapon : null, shield: GEAR[gear.shield] ? gear.shield : null, hat: GEAR[gear.hat] ? gear.hat : null, body: GEAR[gear.body] ? gear.body : null, boots: GEAR[gear.boots] ? gear.boots : null, gloves: GEAR[gear.gloves] ? gear.gloves : null, neck: GEAR[gear.neck] ? gear.neck : null };
  if (!gear || !(gear.weapon || gear.shield || gear.hat || gear.body || gear.boots || gear.gloves || gear.neck || gear.cape)) return outfit;
  const name = JSON.stringify([outfit, gear.weapon, gear.shield, gear.hat, gear.body, gear.boots, gear.gloves, gear.neck, gear.cape, CAPES[CAPE_NAMES[gear.cape]]?.pack && gear.packColor, (GEAR[gear.hat]?.dyed || GEAR[gear.body]?.dyed) && gear.crystalColor]);
  if (!dressed.has(name)) {
    if (dressed.size > 500) dressed.clear();
    dressed.set(name, { base: outfit, weapon: gear.weapon, shield: gear.shield, headgear: gear.hat, robes: gear.body, boots: gear.boots, gloves: gear.gloves, neck: gear.neck, cape: gear.cape, packColor: gear.packColor, crystalColor: gear.crystalColor, toString: () => name });
  }
  return dressed.get(name);
}

// Soft leather ones, for the feet. Worn, all boots are drawn by drawBody in characters.js.
function softBoots(main, notched) {
  return {
    boots: { main, cuff: shade(main, 1.35) },
    picture({ poly, line }) {
      for (const [x, y] of [[1, 1], [14, 8]]) {
        const at = (...points) => points.map(([a, b]) => [x + a, y + b]);
        poly(main, ...at([4, 1], notched ? [8, 3] : [9, 0], [14, 1], [12, 9], [14, 18], [8, 21], [1, 21], [0, 17], [6, 11]));
        poly(shade(main, 0.65), ...at([11, 1], [14, 1], [12, 9], [14, 18], [10, 20], [9, 10]));
        poly(shade(main, 1.35), ...at([4, 1], [7, 2.5], [8, 9], [6, 11]));
        poly(shade(main, 1.2), ...at([1, 17], [6, 12.5], [8, 14], [4, 18]));
        line(shade(main, 0.5), x + 1, y + 20, x + 8, y + 20);
        if (!notched) poly(shade(main, 0.85), ...at([3, 0], [14, 0], [13, 5], [9, 6.5], [5, 5])), line(shade(main, 0.5), x + 5, y + 6, x + 12, y + 6);
      }
    },
  };
}

// They only differ in their colours and which boss they look like. Worn, they are
// drawn by drawSlayerHelm in characters.js, and so are their pictures.
function slayerHelm(main, trim, glow, beast) {
  return {
    hat: "slayer", main, trim, glow, beast,
    full: true,
    picture({ box, round, poly, line }) {
      const [x, y] = [(n) => n, (n) => n + 9.5];
      drawSlayerHelm(
        {
          box: (color, a, b, w, h) => box(color, x(a), Math.round(y(b)), w, h),
          round: (color, a, b, w, h, r) => round(color, x(a), Math.round(y(b)), w, h, r),
          poly: (color, ...points) => poly(color, ...points.map(([a, b]) => [x(a), y(b)])),
          line: (color, a, b, c, d, thick) => line(color, x(a), y(b), x(c), y(d), thick),
        },
        { hatMain: main, hatTrim: trim, glow, beast },
        "down",
      );
    },
  };
}

// Each is drawn in steps along it, from the hand to the tip, and across it, away
// from you. shape and line take those, and paint them wherever the hand is.
// lean: how far it tips outwards, in degrees, and leanSide the same seen from
// the side. turned: the other side of it is up then. ahead: how far in front it is held then. size: of it in the hand.
// icon: where the hand goes in its 32 by 32 picture, which way it points there,
// its size, and -1 to
// mirror it. Or picture draws that. bothHands: how far down the grip the
// other hand goes. slab: held up in front like a wall, so thin from the side. pull: how far back a bow is drawn, up to 1. pair: one on each hand, pointing the way the arm does.
const GEAR = {
  dds: {
    // Held upside down, with the blade down and behind
    lean: 155,
    leanSide: -122,
    icon: [9, 23, 45, 1.35],
    draw({ shape }) {
      shape("#8b8b98", [-5, -1.5], [-3, -1.5], [-3, 1.5], [-5, 1.5]);
      shape("#8a5a2c", [-3, -1], [3, -1], [3, 1.4], [-3, 1.4]);
      shape("#8b8b98", [2.5, -3.5], [4.5, -3.5], [4.5, 3.5], [2.5, 3.5]);
      shape("#c0281c", [4.5, -2], [11, -2.2], [11, 2.2], [4.5, 2]);
      shape("#7d150e", [4.5, 0.4], [11, 0.4], [11, 2.2], [4.5, 2]);
      shape("#3fd13a", [11, -2.2], [17, 0.2], [11, 2.2]);
      shape("#249422", [11, 0.4], [17, 0.4], [11, 2.2]);
    },
  },
  scimitar: {
    lean: 27,
    icon: [7, 24, 56, 1.05],
    draw({ shape }) {
      shape("#6a6a76", [-5, -2.5], [-3, -2.5], [-3, 1], [-5, 1]);
      shape("#8b8b98", [-3, -1], [3, -1], [3, 1.2], [-3, 1.2]);
      shape("#a3a3b0", [2, 3], [4, 3], [4, -4], [2, -4]);
      shape("#d1281a", [4, 2], [11, 2.4], [18, 0], [26, -6], [18, -5.6], [11, -3.6], [4, -1.8]);
      shape("#8c150c", [4, -0.4], [11, -1.6], [18, -3.4], [26, -6], [18, -5.6], [11, -3.6], [4, -1.8]);
    },
  },
  cracker: {
    // Held by the neck below its barrel
    lean: 24,
    icon: [10, 22, 45, 0.98],
    draw({ shape, line }) {
      for (const [from, way] of [[-1, -1], [13, 1]]) {
        const at = (...points) => points.map(([a, w]) => [from + way * a, w]);
        shape("#c9c0c2", ...at([0, -1.2], [2.5, -3.4], [7, -3.6], [6, -2], [8, -1], [6.2, 0.3], [8, 1.5], [6, 2.4], [7, 3.8], [2.5, 3.4], [0, 1.2]));
        shape("#978c90", ...at([0, 0.4], [3, 1], [6.2, 0.3], [8, 1.5], [6, 2.4], [7, 3.8], [2.5, 3.4], [0, 1.2]));
        shape("#efeaea", ...at([1.5, -1.8], [3, -2.8], [5, -2.6], [4, -1.2]));
      }
      shape("#e2dcdc", [-1, -1.4], [1, -3.6], [11, -3.6], [13, -1.4], [13, 1.4], [11, 3.6], [1, 3.6], [-1, 1.4]);
      shape("#ffffff", [1, -2.8], [11, -2.8], [11, -1], [1, -1]);
      shape("#aaa0a4", [-1, 1], [13, 1], [11, 3.6], [1, 3.6]);
      for (const a of [2.6, 9.4]) shape("#ece21a", [a - 1, -3.6], [a + 1, -3.6], [a + 1, 3.6], [a - 1, 3.6]), shape("#b5a90e", [a - 1, 1], [a + 1, 1], [a + 1, 3.6], [a - 1, 3.6]);
    },
  },
  staff: {
    lean: 4,
    leanSide: 20,
    icon: [9.5, 22.5, 45, 0.64],
    draw({ shape, line, ring }) {
      line("#77757c", [-11, 0], [23, 0], 2);
      line("#a3a1a8", [-9, -0.4], [21, -0.4], 1);
      shape("#5c1a66", [-13, -1.6], [-10, -1.6], [-10, 1.6], [-13, 1.6]);
      line("#7a2a86", [23, 0], [39.5, 0], 1.5);
      line("#7a2a86", [31, -7.5], [31, 7.5], 1.5);
      ring("#5c1a66", 31, 0, 7.5, 3);
      for (const [a, w] of [[40, 0], [31, -9], [31, 9]]) shape("#8f3a9c", [a - 1.5, w - 1.5], [a + 1.5, w - 1.5], [a + 1.5, w + 1.5], [a - 1.5, w + 1.5]);
    },
  },
  voidwaker: {
    lean: 24,
    leanSide: 52,
    icon: [10, 22, 45, 0.92],
    draw({ shape, line }) {
      // A forked pommel, and a black grip
      for (const way of [-1, 1]) shape("#8a7f88", [-5, -1], [-5, 1], [-9.5, 4 * way]);
      shape("#2b2730", [-5, -1.2], [4, -1.2], [4, 1.2], [-5, 1.2]);
      line("#4d4654", [-4, -0.7], [3, -0.7], 1);
      // The blade, dark along the back, with a barbed head
      shape("#4a434d", [5, -2.2], [20, -2.2], [31, 0.6], [20, 5], [21.5, 2.2], [5, 2.2]);
      shape("#857b86", [18, 0.4], [31, 0.6], [20, 5], [21.5, 2.2], [18, 2.2]);
      line("#a59ba6", [8, -1.9], [28, -0.4], 1);
      // Purple light down the middle, brightest by the hilt
      shape("#5c1784", [6, -0.8], [19, 0.4], [6, 1.8]);
      shape("#b02be0", [7, -0.6], [14, 0.3], [7, 1]);
      // The guard, with a spike swept forward on each side
      for (const way of [-1, 1]) shape("#8a7f88", [3, 0], [3.5, 2.6 * way], [9.5, 6 * way], [7, 2 * way], [6, 0]);
      line("#b5abb5", [4, -2], [4, 2], 1);
    },
  },
  whip: {
    lean: 0,
    // Coiled up, with the barb at the end
    picture({ line, poly }) {
      const coil = [[18, 16], [15, 14], [11.5, 16], [13, 20], [18, 20.5], [23, 16], [22, 9.5], [15, 5.5], [8, 6], [4, 11], [4, 18], [8, 24], [15, 26.5], [22, 27]];
      coil.slice(1).forEach(([x, y], i) => line(i % 2 ? "#6b2a2e" : "#1f1816", coil[i][0], coil[i][1], x, y, 3));
      coil.slice(1).forEach(([x, y], i) => line(i % 2 ? "#96464a" : "#40332f", coil[i][0], coil[i][1], x, y, 1));
      poly("#7d3034", [22, 23], [30, 28.5], [22, 32], [24, 28]);
      poly("#a84c50", [23, 24.5], [28, 28], [24, 28]);
    },
    // A thin lash: up from the hand, over in one arc, and down to the barb
    draw({ shape, line, pull }) {
      const lash = pull ? [[3, 0]] : [[3, 0], [6.5, 1.5], [8.5, 4], [8.5, 7], [6.5, 9.5], [3.5, 11.5], [0, 12.8], [-3.5, 13.7], [-7, 14.5], [-10, 15.5]];
      lash.slice(1).forEach((to, i) => line(i % 2 ? "#4a3a36" : "#a23c42", lash[i], to, 1));
      if (!pull) for (const back of [[-7.5, 17.5], [-9.5, 12.8]]) line("#a23c42", [-11.5, 16], back, 1);
      shape("#3a2422", [-4, -1.2], [3, -1.2], [3, 1.2], [-4, 1.2]);
      shape("#6b2a2e", [-5.5, -1.6], [-4, -1.6], [-4, 1.6], [-5.5, 1.6]);
    },
  },
  godsword: {
    lean: 22,
    leanSide: 14,
    bothHands: 5,
    icon: [9.5, 22.5, 45, 0.75],
    draw({ shape, line }) {
      // A tail of blue feathers under a steel ball
      for (const [a, w] of [[-14, -3.5], [-15, 0], [-14, 3.5], [-8, -4], [-8, 4]]) shape("#3f5b8c", [-8.5, -1.5], [a, w - 1], [a, w + 1], [-8.5, 1.5]);
      line("#6f8fc0", [-9, 0], [-13, 0], 1);
      shape("#8a8a94", [-9.5, -1.8], [-7, -1.8], [-7, 1.8], [-9.5, 1.8]);
      shape("#5b5eb0", [-7, -1.3], [3, -1.3], [3, 1.3], [-7, 1.3]);
      line("#8d90dc", [-6, -0.8], [2, -0.8], 1);
      // The blade, jagged low down and widest near the point
      shape("#c4c4d2", [5, -2], [10, -1.8], [12, -3.6], [13, -1.8], [16, -1.6], [18, -3.2], [19, -1.6], [24, -1.6], [29, -2.6], [34, -2.2], [38, 0], [34, 2.2], [29, 2.6], [24, 1.6], [19, 1.6], [18, 3.2], [16, 1.6], [13, 1.8], [12, 3.6], [10, 1.8], [5, 2]);
      shape("#8f8fa2", [5, 0.4], [38, 0.4], [34, 2.2], [29, 2.6], [24, 1.6], [19, 1.6], [18, 3.2], [16, 1.6], [13, 1.8], [12, 3.6], [10, 1.8], [5, 2]);
      line("#f2f2fa", [7, -0.8], [35, -0.8], 1);
      for (const way of [-1, 1]) {
        // Curled steel wings for a guard, and two prongs hooking back
        const wing = [[4, 0], [3.5, 5], [6, 8], [9, 7], [9, 5]];
        wing.slice(1).forEach(([a, w], i) => line("#74757f", [wing[i][0], wing[i][1] * way], [a, w * way], 2));
        line("#a3a4ae", [4.6, way], [4.4, 5 * way], 1);
        line("#e0e0ea", [24, way], [26, 5 * way], 1);
        line("#e0e0ea", [26, 5 * way], [22, 7.5 * way], 1);
      }
    },
  },
  claws: {
    pair: true,
    lean: 180,
    size: 0.78,
    picture({ poly, line }) {
      // One hanging down and one reaching to the right, three talons each
      const claw = (at) => {
        const fill = (color, ...points) => poly(color, ...points.map(at));
        fill("#6e1009", [4, 0], [10, 0], [13, 4], [12, 8], [1, 8], [1, 4]);
        fill("#a81f10", [4, 1], [9, 1], [11, 4], [10, 7], [2, 7], [2, 4]);
        for (const x of [0.5, 5, 9.5]) {
          fill("#8c170b", [x, 6], [x + 3.4, 6], [x + 3.2, 13], [x, 21], [x - 0.4, 13]);
          fill("#d13220", [x, 6], [x + 1.8, 6], [x + 1.6, 13], [x, 20], [x - 0.3, 13]);
        }
        line("#e8604a", ...at([4, 2]), ...at([8, 2]), 1);
      };
      claw(([x, y]) => [x + 1.5, y + 9]);
      claw(([x, y]) => [14 + (x * 0.77 + y * 0.64), 9 + (-x * 0.64 + y * 0.77)]);
    },
    draw({ shape, line }) {
      shape("#6e1009", [-3, -3], [2, -3.6], [4, -3], [4, 3], [2, 3.6], [-3, 3]);
      shape("#a81f10", [-2, -2], [3, -2.6], [3, 1.4], [-2, 1.4]);
      for (const w of [-3, 0, 3]) {
        line(w === 3 ? "#8c170b" : "#b5230f", [3, w], [8, w * 1.15], 2);
        line("#d13220", [8, w * 1.15], [12, w * 0.9 + 1.5], 1);
      }
      line("#e8604a", [-1, -2], [2, -2], 1);
    },
  },
  scythe: {
    lean: 5,
    leanSide: 9,
    icon: [23, 21, 38, 0.6, -1],
    draw({ shape, line }) {
      // A crooked black pole with a red spur at the foot
      const pole = [[-15, -1], [-6, 0], [4, 0], [11, -1.5], [18, -0.5], [25, -2], [30, -1]];
      pole.slice(1).forEach((to, i) => line("#2b272c", pole[i], to, i < 2 ? 2 : 3));
      pole.slice(1).forEach(([a, w], i) => line("#5d565f", [pole[i][0], pole[i][1] - 0.6], [a, w - 0.6], 1));
      shape("#a3221c", [-15, -2], [-12, -1], [-12, 1], [-13, 5], [-16, 2]);
      // The red eye, and spikes below the blade
      shape("#4a434d", [8, -4], [15, -4], [16, 1], [12, 3], [7, 1]);
      shape("#c02a22", [9.5, -2.6], [13.5, -2.6], [13.5, 0.6], [9.5, 0.6]);
      for (const a of [18, 22]) shape("#a3221c", [a, 0], [a + 2.5, 0], [a - 0.5, 4.5]);
      // The blade: one long curve, bright along the inside
      shape("#5a5158", [25, -4], [31, -3], [34, 3], [34, 11], [31, 20], [24, 28], [15, 33], [22, 25], [26, 17], [27, 9], [25, 3]);
      shape("#a89da3", [25, 0], [29, 2], [31, 9], [29.5, 18], [23.5, 26.5], [15, 33], [22, 25], [26, 17], [27, 9], [25, 3]);
      shape("#e6dfe2", [26, 5], [28, 9], [27, 17], [22.5, 25.5], [15, 33], [22, 25], [26, 17], [27, 9]);
    },
  },
  shadow: {
    lean: 20,
    leanSide: 18,
    bothHands: 8,
    icon: [12, 20, 45, 0.62],
    draw({ shape, line }) {
      // Black, banded in red and gold
      line("#1d191b", [-17, 0], [21, 0], 3);
      line("#4a4246", [-16, -0.8], [20, -0.8], 1);
      for (const a of [-13, -2, 12]) line("#b3241a", [a, 0], [a + 2, 0], 3);
      for (const a of [-17, -6, 8, 18]) shape("#e0a020", [a - 1, -2], [a + 1.5, -2], [a + 1.5, 2], [a - 1, 2]);
      // Two wings of gold and red, one longer, cradling a black sun
      shape("#b3241a", [18, 1], [21, 6], [27, 9.5], [36, 9], [29, 6], [24, 2]);
      shape("#f0b428", [19, 1], [22, 4.5], [28, 7], [36, 9], [29, 5], [24, 1]);
      shape("#b3241a", [18, -1], [21, -6], [26, -8.5], [31, -8], [27, -5], [23, -2]);
      shape("#f0b428", [19, -1], [22, -4.5], [26, -6.5], [31, -8], [27, -4.5], [23, -1]);
      for (let i = 0; i < 8; i++) {
        const turn = (i * Math.PI) / 4;
        line("#ffd23f", [27, 0], [27 + 5.5 * Math.cos(turn), 5.5 * Math.sin(turn)], 1);
      }
      const round = (r) => Array.from({ length: 8 }, (_, i) => [27 + r * Math.cos(((i + 0.5) * Math.PI) / 4), r * Math.sin(((i + 0.5) * Math.PI) / 4)]);
      shape("#e0a020", ...round(4.4));
      shape("#17110f", ...round(3.2));
      // An ember floating over it
      shape("#e8641a", [35, -1.8], [38.5, -1.8], [38.5, 1.8], [35, 1.8]);
      shape("#ffc04a", [36, -1], [37.5, -1], [37.5, 0.6], [36, 0.6]);
    },
  },
  twistedbow: {
    lean: 54,
    leanSide: 62,
    icon: [17.5, 17.5, 45, 0.72],
    draw({ shape, line, pull = 0 }) {
      const nock = [0, -6 - 8 * pull];
      const limb = [[0, 0], [4, 1.5], [8, 3.5], [12, 2.5], [15, -1], [18, -3.5], [21, -4]];
      for (const way of [-1, 1]) {
        const at = ([a, w]) => [a * way, w];
        line("#93a51f", at([18, -5]), nock, 1);
        // Two strands, dark and pale, wound round each other
        limb.slice(1).forEach((to, i) => line("#2f2d33", at(limb[i]), at(to), 4));
        limb.slice(1).forEach((to, i) => line(i % 2 ? "#6d6a73" : "#c9c6cd", at(limb[i]), at(to), 2));
        // A curl at the end, and green shoots
        line("#2f2d33", at([21, -4]), at([23.5, -1.5]), 2);
        line("#6d6a73", at([23.5, -1.5]), at([21.5, 0.5]), 1);
        shape("#8fd12a", at([16.5, -4]), at([20, -8.5]), at([19.5, -4]));
        shape("#8fd12a", at([9, 4.5]), at([13, 7]), at([11.5, 3]));
      }
      shape("#1f1d22", [-3, -1.4], [3, -1.4], [3, 1.8], [-3, 1.8]);
      if (pull) {
        line("#8a5a2c", nock, [0, nock[1] + 18], 1);
        shape("#c0281c", [-1.6, nock[1] + 17], [0, nock[1] + 22], [1.6, nock[1] + 17]);
        shape("#8fd12a", [-1.6, nock[1]], [1.6, nock[1]], [0, nock[1] + 4]);
      }
    },
  },
  // The bow of Faerdhinen: jagged crystal with a guard round its wooden grip. Its string is only light, there when it is drawn.
  bowfa: {
    lean: 54,
    leanSide: 62,
    icon: [17.5, 17, 45, 0.7],
    draw({ shape, line, pull = 0 }) {
      const nock = [0, -6 - 8 * pull];
      for (const way of [-1, 1]) {
        const at = ([a, w]) => [a * way, w];
        if (pull) line("#d8fffa", at([20, -7]), nock, 1);
        shape("#1d5a5a", ...[[1, 7], [5, 7.5], [9, 4.5], [13, 6.5], [13.5, 2.5], [18, 0], [24, -8], [18, -4.5], [13, -2], [11, -5], [9.5, -0.5], [6, 1.5], [3, 4]].map(at));
        shape("#7fc9c4", ...[[2, 6], [5, 6.3], [9, 3.4], [12, 4.8], [12.4, 1.8], [17, -1], [22, -6.4], [17, -3.2], [12, -0.8], [10.8, -3], [10, 0.6], [6.5, 2.7], [3.5, 5]].map(at));
        shape("#d2fbf6", ...[[3, 6], [6, 5], [10, 2.2], [15, -0.6], [20, -4.6], [15, -1.6], [9.5, 1.4], [6, 3.6]].map(at));
      }
      // The guard: a corner of crystal on the side of the string
      line("#1d5a5a", [-5.5, 2.5], [-6.5, -5.5], 3.4);
      line("#1d5a5a", [-6.5, -5.5], [3.5, -2], 3.4);
      line("#a8e4de", [-5.5, 2.5], [-6.5, -5.5], 1.6);
      line("#7fc9c4", [-6.5, -5.5], [3.5, -2], 1.6);
      shape("#3a2c18", [-3.4, 1], [3.4, 1], [3.4, 5], [-3.4, 5]);
      shape("#8a6f45", [-2.6, 1.8], [2.6, 1.8], [2.6, 4], [-2.6, 4]);
      if (pull) {
        line("#8ff0e4", nock, [0, nock[1] + 19], 1.8);
        shape("#ffffff", [-1.8, nock[1] + 17], [0, nock[1] + 24], [1.8, nock[1] + 17]);
      }
    },
  },
  greataxe: {
    lean: 16,
    leanSide: 22,
    bothHands: 7,
    size: 0.9,
    icon: [9, 22.5, 45, 0.7],
    draw({ shape, line }) {
      // A long haft, bound in leather, with a steel butt
      line("#3f2c1d", [-15, 0], [27, 0], 3);
      line("#77553a", [-14, -0.7], [26, -0.7], 1);
      for (const a of [-7, -3, 1, 5]) line("#a08a62", [a, -1], [a + 1, 1], 1);
      shape("#6b7570", [-17, -2], [-14, -2], [-14, 2], [-17, 2]);
      // One huge blade, swept down towards the hands, dark with a bright edge
      shape("#59655f", [17, 1], [18, 7], [12, 10], [7, 16], [13, 18.5], [21, 19], [29, 16.5], [35, 11], [38, 4], [31, 6.5], [27, 1]);
      shape("#83918a", [19, 2], [20, 8], [15, 12], [21, 15], [28, 13], [32, 9], [28, 7], [25, 2]);
      shape("#d5ddd6", [7, 16], [13, 18.5], [21, 19], [29, 16.5], [35, 11], [38, 4], [33.5, 9.5], [28, 14], [21, 16.2], [14, 16]);
      line("#3b4540", [20, 3], [24, 11], 1);
      // The collar, a spike behind it and another on top
      shape("#434c47", [16, -2.4], [28, -2.4], [28, 2.4], [16, 2.4]);
      shape("#83918a", [18, -2], [26, -2], [21, -9]);
      shape("#83918a", [27, -2], [36, 0], [27, 2]);
      line("#d5ddd6", [18, -1.4], [26, -1.4], 1);
    },
  },
  // What the other brothers carry, too
  ahrimstaff: {
    lean: 3,
    leanSide: 8,
    ahead: 5,
    icon: [9, 23, 45, 0.68],
    draw({ shape, line }) {
      // A plain shaft, thickest in the middle
      line("#33321f", [-9, 0], [33, 0], 2.4);
      shape("#33321f", [-6, -1.2], [6, -1.9], [18, -1.9], [30, -1.2], [30, 1.2], [18, 1.9], [6, 1.9], [-6, 1.2]);
      line("#66654a", [-7, -0.6], [31, -0.6], 1);
      // Three thin claws at each end, like a pinwheel: one goes on, one sweeps forward and one back.
      // The other end is the same, turned round.
      for (const [end, way] of [[33, 1], [-9, -1]]) {
        const at = ([a, w]) => [end + way * a, way * w];
        for (const [bend, tip] of [[[3, -1], [6.5, -3.5]], [[1, 4], [5, 5.2]], [[-1, -4], [-5, -5.2]]]) {
          line("#45442e", at([0, 0]), at(bend), 1.6);
          line("#35340f", at(bend), at(tip), 1.1);
        }
      }
    },
  },
  warspear: {
    lean: 3,
    leanSide: 8,
    ahead: 5,
    icon: [8.5, 23.5, 45, 0.62],
    draw({ shape, line }) {
      line("#24231a", [-14, 0], [32, 0], 3);
      line("#4f4e3a", [-13, -0.7], [31, -0.7], 1);
      shape("#4e5b5a", [30, -2], [34, -4.5], [38, -4], [50, 0], [38, 4], [34, 4.5], [30, 2]);
      shape("#8b9a98", [32, -2.4], [37, -3], [49, 0], [33, 0]);
    },
  },
  karilbow: {
    // Carried pointing at the ground
    lean: 138,
    leanSide: 116,
    size: 0.7,
    icon: [9, 24, 40, 0.86],
    draw({ shape, line }) {
      for (const w of [-18, 18]) line("#a89aa0", [6, w], [2, 0], 1);
      for (const way of [-1, 1]) {
        const at = (...points) => points.map(([a, w]) => [a, w * way]);
        shape("#23230f", ...at([13, 3], [20, 4], [21, 11], [15, 17], [4, 21], [9, 15], [13, 10]));
        shape("#45452a", ...at([17, 4], [19.5, 5], [20, 10], [15, 15], [17, 10]));
      }
      // A thick ridged stock, and a bent grip
      shape("#23230f", [-3, -2], [-8, -1], [-13, 4], [-12, 8], [-7, 5], [-3, 3]);
      shape("#2f301e", [-4, -4.5], [16, -5], [22, -3], [22, 3], [16, 5], [-4, 4.5]);
      shape("#51523a", [-3, -3.5], [16, -4], [21, -2.4], [21, -0.6], [-3, -1]);
      line("#6f7050", [-2, 1.4], [18, 1.4], 1);
    },
  },
  hammers: {
    pair: true,
    lean: 180,
    size: 0.8,
    picture(tools) {
      drawWeapon(tools, "hammers", 9.5, 18, 1, -4, 0.95);
      drawWeapon(tools, "hammers", 13.5, 26.5, 1, 56, 0.95);
    },
    draw({ shape, line }) {
      line("#3b341d", [-6, 0], [7, 0], 3);
      line("#7a6e44", [-5, -0.7], [6, -0.7], 1);
      // A block of iron, flared at both ends
      shape("#5d5d57", [5, -8], [16, -8], [14.5, -4.5], [14.5, 4.5], [16, 8], [5, 8], [6.5, 4.5], [6.5, -4.5]);
      shape("#8f8f88", [10, -8], [16, -8], [14.5, -4.5], [14.5, 4.5], [16, 8], [10, 8]);
      line("#b9b9b2", [15, -7], [13.7, -4.5], 1), line("#b9b9b2", [13.7, -4.5], [13.7, 4.5], 1);
    },
  },
  flail: {
    lean: 14,
    leanSide: 40,
    icon: [8, 21.5, 26, 1.1],
    draw({ shape, line }) {
      line("#3b341d", [-7, 0], [13, 0], 3);
      line("#7a6e44", [-6, -0.7], [12, -0.7], 1);
      // The chain hangs over the end, down to a spiked ball
      const chain = [[14, 1], [16, 4], [14, 8], [10, 10], [6, 11]];
      chain.slice(1).forEach((to, i) => line(i % 2 ? "#6b6b66" : "#a3a39c", chain[i], to, 2));
      const spikes = Array.from({ length: 14 }, (_, i) => [1 + Math.cos((i * Math.PI) / 7) * (i % 2 ? 4 : 8), 12 + Math.sin((i * Math.PI) / 7) * (i % 2 ? 4 : 8)]);
      shape("#7d7d76", ...spikes);
      shape("#b9b9b2", [4, 9], [5, 12], [2, 14], [0, 12], [1, 9]);
    },
  },
  pickaxe: {
    lean: 32,
    leanSide: 46,
    size: 0.8,
    icon: [10, 24, 40, 0.92],
    draw({ shape, line }) {
      // A dark haft, plated in pale stone like the scales of a fish
      line("#29262b", [-10, 0], [18, 0], 3);
      line("#4b464d", [-9, -0.8], [17, -0.8], 1);
      shape("#a79fa6", [-12, -2], [-9, -2.4], [-8, 0], [-9, 2.4], [-12, 2]);
      for (const a of [2, 6, 10, 14]) {
        shape("#8d858c", [a, -2.2], [a + 3.6, -1.4], [a + 3.6, 1.4], [a, 2.2]);
        shape("#c9c1c8", [a, -2.2], [a + 3.6, -1.4], [a + 3.6, 0], [a, 0]);
      }
      // A long head, curving down to a point each side
      for (const way of [-1, 1]) {
        const at = ([a, w]) => [a, w * way];
        shape("#8d858c", ...[[17, 1], [18, 6], [15.5, 11], [10, 16], [18, 13], [22, 8], [23, 1]].map(at));
        shape("#cfc7ce", ...[[20, 1], [20.5, 6], [17.5, 11], [10, 16], [18, 13], [22, 8], [23, 1]].map(at));
        line("#6d666d", at([18, 6]), at([22, 7.5]), 1);
      }
      shape("#29262b", [16, -2.6], [24.5, -2.6], [24.5, 2.6], [16, 2.6]);
      shape("#58525a", [17, -1.6], [23.5, -1.6], [23.5, 0], [17, 0]);
    },
  },
  // Osmumten's fang: a wavy grey blade in gold, with a red grip
  fang: {
    lean: 24,
    leanSide: 52,
    icon: [8, 24, 45, 0.94],
    draw({ shape, line }) {
      // Down one edge of the blade and back up the other, bending as it goes
      const bends = [[5, 0.6, 2.7], [8.5, 1.7, 2.6], [12, -1.5, 2.5], [16, 1.5, 2.3], [19.5, -1.4, 2.1], [23.5, 1.2, 1.8], [26.5, -0.7, 1.3]];
      const edges = (a, b) => [...bends.map(([at, w, half]) => [at, w + half * a]), [31.5, 0.6], ...bends.map(([at, w, half]) => [at, w + half * b]).reverse()];
      shape("#454e47", ...edges(-1, 1));
      shape("#76827a", ...edges(-0.85, 0.1));
      bends.slice(1).forEach(([at, w], i) => line("#a5b1a8", [bends[i][0], bends[i][1] - 0.4], [at, w - 0.4], 0.9));
      shape("#7e2a28", [-4, -1.3], [3.4, -1.3], [3.4, 1.3], [-4, 1.3]);
      line("#b5443f", [-3, -0.6], [3, -0.6], 1);
      shape("#7d5f1c", [3, -1.6], [2.6, -5.4], [5, -5.6], [6.4, -2], [6.4, 2], [5, 5.6], [2.6, 5.4], [3, 1.6]);
      shape("#d3ae45", [3.6, -1.4], [3.4, -4.8], [4.8, -4.9], [5.8, -1.6], [5.8, 0.6], [3.6, 0.6]);
      shape("#7d5f1c", [-8.4, -1.6], [-6.4, -3], [-3.8, -2], [-3.8, 2], [-6.4, 3], [-8.4, 1.6]);
      shape("#d3ae45", [-7.6, -1.2], [-6.2, -2.2], [-4.4, -1.4], [-4.4, 0.6], [-7.6, 0.6]);
    },
  },
  // The dark bow: red wood in joints, with a steel spike at each
  darkbow: {
    lean: 36,
    leanSide: 40,
    size: 0.8,
    icon: [17.5, 17.5, 45, 0.7],
    draw({ shape, line, pull = 0 }) {
      const nock = [0, -6 - 8 * pull];
      const limb = [[0, 1], [6, 3.6], [12, 2.6], [17, -0.6], [22, -5]];
      for (const way of [-1, 1]) {
        const at = ([a, w]) => [a * way, w];
        line("#8b8b8f", at([21, -6]), nock, 1);
        for (const [a, w, b, v] of [[5, 4, 8, 13], [11, 3.6, 16, 11.5], [17, 0.6, 24, 5]]) {
          shape("#5e5f62", at([a - 2, w]), at([b, v]), at([a + 2, w - 1]));
          shape("#b4b5b2", at([a - 1, w]), at([b, v]), at([a + 0.6, w - 0.4]));
        }
        limb.slice(1).forEach((to, i) => line("#3f1511", at(limb[i]), at(to), 3.4));
        limb.slice(1).forEach((to, i) => line(i % 2 ? "#7a3226" : "#99473a", at(limb[i]), at(to), 2));
        // The tip, black, with a claw hooked back
        shape("#1f1712", at([19, -4]), at([23, -8]), at([25, -5]), at([21, -1]));
        shape("#b4b5b2", at([23, -7]), at([27.5, -9.5]), at([25, -4.5]));
      }
      shape("#2a1a14", [-3, -0.6], [3, -0.6], [3, 2.8], [-3, 2.8]);
      if (pull) {
        line("#6b6660", nock, [0, nock[1] + 18], 1);
        shape("#c0281c", [-1.8, nock[1] + 17], [0, nock[1] + 23], [1.8, nock[1] + 17]);
        shape("#241f28", [-1.8, nock[1]], [1.8, nock[1]], [0, nock[1] + 4]);
      }
    },
  },
  // The magic shortbow: smooth teal wood, bent sharply at the ends
  shortbow: {
    lean: 54,
    leanSide: 62,
    size: 0.92,
    icon: [17, 18, 45, 0.86],
    draw({ shape, line, pull = 0 }) {
      const nock = [0, -4.5 - 8 * pull];
      for (const way of [-1, 1]) {
        const at = ([a, w]) => [a * way, w];
        line("#8d7f8c", at([15.5, -4.5]), nock, 1);
        shape("#0f4f45", ...[[0, 1], [6, 1], [12, -2], [15.5, -6], [18, -4], [14, 1.6], [7, 4.4], [0, 4.4]].map(at));
        shape("#1f8b78", ...[[0, 1.8], [6.2, 1.8], [12.4, -1], [15.6, -5], [16.6, -3.8], [13.4, 0.6], [6.8, 3.2], [0, 3.2]].map(at));
        line("#5fd0b8", at([2, 2]), at([6, 2]), 1);
        line("#5fd0b8", at([7, 1.6]), at([12, -0.8]), 1);
      }
      shape("#0c3a33", [-2.4, 0.8], [2.4, 0.8], [2.4, 4.6], [-2.4, 4.6]);
      if (pull) {
        line("#8a5a2c", nock, [0, nock[1] + 16], 1);
        shape("#4fc3c8", [-1.5, nock[1] + 15], [0, nock[1] + 20], [1.5, nock[1] + 15]);
        shape("#e9e1cf", [-1.5, nock[1]], [1.5, nock[1]], [0, nock[1] + 4]);
      }
    },
  },
  dragonaxe: {
    lean: 30,
    leanSide: 44,
    size: 0.86,
    icon: [7, 25, 45, 0.96],
    draw({ shape, line }) {
      // A bent steel haft, wider at the foot
      shape("#4c4a4f", [-10, -2.4], [-8, 2.4], [2, 1.6], [16, 1.8], [25, 3], [25, -1], [16, -1.8], [2, -1.6]);
      line("#8d8b90", [-8, -1], [15, -1], 1);
      // One red blade, hooked over the top, ragged along the inside, and a spike behind
      shape("#5e0f08", [13, 1], [13, 5], [10, 9], [6, 13.5], [12, 16], [20, 15], [26, 10], [28, 3], [27, -5], [23, -5], [23, 1]);
      shape("#a3200f", [15, 2], [15, 6], [12, 9.5], [9, 13], [13, 14.4], [19.5, 13.4], [24.4, 9], [26, 3], [25, -3], [24, 1.5]);
      shape("#d1402a", [6, 13.5], [12, 16], [20, 15], [26, 10], [28, 3], [25.6, 8], [19.5, 12.8], [12.6, 14]);
      shape("#5e0f08", [13, 1.5], [16.5, 4.4], [15.5, 7], [18.5, 8.2], [16, 10.5], [12, 9.5], [14, 6]);
      shape("#4c4a4f", [17, -2.2], [24, -2.2], [24, 2.4], [17, 2.4]);
      line("#a9a7ac", [18, -1.4], [23, -1.4], 1);
    },
  },
  harpoon: {
    // Carried by the middle, with the head behind them and its barb down
    lean: 124,
    leanSide: -110,
    turned: true,
    size: 0.82,
    icon: [10, 23, 45, 0.92],
    draw({ shape, line }) {
      // A steel shaft with a flat grip, and a red head with one barb
      shape("#57555b", [-13, -3], [-5, -3.4], [-2, -1.4], [12, -1.2], [12, 1.4], [-2, 1.4], [-5, 3.4], [-13, 3]);
      shape("#8b8990", [-12, -2], [-5, -2.4], [-2, -0.8], [12, -0.6], [12, 0.2], [-12, 0.2]);
      shape("#5e0f08", [10, -2.2], [18, -3.4], [31, -0.6], [19, 3.4], [9, 7.5], [13, 2.4], [10, 2.2]);
      shape("#a3200f", [11, -1.4], [18, -2.4], [29, -0.5], [18.6, 2.4], [12, 5.2], [14.6, 1.6], [11, 1.4]);
      line("#e0543e", [13, -1.4], [26, -0.8], 1);
    },
  },
  blowpipe: {
    lean: 30,
    leanSide: 58,
    size: 0.72,
    icon: [10, 23, 45, 0.95],
    draw({ shape, line }) {
      // Purple fins behind a teal snake's head, on a pipe that narrows to the mouthpiece
      shape("#5b1f8a", [10, -2], [13, -9], [19, -12], [18, -7], [24, -8], [21, -3]);
      shape("#8a34c4", [12, -3], [14.5, -8], [18, -10], [16.5, -5.5], [21, -6.5], [19, -3]);
      shape("#5b1f8a", [11, 2], [10, 8], [15, 13], [16, 8], [22, 10], [20, 3]);
      shape("#8a34c4", [12.5, 3], [11.8, 7.5], [14.5, 10.5], [15, 6.5], [19.5, 7.6], [18.5, 3]);
      shape("#0c4a48", [-8, -0.8], [4, -2.4], [11, -3.6], [11, 3.6], [4, 2.4], [-8, 0.8]);
      shape("#18a08c", [-8, -0.8], [4, -2.4], [11, -3.6], [11, 0.4], [4, 0.4], [-8, 0.2]);
      for (const a of [-3, 1, 5, 9]) shape("#0f6f68", [a, -2 - a * 0.13], [a + 1.6, 0], [a, 2 + a * 0.13]);
      shape("#0c4a48", [10, -4], [17, -4.4], [23, -1.6], [23, 1.6], [17, 4.4], [10, 4]);
      shape("#20b89e", [11, -3], [17, -3.2], [22, -1], [16, 0.6], [11, 0.6]);
      line("#7cf0d4", [12, -2.2], [17, -2.4], 1);
      shape("#0a2726", [20.5, -1.2], [23.5, -1.2], [23.5, 1.2], [20.5, 1.2]);
      shape("#ffd23f", [15.5, -2.6], [17.4, -2.6], [17.4, -1], [15.5, -1]);
    },
  },
  trident: {
    lean: 9,
    leanSide: 34,
    size: 0.82,
    icon: [12, 20, 45, 0.7],
    draw({ shape, line }) {
      line("#3f3848", [-16, 0], [14, 0], 2);
      line("#6f6780", [-15, -0.5], [13, -0.5], 1);
      shape("#77707f", [-21, 0], [-16, -2], [-15, 0], [-16, 2]);
      // Pale scaled hide wrapped round it, with an olive fin
      shape("#66701c", [0, 1], [5, 5], [11, 3.5], [12, 1]);
      shape("#98a030", [2, 1], [5.5, 3.6], [10, 2.4], [11, 1]);
      shape("#9aa07e", [4, -2], [14, -3], [20, -4], [20, 3.6], [14, 2.6], [5, 1.6]);
      shape("#d6dbbd", [5, -1.8], [14, -2.8], [20, -3.8], [19, 0.6], [12, 0.4]);
      // Three prongs, tipped with purple
      for (const [w, out, end] of [[-4, -6.5, 29], [0, 0, 33], [4, 6.5, 29]]) {
        shape("#9aa07e", [17, w - 1.6], [22, out - 1.6], [24, out - 1], [24, out + 1], [22, out + 1.8], [17, w + 1.6]);
        line("#d6dbbd", [18, w - 0.6], [23, out - 0.6], 1);
        shape("#5b1f8a", [23, out - 1.7], [end, out * 1.04], [23, out + 1.7]);
        shape("#a04ae0", [23, out - 1.2], [end - 1.5, out * 1.04], [23, out + 0.4]);
      }
      shape("#c0501c", [16, -1.2], [18.5, -1.2], [18.5, 1.2], [16, 1.2]);
    },
  },
  maul: {
    lean: 18,
    leanSide: 24,
    bothHands: 7,
    size: 0.86,
    icon: [7, 25, 45, 0.68],
    draw({ shape, line }) {
      // A plain haft, and one great block of granite with the end poking out
      line("#4d4730", [-15, 0], [24, 0], 3);
      line("#7f7650", [-14, -0.7], [23, -0.7], 1);
      shape("#5f5839", [-18, -2.4], [-14, -1.6], [-14, 1.6], [-18, 2.4]);
      shape("#6b6340", [33, -2.2], [37, -2.8], [37, 2.2], [33, 2.2]);
      shape("#5c5c58", [20, -11], [22, -13], [32, -13], [34, -11], [34, 11], [32, 13], [22, 13], [20, 11]);
      shape("#8b8b86", [21.5, -9], [32.5, -9], [32.5, 9], [21.5, 9]);
      shape("#a9a9a3", [27.5, -9], [32.5, -9], [32.5, 9], [27.5, 9]);
      shape("#b9b9b3", [22, -12.5], [32, -12.5], [32.5, -9], [21.5, -9]);
      shape("#6f6f6a", [21.5, 9], [32.5, 9], [32, 12.5], [22, 12.5]);
      line("#777772", [24, -5], [26, -2], 1);
      line("#c6c6c0", [30, 3], [31, 6], 1);
    },
  },
  warhammer: {
    lean: 28,
    leanSide: 48,
    size: 0.86,
    icon: [9, 24, 45, 0.8],
    draw({ shape, line }) {
      // A steel haft in joints, with a knob at the end
      line("#4c484f", [-7, 0], [19, 0], 3);
      line("#85808a", [-6, -0.7], [18, -0.7], 1);
      shape("#5d5862", [-11, -1.6], [-9, -2.8], [-7, -1.6], [-7, 1.6], [-9, 2.8], [-11, 1.6]);
      for (const a of [3, 10]) shape("#77717c", [a, -2.3], [a + 2.4, -2.3], [a + 2.4, 2.3], [a, 2.3]);
      // The head, cut like a gem, and narrow in the middle
      shape("#6e0f08", [15, -12], [32, -12], [30, -4], [30, 4], [32, 12], [15, 12], [17, 4], [17, -4]);
      shape("#a81a0e", [17, -11], [30.5, -11], [28.8, -3.5], [28.8, 3.5], [30.5, 11], [17, 11], [18.5, 3.5], [18.5, -3.5]);
      for (const way of [-1, 1]) {
        shape("#d1301c", [24, 3.5 * way], [28.8, 3.5 * way], [30.5, 11 * way], [25, 8 * way]);
        shape("#e8543a", [25, 8 * way], [30.5, 11 * way], [23, 11 * way]);
        shape("#7d1209", [18.5, 3.5 * way], [22, 6 * way], [17, 11 * way]);
      }
      shape("#c32715", [19, -3], [28.4, -3], [28.4, 1], [19, 1]);
    },
  },
  zaryte: {
    // Carried pointing at the ground
    lean: 138,
    leanSide: 116,
    size: 0.64,
    icon: [9, 24, 40, 0.86],
    draw({ shape, line }) {
      // The string, then a heavy stock
      line("#b9b2c0", [9, -17], [6, 0], 1);
      line("#b9b2c0", [9, 17], [6, 0], 1);
      shape("#35303b", [-10, -3.4], [-4, -2.8], [2, -1.8], [20, -2.4], [20, 2.4], [2, 1.8], [-4, 2.8], [-10, 3.4]);
      shape("#5f5868", [-9, -2.4], [-3, -1.8], [2, -1], [19, -1.4], [19, 0.4], [-9, 0.4]);
      line("#d8d2e0", [6, 0], [22, 0], 1);
      // Limbs that sweep back and hook out at the ends
      for (const way of [-1, 1]) {
        const at = ([a, w]) => [a, w * way];
        shape("#35303b", ...[[17, 0], [23, 0], [23, 6], [20, 11], [14, 13], [12, 11], [9, 15], [10, 19], [14, 19], [9, 22], [6, 18], [6, 13], [9, 7], [13, 7], [15, 9], [18, 6]].map(at));
        shape("#6d6577", ...[[19, 0], [22, 0], [22, 5.5], [19, 10], [15, 11.5], [18, 8], [19.5, 5]].map(at));
        line("#8d8498", at([8, 13]), at([8, 18]), 1);
        shape("#8a2fb0", ...[[21.5, 2], [28, 5], [22, 6]].map(at));
        line("#d06be8", at([22.5, 3.2]), at([26, 4.6]), 1);
      }
    },
  },
  dinhs: {
    slab: true,
    lean: 5,
    leanSide: 4,
    ahead: 9,
    size: 0.92,
    picture(p) {
      drawWeapon(p, "dinhs", 13.5, 17.5, 1, 14, 0.7);
    },
    draw({ shape, line, ring }) {
      // A slab of dark stone as tall as they are, capped at both ends
      const at = ([a, w]) => [a, w - 5];
      const slab = (color, ...points) => shape(color, ...points.map(at));
      slab("#1d2425", [-17, -10], [18, -10], [18, 10], [-17, 10]);
      slab("#3b4749", [-16, -8.6], [17, -8.6], [17, 8.6], [-16, 8.6]);
      slab("#4c5a5c", [-16, -8.6], [17, -8.6], [17, -5.5], [-16, -5.5]);
      slab("#2c3637", [-16, 5.5], [17, 5.5], [17, 8.6], [-16, 8.6]);
      for (const way of [-1, 1]) {
        const cap = (color, ...points) => slab(color, ...points.map(([a, w]) => [0.5 + a * way, w]));
        cap("#2a3436", [14, -10], [17, -13], [22, -12], [20, -5], [23.5, 0], [20, 5], [22, 12], [17, 13], [14, 10], [12, 0]);
        cap("#6f8285", [15.5, -9.5], [17.5, -11.5], [20.6, -10.8], [18.6, -5], [21.6, 0], [18.6, 5], [20.6, 10.8], [17.5, 11.5], [15.5, 9.5], [13.6, 0]);
        cap("#93a6a8", [18.6, -5], [21.6, 0], [18.6, 5], [16.8, 0]);
        for (const w of [-6.5, 6.5]) cap("#8fa0a2", [9, w - 1.8], [12, w - 1.8], [12, w + 1.8], [9, w + 1.8]);
      }
      // The eye, in a ring of black
      const round = (r) => Array.from({ length: 8 }, (_, i) => [0.5 + r * Math.cos(((i + 0.5) * Math.PI) / 4), r * Math.sin(((i + 0.5) * Math.PI) / 4)]);
      slab("#141b1b", ...round(8.4));
      slab("#4d5c5d", ...round(6));
      slab("#7fa03c", [0.5, -5.6], [3.2, -1.5], [3.2, 1.5], [0.5, 5.6], [-2.2, 1.5], [-2.2, -1.5]);
      slab("#b8dc5c", [0.5, -4], [2.4, -1], [2.4, 1], [0.5, 2]);
      slab("#141b1b", [0.5, -1.8], [2.6, 0], [0.5, 1.8], [-1.6, 0]);
    },
  },
  antidragon: { shield: true, wide: 13, size: 1.4, icon: 1.55, draw({ block, scratch }) {
    block("#8b8b98", 0, 0, 13, 17);
    block("#e08a1c", 1, 1, 11, 15);
    block("#a8620f", 9, 1, 3, 15);
    for (const y of [5, 8, 11]) scratch("#e6e6ee", 4, y + 2, 9, y - 2);
    block("#77757c", 5, 1, 3, 2);
  } },
  defender: {
    shield: true, // Though it is held like a dagger
    lean: 28,
    size: 0.56,
    icon: [20.5, 11.5, 225, 1],
    draw({ shape, line }) {
      shape("#e03320", [7, -2.6], [13, -2.4], [24, 0], [13, 2.4], [7, 2.6]);
      shape("#93180d", [7, 0.3], [24, 0.3], [13, 2.4], [7, 2.6]);
      shape("#6e6c74", [-5, -1.5], [4, -1.5], [4, 1.5], [-5, 1.5]);
      line("#a9a7b0", [-4, -0.8], [3, -0.8], 1);
      shape("#b5230f", [-5, -2.6], [-11, 0], [-5, 2.6]);
      for (const way of [-1, 1]) {
        // A steel spike swept back, and a claw curling forwards
        shape("#77757f", [3, way], [7, way], [4, 5 * way], [-1.5, 9.5 * way], [1.5, 4.5 * way]);
        shape("#d9877c", [5, 2 * way], [8, 2 * way], [9, 5 * way], [12.5, 6 * way], [9, 7.5 * way], [6, 6 * way]);
      }
      shape("#e03320", [4, -2.6], [8, -2.6], [8, 2.6], [4, 2.6]);
      shape("#2a1512", [5, -1], [7, -1], [7, 1], [5, 1]);
    },
  },
  elysian: { shield: true, wide: 28, tall: 32, size: 0.86, icon: 0.94, draw({ area }) {
    // A wing: a horn at the top, two fingers behind and a long tail
    area("#2f8fae", [27, 0], [26, 7], [24, 13], [22, 18], [17, 24], [11, 29], [1, 32], [7, 27], [11, 21], [12, 17], [9, 18], [4, 17], [2, 14], [3, 9], [9, 10], [9, 7], [4, 5], [5, 2], [11, 3], [15, 5], [20, 5]);
    area("#17607b", [27, 0], [26, 7], [24, 13], [22, 18], [17, 24], [11, 29], [1, 32], [12, 25], [18, 17], [22, 8]);
    area("#74cbe0", [5, 2], [11, 3], [15, 5], [20, 5], [17, 7], [11, 6], [5, 4]);
    area("#74cbe0", [3, 9], [10, 10.5], [10, 12.5], [4, 12]);
    // The sigil
    area("#f3dfe3", [13, 9], [20, 6], [18.5, 11], [23, 15], [18, 15], [12, 20], [14.5, 14.5], [11, 13], [15, 12]);
    area("#17607b", [16, 10.5], [18, 12.5], [16, 14], [15, 12.5]);
  } },
  slayer: slayerHelm("#53575d", "#9aa0a6", "#7fe0ff"),
  slayerkbd: slayerHelm("#2a2d33", "#4a4f58", "#ff3a2a", "kbd"),
  slayerjad: slayerHelm("#8c1c2a", "#e0561c", "#ffd23f", "jad"),
  slayerzulrah: slayerHelm("#56751f", "#c4dc22", "#ff7a2a", "zulrah"),
  slayerhunllef: slayerHelm("#2b8584", "#a8ece4", "#f2ffff", "hunllef"),
  blackdhide: {
    // The body and chaps in one, over your own sleeves and shoes. Worn, they are drawn by drawBody in characters.js.
    robes: { torso: "Scaled", main: "#2b282c", trim: "#24582c", leg: "#2b282c", legs: "Scaled", scale: "#6a6670" },
    picture({ box, poly }) {
      const scale = (x, y, w = 2, h = 3) => (poly("#6a6670", [x, y - h], [x + w, y], [x, y + h], [x - w, y]), poly("#4a474f", [x, y - h], [x + w, y], [x, y + h]));
      poly("#2b282c", [2, 4], [6, 2], [13, 2], [17, 4], [16, 11], [17, 24], [14, 27], [5, 27], [2, 24], [3, 11]);
      poly("#1a181b", [14, 3], [17, 4], [16, 11], [17, 24], [14, 27], [13, 27]);
      box("#0f0d10", 7, 2, 5, 2);
      for (const [x, y] of [[9.5, 8], [5.5, 12], [13.5, 12], [9.5, 16], [5.5, 20], [13.5, 20]]) scale(x, y);
      poly("#2b282c", [19, 6], [31, 6], [31, 18], [29.5, 30], [26, 30], [25.5, 15], [24.5, 15], [24, 30], [20.5, 30], [19, 18]);
      poly("#1a181b", [29, 6], [31, 6], [31, 18], [29.5, 30], [28, 30]);
      box("#24582c", 19, 5, 12, 2);
      for (const [x, y] of [[22, 12], [28, 12], [22.5, 19], [27.8, 19], [22.5, 25.5], [27.8, 25.5]]) scale(x, y, 1.5, 3);
    },
  },
  ghostly: {
    // Top and bottom in one. Worn, they are drawn by drawBody in characters.js. sheer: how solid they are, up to 1.
    robes: { torso: "Ghostly", main: "#9b9b92", trim: "#4b4b46", leg: "#8d8d84", legs: "Robe", arms: "Long sleeves", hands: "Bare", feet: "Shoes", sheer: 0.62 },
    picture({ box, poly, line }) {
      poly("#85857c", [11, 17], [21, 17], [28, 30], [4, 30]);
      poly("#5d5d56", [19, 17], [21, 17], [28, 30], [24, 30]);
      poly("#64645d", [12, 17], [20, 17], [21, 27], [16, 26], [11, 27.5]);
      for (const way of [-1, 1]) {
        const at = (...points) => points.map(([x, y]) => [16 + way * x, y]);
        poly(way < 0 ? "#8f8f86" : "#77776f", ...at([4, 2], [8, 3], [15, 16], [8.5, 19], [6, 10]));
        poly("#3b3b36", ...at([15, 15.5], [14, 18], [9, 20], [8.5, 18]));
      }
      poly("#8f8f86", [9, 2], [23, 2], [22, 18], [10, 18]);
      box("#64645d", 12, 2, 8, 15);
      box("#a5a59b", 10, 4, 1, 12);
      poly("#3b3b36", [12, 1.5], [20, 1.5], [16, 5]);
      box("#484842", 10, 15, 12, 3);
    },
  },
  bandos: {
    // The chestplate and tassets in one. pauldron: the spiked plate on the left shoulder.
    robes: { torso: "Bandos", main: "#4b4548", trim: "#c3bd94", edge: "#7a5654", flap: "#6d6468", leg: "#6d6468", legs: "Loincloth", arms: "Bare", hands: "Bracers", bracer: "#7d8580", feet: "Boots", shoe: "#4b4548", pauldron: "#6b746c" },
    picture({ box, poly, line }) {
      // The chestplate, with its straps
      for (const [a, b] of [[5, 2], [13, 16]]) line("#4b4548", a, 8, b, 2, 3), line("#c3bd94", a, 7, a, 12, 1.5);
      line("#c3bd94", 5, 8, 13, 8, 1.5);
      box("#8a6a14", 4, 7, 2, 2), box("#8a6a14", 12, 7, 2, 2);
      poly("#4b4548", [1, 12], [17, 12], [16, 20], [16.5, 27], [1.5, 27], [2, 20]);
      poly("#332f32", [14, 12], [17, 12], [16, 20], [16.5, 27], [13.5, 27]);
      box("#7a5654", 1, 11, 16, 2);
      for (const points of [[[5, 17], [7, 14.5], [10, 15], [9, 17], [7, 17], [6, 20]], [[9, 17], [13, 16.5], [13, 19], [10, 19.5]], [[7, 19], [10, 18], [9.5, 25], [7.5, 23]], [[6, 21], [12, 21], [10.5, 23.5], [6, 23.5]]]) poly("#c3bd94", ...points);
      // The tassets
      poly("#6d6468", [20, 13], [30, 13], [31.5, 28], [28, 25], [22, 25], [18, 29]);
      poly("#4b4548", [27, 13], [30, 13], [31.5, 28], [27, 25]);
      poly("#8f8a5a", [22, 14], [28, 14], [29, 30], [21, 30]);
      poly("#c3bd94", [23, 14], [27, 14], [28, 29], [22, 29]);
      box("#7a5654", 19.5, 12, 11, 2);
    },
  },
  elderrobes: {
    // Top and bottom in one. drape: sleeves and a skirt that open out wide. cord: what hangs from the waist.
    robes: { torso: "Druid", main: "#a02014", trim: "#7c160d", cord: "#d9d3cb", leg: "#961c11", legs: "Robe", arms: "Long sleeves", hands: "Bare", feet: "Shoes", drape: true },
    picture({ box, poly, line }) {
      poly("#961c11", [11, 17], [21, 17], [28, 30], [16, 31], [4, 30]);
      poly("#611009", [19, 17], [21, 17], [28, 30], [23, 30.5]);
      line("#611009", 12, 21, 9, 29), line("#b8281a", 10, 21, 6, 28);
      for (const way of [-1, 1]) {
        const at = (...points) => points.map(([x, y]) => [16 + way * x, y]);
        poly(way < 0 ? "#a02014" : "#7c160d", ...at([4, 2], [8, 3], [12, 11], [15.5, 20], [13.5, 19], [12, 21], [10.5, 19], [9, 20], [6, 10]));
        line("#4a0b06", ...at([9, 19])[0], ...at([15, 19])[0], 1);
      }
      poly("#a02014", [9, 2], [23, 2], [21.5, 17], [10.5, 17]);
      poly("#7c160d", [20, 2], [23, 2], [21.5, 17], [19, 17]);
      line("#c2301f", 11, 4, 11.5, 14);
      poly("#8c1a10", [12, 17], [20, 17], [20, 25], [12, 25]), box("#611009", 18, 17, 2, 8);
      box("#611009", 10, 16, 12, 2);
      for (const x of [10, 21]) box("#d9d3cb", x, 18, 1, 5), box("#f4f0ea", x - 0.5, 22, 2, 2);
    },
  },
  voidrobes: {
    // Top and bottom in one. chest: the black over it. band: the ends of the sleeves. blocks: what is along the hem.
    robes: { torso: "Void", main: "#4c4948", trim: "#a89e9e", chest: "#232122", cord: "#a89e9e", band: "#6b6463", blocks: "#a89e9e", leg: "#454241", legs: "Robe", arms: "Long sleeves", hands: "Bare", feet: "Shoes", drape: true },
    picture({ box, poly, line }) {
      poly("#454241", [11, 17], [21, 17], [28, 30], [4, 30]);
      poly("#2c2a2b", [6, 26], [26, 26], [28, 30], [4, 30]);
      poly("#2c2a2b", [19, 17], [21, 17], [28, 30], [24, 30]);
      for (const x of [5, 11, 17, 23]) box("#a89e9e", x, 28, 4, 2);
      for (const way of [-1, 1]) {
        const at = (...points) => points.map(([x, y]) => [16 + way * x, y]);
        poly(way < 0 ? "#4c4948" : "#383635", ...at([4, 2], [8, 3], [12, 11], [15, 17], [9, 18], [6, 10]));
        poly(way < 0 ? "#a89e9e" : "#7d7575", ...at([14, 15], [15.5, 18.5], [9.5, 20], [8.5, 17]));
      }
      poly("#4c4948", [9, 2], [23, 2], [21.5, 18], [10.5, 18]);
      poly("#232122", [9, 2], [23, 2], [22.5, 12], [16, 10], [9.5, 12]);
      line("#a89e9e", 9.5, 12, 16, 10, 1.5), line("#a89e9e", 16, 10, 22.5, 12, 1.5);
      drawVoidSign({ line }, "#cfc6c6", 16, 6.3);
      box("#2c2a2b", 10, 17, 12, 1);
      for (const x of [13, 18]) box("#a89e9e", x, 18, 1, 7), box("#cfc6c6", x - 0.5, 24, 2, 2);
    },
  },
  mystic: {
    // The blue ones. panel: the bright cloth down the skirt. wings: what stands up off the shoulders.
    robes: { torso: "Mystic", main: "#5d79b4", trim: "#e4e7ee", panel: "#1f6cf0", wings: "#e4e7ee", leg: "#5d79b4", legs: "Robe", arms: "Long sleeves", cuff: "#1f6cf0" },
    picture({ box, poly, line }) {
      poly("#5d79b4", [11, 17], [21, 17], [28, 29], [4, 29]);
      poly("#3f5684", [20, 17], [21, 17], [28, 29], [24, 29]);
      poly("#1f6cf0", [16, 18], [21, 29], [11, 29]);
      for (let x = 4; x < 28; x += 3) poly("#e4e7ee", [x, 28], [x + 3, 28], [x + 1.5, 31]);
      for (const way of [-1, 1]) {
        const at = (...points) => points.map(([x, y]) => [16 + way * x, y]);
        poly(way < 0 ? "#5d79b4" : "#4a639a", ...at([5, 5], [9, 5], [13, 15], [8.5, 17], [6, 10]));
        poly("#1f6cf0", ...at([11.5, 11.5], [13.5, 16], [9, 18], [7.6, 14]));
        poly(way < 0 ? "#ffffff" : "#ccd1dc", ...at([3, 4], [8, 3.5], [15, 0], [11, 6.5], [5, 8]));
      }
      poly("#5d79b4", [10, 5], [22, 5], [21, 18], [11, 18]);
      poly("#e4e7ee", [11, 4], [21, 4], [18, 17], [14, 17]);
      poly("#5d79b4", [14, 5], [18, 5], [16, 14]);
      line("#aab2c4", 19, 6, 17, 16);
      box("#3f5684", 11, 17, 10, 1);
    },
  },
  // Worn, amulets and gloves are drawn by drawBody in characters.js.
  glory: {
    amulet: { chain: "#d3cfd8", main: "#d9cf1f", gem: "#6a0f9c" },
    picture({ box, poly, line }) {
      const chain = [[12, 21], [7, 15], [8, 6], [13, 2], [20, 2], [24, 6], [23, 15], [17, 21]];
      for (const [color, thick] of [["#918c99", 3], ["#d3cfd8", 2]]) chain.slice(1).forEach(([x, y], i) => line(color, ...chain[i], x, y, thick));
      poly("#d9cf1f", [11, 17], [18, 17], [22, 22], [20, 28], [15, 31], [10, 28], [8, 22]);
      poly("#968f12", [18, 17], [22, 22], [20, 28], [15, 31], [17, 26]);
      poly("#6a0f9c", [12, 20], [18, 20], [19, 24], [15, 28], [11, 25]);
      box("#a34fd6", 13, 21, 2, 2);
    },
  },
  fury: {
    amulet: { chain: "#5d6078", main: "#1f1e27", gem: "#b3241a", drop: true },
    picture({ box, poly, line }) {
      const chain = [[13, 21], [7, 14], [9, 5], [15, 2], [22, 3], [25, 9], [21, 17], [18, 21]];
      for (const [color, thick] of [["#33354a", 4], ["#5d6078", 2]]) chain.slice(1).forEach(([x, y], i) => line(color, ...chain[i], x, y, thick));
      poly("#3a3b48", [11, 18], [20, 18], [20, 23], [18, 30], [13, 30], [11, 23]);
      poly("#1a1920", [16, 21], [20, 21], [18, 30], [15, 30]);
      poly("#b3241a", [11, 18], [20, 18], [19, 22], [12, 22]);
      box("#e0564a", 13, 19, 3, 1);
      box("#8b8da3", 13, 24, 1, 4);
    },
  },
  voidgloves: {
    gloves: { main: "#1d1b47", cuff: "#121130" },
    picture({ poly, line }) {
      // Two mittens, one each way
      for (const [x, y, way] of [[1, 2, 1], [31, 12, -1]]) {
        const at = (...points) => points.map(([a, b]) => [x + way * a, y + b]);
        poly(way > 0 ? "#24225a" : "#1d1b47", ...at([2, 2], [7, 0], [11, 3], [12, 7], [16, 5], [17, 8], [13, 12], [13, 18], [5, 18], [3, 11]));
        poly("#121130", ...at([10, 9], [13, 12], [13, 18], [9, 18]));
        line("#3a3884", ...at([4, 4])[0], ...at([5, 10])[0]);
      }
    },
  },
  barrowsgloves: {
    gloves: { main: "#4b4e3f", cuff: "#cdb863" },
    picture({ box, poly, line }) {
      // Two open hands, one each way
      for (const [x, y, way] of [[1, 1, 1], [31, 11, -1]]) {
        const at = (...points) => points.map(([a, b]) => [x + way * a, y + b]);
        const palm = way > 0 ? "#565a48" : "#434638";
        for (const [a, b] of [[1, 5], [4, 1], [8, 0], [12, 2]]) line(palm, ...at([a, b])[0], ...at([a * 0.5 + 5, 9])[0], 3);
        line(palm, ...at([17, 8])[0], ...at([11, 12])[0], 3);
        poly(palm, ...at([4, 7], [12, 7], [13, 13], [10, 16], [6, 15]));
        poly("#2f3127", ...at([9, 9], [12, 8], [13, 13], [10, 16]));
        poly("#cdb863", ...at([6, 14], [11, 15], [12, 20], [6, 20]));
        poly("#8d7c38", ...at([9, 15], [11, 15], [12, 20], [9.5, 20]));
      }
    },
  },
  rangerboots: { ...softBoots("#3d6b12", false) },
  wizardboots: { ...softBoots("#125a8e", true) },
  dragonboots: {
    boots: { main: "#a3200f", cuff: "#6b1208", plate: "#c9c9d2" },
    picture({ box, poly }) {
      for (const x of [1, 17]) {
        const at = (...points) => points.map(([a, b]) => [x + a, b]);
        poly("#a3200f", ...at([0, 4], [14, 4], [13, 12], [12, 17], [14, 28], [0, 28], [2, 17], [1, 12]));
        poly("#6b1208", ...at([10, 4], [14, 4], [13, 12], [12, 17], [14, 28], [11, 28], [9, 16]));
        poly("#c93a22", ...at([1, 10], [2.5, 10], [4, 17], [2, 27], [1, 27]));
        box("#3a0a05", x + 2, 4, 10, 4);
        box("#c93a22", x + 1, 8, 12, 1);
        poly("#c9c9d2", ...at([7, 15], [10.5, 23], [3.5, 23]));
        poly("#94949f", ...at([7, 15], [10.5, 23], [7.5, 23]));
      }
    },
  },
  treads: {
    // low: how far down the leg they start. toe, spike and wing: only these have them.
    boots: { main: "#322f36", cuff: "#22222e", low: 0.68, toe: "#66705f", instep: "#a9b8b8", spike: "#c4b0ae", wing: "#3d3a42" },
    picture({ poly, line }) {
      const bone = "#c4b0ae";
      // The wing at the back, with a claw at its tip
      poly("#3d3a42", [22, 14], [27, 13], [31, 17], [30.5, 21], [27, 19], [24, 24]), line("#5a5660", 23, 14.5, 27, 14), line("#5a5660", 27, 14, 30, 17);
      poly(bone, [29.5, 18], [31.5, 18], [31, 22.5]);
      for (const [x, y] of [[0, 0], [8, 5]]) {
        const at = (...points) => points.map(([a, b]) => [x + a, y + b]);
        poly("#322f36", ...at([6, 6], [16, 5], [16.5, 14], [16, 21], [10, 24], [4, 18], [7, 13]));
        poly("#201e24", ...at([13, 6], [16, 5], [16.5, 14], [16, 21], [12, 23], [13, 14]));
        poly("#1b1c2b", ...at([6, 5], [9, 3], [16, 3], [16.5, 7], [8, 8]));
        poly("#59635a", ...at([7, 8], [9.5, 9], [10, 15], [7, 15]));
        poly("#66705f", ...at([0, 20], [4, 15.5], [9, 14.5], [12, 18], [11, 23], [5, 25], [1, 24]));
        poly("#4a5247", ...at([9, 17], [12, 18], [11, 23], [5, 25], [7, 21]));
        poly("#a9b8b8", ...at([3.5, 17.5], [5.5, 15], [9, 14.5], [8, 17.5], [5, 19]));
        line("#4a4f66", ...at([1, 24])[0], ...at([6, 25])[0]);
        poly(bone, ...at([4.5, 10], [5, 4], [7.5, 9])), poly(bone, ...at([8.5, 11], [11.5, 5.5], [11.5, 10.5]));
        poly("#8d7a7a", ...at([10.5, 18], [14.5, 17.5], [14, 20.5]));
      }
    },
  },
  santahat: { hat: "santa", main: "#b3200f", trim: "#eceae4", picture: (tools) => wornPicture(tools, "santahat", 13.5, 1.05) },
  hweenmask: { hat: "hween", main: "#8f1a0e", trim: "#c9bcbc", full: true, picture: (tools) => wornPicture(tools, "hweenmask", 9.5, 0.95) },
  goblin: {
    // A mask over the whole head. Worn, it is drawn by drawHat in characters.js, and so is its picture.
    hat: "goblin",
    main: "#7f8a26",
    trim: "#f0cf2e",
    full: true,
    picture({ box, oval, round, poly, line }) {
      const down = (n) => n + 7.5;
      drawOtherHat(
        {
          oval, round,
          box: (color, x, y, w, h = w) => box(color, x, Math.round(down(y)), w, h),
          poly: (color, ...points) => poly(color, ...points.map(([x, y]) => [x, down(y)])),
          line: (color, a, b, x, y, thick) => line(color, a, down(b), x, down(y), thick),
        },
        { hat: "goblin", hatMain: "#7f8a26", hatTrim: "#f0cf2e" },
        "down",
      );
    },
  },
  elderhood: {
    // Nobody can see who is under it. Worn, it is drawn by drawOtherHat in characters.js, and so is its picture.
    hat: "elder",
    main: "#a02014",
    trim: "#3d2509",
    full: true,
    picture: (tools) => wornPicture(tools, "elderhood", 6.5),
  },
  // Crystal armour, in any colour. dyed: that colour takes the place of the one here, as crystalColors in characters.js says.
  crystalbody: {
    dyed: true,
    robes: { torso: "Crystal", legs: "Crystal", arms: "Long sleeves", hands: "Bare", fins: true },
    picture: (tools, color) => crystalPicture(tools, crystalColors(color)),
  },
  crystalhelm: {
    dyed: true,
    hat: "crystal",
    main: "#b9c7d9",
    trim: "#456f6d",
    full: true,
    picture: (tools, color) => wornPicture(tools, "crystalhelm", 9.5, 0.95, crystalColors(color)),
  },
  // The armour of the six brothers, top and bottom in one, over your own shoes. Worn, it is drawn by drawBody in
  // characters.js. hem: how far down the skirt goes. scales, studs, slats: what is on it. greave: the shins below it.
  // knee: plates on the knees. crest: Verac's tall shoulder plate. oneSleeve: only on the left arm.
  ahrimbody: {
    robes: { torso: "Ahrim", main: "#45442f", trim: "#77765a", leg: "#403f2b", legs: "Robe", arms: "Long sleeves", hands: "Bare", drape: true, scales: { from: 3, color: "#6f6e52" } },
    picture: (tools) => brotherPicture(tools, "ahrim"),
  },
  dharokbody: {
    robes: { torso: "Dharok", main: "#4a4a37", trim: "#d8c671", leg: "#3c3c29", legs: "Trousers", arms: "Shoulder guards", guard: "#4f4f3b", spikes: "right", spikeColor: "#d8c671", hands: "Bare", knee: "#d8c671" },
    picture: (tools) => brotherPicture(tools, "dharok"),
  },
  guthanbody: {
    robes: { torso: "Guthan", main: "#47483a", trim: "#c2a950", leg: "#33331f", legs: "Skirt", arms: "Bare", hands: "Bracers", bracer: "#3f4034", hem: 40, scales: { from: 2, color: "#6d6d52" }, greave: { main: "#33331f", top: "#c2a950" } },
    picture: (tools) => brotherPicture(tools, "guthan"),
  },
  karilbody: {
    robes: { torso: "Karil", main: "#3f3f29", trim: "#b8ab8a", leg: "#2d2c12", legs: "Skirt", belt: "#1c1b08", arms: "Shoulder guards", guard: "#3f3f29", spikes: true, spikeColor: "#b8a68c", armMain: "#4b5652", hands: "Bare", hem: 40, studs: "#b8b58e", greave: { main: "#4b5652", top: "#4b5652" } },
    picture: (tools) => brotherPicture(tools, "karil"),
  },
  toragbody: {
    robes: { torso: "Torag", main: "#505140", trim: "#d8c671", leg: "#434432", legs: "Trousers", arms: "Shoulder guards", guard: "#565744", rim: "#c2a950", spikes: "left", spikeColor: "#d8c671", hands: "Bare", knee: "#808168" },
    picture: (tools) => brotherPicture(tools, "torag"),
  },
  veracbody: {
    robes: { torso: "Verac", main: "#4a4a37", trim: "#77765a", leg: "#46462f", legs: "Skirt", arms: "Bare", hands: "Bare", armMain: "#25230c", oneSleeve: true, crest: "#2c2a10", hem: 40, slats: "#2f2f1d" },
    picture: (tools) => brotherPicture(tools, "verac"),
  },
  // And their helms
  ahrimhelm: { hat: "ahrim", main: "#47462f", trim: "#77765a", picture: (tools) => wornPicture(tools, "ahrimhelm", 6.5) },
  dharokhelm: { hat: "dharok", main: "#4a4a37", trim: "#d8c671", full: true, picture: (tools) => wornPicture(tools, "dharokhelm", 13.5, 0.9) },
  guthanhelm: { hat: "guthan", main: "#4c4d3f", trim: "#d8c671", full: true, picture: (tools) => wornPicture(tools, "guthanhelm", 9.5) },
  karilhelm: { hat: "karil", main: "#50503a", trim: "#3b3a1c", full: true, picture: (tools) => wornPicture(tools, "karilhelm", 6) },
  toraghelm: { hat: "torag", main: "#505140", trim: "#d8c671", full: true, picture: (tools) => wornPicture(tools, "toraghelm", 7) },
  verachelm: { hat: "verac", main: "#47472f", trim: "#67674a", full: true, picture: (tools) => wornPicture(tools, "verachelm", 15.5, 0.83) },
  // The three void helms, all drawn as the hood above is
  voidmelee: { hat: "voidmelee", main: "#2c2a2b", trim: "#a89e9e", picture: (tools) => wornPicture(tools, "voidmelee", 8) },
  voidranger: { hat: "voidranger", main: "#a89e9e", trim: "#2c2a2b", picture: (tools) => wornPicture(tools, "voidranger", 8) },
  voidmage: { hat: "voidmage", main: "#2c2a2b", trim: "#a89e9e", picture: (tools) => wornPicture(tools, "voidmage", 9.5) },
  neitiznot: {
    // Worn, it is drawn by drawHat in characters.js.
    hat: "neitiznot",
    main: "#8d8a90",
    trim: "#c4ac4e",
    picture({ box, poly, line }) {
      for (const way of [-1, 1]) {
        const at = (...points) => points.map(([x, y]) => [16 + way * x, y]);
        const edge = (color, a, b, x, y) => line(color, 16 + way * a - (way > 0 ? 1 : 0), b, 16 + way * x - (way > 0 ? 1 : 0), y);
        poly("#5d5b61", ...at([5, 17], [9, 17], [12, 9], [13, 1], [8.5, 6], [6, 12]));
        poly("#b1aeb5", ...at([7.5, 15], [9, 14], [11.5, 7], [12, 3], [9, 7]));
        edge("#c4ac4e", 6, 14, 9, 6), edge("#c4ac4e", 9, 6, 13, 2);
        poly(way < 0 ? "#8d8a90" : "#6d6a70", ...at([3.5, 18], [8.5, 18], [8.5, 25], [6.5, 31], [5, 26]));
        edge("#c4ac4e", 4, 19, 5, 26), edge("#c4ac4e", 5, 26, 6.5, 30);
      }
      poly("#8d8a90", [7, 19], [7, 14], [10, 10], [15, 8], [17, 8], [22, 10], [25, 14], [25, 19]);
      poly("#625f65", [21, 10], [25, 14], [25, 19], [22, 19]);
      line("#c6c3ca", 9, 14, 12, 10);
      box("#c4ac4e", 15, 8, 2, 10), box("#8d7c38", 16, 9, 1, 9);
      box("#c4ac4e", 6, 17, 20, 3), box("#8d7c38", 6, 19, 20, 1), box("#f0dc8a", 8, 17, 6, 1);
      poly("#c4ac4e", [14, 19], [18, 19], [17, 26], [15, 26]), box("#8d7c38", 16, 20, 1, 6);
    },
  },
  rangerhat: {
    // Worn, it is drawn by drawHat in characters.js, as the other one is.
    hat: "ranger",
    main: "#5b861c",
    trim: "#a34a16",
    picture({ poly, line }) {
      poly("#a34a16", [19, 11], [24, 4], [30, 2], [29, 6], [31, 8], [26, 10], [23, 14]);
      line("#d9803a", 20, 12, 29, 3, 1);
      poly("#35540f", [1, 20], [9, 13], [17, 7], [22, 7], [26, 15], [25, 21], [18, 28], [13, 24]);
      poly("#5b861c", [9, 13], [17, 7], [22, 7], [25, 14], [16, 17]);
      poly("#79a92c", [11, 12.5], [17, 8], [21, 8], [17, 12]);
      poly("#4a7016", [1, 20], [14, 16], [25, 14], [25, 21], [18, 28], [13, 23]);
      line("#79a92c", 2, 19.5, 14, 16.5, 1);
      line("#263d0a", 14, 23, 24, 16, 1);
    },
  },
};

// The top and what goes under it, side by side, for the armour of a brother
function crystalPicture({ box, poly, line }, { plate, cloth, under }) {
  const [plateDark, plateLight, clothDark] = [shade(plate, 0.72), shade(plate, 1.15), shade(cloth, 0.7)];
  // The legs, behind
  poly(under, [18, 11], [30, 11], [31, 20], [29.5, 31], [26, 31], [24.5, 17], [23.5, 17], [22, 31], [18.5, 31], [17, 20]);
  for (const x of [17, 25.5]) {
    poly(plate, [x + 0.5, 21], [x + 2.5, 16], [x + 5, 21]), box(cloth, x + 0.5, 21, 5, 3), box(clothDark, x + 4, 21, 1.5, 3);
    poly(plate, [x + 0.5, 24], [x + 5.5, 24], [x + 4.5, 31], [x + 1.5, 31]), poly(plateDark, [x + 4, 24], [x + 5.5, 24], [x + 4.5, 31], [x + 3.5, 31]);
    line(cloth, x + 2.5, 28, x + 2.5, 30.5);
  }
  poly(plate, [18, 10], [30, 10], [32, 18], [28, 14.5], [24, 13], [20, 14.5], [17, 18]);
  // Then the top
  for (const way of [-1, 1]) {
    const at = (...points) => points.map(([x, y]) => [9.5 + way * x, y]);
    poly(way < 0 ? cloth : clothDark, ...at([4, 2], [6.5, 4], [8.3, 15], [5.5, 16], [4, 9]));
    poly(way < 0 ? plate : plateDark, ...at([8, 13], [8.5, 16.5], [5.5, 17], [5.3, 14]));
    poly(way < 0 ? plateLight : plate, ...at([4.5, 5], [6.5, 5], [8.8, 3], [8, 8.5], [5, 8.5]));
  }
  poly(cloth, [4, 2], [15, 2], [15, 9], [14, 18], [5, 18], [4, 9]), poly(clothDark, [13, 2], [15, 2], [15, 9], [14, 18], [12, 18]);
  for (const way of [-1, 1]) {
    const at = (x, y) => [9.5 + way * x, y];
    poly(way < 0 ? plateLight : plate, at(3, 1), at(5.5, 1), at(5.5, 3.5), at(0, 7), at(0, 5));
    line(plate, ...at(0, 7), ...at(3, 10), 1), line(plate, ...at(3, 10), ...at(0, 13), 1), line(plate, ...at(0, 13), ...at(4, 17), 1.2);
  }
}
function brotherPicture({ box, poly, line }, who) {
  const { main, trim, leg, scales, studs, slats, knee, crest, greave, armMain, spikeColor, rim } = GEAR[who + "body"].robes;
  const [dark, light, legDark] = [shade(main, 0.65), shade(main, 1.25), shade(leg, 0.65)];
  const scale = (color, x, y) => poly(color, [x, y + 2], [x + 1.5, y - 1], [x + 3, y + 2]);
  if (knee) {
    // Two legs, with plates on the knees
    poly(leg, [18, 11], [30, 11], [31, 20], [29.5, 31], [26, 31], [24.5, 17], [23.5, 17], [22, 31], [18.5, 31], [17, 20]);
    poly(legDark, [28, 11], [30, 11], [31, 20], [29.5, 31], [27.5, 31]);
    for (const x of [17, 25.5]) poly(shade(knee, 0.75), [x, 22], [x + 1.5, 19.5], [x + 4.5, 19.5], [x + 6, 22], [x + 4.5, 25], [x + 1.5, 25]), poly(knee, [x, 22], [x + 1.5, 19.5], [x + 4, 19.5], [x + 4, 23.5], [x + 1.5, 24]);
    box("#4a3020", 18, 11, 12, 1);
  } else {
    const low = greave ? 26 : 30;
    poly(leg, [20, 12], [28, 12], [32, low], [16, low]), poly(legDark, [26, 12], [28, 12], [32, low], [28, low]);
    if (scales) for (let y = 15; y < low - 1; y += 3.5) for (let x = 20 - (y - 12) * 0.24 + (y % 2 ? 1.5 : 0); x < 26 + (y - 12) * 0.24; x += 4) scale(scales.color, x, y);
    if (studs) for (const [x, y] of [[20, 15], [25, 15], [22.5, 19], [18.5, 22], [26.5, 22]]) poly(studs, [x, y], [x + 2.5, y], [x + 1.25, y + 2.2]);
    if (slats) for (let x = 18; x < 30; x += 3.5) box(slats, x, 20, 1.5, 9);
    if (greave) for (const x of [18, 25]) poly(greave.main, [x, 27], [x + 5, 27], [x + 4, 32], [x + 1, 32]), box(greave.top, x, 27, 5, 1);
    box(who === "guthan" ? trim : legDark, 20, 11, 8, 2);
  }
  if (crest) {
    // Only straps, and the plate and sleeve for one arm
    line(main, 12, 7, 1, 2, 2), line(main, 12, 8, 1, 14, 2);
    poly(armMain, [10, 8], [15, 8], [15, 20], [11, 20]);
    poly(crest, [9, 11], [9, 5], [12, 0], [15, 2], [19, 11], [15, 13]), poly(shade(crest, 1.6), [10.5, 9], [10.5, 5], [12, 2], [13, 7]);
    return;
  }
  const arm = armMain ?? main;
  if (who !== "guthan") poly(arm, [5, 2], [2, 4], [0, 15], [4, 16], [6, 8]), poly(shade(arm, 0.7), [14, 2], [17, 4], [19, 15], [15, 16], [13, 8]);
  poly(main, [4, 2], [7, 1], [12, 1], [15, 2], [15, 9], [14, 18], [5, 18], [4, 9]);
  poly(dark, [13, 1.5], [15, 2], [15, 9], [14, 18], [12, 18]);
  if (who === "ahrim") for (const [y, x] of [[4, 5], [7.5, 6.5], [11, 5], [14.5, 6.5]]) for (const add of [0, 4]) scale(trim, x + add, y);
  else if (who === "karil") for (const [x, y] of [[6, 5], [11, 5], [8.5, 8], [5.5, 11], [11.5, 11], [6, 15], [11, 15]]) poly(trim, [x, y], [x + 2.2, y + 0.5], [x + 0.5, y + 2.2]);
  else {
    line(light, 5, 9.5, 9.5, 8, 1), line(light, 9.5, 8, 14, 9.5, 1), line(dark, 5, 14, 14, 14, 1);
    if (who === "guthan") for (const x of [5.5, 8, 10.5, 13]) box(trim, x, 5, 1, 2);
    if (who === "dharok") poly(trim, [7.5, 12.5], [9.5, 10], [11.5, 12.5]), poly(trim, [7.5, 14], [11.5, 14], [9.5, 16.5]);
    if (who === "torag") poly(trim, [3, 14], [6, 15], [6, 18], [3, 18]), poly(trim, [16, 14], [13, 15], [13, 18], [16, 18]);
  }
  if (spikeColor) for (const way of [-1, 1]) {
    // The shoulder plates, and the spikes on one or both
    const at = (...points) => points.map(([x, y]) => [9.5 + way * x, y]);
    poly(way < 0 ? light : main, ...at([4, 1], [8, 2], [10.5, 7], [4, 7]));
    if (rim) line(rim, ...at([4, 7])[0], ...at([10.5, 7])[0], 1);
    if (who === "karil" || (who === "dharok") === (way < 0)) poly(spikeColor, ...at([6, 2], [9, 4], [10, -1]));
  }
}

// A picture of a hat just as it looks when worn, that far down, and smaller if it is tall
function wornPicture({ box, oval, round, poly, line }, key, down, size = 1, dye = null) {
  const [across, below] = [(x) => 16 + (x - 16) * size, (y) => (y + down) * size];
  drawOtherHat(
    {
      box: (color, x, y, w, h = w) => box(color, across(x), below(y), w * size, h * size),
      oval: (color, x, y, w, h = w) => oval(color, across(x), below(y), w * size, h * size),
      round: (color, x, y, w, h, r) => round(color, across(x), below(y), w * size, h * size, r),
      poly: (color, ...points) => poly(color, ...points.map(([x, y]) => [across(x), below(y)])),
      line: (color, a, b, x, y, thick) => line(color, across(a), below(b), across(x), below(y), thick),
    },
    { hat: GEAR[key].hat, hatMain: dye?.plate ?? GEAR[key].main, hatTrim: dye?.cloth ?? GEAR[key].trim },
    "down",
  );
}

// A weapon in a hand at x, y. way: 1 with outwards to the right, -1 to the left.
function drawWeapon({ poly, line }, key, x, y, way, lean = GEAR[key].lean, size = GEAR[key].size ?? 1, pull = 0, thin = 1, long = 1) {
  const turn = (lean * Math.PI) / 180;
  // long: less than 1 when it points towards you or away, and so looks shorter
  const at = ([along, wide]) => {
    const a = along * long;
    const w = wide * thin;
    return [x + way * size * (a * Math.sin(turn) + w * Math.cos(turn)), y + size * (w * Math.sin(turn) - a * Math.cos(turn))];
  };
  const stroke = (color, from, to, thick) => line(color, ...at(from), ...at(to), thick);
  GEAR[key].draw({
    shape: (color, ...points) => poly(color, ...points.map(at)),
    line: stroke,
    pull,
    ring(color, a, w, r, thick = 2) {
      const round = Array.from({ length: 9 }, (_, i) => [a + r * Math.cos((i * Math.PI) / 4), w + r * Math.sin((i * Math.PI) / 4)]);
      if (size < 0.8) thick /= 2; // So that the middle stays open in a small picture
      round.slice(1).forEach((to, i) => stroke(color, round[i], to, thick));
    },
  });
}

// A shield with its middle at x, y. thin squeezes it, for seeing it from the side.
function drawShield({ poly, line, box }, key, x, y, thin = 1, size = GEAR[key].size ?? 1) {
  const { wide, tall = 17 } = GEAR[key];
  const [left, top] = [x - (wide * thin * size) / 2, y - (tall * size) / 2];
  GEAR[key].draw({
    block: (color, a, b, w, h) => box(color, left + a * thin * size, top + b * size, Math.max(1, w * thin * size), h * size),
    area: (color, ...points) => poly(color, ...points.map(([a, b]) => [left + a * thin * size, top + b * size])),
    scratch: (color, a, b, c, d) => line(color, left + a * thin * size, top + b * size, left + c * thin * size, top + d * size, size > 1.2 ? 2 : 1),
  });
}

const gearPictures = new Map();
function gearPicture(key, color = CRYSTAL_COLOR) {
  if (GEAR[key].dyed) {
    const name = key + color;
    if (!gearPictures.has(name)) gearPictures.set(name, drawing(32, 32, (p) => GEAR[key].picture(p, color)));
    return gearPictures.get(name);
  }
  if (!gearPictures.has(key)) {
    const { picture, wide, icon } = GEAR[key];
    gearPictures.set(key, drawing(32, 32, (p) => {
      if (picture) picture(p);
      else if (wide) drawShield(p, key, 16, 16, 1, icon);
      else drawWeapon(p, key, icon[0], icon[1], icon[4] ?? 1, icon[2], icon[3]);
    }));
    const { sheer } = GEAR[key].robes ?? {};
    if (sheer) {
      const solid = gearPictures.get(key);
      const c = newCanvas(32, 32).getContext("2d");
      c.globalAlpha = 0.8;
      c.drawImage(solid, 0, 0);
      gearPictures.set(key, c.canvas);
    }
  }
  return gearPictures.get(key);
}
