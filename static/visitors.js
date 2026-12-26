"use strict";
// The visitors of random events: how they look, what they say and offer.

const LEAVES = { won: "You're full of energy, and can run without tiring for 24 seconds.", lost: "You're being whisked away..." };
// look: a custom outfit, in the order of LOOK in characters.js, or a picture.
const VISITORS = {
  genie: {
    name: "Genie",
    look: [0, 6, 3, 4, 2, 2, 0, 2, 0, 1, 4, 4, 0, 7, 0],
    says: ({ rubs }) => (rubs ? "It's getting warm! Keep rubbing..." : "Ah, master! Rub my lamp three times."),
    won: "Your wish is granted!",
    lost: "Too slow, master.",
    named: true,
  },
  sandwich: {
    name: "Sandwich Lady",
    look: [5, 3, 0, 3, 1, 0, 4, 0, 5, 2, 9, 5, 1, 1, 0],
    says: ({ offer }) => "You look hungry, dear. Have a " + offer + "!",
    won: "Hope that fills you up!",
    lost: "That's not what I offered you!",
  },
  bob: {
    name: "Evil Bob",
    look: "bob",
    says: ({ wants }) => "Human! Bring me " + (wants === "shrimps" || wants === "anchovies" ? "some " : "a ") + wants + ". Now.",
    won: "Purrfect. You may go.",
    lost: "That is not what I asked for!",
  },
  frogs: {
    name: "Frogs",
    look: "royal frog",
    says: () => "Kiss the frog with the crown, before it hops away!",
    won: "Mwah! The curse is lifted.",
    lost: "Eww. Wrong frog.",
  },
  quiz: {
    name: "Quiz Master",
    look: [4, 0, 2, 3, 0, 1, 0, 0, 4, 1, 6, 1, 1, 0, 0],
    says: () => "Welcome to Odd One Out! Which of these doesn't belong?",
    won: "Correct! Give them a big hand!",
    lost: "WRONG! That's not the odd one out.",
  },
};

const frog = (crown) => ({ box, oval, ball, line }) => {
  const [dark, green] = ["#2f5c24", "#5fa03a"];
  for (const x of [2, 21]) oval(dark, x, 22, 9, 8), oval(green, x, 22, 8, 6);
  ball(green, 5, 13, 22, 16);
  oval("#c9dc9a", 9, 20, 13, 8);
  for (const x of [7, 18]) ball(green, x, 9, 8, 8), box("#ffffff", x + 2, 11, 4, 4), box(OUTLINE, x + 3, 12, 2, 3);
  line(dark, 11, 19, 21, 19);
  for (const x of [8, 20]) box(dark, x, 28, 5, 2);
  if (!crown) return;
  box("#e8c95a", 10, 5, 12, 4);
  for (const x of [10, 15, 20]) box("#e8c95a", x, 2, 2, 4);
  box("#c0392b", 15, 6, 2, 2);
  box("#fff0b0", 10, 8, 12, 1);
};
const loaf = ({ oval, line }, x, y, w, h, cuts = 3) => {
  oval("#7a4a1c", x, y, w, h);
  oval("#c98a3c", x, y, w - 1, h - 2);
  oval("#e6b468", x + 2, y + 1, w - 7, Math.max(2, h / 3));
  for (let i = 0; i < cuts; i++) line("#8a5a24", x + (w * (i + 1)) / (cuts + 1), y + 2, x + (w * (i + 1)) / (cuts + 1) + 2, y + h / 2);
};
Object.assign(PICTURES, {
  frog: frog(false),
  "royal frog": frog(true),
  bob({ box, oval, poly, line }) {
    const [fur, dark] = ["#2b2b33", "#17171c"];
    line(fur, 25, 27, 30, 15, 2);
    oval(dark, 7, 14, 19, 17);
    oval(fur, 7, 14, 17, 16);
    poly(fur, [6, 9], [6, 1], [12, 5]);
    poly(fur, [16, 5], [22, 1], [22, 9]);
    oval(fur, 4, 4, 20, 14);
    for (const x of [8, 16]) box("#ff4a3a", x, 9, 4, 3), box("#ffd23f", x + 1, 9, 2, 3);
    box("#e77fb0", 13, 13, 2, 1);
    for (const y of [13, 15]) line("#a3a3b0", 1, y, 7, 14), line("#a3a3b0", 21, 14, 27, y);
    for (const x of [9, 17]) box("#4a4a55", x, 28, 5, 2);
  },
  lamp({ oval, poly, box, line }) {
    line("#a87a12", 24, 13, 30, 17, 3);
    line("#a87a12", 30, 17, 24, 22, 3);
    poly("#e0b83a", [8, 14], [0, 9], [1, 13], [8, 21]);
    oval("#a87a12", 5, 11, 21, 14);
    oval("#e0b83a", 5, 11, 20, 12);
    oval("#fff0b0", 8, 13, 9, 3);
    box("#a87a12", 11, 24, 9, 3);
    box("#e0b83a", 8, 27, 15, 3);
    box("#e0b83a", 13, 7, 5, 4);
    box("#c0392b", 14, 5, 3, 3);
  },
  baguette: (p) => {
    for (let i = 0; i < 6; i++) p.oval("#7a4a1c", 1 + i * 4, 21 - i * 4, 10, 10);
    for (let i = 0; i < 6; i++) p.oval("#d39a4a", 1 + i * 4, 20 - i * 4, 9, 9);
    for (let i = 0; i < 5; i++) p.line("#f3d59a", 5 + i * 4, 21 - i * 4, 9 + i * 4, 24 - i * 4, 2);
  },
  "triangle sandwich"({ poly, line }) {
    poly("#8a5a24", [2, 27], [16, 3], [31, 27]);
    poly("#f2dfb0", [4, 26], [16, 6], [28, 26]);
    poly("#5fa03a", [2, 22], [30, 22], [31, 25], [1, 25]);
    line("#e2491e", 4, 21, 28, 21);
    poly("#e6c88a", [1, 25], [31, 25], [31, 29], [1, 29]);
  },
  "square sandwich"({ round, box }) {
    round("#8a5a24", 3, 4, 26, 25, 3);
    round("#f2dfb0", 5, 6, 22, 10, 2);
    box("#5fa03a", 3, 16, 26, 3);
    box("#e2491e", 4, 19, 24, 2);
    box("#ffd23f", 3, 21, 26, 2);
    round("#e6c88a", 4, 23, 24, 5, 1);
  },
  "bread roll": (p) => loaf(p, 3, 9, 26, 18, 2),
  "meat pie"({ oval, poly, line }) {
    poly("#8b8b98", [3, 17], [29, 17], [25, 28], [7, 28]);
    oval("#7a4a1c", 1, 8, 30, 14);
    oval("#d39a4a", 2, 8, 28, 11);
    for (const x of [10, 16, 22]) line("#7a4a1c", x, 11, x - 2, 15, 2);
  },
  kebab({ line, round, box }) {
    line("#b58754", 2, 30, 30, 2, 2);
    for (const [x, y, k] of [[5, 21, "#8a4a24"], [10, 16, "#5fa03a"], [14, 11, "#8a4a24"], [19, 6, "#c0392b"]]) round(shade(k, 0.6), x, y, 9, 8, 2), round(k, x, y, 8, 7, 2), box(shade(k, 1.4), x + 2, y + 1, 3, 1);
  },
  "chocolate bar"({ box, slab }) {
    box("#3a2010", 6, 2, 20, 28);
    for (const y of [3, 9]) for (const x of [7, 13, 20]) slab("#7a4a28", x, y, 5, 5);
    box("#c0392b", 5, 15, 22, 15);
    box("#e8604a", 5, 15, 22, 2);
    box("#ffd23f", 8, 20, 16, 5);
  },
});

// Draws a visitor with as much room round it as a person has.
const visitorSprites = new Map();
function visitorSprite(kind) {
  const { look } = VISITORS[kind];
  if (typeof look !== "string") return spriteOf(look);
  if (!visitorSprites.has(kind)) {
    const canvas = newCanvas(32 + 2 * ROOM_LEFT, 48 + ROOM_TOP);
    canvas.getContext("2d").drawImage(picture(look), ROOM_LEFT, ROOM_TOP + 15);
    visitorSprites.set(kind, canvas);
  }
  return visitorSprites.get(kind);
}
